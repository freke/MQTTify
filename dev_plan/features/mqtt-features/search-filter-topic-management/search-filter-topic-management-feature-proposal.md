# Search, Filter & Topic Management Feature Proposal

## Overview

This feature enhances MQTTify with powerful search capabilities,
message filtering, and improved topic management functionality.
This corresponds to Phase 3 in the development roadmap.

## Features

### 1. Topic Search

- Global search bar that filters the Topic Tree by path substring
- Real-time filtering as user types
- Highlighting of matching segments in topic names
- Ability to clear search and restore full tree view

### 2. Message Filtering

- Live View message filtering by topic or payload content
- Multiple filter types: exact match, substring, regex (optional)
- Filter persistence during session
- Clear indication when filtering is active
- Ability to apply multiple filters simultaneously (AND/OR logic)

### 3. Topic Deletion & Management

- Right-click context menu on topic tree nodes
- "Publish empty retained message" to clear retained topics
- Recursive delete with confirmation dialog
- Topic renaming capability (publish to new topic, delete from old)
- Topic movement/dragging in tree view (advanced)

### 4. Subscription Improvements

- Per-subscription QoS selector (currently hardcoded QoS 0)
- Color-coded subscription groups in Live View
- Subscription presets / quick-add favorites
- Subscription enable/disable toggles
- Subscription metadata (last message timestamp, rate, etc.)

## Implementation Plan

### Backend Changes (Rust)

#### 1. Topic Management Enhancements

- No major changes needed to core topic tracking
- May add helpers for topic validation and manipulation
- Ensure proper handling of retained messages for deletion

#### 2. Subscription Tracking Enhancements

- Extend subscription tracking to include QoS per subscription
- Store subscription metadata (timestamp, message count, etc.)
- Maintain backward compatibility with existing string-only subscriptions

#### 3. Search/Filter Optimization

- No direct backend changes needed for basic filtering
- Could add server-side filtering options for high-volume scenarios
- Ensure topic tree operations remain efficient

### Frontend Changes (Svelte/TypeScript)

#### 1. Stores

- Add search term store for global topic search
- Add message filter store for Live View filtering
- Add subscription metadata store (QoS, timestamps, etc.)
- Add subscription presets/favorites store

#### 2. Components

- **TopicSearchBar.svelte**: Global search input with clear button
  - Real-time filtering of TopicTree
  - Highlighting of matches in tree nodes
  - Esc to clear, Enter to focus
- **MessageFilterBar.svelte**: Controls for filtering Live View
  - Topic filter input
  - Payload filter input (substring/regex)
  - Filter type selectors
  - Active filter indicators
  - Clear/all buttons
- **TopicContextMenu.svelte**: Right-click menu for topic nodes
  - Publish empty retained (to clear retained)
  - Delete topic (recursive with confirmation)
  - Rename topic
  - Copy topic path
  - Subscribe/unsubscribe
- **SubscriptionManager.svelte**: Enhanced subscription controls
  - Per-subscription QoS selector
  - Color coding/status indicators
  - Enable/disable toggles
  - Metadata display (last seen, rate)
- **SubscriptionPresets.svelte**: Quick-add favorite subscriptions
  - Save current subscriptions as preset
  - Load predefined subscription sets
  - Topic templates with variables

#### 3. Topic Tree Updates

- Modify TopicTree to accept search term and filter branches
- Add highlighting of matching text in node labels
- Show visual indicators for search results
- Maintain performance with large topic trees

#### 4. Live View Updates

- Modify MessageList to apply filters from MessageFilterBar
- Show active filter status prominently
- Provide visual feedback when filtering reduces visible messages
- Maintain scroll position when filters change (if possible)

#### 5. Subscription Display Updates

- Modify subscription display to show per-subscription QoS
- Add color coding for different subscription topics/groups
- Show subscription metadata (last message, rate, etc.)
- Add enable/disable toggles for individual subscriptions

### Implementation Order

1. **Backend Foundation**
   - Extend subscription tracking to include QoS and metadata
   - Ensure backward compatibility with existing string subscriptions
   - Add any needed topic validation/helpers

2. **Frontend Foundation - Search**
   - Create TopicSearchBar component
   - Connect to TopicTree for real-time filtering
   - Implement highlighting of search matches
   - Add clear functionality and keyboard shortcuts

3. **Frontend Foundation - Filtering**
   - Create MessageFilterBar component
   - Connect to MessageList for live filtering
   - Implement basic substring filtering for topic and payload
   - Add filter state persistence

4. **Topic Management**
   - Create TopicContextMenu component
   - Integrate with TopicTree for right-click functionality
   - Implement "publish empty retained" for clearing topics
   - Add recursive delete with confirmation dialog

5. **Subscription Enhancements**
   - Update subscription tracking to include QoS per subscription
   - Create SubscriptionManager with per-sub controls
   - Implement color-coding and metadata display
   - Add enable/disable toggles

6. **Advanced Features**
   - Create SubscriptionPresets for quick-add favorites
   - Implement topic renaming/moving capabilities
   - Add regex filtering option (with performance considerations)
   - Implement AND/OR filter logic

