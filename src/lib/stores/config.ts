import { writable } from "svelte/store";

export interface MqttifyConfig {
    maxPacketSizeMb: number;
}

const defaultConfig: MqttifyConfig = {
    maxPacketSizeMb: 10,
};

function createConfigStore() {
    const { subscribe, set, update } = writable<MqttifyConfig>(defaultConfig);

    // Load from localStorage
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
