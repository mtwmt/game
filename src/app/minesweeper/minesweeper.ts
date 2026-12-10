import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { GameHeader } from '../shared/components/game-header/game-header';
import { MinesweeperService } from './minesweeper.service';
import { SeoService } from '../shared/services/seo.service';
import {
  Position,
  GameStatus,
  Difficulty,
  GameRule,
} from './minesweeper.interface';
import { getDifficultyConfigs } from './utils/minesweeper-config';
import { CellView, getCellView } from './utils/minesweeper-cell-view';
import { Icon, IconName } from '../shared/components/icon/icon';
import { GridNav } from '../shared/directives/grid-nav';
import { recordOnFinish } from '../shared/utils/records';

/** 剩餘地雷數顯示位數 */
const REMAINING_MINES_DIGITS = 3;

/** 記住上次選的難度；第一次來預設初級 */
const DIFFICULTY_STORAGE_KEY = 'minesweeper-difficulty';
const DEFAULT_DIFFICULTY = Difficulty.BEGINNER;
const SAVABLE_DIFFICULTIES: readonly string[] = [Difficulty.BEGINNER, Difficulty.INTERMEDIATE, Difficulty.EXPERT];

@Component({
  selector: 'app-minesweeper',
  standalone: true,
  imports: [GameHeader, GridNav, Icon],
  templateUrl: './minesweeper.html',
  styleUrl: './minesweeper.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:visibilitychange)': 'onVisibilityChange()' },
})
export class Minesweeper implements OnInit, OnDestroy {
  private minesweeperService = inject(MinesweeperService);
  private platformId = inject(PLATFORM_ID);
  private seoService = inject(SeoService);

  /** 規則彈窗開著（計時要暫停） */
  private rulesOpen = false;

  // 計算屬性
  protected readonly gameState = this.minesweeperService.gameState;
  protected readonly GameStatus = GameStatus;
  protected readonly Difficulty = Difficulty;

  // 動態難度配置
  protected readonly difficultyConfigs = computed(() => {
    return getDifficultyConfigs(this.isMobile(), this.getScreenWidth(), this.getScreenHeight());
  });

  // 難度選項（分段按鈕）
  protected readonly difficultyOptions = [
    Difficulty.BEGINNER,
    Difficulty.INTERMEDIATE,
    Difficulty.EXPERT,
  ] as const;

  // 設備類型檢測
  protected readonly isMobile = signal(this.checkIsMobile());

  // 棋盤只在瀏覽器渲染：伺服器無法得知裝置尺寸，避免 SSR 輸出錯誤尺寸的棋盤
  // 造成手機首屏閃現桌機棋盤，以及 hydration 前操作導致殘留格子
  protected readonly isBoardReady = signal(false);

  constructor() {
    afterNextRender(() => this.isBoardReady.set(true));
  }

  // 手機版操作模式：挖掘或標旗
  protected gameMode = signal<'dig' | 'flag'>('dig');

  // 遊戲規則 - 根據設備類型動態生成
  protected readonly gameRules = computed<GameRule>(() => {
    const baseRules = [
      '點擊格子來揭開它們，避免點到地雷',
      '數字表示該格子周圍8格中地雷的數量',
    ];

    const controlRules = this.isMobile()
      ? [
          '用棋盤下方的「翻開／插旗」切換點擊的作用',
          '翻開：點擊揭開格子',
          '插旗：點擊標記／取消標記地雷',
        ]
      : [
          '左鍵點擊揭開格子',
          '右鍵點擊標記/取消標記地雷',
        ];

    const endRules = [
      '鍵盤：方向鍵移動，Enter 翻開，F 插旗',
      '數字周圍的旗子插滿後，點那個數字可一次翻開周圍其餘格子',
      '揭開所有非地雷格子即可獲勝',
      '點到地雷就會失敗',
      '第一次點擊保證不會踩到地雷',
      '旗標數量不能超過地雷總數',
    ];

    return {
      title: '踩地雷遊戲規則',
      rules: [...baseRules, ...controlRules, ...endRules],
    };
  });

