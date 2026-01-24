<script lang="ts">
  import { connectionsStore } from "$lib/stores/connections";
  import type { ConnectionProfile, ConnectionState } from "$lib/types";
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";

  export let connectionState: ConnectionState = "disconnected";
  export let onConnect: (profile: ConnectionProfile) => Promise<void>;
  export let onDisconnect: () => Promise<void>;

  let profiles: ConnectionProfile[] = [];
  let selectedProfileId: string | null = null;
  let isLoading = false;

  onMount(() => {
    connectionsStore.subscribe((state) => {
      profiles = state.profiles;
      selectedProfileId = state.activeProfileId;
      isLoading = state.isLoading;
    })();
  });

  $: selectedProfile = profiles.find((p) => p.id === selectedProfileId) || null;

  async function handleConnect() {
    if (selectedProfile) {
      await connectionsStore.setActiveProfile(selectedProfile.id);
      await onConnect(selectedProfile);
    }
  }

  async function handleDisconnect() {
    await onDisconnect();
  }

  function openConnectionManager() {
    goto("/connections");
  }
</script>

<div class="bg-gray-800 p-6 rounded-lg shadow-lg w-full max-w-md">
  <!-- Connection Selector -->
  <div class="space-y-4">
    <div>
      <label for="profile-select" class="block text-sm font-medium mb-1"
        >Connection Profile</label
      >
      <div class="flex gap-2">
        <select
          id="profile-select"
          bind:value={selectedProfileId}
          disabled={connectionState !== "disconnected"}
          class="flex-1 p-2 rounded bg-gray-700 border border-gray-600 focus:outline-none focus:border-blue-500 disabled:opacity-50"
          data-testid="connection-selector"
        >
          {#each profiles as profile}
            <option value={profile.id}>
              {profile.name} ({profile.host}:{profile.port})
            </option>
          {/each}
          {#if profiles.length === 0}
            <option value="" disabled>No profiles available</option>
          {/if}
        </select>
      </div>
    </div>

    {#if selectedProfile}
      <div class="text-xs text-gray-400 bg-gray-900/50 p-2 rounded">
        <div>
          <strong>Host:</strong>
          {selectedProfile.host}:{selectedProfile.port}
        </div>
        <div><strong>Client ID:</strong> {selectedProfile.client_id}</div>
        {#if selectedProfile.username}
          <div><strong>Auth:</strong> Username configured</div>
        {/if}
        {#if selectedProfile.use_tls}
          <div><strong>TLS:</strong> Enabled</div>
        {/if}
      </div>
    {/if}

    <!-- Connection Controls -->
    <div class="flex gap-2">
      {#if connectionState === "disconnected"}
        <button
          onclick={handleConnect}
          disabled={!selectedProfile || isLoading}
          class="flex-1 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded transition"
        >
          {#if isLoading}
            Connecting...
          {:else}
            Connect
          {/if}
        </button>
        <button
          onclick={openConnectionManager}
          class="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white font-bold rounded transition flex items-center gap-2"
          title="Manage Connections"
          data-testid="manage-connections"
        >
          <svg
            class="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
            />
          </svg>
          Manage
        </button>
      {:else}
        <button
          onclick={handleDisconnect}
          class="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold py-2 px-4 rounded transition"
        >
          Disconnect
        </button>
      {/if}
    </div>

    <!-- Connection Status -->
    {#if connectionState === "connecting"}
      <div class="text-yellow-400 text-sm text-center animate-pulse">
        Connecting to {selectedProfile?.name || "..."}...
      </div>
    {:else if connectionState === "connected"}
      <div class="text-green-400 text-sm text-center">
        ✅ Connected to {selectedProfile?.name || "Unknown"}
      </div>
    {/if}
  </div>
</div>
