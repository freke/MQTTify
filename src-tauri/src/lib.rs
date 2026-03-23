use std::sync::Arc;

use mqttify_core::{
    ConnectionProfile, ConnectionStatus, EventEmitter, MqttConfig, MqttMessage, TopicNode,
};

use tauri::{Emitter, Manager, State};

struct TauriEventEmitter {
    app: tauri::AppHandle,
}

impl EventEmitter for TauriEventEmitter {
    fn emit_status(&self, status: &ConnectionStatus) {
        let _ = self.app.emit("mqtt://status", status);
    }

    fn emit_messages(&self, messages: &[MqttMessage]) {
        let _ = self.app.emit("mqtt://messages", messages);
    }

    fn emit_tree(&self, tree: &TopicNode) {
        let _ = self.app.emit("mqtt://tree", tree);
    }

    fn emit_pinned_topics(&self, topics: &[String]) {
        let _ = self.app.emit("mqtt://pinned_topics", topics);
    }

    fn emit_subscriptions(&self, topics: &[String]) {
        let _ = self.app.emit("mqtt://subscriptions", topics);
    }

    fn emit_dropped(&self, _stats: &mqttify_core::DropStats) {}
}

struct AppState {
    manager: Arc<mqttify_core::MqttManager>,
}

#[tauri::command]
async fn connect(
    config: MqttConfig,
    state: State<'_, AppState>,
    _app: tauri::AppHandle,
) -> Result<String, String> {
    state.manager.connect(config).await
}

#[tauri::command]
async fn subscribe(topic: String, state: State<'_, AppState>) -> Result<(), String> {
    state.manager.subscribe(&topic).await
}

#[tauri::command]
async fn unsubscribe(topic: String, state: State<'_, AppState>) -> Result<(), String> {
    state.manager.unsubscribe(&topic).await
}

#[tauri::command]
async fn disconnect(state: State<'_, AppState>) -> Result<(), String> {
    state.manager.disconnect().await
}

#[tauri::command]
async fn pin_topic(topic: String, state: State<'_, AppState>) -> Result<(), String> {
    state.manager.pin_topic(topic).await
}

#[tauri::command]
async fn unpin_topic(topic: String, state: State<'_, AppState>) -> Result<(), String> {
    state.manager.unpin_topic(topic).await
}

#[tauri::command]
async fn get_history(topic: String, state: State<'_, AppState>) -> Result<Vec<MqttMessage>, String> {
    Ok(state.manager.get_history(&topic).await)
}

#[tauri::command]
async fn get_pinned_topics(state: State<'_, AppState>) -> Result<Vec<String>, String> {
    Ok(state.manager.get_pinned_topics())
}

#[tauri::command]
async fn get_connection_profiles(
    state: State<'_, AppState>,
) -> Result<Vec<ConnectionProfile>, String> {
    Ok(state.manager.get_profiles())
}

#[tauri::command]
async fn save_connection_profile(
    profile: ConnectionProfile,
    state: State<'_, AppState>,
) -> Result<(), String> {
    state.manager.save_profile(profile).await
}

#[tauri::command]
async fn delete_connection_profile(id: String, state: State<'_, AppState>) -> Result<(), String> {
    state.manager.delete_profile(&id).await
}

#[tauri::command]
async fn switch_to_profile(id: String, state: State<'_, AppState>) -> Result<String, String> {
    state.manager.switch_to_profile(id).await
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let app_handle = app.handle().clone();
            let emitter = Arc::new(TauriEventEmitter { app: app_handle });
            let manager = mqttify_core::MqttManager::new(emitter);

            app.manage(AppState {
                manager: Arc::new(manager),
            });

            Ok(())
        })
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
                let app_handle = window.app_handle().clone();
                let manager = state.manager.clone();

                tauri::async_runtime::spawn(async move {
                    let _ = manager.disconnect().await;
                    app_handle.exit(0);
                });
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
