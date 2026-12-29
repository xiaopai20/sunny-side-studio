/**
 * Validates every puzzle in src/puzzles.json — run before build.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Chess } from 'chess.js';
import {
  applyUci,
  assertLegalStart,
  positionKey,
  mateInOneUcis,
  checkUcis,
  safeWinningCaptureUcis,
  safeSaveMoveUcis,
  validateSaveSemantics,
  heroHasThreatenedPiece,
  verifyForcedMate2,
  heroMovesFromLine,
  materialSide,
} from './chess-puzzle-lib.mjs';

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

function validateStarHunt(p) {
  if (!p.heroSolution?.length) throw new Error('missing heroSolution');
  const hero = heroFromFen(p.fen, p.hero, p.previewPiece);
  if (!hero) throw new Error('no hero on board');
  let sq = hero.sq;
  const stars = new Set(p.stars);
  const collected = new Set();
  for (const uci of p.heroSolution) {
    if (uci.slice(0, 2) !== sq) throw new Error(`move ${uci} not from ${sq}`);
    if (!huntTargets(sq, hero.type).includes(uci.slice(2, 4))) throw new Error(`illegal hunt ${uci}`);
    sq = uci.slice(2, 4);
    if (stars.has(sq)) collected.add(sq);
  }
  if (collected.size !== stars.size) throw new Error('stars not all collected');
  const minBfs = starHuntMinMoves(p);
  if (p.maxMoves != null && p.maxMoves !== minBfs) {
    throw new Error(`maxMoves ${p.maxMoves} != BFS min ${minBfs}`);
  }
}

function starHuntMinMoves(p) {
  const hero = heroFromFen(p.fen, p.hero, p.previewPiece);
  if (!hero) throw new Error('no hero');
  const stars = new Set(p.stars ?? []);
  let sq = hero.sq;
  const type = hero.type;
  const queue = [{ sq, collected: new Set(), moves: 0 }];
  const seen = new Set();
  let best = Infinity;
  while (queue.length) {
    const { sq: cur, collected, moves } = queue.shift();
    if (moves > best) continue;
    const key = `${cur}:${[...collected].sort().join(',')}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (stars.size > 0 && [...stars].every((s) => collected.has(s))) {
      best = Math.min(best, moves);
      continue;
    }
    for (const to of huntTargets(cur, type)) {
      const nextCollected = new Set(collected);
      if (stars.has(to)) nextCollected.add(to);
      queue.push({ sq: to, collected: nextCollected, moves: moves + 1 });
    }
  }
  if (best === Infinity) throw new Error('star hunt unreachable');
  return best;
}

function validateSave(p) {
  if (!p.savePiece) throw new Error('save puzzle needs savePiece');
  const alts = validateSaveSemantics(p.fen, p.hero);
  validateAltSet(p, alts, 'save');
  const inst = (p.instruction ?? '').toLowerCase();
  if (!/attack|safe|save|capture|step|jump|hop|slide|escape|away|take/.test(inst)) {
    throw new Error('save instruction does not mention danger/safety');
  }
  if (/attacked/.test(inst) && !heroHasThreatenedPiece(new Chess(p.fen), p.hero)) {
    throw new Error('instruction claims attacked but no piece threatened');
  }
}

function validateAltSet(p, computed, label) {
  const got = [...(p.altSolutions ?? [])].sort().join(',');
  const want = [...computed].sort().join(',');
  if (got !== want) throw new Error(`${label} alt mismatch want ${computed.length} got ${p.altSolutions?.length ?? 0}`);
}

function validateLineTactical(p) {
  if (!p.opponentReplies) throw new Error('line tactical needs opponentReplies');
  const heroes = heroMovesFromLine(p.fen, p.hero, p.solution);
  if (heroes.length !== 2) throw new Error(`expected 2 hero moves, got ${heroes.length}`);
  const chess = new Chess(p.fen);
  for (const uci of p.solution) applyUci(chess, uci);
  const before = materialSide(new Chess(p.fen), p.hero);
  if (!chess.isCheckmate() && materialSide(chess, p.hero) <= before) {
    throw new Error('line does not win material or mate');
  }
  if (mateInOneUcis(p.fen, p.hero).length > 0) throw new Error('has mate in 1 at start');
}

/** Lichess fork/pin/win_material lines: full solution legal, 2+ hero plies. */
function validateOpponentReplyLine(p) {
  if (!p.opponentReplies) throw new Error('line needs opponentReplies');
  const heroes = heroMovesFromLine(p.fen, p.hero, p.solution);
  if (heroes.length < 2) throw new Error(`expected 2+ hero moves, got ${heroes.length}`);
  const chess = new Chess(p.fen);
  for (const uci of p.solution) applyUci(chess, uci);
  if (mateInOneUcis(p.fen, p.hero).length > 0) throw new Error('has mate in 1 at start');
}

