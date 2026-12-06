import { ChangeDetectionStrategy, Component, OnInit, OnDestroy, signal, computed, inject } from '@angular/core';
import { GameHeader, GameRule } from '../shared/components/game-header/game-header';
import { Icon } from '../shared/components/icon/icon';
import { GridNav } from '../shared/directives/grid-nav';
import { Modal } from '../shared/components/modal/modal.component';
import { ChineseChessService, initialState } from './chinese-chess.service';
import { ChineseChessAiService } from './chinese-chess-ai.service';
import { SeoService } from '../shared/services/seo.service';
import {
  ChessPiece,
  PieceType,
  PlayerColor,
  Position,
  GameState,
  MoveResult,
  GameResult,
} from './chinese-chess-piece.interface';
import { GAME_CONSTANTS } from './utils/chinese-chess-config';

type Opponent = 'pvp' | 'easy' | 'medium' | 'hard';
type AIDifficulty = Exclude<Opponent, 'pvp'>;

/** 對手分段選擇的選項 */
const OPPONENTS: readonly { value: Opponent; label: string }[] = [
  { value: 'pvp', label: '雙人' },
  { value: 'easy', label: '簡單' },
  { value: 'medium', label: '中等' },
  { value: 'hard', label: '困難' },
];

/** 斜著走的棋子：記譜時「進／退」後面寫落點路數 */
const DIAGONAL_PIECES: ReadonlySet<PieceType> = new Set([PieceType.HORSE, PieceType.ELEPHANT, PieceType.ADVISOR]);

const CHINESE_NUMERALS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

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

/** 訊息列右側的按鈕：再來一局，或開局時換邊 */
type MessageAction = 'restart' | 'side' | null;

function oppositeColor(color: PlayerColor): PlayerColor {
  return color === PlayerColor.RED ? PlayerColor.BLACK : PlayerColor.RED;
}

/** 深拷貝棋盤：service 走子會直接改棋盤與棋子物件，快照要先複製 */
function cloneBoard(board: (ChessPiece | null)[][]): (ChessPiece | null)[][] {
  return board.map((row) => row.map((p) => (p ? { ...p, position: { ...p.position }, isSelected: false } : null)));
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
  /** 上一步的起點或終點 */
  lastMove: boolean;
}

