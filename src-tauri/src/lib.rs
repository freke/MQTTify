use rumqttc::{AsyncClient, Event, MqttOptions, Packet, QoS};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tauri::{Emitter, Manager, State};

const MAX_MESSAGE_SIZE: usize = 1000; // Maximum message size before truncation

#[derive(Serialize, Deserialize, Clone)]
struct TopicNode {
    name: String,
    latest_message: Option<MqttMessage>,
    children: BTreeMap<String, TopicNode>,
    has_oversized: bool,
    message_count: u64,
}

impl TopicNode {
    fn new(name: String) -> Self {
        Self {
            name,
            latest_message: None,
            children: BTreeMap::new(),
            has_oversized: false,
            message_count: 0,
        }
    }

    fn insert_message(&mut self, topic_path: &[&str], message: MqttMessage) {
        self.message_count += 1;

        if topic_path.is_empty() {
            if message.is_oversized {
                self.has_oversized = true;
            }
            self.latest_message = Some(message);
            return;
        }

        let first = topic_path[0].to_string();
        let child = self
            .children
            .entry(first.clone())
            .or_insert_with(|| TopicNode::new(first));
        child.insert_message(&topic_path[1..], message);
    }
}

struct SharedState {
    client: Mutex<Option<AsyncClient>>,
    connected: Mutex<bool>,
    message_buffer: Mutex<Vec<MqttMessage>>,
    topic_tree: Mutex<TopicNode>,
    subscribed_topics: Mutex<Vec<String>>,
    pinned_topics: Mutex<Vec<String>>,
    history: Mutex<BTreeMap<String, Vec<MqttMessage>>>,
    connection_profiles: Mutex<Vec<ConnectionProfile>>,
    active_profile_id: Mutex<Option<String>>,
}

struct AppState(Arc<SharedState>);

#[derive(Serialize, Deserialize, Clone)]
struct MqttMessage {
    id: String,
    topic: String,
    payload: String,
    timestamp: u64,
    is_oversized: bool,
    original_size: usize,
}

#[derive(Serialize, Deserialize, Clone)]
struct ConnectionProfile {
    id: String,
    name: String,
    host: String,
    port: u16,
    client_id: String,
    username: Option<String>,
    password: Option<String>,
    #[serde(default)]
    use_tls: bool,
    #[serde(default = "default_keep_alive")]
    keep_alive: u64,
    #[serde(default = "default_max_packet_size")]
    max_packet_size_mb: usize,
    created_at: u64,
    last_used: Option<u64>,
    #[serde(default)]
    is_active: bool,
}

#[derive(Serialize, Deserialize, Clone)]
struct MqttConfig {
    host: String,
    port: u16,
    client_id: String,
    #[serde(default = "default_max_packet_size")]
    max_packet_size_mb: usize,
    username: Option<String>,
    password: Option<String>,
    #[serde(default)]
    use_tls: bool,
    #[serde(default = "default_keep_alive")]
    keep_alive: u64,
}

fn default_keep_alive() -> u64 {
    5
}

fn default_max_packet_size() -> usize {
    10 // 10MB default
}

