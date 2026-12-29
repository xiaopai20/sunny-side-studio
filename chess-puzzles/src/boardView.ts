import { Chess } from 'chess.js';
import { pieceSvgHtml } from './pieceArt';
import { heroFromFen } from './starHunt';

const FILES = 'abcdefgh';

/** chess.js board row: 0 = rank 8, 7 = rank 1 */
export function squareName(file: number, boardRow: number): string {
  const rankNum = 8 - boardRow;
  return `${FILES[file]}${rankNum}`;
}

export type BoardRenderOpts = {
  fen?: string;
  chess?: Chess;
  stars?: Set<string>;
  collectedStars?: Set<string>;
  selectedSq?: string | null;
  legalTargets?: string[];
  hintFrom?: string;
  hintTo?: string;
  oppFrom?: string;
  oppTo?: string;
  heroFrom?: string;
  heroTo?: string;
  bounceSq?: string | null;
  shakeSq?: string | null;
  kingCheckSq?: string | null;
  heroColor?: 'w' | 'b';
  mini?: boolean;
  boardAttr?: string;
  /** Star hunt: draw only the moving piece (phantom kings hidden). */
  starHuntHero?: { sq: string; type: string; color: 'w' | 'b' };
};

export function renderBoardHtml(opts: BoardRenderOpts): string {
  const chess = opts.chess ?? (opts.fen ? new Chess(opts.fen) : new Chess());
  const board = chess.board();
  const stars = opts.stars ?? new Set<string>();
  const collected = opts.collectedStars ?? new Set<string>();
  const legal = new Set(opts.legalTargets ?? []);
  const mini = opts.mini ?? false;
  const boardClass = mini ? 'mini-board' : 'board';
  const sqClass = mini ? 'mini-sq' : 'sq';
  const heroBottom = !mini && opts.heroColor === 'b';
  const rowOrder = heroBottom
    ? [7, 6, 5, 4, 3, 2, 1, 0]
    : [0, 1, 2, 3, 4, 5, 6, 7];
  const boardDataAttr = opts.boardAttr ?? 'data-board-grid';
  const orientClass = heroBottom ? ' board-flipped' : '';
  let html = `<div class="${boardClass}${orientClass}" ${boardDataAttr} data-orient="${heroBottom ? 'black-bottom' : 'white-bottom'}">`;
  for (const boardRow of rowOrder) {
    for (let f = 0; f < 8; f++) {
      const sq = squareName(f, boardRow);
      const rankNum = 8 - boardRow;
      let piece = board[boardRow]![f];
      if (opts.starHuntHero) {
        piece =
          sq === opts.starHuntHero.sq
            ? ({ type: opts.starHuntHero.type, color: opts.starHuntHero.color } as typeof piece)
            : null;
      }
      const light = (f + rankNum) % 2 === 0;
      const moveHint = !mini && legal.has(sq) ? 'move-hint' : '';
      const classes = [
        sqClass,
        light ? 'light' : 'dark',
        stars.has(sq) && !collected.has(sq) ? 'star' : '',
        opts.bounceSq === sq ? 'bounce' : '',
        opts.shakeSq === sq ? 'shake' : '',
        opts.kingCheckSq === sq ? 'king-check' : '',
        opts.hintFrom === sq ? 'hint-from hint-pulse' : '',
        opts.hintTo === sq ? 'hint-to hint-pulse' : '',
        opts.oppFrom === sq ? 'opp-from' : '',
        opts.oppTo === sq ? 'opp-to' : '',
        opts.heroFrom === sq ? 'hero-last-from' : '',
        opts.heroTo === sq ? 'hero-last-to' : '',
        opts.selectedSq === sq ? 'selected' : '',
        moveHint,
      ]
        .filter(Boolean)
        .join(' ');
      const starIcon = mini && stars.has(sq) && !collected.has(sq) ? '<span class="mini-star">⭐</span>' : '';
      const pHtml = piece ? pieceSvgHtml(piece, mini ? 'piece-svg mini' : 'piece-svg') : '';
      const ds = mini ? '' : ` data-sq="${sq}" role="button" tabindex="0"`;
      html += `<div class="${classes}"${ds}>${starIcon}${pHtml}</div>`;
    }
  }
  html += '</div>';
  return html;
}

export function miniBoardFromPuzzle(
  fen: string,
  stars: string[] | undefined,
  hero: 'w' | 'b' = 'w',
  previewPiece?: string,
): string {
  const h = heroFromFen(fen, hero, previewPiece);
  return renderBoardHtml({
    fen,
    stars: new Set(stars ?? []),
    mini: true,
    heroColor: hero,
    starHuntHero: h ? { sq: h.sq, type: h.type, color: hero } : undefined,
  });
}