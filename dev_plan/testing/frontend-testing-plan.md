# Frontend Testing Implementation Plan

## Overview

This plan implements comprehensive frontend testing for the MQTTify application, focusing on component testing first, with simple Tauri mocks and proper directory separation.

## Phase 1: Test Infrastructure Setup

### 1.1 Create Vitest Configuration

- Create `vitest.config.js` to separate from Playwright tests
- Include Svelte testing setup with jsdom environment
- Configure coverage reporting and test patterns
- Exclude Playwright test directories to prevent conflicts

### 1.2 Create Test Utilities Structure

```
src/lib/test/
├── setup.ts              # Global test setup
├── mocks.ts              # Simple Tauri mocks
├── utils.ts              # Test helper functions
└── fixtures/             # Test data
    ├── connections.ts    # Mock connection profiles
    ├── messages.ts       # Mock MQTT messages
    └── topics.ts         # Mock topic trees
```

### 1.3 Built-in Tauri Mock System

- Use `@tauri-apps/api/mocks` with `mockIPC()` function
- Leverage existing backend-mock.ts patterns for command responses
- Mock localStorage for store testing
- Use `clearMocks()` after each test to reset state
- Keep mocks simple and maintainable

### 1.4 Test Setup Configuration

- Configure @testing-library/svelte
- Set up global test environment
- Configure vi.mock for Tauri APIs
- Add cleanup functions for each test

## Phase 2: Add Missing Test Selectors

### 2.1 MessageItem.svelte Test Selectors

Add the following data-testid attributes:

- `message-item` (main container)
- `message-topic`, `message-payload`, `message-timestamp`
- `pin-button`, `expand-button`
- `oversized-indicator`, `pinned-indicator`
- `message-payload-collapsible` (Melt UI content area)

### 2.2 TopicTree.svelte Test Selectors

Add the following data-testid attributes:

- `topic-tree-node` (node container)
- `topic-expand-button`, `topic-name`, `topic-message-count`
- `topic-pin-button`, `topic-payload-display`, `topic-close-button`

### 2.3 ConnectionSelector.svelte Missing Selectors

Add missing data-testid attributes:

- `connect-button`, `disconnect-button`
- `selected-profile-info`, `connection-status`

## Phase 3: Component Test Implementation

### 3.1 High Priority Tests

#### ConnectionForm.test.ts

**Test Scenarios:**

- Form rendering with default values
- Form validation (required fields, port range, host format)
- Client ID generation functionality
- Profile creation (new profile)
- Profile editing (existing profile)
- Advanced settings toggle
- Form submission with valid data
- Form submission error handling
- Cancel functionality

**Mock Requirements:**

- onSave callback mock
- onCancel callback mock
- Form validation error states

#### ConnectionSelector.test.ts

**Test Scenarios:**

- Profile dropdown rendering
- Profile selection functionality
- Connection state display
- Connect button functionality
- Disconnect button functionality
- Loading states during operations
- Empty profiles state
- Navigation to connections management
- Error states for connection failures

**Mock Requirements:**

- connectionsStore subscription mocking
- onConnect/onDisconnect callback mocks
- goto() function mock for navigation

### 3.2 Medium Priority Tests

#### MessageItem.test.ts

**Test Scenarios:**

- Message content rendering (topic, payload, timestamp)
- Collapsible behavior using Melt UI
- Pin/unpin functionality with Tauri invoke
- Oversized message indicator
- Event propagation handling
- State changes on pin/unpin
- Message expansion on click
- Close button functionality in expanded state

**Mock Requirements:**

- Tauri invoke mocks for pin/unpin
- Melt UI Collapsible integration
- Event propagation testing

#### TopicTree.test.ts

**Test Scenarios:**

- Recursive component rendering
- Topic hierarchy display
- Expansion state management
- Path construction logic
- Message count display
- Topic pinning functionality
- Payload display toggle
- Empty topic tree rendering
- Deep nesting behavior

**Mock Requirements:**

- Recursive component testing patterns
- Tauri invoke mocks for pin_topic
- Shared expansion state testing

### 3.3 Lower Priority Tests

#### SettingsOverlay.test.ts

**Test Scenarios:**

- Modal open/close behavior
- Backdrop click handling
- Configuration form rendering
- Save configuration functionality
- Reset to defaults
- Config store integration
- Form validation
- Close button functionality

**Mock Requirements:**

- config store subscription mocking
- onClose callback mock

## Phase 4: Store Testing

### 4.1 connections.test.ts

**Test Scenarios:**

