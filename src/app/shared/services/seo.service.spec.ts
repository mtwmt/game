import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SITE, SeoService } from './seo.service';

describe('SeoService', () => {
  let seo: SeoService;
  let doc: Document;

  const canonical = () => doc.head.querySelectorAll<HTMLLinkElement>('link[rel="canonical"]');
  const jsonLd = () => doc.head.querySelectorAll<HTMLScriptElement>('script[type="application/ld+json"]');
  const metaContent = (selector: string) => doc.head.querySelector<HTMLMetaElement>(`meta[${selector}]`)?.content;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    seo = TestBed.inject(SeoService);
    doc = TestBed.inject(DOCUMENT);
    doc.head.querySelectorAll('link[rel="canonical"], script[type="application/ld+json"]').forEach((el) => el.remove());
    // 和 index.html 一樣，一開始就有首頁的 canonical
    const link = doc.createElement('link');
    link.rel = 'canonical';
    link.href = SITE.url;
    doc.head.appendChild(link);
  });

  it('遊戲頁的 canonical、og:url 是自己的網址（結尾有斜線），不是首頁', () => {
    seo.updateSeoTags({ title: '中國象棋', description: '說明', path: 'chinese-chess/', type: 'game' });

    expect(canonical()).toHaveLength(1);
    expect(canonical()[0].getAttribute('href')).toBe('https://mtwmt.com/game/chinese-chess/');
    expect(metaContent('property="og:url"')).toBe('https://mtwmt.com/game/chinese-chess/');
    expect(metaContent('name="twitter:url"')).toBe('https://mtwmt.com/game/chinese-chess/');
    expect(doc.title).toBe(`中國象棋 | ${SITE.titleSuffix}`);
  });

  it('首頁用自訂的分頁標題，不會出現兩次網站名', () => {
    seo.updateSeoTags({ title: SITE.name, documentTitle: '線上小遊戲中心 - 免費經典遊戲合集 | 貪食蛇', description: '說明', path: '', type: 'website' });

    expect(doc.title).toBe('線上小遊戲中心 - 免費經典遊戲合集 | 貪食蛇');
    expect(doc.title.split(SITE.name)).toHaveLength(2);
  });

  it('分享預覽圖指向 public/og-image.png，帶尺寸與替代文字；不放不屬於本站的 Twitter 帳號', () => {
    seo.updateSeoTags({ title: '首頁', description: '說明', path: '', type: 'website' });

    expect(metaContent('property="og:image"')).toBe('https://mtwmt.com/game/og-image.png');
    expect(metaContent('property="og:image:width"')).toBe('1200');
    expect(metaContent('property="og:image:height"')).toBe('630');
    expect(metaContent('property="og:image:alt"')).toBeTruthy();
    expect(metaContent('name="twitter:image"')).toBe('https://mtwmt.com/game/og-image.png');
    expect(doc.head.querySelector('meta[name="twitter:site"], meta[name="twitter:creator"]')).toBeNull();
    expect(metaContent('name="author"')).toBe('Mandy');
  });

  it('結構化資料：遊戲頁是 VideoGame、首頁是 WebSite，作者是 Mandy；換頁時沿用同一個 script，不會越加越多', () => {
    seo.updateSeoTags({ title: '踩地雷', description: '踩地雷說明', path: 'minesweeper/', type: 'game' });
    const game = JSON.parse(jsonLd()[0].textContent!);
    expect(game).toMatchObject({
      '@type': 'VideoGame',
      name: '踩地雷',
      url: 'https://mtwmt.com/game/minesweeper/',
      author: { '@type': 'Person', name: 'Mandy' },
      isAccessibleForFree: true,
      isPartOf: { '@type': 'WebSite', url: SITE.url },
    });

    seo.updateSeoTags({ title: '線上小遊戲中心', description: '首頁說明', path: '', type: 'website' });
    expect(jsonLd()).toHaveLength(1);
    expect(canonical()).toHaveLength(1);
    expect(JSON.parse(jsonLd()[0].textContent!)).toMatchObject({ '@type': 'WebSite', url: SITE.url, name: SITE.name });
  });
});
