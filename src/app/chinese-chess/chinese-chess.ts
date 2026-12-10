import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ElementRef,
  InjectionToken,
  Injector,
  OnInit,
  OnDestroy,
  afterNextRender,
  signal,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { GameHeader, GameRule } from '../shared/components/game-header/game-header';
import { Icon } from '../shared/components/icon/icon';
import { GridNav } from '../shared/directives/grid-nav';
import { Modal } from '../shared/components/modal/modal.component';
import { ChineseChessService, initialState } from './chinese-chess.service';
import { ChineseChessAiService } from './chinese-chess-ai.service';
import { SeoService } from '../shared/services/seo.service';
import {
  ChessPiece,
  PlayerColor,
  Position,
  GameState,
  MoveResult,
  GameResult,
} from './chinese-chess-piece.interface';
import { GAME_CONSTANTS } from './utils/chinese-chess-config';
import { CHINESE_NUMERALS, moveNotation, pieceSymbol } from './utils/chinese-chess-notation';
import { EndgameKind, EndgameLibrary, EndgamePuzzle } from './endgame/endgame.interface';
import {
  ENDGAME_KINDS,
  EndgameFilter,
  boardFromFen,
  buildFilterOptions,
  filterGroupLabel,
  filterLabel,
  endgameKindLabel,
  fromIccs,
  loadEndgameProgress,
  matchesFilter,
  nextMoves,
  saveEndgameProgress,
  toIccs,
} from './endgame/endgame-utils';
import { EndgamePuzzleList, PuzzleListGroup, PuzzleListItem } from './endgame/puzzle-list/puzzle-list';
import { debugLog } from './utils/debug-log';

type GameMode = 'pvp' | 'ai' | 'endgame';
type AIDifficulty = 'easy' | 'medium' | 'hard';
type Board = (ChessPiece | null)[][];

/** 玩法分段選擇的選項 */
const MODES: readonly { value: GameMode; label: string }[] = [
  { value: 'pvp', label: '雙人' },
  { value: 'ai', label: '電腦' },
  { value: 'endgame', label: '殘局' },
];

/** 電腦難度：在訊息列按一下換下一個 */
const DIFFICULTIES: readonly { value: AIDifficulty; label: string }[] = [
  { value: 'easy', label: '簡單' },
  { value: 'medium', label: '中等' },
  { value: 'hard', label: '困難' },
];

/** 殘局：對方應著前的停頓，以及走錯時讓玩家看清楚再退回的時間（毫秒） */
const ENDGAME_REPLY_DELAY = 450;
const ENDGAME_REVERT_DELAY = 900;

/** 殘局題目清單的分組標題，依限制手數；得子不是將死，不能叫「殺」 */
const ENDGAME_GROUP_LABELS: Readonly<Record<EndgameKind, Record<number, string>>> = {
  kill: { 1: '一步殺', 2: '兩步殺', 3: '三步殺' },
  basic: { 1: '一步殺', 2: '兩步殺', 3: '三步殺' },
  tactic: { 1: '一步得子', 2: '兩步得子', 3: '三步得子' },
};
const ENDGAME_GROUP_UNIT: Readonly<Record<EndgameKind, string>> = { kill: '殺', basic: '殺', tactic: '得子' };

/**
 * 訊息列的目標：「N 步內…」。種類名稱已經在前面，得子不再重複「得子」
 * 定義見 docs/ui-review/r-1210/reports/tac-data.md A2：淨賺至少 3 分（約一馬或一炮）
 */
const ENDGAME_GOAL: Readonly<Record<EndgameKind, string>> = { kill: '取勝', basic: '取勝', tactic: '贏得子力' };

/** 題庫的 first（'red'／'black'）對應到棋子顏色；不靠兩邊的字串值剛好相同 */
const PUZZLE_FIRST: Readonly<Record<EndgamePuzzle['first'], PlayerColor>> = {
  red: PlayerColor.RED,
  black: PlayerColor.BLACK,
};

/** 本站自編題 source 的前綴（後面接殺法名稱） */
const SELF_MADE_PREFIX = '本站自編・';
/** 結局原因（makeMove 的 winReason）：將死、困斃 */
const REASON_STALEMATE = '對方無棋可走';

/** 少子殺局的殺法名稱：pattern 優先，沒有就取 source 前綴之後的字 */
function mateName(puzzle: EndgamePuzzle): string {
  if (puzzle.pattern) return puzzle.pattern;
  return puzzle.source.startsWith(SELF_MADE_PREFIX) ? puzzle.source.slice(SELF_MADE_PREFIX.length) : '';
}

function puzzleFirst(puzzle: EndgamePuzzle): PlayerColor {
  return PUZZLE_FIRST[puzzle.first];
}

/** 殘局走錯：棋子還在走錯的位置時只說不在解法裡，退回之後才說「已退回」，文字不比畫面早一步（320px 寬加回合圓點都在兩行內） */
const ENDGAME_WRONG_MOVE = '這步不在解法裡。';
/** 走錯的那一步退回之後：這一句留到玩家下一個動作 */
const ENDGAME_WRONG_MOVE_REVERTED = '這步不在解法裡，已退回。';
const PUZZLES_LOAD_FAILED = '題庫載入失敗，請檢查網路後再試。';
/** 重試還是失敗：多半是換版後舊的 chunk 不在了，或瀏覽器記住了失敗的模組，重試沒用，只能重新整理 */
const PUZZLES_LOAD_FAILED_AGAIN = '還是載入不了，請重新整理頁面。';
/** 離線時失敗：重新整理只會換成瀏覽器的離線錯誤頁、保存的對局也沒了，所以只給重試 */
const PUZZLES_LOAD_OFFLINE = '目前離線，連上網路後再按重試。';

/** 題庫：第一次進殘局時才動態載入三種題，不進主要 bundle；任一種失敗就算載入失敗 */
function importPuzzles(): Promise<EndgameLibrary> {
  return Promise.all([
    import('./endgame/endgame-puzzles'),
    import('./endgame/basic-mate-puzzles'),
    import('./endgame/tactic-puzzles'),
  ]).then(([kill, basic, tactic]) => ({
    kill: kill.ENDGAME_PUZZLES,
    basic: basic.BASIC_MATE_PUZZLES,
    tactic: tactic.TACTIC_PUZZLES,
  }));
}

/** 殘局題庫的載入方式；預設動態 import，測試用 providers 換成成功、失敗或等待中的版本 */
export const ENDGAME_PUZZLE_LOADER = new InjectionToken<() => Promise<EndgameLibrary>>(
  'ENDGAME_PUZZLE_LOADER',
  { factory: () => importPuzzles }
);

/** 重新整理整頁；題庫重試仍失敗時由玩家按下（不會自動重新整理，記憶體裡保存的對局會不見） */
export const PAGE_RELOAD = new InjectionToken<() => void>('PAGE_RELOAD', {
  factory: () => {
    const doc = inject(DOCUMENT);
    return () => doc.defaultView?.location.reload();
  },
});

/** 現在有沒有網路：預設讀 navigator.onLine；伺服器端或沒有 window 時當作有網路（只有題庫載入失敗、按重新整理時才會問） */
export const IS_ONLINE = new InjectionToken<() => boolean>('IS_ONLINE', {
  factory: () => {
    const doc = inject(DOCUMENT);
    return () => doc.defaultView?.navigator?.onLine !== false;
  },
});

/**
 * 棋盤座標：黑方在上，從黑方看由右往左是 1 到 9；紅方在下，從紅方看由右往左是一到九
 * 傳統記譜紅方用中文數字、黑方用阿拉伯數字，一眼分得出是哪一方
 */
const BLACK_FILES = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const RED_FILES = [...CHINESE_NUMERALS.slice(0, 9)].reverse();

/** 炮位與兵卒位：畫傳統的小 L 角標記 */
const MARKED_POINTS: readonly (readonly [number, number])[] = [
  [1, 2], [7, 2], [1, 7], [7, 7],
  [0, 3], [2, 3], [4, 3], [6, 3], [8, 3],
  [0, 6], [2, 6], [4, 6], [6, 6], [8, 6],
];

/** 標記 L 角離交叉點多遠、多長（以格為單位） */
const MARK_GAP = 0.08;
const MARK_LEN = 0.18;

