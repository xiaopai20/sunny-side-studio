/**
 * Builds src/puzzles.json — star hunts + beginner handcraft + Lichess CC0 tactics.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Chess } from 'chess.js';
import { pickLichessWorlds } from './pick-lichess.mjs';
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
  validateSaveSemantics,
  positionKey,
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
    const f = FILES.indexOf(s[0]);
    board[8 - parseInt(s[1], 10)][f] = ch;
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
  }
}

const lichessWorlds = await pickLichessWorlds();

const beginnerWorlds = [
  ...starWorlds,
  { ...captureWorld, puzzles: captureWorld.puzzles.map((p) => ({ ...p })) },
  { ...checkWorld, puzzles: checkWorld.puzzles.map((p) => ({ ...p })) },
  { ...saveWorld, puzzles: saveWorld.puzzles.map((p) => ({ ...p })) },
  { ...mate1EasyWorld, puzzles: mate1EasyWorld.puzzles.map((p) => ({ ...p })) },
];

const worlds = [...beginnerWorlds, ...lichessWorlds];

const seenFen = new Set();
for (const world of worlds) {
  for (const p of world.puzzles) {
    if (p.type === 'star_hunt') finalizeStarHunt(p);
    if (p.type === 'check') enrichBeginner(p, checkWorld.instruction);
    else if (p.type === 'capture') enrichBeginner(p, p.instruction ?? captureWorld.instruction);
    else if (p.type === 'mate1') enrichBeginner(p, p.instruction);
    const key = positionKey(p.fen);
    if (seenFen.has(key)) throw new Error(`duplicate FEN: ${p.id} ${key}`);
    seenFen.add(key);
    new Chess(p.fen);
  }
}

const meta = {
  dataSource:
    'Tactical puzzles from the Lichess open database (CC0). See PUZZLE_SOURCES.md.',
  defaultWorldIndex: { youmi: 0, ellie: 6 },
  suggestedWorld: { youmi: 'rook-stars', ellie: 'capture-easy' },
  roundSize: 5,
  worldGroups: [
    {
      id: 'learn',
      title: 'Learn the pieces',
      subtitle: 'Star hunts for each piece',
      worldIds: starWorlds.map((w) => w.id),
    },
    {
      id: 'tactics',
      title: 'First tactics',
      subtitle: 'Capture, check & save your pieces',
      worldIds: ['capture-easy', 'check', 'capture-save'],
    },
    {
      id: 'challenges',
      title: 'Big challenges',
      subtitle: 'Mates, forks, pins & more',
      worldIds: lichessWorlds.map((w) => w.id),
    },
  ],
};

writeFileSync(join(root, 'src/puzzles.json'), JSON.stringify({ meta, worlds }, null, 2));
const total = worlds.reduce((n, w) => n + w.puzzles.length, 0);
console.log(`Wrote ${total} puzzles in ${worlds.length} worlds.`);
for (const w of worlds) console.log(`  ${w.id}: ${w.puzzles.length}`);