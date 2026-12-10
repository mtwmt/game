import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

const VIEWPORT_WIDTH_VAR = '--viewport-w';

/** jsdom 沒有 ResizeObserver：用替身記下建立了幾個、有沒有開始觀察與中斷 */
class ResizeObserverStub {
  static instances: ResizeObserverStub[] = [];

  readonly observe = jest.fn();
  readonly unobserve = jest.fn();
  readonly disconnect = jest.fn();

  constructor(readonly callback: () => void) {
    ResizeObserverStub.instances.push(this);
  }
}

describe('App', () => {
  const root = document.documentElement;
  const originalResizeObserver = window.ResizeObserver;
  let clientWidth: jest.SpyInstance<number, []>;

  beforeEach(async () => {
    ResizeObserverStub.instances = [];
    window.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
    clientWidth = jest.spyOn(root, 'clientWidth', 'get').mockReturnValue(1024);

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    window.ResizeObserver = originalResizeObserver;
    root.style.removeProperty(VIEWPORT_WIDTH_VAR);
    jest.restoreAllMocks();
  });

  it('顯示路由出口與頁尾（含今年年份）', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const footer = compiled.querySelector('footer');
    expect(compiled.querySelector('router-outlet')).not.toBeNull();
    expect(footer?.textContent).toContain('以 Angular 製作');
    expect(footer?.textContent).toContain(`2025–${new Date().getFullYear()}`);
  });

  it('頁尾在外框 .shell 裡（遊戲頁靠 app.scss 的 .shell:has(.frame) 隱藏頁尾，class 不能拿掉）', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.shell > footer.site-footer')).not.toBeNull();
  });

  it('第一次渲染後把不含捲軸的視窗寬度寫進 CSS 變數，並開始觀察大小變化', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    expect(root.style.getPropertyValue(VIEWPORT_WIDTH_VAR)).toBe('1024px');
    expect(ResizeObserverStub.instances).toHaveLength(1);
    expect(ResizeObserverStub.instances[0].observe).toHaveBeenCalledWith(root);
  });

  it('視窗大小改變時更新寬度，元件銷毀後停止觀察', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const [observer] = ResizeObserverStub.instances;

    clientWidth.mockReturnValue(390);
    observer.callback();
    expect(root.style.getPropertyValue(VIEWPORT_WIDTH_VAR)).toBe('390px');

    expect(observer.disconnect).not.toHaveBeenCalled();
    fixture.destroy();
    expect(observer.disconnect).toHaveBeenCalledTimes(1);
  });
});
