// 得子題解題器：出題腳本（scripts/endgame/mine-tactics.mjs）與測試用，畫面不引用
//
// 得子的定義（寫進規則說明的版本見 docs/ui-review/r-1210/reports/tac-data.md 的 A2）：
//   玩家先走，N 步內，不論對方怎麼應，走完最後一步之後（讓對方先做吃子延伸、直到雙方都沒有好的吃子），
//   玩家的子力淨增加至少 MIN_GAIN 分；而且 N 步內沒有殺法、得子後對方沒有 1 到 2 步殺。
// 走法、將軍、王見王全部沿用本站的規則程式，和玩家在畫面上點得到的棋一致。
import { ChessPiece, PieceType, PlayerColor, Position } from '../chinese-chess-piece.interface';
import { PieceMovesManager } from '../utils/chinese-chess-piece-moves';
import { ChessValidation } from '../utils/chinese-chess-validation';
import { fromIccs, toIccs } from './endgame-utils';
import { boardToFen } from './ccpd-parser';

type Board = (ChessPiece | null)[][];
interface Move {
  piece: ChessPiece;
  to: Position;
}

/** 子力分值：車 9、炮 5、馬 4、士 2、象 2、兵 1（過河 2）；將帥不計（被將死就是輸贏，不算分） */
export const PIECE_VALUE: Readonly<Record<PieceType, number>> = {
  [PieceType.ROOK]: 9,
  [PieceType.CANNON]: 5,
  [PieceType.HORSE]: 4,
  [PieceType.ADVISOR]: 2,
  [PieceType.ELEPHANT]: 2,
  [PieceType.SOLDIER]: 1,
  [PieceType.KING]: 0,
};

/** 兵卒過河後值 2 */
const CROSSED_SOLDIER = 2;

/** 達標：淨賺至少幾分（約一匹馬或一門炮） */
export const MIN_GAIN = 3;

/**
 * 吃子延伸的 alpha 視窗下緣放在「剛好達標」的下面半分：分值都是整數，
 * 結算比 base + minGain - 0.5 大就等於淨賺 ≥ minGain，視窗以下的值只要知道方向，不必算準
 */
const JUST_BELOW_GAIN = 0.5;

/** 吃子延伸最多走幾手（防止極端局面無限延伸） */
const QUIESCENCE_PLIES = 8;

/** 被將死或困斃的分數（比任何子力都大） */
const MATED = 1000;

export function pieceValue(piece: ChessPiece): number {
  if (piece.type === PieceType.SOLDIER) {
    const crossed = piece.color === PlayerColor.RED ? piece.position.y <= 4 : piece.position.y >= 5;
    return crossed ? CROSSED_SOLDIER : PIECE_VALUE[PieceType.SOLDIER];
  }
  return PIECE_VALUE[piece.type];
}

export const opponentOf = (color: PlayerColor): PlayerColor =>
  color === PlayerColor.RED ? PlayerColor.BLACK : PlayerColor.RED;

export function legalMoves(board: Board, color: PlayerColor): Move[] {
  const pieces = board.flat().filter((p): p is ChessPiece => p?.color === color);
  return pieces.flatMap((piece) =>
    PieceMovesManager.getPieceMoves(piece, board)
      .filter((to) => ChessValidation.leavesOwnKingSafe(board, piece, to))
      .map((to) => ({ piece, to }))
  );
}

/** 原地走一步，執行 body 後還原 */
function withMove<T>(board: Board, { piece, to }: Move, body: () => T): T {
  const from = piece.position;
  const captured = board[to.y][to.x];
  board[to.y][to.x] = piece;
  board[from.y][from.x] = null;
  piece.position = to;
  try {
    return body();
  } finally {
    board[from.y][from.x] = piece;
    board[to.y][to.x] = captured;
    piece.position = from;
  }
}

/** player 方子力減對方子力 */
export function material(board: Board, player: PlayerColor): number {
  let total = 0;
  for (const p of board.flat()) {
    if (p) total += p.color === player ? pieceValue(p) : -pieceValue(p);
  }
  return total;
}

/**
 * 吃子延伸：輪到 side 走，雙方只走吃子（被將軍時要走解將的任何著法），
 * 任何一方都可以「不吃」收手。回傳 player 方的子力差（含被將死的 ±MATED）
 * alpha／beta 是 player 方分數的視窗：結果落在視窗外時只保證方向正確（用來快速判斷「夠不夠」）
 */
export function settledMaterial(
  board: Board,
  side: PlayerColor,
  player: PlayerColor,
  plies = QUIESCENCE_PLIES,
  alpha = -Infinity,
  beta = Infinity
): number {
  const maximizing = side === player;
  // 無棋可走（將死或困斃）就是輸：要放在「收手」剪枝之前，沒被將軍的困斃也一樣
  if (!hasMove(board, side)) return maximizing ? -MATED : MATED;
  const inCheck = ChessValidation.isInCheck(board, side);
  const stand = material(board, player);
  let best = stand;
  if (!inCheck) {
    if (plies === 0) return stand;
    if (maximizing) {
      if (stand >= beta) return stand;
      alpha = Math.max(alpha, stand);
    } else {
      if (stand <= alpha) return stand;
      beta = Math.min(beta, stand);
    }
  } else {
    best = maximizing ? -Infinity : Infinity;
  }

  // 被將軍：全部合法著法都要看；沒被將軍：只看吃子，價值高的先試
  const pieces = board.flat().filter((p): p is ChessPiece => p?.color === side);
  const candidates: { piece: ChessPiece; to: Position; victim: number }[] = [];
  for (const piece of pieces) {
    for (const to of PieceMovesManager.getPieceMoves(piece, board)) {
      const target = board[to.y][to.x];
      if (!inCheck && !target) continue;
      candidates.push({ piece, to, victim: target ? pieceValue(target) : 0 });
    }
  }
  candidates.sort((a, b) => b.victim - a.victim);

  for (const { piece, to } of candidates) {
    if (!ChessValidation.leavesOwnKingSafe(board, piece, to)) continue;
    const value = withMove(board, { piece, to }, () => settledMaterial(board, opponentOf(side), player, plies - 1, alpha, beta));
    if (maximizing) {
      best = Math.max(best, value);
      alpha = Math.max(alpha, best);
    } else {
      best = Math.min(best, value);
      beta = Math.min(beta, best);
    }
    if (alpha >= beta) break;
  }
  return best;
}

