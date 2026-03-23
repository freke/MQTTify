use std::sync::Arc;
use std::time::Duration;

use rumqttc::{AsyncClient, Event, MqttOptions, Packet, QoS};
use tokio::time::interval as tokio_interval;

use crate::config::BufferConfig;
use crate::events::EventEmitter;
use crate::state::SharedState;
use crate::types::{ConnectionProfile, ConnectionState, ConnectionStatus, MqttConfig, MqttMessage};

pub struct MqttManager {
    emitter: Arc<dyn EventEmitter>,
    state: Arc<SharedState>,
    buffer_config: BufferConfig,
}

impl MqttManager {
    pub fn new(emitter: Arc<dyn EventEmitter>) -> Self {
        MqttManager {
            emitter: emitter.clone(),
            state: Arc::new(SharedState::new()),
            buffer_config: BufferConfig::default(),
        }
    }

    pub fn with_config(emitter: Arc<dyn EventEmitter>, buffer_config: BufferConfig) -> Self {
        MqttManager {
            emitter: emitter.clone(),
            state: Arc::new(SharedState::new()),
            buffer_config,
        }
    }

    pub fn is_connected(&self) -> bool {
        self.state.connected.lock().unwrap().clone()
    }

    pub fn get_subscriptions(&self) -> Vec<String> {
        self.state.subscribed_topics.lock().unwrap().clone()
    }

    pub fn get_pinned_topics(&self) -> Vec<String> {
        self.state.pinned_topics.lock().unwrap().clone()
    }

    pub fn get_profiles(&self) -> Vec<ConnectionProfile> {
        self.state.connection_profiles.lock().unwrap().clone()
    }

    pub fn set_buffer_config(&mut self, config: BufferConfig) {
        self.buffer_config = config;
    }

    pub async fn connect(&self, config: MqttConfig) -> Result<String, String> {
        if *self.state.connected.lock().unwrap() {
            return Err("Already connected".to_string());
        }

        self.emitter.emit_status(&ConnectionStatus {
            status: ConnectionState::Connecting,
            message: format!("Connecting to {}:{}...", config.host, config.port),
            ..Default::default()
        });

        let mut mqttoptions = MqttOptions::new(&config.client_id, &config.host, config.port);
        mqttoptions.set_keep_alive(Duration::from_secs(config.keep_alive));
        let max_size = config.max_packet_size_mb * 1024 * 1024;
        mqttoptions.set_max_packet_size(max_size, max_size);

        if let (Some(username), Some(password)) = (&config.username, &config.password) {
            mqttoptions.set_credentials(username, password);
        }

        let (client, eventloop) = AsyncClient::new(mqttoptions, 10);

        *self.state.client.lock().unwrap() = Some(client.clone());
        *self.state.connected.lock().unwrap() = true;

        self.emitter.emit_status(&ConnectionStatus {
            status: ConnectionState::Connected,
            message: format!("Connected to {}:{}", config.host, config.port),
            ..Default::default()
        });

        let emitter = self.emitter.clone();
        let state = self.state.clone();
        let buffer_config = self.buffer_config.clone();

        tokio::spawn(async move {
            Self::event_loop(emitter, state, buffer_config, eventloop).await;
        });

        let emitter = self.emitter.clone();
        let state = self.state.clone();
        let batch_interval = self.buffer_config.batch_interval_ms;

        tokio::spawn(async move {
            Self::batching_loop(emitter, state, batch_interval).await;
        });

        Ok("Connected".to_string())
    }

    async fn event_loop(
        emitter: Arc<dyn EventEmitter>,
        state: Arc<SharedState>,
        buffer_config: BufferConfig,
        mut eventloop: rumqttc::EventLoop,
    ) {
        let mut message_count: u64 = 0;

        loop {
            let is_connected = state.connected.lock().unwrap().clone();
            if !is_connected {
                break;
            }

            match eventloop.poll().await {
                Ok(notification) => {
                    match notification {
                        Event::Incoming(Packet::Publish(publish)) => {
                            let payload_raw = String::from_utf8_lossy(&publish.payload).to_string();
                            let original_size = payload_raw.len();

                            let (payload, is_oversized) = if !buffer_config.should_store_payload(original_size) {
                                (String::new(), buffer_config.is_oversized(original_size))
                            } else if buffer_config.is_oversized(original_size) {
                                (String::new(), true)
                            } else {
                                (payload_raw, false)
                            };

                            message_count += 1;
                            let timestamp = std::time::SystemTime::now()
                                .duration_since(std::time::UNIX_EPOCH)
                                .unwrap_or_default()
                                .as_millis() as u64;

                            let message = MqttMessage {
                                id: format!("{}-{}", timestamp, message_count),
                                topic: publish.topic.clone(),
                                payload,
                                timestamp,
                                is_oversized,
                                original_size,
                            };

                            let topic_clone = message.topic.clone();
                            let msg_clone = message.clone();

                            {
                                let mut tree = state.topic_tree.lock().unwrap();
                                let path: Vec<&str> = topic_clone.split('/').collect();
                                tree.insert_message(&path, msg_clone);
                            }

                            if state.pinned_topics.lock().unwrap().contains(&message.topic) {
                                let mut history = state.history.lock().unwrap();
                                let topic_history = history.entry(message.topic.clone()).or_default();
                                topic_history.push(message.clone());
                                if topic_history.len() > 1000 {
                                    topic_history.remove(0);
                                }
                            }

                            let mut buffer = state.message_buffer.lock().unwrap();
                            if buffer.len() >= buffer_config.max_messages {
                                buffer.remove(0);
                            }
                            buffer.push(message);
                        }
                        Event::Incoming(Packet::ConnAck(_)) => {
                            println!("MQTT Connection Acknowledged");
                        }
                        Event::Incoming(Packet::SubAck(suback)) => {
                            println!("MQTT Subscription Acknowledged: {:?}", suback);
                        }
                        _ => {}
                    }
                }
                Err(e) => {
                    eprintln!("MQTT Error: {:?}", e);
                    emitter.emit_status(&ConnectionStatus {
                        status: ConnectionState::Disconnected,
                        message: format!("Connection error: {}", e),
                        unexpected: true,
                        ..Default::default()
                    });

                    let is_connected = state.connected.lock().unwrap().clone();
                    if !is_connected {
                        break;
                    }
                    tokio::time::sleep(Duration::from_secs(1)).await;
                }
            }
        }
    }

