// 測試輔助：用本站規則重播一條解法（endgame-puzzles.spec.ts、basic-mate-puzzles.spec.ts 共用）
import { ChineseChessService, initialState } from '../chinese-chess.service';
import { EndgamePuzzle } from './endgame.interface';
import { boardFromFen, fromIccs, toIccs } from './endgame-utils';
import { FIRST, opposite } from './mate-solver';

/** 過關只算將死或困斃，不算吃王、王見王這類不該出現在解法裡的結局 */
const WINNING_REASONS = ['將死對方', '對方無棋可走'];

/**
 * 用本站的規則把一條解法從頭走一遍，回傳第一個問題（沒有問題回傳 null）
 * 落點用 service.getPossibleMoves 判斷，和玩家在畫面上點得到的棋一致
 */
export function replayLine(service: ChineseChessService, puzzle: EndgamePuzzle, line: string): string | null {
  const moves = line.split(' ');
  if (moves.length % 2 === 0) return `步數是偶數（${moves.length}），最後一步不是玩家走的`;
  if (moves.length > puzzle.moves * 2 - 1) return `超過限制手數（${moves.length} 步）`;

  const board = boardFromFen(puzzle.fen, puzzle.id);
  let toMove = FIRST[puzzle.first];
  for (const [i, move] of moves.entries()) {
    const { from, to } = fromIccs(move);
    const piece = board[from.y]?.[from.x];
    if (!piece) return `第 ${i + 1} 步 ${move}：起點沒有棋子`;
    if (piece.color !== toMove) return `第 ${i + 1} 步 ${move}：輪到 ${toMove}，卻走了 ${piece.color} 的棋`;
    const legal = service.getPossibleMoves(piece, board).map((target) => toIccs(from, target));
    if (!legal.includes(move)) return `第 ${i + 1} 步 ${move}：不是合法棋（合法的有 ${legal.join(' ')}）`;

    const result = service.makeMove({ ...initialState, board, currentPlayer: toMove }, from, to);
    if (!result.success) return `第 ${i + 1} 步 ${move}：走子失敗`;
    const last = i === moves.length - 1;
    if (!last && result.status.gameOver) return `第 ${i + 1} 步 ${move}：還沒走完就結束了（${result.status.winReason}）`;
    if (last) {
      const { gameOver, winner, winReason } = result.status;
      if (!gameOver) return `最後一步 ${move} 之後對方還有棋可走`;
      if (winner !== FIRST[puzzle.first]) return `最後一步 ${move} 之後贏的是 ${winner}`;
      if (!WINNING_REASONS.includes(winReason ?? '')) return `最後一步 ${move} 的結局是「${winReason}」，不是將死或困斃`;
    }
    toMove = opposite(toMove);
  }
  return null;
}
