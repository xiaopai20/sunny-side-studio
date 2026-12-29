import { Chess, type Square } from 'chess.js';
import type { Puzzle } from './types';
import {
  type HuntPiece,
  applyHuntMove,
  buildStarHuntFen,
  heroFromFen,
  huntTargets,
} from './starHunt';

export class PuzzleSession {
  chess: Chess;
  puzzle: Puzzle;
  heroMoveIndex = 0;
  lineIndex = 0;
  wrongBounceSq: string | null = null;
  hintLevel = 0;
  /** Only wrong tactical attempts; star-hunt rejects do not increment. */
  tries = 0;
  hintsUsed = 0;
  collectedStars = new Set<string>();
  /** Star hunt: lone piece on empty board */
  starHunt: { sq: string; type: HuntPiece } | null = null;

  constructor(puzzle: Puzzle) {
    this.puzzle = puzzle;
    if (puzzle.type === 'star_hunt') {
      const hero = heroFromFen(puzzle.fen, puzzle.hero, puzzle.previewPiece);
      if (!hero) throw new Error(`star hunt missing hero ${puzzle.id}`);
      this.starHunt = { sq: hero.sq, type: hero.type };
      this.chess = new Chess(puzzle.fen);
    } else {
      this.chess = new Chess(puzzle.fen);
    }
  }

  heroSquare(): string | null {
    if (this.puzzle.type === 'star_hunt' && this.starHunt) return this.starHunt.sq;
    return null;
  }

  legalTargets(from: string): string[] {
    if (this.puzzle.type === 'star_hunt' && this.starHunt) {
      if (from !== this.starHunt.sq) return [];
      return huntTargets(this.starHunt.sq, this.starHunt.type);
    }
    return this.chess
      .moves({ square: from as Square, verbose: true })
      .map((m) => m.to);
  }

  isIllegalHuntTarget(from: string, to: string): boolean {
    return !this.legalTargets(from).includes(to);
  }

  expectedHeroUci(): string | null {
    if (this.puzzle.type === 'star_hunt') {
      const opt = this.puzzle.heroSolution?.[this.heroMoveIndex];
      if (opt) return opt;
      return null;
    }
    if (this.puzzle.type === 'mate2') {
      return this.puzzle.solution[this.lineIndex] ?? null;
    }
    return this.puzzle.solution[0] ?? null;
  }

  suggestedHuntMove(): string | null {
    return this.expectedHeroUci();
  }

  isMate1Solved(uci: string): boolean {
    const alts = this.puzzle.altSolutions ?? [];
    return uci === this.puzzle.solution[0] || alts.includes(uci);
  }

  tryHeroMove(from: string, to: string, promotion?: string): 'win' | 'wrong' | 'continue' {
    const uci = from + to + (promotion ?? '');

    if (this.puzzle.type === 'star_hunt' && this.starHunt) {
      if (from !== this.starHunt.sq || !huntTargets(from, this.starHunt.type).includes(to)) {
        return 'wrong';
      }
      applyHuntMove(from, to, this.starHunt);
      this.chess = new Chess(
        buildStarHuntFen(this.starHunt.sq, this.starHunt.type, this.puzzle.hero),
      );
      this.heroMoveIndex++;
      if (this.puzzle.stars?.includes(to)) this.collectedStars.add(to);
      const need = new Set(this.puzzle.stars ?? []);
      if (need.size > 0 && [...need].every((s) => this.collectedStars.has(s))) return 'win';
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

    const probe = new Chess(this.puzzle.fen);
    const mv = probe.move({ from, to, promotion });
    if (!mv) return 'wrong';
    if (this.puzzle.type === 'check' && !probe.isCheck()) return 'wrong';
    if (this.puzzle.type === 'capture' && !mv.captured && !this.puzzle.savePiece) return 'wrong';
    const ok =
      uci === this.puzzle.solution[0] || (this.puzzle.altSolutions?.includes(uci) ?? false);
    if (!ok) return 'wrong';
    this.chess.move({ from, to, promotion });
    return 'win';
  }

  hintSquares(): { from?: string; to?: string } {
    if (this.hintLevel <= 0) return {};
    let expected = this.expectedHeroUci();
    if (this.puzzle.type === 'star_hunt' && !expected && this.starHunt) {
      expected = `${this.starHunt.sq}${this.puzzle.stars?.find((s) => !this.collectedStars.has(s)) ?? ''}`;
    }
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
    if (this.puzzle.type === 'star_hunt') {
      const best = this.puzzle.maxMoves ?? this.puzzle.heroSolution?.length ?? 3;
      let s = 3;
      if (this.heroMoveIndex > best) s = Math.max(1, 3 - (this.heroMoveIndex - best));
      if (this.hintsUsed > 0) s = Math.max(1, s - 1);
      if (this.hintsUsed > 1) s = Math.max(1, s - 1);
      return s;
    }
    let s = 3;
    if (this.tries > 0) s--;
    if (this.hintsUsed > 0) s--;
    if (this.hintsUsed > 1) s--;
    return Math.max(1, s);
  }

  celebrationStarsLine(): string {
    const n = this.starsEarned();
    if (this.puzzle.type === 'star_hunt') {
      const best = this.puzzle.maxMoves ?? 3;
      if (n === 3 && this.hintsUsed === 0 && this.heroMoveIndex <= best) {
        return '3 stars — perfect path, no hints!';
      }
      if (this.hintsUsed > 0) return `${n} stars — solved with a hint, still great!`;
      if (this.heroMoveIndex > best) return `${n} stars — you got every star!`;
      return `${n} stars — awesome!`;
    }
    if (n === 3 && this.hintsUsed === 0 && this.tries === 0) return '3 stars — no hints, first try!';
    if (this.hintsUsed > 0) return `${n} stars — solved with a hint, still great!`;
    return `${n} stars — nice work!`;
  }
}