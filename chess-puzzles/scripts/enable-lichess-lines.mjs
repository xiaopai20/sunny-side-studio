/**
 * Set opponentReplies: true on Lichess puzzles whose solution is a multi-move line.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const path = join(root, 'src/puzzles.json');
const data = JSON.parse(readFileSync(path, 'utf8'));

let n = 0;
for (const w of data.worlds) {
  for (const p of w.puzzles) {
    if (p.source === 'lichess' && p.solution?.length > 1 && !p.opponentReplies) {
      p.opponentReplies = true;
      n++;
    }
  }
}
writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
console.log(`Enabled opponentReplies on ${n} Lichess line puzzles.`);