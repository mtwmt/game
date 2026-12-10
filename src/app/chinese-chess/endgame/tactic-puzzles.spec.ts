import { ChessPiece, PieceType, PlayerColor } from '../chinese-chess-piece.interface';
import { ChineseChessService, initialState } from '../chinese-chess.service';
import { boardFromFen, fromIccs, TACTIC_GAINS, toIccs } from './endgame-utils';
import { ENDGAME_PUZZLES } from './endgame-puzzles';
import { FIRST, opposite, setupProblems, solve } from './mate-solver';
import { ChessValidation } from '../utils/chinese-chess-validation';
import { boardToFen } from './ccpd-parser';
import { MIN_GAIN, PIECE_VALUE, pieceValue, playLine, settledMaterial, solveTactic } from './tactic-solver';
import { TACTIC_PUZZLES } from './tactic-puzzles';

const PIECE_NAME: Record<PieceType, string> = {
  [PieceType.ROOK]: '車',
  [PieceType.CANNON]: '炮',
  [PieceType.HORSE]: '馬',
  [PieceType.ADVISOR]: '士',
  [PieceType.ELEPHANT]: '象',
  [PieceType.SOLDIER]: '兵',
  [PieceType.KING]: '將',
};

describe('得子解題器：定義', () => {
  const red = PlayerColor.RED;

  it('沒人保護的馬：車吃掉淨賺 4 分，達標', () => {
    const board = boardFromFen('3k5/9/9/9/R3n4/9/9/9/9/4K4', 'a');
    const solution = solveTactic(board, red, 1);
    expect(solution.lines).toEqual(['a5e5']);
    expect(solution.base).toBe(5);
  });

  it('有車保護的馬：吃了被吃回來，換不到 3 分，不收', () => {
    const board = boardFromFen('3kr4/9/9/9/R3n4/9/9/9/9/4K4', 'a');
    expect(solveTactic(board, red, 1).lines).toEqual([]);
  });

  it('吃子延伸：被將軍時要解將，不能「收手」', () => {
    // 紅車在底線將軍，黑方沒有吃子也要先解將；沒有解法等於被將死
    const board = boardFromFen('3k5/9/9/9/9/9/9/9/9/R3K4', 'a');
    expect(settledMaterial(board, PlayerColor.BLACK, red)).toBeLessThan(1000);
  });

  it('困斃（沒被將軍、無棋可走）在吃子延伸裡算輸，不是回一般子力', () => {
    const board = boardFromFen('9/1R7/4k4/9/4N4/9/9/5K3/4R4/9', 'a');
    expect(ChessValidation.isInCheck(board, PlayerColor.BLACK)).toBe(false);
    expect(settledMaterial(board, PlayerColor.BLACK, red)).toBe(1000);
    expect(settledMaterial(board, PlayerColor.BLACK, PlayerColor.BLACK)).toBe(-1000);
  });

  it('一步不吃子的困斃著法會收進答案樹', () => {
    const board = boardFromFen('9/R8/4k4/9/4N4/9/9/5K3/4R4/9', 'a');
    expect(solveTactic(board, red, 1).lines).toContain('a8b8');
  });

  it('分值：過河兵 2、未過河兵 1、車 9', () => {
    const board = boardFromFen('3k5/9/9/9/P8/9/P8/9/R8/4K4', 'a');
    const values = board.flat().filter((p): p is ChessPiece => !!p && p.color === red).map(pieceValue).sort();
    expect(values).toEqual([0, 1, 2, 9]);
  });
});

