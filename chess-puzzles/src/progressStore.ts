import type { PlayerId, PlayerProgress, PuzzleRecord } from './types';
import { PUZZLE_ID_ALIASES } from './progressIdAliases';

export const PROGRESS_STORAGE_KEY = 'chess-puzzle-quest-v1';

export type ProgressStore = Partial<Record<PlayerId, PlayerProgress>>;

export function migratePuzzleRecords(
  puzzles: Record<string, PuzzleRecord>,
): Record<string, PuzzleRecord> {
  const out: Record<string, PuzzleRecord> = { ...puzzles };
  for (const [oldId, newId] of Object.entries(PUZZLE_ID_ALIASES)) {
    if (out[oldId] && !out[newId]) {
      out[newId] = out[oldId]!;
      delete out[oldId];
    }
  }
  return out;
}

/** Apply id aliases; keep records for unknown puzzle ids (never delete). */
export function normalizeStore(raw: ProgressStore): ProgressStore {
  const out: ProgressStore = {};
  for (const player of ['youmi', 'ellie'] as PlayerId[]) {
    const p = raw[player];
    if (!p) continue;
    out[player] = {
      ...p,
      puzzles: migratePuzzleRecords(p.puzzles ?? {}),
    };
  }
  return out;
}