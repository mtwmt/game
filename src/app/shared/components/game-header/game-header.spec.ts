import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Sponsor } from '../sponsor/sponsor';
import { SPONSOR_LINK } from '../sponsor/sponsor-link';
import { GameHeader, GameRule } from './game-header';

const SPONSOR_URL =
  'https://payment.ecpay.com.tw/QuickCollect/PayData?%2bDPYp4kdkvngewwp7LwqtN30JIC2JQtzCRNKivpV29g%3d';

/** 用標題列的遊戲頁：記下 rulesOpenChange 送出的值 */
@Component({
  imports: [GameHeader],
  template: `<app-game-header title="測試遊戲" [gameRules]="rules" (rulesOpenChange)="events.push($event)" />`,
})
class HeaderHost {
  readonly rules: GameRule = { title: '測試規則', rules: ['第一條', '第二條'] };
  readonly events: boolean[] = [];
}

/** 首頁的標題列：不顯示首頁鈕，顯示 GitHub Star（和 home.html 傳的一樣） */
@Component({
  imports: [GameHeader],
  template: `<app-game-header title="遊戲中心" [showHome]="false" [showStar]="true" />`,
})
class HomeHeaderHost {}

const SPONSOR_LABEL = '請我喝杯咖啡：前往綠界隨喜贊助，可自行填寫贊助金額（在新分頁開啟）';

