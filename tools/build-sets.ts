// Builds content/questions/standard.json from the pool files in content/questions/pools/<topic>/.
// Every set stays inside one topic, so the raffle before a round can name it. Within a topic,
// sets mix its pool files, so one round never feels like five questions on the same thing.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { TOPICS } from '../packages/shared/src/settings';
import type { RawQuestion, RawSet } from './question-rules';

const dir = new URL('../content/questions/', import.meta.url);
// Set ids keep a letter per topic. Football keeps "s" so older ids stay valid.
const PREFIX: Record<string, string> = { football: 's', geography: 'g', history: 'h', general: 'k' };

// Fixed seed: rebuilding with the same questions always gives the same sets.
let state = 2024;
const random = () => {
  state = (state + 0x6d2b79f5) >>> 0;
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const shuffle = <T>(items: T[]): T[] => {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
};

const sets: RawSet[] = [];
for (const { id: topic } of TOPICS) {
  const folder = new URL(`pools/${topic}/`, dir);
  const files = readdirSync(folder).filter((f) => f.endsWith('.json')).sort();
  const pools = files.map((f) => shuffle(JSON.parse(readFileSync(new URL(f, folder), 'utf8')) as RawQuestion[]));
  const total = pools.reduce((sum, p) => sum + p.length, 0);
  let made = 0;
  for (;;) {
    // Draw from the fullest pools, and never the same pool twice in a set.
    const picks = pools.filter((p) => p.length > 0).sort((a, b) => b.length - a.length).slice(0, 5);
    if (picks.length < 5) break;
    made++;
    sets.push({ id: `${PREFIX[topic]}${String(made).padStart(3, '0')}`, topic, questions: shuffle(picks.map((p) => p.pop()!)) });
  }
  console.log(`${topic}: ${files.length} pools, ${total} questions, ${made} sets, ${total - made * 5} unused`);
  files.forEach((f, i) => console.log(`  ${f}: ${JSON.parse(readFileSync(new URL(f, folder), 'utf8')).length}`));
}

writeFileSync(new URL('standard.json', dir), `[\n${sets.map((s) => JSON.stringify(s)).join(',\n')}\n]\n`);
console.log(`${sets.length} sets in all`);
