<script lang="ts">
  import { connectionsStore } from "$lib/stores/connections";
  import type { ConnectionProfile, ConnectionState } from "$lib/types";
  import { onMount } from "svelte";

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
    window.location.href = "/connections";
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
        <button
          onclick={openConnectionManager}
          class="px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded transition text-sm"
          title="Manage Connections"
        >
          ⚙️
        </button>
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
          onclick={() => (window.location.href = "/connections?action=new")}
          class="px-4 py-2 bg-green-600 hover:bg-green-500 text-white font-bold rounded transition"
          title="Add New Connection"
        >
          +
        </button>
      {:else}
        <button
          onclick={handleDisconnect}
          class="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold py-2 px-4 rounded transition"
        >
          Disconnect
        </button>
        <button
          onclick={openConnectionManager}
          class="px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white font-bold rounded transition"
          title="Manage Connections"
        >
          ⚙️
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
