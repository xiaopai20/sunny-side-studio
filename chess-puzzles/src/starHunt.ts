export type HuntPiece = 'r' | 'b' | 'q' | 'k' | 'n' | 'p';

const FILES = 'abcdefgh';

export function sqToCoord(sq: string): { f: number; r: number } {
  return { f: FILES.indexOf(sq[0]!), r: parseInt(sq[1]!, 10) - 1 };
}

export function coordToSq(f: number, r: number): string {
  return `${FILES[f]}${r + 1}`;
}

/** Hero piece from FEN (ignores enemy kings / extra pieces). */
export function heroFromFen(
  fen: string,
  hero: 'w' | 'b',
  prefer?: string,
): { sq: string; type: HuntPiece } | null {
  const rows = fen.split(' ')[0]!.split('/');
  const types: Record<string, HuntPiece> = {
    r: 'r',
    n: 'n',
    b: 'b',
    q: 'q',
    k: 'k',
    p: 'p',
    R: 'r',
    N: 'n',
    B: 'b',
    Q: 'q',
    K: 'k',
    P: 'p',
  };
  const want = prefer?.toLowerCase() as HuntPiece | undefined;
  let found: { sq: string; type: HuntPiece } | null = null;
  for (let row = 0; row < 8; row++) {
    const rankNum = 8 - row;
    let f = 0;
    const rank = rows[row]!;
    for (const ch of rank) {
      if (ch >= '1' && ch <= '8') {
        f += parseInt(ch, 10);
        continue;
      }
      const t = types[ch];
      const isHero = ch === ch.toUpperCase() ? hero === 'w' : hero === 'b';
      if (t && isHero) {
        if (want && t !== want) {
          f++;
          continue;
        }
        found = { sq: coordToSq(f, rankNum - 1), type: t };
      }
      f++;
    }
  }
  return found;
}

/** chess.js FEN with phantom kings (hidden in star-hunt UI). */
export function buildStarHuntFen(sq: string, type: HuntPiece, hero: 'w' | 'b'): string {
  const board: (string | null)[][] = Array.from({ length: 8 }, () => Array(8).fill(null));
  const place = (square: string, ch: string) => {
    const { f, r } = sqToCoord(square);
    board[8 - (r + 1)]![f] = ch;
  };
  place(sq, hero === 'w' ? type.toUpperCase() : type);
  if (type === 'k') {
    place(hero === 'w' ? 'a8' : 'h1', hero === 'w' ? 'k' : 'K');
  } else {
    for (const corner of ['a8', 'h8']) {
      if (corner !== sq) {
        place(corner, 'k');
        break;
      }
    }
    for (const corner of ['a1', 'h1']) {
      if (corner !== sq) {
        place(corner, 'K');
        break;
      }
    }
  }
  const ranks = board.map((row) => {
    let s = '';
    let empty = 0;
    for (const cell of row) {
      if (!cell) empty++;
      else {
        if (empty) {
          s += empty;
          empty = 0;
        }
        s += cell;
      }
    }
    if (empty) s += empty;
    if (!s) s = '8';
    return s;
  });
  return `${ranks.join('/')} ${hero} - - 0 1`;
}

function onBoard(f: number, r: number): boolean {
  return f >= 0 && f < 8 && r >= 0 && r < 8;
}

/** All squares the lone piece can land on (empty board). */
export function huntTargets(from: string, type: HuntPiece): string[] {
  const { f: ff, r: fr } = sqToCoord(from);
  const out: string[] = [];
  const add = (f: number, r: number) => {
    if (onBoard(f, r) && !(f === ff && r === fr)) out.push(coordToSq(f, r));
  };

  switch (type) {
    case 'r':
      for (let f = ff + 1; f < 8; f++) add(f, fr);
      for (let f = ff - 1; f >= 0; f--) add(f, fr);
      for (let r = fr + 1; r < 8; r++) add(ff, r);
      for (let r = fr - 1; r >= 0; r--) add(ff, r);
      break;
    case 'b':
      for (const [df, dr] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ]) {
        for (let i = 1; i < 8; i++) {
          const f = ff + df * i;
          const r = fr + dr * i;
          if (!onBoard(f, r)) break;
          add(f, r);
        }
      }
      break;
    case 'q':
      for (let f = ff + 1; f < 8; f++) add(f, fr);
      for (let f = ff - 1; f >= 0; f--) add(f, fr);
      for (let r = fr + 1; r < 8; r++) add(ff, r);
      for (let r = fr - 1; r >= 0; r--) add(ff, r);
      for (const [df, dr] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ]) {
        for (let i = 1; i < 8; i++) {
          const f = ff + df * i;
          const r = fr + dr * i;
          if (!onBoard(f, r)) break;
          add(f, r);
        }
      }
      break;
    case 'k':
      for (let df = -1; df <= 1; df++) {
        for (let dr = -1; dr <= 1; dr++) {
          if (df === 0 && dr === 0) continue;
          add(ff + df, fr + dr);
        }
      }
      break;
    case 'n': {
      const jumps = [
        [2, 1],
        [2, -1],
        [-2, 1],
        [-2, -1],
        [1, 2],
        [1, -2],
        [-1, 2],
        [-1, -2],
      ];
      for (const [df, dr] of jumps) add(ff + df, fr + dr);
      break;
    }
    case 'p': {
      const dir = 1;
      add(ff, fr + dir);
      if (fr === 1) add(ff, fr + 2 * dir);
      break;
    }
  }
  return out;
}

export function applyHuntMove(
  _from: string,
  to: string,
  state: { sq: string; type: HuntPiece },
): void {
  state.sq = to;
}