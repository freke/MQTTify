# Frontend Testing Technical Implementation Guide

## Test Infrastructure Implementation

### 1. Vitest Configuration (vitest.config.js)

```javascript
import { defineConfig } from "vitest/config";
import { sveltekit } from "@sveltejs/kit/vite";

export default defineConfig({
  plugins: [sveltekit()],
  test: {
    globals: true,
    environment: "jsdom",
    include: ["src/**/*.{test,spec}.{js,ts}"],
    exclude: [
      "tests/**/*", // Exclude Playwright tests
      "node_modules/**/*", // Exclude dependencies
      "src-tauri/**/*", // Exclude Rust backend
    ],
    setupFiles: ["./src/lib/test/setup.ts"],
    coverage: {
      reporter: ["text", "json", "html"],
      exclude: [
        "src/lib/test/**/*", // Exclude test utilities from coverage
        "**/*.d.ts", // Exclude type definitions
        "**/*.config.*", // Exclude config files
      ],
    },
  },
});
```

### 2. Test Setup (src/lib/test/setup.ts)

```typescript
import { vi } from "vitest";
import { setupTauriMocks, mockTauriHelpers } from "./mocks";

// Setup Tauri mocks using built-in system
beforeEach(() => {
  setupTauriMocks();
});

// Cleanup after each test
afterEach(() => {
  mockTauriHelpers.reset();
  vi.clearAllMocks();
});

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: vi.fn((key: string) => store[key] || null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
  };
})();

Object.defineProperty(window, "localStorage", {
  value: localStorageMock,
});

// Mock console.error for testing
global.console = {
  ...console,
  error: vi.fn(),
};

// Clean up after each test
afterEach(() => {
  vi.clearAllMocks();
  localStorageMock.clear();
});
```

### 3. Built-in Tauri Mocks (src/lib/test/mocks.ts)

```typescript
import { vi } from "vitest";
import { mockIPC, clearMocks } from "@tauri-apps/api/mocks";

// Mock state for Tauri backend
const mockState = {
  profiles: [] as any[],
  pinnedTopics: [] as string[],
  connectionStatus: "disconnected",
  subscriptions: [] as string[],
  history: {} as Record<string, any[]>,
};

export const setupTauriMocks = () => {
  mockIPC((cmd: string, args?: any) => {
    console.log(`[Mock Tauri] invoke("${cmd}")`, args);

    switch (cmd) {
      case "get_connection_profiles":
        return mockState.profiles;

      case "save_connection_profile":
        const profile = args.profile;
        const index = mockState.profiles.findIndex((p) => p.id === profile.id);
        if (index >= 0) {
          mockState.profiles[index] = profile;
        } else {
          mockState.profiles.push(profile);
        }
        return;

      case "delete_connection_profile":
        mockState.profiles = mockState.profiles.filter((p) => p.id !== args.id);
        return;

      case "switch_to_profile":
        mockState.profiles = mockState.profiles.map((p) => ({
          ...p,
          is_active: p.id === args.id,
          last_used: p.id === args.id ? Date.now() : p.last_used,
        }));
        return;

      case "connect":
        mockState.connectionStatus = "connected";
        return "Connected";

      case "disconnect":
        mockState.connectionStatus = "disconnected";
        mockState.subscriptions = [];
        return "Disconnected";

      case "subscribe":
        if (!mockState.subscriptions.includes(args.topic)) {
          mockState.subscriptions.push(args.topic);
        }
        return `Subscribed to ${args.topic}`;

      case "unsubscribe":
        mockState.subscriptions = mockState.subscriptions.filter(
          (t) => t !== args.topic,
        );
        return `Unsubscribed from ${args.topic}`;

      case "pin_topic":
        if (!mockState.pinnedTopics.includes(args.topic)) {
          mockState.pinnedTopics.push(args.topic);
        }
        return;

      case "unpin_topic":
        mockState.pinnedTopics = mockState.pinnedTopics.filter(
          (t) => t !== args.topic,
        );
        return;

      case "get_pinned_topics":
        return mockState.pinnedTopics;

      case "get_history":
        return mockState.history[args.topic] || [];

      default:
        console.warn(`[Mock Tauri] Unhandled command: ${cmd}`);
        return;
    }
  });
};

// Helper methods for test control
export const mockTauriHelpers = {
  reset: () => {
    mockState.profiles = [];
    mockState.pinnedTopics = [];
    mockState.connectionStatus = "disconnected";
    mockState.subscriptions = [];
    mockState.history = {};
    clearMocks();
  },

  setProfiles: (profiles: any[]) => {
    mockState.profiles = profiles;
  },

  setConnectionStatus: (status: string) => {
    mockState.connectionStatus = status;
  },

  addPinnedTopic: (topic: string) => {
    if (!mockState.pinnedTopics.includes(topic)) {
      mockState.pinnedTopics.push(topic);
    }
  },

  simulateInvokeError: (cmd: string, error: string) => {
    let originalMock = vi.mocked(window.__TAURI_INTERNALS__.invoke);
    vi.mocked(window.__TAURI_INTERNALS__.invoke).mockImplementationOnce(
      (invokeCmd: string) => {
        if (invokeCmd === cmd) {
          return Promise.reject(new Error(error));
        }
        return originalMock(invokeCmd);
      },
    );
  },
};
```

