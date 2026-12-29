import type { Puzzle } from './types';

export type ConceptId =
  | 'moving'
  | 'capture'
  | 'check'
  | 'checkmate'
  | 'mate2'
  | 'fork'
  | 'pin'
  | 'win_piece';

export function conceptForPuzzle(puzzle: Puzzle, worldId?: string): ConceptId | null {
  if (worldId === 'mate2' || worldId === 'mate-in-2-easy') return 'mate2';
  if (worldId === 'two-move-tricks' || worldId === 'sneaky-tricks') return 'mate2';
  if (worldId === 'win-material') return 'win_piece';
  if (puzzle.type === 'star_hunt') return 'moving';
  if (puzzle.type === 'capture' && !puzzle.savePiece) return 'capture';
  if (puzzle.type === 'check') return 'checkmate';
  if (puzzle.type === 'mate1') return 'checkmate';
  if (puzzle.type === 'mate2' || puzzle.type === 'mate2_easy') return 'mate2';
  if (puzzle.type === 'two_move_trick' || puzzle.type === 'sneaky_trick') return 'mate2';
  if (puzzle.type === 'fork') return 'fork';
  if (puzzle.type === 'pin') return 'pin';
  if (puzzle.type === 'win_material') return 'win_piece';
  if (puzzle.type === 'capture' && puzzle.savePiece) return 'capture';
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
    line: 'Tap your piece, then tap where it goes!',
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
    title: 'Check & checkmate',
    line: 'Attack the king for check. If the king cannot escape, that is checkmate!',
    emoji: '‼️',
    arrow: '→',
  },
  checkmate: {
    title: 'Check & checkmate',
    line: 'Attack the king for check. If the king cannot escape, that is checkmate!',
    emoji: '👑',
    arrow: '→',
  },
  mate2: {
    title: 'Mate in two',
    line: 'Your move, then theirs, then you checkmate!',
    emoji: '✨',
    arrow: '→',
  },
  win_piece: {
    title: 'Win a piece',
    line: 'Take a piece that wins you points!',
    emoji: '🏆',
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