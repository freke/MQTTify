<script lang="ts">
  import { Collapsible } from "melt/builders";
  import { invoke } from "@tauri-apps/api/core";

  let {
    topic,
    payload,
    timestamp,
    is_oversized,
    original_size,
    is_pinned,
    index,
  } = $props<{
    topic: string;
    payload: string;
    timestamp: string;
    is_oversized: boolean;
    original_size: number;
    is_pinned: boolean;
    index: number;
  }>();

  // Initialize Melt UI Collapsible class
  const collapsible = new Collapsible();

  async function togglePin(e: Event) {
    e.stopPropagation(); // Don't expand the collapsible
    try {
      if (is_pinned) {
        await invoke("unpin_topic", { topic });
        console.log("Unpinned topic from live view:", topic);
      } else {
        await invoke("pin_topic", { topic });
        console.log("Pinned topic from live view:", topic);
      }
    } catch (e) {
      console.error("Failed to toggle pin:", e);
    }
  }
</script>

<div
  data-testid="message-item"
  class="bg-gray-700 rounded border-l-2 border-blue-500 hover:bg-gray-600 transition-all overflow-hidden group"
  class:border-yellow-500={is_pinned}
  style="opacity: {1 - index * 0.01};"
>
  <div class="p-2 cursor-pointer flex flex-col gap-1" {...collapsible.trigger}>
    <div class="flex justify-between items-start">
      <div class="flex items-center flex-1 mr-2 overflow-hidden">
        {#if is_pinned}
          <span
            data-testid="pinned-indicator"
            class="mr-1 text-yellow-500 text-[10px]"
            title="Pinned">📌</span
          >
        {/if}
        <span
          data-testid="message-topic"
          class="font-mono text-xs text-blue-300 truncate"
          title={topic}
        >
          {topic}
        </span>
        {#if is_oversized}
          <span
            data-testid="oversized-indicator"
            class="ml-2 px-1 py-0.5 bg-orange-600 text-white text-[10px] uppercase font-bold rounded flex-shrink-0"
            title={`Original size was ${original_size} characters`}
          >
            📏 oversized
          </span>
        {/if}
      </div>
      <div class="flex items-center gap-2 flex-shrink-0">
        <button
          data-testid="pin-button"
          onclick={togglePin}
          class="text-[10px] px-1 rounded transition {is_pinned
            ? 'bg-yellow-600 hover:bg-yellow-500 text-white'
            : 'hidden group-hover:block bg-blue-600 hover:bg-blue-500 text-white'}"
          title={is_pinned ? "Unpin Topic" : "Pin for History"}
        >
          {is_pinned ? "Unpin" : "Pin"}
        </button>
        <span class="text-[10px] text-gray-400 whitespace-nowrap"
          >{timestamp}</span
        >
        <svg
          class="w-3 h-3 text-gray-400 transition-transform duration-200 {collapsible.open
            ? 'rotate-180'
            : ''}"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </div>
    </div>

    {#if !collapsible.open}
      <p class="font-mono text-[11px] text-gray-400 truncate">
        {payload.slice(0, 100)}{payload.length > 100 ? "..." : ""}
      </p>
    {/if}
  </div>

  {#if collapsible.open}
    <div
      {...collapsible.content}
      class="bg-gray-800/50 border-t border-gray-600"
    >
      <div class="p-2">
        {#if is_oversized}
          <div
            class="flex flex-col gap-2 p-2 bg-orange-900/20 rounded border border-orange-800/30"
          >
            <p class="text-[11px] text-orange-300 font-medium">
              Message data dropped due to size limits ({original_size} chars).
            </p>
            <p class="text-[10px] text-orange-400/70 italic">
              Only the metadata was retained to protect system performance.
            </p>
          </div>
        {:else}
          <pre
            class="font-mono text-xs text-gray-300 whitespace-pre-wrap break-all leading-relaxed select-text">{payload}</pre>
        {/if}
      </div>
    </div>
  {/if}
</div>
