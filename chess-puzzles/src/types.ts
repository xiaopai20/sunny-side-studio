import type puzzleData from './puzzles.json';

export type PlayerId = 'youmi' | 'ellie';

export type PuzzleType =
  | 'star_hunt'
  | 'capture'
  | 'check'
  | 'mate1'
  | 'mate2'
  | 'fork'
  | 'pin'
  | 'win_material';

export type Puzzle = {
  id: string;
  type: PuzzleType;
  fen: string;
  hero: 'w' | 'b';
  instruction: string;
  solution: string[];
  heroSolution?: string[];
  stars?: string[];
  maxMoves?: number;
  altSolutions?: string[];
  opponentReplies?: boolean;
  savePiece?: boolean;
  previewPiece?: string;
};

export type World = {
  id: string;
  title: string;
  emoji: string;
  blurb: string;
  puzzles: Puzzle[];
};

export type PuzzleCatalog = typeof puzzleData;

export type PuzzleRecord = {
  bestStars: number;
  solved: boolean;
};

export type WorldGroup = {
  id: string;
  title: string;
  subtitle: string;
  worldIds: string[];
};

export type PlayerProgress = {
  puzzles: Record<string, PuzzleRecord>;
  totalTrackStars: number;
  trophies: string[];
  stickers: string[];
  puzzlesSolvedCount: number;
};