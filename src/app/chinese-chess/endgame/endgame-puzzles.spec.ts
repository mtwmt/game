import { ChineseChessService } from '../chinese-chess.service';
import { ENDGAME_PUZZLES } from './endgame-puzzles';
import { replayLine } from './replay-line';

const TOTAL_PUZZLES = 75;
const TOTAL_LINES = 4232;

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
