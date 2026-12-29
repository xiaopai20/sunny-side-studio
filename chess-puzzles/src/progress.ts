import { allPuzzles } from './catalog';
import type { PlayerId, PlayerProgress, PuzzleRecord } from './types';

const KEY = 'chess-puzzle-quest-v1';

type Store = Partial<Record<PlayerId, PlayerProgress>>;

function emptyPlayer(): PlayerProgress {
  return { puzzles: {}, totalTrackStars: 0, trophies: ['⭐'] };
}

function loadStore(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Store) : {};
  } catch {
    return {};
  }
}

function saveStore(store: Store) {
  localStorage.setItem(KEY, JSON.stringify(store));
}

export function getProgress(player: PlayerId): PlayerProgress {
  const store = loadStore();
  return store[player] ?? emptyPlayer();
}

function recomputeTrack(p: PlayerProgress): void {
  let max = 0;
  for (const rec of Object.values(p.puzzles)) {
    max = Math.max(max, rec.bestStars);
  }
  const total = Object.values(p.puzzles).reduce((s, r) => s + r.bestStars, 0);
  p.totalTrackStars = total;
  const trophies: string[] = ['⭐'];
  if (total >= 10) trophies.push('🌟');
  if (total >= 30) trophies.push('🏆');
  if (total >= 60) trophies.push('👑');
  if (total >= 100) trophies.push('💎');
  const solved = Object.values(p.puzzles).filter((r) => r.solved).length;
  const all = allPuzzles().length;
  if (solved >= all) trophies.push('🎉');
  p.trophies = [...new Set(trophies)];
}

export function recordPuzzleResult(
  player: PlayerId,
  puzzleId: string,
  stars: number,
): PuzzleRecord {
  const store = loadStore();
  const p = store[player] ?? emptyPlayer();
  const prev = p.puzzles[puzzleId] ?? { bestStars: 0, solved: false };
  const bestStars = Math.max(prev.bestStars, stars);
  const rec: PuzzleRecord = { bestStars, solved: true };
  p.puzzles[puzzleId] = rec;
  recomputeTrack(p);
  store[player] = p;
  saveStore(store);
  return rec;
}

export function starsForPuzzle(player: PlayerId, puzzleId: string): number {
  return getProgress(player).puzzles[puzzleId]?.bestStars ?? 0;
}