/** 格線、九宮斜線與炮兵位標記，一次組成一條 SVG path（座標以格為單位，viewBox 0 0 8 9） */
function buildBoardLines(): string {
  let d = '';
  for (let y = 0; y <= 9; y++) d += `M0 ${y}H8`;
  for (let x = 0; x <= 8; x++) {
    // 直線在楚河漢界斷開，最外側兩條不斷
    d += x === 0 || x === 8 ? `M${x} 0V9` : `M${x} 0V4M${x} 5V9`;
  }
  d += 'M3 0L5 2M5 0L3 2M3 7L5 9M5 7L3 9';
  for (const [x, y] of MARKED_POINTS) {
    for (const dx of [-1, 1]) {
      if ((x === 0 && dx < 0) || (x === 8 && dx > 0)) continue;
      for (const dy of [-1, 1]) {
        const cx = x + dx * MARK_GAP;
        const cy = y + dy * MARK_GAP;
        d += `M${cx + dx * MARK_LEN} ${cy}H${cx}V${cy + dy * MARK_LEN}`;
      }
    }
  }
  return d;
}

const BOARD_LINES = buildBoardLines();

/** 悔棋用：一步走之前的棋局快照 */
interface Snapshot {
  board: (ChessPiece | null)[][];
  currentPlayer: PlayerColor;
  moveHistory: string[];
  status: GameResult;
  lastMove: { from: Position; to: Position } | null;
}

/** 進殘局前的雙人／電腦對局，離開殘局時原樣擺回（只存在記憶體，這次開啟頁面期間有效） */
interface SavedGame {
  state: GameState;
  snapshots: readonly Snapshot[];
  lastMove: { from: Position; to: Position } | null;
  playerColor: PlayerColor;
  flipped: boolean;
}

/** 訊息列右側的按鈕：再來一局、開局時選難度與換邊、對電腦局中的難度、殘局的提示與重來、殘局過關後的下一題、題庫載入失敗時重試（重試仍失敗變成重新整理） */
type MessageAction = 'restart' | 'side' | 'level' | 'puzzle' | 'next' | 'retry' | null;
type MessageTone = 'normal' | 'danger' | 'success';

interface Message {
  text: string;
  tone: MessageTone;
  action: MessageAction;
  /** 可見文字已經寫出輪到誰，螢幕閱讀器不用再唸一次回合 */
  showsTurn?: boolean;
}

function oppositeColor(color: PlayerColor): PlayerColor {
  return color === PlayerColor.RED ? PlayerColor.BLACK : PlayerColor.RED;
}

/** 深拷貝棋盤：service 走子會直接改棋盤與棋子物件，快照要先複製 */
function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((p) => (p ? { ...p, position: { ...p.position }, isSelected: false } : null)));
}

/** 空棋盤：題庫載入失敗時用，不留舊棋局的殘影，棋盤大小照舊 */
function emptyBoard(): Board {
  return Array.from({ length: GAME_CONSTANTS.BOARD_HEIGHT }, () => Array(GAME_CONSTANTS.BOARD_WIDTH).fill(null));
}

/** 題庫裡符合篩選（殺局、少子殺局依主題，得子依得到的子）的題目索引（照題庫原順序） */
function filterIndices(kind: EndgameKind, puzzles: readonly EndgamePuzzle[], filter: EndgameFilter): readonly number[] {
  return puzzles.flatMap((puzzle, index) => (matchesFilter(kind, puzzle, filter) ? [index] : []));
}

/** 棋盤上一個交叉點的畫面資料 */
interface PointView {
  x: number;
  y: number;
  piece: ChessPiece | null;
  symbol: string;
  label: string;
  selected: boolean;
  /** 可走到的空位 */
  target: boolean;
  /** 可以吃的子 */
  capture: boolean;
  /** 殘局提示的落點 */
  hint: boolean;
  /** 上一步的起點或終點 */
  lastMove: boolean;
}

