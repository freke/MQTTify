use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum ConnectionState {
    #[serde(rename = "disconnected")]
    Disconnected,
    #[serde(rename = "connecting")]
    Connecting,
    #[serde(rename = "connected")]
    Connected,
}

impl Default for ConnectionState {
    fn default() -> Self {
        ConnectionState::Disconnected
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConnectionStatus {
    pub status: ConnectionState,
    pub message: String,
    #[serde(default)]
    pub unexpected: bool,
    #[serde(default)]
    pub reconnect_attempt: Option<u32>,
}

impl Default for ConnectionStatus {
    fn default() -> Self {
        ConnectionStatus {
            status: ConnectionState::Disconnected,
            message: String::new(),
            unexpected: false,
            reconnect_attempt: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MqttMessage {
    pub id: String,
    pub topic: String,
    pub payload: String,
    pub timestamp: u64,
    #[serde(default)]
    pub is_oversized: bool,
    #[serde(default)]
    pub original_size: usize,
}

impl MqttMessage {
    pub fn new(topic: String, payload: String, id: String) -> Self {
        let timestamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis() as u64;
        let original_size = payload.len();

        MqttMessage {
            id,
            topic,
            payload,
            timestamp,
            is_oversized: false,
            original_size,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct TopicNode {
    pub name: String,
    #[serde(default)]
    pub latest_message: Option<MqttMessage>,
    #[serde(default)]
    pub children: BTreeMap<String, TopicNode>,
    #[serde(default)]
    pub has_oversized: bool,
    #[serde(default)]
    pub message_count: u64,
}

impl TopicNode {
    pub fn new(name: String) -> Self {
        TopicNode {
            name,
            latest_message: None,
            children: BTreeMap::new(),
            has_oversized: false,
            message_count: 0,
        }
    }

    pub fn insert_message(&mut self, topic_path: &[&str], message: MqttMessage) {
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

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConnectionProfile {
    pub id: String,
    pub name: String,
    pub host: String,
    pub port: u16,
    #[serde(default = "default_client_id")]
    pub client_id: String,
    #[serde(default)]
    pub username: Option<String>,
    #[serde(default)]
    pub password: Option<String>,
    #[serde(default)]
    pub use_tls: bool,
    #[serde(default = "default_keep_alive")]
    pub keep_alive: u64,
    #[serde(default = "default_max_packet_size")]
    pub max_packet_size_mb: usize,
    pub created_at: u64,
    #[serde(default)]
    pub last_used: Option<u64>,
    #[serde(default)]
    pub is_active: bool,
    #[serde(default)]
    pub override_global_settings: bool,
    #[serde(default = "default_reconnect")]
    pub reconnect: bool,
    #[serde(default)]
    pub reconnect_attempts: u32,
    #[serde(default = "default_reconnect_delay")]
    pub reconnect_delay_secs: u64,
    #[serde(default = "default_reconnect_max_delay")]
    pub reconnect_max_delay_secs: u64,
    #[serde(default = "default_connect_timeout")]
    pub connect_timeout_secs: u64,
}

impl ConnectionProfile {
    pub fn new(id: String, name: String, host: String, port: u16) -> Self {
        let created_at = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_secs();

        ConnectionProfile {
            id,
            name,
            host,
            port,
            client_id: default_client_id(),
            username: None,
            password: None,
            use_tls: false,
            keep_alive: default_keep_alive(),
            max_packet_size_mb: default_max_packet_size(),
            created_at,
            last_used: None,
            is_active: false,
            override_global_settings: false,
            reconnect: default_reconnect(),
            reconnect_attempts: 0,
            reconnect_delay_secs: default_reconnect_delay(),
            reconnect_max_delay_secs: default_reconnect_max_delay(),
            connect_timeout_secs: default_connect_timeout(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MqttConfig {
    pub host: String,
    pub port: u16,
    pub client_id: String,
    #[serde(default = "default_max_packet_size")]
    pub max_packet_size_mb: usize,
    #[serde(default)]
    pub username: Option<String>,
    #[serde(default)]
    pub password: Option<String>,
    #[serde(default)]
    pub use_tls: bool,
    #[serde(default = "default_keep_alive")]
    pub keep_alive: u64,
    #[serde(default = "default_reconnect")]
    pub reconnect: bool,
    #[serde(default)]
    pub reconnect_attempts: u32,
    #[serde(default = "default_reconnect_delay")]
    pub reconnect_delay_secs: u64,
    #[serde(default = "default_reconnect_max_delay")]
    pub reconnect_max_delay_secs: u64,
    #[serde(default = "default_connect_timeout")]
    pub connect_timeout_secs: u64,
}

impl From<&ConnectionProfile> for MqttConfig {
    fn from(profile: &ConnectionProfile) -> Self {
        MqttConfig {
            host: profile.host.clone(),
            port: profile.port,
            client_id: profile.client_id.clone(),
            max_packet_size_mb: profile.max_packet_size_mb,
            username: profile.username.clone(),
            password: profile.password.clone(),
            use_tls: profile.use_tls,
            keep_alive: profile.keep_alive,
            reconnect: profile.reconnect,
            reconnect_attempts: profile.reconnect_attempts,
            reconnect_delay_secs: profile.reconnect_delay_secs,
            reconnect_max_delay_secs: profile.reconnect_max_delay_secs,
            connect_timeout_secs: profile.connect_timeout_secs,
        }
    }
}

fn default_client_id() -> String {
    "mqttify".to_string()
}

fn default_keep_alive() -> u64 {
    60
}

fn default_max_packet_size() -> usize {
    10
}

fn default_reconnect() -> bool {
    true
}

fn default_reconnect_delay() -> u64 {
    1
}

fn default_reconnect_max_delay() -> u64 {
    60
}

fn default_connect_timeout() -> u64 {
    10
}
