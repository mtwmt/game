import { ChessPiece, PieceType, PlayerColor, Position } from '../chinese-chess-piece.interface';

const BOARD_WIDTH = 9;
const BOARD_HEIGHT = 10;
const FILE_LETTERS = 'abcdefghi';
const STORAGE_KEY = 'chess-endgame';

/** FEN 字母對應的棋子；象、馬各有兩種常見寫法 */
const FEN_PIECES: Record<string, PieceType> = {
  k: PieceType.KING,
  a: PieceType.ADVISOR,
  b: PieceType.ELEPHANT,
  e: PieceType.ELEPHANT,
  n: PieceType.HORSE,
  h: PieceType.HORSE,
  r: PieceType.ROOK,
  c: PieceType.CANNON,
  p: PieceType.SOLDIER,
};

/**
 * 依 FEN 的棋子擺法建立棋盤（只讀第一段；大寫是紅方，第一列是黑方底線）
 * 每顆棋子的 id 帶上 idPrefix，換題後不會和上一題的走步快取撞在一起
 */
export function boardFromFen(fen: string, idPrefix: string): (ChessPiece | null)[][] {
  const rows = fen.trim().split(/\s+/)[0].split('/');
  if (rows.length !== BOARD_HEIGHT) throw new Error(`FEN 應有 ${BOARD_HEIGHT} 列：${fen}`);

  return rows.map((row, y) => {
    const cells: (ChessPiece | null)[] = [];
    for (const char of row) {
      if (/\d/.test(char)) {
        for (let i = 0; i < Number(char); i++) cells.push(null);
        continue;
      }
      const type = FEN_PIECES[char.toLowerCase()];
      if (!type) throw new Error(`FEN 有不認得的棋子「${char}」：${fen}`);
      const x = cells.length;
      cells.push({
        id: `${idPrefix}-${x}-${y}`,
        type,
        color: char === char.toUpperCase() ? PlayerColor.RED : PlayerColor.BLACK,
        position: { x, y },
        isSelected: false,
        hasMoved: true,
      });
    }
    if (cells.length !== BOARD_WIDTH) throw new Error(`FEN 每列應有 ${BOARD_WIDTH} 格：${fen}`);
    return cells;
  });
}

/** 棋盤座標轉 ICCS 著法（例如 e2d2）：a–i 由左到右，0–9 由紅方底線往上 */
export function toIccs(from: Position, to: Position): string {
  const square = (p: Position) => `${FILE_LETTERS[p.x]}${BOARD_HEIGHT - 1 - p.y}`;
  return square(from) + square(to);
}

/** ICCS 著法轉棋盤座標 */
export function fromIccs(move: string): { from: Position; to: Position } {
  const square = (file: string, rank: string): Position => ({
    x: FILE_LETTERS.indexOf(file),
    y: BOARD_HEIGHT - 1 - Number(rank),
  });
  return { from: square(move[0], move[1]), to: square(move[2], move[3]) };
}

/**
 * 解法樹的下一步：在所有以 played 開頭的必勝變化裡，列出接下來可以走的著法
 * 每個著法附上走了之後最長還要幾步，對方應著時挑最長的（最頑強的防守）
 */
export function nextMoves(lines: readonly string[], played: readonly string[]): Map<string, number> {
  const prefix = played.join(' ');
  const options = new Map<string, number>();
  for (const line of lines) {
    if (prefix && line !== prefix && !line.startsWith(prefix + ' ')) continue;
    const moves = line.split(' ');
    const next = moves[played.length];
    if (!next) continue;
    options.set(next, Math.max(options.get(next) ?? 0, moves.length - played.length - 1));
  }
  return options;
}

export interface EndgameProgress {
  /** 已過關的題目 id */
  solved: string[];
  /** 上次停在哪一題 */
  current: string | null;
}

/** 讀取殘局進度；沒有 localStorage（預先渲染、無痕模式）時回傳空進度 */
export function loadEndgameProgress(): EndgameProgress {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (parsed && typeof parsed === 'object') {
      const { solved, current } = parsed as Partial<EndgameProgress>;
      return {
        solved: Array.isArray(solved) ? solved.filter((id) => typeof id === 'string') : [],
        current: typeof current === 'string' ? current : null,
      };
    }
  } catch {
    // 讀不到就從頭開始
  }
  return { solved: [], current: null };
}

export function saveEndgameProgress(progress: EndgameProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // 存不了就只在這次開啟期間有效
  }
}
