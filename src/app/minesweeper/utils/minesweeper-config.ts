import { Difficulty, DifficultyConfig } from '../minesweeper.interface';
import { calculateOptimalBoard, BoardCalculatorConfig } from '../../shared/utils/board-calculator';

// PC版難度配置 - 傳統踩地雷尺寸
export const DESKTOP_DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  [Difficulty.BEGINNER]: {
    width: 9,
    height: 9,
    mineCount: 10,
    name: '初級',
  },
  [Difficulty.INTERMEDIATE]: {
    width: 16,
    height: 16,
    mineCount: 40,
    name: '中級',
  },
  [Difficulty.EXPERT]: {
    width: 30,
    height: 16,
    mineCount: 99,
    name: '專家',
  },
  [Difficulty.CUSTOM]: {
    width: 16,
    height: 16,
    mineCount: 40,
    name: '自訂',
  },
};

// 手機版難度配置 - 適合觸控操作
export const MOBILE_DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  [Difficulty.BEGINNER]: {
    width: 8,
    height: 8,
    mineCount: 8,
    name: '初級',
  },
  [Difficulty.INTERMEDIATE]: {
    width: 11,
    height: 11,
    mineCount: 20,
    name: '中級',
  },
  [Difficulty.EXPERT]: {
    // 注意：此配置不會被使用，專家級使用動態計算
    width: 12,
    height: 15,
    mineCount: 40,
    name: '專家',
  },
  [Difficulty.CUSTOM]: {
    width: 11,
    height: 11,
    mineCount: 20,
    name: '自訂',
  },
};

/**
 * 手機版挑選棋盤欄列數用的預留空間 (px)
 * 格子實際大小由 CSS（shared/styles/_board-fit.scss）依視窗計算，這裡只用來估算放得下幾欄幾列
 */
export const CELL_SIZE = {
  /** 手機版棋盤左右預留空間：頁面邊距 + 木框與棋盤凹槽邊框 */
  MOBILE_HORIZONTAL_GUTTER: 44,
  /** 手機版棋盤以外的版面高度：標題列＋四列（難度、狀態、訊息、翻開／插旗）與邊距 */
  MOBILE_VERTICAL_GUTTER: 264,
} as const;

/**
 * 手機專家級棋盤計算參數
 * paddingVertical 為棋盤以外的版面高度（標題、難度、狀態列、模式切換與間距）
 */
const MOBILE_EXPERT_BOARD_CONFIG: Partial<BoardCalculatorConfig> = {
  cellSize: 34,
  paddingHorizontal: CELL_SIZE.MOBILE_HORIZONTAL_GUTTER,
  paddingVertical: CELL_SIZE.MOBILE_VERTICAL_GUTTER,
};

/**
 * 手機專家級的下限：和中級（11×11、20 雷）同寬、多一列
 * 矮或窄的螢幕用 34px 格子算出來的盤面會比中級小，這時改用下限，格子由 board-fit 縮小
 */
const MOBILE_EXPERT_MIN_BOARD = { width: 11, height: 12, mineCount: 23 } as const;

// 動態計算最適棋盤配置
export function calculateOptimalMobileBoard(
  screenWidth: number,
  screenHeight: number
): { width: number; height: number; mineCount: number } {
  const board = calculateOptimalBoard(screenWidth, screenHeight, MOBILE_EXPERT_BOARD_CONFIG);

  const { width, height } = MOBILE_EXPERT_MIN_BOARD;
  if (board.width * board.height < width * height) {
    return { ...MOBILE_EXPERT_MIN_BOARD };
  }

  return {
    width: board.width,
    height: board.height,
    mineCount: board.elementCount!,
  };
}

// 動態手機版難度配置生成
export function generateDynamicMobileConfigs(
  screenWidth: number,
  screenHeight: number
): Record<Difficulty, DifficultyConfig> {
  const expertBoard = calculateOptimalMobileBoard(screenWidth, screenHeight);

  return {
    [Difficulty.BEGINNER]: {
      width: 8,
      height: 8,
      mineCount: 8,
      name: '初級',
    },
    [Difficulty.INTERMEDIATE]: {
      width: 11,
      height: 11,
      mineCount: 20,
      name: '中級',
    },
    [Difficulty.EXPERT]: {
      width: expertBoard.width,
      height: expertBoard.height,
      mineCount: expertBoard.mineCount,
      name: '專家',
    },
    [Difficulty.CUSTOM]: {
      width: 11,
      height: 11,
      mineCount: 20,
      name: '自訂',
    },
  };
}

// 動態難度配置函數 (向後兼容)
export function getDifficultyConfigs(
  isMobile: boolean,
  screenWidth?: number,
  screenHeight?: number
): Record<Difficulty, DifficultyConfig> {
  if (isMobile && screenWidth && screenHeight) {
    return generateDynamicMobileConfigs(screenWidth, screenHeight);
  }
  return isMobile ? MOBILE_DIFFICULTY_CONFIGS : DESKTOP_DIFFICULTY_CONFIGS;
}

// 向後兼容性
export const DIFFICULTY_CONFIGS = DESKTOP_DIFFICULTY_CONFIGS;

export const GAME_CONSTANTS = {
  MIN_BOARD_SIZE: 5,
  MAX_BOARD_SIZE: 50,
  MIN_MINE_COUNT: 1,
} as const;

export const CELL_STATES = {
  HIDDEN: 0,
  REVEALED: 1,
  FLAGGED: 2,
} as const;
