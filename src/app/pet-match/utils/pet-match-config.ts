import type { LevelType } from '../pet-match.interface';
import { calculateOptimalBoard } from '../../shared/utils/board-calculator';

// PC版遊戲配置
export const GAME_CONFIG = {
  width: 14,
  height: 10,
  petTypes: 12,
  maxLevelTime: 300, // 每關限時5分鐘
} as const;

// 手機版遊戲配置（固定，作為後備）
export const MOBILE_GAME_CONFIG = {
  width: 7,
  height: 10,
  petTypes: 12,
  maxLevelTime: 300,
} as const;

// 遊戲常數
export const GAME_CONSTANTS = {
  // 分數相關
  MATCH_SCORE: 10, // 每次配對得分

  // 道具相關
  MAX_SHUFFLES_PER_GAME: 5, // 整個遊戲共5次重排
  MAX_HINTS_PER_GAME: 5, // 整個遊戲共5次提示
  HINT_DISPLAY_TIME: 3000, // 提示顯示時間（毫秒）

  // 動畫相關
  PATH_ANIMATION_TIME: 200, // 路徑動畫時間（毫秒）
  SELECTION_CLEAR_TIME: 300, // 選擇清除延遲（毫秒）

  // 關卡相關
  MAX_LEVELS: 5, // 總共5關

  // 連線相關
  MAX_TURNS: 2, // 最多2個轉彎

  // 計時器更新間隔
  TIMER_INTERVAL: 1000, // 1秒
} as const;

/**
 * 動態計算最適合手機版的棋盤配置
 * 連連看特殊需求：總格子數必須為雙數（配對遊戲）
 */
export function calculateOptimalMobileBoard(
  screenWidth: number,
  screenHeight: number
): { width: number; height: number; petTypes: number } {
  // 使用共用的棋盤計算器
  const config = {
    cellSize: 42, // 牌 42px（含 2px 縫），見 pet-match.scss
    paddingHorizontal: 38, // 頁面左右邊距 16 + 木框 22
    paddingVertical: 234, // 標題列、操作列、狀態列、訊息列、木框與頁尾邊距
    gapTotal: 0, // 縫已算在牌的 42px 裡
    borderTotal: 6, // 棋盤凹槽邊框
    minBoardSize: 6,
    maxBoardWidth: 10, // 手機版限制較小的寬度
    maxBoardHeight: 15,
    elementDensity: undefined, // 不使用密度計算
  };

  const board = calculateOptimalBoard(screenWidth, screenHeight, config);

  // 計算總格子數
  let totalCells = board.width * board.height;

  // 確保總格子數為雙數
  if (totalCells % 2 !== 0) {
    // 如果是奇數，優先減少高度
    if (board.height > config.minBoardSize) {
      board.height--;
      totalCells = board.width * board.height;
    } else if (board.width > config.minBoardSize) {
      // 如果高度已經最小，則減少寬度
      board.width--;
      totalCells = board.width * board.height;
    }
  }

  // 計算寵物類型數量（至少為總格子數的一半，最多12種）
  const petTypes = Math.min(12, Math.max(6, Math.floor(totalCells / 2)));

  return {
    width: board.width,
    height: board.height,
    petTypes,
  };
}

/**
 * 獲取遊戲配置（根據裝置類型）
 */
export function getGameConfig(
  isMobile: boolean,
  screenWidth?: number,
  screenHeight?: number
): { width: number; height: number; petTypes: number; maxLevelTime: number } {
  if (isMobile && screenWidth && screenHeight) {
    const mobileBoard = calculateOptimalMobileBoard(screenWidth, screenHeight);
    return {
      ...mobileBoard,
      maxLevelTime: GAME_CONFIG.maxLevelTime,
    };
  }

  // PC版使用預設配置
  return { ...GAME_CONFIG };
}

/**
 * 根據關卡等級獲取關卡類型
 */
export function getLevelType(level: number): LevelType {
  if (level === 1) return 'classic';
  if (level === 2) return 'down';
  if (level === 3) return 'up';
  if (level === 4) return 'left';
  return 'right'; // 第五關以後
}
