import { PieceType, PlayerColor, Position } from '../chinese-chess-piece.interface';
import { ENDGAME_PUZZLES } from './endgame-puzzles';
import {
  boardFromFen,
  buildFilterOptions,
  buildThemeFilterOptions,
  filterGroupLabel,
  filterLabel,
  matchesFilter,
  fromIccs,
  loadEndgameProgress,
  matchesThemeFilter,
  nextMoves,
  saveEndgameProgress,
  themeFilterLabel,
  toIccs,
} from './endgame-utils';

const STORAGE_KEY = 'chess-endgame';
const BOARD_WIDTH = 9;
const BOARD_HEIGHT = 10;
const START_FEN = 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1';
const EMPTY_PROGRESS = { solved: [], current: null };

describe('boardFromFen', () => {
  it('把開局 FEN 擺成 10 列 9 行，黑方在上、紅方在下', () => {
    const board = boardFromFen(START_FEN, 'start');

    expect(board).toHaveLength(BOARD_HEIGHT);
    board.forEach((row) => expect(row).toHaveLength(BOARD_WIDTH));
    expect(board.flat().filter(Boolean)).toHaveLength(32);

    expect(board[0][4]).toMatchObject({ type: PieceType.KING, color: PlayerColor.BLACK });
    expect(board[9][4]).toMatchObject({ type: PieceType.KING, color: PlayerColor.RED });
    expect(board[9][0]).toMatchObject({ type: PieceType.ROOK, color: PlayerColor.RED });
    expect(board[2][1]).toMatchObject({ type: PieceType.CANNON, color: PlayerColor.BLACK });
    expect(board[6][8]).toMatchObject({ type: PieceType.SOLDIER, color: PlayerColor.RED });
    expect(board[4].every((cell) => cell === null)).toBe(true);
  });

  it('每顆棋子的位置與所在格一致，id 帶上題目前綴', () => {
    const board = boardFromFen(START_FEN, 'puzzle-7');

    board.forEach((row, y) =>
      row.forEach((piece, x) => {
        if (!piece) return;
        expect(piece.position).toEqual({ x, y });
        expect(piece.id).toBe(`puzzle-7-${x}-${y}`);
      })
    );
  });

  it('象、馬的兩種字母寫法都認得', () => {
    const withBN = boardFromFen('1nb1k4/9/9/9/9/9/9/9/9/4K1BN1', 'p');
    const withEH = boardFromFen('1he1k4/9/9/9/9/9/9/9/9/4K1EH1', 'p');

    expect(withEH).toEqual(withBN);
    expect(withEH[0][1]).toMatchObject({ type: PieceType.HORSE, color: PlayerColor.BLACK });
    expect(withEH[9][6]).toMatchObject({ type: PieceType.ELEPHANT, color: PlayerColor.RED });
  });

  it('格式不對時丟出例外', () => {
    expect(() => boardFromFen('4k4/9/9/9/9/9/9/9/4K4', 'p')).toThrow('10 列');
    expect(() => boardFromFen('4k3/9/9/9/9/9/9/9/9/4K4', 'p')).toThrow('9 格');
    expect(() => boardFromFen('4k5/9/9/9/9/9/9/9/9/4K4', 'p')).toThrow('9 格');
    expect(() => boardFromFen('4k4/9/9/9/4q4/9/9/9/9/4K4', 'p')).toThrow('不認得的棋子「q」');
  });

  it('題庫的每一題都擺得出來，而且每條解法的第一步都是先走方的棋子', () => {
    expect(ENDGAME_PUZZLES.length).toBeGreaterThan(0);

    for (const puzzle of ENDGAME_PUZZLES) {
      const board = boardFromFen(puzzle.fen, puzzle.id);
      const firstMovers = puzzle.lines.map((line) => {
        const { from } = fromIccs(line.split(' ')[0]);
        return board[from.y]?.[from.x]?.color;
      });
      expect({ id: puzzle.id, firstMovers }).toEqual({
        id: puzzle.id,
        firstMovers: puzzle.lines.map(() => puzzle.first),
      });
    }
  });
});

describe('toIccs／fromIccs', () => {
  it('a–i 由左到右，0–9 由紅方底線往上', () => {
    expect(toIccs({ x: 4, y: 7 }, { x: 3, y: 7 })).toBe('e2d2');
    expect(toIccs({ x: 0, y: 9 }, { x: 8, y: 0 })).toBe('a0i9');
    expect(fromIccs('e2d2')).toEqual({ from: { x: 4, y: 7 }, to: { x: 3, y: 7 } });
    expect(fromIccs('a0i9')).toEqual({ from: { x: 0, y: 9 }, to: { x: 8, y: 0 } });
  });

  it('棋盤上每一格互轉後都回到原位', () => {
    const squares: Position[] = [];
    for (let y = 0; y < BOARD_HEIGHT; y++) {
      for (let x = 0; x < BOARD_WIDTH; x++) squares.push({ x, y });
    }

    squares.forEach((from, i) => {
      const to = squares[squares.length - 1 - i];
      const move = toIccs(from, to);
      expect(move).toMatch(/^[a-i]\d[a-i]\d$/);
      expect(fromIccs(move)).toEqual({ from, to });
    });
  });
});

