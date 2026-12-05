<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { TIMERS, TOPICS, topicName, type TopicId } from '@tb/shared';
  import { haptic } from '../lib/store.svelte';
  import { TOPIC_COLOR } from '../lib/topics';
  import TopicIcon from './TopicIcon.svelte';

  // Spins through the topics during the round intro and lands on this round's one.
  let { topic, msLeft }: { topic: TopicId; msLeft: number } = $props();

  const SPIN_MS = 2400;
  const ITEM = 54;
  const WINDOW = 96;
  const LOOPS = 4;

  // Fixed when the intro opens: later updates only change the clock, never the topic.
  const target = untrack(() => topic);
  // Someone arriving partway through, by reconnecting or spectating, joins the spin where it is.
  const elapsed = untrack(() => Math.max(0, TIMERS.battleIntroMs - msLeft));
  const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ids = TOPICS.map((t) => t.id);
  const stop = LOOPS * ids.length + ids.indexOf(target);
  // One extra turn after the stop so the reel never shows empty space below it.
  const reel = Array.from({ length: stop + ids.length }, (_, i) => ids[i % ids.length]);
  const offset = (WINDOW - ITEM) / 2;

  let landed = $state(reducedMotion || elapsed >= SPIN_MS);

  onMount(() => {
    if (landed) return;
    const timer = setTimeout(() => {
      landed = true;
      haptic(25);
    }, SPIN_MS - elapsed);
    return () => clearTimeout(timer);
  });
</script>

<div class="raffle" class:landed style="--c:{TOPIC_COLOR[target]}">
  <p class="label">Topic</p>
  <div class="window" style="height:{WINDOW}px">
    <div
      class="strip"
      class:still={reducedMotion}
      style="--from:{offset}px;--to:{offset - stop * ITEM}px;--spin:{SPIN_MS}ms;--delay:-{Math.min(elapsed, SPIN_MS)}ms"
    >
      {#each reel as id, i (i)}
        <div class="item" style="height:{ITEM}px;--ic:{TOPIC_COLOR[id]}" class:target={i === stop}>
          <span class="icon"><TopicIcon topic={id} /></span>
          <span class="name">{topicName(id)}</span>
        </div>
      {/each}
    </div>
  </div>
</div>

<style>
  .raffle {
    width: min(100%, 300px);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    margin-top: 14px;
  }
  .label {
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--text-soft);
  }
  .window {
    position: relative;
    width: 100%;
    overflow: hidden;
    border-radius: var(--radius);
    background: var(--panel);
    border: 3px solid var(--panel-3);
    transition:
      border-color 250ms,
      box-shadow 250ms;
  }
  /* Fades the neighbouring topics at the top and bottom, like a slot reel. */
  .window::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: linear-gradient(var(--panel) 0%, transparent 32%, transparent 68%, var(--panel) 100%);
  }
  .landed .window {
    border-color: var(--c);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--c) 30%, transparent);
    animation: land 420ms ease-out;
  }
  .strip {
    animation: spin var(--spin) cubic-bezier(0.12, 0.68, 0.18, 1) both;
    animation-delay: var(--delay);
  }
  .strip.still {
    animation: none;
    transform: translateY(var(--to));
  }
  .item {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    font-size: 22px;
    font-weight: 700;
    white-space: nowrap;
  }
  .icon {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    font-size: 21px;
    color: #fff;
    background: var(--ic);
  }
  .landed .item:not(.target) {
    opacity: 0.35;
    transition: opacity 250ms;
  }
  @keyframes spin {
    from {
      transform: translateY(var(--from));
    }
    to {
      transform: translateY(var(--to));
    }
  }
  @keyframes land {
    0% {
      transform: scale(1);
    }
    40% {
      transform: scale(1.06);
    }
    100% {
      transform: scale(1);
    }
  }
</style>