describe('得子題庫', () => {
  const service = new ChineseChessService();
  const existingSources = new Set(ENDGAME_PUZZLES.map((p) => p.source));

  it('24 到 30 題，id 與局面都不重複，來源不和現有 75 題重複', () => {
    expect(TACTIC_PUZZLES.length).toBeGreaterThanOrEqual(24);
    expect(TACTIC_PUZZLES.length).toBeLessThanOrEqual(30);
    expect(new Set(TACTIC_PUZZLES.map((p) => p.id)).size).toBe(TACTIC_PUZZLES.length);
    expect(new Set(TACTIC_PUZZLES.map((p) => `${p.fen}|${p.first}`)).size).toBe(TACTIC_PUZZLES.length);
    for (const puzzle of TACTIC_PUZZLES) expect(existingSources.has(puzzle.source)).toBe(false);
  });

  it('分布：1 步約 8 題（純白吃最多 3 題）、2 步 16 到 22 題；車馬炮、紅黑、中局殘局都有', () => {
    const one = TACTIC_PUZZLES.filter((p) => p.moves === 1);
    const two = TACTIC_PUZZLES.filter((p) => p.moves === 2);
    expect(one.length + two.length).toBe(TACTIC_PUZZLES.length);
    expect(one.length).toBeGreaterThanOrEqual(6);
    expect(two.length).toBeGreaterThanOrEqual(16);
    expect(two.length).toBeLessThanOrEqual(22);
    const pure = one.filter((p) => {
      const first = fromIccs(p.lines[0].split(' ')[0]).to;
      const victim = boardFromFen(p.fen, 'x')[first.y][first.x]!;
      return playLine(boardFromFen(p.fen, 'x'), FIRST[p.first], p.lines[0], solveTactic(boardFromFen(p.fen, 'x'), FIRST[p.first], 1).base).gain === pieceValue(victim);
    });
    expect(pure.length).toBeLessThanOrEqual(3);
    for (const gain of TACTIC_GAINS) expect(TACTIC_PUZZLES.some((p) => p.gain === gain)).toBe(true);
    expect(TACTIC_PUZZLES.some((p) => p.first === 'red')).toBe(true);
    expect(TACTIC_PUZZLES.some((p) => p.first === 'black')).toBe(true);
    const pieces = (fen: string) => fen.replace(/[^a-z]/gi, '').length;
    expect(TACTIC_PUZZLES.some((p) => pieces(p.fen) <= 20)).toBe(true);
    expect(TACTIC_PUZZLES.some((p) => pieces(p.fen) > 20)).toBe(true);
  });

  describe.each(TACTIC_PUZZLES.map((p) => [p.id, p] as const))('%s', (_id, puzzle) => {
    const player = FIRST[puzzle.first];

    it('擺法合理、先走方沒被將軍、N 步內沒有殺法', () => {
      expect(setupProblems(puzzle.fen, player)).toEqual([]);
      expect(solve(puzzle.fen, player, puzzle.moves).shortest).toBeNull();
    });

    it('重新窮舉一次，答案樹和題庫一字不差；少一步就得不到子', () => {
      const solution = solveTactic(boardFromFen(puzzle.fen, 's'), player, puzzle.moves);
      expect(solution.lines).toEqual([...puzzle.lines].sort());
      if (puzzle.moves === 2) expect(solveTactic(boardFromFen(puzzle.fen, 's'), player, 1).lines).toEqual([]);
      expect(solution.firstMoves.length).toBeLessThanOrEqual(2);
    });

    it('每條解法用本站規則重播都合法，以吃子或讓對方無棋可走結尾，淨賺不少於 3 分，之後對方沒有 2 步內的殺', () => {
      const base = solveTactic(boardFromFen(puzzle.fen, 's'), player, puzzle.moves).base;
      let worst = Infinity;
      const checkedEnds = new Set<string>(); // 不同的解法常走到同一個局面，殺局檢查只做一次
      for (const line of puzzle.lines) {
        const moves = line.split(' ');
        expect(moves.length % 2).toBe(1);
        expect(moves.length).toBeLessThanOrEqual(puzzle.moves * 2 - 1);
        const board = boardFromFen(puzzle.fen, 'r');
        let toMove = player;
        moves.forEach((move, i) => {
          const { from, to } = fromIccs(move);
          const piece = board[from.y][from.x];
          expect([line, move, !!piece && piece.color === toMove]).toEqual([line, move, true]);
          const legal = service.getPossibleMoves(piece!, board).map((t) => toIccs(from, t));
          expect([line, move, legal.includes(move)]).toEqual([line, move, true]);
          const result = service.makeMove({ ...initialState, board, currentPlayer: toMove }, from, to);
          expect(result.success).toBe(true);
          if (i < moves.length - 1) expect(result.status.gameOver).toBe(false);
          toMove = opposite(toMove);
        });
        const last = fromIccs(moves.at(-1)!).to;
        // 最後一步是吃子，或走完對方無棋可走；安靜的將軍、威脅不算終點
        const before = boardFromFen(puzzle.fen, 'c');
        moves.slice(0, -1).forEach((m) => {
          const f = fromIccs(m);
          before[f.to.y][f.to.x] = before[f.from.y][f.from.x];
          before[f.from.y][f.from.x] = null;
          before[f.to.y][f.to.x]!.position = f.to;
        });
        const capturedLast = before[last.y][last.x] !== null;
        const lastMove = fromIccs(moves.at(-1)!);
        before[lastMove.to.y][lastMove.to.x] = before[lastMove.from.y][lastMove.from.x];
        before[lastMove.from.y][lastMove.from.x] = null;
        before[lastMove.to.y][lastMove.to.x]!.position = lastMove.to;
        expect(capturedLast || !ChessValidation.hasLegalMove(before, opposite(player))).toBe(true);
        const replay = playLine(boardFromFen(puzzle.fen, 'r'), player, line, base);
        expect(replay.gain).toBeGreaterThanOrEqual(MIN_GAIN);
        worst = Math.min(worst, replay.gain);
        expect(last).toBeDefined();
        const endFen = boardToFen(replay.board);
        if (!checkedEnds.has(endFen)) {
          checkedEnds.add(endFen);
          expect(solve(endFen, opposite(player), 2).shortest).toBeNull();
        }
      }
      // gain 欄位：最差那條解法裡玩家吃到的最大一顆子（不一定等於淨賺的分數，淨賺只要求 ≥ 3）
      const names = Object.values(PIECE_NAME);
      expect(names).toContain(puzzle.gain);
      expect(TACTIC_GAINS).toContain(puzzle.gain);
      expect(worst).toBeGreaterThanOrEqual(MIN_GAIN);
      // gain 要名副其實：最差那條解法的淨賺至少是那顆子的分值減 1（得車 ≥ 8、得炮 ≥ 4、得馬 ≥ 3）
      const gainType = { 車: PieceType.ROOK, 炮: PieceType.CANNON, 馬: PieceType.HORSE }[puzzle.gain as '車' | '炮' | '馬'];
      expect(worst).toBeGreaterThanOrEqual(PIECE_VALUE[gainType] - 1);
    });
  });
});
