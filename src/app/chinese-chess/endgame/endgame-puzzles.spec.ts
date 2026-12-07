import { PlayerColor } from '../chinese-chess-piece.interface';
import { ChineseChessService, initialState } from '../chinese-chess.service';
import { EndgamePuzzle } from './endgame.interface';
import { ENDGAME_PUZZLES } from './endgame-puzzles';
import { boardFromFen, fromIccs, toIccs } from './endgame-utils';

const TOTAL_PUZZLES = 75;
const TOTAL_LINES = 4232;
/** 過關只算將死或困斃，不算吃王、王見王這類不該出現在解法裡的結局 */
const WINNING_REASONS = ['將死對方', '對方無棋可走'];

const FIRST: Record<EndgamePuzzle['first'], PlayerColor> = { red: PlayerColor.RED, black: PlayerColor.BLACK };

function opposite(color: PlayerColor): PlayerColor {
  return color === PlayerColor.RED ? PlayerColor.BLACK : PlayerColor.RED;
}

/**
 * 用本站的規則把一條解法從頭走一遍，回傳第一個問題（沒有問題回傳 null）
 * 落點用 service.getPossibleMoves 判斷，和玩家在畫面上點得到的棋一致
 */
function replayLine(service: ChineseChessService, puzzle: EndgamePuzzle, line: string): string | null {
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

describe('殘局題庫：用本站規則重播全部解法', () => {
  const service = new ChineseChessService();

  it(`共 ${TOTAL_PUZZLES} 題、${TOTAL_LINES} 條解法，id 不重複`, () => {
    expect(ENDGAME_PUZZLES).toHaveLength(TOTAL_PUZZLES);
    expect(ENDGAME_PUZZLES.reduce((sum, p) => sum + p.lines.length, 0)).toBe(TOTAL_LINES);
    expect(new Set(ENDGAME_PUZZLES.map((p) => p.id)).size).toBe(TOTAL_PUZZLES);
  });

  it('重播抓得出錯的解法：不合法、輪錯邊、走完沒將死', () => {
    // 第 1 題：黑先一步殺，正解 f0g2（黑馬）
    const puzzle = ENDGAME_PUZZLES[0];
    expect(replayLine(service, puzzle, 'f0g2')).toBeNull();
    expect(replayLine(service, puzzle, 'f0f1')).toContain('不是合法棋');
    expect(replayLine(service, puzzle, 'd2d3')).toContain('輪到 black');
    expect(replayLine(service, puzzle, 'f0h1')).toContain('對方還有棋可走');
    expect(replayLine(service, puzzle, 'f0g2 d2d3')).toContain('偶數');
  });

  it.each(ENDGAME_PUZZLES.map((puzzle, index) => [index + 1, puzzle.id, puzzle] as const))(
    '第 %i 題 %s：每一步合法、輪流正確、最後將死或困斃對方',
    (_number, _id, puzzle) => {
      const problems = puzzle.lines
        .map((line) => ({ line, problem: replayLine(service, puzzle, line) }))
        .filter((r) => r.problem !== null);
      expect(problems).toEqual([]);
    }
  );
});
