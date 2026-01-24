<script lang="ts">
    import { config } from "../stores/config";
    import { fade, fly } from "svelte/transition";

    let { isOpen = false, onClose } = $props<{
        isOpen: boolean;
        onClose: () => void;
    }>();

    let maxPacketSizeMb = $state($config.maxPacketSizeMb);

    function saveConfig() {
        config.set({ maxPacketSizeMb });
        onClose();
    }

    function resetConfig() {
        maxPacketSizeMb = 10;
        config.set({ maxPacketSizeMb });
    }
</script>

{#if isOpen}
    <!-- Backdrop -->
    <div
        class="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        transition:fade={{ duration: 200 }}
        onclick={onClose}
        onkeydown={(e) => e.key === "Escape" && onClose()}
        role="presentation"
        data-testid="settings-overlay"
    >
        <!-- Modal Content -->
        <div
            class="bg-gray-900 border border-gray-700 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]"
            transition:fly={{ y: 20, duration: 300 }}
            onclick={(e) => e.stopPropagation()}
            onkeydown={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            tabindex="-1"
            data-testid="settings-modal"
        >
            <!-- Header -->
            <div
                class="px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-gray-800/50 flex-shrink-0"
            >
                <h2 class="text-xl font-bold text-blue-400">Settings</h2>
                <button
                    onclick={onClose}
                    class="text-gray-400 hover:text-white transition p-1 hover:bg-gray-700 rounded-lg"
                    aria-label="Close"
                    data-testid="close-settings"
                >
                    <svg
                        class="w-6 h-6"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M6 18L18 6M6 6l12 12"
                        />
                    </svg>
                </button>
            </div>

            <!-- Body (Scrollable) -->
            <div class="p-6 space-y-6 overflow-y-auto flex-1 custom-scrollbar">
                <div>
                    <h3
                        class="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4"
                    >
                        MQTT Configuration
                    </h3>

                    <div class="space-y-4">
                        <div>
                            <label
                                for="maxPacketSize"
                                class="block text-sm font-medium mb-2 text-gray-300"
                            >
                                Max Packet Size (MB)
                            </label>
                            <div class="flex gap-4 items-center">
                                <input
                                    id="maxPacketSize"
                                    type="number"
                                    bind:value={maxPacketSizeMb}
                                    min="1"
                                    max="100"
                                    class="flex-1 p-2 rounded bg-gray-800 border border-gray-700 focus:outline-none focus:border-blue-500 transition"
                                    data-testid="max-packet-size-input"
                                />
                                <span class="text-sm text-gray-500">MB</span>
                            </div>
                            <p class="text-xs text-gray-500 mt-2 italic">
                                Maximum size for MQTT messages. Larger messages
                                will be truncated or dropped depending on broker
                                configuration.
                            </p>
                        </div>
                    </div>
                </div>

                <!-- About Info -->
                <div class="pt-6 border-t border-gray-800">
                    <p class="text-xs text-gray-500">
                        MQTTify v0.1.0 • Built with Tauri, Svelte 5 & Rust
                    </p>
                </div>
            </div>

            <!-- Footer -->
            <div
                class="px-6 py-4 bg-gray-800/30 border-t border-gray-800 flex justify-end gap-3 flex-shrink-0"
            >
                <button
                    onclick={resetConfig}
                    class="px-4 py-2 text-sm font-medium text-gray-400 hover:text-white transition hover:bg-gray-700 rounded-lg"
                    data-testid="reset-settings"
                >
                    Reset to Defaults
                </button>
                <button
                    onclick={saveConfig}
                    class="px-6 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-500 transition rounded-lg shadow-lg shadow-blue-900/20"
                    data-testid="save-settings"
                >
                    Save & Close
                </button>
            </div>
        </div>
    </div>
{/if}

<style>
    .custom-scrollbar::-webkit-scrollbar {
        width: 6px;
    }
    .custom-scrollbar::-webkit-scrollbar-track {
        background: transparent;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb {
        background: #4b5563;
        border-radius: 3px;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover {
        background: #6b7280;
    }
</style>
