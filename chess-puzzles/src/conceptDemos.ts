import type { Puzzle } from './types';

export type ConceptId = 'moving' | 'capture' | 'check' | 'checkmate' | 'fork' | 'pin';

export function conceptForPuzzle(puzzle: Puzzle): ConceptId | null {
  if (puzzle.type === 'star_hunt') return 'moving';
  if (puzzle.type === 'capture' && !puzzle.savePiece) return 'capture';
  if (puzzle.type === 'check') return 'check';
  if (puzzle.type === 'mate1') return 'checkmate';
  if (puzzle.type === 'fork') return 'fork';
  if (puzzle.type === 'pin') return 'pin';
  return null;
}

export function conceptCoachKey(id: ConceptId): string {
  return `concept-${id}`;
}

export const CONCEPT_DEMOS: Record<
  ConceptId,
  { title: string; line: string; emoji: string; arrow: string }
> = {
  moving: {
    title: 'How pieces move',
    line: 'Tap your piece, then tap the square it goes to. Stars are goals!',
    emoji: '♜',
    arrow: '→',
  },
  capture: {
    title: 'Capturing',
    line: 'Land on an enemy piece to take it off the board!',
    emoji: '⚔️',
    arrow: '→',
  },
  check: {
    title: 'Check',
    line: 'Attack the enemy king — that is called check!',
    emoji: '‼️',
    arrow: '→',
  },
  checkmate: {
    title: 'Checkmate',
    line: 'One move puts the king in check with no escape. You win!',
    emoji: '👑',
    arrow: '→',
  },
  fork: {
    title: 'Fork',
    line: 'One piece attacks two enemies at the same time!',
    emoji: '🍴',
    arrow: '↗',
  },
  pin: {
    title: 'Pin',
    line: 'A piece cannot move — it would leave the king in trouble!',
    emoji: '📌',
    arrow: '↑',
  },
};