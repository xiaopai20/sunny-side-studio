/**
 * Builds src/puzzles.json — run with npm run generate-puzzles
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Chess } from 'chess.js';
import { tacticalWorlds } from './verified-tactical.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** @param {object} p */
function puzzle(p) {
  return p;
}

const starWorlds = [
  {
    id: 'rook-stars',
    title: 'Rook Stars',
    emoji: '🏰',
    blurb: 'Rooks go straight like a tower!',
    puzzles: [
      puzzle({ id: 'rook-1', type: 'star_hunt', fen: 'k7/8/8/8/8/8/8/4R2K w - - 0 1', hero: 'w', instruction: 'Move the rook to every star!', stars: ['e4', 'e7', 'h7'], maxMoves: 3, solution: ['e1e4', 'e4e7', 'e7h7'], previewPiece: 'r' }),
      puzzle({ id: 'rook-2', type: 'star_hunt', fen: 'k7/8/8/8/8/8/8/R6K w - - 0 1', hero: 'w', instruction: 'Catch all the stars!', stars: ['a4', 'd4', 'd8'], maxMoves: 3, solution: ['a1a4', 'a4d4', 'd4d8'], previewPiece: 'r' }),
      puzzle({ id: 'rook-3', type: 'star_hunt', fen: 'k7/8/8/8/8/8/8/5K1R w - - 0 1', hero: 'w', instruction: 'Slide to each star!', stars: ['h4', 'c4', 'c8'], maxMoves: 3, solution: ['h1h4', 'h4c4', 'c4c8'], previewPiece: 'r' }),
      puzzle({ id: 'rook-4', type: 'star_hunt', fen: 'k7/8/8/8/8/8/8/3R3K w - - 0 1', hero: 'w', instruction: 'Three moves — get them all!', stars: ['d4', 'd7', 'a7'], maxMoves: 3, solution: ['d1d4', 'd4d7', 'd7a7'], previewPiece: 'r' }),
    ],
  },
  {
    id: 'bishop-stars',
    title: 'Bishop Stars',
    emoji: '⛪',
    blurb: 'Bishops zoom diagonally!',
    puzzles: [
      puzzle({ id: 'bish-1', type: 'star_hunt', fen: 'k7/8/8/8/8/8/8/6KB w - - 0 1', hero: 'w', instruction: 'Move the bishop to every star!', stars: ['g2', 'c6', 'a4'], maxMoves: 3, solution: ['h1g2', 'g2c6', 'c6a4'], previewPiece: 'b' }),
      puzzle({ id: 'bish-2', type: 'star_hunt', fen: 'k7/8/8/8/8/8/3B4/7K w - - 0 1', hero: 'w', instruction: 'Diagonal hops to the stars!', stars: ['a5', 'd8', 'h4'], maxMoves: 3, solution: ['d2a5', 'a5d8', 'd8h4'], previewPiece: 'b' }),
      puzzle({ id: 'bish-3', type: 'star_hunt', fen: 'k7/8/8/8/8/8/8/2B4K w - - 0 1', hero: 'w', instruction: 'Collect each star!', stars: ['b2', 'f6', 'g7'], maxMoves: 3, solution: ['c1b2', 'b2f6', 'f6g7'], previewPiece: 'b' }),
      puzzle({ id: 'bish-4', type: 'star_hunt', fen: 'k7/8/8/8/8/8/8/2B4K w - - 0 1', hero: 'w', instruction: 'Three diagonal moves!', stars: ['b2', 'c3', 'd4'], maxMoves: 3, solution: ['c1b2', 'b2c3', 'c3d4'], previewPiece: 'b' }),
    ],
  },
  {
    id: 'queen-stars',
    title: 'Queen Stars',
    emoji: '👑',
    blurb: 'The queen goes anywhere!',
    puzzles: [
      puzzle({ id: 'queen-1', type: 'star_hunt', fen: 'k7/8/8/8/8/8/8/4Q2K w - - 0 1', hero: 'w', instruction: 'Queen power! Every star!', stars: ['e5', 'e8', 'b5'], maxMoves: 3, solution: ['e1e5', 'e5e8', 'e8b5'], previewPiece: 'q' }),
      puzzle({ id: 'queen-2', type: 'star_hunt', fen: 'k7/8/8/8/8/8/8/2Q4K w - - 0 1', hero: 'w', instruction: 'Straight and diagonal!', stars: ['c4', 'f4', 'f7'], maxMoves: 3, solution: ['c1c4', 'c4f4', 'f4f7'], previewPiece: 'q' }),
      puzzle({ id: 'queen-3', type: 'star_hunt', fen: 'k7/8/8/8/8/8/8/3Q3K w - - 0 1', hero: 'w', instruction: 'Visit each star!', stars: ['d5', 'd8', 'h4'], maxMoves: 3, solution: ['d1d5', 'd5d8', 'd8h4'], previewPiece: 'q' }),
      puzzle({ id: 'queen-4', type: 'star_hunt', fen: 'k7/8/8/8/8/8/8/3Q3K w - - 0 1', hero: 'w', instruction: 'Zoom to all stars!', stars: ['d4', 'a4', 'a8'], maxMoves: 3, solution: ['d1d4', 'd4a4', 'a4a8'], previewPiece: 'q' }),
    ],
  },
  {
    id: 'king-stars',
    title: 'King Stars',
    emoji: '🤴',
    blurb: 'One step at a time.',
    puzzles: [
      puzzle({ id: 'king-1', type: 'star_hunt', fen: 'k7/8/8/8/8/8/8/K7 w - - 0 1', hero: 'w', instruction: 'Walk to each star!', stars: ['b2', 'c3', 'd4'], maxMoves: 3, solution: ['a1b2', 'b2c3', 'c3d4'], previewPiece: 'k' }),
      puzzle({ id: 'king-2', type: 'star_hunt', fen: 'k7/8/8/8/8/8/8/2K5 w - - 0 1', hero: 'w', instruction: 'Tiny king steps!', stars: ['b2', 'c3', 'd4'], maxMoves: 3, solution: ['c1b2', 'b2c3', 'c3d4'], previewPiece: 'k' }),
      puzzle({ id: 'king-3', type: 'star_hunt', fen: 'k7/8/8/8/8/8/8/4K3 w - - 0 1', hero: 'w', instruction: 'Guide your king!', stars: ['e2', 'e3', 'e4'], maxMoves: 3, solution: ['e1e2', 'e2e3', 'e3e4'], previewPiece: 'k' }),
      puzzle({ id: 'king-4', type: 'star_hunt', fen: 'k7/8/8/8/8/8/8/6K1 w - - 0 1', hero: 'w', instruction: 'Step to the stars!', stars: ['g2', 'g3', 'h4'], maxMoves: 3, solution: ['g1g2', 'g2g3', 'g3h4'], previewPiece: 'k' }),
    ],
  },
  {
    id: 'knight-stars',
    title: 'Knight Stars',
    emoji: '🐴',
    blurb: 'Knights jump in an L!',
    puzzles: [
      puzzle({ id: 'knight-1', type: 'star_hunt', fen: 'k7/8/8/8/8/8/8/N6K w - - 0 1', hero: 'w', instruction: 'Hop to every star!', stars: ['c2', 'e3', 'f5'], maxMoves: 3, solution: ['a1c2', 'c2e3', 'e3f5'], previewPiece: 'n' }),
      puzzle({ id: 'knight-2', type: 'star_hunt', fen: 'k7/8/8/8/8/8/8/6NK w - - 0 1', hero: 'w', instruction: 'L-shaped jumps!', stars: ['f3', 'h4', 'g6'], maxMoves: 3, solution: ['g1f3', 'f3h4', 'h4g6'], previewPiece: 'n' }),
      puzzle({ id: 'knight-3', type: 'star_hunt', fen: 'k7/8/8/8/8/8/8/1N5K w - - 0 1', hero: 'w', instruction: 'Jump for stars!', stars: ['c3', 'b5', 'd6'], maxMoves: 3, solution: ['b1c3', 'c3b5', 'b5d6'], previewPiece: 'n' }),
      puzzle({ id: 'knight-4', type: 'star_hunt', fen: 'k7/8/8/8/8/8/8/3N3K w - - 0 1', hero: 'w', instruction: 'Knight adventure!', stars: ['e3', 'f5', 'h6'], maxMoves: 3, solution: ['d1e3', 'e3f5', 'f5h6'], previewPiece: 'n' }),
    ],
  },
  {
    id: 'pawn-stars',
    title: 'Pawn Stars',
    emoji: '⚔️',
    blurb: 'Pawns march forward!',
    puzzles: [
      puzzle({ id: 'pawn-1', type: 'star_hunt', fen: 'k7/8/8/8/8/8/4P3/7K w - - 0 1', hero: 'w', instruction: 'March up the board!', stars: ['e3', 'e4', 'e5'], maxMoves: 3, solution: ['e2e3', 'e3e4', 'e4e5'], previewPiece: 'p' }),
      puzzle({ id: 'pawn-2', type: 'star_hunt', fen: 'k7/8/8/8/8/8/3P4/7K w - - 0 1', hero: 'w', instruction: 'Forward to each star!', stars: ['d3', 'd4', 'd5'], maxMoves: 3, solution: ['d2d3', 'd3d4', 'd4d5'], previewPiece: 'p' }),
      puzzle({ id: 'pawn-3', type: 'star_hunt', fen: 'k7/8/8/8/8/8/2P5/7K w - - 0 1', hero: 'w', instruction: 'Pawn on the c-file!', stars: ['c3', 'c4', 'c5'], maxMoves: 3, solution: ['c2c3', 'c3c4', 'c4c5'], previewPiece: 'p' }),
      puzzle({ id: 'pawn-4', type: 'star_hunt', fen: 'k7/8/8/8/8/8/4P3/5K2 w - - 0 1', hero: 'w', instruction: 'March with your king nearby!', stars: ['e3', 'e4', 'e5'], maxMoves: 3, solution: ['e2e3', 'e3e4', 'e4e5'], previewPiece: 'p' }),
    ],
  },
];

