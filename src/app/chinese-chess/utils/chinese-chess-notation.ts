import { ChessPiece, PieceType, PlayerColor, Position } from '../chinese-chess-piece.interface';

type Board = readonly (readonly (ChessPiece | null)[])[];

/** 中文數字一到十：紅方記譜、多兵序數、棋盤橫線的念法都用它 */
export const CHINESE_NUMERALS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'] as const;

const BOARD_HEIGHT = 10;
const FILES = 9;

const PIECE_SYMBOLS: Record<PieceType, Record<PlayerColor, string>> = {
  [PieceType.KING]: { [PlayerColor.RED]: '帥', [PlayerColor.BLACK]: '將' },
  [PieceType.ADVISOR]: { [PlayerColor.RED]: '仕', [PlayerColor.BLACK]: '士' },
  [PieceType.ELEPHANT]: { [PlayerColor.RED]: '相', [PlayerColor.BLACK]: '象' },
  [PieceType.HORSE]: { [PlayerColor.RED]: '馬', [PlayerColor.BLACK]: '馬' },
  [PieceType.ROOK]: { [PlayerColor.RED]: '車', [PlayerColor.BLACK]: '車' },
  [PieceType.CANNON]: { [PlayerColor.RED]: '炮', [PlayerColor.BLACK]: '砲' },
  [PieceType.SOLDIER]: { [PlayerColor.RED]: '兵', [PlayerColor.BLACK]: '卒' },
};

/** 斜著走的棋子：「進／退」後面寫落點路數 */
const DIAGONAL_PIECES: ReadonlySet<PieceType> = new Set([PieceType.HORSE, PieceType.ELEPHANT, PieceType.ADVISOR]);

/**
 * 同一路有兩顆同兵種也不用分前後的棋子：
 * 仕相能進的一定在後、能退的一定在前，寫路數不會混淆；將帥只有一顆
 */
const UNORDERED_PIECES: ReadonlySet<PieceType> = new Set([PieceType.KING, PieceType.ADVISOR, PieceType.ELEPHANT]);

/** 同一路兩顆、三顆時的稱呼；四、五顆兵卒改用一到五，都從前方數起 */
const ORDER_WORDS: Readonly<Record<number, readonly string[]>> = {
  2: ['前', '後'],
  3: ['前', '中', '後'],
};

/** 棋子的中文字：紅方帥仕相馬車炮兵，黑方將士象馬車砲卒 */
export function pieceSymbol(piece: Pick<ChessPiece, 'type' | 'color'>): string {
  return PIECE_SYMBOLS[piece.type][piece.color];
}

/** 這一方看出去的路數：紅方由右往左一到九，黑方由右往左 1 到 9 */
function fileNumber(color: PlayerColor, x: number): number {
  return color === PlayerColor.RED ? FILES - x : x + 1;
}

/** 記譜數字：紅方用中文數字，黑方用阿拉伯數字（例如「炮二平五」「砲8平5」） */
function formatNumber(color: PlayerColor, n: number): string {
  return color === PlayerColor.RED ? CHINESE_NUMERALS[n - 1] : String(n);
}

/**
 * 同一路上有好幾顆同色同兵種時，這一顆的稱呼（前、中、後，或一到五）；只有一顆時回傳 null
 * 「前」是靠對方那一邊：紅方往上（y 小），黑方往下（y 大）
 */
function orderWord(board: Board, piece: ChessPiece, from: Position): string | null {
  if (UNORDERED_PIECES.has(piece.type)) return null;
  const rows: number[] = [];
  for (let y = 0; y < BOARD_HEIGHT; y++) {
    const other = board[y][from.x];
    if (other && other.type === piece.type && other.color === piece.color) rows.push(y);
  }
  if (rows.length < 2) return null;
  if (piece.color === PlayerColor.BLACK) rows.reverse();
  const words = ORDER_WORDS[rows.length] ?? CHINESE_NUMERALS;
  return words[rows.indexOf(from.y)];
}

function isForward(color: PlayerColor, dy: number): boolean {
  return color === PlayerColor.RED ? dy < 0 : dy > 0;
}

/** 動作：平幾路；直走的棋子進退幾步，斜走的棋子進退到哪一路 */
function moveAction(piece: ChessPiece, from: Position, to: Position): string {
  const { color } = piece;
  const dy = to.y - from.y;
  const toFile = fileNumber(color, to.x);
  if (dy === 0) return '平' + formatNumber(color, toFile);
  const direction = isForward(color, dy) ? '進' : '退';
  return direction + formatNumber(color, DIAGONAL_PIECES.has(piece.type) ? toFile : Math.abs(dy));
}

/**
 * 中式記譜，例如「炮二平五」「馬8進7」「前車平五」「後砲進2」
 * board 要用走這一步之前的盤面：同一路有幾顆、誰在前，都以走之前為準
 */
export function moveNotation(board: Board, from: Position, to: Position): string {
  const piece = board[from.y]?.[from.x];
  if (!piece) return '';
  const symbol = pieceSymbol(piece);
  const order = orderWord(board, piece, from);
  const head = order ? order + symbol : symbol + formatNumber(piece.color, fileNumber(piece.color, from.x));
  return head + moveAction(piece, from, to);
}
