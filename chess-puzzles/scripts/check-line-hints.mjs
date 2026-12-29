import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';
import { heroMovesFromLine } from './chess-puzzle-lib.mjs';
import { positionalHintLevel1, level1HintNamesPiece } from './positional-hints-lib.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(root, 'src/puzzles.json'), 'utf8'));

let errors = 0;

for (const world of data.worlds) {
  for (const p of world.puzzles) {
    if (!p.opponentReplies && p.type !== 'mate2' && p.type !== 'mate2_easy') continue;
    const heroes = heroMovesFromLine(p.fen, p.hero, p.solution ?? []);
    if (heroes.length < 1) continue;
    if (!level1HintNamesPiece(p)) {
      const msg = positionalHintLevel1(new Chess(p.fen), p, 0, null, false);
      console.error(`FAIL [${world.id}/${p.id}]: level-1 hint missing piece name: "${msg}"`);
      errors++;
    }
  }
}

if (errors) process.exit(1);
console.log('All line puzzle level-1 hints name a piece type.');