describe('GameHeader', () => {
  let fixture: ComponentFixture<HeaderHost>;
  let el: HTMLElement;

  const render = () => {
    fixture.detectChanges();
    TestBed.tick();
  };
  const rulesButton = () => el.querySelector<HTMLButtonElement>('button[aria-label="遊戲規則"]')!;
  const closeButton = () => el.querySelector<HTMLButtonElement>('.modal-close')!;
  const events = () => fixture.componentInstance.events;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(HeaderHost);
    el = fixture.nativeElement as HTMLElement;
    render();
  });

  it('打開規則送出 true，按關閉鈕送出 false', () => {
    expect(events()).toEqual([]);

    rulesButton().click();
    render();
    expect(el.querySelector('dialog.modal')).not.toBeNull();
    expect(el.querySelector('.rules')?.textContent).toContain('第一條');
    expect(events()).toEqual([true]);

    closeButton().click();
    render();
    expect(el.querySelector('dialog.modal')).toBeNull();
    expect(events()).toEqual([true, false]);
  });

  it('按 Esc 關閉也送出 false', () => {
    rulesButton().click();
    render();

    closeButton().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    render();

    expect(el.querySelector('dialog.modal')).toBeNull();
    expect(events()).toEqual([true, false]);
  });

  it('已經開著時再按一次規則鈕，不會重複送出', () => {
    rulesButton().click();
    render();
    rulesButton().click();
    render();

    expect(events()).toEqual([true]);
  });

  describe('GitHub Star', () => {
    const star = (root: HTMLElement) => root.querySelector<HTMLAnchorElement>('.game-header-actions a.star-btn');

    it('遊戲頁沒有 Star', () => {
      expect(star(el)).toBeNull();
      expect(el.querySelector('a[href*="github.com"]')).toBeNull();
    });

    it('首頁傳 showStar=true：自己的木鈕連到 repo，在新分頁開啟，不再載 ghbtns', () => {
      const home = TestBed.createComponent(HomeHeaderHost);
      home.detectChanges();
      const homeEl = home.nativeElement as HTMLElement;
      const link = star(homeEl)!;

      expect(link.getAttribute('href')).toBe('https://github.com/mtwmt/game');
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')?.split(/\s+/)).toContain('noopener');
      expect(link.classList).toContain('btn');
      expect(link.classList).toContain('btn--wood');
      expect(homeEl.querySelector('iframe')).toBeNull();
    });

    it('GitHub 圖示加「Star」字；aria-label 以看得到的字開頭', () => {
      const home = TestBed.createComponent(HomeHeaderHost);
      home.detectChanges();
      const link = star(home.nativeElement as HTMLElement)!;

      expect(link.querySelector('app-icon[name="github"] svg path')).not.toBeNull();
      const label = link.querySelector('.star-label')!;
      expect(label.textContent!.trim()).toBe('Star');
      expect(label.getAttribute('aria-hidden')).toBe('true');
      expect(link.getAttribute('aria-label')).toMatch(/^Star.*GitHub.*新分頁/);
    });
  });

  describe('贊助鈕', () => {
    const sponsorButton = (root: HTMLElement = el) => root.querySelector<HTMLAnchorElement>('.game-header-actions a.sponsor-btn');

    it('遊戲頁顯示：連到綠界隨喜贊助，在新分頁開啟', () => {
      const link = sponsorButton()!;
      expect(link).not.toBeNull();
      expect(link.getAttribute('href')).toBe(SPONSOR_URL);
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')?.split(/\s+/)).toEqual(expect.arrayContaining(['noopener', 'noreferrer']));
      expect(link.getAttribute('aria-label')).toBe(SPONSOR_LABEL);
    });

    it('連結、target、rel、aria-label 和首頁的贊助區完全一樣（同一份 SPONSOR_LINK）', () => {
      const card = TestBed.createComponent(Sponsor);
      card.detectChanges();
      const cardLink = (card.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('a.sponsor-link')!;
      const button = sponsorButton()!;

      for (const name of ['href', 'target', 'rel', 'aria-label']) {
        expect(button.getAttribute(name)).toBe(cardLink.getAttribute(name));
      }
      expect(button.getAttribute('href')).toBe(SPONSOR_LINK.href);
    });

    it('自己的外觀（木底蜂蜜斜面），不是首頁鈕的 btn--wood，也不是遊戲主動作的 btn--primary', () => {
      const link = sponsorButton()!;
      expect(link.classList).toContain('btn');
      expect(link.classList).not.toContain('btn--wood');
      expect(link.classList).not.toContain('btn--primary');
    });

    it('杯子圖示加兩段字「請我喝杯咖啡」「贊助」（依寬度切換）；字都對螢幕報讀隱藏，名稱看 aria-label', () => {
      const link = sponsorButton()!;
      expect(link.querySelector('app-icon[name="cup"] svg')).not.toBeNull();
      const long = link.querySelector('.sponsor-label--long')!;
      const short = link.querySelector('.sponsor-label--short')!;
      expect(long.textContent!.trim()).toBe('請我喝杯咖啡');
      expect(short.textContent!.trim()).toBe('贊助');
      expect(long.getAttribute('aria-hidden')).toBe('true');
      expect(short.getAttribute('aria-hidden')).toBe('true');
    });

    it('看得到的兩段字都包含在 aria-label 裡（label in name），而且「請我喝杯咖啡」在最前面', () => {
      const link = sponsorButton()!;
      const label = link.getAttribute('aria-label')!;
      expect(label.startsWith(link.querySelector('.sponsor-label--long')!.textContent!.trim())).toBe(true);
      expect(label).toContain(link.querySelector('.sponsor-label--short')!.textContent!.trim());
    });

    it('遊戲頁：贊助在首頁鈕左邊，首頁鈕維持最右邊', () => {
      const items = [...el.querySelectorAll('.game-header-actions > *')];
      expect(items.map((item) => item.getAttribute('title') ?? item.getAttribute('aria-label'))).toEqual([SPONSOR_LABEL, '首頁']);
    });

    it('首頁：有贊助鈕，在 Star 右邊（最右邊）；沒有首頁鈕', () => {
      const home = TestBed.createComponent(HomeHeaderHost);
      home.detectChanges();
      const homeEl = home.nativeElement as HTMLElement;

      expect(sponsorButton(homeEl)?.getAttribute('href')).toBe(SPONSOR_LINK.href);
      expect(homeEl.querySelector('a[aria-label="首頁"]')).toBeNull();
      const items = [...homeEl.querySelectorAll('.game-header-actions > *')];
      expect(items.map((item) => item.getAttribute('title') ?? item.getAttribute('aria-label'))).toEqual([expect.stringMatching(/^Star/), SPONSOR_LABEL]);
    });
  });
});