### 4. Test Utilities (src/lib/test/utils.ts)

```typescript
import { render, RenderResult } from "@testing-library/svelte";
import { writable } from "svelte/store";
import type { ConnectionProfile, ConnectionProfilesState } from "$lib/types";
import { mockTauri } from "./mocks";

// Test data factories
export const createMockProfile = (
  overrides: Partial<ConnectionProfile> = {},
): ConnectionProfile => ({
  id: "test-profile-1",
  name: "Test Connection",
  host: "test.mosquitto.org",
  port: 1883,
  client_id: "mqttify_test_client",
  username: "",
  password: "",
  use_tls: false,
  keep_alive: 60,
  max_packet_size_mb: 10,
  created_at: Date.now(),
  last_used: Date.now(),
  is_active: false,
  ...overrides,
});

export const createMockMessage = (overrides: Partial<any> = {}) => ({
  topic: "test/topic",
  payload: "test message payload",
  timestamp: new Date().toISOString(),
  is_oversized: false,
  original_size: 100,
  is_pinned: false,
  index: 0,
  ...overrides,
});

export const createMockTopicNode = (overrides: Partial<any> = {}) => ({
  topic: "test",
  full_path: "test",
  message_count: 5,
  latest_message: null,
  children: [],
  is_pinned: false,
  ...overrides,
});

// Store mocking utilities
export const createMockConnectionsStore = (
  initialState: Partial<ConnectionProfilesState> = {},
) => {
  const defaultState: ConnectionProfilesState = {
    profiles: [],
    activeProfileId: null,
    isLoading: false,
    ...initialState,
  };

  return {
    subscribe: writable(defaultState).subscribe,
    ...defaultState,
  };
};

// Custom render function with store context
export const renderWithStore = async (
  component: any,
  options: {
    connections?: ConnectionProfilesState;
    config?: any;
    props?: Record<string, any>;
  } = {},
): Promise<RenderResult> => {
  // Mock stores if provided
  if (options.connections) {
    vi.mock("$lib/stores/connections", () => ({
      connectionsStore: createMockConnectionsStore(options.connections),
    }));
  }

  if (options.config) {
    vi.mock("$lib/stores/config", () => ({
      config: writable(options.config),
    }));
  }

  return render(component, { props: options.props });
};

// Wait helpers
export const waitForStoreUpdate = (
  store: any,
  expectedState: any,
  timeout = 1000,
): Promise<void> => {
  return new Promise((resolve, reject) => {
    const unsubscribe = store.subscribe((state: any) => {
      if (JSON.stringify(state) === JSON.stringify(expectedState)) {
        unsubscribe();
        resolve();
      }
    });

    setTimeout(() => {
      unsubscribe();
      reject(new Error(`Store state did not update within ${timeout}ms`));
    }, timeout);
  });
};

// Event simulation helpers
export const fireEvent = {
  // Custom event for Melt UI components
  click: async (element: HTMLElement) => {
    element.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
  },

  change: async (element: HTMLInputElement, value: string) => {
    element.value = value;
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  },

  submit: async (form: HTMLFormElement) => {
    form.dispatchEvent(new Event("submit", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  },
};

// Assertion helpers
export const expectMockCalled = (mock: any, expectedArgs: any[] = []) => {
  expect(mock).toHaveBeenCalled();
  if (expectedArgs.length > 0) {
    expect(mock).toHaveBeenCalledWith(...expectedArgs);
  }
};
```

