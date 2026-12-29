import './styles.css';
import {
  allPuzzles,
  findPuzzle,
  neighborPuzzleIds,
  neighborsInWorld,
  nextUpLabel,
  suggestedWorldId,
  worldGroups,
  worldStarTotal,
  worlds,
} from './catalog';
import {
  CONCEPT_DEMOS,
  conceptCoachKey,
  conceptForPuzzle,
  type ConceptId,
} from './conceptDemos';
import { hintTextMessage } from './feedback';
import { applyUci, heroStepCurrent, heroStepTotal, isLinePuzzle } from './linePuzzle';
import { Chess } from 'chess.js';
import {
  CHECK_KEEP_SAFE,
  findKingSquare,
  heroInCheck,
  legalTargetsFor,
  whyPieceCannotMove,
} from './positionClues';
import { wrongMoveMessage } from './wrongMoveFeedback';
import type { PlayerId } from './types';
import {
  ensureProgressHydrated,
  getProgress,
  recordPuzzleResult,
  starsForPuzzle,
} from './progress';
import { renderBoardHtml, miniBoardFromPuzzle } from './boardView';
import {
  unlockAudioFromTap,
  toggleMute,
  isMuted,
  playGentleWrong,
  playHappySuccess,
  playHintPing,
  speakInstruction,
  speakText,
} from './audio';
import { PuzzleSession } from './puzzleEngine';
import { themeForWorld } from './worldThemes';
import { WORLD_EXPLAINERS, coachSeen, markCoachSeen } from './coaches';

type Screen = 'pick' | 'worlds' | 'grid' | 'play' | 'celebrate';

const BUILD_VERSION = 'v2026-12-29n';
const app = document.querySelector<HTMLDivElement>('#app')!;

let screen: Screen = 'pick';
let player: PlayerId | null = null;
let worldId: string | null = null;
let puzzleId: string | null = null;
let session: PuzzleSession | null = null;
let selectedSq: string | null = null;
let celebrateStars = 0;
let celebrateMessage = '';
let celebrateTitle = 'Great job!';
let celebrateSticker: string | null = null;
let showConceptDemo: ConceptId | null = null;
let roundQueue: string[] = [];
let roundRemaining = 0;
let feedbackText: string | null = null;
let opponentHighlight: { from: string; to: string } | null = null;
let heroHighlight: { from: string; to: string } | null = null;
let boardInputLocked = false;
let yourTurnBanner = false;
let shakeSq: string | null = null;
let lineDemoChess: Chess | null = null;
let lineDemoArrow: { from: string; to: string } | null = null;
let lineDemoRunning = false;
let pendingBuildReload = false;

function showFeedback(message: string) {
  feedbackText = message;
  if (screen === 'play') render();
}

function versionFooterHtml(): string {
  return `<p class="build-footer" aria-hidden="true">${BUILD_VERSION}</p>`;
}

function canSafeReloadForBuild(): boolean {
  if (lineDemoRunning || boardInputLocked) return false;
  if (session?.pendingOpponentUci) return false;
  if (screen === 'play') return false;
  return screen === 'pick' || screen === 'worlds' || screen === 'grid' || screen === 'celebrate';
}

function maybeApplyPendingBuildReload(): void {
  if (!pendingBuildReload || !canSafeReloadForBuild()) return;
  pendingBuildReload = false;
  void ensureFreshBuild();
}

function render() {
  maybeApplyPendingBuildReload();
  if (screen === 'pick') renderPick();
  else if (screen === 'worlds') renderWorlds();
  else if (screen === 'grid') renderGrid();
  else if (screen === 'play') renderPlay();
  else if (screen === 'celebrate') renderCelebrate();
}

function renderPick() {
  app.innerHTML = `
    <section class="screen pick-screen" aria-label="Choose player">
      <div class="sky-deco" aria-hidden="true"></div>
      <h1>Chess Puzzle Quest</h1>
      <p class="tagline">Kid-friendly chess puzzles — pick your player!</p>
      <div class="player-grid">
        <button type="button" class="player-card youmi" data-player="youmi">
          <div class="avatar">🌸</div>
          <h2>Youmi</h2>
          <p>Star hunts & fun!</p>
        </button>
        <button type="button" class="player-card ellie" data-player="ellie">
          <div class="avatar">🦋</div>
          <h2>Ellie</h2>
          <p>Tricks & mates!</p>
        </button>
      </div>
      ${versionFooterHtml()}
    </section>`;

  app.querySelectorAll('[data-player]').forEach((el) => {
    el.addEventListener('click', () => {
      unlockAudioFromTap();
      player = (el as HTMLElement).dataset.player as PlayerId;
      screen = 'worlds';
      render();
    });
  });
}

function trackHtml(p: PlayerId) {
  const prog = getProgress(p);
  const max = allPuzzles().length * 3;
  const pct = Math.min(100, (prog.totalTrackStars / max) * 100);
  return `<div class="track" role="group" aria-label="Star progress">
    <span class="track-label">⭐ ${prog.totalTrackStars} / ${max}</span>
    <div class="reward-track" aria-hidden="true"><div class="reward-fill" style="width:${pct}%"></div></div>
    ${prog.trophies.map((t) => `<span class="trophy">${t}</span>`).join('')}
  </div>`;
}

