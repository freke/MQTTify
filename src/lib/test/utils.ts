import { render } from "@testing-library/svelte";
import { writable } from "svelte/store";
import { vi, expect } from "vitest";
import type { ConnectionProfile, ConnectionProfilesState } from "$lib/types";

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
) => {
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

  keyPress: async (element: HTMLElement, key: string) => {
    element.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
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

// Custom matchers for better assertions
export const expectElementToBeVisible = (element: HTMLElement | null) => {
  expect(element).toBeTruthy();
  if (element) {
    expect(element.classList.contains("hidden")).toBeFalsy();
    expect(element.classList.contains("opacity-0")).toBeFalsy();
    expect(element.classList.contains("pointer-events-none")).toBeFalsy();
  }
};

export const expectElementToBeHidden = (element: HTMLElement | null) => {
  expect(element).toBeTruthy();
  if (element) {
    const hasHiddenClass =
      element.classList.contains("hidden") ||
      element.classList.contains("opacity-0") ||
      element.classList.contains("pointer-events-none");
    expect(hasHiddenClass).toBeTruthy();
  }
};
