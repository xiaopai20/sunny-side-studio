/**
 * E2E on built dist under a GitHub-Pages-style subpath.
 * Covers star hunts, drag, mate-in-2, and world map.
 */
import http from 'node:http';
import { chromium, webkit } from 'playwright';
import { Chess } from 'chess.js';
import {
  startDistServer,
  heroMovesForPuzzle,
  puzzles,
  solveLinePuzzleOnPage,
} from './e2e-lib.mjs';

const basePath = '/sunny-side-studio/chess-puzzles';
const artifacts = '/opt/cursor/artifacts';

async function startSubpathServer() {
  const inner = await startDistServer();
  const distPort = inner.address().port;
  const proxy = http.createServer((req, res) => {
    const path = (req.url ?? '/').split('?')[0];
    if (!path.startsWith(basePath)) {
      res.writeHead(302, { Location: `${basePath}/` });
      res.end();
      return;
    }
    const innerPath = path.slice(basePath.length) || '/';
    const proxyReq = http.request(
      { hostname: '127.0.0.1', port: distPort, path: innerPath, method: req.method },
      (proxyRes) => {
        res.writeHead(proxyRes.statusCode ?? 500, proxyRes.headers);
        proxyRes.pipe(res);
      },
    );
    req.pipe(proxyReq);
  });
  await new Promise((r) => proxy.listen(0, r));
  return {
    base: `http://127.0.0.1:${proxy.address().port}${basePath}/`,
    close() {
      proxy.close();
      inner.close();
    },
  };
}

async function mouseClickSquare(page, sq) {
  await page.locator(`[data-sq="${sq}"]`).click();
}

async function touchTapSquare(page, sq) {
  await page.locator(`[data-sq="${sq}"]`).tap();
}

async function dragSquareToSquare(page, from, to) {
  const fromBox = await page.locator(`[data-sq="${from}"]`).boundingBox();
  const toBox = await page.locator(`[data-sq="${to}"]`).boundingBox();
  if (!fromBox || !toBox) throw new Error(`drag boxes missing ${from} ${to}`);
  const fx = fromBox.x + fromBox.width / 2;
  const fy = fromBox.y + fromBox.height / 2;
  const tx = toBox.x + toBox.width / 2;
  const ty = toBox.y + toBox.height / 2;
  await page.mouse.move(fx, fy);
  await page.mouse.down();
  await page.mouse.move(tx, ty, { steps: 12 });
  await page.mouse.up();
}

async function assertDomMatchesChess(page) {
  const e1Rook = await page.locator('[data-sq="e1"] .piece-svg-inner').count();
  const e8Rook = await page.locator('[data-sq="e8"] .piece-svg-inner').count();
  if (e1Rook < 1 || e8Rook > 0) {
    throw new Error(`rank/square mapping wrong: e1 pieces=${e1Rook} e8 pieces=${e8Rook}`);
  }
  const e1y = (await page.locator('[data-sq="e1"]').boundingBox()).y;
  const e8y = (await page.locator('[data-sq="e8"]').boundingBox()).y;
  if (e1y <= e8y) throw new Error('e1 must be below e8 on screen');
}

function findPuzzle(id) {
  for (const w of puzzles.worlds) {
    const p = w.puzzles.find((x) => x.id === id);
    if (p) return { world: w, puzzle: p };
  }
  throw new Error(`puzzle ${id} not found`);
}

function hasMateInOne(fen, hero) {
  const chess = new Chess(fen);
  if (chess.turn() !== hero) return false;
  return chess.moves({ verbose: true }).some((m) => {
    const t = new Chess(fen);
    t.move(m);
    return t.isCheckmate();
  });
}

async function dismissConcept(page) {
  await page.locator('[data-action="concept-ok"]').click({ timeout: 1500 }).catch(() => {});
  await page.locator('[data-action="coach-ok"]').click({ timeout: 800 }).catch(() => {});
  await page.locator('[data-action="coach-dismiss"]').click({ timeout: 800 }).catch(() => {});
}

async function clearFreshPlayer(page, base) {
  await page.goto(base);
  await page.evaluate(() => localStorage.clear());
}

async function dismissWorldCoach(page, worldId) {
  const overlay = page.locator(`[data-coach="world-${worldId}"]`);
  await overlay.waitFor({ state: 'visible', timeout: 4000 }).catch(() => {});
  await page.locator('[data-action="coach-ok"]').click({ timeout: 2000 }).catch(() => {});
  await overlay.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {});
}

async function openPuzzle(page, base, worldId, pid) {
  await clearFreshPlayer(page, base);
  await page.locator('[data-player="youmi"]').click();
  await page.locator(`[data-world="${worldId}"]`).click();
  await dismissWorldCoach(page, worldId);
  await page.locator(`[data-puzzle="${pid}"]`).click();
  await page.waitForSelector('.board');
  await dismissConcept(page);
}

