import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';

const pkgRoot = join(fileURLToPath(import.meta.url), '..', '..');

export const puzzles = JSON.parse(
  readFileSync(join(pkgRoot, 'src/puzzles.json'), 'utf8'),
);

export function flatPuzzles() {
  const out = [];
  for (const world of puzzles.worlds) {
    world.puzzles.forEach((puzzle, index) => out.push({ world, puzzle, index }));
  }
  return out;
}

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
};

export function startDistServer() {
  const dist = join(pkgRoot, 'dist');
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      let urlPath = (req.url ?? '/').split('?')[0] || '/';
      if (urlPath === '/') urlPath = '/index.html';
      const p = join(dist, urlPath.replace(/^\//, ''));
      if (!existsSync(p) || !extname(p)) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[extname(p)] ?? 'application/octet-stream' });
      res.end(readFileSync(p));
    });
    server.listen(0, () => resolve(server));
  });
}

function applyUci(chess, uci) {
  const move = chess.move({
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci.length > 4 ? uci[4] : undefined,
  });
  if (!move) throw new Error(`illegal ${uci} at ${chess.fen()}`);
}

const LINE_TYPES = new Set([
  'mate2',
  'mate2_easy',
  'two_move_trick',
  'sneaky_trick',
]);

function isLinePuzzle(p) {
  return p.opponentReplies === true || LINE_TYPES.has(p.type);
}

/** Hero-only moves in play order (matches app puzzleEngine). */
export function heroMovesForPuzzle(p) {
  if (p.type === 'star_hunt') return [...(p.heroSolution ?? [])];
  if (isLinePuzzle(p)) {
    const chess = new Chess(p.fen);
    const moves = [];
    let i = 0;
    while (i < p.solution.length) {
      if (chess.turn() === p.hero) {
        moves.push(p.solution[i]);
        applyUci(chess, p.solution[i]);
        i++;
      } else {
        applyUci(chess, p.solution[i]);
        i++;
      }
    }
    return moves;
  }
  return [p.solution[0]];
}

export async function tapSquare(page, sq, useTouch) {
  const loc = page.locator(`[data-sq="${sq}"]`);
  if (useTouch) await loc.tap();
  else await loc.click();
}

export async function solveLinePuzzleOnPage(page, puzzle, tapOrTouch) {
  const tap =
    typeof tapOrTouch === 'function'
      ? tapOrTouch
      : (pg, sq) => tapSquare(pg, sq, tapOrTouch);
  const heroes = heroMovesForPuzzle(puzzle);
  for (let h = 0; h < heroes.length; h++) {
    const uci = heroes[h];
    const from = uci.slice(0, 2);
    const to = uci.slice(2, 4);
    await tap(page, from);
    await tap(page, to);
    if (h < heroes.length - 1) {
      await page.waitForTimeout(950);
      await page.locator('.your-turn-msg, .line-progress-label').first().waitFor({
        timeout: 8000,
      });
    }
  }
}

export async function solvePuzzleOnPage(page, puzzle, useTouch) {
  if (isLinePuzzle(puzzle)) {
    return solveLinePuzzleOnPage(page, puzzle, useTouch);
  }
  for (const uci of heroMovesForPuzzle(puzzle)) {
    const from = uci.slice(0, 2);
    const to = uci.slice(2, 4);
    await tapSquare(page, from, useTouch);
    await tapSquare(page, to, useTouch);
    await page.locator(`[data-puzzle-id="${puzzle.id}"]`).waitFor({ state: 'visible' });
  }
}

export async function assertSquareBoard(page) {
  const dims = await page.locator('.board .sq').evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { w: r.width, h: r.height };
    }),
  );
  if (dims.length !== 64) throw new Error(`Expected 64 squares, got ${dims.length}`);
  const refW = dims[0].w;
  const refH = dims[0].h;
  for (let i = 0; i < dims.length; i++) {
    const { w, h } = dims[i];
    if (Math.abs(w - refW) > 1.5 || Math.abs(h - refH) > 1.5) {
      throw new Error(`Square ${i} unequal: ${w}x${h} vs ${refW}x${refH}`);
    }
    if (Math.abs(w - h) > 1.5) throw new Error(`Square ${i} not square: ${w}x${h}`);
  }
}

export async function assertWhiteAtBottom(page) {
  const e1 = await page.locator('[data-sq="e1"]').boundingBox();
  const e8 = await page.locator('[data-sq="e8"]').boundingBox();
  if (!e1 || !e8) throw new Error('missing e1/e8');
  if (e1.y <= e8.y) throw new Error('e1 should be below e8 (white at bottom)');
  const orient = await page.locator('.board').getAttribute('data-orient');
  if (orient !== 'white-bottom') throw new Error(`expected white-bottom, got ${orient}`);
}

export async function assertNoPageScroll(page) {
  const overflow = await page.evaluate(() => {
    const el = document.documentElement;
    return el.scrollHeight > el.clientHeight + 3;
  });
  if (overflow) throw new Error('vertical page scroll on play screen');
}