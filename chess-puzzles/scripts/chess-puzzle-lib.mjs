/**
 * Shared puzzle chess helpers for generate + validate.
 */
import { Chess } from 'chess.js';

const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export function applyUci(chess, uci) {
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
  const promotion = uci.length > 4 ? uci[4] : undefined;
  const move = chess.move({ from, to, promotion });
  if (!move) throw new Error(`illegal move ${uci} at ${chess.fen()}`);
  return move;
}

export function positionKey(fen) {
  return fen.split(' ').slice(0, 3).join(' ');
}

export function materialSide(chess, color) {
  const b = chess.board();
  let s = 0;
  for (const row of b) {
    for (const p of row) {
      if (p && p.color === color) s += PIECE_VALUES[p.type] ?? 0;
    }
  }
  return s;
}

/** Opponent of side-to-move must not already be in check (illegal FEN). */
export function assertLegalStart(chess) {
  if (chess.isCheckmate() || chess.isStalemate()) {
    throw new Error('game already over');
  }
  const parts = chess.fen().split(' ');
  const turn = parts[1];
  parts[1] = turn === 'w' ? 'b' : 'w';
  const opp = new Chess(parts.join(' '));
  if (opp.isCheck()) {
    throw new Error('illegal position: side not to move is in check');
  }
}

export function mateInOneUcis(fen, hero) {
  const chess = new Chess(fen);
  if (chess.turn() !== hero) return [];
  const out = [];
  for (const m of chess.moves({ verbose: true })) {
    const t = new Chess(fen);
    t.move({ from: m.from, to: m.to, promotion: m.promotion });
    if (t.isCheckmate()) out.push(m.from + m.to + (m.promotion ?? ''));
  }
  return out;
}

export function checkUcis(fen, hero) {
  const chess = new Chess(fen);
  if (chess.turn() !== hero) return [];
  const out = [];
  for (const m of chess.moves({ verbose: true })) {
    const t = new Chess(fen);
    const mv = t.move({ from: m.from, to: m.to, promotion: m.promotion });
    if (mv && t.isCheck()) out.push(mv.from + mv.to + (mv.promotion ?? ''));
  }
  return out;
}

function fenWithTurn(fen, turn) {
  const parts = fen.split(' ');
  parts[1] = turn;
  return new Chess(parts.join(' '));
}

/** Enemy pieces that can move to `square` (attack/capture). */
export function attackersOnSquare(chess, square, attackerColor) {
  const probe = fenWithTurn(chess.fen(), attackerColor);
  const out = [];
  for (const m of probe.moves({ verbose: true })) {
    if (m.to !== square) continue;
    const p = probe.get(m.from);
    if (!p) continue;
    out.push({ from: m.from, value: PIECE_VALUES[p.type] ?? 0 });
  }
  return out;
}

function defendedByOtherHero(chess, square, hero) {
  const probe = fenWithTurn(chess.fen(), hero);
  for (const m of probe.moves({ verbose: true })) {
    if (m.to !== square) continue;
    if (m.from === square) continue;
    const p = probe.get(m.from);
    if (p && p.color === hero) return true;
  }
  return false;
}

/** Non-king hero piece on square is in danger (save-puzzle semantics). */
export function heroPieceThreatened(chess, square, hero) {
  const piece = chess.get(square);
  if (!piece || piece.color !== hero || piece.type === 'k') return false;
  return heroPieceHanging(chess, square, hero);
}

/** True if enemy can capture on `square` and hero cannot recapture with equal-or-better material. */
export function heroPieceHanging(chess, square, hero) {
  const piece = chess.get(square);
  if (!piece || piece.color !== hero || piece.type === 'k') return false;
  const enemy = hero === 'w' ? 'b' : 'w';
  const att = attackersOnSquare(chess, square, enemy);
  if (!att.length) return false;
  const beforeHero = materialSide(chess, hero);
  const enemyProbe = fenWithTurn(chess.fen(), enemy);
  for (const a of att) {
    const cap = enemyProbe
      .moves({ verbose: true })
      .find((m) => m.from === a.from && m.to === square);
    if (!cap) continue;
    const afterCap = new Chess(enemyProbe.fen());
    afterCap.move({ from: cap.from, to: cap.to, promotion: cap.promotion });
    const recaps = attackersOnSquare(afterCap, square, hero);
    if (!recaps.length) return true;
    let canRecapture = false;
    const heroProbe = fenWithTurn(afterCap.fen(), hero);
    for (const r of recaps) {
      const recap = heroProbe
        .moves({ verbose: true })
        .find((m) => m.from === r.from && m.to === square);
      if (!recap) continue;
      const afterRecap = new Chess(heroProbe.fen());
      afterRecap.move({ from: recap.from, to: recap.to, promotion: recap.promotion });
      if (materialSide(afterRecap, hero) >= beforeHero) {
        canRecapture = true;
        break;
      }
    }
    if (!canRecapture) return true;
  }
  return false;
}