### 5. Test Fixtures (src/lib/test/fixtures/connections.ts)

```typescript
import type { ConnectionProfile } from "$lib/types";

export const mockProfiles: ConnectionProfile[] = [
  {
    id: "profile-1",
    name: "Local Mosquitto",
    host: "localhost",
    port: 1883,
    client_id: "mqttify_local",
    username: "",
    password: "",
    use_tls: false,
    keep_alive: 60,
    max_packet_size_mb: 10,
    created_at: Date.now() - 86400000, // 1 day ago
    last_used: Date.now() - 3600000, // 1 hour ago
    is_active: false,
  },
  {
    id: "profile-2",
    name: "Test Mosquitto",
    host: "test.mosquitto.org",
    port: 1883,
    client_id: "mqttify_test",
    username: "",
    password: "",
    use_tls: false,
    keep_alive: 60,
    max_packet_size_mb: 10,
    created_at: Date.now() - 172800000, // 2 days ago
    last_used: Date.now() - 7200000, // 2 hours ago
    is_active: true,
  },
  {
    id: "profile-3",
    name: "Secure Broker",
    host: "secure.example.com",
    port: 8883,
    client_id: "mqttify_secure",
    username: "user1",
    password: "password123",
    use_tls: true,
    keep_alive: 120,
    max_packet_size_mb: 20,
    created_at: Date.now() - 259200000, // 3 days ago
    last_used: Date.now() - 10800000, // 3 hours ago
    is_active: false,
  },
];

export const invalidProfiles = [
  {
    // Missing required fields
    name: "",
    host: "",
    port: 0,
    client_id: "",
  },
  {
    // Invalid port
    name: "Invalid Port",
    host: "localhost",
    port: 70000,
    client_id: "test",
  },
  {
    // Invalid host format
    name: "Invalid Host",
    host: "invalid host with spaces",
    port: 1883,
    client_id: "test",
  },
];
```

## Component Testing Patterns

### Test Structure Template

```typescript
import { render, screen, fireEvent, waitFor } from "@testing-library/svelte";
import { describe, it, expect, beforeEach, vi } from "vitest";
import ComponentName from "$lib/components/ComponentName.svelte";
import { mockTauri, createMockProfile, renderWithStore } from "$lib/test/utils";

describe("ComponentName", () => {
  beforeEach(() => {
    mockTauri.reset();
    vi.clearAllMocks();
  });

  describe("Rendering", () => {
    it("should render component correctly", async () => {
      // Arrange
      const mockProps = {
        /* props */
      };

      // Act
      render(ComponentName, { props: mockProps });

      // Assert
      expect(screen.getByTestId("component-container")).toBeInTheDocument();
    });
  });

  describe("User Interactions", () => {
    it("should handle user action", async () => {
      // Arrange
      const mockProps = {
        /* props */
      };
      render(ComponentName, { props: mockProps });

      // Act
      const button = screen.getByTestId("action-button");
      await fireEvent.click(button);

      // Assert
      expect(mockTauri.invoke).toHaveBeenCalledWith("tauri_command", {
        /* args */
      });
    });
  });

  describe("Error States", () => {
    it("should handle Tauri errors", async () => {
      // Arrange
      mockTauri.simulateInvokeError("tauri_command", "Connection failed");
      const mockProps = {
        /* props */
      };
      render(ComponentName, { props: mockProps });

      // Act
      const button = screen.getByTestId("action-button");
      await fireEvent.click(button);

      // Assert
      expect(screen.getByTestId("error-message")).toBeInTheDocument();
    });
  });
});
```

This technical guide provides the foundation for implementing comprehensive frontend tests with proper mocking, utilities, and patterns that align with the project's architecture and testing requirements.
