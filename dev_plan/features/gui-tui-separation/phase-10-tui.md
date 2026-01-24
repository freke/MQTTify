# Full TUI (Future)

Interactive terminal user interface built with [Ratatui](https://ratatui.rs/).

## Goals

- Full-featured MQTT client in the terminal
- Keyboard-driven workflow
- Share backend logic with GUI via `mqttify-core`
- Match GUI functionality where practical

## Design Principles

1. **Keyboard-first**: All actions accessible via keyboard
2. **Information density**: Show more data than GUI (terminal advantage)
3. **Minimal dependencies**: Only terminal-focused crates
4. **Familiar patterns**: vim/tmux-style navigation

## Proposed Layout

```
┌─────────────────────────────────────────────────────────────────────┐
│  MQTTify TUI                                    [Connected: broker] │
├─────────────────────┬───────────────────────────────────────────────┤
│ Subscriptions       │ Messages                                       │
│ ┌─────────────────┐ │ ┌─────────────────────────────────────────┐ │
│ │ sensors/#       │ │ │ Topic: sensors/office/temp               │ │
│ │ home/#          │ │ │ Payload: 22.5                            │ │
│ │ logs/#          │ │ │ Time: 14:32:05                           │ │
│ │                 │ │ ├─────────────────────────────────────────┤ │
│                     │ │ Topic: sensors/office/humidity            │ │
│ [+ Add Topic]      │ │ Payload: 65                               │ │
│                     │ │ Time: 14:32:06                           │ │
├─────────────────────┤ ├─────────────────────────────────────────────┤
│ History             │ Input                                          │
│ ┌─────────────────┐ │ ┌─────────────────────────────────────────┐ │
│ │ sensors/#       │ │ Topic: [________________________]         │ │
│ │ home/#          │ │ Payload: [________________________]       │ │
│                     │ │ QoS: [0 ▼] Retain: [ ]                   │ │
│                     │ │                        [Publish]         │ │
└─────────────────────┴───────────────────────────────────────────────┘
```

## Key Components

### Connection Manager

- Connect/disconnect from broker
- Profile selection (from shared config)
- Connection status indicator
- Auto-reconnect with visual feedback

### Subscription Panel

- List of active subscriptions
- Add/remove subscriptions
- QoS indicator per subscription
- Color-coded topics (optional)

### Message View

- Live message stream
- Topic tree view (toggle)
- History view for pinned topics
- Message details expansion
- Copy message/payload

### Publish Panel

- Topic input with validation
- Payload editor
- QoS selector (0, 1, 2)
- Retain toggle
- Publish history

### Settings Panel

- Connection settings
- Display preferences
- Keybindings reference

## Keybindings

| Key     | Action                          |
| ------- | ------------------------------- |
| `q`     | Quit                            |
| `c`     | Connect/Disconnect              |
| `a`     | Add subscription                |
| `d`     | Remove subscription             |
| `p`     | Open publish panel              |
| `t`     | Toggle view (live/tree/history) |
| `s`     | Open settings                   |
| `j/k`   | Navigate messages (vim-style)   |
| `Enter` | Expand message                  |
| `y`     | Copy selected message           |
| `/`     | Search/filter                   |
| `?`     | Show keybindings                |
| `Esc`   | Close panel / Cancel            |

## Dependencies

```toml
# mqttify-tui/Cargo.toml
[dependencies]
mqttify-core = { path = "../mqttify-core" }
ratatui = "0.29"
crossterm = "0.28"
tokio = { version = "1", features = ["full"] }
clap = { version = "4", features = ["derive"] }
anyhow = "1"
```

## Implementation Phases

### Phase A: Basic Structure

1. Project setup with ratatui
2. Connection form
3. Subscription list
4. Basic message display

### Phase B: Full Features

5. Message view modes (live/tree/history)
6. Publish panel
7. History view
8. Settings panel

### Phase C: Polish

9. Keybindings
10. Search/filter
11. Copy functionality
12. Color themes

## Estimated Effort

| Phase                    | Time             |
| ------------------------ | ---------------- |
| Phase A: Basic Structure | 4-5 hours        |
| Phase B: Full Features   | 4-5 hours        |
| Phase C: Polish          | 2-3 hours        |
| **Total**                | **~10-13 hours** |