export function heroHasThreatenedPiece(chess, hero) {
  const b = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = b[r][f];
      if (!p || p.color !== hero || p.type === 'k') continue;
      const sq = `${'abcdefgh'[f]}${8 - r}`;
      if (heroPieceThreatened(chess, sq, hero)) return true;
    }
  }
  return false;
}

/** Hero non-king pieces must not be threatened. */
export function isHeroPositionSafe(chess, hero) {
  const b = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = b[r][f];
      if (!p || p.color !== hero || p.type === 'k') continue;
      const sq = `${'abcdefgh'[f]}${8 - r}`;
      if (heroPieceThreatened(chess, sq, hero)) return false;
    }
  }
  return true;
}

function saveOutcomeOk(chess, hero, startHeroMat, startEnemyMat) {
  const enemy = hero === 'w' ? 'b' : 'w';
  if (chess.turn() === hero && chess.isCheckmate()) return false;
  if (!isHeroPositionSafe(chess, hero)) return false;
  if (materialSide(chess, hero) < startHeroMat) return false;
  if (materialSide(chess, enemy) > startEnemyMat) return false;
  return true;
}

/** Squares where hero has a hanging non-king piece at the start of a save puzzle. */
export function threatenedHeroSquares(chess, hero) {
  const out = new Set();
  const b = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = b[r][f];
      if (!p || p.color !== hero || p.type === 'k') continue;
      const sq = `${'abcdefgh'[f]}${8 - r}`;
      if (heroPieceHanging(chess, sq, hero)) out.add(sq);
    }
  }
  return out;
}

export function isSaveCandidateMove(start, m, threatened, hero) {
  if (threatened.has(m.from)) return true;
  if (!m.captured) return false;
  const enemy = hero === 'w' ? 'b' : 'w';
  for (const sq of threatened) {
    for (const a of attackersOnSquare(start, sq, enemy)) {
      if (a.from === m.to) return true;
    }
  }
  return false;
}

function enemyHasPawns(chess, enemy) {
  const b = chess.board();
  for (const row of b) {
    for (const p of row) {
      if (p && p.color === enemy && p.type === 'p') return true;
    }
  }
  return false;
}

/** Enemy can gain material (promotion/capture) within `plies` half-moves. */
function enemyCanGainMaterial(chess, hero, startEnemyMat, plies) {
  const enemy = hero === 'w' ? 'b' : 'w';
  function search(c, left) {
    if (materialSide(c, enemy) > startEnemyMat) return true;
    if (left <= 0) return false;
    for (const m of c.moves({ verbose: true })) {
      const n = new Chess(c.fen());
      n.move({ from: m.from, to: m.to, promotion: m.promotion });
      if (search(n, left - 1)) return true;
    }
    return false;
  }
  return search(chess, plies);
}

function heroSquaresAttackedByEnemy(chess, hero) {
  const enemy = hero === 'w' ? 'b' : 'w';
  const attacked = new Set();
  const b = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = b[r][f];
      if (!p || p.color !== hero || p.type === 'k') continue;
      const sq = `${'abcdefgh'[f]}${8 - r}`;
      if (attackersOnSquare(chess, sq, enemy).length > 0) attacked.add(sq);
    }
  }
  return attacked;
}

/** Include quiet enemy moves that newly put a hero piece under attack or hanging. */
export function enemyReplyMustBeAnswered(c1, em, hero, promoPlies) {
  if (em.captured || em.san.includes('+') || em.san.includes('#')) return true;
  if (promoPlies > 0 && em.piece === 'p') return true;
  const c2 = new Chess(c1.fen());
  c2.move({ from: em.from, to: em.to, promotion: em.promotion });
  const beforeAtt = heroSquaresAttackedByEnemy(c1, hero);
  const afterAtt = heroSquaresAttackedByEnemy(c2, hero);
  for (const sq of afterAtt) {
    const p = c2.get(sq);
    if (!beforeAtt.has(sq)) {
      // Quiet line attacks often missing in chess.js until the rook repositions; bishops only.
      if (p && p.type === 'b') return true;
      continue;
    }
    if (heroPieceHanging(c2, sq, hero) && !heroPieceHanging(c1, sq, hero)) {
      if (p && (p.type === 'b' || p.type === 'r' || p.type === 'q')) return true;
    }
  }
  return false;
}

