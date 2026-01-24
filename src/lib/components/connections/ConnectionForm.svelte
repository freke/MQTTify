<script lang="ts">
  import type { ConnectionProfile } from "$lib/types";
  import { connectionsStore } from "$lib/stores/connections";

  export let profile: Partial<ConnectionProfile> = {};
  export let onSave: (profile: ConnectionProfile) => Promise<void>;
  export let onCancel: () => void;
  export let isLoading = false;

  let showAdvanced = false;
  let formError = "";

  // Form fields
  let name = profile.name || "";
  let host = profile.host || "localhost";
  let port = profile.port || 1883;
  let client_id = profile.client_id || "";
  let username = profile.username || "";
  let password = profile.password || "";
  let use_tls = profile.use_tls || false;
  let keep_alive = profile.keep_alive || 5;
  let max_packet_size_mb = profile.max_packet_size_mb || 10;

  function validateForm(): string | null {
    if (!name.trim()) return "Connection name is required";
    if (!host.trim()) return "Host is required";
    if (port < 1 || port > 65535) return "Port must be between 1 and 65535";
    if (!client_id.trim()) return "Client ID is required";
    if (keep_alive < 1) return "Keep alive must be at least 1 second";
    if (max_packet_size_mb < 1 || max_packet_size_mb > 100)
      return "Max packet size must be between 1 and 100 MB";
    return null;
  }

  async function handleSubmit() {
    formError = "";
    const validationError = validateForm();
    if (validationError) {
      formError = validationError;
      return;
    }

    const profileData: ConnectionProfile = {
      id: profile.id || `profile-${Date.now()}`,
      name: name.trim(),
      host: host.trim(),
      port: Number(port),
      client_id: client_id.trim(),
      username: username.trim() || undefined,
      password: password.trim() || undefined,
      use_tls,
      keep_alive: Number(keep_alive),
      max_packet_size_mb: Number(max_packet_size_mb),
      created_at: profile.created_at || Date.now(),
      last_used: profile.last_used,
      is_active: profile.is_active || false,
    };

    try {
      await onSave(profileData);
    } catch (error) {
      formError = `Failed to save profile: ${error}`;
    }
  }

  function generateClientId() {
    client_id = `mqttify_${Date.now()}`;
  }
</script>

<div
  class="bg-gray-800 p-6 rounded-lg shadow-lg w-full max-w-2xl flex flex-col max-h-[calc(100vh-200px)]"
  data-testid="connection-form"
