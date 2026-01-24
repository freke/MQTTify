<script lang="ts">
  import { onMount } from "svelte";
  import { connectionsStore } from "$lib/stores/connections";
  import ConnectionForm from "$lib/components/connections/ConnectionForm.svelte";
  import type { ConnectionProfile } from "$lib/types";

  let profiles: ConnectionProfile[] = [];
  let isLoading = true;
  let showForm = false;
  let editingProfile: Partial<ConnectionProfile> | null = null;
  let searchTerm = "";

  onMount(async () => {
    await connectionsStore.loadProfiles();

    // Check if we should show form for new profile
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("action") === "new") {
      showForm = true;
    }
  });

  connectionsStore.subscribe((state) => {
    profiles = state.profiles;
    isLoading = state.isLoading;
  });

  $: filteredProfiles = profiles.filter(
    (profile) =>
      profile.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      profile.host.toLowerCase().includes(searchTerm.toLowerCase()) ||
      profile.client_id.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  function handleNewProfile() {
    editingProfile = {};
    showForm = true;
  }

  function handleEditProfile(profile: ConnectionProfile) {
    editingProfile = profile;
    showForm = true;
  }

  async function handleSaveProfile(profile: ConnectionProfile) {
    try {
      await connectionsStore.saveProfile(profile);
      showForm = false;
      editingProfile = null;
    } catch (error) {
      console.error("Failed to save profile:", error);
    }
  }

  function handleCancelForm() {
    showForm = false;
    editingProfile = null;
  }

  async function handleDeleteProfile(profile: ConnectionProfile) {
    if (
      confirm(
        `Are you sure you want to delete the connection profile "${profile.name}"?`,
      )
    ) {
      try {
        await connectionsStore.deleteProfile(profile.id);
      } catch (error) {
        console.error("Failed to delete profile:", error);
      }
    }
  }

  async function handleSetActiveProfile(profile: ConnectionProfile) {
    try {
      await connectionsStore.setActiveProfile(profile.id);
    } catch (error) {
      console.error("Failed to set active profile:", error);
    }
  }

  function formatDate(timestamp: number): string {
    return (
      new Date(timestamp).toLocaleDateString() +
      " " +
      new Date(timestamp).toLocaleTimeString()
    );
  }

  function getLastUsedText(profile: ConnectionProfile): string {
    return profile.last_used ? formatDate(profile.last_used) : "Never";
  }
</script>

<main
  class="w-full h-screen p-4 flex flex-col bg-gray-900 text-white overflow-hidden"
>
  <div class="w-full h-full flex flex-col">
    <!-- Header -->
    <div class="flex justify-between items-center mb-8">
      <h1 class="text-3xl font-bold text-blue-400">Connection Manager</h1>
      <div class="flex gap-3">
        <a
          href="/"
          class="bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-6 rounded transition inline-block"
        >
          ← Back to Client
        </a>
        <button
          onclick={handleNewProfile}
          class="bg-green-600 hover:bg-green-500 text-white font-bold py-2 px-6 rounded transition"
          data-testid="add-connection-button"
        >
          + New Connection
        </button>
      </div>
    </div>

    <!-- Search Bar -->
    <div class="mb-6">
      <input
        type="text"
        bind:value={searchTerm}
        placeholder="Search connections by name, host, or client ID..."
        class="w-full p-3 rounded bg-gray-800 border border-gray-700 focus:outline-none focus:border-blue-500"
      />
    </div>

    <!-- Connection Form (shown when adding/editing) -->
    {#if showForm}
      <div class="mb-8">
        <ConnectionForm
          profile={editingProfile || undefined}
          onSave={handleSaveProfile}
          onCancel={handleCancelForm}
        />
      </div>
    {:else}
      <!-- Connections List -->
      <div class="space-y-4 flex-1 overflow-y-auto pr-2">
        {#if isLoading}
          <div class="text-center py-8 text-gray-400">
            Loading connection profiles...
          </div>
        {:else if filteredProfiles.length === 0}
          <div class="text-center py-8 bg-gray-800 rounded-lg">
            {#if profiles.length === 0}
              <h3 class="text-xl font-semibold mb-2">No Connection Profiles</h3>
              <p class="text-gray-400 mb-4">
                Create your first MQTT connection profile to get started.
              </p>
              <button
                onclick={handleNewProfile}
                class="bg-green-600 hover:bg-green-500 text-white font-bold py-2 px-6 rounded transition"
              >
                + Create First Connection
              </button>
            {:else}
              <h3 class="text-xl font-semibold mb-2">
                No Matching Connections
              </h3>
              <p class="text-gray-400">Try adjusting your search terms.</p>
            {/if}
          </div>
        {:else}
          {#each filteredProfiles as profile}
            <div
              class="bg-gray-800 rounded-lg p-6 border border-gray-700 hover:border-blue-600 transition"
              data-testid="connection-{profile.name}"
            >
              <div class="flex justify-between items-start">
                <div class="flex-1">
                  <!-- Profile Name and Status -->
                  <div class="flex items-center gap-3 mb-3">
                    <h3 class="text-xl font-semibold text-blue-300">
                      {profile.name}
                    </h3>
                    {#if profile.is_active}
                      <span
                        class="px-2 py-1 bg-green-900/50 text-green-400 text-xs rounded-full"
                        >Active</span
                      >
                    {/if}
                  </div>

                  <!-- Connection Details -->
                  <div
                    class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 text-sm"
                  >
                    <div>
                      <span class="text-gray-400">Broker:</span>
                      <span class="text-white ml-2 font-mono"
                        >{profile.host}:{profile.port}</span
                      >
                    </div>
                    <div>
                      <span class="text-gray-400">Client ID:</span>
                      <span class="text-white ml-2 font-mono"
                        >{profile.client_id}</span
                      >
                    </div>
                    {#if profile.username}
                      <div>
                        <span class="text-gray-400">Auth:</span>
                        <span class="text-white ml-2">Username configured</span>
                      </div>
                    {/if}
                    {#if profile.use_tls}
                      <div>
                        <span class="text-gray-400">TLS:</span>
                        <span class="text-green-400 ml-2">Enabled</span>
                      </div>
                    {/if}
                    <div>
                      <span class="text-gray-400">Created:</span>
                      <span class="text-white ml-2"
                        >{formatDate(profile.created_at)}</span
                      >
                    </div>
                    <div>
                      <span class="text-gray-400">Last Used:</span>
                      <span class="text-white ml-2"
                        >{getLastUsedText(profile)}</span
                      >
                    </div>
                  </div>

                  <!-- Actions -->
                  <div class="flex gap-2">
                    <button
                      onclick={() => handleSetActiveProfile(profile)}
                      disabled={profile.is_active}
                      class="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:cursor-not-allowed text-white text-sm font-medium rounded transition"
                      data-testid="connection-{profile.name}-connect"
                    >
                      {profile.is_active ? "Currently Active" : "Set Active"}
                    </button>
                    <button
                      onclick={() => handleEditProfile(profile)}
                      class="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white text-sm font-medium rounded transition"
                    >
                      Edit
                    </button>
                    <button
                      onclick={() => handleDeleteProfile(profile)}
                      class="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-sm font-medium rounded transition"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          {/each}
        {/if}
      </div>
    {/if}
  </div>
</main>
