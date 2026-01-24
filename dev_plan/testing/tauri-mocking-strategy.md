# Why Use Built-in Tauri Mocks vs Custom Mocks

## Executive Summary

The frontend testing plan should leverage Tauri v2's built-in mocking system (`@tauri-apps/api/mocks`) instead of creating custom mock implementations. This provides several key advantages:

## Benefits of Built-in Tauri Mocks

### 1. **Official Support & Maintenance**

- Maintained by Tauri team
- Automatically updated with Tauri versions
- Follows Tauri's internal API patterns
- No custom code to maintain when Tauri updates

### 2. **Simpler Implementation**

```typescript
// Built-in approach (clean and simple)
import { mockIPC } from "@tauri-apps/api/mocks";

mockIPC((cmd, args) => {
  if (cmd === "get_connection_profiles") {
    return mockState.profiles;
  }
  // ... other commands
});

// vs Custom approach (complex and brittle)
vi.mock("@tauri-apps/api/core", () => ({
  invoke: customMockImplementation,
}));
```

### 3. **Better Test Isolation**

- `clearMocks()` function properly resets all Tauri state
- Prevents test leakage between test runs
- Handles edge cases (event listeners, pending promises)
- Consistent mock behavior across all tests

### 4. **Event System Support**

- Built-in event mocking with `shouldMockEvents` option
- Proper `listen()` and `emit()` mocking
- Event cleanup handled automatically
- Support for multiple windows via `mockWindows()`

### 5. **Better Type Safety**

- Proper TypeScript definitions
- IntelliSense support
- Compile-time error checking
- Better IDE integration

## Comparison: Custom Mocks vs Built-in Mocks

### Custom Mocks (Current E2E Approach)

**Pros:**

- Full control over mock behavior
- Can mock complex scenarios
- Tailored to specific test needs

**Cons:**

- High maintenance overhead
- Brittle with Tauri updates
- Manual cleanup required
- Complex setup for events
- Risk of mock-state leakage

### Built-in Mocks (Recommended for Unit Tests)

**Pros:**

- Official Tauri support
- Simple setup and teardown
- Automatic cleanup
- Type-safe implementation
- Event system support
- Window mocking capabilities

**Cons:**

- Less control over internal mock state
- Limited to Tauri's mock capabilities

## Recommended Hybrid Approach

### For Unit Tests (Vitest)

Use built-in Tauri mocks for simplicity and reliability:

```typescript
// src/lib/test/setup.ts
import { mockIPC, clearMocks } from "@tauri-apps/api/mocks";
import { beforeEach, afterEach } from "vitest";

beforeEach(() => {
  mockIPC((cmd, args) => {
    // Handle MQTTify-specific commands
    switch (cmd) {
      case "get_connection_profiles":
        return mockState.profiles;
      case "save_connection_profile":
      // ... implementation
      default:
        console.warn(`Unhandled command: ${cmd}`);
    }
  });
});

afterEach(() => {
  clearMocks(); // Clean Tauri state
});
```

### For E2E Tests (Playwright)

Keep existing custom backend-mock.ts for complex browser simulation:

```typescript
// tests/utils/backend-mock.ts (unchanged)
export async function setupBackendMock(page: Page) {
  // Complex browser-side mocking for E2E tests
  // Event simulation, state persistence, etc.
}
```

## Implementation Plan Revisions

### 1. Updated Test Infrastructure

- Use `mockIPC()` for all unit tests
- Leverage `clearMocks()` for test isolation
- Keep custom mocks only for complex E2E scenarios
- Use `shouldMockEvents: true` for event testing

### 2. Test Setup Simplification

```typescript
// Simple setup using built-in mocks
import { mockIPC, clearMocks } from "@tauri-apps/api/mocks";

export const setupTauriMocks = () => {
  mockIPC((cmd, args) => {
    // Same command handling as before
    // But using official mock system
  });
};

export const cleanupTauriMocks = () => {
  clearMocks();
};
```

### 3. Store Testing Benefits

Built-in mocks work perfectly with store testing:

- Proper Promise handling
- Error simulation support
- State isolation between tests
- Clean test teardown

### 4. Component Testing Advantages

- Real Tauri behavior simulation
- Proper async/await handling
- Event system integration
- Type-safe mock implementations

## Migration Path

### Phase 1: Setup (Day 1)

1. Update `src/lib/test/setup.ts` to use `mockIPC()`
2. Remove custom Tauri vi.mock() calls
3. Add `clearMocks()` to afterEach

### Phase 2: Component Tests (Days 2-3)

1. Implement component tests using built-in mocks
2. Test Tauri integration with real mock behavior
3. Verify proper cleanup and isolation

### Phase 3: Store Tests (Day 4)

1. Test stores with built-in IPC mocking
2. Verify localStorage integration works
3. Test error scenarios properly

### Phase 4: Integration (Day 5)

1. Ensure tests work with existing E2E infrastructure
2. Update CI/CD if needed
3. Document testing patterns

## Conclusion

Using Tauri's built-in mocking system for unit tests provides:

- **Better maintainability** (official support)
- **Cleaner code** (less boilerplate)
- **Better reliability** (proper isolation)
- **Future-proofing** (updates automatically)

The existing custom mock system should be kept for E2E tests where complex browser simulation is needed, but unit tests should leverage the official Tauri mocking infrastructure.

This hybrid approach provides the best of both worlds: reliable official mocking for unit tests and sophisticated browser simulation for E2E tests.