const ICON_SPEAKER =
  '<svg class="btn-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 10v4h4l5 4V6L7 10H3zm13.5 2a4.5 4.5 0 00-2.25-3.9v7.8A4.49 4.49 0 0016.5 12zm0-7.5v2.17a7 7 0 010 10.66V17.5a9 9 0 000-15z"/></svg>';
const ICON_MUTED =
  '<svg class="btn-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 10v4h4l5 4V6L7 10H3zm14.5 2l3-3 1.5 1.5-3 3 3 3-1.5 1.5-3-3-3 3-1.5-1.5 3-3-3-3L17 9l3 3z"/></svg>';
function soundBtn() {
  const label = isMuted() ? 'Turn sound on' : 'Turn sound off';
  const icon = isMuted() ? ICON_MUTED : ICON_SPEAKER;
  const text = isMuted() ? 'Sound off' : 'Sound on';
  return `<button type="button" class="btn chip secondary" data-action="mute" aria-label="${label}">${icon}<span>${text}</span></button>`;
}

function worldTileHtml(
  w: (typeof worlds)[0],
  player: PlayerId,
  suggestIds: Set<string>,
): string {
  const theme = themeForWorld(w.id);
  const wStars = worldStarTotal(player, w);
  const maxW = w.puzzles.length * 3;
  const suggest = suggestIds.has(w.id);
  return `<button type="button" class="world-tile${suggest ? ' next-suggest' : ''}" data-world="${w.id}" style="--tile-accent:${theme.accent};background:${theme.bg};border-color:${theme.border}">
    <span class="world-tile-art" aria-hidden="true">${w.emoji}</span>
    <strong class="world-tile-title">${w.title}</strong>
    <span class="world-tile-stars">⭐ ${wStars}/${maxW}</span>
  </button>`;
}

function renderWorlds() {
  if (!player) return renderPick();
  const next = nextUpLabel(player, getProgress(player).puzzles);
  const suggestIds = new Set<string>();
  const p = player;
  const startWorld = suggestedWorldId[p];
  if (startWorld) suggestIds.add(startWorld);
  if (next?.puzzleId) {
    const fw = findPuzzle(next.puzzleId)?.world.id;
    if (fw) suggestIds.add(fw);
  }
  const prog = getProgress(player);
  const stickerRow =
    prog.stickers?.length > 0
      ? `<p class="sticker-book">Sticker book: ${prog.stickers.join(' ')}</p>`
      : '';
  app.innerHTML = `
    <section class="screen worlds-screen map-screen">
      <div class="top-bar">
        <button type="button" class="btn chip secondary" data-action="switch">👤 Switch player</button>
        <button type="button" class="btn chip secondary" data-action="round">🎯 5-puzzle round</button>
        ${soundBtn()}
      </div>
      <h1>Hi, ${player === 'youmi' ? 'Youmi' : 'Ellie'}!</h1>
      <p class="tagline">Tap any world — everything is open!</p>
      ${next ? `<button type="button" class="next-up-chip" data-action="next-up">Next up: ${next.label} ✨</button>` : ''}
      ${trackHtml(player)}
      ${stickerRow}
      <div class="world-map-path">
        ${worldGroups
          .map((group) => {
            const tiles = group.worldIds
              .map((id) => worlds.find((w) => w.id === id))
              .filter(Boolean)
              .map((w) => worldTileHtml(w!, p, suggestIds))
              .join('');
            return `<section class="map-group" aria-label="${group.title}">
              <h2 class="map-group-title">${group.title}</h2>
              <p class="map-group-sub">${group.subtitle}</p>
              <div class="world-map-grid">${tiles}</div>
            </section>`;
          })
          .join('')}
      </div>
      ${versionFooterHtml()}
    </section>`;

  bindCommon();
  app.querySelector('[data-action="switch"]')?.addEventListener('click', () => {
    screen = 'pick';
    player = null;
    render();
  });
  app.querySelector('[data-action="round"]')?.addEventListener('click', () => {
    startRound();
  });
  app.querySelector('[data-action="next-up"]')?.addEventListener('click', () => {
    if (!next) return;
    const found = findPuzzle(next.puzzleId);
    if (!found) return;
    worldId = found.world.id;
    startPuzzle(next.puzzleId);
  });
  app.querySelectorAll('[data-world]').forEach((el) => {
    el.addEventListener('click', () => {
      worldId = (el as HTMLElement).dataset.world!;
      screen = 'grid';
      render();
    });
  });
}

function worldExplainerOverlay(worldKey: string): string {
  const info = WORLD_EXPLAINERS[worldKey];
  if (!info || coachSeen(`world-${worldKey}`)) return '';
  return `
    <div class="coach-overlay world-tip" data-coach="world-${worldKey}">
      <div class="coach-card">
        <h2>${info.title}</h2>
        <p>${info.body}</p>
        <button type="button" class="btn chip accent" data-action="coach-ok">Got it!</button>
      </div>
    </div>`;
}

