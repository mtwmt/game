import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

/** 全站共用的 SEO 資料；網址一律以 `/` 結尾，和 GitHub Pages 實際回應的網址一致（不帶斜線會被 301 轉過去） */
export const SITE = {
  name: '線上小遊戲中心',
  /** 分頁標題的後半段：「頁面標題 | 這段」 */
  titleSuffix: '線上小遊戲中心 - 免費經典遊戲合集',
  url: 'https://mtwmt.com/game/',
  author: 'Mandy',
  /** 分享預覽圖：public/og-image.png，首頁截圖 */
  image: { url: 'https://mtwmt.com/game/og-image.png', width: 1200, height: 630, alt: '線上小遊戲中心首頁：寵物連連看、踩地雷、中國象棋、貪食蛇' },
} as const;

export interface SeoConfig {
  title: string;
  description: string;
  keywords?: string;
  /** 相對於網站根目錄的路徑：首頁是 ''，遊戲頁像 'snake/'（結尾要有斜線） */
  path: string;
  /** website：首頁；game：遊戲頁（結構化資料用 VideoGame） */
  type: 'website' | 'game';
  /** 分頁標題整串自訂；沒給就是「title | 網站名」（首頁的 title 就是網站名，不能再接一次） */
  documentTitle?: string;
}

const JSON_LD_ID = 'seo-structured-data';

/**
 * 頁面的 title、description、canonical、Open Graph、Twitter Card 與 JSON-LD。
 * 伺服器端（預先產生 HTML）與瀏覽器都會執行：爬蟲大多只讀 HTML 原始碼，canonical 和 JSON-LD 一定要寫進去
 */
@Injectable({
  providedIn: 'root',
})
export class SeoService {
  private meta = inject(Meta);
  private title = inject(Title);
  private document = inject(DOCUMENT);

  /** 把路徑換成完整網址 */
  static pageUrl(path: string): string {
    return SITE.url + path;
  }

  updateSeoTags(config: SeoConfig): void {
    const url = SeoService.pageUrl(config.path);
    this.title.setTitle(config.documentTitle ?? `${config.title} | ${SITE.titleSuffix}`);

    this.meta.updateTag({ name: 'description', content: config.description });
    if (config.keywords) {
      this.meta.updateTag({ name: 'keywords', content: config.keywords });
    }
    this.meta.updateTag({ name: 'author', content: SITE.author });

    this.updateCanonical(url);
    this.updateOpenGraphTags(config, url);
    this.updateTwitterCardTags(config, url);
    this.updateStructuredData(config, url);
  }

  /** Open Graph（Facebook、LINE 等的分享預覽） */
  private updateOpenGraphTags(config: SeoConfig, url: string): void {
    const tags: Record<string, string> = {
      'og:title': config.title,
      'og:description': config.description,
      'og:type': 'website',
      'og:url': url,
      'og:image': SITE.image.url,
      'og:image:width': String(SITE.image.width),
      'og:image:height': String(SITE.image.height),
      'og:image:alt': SITE.image.alt,
      'og:site_name': SITE.name,
      'og:locale': 'zh_TW',
    };
    for (const [property, content] of Object.entries(tags)) {
      this.meta.updateTag({ property, content });
    }
  }

  private updateTwitterCardTags(config: SeoConfig, url: string): void {
    const tags: Record<string, string> = {
      'twitter:card': 'summary_large_image',
      'twitter:url': url,
      'twitter:title': config.title,
      'twitter:description': config.description,
      'twitter:image': SITE.image.url,
      'twitter:image:alt': SITE.image.alt,
    };
    for (const [name, content] of Object.entries(tags)) {
      this.meta.updateTag({ name, content });
    }
  }

  /** index.html 已經有一個 canonical（首頁），沿用同一個元素改 href */
  private updateCanonical(url: string): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }

  /** 結構化資料（JSON-LD）：首頁是 WebSite，遊戲頁是 VideoGame，都標出作者與所屬網站 */
  private updateStructuredData(config: SeoConfig, url: string): void {
    const author = { '@type': 'Person', name: SITE.author };
    const data =
      config.type === 'game'
        ? {
            '@context': 'https://schema.org',
            '@type': 'VideoGame',
            name: config.title,
            description: config.description,
            url,
            image: SITE.image.url,
            inLanguage: 'zh-TW',
            author,
            genre: '益智遊戲',
            gamePlatform: '網頁瀏覽器',
            applicationCategory: 'Game',
            operatingSystem: '任何可以開網頁的裝置',
            isAccessibleForFree: true,
            offers: { '@type': 'Offer', price: 0, priceCurrency: 'TWD' },
            isPartOf: { '@type': 'WebSite', name: SITE.name, url: SITE.url },
          }
        : {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: SITE.name,
            description: config.description,
            url,
            image: SITE.image.url,
            inLanguage: 'zh-TW',
            author,
          };

    let script = this.document.getElementById(JSON_LD_ID) as HTMLScriptElement | null;
    if (!script) {
      script = this.document.createElement('script');
      script.id = JSON_LD_ID;
      script.type = 'application/ld+json';
      this.document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(data);
  }
}
