# MQTTify Development Roadmap

_Inspired by [MQTT Explorer](https://mqtt-explorer.com/) • Last updated: 2026-03-20_

## Phase Overview

| Phase    | Name                              | Status      | Feature Group                                        |
| -------- | --------------------------------- | ----------- | ---------------------------------------------------- |
| Phase 0  | Initial Setup                     | ✅ Complete | -                                                    |
| Phase 1  | Core Library Extraction           | 📋 Proposed | [gui-tui-separation](./features/gui-tui-separation/) |
| Phase 2  | CLI                               | 📋 Proposed | [gui-tui-separation](./features/gui-tui-separation/) |
| Phase 3  | Message Publishing                | 📋 Proposed | [mqtt-features](./features/mqtt-features/)           |
| Phase 4  | Payload Intelligence              | 📋 Proposed | [mqtt-features](./features/mqtt-features/)           |
| Phase 5  | Search, Filter & Topic Management | 📋 Proposed | [mqtt-features](./features/mqtt-features/)           |
| Phase 6  | Data Visualization                | 📋 Proposed | [ui-features](./features/ui-features/)               |
| Phase 7  | UX & Polish                       | 📋 Proposed | [ui-features](./features/ui-features/)               |
| Phase 8  | Advanced Protocol Support         | 📋 Proposed | [platform](./features/platform/)                     |
| Phase 9  | Platform & Distribution           | 📋 Proposed | [platform](./features/platform/)                     |
| Phase 10 | TUI                               | 📋 Proposed | [gui-tui-separation](./features/gui-tui-separation/) |

## Feature Groups

| Group                                                | Description                 | Phases   |
| ---------------------------------------------------- | --------------------------- | -------- |
| [gui-tui-separation](./features/gui-tui-separation/) | CLI, TUI, Core Library      | 1, 2, 10 |
| [mqtt-features](./features/mqtt-features/)           | Publishing, Payload, Search | 3, 4, 5  |
| [ui-features](./features/ui-features/)               | Visualization, UX           | 6, 7     |
| [platform](./features/platform/)                     | Protocols, Distribution     | 8, 9     |

## Phase Summaries

### Phase 0 — Initial Setup ✅

Basic MQTT client with connect/subscribe/disconnect, profiles, message views, topic pinning.

### Phase 1 — Core Library Extraction (~10h)

Extract `mqttify-core` as a pure Rust library. Set up workspace for CLI, TUI, GUI binaries.

**Key Features**: EventEmitter trait, Buffer System, Profile System

### Phase 2 — CLI (~4h)

Non-interactive MQTT subscriber. Output JSON messages to stdout. Reuse profiles from config.

**Usage**: `mqttify-cli --profile "home" --topic "sensors/#"`

### Phase 3 — Message Publishing

Add publish capability. Status events, auto-reconnect, connection timeout.

### Phase 4 — Payload Intelligence

Auto-detect JSON/Hex/Base64 formatting. Diff view. Copy & export.

### Phase 5 — Search, Filter & Topic Management

Global search bar. Message filtering. Topic deletion. Subscription QoS.

### Phase 6 — Data Visualization

Numeric sparklines. Statistics panel.

### Phase 7 — UX & Polish

Connection health. Light theme. Toast notifications. Virtual scrolling.

### Phase 8 — Advanced Protocol Support

MQTT v5. WebSocket transport. mTLS authentication.

### Phase 9 — Platform & Distribution

CI/CD. Cross-platform builds. Auto-update. Profile persistence.

### Phase 10 — TUI (~10-13h)

Interactive ratatui interface. Keyboard-driven workflow.

---

## Shared Concepts

Cross-cutting technical concepts:

| Concept       | Document                                                 |
| ------------- | -------------------------------------------------------- |
| Buffer System | [concepts/buffer-system.md](./concepts/buffer-system.md) |
| Communication | [concepts/communication.md](./concepts/communication.md) |
| Configuration | [concepts/configuration.md](./concepts/configuration.md) |

## Execution Order

| Priority | Phase       | Name                 | Rationale                 |
| -------- | ----------- | -------------------- | ------------------------- |
| 1        | Phase 1     | Core Library         | Foundation for all phases |
| 2        | Phase 2     | CLI                  | Enables integration tests |
| 3        | Phase 3     | Message Publishing   | Core MQTT functionality   |
| 4+       | Phases 4-10 | Feature enhancements | Continue building         |