    async fn batching_loop(
        emitter: Arc<dyn EventEmitter>,
        state: Arc<SharedState>,
        batch_interval_ms: u64,
    ) {
        let mut batch_timer = tokio_interval(Duration::from_millis(batch_interval_ms));

        loop {
            batch_timer.tick().await;

            let is_connected = state.connected.lock().unwrap().clone();
            if !is_connected {
                break;
            }

            let (batch, tree, pinned, subscriptions) = {
                let mut buffer = state.message_buffer.lock().unwrap();
                let tree_guard = state.topic_tree.lock().unwrap();
                let tree_clone = tree_guard.clone();
                let pinned_clone = state.pinned_topics.lock().unwrap().clone();
                let subscriptions_clone = state.subscribed_topics.lock().unwrap().clone();

                let batch_data: Vec<MqttMessage> = if buffer.is_empty() {
                    Vec::new()
                } else {
                    buffer.drain(..).collect()
                };
                (batch_data, tree_clone, pinned_clone, subscriptions_clone)
            };

            if !batch.is_empty() {
                emitter.emit_messages(&batch);
            }

            emitter.emit_tree(&tree);
            emitter.emit_pinned_topics(&pinned);
            emitter.emit_subscriptions(&subscriptions);
        }
    }

    pub async fn disconnect(&self) -> Result<(), String> {
        let client = self.state.client.lock().unwrap().clone();

        if let Some(client) = client {
            *self.state.connected.lock().unwrap() = false;

            let _ = client.disconnect().await;

            self.emitter.emit_status(&ConnectionStatus {
                status: ConnectionState::Disconnected,
                message: "Disconnected".to_string(),
                ..Default::default()
            });

            self.state.reset();

            Ok(())
        } else {
            Err("Not connected".to_string())
        }
    }

    pub async fn subscribe(&self, topic: &str) -> Result<(), String> {
        let client = self.state.client.lock().unwrap().clone();

        if let Some(client) = client {
            match client.subscribe(topic, QoS::AtMostOnce).await {
                Ok(_) => {
                    let mut subscriptions = self.state.subscribed_topics.lock().unwrap();
                    if !subscriptions.contains(&topic.to_string()) {
                        subscriptions.push(topic.to_string());
                    }
                    Ok(())
                }
                Err(e) => Err(format!("Failed to subscribe: {}", e)),
            }
        } else {
            Err("Not connected".to_string())
        }
    }

    pub async fn unsubscribe(&self, topic: &str) -> Result<(), String> {
        let client = self.state.client.lock().unwrap().clone();

        if let Some(client) = client {
            match client.unsubscribe(topic).await {
                Ok(_) => {
                    let mut subscriptions = self.state.subscribed_topics.lock().unwrap();
                    subscriptions.retain(|t| t != topic);
                    Ok(())
                }
                Err(e) => Err(format!("Failed to unsubscribe: {}", e)),
            }
        } else {
            Err("Not connected".to_string())
        }
    }

    pub async fn pin_topic(&self, topic: String) -> Result<(), String> {
        let mut pinned = self.state.pinned_topics.lock().unwrap();
        if !pinned.contains(&topic) {
            pinned.push(topic);
        }
        Ok(())
    }

    pub async fn unpin_topic(&self, topic: String) -> Result<(), String> {
        let mut pinned = self.state.pinned_topics.lock().unwrap();
        pinned.retain(|t| t != &topic);

        let mut history = self.state.history.lock().unwrap();
        history.remove(&topic);

        Ok(())
    }

    pub async fn get_history(&self, topic: &str) -> Vec<MqttMessage> {
        let history = self.state.history.lock().unwrap();
        history.get(topic).cloned().unwrap_or_default()
    }

    pub async fn save_profile(&self, profile: ConnectionProfile) -> Result<(), String> {
        let mut profiles = self.state.connection_profiles.lock().unwrap();
        profiles.retain(|p| p.id != profile.id);
        profiles.push(profile);
        profiles.sort_by(|a, b| b.created_at.cmp(&a.created_at));
        Ok(())
    }

    pub async fn delete_profile(&self, id: &str) -> Result<(), String> {
        let mut profiles = self.state.connection_profiles.lock().unwrap();
        profiles.retain(|p| p.id != id);

        let mut active_id = self.state.active_profile_id.lock().unwrap();
        if *active_id == Some(id.to_string()) {
            *active_id = None;
        }

        Ok(())
    }

    pub async fn switch_to_profile(&self, id: String) -> Result<String, String> {
        let profile_name = {
            let profiles = self.state.connection_profiles.lock().unwrap();
            let profile = profiles
                .iter()
                .find(|p| p.id == id)
                .ok_or_else(|| format!("Profile with id '{}' not found", id))?;
            profile.name.clone()
        };

        {
            let mut active_id = self.state.active_profile_id.lock().unwrap();
            *active_id = Some(id.clone());
        }

        {
            let mut profiles = self.state.connection_profiles.lock().unwrap();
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
}