/**
 * Save move: threatened-piece move (or capture attacker), ∀ enemy R ∃ hero H with safe
 * outcome; if enemy still has pawns, also block promotion tricks within 4 half-moves.
 */
export function safeSaveMoveUcis(fen, hero) {
  const start = new Chess(fen);
  if (start.turn() !== hero) return [];
  const startHeroMat = materialSide(start, hero);
  const enemy = hero === 'w' ? 'b' : 'w';
  const startEnemyMat = materialSide(start, enemy);
  const threatened = threatenedHeroSquares(start, hero);
  const promoPlies = enemyHasPawns(start, enemy) ? 4 : 0;
  const out = [];
  for (const m of start.moves({ verbose: true })) {
    if (!isSaveCandidateMove(start, m, threatened, hero)) continue;
    const uci = m.from + m.to + (m.promotion ?? '');
    const c1 = new Chess(fen);
    const mv = c1.move({ from: m.from, to: m.to, promotion: m.promotion });
    if (!mv) continue;
    if (enemyCanGainMaterial(c1, hero, startEnemyMat, promoPlies)) continue;

    if (c1.turn() === hero) {
      if (c1.isCheckmate()) continue;
      if (saveOutcomeOk(c1, hero, startHeroMat, startEnemyMat)) out.push(uci);
      continue;
    }
    const enemyReplies1 = c1.moves({ verbose: true }).filter((em) =>
      enemyReplyMustBeAnswered(c1, em, hero, promoPlies),
    );
    if (enemyReplies1.length === 0) {
      if (saveOutcomeOk(c1, hero, startHeroMat, startEnemyMat)) out.push(uci);
      continue;
    }
    let moveOk = true;
    for (const em1 of enemyReplies1) {
      const c2 = new Chess(c1.fen());
      c2.move({ from: em1.from, to: em1.to, promotion: em1.promotion });
      if (c2.turn() === hero && c2.isCheckmate()) {
        moveOk = false;
        break;
      }
      const heroAnswers = c2.moves({ verbose: true });
      let foundH = false;
      for (const hm of heroAnswers) {
        const c3 = new Chess(c2.fen());
        c3.move({ from: hm.from, to: hm.to, promotion: hm.promotion });
        if (!saveOutcomeOk(c3, hero, startHeroMat, startEnemyMat)) continue;
        if (enemyCanGainMaterial(c3, hero, startEnemyMat, promoPlies)) continue;
        foundH = true;
        break;
      }
      if (!foundH) {
        moveOk = false;
        break;
      }
    }
    if (moveOk) out.push(uci);
  }
  return out;
}

const PIECE_KID = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

function attackerPieceName(chess, square, enemy) {
  const att = attackersOnSquare(chess, square, enemy);
  if (!att.length) return null;
  const probe = fenWithTurn(chess.fen(), enemy);
  const p = probe.get(att[0].from);
  return PIECE_KID[p?.type] ?? 'piece';
}

function victimSquareAfterEnemy(c2, hero, heroTo) {
  if (heroPieceHanging(c2, heroTo, hero)) return heroTo;
  const b = c2.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = b[r][f];
      if (!p || p.color !== hero || p.type === 'k') continue;
      const sq = `${'abcdefgh'[f]}${8 - r}`;
      if (heroPieceHanging(c2, sq, hero)) return sq;
    }
  }
  return heroTo;
}

/** Kid copy when a tactical try leaves a hero piece en prise (shared with app wrong-move). */
export function tacticalThreatMessage(chess, hero, movedTo) {
  return immediateSaveThreatMessage(chess, hero, movedTo);
}

