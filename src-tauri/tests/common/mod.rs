use std::sync::{Arc, Mutex};
use std::time::Duration;
use serial_test::serial;
use tokio::time::sleep;
use tauri::test::MockRuntime;

use mqttify_lib::{MqttConfig, SharedState, AppState};

/// Test state for integration testing
pub struct TestState {
    pub state: AppState,
    pub runtime: MockRuntime,
}

impl TestState {
    pub fn new() -> Self {
        let shared_state = Arc::new(SharedState {
            client: Mutex::new(None),
            connected: Mutex::new(false),
            message_buffer: Mutex::new(Vec::new()),
            topic_tree: Mutex::new(mqttify_lib::TopicNode::new("root".to_string())),
            subscribed_topics: Mutex::new(Vec::new()),
            pinned_topics: Mutex::new(Vec::new()),
            history: Mutex::new(std::collections::BTreeMap::new()),
            connection_profiles: Mutex::new(Vec::new()),
            active_profile_id: Mutex::new(None),
        });

        Self {
            state: AppState(shared_state),
            runtime: MockRuntime::new(),
        }
    }

    pub async fn connect(&self, config: MqttConfig) -> Result<String, String> {
        use tauri::Manager;
        let app_handle = self.runtime.app_handle();

        mqttify_lib::connect(config, tauri::State::from(&self.state), app_handle).await
    }

    pub async fn disconnect(&self) -> Result<String, String> {
        mqttify_lib::disconnect(tauri::State::from(&self.state)).await
    }

    pub async fn subscribe(&self, topic: String) -> Result<String, String> {
        mqttify_lib::subscribe(topic, tauri::State::from(&self.state)).await
    }

    pub async fn unsubscribe(&self, topic: String) -> Result<String, String> {
        mqttify_lib::unsubscribe(topic, tauri::State::from(&self.state)).await
    }

    pub fn is_connected(&self) -> bool {
        *self.state.0.connected.lock().unwrap()
    }

    pub fn get_subscribed_topics(&self) -> Vec<String> {
        self.state.0.subscribed_topics.lock().unwrap().clone()
    }

    pub fn cleanup(&self) {
        // Reset state
        *self.state.0.client.lock().unwrap() = None;
        *self.state.0.connected.lock().unwrap() = false;
        self.state.0.message_buffer.lock().unwrap().clear();
        self.state.0.subscribed_topics.lock().unwrap().clear();
        *self.state.0.topic_tree.lock().unwrap() = mqttify_lib::TopicNode::new("root".to_string());
    }
}