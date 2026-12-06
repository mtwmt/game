import { Directive, ElementRef, afterEveryRender, inject, input } from '@angular/core';

/** 方向鍵對應的列、欄位移 */
const ARROW_STEPS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

/**
 * 棋盤鍵盤導覽（roving tabindex）：
 * 整個棋盤只佔一個 Tab 停留點，進入後用方向鍵在格子間移動，Home／End 跳到該列頭尾。
 * 遇到空格或停用的格子會沿同一方向跳過。
 * 焦點所在的格子被消掉或停用時，焦點移到最近的格子；整盤都不能點（例如遊戲結束）時，移到 gridExit 指定的按鈕。
 *
 * 用法：<div class="board" [appGridNav]="cols" gridCell=".tile" gridExit=".message-actions .btn">
 */
@Directive({
  selector: '[appGridNav]',
  host: {
    '(keydown)': 'onKeydown($event)',
    '(focusin)': 'onFocusIn($event)',
    '(focusout)': 'onFocusOut($event)',
    '(document:pointerdown)': 'onDocumentPointerDown($event)',
  },
})
export class GridNav {
  /** 每列幾格 */
  readonly cols = input.required<number>({ alias: 'appGridNav' });
  /** 格子的選擇器；依 DOM 順序（由左到右、由上到下）排列，可包含不能點的空格 */
  readonly cellSelector = input('button', { alias: 'gridCell' });
  /** 整盤都不能點時接手焦點的元素（在同一個 section 內找） */
  readonly exitSelector = input<string | null>(null, { alias: 'gridExit' });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** 目前的 Tab 停留格 */
  private activeIndex = 0;
  /** 焦點在棋盤內；格子被移除或停用時仍保留，用來把焦點接回來 */
  private hasFocus = false;

  constructor() {
    // 格子會隨遊戲重新渲染，每次渲染後確認只有一格能用 Tab 進入
    afterEveryRender(() => {
      this.syncTabStops();
      this.recoverFocus();
    });
  }

  protected onFocusIn(event: FocusEvent) {
    const index = this.cells().indexOf(event.target as HTMLElement);
    if (index >= 0) {
      this.hasFocus = true;
      this.activeIndex = index;
      this.syncTabStops();
    }
  }

  /**
   * 焦點移到棋盤外的元素才算離開；relatedTarget 為 null 可能是格子被移除、停用或搬動，
   * 這時保留 hasFocus，交給 recoverFocus 接回
   */
  protected onFocusOut(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    if (next && !this.host.nativeElement.contains(next)) this.hasFocus = false;
  }

  /** 在棋盤外按下滑鼠或觸控，也算離開棋盤 */
  protected onDocumentPointerDown(event: PointerEvent) {
    if (!this.host.nativeElement.contains(event.target as Node)) this.hasFocus = false;
  }

  protected onKeydown(event: KeyboardEvent) {
    const cells = this.cells();
    const from = cells.indexOf(event.target as HTMLElement);
    if (from < 0) return;

    const cols = this.cols();
    const row = Math.floor(from / cols);
    let target: number | null = null;

    if (event.key in ARROW_STEPS) {
      const [dRow, dCol] = ARROW_STEPS[event.key];
      target = this.findFocusable(cells, row, from % cols, dRow, dCol);
    } else if (event.key === 'Home') {
      target = this.findFocusable(cells, row, -1, 0, 1);
    } else if (event.key === 'End') {
      target = this.findFocusable(cells, row, cols, 0, -1);
    } else {
      return;
    }

    event.preventDefault();
    if (target !== null) {
      this.activeIndex = target;
      this.syncTabStops();
      cells[target].focus();
    }
  }

  /** 從 (row, col) 往指定方向走，回傳第一個能聚焦的格子 */
  private findFocusable(cells: HTMLElement[], row: number, col: number, dRow: number, dCol: number): number | null {
    const cols = this.cols();
    const rows = Math.ceil(cells.length / cols);
    for (let r = row + dRow, c = col + dCol; r >= 0 && r < rows && c >= 0 && c < cols; r += dRow, c += dCol) {
      const index = r * cols + c;
      if (index < cells.length && isFocusable(cells[index])) return index;
    }
    return null;
  }

  /** 焦點所在的格子消失或停用後，把焦點交給最近的格子或 gridExit */
  private recoverFocus() {
    if (!this.hasFocus) return;
    const active = document.activeElement as HTMLElement | null;
    const lost = !active || active === document.body;
    const stuck = !!active && this.host.nativeElement.contains(active) && !isFocusable(active);
    if (!lost && !stuck) {
      if (!this.host.nativeElement.contains(active)) this.hasFocus = false;
      return;
    }

    const cells = this.cells();
    const nearest = this.nearestFocusable(cells, this.activeIndex);
    if (nearest !== null) {
      this.activeIndex = nearest;
      this.syncTabStops();
      cells[nearest].focus();
      return;
    }
    this.hasFocus = false;
    const exit = this.exitSelector();
    const scope = this.host.nativeElement.closest('section') ?? document;
    if (exit) scope.querySelector<HTMLElement>(exit)?.focus();
  }

  /** 以格數距離找離 index 最近、能聚焦的格子 */
  private nearestFocusable(cells: HTMLElement[], index: number): number | null {
    const cols = this.cols();
    const row = Math.floor(index / cols);
    const col = index % cols;
    let best: number | null = null;
    let bestDistance = Infinity;
    cells.forEach((cell, i) => {
      if (!isFocusable(cell)) return;
      const distance = Math.abs(Math.floor(i / cols) - row) + Math.abs((i % cols) - col);
      if (distance < bestDistance) {
        best = i;
        bestDistance = distance;
      }
    });
    return best;
  }

  private syncTabStops() {
    const cells = this.cells();
    if (!cells.length) return;
    // 焦點還在格子上時（例如剛被停用），先不要搬動 Tab 停留點，交給 recoverFocus 處理
    if (!isFocusable(cells[this.activeIndex] ?? null) && !this.hasFocus) {
      const first = cells.findIndex(isFocusable);
      this.activeIndex = first < 0 ? 0 : first;
    }
    cells.forEach((cell, i) => (cell.tabIndex = i === this.activeIndex ? 0 : -1));
  }

  private cells(): HTMLElement[] {
    return Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>(this.cellSelector()));
  }
}

function isFocusable(cell: HTMLElement | null): cell is HTMLElement {
  return cell instanceof HTMLButtonElement && !cell.disabled;
}
