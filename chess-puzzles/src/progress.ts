import { allPuzzles } from './catalog';
import type { PlayerId, PlayerProgress, PuzzleRecord } from './types';
import {
  commitProgressStore,
  ensureProgressHydrated,
  getMemoryStore,
  isProgressHydrated,
  readProgressFromLocalStorage,
} from './progressPersistence';

const STICKER_POOL = ['🦄', '🚀', '🌈', '🐸', '🦊', '🍕', '🎸', '⚽', '🐳', '🦖', '🍦', '🎈'];

function emptyPlayer(): PlayerProgress {
  return { puzzles: {}, totalTrackStars: 0, trophies: ['⭐'], stickers: [], puzzlesSolvedCount: 0 };
}

function loadStore() {
  if (isProgressHydrated()) return getMemoryStore();
  const ls = readProgressFromLocalStorage();
  if (ls) return ls;
  void ensureProgressHydrated();
  return getMemoryStore();
}

function saveStore(store: ReturnType<typeof loadStore>) {
  commitProgressStore(store);
}

function recomputeTrack(p: PlayerProgress): void {
  const total = Object.values(p.puzzles).reduce((s, r) => s + r.bestStars, 0);
  p.totalTrackStars = total;
  const trophies: string[] = ['⭐'];
  if (total >= 10) trophies.push('🌟');
  if (total >= 30) trophies.push('🏆');
  if (total >= 60) trophies.push('👑');
  if (total >= 100) trophies.push('💎');
  const knownIds = new Set(allPuzzles().map((x) => x.puzzle.id));
  const solvedKnown = Object.entries(p.puzzles).filter(
    ([id, r]) => r.solved && knownIds.has(id),
  ).length;
  const all = allPuzzles().length;
  if (solvedKnown >= all) trophies.push('🎉');
  p.trophies = [...new Set(trophies)];
}

export function getProgress(player: PlayerId): PlayerProgress {
  const store = loadStore();
  return store[player] ?? emptyPlayer();
}

export function recordPuzzleResult(
  player: PlayerId,
  puzzleId: string,
  stars: number,
): { record: PuzzleRecord; newSticker: string | null } {
  const store = { ...loadStore() };
  const p = { ...(store[player] ?? emptyPlayer()) };
  if (!p.stickers) p.stickers = [];
  if (p.puzzlesSolvedCount == null) {
    p.puzzlesSolvedCount = Object.values(p.puzzles).filter((r) => r.solved).length;
  }
  const prev = p.puzzles[puzzleId] ?? { bestStars: 0, solved: false };
  const bestStars = Math.max(prev.bestStars, stars);
  const rec: PuzzleRecord = { bestStars, solved: true };
  p.puzzles = { ...p.puzzles, [puzzleId]: rec };
  let newSticker: string | null = null;
  if (!prev.solved) {
    p.puzzlesSolvedCount++;
    if (p.puzzlesSolvedCount % 3 === 0) {
      const pick = STICKER_POOL[(p.puzzlesSolvedCount / 3 - 1) % STICKER_POOL.length]!;
      if (!p.stickers.includes(pick)) {
        p.stickers.push(pick);
        newSticker = pick;
      }
    }
  }
  recomputeTrack(p);
  store[player] = p;
  saveStore(store);
  return { record: rec, newSticker };
}

export function starsForPuzzle(player: PlayerId, puzzleId: string): number {
  return getProgress(player).puzzles[puzzleId]?.bestStars ?? 0;
}

export { ensureProgressHydrated } from './progressPersistence';