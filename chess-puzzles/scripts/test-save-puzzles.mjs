/**
 * Unit tests: save puzzles accept exactly the engine-independent safe move set.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';
import {
  isSaveCandidateMove,
  safeSaveMoveUcis,
  threatenedHeroSquares,
  validateSaveSemantics,
} from './chess-puzzle-lib.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(root, '../src/puzzles.json'), 'utf8'));

function threatenedSquares(fen, hero) {
  return threatenedHeroSquares(new Chess(fen), hero);
}

function listCandidateUcis(fen, hero) {
  const start = new Chess(fen);
  const threatened = threatenedSquares(fen, hero);
  const out = [];
  for (const m of start.moves({ verbose: true })) {
    const t = new Chess(fen);
    if (!isSaveCandidateMove(start, m, threatened, hero)) continue;
    out.push(m.from + m.to + (m.promotion ?? ''));
  }
  return out;
}

let failed = 0;

for (const world of data.worlds) {
  for (const p of world.puzzles) {
    if (!p.savePiece) continue;
    const safe = [...safeSaveMoveUcis(p.fen, p.hero)].sort();
    const alts = [...(p.altSolutions ?? [])].sort();
    const candidates = listCandidateUcis(p.fen, p.hero);

    if (safe.join(',') !== alts.join(',')) {
      console.error(
        `${p.id}: altSolutions mismatch\n  want ${safe.join(',')}\n  got  ${alts.join(',')}`,
      );
      failed++;
    }

    try {
      validateSaveSemantics(p.fen, p.hero);
    } catch (e) {
      console.error(`${p.id}: validateSaveSemantics: ${e.message}`);
      failed++;
    }

    for (const uci of candidates) {
      const accepted = alts.includes(uci);
      const should = safe.includes(uci);
      if (accepted !== should) {
        console.error(
          `${p.id}: move ${uci} accepted=${accepted} should=${should}`,
        );
        failed++;
      }
    }

    for (const uci of alts) {
      if (!safe.includes(uci)) {
        console.error(`${p.id}: spurious alt ${uci}`);
        failed++;
      }
    }
  }
}

if (failed === 0) {
  const save6 = data.worlds
    .flatMap((w) => w.puzzles)
    .find((p) => p.id === 'save-6');
  const only = save6?.altSolutions ?? [];
  if (only.length !== 1 || only[0] !== 'd2c3') {
    console.error(`save-6 must be only d2c3, got ${only.join(',')}`);
    failed++;
  }
}

if (failed > 0) {
  console.error(`save puzzle tests failed: ${failed} issue(s)`);
  process.exit(1);
}
console.log('All save puzzle enumeration tests passed.');