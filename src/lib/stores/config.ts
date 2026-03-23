import { writable } from "svelte/store";
import type { GlobalConnectionConfig } from "$lib/types";

export interface MqttifyConfig {
  maxPacketSizeMb: number;
  connection: GlobalConnectionConfig;
}

const defaultConfig: MqttifyConfig = {
  maxPacketSizeMb: 10,
  connection: {
    reconnect: true,
    reconnectAttempts: 0,
    reconnectDelaySecs: 1,
    reconnectMaxDelaySecs: 60,
    connectTimeoutSecs: 10,
  },
};

function createConfigStore() {
  const { subscribe, set, update } = writable<MqttifyConfig>(defaultConfig);

  if (typeof window !== "undefined") {
    const saved = localStorage.getItem("mqttify-config");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        set({ ...defaultConfig, ...parsed });
      } catch (e) {
        console.error("Failed to load config:", e);
      }
    }
  }

  return {
    subscribe,
    set: (value: MqttifyConfig) => {
      if (typeof window !== "undefined") {
        localStorage.setItem("mqttify-config", JSON.stringify(value));
      }
      set(value);
    },
    update: (fn: (value: MqttifyConfig) => MqttifyConfig) => {
      update((current) => {
        const newValue = fn(current);
        if (typeof window !== "undefined") {
          localStorage.setItem("mqttify-config", JSON.stringify(newValue));
        }
        return newValue;
      });
    },
  };
}

export const config = createConfigStore();