function renderGrid() {
  if (!player || !worldId) return renderWorlds();
  const world = worlds.find((w) => w.id === worldId)!;
  const theme = themeForWorld(worldId);
  const next = nextUpLabel(player, getProgress(player).puzzles);
  app.innerHTML = `
    <section class="screen grid-screen" style="--world-accent:${theme.accent}">
      <div class="top-bar">
        <button type="button" class="btn chip secondary" data-action="back-worlds">🗺️ Worlds</button>
        ${soundBtn()}
      </div>
      <h1><span class="world-title-emoji">${world.emoji}</span> ${world.title}</h1>
      <p class="tagline">Pick any puzzle!</p>
      <div class="puzzle-grid">
        ${world.puzzles
          .map((puzzle, i) => {
            const stars = starsForPuzzle(player!, puzzle.id);
            const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
            return `<button type="button" class="puzzle-tile${puzzle.id === next?.puzzleId ? ' next-suggest' : ''}" data-puzzle="${puzzle.id}">
              ${miniBoardFromPuzzle(puzzle.fen, puzzle.stars, puzzle.hero, puzzle.previewPiece)}
              <strong>#${i + 1}</strong>
              <div class="stars-row">${starStr}</div>
            </button>`;
          })
          .join('')}
      </div>
      ${worldExplainerOverlay(worldId)}
      ${versionFooterHtml()}
    </section>`;

  bindCommon();
  app.querySelector('[data-action="coach-ok"]')?.addEventListener('click', () => {
    const layer = app.querySelector('[data-coach]') as HTMLElement | null;
    if (layer?.dataset.coach) markCoachSeen(layer.dataset.coach);
    layer?.remove();
  });
  app.querySelector('[data-action="back-worlds"]')?.addEventListener('click', () => {
    screen = 'worlds';
    render();
  });
  app.querySelectorAll('[data-puzzle]').forEach((el) => {
    el.addEventListener('click', () => {
      unlockAudioFromTap();
      puzzleId = (el as HTMLElement).dataset.puzzle!;
      startPuzzle(puzzleId);
    });
  });
}

function clearConfetti() {
  document.querySelectorAll('.confetti-layer').forEach((el) => el.remove());
}

function startPuzzle(id: string) {
  const found = findPuzzle(id);
  if (!found) return;
  clearConfetti();
  feedbackText = null;
  opponentHighlight = null;
  heroHighlight = null;
  boardInputLocked = false;
  yourTurnBanner = false;
  shakeSq = null;
  lineDemoChess = null;
  lineDemoArrow = null;
  lineDemoRunning = false;
  session = new PuzzleSession(found.puzzle);
  selectedSq = null;
  worldId = found.world.id;
  puzzleId = id;
  screen = 'play';
  const concept = conceptForPuzzle(found.puzzle, found.world.id);
  showConceptDemo =
    concept && !coachSeen(conceptCoachKey(concept)) ? concept : null;
  speakInstruction(found.puzzle.instruction);
  if (heroInCheck(session.chess, session.puzzle.hero)) {
    speakText(CHECK_KEEP_SAFE);
  }
  render();
}

function startRound() {
  if (!player) return;
  const next = nextUpLabel(player, getProgress(player).puzzles);
  const flat = allPuzzles().map((x) => x.puzzle.id);
  const start = next ? flat.indexOf(next.puzzleId) : 0;
  roundQueue = flat.slice(start, start + 5);
  if (roundQueue.length < 5) roundQueue.push(...flat.slice(0, 5 - roundQueue.length));
  roundRemaining = roundQueue.length;
  if (roundQueue[0]) startPuzzle(roundQueue[0]!);
}

function boardHtml(): string {
  if (!session) return '';
  const waitingOpp =
    boardInputLocked || Boolean(session.pendingOpponentUci) || lineDemoRunning;
  const hints = waitingOpp ? { from: undefined, to: undefined } : session.hintSquares();
  const legal = selectedSq ? session.legalTargets(selectedSq) : [];
  const setup = session.puzzle.setupUci;
  const setupFrom = setup?.slice(0, 2);
  const setupTo = setup?.slice(2, 4);
  const chess = lineDemoChess ?? session.chess;
  const demoHints = lineDemoArrow;
  const showSetup =
    !lineDemoChess &&
    !opponentHighlight &&
    session.heroMoveIndex === 0 &&
    !session.lastOpponentUci;
  const kingSq =
    heroInCheck(session.chess, session.puzzle.hero) ?
      findKingSquare(session.chess, session.puzzle.hero)
    : null;
  return renderBoardHtml({
    chess,
    heroColor: session.puzzle.hero,
    stars: new Set(session.puzzle.stars ?? []),
    collectedStars: session.collectedStars,
    selectedSq: lineDemoChess ? null : selectedSq,
    legalTargets: lineDemoChess ? [] : legal,
    hintFrom: demoHints?.from ?? hints.from,
    hintTo: demoHints?.to ?? hints.to,
    bounceSq: session.wrongBounceSq,
    shakeSq,
    kingCheckSq: lineDemoChess ? null : kingSq,
    oppFrom: opponentHighlight?.from ?? (showSetup ? setupFrom : undefined),
    oppTo: opponentHighlight?.to ?? (showSetup ? setupTo : undefined),
    heroFrom: heroHighlight?.from,
    heroTo: heroHighlight?.to,
    boardAttr: 'data-board',
    starHuntHero:
      session.puzzle.type === 'star_hunt' && session.starHunt
        ? {
            sq: session.starHunt.sq,
            type: session.starHunt.type,
            color: session.puzzle.hero,
          }
        : undefined,
  });
}

function tapCoachSlotHtml(): string {
  if (puzzleId !== 'rook-1' || coachSeen('tap-tap')) return '';
  return `<div class="slot-msg tap-msg" data-coach="tap-tap">
    <p><strong>Tap a piece</strong>, then <strong>tap where it goes!</strong></p>
    <button type="button" class="btn chip accent" data-action="coach-dismiss">Let's go!</button>
  </div>`;
}

