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

/** 可能是 Tab 停留點的元素；再用 tabIndex、是否顯示過濾 */
const FOCUSABLE =
  'a[href], area[href], button, input:not([type="hidden"]), select, textarea, iframe, [tabindex], [contenteditable="true"]';

/**
 * 木框彈窗：標題列為木底，內文為紙底
 * 用原生 <dialog> 的 showModal()：面板在 top layer，背後的內容由瀏覽器設成 inert（不能聚焦、不能點）
 * 開啟時焦點移到關閉鈕，Tab／Shift+Tab 在彈窗內循環，按 Esc 關閉，關閉後焦點回到開啟前的元素
 */
@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [Icon],
  templateUrl: './modal.component.html',
  styleUrl: './modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape($event)',
    '(document:keydown.tab)': 'onTab($event)',
    '(document:keydown.shift.tab)': 'onTab($event)',
  },
})
export class Modal {
  isOpen = input.required<boolean>();
  title = input<string>();
  size = input<ModalSize>('sm');
  showCloseButton = input<boolean>(true);
  closeOnBackdrop = input<boolean>(true);
  hasFooter = input<boolean>(false);
  /** 關閉彈窗後優先將焦點還給此元素（例如自動打開彈窗時指定回到特定按鈕）；未設或不可聚焦時退回開啟前焦點 */
  returnFocus = input<HTMLElement | null>(null);

  close = output<void>();

  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private returnFocusTo: HTMLElement | null = null;
  private wasOpen = false;
  /**
   * 同一個事件連鎖裡已送出 close（例如 Esc 接著 cancel）：只送一次，下一個 macrotask 就重設
   * 不綁在「dialog 重新打開」：父元件收到 close 沒關時，之後的 Esc、關閉鈕、點遮罩都還能再送
   */
  private closeSent = false;
  /** 這次點擊是在遮罩上按下的；要按下、放開都在遮罩才算點遮罩（從面板內拖出來放開不算） */
  private pressedOnBackdrop = false;

  constructor() {
    // 只在瀏覽器執行（SSR／prerender 不會跑），所以可以直接呼叫 showModal()
    // 開啟時先記下原本的焦點（showModal 會搬動焦點），再移入彈窗；關閉時還原
    afterRenderEffect(() => {
      const dialog = this.dialog()?.nativeElement;
      if (dialog) {
        this.wasOpen = true;
        if (!dialog.open) {
          this.returnFocusTo ??= document.activeElement as HTMLElement | null;
          showModal(dialog);
        }
        const target = dialog.querySelector<HTMLElement>('.modal-close') ?? dialog;
        if (!dialog.contains(document.activeElement)) target.focus();
      } else if (this.wasOpen) {
        this.wasOpen = false;
        const preferred = this.returnFocus();
        const fallback = this.returnFocusTo;
        this.returnFocusTo = null;
        const target = canRestoreFocus(preferred) ? preferred : canRestoreFocus(fallback) ? fallback : null;
        target?.focus();
      }
    });
  }

  protected onClose(): void {
    this.requestClose();
  }

  protected onDialogPointerDown(event: MouseEvent): void {
    this.pressedOnBackdrop = isOnBackdrop(event);
  }

  /**
   * 按下、放開都在面板外（::backdrop）才關
   * 從面板內按下、拖到外面放開時，click 的 target 是共同祖先 dialog、座標又在外面，所以要看按下的位置
   */
  protected onDialogClick(event: MouseEvent): void {
    const pressedOnBackdrop = this.pressedOnBackdrop;
    this.pressedOnBackdrop = false;
    if (this.closeOnBackdrop() && pressedOnBackdrop && isOnBackdrop(event)) this.requestClose();
  }

  /** Esc 由這裡處理；取消預設動作，瀏覽器就不會再對 dialog 發 cancel、自行關閉 */
  protected onEscape(event: Event): void {
    if (!this.isOpen()) return;
    event.preventDefault();
    this.requestClose();
  }

  /**
   * 只在頭尾回繞，中間交給瀏覽器：showModal() 已讓背後 inert，
   * 但在最後一個停留點按 Tab（或第一個按 Shift+Tab）焦點會跑到瀏覽器工具列，這裡把它接回彈窗
   */
  protected onTab(event: Event): void {
    const dialog = this.dialog()?.nativeElement;
    if (!this.isOpen() || !dialog) return;
    const stops = tabStops(dialog);
    const active = document.activeElement;
    const outside = !dialog.contains(active) || active === dialog;
    if (stops.length === 0) {
      event.preventDefault();
      return;
    }
    const first = stops[0];
    const last = stops[stops.length - 1];
    const backward = (event as KeyboardEvent).shiftKey;
    if (backward && (outside || active === first)) {
      event.preventDefault();
      last.focus();
    } else if (!backward && (outside || active === last)) {
      event.preventDefault();
      first.focus();
    }
  }

  /** 其他關閉請求（例如 Android 返回鍵）：不讓 dialog 自己關，交給父元件改 isOpen */
  protected onCancel(event: Event): void {
    event.preventDefault();
    this.requestClose();
  }

  /** 瀏覽器不讓取消、直接關掉 dialog 時，補送 close，讓父元件的狀態跟上 */
  protected onNativeClose(): void {
    if (this.isOpen()) this.requestClose();
  }

  private requestClose(): void {
    if (this.closeSent) return;
    this.closeSent = true;
    setTimeout(() => (this.closeSent = false));
    this.close.emit();
  }
}

/**
 * 彈窗裡依序的 Tab 停留點
 * 內文過長、裡面又沒有可聚焦元素時，Chrome 會讓 .modal-body 自己成為停留點（鍵盤才捲得動），所以也算進來（只在 Chrome 實測）
 */
function tabStops(dialog: HTMLElement): HTMLElement[] {
  const stops = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.tabIndex >= 0 && !(el as HTMLButtonElement).disabled && el.getClientRects().length > 0,
  );
  const body = dialog.querySelector<HTMLElement>('.modal-body');
  if (body && body.scrollHeight > body.clientHeight && !stops.some((el) => body.contains(el))) {
    stops.push(body);
  }
  return stops;
}

/** 點在面板外：target 是 dialog 本身（面板內的元素都不算），座標又在面板範圍外（木框邊也是 dialog，但在範圍內） */
function isOnBackdrop(event: MouseEvent): boolean {
  const dialog = event.currentTarget as HTMLElement;
  if (event.target !== dialog) return false;
  const rect = dialog.getBoundingClientRect();
  return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
}

/** jsdom 與很舊的瀏覽器沒有 showModal()，退回一般的 open 屬性（不會鎖焦點） */
function showModal(dialog: HTMLDialogElement): void {
  if (typeof dialog.showModal === 'function') {
    dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }
}

function canRestoreFocus(el: HTMLElement | null | undefined): el is HTMLElement {
  return !!el && el.isConnected && !(el as HTMLButtonElement).disabled;
}
