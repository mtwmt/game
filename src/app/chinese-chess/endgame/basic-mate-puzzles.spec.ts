import { PlayerColor } from '../chinese-chess-piece.interface';
import { ChineseChessService } from '../chinese-chess.service';
import { BASIC_MATE_PUZZLES } from './basic-mate-puzzles';
import { EndgamePuzzle } from './endgame.interface';
import { ENDGAME_PUZZLES } from './endgame-puzzles';
import { FIRST, setupProblems, solve } from './mate-solver';
import { replayLine } from './replay-line';

const LEVELS: Record<number, string> = { 1: '入門', 2: '基礎', 3: '進階' };

const solvePuzzle = (puzzle: EndgamePuzzle, moves = puzzle.moves) => solve(puzzle.fen, FIRST[puzzle.first], moves);

describe('殺局解題器', () => {
  // 解題器不能只用自己算的題目驗自己：拿外部來源的答案樹對照。
  // 一、二步殺全比；三步殺挑兩題「同一個分支裡一步殺和兩步殺並列」的，確認較慢的必勝著法也要收
  const samples = ENDGAME_PUZZLES.filter(
    (p) => p.moves < 3 || ['ccpd-endgame-20-p30', 'ccpd-tactics-107-p12'].includes(p.id)
  );

  it(`重算現有題庫 ${samples.length} 題，答案樹完全相同`, () => {
    expect(samples).toHaveLength(35);
    for (const puzzle of samples) {
      expect([puzzle.id, solvePuzzle(puzzle).lines]).toEqual([puzzle.id, [...puzzle.lines].sort()]);
    }
  });

  it('抓得出不能出題的擺法', () => {
    expect(setupProblems('4k4/9/9/9/9/9/9/9/9/4K4', PlayerColor.RED)).toContain('將帥照面');
    expect(setupProblems('3k5/9/9/9/9/9/9/9/3R5/4K4', PlayerColor.RED)).toContain('後走方開局已被將軍');
    expect(setupProblems('3k5/9/9/9/9/9/9/9/3r5/4K4', PlayerColor.RED)).toEqual([]);
    expect(setupProblems('3k5/a8/9/9/9/9/9/9/9/4K4', PlayerColor.RED)).toContain('black advisor 不能在 a8');
  });
});

describe('少子殺局', () => {
  const service = new ChineseChessService();

  it('15 到 20 題，1、2、3 步殺都有，id 是 basic-<數字>、彼此與殺局都不重複', () => {
    expect(BASIC_MATE_PUZZLES.length).toBeGreaterThanOrEqual(15);
    expect(BASIC_MATE_PUZZLES.length).toBeLessThanOrEqual(20);
    expect(new Set(BASIC_MATE_PUZZLES.map((p) => p.moves))).toEqual(new Set([1, 2, 3]));
    expect(BASIC_MATE_PUZZLES.filter((p) => !/^basic-\d+$/.test(p.id))).toEqual([]);
    expect(new Set(BASIC_MATE_PUZZLES.map((p) => p.id)).size).toBe(BASIC_MATE_PUZZLES.length);
    const existing = new Set(ENDGAME_PUZZLES.map((p) => p.id));
    expect(BASIC_MATE_PUZZLES.filter((p) => existing.has(p.id))).toEqual([]);
  });

  describe.each(BASIC_MATE_PUZZLES.map((p) => [p.id, p.source, p] as const))('%s %s', (_id, _source, puzzle) => {
    it('3 到 7 顆子，擺法合理，開局沒被將軍、對方有棋可走', () => {
      const count = puzzle.fen.replace(/[^a-z]/gi, '').length;
      expect(count).toBeGreaterThanOrEqual(3);
      expect(count).toBeLessThanOrEqual(7);
      expect(setupProblems(puzzle.fen, FIRST[puzzle.first])).toEqual([]);
      expect(puzzle.level).toBe(LEVELS[puzzle.moves]);
      expect(puzzle.source).toMatch(/^本站自編・.+/);
    });

    it('剛好 N 步（沒有更快的殺法）、第一步正解最多 2 個、答案樹和重算結果一致', () => {
      const solution = solvePuzzle(puzzle);
      expect(solution.shortest).toBe(puzzle.moves);
      expect(solution.firstMoves.length).toBeLessThanOrEqual(2);
      expect(puzzle.lines).toEqual(solution.lines);
    });

    it('用本站規則重播：每一步合法、輪流正確、最後將死或困斃對方', () => {
      const problems = puzzle.lines.map((line) => replayLine(service, puzzle, line)).filter(Boolean);
      expect(problems).toEqual([]);
    });
  });
});
