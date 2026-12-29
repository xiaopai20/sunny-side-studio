/**
 * Validates every puzzle in src/puzzles.json using chess.js.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Chess } from 'chess.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(root, 'src/puzzles.json'), 'utf8'));

function applyUci(chess, uci) {
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
  const promotion = uci.length > 4 ? uci[4] : undefined;
  const move = chess.move({ from, to, promotion });
  if (!move) throw new Error(`illegal move ${uci} in ${chess.fen()}`);
  return move;
}

function validateStarHunt(p) {
  if (!p.heroSolution?.length) throw new Error('missing heroSolution');
  if (p.heroSolution.length > p.maxMoves) throw new Error('exceeds maxMoves');
  const stars = new Set(p.stars);
  const collected = new Set();
  const chess = new Chess(p.fen);
  for (const uci of p.heroSolution) {
    if (chess.turn() !== p.hero) {
      const bk = chess.moves({ verbose: true }).find((m) => m.piece === 'k');
      if (!bk) throw new Error('black king stuck');
      applyUci(chess, bk.from + bk.to);
    }
    applyUci(chess, uci);
    const to = uci.slice(2, 4);
    if (stars.has(to)) collected.add(to);
  }
  if (collected.size !== stars.size) throw new Error('stars not all collected');
  const line = new Chess(p.fen);
  for (const uci of p.solution) applyUci(line, uci);
}

function validateCapture(p) {
  const chess = new Chess(p.fen);
  const before = chess.board().flat().filter(Boolean).length;
  applyUci(chess, p.solution[0]);
  const after = chess.board().flat().filter(Boolean).length;
  if (p.savePiece) {
    if (chess.turn() === p.hero && chess.isCheck()) throw new Error('still attacked');
    return;
  }
  if (after >= before) throw new Error('no capture');
}

function validateCheck(p) {
  const chess = new Chess(p.fen);
  applyUci(chess, p.solution[0]);
  if (!chess.isCheck()) throw new Error('not check');
}

function validateMate1(p) {
  const chess = new Chess(p.fen);
  applyUci(chess, p.solution[0]);
  if (!chess.isCheckmate()) throw new Error('not mate');
  const alts = [];
  const probe = new Chess(p.fen);
  for (const m of probe.moves({ verbose: true })) {
    const c = new Chess(p.fen);
    c.move({ from: m.from, to: m.to, promotion: m.promotion });
    if (c.isCheckmate()) alts.push(m.from + m.to + (m.promotion ?? ''));
  }
  if (!alts.includes(p.solution[0])) throw new Error('solution not in mate alts');
  if (p.altSolutions && p.altSolutions.sort().join() !== alts.sort().join()) {
    throw new Error('altSolutions mismatch — re-run generate-puzzles');
  }
}

function validateMate2(p) {
  const chess = new Chess(p.fen);
  for (const uci of p.solution) applyUci(chess, uci);
  if (!chess.isCheckmate()) throw new Error('not mate at end');
}

let errors = 0;
for (const world of data.worlds) {
  for (const p of world.puzzles) {
    try {
      const chess = new Chess(p.fen);
      if (chess.isCheckmate() || chess.isStalemate()) throw new Error('bad start');
      if (chess.turn() !== p.hero) throw new Error('hero must be to move');
      switch (p.type) {
        case 'star_hunt':
          validateStarHunt(p);
          break;
        case 'capture':
          validateCapture(p);
          break;
        case 'check':
          validateCheck(p);
          break;
        case 'mate1':
          validateMate1(p);
          break;
        case 'mate2':
          validateMate2(p);
          break;
        case 'fork':
        case 'pin':
        case 'win_material':
          applyUci(new Chess(p.fen), p.solution[0]);
          break;
        default:
          throw new Error(`unknown type ${p.type}`);
      }
    } catch (e) {
      console.error(`FAIL [${world.id}/${p.id}]:`, e.message);
      errors++;
    }
  }
}

const total = data.worlds.reduce((n, w) => n + w.puzzles.length, 0);
console.log(`Checked ${total} puzzles in ${data.worlds.length} worlds.`);
if (errors) process.exit(1);
console.log('All puzzles valid.');