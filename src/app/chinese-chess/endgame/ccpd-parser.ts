// CCPD（Chinese Chess Practical Dataset，CC BY 4.0）棋譜解析器：出得子題的腳本與測試用，畫面不引用
//
// PGN 內文是中文記譜（紅方中文數字，黑方全形數字，另有前／中／後與同一路多兵）。
// 解析的做法：每一手先列出該方全部合法著法，用本站的 moveNotation 轉成記譜字串，
// 和 PGN 的字串（正規化後）比對；沒有剛好一個吻合就停下來、記下原因，不猜。
import { ChessPiece, PlayerColor } from '../chinese-chess-piece.interface';
import { PieceMovesManager } from '../utils/chinese-chess-piece-moves';
import { ChessValidation } from '../utils/chinese-chess-validation';
import { moveNotation, pieceSymbol } from '../utils/chinese-chess-notation';
import { boardFromFen, fromIccs, toIccs } from './endgame-utils';

type Board = (ChessPiece | null)[][];

/** 標準開局（沒有 [FEN] 的棋譜用它） */
export const START_FEN = 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR';

export interface ParsedGame {
  fen: string;
  /** 開局先走方 */
  first: PlayerColor;
  /** 成功解析的著法（ICCS），依序 */
  moves: string[];
  /** 比 PGN 少解析出來時的原因；完整解析是 null */
  error: string | null;
  /** PGN 內文總共有幾手 */
  totalPlies: number;
}

const FULLWIDTH_DIGITS = '０１２３４５６７８９';
const CHINESE_DIGITS = '一二三四五六七八九';

/** 同一個字的各種寫法收成一種 */
const CHAR_ALIASES: Readonly<Record<string, string>> = {
  车: '車', 马: '馬', 砲: '炮', 卒: '兵', 仕: '士', 相: '象', 帥: '將', 将: '將', 后: '後', 进: '進',
  退: '退', 平: '平', 兑: '兌',
};

/** 把記譜字串化成可以比對的形式：數字一律阿拉伯、兵種字統一 */
export function normalizeNotation(text: string): string {
  let out = '';
  for (const ch of text.replace(/\s+/g, '')) {
    const full = FULLWIDTH_DIGITS.indexOf(ch);
    const chinese = CHINESE_DIGITS.indexOf(ch);
    if (full >= 0) out += String(full);
    else if (chinese >= 0) out += String(chinese + 1);
    else out += CHAR_ALIASES[ch] ?? ch;
  }
  return out;
}

/** Big5 位元組轉文字 */
export function decodeBig5(bytes: Uint8Array): string {
  return new TextDecoder('big5').decode(bytes);
}

/** 取出 PGN 的 [FEN] 與內文的著法（不含結果、註解） */
export function splitPgn(text: string): { fen: string | null; moves: string[] } {
  const fen = /^\[FEN\s+"([^"]*)"\]/m.exec(text)?.[1] ?? null;
  const body = text
    .split(/\r?\n/)
    .filter((line) => !line.startsWith('['))
    .join(' ')
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/\([^)]*\)/g, ' ');
  const moves: string[] = [];
  for (const token of body.split(/\s+/)) {
    if (!token || /^\d+\.+$/.test(token) || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(token)) continue;
    moves.push(token.replace(/^\d+\./, ''));
  }
  return { fen, moves: moves.filter(Boolean) };
}

/** 該方全部合法著法 */
export function legalMovesOf(
  board: Board,
  color: PlayerColor,
  accept: (piece: ChessPiece) => boolean = () => true
): { piece: ChessPiece; to: { x: number; y: number } }[] {
  const pieces = board.flat().filter((p): p is ChessPiece => p?.color === color && accept(p));
  return pieces.flatMap((piece) =>
    PieceMovesManager.getPieceMoves(piece, board)
      .filter((to) => ChessValidation.leavesOwnKingSafe(board, piece, to))
      .map((to) => ({ piece, to }))
  );
}

/** 在盤上走一步（直接改動 board） */
export function applyMove(board: Board, from: { x: number; y: number }, to: { x: number; y: number }): void {
  const piece = board[from.y][from.x]!;
  board[to.y][to.x] = piece;
  board[from.y][from.x] = null;
  piece.position = { x: to.x, y: to.y };
}

