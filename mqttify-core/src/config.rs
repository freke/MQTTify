use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum PayloadMode {
    Full,
    HeadersOnly,
    TruncateOversized,
}

impl Default for PayloadMode {
    fn default() -> Self {
        PayloadMode::Full
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BufferConfig {
    #[serde(default = "default_payload_mode")]
    pub payload_mode: PayloadMode,
    #[serde(default = "default_max_messages")]
    pub max_messages: usize,
    #[serde(default = "default_max_size_bytes")]
    pub max_size_bytes: usize,
    #[serde(default = "default_max_message_size_bytes")]
    pub max_message_size_bytes: usize,
    #[serde(default = "default_batch_interval_ms")]
    pub batch_interval_ms: u64,
    #[serde(default = "default_max_batch_size")]
    pub max_batch_size: usize,
}

impl Default for BufferConfig {
    fn default() -> Self {
        BufferConfig {
            payload_mode: default_payload_mode(),
            max_messages: default_max_messages(),
            max_size_bytes: default_max_size_bytes(),
            max_message_size_bytes: default_max_message_size_bytes(),
            batch_interval_ms: default_batch_interval_ms(),
            max_batch_size: default_max_batch_size(),
        }
    }
}

impl BufferConfig {
    pub fn should_store_payload(&self, size: usize) -> bool {
        match self.payload_mode {
            PayloadMode::Full => true,
            PayloadMode::HeadersOnly => false,
            PayloadMode::TruncateOversized => size <= self.max_message_size_bytes,
        }
    }

    pub fn is_oversized(&self, size: usize) -> bool {
        match self.payload_mode {
            PayloadMode::Full => false,
            PayloadMode::HeadersOnly => false,
            PayloadMode::TruncateOversized => size > self.max_message_size_bytes,
        }
    }
}

fn default_payload_mode() -> PayloadMode {
    PayloadMode::Full
}

fn default_max_messages() -> usize {
    5000
}

fn default_max_size_bytes() -> usize {
    10 * 1024 * 1024
}

fn default_max_message_size_bytes() -> usize {
    1024 * 1024
}

fn default_batch_interval_ms() -> u64 {
    500
}

fn default_max_batch_size() -> usize {
    1000
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GlobalSettings {
    #[serde(default)]
    pub connection: ConnectionSettings,
}

impl Default for GlobalSettings {
    fn default() -> Self {
        GlobalSettings {
            connection: ConnectionSettings::default(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConnectionSettings {
    #[serde(default = "default_reconnect")]
    pub reconnect: bool,
    #[serde(default = "default_reconnect_delay")]
    pub reconnect_delay_secs: u64,
    #[serde(default = "default_connect_timeout")]
    pub connect_timeout_secs: u64,
}

impl Default for ConnectionSettings {
    fn default() -> Self {
        ConnectionSettings {
            reconnect: default_reconnect(),
            reconnect_delay_secs: default_reconnect_delay(),
            connect_timeout_secs: default_connect_timeout(),
        }
    }
}

fn default_reconnect() -> bool {
    true
}

fn default_reconnect_delay() -> u64 {
    1
}

fn default_connect_timeout() -> u64 {
    10
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct DropStats {
    pub messages: usize,
    pub bytes: usize,
    pub reason: DropReason,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub enum DropReason {
    #[default]
    BufferFull,
    MessageTooLarge,
    BatchSizeExceeded,
}
