import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SPONSOR_LINK } from '../shared/components/sponsor/sponsor-link';
import { Minesweeper } from './minesweeper';
import { Position } from './minesweeper.interface';
import { MineGenerator } from './utils/minesweeper-mine-generator';

describe('Minesweeper', () => {
  let fixture: ComponentFixture<Minesweeper>;
  let host: HTMLElement;
  let hidden = false;
  /** 這一局的地雷（格子在畫面上的順序，一列一列排）；固定地雷的替身產生時記下 */
  let mineIndexes = new Set<number>();

  const time = () => host.querySelector('.counter[title="遊戲時間"] > span:last-child')!.textContent!.trim();
  const render = () => {
    fixture.detectChanges();
    TestBed.tick();
  };
  const advance = (ms: number) => {
    tick(ms);
    fixture.detectChanges();
  };
  const openRules = () => {
    host.querySelector<HTMLButtonElement>('button[aria-label="遊戲規則"]')!.click();
    render();
  };
  const closeRules = () => {
    host.querySelector<HTMLButtonElement>('.modal-close')!.click();
    render();
  };
  const cells = () => Array.from(host.querySelectorAll<HTMLButtonElement>('.board .cell'));
  const message = () => host.querySelector('.message')!.textContent!.replace(/\s+/g, ' ').trim();
  /** game-records 裡存的成績（key 依盤面大小而定，只看值） */
  const savedRecords = () => Object.values(JSON.parse(localStorage.getItem('game-records') ?? '{}'));
  const setHidden = (value: boolean) => {
    hidden = value;
    document.dispatchEvent(new Event('visibilitychange'));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    localStorage.clear();
    hidden = false;
    mineIndexes = new Set();
    jest.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
    // 固定地雷：(1,0) 一顆，其餘排在盤面最後面。第一下點 (0,0) 只翻開一格（旁邊有雷），一局開始但不會直接贏
    jest
      .spyOn(MineGenerator, 'generateMinePositions')
      .mockImplementation((width: number, height: number, mineCount: number) => {
        const mines: Position[] = [{ x: 1, y: 0 }];
        for (let i = width * height - 1; mines.length < mineCount; i--) {
          mines.push({ x: i % width, y: Math.floor(i / width) });
        }
        mineIndexes = new Set(mines.map((p) => p.y * width + p.x));
        return mines;
      });
    await TestBed.configureTestingModule({
      imports: [Minesweeper],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
  });

  const createMinesweeper = () => {
    fixture = TestBed.createComponent(Minesweeper);
    host = fixture.nativeElement as HTMLElement;
    render();
  };
  /** 點左上角 (0,0) 開始一局 */
  const startGame = () => {
    host.querySelector<HTMLButtonElement>('.board .cell')!.click();
    fixture.detectChanges();
  };
  /** 左上角 (0,0) 留到最後：它旁邊有雷、鄰格也都是數字，不會被連帶翻開 */
  const LAST_CELL = 0;
  /** 開始一局，翻開除了左上角以外的所有安全格（還沒贏） */
  const playUntilOneCellLeft = () => {
    // 第一下才產生地雷（替身這時才記下位置），點盤面中間（地雷在第 2 格與最後幾格）
    cells()[Math.floor(cells().length / 2)].click();
    fixture.detectChanges();
    const safe = cells()
      .map((_, i) => i)
      .filter((i) => !mineIndexes.has(i) && i !== LAST_CELL);
    for (const i of safe) {
      cells()[i].click();
      fixture.detectChanges();
    }
  };
  /** 翻開最後一格，贏下這一局；成績在 render 時交出 */
  const revealLastCell = () => {
    cells()[LAST_CELL].click();
    render();
  };

  it('贊助在標題列（連到綠界），木框下方沒有贊助區', fakeAsync(() => {
    createMinesweeper();
    const links = host.querySelectorAll<HTMLAnchorElement>('app-game-header a.sponsor-btn');
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute('href')).toBe(SPONSOR_LINK.href);
    expect(host.querySelector('app-sponsor')).toBeNull();

    fixture.destroy();
  }));

  describe('手機直向：三個難度由易到難', () => {
    const original = { width: window.innerWidth, height: window.innerHeight };
    const setViewport = (width: number, height: number) => {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
    };
    afterEach(() => setViewport(original.width, original.height));

    it.each([
      [320, 480],
      [320, 568],
      [360, 640],
      [375, 553],
      [375, 667],
      [390, 844],
      [414, 896],
      [767, 1024],
    ])('%i×%i：格數、地雷數都遞增，中級維持 11×11', (width, height) => {
      setViewport(width, height);
      createMinesweeper();
      const boards = Array.from(
        host.querySelectorAll<HTMLInputElement>('input[name="minesweeper-difficulty"]')
      ).map((radio) => {
        radio.click();
        render();
        return {
          cells: cells().length,
          mines: Number(host.querySelector('.counter[title="剩餘地雷"] > span:last-child')!.textContent),
        };
      });

      const [beginner, intermediate, expert] = boards;
      expect(intermediate).toEqual({ cells: 121, mines: 20 });
      expect(intermediate.cells).toBeGreaterThan(beginner.cells);
      expect(intermediate.mines).toBeGreaterThan(beginner.mines);
      expect(expert.cells).toBeGreaterThan(intermediate.cells);
      expect(expert.mines).toBeGreaterThan(intermediate.mines);

      fixture.destroy();
    });
  });

  it('過關後的第二顆按鈕寫出動作與難度，按了用那個難度開新局', fakeAsync(() => {
    createMinesweeper();
    playUntilOneCellLeft();
    revealLastCell();
    const next = () => host.querySelectorAll<HTMLButtonElement>('.message-actions .btn')[1];
    expect(next().textContent!.trim()).toBe('挑戰中級');
    expect(next().hasAttribute('aria-label')).toBe(false);

    next().click();
    render();
    expect(cells()).toHaveLength(16 * 16);
    expect(message()).toContain('點任一格開始');

    fixture.destroy();
  }));

  it('一局進行中打開規則，計時停住；關掉後繼續', fakeAsync(() => {
    createMinesweeper();
    startGame();
    // 先確認計時在走
    advance(3000);
    expect(time()).toBe('00:03');

    openRules();
    advance(10_000);
    expect(time()).toBe('00:03');

    closeRules();
    advance(2000);
    expect(time()).toBe('00:05');

    fixture.destroy();
  }));

  it('連續開關規則不會少算時間：沒開規則的時間都算進去', fakeAsync(() => {
    createMinesweeper();
    startGame();

    // 每次只玩 0.9 秒就開規則；若暫停時丟掉未滿一秒的部分，計時會一直停在 0
    for (let i = 0; i < 5; i++) {
      advance(900);
      openRules();
      advance(5000);
      closeRules();
    }
    advance(0);
    // 實際玩了 4.5 秒
    expect(time()).toBe('00:04');

    fixture.destroy();
  }));

  it('還沒開始時開關規則，不會開始計時', fakeAsync(() => {
    createMinesweeper();

    openRules();
    advance(3000);
    closeRules();
    advance(3000);
    expect(time()).toBe('00:00');

    fixture.destroy();
  }));

  it('贏的那一刻時間補到當下：玩 1.9 秒、看規則 5 秒、再 0.2 秒後贏，是 2 秒', fakeAsync(() => {
    createMinesweeper();
    playUntilOneCellLeft();
    expect(message()).not.toContain('用時');

    advance(1900);
    openRules();
    advance(5000);
    closeRules();
    advance(200);
    // 畫面每 250ms 才換算一次，贏之前還停在 1 秒
    expect(time()).toBe('00:01');

    revealLastCell();
    expect(time()).toBe('00:02');
    expect(message()).toContain('用時 00:02');
    expect(savedRecords()).toEqual([2]);

    fixture.destroy();
  }));

  it('規則開著時結束一局，看規則的時間不算進去', fakeAsync(() => {
    // 瀏覽器裡規則開著時點不到棋盤（後面是 inert）；jsdom 沒有 inert，用來確認一旦走得到也不會多算
    createMinesweeper();
    playUntilOneCellLeft();
    advance(3000);
    openRules();
    advance(10_000);

    revealLastCell();
    expect(time()).toBe('00:03');
    expect(savedRecords()).toEqual([3]);

    fixture.destroy();
  }));

  it('贏了之後開關規則，時間不會再走', fakeAsync(() => {
    createMinesweeper();
    playUntilOneCellLeft();
    advance(2000);
    revealLastCell();
    expect(time()).toBe('00:02');

    openRules();
    advance(5000);
    closeRules();
    advance(5000);
    expect(time()).toBe('00:02');
    expect(savedRecords()).toEqual([2]);

    fixture.destroy();
  }));

  it('輸了之後開關規則，時間不會再走', fakeAsync(() => {
    createMinesweeper();
    startGame();
    advance(2000);
    // (1,0) 是地雷
    cells()[1].click();
    render();
    expect(message()).toContain('踩到地雷');
    expect(time()).toBe('00:02');

    openRules();
    advance(5000);
    closeRules();
    advance(5000);
    expect(time()).toBe('00:02');

    fixture.destroy();
  }));

  it('系統時鐘往回調時，時間不會變成負的', fakeAsync(() => {
    createMinesweeper();
    startGame();
    advance(1000);
    expect(time()).toBe('00:01');

    // 時鐘往回調 5 秒
    const now = Date.now();
    jest.spyOn(Date, 'now').mockImplementation(() => now - 5000);
    advance(1000);
    expect(time()).toBe('00:00');
    expect(time()).not.toContain('-');

    fixture.destroy();
  }));

  it('切到別的分頁時計時暫停，回來再繼續', fakeAsync(() => {
    createMinesweeper();
    startGame();
    advance(2000);
    expect(time()).toBe('00:02');

    setHidden(true);
    advance(10_000);
    setHidden(false);
    expect(time()).toBe('00:02');

    advance(1000);
    expect(time()).toBe('00:03');

    fixture.destroy();
  }));
});
