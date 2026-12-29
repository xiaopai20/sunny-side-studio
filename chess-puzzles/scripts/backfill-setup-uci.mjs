/**
 * Add setupUci (Lichess opponent setup move) to puzzles that have lichessId.
 */
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { lichessRowToPlay, parseCsvLine } from './chess-puzzle-lib.mjs';

const DB = process.env.LICHESS_PUZZLE_DB ?? '/tmp/lichess_db_puzzle.csv.zst';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const path = join(root, 'src/puzzles.json');
const data = JSON.parse(readFileSync(path, 'utf8'));

const need = new Map();
for (const w of data.worlds) {
  for (const p of w.puzzles) {
    if (p.lichessId && !p.setupUci) need.set(p.lichessId, []);
  }
}
if (need.size === 0) {
  console.log('No setupUci backfill needed.');
  process.exit(0);
}

await new Promise((resolve, reject) => {
  const zstd = spawn('zstd', ['-dc', DB]);
  const rl = createInterface({ input: zstd.stdout, crlfDelay: Infinity });
  let header = true;
  zstd.on('error', reject);
  rl.on('line', (line) => {
    if (header) {
      header = false;
      return;
    }
    if (need.size === 0) return;
    const row = parseCsvLine(line);
    if (!row || !need.has(row.id)) return;
    const play = lichessRowToPlay(row);
    if (!play?.setupUci) return;
    need.get(row.id).push(play.setupUci);
  });
  rl.on('close', resolve);
  zstd.on('close', (code) => {
    if (code !== 0 && code !== null) reject(new Error(`zstd exit ${code}`));
  });
});

let n = 0;
for (const w of data.worlds) {
  for (const p of w.puzzles) {
    if (!p.lichessId || p.setupUci) continue;
    const uci = need.get(p.lichessId)?.[0];
    if (uci) {
      p.setupUci = uci;
      n++;
    }
  }
}
writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
console.log(`Backfilled setupUci on ${n} puzzles.`);