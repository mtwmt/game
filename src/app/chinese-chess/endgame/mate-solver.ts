// 殺局窮舉解題器：只給出題腳本（scripts/endgame/solve-basic-mates.mjs）與測試用，畫面不引用
//
// 走法、將軍、王見王全部沿用本站的規則程式，和玩家在畫面上點得到的棋一致。
// 取勝＝走完後對方沒有任何合法棋可走（將死或困斃）。不判長將、長捉。
import { ChessPiece, PieceType, PlayerColor, Position } from '../chinese-chess-piece.interface';
import { PieceMovesManager } from '../utils/chinese-chess-piece-moves';
import { ChessValidation } from '../utils/chinese-chess-validation';
import type { EndgamePuzzle } from './endgame.interface';
import { boardFromFen, toIccs } from './endgame-utils';

type Board = (ChessPiece | null)[][];
interface Move {
  piece: ChessPiece;
  to: Position;
}

/** 題目的先走方對應到棋子顏色 */
export const FIRST: Record<EndgamePuzzle['first'], PlayerColor> = { red: PlayerColor.RED, black: PlayerColor.BLACK };

export const opposite = (color: PlayerColor): PlayerColor =>
  color === PlayerColor.RED ? PlayerColor.BLACK : PlayerColor.RED;

function legalMoves(board: Board, color: PlayerColor): Move[] {
  const pieces = board.flat().filter((p): p is ChessPiece => p?.color === color);
  return pieces.flatMap((piece) =>
    PieceMovesManager.getPieceMoves(piece, board)
      .filter((to) => ChessValidation.leavesOwnKingSafe(board, piece, to))
      .map((to) => ({ piece, to }))
  );
}

/** 原地走一步，執行 body 後把棋盤還原 */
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

function positionKey(board: Board): string {
  let key = '';
  board.forEach((row, y) =>
    row.forEach((p, x) => {
      if (p) key += `${p.color[0]}${p.type}${x}${y};`;
    })
  );
  return key;
}

class Search {
  private readonly memo = new Map<string, boolean>();

  constructor(
    private readonly board: Board,
    private readonly attacker: PlayerColor
  ) {}

  /** 攻方走 move 之後，能不能在總共 left 手內（含這一手）逼對方無棋可走 */
  private winsWith(move: Move, left: number): boolean {
    return withMove(this.board, move, () => {
      const replies = legalMoves(this.board, opposite(this.attacker));
      if (!replies.length) return true;
      if (left === 1) return false;
      return replies.every((reply) => withMove(this.board, reply, () => this.canWin(left - 1)));
    });
  }

  /** 輪到攻方，left 手內有沒有必勝 */
  canWin(left: number): boolean {
    const key = `${left}|${positionKey(this.board)}`;
    let result = this.memo.get(key);
    if (result === undefined) {
      result = legalMoves(this.board, this.attacker).some((move) => this.winsWith(move, left));
      this.memo.set(key, result);
    }
    return result;
  }

  /** 最少幾手必勝；limit 手內贏不了回傳 null */
  shortest(limit: number): number | null {
    for (let n = 1; n <= limit; n++) if (this.canWin(n)) return n;
    return null;
  }

  /**
   * 答案樹：攻方列出「剩餘手數內必勝」的全部著法（不只最快的），
   * 守方列出全部合法應著；對方一無棋可走，這條變化就結束
   */
  lines(left: number, played: string[] = []): string[] {
    const result: string[] = [];
    for (const move of legalMoves(this.board, this.attacker)) {
      if (!this.winsWith(move, left)) continue;
      const path = [...played, toIccs(move.piece.position, move.to)];
      withMove(this.board, move, () => {
        const replies = legalMoves(this.board, opposite(this.attacker));
        if (!replies.length) result.push(path.join(' '));
        for (const reply of replies) {
          const next = [...path, toIccs(reply.piece.position, reply.to)];
          withMove(this.board, reply, () => result.push(...this.lines(left - 1, next)));
        }
      });
    }
    return result;
  }
}

export interface Solution {
  /** 最少幾手取勝；maxMoves 手內贏不了是 null */
  shortest: number | null;
  /** maxMoves 手內的完整答案樹（已排序） */
  lines: string[];
  /** 第一手的正解 */
  firstMoves: string[];
}

export function solve(fen: string, first: PlayerColor, maxMoves: number): Solution {
  const search = new Search(boardFromFen(fen, 'solve'), first);
  const shortest = search.shortest(maxMoves);
  const lines = shortest === null ? [] : search.lines(maxMoves).sort();
  return { shortest, lines, firstMoves: [...new Set(lines.map((line) => line.split(' ')[0]))] };
}

/** 各兵種上限 */
const MAX_COUNT: Record<PieceType, number> = {
  [PieceType.KING]: 1,
  [PieceType.ADVISOR]: 2,
  [PieceType.ELEPHANT]: 2,
  [PieceType.HORSE]: 2,
  [PieceType.ROOK]: 2,
  [PieceType.CANNON]: 2,
  [PieceType.SOLDIER]: 5,
};

/** 這顆棋能不能出現在這一點（以紅方視角：y=9 是自己底線） */
function isPlaceable(type: PieceType, x: number, y: number): boolean {
  const inPalace = x >= 3 && x <= 5 && y >= 7;
  switch (type) {
    case PieceType.KING:
      return inPalace;
    case PieceType.ADVISOR:
      return inPalace && (x + y) % 2 === 0;
    case PieceType.ELEPHANT:
      return y >= 5 && x % 2 === 0 && (y === 7 ? x % 4 === 0 : (y === 9 || y === 5) && x % 4 === 2);
    case PieceType.SOLDIER:
      // 過河前只可能在原本的五路上
      return y <= 4 || (y <= 6 && x % 2 === 0);
    default:
      return true;
  }
}

/** 擺法本身的問題（實戰不可能出現的位置與數量、開局狀態），沒有問題回傳空陣列 */
export function setupProblems(fen: string, first: PlayerColor): string[] {
  const board = boardFromFen(fen, 'check');
  const pieces = board.flat().filter((p): p is ChessPiece => p !== null);
  const problems: string[] = [];

  for (const color of [PlayerColor.RED, PlayerColor.BLACK]) {
    for (const type of Object.values(PieceType)) {
      const count = pieces.filter((p) => p.color === color && p.type === type).length;
      if (count > MAX_COUNT[type]) problems.push(`${color} ${type} 有 ${count} 顆`);
      if (type === PieceType.KING && count !== 1) problems.push(`${color} 沒有將帥`);
    }
  }
  for (const { type, color, position } of pieces) {
    const y = color === PlayerColor.RED ? position.y : 9 - position.y;
    if (!isPlaceable(type, position.x, y)) problems.push(`${color} ${type} 不能在 ${toIccs(position, position).slice(0, 2)}`);
  }

  if (ChessValidation.wouldKingsFaceEachOther(board)) problems.push('將帥照面');
  if (ChessValidation.isInCheck(board, first)) problems.push('先走方開局被將軍');
  if (ChessValidation.isInCheck(board, opposite(first))) problems.push('後走方開局已被將軍');
  if (!ChessValidation.hasLegalMove(board, opposite(first))) problems.push('後走方開局就無棋可走');
  return problems;
}
