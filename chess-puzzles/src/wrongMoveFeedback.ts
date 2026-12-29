import { Chess, type Square } from 'chess.js';
import type { HuntPiece } from './starHunt';
import type { Puzzle } from './types';
import { illegalMoveMessage, notBestMessage } from './feedback';
import { heroMovesFromLine, isLinePuzzle } from './linePuzzle';
// Shared 2-ply save semantics with validate scripts (see chess-puzzle-lib.mjs)
// @ts-expect-error — resolved at bundle time; types in scripts/chess-puzzle-lib.mjs.d.ts
import { saveRejectReason, tacticalThreatMessage } from '../scripts/chess-puzzle-lib.mjs';

/** Kid-friendly wrong-move line when we can infer why; otherwise null. */
export function specificWrongMessage(
  puzzle: Puzzle,
  from: string,
  to: string,
  huntType?: HuntPiece,
  positionFen?: string,
): string | null {
  if (puzzle.type === 'star_hunt') {
    return illegalMoveMessage(puzzle, huntType);
  }

  const startFen = positionFen ?? puzzle.fen;
  const probe = new Chess(startFen);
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

  if (puzzle.type === 'mate2' || puzzle.type === 'mate2_easy') {
    if (!probe.isCheck()) return "That's not check yet!";
    if (!probe.isCheckmate()) return 'The king can still escape!';
    return null;
  }

  if (isLinePuzzle(puzzle)) {
    const threat = tacticalThreatMessage(probe, puzzle.hero, to);
    if (threat) return threat;
    const firstHero = heroMovesFromLine(puzzle.fen, puzzle.hero, puzzle.solution)[0];
    let firstIsCheck = false;
    if (firstHero) {
      const t = new Chess(startFen);
      const fm = t.move({
        from: firstHero.slice(0, 2) as Square,
        to: firstHero.slice(2, 4) as Square,
        promotion: firstHero.length > 4 ? firstHero[4] : undefined,
      });
      firstIsCheck = Boolean(fm && t.isCheck());
    }
    if (!probe.isCheck() && firstIsCheck) {
      return "That's not check yet! Look for a check!";
    }
    if (probe.isCheck() && !probe.isCheckmate()) {
      return 'The king can still escape!';
    }
    return null;
  }

  return null;
}

export function wrongMoveMessage(
  puzzle: Puzzle,
  from: string,
  to: string,
  huntType?: HuntPiece,
  positionFen?: string,
): string {
  return (
    specificWrongMessage(puzzle, from, to, huntType, positionFen) ??
    notBestMessage(puzzle, from, to)
  );
}