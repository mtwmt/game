import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Modal } from '../../../shared/components/modal/modal.component';
import { EndgameFilter, EndgameFilterOption } from '../endgame-utils';
import { EndgameKind } from '../endgame.interface';

export interface PuzzleKindOption {
  value: EndgameKind;
  label: string;
  count: number;
}

export interface PuzzleListItem {
  /** 在完整題庫裡的索引，選題時傳回父元件 */
  index: number;
  /** 顯示在格子上的題號（依目前篩選範圍從 1 起算） */
  number: number;
  solved: boolean;
  current: boolean;
  label: string;
}

export interface PuzzleListGroup {
  label: string;
  items: readonly PuzzleListItem[];
}

/** 焦點框外擴（focus-ring 的 2px 線寬＋2px offset）再留 4px 餘白 */
const FOCUS_CLEARANCE_PX = 8;

@Component({
  selector: 'app-endgame-puzzle-list',
  imports: [Modal],
  templateUrl: './puzzle-list.html',
  styleUrl: './puzzle-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EndgamePuzzleList {
  readonly isOpen = input.required<boolean>();
  readonly kinds = input.required<readonly PuzzleKindOption[]>();
  readonly activeKind = input.required<EndgameKind>();
  readonly filters = input.required<readonly EndgameFilterOption[]>();
  /** 篩選按鈕群組的名稱（主題篩選、得到的子） */
  readonly filterGroupLabel = input.required<string>();
  readonly activeFilter = input.required<EndgameFilter>();
  readonly groups = input.required<readonly PuzzleListGroup[]>();
  readonly solvedCount = input.required<number>();
  readonly totalCount = input.required<number>();
  readonly returnFocus = input<HTMLElement | null>(null);

  readonly kindChange = output<EndgameKind>();
  readonly filterChange = output<EndgameFilter>();
  readonly choose = output<number>();
  readonly close = output<void>();

  private readonly filtersEl = viewChild<ElementRef<HTMLElement>>('filterBar');
  /** 固定列（種類＋主題）佔用的頂端高度＋焦點框餘白，提供 .modal-body 的 scroll-padding-top */
  protected readonly stickyOffset = signal(0);

  constructor() {
    afterRenderEffect((onCleanup) => {
      if (!this.isOpen()) return;
      const el = this.filtersEl()?.nativeElement;
      if (!el) return;
      const update = () => {
        this.stickyOffset.set(el.offsetHeight > 0 ? Math.ceil(el.offsetHeight) + FOCUS_CLEARANCE_PX : 0);
      };
      update();
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(update);
      observer.observe(el);
      onCleanup(() => observer.disconnect());
    });
  }
}