#[tauri::command]
async fn connect(
    config: MqttConfig,
    state: State<'_, AppState>,
    app: tauri::AppHandle,
) -> Result<String, String> {
    // Check if already connected
    if *state.0.connected.lock().map_err(|e| e.to_string())? {
        return Err("Already connected".to_string());
    }

    let mut mqttoptions = MqttOptions::new(&config.client_id, &config.host, config.port);
    mqttoptions.set_keep_alive(Duration::from_secs(config.keep_alive));
    let max_size = config.max_packet_size_mb * 1024 * 1024;
    mqttoptions.set_max_packet_size(max_size, max_size);

    // Set credentials if provided
    if let (Some(username), Some(password)) = (&config.username, &config.password) {
        mqttoptions.set_credentials(username, password);
    }

    let (client, mut eventloop) = AsyncClient::new(mqttoptions, 10);

    // Store the client
    *state.0.client.lock().map_err(|e| e.to_string())? = Some(client.clone());
    *state.0.connected.lock().map_err(|e| e.to_string())? = true;

    // Get copies for the batching loop
    let batch_app_handle = app.clone();
    let batch_state = state.0.clone();

    // Spawn message batching task (ticks twice per second as per design.md)
    tauri::async_runtime::spawn(async move {
        use tokio::time::{interval, Duration as TokioDuration};
        let mut batch_interval = interval(TokioDuration::from_millis(500));

        loop {
            batch_interval.tick().await;

            // Check if still connected
            {
                if !*batch_state.connected.lock().unwrap() {
                    println!("Batching task terminating...");
                    break;
                }
            }

            let (batch, tree, pinned, subscriptions) = {
                let mut buffer = batch_state.message_buffer.lock().unwrap();
                let tree_guard = batch_state.topic_tree.lock().unwrap();
                let tree_clone = tree_guard.clone();
                let pinned_clone = batch_state.pinned_topics.lock().unwrap().clone();
                let subscriptions_clone = batch_state.subscribed_topics.lock().unwrap().clone();

                let batch_data = if buffer.is_empty() {
                    Vec::new()
                } else {
                    buffer.drain(..).collect::<Vec<MqttMessage>>()
                };
                (batch_data, tree_clone, pinned_clone, subscriptions_clone)
            };

            if !batch.is_empty() {
                if let Err(e) = batch_app_handle.emit("mqtt://messages", &batch) {
                    eprintln!("Failed to emit message batch: {:?}", e);
                }
            }

            // Always emit tree state (or could be throttled further if needed)
            if let Err(e) = batch_app_handle.emit("mqtt://tree", &tree) {
                eprintln!("Failed to emit tree state: {:?}", e);
            }

            // Emit pinned topics
            if let Err(e) = batch_app_handle.emit("mqtt://pinned_topics", &pinned) {
                eprintln!("Failed to emit pinned topics: {:?}", e);
            }

            // Emit active subscriptions
            if let Err(e) = batch_app_handle.emit("mqtt://subscriptions", &subscriptions) {
                eprintln!("Failed to emit subscriptions: {:?}", e);
            }
        }
    });

    // Get a copy for the event loop
    let eventloop_state = state.0.clone();

    // Spawn event loop
    let mut message_count: u64 = 0;
    tauri::async_runtime::spawn(async move {
        println!("MQTT event loop started");

        loop {
            // Check if still connected
            {
                if !*eventloop_state.connected.lock().unwrap() {
                    println!("MQTT event loop terminating...");
                    break;
                }
            }

            match eventloop.poll().await {
                Ok(notification) => {
                    match notification {
                        Event::Incoming(Packet::Publish(publish)) => {
                            let payload_raw = String::from_utf8_lossy(&publish.payload).to_string();
                            let original_size = payload_raw.len();

                            let (payload, is_oversized) = if original_size > MAX_MESSAGE_SIZE {
                                // Design doc: Oversized payloads are intentionally dropped (Line 289)
                                ("".to_string(), true)
                            } else {
                                (payload_raw, false)
                            };

                            message_count += 1;
                            let message = MqttMessage {
                                id: format!(
                                    "{}-{}",
                                    std::time::SystemTime::now()
                                        .duration_since(std::time::UNIX_EPOCH)
                                        .unwrap_or_default()
                                        .as_millis(),
                                    message_count
                                ),
                                topic: publish.topic.clone(),
                                payload,
                                timestamp: std::time::SystemTime::now()
                                    .duration_since(std::time::UNIX_EPOCH)
                                    .unwrap_or_default()
                                    .as_millis() as u64,
                                is_oversized,
                                original_size,
                            };

                            // Update topic tree
                            {
                                let mut tree = eventloop_state.topic_tree.lock().unwrap();
                                let topic_clone = message.topic.clone();
                                let path: Vec<&str> = topic_clone.split('/').collect();
                                tree.insert_message(&path, message.clone());
                            }

                            // Record history if pinned
                            {
                                let pinned = eventloop_state.pinned_topics.lock().unwrap();
                                if pinned.contains(&message.topic) {
                                    let mut history = eventloop_state.history.lock().unwrap();
                                    let topic_history =
                                        history.entry(message.topic.clone()).or_default();
                                    topic_history.push(message.clone());

                                    // Limit history size per topic (e.g., 1000 messages)
                                    if topic_history.len() > 1000 {
                                        topic_history.remove(0);
                                    }
                                }
                            }

                            // Add to buffer for next tick
                            {
                                let mut buffer = eventloop_state.message_buffer.lock().unwrap();
                                // Optional safety ceiling to prevent OOM
                                if buffer.len() >= 5000 {
                                    buffer.remove(0);
                                }
                                buffer.push(message);
                            }
                        }
                        Event::Incoming(Packet::ConnAck(_)) => {
                            println!("MQTT Connection Acknowledged");
                        }
                        Event::Incoming(Packet::SubAck(suback)) => {
                            println!("MQTT Subscription Acknowledged: {:?}", suback);
                        }
                        Event::Incoming(packet) => {
                            println!("Other MQTT packet: {:?}", packet);
                        }
                        Event::Outgoing(packet) => {
                            println!("Outgoing MQTT packet: {:?}", packet);
                        }
                    }
                }
                Err(e) => {
                    eprintln!("MQTT Error: {:?}", e);
                    if !*eventloop_state.connected.lock().unwrap() {
                        println!("MQTT event loop terminating after error...");
                        break;
                    }
                    tokio::time::sleep(Duration::from_secs(1)).await;
                }
            }
        }
    });

    Ok("Connected".to_string())
}

