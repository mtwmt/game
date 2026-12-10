import { PieceType, PlayerColor } from '../chinese-chess-piece.interface';
import { ChineseChessService } from '../chinese-chess.service';
import { BASIC_MATE_PUZZLES } from './basic-mate-puzzles';
import { EndgamePuzzle } from './endgame.interface';
import { boardFromFen, fromIccs } from './endgame-utils';
import { ENDGAME_PUZZLES } from './endgame-puzzles';
import { FIRST, setupProblems, solve } from './mate-solver';
import { replayLine } from './replay-line';

const LEVELS: Record<number, string> = { 1: '入門', 2: '基礎', 3: '進階' };

const solvePuzzle = (puzzle: EndgamePuzzle, moves = puzzle.moves) => solve(puzzle.fen, FIRST[puzzle.first], moves);

/**
 * 終局型：走完每條最長防守後，紅方各子（含帥）的兵種與相對黑將的位置；左右鏡像算同一型。
 * 只擋得住「同一型換個位置或左右翻過來」的重複，殺法是不是同一型還要看報告裡的終局盤面。
 */
function finalShapes(puzzle: EndgamePuzzle): Set<string> {
  const longest = Math.max(...puzzle.lines.map((line) => line.split(' ').length));
  const finals = puzzle.lines.filter((line) => line.split(' ').length === longest);
  return new Set(
    finals.map((line) => {
      const board = boardFromFen(puzzle.fen, puzzle.id);
      for (const move of line.split(' ')) {
        const { from, to } = fromIccs(move);
        board[to.y][to.x] = board[from.y][from.x];
        board[from.y][from.x] = null;
      }
      const cells = board.flatMap((row, y) => row.map((piece, x) => ({ piece, x, y })));
      const king = cells.find((c) => c.piece?.color === PlayerColor.BLACK && c.piece.type === PieceType.KING)!;
      const shape = (mirror: number) =>
        cells
          .filter((c) => c.piece?.color === PlayerColor.RED)
          .map((c) => `${c.piece!.type}${mirror * (c.x - king.x)},${c.y - king.y}`)
          .sort()
          .join(' ');
      return [shape(1), shape(-1)].sort()[0];
    })
  );
}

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

  it('每題都有殺法名稱 pattern，source 是「本站自編・」加殺法名稱', () => {
    const problems = BASIC_MATE_PUZZLES.filter((p) => !p.pattern || p.source !== `本站自編・${p.pattern}`);
    expect(problems.map((p) => `${p.id} ${p.pattern} ${p.source}`)).toEqual([]);
  });

  it('同一個殺法名稱的題，終局型（紅方子力與相對黑將的位置，左右鏡像算同一型）不重複', () => {
    const shapes = new Map(BASIC_MATE_PUZZLES.map((p) => [p.id, finalShapes(p)]));
    const clashes: string[] = [];
    BASIC_MATE_PUZZLES.forEach((a, i) =>
      BASIC_MATE_PUZZLES.slice(i + 1)
        .filter((b) => a.pattern === b.pattern)
        .forEach((b) => {
          const same = [...shapes.get(a.id)!].filter((shape) => shapes.get(b.id)!.has(shape));
          if (same.length) clashes.push(`${a.id}、${b.id}（${a.pattern}）：${same.join('；')}`);
        })
    );
    expect(clashes).toEqual([]);
  });

  it('終局型的比對抓得到左右翻過來的同一型', () => {
    const base = BASIC_MATE_PUZZLES.find((p) => p.id === 'basic-1')!;
    // basic-1 左右翻：炮從 a6 改成 i6
    const mirrored = { ...base, fen: '4k4/9/4N4/8C/9/9/9/9/9/4K4', lines: ['i6e6'] };
    expect([...finalShapes(mirrored)]).toEqual([...finalShapes(base)]);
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

    it('剛好 N 步（沒有更快的殺法）、第一步正解唯一、答案樹和重算結果一致', () => {
      const solution = solvePuzzle(puzzle);
      expect(solution.shortest).toBe(puzzle.moves);
      expect(solution.firstMoves).toHaveLength(1);
      expect(puzzle.lines).toEqual(solution.lines);
    });

    it('用本站規則重播：每一步合法、輪流正確、最後將死或困斃對方', () => {
      const problems = puzzle.lines.map((line) => replayLine(service, puzzle, line)).filter(Boolean);
      expect(problems).toEqual([]);
    });
  });
});
