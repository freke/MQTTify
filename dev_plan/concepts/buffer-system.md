# Buffer System

Message buffering, overflow handling, and payload management.

## Overview

The buffer system handles:

- Incoming MQTT message buffering
- Payload truncation/filtering based on settings
- Overflow handling (drop oldest messages)
- Drop notifications to frontends

## BufferConfig

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BufferConfig {
    /// How to handle payloads
    pub payload_mode: PayloadMode,
    /// Maximum number of messages to buffer
    pub max_messages: usize,
    /// Maximum total buffer size in bytes
    pub max_size_bytes: usize,
    /// Maximum single message size in bytes
    pub max_message_size_bytes: usize,
    /// Batch emit interval in milliseconds
    pub batch_interval_ms: u64,
    /// Maximum messages per batch
    pub max_batch_size: usize,
}

impl Default for BufferConfig {
    fn default() -> Self {
        Self {
            payload_mode: PayloadMode::Full,
            max_messages: 5000,
            max_size_bytes: 10 * 1024 * 1024,  // 10MB
            max_message_size_bytes: 1024 * 1024, // 1MB
            batch_interval_ms: 500,
            max_batch_size: 1000,
        }
    }
}
```

## PayloadMode

Controls how message payloads are handled.

```rust
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum PayloadMode {
    /// Store full payload (default)
    Full,
    /// Drop all payloads, keep headers only
    HeadersOnly,
    /// Drop payloads exceeding max_message_size_bytes
    TruncateOversized,
}
```

### Payload Behavior

| PayloadMode         | Payload      | `is_oversized` | `original_size` |
| ------------------- | ------------ | -------------- | --------------- |
| `Full`              | Full         | Never          | Yes             |
| `HeadersOnly`       | Empty (`""`) | Never          | Yes             |
| `TruncateOversized` | If < max     | If > max       | Yes             |

### When Payload is Dropped

| Mode                | Message < max_size | Message > max_size |
| ------------------- | ------------------ | ------------------ |
| `Full`              | Full payload       | Full payload       |
| `HeadersOnly`       | Empty              | Empty              |
| `TruncateOversized` | Full payload       | Empty              |

## MqttMessage

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MqttMessage {
    /// Unique message identifier
    pub id: String,
    /// MQTT topic path
    pub topic: String,
    /// Message payload (empty if dropped)
    pub payload: String,
    /// Unix timestamp in milliseconds
    pub timestamp: u64,
    /// True if payload was truncated (TruncateOversized mode)
    pub is_oversized: bool,
    /// Original payload size in bytes
    pub original_size: usize,
}
```

## Overflow Handling

### Flow Diagram

```
┌─────────────────────────────────────────────┐
│              Message Received                  │
└─────────────────────────────────────────────┘
                      │
                      ▼
          ┌─────────────────────────┐
          │ Check PayloadMode       │
          └─────────────────────────┘
                      │
         ┌────────────┼────────────┐
         │            │            │
         ▼            ▼            ▼
    ┌─────────┐ ┌─────────┐ ┌───────────┐
    │  Full   │ │Headers  │ │Truncate   │
    │         │ │Only     │ │Oversized  │
    └─────────┘ └─────────┘ └───────────┘
         │            │            │
         └────────────┼────────────┘
                      ▼
          ┌─────────────────────────┐
          │ Buffer has room?        │
          │ (count + size)          │
          └─────────────────────────┘
                      │
              ┌───────┴───────┐
              │               │
             YES              NO
              │               │
              ▼               ▼
        ┌─────────┐   ┌─────────────────┐
        │ Store   │   │ Drop oldest     │
        │ message │   │ until room      │
        └─────────┘   └─────────────────┘
                            │
                            ▼
                     ┌─────────────┐
                     │Store message │
                     └─────────────┘
                            │
                            ▼
                 ┌─────────────────────┐
                 │emit_dropped() event  │
                 │(if any dropped)      │
                 └─────────────────────┘
```

### Overflow Actions

| Scenario               | Action                    | Notification |
| ---------------------- | ------------------------- | ------------ |
| Message > max_size     | Drop payload, keep header | Yes          |
| Buffer full (count)    | Drop oldest messages      | Yes          |
| Buffer full (size)     | Drop oldest messages      | Yes          |
| Batch > max_batch_size | Truncate batch            | Yes          |

## Drop Notifications

### DropStats

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DropStats {
    /// Number of messages dropped
    pub messages: usize,
    /// Total bytes dropped
    pub bytes: usize,
    /// Primary reason for drops
    pub reason: DropReason,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum DropReason {
    /// Buffer reached max capacity
    BufferFull,
    /// Single message exceeded max size
    MessageTooLarge,
    /// Batch size exceeded
    BatchSizeExceeded,
}
```

### Frontend Display

#### GUI Status Bar

```
┌─────────────────────────────────────────────────────────────────────┐
│ ● Connected to broker:1883    │ 📦 4,521/5,000 msgs │ ⚠️ 3 dropped │
└─────────────────────────────────────────────────────────────────────┘
```

#### CLI (verbose mode)

```
[WARN] Dropped 10 messages due to buffer overflow
[WARN] Largest message dropped: sensors/data (2.1MB payload)
```

## Default Values

| Setting                  | Default | CLI Flag             |
| ------------------------ | ------- | -------------------- |
| `payload_mode`           | `full`  | `--payload-mode`     |
| `max_messages`           | 5000    | `--max-messages`     |
| `max_size_bytes`         | 10MB    | `--max-size`         |
| `max_message_size_bytes` | 1MB     | `--max-message-size` |
| `batch_interval_ms`      | 500     | `--batch-interval`   |
| `max_batch_size`         | 1000    | `--max-batch-size`   |

## CLI Usage

```bash
# Use profile defaults
mqttify-cli --profile "sensors" --topic "sensors/#"

# Override specific settings
mqttify-cli --profile "sensors" --topic "sensors/#" --payload-mode headers-only

# Manual configuration
mqttify-cli --host localhost --topic "test/#" --payload-mode truncate-oversized --max-messages 1000
```

## GUI Settings

```json
{
  "buffer": {
    "payloadMode": "full",
    "maxMessages": 5000,
    "maxSizeBytes": 10485760,
    "maxMessageSizeBytes": 1048576,
    "batchIntervalMs": 500,
    "maxBatchSize": 1000
  }
}
```
