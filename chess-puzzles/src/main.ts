import './styles.css';
import {
  allPuzzles,
  findPuzzle,
  neighborPuzzleIds,
  nextUpLabel,
  worlds,
} from './catalog';
import type { PlayerId } from './types';
import {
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
} from './audio';
import { PuzzleSession } from './puzzleEngine';
import { themeForWorld } from './worldThemes';

type Screen = 'pick' | 'worlds' | 'grid' | 'play' | 'celebrate';

const app = document.querySelector<HTMLDivElement>('#app')!;

let screen: Screen = 'pick';
let player: PlayerId | null = null;
let worldId: string | null = null;
let puzzleId: string | null = null;
let session: PuzzleSession | null = null;
let selectedSq: string | null = null;
let dragFrom: string | null = null;
let celebrateStars = 0;
let roundQueue: string[] = [];
let roundRemaining = 0;
let showTryAgain = false;
let tryAgainTimer: ReturnType<typeof setTimeout> | null = null;

function render() {
  unlockAudioFromTap();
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
    </section>`;

  app.querySelectorAll('[data-player]').forEach((el) => {
    el.addEventListener('click', () => {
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
  return `<div class="track">
    <div class="reward-track" aria-hidden="true"><div class="reward-fill" style="width:${pct}%"></div></div>
    ${prog.trophies.map((t) => `<span class="trophy">${t}</span>`).join('')}
  </div>`;
}

function soundBtn() {
  const label = isMuted() ? 'Sound off' : 'Sound on';
  return `<button type="button" class="btn chip" data-action="mute" aria-label="${label}">🔊 <span>${isMuted() ? 'Off' : 'On'}</span></button>`;
}

function renderWorlds() {
  if (!player) return renderPick();
  const next = nextUpLabel(player, getProgress(player).puzzles);
  app.innerHTML = `
    <section class="screen worlds-screen">
      <div class="top-bar">
        <button type="button" class="btn chip secondary" data-action="switch">👤 Switch player</button>
        <button type="button" class="btn chip secondary" data-action="round">🎯 5-puzzle round</button>
        ${soundBtn()}
      </div>
      <h1>Hi, ${player === 'youmi' ? 'Youmi' : 'Ellie'}!</h1>
      <p class="tagline">Tap any world — everything is open!</p>
      ${next ? `<button type="button" class="next-up-chip" data-action="next-up">Next up: ${next.label} ✨</button>` : ''}
      ${trackHtml(player)}
      <div class="world-map">
        ${worlds
          .map((w) => {
            const theme = themeForWorld(w.id);
            const suggest = next?.puzzleId && findPuzzle(next.puzzleId)?.world.id === w.id;
            return `<button type="button" class="world-card${suggest ? ' next-suggest' : ''}" data-world="${w.id}" style="background:${theme.bg};border-color:${theme.border}">
              <span class="world-emoji">${w.emoji}</span>
              <div><strong>${w.title}</strong><br><small>${w.blurb}</small></div>
              <span class="world-arrow" style="color:${theme.accent}">→</span>
            </button>`;
          })
          .join('')}
      </div>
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
              ${miniBoardFromPuzzle(puzzle.fen, puzzle.stars)}
              <strong>#${i + 1}</strong>
              <div class="stars-row">${starStr}</div>
            </button>`;
          })
          .join('')}
      </div>
    </section>`;

  bindCommon();
  app.querySelector('[data-action="back-worlds"]')?.addEventListener('click', () => {
    screen = 'worlds';
    render();
  });
  app.querySelectorAll('[data-puzzle]').forEach((el) => {
    el.addEventListener('click', () => {
      puzzleId = (el as HTMLElement).dataset.puzzle!;
      startPuzzle(puzzleId);
    });
  });
}

function startPuzzle(id: string) {
  const found = findPuzzle(id);
  if (!found) return;
  showTryAgain = false;
  if (tryAgainTimer) clearTimeout(tryAgainTimer);
  session = new PuzzleSession(found.puzzle);
  selectedSq = null;
  worldId = found.world.id;
  puzzleId = id;
  screen = 'play';
  speakInstruction(found.puzzle.instruction);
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
  const hints = session.hintSquares();
  const legal = selectedSq ? session.legalTargets(selectedSq) : [];
  return renderBoardHtml({
    chess: session.chess,
    stars: new Set(session.puzzle.stars ?? []),
    collectedStars: session.collectedStars,
    selectedSq,
    legalTargets: legal,
    hintFrom: hints.from,
    hintTo: hints.to,
    bounceSq: session.wrongBounceSq,
    boardAttr: 'data-board',
  });
}

function moveCounterHtml(): string {
  if (!session || session.puzzle.type !== 'star_hunt') return '';
  const best = session.puzzle.maxMoves ?? session.puzzle.heroSolution?.length ?? 0;
  return `<p class="move-counter">Moves: <strong>${session.heroMoveIndex}</strong> / best ${best}</p>`;
}

