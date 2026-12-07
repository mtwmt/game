import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SPONSOR_LINK } from '../shared/components/sponsor/sponsor-link';
import { PetMatch } from './pet-match';
import { Tile } from './pet-match.interface';
import { GAME_CONFIG } from './utils/pet-match-config';
import { PetMatchLogic } from './utils/pet-match-logic';
import { PetMatchPathfinding } from './utils/pet-match-pathfinding';

/** 秒數轉成畫面上的 mm:ss */
const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

describe('PetMatch', () => {
  let fixture: ComponentFixture<PetMatch>;
  let host: HTMLElement;
  let hidden = false;

  const countdown = () => host.querySelector('.time-counter')!.textContent!.trim();
  const message = () => host.querySelector('.message')!.textContent!.replace(/\s+/g, ' ').trim();
  const advance = (ms: number) => {
    tick(ms);
    fixture.detectChanges();
  };
  const openRules = () => {
    host.querySelector<HTMLButtonElement>('button[aria-label="遊戲規則"]')!.click();
    fixture.detectChanges();
  };
  const closeRules = () => {
    host.querySelector<HTMLButtonElement>('.modal-close')!.click();
    fixture.detectChanges();
  };
  /** 模擬切到別的分頁／切回來 */
  const setHidden = (value: boolean) => {
    hidden = value;
    document.dispatchEvent(new Event('visibilitychange'));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    localStorage.clear();
    hidden = false;
    jest.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
    await TestBed.configureTestingModule({
      imports: [PetMatch],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
  });

  /** 一進頁面就開始倒數，所以要在 fakeAsync 裡建立，計時器才受 tick 控制 */
  const createPetMatch = () => {
    fixture = TestBed.createComponent(PetMatch);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  };

  /** 盤面換成只有左上角相鄰的一對同種寵物，其餘是空格：消掉這一對就過關 */
  const useOnePairBoard = () => {
    jest.spyOn(PetMatchLogic.prototype, 'initializeBoard').mockImplementation((width: number, height: number) =>
      Array.from({ length: height }, (_, y) =>
        Array.from({ length: width }, (_, x): Tile | null =>
          y === 0 && x < 2 ? { id: x, petType: 0, position: { x, y }, selected: false } : null
        )
      )
    );
  };
  /** 點左上角那一對，消掉後過關 */
  const matchLastPair = () => {
    const tiles = host.querySelectorAll<HTMLButtonElement>('.board .tile');
    tiles[0].click();
    tiles[1].click();
    fixture.detectChanges();
  };

  it('贊助在標題列（連到綠界），木框下方沒有贊助區', fakeAsync(() => {
    createPetMatch();
    const links = host.querySelectorAll<HTMLAnchorElement>('app-game-header a.sponsor-btn');
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute('href')).toBe(SPONSOR_LINK.href);
    expect(host.querySelector('app-sponsor')).toBeNull();

    fixture.destroy();
  }));

  const tiles = () => Array.from(host.querySelectorAll<HTMLButtonElement>('.board .tile'));
  const hinted = () => Array.from(host.querySelectorAll<HTMLButtonElement>('.board .tile--hint'));
  const controlButton = (text: string) =>
    Array.from(host.querySelectorAll<HTMLButtonElement>('.controls .btn')).find((b) => b.textContent!.includes(text))!;
  const click = (el: HTMLElement) => {
    el.click();
    fixture.detectChanges();
  };

  it('提示亮著時沒消牌就重排：提示仍然能用，標出新的一對並扣一次', fakeAsync(() => {
    createPetMatch();
    click(controlButton('提示'));
    expect(hinted()).toHaveLength(2);

    click(controlButton('重排'));
    expect(hinted()).toHaveLength(0);
    expect(controlButton('提示').textContent).toContain('4');

    click(controlButton('提示'));
    expect(hinted()).toHaveLength(2);
    expect(controlButton('提示').textContent).toContain('3');
    expect(message()).toContain('虛線框');

    fixture.destroy();
  }));

  it('提示框還在時再按提示：同一對重閃一次，不再扣次數', fakeAsync(() => {
    createPetMatch();
    click(controlButton('提示'));
    const pair = hinted();
    // 閃爍靠切換這個 class 重新播放
    const replayClass = () => pair.map((t) => t.classList.contains('tile--hint-again'));
    expect(replayClass()).toEqual([false, false]);
    advance(2500);

    click(controlButton('提示'));
    expect(hinted()).toEqual(pair);
    expect(replayClass()).toEqual([true, true]);
    expect(message()).toContain('不扣次數');
    expect(controlButton('提示').textContent).toContain('4');

    click(controlButton('提示'));
    expect(replayClass()).toEqual([false, false]);
    expect(controlButton('提示').textContent).toContain('4');

    fixture.destroy();
  }));

  it('消掉別的一對後，提示的那一對連不起來了：收掉提示框', fakeAsync(() => {
    // 左上角三對相鄰的牌；提示會標第一對
    jest.spyOn(PetMatchLogic.prototype, 'initializeBoard').mockImplementation((width: number, height: number) =>
      Array.from({ length: height }, (_, y) =>
        Array.from({ length: width }, (_, x): Tile | null =>
          y === 0 && x < 6 ? { id: x, petType: Math.floor(x / 2), position: { x, y }, selected: false } : null
        )
      )
    );
    createPetMatch();
    click(controlButton('提示'));
    expect(hinted()).toEqual(tiles().slice(0, 2));

    // 模擬補位之後第一對被擋住
    const findPath = PetMatchPathfinding.prototype.findPath;
    jest.spyOn(PetMatchPathfinding.prototype, 'findPath').mockImplementation(function (
      this: PetMatchPathfinding,
      ...args: Parameters<PetMatchPathfinding['findPath']>
    ) {
      return args[0].y === 0 && args[0].x < 2 ? null : findPath.apply(this, args);
    });
    click(tiles()[2]);
    click(tiles()[3]);

    expect(message()).toContain('消掉一對');
    expect(hinted()).toHaveLength(0);
    advance(1000);

    fixture.destroy();
  }));

  it('在背景分頁開啟時不倒數，切過來才開始', fakeAsync(() => {
    hidden = true;
    createPetMatch();
    const full = GAME_CONFIG.maxLevelTime;
    expect(countdown()).toBe(clock(full));

    advance(10_000);
    expect(countdown()).toBe(clock(full));

    setHidden(false);
    expect(countdown()).toBe(clock(full));
    advance(1000);
    expect(countdown()).toBe(clock(full - 1));

    fixture.destroy();
  }));

  it('過關之後開關規則，倒數不會再走', fakeAsync(() => {
    useOnePairBoard();
    createPetMatch();
    const full = GAME_CONFIG.maxLevelTime;
    advance(3000);
    matchLastPair();
    expect(message()).toContain('第 1 關過關');
    expect(countdown()).toBe(clock(full - 3));

    openRules();
    advance(5000);
    closeRules();
    advance(5000);
    expect(countdown()).toBe(clock(full - 3));

    fixture.destroy();
  }));

  it('規則開著時過關，關掉規則後倒數不會再走', fakeAsync(() => {
    // 瀏覽器裡規則開著時點不到盤面（後面是 inert）；jsdom 沒有 inert，用來確認一旦走得到也不會在過關後重新倒數
    useOnePairBoard();
    createPetMatch();
    const full = GAME_CONFIG.maxLevelTime;
    advance(3000);
    openRules();
    advance(5000);
    matchLastPair();
    expect(message()).toContain('第 1 關過關');
    // 暫停中過關：用時算到暫停那一刻，不含看規則的 5 秒
    expect(message()).toMatch(/用時\s00:03/);

    closeRules();
    advance(5000);
    expect(countdown()).toBe(clock(full - 3));

    fixture.destroy();
  }));

  it('暫停又繼續之後不到一秒就過關：用時算到過關那一刻，不少算', fakeAsync(() => {
    // 每秒一次的計時器在繼續時重新起算：1.5 秒時暫停、繼續，再 0.9 秒過關，計時器還沒跑到，實際已經 2.4 秒
    const full = GAME_CONFIG.maxLevelTime;
    useOnePairBoard();
    createPetMatch();
    advance(1500);
    setHidden(true);
    setHidden(false);
    advance(900);
    matchLastPair();
    expect(message()).toMatch(/第\s1\s關過關，用時\s00:02/);
    // 倒數也補到同一刻：用時加倒數剛好是關卡時間
    expect(countdown()).toBe(clock(full - 2));

    fixture.destroy();
  }));

  it('系統時鐘往回調：過關的用時是 00:00，不會是負的', () => {
    useOnePairBoard();
    const now = jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
    createPetMatch();
    now.mockReturnValue(1_000_000 - 5000);
    matchLastPair();
    expect(message()).toMatch(/第\s1\s關過關，用時\s00:00/);

    fixture.destroy();
  });

  it('打開規則時倒數不動，關掉後恢復', fakeAsync(() => {
    createPetMatch();
    const full = GAME_CONFIG.maxLevelTime;
    expect(countdown()).toBe(clock(full));

    // 先確認倒數在走
    advance(3000);
    expect(countdown()).toBe(clock(full - 3));

    openRules();
    advance(10_000);
    expect(countdown()).toBe(clock(full - 3));

    closeRules();
    advance(2000);
    expect(countdown()).toBe(clock(full - 5));

    fixture.destroy();
  }));

  it('規則開著時切到別的分頁再回來，倒數仍然暫停，關掉規則才恢復', fakeAsync(() => {
    createPetMatch();
    const full = GAME_CONFIG.maxLevelTime;
    advance(2000);
    expect(countdown()).toBe(clock(full - 2));

    openRules();
    setHidden(true);
    advance(5000);
    setHidden(false);
    advance(5000);
    expect(countdown()).toBe(clock(full - 2));

    closeRules();
    advance(1000);
    expect(countdown()).toBe(clock(full - 3));

    fixture.destroy();
  }));

  it('切到別的分頁時倒數暫停，回來再繼續', fakeAsync(() => {
    createPetMatch();
    const full = GAME_CONFIG.maxLevelTime;
    advance(1000);
    expect(countdown()).toBe(clock(full - 1));

    setHidden(true);
    advance(5000);
    setHidden(false);
    expect(countdown()).toBe(clock(full - 1));

    advance(1000);
    expect(countdown()).toBe(clock(full - 2));

    fixture.destroy();
  }));
});