  // 計算剩餘地雷數
  protected readonly remainingMines = computed(() => {
    return this.minesweeperService.getRemainingMineCount();
  });

  // 計算遊戲時間格式化
  protected readonly formattedTime = computed(() => formatClock(this.gameState().gameTime));

  // 最佳時間：依盤面大小與地雷數分開記（手機與桌機的盤面不同）
  protected readonly record = recordOnFinish(
    () => this.gameState().gameStatus === GameStatus.WON,
    () => {
      const { width, height, mineCount } = this.gameState();
      return `minesweeper:${width}x${height}:${mineCount}`;
    },
    () => this.gameState().gameTime,
    'lower'
  );
  protected readonly bestTimeText = computed(() => {
    const best = this.record()?.previous;
    return best === null || best === undefined ? null : formatClock(best);
  });

  // 計算所有格子的顯示資料（內容、樣式、無障礙標籤）
  protected readonly cellViews = computed<CellView[][]>(() => {
    const { board, gameStatus, triggeredMinePosition } = this.gameState();
    return board.map((row) =>
      row.map((cell) => getCellView(cell, gameStatus, triggeredMinePosition))
    );
  });

  // 剩餘地雷數，固定三位數顯示
  protected readonly remainingMinesText = computed(() =>
    String(this.remainingMines()).padStart(REMAINING_MINES_DIGITS, '0')
  );

  // 中央重新開始按鈕的圖示：失敗顯示地雷、獲勝顯示勾勾
  protected readonly statusIcon = computed<IconName>(() => {
    switch (this.gameState().gameStatus) {
      case GameStatus.WON:
        return 'check';
      case GameStatus.LOST:
        return 'mine';
      default:
        return 'restart';
    }
  });

  // 獲勝後的下一個難度（專家之後回到初級）
  protected readonly nextDifficulty = computed(() => {
    const options = this.difficultyOptions;
    const index = options.indexOf(this.gameState().difficulty as (typeof options)[number]);
    return options[(index + 1) % options.length];
  });

  // 獲勝後第二個按鈕的文字（說明按了會用哪個難度開新局）
  protected readonly nextDifficultyLabel = computed(() => {
    const next = this.nextDifficulty();
    const name = this.getDifficultyName(next);
    return next === Difficulty.BEGINNER ? `回到${name}` : `挑戰${name}`;
  });

  protected readonly isGameOver = computed(() => {
    const status = this.gameState().gameStatus;
    return status === GameStatus.LOST || status === GameStatus.WON;
  });

  ngOnInit(): void {
    // 設定踩地雷 SEO
    this.seoService.updateSeoTags({
      title: '踩地雷',
      description: '經典踩地雷遊戲線上玩！點擊格子避開隱藏的地雷,數字提示周圍地雷數量。支援多種難度,考驗你的邏輯推理和運氣。免費暢玩,支援手機電腦！',
      keywords: '踩地雷,踩地雷遊戲,掃雷,Minesweeper,益智遊戲,邏輯遊戲,經典遊戲,免費遊戲',
      type: 'game',
      url: 'https://mtwmt.com/game/minesweeper',
      canonical: 'https://mtwmt.com/game/minesweeper',
    });

    // 設置設備類型和螢幕尺寸到service
    this.minesweeperService.setDeviceType(this.isMobile(), this.getScreenWidth(), this.getScreenHeight());
    this.minesweeperService.initializeGame(this.loadDifficulty());
  }

  ngOnDestroy(): void {
    this.minesweeperService.cleanup();
  }

  /** 切到別的分頁時暫停計時，回來再繼續 */
  protected onVisibilityChange(): void {
    this.syncTimer();
  }

  /** 看規則時暫停計時，關掉再繼續；只有一局進行中（計時在跑）才有作用 */
  protected onRulesOpenChange(open: boolean): void {
    this.rulesOpen = open;
    this.syncTimer();
  }

  /** 分頁隱藏或規則開著就暫停；兩者都沒有才繼續 */
  private syncTimer(): void {
    if (document.hidden || this.rulesOpen) this.minesweeperService.pauseTimer();
    else this.minesweeperService.resumeTimer();
  }

