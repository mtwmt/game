import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** 可用寬度的 CSS 變數：棋盤大小（shared/styles/_board-fit.scss）用它計算 */
const VIEWPORT_WIDTH_VAR = '--viewport-w';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly title = signal('game');

  year = new Date().getFullYear();

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => this.trackViewportWidth(destroyRef));
  }

  /**
   * 把不含捲軸的視窗寬度寫進 CSS 變數
   * 100vw 會包含直向捲軸，在捲軸佔寬度的系統上棋盤會多出一條捲軸的寬度
   */
  private trackViewportWidth(destroyRef: DestroyRef): void {
    const root = document.documentElement;
    const update = () => root.style.setProperty(VIEWPORT_WIDTH_VAR, `${root.clientWidth}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(root);
    destroyRef.onDestroy(() => observer.disconnect());
  }
}