function renderPlay() {
  if (!player || !session || !puzzleId) return renderWorlds();
  const found = findPuzzle(puzzleId)!;
  const { prev, next } = neighborPuzzleIds(puzzleId);
  const tryAgainLine = showTryAgain
    ? `<p class="try-again" role="status">Hmm, try again if it wiggles — you got this!</p>`
    : '';
  app.innerHTML = `
    <section class="screen play-screen">
      <div class="top-bar">
        <button type="button" class="btn chip secondary" data-action="grid">🧩 Puzzles</button>
        <button type="button" class="btn chip secondary" data-action="prev" ${prev ? '' : 'disabled'}>◀ Prev</button>
        <button type="button" class="btn chip secondary" data-action="next" ${next ? '' : 'disabled'}>Next ▶</button>
        <button type="button" class="btn chip accent" data-action="hint">💡 Hint</button>
        <button type="button" class="btn chip secondary" data-action="speak">🔈 Repeat</button>
        ${soundBtn()}
      </div>
      <div class="instruction">
        <span class="mascot">🐣</span>
        <span>${found.puzzle.instruction}</span>
      </div>
      ${moveCounterHtml()}
      <div class="board-wrap">${boardHtml()}</div>
      ${tryAgainLine}
    </section>`;

  bindCommon();
  bindBoard();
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
  app.querySelector('[data-action="hint"]')?.addEventListener('click', () => {
    session!.bumpHint();
    playHintPing();
    render();
  });
  app.querySelector('[data-action="speak"]')?.addEventListener('click', () => {
    speakInstruction(found.puzzle.instruction);
  });
}

function flashTryAgain() {
  showTryAgain = true;
  if (tryAgainTimer) clearTimeout(tryAgainTimer);
  tryAgainTimer = setTimeout(() => {
    showTryAgain = false;
    if (screen === 'play') render();
  }, 2800);
}

function bindBoard() {
  const board = app.querySelector('[data-board]');
  if (!board || !session) return;

  const onSq = (sq: string) => {
    if (!session) return;
    if (!selectedSq) {
      const piece = session.chess.get(sq as import('chess.js').Square);
      if (piece && piece.color === session.puzzle.hero) {
        selectedSq = sq;
        render();
      }
      return;
    }
    if (sq === selectedSq) {
      selectedSq = null;
      render();
      return;
    }
    const from = selectedSq;
    const result = session.tryHeroMove(from, sq);
    selectedSq = null;
    if (result === 'wrong') {
      session.wrongBounceSq = sq;
      playGentleWrong();
      session.tries++;
      flashTryAgain();
      render();
      setTimeout(() => {
        if (session) session.wrongBounceSq = null;
        render();
      }, 450);
      return;
    }
    showTryAgain = false;
    if (result === 'continue') render();
    if (result === 'win') onWin();
  };

  board.querySelectorAll('[data-sq]').forEach((el) => {
    const sq = (el as HTMLElement).dataset.sq!;
    el.addEventListener('click', () => onSq(sq));
    el.addEventListener('dragstart', (e) => {
      if (!session) return;
      const piece = session.chess.get(sq as import('chess.js').Square);
      if (piece?.color === session.puzzle.hero) dragFrom = sq;
      else e.preventDefault();
    });
  });

  let pointerFrom: string | null = null;
  board.addEventListener('pointerdown', (e) => {
    const t = (e.target as HTMLElement).closest('[data-sq]') as HTMLElement | null;
    pointerFrom = t?.dataset.sq ?? null;
  });
  board.addEventListener('pointerup', (e) => {
    const t = (e.target as HTMLElement).closest('[data-sq]') as HTMLElement | null;
    const to = t?.dataset.sq;
    if (pointerFrom && to) onSq(to);
    else if (to) onSq(to);
    pointerFrom = null;
  });

  board.addEventListener('dragover', (e) => e.preventDefault());
  board.addEventListener('drop', (e) => {
    e.preventDefault();
    const t = (e.target as HTMLElement).closest('[data-sq]') as HTMLElement | null;
    const to = t?.dataset.sq;
    const from = dragFrom ?? pointerFrom;
    if (from && to && session) {
      selectedSq = from;
      onSq(to);
    }
    dragFrom = null;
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

function onWin() {
  if (!session || !player || !puzzleId) return;
  showTryAgain = false;
  celebrateStars = session.starsEarned();
  recordPuzzleResult(player, puzzleId, celebrateStars);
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
  app.innerHTML = `
    <div class="overlay celebrate-overlay">
      <div class="modal celebrate-modal">
        <div class="mascot big">🎉</div>
        <h2 class="celebrate-title">Great job!</h2>
        <p class="celebrate-sub">You earned your stars!</p>
        ${celebrateStarsHtml()}
        <div class="celebrate-actions">
          <button type="button" class="btn chip accent" data-action="again">🔁 Play again</button>
          <button type="button" class="btn chip secondary" data-action="grid">🧩 Puzzle list</button>
          ${inRound ? `<button type="button" class="btn chip accent" data-action="round-next">Next in round (${roundRemaining - 1} left)</button>` : ''}
        </div>
      </div>
    </div>`;

  app.querySelector('[data-action="again"]')?.addEventListener('click', () => {
    startPuzzle(puzzleId!);
  });
  app.querySelector('[data-action="grid"]')?.addEventListener('click', () => {
    const w = findPuzzle(puzzleId!)?.world.id;
    screen = 'grid';
    worldId = w ?? worldId;
    render();
  });
  app.querySelector('[data-action="round-next"]')?.addEventListener('click', () => {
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
    toggleMute();
    render();
  });
}

render();