function immediateSaveThreatMessage(chess, hero, movedTo) {
  const enemy = hero === 'w' ? 'b' : 'w';
  const onMoved = chess.get(movedTo);
  if (onMoved && onMoved.color === hero && onMoved.type !== 'k') {
    const att = attackerPieceName(chess, movedTo, enemy);
    if (att) {
      const victim = PIECE_KID[onMoved.type] ?? 'piece';
      return `The ${att} can still take your ${victim}!`;
    }
  }
  const b = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = b[r][f];
      if (!p || p.color !== hero || p.type === 'k') continue;
      const sq = `${'abcdefgh'[f]}${8 - r}`;
      if (!heroPieceHanging(chess, sq, hero)) continue;
      const att = attackerPieceName(chess, sq, enemy);
      if (!att) continue;
      const victim = PIECE_KID[p.type] ?? 'piece';
      return `The ${att} can still take your ${victim}!`;
    }
  }
  return null;
}

/** Kid copy when a save move fails the same 2-ply rules as safeSaveMoveUcis. */
export function saveRejectReason(fen, hero, uci) {
  if (safeSaveMoveUcis(fen, hero).includes(uci)) return null;
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
  const promotion = uci.length > 4 ? uci[4] : undefined;
  const start0 = new Chess(fen);
  const startHeroMat = materialSide(start0, hero);
  const enemy = hero === 'w' ? 'b' : 'w';
  const startEnemyMat = materialSide(start0, enemy);
  const promoPlies = enemyHasPawns(start0, enemy) ? 4 : 0;

  const c1 = new Chess(fen);
  const mv = c1.move({ from, to, promotion });
  if (!mv) return null;

  const imm = immediateSaveThreatMessage(c1, hero, to);
  if (imm) return imm;

  if (c1.turn() === hero) {
    if (!saveOutcomeOk(c1, hero, startHeroMat, startEnemyMat)) {
      return immediateSaveThreatMessage(c1, hero, to) ?? null;
    }
    if (enemyCanGainMaterial(c1, hero, startEnemyMat, promoPlies)) return null;
    return null;
  }

  const enemyReplies1 = c1.moves({ verbose: true }).filter((em) =>
    enemyReplyMustBeAnswered(c1, em, hero, promoPlies),
  );

  for (const em1 of enemyReplies1) {
    const c2 = new Chess(c1.fen());
    c2.move({ from: em1.from, to: em1.to, promotion: em1.promotion });
    if (c2.turn() === hero && c2.isCheckmate()) {
      continue;
    }
    let foundH = false;
    for (const hm of c2.moves({ verbose: true })) {
      const c3 = new Chess(c2.fen());
      c3.move({ from: hm.from, to: hm.to, promotion: hm.promotion });
      if (!saveOutcomeOk(c3, hero, startHeroMat, startEnemyMat)) continue;
      if (enemyCanGainMaterial(c3, hero, startEnemyMat, promoPlies)) continue;
      foundH = true;
      break;
    }
    if (foundH) continue;

    const attacker = PIECE_KID[em1.piece] ?? 'piece';
    const victimSq = victimSquareAfterEnemy(c2, hero, to);
    const victimP = c2.get(victimSq);
    const victim = PIECE_KID[victimP?.type] ?? 'piece';
    if (em1.captured) {
      return `The ${attacker} can still take your ${victim}!`;
    }
    return `The ${attacker} can still trap your ${victim}!`;
  }

  if (enemyCanGainMaterial(c1, hero, startEnemyMat, promoPlies)) return null;
  return null;
}

export function validateSaveSemantics(fen, hero, { maxAlts = 24 } = {}) {
  const chess = new Chess(fen);
  assertLegalStart(chess);
  if (chess.turn() !== hero) throw new Error('hero must be to move');
  if (!heroHasThreatenedPiece(chess, hero)) throw new Error('save: no threatened piece at start');
  const alts = safeSaveMoveUcis(fen, hero);
  if (alts.length === 0) throw new Error('save: no safe moves');
  if (alts.length > maxAlts) throw new Error(`save: too many safe moves (${alts.length})`);
  return alts;
}

/** Captures that reduce enemy material and don't leave hero mated. */
export function safeWinningCaptureUcis(fen, hero) {
  const chess = new Chess(fen);
  if (chess.turn() !== hero) return [];
  const enemy = hero === 'w' ? 'b' : 'w';
  const beforeEnemy = materialSide(chess, enemy);
  const out = [];
  for (const m of chess.moves({ verbose: true })) {
    if (!m.captured) continue;
    const t = new Chess(fen);
    const mv = t.move({ from: m.from, to: m.to, promotion: m.promotion });
    if (!mv) continue;
    if (materialSide(t, enemy) >= beforeEnemy) continue;
    const capVal = PIECE_VALUES[mv.captured] ?? 0;
    const mover = chess.get(m.from);
    const moverVal = mover ? (PIECE_VALUES[mover.type] ?? 0) : 0;
    const destThreat = heroPieceThreatened(t, mv.to, hero);
    if (destThreat && capVal < moverVal) continue;
    if (t.turn() === hero && t.isCheckmate()) continue;
    if (t.turn() !== hero && t.isCheckmate()) {
      out.push(mv.from + mv.to + (mv.promotion ?? ''));
      continue;
    }
    if (heroPieceThreatened(t, mv.to, hero)) continue;
    out.push(mv.from + mv.to + (mv.promotion ?? ''));
  }
  return out;
}