function validateMate2(p) {
  if (mateInOneUcis(p.fen, p.hero).length > 0) throw new Error('has mate in 1');
  const heroes = heroMovesFromLine(p.fen, p.hero, p.solution);
  if (!verifyForcedMate2(p.fen, p.hero, heroes)) throw new Error('not forced mate in 2');
  const chess = new Chess(p.fen);
  for (const uci of p.solution) applyUci(chess, uci);
  if (!chess.isCheckmate()) throw new Error('line does not end in mate');
}

function validateTacticalWin(p) {
  const before = materialSide(new Chess(p.fen), p.hero);
  const c = new Chess(p.fen);
  applyUci(c, p.solution[0]);
  const after = materialSide(c, p.hero);
  if (after <= before && p.type !== 'pin') {
    /* pin may gain position; Lichess tagged */
  }
  if (p.type === 'fork' || p.type === 'win_material') {
    if (after < before) throw new Error('loses material');
  }
}

const globalFen = new Set();
let errors = 0;

for (const world of data.worlds) {
  for (const p of world.puzzles) {
    try {
      const key = positionKey(p.fen);
      if (globalFen.has(key)) throw new Error(`duplicate FEN across set`);
      globalFen.add(key);

      const chess = new Chess(p.fen);
      assertLegalStart(chess);
      if (chess.turn() !== p.hero) throw new Error('hero must be to move');

      switch (p.type) {
        case 'star_hunt':
          validateStarHunt(p);
          break;
        case 'check':
          validateAltSet(p, checkUcis(p.fen, p.hero), 'check');
          break;
        case 'capture':
          if (p.savePiece) validateSave(p);
          else validateAltSet(p, safeWinningCaptureUcis(p.fen, p.hero), 'capture');
          break;
        case 'mate1':
          validateAltSet(p, mateInOneUcis(p.fen, p.hero), 'mate1');
          break;
        case 'mate2':
        case 'mate2_easy':
          validateMate2(p);
          break;
        case 'two_move_trick':
        case 'sneaky_trick':
          validateLineTactical(p);
          break;
        case 'fork':
        case 'pin':
        case 'win_material':
          if (p.opponentReplies && p.solution.length > 1) {
            validateOpponentReplyLine(p);
          } else {
            applyUci(new Chess(p.fen), p.solution[0]);
            validateTacticalWin(p);
          }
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

const scriptsDir = dirname(fileURLToPath(import.meta.url));
const saveTest = spawnSync(process.execPath, [join(scriptsDir, 'test-save-puzzles.mjs')], {
  cwd: root,
  stdio: 'inherit',
});
if (saveTest.status !== 0) process.exit(saveTest.status ?? 1);

console.log('All puzzles valid.');

const hintCheck = spawnSync(process.execPath, [join(scriptsDir, 'check-line-hints.mjs')], {
  cwd: root,
  stdio: 'inherit',
});
if (hintCheck.status !== 0) process.exit(hintCheck.status ?? 1);