describe('nextMoves', () => {
  const lines = [
    'h2e2 e9d9 e2e9',
    'h2e2 e9f9 b0b9 f9f8 b9b8',
    'h2e2 e9d9 a0a9 d9d8 a9a8',
    'c3c4',
  ];

  it('還沒走棋時列出所有第一步，附上走了之後最長還要幾步', () => {
    expect(nextMoves(lines, [])).toEqual(
      new Map([
        ['h2e2', 4],
        ['c3c4', 0],
      ])
    );
  });

  it('只看以已走著法開頭的變化', () => {
    expect(nextMoves(lines, ['h2e2'])).toEqual(
      new Map([
        ['e9d9', 3],
        ['e9f9', 3],
      ])
    );
    expect(nextMoves(lines, ['h2e2', 'e9d9'])).toEqual(
      new Map([
        ['e2e9', 0],
        ['a0a9', 2],
      ])
    );
  });

  it('變化走完或走出解法之外時沒有下一步', () => {
    expect(nextMoves(lines, ['h2e2', 'e9d9', 'e2e9']).size).toBe(0);
    expect(nextMoves(lines, ['c3c4']).size).toBe(0);
    expect(nextMoves(lines, ['a0a1']).size).toBe(0);
    expect(nextMoves([], []).size).toBe(0);
  });

  it('著法要整個相同才算，只是開頭幾個字相同不算', () => {
    expect(nextMoves(['h2e2 e9d9'], ['h2e']).size).toBe(0);
    expect(nextMoves(['h2e2 e9d9'], ['h2']).size).toBe(0);
  });
});

describe('殘局進度讀寫', () => {
  beforeEach(() => localStorage.clear());

  afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
  });

  it('沒存過時是空進度', () => {
    expect(loadEndgameProgress()).toEqual(EMPTY_PROGRESS);
  });

  it('存進去的進度讀得回來', () => {
    const progress = { solved: ['puzzle-1', 'puzzle-2'], current: 'puzzle-3' };

    saveEndgameProgress(progress);

    expect(loadEndgameProgress()).toEqual(progress);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')).toEqual(progress);
  });

  it('存的內容壞掉或格式不對時，只留下看得懂的部分', () => {
    localStorage.setItem(STORAGE_KEY, '{不是 JSON');
    expect(loadEndgameProgress()).toEqual(EMPTY_PROGRESS);

    localStorage.setItem(STORAGE_KEY, JSON.stringify('puzzle-1'));
    expect(loadEndgameProgress()).toEqual(EMPTY_PROGRESS);

    localStorage.setItem(STORAGE_KEY, JSON.stringify({ solved: ['puzzle-1', 2, null], current: 3 }));
    expect(loadEndgameProgress()).toEqual({ solved: ['puzzle-1'], current: null });

    localStorage.setItem(STORAGE_KEY, JSON.stringify({ solved: 'puzzle-1', current: 'puzzle-2' }));
    expect(loadEndgameProgress()).toEqual({ solved: [], current: 'puzzle-2' });
  });

  it('種類與各種類目前題讀得回來；認不得的種類、非字串的 id 丟掉', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ solved: [], current: 'a', kind: 'basic', kindCurrent: { basic: 'basic-2', nope: 'x', kill: 3 } })
    );
    expect(loadEndgameProgress()).toEqual({ solved: [], current: 'a', kind: 'basic', kindCurrent: { basic: 'basic-2' } });

    localStorage.setItem(STORAGE_KEY, JSON.stringify({ solved: [], current: 'a', kind: 'nope', kindCurrent: 'x' }));
    expect(loadEndgameProgress()).toEqual({ solved: [], current: 'a' });
  });

  it('沒有 localStorage（預先渲染）時讀寫都不丟例外', () => {
    const storage = jest
      .spyOn(window, 'localStorage', 'get')
      .mockReturnValue(undefined as unknown as Storage);

    expect(loadEndgameProgress()).toEqual(EMPTY_PROGRESS);
    expect(() => saveEndgameProgress({ solved: ['puzzle-1'], current: null })).not.toThrow();
    // 確認兩次都真的碰到了被拿掉的 localStorage
    expect(storage).toHaveBeenCalledTimes(2);
  });

  it('localStorage 拒絕存取（無痕模式、容量已滿）時讀寫都不丟例外', () => {
    const denied = () => {
      throw new DOMException('denied', 'SecurityError');
    };
    const getItem = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(denied);
    const setItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(denied);

    expect(loadEndgameProgress()).toEqual(EMPTY_PROGRESS);
    expect(() => saveEndgameProgress({ solved: ['puzzle-1'], current: null })).not.toThrow();
    expect(getItem).toHaveBeenCalledWith(STORAGE_KEY);
    expect(setItem).toHaveBeenCalledTimes(1);
  });
});

