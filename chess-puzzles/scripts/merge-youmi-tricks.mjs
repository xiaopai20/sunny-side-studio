/**
 * Add Youmi trick worlds from Lichess DB into src/puzzles.json.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { pickYoumiTrickWorlds } from './pick-lichess-youmi.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const path = join(root, 'src/puzzles.json');
const data = JSON.parse(readFileSync(path, 'utf8'));

const newWorlds = await pickYoumiTrickWorlds();
const existingIds = new Set(data.worlds.map((w) => w.id));
for (const w of newWorlds) {
  if (existingIds.has(w.id)) {
    throw new Error(`World ${w.id} already exists — remove manually before re-merge`);
  }
}

const insertAfter = data.worlds.findIndex((w) => w.id === 'mate1-more');
const at = insertAfter >= 0 ? insertAfter + 1 : data.worlds.findIndex((w) => w.id === 'mate2');
data.worlds.splice(at >= 0 ? at : data.worlds.length, 0, ...newWorlds);

const learn = data.meta.worldGroups.find((g) => g.id === 'learn');
const tactics = data.meta.worldGroups.find((g) => g.id === 'tactics');
let challenges = data.meta.worldGroups.find((g) => g.id === 'challenges');
if (!challenges) {
  challenges = { id: 'challenges', title: 'Big challenges', subtitle: '', worldIds: [] };
  data.meta.worldGroups.push(challenges);
}

const trickIds = newWorlds.map((w) => w.id);
const withoutTricks = data.meta.worldGroups.filter((g) => g.id !== 'tricks');
const mate1Ids = ['mate1-easy', 'mate1-more'];
const challengeRest = challenges.worldIds.filter(
  (id) => !trickIds.includes(id) && !mate1Ids.includes(id),
);

data.meta.worldGroups = [
  learn,
  tactics,
  {
    id: 'tricks',
    title: 'Two-step tricks',
    subtitle: 'Two moves with a reply in between',
    worldIds: trickIds,
  },
  {
    id: 'challenges',
    title: challenges.title,
    subtitle: 'One-move mates, forks, pins & more',
    worldIds: [...mate1Ids, ...challengeRest],
  },
].filter(Boolean);

writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
const n = newWorlds.reduce((s, w) => s + w.puzzles.length, 0);
console.log(`Merged ${newWorlds.length} worlds (${n} puzzles) into puzzles.json`);
for (const w of newWorlds) {
  console.log(`  ${w.id}: ${w.puzzles.length} puzzles`);
}