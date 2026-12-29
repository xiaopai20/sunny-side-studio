import data from './puzzles.json';
import { getProgress } from './progress';
import type { PlayerId, Puzzle, World } from './types';

export const catalog = data;
export const worlds: World[] = data.worlds as World[];
export const worldGroups = catalog.meta.worldGroups;
export const suggestedWorldId = catalog.meta.suggestedWorld;

export function allPuzzles(): { world: World; puzzle: Puzzle; index: number }[] {
  const list: { world: World; puzzle: Puzzle; index: number }[] = [];
  for (const world of worlds) {
    world.puzzles.forEach((puzzle, index) => list.push({ world, puzzle, index }));
  }
  return list;
}

export function findPuzzle(id: string): { world: World; puzzle: Puzzle; index: number } | null {
  for (const world of worlds) {
    const index = world.puzzles.findIndex((p) => p.id === id);
    if (index >= 0) return { world, puzzle: world.puzzles[index]!, index };
  }
  return null;
}

export function defaultWorldIndex(player: PlayerId): number {
  return catalog.meta.defaultWorldIndex[player];
}

/** First unsolved puzzle from player's default world onward. */
export function nextUpPuzzleId(player: PlayerId, progress: Record<string, { solved?: boolean }>): string | null {
  const start = defaultWorldIndex(player);
  const flat = allPuzzles();
  let started = false;
  for (const { world, puzzle } of flat) {
    if (!started) {
      if (worlds.indexOf(world) < start) continue;
      started = true;
    }
    if (!progress[puzzle.id]?.solved) return puzzle.id;
  }
  for (const { puzzle } of flat) {
    if (!progress[puzzle.id]?.solved) return puzzle.id;
  }
  return flat[0]?.puzzle.id ?? null;
}

export function flatIndexForPuzzleId(id: string): number {
  return allPuzzles().findIndex((x) => x.puzzle.id === id);
}

export function nextUpLabel(player: PlayerId, progress: Record<string, { solved?: boolean }>): {
  puzzleId: string;
  label: string;
} | null {
  const puzzleId = nextUpPuzzleId(player, progress);
  if (!puzzleId) return null;
  const found = findPuzzle(puzzleId);
  if (!found) return null;
  return {
    puzzleId,
    label: `${found.world.title} #${found.index + 1}`,
  };
}

export function neighborPuzzleIds(id: string): { prev: string | null; next: string | null } {
  const flat = allPuzzles();
  const i = flat.findIndex((x) => x.puzzle.id === id);
  return {
    prev: i > 0 ? flat[i - 1]!.puzzle.id : null,
    next: i >= 0 && i < flat.length - 1 ? flat[i + 1]!.puzzle.id : null,
  };
}

export function neighborsInWorld(id: string): {
  prev: string | null;
  next: string | null;
  nextWorld: World | null;
} {
  const found = findPuzzle(id);
  if (!found) return { prev: null, next: null, nextWorld: null };
  const { world, index } = found;
  const prev = index > 0 ? world.puzzles[index - 1]!.id : null;
  const next = index < world.puzzles.length - 1 ? world.puzzles[index + 1]!.id : null;
  const wi = worlds.indexOf(world);
  const nextWorld = !next && wi >= 0 && wi < worlds.length - 1 ? worlds[wi + 1]! : null;
  return { prev, next, nextWorld };
}

export function worldStarTotal(player: PlayerId, world: World): number {
  const prog = getProgress(player);
  return world.puzzles.reduce((s, p) => s + (prog.puzzles[p.id]?.bestStars ?? 0), 0);
}