/** 這一方還有沒有任何合法著法（沒有就是被將死或困斃） */
function hasMove(board: Board, color: PlayerColor): boolean {
  return ChessValidation.hasLegalMove(board, color);
}

/** 答案樹格式：all＝對方所有合法應著都列；forcing＝只收玩家每步都是吃子或將軍的變化；stubborn＝每個對方節點只存一個最頑強的應著 */
export type TreeFormat = 'all' | 'forcing' | 'stubborn';

function givesCheck(board: Board, move: Move, player: PlayerColor): boolean {
  return withMove(board, move, () => ChessValidation.isInCheck(board, opponentOf(player)));
}

export interface TacticOptions {
  /** 達標分數，預設 MIN_GAIN */
  minGain?: number;
  /** 兩個節點太多時停止展開（保護用）：答案樹最多幾條 */
  maxLines?: number;
}

/** 玩家在 left 手內、不論對方怎麼應，能不能淨賺 minGain；回傳完整答案樹（沒有就是空陣列） */
export function tacticLines(
  board: Board,
  player: PlayerColor,
  left: number,
  base: number,
  minGain: number,
  played: string[] = [],
  format: TreeFormat = 'all'
): string[] {
  const result: string[] = [];
  for (const move of legalMoves(board, player)) {
    const capture = board[move.to.y][move.to.x];
    // 只收強制變化：前面的步數每一步都要是吃子或將軍
    if (format === 'forcing' && left > 1 && !capture && !givesCheck(board, move, player)) continue;
    const path = [...played, toIccs(move.piece.position, move.to)];
    withMove(board, move, () => {
      const enemy = opponentOf(player);
      // 終點只有兩種：吃子，或走完對方無棋可走（將死、困斃）；安靜的將軍、威脅不算終點
      const ends = capture || !hasMove(board, enemy);
      if (!ends && left === 1) return;
      if (ends && settledMaterial(board, enemy, player, QUIESCENCE_PLIES, base + minGain - JUST_BELOW_GAIN, Infinity) - base >= minGain) {
        result.push(path.join(' '));
        return;
      }
      if (left === 1) return;
      if (!hasMove(board, enemy)) return; // 走到這裡才無棋可走，表示上面的結算沒達標，不可能；保險用
      // 先試吃子的應著：最容易破解
      const replies = legalMoves(board, enemy).sort(
        (a, b) => Number(!!board[b.to.y][b.to.x]) - Number(!!board[a.to.y][a.to.x])
      );
      const branches: string[][] = [];
      for (const reply of replies) {
        const replyMove = toIccs(reply.piece.position, reply.to); // 要在走這一步之前轉成 ICCS
        const sub = withMove(board, reply, () =>
          tacticLines(board, player, left - 1, base, minGain, [...path, replyMove], format)
        );
        if (!sub.length) return; // 這個應著破解了，這一步不算正解
        branches.push(sub);
      }
      // 只存畫面會走的那個應著：最頑強（讓玩家選擇最少）的一個；完整性由這裡的窮舉保證
      if (format === 'stubborn') branches.sort((a, b) => a.length - b.length).splice(1);
      result.push(...branches.flat());
    });
  }
  return result;
}

export interface TacticSolution {
  /** 起始的子力差（player 方減對方） */
  base: number;
  /** left 手內的完整答案樹（已排序） */
  lines: string[];
  /** 第一手的正解 */
  firstMoves: string[];
}

/** 解題：player 先走，left 手內淨賺 minGain 以上 */
export function solveTactic(board: Board, player: PlayerColor, left: number, minGain = MIN_GAIN, format: TreeFormat = 'all'): TacticSolution {
  const base = material(board, player);
  const lines = tacticLines(board, player, left, base, minGain, [], format).sort();
  return { base, lines, firstMoves: [...new Set(lines.map((line) => line.split(' ')[0]))] };
}

/** 一條解法走完之後的局面與淨賺的分數（出題與測試用） */
export function playLine(board: Board, player: PlayerColor, line: string, base: number): { board: Board; gain: number } {
  const moves = line.split(' ');
  const copy: Board = board.map((row) => row.map((p) => (p ? { ...p, position: { ...p.position } } : null)));
  let side = player;
  for (const iccs of moves) {
    const { from, to } = fromIccs(iccs);
    const piece = copy[from.y][from.x]!;
    copy[to.y][to.x] = piece;
    copy[from.y][from.x] = null;
    piece.position = to;
    side = opponentOf(side);
  }
  return { board: copy, gain: settledMaterial(copy, side, player) - base };
}

export const fenOf = (board: Board): string => boardToFen(board);