function dismissTapCoach(): void {
  if (coachSeen('tap-tap')) return;
  markCoachSeen('tap-tap');
  render();
}

function moveCounterHtml(): string {
  if (!session) return '';
  if (session.puzzle.type === 'star_hunt') {
    const best = session.puzzle.maxMoves ?? session.puzzle.heroSolution?.length ?? 0;
    return `<p class="move-counter">Moves: <strong>${session.heroMoveIndex}</strong> / best ${best}</p>`;
  }
  if (isLinePuzzle(session.puzzle)) {
    const total = heroStepTotal(session.puzzle);
    if (total <= 1) return '';
    const waiting =
      boardInputLocked || Boolean(session.pendingOpponentUci);
    const lineComplete = session.heroMoveIndex >= total;
    const step = lineComplete
      ? total
      : Math.min(heroStepCurrent(session.heroMoveIndex, waiting), total);
    const dots = Array.from({ length: total }, (_, i) => {
      const n = i + 1;
      const done = lineComplete || n < step;
      const active = !lineComplete && n === step;
      const cls = done ? 'done' : active ? 'active' : '';
      return `<span class="line-dot ${cls}" aria-hidden="true"></span>`;
    }).join('');
    return `<p class="line-progress" aria-label="Step ${step} of ${total}">
      <span class="line-progress-label">Step ${step} of ${total}</span>
      <span class="line-progress-dots">${dots}</span>
    </p>`;
  }
  return '';
}

function conceptDemoVisual(concept: ConceptId): string {
  if (concept === 'moving') {
    return `<div class="concept-anim concept-moving" aria-hidden="true">
      <div class="demo-board-mini">
        <span class="demo-ghost-piece">♜</span>
        <span class="demo-path-arrows">→ → ★</span>
      </div>
      <span class="demo-hand-tap">👆</span>
    </div>`;
  }
  if (concept === 'checkmate' || concept === 'check') {
    return `<div class="concept-anim concept-checkmate" aria-hidden="true">
      <span class="concept-piece">♛</span>
      <span class="concept-arrow">→</span>
      <span class="concept-target">♚</span>
      <span class="demo-checkmark">✓</span>
    </div>`;
  }
  const demo = CONCEPT_DEMOS[concept];
  return `<div class="concept-anim" aria-hidden="true">
    <span class="concept-piece">${demo.emoji}</span>
    <span class="concept-arrow">${demo.arrow}</span>
    <span class="concept-target">★</span>
  </div>`;
}

function conceptOverlayHtml(concept: ConceptId | null): string {
  if (!concept) return '';
  const demo = CONCEPT_DEMOS[concept];
  return `
    <div class="coach-overlay concept-demo" data-concept="${concept}">
      <div class="coach-card concept-card">
        ${conceptDemoVisual(concept)}
        <h2>${demo.title}</h2>
        <p>${demo.line}</p>
        <button type="button" class="btn chip accent" data-action="concept-ok">Let's play!</button>
      </div>
    </div>`;
}

function messageSlotHtml(): string {
  let inner = `<p class="slot-msg slot-placeholder" aria-hidden="true">&nbsp;</p>`;
  if (feedbackText) {
    inner = `<p class="slot-msg feedback-msg" role="status">${feedbackText}</p>`;
  } else if (session && heroInCheck(session.chess, session.puzzle.hero)) {
    inner = `<p class="slot-msg check-msg" role="status">${CHECK_KEEP_SAFE}</p>`;
  } else if (yourTurnBanner) {
    inner = `<p class="slot-msg your-turn-msg" role="status">Your turn!</p>`;
  } else if (
    session &&
    session.hintLevel > 0 &&
    !boardInputLocked &&
    !session.pendingOpponentUci &&
    !lineDemoRunning
  ) {
    const lvl = session.hintLevel >= 2 ? 2 : 1;
    const inChk = heroInCheck(session.chess, session.puzzle.hero);
    inner = `<p class="slot-msg hint-msg" role="status">💡 ${hintTextMessage(
      session.puzzle,
      lvl as 1 | 2,
      session.heroMoveIndex,
      inChk,
      session.chess,
      session.lastOpponentUci,
    )}</p>`;
  } else {
    const tap = tapCoachSlotHtml();
    if (tap) inner = tap;
  }
  return `<div class="message-slot">${inner}</div>`;
}

function runOpponentReplyAnimation(): void {
  if (!session?.pendingOpponentUci) return;
  const uci = session.pendingOpponentUci;
  opponentHighlight = { from: uci.slice(0, 2), to: uci.slice(2, 4) };
  boardInputLocked = true;
  render();
  window.setTimeout(() => {
    if (!session) return;
    const outcome = session.applyPendingOpponent();
    boardInputLocked = false;
    session.beginHeroStep();
    yourTurnBanner = true;
    speakText('Your turn!');
    render();
    if (outcome === 'win') scheduleWin();
  }, 800);
}

function scheduleWin(): void {
  if (!session) return;
  const delay = session.winCelebrationDelayMs();
  render();
  const fire = () => onWin();
  const afterPaint = () => {
    if (delay) window.setTimeout(fire, delay);
    else fire();
  };
  requestAnimationFrame(() => requestAnimationFrame(afterPaint));
}