describe('殘局主題篩選工具', () => {
  it('從真實題庫計算各主題題數，不寫死', () => {
    expect(buildThemeFilterOptions(ENDGAME_PUZZLES)).toEqual([
      { value: 'all', label: '全部', count: 75 },
      { value: '車馬', label: '車馬', count: 35 },
      { value: '馬炮', label: '馬炮', count: 21 },
      { value: '車炮', label: '車炮', count: 10 },
      { value: 'other', label: '其他', count: 9 },
    ]);
  });

  it('自訂題庫時題數依資料動態計算', () => {
    const sample = [{ theme: '車馬' }, { theme: '車馬' }, { theme: '雙炮' }, { theme: '馬兵' }];
    expect(buildThemeFilterOptions(sample)).toEqual([
      { value: 'all', label: '全部', count: 4 },
      { value: '車馬', label: '車馬', count: 2 },
      { value: '馬炮', label: '馬炮', count: 0 },
      { value: '車炮', label: '車炮', count: 0 },
      { value: 'other', label: '其他', count: 2 },
    ]);
  });

  it('matchesThemeFilter 與 themeFilterLabel 正確對應', () => {
    expect(matchesThemeFilter('車馬', 'all')).toBe(true);
    expect(matchesThemeFilter('雙炮', 'all')).toBe(true);
    expect(matchesThemeFilter('車馬', '車馬')).toBe(true);
    expect(matchesThemeFilter('馬炮', '車馬')).toBe(false);
    expect(matchesThemeFilter('車兵', 'other')).toBe(true);
    expect(matchesThemeFilter('炮兵', 'other')).toBe(true);
    expect(matchesThemeFilter('馬兵', 'other')).toBe(true);
    expect(matchesThemeFilter('雙炮', 'other')).toBe(true);
    expect(matchesThemeFilter('車炮', 'other')).toBe(false);

    expect(themeFilterLabel('all')).toBe('全部');
    expect(themeFilterLabel('other')).toBe('其他');
    expect(themeFilterLabel('馬炮')).toBe('馬炮');
  });
});

describe('依種類的篩選工具（得子依得到的子）', () => {
  const tactic = [{ theme: '綜合', gain: '車' }, { theme: '馬炮', gain: '車' }, { theme: '綜合', gain: '馬' }, { theme: '雙馬' }];

  it('殺局、少子殺局：照主題（和原本一樣）', () => {
    expect(buildFilterOptions('kill', ENDGAME_PUZZLES)).toEqual(buildThemeFilterOptions(ENDGAME_PUZZLES));
    expect(buildFilterOptions('basic', tactic)).toEqual(buildThemeFilterOptions(tactic));
    expect(matchesFilter('kill', { theme: '車馬' }, '車馬')).toBe(true);
    expect(matchesFilter('basic', { theme: '雙炮' }, 'other')).toBe(true);
    expect(filterLabel('kill', '馬炮')).toBe('馬炮');
    expect(filterGroupLabel('kill')).toBe('主題篩選');
  });

  it('得子：全部／得車／得馬／得炮，題數從 gain 算（沒有 gain 的只算在全部）', () => {
    expect(buildFilterOptions('tactic', tactic)).toEqual([
      { value: 'all', label: '全部', count: 4 },
      { value: '車', label: '得車', count: 2 },
      { value: '馬', label: '得馬', count: 1 },
      { value: '炮', label: '得炮', count: 0 },
    ]);
    expect(matchesFilter('tactic', tactic[0], '車')).toBe(true);
    expect(matchesFilter('tactic', tactic[0], '馬')).toBe(false);
    expect(matchesFilter('tactic', tactic[3], '車')).toBe(false);
    expect(matchesFilter('tactic', tactic[3], 'all')).toBe(true);
    expect(filterLabel('tactic', 'all')).toBe('全部');
    expect(filterLabel('tactic', '炮')).toBe('得炮');
    expect(filterGroupLabel('tactic')).toBe('得到的子');
  });

  it('得子的篩選不看主題：主題剛好是「車馬」也不會算進得車', () => {
    expect(matchesFilter('tactic', { theme: '車馬', gain: '炮' }, '車')).toBe(false);
  });
});
