import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import { Icon } from '../icon/icon';

export type ModalSize = 'auto' | 'sm' | 'md' | 'lg' | 'xl' | 'full';

/**
 * 木框彈窗：標題列為木底，內文為紙底
 * 開啟時焦點移到關閉鈕，按 Esc 關閉，關閉後焦點回到開啟前的元素
 */
@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [Icon],
  templateUrl: './modal.component.html',
  styleUrl: './modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'onEscape()' },
})
export class Modal {
  isOpen = input.required<boolean>();
  title = input<string>();
  size = input<ModalSize>('sm');
  showCloseButton = input<boolean>(true);
  closeOnBackdrop = input<boolean>(true);
  hasFooter = input<boolean>(false);

  close = output<void>();

  private readonly dialog = viewChild<ElementRef<HTMLElement>>('dialog');
  private returnFocusTo: HTMLElement | null = null;

  constructor() {
    // 開啟時記下原本的焦點並移入彈窗；關閉時還原
    afterRenderEffect(() => {
      const dialog = this.dialog()?.nativeElement;
      if (dialog) {
        this.returnFocusTo ??= document.activeElement as HTMLElement | null;
        const target = dialog.querySelector<HTMLElement>('.modal-close') ?? dialog;
        if (!dialog.contains(document.activeElement)) target.focus();
      } else if (this.returnFocusTo) {
        this.returnFocusTo.focus();
        this.returnFocusTo = null;
      }
    });
  }

  protected onClose(): void {
    this.close.emit();
  }

  protected onBackdropClick(): void {
    if (this.closeOnBackdrop()) {
      this.close.emit();
    }
  }

  protected onEscape(): void {
    if (this.isOpen()) {
      this.close.emit();
    }
  }
}
