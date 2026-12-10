import { Cell, GameStatus, Position } from '../minesweeper.interface';
import { IconName } from '../../shared/components/icon/icon';

/**
 * 格子狀態（對應 minesweeper.scss 的 .cell--* 樣式）
 * - hidden：未翻開的凸起方塊
 * - flag：插旗的方塊
 * - open：已翻開的平面格
 * - mine / boom：失敗時顯示的地雷 / 引爆的地雷
 * - wrong：失敗時的錯誤標記
 */
export type CellState = 'hidden' | 'flag' | 'open' | 'mine' | 'boom' | 'wrong';

/** 單一格子在畫面上的呈現資料 */
export interface CellView {
  state: CellState;
  /** 已翻開格子的周圍地雷數；0 表示空白 */
  count: number;
  icon: IconName | null;
  /** 是否還能操作（影響 hover / 按下效果） */
  playable: boolean;
  label: string;
}

const STATE_ICONS: Readonly<Record<CellState, IconName | null>> = {
  hidden: null,
  flag: 'flag',
  open: null,
  mine: 'mine',
  boom: 'mine',
  wrong: 'cross',
};

function cellName(position: Position): string {
  return `第 ${position.y + 1} 列第 ${position.x + 1} 欄`;
}

function view(cell: Cell, state: CellState, playable: boolean, description: string): CellView {
  return {
    state,
    count: state === 'open' ? cell.neighborMineCount : 0,
    icon: STATE_ICONS[state],
    playable,
    label: `${cellName(cell.position)}，${description}`,
  };
}

function openView(cell: Cell): CellView {
  const count = cell.neighborMineCount;
  return view(cell, 'open', false, count === 0 ? '空白' : `周圍 ${count} 顆地雷`);
}

/** 遊戲失敗時：顯示所有地雷與錯誤標記 */
function lostView(cell: Cell, triggered: Position | undefined): CellView {
  if (cell.isMine && cell.isFlagged) {
    return view(cell, 'flag', false, '正確標記的地雷');
  }
  if (cell.isMine) {
    const isTriggered = triggered?.x === cell.position.x && triggered?.y === cell.position.y;
    return isTriggered ? view(cell, 'boom', false, '引爆的地雷') : view(cell, 'mine', false, '地雷');
  }
  if (cell.isFlagged) {
    return view(cell, 'wrong', false, '錯誤標記');
  }
  return cell.isRevealed ? openView(cell) : view(cell, 'hidden', false, '未翻開');
}

/**
 * 依遊戲狀態取得格子的顯示資料
 */
export function getCellView(
  cell: Cell,
  gameStatus: GameStatus,
  triggeredMine: Position | undefined
): CellView {
  if (gameStatus === GameStatus.LOST) {
    return lostView(cell, triggeredMine);
  }
  if (cell.isRevealed) {
    return openView(cell);
  }
  const playable = gameStatus !== GameStatus.WON;
  return cell.isFlagged
    ? view(cell, 'flag', playable, '已插旗')
    : view(cell, 'hidden', playable, '未翻開');
}
