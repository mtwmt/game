import { ChessPiece, PieceType, PlayerColor, Position } from '../chinese-chess-piece.interface';

import { EndgameKind } from './endgame.interface';

/** 種類與畫面上的名稱，順序就是題目清單裡的順序 */
export const ENDGAME_KINDS: readonly { value: EndgameKind; label: string }[] = [
  { value: 'kill', label: '殺局' },
  { value: 'basic', label: '少子殺局' },
  { value: 'tactic', label: '得子' },
];

export function endgameKindLabel(kind: EndgameKind): string {
  return ENDGAME_KINDS.find((k) => k.value === kind)!.label;
}

function isEndgameKind(value: unknown): value is EndgameKind {
  return ENDGAME_KINDS.some((k) => k.value === value);
}

const BOARD_WIDTH = 9;
const BOARD_HEIGHT = 10;
const FILE_LETTERS = 'abcdefghi';
const STORAGE_KEY = 'chess-endgame';

/** 殘局主題篩選：三個主要主題加上「全部」與「其他」 */
export type EndgameThemeFilter = 'all' | '車馬' | '馬炮' | '車炮' | 'other';

export const ENDGAME_PRIMARY_THEMES = ['車馬', '馬炮', '車炮'] as const;

export interface EndgameThemeOption {
  value: EndgameThemeFilter;
  label: string;
  count: number;
}

/** 判斷某題的 theme 是否符合目前篩選 */
export function matchesThemeFilter(theme: string, filter: EndgameThemeFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'other') return !(ENDGAME_PRIMARY_THEMES as readonly string[]).includes(theme);
  return theme === filter;
}

/** 從題庫資料計算各主題篩選選項與題數 */
export function buildThemeFilterOptions(puzzles: readonly { theme: string }[]): EndgameThemeOption[] {
  const counts: Record<EndgameThemeFilter, number> = {
    all: puzzles.length,
    車馬: 0,
    馬炮: 0,
    車炮: 0,
    other: 0,
  };
  for (const puzzle of puzzles) {
    if ((ENDGAME_PRIMARY_THEMES as readonly string[]).includes(puzzle.theme)) {
      counts[puzzle.theme as (typeof ENDGAME_PRIMARY_THEMES)[number]]++;
    } else {
      counts.other++;
    }
  }
  return [
    { value: 'all', label: '全部', count: counts.all },
    { value: '車馬', label: '車馬', count: counts.車馬 },
    { value: '馬炮', label: '馬炮', count: counts.馬炮 },
    { value: '車炮', label: '車炮', count: counts.車炮 },
    { value: 'other', label: '其他', count: counts.other },
  ];
}

/** 篩選名稱（用於 aria-label） */
export function themeFilterLabel(filter: EndgameThemeFilter): string {
  if (filter === 'all') return '全部';
  if (filter === 'other') return '其他';
  return filter;
}

/** 得子題得到的子：得子的篩選依這個分（不依兵種組合，中局局面的組合對玩家沒有意義） */
export const TACTIC_GAINS = ['車', '馬', '炮'] as const;
export type EndgameGain = (typeof TACTIC_GAINS)[number];

/** 題目清單的篩選：殺局、少子殺局依主題，得子依得到的子（兩邊的值不重複） */
export type EndgameFilter = EndgameThemeFilter | EndgameGain;

export interface EndgameFilterOption {
  value: EndgameFilter;
  label: string;
  count: number;
}

/** 這個種類的篩選是不是依得到的子 */
function filtersByGain(kind: EndgameKind): boolean {
  return kind === 'tactic';
}

/** 判斷某題是否符合目前種類的篩選 */
export function matchesFilter(
  kind: EndgameKind,
  puzzle: { theme: string; gain?: string },
  filter: EndgameFilter
): boolean {
  if (!filtersByGain(kind)) return matchesThemeFilter(puzzle.theme, filter as EndgameThemeFilter);
  return filter === 'all' || puzzle.gain === filter;
}

/** 目前種類的篩選選項與題數（沒有題目的選項題數為 0，畫面上停用） */
export function buildFilterOptions(
  kind: EndgameKind,
  puzzles: readonly { theme: string; gain?: string }[]
): EndgameFilterOption[] {
  if (!filtersByGain(kind)) return buildThemeFilterOptions(puzzles);
  return [
    { value: 'all', label: '全部', count: puzzles.length },
    ...TACTIC_GAINS.map((gain) => ({
      value: gain,
      label: `得${gain}`,
      count: puzzles.filter((puzzle) => puzzle.gain === gain).length,
    })),
  ];
}

/** 篩選名稱（用於 aria-label） */
export function filterLabel(kind: EndgameKind, filter: EndgameFilter): string {
  if (filter === 'all') return '全部';
  return filtersByGain(kind) ? `得${filter}` : themeFilterLabel(filter as EndgameThemeFilter);
}

/** 篩選按鈕群組的無障礙名稱 */
export function filterGroupLabel(kind: EndgameKind): string {
  return filtersByGain(kind) ? '得到的子' : '主題篩選';
}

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
  /** 殺局上次停在哪一題（舊版進度只有 solved 與這一欄） */
  current: string | null;
  /** 上次停在哪個種類；舊版進度沒有，當作殺局 */
  kind?: EndgameKind;
  /** 殺局以外各種類上次停在哪一題 */
  kindCurrent?: Partial<Record<EndgameKind, string>>;
}

/** 讀取殘局進度；沒有 localStorage（預先渲染、無痕模式）時回傳空進度 */
export function loadEndgameProgress(): EndgameProgress {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (parsed && typeof parsed === 'object') {
      const { solved, current, kind, kindCurrent } = parsed as Partial<EndgameProgress>;
      const progress: EndgameProgress = {
        solved: Array.isArray(solved) ? solved.filter((id) => typeof id === 'string') : [],
        current: typeof current === 'string' ? current : null,
      };
      if (isEndgameKind(kind)) progress.kind = kind;
      if (kindCurrent && typeof kindCurrent === 'object') {
        progress.kindCurrent = Object.fromEntries(
          Object.entries(kindCurrent).filter(([key, id]) => isEndgameKind(key) && typeof id === 'string')
        );
      }
      return progress;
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
