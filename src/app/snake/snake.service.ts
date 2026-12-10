import { Injectable, signal, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { GameState, GameStatus, Direction } from './snake.interface';
import { GAME_CONFIG, INITIAL_POSITIONS, INITIAL_DIRECTION, getGameSpeed } from './utils/snake-config';
import { SnakeValidation } from './utils/snake-validation';
import { SnakeLogic } from './utils/snake-logic';

/**
 * 初始遊戲狀態
 */
export const initialGameState: GameState = {
  snake: [{ ...INITIAL_POSITIONS.snake }],
  food: { ...INITIAL_POSITIONS.food },
  direction: INITIAL_DIRECTION,
  score: 0,
  gameStatus: GameStatus.WAITING,
  boardSize: GAME_CONFIG.boardSize,
};

@Injectable({
  providedIn: 'root',
})
export class SnakeService {
  private platformId = inject(PLATFORM_ID);
  private isBrowser = isPlatformBrowser(this.platformId);

  // 響應式遊戲狀態
  gameState = signal<GameState>({ ...initialGameState });

  // 遊戲循環計時器
  private gameTimer: number | null = null;

  /** 還沒走的轉向，每一步取一個；同一步內連按兩個方向會分兩步走 */
  private directionQueue: Direction[] = [];

  /**
   * 初始化遊戲
   */
  initializeGame(): void {
    this.stopTimer();
    this.directionQueue = [];
    const newState: GameState = {
      ...initialGameState,
      snake: [{ ...INITIAL_POSITIONS.snake }],
      food: SnakeLogic.generateFoodPosition([INITIAL_POSITIONS.snake], GAME_CONFIG.boardSize),
    };
    this.gameState.set(newState);
  }

  /**
   * 開始遊戲
   */
  startGame(): void {
    const currentState = this.gameState();
    if (currentState.gameStatus !== GameStatus.WAITING) {
      return;
    }

    this.gameState.update(state => ({
      ...state,
      gameStatus: GameStatus.PLAYING,
    }));

    this.startTimer();
  }

  /**
   * 暫停遊戲
   */
  pauseGame(): void {
    const currentState = this.gameState();
    if (currentState.gameStatus !== GameStatus.PLAYING) {
      return;
    }

    this.gameState.update(state => ({
      ...state,
      gameStatus: GameStatus.PAUSED,
    }));

    this.stopTimer();
    // 繼續時玩家早忘了暫停前按過什麼，暫停中又無法改，所以丟掉
    this.directionQueue = [];
  }

  /**
   * 恢復遊戲
   */
  resumeGame(): void {
    const currentState = this.gameState();
    if (currentState.gameStatus !== GameStatus.PAUSED) {
      return;
    }

    this.gameState.update(state => ({
      ...state,
      gameStatus: GameStatus.PLAYING,
    }));

    this.startTimer();
  }

  /**
   * 切換暫停狀態
   */
  togglePause(): void {
    const currentState = this.gameState();
    if (currentState.gameStatus === GameStatus.PLAYING) {
      this.pauseGame();
    } else if (currentState.gameStatus === GameStatus.PAUSED) {
      this.resumeGame();
    }
  }

  /**
   * 重置遊戲
   */
  resetGame(): void {
    this.stopTimer();
    this.initializeGame();
  }

  /**
   * 設定移動方向
   */
  setDirection(newDirection: Direction): void {
    const currentState = this.gameState();

    // 只在遊戲進行中才能改變方向
    if (!SnakeValidation.canMove(currentState.gameStatus)) {
      return;
    }

    // 和「蛇到時候正在走的方向」比較：排隊中的最後一個，沒有就是目前走的方向
    const previous = this.directionQueue[this.directionQueue.length - 1] ?? currentState.direction;
    // 相同方向（按住不放的重複觸發）不佔位置；反向不接受
    if (newDirection === previous || !SnakeValidation.isValidDirection(previous, newDirection)) {
      return;
    }

    if (this.directionQueue.length < GAME_CONFIG.directionQueueSize) {
      this.directionQueue.push(newDirection);
    }
  }

  /**
   * 執行移動（每個 tick 調用）
   */
  private moveSnake(): void {
    const currentState = this.gameState();

    if (!SnakeValidation.canMove(currentState.gameStatus)) {
      return;
    }

    // 執行移動
    const direction = this.directionQueue.shift() ?? currentState.direction;
    const moveResult = SnakeLogic.executeMove(
      currentState.snake,
      direction,
      currentState.food,
      currentState.boardSize
    );

    if (!moveResult.success) {
      // 碰撞，遊戲結束
      this.gameState.update(state => ({
        ...state,
        gameStatus: GameStatus.GAME_OVER,
      }));
      this.stopTimer();
      return;
    }

    // 更新蛇的位置
    const updates: Partial<GameState> = {
      snake: moveResult.newSnake,
      direction,
    };

    // 如果吃到食物
    if (moveResult.ateFood) {
      updates.score = currentState.score + GAME_CONFIG.scorePerFood;
      updates.food = SnakeLogic.generateFoodPosition(
        moveResult.newSnake,
        currentState.boardSize
      );
    }

    this.gameState.update(state => ({
      ...state,
      ...updates,
    }));

    // 速度變了就用新的間隔重設計時器
    if (updates.score !== undefined && getGameSpeed(updates.score) !== getGameSpeed(currentState.score)) {
      this.startTimer();
    }
  }

  /**
   * 啟動遊戲計時器
   */
  private startTimer(): void {
    if (!this.isBrowser) {
      return;
    }

    this.stopTimer();
    this.gameTimer = window.setInterval(() => {
      this.moveSnake();
    }, getGameSpeed(this.gameState().score));
  }

  /**
   * 停止遊戲計時器
   */
  private stopTimer(): void {
    if (this.gameTimer !== null) {
      clearInterval(this.gameTimer);
      this.gameTimer = null;
    }
  }

  /**
   * 清理資源
   */
  cleanup(): void {
    this.stopTimer();
  }
}
