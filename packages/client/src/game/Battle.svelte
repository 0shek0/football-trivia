<script lang="ts">
  import { REMOVE_TWO_COST, type RoomView } from '@tb/shared';
  import { app, haptic } from '../lib/store.svelte';
  import RoundBoard from './RoundBoard.svelte';

  let { view }: { view: RoomView } = $props();

  const game = $derived(view.game!);
  const b = $derived(game.myBattle!);
  const opponentName = $derived(game.players.find((p) => p.id === b.opponentId)?.name ?? '');

  const questionKey = $derived(`${b.id}-${b.sudden}-${b.question}`);

  // The tap shows immediately, before the server has confirmed it.
  let tapped = $state<{ key: string; option: number } | null>(null);
  const picked = $derived(b.myAnswer ?? (tapped?.key === questionKey ? tapped.option : null));

  // Paying to remove two wrong answers. The server picks which, so the right one stays secret.
  const removed = $derived(b.removed ?? []);
  let removeSent = $state<string | null>(null);
  const removeOffered = $derived(b.stage === 'question' && picked === null && removed.length === 0 && removeSent !== questionKey);
  const canAfford = $derived(game.credits >= REMOVE_TWO_COST);

  function removeTwo() {
    if (!removeOffered || !canAfford) return;
    removeSent = questionKey;
    haptic();
    app.send({ t: 'removeTwo', battleId: b.id, question: b.question });
  }

  function answer(option: number) {
    if (b.stage !== 'question' || picked !== null || removed.includes(option)) return;
    tapped = { key: questionKey, option };
    haptic();
    app.send({ t: 'answer', battleId: b.id, question: b.question, option });
  }

  function optionState(i: number): string {
    if (removed.includes(i)) return 'gone';
    if (b.stage === 'reveal') {
      if (i === b.correct) return 'right';
      if (i === picked) return 'wrong';
      return 'dim';
    }
    if (picked === null) return '';
    return i === picked ? 'picked' : 'dim';
  }
</script>

<RoundBoard
  {game}
  battleId={b.id}
  left={{ id: view.you, name: 'You', score: b.myScore }}
  right={{ id: b.opponentId, name: opponentName, score: b.opponentScore }}
  stage={b.stage}
  question={b.question}
  sudden={b.sudden}
  text={b.text}
  options={b.options}
  msLeft={b.msLeft}
  {optionState}
  onOption={answer}
>
  {#snippet tools()}
    {#if removeOffered}
      <button
        class="remove-two"
        disabled={!canAfford}
        onclick={removeTwo}
        aria-label="Remove two wrong answers for {REMOVE_TWO_COST} credits. You have {game.credits}."
        title={canAfford ? 'Remove two wrong answers' : `Needs ${REMOVE_TWO_COST} credits. Win rounds to earn them.`}
      >
        <span class="cut" aria-hidden="true">½</span> Remove 2
        <span class="price"><i class="coin"></i>{REMOVE_TWO_COST}</span>
      </button>
    {/if}
  {/snippet}
  {#snippet status()}
    {#if b.stage === 'reveal'}
      {#if b.correct === b.opponentAnswer}
        <span class="op-right">{opponentName} got it right</span>
      {:else if b.opponentAnswer === null}
        <span>{opponentName} ran out of time</span>
      {:else}
        <span>{opponentName} got it wrong</span>
      {/if}
    {:else if b.opponentAnswered}
      <span class="op-right">{opponentName} has answered</span>
    {:else if picked !== null}
      <span>Waiting for {opponentName}...</span>
    {/if}
  {/snippet}
</RoundBoard>

<style>
  .remove-two {
    appearance: none;
    position: absolute;
    top: 7px;
    left: 8px;
    display: flex;
    align-items: center;
    gap: 6px;
    border: 0;
    border-radius: 999px;
    padding: 4px 6px 4px 9px;
    background: var(--gold);
    box-shadow: 0 3px 0 var(--gold-edge);
    color: var(--ink);
    font: inherit;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    touch-action: manipulation;
    transition: transform 50ms ease-out, box-shadow 50ms ease-out;
  }
  .remove-two:active:not(:disabled) {
    transform: translateY(3px);
    box-shadow: 0 0 0 var(--gold-edge);
  }
  .remove-two:disabled {
    cursor: default;
    background: var(--panel-3);
    box-shadow: 0 3px 0 var(--panel-2);
    color: var(--text-soft);
  }
  .cut {
    font-size: 14px;
  }
  .price {
    display: flex;
    align-items: center;
    gap: 3px;
    padding: 2px 7px 2px 4px;
    border-radius: 999px;
    background: rgba(0, 0, 0, 0.16);
  }
  .coin {
    width: 13px;
    height: 13px;
    border-radius: 50%;
    background: var(--gold);
    box-shadow: inset 0 0 0 2.5px #ffe08a, 0 0 0 1px rgba(0, 0, 0, 0.15);
    display: inline-block;
  }
  .op-right {
    color: var(--gold);
  }
</style>
