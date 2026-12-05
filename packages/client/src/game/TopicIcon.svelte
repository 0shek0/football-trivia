<script lang="ts">
  import type { TopicId } from '@tb/shared';

  let { topic }: { topic: TopicId } = $props();
</script>

<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  {#if topic === 'football'}
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5l3.8 2.8-1.5 4.4H9.7l-1.5-4.4z" fill="currentColor" stroke-width="1.4" />
    <path d="M12 7.5V3.2M15.8 10.3l4.3-1.4M14.3 14.7l2.6 3.7M9.7 14.7l-2.6 3.7M8.2 10.3L3.9 8.9" stroke-width="1.4" />
  {:else if topic === 'geography'}
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z" />
  {:else if topic === 'history'}
    <path d="M4 20h16M5 9h14M12 3.5L19 8H5z" />
    <path d="M7 9v11M12 9v11M17 9v11" />
  {:else}
    <path d="M9 18h6M10 21h4" />
    <path d="M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z" />
  {/if}
</svg>

<style>
  svg {
    width: 1em;
    height: 1em;
    display: block;
    flex: none;
  }
</style>