@Component({
  selector: 'app-chinese-chess',
  imports: [GameHeader, GridNav, Icon, Modal],
  templateUrl: './chinese-chess.html',
  styleUrl: './chinese-chess.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChineseChess implements OnInit, OnDestroy {
  private chineseChessService = inject(ChineseChessService);
  private chineseChessAiService = inject(ChineseChessAiService);
  private seoService = inject(SeoService);
  private lastSelectedPiece: ChessPiece | null = null;

  protected gameState = signal<GameState>(initialState);

  // 遊戲狀態相關
  protected board = computed(() => this.gameState().board); // 9x10 棋盤陣列，存放所有棋子位置
  protected currentPlayer = computed(() => this.gameState().currentPlayer); // 當前輪到的玩家 (紅方/黑方)
  protected selectedPiece = computed(() => this.gameState().selectedPiece); // 目前選中的棋子
  protected validMoves = computed(() => this.gameState().validMoves); // 選中棋子的有效移動位置
  protected moveHistory = computed(() => this.gameState().moveHistory); // 移動歷史記錄 (棋譜)

  // 遊戲結束狀態
  protected gameOver = computed(() => this.gameState().status.gameOver); // 遊戲是否結束
  protected winner = computed(() => this.gameState().status.winner); // 獲勝者 (紅方/黑方/null)

  // 將軍相關狀態
  protected isInCheck = computed(() => this.gameState().status.isInCheck); // 對方是否被將軍
  protected isCheckmate = computed(() => this.gameState().status.isCheckmate); // 是否將死
  protected isStalemate = computed(() => this.gameState().status.isStalemate); // 是否困斃/和棋
  protected isSelfInCheck = computed(() => this.gameState().status.isSelfInCheck); // 當前玩家是否被將軍

  // 顯示相關
  protected currentPlayerDisplay = computed(() =>
    this.currentPlayer() === PlayerColor.RED ? '紅方' : '黑方'
  ); // 當前玩家的中文顯示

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
  protected readonly flipped = computed(() => this.isVsAI() && this.playerColor() === PlayerColor.BLACK);

  /** 悔棋用：每一步走之前的快照，重新開始時清空 */
  private readonly snapshots = signal<readonly Snapshot[]>([]);

  // API Key Modal (保留以後可能用到)

  // 棋譜彈窗控制
  protected isMoveHistoryModalOpen = signal(false); // 棋譜記錄彈窗是否開啟

  // 互動控制
  protected isAITurn = computed(
    () => this.isVsAI() && this.currentPlayer() === this.aiColor() && !this.gameOver()
  ); // 是否輪到 AI 下棋

  protected canInteract = computed(
    () => !this.isVsAI() || this.currentPlayer() === this.playerColor()
  ); // 玩家是否可以點擊棋盤 (非 AI 回合)

  /** 雙人退一步；對電腦退回玩家上一步之前（連同電腦的回應） */
  protected readonly canUndo = computed(() => {
    const snapshots = this.snapshots();
    if (!this.isVsAI()) return snapshots.length > 0;
    return snapshots.some((snap) => snap.currentPlayer === this.playerColor());
  });

  protected readonly PlayerColor = PlayerColor;

  // ── 畫面 ──
  protected readonly opponents = OPPONENTS;
  protected readonly boardLines = BOARD_LINES;
  /** 棋盤上下緣的路數：一般黑方在上；翻轉後紅方在上，畫面上的排列剛好相同，只是分屬的一方對調 */
  protected readonly topFiles = computed(() => (this.flipped() ? [...RED_FILES].reverse() : BLACK_FILES));
  protected readonly bottomFiles = computed(() => (this.flipped() ? [...BLACK_FILES].reverse() : RED_FILES));

  /** 上一步的起點與終點，用來畫四個小角框 */
  private readonly lastMove = signal<{ from: Position; to: Position } | null>(null);
  /** 走法不成立時的回饋，下一次操作就清掉 */
  private readonly feedback = signal('');

  protected readonly opponent = computed<Opponent>(() => (this.isVsAI() ? this.aiDifficulty() : 'pvp'));

  /** 回合指示：對電腦時，黑方顯示「電腦走」 */
  protected readonly turnText = computed(() => {
    if (this.gameOver()) return '對局結束';
    if (this.isVsAI() && this.currentPlayer() === this.aiColor()) return '電腦走';
    return this.currentPlayer() === PlayerColor.RED ? '紅方走' : '黑方走';
  });

  protected readonly points = computed<PointView[]>(() => {
    const state = this.gameState();
    const selected = state.selectedPiece;
    const last = this.lastMove();
    const isTarget = (x: number, y: number) => state.validMoves.some((m) => m.x === x && m.y === y);
    const isLast = (x: number, y: number) =>
      !!last && ((last.from.x === x && last.from.y === y) || (last.to.x === x && last.to.y === y));

    const points = state.board.flatMap((row, y) =>
      row.map((piece, x) => {
        const target = isTarget(x, y);
        const symbol = piece ? this.chineseChessService.getPieceSymbol(piece) : '';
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
          lastMove: isLast(x, y),
        };
      })
    );
    // 翻轉棋盤：依列排列的格子倒過來就是轉 180 度
    return this.flipped() ? points.reverse() : points;
  });

  /** 訊息列：結束、電腦思考、操作回饋、將軍、上一步，依序優先 */
  protected readonly message = computed<{ text: string; tone: 'normal' | 'danger' | 'success'; action: MessageAction }>(() => {
    const state = this.gameState();
    const { status } = state;
    if (status.gameOver) {
      if (!status.winner) return { text: `和棋${status.winReason && status.winReason !== '和棋' ? '：' + status.winReason : ''}`, tone: 'normal', action: 'restart' };
      const side = status.winner === PlayerColor.RED ? '紅方' : '黑方';
      const lost = state.isVsAI && status.winner === this.aiColor();
      return { text: `${side}勝${status.winReason ? '：' + status.winReason : ''}`, tone: lost ? 'danger' : 'success', action: 'restart' };
    }
    if (state.aiState.isThinking) return { text: '電腦思考中…', tone: 'normal', action: null };
    if (this.feedback()) return { text: this.feedback(), tone: 'normal', action: null };
    if (status.isInCheck || status.isSelfInCheck) {
      const humanInCheck = state.isVsAI && state.currentPlayer === this.playerColor();
      return { text: humanInCheck ? '被將軍了，要先解將。' : '將軍！', tone: 'danger', action: null };
    }
    const history = state.moveHistory;
    // 對電腦、玩家還沒走第一步時，可以換邊
    const canSwitchSide = state.isVsAI && !this.snapshots().some((snap) => snap.currentPlayer === this.playerColor());
    if (history.length === 0) {
      const text = state.isVsAI ? '你執紅先走，點棋子再點落點。' : '紅方先走，點棋子再點落點。';
      return { text, tone: 'normal', action: canSwitchSide ? 'side' : null };
    }
    const last = `上一步：${history[history.length - 1]}`;
    return { text: canSwitchSide ? `電腦先走，${last}` : last, tone: 'normal', action: canSwitchSide ? 'side' : null };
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
      '對電腦時，開局可以按「改執黑」換邊；執黑時電腦先走',
      '悔棋：雙人退一步；對電腦退回你上一步之前',
      '記譜：紅方用中文數字，黑方用阿拉伯數字',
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
      description: '經典中國象棋對弈平台！完整實作象棋規則,搭載專業XQWLight引擎AI,支援多種難度。體驗真實的中國象棋對戰,支援人人對戰和人機對戰模式。',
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
  }

  /**
   * 重置遊戲到初始狀態
   * 重新初始化棋盤、棋子位置和遊戲狀態
   */
  resetGame(): void {
    this.cancelPendingAI();
    const newGameState = this.chineseChessService.initializeGameState();
    // 保留目前選的對手（雙人或對電腦）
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

    this.lastSelectedPiece = null;
    this.chineseChessService.clearCaches();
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

    this.feedback.set('');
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
    const currentState = this.gameState();
    const piece = currentState.board[from.y][from.x];
    if (!piece) return;

    this.saveSnapshot(currentState);
    const result: MoveResult = this.chineseChessService.makeMove(currentState, from, to);

    if (result.success) {
      this.processMoveResult(result, piece, from, to, currentState);
    } else {
      this.snapshots.update((list) => list.slice(0, -1));
    }
  }

  /**
   * 處理玩家移動後的結果
   * 更新遊戲狀態、切換玩家、檢查勝負、觸發 AI 移動
   * @param result 移動結果
   * @param piece 移動的棋子
   * @param from 起始位置
   * @param to 目標位置
   * @param currentState 當前遊戲狀態
   */
  private processMoveResult(
    result: MoveResult,
    piece: ChessPiece,
    from: Position,
    to: Position,
    currentState: GameState
  ): void {
    // 更新移動歷史（生成棋譜記錄）
    const moveNotation = this.generateMoveNotation(piece, from, to, result.captured);
    const newHistory = [...currentState.moveHistory, moveNotation];

    // 切換到下一個玩家
    const nextPlayer = this.getNextPlayer(currentState.currentPlayer);

    // 評估移動後的遊戲狀態（將軍、將死、和棋等）
    const gameResult = this.evaluateGameResult(result, currentState);

    // 清除所有棋子的選擇狀態
    this.clearPieceSelections(currentState);

    // 更新遊戲狀態
    this.updateGameState(currentState, nextPlayer, newHistory, gameResult);
    this.lastMove.set({ from, to });

    // 如果是人機對戰且輪到 AI，觸發 AI 移動
    this.checkAndTriggerAIMove(gameResult.gameOver, currentState.isVsAI, nextPlayer);
  }

  private getNextPlayer(currentPlayer: PlayerColor): PlayerColor {
    return currentPlayer === PlayerColor.RED ? PlayerColor.BLACK : PlayerColor.RED;
  }

  private evaluateGameResult(result: MoveResult, currentState: GameState): GameResult {
    return result.status;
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

  private generateMoveNotation(
    piece: ChessPiece,
    from: Position,
    to: Position,
    captured?: ChessPiece
  ): string {
    if (!piece) return '';

    const pieceSymbol = this.chineseChessService.getPieceSymbol(piece);
    const file = this.getFileNumber(piece.color, from.x);
    const action = this.getMoveAction(piece, from, to);

    return `${pieceSymbol}${this.formatNumber(piece.color, file)}${action}`;
  }

  /** 記譜數字：紅方用中文數字，黑方用阿拉伯數字（例如「炮二平五」「砲8平5」） */
  private formatNumber(color: PlayerColor, n: number): string {
    if (color === PlayerColor.BLACK) return String(n);
    return n >= 1 && n <= 9 ? CHINESE_NUMERALS[n - 1] : String(n);
  }

  private getFileNumber(color: PlayerColor, x: number): number {
    return color === PlayerColor.RED ? 9 - x : x + 1;
  }

  private getMoveAction(piece: ChessPiece, from: Position, to: Position): string {
    const { color } = piece;
    const rank = to.y - from.y;
    const toFile = this.getFileNumber(color, to.x);

    if (rank === 0) {
      // 平移
      return '平' + this.formatNumber(color, toFile);
    }

    // 進退：直走的棋子寫走幾步；馬、象、士斜走，寫落點的路數（例如「馬二進三」）
    const direction = this.isMoveForward(color, rank) ? '進' : '退';
    const movesDiagonally = DIAGONAL_PIECES.has(piece.type);
    return direction + this.formatNumber(color, movesDiagonally ? toFile : Math.abs(rank));
  }

  private isMoveForward(color: PlayerColor, rank: number): boolean {
    return (color === PlayerColor.RED && rank < 0) || (color === PlayerColor.BLACK && rank > 0);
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
    console.log('🤖 觸發AI移動，當前玩家:', currentState.currentPlayer);

    this.prepareAIThinking(currentState);

    this.cancelPendingAI();
    const turn = this.aiTurn;
    // 使用 setTimeout 添加延遲，模擬 AI 思考
    this.aiTimer = setTimeout(async () => {
      try {
        await this.executeAIMove(currentState, turn);
      } catch (error) {
        console.error('🤖 AI移動出錯:', error);
        if (turn === this.aiTurn) this.aiSurrender();
      }
    }, GAME_CONSTANTS.AI_THINKING_DELAY);
  }

  /**
   * 作廢還沒算完的電腦走步：重新開始、切換對手、離開頁面時呼叫。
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
    if (turn !== this.aiTurn) return; // 這段期間棋局已重開或換了對手

    if (aiMove) {
      console.log('🤖 AI選擇移動:', aiMove);
      this.makeAIMove(aiMove.from, aiMove.to);
    } else {
      console.warn('🤖 AI無法找到有效移動，AI投降');
      this.aiSurrender();
    }
  }

  private makeAIMove(from: Position, to: Position): void {
    const currentState = this.gameState();
    const piece = currentState.board[from.y][from.x];
    if (!piece) return;

    this.saveSnapshot(currentState);
    const result: MoveResult = this.chineseChessService.makeMove(currentState, from, to);

    if (result.success) {
      this.processAIMoveResult(result, piece, from, to, currentState);
    } else {
      this.snapshots.update((list) => list.slice(0, -1));
    }
  }

  private processAIMoveResult(
    result: MoveResult,
    piece: ChessPiece,
    from: Position,
    to: Position,
    currentState: GameState
  ): void {
    // 更新移動歷史
    const moveNotation = this.generateMoveNotation(piece, from, to, result.captured);
    const newHistory = [...currentState.moveHistory, moveNotation];

    // 切換玩家 (和普通移動邏輯一致)
    const nextPlayer = this.getNextPlayer(piece.color);

    // 檢查遊戲狀態
    const gameResult = this.evaluateGameResult(result, currentState);
    const winner = result.status.winner;

    // 清除選擇狀態
    this.clearPieceSelections(currentState);
    this.lastMove.set({ from, to });

    this.gameState.set({
      ...currentState,
      currentPlayer: nextPlayer,
      selectedPiece: null,
      validMoves: [],
      moveHistory: newHistory,
      status: gameResult,
      aiState: {
        isThinking: false,
        thinkingText: '',
      },
    });
  }

  private aiSurrender(): void {
    const currentState = this.gameState();
    console.log('🤖 AI投降，遊戲結束');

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
    console.log('🤖 AI難度設置為:', difficulty);
  }

  // 打開棋譜記錄彈窗
  openMoveHistoryModal(): void {
    this.isMoveHistoryModalOpen.set(true);
  }

  // 關閉棋譜記錄彈窗
  closeMoveHistoryModal(): void {
    this.isMoveHistoryModalOpen.set(false);
  }

  // 選擇對手（整合模式切換和難度設定）
  selectMode(mode: Opponent): void {
    if (mode === 'pvp') {
      // 切換到雙人模式
      if (this.isVsAI()) {
        this.toggleGameMode();
      }
    } else {
      // 切換到 AI 模式並設定難度
      if (!this.isVsAI()) {
        this.toggleGameMode();
      }
      this.setAIDifficulty(mode);
    }
  }
}
