/**
 * Refresh hand-crafted worlds in src/puzzles.json without Lichess DB.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  starWorlds,
  captureWorld,
  checkWorld,
  saveWorld,
  mate1EasyWorld,
} from './handcrafted-beginner.mjs';
import {
  mateInOneUcis,
  checkUcis,
  safeWinningCaptureUcis,
  safeSaveMoveUcis,
  positionKey,
  validateSaveSemantics,
} from './chess-puzzle-lib.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILES = 'abcdefgh';

function extractHero(fen, hero, prefer) {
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
  if (!found) throw new Error('hero not found in fen');
  return found;
}

function buildStarHuntFen(sq, type, hero) {
  const board = Array.from({ length: 8 }, () => Array(8).fill(''));
  const place = (s, ch) => {
    const file = FILES.indexOf(s[0]);
    board[8 - parseInt(s[1], 10)][file] = ch;
  };
  place(sq, hero === 'w' ? type.toUpperCase() : type);
  if (type === 'k') {
    place(hero === 'w' ? 'a8' : 'h1', hero === 'w' ? 'k' : 'K');
  } else {
    for (const corner of ['h8', 'a8']) {
      if (corner !== sq) {
        place(corner, 'k');
        break;
      }
    }
    for (const corner of ['h1', 'a1']) {
      if (corner !== sq) {
        place(corner, 'K');
        break;
      }
    }
  }
  const ranks = board.map((rank) => {
    let s = '';
    let empty = 0;
    for (const cell of rank) {
      if (!cell) empty++;
      else {
        if (empty) {
          s += empty;
          empty = 0;
        }
        s += cell;
      }
    }
    if (empty) s += empty;
    return s || '8';
  });
  return `${ranks.join('/')} ${hero} - - 0 1`;
}

function finalizeStarHunt(p) {
  p.heroSolution = [...p.solution];
  const hero = extractHero(p.fen, p.hero, p.previewPiece);
  p.fen = buildStarHuntFen(hero.sq, hero.type, p.hero);
  p.solution = [...p.heroSolution];
}

function enrichBeginner(p, defaultInstruction) {
  if (!p.instruction) p.instruction = defaultInstruction;
  if (p.type === 'check') {
    p.altSolutions = checkUcis(p.fen, p.hero);
    if (!p.altSolutions.includes(p.solution[0])) throw new Error(`${p.id}: solution not a check`);
  } else if (p.type === 'capture' && p.savePiece) {
    p.altSolutions = validateSaveSemantics(p.fen, p.hero);
    if (!p.altSolutions.includes(p.solution[0])) throw new Error(`${p.id}: solution not a safe save`);
  } else if (p.type === 'capture') {
    p.altSolutions = safeWinningCaptureUcis(p.fen, p.hero);
    if (!p.altSolutions.includes(p.solution[0])) throw new Error(`${p.id}: solution not a safe capture`);
  } else if (p.type === 'mate1') {
    p.altSolutions = mateInOneUcis(p.fen, p.hero);
    if (!p.altSolutions.includes(p.solution[0])) throw new Error(`${p.id}: solution not mate in 1`);
  }
}

const HANDCRAFTED_IDS = new Set([
  ...starWorlds.map((w) => w.id),
  captureWorld.id,
  checkWorld.id,
  saveWorld.id,
  mate1EasyWorld.id,
]);

const beginnerWorlds = [
  ...starWorlds,
  { ...captureWorld, puzzles: captureWorld.puzzles.map((p) => ({ ...p })) },
  { ...checkWorld, puzzles: checkWorld.puzzles.map((p) => ({ ...p })) },
  { ...saveWorld, puzzles: saveWorld.puzzles.map((p) => ({ ...p })) },
  { ...mate1EasyWorld, puzzles: mate1EasyWorld.puzzles.map((p) => ({ ...p })) },
];

for (const world of beginnerWorlds) {
  for (const p of world.puzzles) {
    if (p.type === 'star_hunt') finalizeStarHunt(p);
    enrichBeginner(p, world.instruction);
  }
}

const data = JSON.parse(readFileSync(join(root, 'src/puzzles.json'), 'utf8'));
const lichessWorlds = data.worlds.filter((w) => !HANDCRAFTED_IDS.has(w.id));
data.worlds = [...beginnerWorlds, ...lichessWorlds];

const seen = new Set();
for (const world of data.worlds) {
  for (const p of world.puzzles) {
    const key = positionKey(p.fen);
    if (seen.has(key)) throw new Error(`duplicate FEN ${p.id}`);
    seen.add(key);
  }
}

writeFileSync(join(root, 'src/puzzles.json'), JSON.stringify(data, null, 2) + '\n');
console.log('Merged handcrafted worlds into puzzles.json');