#[tauri::command]
async fn subscribe(topic: String, state: State<'_, AppState>) -> Result<String, String> {
    println!("Attempting to subscribe to topic: {}", topic);

    let client_opt = {
        let client_guard = state.0.client.lock().map_err(|e| e.to_string())?;
        client_guard.as_ref().cloned()
    };

    if let Some(client) = client_opt {
        println!("Client found, sending subscription...");
        match client.subscribe(&topic, QoS::AtMostOnce).await {
            Ok(_) => {
                // Track the subscription
                let mut subscriptions = state.0.subscribed_topics.lock().unwrap();
                if !subscriptions.contains(&topic) {
                    subscriptions.push(topic.clone());
                }
                println!("Subscription sent successfully");
                Ok(format!("Subscribed to {}", topic))
            }
            Err(e) => {
                println!("Subscription failed: {:?}", e);
                Err(format!("Failed to subscribe: {}", e))
            }
        }
    } else {
        println!("No client available for subscription");
        Err("Not connected".to_string())
    }
}

#[tauri::command]
async fn unsubscribe(topic: String, state: State<'_, AppState>) -> Result<String, String> {
    println!("Attempting to unsubscribe from topic: {}", topic);

    let client_opt = {
        let client_guard = state.0.client.lock().map_err(|e| e.to_string())?;
        client_guard.as_ref().cloned()
    };

    if let Some(client) = client_opt {
        println!("Client found, sending unsubscribe...");
        match client.unsubscribe(&topic).await {
            Ok(_) => {
                // Remove from tracked subscriptions
                let mut subscriptions = state.0.subscribed_topics.lock().unwrap();
                subscriptions.retain(|t| t != &topic);
                println!("Unsubscription sent successfully");
                Ok(format!("Unsubscribed from {}", topic))
            }
            Err(e) => {
                println!("Unsubscription failed: {:?}", e);
                Err(format!("Failed to unsubscribe: {}", e))
            }
        }
    } else {
        println!("No client available for unsubscription");
        Err("Not connected".to_string())
    }
}

#[tauri::command]
async fn pin_topic(topic: String, state: State<'_, AppState>) -> Result<(), String> {
    let mut pinned = state.0.pinned_topics.lock().unwrap();
    if !pinned.contains(&topic) {
        pinned.push(topic);
    }
    Ok(())
}

#[tauri::command]
async fn unpin_topic(topic: String, state: State<'_, AppState>) -> Result<(), String> {
    let mut pinned = state.0.pinned_topics.lock().unwrap();
    pinned.retain(|t| t != &topic);

    // Optionally clear history for that topic
    let mut history = state.0.history.lock().unwrap();
    history.remove(&topic);

    Ok(())
}

#[tauri::command]
async fn get_history(
    topic: String,
    state: State<'_, AppState>,
) -> Result<Vec<MqttMessage>, String> {
    let history = state.0.history.lock().unwrap();
    Ok(history.get(&topic).cloned().unwrap_or_default())
}

#[tauri::command]
async fn get_pinned_topics(state: State<'_, AppState>) -> Result<Vec<String>, String> {
    Ok(state.0.pinned_topics.lock().unwrap().clone())
}

