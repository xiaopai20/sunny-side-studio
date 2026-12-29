/**
 * Stream Lichess CC0 puzzle DB and pick curated puzzles per world.
 * https://database.lichess.org/#puzzles
 */
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { Chess } from 'chess.js';
import {
  applyUci,
  lichessRowToPlay,
  parseCsvLine,
  positionKey,
  themesMatch,
  themesHasAny,
  mateInOneUcis,
  verifyForcedMate2,
  assertLegalStart,
  inferPreviewPiece,
  heroMovesFromLine,
} from './chess-puzzle-lib.mjs';

const DB = process.env.LICHESS_PUZZLE_DB ?? '/tmp/lichess_db_puzzle.csv.zst';

const POOLS = [
  {
    id: 'mate1-easy',
    title: 'Checkmate in 1',
    emoji: '⭐',
    blurb: 'One move wins the game!',
    type: 'mate1',
    need: 10,
    themeAll: ['mateIn1'],
    ratingMin: 400,
    ratingMax: 800,
    instruction: 'Find checkmate in one move!',
  },
  {
    id: 'mate1-more',
    title: 'More Mates in 1',
    emoji: '🌟',
    blurb: 'Trickier one-move wins!',
    type: 'mate1',
    need: 10,
    themeAll: ['mateIn1'],
    ratingMin: 801,
    ratingMax: 1100,
    instruction: 'Checkmate in one — look closely!',
  },
  {
    id: 'mate2',
    title: 'Mate in 2',
    emoji: '✨',
    blurb: 'Two moves to checkmate!',
    type: 'mate2',
    need: 10,
    themeAll: ['mateIn2'],
    ratingMin: 400,
    ratingMax: 1100,
    instruction: 'Checkmate in two moves!',
  },
  {
    id: 'forks',
    title: 'Fork Attack',
    emoji: '🍴',
    blurb: 'One piece attacks two!',
    type: 'fork',
    need: 10,
    themeAll: ['fork'],
    ratingMin: 400,
    ratingMax: 1100,
    instruction: 'Find a move that attacks two enemy pieces at once!',
  },
  {
    id: 'pins',
    title: 'Pin Power',
    emoji: '📌',
    blurb: 'A piece is stuck!',
    type: 'pin',
    need: 10,
    themeAll: ['pin'],
    ratingMin: 400,
    ratingMax: 1100,
    instruction: 'Use a pin to win material!',
  },
  {
    id: 'win-material',
    title: 'Win Pieces',
    emoji: '💎',
    blurb: 'Grab something free!',
    type: 'win_material',
    need: 10,
    themeAny: ['hangingPiece', 'capturingDefender', 'trappedPiece', 'skewer'],
    ratingMin: 400,
    ratingMax: 1100,
    instruction: 'Win material with the best move!',
  },
];

function poolWants(pool, row) {
  if (row.rating < pool.ratingMin || row.rating > pool.ratingMax) return false;
  if (pool.themeAll && !themesMatch(row.themes, pool.themeAll)) return false;
  if (pool.themeAny && !themesHasAny(row.themes, pool.themeAny)) return false;
  return true;
}

function validateCandidate(pool, play) {
  try {
    const chess = new Chess(play.fen);
    assertLegalStart(chess);
    if (play.hero !== 'w') return false;
    if (pool.type === 'mate1') {
      const mates = mateInOneUcis(play.fen, 'w');
      if (!mates.length) return false;
      if (!mates.includes(play.solution[0])) return false;
    }
    if (pool.type === 'mate2') {
      const heroes = heroMovesFromLine(play.fen, 'w', play.solution);
      if (!heroes.length || !verifyForcedMate2(play.fen, 'w', heroes)) return false;
    }
    if (pool.type === 'fork' || pool.type === 'pin' || pool.type === 'win_material') {
      const c = new Chess(play.fen);
      applyUci(c, play.solution[0]);
    }
    return true;
  } catch {
    return false;
  }
}

function toPuzzle(pool, play, index) {
  const id = `${pool.id.slice(0, 3)}-${index + 1}`.replace(/[^a-z0-9-]/g, '');
  const pid =
    pool.id === 'mate1-easy'
      ? `m1e-${index + 1}`
      : pool.id === 'mate1-more'
        ? `m1p-${index + 1}`
        : pool.id === 'mate2'
          ? `m2-${index + 1}`
          : pool.id === 'forks'
            ? `fork-${index + 1}`
            : pool.id === 'pins'
              ? `pin-${index + 1}`
              : `wm-${index + 1}`;
  return {
    id: pid,
    type: pool.type,
    fen: play.fen,
    hero: play.hero,
    instruction: pool.instruction,
    solution: play.solution,
    previewPiece: inferPreviewPiece(play.fen, play.hero, play.solution[0]),
    lichessId: play.lichessId,
    lichessRating: play.rating,
    opponentReplies: pool.type === 'mate2',
    source: 'lichess',
  };
}

export async function pickLichessWorlds() {
  const buckets = POOLS.map((p) => ({ pool: p, cands: [] }));
  const globalFen = new Set();

  await new Promise((resolve, reject) => {
    const zstd = spawn('zstd', ['-dc', DB]);
    const rl = createInterface({ input: zstd.stdout, crlfDelay: Infinity });
    let header = true;
    zstd.on('error', reject);
    zstd.stderr.on('data', () => {});
    rl.on('line', (line) => {
      if (header) {
        header = false;
        return;
      }
      if (buckets.every((b) => b.cands.length >= b.pool.need * 4)) {
        return;
      }
      const row = parseCsvLine(line);
      if (!row || Number.isNaN(row.rating)) return;
      const play = lichessRowToPlay(row);
      if (!play || play.hero !== 'w') return;
      const key = positionKey(play.fen);
      if (globalFen.has(key)) return;
      for (const bucket of buckets) {
        if (bucket.cands.length >= bucket.pool.need * 4) continue;
        if (!poolWants(bucket.pool, row)) continue;
        if (!validateCandidate(bucket.pool, play)) continue;
        bucket.cands.push({ play, rating: row.rating });
        break;
      }
    });
    rl.on('close', resolve);
    zstd.on('close', (code) => {
      if (code !== 0 && code !== null) reject(new Error(`zstd exit ${code}`));
    });
  });

  const worlds = [];
  for (const { pool, cands } of buckets) {
    cands.sort((a, b) => a.rating - b.rating);
    const puzzles = [];
    for (const { play } of cands) {
      const key = positionKey(play.fen);
      if (globalFen.has(key)) continue;
      globalFen.add(key);
      puzzles.push(toPuzzle(pool, play, puzzles.length));
      if (puzzles.length >= pool.need) break;
    }
    if (puzzles.length < pool.need) {
      throw new Error(`Lichess pool ${pool.id}: only found ${puzzles.length}/${pool.need}`);
    }
    worlds.push({
      id: pool.id,
      title: pool.title,
      emoji: pool.emoji,
      blurb: pool.blurb,
      puzzles,
    });
  }
  return worlds;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  pickLichessWorlds().then((w) => {
    const n = w.reduce((s, x) => s + x.puzzles.length, 0);
    console.log(`Picked ${n} Lichess puzzles in ${w.length} worlds`);
  });
}