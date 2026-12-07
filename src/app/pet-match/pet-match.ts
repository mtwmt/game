import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { GameHeader } from '../shared/components/game-header/game-header';
import { Icon } from '../shared/components/icon/icon';
import { GridNav } from '../shared/directives/grid-nav';
import { SeoService } from '../shared/services/seo.service';
import { recordOnFinish } from '../shared/utils/records';
import { PetIcon } from './pet-icon/pet-icon';
import { PET_LABELS, PET_NAMES, PetName } from './pet-icon/pet-icon-data';
import { GameRule, GameStatus, LevelStatus, LevelType, PathSegment, Tile } from './pet-match.interface';
import { PetMatchService } from './pet-match.service';
import { GAME_CONFIG, GAME_CONSTANTS, getLevelType } from './utils/pet-match-config';
import { PetMatchValidation } from './utils/pet-match-validation';

/** 整場結束（時間到、沒有能消的、全部破關）的狀態 */
const FINISHED_STATUSES: readonly GameStatus[] = [GameStatus.TIME_UP, GameStatus.NO_MOVES, GameStatus.COMPLETE];

/** 剩下幾秒時，時間條與計數器改成警示色 */
const LOW_TIME_SECONDS = 30;

/** 連線繞到棋盤外時，畫在離邊緣多遠（以格為單位），讓線貼著凹槽邊框 */
const OUTSIDE_LANE = 0.2;

/** 各關消除後的補位方向，用於開場訊息 */
const GRAVITY_TEXT: Record<LevelType, string | null> = {
  classic: null,
  down: '消掉後，上面的牌會往下補',
  up: '消掉後，下面的牌會往上補',
  left: '消掉後，右邊的牌會往左補',
  right: '消掉後，左邊的牌會往右補',
};

/** 棋盤上一格的畫面資料 */
interface CellView {
  tile: Tile | null;
  pet: PetName | null;
  label: string;
  selected: boolean;
  hint: boolean;
}

@Component({
  selector: 'app-pet-match',
  imports: [GameHeader, GridNav, Icon, PetIcon],
  templateUrl: './pet-match.html',
  styleUrl: './pet-match.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:visibilitychange)': 'onVisibilityChange()' },
})
export class PetMatch implements OnInit, OnDestroy {
  private petMatchService = inject(PetMatchService);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private seoService = inject(SeoService);

  protected readonly gameState = this.petMatchService.gameState;

  protected readonly gameRules: GameRule = {
    title: '寵物連連看遊戲規則',
    rules: [
      '點兩張相同的寵物，把它們消掉',
      '兩張牌之間的連線最多只能轉 2 個彎，可以從棋盤外圍繞過去',
      '連線不能穿過其他牌',
      '每消掉一對得 10 分',
      '每關限時 5 分鐘，時間到就結束',
      '消掉所有牌就過關，共 5 關',
      '第 2 關起，消掉後其他牌會往固定方向補位',
      '重排和提示整場各有 5 次',
      '鍵盤：方向鍵移動，Enter 選牌',
    ],
  };

  // ── UI 狀態 ──
  /** 目前選中的牌（最多兩張） */
  private readonly selectedIds = signal<readonly number[]>([]);
  /** 配對成功時短暫顯示的連線 */
  protected readonly path = signal<readonly PathSegment[] | null>(null);
  /** 提示重閃：每切換一次，虛線框重新閃一輪 */
  protected readonly hintAgain = signal(false);
  /** 遊戲進行中的回饋文字；結束狀態的文字由 message() 決定 */
  private readonly feedback = signal('');

  private pathTimeout?: ReturnType<typeof setTimeout>;
  private clearTimeoutId?: ReturnType<typeof setTimeout>;
  /** 規則彈窗開著（倒數要暫停） */
  private rulesOpen = false;

  // ── 從遊戲狀態衍生 ──
  protected readonly level = computed(() => this.gameState().level);
  protected readonly score = computed(() => this.gameState().score);
  protected readonly remainingShuffles = computed(() => {
    const s = this.gameState();
    return s.maxShufflesPerGame - s.totalShufflesUsed;
  });
  protected readonly remainingHints = computed(() => {
    const s = this.gameState();
    return s.maxHintsPerGame - s.totalHintsUsed;
  });
  protected readonly isPlaying = computed(() => PetMatchValidation.canMakeMove(this.gameState()));

