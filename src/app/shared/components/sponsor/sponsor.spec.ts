import { TestBed } from '@angular/core/testing';
import { Sponsor } from './sponsor';
import { SPONSOR_LINK } from './sponsor-link';

const SPONSOR_URL =
  'https://payment.ecpay.com.tw/QuickCollect/PayData?%2bDPYp4kdkvngewwp7LwqtN30JIC2JQtzCRNKivpV29g%3d';

describe('Sponsor', () => {
  let link: HTMLAnchorElement;

  beforeEach(() => {
    const fixture = TestBed.createComponent(Sponsor);
    fixture.detectChanges();
    link = fixture.nativeElement.querySelector('a.coffee-card');
  });

  it('連到綠界隨喜贊助頁', () => {
    expect(link).not.toBeNull();
    expect(link.getAttribute('href')).toBe(SPONSOR_URL);
  });

  it('在新分頁開啟，rel 含 noopener', () => {
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')?.split(/\s+/)).toContain('noopener');
  });

  it('有 aria-label 說明連結去處', () => {
    expect(link.getAttribute('aria-label')).toBe('請我喝杯咖啡：前往綠界隨喜贊助，可自行填寫贊助金額（在新分頁開啟）');
  });

  it('連結屬性都來自 SPONSOR_LINK（標題列的贊助鈕用同一份）', () => {
    expect(link.getAttribute('href')).toBe(SPONSOR_LINK.href);
    expect(link.getAttribute('target')).toBe(SPONSOR_LINK.target);
    expect(link.getAttribute('rel')).toBe(SPONSOR_LINK.rel);
    expect(link.getAttribute('aria-label')).toBe(SPONSOR_LINK.label);
  });

  it('卡片上看得到的「請我喝杯咖啡」來自 SPONSOR_LINK.title，也是 aria-label 的開頭（label in name）', () => {
    const title = link.querySelector('.coffee-title')!.textContent!.trim();
    expect(title).toBe('請我喝杯咖啡');
    expect(title).toBe(SPONSOR_LINK.title);
    expect(link.getAttribute('aria-label')!.startsWith(title)).toBe(true);
  });

  it('杯子用共用圖示 cup：杯身 currentColor，熱氣用 --icon-accent', () => {
    const cup = link.querySelector('app-icon.coffee-cup[name="cup"]');
    expect(cup).not.toBeNull();
    const fills = [...cup!.querySelectorAll('path, rect')].map((shape) => shape.getAttribute('fill'));
    expect(fills).toEqual(['currentColor', 'currentColor', 'currentColor', 'var(--icon-accent, currentColor)']);
  });

  it('卡片上的 class 不用擋廣告規則會藏的名稱（sponsor-link、sponsor-text 等）', () => {
    const classes = [link, ...link.querySelectorAll('[class]'), link.closest('aside')!].flatMap((el) => [...el.classList]);
    expect(classes.filter((name) => /^sponsor/.test(name))).toEqual([]);
  });
});
