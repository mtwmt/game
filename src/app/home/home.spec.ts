import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SPONSOR_LINK } from '../shared/components/sponsor/sponsor-link';
import { Home } from './home';

describe('Home', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('每張遊戲卡都有常駐的進入圖示，不影響連結名稱', () => {
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();
    const tiles = (fixture.nativeElement as HTMLElement).querySelectorAll('a.game-tile');

    expect(tiles).toHaveLength(4);
    tiles.forEach((tile) => {
      expect(tile.querySelector('app-icon.game-go svg')?.getAttribute('aria-hidden')).toBe('true');
    });

    fixture.destroy();
  });

  it('象棋卡片提到殘局，但不寫死題數（殘局不只一種題，題數會變）', () => {
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();
    const card = (fixture.nativeElement as HTMLElement).querySelector('a.game-tile[href="/chinese-chess"]')!;

    expect(card.textContent).toContain('殘局');
    expect(card.textContent).not.toMatch(/\d+\s*題/);

    fixture.destroy();
  });

  it('標題列有贊助鈕、沒有 GitHub Star 和首頁鈕；遊戲列表下方的大贊助區保留', () => {
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('app-game-header a[href*="github.com"]')).toBeNull();
    expect(host.querySelector('app-game-header a.sponsor-btn')?.getAttribute('href')).toBe(SPONSOR_LINK.href);
    expect(host.querySelector('app-game-header a[aria-label="首頁"]')).toBeNull();
    const card = host.querySelector<HTMLAnchorElement>('app-sponsor a.sponsor-link');
    expect(card?.getAttribute('href')).toBe(SPONSOR_LINK.href);

    fixture.destroy();
  });
});