/** 不寫前／後的記譜：兵種＋路數＋動作（把 moveNotation 開頭的前／中／後或序數換回路數） */
function plainNotation(board: Board, piece: ChessPiece, to: { x: number; y: number }): string {
  const raw = moveNotation(board, piece.position, to);
  const full = normalizeNotation(raw);
  if (!/^[前中後1-5]/.test(full)) return full;
  const symbol = normalizeNotation(raw.slice(1, 2));
  const file = piece.color === PlayerColor.RED ? 9 - piece.position.x : piece.position.x + 1;
  return symbol + file + full.slice(2);
}

/** 解析一份 PGN 文字；maxPlies 可以只走前幾手 */
export function parsePgn(text: string, maxPlies = Infinity): ParsedGame {
  const { fen: pgnFen, moves: tokens } = splitPgn(text);
  const placement = pgnFen ?? START_FEN;
  const sideField = pgnFen ? pgnFen.trim().split(/\s+/)[1] : 'w';
  const first = sideField === 'b' ? PlayerColor.BLACK : PlayerColor.RED;
  const board = boardFromFen(placement, 'ccpd');
  const result: ParsedGame = { fen: placement.trim().split(/\s+/)[0], first, moves: [], error: null, totalPlies: tokens.length };

  let toMove = first;
  for (const [i, token] of tokens.entries()) {
    if (i >= maxPlies) break;
    const wanted = normalizeNotation(token);
    // 記譜裡一定有棋子的字，只列出那一種棋子的著法（整盤合法著法太慢）
    const legal = legalMovesOf(board, toMove, (piece) => wanted.includes(normalizeNotation(pieceSymbol(piece))));
    let matches = legal.filter((m) => normalizeNotation(moveNotation(board, m.piece.position, m.to)) === wanted);
    // 有些棋譜同一路有兩顆同兵種卻不寫前／後（另一顆走不了）：照「兵種＋路數」比，仍要剛好一個合法著法吻合
    if (!matches.length) matches = legal.filter((m) => plainNotation(board, m.piece, m.to) === wanted);
    if (matches.length !== 1) {
      result.error = `第 ${i + 1} 手「${token}」${matches.length === 0 ? '找不到對應的合法著法' : '有多個吻合'}`;
      return result;
    }
    const { piece, to } = matches[0];
    result.moves.push(toIccs(piece.position, to));
    applyMove(board, piece.position, to);
    toMove = toMove === PlayerColor.RED ? PlayerColor.BLACK : PlayerColor.RED;
  }
  return result;
}

/** 走完 plies 手之後的局面：棋子擺法（FEN 第一段）與輪到誰 */
export function positionAfter(text: string, plies: number): { fen: string; toMove: 'red' | 'black'; error: string | null } {
  const game = parsePgn(text, plies);
  const board = boardFromFen(game.fen, 'ccpd');
  for (const move of game.moves) {
    const { from, to } = fromIccs(move);
    applyMove(board, from, to);
  }
  const error = game.error ?? (game.moves.length < plies ? `棋譜只有 ${game.moves.length} 手，不到 ${plies} 手` : null);
  const startsRed = game.first === PlayerColor.RED;
  const redToMove = startsRed === (game.moves.length % 2 === 0);
  return { fen: boardToFen(board), toMove: redToMove ? 'red' : 'black', error };
}

const FEN_LETTERS: Record<string, string> = {
  king: 'k', advisor: 'a', elephant: 'b', horse: 'n', rook: 'r', cannon: 'c', soldier: 'p',
};

/** 棋盤轉 FEN 第一段（大寫紅方） */
export function boardToFen(board: Board): string {
  return board
    .map((row) => {
      let out = '';
      let empty = 0;
      for (const p of row) {
        if (!p) {
          empty++;
          continue;
        }
        if (empty) out += empty;
        empty = 0;
        const letter = FEN_LETTERS[p.type];
        out += p.color === PlayerColor.RED ? letter.toUpperCase() : letter;
      }
      return out + (empty || '');
    })
    .join('/');
}
