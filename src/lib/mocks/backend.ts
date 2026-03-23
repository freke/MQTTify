import { mockIPC } from "@tauri-apps/api/mocks";
import { emit as tauriEmit } from "@tauri-apps/api/event";

// Mock state
const mockState = {
  profiles: [] as any[],
  pinnedTopics: [] as string[],
  history: {} as Record<string, any[]>,
  connectionStatus: "disconnected",
  subscriptions: [] as string[],
};

export function emit(event: string, payload: any) {
  console.log(`[Mock Backend] emitting ${event}`, payload);
  tauriEmit(event, payload);
}

export function setupMocks() {
  console.log("Setting up backend mocks...");

  // Expose emit for tests
  (window as any).__MOCK_EMIT__ = emit;

  mockIPC(
    (cmd, args) => {
      console.log(`[MockIPC] ${cmd}`, args);

      switch (cmd) {
        case "get_connection_profiles":
          return mockState.profiles;

        case "save_connection_profile": {
          const { profile } = args as any;
          const index = mockState.profiles.findIndex(
            (p) => p.id === profile.id,
          );
          if (index >= 0) {
            mockState.profiles[index] = profile;
          } else {
            mockState.profiles.push(profile);
          }
          return null;
        }

        case "delete_connection_profile":
          mockState.profiles = mockState.profiles.filter(
            (p) => p.id !== (args as any).id,
          );
          return null;

        case "switch_to_profile": {
          const { id } = args as any;
          mockState.profiles = mockState.profiles.map((p) => ({
            ...p,
            is_active: p.id === id,
            last_used: p.id === id ? Date.now() : p.last_used,
          }));
          return null;
        }

        case "get_pinned_topics":
          return mockState.pinnedTopics;

        case "get_history":
          return mockState.history[(args as any).topic] || [];

        case "connect": {
          mockState.connectionStatus = "connected";
          setTimeout(() => {
            emit("mqtt://status", {
              status: "connected",
              message: "Connected",
            });
          }, 0);
          return "Connected";
        }

        case "subscribe": {
          const { topic } = args as any;
          if (!mockState.subscriptions.includes(topic)) {
            mockState.subscriptions.push(topic);
          }
          setTimeout(() => {
            emit("mqtt://subscriptions", mockState.subscriptions);
          }, 0);
          return `Subscribed to ${topic}`;
        }

        case "unsubscribe": {
          const { topic } = args as any;
          mockState.subscriptions = mockState.subscriptions.filter(
            (t) => t !== topic,
          );
          setTimeout(() => {
            emit("mqtt://subscriptions", mockState.subscriptions);
          }, 0);
          return `Unsubscribed from ${topic}`;
        }

        case "disconnect":
          mockState.connectionStatus = "disconnected";
          mockState.subscriptions = [];
          setTimeout(() => {
            emit("mqtt://subscriptions", []);
            emit("mqtt://status", {
              status: "disconnected",
              message: "Disconnected",
            });
          }, 0);
          return "Disconnected";

        case "unpin_topic":
          mockState.pinnedTopics = mockState.pinnedTopics.filter(
            (t) => t !== (args as any).topic,
          );
          return null;

        case "pin_topic": {
          const { topic } = args as any;
          if (!mockState.pinnedTopics.includes(topic)) {
            mockState.pinnedTopics.push(topic);
          }
          return null;
        }

        case "plugin:event|listen":
          // Mock successful listener registration
          return 1;

        default:
          if (cmd.startsWith("plugin:")) {
            return null;
          }
          console.warn(`[MockIPC] Unhandled command: ${cmd}`);
          return null;
      }
    },
    { shouldMockEvents: true },
  );
}