const worlds = [
  ...starWorlds,
  ...tacticalWorlds.map((w) => ({
    ...w,
    puzzles: w.puzzles.map((p) => puzzle(p)),
  })),
];

function applyUci(chess, uci) {
  const move = chess.move({
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci.length > 4 ? uci[4] : undefined,
  });
  if (!move) throw new Error(`illegal ${uci}`);
}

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
        const rankNum = 8 - row;
        found = { sq: `${FILES[f]}${rankNum}`, type: t };
      }
      f++;
    }
  }
  if (!found) throw new Error('hero not found in fen');
  return found;
}

/** Valid chess.js FEN: hero + phantom kings (not shown in UI). */
function buildStarHuntFen(sq, type, hero) {
  const board = Array.from({ length: 8 }, () => Array(8).fill(''));
  const place = (s, ch) => {
    const f = FILES.indexOf(s[0]);
    const rankNum = parseInt(s[1], 10);
    board[8 - rankNum][f] = ch;
  };
  const heroCh = hero === 'w' ? type.toUpperCase() : type;
  place(sq, heroCh);
  if (type === 'k') {
    place(hero === 'w' ? 'a8' : 'h1', hero === 'w' ? 'k' : 'K');
  } else {
    for (const corner of ['a8', 'h8']) {
      if (corner !== sq) {
        place(corner, 'k');
        break;
      }
    }
    for (const corner of ['a1', 'h1']) {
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

for (const world of worlds) {
  for (const p of world.puzzles) {
    if (p.type === 'star_hunt') finalizeStarHunt(p);
    if (p.type === 'mate1') {
      const chess = new Chess(p.fen);
      const alts = [];
      for (const m of chess.moves({ verbose: true })) {
        const c = new Chess(p.fen);
        c.move({ from: m.from, to: m.to, promotion: m.promotion });
        if (c.isCheckmate()) alts.push(m.from + m.to + (m.promotion ?? ''));
      }
      p.altSolutions = alts;
    }
    try {
      new Chess(p.fen);
    } catch (e) {
      throw new Error(`${p.id} bad fen: ${e.message}`);
    }
  }
}

const meta = {
  defaultWorldIndex: { youmi: 0, ellie: 8 },
  roundSize: 5,
};

writeFileSync(join(root, 'src/puzzles.json'), JSON.stringify({ meta, worlds }, null, 2));
const total = worlds.reduce((n, w) => n + w.puzzles.length, 0);
console.log(`Wrote ${total} puzzles in ${worlds.length} worlds.`);