function afterHeroMove(
  result: 'win' | 'wrong' | 'continue' | 'opponent',
  from?: string,
  to?: string,
): void {
  feedbackText = null;
  yourTurnBanner = false;
  if (result !== 'wrong' && from && to) {
    heroHighlight = { from, to };
  }
  if (result === 'opponent') {
    session?.beginHeroStep();
    runOpponentReplyAnimation();
    return;
  }
  if (result === 'continue') render();
  if (result === 'win') scheduleWin();
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => window.setTimeout(r, ms));
}

async function runLineShowHow(): Promise<void> {
  if (!session || lineDemoRunning) return;
  lineDemoRunning = true;
  boardInputLocked = true;
  yourTurnBanner = false;
  feedbackText = null;
  selectedSq = null;
  session.hintsUsed = Math.max(1, session.hintsUsed);
  session.hintLevel = 2;
  session.watchedLineDemo = true;
  const puzzle = session.puzzle;
  lineDemoChess = new Chess(puzzle.fen);
  opponentHighlight = null;
  render();
  await sleep(400);
  for (const uci of puzzle.solution) {
    lineDemoArrow = { from: uci.slice(0, 2), to: uci.slice(2, 4) };
    render();
    await sleep(700);
    applyUci(lineDemoChess, uci);
    opponentHighlight = {
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
    };
    lineDemoArrow = null;
    render();
    await sleep(600);
  }
  await sleep(500);
  lineDemoChess = null;
  lineDemoArrow = null;
  opponentHighlight = null;
  session = new PuzzleSession(puzzle);
  session.hintsUsed = Math.max(1, session.hintsUsed);
  session.hintLevel = 2;
  session.watchedLineDemo = true;
  lineDemoRunning = false;
  boardInputLocked = false;
  render();
}

function renderPlay() {
  if (!player || !session || !puzzleId) return renderWorlds();
  const found = findPuzzle(puzzleId)!;
  const { prev, next, nextWorld } = neighborsInWorld(puzzleId);
  const concept = conceptForPuzzle(found.puzzle, found.world.id);
  const avatar = player === 'youmi' ? '🌸' : '🦋';
  app.innerHTML = `
    <section class="screen play-screen" data-puzzle-id="${puzzleId}">
      <div class="play-chrome">
        <div class="puzzle-context">
          <strong>${found.world.emoji} ${found.world.title} #${found.index + 1}</strong>
          <span>Earn up to ⭐⭐⭐</span>
        </div>
        <div class="top-bar play-toolbar">
          <button type="button" class="btn chip secondary" data-action="home" aria-label="Home world map">🏠 Home</button>
          <button type="button" class="btn chip secondary player-avatar-btn" data-action="switch" aria-label="Switch player">${avatar}</button>
          <button type="button" class="btn chip secondary" data-action="grid">🧩 Puzzles</button>
          <button type="button" class="btn chip secondary" data-action="prev" ${prev ? '' : 'disabled'}>◀ Prev</button>
          ${next ? `<button type="button" class="btn chip secondary" data-action="next">Next ▶</button>` : ''}
          ${!next && nextWorld ? `<button type="button" class="btn chip secondary" data-action="next-world">Next world →</button>` : ''}
          <button type="button" class="btn chip accent" data-action="hint">💡 Hint</button>
          ${concept ? `<button type="button" class="btn chip secondary" data-action="show-how">Show me how</button>` : ''}
          ${soundBtn()}
        </div>
      </div>
      <div class="play-main">
        <aside class="play-panel">
          <button type="button" class="instruction instruction-chick" data-action="speak" aria-label="Tap the chick to hear the instruction again">
            <span class="instruction-chick-body">
              <span class="mascot chick">🐣</span>
              <span class="instruction-copy">
                <span class="instruction-text">${found.puzzle.instruction}</span>
                <span class="chick-hint">Tap me to hear it!</span>
              </span>
            </span>
          </button>
          ${messageSlotHtml()}
          ${moveCounterHtml()}
        </aside>
        <div class="play-board-area">
          <div class="board-wrap" data-board-wrap>
            <div class="coach-hand tap-hand" aria-hidden="true" hidden>👆</div>
            <div class="coach-hand hint-hand" aria-hidden="true" hidden>👆</div>
            ${boardHtml()}
          </div>
        </div>
      </div>
      ${showConceptDemo ? conceptOverlayHtml(showConceptDemo) : ''}
      ${versionFooterHtml()}
    </section>`;

  bindCommon();
  bindBoard();
  app.querySelector('[data-action="home"]')?.addEventListener('click', () => {
    screen = 'worlds';
    render();
  });
  app.querySelector('[data-action="switch"]')?.addEventListener('click', () => {
    screen = 'pick';
    player = null;
    session = null;
    render();
  });
  app.querySelector('[data-action="concept-ok"]')?.addEventListener('click', () => {
    if (showConceptDemo) {
      markCoachSeen(conceptCoachKey(showConceptDemo));
      const demo = CONCEPT_DEMOS[showConceptDemo];
      speakText(demo.line);
    }
    showConceptDemo = null;
    app.querySelector('.concept-demo')?.remove();
  });
  app.querySelector('[data-action="show-how"]')?.addEventListener('click', () => {
    unlockAudioFromTap();
    if (session && isLinePuzzle(session.puzzle)) {
      void runLineShowHow();
      return;
    }
    if (!concept) return;
    showConceptDemo = concept;
    const demo = CONCEPT_DEMOS[concept];
    speakText(demo.line);
    render();
  });
  app.querySelector('[data-action="coach-dismiss"]')?.addEventListener('click', () => {
    dismissTapCoach();
    positionCoachHand();
  });
  if (puzzleId === 'rook-1' && !coachSeen('tap-tap')) {
    requestAnimationFrame(() => positionCoachHand());
  }
  app.querySelector('[data-action="grid"]')?.addEventListener('click', () => {
    screen = 'grid';
    worldId = found.world.id;
    render();
  });
  app.querySelector('[data-action="prev"]')?.addEventListener('click', () => {
    if (prev) startPuzzle(prev);
  });
  app.querySelector('[data-action="next"]')?.addEventListener('click', () => {
    if (next) startPuzzle(next);
  });
  app.querySelector('[data-action="next-world"]')?.addEventListener('click', () => {
    if (nextWorld?.puzzles[0]) {
      worldId = nextWorld.id;
      startPuzzle(nextWorld.puzzles[0]!.id);
    }
  });
  app.querySelector('[data-action="hint"]')?.addEventListener('click', () => {
    unlockAudioFromTap();
    feedbackText = null;
    session!.bumpHint();
    playHintPing();
    const lvl = session!.hintLevel >= 2 ? 2 : 1;
    speakText(
      hintTextMessage(
        session!.puzzle,
        lvl as 1 | 2,
        session!.heroMoveIndex,
        heroInCheck(session!.chess, session!.puzzle.hero),
        session!.chess,
        session!.lastOpponentUci,
      ),
    );
    render();
    requestAnimationFrame(() => positionHintHand());
  });
  app.querySelector('[data-action="speak"]')?.addEventListener('click', () => {
    unlockAudioFromTap();
    speakInstruction(found.puzzle.instruction);
  });
  requestAnimationFrame(() => {
    if (session!.hintLevel > 0) positionHintHand();
    else if (puzzleId === 'rook-1' && !coachSeen('tap-tap')) positionCoachHand();
  });
}

