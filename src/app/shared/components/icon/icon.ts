import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type IconName =
  | 'mine'
  | 'flag'
  | 'cross'
  | 'restart'
  | 'check'
  | 'home'
  | 'help'
  | 'close'
  | 'play'
  | 'pause'
  | 'shuffle'
  | 'hint'
  | 'history'
  | 'undo'
  | 'grid'
  | 'cup'
  | 'github'
  | 'arrow-up'
  | 'arrow-down'
  | 'arrow-left'
  | 'arrow-right';

/** 箭頭方向對應的旋轉角度（以向上為 0 度） */
const ARROW_ROTATION: Partial<Record<IconName, number>> = {
  'arrow-up': 0,
  'arrow-right': 90,
  'arrow-down': 180,
  'arrow-left': 270,
};

/**
 * 全站共用向量圖示（16×16 viewBox）
 * 主色為 currentColor；旗面與叉叉等強調處使用 --icon-accent
 */
@Component({
  selector: 'app-icon',
  template: `
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      @switch (name()) {
        @case ('mine') {
          <g stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
            <path d="M8 1.5v13M1.5 8h13M3.4 3.4l9.2 9.2M12.6 3.4l-9.2 9.2" />
          </g>
          <circle cx="8" cy="8" r="4.6" fill="currentColor" />
          <circle cx="6.4" cy="6.4" r="1.2" fill="#fff" fill-opacity="0.85" />
        }
        @case ('flag') {
          <path d="M8.6 2.2 14 5 8.6 7.8Z" fill="var(--icon-accent, var(--color-flag))" />
          <path d="M7.2 2h1.6v9.2H7.2zM4.2 11.4h7.6v2.4H4.2z" fill="currentColor" />
        }
        @case ('cross') {
          <path
            d="M3.5 3.5l9 9M12.5 3.5l-9 9"
            stroke="var(--icon-accent, var(--color-flag))"
            stroke-width="2.2"
            stroke-linecap="round"
          />
        }
        @case ('restart') {
          <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12.6 9.2A4.8 4.8 0 1 1 11 4.4" />
            <path d="M11.4 1.6 11.2 4.6 8.2 4.4" />
          </g>
        }
        @case ('undo') {
          <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5.2 6.4h5a3.4 3.4 0 0 1 0 6.8H6.6" />
            <path d="M7.6 3.6 4.8 6.4l2.8 2.8" />
          </g>
        }
        @case ('check') {
          <path d="M3 8.4l3.2 3.2L13 4.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
        }
        @case ('home') {
          <path d="M2 7.6 8 2.4l6 5.2M3.8 6.4V13.6h3V10h2.4v3.6h3V6.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" />
        }
        @case ('help') {
          <path d="M5.6 5.8a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
          <circle cx="8" cy="13" r="1.2" fill="currentColor" />
        }
        @case ('close') {
          <path d="M3.8 3.8l8.4 8.4M12.2 3.8l-8.4 8.4" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        }
        @case ('play') {
          <path d="M4.5 2.6v10.8L13 8Z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round" />
        }
        @case ('pause') {
          <path d="M4 2.8h2.8v10.4H4zM9.2 2.8H12v10.4H9.2z" fill="currentColor" />
        }
        @case ('shuffle') {
          <g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <path d="M2 4.5h2.6c3.4 0 3.4 7 6.8 7H14M2 11.5h2.6c1.3 0 2-1 2.6-2.2M9.4 6.7c.6-1.2 1.3-2.2 2.6-2.2H14" />
            <path d="M12 2.6 14 4.5 12 6.4M12 9.6l2 1.9-2 1.9" />
          </g>
        }
        @case ('hint') {
          <path d="M8 1.8a4.2 4.2 0 0 0-2.4 7.6c.5.4.8.9.8 1.5v.6h3.2v-.6c0-.6.3-1.1.8-1.5A4.2 4.2 0 0 0 8 1.8Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
          <path d="M6.2 13.4h3.6M6.8 15h2.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
        }
        @case ('history') {
          <g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <path d="M2.6 8a5.4 5.4 0 1 0 1.6-3.8" />
            <path d="M2.4 2.2v2.6H5M8 5v3.2l2.2 1.4" />
          </g>
        }
        @case ('grid') {
          <g fill="currentColor">
            <rect x="2.2" y="2.2" width="4.6" height="4.6" />
            <rect x="9.2" y="2.2" width="4.6" height="4.6" />
            <rect x="2.2" y="9.2" width="4.6" height="4.6" />
            <rect x="9.2" y="9.2" width="4.6" height="4.6" />
          </g>
        }
        @case ('cup') {
          <!-- 贊助的杯子：取自 sop 專案的 donate.svg（原 viewBox 26 14 84 96），等比縮成高 16、寬 14，水平置中；熱氣用 --icon-accent -->
          <g transform="translate(1 0) scale(0.1666667) translate(-26 -14)">
            <path d="M33 46h51v23c0 17-11 29-26 29S33 86 33 69V46z" fill="currentColor" />
            <path d="M79 51h8c14 0 20 7 20 18s-7 18-22 18h-8v-10h7c8 0 12-3 12-8s-4-8-12-8h-5V51z" fill="currentColor" />
            <rect x="28" y="103" width="70" height="5" fill="currentColor" />
            <path d="M45 24h5v16h-5zM59 18h5v22h-5zM73 25h5v15h-5z" fill="var(--icon-accent, currentColor)" />
          </g>
        }
        @case ('github') {
          <!-- GitHub 標誌：Octicons mark-github（MIT） -->
          <path
            d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
            fill="currentColor"
          />
        }
        @default {
          <path
            d="M8 2.4 13.4 8.6H10V13.6H6V8.6H2.6Z"
            fill="currentColor"
            [attr.transform]="'rotate(' + rotation() + ' 8 8)'"
          />
        }
      }
    </svg>
  `,
  host: { class: 'inline-block size-[1em] shrink-0 align-middle' },
  styles: ':host svg { display: block; width: 100%; height: 100%; overflow: visible; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Icon {
  readonly name = input.required<IconName>();

  protected rotation(): number {
    return ARROW_ROTATION[this.name()] ?? 0;
  }
}