- Store initialization from localStorage
- Legacy migration functionality
- loadProfiles() with backend success
- loadProfiles() with backend failure (fallback to localStorage)
- saveProfile() with backend success
- saveProfile() with backend failure (localStorage fallback)
- deleteProfile() with both success/failure paths
- setActiveProfile() functionality
- getActiveProfile() functionality
- Error handling and logging
- State consistency after operations

**Mock Requirements:**

- localStorage mocking
- Tauri invoke mocking for all backend operations
- Console mocking for error logging verification

### 4.2 config.test.ts

**Test Scenarios:**

- Store initialization with defaults
- localStorage loading on startup
- Configuration persistence on set()
- Configuration persistence on update()
- Error handling for corrupted localStorage
- Default value merging
- Store subscription behavior

**Mock Requirements:**

- localStorage mocking
- JSON parsing error simulation

## Phase 5: Integration and Coverage

### 5.1 Test Utilities Implementation

Create reusable test utilities:

- `renderWithStore()` - Render components with store context
- `mockTauriInvoke()` - Standard Tauri mocking
- `createMockProfile()` - Profile factory
- `createMockMessage()` - Message factory
- `createMockTopicTree()` - Topic tree factory
- `waitForStoreUpdate()` - Store change assertion

### 5.2 Test Coverage Goals

- **Components**: Minimum 85% line coverage
- **Stores**: Minimum 90% line coverage
- **Error Paths**: 100% coverage of error handling
- **User Interactions**: All interactive elements tested

### 5.3 Performance Considerations

- Test large message datasets for MessageItem
- Test deep topic trees for TopicTree
- Test memory cleanup in store operations
- Test recursive component performance

## Implementation Order

### Week 1: Foundation

1. ✅ Create Vitest configuration
2. ✅ Create test utilities and mocks
3. ✅ Add missing data-testid attributes
4. ✅ Set up test infrastructure

### Week 2: Critical Components

1. ✅ ConnectionForm.test.ts
2. ✅ ConnectionSelector.test.ts
3. ✅ Basic store tests (connections, config)

### Week 3: Interactive Components

1. ✅ MessageItem.test.ts
2. ✅ TopicTree.test.ts
3. ✅ Error state testing for all components

### Week 4: Integration and Polish

1. ✅ SettingsOverlay.test.ts
2. ✅ Advanced store testing
3. ✅ Integration tests
4. ✅ Coverage optimization

### Week 5: CI and Documentation

1. ✅ CI pipeline integration
2. ✅ Coverage reporting
3. ✅ Test documentation
4. ✅ Performance testing

## Technical Specifications

### Mock Strategy

- **Simple Stubs**: Return predefined responses for Tauri calls
- **State Management**: Track mock state in simple objects
- **Error Simulation**: Optional error throwing for testing failure paths
- **Reset Capability**: Clean reset between tests

### Testing Patterns

- **AAA Pattern**: Arrange, Act, Assert for all tests
- **Given-When-Then**: For complex user scenarios
- **Factory Pattern**: For creating test data
- **Builder Pattern**: For complex mock setups

### File Organization

```
src/
├── lib/
│   ├── stores/
│   │   ├── connections.ts
│   │   ├── connections.test.ts
│   │   ├── config.ts
│   │   └── config.test.ts
│   ├── components/
│   │   ├── connections/
│   │   │   ├── ConnectionForm.svelte
│   │   │   └── ConnectionForm.test.ts
│   │   ├── ConnectionSelector.svelte
│   │   ├── ConnectionSelector.test.ts
│   │   ├── MessageItem.svelte
│   │   ├── MessageItem.test.ts
│   │   ├── TopicTree.svelte
│   │   ├── TopicTree.test.ts
│   │   ├── SettingsOverlay.svelte
│   │   └── SettingsOverlay.test.ts
│   └── test/
│       ├── setup.ts
│       ├── mocks.ts
│       ├── utils.ts
│       └── fixtures/
│           ├── connections.ts
│           ├── messages.ts
│           └── topics.ts
```

## Success Metrics

### Code Quality

- All tests pass consistently
- Coverage targets met
- No flaky tests
- Fast test execution (< 5 seconds for unit tests)

### Maintainability

- Clear test structure and naming
- Well-documented test patterns
- Reusable test utilities
- Easy to add new tests

### Reliability

- Tests catch actual bugs
- No false positives
- Robust error handling tests
- Edge case coverage

This comprehensive plan ensures thorough testing of the MQTTify frontend while maintaining simplicity and focusing on the most critical user interactions first.
