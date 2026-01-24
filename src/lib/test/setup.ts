import { beforeEach, afterEach, beforeAll, vi } from "vitest";
import { mockIPC, clearMocks } from "@tauri-apps/api/mocks";
import "@testing-library/jest-dom";

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
Object.defineProperty(window, "localStorage", { value: localStorageMock });

// Mock console.error for testing error states
global.console = {
  ...console,
  error: vi.fn(),
};

// Setup WebCrypto for jsdom (required by Tauri)
beforeAll(() => {
  Object.defineProperty(window, "crypto", {
    value: {
      getRandomValues: (buffer: Uint8Array) => {
        // Simple implementation for testing
        for (let i = 0; i < buffer.length; i++) {
          buffer[i] = Math.floor(Math.random() * 256);
        }
        return buffer;
      },
    },
  });
});

beforeEach(() => {
  // Reset localStorage mock
  localStorageMock.clear();
  vi.clearAllMocks();

  // Setup Tauri mocks using built-in system
  mockIPC((cmd: string, args?: any) => {
    console.log(`[Mock Tauri] invoke("${cmd}")`, args);

    // Default mock implementations - can be overridden in tests
    switch (cmd) {
      case "get_connection_profiles":
        return [];
      case "save_connection_profile":
        return;
      case "delete_connection_profile":
        return;
      case "switch_to_profile":
        return;
      case "connect":
        return "Connected";
      case "disconnect":
        return "Disconnected";
      case "subscribe":
        return `Subscribed to ${args?.topic || "unknown"}`;
      case "unsubscribe":
        return `Unsubscribed from ${args?.topic || "unknown"}`;
      case "pin_topic":
        return;
      case "unpin_topic":
        return;
      case "get_pinned_topics":
        return [];
      case "get_history":
        return [];
      default:
        console.warn(`[Mock Tauri] Unhandled command: ${cmd}`);
        return;
    }
  });
});

afterEach(() => {
  clearMocks(); // Clean Tauri state
  vi.clearAllMocks(); // Clean vi mocks
  localStorageMock.clear(); // Clean localStorage
});