function positionHintHand(): void {
  if (
    !session ||
    session.hintLevel <= 0 ||
    boardInputLocked ||
    session.pendingOpponentUci ||
    lineDemoRunning
  ) {
    return;
  }
  const hints = session.hintSquares();
  const targetSq = hints.to ?? hints.from;
  const hand = app.querySelector('.hint-hand') as HTMLElement | null;
  const sqEl = targetSq ? (app.querySelector(`[data-sq="${targetSq}"]`) as HTMLElement | null) : null;
  const wrap = app.querySelector('[data-board-wrap]') as HTMLElement | null;
  if (!hand || !sqEl || !wrap) return;
  hand.hidden = false;
  const wr = wrap.getBoundingClientRect();
  const sr = sqEl.getBoundingClientRect();
  const handW = hand.offsetWidth || 32;
  const handH = hand.offsetHeight || 32;
  hand.style.left = `${sr.left - wr.left + (sr.width - handW) / 2}px`;
  hand.style.top = `${sr.top - wr.top + (sr.height - handH) / 2}px`;
}

function positionCoachHand(): void {
  if (coachSeen('tap-tap')) return;
  const hand = app.querySelector('.tap-hand') as HTMLElement | null;
  const e1 = app.querySelector('[data-sq="e1"]') as HTMLElement | null;
  const wrap = app.querySelector('[data-board-wrap]') as HTMLElement | null;
  if (!hand || !e1 || !wrap) return;
  hand.hidden = false;
  const wr = wrap.getBoundingClientRect();
  const sr = e1.getBoundingClientRect();
  hand.style.left = `${sr.left - wr.left + sr.width * 0.55}px`;
  hand.style.top = `${sr.top - wr.top + sr.height * 0.15}px`;
}

