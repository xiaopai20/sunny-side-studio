import { Chess, type Square } from 'chess.js';
import type { Puzzle } from './types';

export function heroMovesFromLine(fen: string, hero: 'w' | 'b', moves: string[]): string[] {
  const chess = new Chess(fen);
  const out: string[] = [];
  for (const uci of moves) {
    if (chess.turn() === hero) out.push(uci);
    chess.move({
      from: uci.slice(0, 2) as Square,
      to: uci.slice(2, 4) as Square,
      promotion: uci.length > 4 ? uci[4] : undefined,
    });
  }
  return out;
}

/** Puzzles where the player alternates with auto opponent replies along `solution`. */
export function isLinePuzzle(puzzle: Puzzle): boolean {
  if (puzzle.opponentReplies) return true;
  if (puzzle.type === 'mate2' || puzzle.type === 'mate2_easy') return true;
  if (puzzle.type === 'two_move_trick' || puzzle.type === 'sneaky_trick') return true;
  return false;
}

export function heroStepTotal(puzzle: Puzzle): number {
  return heroMovesFromLine(puzzle.fen, puzzle.hero, puzzle.solution).length;
}

/** 1-based step label for UI (while hero still has moves in this line). */
export function heroStepCurrent(
  heroMovesPlayed: number,
  waitingForOpponent: boolean,
): number {
  const step =
    waitingForOpponent ? Math.max(1, heroMovesPlayed) : heroMovesPlayed + 1;
  return Math.min(step, 99);
}

export function applyUci(chess: Chess, uci: string): void {
  chess.move({
    from: uci.slice(0, 2) as Square,
    to: uci.slice(2, 4) as Square,
    promotion: uci.length > 4 ? uci[4] : undefined,
  });
}