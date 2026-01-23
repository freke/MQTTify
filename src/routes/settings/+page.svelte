<script lang="ts">
    import { config } from "../../lib/stores/config";

    let maxPacketSizeMb = $state($config.maxPacketSizeMb);

    function saveConfig() {
        config.set({ maxPacketSizeMb });
    }

    function resetConfig() {
        maxPacketSizeMb = 10;
        saveConfig();
    }
</script>

<main
    class="w-full h-screen p-4 flex flex-col bg-gray-900 text-white overflow-hidden"
>
    <div class="w-full">
        <h1 class="text-3xl font-bold mb-8 text-blue-400">Settings</h1>

        <div class="bg-gray-800 p-6 rounded-lg shadow-lg space-y-6">
            <div>
                <h2 class="text-xl font-semibold mb-4 text-blue-300">
                    MQTT Configuration
                </h2>

                <div class="space-y-4">
                    <div>
                        <label
                            for="maxPacketSize"
                            class="block text-sm font-medium mb-2"
                        >
                            Max Packet Size (MB)
                        </label>
                        <input
                            id="maxPacketSize"
                            type="number"
                            bind:value={maxPacketSizeMb}
                            min="1"
                            max="100"
                            class="w-full p-2 rounded bg-gray-700 border border-gray-600 focus:outline-none focus:border-blue-500"
                        />
                        <p class="text-xs text-gray-400 mt-1">
                            Maximum size for MQTT messages. Larger messages will
                            be dropped.
                        </p>
                    </div>
                </div>
            </div>

            <div class="flex gap-4 pt-4 border-t border-gray-700">
                <button
                    onclick={saveConfig}
                    class="bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-6 rounded transition"
                >
                    Save Settings
                </button>
                <button
                    onclick={resetConfig}
                    class="bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-6 rounded transition"
                >
                    Reset to Defaults
                </button>
                <a
                    href="/"
                    class="bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-6 rounded transition inline-block"
                >
                    Back to Client
                </a>
            </div>
        </div>

        <div class="mt-8 bg-gray-800 p-4 rounded-lg">
            <h3 class="text-sm font-semibold mb-2 text-gray-400">About</h3>
            <p class="text-xs text-gray-500">
                MQTTify - A modern MQTT client built with Tauri, Svelte 5, and
                Rust
            </p>
        </div>
    </div>
</main>
