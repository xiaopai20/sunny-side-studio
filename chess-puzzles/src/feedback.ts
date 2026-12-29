import type { Chess } from 'chess.js';
import type { HuntPiece } from './starHunt';
import { isLinePuzzle } from './linePuzzle';
import { lineHintMessage } from './tacticHints';
import { positionalHintLevel1 } from './positionalHints';
import type { Puzzle } from './types';

const PIECE_NAME: Record<string, string> = {
  r: 'rook',
  b: 'bishop',
  q: 'queen',
  k: 'king',
  n: 'knight',
  p: 'pawn',
};

const RULE: Record<HuntPiece, string> = {
  r: 'Rooks can only go straight — up, down, left, or right!',
  b: 'Bishops can only go on diagonals!',
  q: 'Queens go straight or diagonal!',
  k: 'Kings can only step one square at a time!',
  n: 'Knights jump in a capital L shape!',
  p: 'Pawns march forward one step (or two on their first move)!',
};

export function illegalMoveMessage(puzzle: Puzzle, huntType?: HuntPiece): string {
  if (puzzle.type === 'star_hunt' && huntType) return RULE[huntType];
  const p = puzzle.previewPiece ?? 'q';
  return RULE[(p.charAt(0) as HuntPiece) in RULE ? (p.charAt(0) as HuntPiece) : 'q'];
}

export function notBestMessage(puzzle: Puzzle, from?: string, to?: string): string {
  if (puzzle.type === 'capture' && !puzzle.savePiece) {
    const mentionsPawn =
      /pawn/i.test(puzzle.instruction) ||
      (puzzle.previewPiece?.startsWith('p') && /capture|take/i.test(puzzle.instruction));
    if (mentionsPawn) {
      const color = puzzle.hero === 'w' ? 'black' : 'white';
      return `Look! The ${color} pawn has no friends. Take it!`;
    }
    return 'That move is safe, but there is a capture that wins more!';
  }
  if (puzzle.type === 'check') {
    return 'You gave check — nice! There is an even stronger check here.';
  }
  if (puzzle.type === 'mate1') {
    return 'Close! Look for a move that checkmates the king.';
  }
  if (from && to && puzzle.solution[0]?.startsWith(from)) {
    return 'Good try! Can you find an even better square?';
  }
  return 'Good try! Can you find an even better move?';
}

export function hintTextMessage(
  puzzle: Puzzle,
  level: 1 | 2,
  heroMovesPlayed = 0,
  heroInCheckNow = false,
  chess?: Chess,
  lastOpponentUci?: string | null,
): string {
  if (heroInCheckNow && level === 1 && !isLinePuzzle(puzzle)) {
    return 'Your king is in check — keep him safe first!';
  }
  if (isLinePuzzle(puzzle) && level === 1 && chess) {
    return positionalHintLevel1(
      chess,
      puzzle,
      heroMovesPlayed,
      lastOpponentUci ?? null,
      heroInCheckNow,
    );
  }
  if (isLinePuzzle(puzzle) && level === 1) {
    return lineHintMessage(puzzle, heroMovesPlayed);
  }
  const p = pieceName(puzzle);
  if (level === 1) return `Use your ${p}!`;
  if (puzzle.type === 'capture' && !puzzle.savePiece) return 'Take the piece!';
  if (puzzle.type === 'check') return 'Give check to the king!';
  if (puzzle.type === 'mate1') return 'Find checkmate in one move!';
  return 'Try this square!';
}

export function pieceName(puzzle: Puzzle): string {
  const p = puzzle.previewPiece ?? 'piece';
  return PIECE_NAME[p.charAt(0)] ?? 'piece';
}