  /**
   * 處理格子點擊
   */
  protected onCellClick(position: Position): void {
    // 點已翻開的數字：旗子插滿時翻開周圍
    if (this.gameState().board[position.y][position.x].isRevealed) {
      this.minesweeperService.chordCell(position);
      return;
    }
    if (this.isMobile()) {
      // 手機版：根據當前模式執行操作
      if (this.gameMode() === 'dig') {
        this.minesweeperService.revealCell(position);
      } else {
        this.minesweeperService.toggleFlag(position);
      }
    } else {
      // PC版：左鍵揭開格子
      this.minesweeperService.revealCell(position);
    }
  }

  /**
   * 處理右鍵點擊（標記/取消標記）- 僅PC版
   */
  protected onCellRightClick(event: MouseEvent, position: Position): void {
    event.preventDefault();
    if (!this.isMobile()) {
      this.minesweeperService.toggleFlag(position);
    }
  }

  /**
   * 鍵盤插旗：在格子上按 F
   */
  protected onCellFlagKey(position: Position): void {
    this.minesweeperService.toggleFlag(position);
  }


  /**
   * 設置難度
   */
  protected setDifficulty(difficulty: Difficulty): void {
    this.minesweeperService.setDifficulty(difficulty);
    this.saveDifficulty(difficulty);
  }

  /** 讀取上次選的難度；預先渲染時沒有 localStorage，用預設值 */
  private loadDifficulty(): Difficulty {
    if (!isPlatformBrowser(this.platformId)) return DEFAULT_DIFFICULTY;
    try {
      const saved = localStorage.getItem(DIFFICULTY_STORAGE_KEY);
      return saved && SAVABLE_DIFFICULTIES.includes(saved) ? (saved as Difficulty) : DEFAULT_DIFFICULTY;
    } catch {
      return DEFAULT_DIFFICULTY; // 無痕模式等情況可能無法使用 localStorage
    }
  }

  private saveDifficulty(difficulty: Difficulty): void {
    if (!isPlatformBrowser(this.platformId)) return;
    try {
      localStorage.setItem(DIFFICULTY_STORAGE_KEY, difficulty);
    } catch {
      // 存不了就算了，下次回到預設難度
    }
  }

  /**
   * 選擇難度（分段按鈕）
   */
  protected selectDifficulty(difficulty: Difficulty): void {
    if (!this.isCurrentDifficulty(difficulty)) {
      this.setDifficulty(difficulty);
    }
  }

  /**
   * 重新開始遊戲
   */
  protected resetGame(): void {
    this.minesweeperService.resetGame();
  }


  /**
   * 獲取難度配置名稱
   */
  protected getDifficultyName(difficulty: Difficulty): string {
    return this.difficultyConfigs()[difficulty].name;
  }

  /**
   * 檢查是否為當前難度
   */
  protected isCurrentDifficulty(difficulty: Difficulty): boolean {
    return this.gameState().difficulty === difficulty;
  }

  /**
   * 計算遊戲進度百分比
   */
  protected getProgressPercentage(): number {
    const state = this.gameState();
    const totalNonMineCells = state.width * state.height - state.mineCount;
    if (totalNonMineCells === 0) return 0;
    return Math.round((state.revealedCount / totalNonMineCells) * 100);
  }

  /**
   * 檢測是否為手機設備
   */
  private checkIsMobile(): boolean {
    if (!isPlatformBrowser(this.platformId)) {
      return false;
    }
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
           window.innerWidth < 768;
  }

  /**
   * 獲取螢幕寬度
   */
  private getScreenWidth(): number {
    if (!isPlatformBrowser(this.platformId)) {
      return 0;
    }
    return window.innerWidth;
  }

  /**
   * 獲取螢幕高度
   */
  private getScreenHeight(): number {
    if (!isPlatformBrowser(this.platformId)) {
      return 0;
    }
    return window.innerHeight;
  }

  /**
   * 切換操作模式（僅手機版）
   */
  protected setGameMode(mode: 'dig' | 'flag'): void {
    this.gameMode.set(mode);
  }
}

/** 秒數轉成 mm:ss */
function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}