@Component({
  selector: 'app-chinese-chess',
  imports: [EndgamePuzzleList, GameHeader, GridNav, Icon, Modal],
  templateUrl: './chinese-chess.html',
  styleUrl: './chinese-chess.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChineseChess implements OnInit, OnDestroy {
  private chineseChessService = inject(ChineseChessService);
  private chineseChessAiService = inject(ChineseChessAiService);
  private seoService = inject(SeoService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private lastSelectedPiece: ChessPiece | null = null;

  protected gameState = signal<GameState>(initialState);

  // 遊戲狀態相關
  protected currentPlayer = computed(() => this.gameState().currentPlayer); // 當前輪到的玩家 (紅方/黑方)
  protected validMoves = computed(() => this.gameState().validMoves); // 選中棋子的有效移動位置
  protected moveHistory = computed(() => this.gameState().moveHistory); // 移動歷史記錄 (棋譜)

  // 遊戲結束狀態
  protected gameOver = computed(() => this.gameState().status.gameOver); // 遊戲是否結束

  // AI 相關狀態
  protected isVsAI = computed(() => this.gameState().isVsAI); // 是否為人機對戰模式
  protected aiIsThinking = computed(() => this.gameState().aiState.isThinking); // AI 是否正在思考

  /** 電腦走步的編號；作廢時加一，讓還在計算的結果失效 */
  private aiTurn = 0;
  private aiTimer?: ReturnType<typeof setTimeout>;
  protected aiDifficulty = signal<AIDifficulty>('medium'); // AI 難度設定

  /** 對電腦時玩家執哪一方；執黑時電腦執紅先走，棋盤翻轉讓黑方在下 */
  protected readonly playerColor = signal<PlayerColor>(PlayerColor.RED);
  protected readonly aiColor = computed(() => oppositeColor(this.playerColor()));
  /** 目前的玩法；殘局不算對電腦（isVsAI 為 false），對方照題庫的解法應著 */
  protected readonly mode = signal<GameMode>(initialState.isVsAI ? 'ai' : 'pvp');
  /** 玩家在畫面下方：對電腦執黑、或殘局由黑方先走時翻轉棋盤 */
  protected readonly flipped = computed(() => {
    if (this.mode() === 'endgame') {
      const puzzle = this.puzzle();
      // 題庫還在載入（或載入失敗）時沿用原本對局的方向，不先翻回來
      return puzzle ? puzzleFirst(puzzle) === PlayerColor.BLACK : (this.savedGame()?.flipped ?? false);
    }
    return this.isVsAI() && this.playerColor() === PlayerColor.BLACK;
  });

  // ── 殘局 ──
  /** 題庫：第一次進殘局時才載入（載入方式由 ENDGAME_PUZZLE_LOADER 提供） */
  private readonly loadPuzzles = inject(ENDGAME_PUZZLE_LOADER);
  private readonly reloadPage = inject(PAGE_RELOAD);
  private readonly isOnline = inject(IS_ONLINE);
  private readonly library = signal<EndgameLibrary | null>(null);
  /** 目前生效的種類 */
  private readonly kind = signal<EndgameKind>('kill');
  /** 各種類目前停在哪一題（題目 id） */
  private readonly currentIds = signal<Partial<Record<EndgameKind, string>>>({});
  /** 目前種類的題目 */
  private readonly puzzles = computed(() => this.library()?.[this.kind()] ?? null);
  /** 題庫正在載入；重試中的按鈕據此標成 aria-disabled */
  protected readonly puzzlesLoading = signal(false);
  /**
   * 這次進殘局之後、有網路時題庫載入失敗的次數：1 次給「重試」；
   * 重試還是失敗，改給「重新整理」。離線時的失敗不算。重新進殘局歸零
   */
  private readonly puzzleLoadFailures = signal(0);
  /** 最近一次失敗時離線：訊息改成請玩家連上網路再重試，不給重新整理。重新進殘局、下一次失敗、載入成功時更新 */
  private readonly puzzlesOffline = signal(false);
  protected readonly needsReload = computed(() => this.puzzleLoadFailures() > 1 && !this.puzzlesOffline());
  /** 載入的編號：每次開始載入加一，只認最後一次的失敗，晚到的舊失敗不算 */
  private puzzleLoadAttempt = 0;
  private readonly puzzleIndex = computed(() => {
    const puzzles = this.puzzles() ?? [];
    const current = puzzles.findIndex((puzzle) => puzzle.id === this.currentIds()[this.kind()]);
    if (current >= 0) return current;
    const solved = new Set(this.solvedIds());
    return Math.max(puzzles.findIndex((puzzle) => !solved.has(puzzle.id)), 0);
  });
  protected readonly puzzle = computed(() => this.puzzles()?.[this.puzzleIndex()] ?? null);
  /** 目前生效的主題篩選（只存在記憶體，不寫 localStorage） */
  private readonly themeFilter = signal<EndgameFilter>('all');
  /** 目前篩選範圍內的題目索引（照題庫原順序） */
  private readonly filteredIndices = computed(() => filterIndices(this.kind(), this.puzzles() ?? [], this.themeFilter()));
  /** 目前題目在篩選範圍裡的位置（0 起算）；不在範圍內時為 -1 */
  private readonly filteredPosition = computed(() => this.filteredIndices().indexOf(this.puzzleIndex()));

  // 題目清單裡正在看的種類與主題：只是瀏覽，選了題才生效
  protected readonly browseKind = signal<EndgameKind>('kill');
  protected readonly browseFilter = signal<EndgameFilter>('all');
  private readonly browsePuzzles = computed(() => this.library()?.[this.browseKind()] ?? []);
  protected readonly kindOptions = computed(() =>
    ENDGAME_KINDS.map((option) => ({ ...option, count: this.library()?.[option.value].length ?? 0 }))
  );
  protected readonly themeFilters = computed(() => buildFilterOptions(this.browseKind(), this.browsePuzzles()));
  protected readonly browseFilterGroupLabel = computed(() => filterGroupLabel(this.browseKind()));
  private readonly browseIndices = computed(() => filterIndices(this.browseKind(), this.browsePuzzles(), this.browseFilter()));
  protected readonly browseTotalCount = computed(() => this.browseIndices().length);
  protected readonly browseSolvedCount = computed(() => {
    const solved = new Set(this.solvedIds());
    const all = this.browsePuzzles();
    return this.browseIndices().filter((index) => solved.has(all[index].id)).length;
  });
  /** 這一題已經走過的著法（ICCS），用來在解法樹裡找下一步 */
  private readonly played = signal<readonly string[]>([]);
  private readonly solvedIds = signal<readonly string[]>([]);
  /** 得子題走完解法最後一步：沒有分出勝負也算過關，棋盤停用 */
  private readonly tacticDone = signal(false);
  /** 對方應著中、或走錯等待退回時，暫時不能操作 */
  private readonly endgameBusy = signal(false);
  /** 殘局的提示、對錯回饋；玩家下一個動作就清掉。hint 是提示的落點，跟著訊息一起消失 */
  private readonly endgameNote = signal<{ text: string; tone: MessageTone; hint?: Position } | null>(null);
  private endgameTimer?: ReturnType<typeof setTimeout>;
  protected readonly isPuzzleListOpen = signal(false);
  private readonly puzzleBtn = viewChild<ElementRef<HTMLButtonElement>>('puzzleBtn');
  protected readonly puzzleBtnEl = computed(() => this.puzzleBtn()?.nativeElement ?? null);
  /** 從其他玩法切進殘局時等待自動開啟題目清單；載入失敗或切走時清除 */
  private pendingAutoOpenPuzzleList = false;
  /** 進殘局前的對局 */
  private readonly savedGame = signal<SavedGame | null>(null);

  protected readonly puzzleCountText = computed(() => {
    if (!this.puzzles()) return '…';
    const total = this.filteredIndices().length;
    const pos = this.filteredPosition();
    if (!total || pos < 0) return '…';
    return `${pos + 1}/${total}`;
  });
  protected readonly puzzleButtonLabel = computed(() => {
    if (!this.puzzles()) return '選題';
    const total = this.filteredIndices().length;
    const pos = this.filteredPosition();
    if (!total || pos < 0) return '選題';
    const filter = this.themeFilter();
    const theme = filter === 'all' ? '' : `${filterLabel(this.kind(), filter)}，`;
    return `選題，${endgameKindLabel(this.kind())}，${theme}第 ${pos + 1} 題，共 ${total} 題`;
  });
  protected readonly hasPrevPuzzle = computed(() => this.filteredPosition() > 0);
  protected readonly hasNextPuzzle = computed(() => {
    const pos = this.filteredPosition();
    return pos >= 0 && pos < this.filteredIndices().length - 1;
  });

  /** 題目清單：正在看的種類與主題，依限制手數分組，標出已過關與該種類停著的那一題（沒有題目的組不建立） */
  protected readonly puzzleGroups = computed<readonly PuzzleListGroup[]>(() => {
    const all = this.browsePuzzles();
    const solved = new Set(this.solvedIds());
    const current = this.currentIds()[this.browseKind()];
    const groups: { label: string; items: PuzzleListItem[] }[] = [];
    this.browseIndices().forEach((index, pos) => {
      const puzzle = all[index];
      const kind = this.browseKind();
      const label = ENDGAME_GROUP_LABELS[kind][puzzle.moves] ?? `${puzzle.moves} 步${ENDGAME_GROUP_UNIT[kind]}`;
      // 同一步數併成一組（少子殺局的題號不一定照步數排）
      let group = groups.find((g) => g.label === label);
      if (!group) groups.push((group = { label, items: [] }));
      const isSolved = solved.has(puzzle.id);
      const first = puzzleFirst(puzzle) === PlayerColor.RED ? '紅先' : '黑先';
      const displayNumber = pos + 1;
      group.items.push({
        index,
        number: displayNumber,
        solved: isSolved,
        current: puzzle.id === current,
        label: `第 ${displayNumber} 題，${puzzle.theme}，${first}，${puzzle.level}${isSolved ? '，已過關' : ''}`,
      });
    });
    return groups;
  });

  /** 悔棋用：每一步走之前的快照，重新開始時清空 */
  private readonly snapshots = signal<readonly Snapshot[]>([]);

  // 棋譜彈窗控制
  protected isMoveHistoryModalOpen = signal(false); // 棋譜記錄彈窗是否開啟

  // 互動控制
  protected isAITurn = computed(
    () => this.isVsAI() && this.currentPlayer() === this.aiColor() && !this.gameOver()
  ); // 是否輪到 AI 下棋

  protected canInteract = computed(() => {
    if (this.mode() === 'endgame') {
      const puzzle = this.puzzle();
      return !!puzzle && !this.endgameBusy() && !this.tacticDone() && this.currentPlayer() === puzzleFirst(puzzle);
    }
    return !this.isVsAI() || this.currentPlayer() === this.playerColor();
  }); // 玩家是否可以點擊棋盤 (非 AI 回合、殘局輪到玩家)

  /** 雙人退一步；對電腦退回玩家上一步之前（連同電腦的回應）。分出勝負後不能悔棋，要再下就「再來一局」 */
  protected readonly canUndo = computed(() => {
    if (this.gameOver()) return false;
    const snapshots = this.snapshots();
    if (!this.isVsAI()) return snapshots.length > 0;
    return snapshots.some((snap) => snap.currentPlayer === this.playerColor());
  });

  protected readonly PlayerColor = PlayerColor;

  // ── 畫面 ──
  protected readonly modes = MODES;
  protected readonly boardLines = BOARD_LINES;
  /** 棋盤上下緣的路數：一般黑方在上；翻轉後紅方在上，畫面上的排列剛好相同，只是分屬的一方對調 */
  protected readonly topFiles = computed(() => (this.flipped() ? [...RED_FILES].reverse() : BLACK_FILES));
  protected readonly bottomFiles = computed(() => (this.flipped() ? [...BLACK_FILES].reverse() : RED_FILES));

  /** 上一步的起點與終點，用來畫四個小角框 */
  private readonly lastMove = signal<{ from: Position; to: Position } | null>(null);
  /** 走法不成立時的回饋，下一次操作就清掉 */
  private readonly feedback = signal('');

  protected readonly difficultyLabel = computed(
    () => DIFFICULTIES.find((d) => d.value === this.aiDifficulty())?.label ?? ''
  );

  /** 回合指示：對電腦時，黑方顯示「電腦走」；殘局題庫還沒載入或載入失敗時沒有誰在走 */
  protected readonly turnText = computed(() => {
    if (this.gameOver() || (this.mode() === 'endgame' && this.tacticDone())) return '對局結束';
    if (this.mode() === 'endgame') {
      if (!this.puzzle()) return '殘局';
      return this.canInteract() ? '輪到你' : '對方走';
    }
    if (this.isVsAI() && this.currentPlayer() === this.aiColor()) return '電腦走';
    return this.currentPlayer() === PlayerColor.RED ? '紅方走' : '黑方走';
  });

  protected readonly points = computed<PointView[]>(() => {
    const state = this.gameState();
    const selected = state.selectedPiece;
    const last = this.lastMove();
    // 提示中只標答案那一步，其他合法落點不亮（仍然可以走）
    const hint = this.endgameNote()?.hint;
    const isTarget = (x: number, y: number) => !hint && state.validMoves.some((m) => m.x === x && m.y === y);
    const isLast = (x: number, y: number) =>
      !!last && ((last.from.x === x && last.from.y === y) || (last.to.x === x && last.to.y === y));

    const points = state.board.flatMap((row, y) =>
      row.map((piece, x) => {
        const target = isTarget(x, y);
        const symbol = piece ? pieceSymbol(piece) : '';
        const side = piece ? (piece.color === PlayerColor.RED ? '紅' : '黑') : '';
        // 位置以紅方視角唸：路數由右往左一到九，橫線由下往上一到十
        const where = `${RED_FILES[x]}路${CHINESE_NUMERALS[9 - y]}`;
        return {
          x,
          y,
          piece,
          symbol,
          label: piece ? `${side}${symbol}，${where}` : where,
          selected: !!piece && piece === selected,
          target: target && !piece,
          capture: target && !!piece,
          hint: hint?.x === x && hint.y === y,
          lastMove: isLast(x, y),
        };
      })
    );
    // 翻轉棋盤：依列排列的格子倒過來就是轉 180 度
    return this.flipped() ? points.reverse() : points;
  });

  /** 訊息列：結束、電腦思考、操作回饋、將軍、上一步，依序優先 */
  protected readonly message = computed<Message>(() => {
    const state = this.gameState();
    const { status } = state;
    if (this.mode() === 'endgame') return this.endgameMessage(state);
    if (status.gameOver) {
      if (!status.winner) return { text: `和棋${status.winReason && status.winReason !== '和棋' ? '：' + status.winReason : ''}`, tone: 'normal', action: 'restart' };
      const side = status.winner === PlayerColor.RED ? '紅方' : '黑方';
      const lost = state.isVsAI && status.winner === this.aiColor();
      return { text: `${side}勝${status.winReason ? '：' + status.winReason : ''}`, tone: lost ? 'danger' : 'success', action: 'restart' };
    }
    // 對電腦時難度一直看得到；玩家還沒走第一步時，旁邊多一顆換邊
    const canSwitchSide = state.isVsAI && !this.snapshots().some((snap) => snap.currentPlayer === this.playerColor());
    const action: MessageAction = !state.isVsAI ? null : canSwitchSide ? 'side' : 'level';
    if (state.aiState.isThinking) return { text: '電腦思考中…', tone: 'normal', action };
    // 回饋文字較長：開局兩顆鈕時 320 寬放不下，這時只留難度鈕
    if (this.feedback()) return { text: this.feedback(), tone: 'normal', action: state.isVsAI ? 'level' : null };
    const side = state.currentPlayer === PlayerColor.RED ? '紅方' : '黑方';
    if (status.isInCheck || status.isSelfInCheck) {
      const humanInCheck = state.isVsAI && state.currentPlayer === this.playerColor();
      return { text: humanInCheck ? '被將軍了，要先解將。' : `${side}被將軍！`, tone: 'danger', action };
    }
    const history = state.moveHistory;
    if (history.length === 0) {
      const text = state.isVsAI ? '你執紅先走。' : '紅方先走，點棋子再點落點。';
      return { text, tone: 'normal', action };
    }
    const turn = state.isVsAI && state.currentPlayer === this.playerColor() ? '你' : side;
    // 執黑開局右側有兩顆鈕，320 寬的文字欄放不下「上一步：…」（會變三行），改寫「電腦：…」
    const last = canSwitchSide ? '電腦：' : '上一步：';
    return { text: `輪到${turn}，${last}${history[history.length - 1]}`, tone: 'normal', action, showsTurn: true };
  });

  /** 棋譜：每回合一列，紅方一步、黑方一步 */
  protected readonly historyRows = computed(() => {
    const history = this.moveHistory();
    const rows: { turn: number; red: string; black: string | null }[] = [];
    for (let i = 0; i < history.length; i += 2) {
      rows.push({ turn: i / 2 + 1, red: history[i], black: history[i + 1] ?? null });
    }
    return rows;
  });

  // 遊戲規則定義
  protected readonly gameRules: GameRule = {
    title: '中國象棋遊戲規則',
    rules: [
      '點擊選擇棋子，再點擊目標位置移動',
      '紅方先行，雙方輪流下棋',
      '將死對方，或讓對方無棋可走，就獲勝',
      '被將軍時只能走解將的棋；也不能走讓自己被將軍、或讓將帥直接照面的棋',
      '將/帥不能離開九宮格範圍',
      '兵/卒過河後可橫向移動',
      '馬走日字且不能蹩腿',
      '象/相走田字且不能過河',
      '車走直線，砲隔子吃棋',
      '對電腦時，訊息列的「難度」隨時可以換；開局可以按「改執黑」換邊，執黑時電腦先走',
      '悔棋：雙人退一步；對電腦退回你上一步之前。分出勝負後不能悔棋',
      '殘局分「殺局」「少子殺局」「得子」三種，在「選題」清單裡切換。殺局、少子殺局：在限定步數內將死對方（讓對方無棋可走也算）；不在解法裡的棋會退回，可以按「提示」看下一步，棋盤上會選好該走的那顆棋、標出落點',
      '得子：在 1 到 2 步內，不論對方怎麼應，吃子之後對方吃回來的要扣掉，扣完仍能多賺至少約一匹馬的子力；走完解法的最後一步就過關，不必將死。計算只看吃子，看不到更遠的反擊',
      '殺局題目取自 CCPD 實戰棋譜（Yu-Han Tseng、Bo-Nian Chen，2026，CC BY 4.0 授權），必勝解法由 xiangqi-coach 整理驗證（MIT 授權）；本站改為繁體並重新排序。少子殺局是本站自編；得子題的局面取自 CCPD，答案由本站計算',
      '記譜：紅方用中文數字，黑方用阿拉伯數字；同一路有兩顆同樣的棋時用「前」「後」區分（三顆用前、中、後）',
      '鍵盤：方向鍵移動，Enter 選子、落子',
    ],
  };

  /**
   * Angular 生命週期：元件初始化
   * 初始化遊戲狀態、設定 AI 引擎、設置事件監聽器
   */
  ngOnInit(): void {
    // 設定中國象棋 SEO
    this.seoService.updateSeoTags({
      title: '中國象棋',
      description: '線上中國象棋：雙人對戰、對電腦（XQWLight 引擎，簡單／中等／困難），還有殘局練習題（實戰殺局、少子殺局與得子），在限定步數內將死對方或贏得子力。',
      keywords: '中國象棋,象棋遊戲,線上象棋,象棋AI,Chinese Chess,策略遊戲,棋類遊戲,免費象棋',
      type: 'game',
      url: 'https://mtwmt.com/game/chinese-chess',
      canonical: 'https://mtwmt.com/game/chinese-chess',
    });

    this.resetGame();

    // 初始化為自動模式 (ChessDB優先 → XQWLight備用)
    this.chineseChessAiService.setAIMode('auto');

    // 初始化 AI 難度設定
    this.chineseChessAiService.setDifficulty(this.aiDifficulty());
  }

  /**
   * Angular 生命週期：元件銷毀
   * 作廢還沒算完的電腦走步
   */
  ngOnDestroy(): void {
    this.cancelPendingAI();
    clearTimeout(this.endgameTimer);
  }

  /**
   * 重置遊戲到初始狀態
   * 重新初始化棋盤、棋子位置和遊戲狀態
   */
  resetGame(): void {
    this.cancelPendingAI();
    if (this.mode() === 'endgame') {
      this.keepFocusOnBoard();
      this.loadPuzzle(this.puzzleIndex());
      return;
    }
    const newGameState = this.chineseChessService.initializeGameState();
    // 保留目前選的玩法（雙人或對電腦）
    this.gameState.set({ ...newGameState, isVsAI: this.gameState().board.length ? this.isVsAI() : newGameState.isVsAI });
    this.lastMove.set(null);
    this.feedback.set('');
    this.snapshots.set([]);
    this.lastSelectedPiece = null;
    // 玩家執黑時，電腦執紅先走
    if (this.isAITurn()) this.triggerAIMove();
  }

  /** 換邊並重新開局（只在玩家還沒走第一步時出現） */
  protected switchSide(): void {
    this.playerColor.set(oppositeColor(this.playerColor()));
    this.resetGame();
  }

  /** 悔棋：雙人退一步；對電腦退回玩家上一步之前，電腦還在思考就一併取消 */
  protected undoMove(): void {
    if (!this.canUndo()) return;
    this.cancelPendingAI();

    const snapshots = [...this.snapshots()];
    let target = snapshots.pop()!;
    if (this.isVsAI()) {
      while (target.currentPlayer !== this.playerColor()) target = snapshots.pop()!;
    }
    this.snapshots.set(snapshots);
    this.restoreSnapshot(target);
  }

  /** 把棋局還原成某個快照 */
  private restoreSnapshot(target: Snapshot): void {
    this.lastSelectedPiece = null;
    this.gameState.update((state) => ({
      ...state,
      board: target.board,
      currentPlayer: target.currentPlayer,
      moveHistory: target.moveHistory,
      status: target.status,
      selectedPiece: null,
      validMoves: [],
      aiState: { isThinking: false, thinkingText: '' },
    }));
    this.lastMove.set(target.lastMove);
    this.feedback.set('');
  }

  /** 走子前存下快照（service 會直接改棋盤，所以要深拷貝） */
  private saveSnapshot(state: GameState): void {
    const snapshot: Snapshot = {
      board: cloneBoard(state.board),
      currentPlayer: state.currentPlayer,
      moveHistory: state.moveHistory,
      status: state.status,
      lastMove: this.lastMove(),
    };
    this.snapshots.update((list) => [...list, snapshot]);
  }

  /**
   * 處理棋盤方格點擊事件
   * 根據當前狀態決定是選擇棋子還是執行移動
   * @param x 點擊位置的 x 座標 (0-8)
   * @param y 點擊位置的 y 座標 (0-9)
   */
  onSquareClick(x: number, y: number): void {
    if (this.gameOver() || !this.canInteract() || this.aiIsThinking()) return;

    // 新的動作蓋掉上一次的回饋（殘局的提示、走對了、走錯已退回也一樣）
    this.feedback.set('');
    this.endgameNote.set(null);
    const currentState = this.gameState();
    const piece = currentState.board[y][x];

    if (currentState.selectedPiece) {
      this.handleSelectedPieceClick(x, y, piece, currentState);
    } else {
      this.handleInitialPieceClick(piece);
    }
  }

  /**
   * 處理已有棋子被選中時的點擊事件
   * @param x 點擊位置的 x 座標
   * @param y 點擊位置的 y 座標
   * @param piece 點擊位置的棋子（可能為 null）
   * @param currentState 當前遊戲狀態
   */
  private handleSelectedPieceClick(
    x: number,
    y: number,
    piece: ChessPiece | null,
    currentState: GameState
  ): void {
    if (
      piece &&
      piece.color === currentState.currentPlayer &&
      piece !== currentState.selectedPiece
    ) {
      // 選擇新的己方棋子
      this.selectPiece(piece);
    } else if (this.isValidMove(x, y)) {
      // 移動棋子到有效位置
      this.makeMove(currentState.selectedPiece!.position, { x, y });
    } else {
      // 點擊無效位置，取消選擇
      this.deselectPiece();
      if (!piece || piece !== currentState.selectedPiece) {
        this.feedback.set('這步不能走，請重新選一顆棋子。');
      }
    }
  }

  /**
   * 處理初始狀態（無棋子被選中）時的點擊事件
   * @param piece 點擊位置的棋子（可能為 null）
   */
  private handleInitialPieceClick(piece: ChessPiece | null): void {
    const currentState = this.gameState();
    if (piece && piece.color === currentState.currentPlayer) {
      // 選擇己方棋子
      this.selectPiece(piece);
    }
  }

  /**
   * 選擇棋子並計算其可行移動
   * @param piece 要選擇的棋子
   */
  private selectPiece(piece: ChessPiece): void {
    const currentState = this.gameState();

    // 優化：僅清除上次選中的棋子，O(1) 而不是 O(90)
    if (this.lastSelectedPiece) {
      this.lastSelectedPiece.isSelected = false;
    }

    // 設定新選擇並計算可行移動
    piece.isSelected = true;
    this.lastSelectedPiece = piece;
    const validMoves = this.chineseChessService.getPossibleMoves(piece, currentState.board);

    this.gameState.set({
      ...currentState,
      selectedPiece: piece,
      validMoves,
    });
  }

  /**
   * 取消選擇當前棋子
   * 清除選擇狀態和可行移動列表
   */
  private deselectPiece(): void {
    const currentState = this.gameState();

    // 優化：使用追蹤的棋子引用
    if (this.lastSelectedPiece) {
      this.lastSelectedPiece.isSelected = false;
      this.lastSelectedPiece = null;
    }

    this.gameState.set({
      ...currentState,
      selectedPiece: null,
      validMoves: [],
    });
  }

  /**
   * 檢查指定座標是否為當前選中棋子的有效移動位置
   * @param x 目標位置的 x 座標
   * @param y 目標位置的 y 座標
   * @returns 是否為有效移動位置
   */
  protected isValidMove(x: number, y: number): boolean {
    return this.validMoves().some((move) => move.x === x && move.y === y);
  }

  /**
   * 執行棋子移動
   * 調用遊戲服務進行移動驗證和執行，然後處理移動結果
   * @param from 起始位置
   * @param to 目標位置
   */
  private makeMove(from: Position, to: Position): void {
    if (this.mode() === 'endgame') {
      this.makeEndgameMove(from, to);
      return;
    }
    const currentState = this.gameState();
    if (!currentState.board[from.y][from.x]) return;

    // 記譜要看走之前的盤面（同一路有幾顆、誰在前），所以在 service 改動棋盤之前先算
    const notation = moveNotation(currentState.board, from, to);
    this.saveSnapshot(currentState);
    const result: MoveResult = this.chineseChessService.makeMove(currentState, from, to);

    if (result.success) {
      this.processMoveResult(result, notation, from, to, currentState);
    } else {
      this.snapshots.update((list) => list.slice(0, -1));
    }
  }

  /**
   * 處理玩家移動後的結果
   * 更新遊戲狀態、切換玩家、檢查勝負、觸發 AI 移動
   * @param result 移動結果
   * @param notation 這一步的記譜（走之前算好）
   * @param from 起始位置
   * @param to 目標位置
   * @param currentState 當前遊戲狀態
   */
  private processMoveResult(
    result: MoveResult,
    notation: string,
    from: Position,
    to: Position,
    currentState: GameState
  ): void {
    const newHistory = [...currentState.moveHistory, notation];
    const nextPlayer = oppositeColor(currentState.currentPlayer);
    const gameResult = result.status;

    // 清除所有棋子的選擇狀態
    this.clearPieceSelections(currentState);

    // 更新遊戲狀態
    this.updateGameState(currentState, nextPlayer, newHistory, gameResult);
    this.lastMove.set({ from, to });

    // 如果是人機對戰且輪到 AI，觸發 AI 移動
    this.checkAndTriggerAIMove(gameResult.gameOver, currentState.isVsAI, nextPlayer);
  }

  private clearPieceSelections(currentState: GameState): void {
    currentState.board.flat().forEach((p) => {
      if (p) p.isSelected = false;
    });
  }

  private updateGameState(
    currentState: GameState,
    nextPlayer: PlayerColor,
    newHistory: string[],
    gameResult: GameResult
  ): void {
    this.gameState.set({
      ...currentState,
      currentPlayer: nextPlayer,
      selectedPiece: null,
      validMoves: [],
      moveHistory: newHistory,
      status: gameResult,
    });
  }

  private checkAndTriggerAIMove(gameOver: boolean, isVsAI: boolean, nextPlayer: PlayerColor): void {
    if (!gameOver && isVsAI && nextPlayer === this.aiColor()) {
      this.triggerAIMove();
    }
  }

  // ============ AI相關方法 ============
  toggleGameMode(): void {
    this.cancelPendingAI();
    const currentState = this.gameState();
    const newIsVsAI = !currentState.isVsAI;

    // Simply toggle the mode without resetting the game
    this.gameState.set({
      ...currentState,
      isVsAI: newIsVsAI,
      aiState: {
        isThinking: false,
        thinkingText: '',
      },
    });

    // 切到對電腦時，如果正好輪到電腦那一方，就讓電腦走
    if (
      newIsVsAI &&
      currentState.currentPlayer === this.aiColor() &&
      !currentState.status.gameOver
    ) {
      this.triggerAIMove();
    }
  }

  private async triggerAIMove(): Promise<void> {
    const currentState = this.gameState();
    debugLog('觸發AI移動，當前玩家:', currentState.currentPlayer);

    this.prepareAIThinking(currentState);

    this.cancelPendingAI();
    const turn = this.aiTurn;
    // 使用 setTimeout 添加延遲，模擬 AI 思考
    this.aiTimer = setTimeout(async () => {
      try {
        await this.executeAIMove(currentState, turn);
      } catch (error) {
        console.error('AI移動出錯:', error);
        if (turn === this.aiTurn) this.aiSurrender();
      }
    }, GAME_CONSTANTS.AI_THINKING_DELAY);
  }

  /**
   * 作廢還沒算完的電腦走步：重新開始、切換玩法、離開頁面時呼叫。
   * 引擎的計算無法中途停止，所以用編號判斷，算完時編號不同就丟棄結果
   */
  private cancelPendingAI(): void {
    this.aiTurn++;
    clearTimeout(this.aiTimer);
  }

  private prepareAIThinking(currentState: GameState): void {
    // 設置AI難度
    this.chineseChessAiService.setDifficulty(this.aiDifficulty());

    // 設置 AI 思考狀態
    this.gameState.set({
      ...currentState,
      aiState: {
        isThinking: true,
        thinkingText: this.chineseChessAiService.getThinkingDescription(),
      },
    });
  }

  private async executeAIMove(currentState: GameState, turn: number): Promise<void> {
    const aiMove = await this.chineseChessAiService.makeAIMove(currentState);
    if (turn !== this.aiTurn) return; // 這段期間棋局已重開或換了玩法

    if (aiMove) {
      debugLog('AI選擇移動:', aiMove);
      this.makeAIMove(aiMove.from, aiMove.to);
    } else {
      console.warn('AI無法找到有效移動，AI投降');
      this.aiSurrender();
    }
  }

  /** 電腦或殘局對方走子：不經過點選，直接走並記譜 */
  private makeAIMove(from: Position, to: Position): void {
    const currentState = this.gameState();
    const piece = currentState.board[from.y][from.x];
    if (!piece) return;

    const notation = moveNotation(currentState.board, from, to);
    this.saveSnapshot(currentState);
    const result: MoveResult = this.chineseChessService.makeMove(currentState, from, to);

    if (result.success) {
      this.processAIMoveResult(result, notation, piece, from, to, currentState);
    } else {
      this.snapshots.update((list) => list.slice(0, -1));
    }
  }

  private processAIMoveResult(
    result: MoveResult,
    notation: string,
    piece: ChessPiece,
    from: Position,
    to: Position,
    currentState: GameState
  ): void {
    if (result.status.gameOver && this.mode() !== 'endgame') this.focusRestartIfLost();
    // 清除選擇狀態
    this.clearPieceSelections(currentState);
    this.lastMove.set({ from, to });

    this.gameState.set({
      ...currentState,
      currentPlayer: oppositeColor(piece.color),
      selectedPiece: null,
      validMoves: [],
      moveHistory: [...currentState.moveHistory, notation],
      status: result.status,
      aiState: {
        isThinking: false,
        thinkingText: '',
      },
    });
  }

  private aiSurrender(): void {
    const currentState = this.gameState();
    debugLog('AI投降，遊戲結束');

    this.focusRestartIfLost();
    // 更新遊戲狀態，AI投降，紅方（玩家）獲勝
    this.gameState.set({
      ...currentState,
      status: {
        gameOver: true,
        winner: this.playerColor(),
        winReason: '電腦認輸',
        isInCheck: false,
        isSelfInCheck: false,
        isCheckmate: false,
        isStalemate: false,
      },
      aiState: {
        isThinking: false,
        thinkingText: '',
      },
    });
  }

  // 設置AI難度
  setAIDifficulty(difficulty: AIDifficulty): void {
    this.aiDifficulty.set(difficulty);
    // 真正傳遞難度設定給 AI 引擎
    this.chineseChessAiService.setDifficulty(difficulty);
    debugLog('AI難度設置為:', difficulty);
  }

  // 打開棋譜記錄彈窗
  openMoveHistoryModal(): void {
    this.isMoveHistoryModalOpen.set(true);
  }

  // 關閉棋譜記錄彈窗
  closeMoveHistoryModal(): void {
    this.isMoveHistoryModalOpen.set(false);
  }

  /**
   * 切換玩法：雙人與對電腦互換時棋局照舊；
   * 進殘局前把對局存起來，離開殘局時擺回來（換成離開時選的玩法），不會丟掉下到一半的棋
   */
  selectMode(next: GameMode): void {
    const previous = this.mode();
    if (next === previous) return;
    clearTimeout(this.endgameTimer);

    if (next === 'endgame') {
      this.saveCurrentGame();
      this.mode.set(next);
      this.pendingAutoOpenPuzzleList = true;
      this.enterEndgame();
      return;
    }
    this.pendingAutoOpenPuzzleList = false;
    this.isPuzzleListOpen.set(false);
    this.mode.set(next);
    if (previous === 'endgame') {
      this.restoreSavedGame(next === 'ai');
    } else {
      this.toggleGameMode();
    }
  }

  /** 在訊息列按一下，換下一個難度 */
  protected cycleDifficulty(): void {
    const index = DIFFICULTIES.findIndex((d) => d.value === this.aiDifficulty());
    this.setAIDifficulty(DIFFICULTIES[(index + 1) % DIFFICULTIES.length].value);
  }

  // ============ 進出殘局時保存對局 ============

  /** 把雙人／電腦對局整個存起來；電腦正在思考就先作廢，還原時再重新思考 */
  private saveCurrentGame(): void {
    this.cancelPendingAI();
    const state = this.gameState();
    this.savedGame.set({
      state: {
        ...state,
        board: cloneBoard(state.board),
        selectedPiece: null,
        validMoves: [],
        aiState: { isThinking: false, thinkingText: '' },
      },
      snapshots: this.snapshots(),
      lastMove: this.lastMove(),
      playerColor: this.playerColor(),
      flipped: this.flipped(),
    });
  }

  /** 離開殘局：擺回進殘局前的對局；輪到電腦就讓電腦接著想 */
  private restoreSavedGame(isVsAI: boolean): void {
    const saved = this.savedGame();
    this.savedGame.set(null);
    this.endgameNote.set(null);
    this.endgameBusy.set(false);
    if (!saved) {
      this.gameState.update((state) => ({ ...state, isVsAI }));
      this.resetGame();
      return;
    }
    this.lastSelectedPiece = null;
    this.playerColor.set(saved.playerColor);
    this.gameState.set({ ...saved.state, isVsAI });
    this.snapshots.set(saved.snapshots);
    this.lastMove.set(saved.lastMove);
    this.feedback.set('');
    if (this.isAITurn()) void this.triggerAIMove();
  }

  // ============ 殘局 ============

  /**
   * 進入殘局：第一次才載入題庫並讀進度（回到上次那一題，沒有紀錄就從第一題沒過關的開始）；
   * 之後再進來沿用記憶體裡的進度與題號
   */
  private enterEndgame(): void {
    this.cancelPendingAI();
    this.puzzleLoadFailures.set(0);
    this.puzzlesOffline.set(false);
    this.gameState.update((state) => ({
      ...state,
      isVsAI: false,
      selectedPiece: null,
      validMoves: [],
      aiState: { isThinking: false, thinkingText: '' },
    }));

    if (this.puzzles()) {
      this.loadPuzzle(this.puzzleIndex());
      this.maybeAutoOpenPuzzleList();
      return;
    }
    this.startLoadingPuzzles();
  }

  /**
   * 載入題庫；成功不論是第幾次都收下，失敗只認最後一次。
   * 收下之後的處理（讀進度、擺題）丟例外也走失敗流程，不會停在「載入題目中…」
   */
  private startLoadingPuzzles(): void {
    const attempt = ++this.puzzleLoadAttempt;
    this.puzzlesLoading.set(true);
    this.loadPuzzles()
      .then((puzzles) => this.onPuzzlesLoaded(puzzles))
      .catch((error: unknown) => this.onPuzzlesFailed(attempt, error));
  }

  /** 題庫第一次載入完成：讀進度，決定從哪個種類的哪一題開始 */
  private onPuzzlesLoaded(library: EndgameLibrary): void {
    if (this.library()) return; // 另一次進殘局已經載入、擺好題目了
    if (!library.kill.length) throw new Error('殘局題庫是空的');
    // 按了「重試」、焦點還在那顆按鈕上：它會換成「提示」「重來」，焦點交給同一個位置的第一顆
    const host = this.host.nativeElement;
    const refocus = !!host.querySelector('.message-actions')?.contains(host.ownerDocument.activeElement);
    this.library.set(library);

    try {
      const progress = loadEndgameProgress();
      // 認不得的 id 也留著：某一版暫時拿掉的題目，過關紀錄不能因此消失
      this.solvedIds.set(progress.solved);
      this.currentIds.set({ ...progress.kindCurrent, ...(progress.current ? { kill: progress.current } : {}) });
      this.kind.set(progress.kind && library[progress.kind].length ? progress.kind : 'kill');
      if (this.mode() === 'endgame') this.loadPuzzle(this.puzzleIndex());
    } catch (error) {
      // 資料有問題、擺不出題目：當作沒載入，交給失敗流程；重試時從頭再處理一次
      this.library.set(null);
      throw error;
    }
    this.puzzlesLoading.set(false);
    this.puzzlesOffline.set(false);

    if (this.mode() !== 'endgame') return; // 載入期間切走了就不擺
    if (this.maybeAutoOpenPuzzleList()) return;
    if (refocus) {
      afterNextRender(() => host.querySelector<HTMLElement>('.message-actions .btn')?.focus(), {
        injector: this.injector,
      });
    }
  }

  /**
   * 題庫載入失敗（或收下之後處理失敗）：只認最後一次。
   * 離線時不累計失敗次數，訊息請玩家連上網路再重試；有網路時才累計，第二次起給「重新整理」
   */
  private onPuzzlesFailed(attempt: number, error: unknown): void {
    console.error('殘局題庫載入失敗:', error);
    if (attempt !== this.puzzleLoadAttempt || this.puzzles()) return; // 晚到的舊失敗，或另一次已經載入成功
    this.pendingAutoOpenPuzzleList = false;
    this.puzzlesLoading.set(false);
    if (this.isOnline()) {
      this.puzzlesOffline.set(false);
      this.puzzleLoadFailures.update((count) => count + 1);
    } else {
      this.puzzlesOffline.set(true);
    }
    if (this.mode() === 'endgame') this.showPuzzlesFailed();
  }

  /** 題庫載入失敗：清空棋盤（不留舊棋局），訊息列給重試或重新整理 */
  private showPuzzlesFailed(): void {
    this.lastSelectedPiece = null;
    this.gameState.set({ ...initialState, board: emptyBoard(), isVsAI: false });
    this.snapshots.set([]);
    this.lastMove.set(null);
    this.feedback.set('');
  }

  /**
   * 訊息列的「重試」：同一顆按鈕在重試中標成 aria-disabled、按了不動作；
   * 重試還是失敗就變成「重新整理」，由玩家自己按（不自動重新整理）。
   * 顯示「重新整理」之後才斷線：按下去不重新整理（只會換成離線錯誤頁），改成離線訊息與「重試」
   */
  protected onRetryClick(): void {
    if (this.mode() !== 'endgame' || this.puzzles() || this.puzzlesLoading()) return;
    if (!this.needsReload()) {
      this.startLoadingPuzzles();
    } else if (this.isOnline()) {
      this.reloadPage();
    } else {
      this.puzzlesOffline.set(true);
    }
  }

  /** 擺出一道題 */
  private loadPuzzle(index: number): void {
    const puzzle = this.puzzles()?.[index];
    if (!puzzle) return;
    clearTimeout(this.endgameTimer);

    this.gameState.set({
      ...initialState,
      board: boardFromFen(puzzle.fen, puzzle.id),
      currentPlayer: puzzleFirst(puzzle),
      isVsAI: false,
    });
    this.snapshots.set([]);
    this.lastMove.set(null);
    this.feedback.set('');
    this.played.set([]);
    this.tacticDone.set(false);
    this.endgameNote.set(null);
    this.endgameBusy.set(false);
    this.lastSelectedPiece = null;
    this.currentIds.update((ids) => ({ ...ids, [this.kind()]: puzzle.id }));
    this.saveProgress();
  }

  private saveProgress(): void {
    const { kill, ...kindCurrent } = this.currentIds();
    saveEndgameProgress({ solved: [...this.solvedIds()], current: kill ?? null, kind: this.kind(), kindCurrent });
  }

  protected prevPuzzle(): void {
    if (!this.hasPrevPuzzle()) return;
    this.keepFocusOnBoard();
    this.loadPuzzle(this.filteredIndices()[this.filteredPosition() - 1]);
  }

  protected nextPuzzle(): void {
    if (!this.hasNextPuzzle()) return;
    this.keepFocusOnBoard();
    this.loadPuzzle(this.filteredIndices()[this.filteredPosition() + 1]);
  }

  /** 題目清單裡換種類（只是瀏覽）：生效中的種類帶回生效中的主題，其他種類從「全部」看起 */
  protected browseToKind(kind: EndgameKind): void {
    if (this.browseKind() === kind || !this.library()?.[kind].length) return;
    this.browseKind.set(kind);
    this.browseFilter.set(kind === this.kind() ? this.themeFilter() : 'all');
    this.scrollCurrentPuzzleIntoView();
  }

  /** 題目清單裡換主題（只是瀏覽）；0 題主題不切換 */
  protected browseToFilter(filter: EndgameFilter): void {
    if (this.browseFilter() === filter) return;
    const option = this.themeFilters().find((o) => o.value === filter);
    if (!option || option.count === 0) return;
    this.browseFilter.set(filter);
    this.scrollCurrentPuzzleIntoView();
  }

  /**
   * 電腦分出勝負之前呼叫：焦點所在的「難度」鈕會消失、「悔棋」會停用，焦點掉到 body 時交給「再來一局」。
   * 棋盤上的焦點由 GridNav 的 gridExit 處理
   */
  private focusRestartIfLost(): void {
    const host = this.host.nativeElement;
    const doc = host.ownerDocument;
    const pressed = doc.activeElement;
    if (!(pressed instanceof HTMLButtonElement) || !host.contains(pressed) || pressed.closest('.board')) return;
    afterNextRender(
      () => {
        const active = doc.activeElement;
        const gone = !pressed.isConnected || pressed.disabled;
        if (!active || active === doc.body || (active === pressed && gone)) {
          host.querySelector<HTMLElement>('.message-actions .btn')?.focus();
        }
      },
      { injector: this.injector }
    );
  }

  /**
   * 換題、重來之前呼叫：按下的那顆按鈕可能在換題後消失（訊息列換了一組按鈕，例如過關後的「下一題」「重來」），
   * 或變成停用（操作列換到第一題／最後一題），焦點會掉到 body。這時把焦點交給棋盤的 Tab 停留點，鍵盤使用者可以直接接著走；
   * 按鈕還在、還能按的就不動。從題目清單選題不經過這裡，彈窗關閉時會把焦點還給「選題」
   */
  private keepFocusOnBoard(): void {
    const host = this.host.nativeElement;
    const doc = host.ownerDocument;
    const pressed = doc.activeElement;
    if (!(pressed instanceof HTMLElement) || !host.contains(pressed)) return;
    afterNextRender(
      () => {
        const active = doc.activeElement;
        const gone = !pressed.isConnected || (pressed instanceof HTMLButtonElement && pressed.disabled);
        const lost = !active || active === doc.body || (active === pressed && gone);
        if (lost) host.querySelector<HTMLElement>('.board .point[tabindex="0"]')?.focus();
      },
      { injector: this.injector }
    );
  }

  /** 從其他玩法切進殘局後自動打開題目清單；若畫面上已有其他彈窗（例如規則）或已離開殘局就略過 */
  private maybeAutoOpenPuzzleList(): boolean {
    if (!this.pendingAutoOpenPuzzleList) return false;
    this.pendingAutoOpenPuzzleList = false;
    if (this.mode() !== 'endgame' || !this.puzzles()) return false;
    if (this.host.nativeElement.ownerDocument.querySelector('dialog[open]')) return false;
    this.openPuzzleList();
    return true;
  }

  /** 打開題目清單：從生效中的種類與主題看起，捲到目前這一題：放在可視範圍中間，前後的題目也看得到，不會貼在上下緣（清單頭尾的題目捲不到中間，以邊距為準） */
  protected openPuzzleList(): void {
    if (!this.puzzles()) return;
    this.browseKind.set(this.kind());
    this.browseFilter.set(this.themeFilter());
    this.isPuzzleListOpen.set(true);
    this.scrollCurrentPuzzleIntoView();
  }

  /** 將目前這一題捲到彈窗可視範圍中間（扣掉頂端固定篩選列高度，避免被篩選列遮住） */
  private scrollCurrentPuzzleIntoView(): void {
    afterNextRender(
      () => {
        const current = this.host.nativeElement.querySelector<HTMLElement>('.puzzle-item--current');
        if (!current) {
          // 瀏覽的範圍裡沒有停著的題：從頭看
          const list = this.host.nativeElement.querySelector<HTMLElement>('app-endgame-puzzle-list .modal-body');
          if (list) list.scrollTop = 0;
          return;
        }
        current.scrollIntoView({ block: 'center' });
        const body = current.closest<HTMLElement>('.modal-body');
        const filters = body?.querySelector<HTMLElement>('.puzzle-filters');
        if (!body || !filters || body.clientHeight <= 0 || filters.offsetHeight <= 0) return;
        const bodyRect = body.getBoundingClientRect();
        const filtersRect = filters.getBoundingClientRect();
        const curRect = current.getBoundingClientRect();
        const stickyHeight = Math.max(0, filtersRect.bottom - bodyRect.top);
        const visibleHeight = body.clientHeight - stickyHeight;
        const targetTop = stickyHeight + Math.max(8, (visibleHeight - curRect.height) / 2);
        const delta = curRect.top - bodyRect.top - targetTop;
        body.scrollTop = Math.max(0, body.scrollTop + delta);
      },
      { injector: this.injector }
    );
  }

  protected closePuzzleList(): void {
    this.isPuzzleListOpen.set(false);
  }

  /** 選了題，清單裡正在看的種類與主題才生效 */
  protected choosePuzzle(index: number): void {
    this.isPuzzleListOpen.set(false);
    this.kind.set(this.browseKind());
    this.themeFilter.set(this.browseFilter());
    this.loadPuzzle(index);
  }

  /** 殘局的訊息列：載入失敗、過關、對錯回饋與提示、題目目標 */
  private endgameMessage(state: GameState): Message {
    const puzzle = this.puzzle();
    if (!puzzle) {
      const failed = this.puzzleLoadFailures() > 0 || this.puzzlesOffline();
      // 重試中保留同一顆按鈕（aria-disabled），焦點才不會掉到 body
      if (this.puzzlesLoading() || !failed) return { text: '載入題目中…', tone: 'normal', action: failed ? 'retry' : null };
      if (this.puzzlesOffline()) return { text: PUZZLES_LOAD_OFFLINE, tone: 'danger', action: 'retry' };
      return { text: this.needsReload() ? PUZZLES_LOAD_FAILED_AGAIN : PUZZLES_LOAD_FAILED, tone: 'danger', action: 'retry' };
    }
    const first = puzzleFirst(puzzle);
    if (this.tacticDone() || (state.status.gameOver && state.status.winner === first)) {
      const gained = this.solvedDetail(puzzle, state);
      const text = this.hasNextPuzzle() ? `過關！${gained}` : `過關！${gained ? gained + '。' : ''}這是最後一題。`;
      return { text, tone: 'success', action: this.hasNextPuzzle() ? 'next' : 'puzzle' };
    }
    if (state.status.gameOver) return { text: '沒有過關，按「重來」再試一次。', tone: 'danger', action: 'puzzle' };
    const note = this.endgameNote();
    if (note) return { ...note, action: 'puzzle' };
    if (this.feedback()) return { text: this.feedback(), tone: 'normal', action: 'puzzle' };
    const side = first === PlayerColor.RED ? '紅先' : '黑先';
    // 走過之後寫剩下幾步，不再回到總手數（數字前後是不換行空格，數字和「步」不會被拆到兩行）
    const goal = this.played().length ? `還剩 ${this.movesLeft(puzzle)} 步` : `${puzzle.moves} 步內${ENDGAME_GOAL[this.kind()]}`;
    // 得子的主題是兵種組合，對玩家沒有意義，只寫種類
    const title = this.kind() === 'tactic' ? endgameKindLabel('tactic') : `${endgameKindLabel(this.kind())}・${puzzle.theme}`;
    return { text: `${title}：${side}，${goal}`, tone: 'normal', action: 'puzzle' };
  }

  /**
   * 過關訊息「過關！」後面接的字：
   * 得子寫得到什麼（走完解法末端）、途中將死就寫將死；少子殺局寫殺法名稱；殺局寫將死或困斃
   */
  private solvedDetail(puzzle: EndgamePuzzle, state: GameState): string {
    const ending = state.status.winReason === REASON_STALEMATE ? '困斃' : '將死';
    switch (this.kind()) {
      case 'tactic':
        if (this.tacticDone()) return puzzle.gain ? `得${puzzle.gain}` : '';
        return ending;
      case 'basic':
        return mateName(puzzle) || ending;
      default:
        return ending;
    }
  }

  /** 玩家還剩幾步（對方應著不算） */
  private movesLeft(puzzle: EndgamePuzzle): number {
    return puzzle.moves - Math.ceil(this.played().length / 2);
  }

  /**
   * 殘局走一步：直接將死（或困斃）對方就過關；否則要在題庫的必勝變化裡，
   * 走對了對方照解法應著，走錯就讓玩家看一眼再退回
   */
  private makeEndgameMove(from: Position, to: Position): void {
    const puzzle = this.puzzle();
    const currentState = this.gameState();
    if (!puzzle || !currentState.board[from.y][from.x]) return;

    const move = toIccs(from, to);
    const options = nextMoves(puzzle.lines, this.played());

    const notation = moveNotation(currentState.board, from, to);
    this.saveSnapshot(currentState);
    const result: MoveResult = this.chineseChessService.makeMove(currentState, from, to);
    if (!result.success) {
      this.snapshots.update((list) => list.slice(0, -1));
      return;
    }
    this.processMoveResult(result, notation, from, to, currentState);
    this.endgameNote.set(null);

    const won = result.status.gameOver && result.status.winner === puzzleFirst(puzzle);
    // 得子：走完解法的最後一步（對方在解法裡沒有應著）就過關；殺局的解法一定以將死結尾，由 won 判斷
    const tacticEnd =
      this.kind() === 'tactic' && options.has(move) && nextMoves(puzzle.lines, [...this.played(), move]).size === 0;
    if (won || tacticEnd) {
      this.tacticDone.set(!won);
      this.markPuzzleSolved(puzzle);
    } else if (options.has(move)) {
      this.played.update((list) => [...list, move]);
      this.endgameBusy.set(true);
      this.endgameTimer = setTimeout(() => this.replyEndgameMove(puzzle), ENDGAME_REPLY_DELAY);
    } else {
      // 退回前（棋子還在走錯的位置）先說不在解法裡，退回時才換成「已退回」
      this.endgameBusy.set(true);
      this.endgameNote.set({ text: ENDGAME_WRONG_MOVE, tone: 'danger' });
      this.endgameTimer = setTimeout(() => this.revertEndgameMove(), ENDGAME_REVERT_DELAY);
    }
  }

  /** 對方照解法應著：有多種應法時挑撐最久的 */
  private replyEndgameMove(puzzle: EndgamePuzzle): void {
    const replies = [...nextMoves(puzzle.lines, this.played())].sort((a, b) => b[1] - a[1]);
    this.endgameBusy.set(false);
    if (!replies.length) return;

    const [reply] = replies[0];
    const { from, to } = fromIccs(reply);
    this.makeAIMove(from, to);
    this.played.update((list) => [...list, reply]);
    this.endgameNote.set({ text: `走對了，還剩 ${this.movesLeft(puzzle)} 步。`, tone: 'success' });
  }

  /** 走錯：退回這一步之前，訊息改成「已退回」，留到玩家下一個動作 */
  private revertEndgameMove(): void {
    const snapshots = [...this.snapshots()];
    const target = snapshots.pop();
    this.endgameBusy.set(false);
    if (!target) return;
    this.snapshots.set(snapshots);
    this.restoreSnapshot(target);
    this.endgameNote.set({ text: ENDGAME_WRONG_MOVE_REVERTED, tone: 'danger' });
  }

  private markPuzzleSolved(puzzle: EndgamePuzzle): void {
    if (!this.solvedIds().includes(puzzle.id)) this.solvedIds.update((ids) => [...ids, puzzle.id]);
    this.saveProgress();
  }

  /** 提示：選好解法的下一步那顆棋、只標出該走到的那一點，訊息列寫出記譜；有多個必勝著法時挑最快取勝的 */
  protected showEndgameHint(): void {
    const puzzle = this.puzzle();
    if (!puzzle || !this.canInteract() || this.gameOver() || this.tacticDone()) return;
    const best = [...nextMoves(puzzle.lines, this.played())].sort((a, b) => a[1] - b[1])[0];
    if (!best) return;
    const { from, to } = fromIccs(best[0]);
    const board = this.gameState().board;
    const piece = board[from.y][from.x];
    if (!piece) return;
    const notation = moveNotation(board, from, to);
    this.feedback.set('');
    this.selectPiece(piece);
    this.endgameNote.set({ text: `提示：${notation}`, tone: 'normal', hint: to });
  }
}
