import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ChineseChess, ENDGAME_PUZZLE_LOADER, IS_ONLINE, PAGE_RELOAD } from './chinese-chess';
import { ChineseChessAiService } from './chinese-chess-ai.service';
import { PlayerColor } from './chinese-chess-piece.interface';
import { EndgamePuzzle } from './endgame/endgame.interface';
import { ENDGAME_PUZZLES } from './endgame/endgame-puzzles';
import { SPONSOR_LINK } from '../shared/components/sponsor/sponsor-link';
import { fromIccs } from './endgame/endgame-utils';
import { GAME_CONSTANTS } from './utils/chinese-chess-config';
import { CHINESE_NUMERALS } from './utils/chinese-chess-notation';

const PROGRESS_KEY = 'chess-endgame';
/** 第 67 題：紅先三步殺，d 路兩顆紅車（reviewer A2 點名的題目） */
const ROOKS_PUZZLE = 'ccpd-tactics-45-p20';
/** 第 1 題：黑先一步殺，f0g2 */
const ONE_MOVE_PUZZLE = 'ccpd-endgame-10-p24';
const REPLY_DELAY = 450;
const REVERT_DELAY = 900;
const RED_FILES = [...CHINESE_NUMERALS.slice(0, 9)].reverse();

describe('ChineseChess', () => {
  let fixture: ComponentFixture<ChineseChess>;
  let host: HTMLElement;
  /** 題庫的載入方式：用 providers 提供給元件，每個測試可以換成成功、失敗或等待中的版本 */
  let loadPuzzles: () => Promise<readonly EndgamePuzzle[]>;
  let reloadPage: jest.Mock;
  /** navigator.onLine 的替身：用 providers 提供給元件 */
  let online: boolean;

  const render = () => {
    fixture.detectChanges();
  };
  const message = () => host.querySelector('.message')!.textContent!.replace(/\s+/g, ' ').trim();
  const messageButtons = () =>
    Array.from(host.querySelectorAll<HTMLButtonElement>('.message-actions .btn')).map((b) => b.textContent!.trim());
  const button = (text: string) =>
    Array.from(host.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent!.trim() === text)!;
  const byLabel = (label: string) => host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;

  /** 棋盤上的一點：用 aria-label 的位置（紅方視角）找，和棋盤有沒有翻轉無關 */
  const point = (x: number, y: number) => {
    const where = `${RED_FILES[x]}路${CHINESE_NUMERALS[9 - y]}`;
    return Array.from(host.querySelectorAll<HTMLButtonElement>('.point')).find((b) => {
      const label = b.getAttribute('aria-label')!;
      return label === where || label.endsWith(`，${where}`);
    })!;
  };
  const pieceAt = (x: number, y: number) => point(x, y).getAttribute('aria-label')!.split('，')[0];
  /** 棋盤上緣第一個路數：黑方在上是「1」，翻轉（紅方在上）是「一」 */
  const topFile = () => host.querySelector('.files span')!.textContent!.trim();
  /** 畫面上第一個交叉點的棋子顏色：沒翻轉是黑方的車，翻轉後是紅方的車 */
  const firstPoint = () => host.querySelector('.point')!.getAttribute('aria-label')!;
  /** 像使用者一樣點起點、再點落點（焦點也跟著移到棋盤上） */
  const play = (move: string) => {
    const { from, to } = fromIccs(move);
    point(from.x, from.y).focus();
    point(from.x, from.y).click();
    render();
    point(to.x, to.y).focus();
    point(to.x, to.y).click();
    render();
  };
  const chooseMode = (label: string) => {
    const input = Array.from(host.querySelectorAll<HTMLInputElement>('input[name="chess-mode"]')).find(
      (i) => i.parentElement!.textContent!.trim() === label
    )!;
    input.checked = true;
    input.dispatchEvent(new Event('change'));
    render();
  };
  /** 等動態 import 的題庫（微任務）跑完 */
  const settle = () => {
    tick();
    render();
  };
  beforeEach(async () => {
    localStorage.clear();
    // jsdom 沒有 scrollIntoView
    Element.prototype.scrollIntoView = jest.fn();
    loadPuzzles = () => Promise.resolve(ENDGAME_PUZZLES);
    reloadPage = jest.fn();
    online = true;
    await TestBed.configureTestingModule({
      imports: [ChineseChess],
      providers: [
        provideRouter([]),
        { provide: ENDGAME_PUZZLE_LOADER, useValue: () => loadPuzzles() },
        { provide: PAGE_RELOAD, useValue: () => reloadPage() },
        { provide: IS_ONLINE, useValue: () => online },
      ],
    }).compileComponents();
  });

  /** 元件要在測試自己的 fakeAsync 裡建立，計時器才會被 tick 推進 */
  const create = () => {
    fixture = TestBed.createComponent(ChineseChess);
    host = fixture.nativeElement as HTMLElement;
    render();
  };

  afterEach(() => {
    fixture.destroy();
    jest.restoreAllMocks();
    localStorage.clear();
  });

  const startAt = (id: string) => {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ solved: [], current: id }));
  };

  describe('進出殘局保存對局（A3）', () => {
    it('雙人下兩步 → 切殘局 → 切回雙人，盤面、棋譜、上一步、悔棋都還在', fakeAsync(() => {
      create();
      chooseMode('雙人');
      play('h2e2');
      play('h7e7');
      expect(message()).toContain('上一步：砲8平5');

      chooseMode('殘局');
      settle();
      expect(message()).toMatch(/步內取勝/);

      chooseMode('雙人');
      expect(pieceAt(4, 7)).toBe('紅炮');
      expect(pieceAt(4, 2)).toBe('黑砲');
      expect(message()).toContain('上一步：砲8平5');
      expect(byLabel('棋譜，2 步')).toBeTruthy();
      expect(byLabel('悔棋').disabled).toBe(false);

      // 還原後可以接著下：輪到紅方，走一步馬
      play('b0c2');
      expect(pieceAt(2, 7)).toBe('紅馬');
    }));

    it('從電腦對局進殘局、回到電腦時輪到電腦，電腦接著思考', fakeAsync(() => {
      create();
      jest.spyOn(ChineseChessAiService.prototype, 'makeAIMove').mockResolvedValue(null);
      button('改執黑').click(); // 執黑：電腦執紅先走
      render();
      expect(message()).toBe('電腦走：電腦思考中…');

      chooseMode('殘局');
      settle();
      chooseMode('電腦');
      expect(message()).toBe('電腦走：電腦思考中…');
      flush();
    }));

    it('題庫還在載入時就離開殘局：載入完成後不會蓋掉還原的對局，再進殘局直接擺題目', fakeAsync(() => {
      create();
      let finishLoading!: (puzzles: readonly EndgamePuzzle[]) => void;
      loadPuzzles = () => new Promise((resolve) => (finishLoading = resolve));
      startAt(ROOKS_PUZZLE);
      chooseMode('雙人');
      play('h2e2');

      chooseMode('殘局');
      expect(message()).toContain('載入題目中…');
      chooseMode('雙人');
      finishLoading(ENDGAME_PUZZLES);
      settle();

      expect(pieceAt(4, 7)).toBe('紅炮');
      expect(message()).toContain('上一步：炮二平五');
      expect(byLabel('棋譜，1 步')).toBeTruthy();

      chooseMode('殘局');
      settle();
      const index = ENDGAME_PUZZLES.findIndex((p) => p.id === ROOKS_PUZZLE);
      expect(byLabel(`選題，第 ${index + 1} 題，共 ${ENDGAME_PUZZLES.length} 題`)).toBeTruthy();
      expect(message()).toMatch(/紅先，3 步內取勝/);
    }));
  });

  describe('進出殘局：其他還原路徑（R8）', () => {
    it('題庫載入失敗後直接離開殘局：原本的對局擺回來', fakeAsync(() => {
      create();
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
      loadPuzzles = () => Promise.reject(new Error('offline'));
      chooseMode('雙人');
      play('h2e2');
      chooseMode('殘局');
      settle();
      expect(message()).toContain('題庫載入失敗');
      expect(host.querySelectorAll('.piece')).toHaveLength(0);

      chooseMode('雙人');
      expect(host.querySelectorAll('.piece')).toHaveLength(32);
      expect(pieceAt(4, 7)).toBe('紅炮');
      expect(message()).toBe('黑方走：上一步：炮二平五');
      expect(byLabel('棋譜，1 步')).toBeTruthy();
      expect(byLabel('悔棋').disabled).toBe(false);
    }));

    /**
     * 電腦走子在 setTimeout 裡用原生 await 等引擎，fakeAsync 推不動原生 await 之後的部分，
     * 所以這條用真的計時器等電腦走完（約 0.5 秒）
     */
    it('雙人進殘局、從「電腦」離開：輪到電腦那一方（黑方）時電腦接著走', async () => {
      create();
      const aiMove = jest.spyOn(ChineseChessAiService.prototype, 'makeAIMove').mockResolvedValue(fromIccs('h7e7'));
      chooseMode('雙人');
      play('h2e2');
      chooseMode('殘局');
      await fixture.whenStable();
      render();
      expect(message()).toMatch(/步內取勝/);
      expect(aiMove).not.toHaveBeenCalled();

      chooseMode('電腦');
      expect(message()).toBe('電腦走：電腦思考中…');
      await new Promise((resolve) => setTimeout(resolve, GAME_CONSTANTS.AI_THINKING_DELAY + 100));
      render();

      expect(aiMove).toHaveBeenCalledTimes(1);
      expect(aiMove.mock.calls[0][0].currentPlayer).toBe(PlayerColor.BLACK);
      expect(pieceAt(4, 2)).toBe('黑砲');
      expect(message()).toBe('紅方走：上一步：砲8平5');
    });
  });

  describe('題庫載入（A4、A5、A6）', () => {
    it('執黑進殘局：載入中沿用翻轉，擺上紅先的題目後轉正，回到電腦又翻回來（A6）', fakeAsync(() => {
      create();
      jest.spyOn(ChineseChessAiService.prototype, 'makeAIMove').mockReturnValue(new Promise(() => undefined));
      let finishLoading!: (puzzles: readonly EndgamePuzzle[]) => void;
      loadPuzzles = () => new Promise((resolve) => (finishLoading = resolve));
      startAt(ROOKS_PUZZLE);
      button('改執黑').click();
      render();
      expect(topFile()).toBe('一');
      expect(firstPoint()).toMatch(/^紅車/);

      chooseMode('殘局');
      expect(message()).toContain('載入題目中…');
      expect(topFile()).toBe('一');
      expect(firstPoint()).toMatch(/^紅車/);

      finishLoading(ENDGAME_PUZZLES);
      settle();
      expect(message()).toMatch(/紅先，3\s步內取勝/);
      expect(topFile()).toBe('1');

      chooseMode('電腦');
      expect(topFile()).toBe('一');
      expect(firstPoint()).toMatch(/^紅車/);
      flush();
    }));

    it('載入失敗：訊息列顯示重試、題目按鈕停用、棋盤清空；重試成功後擺出題目', fakeAsync(() => {
      create();
      loadPuzzles = () => Promise.reject(new Error('offline'));
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
      chooseMode('殘局');
      settle();

      // 讀螢幕的回合前綴不能說「對方走」：沒有題目時沒有誰在走
      expect(message()).toMatch(/^殘局：題庫載入失敗，請檢查網路後再試。/);
      expect(messageButtons()).toEqual(['重試']);
      expect(byLabel('上一題').disabled).toBe(true);
      expect(byLabel('選題').disabled).toBe(true);
      expect(byLabel('下一題').disabled).toBe(true);
      expect(host.querySelectorAll('.point')).toHaveLength(90);
      expect(host.querySelectorAll('.piece')).toHaveLength(0);

      loadPuzzles = () => Promise.resolve(ENDGAME_PUZZLES);
      button('重試').focus();
      button('重試').click();
      settle();
      expect(message()).toMatch(/先，\d\s步內取勝/);
      expect(host.querySelectorAll('.piece').length).toBeGreaterThan(0);
      // 重試鈕換成「提示」「重來」：焦點交給同一個位置的第一顆，不掉到 body（R9）
      expect(document.activeElement).toBe(button('提示'));
      expect(reloadPage).not.toHaveBeenCalled();
    }));

    it('重試還是失敗：同一顆按鈕變成「重新整理」，載入中保有焦點，按了才重新整理（R4、R9）', fakeAsync(() => {
      create();
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
      loadPuzzles = () => Promise.reject(new Error('offline'));
      chooseMode('殘局');
      settle();
      const retry = button('重試');
      retry.focus();

      let failLoading!: (error: Error) => void;
      const load = jest.fn(() => new Promise<readonly EndgamePuzzle[]>((_, reject) => (failLoading = reject)));
      loadPuzzles = load;
      retry.click();
      render();
      // 載入中：同一顆按鈕標成 aria-disabled、焦點留在它身上；再按不會重複載入
      expect(message()).toBe('殘局：載入題目中… 重試');
      expect(document.activeElement).toBe(retry);
      expect(retry.getAttribute('aria-disabled')).toBe('true');
      retry.click();
      expect(load).toHaveBeenCalledTimes(1);

      failLoading(new Error('chunk 404'));
      settle();
      expect(message()).toBe('殘局：還是載入不了，請重新整理頁面。 重新整理');
      expect(messageButtons()).toEqual(['重新整理']);
      expect(document.activeElement).toBe(retry);
      expect(retry.hasAttribute('aria-disabled')).toBe(false);
      expect(reloadPage).not.toHaveBeenCalled(); // 不會自動重新整理

      retry.click();
      expect(reloadPage).toHaveBeenCalledTimes(1);
      expect(load).toHaveBeenCalledTimes(1);
    }));

    it('載入中離開又重進：舊的那次晚到的失敗不算，重進後第一次失敗仍是「重試」', fakeAsync(() => {
      create();
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
      const rejects: ((error: Error) => void)[] = [];
      loadPuzzles = () => new Promise((_, reject) => rejects.push(reject));
      chooseMode('殘局');
      chooseMode('雙人');
      chooseMode('殘局');
      expect(rejects).toHaveLength(2);

      rejects[0](new Error('old'));
      settle();
      expect(message()).toBe('殘局：載入題目中…');

      rejects[1](new Error('new'));
      settle();
      expect(message()).toMatch(/^殘局：題庫載入失敗，請檢查網路後再試。/);
      expect(messageButtons()).toEqual(['重試']);
    }));

    it('離線時失敗幾次都是「重試」、不引導重新整理；恢復連線後的失敗才累計（T1）', fakeAsync(() => {
      create();
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
      loadPuzzles = () => Promise.reject(new Error('offline'));
      online = false;
      chooseMode('殘局');
      settle();
      expect(message()).toMatch(/^殘局：目前離線，連上網路後再按重試。/);
      expect(messageButtons()).toEqual(['重試']);
      const retry = button('重試');
      retry.focus();

      // 離線再失敗兩次：訊息、按鈕都不變，同一顆按鈕、焦點留在上面
      for (let i = 0; i < 2; i++) {
        retry.click();
        render();
        expect(message()).toContain('載入題目中…');
        expect(retry.getAttribute('aria-disabled')).toBe('true');
        settle();
        expect(message()).toMatch(/^殘局：目前離線，連上網路後再按重試。/);
        expect(messageButtons()).toEqual(['重試']);
        expect(document.activeElement).toBe(retry);
      }

      // 恢復連線：第一次失敗才算第一次，仍是「重試」；再失敗才改「重新整理」
      online = true;
      retry.click();
      settle();
      expect(message()).toMatch(/^殘局：題庫載入失敗，請檢查網路後再試。/);
      expect(messageButtons()).toEqual(['重試']);
      retry.click();
      settle();
      expect(message()).toMatch(/^殘局：還是載入不了，請重新整理頁面。/);
      expect(messageButtons()).toEqual(['重新整理']);
      expect(document.activeElement).toBe(retry);
      expect(reloadPage).not.toHaveBeenCalled();
    }));

    it('顯示「重新整理」之後才斷線：按下去不重新整理，改成離線訊息與「重試」（T1）', fakeAsync(() => {
      create();
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
      loadPuzzles = () => Promise.reject(new Error('chunk 404'));
      chooseMode('殘局');
      settle();
      const retry = button('重試');
      retry.focus();
      retry.click();
      settle();
      expect(messageButtons()).toEqual(['重新整理']);

      online = false;
      retry.click();
      render();
      expect(reloadPage).not.toHaveBeenCalled();
      expect(message()).toMatch(/^殘局：目前離線，連上網路後再按重試。/);
      expect(messageButtons()).toEqual(['重試']);
      expect(document.activeElement).toBe(retry);

      // 連上網路後按「重試」真的重新載入
      online = true;
      loadPuzzles = () => Promise.resolve(ENDGAME_PUZZLES);
      retry.click();
      settle();
      expect(message()).toMatch(/先，\d\s步內取勝/);
      expect(reloadPage).not.toHaveBeenCalled();
    }));

    it('題庫資料有問題、擺題時丟例外：走失敗流程，不會卡在「載入題目中…」；換成正常的資料重試就擺得出來（T4）', fakeAsync(() => {
      create();
      const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
      loadPuzzles = () => Promise.resolve([{ ...ENDGAME_PUZZLES[0], fen: 'not-a-fen' }]);
      chooseMode('殘局');
      settle();
      expect(message()).toMatch(/^殘局：題庫載入失敗，請檢查網路後再試。/);
      expect(messageButtons()).toEqual(['重試']);
      expect(byLabel('選題').disabled).toBe(true);
      expect(error).toHaveBeenCalled();

      loadPuzzles = () => Promise.resolve(ENDGAME_PUZZLES);
      button('重試').click();
      settle();
      expect(message()).toMatch(/先，\d\s步內取勝/);
      expect(host.querySelectorAll('.piece').length).toBeGreaterThan(0);
    }));

    it('題庫是空的：當作載入失敗，給「重試」（T4）', fakeAsync(() => {
      create();
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
      loadPuzzles = () => Promise.resolve([]);
      chooseMode('殘局');
      settle();
      expect(message()).toMatch(/^殘局：題庫載入失敗，請檢查網路後再試。/);
      expect(messageButtons()).toEqual(['重試']);
    }));

    it('進度只在第一次載入時讀；之後重進殘局沿用記憶體裡的題號', fakeAsync(() => {
      create();
      startAt(ROOKS_PUZZLE);
      chooseMode('殘局');
      settle();
      const index = ENDGAME_PUZZLES.findIndex((p) => p.id === ROOKS_PUZZLE);
      expect(byLabel(`選題，第 ${index + 1} 題，共 ${ENDGAME_PUZZLES.length} 題`)).toBeTruthy();

      chooseMode('雙人');
      // 模擬 localStorage 不能用：存的進度不見了
      localStorage.clear();
      chooseMode('殘局');
      settle();
      expect(byLabel(`選題，第 ${index + 1} 題，共 ${ENDGAME_PUZZLES.length} 題`)).toBeTruthy();
    }));
  });

  describe('殘局操作', () => {
    /** 從第 67 題（紅先三步殺，d 路兩顆紅車）開始 */
    const openRooksPuzzle = () => {
      startAt(ROOKS_PUZZLE);
      create();
      chooseMode('殘局');
      settle();
    };

    it('提示：選好那顆車並顯示落點，記譜分得出前後（A2）', fakeAsync(() => {
      openRooksPuzzle();
      button('提示').click();
      render();

      expect(message()).toContain('提示：前車平五');
      expect(point(3, 0).getAttribute('aria-pressed')).toBe('true');
      expect(point(3, 1).getAttribute('aria-pressed')).toBe('false');
      expect(point(4, 0).classList.contains('point--target')).toBe(true);
    }));

    it('走錯：退回前寫「這步不在解法裡。」，退回後才寫「已退回」，留到下一個動作；點到不能走的位置會更新訊息（final 2、B10、B9）', fakeAsync(() => {
      openRooksPuzzle();
      play('d8e8');
      // 棋子還在走錯的位置：文字不能比畫面早說「已退回」
      expect(pieceAt(4, 1)).toBe('紅車');
      expect(message()).toMatch(/：這步不在解法裡。\s提示\s重來$/);

      tick(REVERT_DELAY - 1);
      render();
      expect(pieceAt(4, 1)).toBe('紅車');
      expect(message()).not.toContain('已退回');

      tick(1);
      render();
      expect(pieceAt(3, 1)).toBe('紅車');
      expect(message()).toMatch(/：這步不在解法裡，已退回。\s提示\s重來$/);

      // 退回後那一句留到下一個動作
      tick(5000);
      render();
      expect(message()).toContain('這步不在解法裡，已退回。');

      // 下一個動作：選一顆車、再點一個不能走的位置
      point(3, 0).click();
      render();
      expect(message()).not.toContain('這步不在解法裡');
      point(0, 9).click();
      render();
      expect(message()).toContain('這步不能走，請重新選一顆棋子。');
    }));

    it('提示之後點到不能走的位置，提示被新的回饋蓋掉（B9）', fakeAsync(() => {
      openRooksPuzzle();
      button('提示').click();
      render();
      point(0, 9).click();
      render();
      expect(message()).toContain('這步不能走，請重新選一顆棋子。');
    }));

    it('走過之後點棋子，訊息列寫「還剩 N 步」，不回到總手數；重來後恢復（R9）', fakeAsync(() => {
      openRooksPuzzle();
      const puzzle = ENDGAME_PUZZLES.find((p) => p.id === ROOKS_PUZZLE)!;
      play(puzzle.lines[0].split(' ')[0]);
      tick(REPLY_DELAY);
      render();
      expect(message()).toMatch(/走對了，還剩\s2\s步。/);

      const redPiece = Array.from(host.querySelectorAll<HTMLButtonElement>('.point')).find((b) =>
        b.getAttribute('aria-label')!.startsWith('紅')
      )!;
      redPiece.click();
      render();
      expect(redPiece.getAttribute('aria-pressed')).toBe('true');
      expect(message()).toMatch(/紅先，還剩\s2\s步/);
      expect(message()).not.toContain('步內取勝');

      button('重來').click();
      render();
      expect(message()).toMatch(/紅先，3\s步內取勝/);
    }));

    it('照解法走：對方應著時焦點留在棋盤上，訊息「走對了」', fakeAsync(() => {
      openRooksPuzzle();
      const puzzle = ENDGAME_PUZZLES.find((p) => p.id === ROOKS_PUZZLE)!;
      play(puzzle.lines[0].split(' ')[0]);
      tick(REPLY_DELAY);
      render();

      expect(message()).toMatch(/走對了，還剩\s2\s步。/);
      expect(document.activeElement?.classList.contains('point')).toBe(true);
    }));
  });

  it('贊助在標題列（連到綠界），木框下方沒有贊助區', fakeAsync(() => {
    create();
    const links = host.querySelectorAll<HTMLAnchorElement>('app-game-header a.sponsor-btn');
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute('href')).toBe(SPONSOR_LINK.href);
    expect(host.querySelector('app-sponsor')).toBeNull();
  }));

  it('過關後焦點落在「下一題」（A1）', fakeAsync(() => {
    create();
    startAt(ONE_MOVE_PUZZLE);
    chooseMode('殘局');
    settle();

    play('f0g2');
    render();

    expect(message()).toContain('過關！');
    expect(messageButtons()).toEqual(['重來', '下一題']);
    expect((document.activeElement as HTMLElement).textContent!.trim()).toBe('下一題');
  }));

  describe('換題、重來之後的焦點（final 1）', () => {
    /** 焦點在棋盤的 Tab 停留點上：一個能按的交叉點，tabIndex 是 0 */
    const expectFocusOnBoard = () => {
      const active = document.activeElement as HTMLButtonElement;
      expect(active.classList.contains('point')).toBe(true);
      expect(active.tabIndex).toBe(0);
      expect(active.disabled).toBe(false);
    };
    /** 第 1 題（黑先一步殺）走 f0g2 過關，焦點落在訊息列的「下一題」 */
    const solveFirstPuzzle = () => {
      create();
      startAt(ONE_MOVE_PUZZLE);
      chooseMode('殘局');
      settle();
      play('f0g2');
      render();
      expect(messageButtons()).toEqual(['重來', '下一題']);
    };

    it('過關後在訊息列的「下一題」換題：按鈕消失，焦點交給棋盤，不掉到 body', fakeAsync(() => {
      solveFirstPuzzle();
      const next = button('下一題');
      expect(document.activeElement).toBe(next);
      next.click();
      render();

      expect(message()).not.toContain('過關');
      expect(next.isConnected).toBe(false);
      expectFocusOnBoard();
    }));

    it('過關後按訊息列的「重來」：按鈕換了一組，焦點交給棋盤', fakeAsync(() => {
      solveFirstPuzzle();
      const again = button('重來');
      again.focus();
      again.click();
      render();

      expect(message()).toMatch(/黑先，1\s步內取勝/);
      expect(again.isConnected).toBe(false);
      expectFocusOnBoard();
    }));

    it('操作列的「下一題」換到最後一題、按鈕變成停用：焦點交給棋盤', fakeAsync(() => {
      startAt(ENDGAME_PUZZLES[ENDGAME_PUZZLES.length - 2].id);
      create();
      chooseMode('殘局');
      settle();
      byLabel('下一題').focus();
      byLabel('下一題').click();
      render();

      expect(byLabel('下一題').disabled).toBe(true);
      expectFocusOnBoard();
    }));

    it('操作列的「下一題」換題後還能按：焦點留在它身上，不搬走', fakeAsync(() => {
      startAt(ONE_MOVE_PUZZLE);
      create();
      chooseMode('殘局');
      settle();
      const next = byLabel('下一題');
      next.focus();
      next.click();
      render();

      expect(byLabel(`選題，第 2 題，共 ${ENDGAME_PUZZLES.length} 題`)).toBeTruthy();
      expect(document.activeElement).toBe(next);
    }));
  });
});