>
  <h2 class="text-2xl font-bold mb-6 text-blue-400">
    {profile.id ? "Edit Connection Profile" : "New Connection Profile"}
  </h2>

  {#if formError}
    <div
      class="bg-red-900/50 border border-red-600 text-red-300 px-4 py-2 rounded mb-4"
      data-testid="validation-error"
    >
      {formError}
    </div>
  {/if}

  <form onsubmit={handleSubmit} class="flex-1 flex flex-col min-h-0">
    <div class="flex-1 overflow-y-auto pr-2 space-y-6 custom-scrollbar">
      <!-- Basic Connection Settings -->
      <div class="space-y-4">
        <h3 class="text-lg font-semibold text-blue-300">Basic Settings</h3>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label for="name" class="block text-sm font-medium mb-1"
              >Profile Name *</label
            >
            <input
              id="name"
              type="text"
              bind:value={name}
              class="w-full p-2 rounded bg-gray-700 border border-gray-600 focus:outline-none focus:border-blue-500"
              placeholder="My MQTT Broker"
              required
              data-testid="connection-name"
            />
          </div>

          <div>
            <label for="host" class="block text-sm font-medium mb-1"
              >Host *</label
            >
            <input
              id="host"
              type="text"
              bind:value={host}
              class="w-full p-2 rounded bg-gray-700 border border-gray-600 focus:outline-none focus:border-blue-500"
              placeholder="localhost"
              required
              data-testid="connection-host"
            />
          </div>

          <div>
            <label for="port" class="block text-sm font-medium mb-1"
              >Port *</label
            >
            <input
              id="port"
              type="text"
              bind:value={port}
              class="w-full p-2 rounded bg-gray-700 border border-gray-600 focus:outline-none focus:border-blue-500"
              required
              data-testid="connection-port"
            />
          </div>

          <div>
            <label for="client_id" class="block text-sm font-medium mb-1"
              >Client ID *</label
            >
            <div class="flex gap-2">
              <input
                id="client_id"
                type="text"
                bind:value={client_id}
                class="flex-1 p-2 rounded bg-gray-700 border border-gray-600 focus:outline-none focus:border-blue-500"
                placeholder="mqttify_client"
                required
                data-testid="connection-client-id"
              />
              <button
                type="button"
                onclick={generateClientId}
                class="px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded text-sm transition"
                title="Generate random client ID"
              >
                🎲
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Authentication Settings -->
      <div class="space-y-4">
        <h3 class="text-lg font-semibold text-blue-300">Authentication</h3>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label for="username" class="block text-sm font-medium mb-1"
              >Username (optional)</label
            >
            <input
              id="username"
              type="text"
              bind:value={username}
              class="w-full p-2 rounded bg-gray-700 border border-gray-600 focus:outline-none focus:border-blue-500"
              placeholder="username"
              data-testid="connection-username"
            />
          </div>

          <div>
            <label for="password" class="block text-sm font-medium mb-1"
              >Password (optional)</label
            >
            <input
              id="password"
              type="password"
              bind:value={password}
              class="w-full p-2 rounded bg-gray-700 border border-gray-600 focus:outline-none focus:border-blue-500"
              placeholder="password"
              data-testid="connection-password"
            />
          </div>
        </div>
      </div>

      <!-- Advanced Settings -->
      <div class="space-y-4 pb-2">
        <button
          type="button"
          onclick={() => (showAdvanced = !showAdvanced)}
          class="flex items-center gap-2 text-sm font-medium text-blue-300 hover:text-blue-200 transition"
        >
          <span
            class="transform transition-transform"
            class:rotate-90={showAdvanced}>▶</span
          >
          Advanced Settings
        </button>

        {#if showAdvanced}
          <div
            class="bg-gray-900/50 p-4 rounded-lg space-y-4 border border-gray-700"
          >
            <div class="flex items-center gap-3">
              <input
                id="use_tls"
                type="checkbox"
                bind:checked={use_tls}
                class="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500"
                data-testid="connection-use-tls"
              />
              <label for="use_tls" class="text-sm font-medium"
                >Use TLS/SSL</label
              >
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label for="keep_alive" class="block text-sm font-medium mb-1"
                  >Keep Alive (seconds)</label
                >
                <input
                  id="keep_alive"
                  type="number"
                  bind:value={keep_alive}
                  min="1"
                  max="3600"
                  class="w-full p-2 rounded bg-gray-700 border border-gray-600 focus:outline-none focus:border-blue-500"
                  data-testid="connection-keep-alive"
                />
              </div>

              <div>
                <label
                  for="max_packet_size"
                  class="block text-sm font-medium mb-1"
                  >Max Packet Size (MB)</label
                >
                <input
                  id="max_packet_size"
                  type="number"
                  bind:value={max_packet_size_mb}
                  min="1"
                  max="100"
                  class="w-full p-2 rounded bg-gray-700 border border-gray-600 focus:outline-none focus:border-blue-500"
                  data-testid="connection-max-packet-size"
                />
              </div>
            </div>
          </div>
        {/if}
      </div>
    </div>

    <!-- Form Actions -->
    <div class="flex gap-4 pt-4 border-t border-gray-700 mt-4 flex-shrink-0">
      <button
        type="submit"
        disabled={isLoading}
        class="flex-1 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-bold py-2 px-6 rounded transition"
        data-testid="save-connection-button"
      >
        {#if isLoading}
          Saving...
        {:else if profile.id}
          Update Profile
        {:else}
          Create Profile
        {/if}
      </button>
      <button
        type="button"
        onclick={onCancel}
        disabled={isLoading}
        class="flex-1 bg-gray-600 hover:bg-gray-500 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-bold py-2 px-6 rounded transition"
        data-testid="cancel-connection-button"
      >
        Cancel
      </button>
    </div>
  </form>
</div>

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
