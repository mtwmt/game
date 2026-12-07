import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Modal } from './modal.component';

/** 用彈窗的頁面：開啟鈕＋彈窗；autoClose 為 false 時只記次數，不關彈窗 */
@Component({
  imports: [Modal],
  template: `
    <button type="button" class="opener" (click)="open.set(true)">開啟</button>
    <button type="button" class="custom-return" [disabled]="disableCustom()">指定目標</button>
    <app-modal [isOpen]="open()" title="測試彈窗" [returnFocus]="customReturn()" (close)="onClose()">
      <a href="#rule" class="inner-link">內文連結</a>
    </app-modal>
  `,
})
class ModalHost {
  readonly open = signal(false);
  readonly customReturn = signal<HTMLElement | null>(null);
  readonly disableCustom = signal(false);
  autoClose = true;
  closeCount = 0;

  onClose(): void {
    this.closeCount++;
    if (this.autoClose) this.open.set(false);
  }
}

describe('Modal', () => {
  let fixture: ComponentFixture<ModalHost>;
  let host: ModalHost;
  let el: HTMLElement;
  let showModal: jest.Mock;

  const render = () => {
    fixture.detectChanges();
    TestBed.tick();
  };
  const opener = () => el.querySelector<HTMLButtonElement>('.opener')!;
  const dialog = () => el.querySelector<HTMLDialogElement>('dialog.modal');
  const closeButton = () => el.querySelector<HTMLButtonElement>('.modal-close')!;

  /** 像使用者一樣：焦點在開啟鈕上，按下去 */
  const openFromButton = () => {
    opener().focus();
    opener().click();
    render();
  };
  const pressEscape = (target: HTMLElement) => {
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    render();
    return event;
  };
  /** 面板固定在 (100,100)–(300,300)：jsdom 不排版，用替身給位置 */
  const placePanel = () =>
    jest.spyOn(dialog()!, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 100, 200, 200));
  const OUTSIDE = { clientX: 20, clientY: 20 };
  const INSIDE = { clientX: 150, clientY: 150 };
  /** 按下（pointerdown）再放開（click）；click 的 target 是兩個位置的共同祖先，拖出或拖入面板時就是 dialog */
  const pointer = (downOn: HTMLElement, down: { clientX: number; clientY: number }, up: { clientX: number; clientY: number }) => {
    downOn.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, ...down }));
    dialog()!.dispatchEvent(new MouseEvent('click', { bubbles: true, ...up }));
    render();
  };

  beforeEach(() => {
    // jsdom 沒有 showModal()：用替身記下呼叫，並像瀏覽器一樣加上 open 屬性
    showModal = jest.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      writable: true,
      value: showModal,
    });

    fixture = TestBed.createComponent(ModalHost);
    host = fixture.componentInstance;
    el = fixture.nativeElement as HTMLElement;
    render();
  });

  afterEach(() => {
    delete (HTMLDialogElement.prototype as Partial<HTMLDialogElement>).showModal;
    jest.restoreAllMocks();
  });

  it('關著時不輸出 dialog', () => {
    expect(dialog()).toBeNull();
  });

  it('開啟時以 showModal() 打開，焦點在關閉鈕', () => {
    openFromButton();

    expect(dialog()).not.toBeNull();
    expect(showModal).toHaveBeenCalledTimes(1);
    expect(dialog()!.open).toBe(true);
    expect(document.activeElement).toBe(closeButton());
  });

  it('按 Esc 送出 close，並取消預設動作（瀏覽器不會再自行關掉 dialog）', () => {
    openFromButton();

    const event = pressEscape(closeButton());

    expect(host.closeCount).toBe(1);
    expect(event.defaultPrevented).toBe(true);
    expect(dialog()).toBeNull();
  });

  it('同一個事件連鎖裡 Esc 接著 cancel，只送一次 close', () => {
    host.autoClose = false;
    openFromButton();

    pressEscape(closeButton());
    const cancel = new Event('cancel', { cancelable: true });
    dialog()!.dispatchEvent(cancel);

    expect(host.closeCount).toBe(1);
    expect(cancel.defaultPrevented).toBe(true);
  });

  it('父元件收到 close 卻沒關：之後再按 Esc、關閉鈕、點遮罩都還會送 close', fakeAsync(() => {
    host.autoClose = false;
    openFromButton();
    placePanel();

    pressEscape(closeButton());
    expect(host.closeCount).toBe(1);
    expect(dialog()).not.toBeNull();

    // 下一次操作是另一個事件，不再被擋
    tick();
    pressEscape(closeButton());
    expect(host.closeCount).toBe(2);

    tick();
    closeButton().click();
    render();
    expect(host.closeCount).toBe(3);

    tick();
    pointer(dialog()!, OUTSIDE, OUTSIDE);
    expect(host.closeCount).toBe(4);
  }));

  it('關掉再開，第二次還關得掉', fakeAsync(() => {
    openFromButton();
    pressEscape(closeButton());
    expect(dialog()).toBeNull();

    tick();
    openFromButton();
    expect(dialog()).not.toBeNull();
    pressEscape(closeButton());

    expect(host.closeCount).toBe(2);
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(opener());
  }));

  it('瀏覽器直接關掉 dialog（原生 close 事件）時補送 close，父元件關掉後焦點回到開啟鈕', () => {
    openFromButton();

    dialog()!.removeAttribute('open');
    dialog()!.dispatchEvent(new Event('close'));
    render();

    expect(host.closeCount).toBe(1);
    expect(dialog()).toBeNull();
    expect(showModal).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(opener());
  });

  it('關閉後焦點回到開啟它的按鈕', () => {
    openFromButton();
    expect(document.activeElement).toBe(closeButton());

    pressEscape(closeButton());

    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(opener());
  });

  it('按關閉鈕也會關閉並歸還焦點', () => {
    openFromButton();

    closeButton().click();
    render();

    expect(host.closeCount).toBe(1);
    expect(document.activeElement).toBe(opener());
  });

  it('按下、放開都在面板外（遮罩）才關；點在面板的木框邊不關', () => {
    host.autoClose = false;
    openFromButton();
    placePanel();

    // 木框邊：target 也是 dialog，但座標在面板範圍內
    pointer(dialog()!, INSIDE, INSIDE);
    expect(host.closeCount).toBe(0);

    pointer(dialog()!, OUTSIDE, OUTSIDE);
    expect(host.closeCount).toBe(1);
  });

  it('在面板內按下、拖到遮罩才放開，不會關', () => {
    host.autoClose = false;
    openFromButton();
    placePanel();
    const text = el.querySelector<HTMLElement>('.inner-link')!;

    pointer(text, INSIDE, OUTSIDE);

    expect(host.closeCount).toBe(0);
    expect(dialog()).not.toBeNull();
  });

  it('在遮罩按下、拖進面板才放開，不會關；下一次按下、放開都在遮罩才關', () => {
    host.autoClose = false;
    openFromButton();
    placePanel();

    pointer(dialog()!, OUTSIDE, INSIDE);
    expect(host.closeCount).toBe(0);

    // 上一次「按下在外面」的紀錄不能留下來：只有 click 在外面不算
    dialog()!.dispatchEvent(new MouseEvent('click', { bubbles: true, ...OUTSIDE }));
    render();
    expect(host.closeCount).toBe(0);

    pointer(dialog()!, OUTSIDE, OUTSIDE);
    expect(host.closeCount).toBe(1);
  });

  it('Tab 在最後一個停留點回到第一個，Shift+Tab 在第一個跳到最後一個', () => {
    // jsdom 不排版，getClientRects() 一律是空的；讓元素都算「有顯示」
    jest
      .spyOn(HTMLElement.prototype, 'getClientRects')
      .mockReturnValue([new DOMRect(0, 0, 10, 10)] as unknown as DOMRectList);
    openFromButton();
    const link = el.querySelector<HTMLAnchorElement>('.inner-link')!;
    const pressTab = (target: HTMLElement, shiftKey: boolean) => {
      const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      return event;
    };

    const back = pressTab(closeButton(), true);
    expect(back.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(link);

    const forward = pressTab(link, false);
    expect(forward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(closeButton());

    // 中間的停留點交給瀏覽器，不攔
    const middle = pressTab(closeButton(), false);
    expect(middle.defaultPrevented).toBe(false);
  });

  it('沒有 showModal() 的環境退回 open 屬性，不會丟例外', () => {
    delete (HTMLDialogElement.prototype as Partial<HTMLDialogElement>).showModal;

    expect(() => openFromButton()).not.toThrow();
    expect(dialog()!.hasAttribute('open')).toBe(true);
    expect(document.activeElement).toBe(closeButton());
  });

  it('有指定 returnFocus 時關閉後焦點回到指定按鈕；初始關著或目標停用時不搶焦點', fakeAsync(() => {
    const customBtn = el.querySelector<HTMLButtonElement>('.custom-return')!;
    opener().focus();
    host.customReturn.set(customBtn);
    render();
    // 彈窗未曾開啟時，更新 returnFocus 不會搶走焦點
    expect(document.activeElement).toBe(opener());

    openFromButton();
    expect(document.activeElement).toBe(closeButton());
    pressEscape(closeButton());
    expect(document.activeElement).toBe(customBtn);

    // 指定目標停用時退回原本開啟它的按鈕
    tick();
    host.disableCustom.set(true);
    render();
    openFromButton();
    pressEscape(closeButton());
    expect(document.activeElement).toBe(opener());
  }));
});