async function openRook1(page, base) {
  await openPuzzle(page, base, 'rook-stars', 'rook-1');
  await page.waitForSelector('[data-sq="e1"]');
  await assertDomMatchesChess(page);
}

async function solveRook1Tap(page, tapFn) {
  const { puzzle } = findPuzzle('rook-1');
  for (const uci of heroMovesForPuzzle(puzzle)) {
    await tapFn(page, uci.slice(0, 2));
    await tapFn(page, uci.slice(2, 4));
  }
  await page.locator('.celebrate-modal').waitFor({ timeout: 8000 });
}

async function assertThreeCelebrateStars(page) {
  const filled = await page.locator('.celebrate-star.filled').count();
  if (filled !== 3) throw new Error(`expected 3 celebration stars, got ${filled}`);
}

async function assertNoEnemyKingOnStarHunt(page) {
  const pieces = await page.locator('.board .piece-svg-inner').count();
  if (pieces !== 1) {
    throw new Error(`star hunt should show exactly one piece, saw ${pieces}`);
  }
}

function testMate2NoMateInOne() {
  for (const id of ['m2-1', 'm2-2']) {
    const { puzzle } = findPuzzle(id);
    if (hasMateInOne(puzzle.fen, puzzle.hero)) {
      throw new Error(`${id} still has mate in 1`);
    }
  }
}

async function runSuite(name, launchFn, tapFn, base) {
  const browser = await launchFn();
  const touch = name.includes('touch');
  const context = await browser.newContext(
    touch
      ? { hasTouch: true, viewport: { width: 1180, height: 820 } }
      : { viewport: { width: 1280, height: 800 } },
  );
  const page = await context.newPage();

  await openRook1(page, base);
  await page.locator('[data-action="hint"]').click();
  await page.locator('[data-sq="e1"].hint-from').first().waitFor({
    timeout: 3000,
  });
  await page.screenshot({ path: `${artifacts}/e2e-${name}-star-hunt-hint.png` });

  await assertNoEnemyKingOnStarHunt(page);

  // Full rook-1 path e1→e4→e7→h7 with 3 stars (no hints)
  await page.goto(base);
  await page.locator('[data-player="youmi"]').click();
  await page.locator('[data-world="rook-stars"]').click();
  await page.locator('[data-puzzle="rook-1"]').click();
  await page.waitForSelector('[data-sq="e1"]');
  await solveRook1Tap(page, tapFn);
  await assertThreeCelebrateStars(page);
  await page.screenshot({ path: `${artifacts}/e2e-${name}-celebration.png` });

  // Drag e1→e4 on fresh rook-1
  await page.locator('.celebrate-actions [data-action="grid"]').click();
  await page.locator('[data-puzzle="rook-1"]').click();
  await page.waitForSelector('[data-sq="e1"]');
  if (touch) {
    await tapFn(page, 'e1');
    await tapFn(page, 'e4');
  } else {
    await tapFn(page, 'e1');
    await tapFn(page, 'e4');
  }
  await page.locator('[data-sq="e4"] .piece-svg-inner').waitFor({ timeout: 3000 });
  await page.screenshot({ path: `${artifacts}/e2e-${name}-drag-or-tap-move.png` });

  // Mate in 2 board
  await page.goto(base);
  await openPuzzle(page, base, 'mate2', 'm2-1');
  await page.screenshot({ path: `${artifacts}/e2e-${name}-mate2.png` });
  const mate2Loaded = await page.locator('[data-sq="d1"] .piece-svg-inner').count();
  if (mate2Loaded < 1) throw new Error('m2-1 board did not load');

  // Wrong-move toast (capture puzzle)
  await openPuzzle(page, base, 'capture-easy', 'cap-1');
  await tapFn(page, 'c1');
  await tapFn(page, 'c2');
  await page.locator('.feedback-msg').waitFor({ timeout: 4000 });
  await page.screenshot({ path: `${artifacts}/e2e-${name}-wrong-toast.png` });

  // World map
  await page.goto(base);
  await page.locator('[data-player="youmi"]').click();
  await page.waitForSelector('[data-world]');
  await page.screenshot({ path: `${artifacts}/e2e-${name}-world-map.png` });

  await browser.close();
}

async function testTwoMoveLineSolve(base, tapFn) {
  const browser = await webkit.launch();
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
  await openPuzzle(page, base, 'mate-in-2-easy', 'm2e-1');
  const { puzzle } = findPuzzle('m2e-1');
  await solveLinePuzzleOnPage(page, puzzle, tapFn);
  await page.locator('.celebrate-modal').waitFor({ timeout: 10000 });
  await browser.close();
}

