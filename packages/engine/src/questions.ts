import type { Battle, GameState, Player, Question, QuestionBank, Rng, ServedQuestion } from './types';
import { pick, shuffled } from './rng';

// Answer order is shuffled every time, so stored order means nothing to players.
export function serveQuestion(q: Question, rng: Rng): ServedQuestion {
  const options = shuffled([q.correct, ...q.wrong], rng);
  return { id: q.id, text: q.text, options, correct: options.indexOf(q.correct) };
}

function chooseLeastUsed(ids: string[], use: Record<string, number>, rng: Rng): string {
  const lowest = Math.min(...ids.map((id) => use[id] ?? 0));
  return pick(ids.filter((id) => (use[id] ?? 0) === lowest), rng);
}

// Rule 6: never the same set in two live rounds, never a repeat for either player.
// The topic is drawn first, evenly among those with a fresh set left, so a topic with
// more sets doesn't come up more often. If the pool runs out, the least used questions
// come back so the game cannot stall.
export function chooseSet(game: GameState, bank: QuestionBank, a: Player, b: Player, rng: Rng): string {
  const active = new Set(game.battles.map((x) => x.setId));
  const free = bank.sets.filter((s) => !active.has(s.id));
  const fresh = free.filter((s) => !a.setsPlayed.includes(s.id) && !b.setsPlayed.includes(s.id));
  let id: string;
  if (fresh.length) {
    const topic = pick([...new Set(fresh.map((s) => s.topic))], rng);
    id = pick(fresh.filter((s) => s.topic === topic), rng).id;
  } else {
    id = chooseLeastUsed((free.length ? free : bank.sets).map((s) => s.id), game.setUse, rng);
  }
  game.setUse[id] = (game.setUse[id] ?? 0) + 1;
  a.setsPlayed.push(id);
  b.setsPlayed.push(id);
  return id;
}

// Sudden death stays on the round's topic, with the same no-repeat limits as sets.
export function chooseDeath(game: GameState, bank: QuestionBank, battle: Battle, a: Player, b: Player, rng: Rng): Question {
  const onTopic = bank.death.filter((q) => q.topic === battle.topic);
  const pool = (onTopic.length ? onTopic : bank.death).map((q) => q.id);
  const active = new Set(
    game.battles.filter((x) => x.id !== battle.id && x.sudden && x.stage !== 'finished' && x.current).map((x) => x.current!.id),
  );
  const free = pool.filter((id) => !active.has(id));
  const fresh = free.filter((id) => !a.deathPlayed.includes(id) && !b.deathPlayed.includes(id));
  const id = fresh.length ? pick(fresh, rng) : chooseLeastUsed(free.length ? free : pool, game.deathUse, rng);
  game.deathUse[id] = (game.deathUse[id] ?? 0) + 1;
  a.deathPlayed.push(id);
  b.deathPlayed.push(id);
  return bank.death.find((q) => q.id === id)!;
}