  protected readonly scoreText = computed(() => this.score().toString().padStart(4, '0'));
  protected readonly countdownText = computed(() => formatClock(this.gameState().countdownTime));
  protected readonly timeProgress = computed(() => this.gameState().countdownTime / GAME_CONFIG.maxLevelTime);
  protected readonly lowTime = computed(() => this.gameState().countdownTime <= LOW_TIME_SECONDS);

  protected readonly cells = computed<CellView[]>(() => {
    const state = this.gameState();
    const selected = this.selectedIds();
    return state.board.flat().map((tile) => {
      if (!tile) return { tile: null, pet: null, label: '', selected: false, hint: false };
      const pet = PET_NAMES[tile.petType];
      return {
        tile,
        pet,
        label: PET_LABELS[pet],
        selected: selected.includes(tile.id),
        hint: PetMatchValidation.isHintTile(tile, state),
      };
    });
  });

  /** 連線折線：座標以格為單位、取格子中心；外圍的線貼著棋盤邊 */
  protected readonly pathPoints = computed(() => {
    const segments = this.path();
    if (!segments?.length) return '';
    const { width, height } = this.gameState();
    const lane = (v: number, size: number) =>
      v < 0 ? -OUTSIDE_LANE : v >= size ? size + OUTSIDE_LANE : v + 0.5;
    const points = [segments[0].start, ...segments.map((s) => s.end)];
    return points.map((p) => `${lane(p.x, width)},${lane(p.y, height)}`).join(' ');
  });

  /** 最高分：整場結束時交出總分 */
  private readonly record = recordOnFinish(
    () => FINISHED_STATUSES.includes(this.gameState().gameStatus),
    () => 'pet-match',
    () => this.score(),
    'higher'
  );

  /** 結束訊息後面接的紀錄說明 */
  private readonly recordSuffix = computed(() => {
    const record = this.record();
    if (record?.isNew) return '，新紀錄！';
    return record?.previous ? `，最高\u00a0${record.previous}` : '';
  });

  /** 訊息列：結束狀態優先，其他時候顯示最近一次操作的回饋 */
  protected readonly message = computed<{ text: string; tone: 'normal' | 'danger' | 'success'; action: 'restart' | 'next' | null }>(() => {
    const state = this.gameState();
    switch (state.gameStatus) {
      case GameStatus.TIME_UP:
        return { text: `時間到，得分\u00a0${state.score}${this.recordSuffix()}`, tone: 'danger', action: 'restart' };
      case GameStatus.NO_MOVES:
        return { text: `沒有能消的組合了，得分\u00a0${state.score}${this.recordSuffix()}`, tone: 'danger', action: 'restart' };
      case GameStatus.COMPLETE:
        return { text: `全部破關！總分\u00a0${state.score}${this.recordSuffix()}`, tone: 'success', action: 'restart' };
    }
    if (state.levelStatus === LevelStatus.COMPLETED) {
      return { text: `第 ${state.level} 關過關，用時 ${formatClock(state.gameTime)}`, tone: 'success', action: 'next' };
    }
    return { text: this.feedback() || this.levelIntro(state.level), tone: 'normal', action: null };
  });

  ngOnInit() {
    this.seoService.updateSeoTags({
      title: '寵物連連看',
      description: '可愛寵物連連看遊戲！找出相同的寵物圖案，用最多 2 個轉彎的線連接消除。支援多種關卡和重力補位效果，考驗你的眼力和策略。免費線上玩，支援手機電腦！',
      keywords: '連連看,寵物連連看,益智遊戲,配對遊戲,消除遊戲,免費遊戲,線上遊戲,Match Game',
      type: 'game',
      url: 'https://mtwmt.com/game/pet-match',
      canonical: 'https://mtwmt.com/game/pet-match',
    });

    // 盤面是亂數且依螢幕大小決定，只在瀏覽器產生；預先渲染的頁面不放盤面，避免和瀏覽器的盤面對不上
    if (this.isBrowser) {
      this.petMatchService.setDeviceType(window.innerWidth <= 768, window.innerWidth, window.innerHeight);
      this.petMatchService.initializeGame();
      // 在背景分頁開啟時，一載入就先暫停，切過來才開始倒數
      this.syncTimers();
    }
  }

