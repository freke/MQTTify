# Payload Intelligence Feature Proposal

## Overview

This feature enhances MQTTify to intelligently detect and format different payload types,
transforming raw text display into structured, inspectable payloads.
This corresponds to Phase 2 in the development roadmap.

## Features

### 1. Auto-detected Formatting

- **JSON**: Automatically detect and pretty-print JSON payloads with syntax highlighting and collapsible tree view
- **Hex / Base64**: Detect and provide toggle views for binary payloads (hex dump and Base64 encoding)
- **Plain text**: Default fallback with word-wrap control and formatting options

### 2. Diff View

- Track previous and current values per topic in the Topic Tree
- Side-by-side or inline diff display with green/red highlights for additions/deletions
- Useful for monitoring config changes or state transitions

### 3. Copy & Export Functionality

- "Copy payload" button on each message for easy copying
- "Copy topic path" on tree nodes for quick topic copying
- Export history to JSON/CSV formats for external analysis

## Implementation Plan

### Backend Changes (Rust)

#### 1. Message Enhancement

- No changes needed to core message structure initially
- May add metadata about payload type detection (JSON, binary, text) for frontend use

#### 2. Payload Detection Logic

- Implement heuristic-based detection:
  - JSON: Try to parse as JSON, if valid mark as JSON type
  - Binary: Check if payload contains non-printable UTF-8 characters
  - Base64: Regex pattern match for Base64 encoding
  - Plain text: Default fallback

#### 3. History Enhancement

- May extend history storage to include payload type metadata
- Ensure efficient storage of detection results

### Frontend Changes (Svelte/TypeScript)

#### 1. Stores

- Extend message store or create derived stores for formatted payloads
- Add storage for previous values per topic (for diff view)
- Add export functionality state

#### 2. Components

- **MessageFormatter.svelte**: Component that takes a raw payload and displays it appropriately
  - Detects payload type (JSON, Hex, Base64, Text)
  - Provides toggle controls for different views
  - Implements syntax highlighting for JSON
  - Provides collapsible tree view for JSON objects
  - Shows hex dump with ASCII representation for binary data
- **DiffView.svelte**: Component showing differences between previous and current values
- **ExportDialog.svelte**: Dialog for exporting history in various formats

#### 3. Message Display Updates

- Modify MessageList or MessageItem to use MessageFormatter
- Add copy buttons to message items
- Enhance TopicTree to show diff indicators and provide copy topic path functionality

### Implementation Order

1. **Backend Foundation**
   - Add payload type detection helpers (optional, can be done in frontend)
   - Ensure message structure supports any needed metadata

2. **Frontend Foundation**
   - Create MessageFormatter component with basic text/plain handling
   - Add copy payload button to message items
   - Add copy topic path to TopicTree nodes

3. **Format Detection Implementation**
   - Implement JSON detection and pretty-printing
   - Add syntax highlighting for JSON (using a library or manual implementation)
   - Create collapsible tree view for JSON objects

4. **Binary Format Support**
   - Implement hex dump viewer with ASCII representation
   - Add Base64 encoding/decoding and display
   - Provide toggle switches between formats

5. **Diff View Implementation**
   - Store previous values per topic (in memory or store)
   - Create DiffView component showing changes
   - Integrate with TopicTree to show when diffs are available

6. **Copy & Export Features**
   - Implement copy to clipboard functionality
   - Create export dialog with JSON/CSV options
   - Connect export to history data

7. **Integration and Polish**
   - Connect all components to message display
   - Add proper loading states and error handling
   - Ensure keyboard accessibility
   - Add tooltips and user guidance

## Dependencies and Considerations

### Dependencies

- May need to add a syntax highlighting library for JSON (e.g., highlight.js or similar)
- Consider using existing Svelte utilities for clipboard operations
- No changes needed to backend dependencies initially

### Performance Considerations

- Payload formatting should be done lazily (only when message is viewed)
- JSON parsing could be expensive for large payloads - consider limits
- Diff calculation should be efficient (only store previous value, not full history)
- Consider virtualization for large JSON trees

### Security Considerations

- Sanitize payloads before displaying to prevent XSS (though JSON parsing is generally safe)
- Be cautious with large payloads that could cause memory issues
- Ensure copy functionality doesn't introduce security risks

### UX Considerations

- Clear indication of detected payload type (badges or icons)
- Intuitive toggle controls between different views
- Responsive design for different payload sizes
- Accessible color coding for diff view (not relying solely on color)
- Clear feedback for copy operations (success/toast notifications)

## Implementation Details

### Payload Detection Algorithm

1. Try to parse as JSON - if valid and not excessively deep, mark as JSON
2. Check if payload consists only of printable UTF-8 characters - if yes, treat as text
3. Check if payload matches Base64 regex pattern - if yes, offer Base64 view
4. Otherwise, treat as binary and show hex view

### JSON Handling

- Use `JSON.parse()` and `JSON.stringify()` with replacer for indentation
- Implement collapsible tree view using recursive component
- Limit depth to prevent UI freezing with extremely nested objects
- Handle special JSON values (null, undefined, etc.) appropriately

### Hex View Implementation

- Display hexadecimal representation in groups of 2 bytes
- Show ASCII representation alongside (non-printable as dots)
- Show offset column for reference
- Handle odd-length payloads appropriately

### Base64 Handling

- Use built-in `atob()`/`btoa()` or TextEncoder/TextDecoder APIs
- Show both standard Base64 and URL-safe variants if relevant
- Provide decode/encode controls

### Diff View Technology

- For text payloads: use JavaScript diff libraries or simple line-by-line comparison
- For JSON: structured diff showing added/removed/changed properties
- For binary: highlight different bytes in hex view
- Consider performance for large payloads

## Testing Strategy

### Unit Tests

- Test payload detection with various inputs (valid JSON, binary, Base64, text)
- Test JSON formatting and tree generation
- Test hex view generation
- Test Base64 encoding/decoding
- Test diff algorithms

### Integration Tests

- Test MessageFormatter with different payload types
- Test copy functionality
- Test export to JSON/CSV
- Test diff view with changing values

### Manual Tests

- Verify automatic detection works correctly for common payload types
- Check that formatting is readable and useful
- Confirm copy buttons work correctly
- Test export functionality produces valid files
- Verify diff view shows meaningful differences
- Test performance with various payload sizes

## Future Enhancements

1. **Advanced Format Support**
   - XML formatting and validation
   - YAML parsing and display
   - Protocol Buffers decoding (with schema)
   - MessagePack handling

2. **Smart Diff Algorithms**
   - Semantic diff for JSON (ignoring irrelevant changes like timestamps)
   - Visual diff for binary protocols
   - Configurable diff sensitivity

3. **Export Options**
   - Custom export filters (by topic, time range, etc.)
   - Scheduled exports
   - Integration with external analysis tools

4. **Payload Transformation**
   - Convert between formats (JSON to CSV, etc.)
   - Extract specific fields from structured payloads
   - Apply simple transformations (scale, offset, etc.)

5. **Validation and Schemas**
   - JSON Schema validation and display
   - Custom format validation rules
   - Schema-assisted editing for publishing

This feature proposal significantly enhances the usability of MQTTify by making payloads intelligible and actionable,
moving beyond raw bytes to meaningful data representation.
