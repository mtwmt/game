import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from '../../shared/components/icon/icon';
import { PetIcon } from '../../pet-match/pet-icon/pet-icon';
import { PetName } from '../../pet-match/pet-icon/pet-icon-data';

export type GameThumbKind = 'pet-match' | 'minesweeper' | 'chinese-chess' | 'snake';

/** 踩地雷縮圖：0 空白、1～3 數字、-1 未翻開、-2 旗子 */
const MINE_CELLS: readonly number[] = [
  -1, -1, 1, 0, 0,
  -1, 2, 1, 0, 1,
  -2, 2, 0, 1, -1,
  -1, 1, 0, 1, -1,
];

/** 連連看縮圖：4×3 的牌，null 為已消除 */
const PET_CELLS: readonly (PetName | null)[] = [
  'fox', 'frog', 'panda', 'rabbit',
  'cat', null, null, 'cat',
  'bear', 'rabbit', 'dog', 'pig',
];

/** 貪食蛇縮圖：8×6 點陣，蛇身索引與食物索引 */
const SNAKE_COLS = 8;
const SNAKE_BODY = new Set([17, 18, 19, 20, 28, 36]);
const SNAKE_HEAD = 16;
const SNAKE_FOOD = 13;

/**
 * 首頁遊戲縮圖：直接沿用各遊戲的棋盤材質（純 CSS／SVG，不用圖片）
 */
@Component({
  selector: 'app-game-thumb',
  imports: [Icon, PetIcon],
  templateUrl: './game-thumb.html',
  styleUrl: './game-thumb.scss',
  host: { 'aria-hidden': 'true' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GameThumb {
  readonly kind = input.required<GameThumbKind>();

  protected readonly mineCells = MINE_CELLS;
  protected readonly petCells = PET_CELLS;
  protected readonly snakeDots = Array.from({ length: SNAKE_COLS * 6 }, (_, i) =>
    i === SNAKE_HEAD ? 'head' : i === SNAKE_FOOD ? 'food' : SNAKE_BODY.has(i) ? 'body' : 'empty'
  );
}