  ngOnDestroy() {
    this.clearTimers();
    this.petMatchService.cleanup();
  }

  /** 切到別的分頁時暫停倒數，回來再繼續 */
  protected onVisibilityChange() {
    this.syncTimers();
  }

  /** 看規則時暫停倒數，關掉再繼續（和切分頁同一條路） */
  protected onRulesOpenChange(open: boolean) {
    this.rulesOpen = open;
    this.syncTimers();
  }

  /** 分頁隱藏或規則開著就暫停；兩者都沒有才繼續（例如開著規則切走再回來，仍然暫停） */
  private syncTimers() {
    if (document.hidden || this.rulesOpen) this.petMatchService.pauseTimers();
    else this.petMatchService.resumeTimers();
  }

  protected onTileClick(tile: Tile) {
    if (!PetMatchValidation.canClickTile(tile, this.gameState()) || this.path()) return;

    if (PetMatchValidation.isHintTile(tile, this.gameState())) {
      this.petMatchService.hideHint();
    }

    const selected = this.selectedIds();
    if (selected.includes(tile.id)) {
      this.selectedIds.set(selected.filter((id) => id !== tile.id));
      return;
    }

    clearTimeout(this.clearTimeoutId);
    const next = selected.length >= 2 ? [tile.id] : [...selected, tile.id];
    this.selectedIds.set(next);
    if (next.length === 2) this.checkMatch(next[0], next[1]);
  }

  private checkMatch(firstId: number, secondId: number) {
    const board = this.gameState().board.flat();
    const first = board.find((t) => t?.id === firstId);
    const second = board.find((t) => t?.id === secondId);
    if (!first || !second) return;

    const shufflesBefore = this.gameState().totalShufflesUsed;
    const result = this.petMatchService.attemptMatch(first, second);

    if (result.success && result.path) {
      const autoShuffled = this.gameState().totalShufflesUsed > shufflesBefore;
      this.feedback.set(
        autoShuffled
          ? `沒有能消的組合，已自動重排，剩 ${this.remainingShuffles()} 次`
          : `消掉一對 +${GAME_CONSTANTS.MATCH_SCORE}`
      );
      this.path.set(result.path);
      this.selectedIds.set([]);
      this.pathTimeout = setTimeout(() => this.path.set(null), GAME_CONSTANTS.PATH_ANIMATION_TIME);
      return;
    }

    this.feedback.set(
      first.petType !== second.petType ? '這兩張不是同一種寵物。' : '這兩張連不起來，連線最多轉兩個彎。'
    );
    this.clearTimeoutId = setTimeout(() => this.selectedIds.set([]), GAME_CONSTANTS.SELECTION_CLEAR_TIME);
  }

  protected onMessageAction(action: 'restart' | 'next') {
    if (action === 'next') this.nextLevel();
    else this.resetGame();
  }

  protected nextLevel() {
    this.resetUi();
    this.petMatchService.nextLevel();
  }

  protected resetGame() {
    this.resetUi();
    this.petMatchService.resetGame();
  }

  protected shuffleTiles() {
    this.resetUi();
    this.petMatchService.shuffleTiles();
    this.feedback.set(`重排好了，剩 ${this.remainingShuffles()} 次`);
  }

  protected useHint() {
    this.selectedIds.set([]);
    // 提示框還在（閃完也還留著）：同一對再閃一次，不扣次數
    if (this.gameState().showHint) {
      this.hintAgain.update((again) => !again);
      this.feedback.set('提示：虛線框那一對，不扣次數');
      return;
    }
    this.petMatchService.useHint();
    this.feedback.set(this.gameState().showHint ? '提示：虛線框的那一對' : '');
  }

  private levelIntro(level: number): string {
    const gravity = GRAVITY_TEXT[getLevelType(level)];
    return gravity ? `第 ${level} 關：${gravity}。` : '點兩張相同的寵物。';
  }

  private resetUi() {
    this.clearTimers();
    this.selectedIds.set([]);
    this.path.set(null);
    this.feedback.set('');
  }

  private clearTimers() {
    clearTimeout(this.pathTimeout);
    clearTimeout(this.clearTimeoutId);
  }
}

/** 秒數轉成 mm:ss */
function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}
