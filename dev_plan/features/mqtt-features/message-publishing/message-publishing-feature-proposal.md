# Message Publishing Feature Proposal

## Overview

This feature adds the ability to publish MQTT messages from the MQTTify client,
transforming it from a read-only subscriber to a full-featured MQTT client.
This addresses the biggest feature gap identified in the roadmap.

## Features

### 1. Publish Panel UI

- Topic input field with validation (no wildcards allowed for publish)
- Payload editor (textarea) with formatting options
- QoS selector (0, 1, 2) with tooltips explaining each level
- Retain toggle switch
- Send button with visual feedback
- Keyboard shortcut (Ctrl+Enter) for quick publishing

### 2. Backend Functionality

- New `publish` Tauri command that accepts:
  - Topic (string)
  - Payload (string)
  - QoS (0, 1, 2)
  - Retain (boolean)
- Topic syntax validation (reject wildcards: +, #)
- Payload size enforcement based on profile/max_packet_size_mb setting
- Structured success/error responses
- Integration with existing connection management

### 3. Message Display Enhancement

- Published messages appear in the Live View with a "sent" indicator
- Visual distinction between sent and received messages
- Timestamp formatting consistent with received messages

### 4. Integration with Existing Features

- Uses active connection profile for publishing
- Respects per-profile and global settings (QoS, timeouts, etc.)
- Works with connection status monitoring (won't allow publish when disconnected)
- Compatible with message persistence feature (if implemented)

## Implementation Plan

### Backend Changes (Rust)

#### 1. Data Structures

- No changes needed to existing types (Message, ConnectionProfile are sufficient)
- May add validation helpers for topic/payload

#### 2. Tauri Command Implementation

```rust
#[tauri::command]
async fn publish(
    topic: String,
    payload: String,
    qos: QoS,
    retain: bool,
    state: State<'_, AppState>
) -> Result<String, String> {
    // Validate topic (no wildcards)
    // Get active profile for size limits
    // Publish via MQTT client
    // Return success/error
}
```

#### 3. QoS Handling

- Map frontend QoS selection (0/1/2) to rumqttc::QoS enum
- Default to QoS 0 if not specified (matching current behavior)

#### 4. Error Handling

- Connection not established
- Invalid topic syntax
- Payload too large
- Publish operation failures

### Frontend Changes (Svelte/TypeScript)

#### 1. Stores

- No new stores strictly needed, but could add:
  - Publishing state (idle, sending, success, error)
  - Last published message metadata

#### 2. Components

- **PublishPanel.svelte**: Main publishing interface
  - Topic input with validation feedback
  - Payload editor (resizable textarea)
  - QoS selector (radio buttons or dropdown)
  - Retain toggle
  - Send button with loading state
  - Status indicator (success/error messages)

#### 3. UI Integration

- Position PublishPanel below subscription bar or as collapsible drawer
- PublishPanel should be visible when connected, hidden when disconnected
- Visual indication when publish is in progress

#### 4. Message Display Updates

- Modify MessageList or MessageItem to show sent/received distinction
- Add "sent" badge or different styling for published messages

### Configuration Integration

#### Per-Profile Settings (in Connection Form - Advanced)

No additional settings needed for publishing, as it uses:

- Active connection profile's host/port/client_id/auth
- Global QoS settings could be added if desired (currently hardcoded to QoS 0 in subscription)

#### Global Settings (in Settings Overlay)

- Default QoS for publishing (if we want to make it configurable)
- Default retain setting for publishing

## Implementation Order

1. **Backend Foundation**
   - Add `publish` Tauri command in lib.rs
   - Implement topic validation
   - Add payload size checking
   - Return appropriate success/error responses

2. **Backend Testing**
   - Unit tests for publish command
   - Integration tests with mocked MQTT broker
   - Verify QoS and retain flag handling

3. **Frontend Foundation**
   - Create PublishPanel component
   - Connect to Tauri publish command
   - Basic UI with topic, payload, QoS, retain

4. **Frontend Enhancements**
   - Add validation and feedback
   - Implement keyboard shortcut (Ctrl+Enter)
   - Add success/error messaging
   - Connect to connection status (disable when disconnected)

5. **Message Display Integration**
   - Update message display to show sent indicators
   - Ensure published messages appear in Live View

6. **End-to-End Testing**
   - Verify publish → subscribe → receive flow works
   - Test different QoS levels
   - Test retain flag behavior
   - Verify error conditions are handled properly

## Dependencies and Considerations

### Dependencies

- Uses existing `rumqttc` crate for MQTT operations
- Uses existing Tauri command infrastructure
- No new external dependencies required

### Performance Considerations

- Publishing is typically low-frequency compared to subscribing
- No special performance optimizations needed initially
- Should reuse existing connection and client infrastructure

### Security Considerations

- Topic validation prevents injection of wildcards in publish
- Payload size limits prevent memory exhaustion
- Reuses existing connection security (TLS, auth)

### UX Considerations

- Clear visual feedback when publishing succeeds/fails
- Obvious distinction between sent and received messages
- Intuitive QoS selection with explanations
- Keyboard accessibility (Ctrl+Enter shortcut)

## Testing Strategy

### Unit Tests

- Test topic validation (accept valid topics, reject wildcards)
- Test payload size limits
- Test QoS and retain parameter passing
- Test error conditions (not connected, invalid topic)

### Integration Tests

- Test publish command with actual MQTT broker (using testcontainers or similar)
- Verify messages are received correctly by subscribers
- Test different QoS levels deliver expected behavior
- Test retain flag functionality

### Manual Tests

- Verify UI is intuitive and responsive
- Confirm keyboard shortcut works
- Check that published messages appear correctly in UI
- Test error handling (try to publish when disconnected)
- Verify integration with connection profiles

## Future Enhancements

1. **Payload Formatting**
   - JSON formatting/validation for payload editor
   - Hex/Base64 encoding options for binary payloads
   - Templates for common payload structures

2. **Publish History**
   - Save recently published topics/payloads for quick reuse
   - Ability to republish previous messages

3. **Advanced Publishing Features**
   - Scheduled publishing
   - Message rate limiting
   - Payload transformation (JSON to CSV, etc.)

4. **Batch Publishing**
   - Publish multiple messages at once
   - Import from file (CSV, JSON)

## Open Questions

1. Should we add per-profile default QoS/retain settings for publishing?
2. How should we handle very large payloads (chunking, rejection, etc.)?
3. Should publishing be allowed when connection status is "connecting" or only "connected"?
4. Should we add visual indicators for QoS levels in the message display?
5. Should we implement publish/subscribe symmetry (same UI patterns for both)?

This feature proposal addresses the critical gap of message publishing while integrating cleanly
with the existing architecture and laying groundwork for future enhancements.
