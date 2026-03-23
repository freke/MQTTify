# Communication Architecture

How `mqttify-core` communicates with frontends (CLI, TUI, GUI).

## Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     mqttify-core                            │
│  ┌─────────────────────────────────────────────────────┐ │
│  │                   MqttManager                          │ │
│  │                                                     │ │
│  │  emitter: Arc<dyn EventEmitter>                      │ │
│  │  config: BufferConfig                                 │ │
│  │  profile: ConnectionProfile                          │ │
│  └─────────────────────────────────────────────────────┘ │
│                          │                                │
│                          ▼                                │
│  ┌─────────────────────────────────────────────────────┐ │
│  │              Batch Processor                          │ │
│  │  • recv_many() for efficient draining              │ │
│  │  • Configurable interval (default: 500ms)          │ │
│  │  • Drop oldest on overflow                         │ │
│  └─────────────────────────────────────────────────────┘ │
│                          │                                │
│                          ▼                                │
│  ┌─────────────────────────────────────────────────────┐ │
│  │              EventEmitter Trait                       │ │
│  │  emit_status(), emit_messages(), emit_tree(),      │ │
│  │  emit_pinned_topics(), emit_subscriptions(),       │ │
│  │  emit_dropped()                                    │ │
│  └─────────────────────────────────────────────────────┘ │
└──────────────────────────┬────────────────────────────────┘
                           │
     ┌─────────────────────┼─────────────────────┐
     │                     │                     │
     ▼                     ▼                     ▼
┌──────────┐        ┌──────────┐         ┌──────────┐
│  Tauri   │        │   CLI    │         │   TUI    │
│Emitter   │        │Emitter   │         │Emitter   │
└──────────┘        └──────────┘         └──────────┘
```

## EventEmitter Trait

```rust
pub trait EventEmitter: Send + Sync {
    fn emit_status(&self, status: &ConnectionStatus);
    fn emit_messages(&self, messages: &[MqttMessage]);
    fn emit_tree(&self, tree: &TopicNode);
    fn emit_pinned_topics(&self, topics: &[String]);
    fn emit_subscriptions(&self, topics: &[String]);
    fn emit_dropped(&self, stats: &DropStats);
}
```

## Frontend Implementations

| Frontend      | EventEmitter        | Output               |
| ------------- | ------------------- | -------------------- |
| **Tauri GUI** | `TauriEventEmitter` | `app.emit()`         |
| **CLI**       | `CliEventEmitter`   | JSON to stdout       |
| **TUI**       | `TuiEventEmitter`   | ratatui state update |

## Single Active Frontend

Only one frontend (CLI, TUI, or GUI) runs at a time with a shared backend. Multiple instances can run independently if needed.

## Performance Considerations

### Bottleneck Analysis

```
Message Flow Throughput

[MQTT Broker] ~1-100K msg/sec
     │
     ▼
[rumqttc event loop] ───────── Fast (Rust, async)
     │
     ▼
[Batch Processor] ─────────── Fast (μs-ms)
     │
     ▼
[Tauri Event Emit] ─────────── Moderate
     │
     ▼
[JSON Serialization] ───────── Fast (ms for large batches)
     │
     ▼
[WebView Render] ──────────── SLOWEST (10-60fps)
```

### Optimizations

| Optimization                | Purpose                                  |
| --------------------------- | ---------------------------------------- |
| `recv_many()`               | Efficient batch collection (2-3x faster) |
| Configurable batch interval | Balance latency vs throughput            |
| Buffer size limits          | Prevent memory explosion                 |
| Drop oldest on overflow     | Maintain recent data                     |
