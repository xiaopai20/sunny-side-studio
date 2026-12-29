/**
 * Validates every puzzle in src/puzzles.json.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Chess } from 'chess.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(root, 'src/puzzles.json'), 'utf8'));

const FILES = 'abcdefgh';

function huntTargets(from, type) {
  const ff = FILES.indexOf(from[0]);
  const fr = parseInt(from[1], 10) - 1;
  const out = [];
  const add = (f, r) => {
    if (f >= 0 && f < 8 && r >= 0 && r < 8 && !(f === ff && r === fr)) out.push(`${FILES[f]}${r + 1}`);
  };
  if (type === 'r') {
    for (let f = ff + 1; f < 8; f++) add(f, fr);
    for (let f = ff - 1; f >= 0; f--) add(f, fr);
    for (let r = fr + 1; r < 8; r++) add(ff, r);
    for (let r = fr - 1; r >= 0; r--) add(ff, r);
  } else if (type === 'b') {
    for (const [df, dr] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      for (let i = 1; i < 8; i++) {
        const f = ff + df * i;
        const r = fr + dr * i;
        if (f < 0 || f > 7 || r < 0 || r > 7) break;
        add(f, r);
      }
    }
  } else if (type === 'q') {
    for (let f = ff + 1; f < 8; f++) add(f, fr);
    for (let f = ff - 1; f >= 0; f--) add(f, fr);
    for (let r = fr + 1; r < 8; r++) add(ff, r);
    for (let r = fr - 1; r >= 0; r--) add(ff, r);
    for (const [df, dr] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      for (let i = 1; i < 8; i++) {
        const f = ff + df * i;
        const r = fr + dr * i;
        if (f < 0 || f > 7 || r < 0 || r > 7) break;
        add(f, r);
      }
    }
  } else if (type === 'k') {
    for (let df = -1; df <= 1; df++)
      for (let dr = -1; dr <= 1; dr++) if (df || dr) add(ff + df, fr + dr);
  } else if (type === 'n') {
    for (const [df, dr] of [
      [2, 1],
      [2, -1],
      [-2, 1],
      [-2, -1],
      [1, 2],
      [1, -2],
      [-1, 2],
      [-1, -2],
    ])
      add(ff + df, fr + dr);
  } else if (type === 'p') {
    add(ff, fr + 1);
    if (fr === 1) add(ff, fr + 2);
  }
  return out;
}

function heroFromFen(fen, hero, prefer) {
  const rows = fen.split(' ')[0].split('/');
  const map = { r: 'r', n: 'n', b: 'b', q: 'q', k: 'k', p: 'p', R: 'r', N: 'n', B: 'b', Q: 'q', K: 'k', P: 'p' };
  let found = null;
  for (let row = 0; row < 8; row++) {
    let f = 0;
    for (const ch of rows[row]) {
      if (ch >= '1' && ch <= '8') {
        f += parseInt(ch, 10);
        continue;
      }
      const t = map[ch];
      const isHero = ch === ch.toUpperCase() ? hero === 'w' : hero === 'b';
      if (t && isHero && (!prefer || t === prefer.charAt(0).toLowerCase())) {
        found = { sq: `${FILES[f]}${8 - row}`, type: t };
      }
      f++;
    }
  }
  return found;
}

function applyUci(chess, uci) {
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
  const promotion = uci.length > 4 ? uci[4] : undefined;
  const move = chess.move({ from, to, promotion });
  if (!move) throw new Error(`illegal move ${uci} in ${chess.fen()}`);
  return move;
}

function hasMateInOne(chess, hero) {
  if (chess.turn() !== hero) return false;
  return chess.moves({ verbose: true }).some((m) => {
    const t = new Chess(chess.fen());
    t.move(m);
    return t.isCheckmate();
  });
}

function validateStarHunt(p) {
  if (!p.heroSolution?.length) throw new Error('missing heroSolution');
  if (p.heroSolution.length > p.maxMoves) throw new Error('exceeds maxMoves');
  const hero = heroFromFen(p.fen, p.hero, p.previewPiece);
  if (!hero) throw new Error('no hero on board');
  let sq = hero.sq;
  const stars = new Set(p.stars);
  const collected = new Set();
  for (const uci of p.heroSolution) {
    if (uci.slice(0, 2) !== sq) throw new Error(`move ${uci} not from ${sq}`);
    const targets = huntTargets(sq, hero.type);
    if (!targets.includes(uci.slice(2, 4))) throw new Error(`illegal hunt move ${uci}`);
    sq = uci.slice(2, 4);
    if (stars.has(sq)) collected.add(sq);
  }
  if (collected.size !== stars.size) throw new Error('stars not all collected');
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
  const start = new Chess(p.fen);
  if (hasMateInOne(start, p.hero)) throw new Error('has mate in 1 — invalid mate2');
  const chess = new Chess(p.fen);
  for (const uci of p.solution) applyUci(chess, uci);
  if (!chess.isCheckmate()) throw new Error('not mate at end');
}

let errors = 0;
for (const world of data.worlds) {
  for (const p of world.puzzles) {
    try {
      if (p.type === 'star_hunt') {
        validateStarHunt(p);
        new Chess(p.fen);
        continue;
      }
      const chess = new Chess(p.fen);
      if (chess.isCheckmate() || chess.isStalemate()) throw new Error('bad start');
      if (chess.turn() !== p.hero) throw new Error('hero must be to move');
      switch (p.type) {
        case 'star_hunt':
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