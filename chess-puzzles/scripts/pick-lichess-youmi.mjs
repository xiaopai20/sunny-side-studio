/**
 * Pick gentle multi-step Lichess CC0 puzzles for Youmi ramp worlds.
 */
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Chess } from 'chess.js';
import {
  applyUci,
  assertLegalStart,
  heroMovesFromLine,
  lichessRowToPlay,
  materialSide,
  mateInOneUcis,
  parseCsvLine,
  positionKey,
  themesHasAny,
  themesMatch,
  verifyForcedMate2,
  inferPreviewPiece,
} from './chess-puzzle-lib.mjs';

const DB = process.env.LICHESS_PUZZLE_DB ?? '/tmp/lichess_db_puzzle.csv.zst';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function pieceCount(fen) {
  return (fen.split(' ')[0].match(/[pnbrqkPNBRQK]/g) ?? []).length;
}

function themesHasExcluded(themesStr, excluded) {
  const set = new Set(themesStr.split(/\s+/));
  return excluded.some((t) => set.has(t));
}

function lineEndsOk(play, pool) {
  const start = new Chess(play.fen);
  const before = materialSide(start, play.hero);
  const c = new Chess(play.fen);
  for (const uci of play.solution) applyUci(c, uci);
  if (pool.requireMate) return c.isCheckmate();
  if (pool.requireMaterial) return materialSide(c, play.hero) > before;
  if (pool.endAnyWin) {
    return c.isCheckmate() || materialSide(c, play.hero) > before;
  }
  return materialSide(c, play.hero) >= before;
}

const POOLS = [
  {
    id: 'two-move-tricks',
    title: 'Two-move tricks',
    emoji: '🎬',
    blurb: 'Two moves — find the little trick!',
    instruction: 'Two moves! Find the trick!',
    type: 'two_move_trick',
    need: 12,
    ratingMin: 400,
    ratingMax: 1000,
    themeExclude: ['mateIn1', 'oneMove'],
    themeAny: [
      'fork',
      'skewer',
      'discoveredAttack',
      'attraction',
      'deflection',
      'hangingPiece',
    ],
    maxPieces: 14,
    heroMoves: 2,
    requireMaterial: true,
    requireMate: false,
  },
  {
    id: 'mate-in-2-easy',
    title: 'Mate in 2: easy',
    emoji: '💫',
    blurb: 'Two moves to checkmate — gentle start!',
    instruction: 'Two moves to checkmate!',
    type: 'mate2_easy',
    need: 12,
    ratingMin: 400,
    ratingMax: 820,
    themeAll: ['mateIn2'],
    maxPieces: 14,
    heroMoves: 2,
    requireMate: true,
  },
  {
    id: 'sneaky-tricks',
    title: 'Sneaky tricks',
    emoji: '🦊',
    blurb: 'Hidden attacks and clever traps!',
    instruction: 'Two sneaky moves — watch the trick!',
    type: 'sneaky_trick',
    need: 12,
    ratingMin: 650,
    ratingMax: 1000,
    themeAny: [
      'skewer',
      'discoveredAttack',
      'doubleCheck',
      'backRankMate',
      'trappedPiece',
    ],
    maxPieces: 14,
    heroMoves: 2,
    endAnyWin: true,
  },
];

function poolWants(pool, row, play) {
  if (row.rating < pool.ratingMin || row.rating > pool.ratingMax) return false;
  if (pool.themeAll && !themesMatch(row.themes, pool.themeAll)) return false;
  if (pool.themeAny && !themesHasAny(row.themes, pool.themeAny)) return false;
  if (pool.themeExclude?.length && themesHasExcluded(row.themes, pool.themeExclude)) return false;
  if (pieceCount(play.fen) > pool.maxPieces) return false;
  const heroes = heroMovesFromLine(play.fen, play.hero, play.solution);
  if (heroes.length !== pool.heroMoves) return false;
  if (mateInOneUcis(play.fen, play.hero).length > 0) return false;
  if (pool.type === 'mate2_easy') {
    if (!verifyForcedMate2(play.fen, play.hero, heroes)) return false;
  }
  if (!lineEndsOk(play, pool)) return false;
  return true;
}

function loadExisting() {
  const data = JSON.parse(readFileSync(join(root, 'src/puzzles.json'), 'utf8'));
  const lichessIds = new Set();
  const fens = new Set();
  for (const w of data.worlds) {
    for (const p of w.puzzles) {
      if (p.lichessId) lichessIds.add(p.lichessId);
      fens.add(positionKey(p.fen));
    }
  }
  return { lichessIds, fens };
}

function toPuzzle(pool, play, index) {
  const prefix =
    pool.id === 'two-move-tricks'
      ? 't2'
      : pool.id === 'mate-in-2-easy'
        ? 'm2e'
        : 'snek';
  return {
    id: `${prefix}-${index + 1}`,
    type: pool.type,
    fen: play.fen,
    hero: play.hero,
    instruction: pool.instruction,
    solution: play.solution,
    previewPiece: inferPreviewPiece(play.fen, play.hero, play.solution[0]),
    lichessId: play.lichessId,
    lichessRating: play.rating,
    themes: play.themes,
    opponentReplies: true,
    source: 'lichess',
    setupUci: play.setupUci,
  };
}

export async function pickYoumiTrickWorlds() {
  const { lichessIds, fens } = loadExisting();
  const buckets = POOLS.map((p) => ({ pool: p, cands: [] }));

  await new Promise((resolve, reject) => {
    const zstd = spawn('zstd', ['-dc', DB]);
    const rl = createInterface({ input: zstd.stdout, crlfDelay: Infinity });
    let header = true;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      rl.close();
      zstd.kill('SIGTERM');
      resolve();
    };
    zstd.on('error', reject);
    zstd.stderr.on('data', () => {});
    rl.on('line', (line) => {
      if (done) return;
      if (header) {
        header = false;
        return;
      }
      if (buckets.every((b) => b.cands.length >= b.pool.need)) {
        finish();
        return;
      }
      const row = parseCsvLine(line);
      if (!row || Number.isNaN(row.rating)) return;
      if (lichessIds.has(row.id)) return;
      const play = lichessRowToPlay(row);
      if (!play || play.hero !== 'w') return;
      try {
        assertLegalStart(new Chess(play.fen));
      } catch {
        return;
      }
      const key = positionKey(play.fen);
      if (fens.has(key)) return;
      for (const bucket of buckets) {
        if (bucket.cands.length >= bucket.pool.need + 25) continue;
        if (!poolWants(bucket.pool, row, play)) continue;
        bucket.cands.push({ play, rating: row.rating, themes: row.themes });
        break;
      }
    });
    rl.on('close', () => {
      if (!done) resolve();
    });
    zstd.on('close', (code) => {
      if (done) return;
      if (code !== 0 && code !== null) reject(new Error(`zstd exit ${code}`));
    });
  });

  const worlds = [];
  const usedFen = new Set(fens);
  for (const { pool, cands } of buckets) {
    cands.sort((a, b) => a.rating - b.rating);
    const puzzles = [];
    for (const { play, rating, themes } of cands) {
      const key = positionKey(play.fen);
      if (usedFen.has(key)) continue;
      usedFen.add(key);
      play.rating = rating;
      play.themes = themes;
      puzzles.push(toPuzzle(pool, play, puzzles.length));
      if (puzzles.length >= pool.need) break;
    }
    if (puzzles.length < pool.need) {
      throw new Error(`Pool ${pool.id}: only ${puzzles.length}/${pool.need}`);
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
  pickYoumiTrickWorlds().then((w) => {
    console.log(JSON.stringify(w, null, 2));
  });
}