7. **Integration and Polish**
   - Connect all components to work together seamlessly
   - Ensure proper state management and updates
   - Add loading states and error handling
   - Optimize performance for large numbers of topics/messages

## Dependencies and Considerations

### Dependencies

- May need to add a fuzzy search library for enhanced topic search (optional)
- Consider using existing Svelte utilities for context menus
- No changes needed to backend dependencies initially

### Performance Considerations

- Topic search should be efficient even with thousands of topics
- Message filtering should not introduce significant latency
- Context menus should be lightweight and fast
- Consider debouncing search/filter inputs for high-frequency updates
- Virtualization may be needed for extremely large topic trees

### Security Considerations

- Sanitize search/filter inputs to prevent injection (though client-side only)
- Validate topic names in context menu operations
- Ensure recursive delete operations have proper confirmation
- Be cautious with regex filtering to prevent ReDoS attacks

### UX Considerations

- Clear visual indication when search/filtering is active
- Easy ways to clear and reset views
- Consistent keyboard navigation (Esc to clear, etc.)
- Accessible context menus and controls
- Responsive design for different screen sizes
- Informative empty states when filters hide all content
- Undo capabilities for destructive operations (topic delete)

## Implementation Details

### Topic Search Algorithm

- Simple substring matching (case-insensitive by default)
- Highlight all matches in topic path
- Show partial matches (e.g., "sens" matches "sensors/temperature")
- Option for exact match, starts-with, ends-with, regex
- Maintain tree structure while hiding non-matching branches
- Show matched nodes even if parents don't match (with path indication)

### Message Filtering Options

- Topic filter: substring match on message topic
- Payload filter: substring match on message payload
- Regex option for both (with timeout/safety limits)
- Combined filtering: AND (both must match) or OR (either matches)
- Case sensitivity toggle
- Invert filter (show non-matching messages)

### Topic Context Menu Items

- **Publish Empty Retained**: Sends zero-length retained message to clear topic
- **Delete Topic**: Recursively removes topic and all children (with confirmation)
- **Rename Topic**: Prompt for new name, publishes to new topic, clears old
- **Copy Topic Path**: Copies full topic path to clipboard
- **Subscribe**: Quick subscription to this topic
- **Unsubscribe**: Remove subscription to this topic
- **View History**: Jump to history view for this topic
- **Pin/Unpin Topic**: Toggle pinned status for history tracking

### Subscription Management Features

- Per-subscription QoS selector (0, 1, 2) with visual indication
- Color coding: different colors for different topic hierarchies
- Metadata: last message timestamp, message rate (msg/sec), size stats
- Controls: enable/disable toggle, resubscribe button
- Grouping: optional grouping by topic hierarchy or custom tags

### Subscription Presets

- Save current subscription set as named preset
- Load preset to replace current subscriptions
- Preset management: rename, delete, organize
- Topic templates: e.g., "factory/+/sensor/+" for dynamic topics
- Import/export presets for sharing between installations

## Testing Strategy

### Unit Tests

- Test topic search with various inputs and matching algorithms
- Test message filtering with different combinations
- Test topic validation and manipulation functions
- Test subscription metadata tracking
- Test context menu action handlers

### Integration Tests

- Test TopicSearchBar with TopicTree integration
- Test MessageFilterBar with MessageList integration
- Test TopicContextMenu with actual topic operations
- Test SubscriptionManager with per-subscription controls
- Test subscription preset save/load functionality

### Manual Tests

- Verify search works correctly with large topic trees
- Confirm filtering is responsive and doesn't lag UI
- Test context menu operations on various topic types
- Check that QoS settings are respected and used
- Verify subscription presets work correctly
- Test edge cases: empty topics, special characters, very long topic names
- Validate that filtering preserves scroll position reasonably
- Confirm color coding is distinguishable and accessible

## Future Enhancements

1. **Advanced Search Features**
   - Saved searches with names and persistence
   - Search history with quick reuse
   - Faceted search by message properties (time, size, etc.)
   - Search within message payload content (not just topic)

2. **Intelligent Filtering**
   - Machine learning-based anomaly detection in message streams
   - Predictive filtering based on user behavior
   - Adaptive thresholds for high-volume topics
   - Temporal filters (last 5 minutes, last hour, etc.)

3. **Topic Management Automation**
   - Automatic topic cleanup based on age or inactivity
   - Topic lifecycle management (archiving, expiration)
   - Schema validation for topic hierarchies
   - Automated topic documentation generation

4. **Subscription Intelligence**
   - Smart QoS selection based on message characteristics
   - Subscription merging/splitting recommendations
   - Bandwidth optimization suggestions
   - Redundant subscription detection

5. **Collaboration Features**
   - Share search/filter presets with team members
   - Shared subscription sets for standard monitoring setups
   - Annotation and commenting on topics/messages
   - Version control for topic schemas

This feature proposal significantly enhances MQTTify's usability
for managing complex MQTT deployments by providing powerful discovery,
filtering, and management capabilities that scale with the complexity of the topic space.
