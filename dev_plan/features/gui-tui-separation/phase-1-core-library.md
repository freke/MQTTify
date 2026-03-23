# Core Library Extraction

Extract `mqttify-core` as a pure Rust library with no Tauri/WebView dependencies.

## Goals

1. Create reusable core library (`mqttify-core`)
2. Define `EventEmitter` trait for UI communication
3. Wrap MQTT logic in `MqttManager` struct
4. Enable CLI, TUI, and GUI to share backend logic
5. Set up workspace for multi-binary distribution

## Workspace Structure

```
mqttify/
├── Cargo.toml              # Workspace root
├── mqttify-core/          # Core library
│   ├── src/
│   │   ├── lib.rs
│   │   ├── types.rs
│   │   ├── state.rs
│   │   ├── events.rs
│   │   └── mqtt.rs
│   └── Cargo.toml
│
├── mqttify-cli/            # CLI binary
│   ├── src/main.rs
│   └── Cargo.toml
│
├── mqttify-tui/            # TUI binary (Phase 10)
│   ├── src/main.rs
│   └── Cargo.toml
│
└── mqttify-gui/           # Tauri GUI (current app)
    ├── src-tauri/
    └── src/
```

## Workspace Cargo.toml

```toml
# Cargo.toml (workspace root)
[workspace]
resolver = "2"
members = [
    "mqttify-core",
    "mqttify-cli",
    "mqttify-tui",
    "mqttify-gui/src-tauri",
]

[workspace.package]
version = "0.1.0"
edition = "2021"
authors = ["MQTTify Team"]

[workspace.dependencies]
rumqttc = "0.25"
tokio = { version = "1", features = ["full"] }
serde = { version = "1", features = ["derive"] }
serde_json = "1"
rustls = { version = "0.23", features = ["ring"] }
```

## Core Library Structure

```
mqttify-core/src/
├── lib.rs           # Public API exports
├── types.rs         # MqttMessage, TopicNode, ConnectionProfile
├── config.rs        # BufferConfig, PayloadMode, GlobalSettings
├── events.rs        # EventEmitter trait, DropStats
├── mqtt.rs          # MqttManager implementation
└── state.rs         # Internal state management
```

## Key Types

```rust
// Payload mode: how to handle message payloads
pub enum PayloadMode {
    Full,           // Store full payload
    HeadersOnly,    // Drop all payloads, keep headers
    TruncateOversized,  // Drop oversized payloads
}

// Buffer configuration
pub struct BufferConfig {
    pub payload_mode: PayloadMode,
    pub max_messages: usize,
    pub max_size_bytes: usize,
    pub max_message_size_bytes: usize,
    pub batch_interval_ms: u64,
    pub max_batch_size: usize,
}

// EventEmitter: implemented by frontends
pub trait EventEmitter: Send + Sync {
    fn emit_status(&self, status: &ConnectionStatus);
    fn emit_messages(&self, messages: &[MqttMessage]);
    fn emit_tree(&self, tree: &TopicNode);
    fn emit_pinned_topics(&self, topics: &[String]);
    fn emit_subscriptions(&self, topics: &[String]);
    fn emit_dropped(&self, stats: &DropStats);
}
```

## EventEmitter Trait

```rust
// events.rs
use crate::types::{ConnectionStatus, MqttMessage, TopicNode};

pub trait EventEmitter: Send + Sync {
    fn emit_status(&self, status: &ConnectionStatus);
    fn emit_messages(&self, messages: &[MqttMessage]);
    fn emit_tree(&self, tree: &TopicNode);
    fn emit_pinned_topics(&self, topics: &[String]);
    fn emit_subscriptions(&self, topics: &[String]);
}
```

## MqttManager API

```rust
// mqtt.rs
pub struct MqttManager {
    emitter: Arc<dyn EventEmitter>,
    state: Arc<SharedState>,
}

impl MqttManager {
    pub fn new(emitter: Arc<dyn EventEmitter>) -> Self;

    // Connection
    pub async fn connect(&self, config: MqttConfig) -> Result<(), String>;
    pub async fn disconnect(&self) -> Result<(), String>;
    pub fn is_connected(&self) -> bool;

    // Subscription
    pub async fn subscribe(&self, topic: &str) -> Result<(), String>;
    pub async fn unsubscribe(&self, topic: &str) -> Result<(), String>;
    pub fn get_subscriptions(&self) -> Vec<String>;

    // History
    pub async fn pin_topic(&self, topic: &str) -> Result<(), String>;
    pub async fn unpin_topic(&self, topic: &str) -> Result<(), String>;
    pub async fn get_history(&self, topic: &str) -> Vec<MqttMessage>;
    pub fn get_pinned_topics(&self) -> Vec<String>;

    // Profiles
    pub fn get_profiles(&self) -> Vec<ConnectionProfile>;
    pub async fn save_profile(&self, profile: ConnectionProfile) -> Result<(), String>;
    pub async fn delete_profile(&self, id: &str) -> Result<(), String>;
}
```

## Dependencies

```toml
# mqttify-core/Cargo.toml
[package]
name = "mqttify-core"
version.workspace = true
edition.workspace = true

[dependencies]
rumqttc = { workspace = true }
tokio = { workspace = true }
serde = { workspace = true }
serde_json = { workspace = true }
rustls = { workspace = true }
rustls-native-certs = "0.8"
```

## Binary Crate Dependencies

```toml
# mqttify-cli/Cargo.toml
[package]
name = "mqttify-cli"
version.workspace = true
edition.workspace = true

[[bin]]
name = "mqttify"
path = "src/main.rs"

[dependencies]
mqttify-core = { path = "../mqttify-core" }
clap = { version = "4", features = ["derive"] }
anyhow = "1"
tokio = { workspace = true }
```

## Size Optimization

Apply to all binaries:

```toml
[profile.release]
strip = true
opt-level = "z"
lto = true
codegen-units = 1
panic = "abort"
```

## Implementation Steps

1. Create workspace `Cargo.toml` at root
2. Create `mqttify-core` crate structure
3. Move type definitions to `types.rs`
4. Move state to `state.rs`
5. Define `EventEmitter` trait in `events.rs`
6. Wrap MQTT logic in `MqttManager` struct
7. Export public API in `lib.rs`
8. Create `mqttify-cli` crate stub
9. Create `mqttify-tui` crate stub
10. Create `mqttify-gui` symlink/update from current src-tauri
11. Verify all builds work

## Estimated Effort

| Step                       | Time         |
| -------------------------- | ------------ |
| Create workspace structure | 30 min       |
| Move types                 | 1 hour       |
| Move state                 | 30 min       |
| Define EventEmitter        | 1 hour       |
| Wrap MqttManager           | 2 hours      |
| Create binary crates       | 1 hour       |
| Update/refactor Tauri app  | 2 hours      |
| **Total**                  | **~8 hours** |
