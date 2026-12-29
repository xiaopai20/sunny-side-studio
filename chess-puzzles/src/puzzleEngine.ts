import { Chess, type Square } from 'chess.js';
import type { Puzzle } from './types';
import {
  type HuntPiece,
  applyHuntMove,
  buildStarHuntFen,
  heroFromFen,
  huntTargets,
} from './starHunt';
import { heroMovesFromLine, isLinePuzzle } from './linePuzzle';

function autoPromotion(
  chess: Chess,
  from: string,
  to: string,
  promotion?: string,
): string | undefined {
  if (promotion) return promotion;
  const piece = chess.get(from as Square);
  if (!piece || piece.type !== 'p') return undefined;
  const rank = to[1];
  if (piece.color === 'w' && rank === '8') return 'q';
  if (piece.color === 'b' && rank === '1') return 'q';
  return undefined;
}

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
  /** Line puzzle: opponent reply applied after animation in UI. */
  pendingOpponentUci: string | null = null;
  /** Last opponent UCI applied along the solution (for hints / copy). */
  lastOpponentUci: string | null = null;
  /** Solved after "Show me how" line demo (celebration copy). */
  watchedLineDemo = false;
  /** Star hunt: lone piece on empty board */
  starHunt: { sq: string; type: HuntPiece } | null = null;

  readonly lineHeroMoves: string[];

  constructor(puzzle: Puzzle) {
    this.puzzle = puzzle;
    this.lineHeroMoves = isLinePuzzle(puzzle)
      ? heroMovesFromLine(puzzle.fen, puzzle.hero, puzzle.solution)
      : [];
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
    if (isLinePuzzle(this.puzzle)) {
      return this.lineHeroMoves[this.heroMoveIndex] ?? null;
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

  private tryLineHeroMove(
    from: string,
    to: string,
    promotion?: string,
  ): 'win' | 'wrong' | 'continue' | 'opponent' {
    promotion = autoPromotion(this.chess, from, to, promotion);
    const uci = from + to + (promotion ?? '');
    const expected = this.expectedHeroUci();
    const isLastHero = this.heroMoveIndex >= this.lineHeroMoves.length - 1;
    const endsInMate =
      this.puzzle.type === 'mate2' || this.puzzle.type === 'mate2_easy';

    const probe = new Chess(this.chess.fen());
    const mv = probe.move({ from, to, promotion });
    if (!mv) return 'wrong';

    let ok = expected !== null && uci === expected;
    if (!ok && isLastHero && endsInMate && probe.isCheckmate()) ok = true;
    if (!ok) return 'wrong';

    this.chess.move({ from, to, promotion });
    this.heroMoveIndex++;
    this.lineIndex++;
    if (
      this.lineIndex < this.puzzle.solution.length &&
      this.chess.turn() !== this.puzzle.hero
    ) {
      this.pendingOpponentUci = this.puzzle.solution[this.lineIndex]!;
      return 'opponent';
    }
    if (this.chess.isCheckmate()) return 'win';
    if (isLastHero) return 'win';
    return 'continue';
  }

  tryHeroMove(
    from: string,
    to: string,
    promotion?: string,
  ): 'win' | 'wrong' | 'continue' | 'opponent' {
    promotion = autoPromotion(this.chess, from, to, promotion);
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

    if (isLinePuzzle(this.puzzle)) {
      return this.tryLineHeroMove(from, to, promotion);
    }

    if (this.puzzle.type === 'mate1') {
      const probe = new Chess(this.puzzle.fen);
      const mv = probe.move({ from, to, promotion });
      if (!mv || !probe.isCheckmate() || !this.isMate1Solved(uci)) return 'wrong';
      this.chess.move({ from, to, promotion });
      return 'win';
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

  applyPendingOpponent(): 'win' | 'continue' {
    const opp = this.pendingOpponentUci;
    if (!opp) return 'continue';
    this.pendingOpponentUci = null;
    this.chess.move({
      from: opp.slice(0, 2),
      to: opp.slice(2, 4),
      promotion: opp.length > 4 ? opp[4] : undefined,
    });
    this.lastOpponentUci = opp;
    this.lineIndex++;
    if (this.chess.isCheckmate()) return 'win';
    return 'continue';
  }

  bumpHint(): void {
    this.hintsUsed++;
    this.hintLevel = Math.min(2, this.hintLevel + 1);
  }

  /** After opponent moves — new hero step, no carried-over hint squares. */
  beginHeroStep(): void {
    this.hintLevel = 0;
  }

  winCelebrationDelayMs(): number {
    if (!isLinePuzzle(this.puzzle)) return 0;
    const lastHero = this.lineHeroMoves[this.heroMoveIndex - 1];
    if (lastHero && lastHero.length > 4) return 1000;
    const tail = this.puzzle.solution[this.puzzle.solution.length - 1];
    if (tail && tail.length > 4) return 1000;
    return 0;
  }

  starsEarned(): number {
    if (this.hintLevel >= 2) return 1;
    if (this.hintsUsed > 0) return 2;
    return 3;
  }

  celebrationStarsLine(): string {
    const n = this.starsEarned();
    const word = n === 1 ? 'star' : 'stars';
    if (this.watchedLineDemo) {
      return `${n} ${word} — you did it after watching — now try the next one on your own!`;
    }
    if (n === 3) return `3 stars — you did it all by yourself!`;
    if (n === 2) return `2 ${word} — a tiny hint and you figured it out!`;
    return `1 ${word} — you still solved it, high five!`;
  }
}