describe('殘局用的注入 token：預設值（T4）', () => {
  beforeEach(() => TestBed.configureTestingModule({}));
  afterEach(() => jest.restoreAllMocks());

  it('ENDGAME_PUZZLE_LOADER：動態載入題庫，拿到 75 題', async () => {
    const puzzles = await TestBed.inject(ENDGAME_PUZZLE_LOADER)();
    expect(puzzles).toHaveLength(75);
    expect(puzzles[0].id).toBe(ENDGAME_PUZZLES[0].id);
  });

  it('PAGE_RELOAD：呼叫 window.location.reload；沒有 window（伺服器端）時什麼都不做、不丟例外', () => {
    const reload = TestBed.inject(PAGE_RELOAD);
    const location = { reload: jest.fn() };
    const view = jest.spyOn(document, 'defaultView', 'get');
    view.mockReturnValue({ location } as unknown as Window & typeof globalThis);
    reload();
    expect(location.reload).toHaveBeenCalledTimes(1);

    view.mockReturnValue(null);
    expect(() => reload()).not.toThrow();
  });

  it('IS_ONLINE：讀 navigator.onLine；沒有 window（伺服器端）時當作有網路', () => {
    const isOnline = TestBed.inject(IS_ONLINE);
    expect(isOnline()).toBe(true);

    jest.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    expect(isOnline()).toBe(false);

    jest.spyOn(document, 'defaultView', 'get').mockReturnValue(null);
    expect(isOnline()).toBe(true);
  });
});
