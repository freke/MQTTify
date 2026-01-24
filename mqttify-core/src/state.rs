use std::collections::BTreeMap;
use std::sync::Mutex;

use crate::config::BufferConfig;
use crate::types::{ConnectionProfile, MqttMessage, TopicNode};

pub struct SharedState {
    pub client: Mutex<Option<rumqttc::AsyncClient>>,
    pub connected: Mutex<bool>,
    pub message_buffer: Mutex<Vec<MqttMessage>>,
    pub topic_tree: Mutex<TopicNode>,
    pub subscribed_topics: Mutex<Vec<String>>,
    pub pinned_topics: Mutex<Vec<String>>,
    pub history: Mutex<BTreeMap<String, Vec<MqttMessage>>>,
    pub connection_profiles: Mutex<Vec<ConnectionProfile>>,
    pub active_profile_id: Mutex<Option<String>>,
    pub buffer_config: Mutex<BufferConfig>,
}

impl SharedState {
    pub fn new() -> Self {
        SharedState {
            client: Mutex::new(None),
            connected: Mutex::new(false),
            message_buffer: Mutex::new(Vec::new()),
            topic_tree: Mutex::new(TopicNode::new("root".to_string())),
            subscribed_topics: Mutex::new(Vec::new()),
            pinned_topics: Mutex::new(Vec::new()),
            history: Mutex::new(BTreeMap::new()),
            connection_profiles: Mutex::new(Vec::new()),
            active_profile_id: Mutex::new(None),
            buffer_config: Mutex::new(BufferConfig::default()),
        }
    }

    pub fn reset(&self) {
        if let Ok(mut connected) = self.connected.lock() {
            *connected = false;
        }
        if let Ok(mut buffer) = self.message_buffer.lock() {
            buffer.clear();
        }
        if let Ok(mut topics) = self.subscribed_topics.lock() {
            topics.clear();
        }
        if let Ok(mut pinned) = self.pinned_topics.lock() {
            pinned.clear();
        }
        if let Ok(mut history) = self.history.lock() {
            history.clear();
        }
        if let Ok(mut tree) = self.topic_tree.lock() {
            *tree = TopicNode::new("root".to_string());
        }
    }
}

impl Default for SharedState {
    fn default() -> Self {
        Self::new()
    }
}
