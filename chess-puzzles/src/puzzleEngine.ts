import { Chess, type Square } from 'chess.js';
import type { Puzzle } from './types';

export class PuzzleSession {
  chess: Chess;
  puzzle: Puzzle;
  heroMoveIndex = 0;
  lineIndex = 0;
  wrongBounceSq: string | null = null;
  hintLevel = 0;
  tries = 0;
  hintsUsed = 0;
  collectedStars = new Set<string>();

  constructor(puzzle: Puzzle) {
    this.puzzle = puzzle;
    this.chess = new Chess(puzzle.fen);
  }

  legalTargets(from: string): string[] {
    return this.chess
      .moves({ square: from as Square, verbose: true })
      .map((m) => m.to);
  }

  blackKingShuffle(): void {
    if (this.puzzle.type !== 'star_hunt') return;
    if (this.chess.turn() === this.puzzle.hero) return;
    const moves = this.chess.moves({ verbose: true }).filter((m) => m.piece === 'k');
    moves.sort((a, b) => a.to.charCodeAt(0) - b.to.charCodeAt(0));
    const m = moves[0];
    if (m) this.chess.move({ from: m.from, to: m.to, promotion: m.promotion });
  }

  expectedHeroUci(): string | null {
    if (this.puzzle.type === 'star_hunt') {
      return this.puzzle.heroSolution?.[this.heroMoveIndex] ?? null;
    }
    if (this.puzzle.type === 'mate2') {
      return this.puzzle.solution[this.lineIndex] ?? null;
    }
    return this.puzzle.solution[0] ?? null;
  }

  isMate1Solved(uci: string): boolean {
    const alts = this.puzzle.altSolutions ?? [];
    return uci === this.puzzle.solution[0] || alts.includes(uci);
  }

  tryHeroMove(from: string, to: string, promotion?: string): 'win' | 'wrong' | 'continue' {
    const uci = from + to + (promotion ?? '');

    if (this.puzzle.type === 'star_hunt') {
      if (uci !== this.expectedHeroUci()) return 'wrong';
      this.chess.move({ from, to, promotion });
      this.heroMoveIndex++;
      if (this.puzzle.stars?.includes(to)) this.collectedStars.add(to);
      this.blackKingShuffle();
      if (this.heroMoveIndex >= (this.puzzle.heroSolution?.length ?? 0)) return 'win';
      return 'continue';
    }

    if (this.puzzle.type === 'mate1') {
      const probe = new Chess(this.puzzle.fen);
      const mv = probe.move({ from, to, promotion });
      if (!mv || !probe.isCheckmate() || !this.isMate1Solved(uci)) return 'wrong';
      this.chess.move({ from, to, promotion });
      return 'win';
    }

    if (this.puzzle.type === 'mate2') {
      if (uci !== this.expectedHeroUci()) return 'wrong';
      this.chess.move({ from, to, promotion });
      this.lineIndex++;
      if (this.lineIndex < this.puzzle.solution.length && this.chess.turn() !== this.puzzle.hero) {
        const opp = this.puzzle.solution[this.lineIndex++]!;
        this.chess.move({
          from: opp.slice(0, 2),
          to: opp.slice(2, 4),
          promotion: opp.length > 4 ? opp[4] : undefined,
        });
      }
      if (this.chess.isCheckmate()) return 'win';
      return 'continue';
    }

    if (uci !== this.puzzle.solution[0]) return 'wrong';
    const probe = new Chess(this.puzzle.fen);
    const mv = probe.move({ from, to, promotion });
    if (!mv) return 'wrong';
    if (this.puzzle.type === 'check' && !probe.isCheck()) return 'wrong';
    if (this.puzzle.type === 'capture' && !mv.captured && !this.puzzle.savePiece) return 'wrong';
    this.chess.move({ from, to, promotion });
    return 'win';
  }

  hintSquares(): { from?: string; to?: string } {
    if (this.hintLevel <= 0) return {};
    const expected = this.expectedHeroUci();
    if (!expected) return {};
    const from = expected.slice(0, 2);
    const to = expected.slice(2, 4);
    if (this.hintLevel === 1) return { from };
    return { from, to };
  }

  bumpHint(): void {
    this.hintsUsed++;
    this.hintLevel = Math.min(2, this.hintLevel + 1);
  }

  starsEarned(): number {
    let s = 3;
    if (this.tries > 0) s--;
    if (this.hintsUsed > 0) s--;
    if (this.hintsUsed > 1) s--;
    return Math.max(1, s);
  }
}