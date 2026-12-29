import { Chess, type Square } from 'chess.js';
import type { HuntPiece } from './starHunt';
import type { Puzzle } from './types';
import { illegalMoveMessage, notBestMessage } from './feedback';
// Shared 2-ply save semantics with validate scripts (see chess-puzzle-lib.mjs)
// @ts-expect-error — resolved at bundle time; types in scripts/chess-puzzle-lib.mjs.d.ts
import { saveRejectReason } from '../scripts/chess-puzzle-lib.mjs';

/** Kid-friendly wrong-move line when we can infer why; otherwise null. */
export function specificWrongMessage(
  puzzle: Puzzle,
  from: string,
  to: string,
  huntType?: HuntPiece,
): string | null {
  if (puzzle.type === 'star_hunt') {
    return illegalMoveMessage(puzzle, huntType);
  }

  const probe = new Chess(puzzle.fen);
  const mv = probe.move({ from: from as Square, to: to as Square });
  if (!mv) return illegalMoveMessage(puzzle, huntType);

  if (puzzle.type === 'mate1') {
    if (!probe.isCheck()) return "That's not check yet!";
    if (!probe.isCheckmate()) return 'The king can still escape!';
    return null;
  }

  if (puzzle.type === 'check') {
    if (!probe.isCheck()) return "That's not check yet!";
    return null;
  }

  if (puzzle.type === 'capture' && puzzle.savePiece) {
    const uci = from + to + (mv.promotion ?? '');
    return saveRejectReason(puzzle.fen, puzzle.hero, uci);
  }

  if (puzzle.type === 'capture' && !puzzle.savePiece) {
    if (!mv.captured) return "That piece can't take anything there!";
    return null;
  }

  if (puzzle.type === 'mate2') {
    return null;
  }

  return null;
}

export function wrongMoveMessage(
  puzzle: Puzzle,
  from: string,
  to: string,
  huntType?: HuntPiece,
): string {
  return (
    specificWrongMessage(puzzle, from, to, huntType) ??
    notBestMessage(puzzle, from, to)
  );
}