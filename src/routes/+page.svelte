<script lang="ts">
  import { invoke } from "@tauri-apps/api/core";
  import { listen } from "@tauri-apps/api/event";
  import { onMount } from "svelte";
  import { config } from "../lib/stores/config";
  import { connectionsStore } from "../lib/stores/connections";
  import MessageItem from "$lib/components/MessageItem.svelte";
  import TopicTreeComponent from "$lib/components/TopicTree.svelte";
  import ConnectionSelector from "$lib/components/connections/ConnectionSelector.svelte";
  import SettingsOverlay from "$lib/components/SettingsOverlay.svelte";
  import type {
    ConnectionState,
    Message,
    MqttMessage,
    TopicNode,
    ConnectionProfile,
  } from "$lib/types";

  let topic = $state("mqttify/test");
  let connectionState = $state<ConnectionState>("disconnected");
  let status = $state("");
  let messages = $state<Message[]>([]);
  let maxMessages = $state(1000); // Limit messages to prevent memory issues
  let activeView = $state<"live" | "tree" | "history">("live");
  let topicTree = $state<TopicNode | null>(null);
  let pinnedTopics = $state<string[]>([]);
  let selectedHistoryTopic = $state<string | null>(null);
  let topicHistory = $state<MqttMessage[]>([]);
  let subscribedTopics = $state<string[]>([]);

  let isPaused = $state(false);
  let pausedMessages = $state<Message[]>([]);
  let pausedTree = $state<TopicNode | null>(null);

  let isSettingsOpen = $state(false);

  async function refreshPinned() {
    try {
      pinnedTopics = await invoke("get_pinned_topics");
    } catch (e) {
      console.error("Failed to fetch pinned topics:", e);
    }
  }

  async function fetchHistory(topic: string) {
    selectedHistoryTopic = topic;
    try {
      topicHistory = await invoke("get_history", { topic });
    } catch (e) {
      console.error("Failed to fetch history:", e);
    }
  }

  $effect(() => {
    if (activeView === "history") {
      refreshPinned();
    }
  });

  onMount(() => {
    console.log("Setting up MQTT listeners...");

    // Load connection profiles in the background
    connectionsStore.loadProfiles();

    const unlistenBatch = listen<MqttMessage[]>("mqtt://messages", (event) => {
      const newMessages = event.payload.map((msg) => ({
        id: msg.id,
        topic: msg.topic,
        payload: msg.payload,
        timestamp: new Date(msg.timestamp).toLocaleTimeString(),
        is_oversized: msg.is_oversized,
        original_size: msg.original_size,
        expanded: false,
      }));

      if (isPaused) {
        pausedMessages = [...newMessages, ...pausedMessages].slice(
          0,
          maxMessages,
        );
      } else {
        messages = [...newMessages, ...messages].slice(0, maxMessages);
      }
    });

    const unlistenTree = listen<TopicNode>("mqtt://tree", (event) => {
      if (isPaused) {
        pausedTree = event.payload;
      } else {
        topicTree = event.payload;
      }
    });

    const unlistenPinned = listen<string[]>("mqtt://pinned_topics", (event) => {
      pinnedTopics = event.payload;
    });

    const unlistenSubscriptions = listen<string[]>(
      "mqtt://subscriptions",
      (event) => {
        subscribedTopics = event.payload;
      },
    );

    const unlistenStatus = listen<{ status: string; message: string }>(
      "mqtt://status",
      (event) => {
        console.log("Status event received:", event.payload);
        if (event.payload.status === "connected") {
          connectionState = "connected";
          status = event.payload.message;
        } else if (event.payload.status === "disconnected") {
          connectionState = "disconnected";
          status = event.payload.message;
        }
      },
    );

    const unlistenAll = listen<any>("*", (event) => {
      if (
        event.event.startsWith("mqtt://") &&
        !event.event.endsWith("messages") &&
        !event.event.endsWith("tree") &&
        !event.event.endsWith("pinned_topics")
      ) {
        console.log("🔥 MQTT Event detected:", event.event, event.payload);
      }
    });

    return () => {
      console.log("Cleaning up MQTT listeners...");
      unlistenBatch.then((fn) => fn());
      unlistenTree.then((fn) => fn());
      unlistenPinned.then((fn) => fn());
      unlistenSubscriptions.then((fn) => fn());
      unlistenStatus.then((fn) => fn());
      unlistenAll.then((fn) => fn());
    };
  });

  async function connect(profile: ConnectionProfile) {
    connectionState = "connecting";
    status = "Connecting...";
    console.log("Attempting to connect to MQTT broker...");
    try {
      const res = await invoke("connect", {
        config: {
          host: profile.host,
          port: profile.port,
          client_id: profile.client_id,
          username: profile.username,
          password: profile.password,
          use_tls: profile.use_tls,
          keep_alive: profile.keep_alive || 5,
          max_packet_size_mb:
            profile.max_packet_size_mb || $config.maxPacketSizeMb,
        },
      });
      console.log("Connect result:", res);
      status = res as string;
      connectionState = "connected";
    } catch (e) {
      console.error("Connect error:", e);
      status = "Error: " + e;
      connectionState = "disconnected";
    }
  }

  async function subscribe() {
    console.log("Attempting to subscribe to topic:", topic);
    try {
      const res = await invoke("subscribe", { topic });
      console.log("Subscribe result:", res);
      status = res as string;
    } catch (e) {
      console.error("Subscribe error:", e);
      status = "Error: " + e;
    }
  }

  async function unsubscribe(topicToUnsubscribe: string) {
    console.log("Attempting to unsubscribe from topic:", topicToUnsubscribe);
    try {
      const res = await invoke("unsubscribe", { topic: topicToUnsubscribe });
      console.log("Unsubscribe result:", res);
      status = res as string;
    } catch (e) {
      console.error("Unsubscribe error:", e);
      status = "Error: " + e;
    }
  }

  async function disconnect() {
    try {
      const res = await invoke("disconnect");
      status = res as string;
      connectionState = "disconnected";
      messages = [];
      topicTree = null;
      pausedMessages = [];
      pausedTree = null;
      isPaused = false;
    } catch (e) {
      status = "Error: " + e;
    }
  }

  function togglePause() {
    if (isPaused) {
      // Resuming: apply all buffered updates
      if (pausedMessages.length > 0) {
        messages = [...pausedMessages, ...messages].slice(0, maxMessages);
        pausedMessages = [];
      }
      if (pausedTree) {
        topicTree = pausedTree;
        pausedTree = null;
      }
    }
    isPaused = !isPaused;
  }
