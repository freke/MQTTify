<script lang="ts" module>
  // Shared expansion state across all TopicTree instances to survive re-renders
  // Use a plain object for deep reactivity in Svelte 5
  const expansionState = $state<Record<string, boolean>>({});
</script>

<script lang="ts">
  import type { TopicNode } from "$lib/types";
  import { invoke } from "@tauri-apps/api/core";
  import Self from "./TopicTree.svelte";

  let {
    node,
    depth = 0,
    parentPath = "",
  } = $props<{
    node: TopicNode;
    depth?: number;
    parentPath?: string;
  }>();

  const currentPath = $derived(
    parentPath ? `${parentPath}/${node.name}` : node.name,
  );

  // Initialize expansion state for this path if not present
  $effect(() => {
    if (expansionState[currentPath] === undefined) {
      expansionState[currentPath] = depth === 0;
    }
  });

  let open = $derived(expansionState[currentPath] || false);

  function toggleOpen() {
    expansionState[currentPath] = !open;
  }

  let showPayload = $state(false);

  function togglePayload() {
    if (node.latest_message) {
      showPayload = !showPayload;
    }
  }

  const displayPath = $derived(depth === 0 ? "" : currentPath); // Root node name is "root", don't include in path

  async function togglePin() {
    if (depth === 0) return;
    try {
      // In a real app, we'd check if pinned first, but for now we'll just toggle via a command
      // or handle the state in the parent. For simplicity, we'll just invoke.
      await invoke("pin_topic", { topic: currentPath });
      console.log("Pinned topic:", currentPath);
    } catch (e) {
      console.error("Failed to pin:", e);
    }
  }
</script>

<div
  data-testid="topic-tree-node"
  class="flex flex-col {depth > 0 ? 'ml-4 border-l border-gray-700' : ''}"
>
  <div
    class="flex items-center gap-2 py-1 px-2 hover:bg-gray-800 rounded group transition-colors"
  >
    {#if Object.keys(node.children).length > 0}
      <button
        data-testid="topic-expand-button"
        class="w-4 h-4 flex items-center justify-center text-gray-500 hover:text-blue-400 transition-transform duration-200 {open
          ? 'rotate-90'
          : ''}"
        onclick={toggleOpen}
        aria-label={open ? "Collapse" : "Expand"}
      >
        <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
          <path d="M6 6L14 10L6 14V6Z" />
        </svg>
      </button>
    {:else}
      <div class="w-4 h-4"></div>
    {/if}

    <button
      data-testid="topic-name"
      class="font-mono text-sm {node.latest_message
        ? 'text-blue-300'
        : 'text-gray-400'} hover:text-blue-400 transition-colors flex items-center gap-2"
      onclick={togglePayload}
    >
      <span>{node.name}</span>
      {#if node.message_count > 0}
        <span
          data-testid="topic-message-count"
          class="text-[10px] bg-gray-700 text-gray-400 px-1.5 py-0.5 rounded-full font-bold group-hover:bg-blue-900 group-hover:text-blue-300 transition-colors"
        >
          {node.message_count}
        </span>
      {/if}
    </button>

    {#if node.has_oversized}
      <span
        class="px-1 py-0.5 bg-orange-600 text-white text-[8px] uppercase font-bold rounded"
        title="Oversized messages received"
      >
        📏
      </span>
    {/if}

    {#if node.latest_message}
      <div
        data-testid="topic-payload-display"
        class="ml-4 mt-1 p-2 bg-gray-900/50 rounded border border-gray-700"
      >
        <div class="flex justify-between items-center mb-1">
          <span class="text-[10px] text-gray-500"
            >Latest Message &bull; {new Date(
              node.latest_message.timestamp,
            ).toLocaleTimeString()}</span
          >
          <button
            data-testid="topic-close-button"
            onclick={() => (showPayload = false)}
            class="text-[10px] text-gray-500 hover:text-gray-300"
          >
            Close
          </button>
        </div>
        {#if node.latest_message.is_oversized}
          <p class="text-[10px] text-orange-400">
            📏 [Oversized: {node.latest_message.original_size} chars]
          </p>
        {:else}
          <pre
            class="font-mono text-xs text-blue-200 whitespace-pre-wrap break-all select-text">{node
              .latest_message.payload}</pre>
        {/if}
      </div>
    {/if}
  </div>

  {#if showPayload && node.latest_message}
    <div class="ml-4 mt-1 p-2 bg-gray-900/50 rounded border border-gray-700">
      <div class="flex justify-between items-center mb-1">
        <span class="text-[10px] text-gray-500"
          >Latest Message &bull; {new Date(
            node.latest_message.timestamp,
          ).toLocaleTimeString()}</span
        >
        <button
          onclick={() => (showPayload = false)}
          class="text-[10px] text-gray-500 hover:text-gray-300"
        >
          Close
        </button>
      </div>
      {#if node.latest_message.is_oversized}
        <p class="text-[10px] text-orange-400">
          📏 [Oversized: {node.latest_message.original_size} chars]
        </p>
      {:else}
        <pre
          class="font-mono text-xs text-blue-200 whitespace-pre-wrap break-all select-text">{node
            .latest_message.payload}</pre>
      {/if}
    </div>
  {/if}

  {#if open && Object.keys(node.children).length > 0}
    <div class="flex flex-col">
      {#each Object.keys(node.children) as name (name)}
        <Self
          node={node.children[name]}
          depth={depth + 1}
          parentPath={depth === 0 ? "" : currentPath}
        />
      {/each}
    </div>
  {/if}
</div>
