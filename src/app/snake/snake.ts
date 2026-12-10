import { ChangeDetectionStrategy, Component, HostListener, OnDestroy, OnInit, computed, inject } from '@angular/core';
import { GameHeader } from '../shared/components/game-header/game-header';
import { Icon, IconName } from '../shared/components/icon/icon';
import { SnakeService } from './snake.service';
import { Direction, GameStatus, Position } from './snake.interface';
import { GAME_CONFIG, GAME_RULES, KEY_TO_DIRECTION } from './utils/snake-config';
import { SnakeValidation } from './utils/snake-validation';
import { SnakeLogic } from './utils/snake-logic';
import { SeoService } from '../shared/services/seo.service';
import { recordOnFinish } from '../shared/utils/records';

/** 分數與長度計數器的顯示位數 */
const SCORE_DIGITS = 4;
const LENGTH_DIGITS = 3;

type CellState = 'empty' | 'body' | 'head' | 'crash' | 'food';

@Component({
  selector: 'app-snake',
  imports: [GameHeader, Icon],
  templateUrl: './snake.html',
  styleUrl: './snake.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Snake implements OnInit, OnDestroy {
  private snakeService = inject(SnakeService);
  private seoService = inject(SeoService);

  // 從 service 獲取遊戲狀態
  protected readonly gameState = this.snakeService.gameState;

  // 遊戲配置
  protected readonly boardSize = GAME_CONFIG.boardSize;
  protected readonly gameRules = GAME_RULES;
  protected readonly GameStatus = GameStatus;

  /** 觸控方向鍵 */
  protected readonly padKeys: readonly { direction: Direction; icon: IconName; label: string }[] = [
    { direction: 'UP', icon: 'arrow-up', label: '向上' },
    { direction: 'LEFT', icon: 'arrow-left', label: '向左' },
    { direction: 'DOWN', icon: 'arrow-down', label: '向下' },
    { direction: 'RIGHT', icon: 'arrow-right', label: '向右' },
  ];

  // 計算屬性
  protected readonly snake = computed(() => this.gameState().snake);
  protected readonly food = computed(() => this.gameState().food);
  protected readonly direction = computed(() => this.gameState().direction);
  protected readonly score = computed(() => this.gameState().score);
  protected readonly gameStatus = computed(() => this.gameState().gameStatus);

  // 遊戲狀態檢查
  protected readonly gameOver = computed(() =>
    SnakeValidation.isGameOver(this.gameState().gameStatus)
  );
  protected readonly gameStarted = computed(() =>
    SnakeValidation.isGameStarted(this.gameState().gameStatus)
  );
  protected readonly isPaused = computed(() =>
    SnakeValidation.isPaused(this.gameState().gameStatus)
  );

  // 計數器固定位數
  protected readonly scoreText = computed(() => String(this.score()).padStart(SCORE_DIGITS, '0'));
  protected readonly lengthText = computed(() =>
    String(this.snake().length).padStart(LENGTH_DIGITS, '0')
  );

  // 每一格的狀態（依列優先排列）
  protected readonly cells = computed<CellState[]>(() => {
    const cells = Array<CellState>(this.boardSize * this.boardSize).fill('empty');
    const index = (p: Position) => p.y * this.boardSize + p.x;
    cells[index(this.food())] = 'food';
    this.snake().forEach((segment, i) => {
      if (i === 0) return;
      cells[index(segment)] = 'body';
    });
    const head = this.snake()[0];
    if (head) cells[index(head)] = this.gameOver() ? 'crash' : 'head';
    return cells;
  });

  // 狀態列中間按鈕：開始／暫停／繼續／再玩一次
  protected readonly mainAction = computed<{ icon: IconName; label: string }>(() => {
    switch (this.gameStatus()) {
      case GameStatus.PLAYING:
        return { icon: 'pause', label: '暫停' };
      case GameStatus.PAUSED:
        return { icon: 'play', label: '繼續' };
      case GameStatus.GAME_OVER:
        return { icon: 'restart', label: '再玩一次' };
      default:
        return { icon: 'play', label: '開始' };
    }
  });

  // 最高分：撞到時交出分數
  protected readonly record = recordOnFinish(() => this.gameOver(), () => 'snake', () => this.score(), 'higher');

  // 規則彈窗開著時，鍵盤交給彈窗
  private rulesOpen = false;

  // 觸控控制
  private touchStartX = 0;
  private touchStartY = 0;

  ngOnInit() {
    // 設定貪食蛇 SEO
    this.seoService.updateSeoTags({
      title: '貪食蛇遊戲',
      description: '經典貪食蛇遊戲線上玩！控制貪食蛇吃掉食物,避免撞到自己或牆壁。支援鍵盤方向鍵和觸控操作,考驗你的反應速度和策略規劃。免費暢玩,無需下載！',
      keywords: '貪食蛇,貪食蛇遊戲,線上貪食蛇,Snake Game,經典遊戲,免費遊戲,益智遊戲,動作遊戲',
      type: 'game',
      url: 'https://mtwmt.com/game/snake',
      canonical: 'https://mtwmt.com/game/snake',
    });

    this.snakeService.initializeGame();
  }

  ngOnDestroy() {
    this.snakeService.cleanup();
  }

  /**
   * 鍵盤事件處理
   */
  @HostListener('window:keydown', ['$event'])
  handleKeyPress(event: KeyboardEvent) {
    // 規則彈窗開著：空白鍵要留給關閉鈕，方向鍵也不能動到後面的蛇；要在 preventDefault 之前離開
    if (this.rulesOpen) return;

    const currentStatus = this.gameStatus();

    // 空白鍵控制
    if (event.key === ' ') {
      event.preventDefault();
      this.handleSpaceKey(currentStatus);
      return;
    }

    // 方向鍵控制（只在遊戲進行中有效）
    if (currentStatus !== GameStatus.PLAYING) {
      return;
    }

    const newDirection = KEY_TO_DIRECTION[event.key];
    if (newDirection) {
      event.preventDefault();
      this.snakeService.setDirection(newDirection);
    }
  }

  /**
   * 處理空白鍵
   */
  private handleSpaceKey(currentStatus: GameStatus): void {
    if (currentStatus === GameStatus.WAITING) {
      this.startGame();
    } else if (currentStatus === GameStatus.GAME_OVER) {
      this.resetGame();
    } else if (currentStatus === GameStatus.PLAYING || currentStatus === GameStatus.PAUSED) {
      this.togglePause();
    }
  }

  /**
   * 開始遊戲
   */
  protected startGame(): void {
    this.snakeService.startGame();
  }

  /**
   * 重置遊戲
   */
  protected resetGame(): void {
    this.snakeService.resetGame();
  }

  /**
   * 切到別的分頁時自動暫停；回來時維持暫停，由玩家按繼續
   */
  @HostListener('document:visibilitychange')
  protected onVisibilityChange(): void {
    if (document.hidden) this.autoPause();
  }

  /**
   * 打開遊戲規則時比照切分頁：進行中就暫停；關掉後維持暫停，由玩家按繼續
   */
  protected onRulesOpenChange(open: boolean): void {
    this.rulesOpen = open;
    if (open) this.autoPause();
  }

  /** 進行中才暫停；等待、已暫停、結束時不動 */
  private autoPause(): void {
    if (this.gameStatus() === GameStatus.PLAYING) this.togglePause();
  }

  /**
   * 切換暫停
   */
  protected togglePause(): void {
    this.snakeService.togglePause();
  }

  /**
   * 狀態列中間按鈕：行為與空白鍵相同
   */
  protected onMainAction(): void {
    this.handleSpaceKey(this.gameStatus());
  }

  /**
   * 觸控開始
   */
  protected onTouchStart(event: TouchEvent): void {
    event.preventDefault();
    const touch = event.touches[0];
    this.touchStartX = touch.clientX;
    this.touchStartY = touch.clientY;
  }

  /**
   * 觸控移動
   */
  protected onTouchMove(event: TouchEvent): void {
    event.preventDefault();
  }

  /**
   * 觸控結束
   */
  protected onTouchEnd(event: TouchEvent): void {
    if (this.gameStatus() !== GameStatus.PLAYING) {
      return;
    }

    event.preventDefault();
    const touch = event.changedTouches[0];

    const swipeDirection = SnakeLogic.detectSwipeDirection(
      this.touchStartX,
      this.touchStartY,
      touch.clientX,
      touch.clientY,
      GAME_CONFIG.minSwipeDistance
    );

    if (swipeDirection) {
      this.snakeService.setDirection(swipeDirection);
    }
  }

  /**
   * 按鈕控制方向
   */
  protected changeDirection(newDirection: Direction): void {
    if (this.gameStatus() !== GameStatus.PLAYING) {
      return;
    }

    this.snakeService.setDirection(newDirection);
  }
}