</script>

<main
  class="w-full h-screen p-4 flex flex-col bg-gray-900 text-white overflow-hidden"
>
  <div class="w-full flex justify-between items-center mb-4 flex-shrink-0">
    <h1 class="text-3xl font-bold text-blue-400">MQTTify</h1>
    <button
      onclick={() => (isSettingsOpen = true)}
      class="text-gray-400 hover:text-blue-400 transition flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-800"
      data-testid="open-settings"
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
          d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
        ></path>
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
        ></path>
      </svg>
      Settings
    </button>
  </div>

  <!-- Connection Selector -->
  {#if connectionState === "disconnected"}
    <div class="flex-1 flex flex-col items-center justify-center">
      <ConnectionSelector
        {connectionState}
        onConnect={connect}
        onDisconnect={disconnect}
      />
    </div>
  {:else}
    <!-- Connected State -->
    <div
      class="w-full flex-1 flex flex-col gap-4 overflow-hidden"
      data-testid="connected-view"
    >
      <!-- Subscription Form -->
      <div
        class="bg-gray-800 p-4 rounded-lg shadow-lg flex gap-2 items-end flex-shrink-0"
      >
        <div class="flex-1">
          <label for="topic" class="block text-sm font-medium mb-1">Topic</label
          >
          <input
            id="topic"
            bind:value={topic}
            class="w-full p-2 rounded bg-gray-700 border border-gray-600 focus:outline-none focus:border-blue-500"
            placeholder="mqttify/test"
            disabled={connectionState !== "connected"}
            data-testid="subscribe-input"
          />
        </div>
        <button
          onclick={() => subscribe()}
          disabled={connectionState !== "connected"}
          class="bg-green-600 hover:bg-green-500 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded transition"
        >
          Subscribe
        </button>
        <button
          onclick={disconnect}
          class="bg-red-600 hover:bg-red-500 text-white font-bold py-2 px-4 rounded transition"
        >
          Disconnect
        </button>
      </div>

      <!-- Subscriptions List -->
      <div class="bg-gray-800 p-4 rounded-lg shadow-lg flex-shrink-0">
        <h3
          class="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2"
        >
          Active Subscriptions
        </h3>
        {#if subscribedTopics.length === 0}
          <p class="text-xs text-gray-500 italic">
            No active subscriptions. Use the form above to subscribe to topics.
          </p>
        {:else}
          <div class="flex flex-wrap gap-2" data-testid="subscription-list">
            {#each subscribedTopics as t (t)}
              <div
                class="bg-gray-700 px-3 py-1.5 rounded flex items-center gap-2 border border-gray-600 group"
                data-testid="subscription-{t}"
              >
                <span class="text-sm text-blue-300 font-mono">{t}</span>
                <button
                  onclick={() => unsubscribe(t)}
                  class="text-gray-500 hover:text-red-400 transition-colors"
                  title="Unsubscribe"
                  data-testid="subscription-{t}-unsubscribe"
                >
                  <svg
                    class="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M6 18L18 6M6 6l12 12"
                    ></path>
                  </svg>
                </button>
              </div>
            {/each}
          </div>
        {/if}
      </div>

      <!-- View Switcher -->
      <div class="flex justify-between items-end">
        <div class="flex gap-2">
          <button
            class="px-4 py-2 rounded-t-lg transition-colors {activeView ===
            'live'
              ? 'bg-gray-800 text-blue-400 border-b-2 border-blue-400'
              : 'bg-gray-900 text-gray-500 hover:bg-gray-800'}"
            onclick={() => (activeView = "live")}
            data-testid="view-live"
          >
            Live View
          </button>
          <button
            class="px-4 py-2 rounded-t-lg transition-colors {activeView ===
            'tree'
              ? 'bg-gray-800 text-blue-400 border-b-2 border-blue-400'
              : 'bg-gray-900 text-gray-500 hover:bg-gray-800'}"
            onclick={() => (activeView = "tree")}
            data-testid="view-tree"
          >
            Topic Tree
          </button>
          <button
            class="px-4 py-2 rounded-t-lg transition-colors {activeView ===
            'history'
              ? 'bg-gray-800 text-blue-400 border-b-2 border-blue-400'
              : 'bg-gray-900 text-gray-500 hover:bg-gray-800'}"
            onclick={() => (activeView = "history")}
            data-testid="view-history"
          >
            History
          </button>
        </div>

        <button
          onclick={togglePause}
          class="mb-1 px-3 py-1 rounded text-xs font-bold transition-colors {isPaused
            ? 'bg-orange-600 hover:bg-orange-500 text-white animate-pulse'
            : 'bg-gray-700 hover:bg-gray-600 text-gray-300'}"
        >
          {isPaused ? "▶ Resume Updates" : "⏸ Pause Updates"}
          {#if isPaused && pausedMessages.length > 0}
            <span class="ml-1 px-1 bg-gray-900/50 rounded-full"
              >{pausedMessages.length}</span
            >
          {/if}
        </button>
      </div>

      <!-- Content Area -->
      <div
        class="bg-gray-800 p-4 rounded-b-lg rounded-r-lg shadow-lg flex-1 min-h-0 flex flex-col overflow-hidden"
      >
        {#if activeView === "live"}
          <div class="flex justify-between items-center mb-4">
            <h2 class="text-xl font-bold text-blue-300">Live Messages</h2>
            <div class="flex items-center gap-4">
              <span class="text-sm text-gray-400">
                {messages.length} / {maxMessages}
              </span>
              <button
                onclick={() => (messages = [])}
                class="text-xs bg-gray-700 hover:bg-gray-600 px-2 py-1 rounded transition"
              >
                Clear
              </button>
            </div>
          </div>
          <div class="flex-1 overflow-y-auto space-y-1 pr-2">
            {#if messages.length === 0}
              <p class="text-gray-500 text-center py-8">
                No messages yet. Subscribe to a topic to see messages.
              </p>
            {:else}
              {#each messages.slice(0, 50) as message, index (message.id)}
                <div class="message-wrapper" class:new-message={index < 5}>
                  <MessageItem
                    topic={message.topic}
                    payload={message.payload}
                    timestamp={message.timestamp}
                    is_oversized={message.is_oversized}
                    original_size={message.original_size}
                    is_pinned={pinnedTopics.includes(message.topic)}
                    {index}
                  />
                </div>
              {/each}
            {/if}
          </div>
        {:else if activeView === "tree"}
          <div class="mb-4">
            <h2 class="text-xl font-bold text-blue-300">Topic Tree</h2>
            <p class="text-xs text-gray-500 italic">
              State-oriented view showing the latest value per topic.
            </p>
          </div>
          <div class="flex-1 overflow-y-auto pr-2">
            {#if topicTree && Object.keys(topicTree.children).length > 0}
              <TopicTreeComponent node={topicTree} />
            {:else}
              <p class="text-gray-500 text-center py-8">
                No topics discovered yet. Discovering topics as messages
                arrive...
              </p>
            {/if}
          </div>
        {:else}
          <div class="flex flex-col flex-1 min-h-0">
            <div class="mb-4 flex justify-between items-center">
              <h2 class="text-xl font-bold text-blue-300">History View</h2>
              <button
                class="text-xs bg-gray-700 hover:bg-gray-600 px-2 py-1 rounded"
                onclick={refreshPinned}
              >
                Refresh
              </button>
            </div>

            <div class="flex gap-4 flex-1 min-h-0 overflow-hidden">
              <div class="w-1/3 border-r border-gray-700 pr-2 overflow-y-auto">
                <h3
                  class="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2"
                >
                  Pinned Topics
                </h3>
                {#if pinnedTopics.length === 0}
                  <p class="text-xs text-gray-600 italic">
                    No topics pinned for history. Pin topics from the Topic Tree
                    view.
                  </p>
                {:else}
                  <div class="flex flex-col gap-1">
                    {#each pinnedTopics as t}
                      <div class="flex items-center group/history">
                        <button
                          class="flex-1 text-left text-xs p-2 rounded-l transition-colors {selectedHistoryTopic ===
                          t
                            ? 'bg-blue-900/40 text-blue-300'
                            : 'hover:bg-gray-700 text-gray-400'}"
                          onclick={() => fetchHistory(t)}
                        >
                          {t}
                        </button>
                        <button
                          class="p-2 rounded-r transition-colors text-gray-500 hover:text-red-400 {selectedHistoryTopic ===
                          t
                            ? 'bg-blue-900/40'
                            : 'hover:bg-gray-700 hidden group-hover/history:block'}"
                          onclick={async (e) => {
                            e.stopPropagation();
                            await invoke("unpin_topic", { topic: t });
                            if (selectedHistoryTopic === t)
                              selectedHistoryTopic = null;
                            refreshPinned();
                          }}
                          title="Unpin Topic"
                        >
                          <svg
                            class="w-3 h-3"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              stroke-width="2"
                              d="M6 18L18 6M6 6l12 12"
                            ></path>
                          </svg>
                        </button>
                      </div>
                    {/each}
                  </div>
                {/if}
              </div>

              <div class="flex-1 overflow-y-auto">
                {#if !selectedHistoryTopic}
                  <p class="text-gray-500 text-center py-8 italic text-sm">
                    Select a pinned topic to view history.
                  </p>
                {:else if topicHistory.length === 0}
                  <p class="text-gray-500 text-center py-8 italic text-sm">
                    No history recorded for this topic yet.
                  </p>
                {:else}
                  <div class="flex flex-col gap-2">
                    <div class="flex justify-between items-center mb-2">
                      <span class="text-xs text-blue-400 font-mono truncate"
                        >{selectedHistoryTopic}</span
                      >
                      <button
                        class="text-[10px] text-red-400 hover:text-red-300"
                        onclick={async () => {
                          await invoke("unpin_topic", {
                            topic: selectedHistoryTopic,
                          });
                          selectedHistoryTopic = null;
                          refreshPinned();
                        }}
                      >
                        Unpin
                      </button>
                    </div>

                    {#each topicHistory.slice().reverse() as h}
                      <div
                        class="bg-gray-900/50 p-2 rounded border border-gray-700"
                      >
                        <div
                          class="flex justify-between text-[10px] text-gray-500 mb-1"
                        >
                          <span>{new Date(h.timestamp).toLocaleString()}</span>
                          {#if h.is_oversized}
                            <span class="text-orange-500">📏 OVERSIZED</span>
                          {/if}
                        </div>
                        <pre
                          class="font-mono text-xs text-gray-300 whitespace-pre-wrap break-all">{h.payload ||
                            "[No Data]"}</pre>
                      </div>
                    {/each}
                  </div>
                {/if}
              </div>
            </div>
          </div>
        {/if}
      </div>
    </div>
  {/if}

  <!-- Status Message -->
  {#if status}
    <p
      class="mt-4 text-center font-mono text-sm"
      class:text-red-400={status.startsWith("Error")}
      class:text-green-400={!status.startsWith("Error")}
    >
      {status}
    </p>
  {/if}
  <SettingsOverlay
    isOpen={isSettingsOpen}
    onClose={() => (isSettingsOpen = false)}
  />
</main>

<style>
  .message-wrapper {
    transition: all 0.5s ease-out;
  }

  .new-message {
    animation: highlight 1s ease-out;
  }

  @keyframes highlight {
    0% {
      background-color: rgba(59, 130, 246, 0.2);
    }
    100% {
      background-color: transparent;
    }
  }
</style>
