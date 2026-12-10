import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, PLATFORM_ID, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../shared/components/icon/icon';
import { GameHeader } from '../shared/components/game-header/game-header';
import { Sponsor } from '../shared/components/sponsor/sponsor';
import { GameThumb, GameThumbKind } from './game-thumb/game-thumb';
import { SeoService } from '../shared/services/seo.service';

/** giscus iframe 的來源；它載入完成後會從這裡 postMessage 回報高度 */
const GISCUS_ORIGIN = 'https://giscus.app';

interface Game {
  title: string;
  /** 一句話說明玩法 */
  description: string;
  /** 第三行補充：難度、模式 */
  meta: string;
  route: string;
  thumb: GameThumbKind;
}

@Component({
  selector: 'app-home',
  imports: [RouterLink, GameHeader, GameThumb, Icon, Sponsor],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home implements OnInit {
  private platformId = inject(PLATFORM_ID);
  private isBrowser = isPlatformBrowser(this.platformId);
  private seoService = inject(SeoService);
  private destroyRef = inject(DestroyRef);

  /** giscus 是否已載入；載入前顯示「留言載入中…」 */
  protected readonly commentsReady = signal(false);

  protected readonly games: readonly Game[] = [
    {
      title: '寵物連連看',
      description: '連線最多轉兩個彎，把相同的寵物消掉。',
      meta: '限時過關，共 5 關',
      route: '/pet-match',
      thumb: 'pet-match',
    },
    {
      title: '踩地雷',
      description: '用數字推理地雷在哪，翻開所有安全的格子。',
      meta: '初級、中級、專家',
      route: '/minesweeper',
      thumb: 'minesweeper',
    },
    {
      title: '中國象棋',
      description: '和朋友對下，或挑戰電腦。',
      meta: '雙人、對電腦、75 題殘局',
      route: '/chinese-chess',
      thumb: 'chinese-chess',
    },
    {
      title: '貪食蛇',
      description: '吃到食物就變長，別撞到牆或自己。',
      meta: '鍵盤或觸控',
      route: '/snake',
      thumb: 'snake',
    },
  ];

  ngOnInit() {
    this.seoService.updateSeoTags({
      title: '線上小遊戲中心',
      description: '免費線上小遊戲平台,提供貪食蛇、寵物連連看、中國象棋、踩地雷等經典遊戲。支援電腦手機跨平台遊玩,無需下載即可開始。挑戰你的反應力、邏輯思維和策略規劃能力！',
      keywords: '線上遊戲,免費遊戲,小遊戲,貪食蛇,寵物連連看,中國象棋,踩地雷,益智遊戲,休閒遊戲,網頁遊戲,HTML5遊戲',
      type: 'website',
      url: 'https://mtwmt.com/game/',
      canonical: 'https://mtwmt.com/game/',
    });

    if (this.isBrowser) {
      this.loadGiscus();
    }
  }

  private loadGiscus() {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== GISCUS_ORIGIN) return;
      this.commentsReady.set(true);
      window.removeEventListener('message', onMessage);
    };
    window.addEventListener('message', onMessage);
    this.destroyRef.onDestroy(() => window.removeEventListener('message', onMessage));

    const script = document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.setAttribute('data-repo', 'mtwmt/game');
    script.setAttribute('data-repo-id', 'R_kgDOPz6_7Q');
    script.setAttribute('data-category', 'General');
    script.setAttribute('data-category-id', 'DIC_kwDOPz6_7c4Cwrwj');
    script.setAttribute('data-mapping', 'pathname');
    script.setAttribute('data-strict', '0');
    script.setAttribute('data-reactions-enabled', '1');
    script.setAttribute('data-emit-metadata', '1');
    script.setAttribute('data-input-position', 'top');
    script.setAttribute('data-theme', 'noborder_dark');
    script.setAttribute('data-lang', 'zh-TW');
    script.setAttribute('crossorigin', 'anonymous');
    script.setAttribute('data-loading', 'lazy');
    script.setAttribute('async', '');

    const container = document.getElementById('comments');
    if (container) {
      container.appendChild(script);
    }
  }
}
