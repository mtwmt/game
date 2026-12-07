import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SPONSOR_LINK } from '../shared/components/sponsor/sponsor-link';
import { Home } from './home';

describe('Home', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('標題列有 GitHub Star 和贊助鈕、沒有首頁鈕；遊戲列表下方的大贊助區保留', () => {
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('app-game-header iframe.github-star')).not.toBeNull();
    expect(host.querySelector('app-game-header a.sponsor-btn')?.getAttribute('href')).toBe(SPONSOR_LINK.href);
    expect(host.querySelector('app-game-header a[aria-label="首頁"]')).toBeNull();
    const card = host.querySelector<HTMLAnchorElement>('app-sponsor a.sponsor-link');
    expect(card?.getAttribute('href')).toBe(SPONSOR_LINK.href);

    fixture.destroy();
  });
});
