# Message Persistence and Archiving Feature Proposal

## Overview

This feature adds the ability to save MQTT messages to files to reduce memory usage,
archive message history, and view old message logs.
Users can configure message persistence settings,
select time intervals for viewing messages,
and control how many messages appear in the live view.

## Features

### 1. Message Persistence to Reduce Memory Usage

- When enabled, messages are periodically saved to disk to prevent unbounded memory growth
- Messages are stored in a structured format (JSON) in the application data directory
- Users can enable/disable this feature in settings

### 2. Message Archiving on Disconnect

- When disconnecting from an MQTT broker, users can choose to save the current message history to a file
- Archives are stored with timestamps for easy identification
- Users can load and view these archived message logs later

### 3. Configurable Live View

- Users can set a time interval (e.g., last 5 minutes, last hour) for messages displayed in the live view
- Users can set a maximum number of messages to display in the live view
- Older messages outside the configured window are still persisted but not shown in live view

### 4. Message Filtering and Navigation

- Ability to jump to specific time ranges in persisted message logs
- Pagination controls for navigating large message histories
- Search/filter capabilities within message logs (planned for future enhancement)

## Implementation Plan

### Backend Changes (Rust)

#### 1. Data Structures

- Add persistence configuration to `ConnectionProfile` and global settings
- Define message storage format (JSON lines or similar)

#### 2. Message Manager Updates

- Modify `MqttManager` to optionally write messages to file
- Add methods for loading messages from file
- Implement circular buffer or file rotation for persistent storage

#### 3. Tauri Commands

- Add commands for enabling/disabling persistence
- Add commands for saving message history on disconnect
- Add commands for loading archived message logs
- Add commands for configuring live view parameters

#### 4. File Storage

- Determine appropriate storage location (app data directory)
- Implement file naming convention (timestamp-based)
- Handle file I/O errors gracefully

### Frontend Changes (Svelte/TypeScript)

#### 1. Stores

- Extend message store to support persistence configuration
- Add store for live view settings (time window, message limit)
- Add store for archived message logs

#### 2. Components

- Update Settings overlay with persistence configuration options
- Update Connection Form with per-profile persistence overrides
- Enhance MessageList component with filtering and pagination
- Add new component for viewing/loading archived logs

#### 3. UI Elements

- Toggle switches for enabling persistence
- Input fields for time intervals and message limits
- Button for manually archiving on disconnect
- Interface for browsing and loading archived logs

## Configuration Hierarchy

Following the existing pattern in the project:

```
Per-Profile Settings (highest priority)
    │
    └── If not set or default → Global Settings
              │
              └── If not set or default → Built-in defaults
```

### Global Settings (in Settings Overlay)

| Setting                 | Type   | Default     | Range/Options |
| ----------------------- | ------ | ----------- | ------------- |
| Enable Persistence      | Toggle | false       | -             |
| Persistence Interval    | Number | 300 (5 min) | 60-3600 sec   |
| Archive on Disconnect   | Toggle | true        | -             |
| Live View Time Window   | Number | 300 (5 min) | 60-3600 sec   |
| Live View Message Limit | Number | 1000        | 100-10000     |

### Per-Profile Settings (in Connection Form - Advanced)

| Setting                 | Type   | Default  | Override Label        |
| ----------------------- | ------ | -------- | --------------------- |
| Override Global         | Toggle | false    | "Use custom settings" |
| Enable Persistence      | Toggle | (global) | -                     |
| Persistence Interval    | Number | (global) | -                     |
| Archive on Disconnect   | Toggle | (global) | -                     |
| Live View Time Window   | Number | (global) | -                     |
| Live View Message Limit | Number | (global) | -                     |

## File Storage Format

Messages will be stored in JSON Lines format (.jsonl) for efficient appending and reading:

```json
{
    "timestamp": "2023-01-01T12:00:00Z",
    "topic": "sensors/temp",
    "payload": "25.5",
    "qos": 1,
    "retain": false
}
{
    "timestamp": "2023-01-01T12:00:01Z",
    "topic": "sensors/humidity",
    "payload": "60",
    "qos": 0,
    "retain": false
}
```

Each line is a valid JSON object representing a single MQTT message.

## Implementation Order

1. **Backend Foundation**
   - Add persistence configuration to data models
   - Implement basic file I/O for message storage
   - Add Tauri commands for persistence control

2. **Backend Enhancements**
   - Implement automatic saving based on intervals
   - Add archiving on disconnect functionality
   - Implement message loading from archives

3. **Frontend Foundation**
   - Add persistence settings to stores
   - Update Settings overlay UI
   - Update Connection Form UI

4. **Frontend Enhancements**
   - Enhance MessageList with filtering/pagination
   - Add archive viewing component
   - Implement live view time window/message limit

5. **Integration and Testing**
   - Connect frontend to backend persistence features
   - Write unit tests for new functionality
   - Write integration tests
   - Test end-to-end workflows

## Dependencies and Considerations

### Dependencies

- No new external dependencies required (uses existing file I/O capabilities)
- May need to add JSON serialization/deserialization helpers if not already present

### Performance Considerations

- File I/O operations should be batched to minimize disk access
- Consider using asynchronous file operations to avoid blocking the main thread
- Implement proper error handling for disk full, permission issues, etc.

### Security Considerations

- Validate file paths to prevent directory traversal attacks
- Consider encryption options for sensitive message data (future enhancement)
- Ensure proper file permissions on created files

### Storage Management

- Implement automatic cleanup of old message files based on age or size limits
- Provide UI for manually cleaning up message archives
- Consider compression options for older archives

## Testing Strategy

### Unit Tests

- Test message serialization/deserialization
- Test file I/O operations
- Test persistence configuration logic
- Test archiving functionality

### Integration Tests

- Test backend persistence with mocked file system
- Test frontend persistence UI interactions
- Test end-to-end message flow with persistence enabled/disabled

### Manual Tests

- Verify memory usage stays bounded with persistence enabled
- Verify message history is correctly saved and loaded
- Verify live view filtering works correctly
- Verify archiving on disconnect works as expected

## Future Enhancements

1. **Message Search**: Add full-text search capabilities within message logs
2. **Export Options**: Allow exporting message logs in various formats (CSV, etc.)
3. **Compression**: Automatically compress old message archives
4. **Encryption**: Optional encryption for stored message data
5. **Remote Storage**: Option to save message logs to cloud storage services
6. **Analytics**: Basic statistics and visualization of message patterns

## Open Questions

1. What should be the default persistence interval?
2. Should we implement file rotation or single growing files?
3. How should we handle extremely high message rates (thousands per second)?
4. Should we differentiate between different types of messages (commands vs telemetry)?
5. What metadata should we store with each message beyond the basics?

This feature proposal addresses the user's request for reducing memory usage
through message persistence while adding valuable archiving and viewing capabilities
that enhance the overall MQTTify experience.