function bindBoard() {
  const board = app.querySelector('[data-board]');
  if (!board || !session) return;

  let dragFromSq: string | null = null;
  let dragGhost: HTMLElement | null = null;
  let pointerDrag = false;
  let suppressClick = false;
  let dragInput: 'pointer' | 'mouse' | null = null;

  const heroSqNow = () =>
    session?.puzzle.type === 'star_hunt'
      ? session.heroSquare()
      : null;

  const isHeroSq = (sq: string) => {
    if (!session) return false;
    const hs = heroSqNow();
    if (hs) return sq === hs;
    const piece = session.chess.get(sq as import('chess.js').Square);
    return Boolean(piece && piece.color === session.puzzle.hero);
  };

  const bounce = (sq: string) => {
    session!.wrongBounceSq = sq;
    render();
    setTimeout(() => {
      if (session) session.wrongBounceSq = null;
      render();
    }, 450);
  };

  const shake = (sq: string, message: string) => {
    playGentleWrong();
    shakeSq = sq;
    showFeedback(message);
    speakText(message);
    render();
    setTimeout(() => {
      shakeSq = null;
      render();
    }, 450);
  };

  const trySelectHero = (sq: string): boolean => {
    if (!session || !isHeroSq(sq)) return false;
    const moves =
      session.puzzle.type === 'star_hunt' ?
        session.legalTargets(sq)
      : legalTargetsFor(session.chess, sq);
    if (moves.length > 0) {
      selectedSq = sq;
      render();
      return true;
    }
    shake(sq, whyPieceCannotMove(session.chess, sq, session.puzzle.hero));
    selectedSq = null;
    return false;
  };

  const onSq = (sq: string) => {
    unlockAudioFromTap();
    dismissTapCoach();
    if (!session || boardInputLocked || lineDemoRunning) return;
    if (!selectedSq) {
      trySelectHero(sq);
      return;
    }
    if (sq === selectedSq) {
      selectedSq = null;
      render();
      return;
    }
    if (isHeroSq(sq)) {
      trySelectHero(sq);
      return;
    }
    const from = selectedSq;
    feedbackText = null;
    const legal = session.legalTargets(from);
    const huntType = session.starHunt?.type;
    if (!legal.includes(sq)) {
      playGentleWrong();
      showFeedback(
        wrongMoveMessage(session.puzzle, from, sq, huntType, session.chess.fen()),
      );
      if (session.puzzle.type !== 'star_hunt') session.tries++;
      bounce(sq);
      selectedSq = null;
      return;
    }
    const result = session.tryHeroMove(from, sq);
    selectedSq = null;
    if (result === 'wrong') {
      playGentleWrong();
      showFeedback(
        wrongMoveMessage(session.puzzle, from, sq, huntType, session.chess.fen()),
      );
      if (session.puzzle.type !== 'star_hunt') session.tries++;
      bounce(sq);
      return;
    }
    afterHeroMove(result, from, sq);
  };

  const beginDrag = (sq: string) => {
    dragFromSq = sq;
    pointerDrag = false;
  };

  const moveDrag = (clientX: number, clientY: number) => {
    if (!dragFromSq) return;
    if (!pointerDrag) {
      pointerDrag = true;
      dragGhost = document.createElement('div');
      dragGhost.className = 'drag-ghost';
      const src = board.querySelector(`[data-sq="${dragFromSq}"] .piece-svg`);
      if (src) dragGhost.innerHTML = src.innerHTML;
      board.closest('.board-wrap')?.appendChild(dragGhost);
    }
    if (dragGhost) {
      const wrap = board.closest('.board-wrap')!.getBoundingClientRect();
      dragGhost.style.left = `${clientX - wrap.left - 24}px`;
      dragGhost.style.top = `${clientY - wrap.top - 24}px`;
    }
  };

  const finishDrag = (clientX: number, clientY: number) => {
    if (!dragFromSq) return;
    const under = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
    const t = under?.closest('[data-sq]') as HTMLElement | null;
    const to = t?.dataset.sq;
    dragGhost?.remove();
    dragGhost = null;
    const from = dragFromSq;
    dragFromSq = null;
    dragInput = null;
    if (pointerDrag && to) {
      suppressClick = true;
      selectedSq = from;
      onSq(to);
      setTimeout(() => {
        suppressClick = false;
      }, 50);
    } else if (!pointerDrag && from) {
      trySelectHero(from);
    }
    pointerDrag = false;
  };

  board.addEventListener('pointerdown', (e) => {
    if (dragInput === 'mouse') return;
    const pe = e as PointerEvent;
    if (pe.pointerType === 'mouse') return;
    const t = (pe.target as HTMLElement).closest('[data-sq]') as HTMLElement | null;
    const sq = t?.dataset.sq;
    if (!sq || !session || !isHeroSq(sq)) return;
    dragInput = 'pointer';
    beginDrag(sq);
    try {
      (pe.currentTarget as Element).setPointerCapture(pe.pointerId);
    } catch {
      /* ok */
    }
  });

  board.addEventListener('pointermove', (e) => {
    if (dragInput !== 'pointer' || !dragFromSq) return;
    const pe = e as PointerEvent;
    moveDrag(pe.clientX, pe.clientY);
  });

  board.addEventListener('pointerup', (e) => {
    if (dragInput !== 'pointer') return;
    const pe = e as PointerEvent;
    finishDrag(pe.clientX, pe.clientY);
  });
  board.addEventListener('pointercancel', (e) => {
    if (dragInput !== 'pointer') return;
    const pe = e as PointerEvent;
    finishDrag(pe.clientX, pe.clientY);
  });

  board.addEventListener('mousedown', (e) => {
    const me = e as MouseEvent;
    if (dragInput === 'pointer') return;
    if (me.button !== 0) return;
    const t = (me.target as HTMLElement).closest('[data-sq]') as HTMLElement | null;
    const sq = t?.dataset.sq;
    if (!sq || !session || !isHeroSq(sq)) return;
    dragInput = 'mouse';
    beginDrag(sq);
    const onMouseMove = (ev: MouseEvent) => moveDrag(ev.clientX, ev.clientY);
    const onMouseUp = (ev: MouseEvent) => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      if (dragInput === 'mouse') finishDrag(ev.clientX, ev.clientY);
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp, { once: true });
  });

  board.addEventListener('click', (e) => {
    if (suppressClick) {
      e.preventDefault();
      return;
    }
    const t = (e.target as HTMLElement).closest('[data-sq]') as HTMLElement | null;
    if (!t?.dataset.sq) return;
    onSq(t.dataset.sq);
  });
}

