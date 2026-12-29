import './styles.css';
import { Chess } from 'chess.js';
import {
  allPuzzles,
  findPuzzle,
  neighborPuzzleIds,
  nextUpPuzzleId,
  worlds,
} from './catalog';
import type { PlayerId, Puzzle } from './types';
import {
  getProgress,
  recordPuzzleResult,
  starsForPuzzle,
} from './progress';
import { pieceGlyph, piecePreviewGlyph } from './pieceArt';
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

const FILES = 'abcdefgh';

function sqName(file: number, rank: number): string {
  return `${FILES[file]}${rank + 1}`;
}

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
      <h1>Chess Puzzle Quest</h1>
      <p class="tagline">Kid-friendly chess puzzles — pick your player!</p>
      <div class="player-grid">
        <button type="button" class="player-card" data-player="youmi">
          <div class="avatar">🌸</div>
          <h2>Youmi</h2>
          <p>Star hunts & fun!</p>
        </button>
        <button type="button" class="player-card" data-player="ellie">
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
    ${prog.trophies.map((t) => `<span>${t}</span>`).join('')}
  </div>`;
}

function renderWorlds() {
  if (!player) return renderPick();
  const nextId = nextUpPuzzleId(player, getProgress(player).puzzles);
  app.innerHTML = `
    <section class="screen">
      <div class="top-bar">
        <button type="button" class="btn secondary" data-action="switch">Switch player</button>
        <button type="button" class="btn secondary" data-action="round">5-puzzle round (optional)</button>
        <button type="button" class="btn icon" data-action="mute" aria-label="Sound">${isMuted() ? '🔇' : '🔊'}</button>
      </div>
      <h1>Hi, ${player === 'youmi' ? 'Youmi' : 'Ellie'}!</h1>
      <p class="tagline">Tap any world — everything is open!</p>
      ${nextId ? `<p class="badge">Next up: puzzle in the path below ✨</p>` : ''}
      ${trackHtml(player)}
      <div class="world-map">
        ${worlds
          .map((w) => {
            const nextWorld = findPuzzle(nextId ?? '')?.world.id === w.id;
            return `<button type="button" class="world-card${nextWorld ? ' next-suggest' : ''}" data-world="${w.id}">
              <span class="world-emoji">${w.emoji}</span>
              <div><strong>${w.title}</strong><br><small>${w.blurb}</small></div>
              <span>→</span>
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
  app.querySelectorAll('[data-world]').forEach((el) => {
    el.addEventListener('click', () => {
      worldId = (el as HTMLElement).dataset.world!;
      screen = 'grid';
      render();
    });
  });
}

function miniBoardHtml(puzzle: Puzzle): string {
  try {
    const c = new Chess(puzzle.fen);
    const b = c.board();
    let cells = '';
    for (let r = 7; r >= 0; r -= 2) {
      for (let f = 0; f < 4; f++) {
        const piece = b[r]?.[f * 2] ?? null;
        const light = (r + f) % 2 === 0;
        cells += `<div class="mini-sq ${light ? 'light' : 'dark'}">${piece ? piecePreviewGlyph(puzzle.previewPiece ?? piece.type) : ''}</div>`;
      }
    }
    return `<div class="mini-board">${cells}</div>`;
  } catch {
    return `<div class="mini-board" style="align-items:center;justify-content:center;font-size:2rem">${piecePreviewGlyph(puzzle.previewPiece)}</div>`;
  }
}

function renderGrid() {
  if (!player || !worldId) return renderWorlds();
  const world = worlds.find((w) => w.id === worldId)!;
  const nextId = nextUpPuzzleId(player, getProgress(player).puzzles);
  app.innerHTML = `
    <section class="screen">
      <div class="top-bar">
        <button type="button" class="btn secondary" data-action="back-worlds">← Worlds</button>
        <button type="button" class="btn icon" data-action="mute">${isMuted() ? '🔇' : '🔊'}</button>
      </div>
      <h1>${world.emoji} ${world.title}</h1>
      <p class="tagline">Pick any puzzle!</p>
      <div class="puzzle-grid">
        ${world.puzzles
          .map((puzzle, i) => {
            const stars = starsForPuzzle(player!, puzzle.id);
            const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
            return `<button type="button" class="puzzle-tile${puzzle.id === nextId ? ' next-suggest' : ''}" data-puzzle="${puzzle.id}">
              ${miniBoardHtml(puzzle)}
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
  session = new PuzzleSession(found.puzzle);
  selectedSq = null;
  screen = 'play';
  speakInstruction(found.puzzle.instruction);
  render();
}

function startRound() {
  if (!player) return;
  const nextId = nextUpPuzzleId(player, getProgress(player).puzzles);
  const flat = allPuzzles().map((x) => x.puzzle.id);
  const start = nextId ? flat.indexOf(nextId) : 0;
  roundQueue = flat.slice(start, start + 5);
  if (roundQueue.length < 5) roundQueue.push(...flat.slice(0, 5 - roundQueue.length));
  roundRemaining = roundQueue.length;
  if (roundQueue[0]) startPuzzle(roundQueue[0]!);
}

function boardHtml(): string {
  if (!session) return '';
  const c = session.chess;
  const board = c.board();
  const hints = session.hintSquares();
  const stars = new Set(session.puzzle.stars ?? []);
  const legal = selectedSq ? session.legalTargets(selectedSq) : [];
  let html = '<div class="board" data-board>';
  for (let r = 7; r >= 0; r--) {
    for (let f = 0; f < 8; f++) {
      const sq = sqName(f, r);
      const piece = board[r]![f];
      const light = (r + f) % 2 === 0;
      const classes = [
        'sq',
        light ? 'light' : 'dark',
        stars.has(sq) && !session.collectedStars.has(sq) ? 'star' : '',
        session.wrongBounceSq === sq ? 'bounce' : '',
        hints.from === sq ? 'hint-from' : '',
        hints.to === sq ? 'hint-to' : '',
      ]
        .filter(Boolean)
        .join(' ');
      const dot = legal.includes(sq) ? '<span class="dot"></span>' : '';
      const pHtml = piece
        ? `<span class="piece ${piece.color === 'w' ? 'white' : 'black'}">${pieceGlyph(piece)}</span>`
        : '';
      html += `<div class="${classes}" data-sq="${sq}" draggable="true" role="button" tabindex="0">${dot}${pHtml}</div>`;
    }
  }
  html += '</div>';
  return html;
}

function renderPlay() {
  if (!player || !session || !puzzleId) return renderWorlds();
  const found = findPuzzle(puzzleId)!;
  const { prev, next } = neighborPuzzleIds(puzzleId);
  app.innerHTML = `
    <section class="screen play-screen">
      <div class="top-bar">
        <button type="button" class="btn secondary" data-action="grid">← Puzzles</button>
        <button type="button" class="btn secondary" data-action="prev" ${prev ? '' : 'disabled'}>◀ Prev</button>
        <button type="button" class="btn secondary" data-action="next" ${next ? '' : 'disabled'}>Next ▶</button>
        <button type="button" class="btn" data-action="hint">Hint</button>
        <button type="button" class="btn icon" data-action="speak">🔈</button>
        <button type="button" class="btn icon" data-action="mute">${isMuted() ? '🔇' : '🔊'}</button>
      </div>
      <div class="instruction">
        <span class="mascot">🐣</span>
        <span>${found.puzzle.instruction}</span>
      </div>
      <div class="board-wrap">${boardHtml()}</div>
      <p>Hmm, try again if it wiggles — you got this!</p>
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
      render();
      setTimeout(() => {
        if (session) session.wrongBounceSq = null;
        render();
      }, 450);
      return;
    }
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
  for (let i = 0; i < 40; i++) {
    const p = document.createElement('div');
    p.className = 'confetti-piece';
    p.style.left = `${Math.random() * 100}%`;
    p.style.top = `${-10 + Math.random() * 20}%`;
    p.style.background = ['#ffd93d', '#ff9f43', '#6c5ce7', '#58d68d'][i % 4]!;
    p.style.animationDelay = `${Math.random() * 0.3}s`;
    layer.appendChild(p);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 1400);
}

function onWin() {
  if (!session || !player || !puzzleId) return;
  celebrateStars = session.starsEarned();
  recordPuzzleResult(player, puzzleId, celebrateStars);
  playHappySuccess();
  burstConfetti();
  screen = 'celebrate';
  render();
}

function renderCelebrate() {
  if (!player || !puzzleId) return renderWorlds();
  const starStr = '⭐'.repeat(celebrateStars);
  const inRound = roundRemaining > 0;
  app.innerHTML = `
    <div class="overlay">
      <div class="modal">
        <div class="mascot">🎉</div>
        <h2>Yay — you did it!</h2>
        <p>You earned ${starStr}</p>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:16px">
          <button type="button" class="btn" data-action="again">Play again</button>
          <button type="button" class="btn secondary" data-action="grid">Back to puzzle list</button>
          ${inRound ? `<button type="button" class="btn" data-action="round-next">Next in round (${roundRemaining - 1} left)</button>` : ''}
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