/** True if hero can force checkmate within `plies` hero moves (full moves = plies/2). */
export function canForceMateWithin(fen, hero, maxHeroMoves) {
  const chess = new Chess(fen);
  if (chess.turn() !== hero) return false;

  function search(c, heroMovesLeft, maximizing) {
    if (c.isCheckmate()) return !maximizing ? false : true;
    if (c.isStalemate() || heroMovesLeft === 0) return false;
    const side = c.turn();
    const moves = c.moves({ verbose: true });
    if (maximizing) {
      for (const m of moves) {
        const n = new Chess(c.fen());
        n.move({ from: m.from, to: m.to, promotion: m.promotion });
        if (n.isCheckmate()) return true;
        if (search(n, heroMovesLeft - 1, false)) return true;
      }
      return false;
    }
    let anyEscape = false;
    for (const m of moves) {
      const n = new Chess(c.fen());
      n.move({ from: m.from, to: m.to, promotion: m.promotion });
      if (search(n, heroMovesLeft, true)) anyEscape = true;
      else return false;
    }
    return anyEscape;
  }

  return search(chess, maxHeroMoves, true);
}

/** Mate in 2: no mate in 1; first hero move from line forces mate on every defense. */
export function verifyForcedMate2(fen, hero, solutionUcis) {
  if (mateInOneUcis(fen, hero).length > 0) return false;
  if (!solutionUcis.length) return false;
  const first = solutionUcis[0];
  const c1 = new Chess(fen);
  applyUci(c1, first);
  if (c1.turn() === hero) return false;
  for (const m of c1.moves({ verbose: true })) {
    const c2 = new Chess(c1.fen());
    c2.move({ from: m.from, to: m.to, promotion: m.promotion });
    if (mateInOneUcis(c2.fen(), hero).length === 0) return false;
  }
  return true;
}

export function heroMovesFromLine(fen, hero, moves) {
  const chess = new Chess(fen);
  const heroOnly = [];
  for (const uci of moves) {
    const side = chess.turn();
    if (side === hero) heroOnly.push(uci);
    applyUci(chess, uci);
  }
  return heroOnly;
}

/** Lichess: FEN before opponent setup; Moves[0] is setup. Returns play position. */
export function lichessRowToPlay(row) {
  const moves = row.moves.trim().split(/\s+/).filter(Boolean);
  if (moves.length < 2) return null;
  const chess = new Chess(row.fen);
  try {
    applyUci(chess, moves[0]);
  } catch {
    return null;
  }
  const hero = chess.turn();
  const playFen = chess.fen();
  const playMoves = moves.slice(1);
  return {
    lichessId: row.id,
    rating: row.rating,
    themes: row.themes,
    hero,
    fen: playFen,
    solution: playMoves,
    setupUci: moves[0],
    startFen: row.fen,
  };
}

export function parseCsvLine(line) {
  const parts = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQ = !inQ;
      continue;
    }
    if (ch === ',' && !inQ) {
      parts.push(cur);
      cur = '';
      continue;
    }
    cur += ch;
  }
  parts.push(cur);
  if (parts.length < 8) return null;
  return {
    id: parts[0],
    fen: parts[1],
    moves: parts[2],
    rating: parseInt(parts[3], 10),
    themes: parts[7] ?? '',
  };
}

export function themesMatch(themesStr, required) {
  const set = new Set(themesStr.split(/\s+/));
  return required.every((t) => set.has(t));
}

export function themesHasAny(themesStr, anyOf) {
  const set = new Set(themesStr.split(/\s+/));
  return anyOf.some((t) => set.has(t));
}

export function inferPreviewPiece(fen, hero, solutionUci) {
  const from = solutionUci.slice(0, 2);
  const chess = new Chess(fen);
  const p = chess.get(from);
  if (p && p.color === hero) return p.type;
  return 'q';
}