async fn internal_disconnect(state: &SharedState) -> Result<String, String> {
    println!("Disconnecting and cleaning up...");

    let client = {
        let mut client_guard = state.client.lock().map_err(|e| e.to_string())?;
        client_guard.take()
    };

    if let Some(client) = client {
        // Set connected to false FIRST to signal loops to stop
        *state.connected.lock().map_err(|e| e.to_string())? = false;

        // Disconnect the MQTT client (best effort)
        let _ = client.disconnect().await;

        // Clean up state
        state.message_buffer.lock().unwrap().clear();
        state.subscribed_topics.lock().unwrap().clear();
        state.pinned_topics.lock().unwrap().clear();
        state.history.lock().unwrap().clear();
        *state.topic_tree.lock().unwrap() = TopicNode::new("root".to_string());

        println!("Disconnected and cleaned up successfully");
        Ok("Disconnected".to_string())
    } else {
        Err("Not connected".to_string())
    }
}

#[tauri::command]
async fn disconnect(state: State<'_, AppState>) -> Result<String, String> {
    internal_disconnect(&state.0).await
}

#[tauri::command]
async fn get_connection_profiles(
    state: State<'_, AppState>,
) -> Result<Vec<ConnectionProfile>, String> {
    let profiles = state.0.connection_profiles.lock().unwrap();
    Ok(profiles.clone())
}

#[tauri::command]
async fn save_connection_profile(
    profile: ConnectionProfile,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let mut profiles = state.0.connection_profiles.lock().unwrap();

    // Remove existing profile with same ID if it exists
    profiles.retain(|p| p.id != profile.id);

    // Add the new/updated profile
    profiles.push(profile.clone());

    // Sort by creation time (newest first)
    profiles.sort_by(|a, b| b.created_at.cmp(&a.created_at));

    Ok(())
}

#[tauri::command]
async fn delete_connection_profile(id: String, state: State<'_, AppState>) -> Result<(), String> {
    let mut profiles = state.0.connection_profiles.lock().unwrap();
    profiles.retain(|p| p.id != id);

    // If the deleted profile was active, clear the active profile
    let mut active_id = state.0.active_profile_id.lock().unwrap();
    if *active_id == Some(id) {
        *active_id = None;
    }

    Ok(())
}

#[tauri::command]
async fn switch_to_profile(id: String, state: State<'_, AppState>) -> Result<String, String> {
    let profile_name = {
        // Find the profile first
        let profiles = state.0.connection_profiles.lock().unwrap();
        let profile = profiles
            .iter()
            .find(|p| p.id == id)
            .ok_or_else(|| format!("Profile with id '{}' not found", id))?;

        profile.name.clone()
    };

    // Update active profile
    {
        let mut active_id = state.0.active_profile_id.lock().unwrap();
        *active_id = Some(id.clone());
    }

    // Update last_used timestamp
    {
        let mut profiles = state.0.connection_profiles.lock().unwrap();
        if let Some(p) = profiles.iter_mut().find(|p| p.id == id) {
            p.last_used = Some(
                std::time::SystemTime::now()
                    .duration_since(std::time::UNIX_EPOCH)
                    .unwrap_or_default()
                    .as_secs(),
            );
        }
    }

    Ok(format!("Switched to profile: {}", profile_name))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(AppState(Arc::new(SharedState {
            client: Mutex::new(None),
            connected: Mutex::new(false),
            message_buffer: Mutex::new(Vec::new()),
            topic_tree: Mutex::new(TopicNode::new("root".to_string())),
            subscribed_topics: Mutex::new(Vec::new()),
            pinned_topics: Mutex::new(Vec::new()),
            history: Mutex::new(BTreeMap::new()),
            connection_profiles: Mutex::new(Vec::new()),
            active_profile_id: Mutex::new(None),
        })))
        .invoke_handler(tauri::generate_handler![
            connect,
            subscribe,
            unsubscribe,
            disconnect,
            pin_topic,
            unpin_topic,
            get_history,
            get_pinned_topics,
            get_connection_profiles,
            save_connection_profile,
            delete_connection_profile,
            switch_to_profile
        ])
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { .. } = event {
                let state = window.state::<AppState>();
                let state_clone = state.0.clone();
                
                // Signal loops to stop
                if let Ok(mut connected) = state_clone.connected.lock() {
                    *connected = false;
                }

                // Perform async cleanup before exit
                let _ = tauri::async_runtime::block_on(async move {
                    internal_disconnect(&state_clone).await
                });

                // Force exit to ensure all background threads (MQTT, batching) are killed
                window.app_handle().exit(0);
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