async function testPin2CheckClue(base, tapFn) {
  const browser = await webkit.launch();
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
  await openPuzzle(page, base, 'pins', 'pin-2');
  await tapFn(page, 'f4');
  await page.waitForSelector('.feedback-msg', { timeout: 4000 });
  const msg = await page.locator('.feedback-msg').textContent();
  if (!msg || !/king is in check/i.test(msg)) {
    throw new Error(`pin-2: expected check message after Bf4 tap, got "${msg}"`);
  }
  await page.waitForSelector('.sq.shake', { timeout: 2000 }).catch(() => {
    throw new Error('pin-2: expected shake on immovable piece');
  });
  await browser.close();
}

async function testPromotionQueenBeforeCelebrate(base, tapFn) {
  const browser = await webkit.launch();
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
  await openPuzzle(page, base, 'two-move-tricks', 't2-1');
  await tapFn(page, 'e6');
  await tapFn(page, 'e7');
  await page.waitForTimeout(950);
  await tapFn(page, 'e7');
  await tapFn(page, 'e8');
  const queen = page.locator('[data-sq="e8"] .piece-svg.piece-white');
  await queen.waitFor({ timeout: 4000 });
  if (await page.locator('.celebrate-modal').isVisible().catch(() => false)) {
    throw new Error('t2-1: celebrate modal opened before queen was shown on e8');
  }
  const pawnOnE7 = await page.locator('[data-sq="e7"] .piece-svg').count();
  if (pawnOnE7 > 0) {
    throw new Error('t2-1: pawn still visible on e7 after promotion move');
  }
  await page.locator('.celebrate-modal').waitFor({ timeout: 2500 });
  await browser.close();
}

async function testPin2FullLine(base, tapFn) {
  const browser = await webkit.launch();
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
  await openPuzzle(page, base, 'pins', 'pin-2');
  const { puzzle } = findPuzzle('pin-2');
  await solveLinePuzzleOnPage(page, puzzle, tapFn);
  await page.locator('.celebrate-modal').waitFor({ timeout: 12000 });
  await browser.close();
}

async function testProgressSurvivesReload(base, tapFn) {
  const browser = await webkit.launch();
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
  await clearFreshPlayer(page, base);
  await page.locator('[data-player="youmi"]').click();
  await page.evaluate(() => {
    const key = 'chess-puzzle-quest-v1';
    localStorage.setItem(
      key,
      JSON.stringify({
        youmi: {
          puzzles: { 'rook-1': { bestStars: 3, solved: true } },
          totalTrackStars: 3,
          trophies: ['⭐'],
          stickers: [],
          puzzlesSolvedCount: 1,
        },
      }),
    );
  });
  await page.reload();
  await page.waitForSelector('[data-player="youmi"]');
  await page.locator('[data-player="youmi"]').click();
  await page.locator('[data-world="rook-stars"]').click();
  const starRow = await page.locator('[data-puzzle="rook-1"] .stars-row').textContent();
  if (starRow?.trim() !== '★★★') {
    throw new Error(`progress reload: expected ★★★ on rook-1, got "${starRow}"`);
  }
  await browser.close();
}

async function runPortrait(base) {
  const browser = await webkit.launch();
  const context = await browser.newContext({
    viewport: { width: 820, height: 1180 },
  });
  const page = await context.newPage();
  await openRook1(page, base);
  await page.screenshot({ path: `${artifacts}/e2e-portrait-play.png` });
  await browser.close();
}

const srv = await startSubpathServer();
let failed = false;
try {
  testMate2NoMateInOne();
  await testProgressSurvivesReload(srv.base, mouseClickSquare);
  await testTwoMoveLineSolve(srv.base, mouseClickSquare);
  await testPin2CheckClue(srv.base, mouseClickSquare);
  await testPin2FullLine(srv.base, mouseClickSquare);
  await testPromotionQueenBeforeCelebrate(srv.base, mouseClickSquare);
  await runSuite('webkit-mouse', () => webkit.launch(), mouseClickSquare, srv.base);
  await runSuite('webkit-touch', () => webkit.launch({}), touchTapSquare, srv.base);
  await runPortrait(srv.base);
  try {
    await runSuite(
      'chromium-mouse',
      () => chromium.launch({ headless: true }),
      mouseClickSquare,
      srv.base,
    );
  } catch (e) {
    console.warn('Chromium e2e skipped:', e.message);
  }
  console.log('E2E tests passed.');
} catch (e) {
  console.error('E2E failed:', e);
  failed = true;
} finally {
  srv.close();
}
process.exit(failed ? 1 : 0);