function burstConfetti() {
  const layer = document.createElement('div');
  layer.className = 'confetti-layer';
  for (let i = 0; i < 48; i++) {
    const p = document.createElement('div');
    p.className = 'confetti-piece';
    p.style.left = `${Math.random() * 100}%`;
    p.style.top = `${-10 + Math.random() * 20}%`;
    p.style.background = ['#ffd93d', '#ff9f43', '#6c5ce7', '#58d68d', '#fd79a8'][i % 5]!;
    p.style.animationDelay = `${Math.random() * 0.3}s`;
    layer.appendChild(p);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 1600);
}

const CHEER_TITLES = [
  'Great job!',
  'You did it!',
  'Awesome!',
  'Super star!',
  'Way to go!',
  'Brilliant!',
];

function onWin() {
  if (!session || !player || !puzzleId) return;
  feedbackText = null;
  celebrateStars = session.starsEarned();
  celebrateMessage = session.celebrationStarsLine();
  celebrateTitle = CHEER_TITLES[Math.floor(Math.random() * CHEER_TITLES.length)]!;
  const { newSticker } = recordPuzzleResult(player, puzzleId, celebrateStars);
  celebrateSticker = newSticker;
  playHappySuccess();
  burstConfetti();
  screen = 'celebrate';
  render();
}

function celebrateStarsHtml() {
  const slots = [0, 1, 2].map((i) => {
    const filled = i < celebrateStars;
    return `<span class="celebrate-star${filled ? ' filled' : ''}" style="animation-delay:${i * 0.25}s">${filled ? '⭐' : '☆'}</span>`;
  });
  return `<div class="celebrate-stars">${slots.join('')}</div>`;
}

function renderCelebrate() {
  if (!player || !puzzleId) return renderWorlds();
  const inRound = roundRemaining > 0;
  const { next: nextPuzzle } = neighborPuzzleIds(puzzleId);
  const stickerLine = celebrateSticker
    ? `<p class="sticker-earned">New sticker for your book: ${celebrateSticker}</p>`
  : '';
  const nextBtn = nextPuzzle
    ? `<button type="button" class="btn chip celebrate-primary" data-action="next-puzzle"><span>Next puzzle →</span></button>`
    : '';
  const roundBtn = inRound
    ? `<button type="button" class="btn chip celebrate-primary" data-action="round-next"><span>Next in round (${roundRemaining - 1} left) →</span></button>`
    : '';
  app.innerHTML = `
    <div class="overlay celebrate-overlay">
      <div class="modal celebrate-modal">
        <div class="mascot big">🎉</div>
        <h2 class="celebrate-title">${celebrateTitle}</h2>
        <p class="celebrate-sub">${celebrateMessage}</p>
        ${celebrateStarsHtml()}
        ${stickerLine}
        <div class="celebrate-actions">
          ${nextBtn || roundBtn}
          <button type="button" class="btn chip secondary celebrate-secondary" data-action="again"><span>🔁 Play again</span></button>
          <button type="button" class="btn chip secondary celebrate-secondary" data-action="grid"><span>🧩 Puzzle list</span></button>
        </div>
      </div>
    </div>`;

  app.querySelector('[data-action="again"]')?.addEventListener('click', () => {
    celebrateSticker = null;
    startPuzzle(puzzleId!);
  });
  app.querySelector('[data-action="grid"]')?.addEventListener('click', () => {
    clearConfetti();
    celebrateSticker = null;
    const w = findPuzzle(puzzleId!)?.world.id;
    screen = 'grid';
    worldId = w ?? worldId;
    render();
  });
  app.querySelector('[data-action="next-puzzle"]')?.addEventListener('click', () => {
    celebrateSticker = null;
    const n = neighborPuzzleIds(puzzleId!).next;
    if (n) startPuzzle(n);
  });
  app.querySelector('[data-action="round-next"]')?.addEventListener('click', () => {
    celebrateSticker = null;
    roundRemaining--;
    roundQueue.shift();
    if (roundQueue[0]) startPuzzle(roundQueue[0]!);
    else {
      roundRemaining = 0;
      screen = 'worlds';
      render();
    }
  });
}

function bindCommon() {
  app.querySelector('[data-action="mute"]')?.addEventListener('click', () => {
    unlockAudioFromTap();
    toggleMute();
    render();
  });
}

async function ensureFreshBuild(): Promise<void> {
  const onceKey = 'chess-puzzles-build-reload';
  try {
    const res = await fetch(
      `${import.meta.env.BASE_URL}version.json?t=${Date.now()}`,
      { cache: 'no-store' },
    );
    if (!res.ok) return;
    const data = (await res.json()) as { version?: string };
    if (data.version === BUILD_VERSION) {
      sessionStorage.removeItem(onceKey);
      pendingBuildReload = false;
      return;
    }
    if (data.version && data.version !== BUILD_VERSION) {
      if (!canSafeReloadForBuild()) {
        pendingBuildReload = true;
        return;
      }
      if (sessionStorage.getItem(onceKey)) return;
      sessionStorage.setItem(onceKey, '1');
      location.reload();
    }
  } catch {
    /* offline or missing version.json */
  }
}

function watchBuildUpdates(): void {
  const tick = () => {
    if (document.visibilityState === 'visible') void ensureFreshBuild();
  };
  void ensureFreshBuild();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') tick();
  });
  window.addEventListener('focus', tick);
  window.setInterval(tick, 2 * 60 * 1000);
}

watchBuildUpdates();
void ensureProgressHydrated().then(() => render());