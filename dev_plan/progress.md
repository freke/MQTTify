# MQTTify Development Progress

_Tracking sheet for roadmap execution • Started: 2026-03-20_

---

## Completed Phases

### Phase 0: Initial Setup ✅

- Basic MQTT client with connect/subscribe/disconnect
- Connection profiles (CRUD)
- Message display (live, tree, history)
- Topic pinning
- Settings overlay

---

## Phase 1 — Core Library Extraction

> **Details**: [features/gui-tui-separation/](./features/gui-tui-separation/)

**Effort**: ~10 hours

### Tasks

- [ ] Create workspace `Cargo.toml` at root
- [ ] Create `mqttify-core` crate
- [ ] Move types to `types.rs`
- [ ] Move state to `state.rs`
- [ ] Define `EventEmitter` trait
- [ ] Decide config file format (TOML recommended)
- [ ] Implement Buffer System
- [ ] Implement Profile Config (serde with chosen format)
- [ ] Wrap MQTT logic in `MqttManager`
- [ ] Update Tauri app to use core library
- [ ] Verify all builds work

---

## Phase 2 — CLI

> **Details**: [features/gui-tui-separation/](./features/gui-tui-separation/)

**Effort**: ~4 hours

### Tasks

- [ ] Create `mqttify-cli` crate
- [ ] Argument parsing (clap)
- [ ] MQTT connection and subscription
- [ ] Profile loading from config (use chosen format)
- [ ] JSON output to stdout (machine-readable)
- [ ] Error handling and exit codes

---

## Phase 3 — Message Publishing

> **Details**: [features/mqtt-features/](./features/mqtt-features/)

### Tasks

- [ ] Backend `publish` Tauri command
- [ ] Topic syntax validation
- [ ] Publish panel UI
- [ ] Status event emissions
- [ ] Auto-reconnect logic
- [ ] Connection timeout

---

## Phase 4 — Payload Intelligence

> **Details**: [features/mqtt-features/](./features/mqtt-features/)

### Tasks

- [ ] JSON auto-detection + pretty-print
- [ ] Hex / Base64 toggle view
- [ ] Diff view
- [ ] Copy payload / topic buttons
- [ ] Export history

---

## Phase 5 — Search, Filter & Topic Management

> **Details**: [features/mqtt-features/](./features/mqtt-features/)

### Tasks

- [ ] Global topic search bar
- [ ] Message filter
- [ ] Topic deletion
- [ ] Per-subscription QoS

---

## Phase 6 — Data Visualization

> **Details**: [features/ui-features/](./features/ui-features/)

### Tasks

- [ ] Numeric payload detection
- [ ] Sparkline charts
- [ ] Statistics panel

---

## Phase 7 — UX & Polish

> **Details**: [features/ui-features/](./features/ui-features/)

### Tasks

- [ ] Connection health indicator
- [ ] Light theme
- [ ] Toast notifications
- [ ] Virtual scrolling

---

## Phase 8 — Advanced Protocol Support

> **Details**: [features/platform/](./features/platform/)

### Tasks

- [ ] MQTT v5 support
- [ ] WebSocket transport
- [ ] Client certificate auth (mTLS)

---

## Phase 9 — Platform & Distribution

> **Details**: [features/platform/](./features/platform/)

### Tasks

- [ ] CI/CD pipeline
- [ ] Cross-platform builds
- [ ] Auto-update
- [ ] Profile persistence

---

## Phase 10 — TUI

> **Details**: [features/gui-tui-separation/](./features/gui-tui-separation/)

**Effort**: ~10-13 hours

### Tasks

- [ ] Create `mqttify-tui` crate
- [ ] Connection manager
- [ ] Subscription panel
- [ ] Message view
- [ ] Publish panel
- [ ] Keybindings

---

## Feature Groups

| Group                                                | Features                    | Phases   |
| ---------------------------------------------------- | --------------------------- | -------- |
| [gui-tui-separation](./features/gui-tui-separation/) | Core Library, CLI, TUI      | 1, 2, 10 |
| [mqtt-features](./features/mqtt-features/)           | Publishing, Payload, Search | 3, 4, 5  |
| [ui-features](./features/ui-features/)               | Visualization, UX           | 6, 7     |
| [platform](./features/platform/)                     | Protocols, Distribution     | 8, 9     |
