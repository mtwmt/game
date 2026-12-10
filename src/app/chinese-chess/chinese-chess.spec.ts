import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ChineseChess, ENDGAME_PUZZLE_LOADER, IS_ONLINE, PAGE_RELOAD } from './chinese-chess';
import { ChineseChessAiService } from './chinese-chess-ai.service';
import { ChineseChessService } from './chinese-chess.service';
import { PlayerColor } from './chinese-chess-piece.interface';
import { EndgamePuzzle } from './endgame/endgame.interface';
import { ENDGAME_PUZZLES } from './endgame/endgame-puzzles';
import { SPONSOR_LINK } from '../shared/components/sponsor/sponsor-link';
import { fromIccs, nextMoves } from './endgame/endgame-utils';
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

/** 一步殺：馬後炮、重炮 */
const BASIC: readonly EndgamePuzzle[] = [
  { id: 'basic-1', theme: '馬炮', level: '入門', fen: '4k4/9/4N4/C8/9/9/9/9/9/4K4', first: 'red', moves: 1, lines: ['a6e6'], source: '本站自編・馬後炮' },
  { id: 'basic-2', theme: '雙炮', level: '入門', fen: '3k5/9/9/3C5/C8/9/9/9/9/4K4', first: 'red', moves: 1, lines: ['a5d5'], source: '本站自編・重炮' },
];

/** 得子：t-1 紅車一步吃炮（沒有應著）；t-2 紅車先上、黑將應著、再吃卒（解法 3 步，得卒） */
const TACTIC: readonly EndgamePuzzle[] = [
  { id: 't-1', theme: '車馬', level: '入門', fen: '3k5/9/9/9/c8/9/9/9/9/R3K4', first: 'red', moves: 1, lines: ['a0a5'], source: '假資料' },
  {
    id: 't-2',
    theme: '車炮',
    level: '入門',
    fen: '3k5/9/9/9/9/8p/9/9/9/R3K4',
    first: 'red',
    moves: 2,
    lines: ['a0a4 d9d8 a4i4'],
    gain: '卒',
    source: '假資料',
  },
];

describe('ChineseChess', () => {
  let fixture: ComponentFixture<ChineseChess>;
  let host: HTMLElement;
  /** 題庫的載入方式：用 providers 提供給元件，每個測試可以換成成功、失敗或等待中的版本 */
  let loadPuzzles: () => Promise<readonly EndgamePuzzle[]>;
  /** 少子殺局用自訂題目，不跟著 eg-mates 的資料檔變動 */
  let basicPuzzles: readonly EndgamePuzzle[];
  /** 得子用自訂題目（真題由 tac-data 的 spec 驗證） */
  let tacticPuzzles: readonly EndgamePuzzle[];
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
    basicPuzzles = BASIC;
    tacticPuzzles = TACTIC;
    reloadPage = jest.fn();
    online = true;
    await TestBed.configureTestingModule({
      imports: [ChineseChess],
      providers: [
        provideRouter([]),
        {
          provide: ENDGAME_PUZZLE_LOADER,
          useValue: () => loadPuzzles().then((kill) => ({ kill, basic: basicPuzzles, tactic: tacticPuzzles })),
        },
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

  describe('對局的訊息列與悔棋（CC-2、CC-5、CC-10）', () => {
    /** 讓下一步直接分出勝負：照常走子，只把結果換成紅方勝 */
    const endOnNextMove = () => {
      const original = ChineseChessService.prototype.makeMove;
      jest.spyOn(ChineseChessService.prototype, 'makeMove').mockImplementation(function (this: ChineseChessService, ...args) {
        const result = original.apply(this, args);
        return { ...result, status: { ...result.status, gameOver: true, winner: PlayerColor.RED, winReason: '將死' } };
      });
    };

    it.each(['雙人', '電腦'])('%s分出勝負後悔棋停用，按了也不會退回對局；再來一局照常（CC-10）', (mode) => {
      create();
      chooseMode(mode);
      endOnNextMove();
      play('h2e2');
      expect(message()).toContain('紅方勝：將死');
      expect(byLabel('悔棋').disabled).toBe(true);
      byLabel('悔棋').click();
      render();
      expect(pieceAt(4, 7)).toBe('紅炮');
      button('再來一局').click();
      render();
      expect(pieceAt(7, 7)).toBe('紅炮');
    });

    it('電腦開局點到不能走的位置：只留難度鈕，回饋文字才放得下；下一個動作換邊鈕回來（CC-2）', () => {
      create();
      point(7, 7).click();
      point(0, 5).click();
      render();
      expect(message()).toContain('這步不能走，請重新選一顆棋子。');
      expect(messageButtons()).toEqual(['難度：中等']);
      point(7, 7).click();
      render();
      expect(messageButtons()).toEqual(['難度：中等', '改執黑']);
    });

    it('雙人將軍：寫出被將軍的是哪一方（CC-5）', () => {
      create();
      chooseMode('雙人');
      const original = ChineseChessService.prototype.makeMove;
      jest.spyOn(ChineseChessService.prototype, 'makeMove').mockImplementation(function (this: ChineseChessService, ...args) {
        const result = original.apply(this, args);
        return { ...result, status: { ...result.status, isInCheck: true } };
      });
      play('h2e2');
      expect(message()).toBe('黑方走：黑方被將軍！');
    });

    it.each([
      ['難度鈕', () => button('難度：中等')],
      ['悔棋鈕', () => byLabel('悔棋')],
    ])('焦點在%s時電腦走出勝負：焦點移到「再來一局」，不掉到 body', async (_, focused) => {
      create();
      jest.spyOn(ChineseChessAiService.prototype, 'makeAIMove').mockResolvedValue(fromIccs('h7e7'));
      play('h2e2');
      endOnNextMove();
      focused().focus();
      await new Promise((resolve) => setTimeout(resolve, GAME_CONSTANTS.AI_THINKING_DELAY + 100));
      render();
      TestBed.tick();
      expect(document.activeElement).toBe(button('再來一局'));
    });

    it('雙人走子後，可見文字寫出輪到誰（CC-5）', () => {
      create();
      chooseMode('雙人');
      play('h2e2');
      expect(message()).toBe('輪到黑方，上一步：炮二平五');
      play('h7e7');
      expect(message()).toBe('輪到紅方，上一步：砲8平5');
    });

    it('電腦對局開局與走子後都看得到難度，局中可以換（CC-2、CC-5）', fakeAsync(() => {
      create();
      jest.spyOn(ChineseChessAiService.prototype, 'makeAIMove').mockResolvedValue(null);
      expect(messageButtons()).toEqual(['難度：中等', '改執黑']);
      const level = button('難度：中等');
      level.focus();

      play('h2e2');
      expect(message()).toContain('電腦思考中…');
      expect(messageButtons()).toEqual(['難度：中等']);
      expect(button('難度：中等')).toBe(level); // 同一顆按鈕，換邊鈕收起來時不重建
      level.click();
      render();
      expect(messageButtons()).toEqual(['難度：困難']);
      flush();
    }));
  });

  it('執黑開局：文字寫輪到你與電腦走的那一步，右側是難度與改執紅（CC-5）', async () => {
    create();
    jest.spyOn(ChineseChessAiService.prototype, 'makeAIMove').mockResolvedValue(fromIccs('h2e2'));
    button('改執黑').click();
    await new Promise((resolve) => setTimeout(resolve, GAME_CONSTANTS.AI_THINKING_DELAY + 100));
    render();
    expect(message()).toBe('輪到你，電腦：炮二平五 難度：中等 改執紅');
  });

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
      expect(message()).toBe('電腦走：電腦思考中… 難度：中等 改執紅');

      chooseMode('殘局');
      settle();
      chooseMode('電腦');
      expect(message()).toBe('電腦走：電腦思考中… 難度：中等 改執紅');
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
      expect(byLabel(`選題，殺局，第 ${index + 1} 題，共 ${ENDGAME_PUZZLES.length} 題`)).toBeTruthy();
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
      expect(message()).toBe('輪到黑方，上一步：炮二平五');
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
      expect(message()).toBe('電腦走：電腦思考中… 難度：中等');
      await new Promise((resolve) => setTimeout(resolve, GAME_CONSTANTS.AI_THINKING_DELAY + 100));
      render();

      expect(aiMove).toHaveBeenCalledTimes(1);
      expect(aiMove.mock.calls[0][0].currentPlayer).toBe(PlayerColor.BLACK);
      expect(pieceAt(4, 2)).toBe('黑砲');
      expect(message()).toBe('輪到你，上一步：砲8平5 難度：中等');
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
      expect(byLabel(`選題，殺局，第 ${index + 1} 題，共 ${ENDGAME_PUZZLES.length} 題`)).toBeTruthy();

      chooseMode('雙人');
      // 模擬 localStorage 不能用：存的進度不見了
      localStorage.clear();
      chooseMode('殘局');
      settle();
      expect(byLabel(`選題，殺局，第 ${index + 1} 題，共 ${ENDGAME_PUZZLES.length} 題`)).toBeTruthy();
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
      expect(point(4, 0).classList.contains('point--hint')).toBe(true);
    }));

    it('提示只標出答案那一步的落點；改點別的棋子後提示消失、照常亮出落點（CC-1）', fakeAsync(() => {
      openRooksPuzzle();
      button('提示').click();
      render();
      const marked = () => host.querySelectorAll('.point--target, .point--capture, .point--hint');
      expect(Array.from(marked())).toEqual([point(4, 0)]);
      expect(point(4, 0).getAttribute('aria-description')).toBe('提示的落點');

      point(3, 1).click();
      render();
      expect(host.querySelector('.point--hint')).toBeNull();
      expect(host.querySelector('[aria-description]')).toBeNull();
      expect(host.querySelectorAll('.point--target').length).toBeGreaterThan(1);
      expect(message()).not.toContain('提示：');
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

      expect(byLabel(`選題，殺局，第 2 題，共 ${ENDGAME_PUZZLES.length} 題`)).toBeTruthy();
      expect(document.activeElement).toBe(next);
    }));
  });

  describe('殘局種類（殺局、少子殺局）', () => {
    const puzzleCount = () => host.querySelector('.puzzle-btn .btn-count')!.textContent!.trim();
    const kindInput = (value: string) => host.querySelector<HTMLInputElement>(`input[name="endgame-kind"][value="${value}"]`)!;
    const browseKind = (value: string) => {
      kindInput(value).click();
      render();
      TestBed.tick();
    };
    const openList = () => {
      host.querySelector<HTMLButtonElement>('.puzzle-btn')!.click();
      render();
      TestBed.tick();
    };
    const items = () => Array.from(host.querySelectorAll<HTMLButtonElement>('.puzzle-item'));
    const filterButton = (label: string) =>
      Array.from(host.querySelectorAll<HTMLButtonElement>('.puzzle-filter')).find((b) => b.textContent!.includes(label))!;
    const pressEscape = () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      render();
      TestBed.tick();
      tick();
    };
    const enter = () => {
      create();
      chooseMode('殘局');
      settle();
      TestBed.tick();
    };
    const saved = () => JSON.parse(localStorage.getItem(PROGRESS_KEY)!);

    it('清單上方選種類：題數、題號、上一題／下一題、訊息列跟著走', fakeAsync(() => {
      enter();
      const kinds = Array.from(host.querySelectorAll('input[name="endgame-kind"]')).map((i) =>
        i.parentElement!.textContent!.replace(/\s+/g, ' ').trim()
      );
      expect(kinds).toEqual(['殺局 75', '少子殺局 2', '得子 2']);
      expect(kindInput('kill').checked).toBe(true);

      browseKind('basic');
      expect(items()).toHaveLength(2);
      expect(filterButton('全部').textContent).toContain('2');
      expect(host.querySelector('.puzzle-credit')!.textContent).toContain('本站自編');
      expect(host.querySelector('.puzzle-credit')!.textContent).not.toContain('CCPD');
      items()[0].click();
      render();
      expect(puzzleCount()).toBe('1/2');
      expect(byLabel('選題，少子殺局，第 1 題，共 2 題')).toBeTruthy();
      expect(message()).toContain('少子殺局・馬炮：紅先，1 步內取勝');
      byLabel('下一題').click();
      render();
      expect(puzzleCount()).toBe('2/2');
      expect(message()).toContain('少子殺局・雙炮：');
      expect(byLabel('下一題').disabled).toBe(true);
    }));

    it('CC-3：只瀏覽別的種類或主題、沒選題就按 Esc，題目、種類、篩選都不變；再開清單顯示生效中的並捲到目前題', fakeAsync(() => {
      enter();
      pressEscape();
      play('c2c1');
      const before = [puzzleCount(), message(), Array.from(host.querySelectorAll('.point'), (p) => p.getAttribute('aria-label'))];
      const stored = localStorage.getItem(PROGRESS_KEY);

      openList();
      filterButton('車馬').click();
      render();
      browseKind('basic');
      filterButton('其他').click();
      render();
      pressEscape();
      expect([puzzleCount(), message(), Array.from(host.querySelectorAll('.point'), (p) => p.getAttribute('aria-label'))]).toEqual(before);
      expect(localStorage.getItem(PROGRESS_KEY)).toBe(stored);

      const scrollSpy = Element.prototype.scrollIntoView as jest.Mock;
      scrollSpy.mockClear();
      openList();
      expect(kindInput('kill').checked).toBe(true);
      expect(filterButton('全部').getAttribute('aria-pressed')).toBe('true');
      expect(scrollSpy.mock.instances[scrollSpy.mock.instances.length - 1]).toBe(host.querySelector('.puzzle-item--current'));
    }));

    it('瀏覽時換種類：主題篩選回到「全部」，換回生效中的種類時帶回生效中的主題', fakeAsync(() => {
      enter();
      filterButton('馬炮').click();
      render();
      items()[0].click();
      render();
      openList();
      browseKind('basic');
      expect(filterButton('全部').getAttribute('aria-pressed')).toBe('true');
      browseKind('kill');
      expect(filterButton('馬炮').getAttribute('aria-pressed')).toBe('true');
    }));

    it('每種各自記住目前題，重新開頁回到上次的種類', fakeAsync(() => {
      startAt(ROOKS_PUZZLE);
      enter();
      browseKind('basic');
      items()[1].click();
      render();
      expect(saved()).toEqual({ solved: [], current: ROOKS_PUZZLE, kind: 'basic', kindCurrent: { basic: 'basic-2' } });

      openList();
      browseKind('kill');
      const index = ENDGAME_PUZZLES.findIndex((p) => p.id === ROOKS_PUZZLE);
      expect(items()[index].classList.contains('puzzle-item--current')).toBe(true);

      fixture.destroy();
      enter();
      expect(puzzleCount()).toBe('2/2');
      expect(kindInput('basic').checked).toBe(true);
    }));

    it('舊版進度（只有 solved、current）相容：停在殺局原題、已解的不消失', fakeAsync(() => {
      const solved = [ENDGAME_PUZZLES[0].id, ENDGAME_PUZZLES[1].id];
      localStorage.setItem(PROGRESS_KEY, JSON.stringify({ solved, current: ROOKS_PUZZLE }));
      enter();
      const index = ENDGAME_PUZZLES.findIndex((p) => p.id === ROOKS_PUZZLE);
      expect(puzzleCount()).toBe(`${index + 1}/75`);
      expect(host.querySelectorAll('.puzzle-item--solved')).toHaveLength(2);

      browseKind('basic');
      items()[0].click();
      render();
      play('a6e6');
      expect(message()).toContain('過關！');
      expect(saved().solved).toEqual([...solved, 'basic-1']);
      expect(saved().current).toBe(ROOKS_PUZZLE);
    }));

    it('少子殺局暫時沒有題目：該種類停用，上次停在少子殺局也回到殺局，已解紀錄保留', fakeAsync(() => {
      localStorage.setItem(
        PROGRESS_KEY,
        JSON.stringify({ solved: ['basic-1'], current: ROOKS_PUZZLE, kind: 'basic', kindCurrent: { basic: 'basic-1' } })
      );
      basicPuzzles = [];
      enter();
      expect(kindInput('kill').checked).toBe(true);
      expect(kindInput('basic').disabled).toBe(true);
      expect(saved().solved).toEqual(['basic-1']);
      expect(saved().kindCurrent).toEqual({ basic: 'basic-1' });
    }));

    it('上次停在少子殺局、兩種題庫都載入失敗：顯示原本的失敗訊息與重試，重試成功回到少子殺局', fakeAsync(() => {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify({ solved: [], current: null, kind: 'basic' }));
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
      loadPuzzles = () => Promise.reject(new Error('offline'));
      enter();
      expect(message()).toMatch(/^殘局：題庫載入失敗，請檢查網路後再試。/);
      expect(messageButtons()).toEqual(['重試']);
      expect(byLabel('選題').disabled).toBe(true);

      loadPuzzles = () => Promise.resolve(ENDGAME_PUZZLES);
      button('重試').click();
      settle();
      expect(puzzleCount()).toBe('1/2');
    }));
  });

  describe('殘局主題篩選', () => {
    const puzzleCount = () => host.querySelector('.puzzle-btn .btn-count')!.textContent!.trim();
    const filterButtons = () => Array.from(host.querySelectorAll<HTMLButtonElement>('.puzzle-filter'));
    const filterButton = (label: string) =>
      filterButtons().find((b) => b.textContent!.replace(/\s+/g, ' ').trim().startsWith(label))!;
    const groupTitles = () =>
      Array.from(host.querySelectorAll<HTMLElement>('.puzzle-group h3')).map((h) => h.textContent!.trim());
    const groupItems = (title: string) => {
      const group = Array.from(host.querySelectorAll<HTMLElement>('.puzzle-group')).find(
        (g) => g.querySelector('h3')?.textContent?.trim() === title
      );
      return Array.from(group?.querySelectorAll<HTMLButtonElement>('.puzzle-item') ?? []);
    };
    const openList = () => {
      host.querySelector<HTMLButtonElement>('.puzzle-btn')!.click();
      render();
    };
    const triggerKey = (el: HTMLElement, key: string) => {
      el.focus();
      el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      el.click();
      render();
    };

    it('題目彈窗顯示 5 個主題篩選、動態題數與讀屏 aria-label，預設選中「全部 75」', fakeAsync(() => {
      create();
      chooseMode('殘局');
      settle();
      openList();

      expect(filterButtons().map((b) => b.textContent!.replace(/\s+/g, ' ').trim())).toEqual([
        '全部75',
        '車馬35',
        '馬炮21',
        '車炮10',
        '其他9',
      ]);
      expect(filterButtons().map((b) => b.getAttribute('aria-label'))).toEqual([
        '全部，共 75 題',
        '車馬，共 35 題',
        '馬炮，共 21 題',
        '車炮，共 10 題',
        '其他，共 9 題',
      ]);
      expect(filterButton('全部').getAttribute('aria-pressed')).toBe('true');
      expect(filterButton('車馬').getAttribute('aria-pressed')).toBe('false');
      expect(filterButtons().every((b) => b.tabIndex === 0)).toBe(true);
    }));

    it('切到「車馬」：只顯示 35 題與對應分組，題號與上一題／下一題只在範圍內，訊息列寫「種類・主題」', fakeAsync(() => {
      create();
      chooseMode('殘局');
      settle();
      // 第 1 題是馬炮殺
      expect(message()).toContain('殺局・馬炮：黑先，1 步內取勝');

      openList();
      triggerKey(filterButton('車馬'), 'Enter');
      // 只是瀏覽：背景還沒換
      expect(puzzleCount()).toBe('1/75');

      expect(filterButton('車馬').getAttribute('aria-pressed')).toBe('true');
      expect(groupTitles()).toEqual(['一步殺', '兩步殺', '三步殺']);
      expect(groupItems('一步殺')).toHaveLength(4);
      expect(groupItems('兩步殺')).toHaveLength(12);
      expect(groupItems('三步殺')).toHaveLength(19);
      expect(groupItems('一步殺')[0].textContent!.trim()).toBe('1');
      // 目前這題（馬炮）不在車馬裡，沒有框起來的格子
      expect(host.querySelector('.puzzle-item--current')).toBeNull();
      expect(host.querySelector('.puzzle-total')!.textContent!.trim()).toBe('此篩選已過關 0 / 35 題（深色格子）');

      // 點了第一題才生效：選題鈕與訊息列同步為第一題車馬
      groupItems('一步殺')[0].click();
      render();
      expect(host.querySelector('.puzzle-btn app-icon[name="grid"]')).not.toBeNull();
      expect(host.querySelector('.puzzle-btn .puzzle-btn-label')!.textContent!.trim()).toBe('選題');
      expect(puzzleCount()).toBe('1/35');
      expect(byLabel('選題，殺局，車馬，第 1 題，共 35 題')).toBeTruthy();
      expect(message()).toContain('殺局・車馬：黑先，1 步內取勝');
      expect(byLabel('上一題').disabled).toBe(true);

      // 按操作列下一題：只留在車馬範圍內，題號變 2/35
      byLabel('下一題').click();
      render();
      expect(puzzleCount()).toBe('2/35');
      expect(message()).toContain('殺局・車馬：');

      // 按操作列上一題退回 1/35
      byLabel('上一題').click();
      render();
      expect(puzzleCount()).toBe('1/35');

      // 過關後按訊息列的「下一題」也只在車馬範圍內前進
      const firstRookHorse = ENDGAME_PUZZLES.find((p) => p.theme === '車馬')!;
      play(firstRookHorse.lines[0].split(' ')[0]);
      render();
      expect(message()).toContain('過關！');
      button('下一題').click();
      render();
      expect(puzzleCount()).toBe('2/35');
      expect(message()).toContain('殺局・車馬：');

      // 切回「全部」並點目前這題：題號還原成全題庫位置
      const currentFullIndex = ENDGAME_PUZZLES.filter((p) => p.theme === '車馬')[1];
      const expectedFullPos = ENDGAME_PUZZLES.findIndex((p) => p.id === currentFullIndex.id) + 1;
      openList();
      filterButton('全部').click();
      render();
      host.querySelector<HTMLButtonElement>('.puzzle-item--current')!.click();
      render();
      expect(puzzleCount()).toBe(`${expectedFullPos}/75`);
    }));

    it('切到「其他」：含炮兵、車兵、馬兵、雙炮共 9 題，且沒有該步數題目的分組不顯示', fakeAsync(() => {
      // 先用自訂精簡題庫確認沒有 1 步殺、2 步殺時，那些分組標題不出現
      const onlyThreeMoves = ENDGAME_PUZZLES.filter((p) => p.theme === '雙炮');
      loadPuzzles = () => Promise.resolve([...ENDGAME_PUZZLES.slice(0, 2), ...onlyThreeMoves]);
      create();
      chooseMode('殘局');
      settle();
      openList();
      filterButton('其他').click();
      render();
      expect(groupTitles()).toEqual(['三步殺']);
      expect(groupItems('三步殺')).toHaveLength(1);
      groupItems('三步殺')[0].click();
      render();
      expect(message()).toContain('殺局・雙炮：');
    }));

    it('真實題庫切到「其他」有 9 題；切出殘局再回來維持篩選且不寫入 localStorage', fakeAsync(() => {
      create();
      chooseMode('殘局');
      settle();
      openList();
      filterButton('其他').click();
      render();
      host.querySelector<HTMLButtonElement>('.puzzle-item')!.click();
      render();

      expect(puzzleCount()).toBe('1/9');
      expect(message()).toContain('殺局・車兵：');

      // localStorage 不存 themeFilter
      const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY)!);
      expect(Object.keys(saved).sort()).toEqual(['current', 'kind', 'kindCurrent', 'solved']);

      // 切換到雙人再切回殘局，記憶體內的篩選仍保留
      chooseMode('雙人');
      chooseMode('殘局');
      expect(puzzleCount()).toBe('1/9');
    }));

    it('篩選範圍最後一題：操作列「下一題」停用，過關後顯示「這是最後一題」且不出現下一題鈕', fakeAsync(() => {
      const maPaoPuzzles = ENDGAME_PUZZLES.filter((p) => p.theme === '馬炮');
      const lastMaPao = maPaoPuzzles[maPaoPuzzles.length - 1];
      startAt(lastMaPao.id);
      create();
      chooseMode('殘局');
      settle();
      openList();
      filterButton('馬炮').click();
      render();
      host.querySelector<HTMLButtonElement>('.puzzle-item--current')!.click();
      render();

      expect(puzzleCount()).toBe('21/21');
      expect(byLabel('下一題').disabled).toBe(true);

      // 依解法樹走到過關
      const played: string[] = [];
      for (let step = 0; step < lastMaPao.moves; step++) {
        const move = [...nextMoves(lastMaPao.lines, played)].sort((a, b) => a[1] - b[1])[0][0];
        play(move);
        played.push(move);
        if (host.querySelector('.message')!.textContent!.includes('過關！')) break;
        tick(REPLY_DELAY);
        render();
        const reply = [...nextMoves(lastMaPao.lines, played)].sort((a, b) => b[1] - a[1])[0]?.[0];
        if (reply) played.push(reply);
      }

      expect(message()).toMatch(/過關！(將死。|困斃。)?這是最後一題。/);
      expect(messageButtons()).toEqual(['重來']);
    }));

    it('瀏覽別的主題：已過關格子照樣標示，目前題不在範圍時不框任何一格、背景不換題', fakeAsync(() => {
      const rookHorseIds = ENDGAME_PUZZLES.filter((p) => p.theme === '車馬').map((p) => p.id);
      localStorage.setItem(PROGRESS_KEY, JSON.stringify({ solved: rookHorseIds, current: ONE_MOVE_PUZZLE }));
      create();
      chooseMode('殘局');
      settle();
      const before = puzzleCount();

      filterButton('車馬').click();
      render();
      expect(host.querySelectorAll('.puzzle-item')).toHaveLength(35);
      expect(host.querySelectorAll('.puzzle-item--solved')).toHaveLength(35);
      expect(host.querySelector('.puzzle-total')!.textContent!.trim()).toBe('此篩選已過關 35 / 35 題（深色格子）');
      expect(host.querySelector('.puzzle-item--current')).toBeNull();
      expect(puzzleCount()).toBe(before);
    }));

    it('0 題主題按鈕停用，點擊不切換篩選', fakeAsync(() => {
      const withoutRookCannon = ENDGAME_PUZZLES.filter((p) => p.theme !== '車炮').slice(0, 5);
      loadPuzzles = () => Promise.resolve(withoutRookCannon);
      create();
      chooseMode('殘局');
      settle();
      openList();

      const disabledBtn = filterButton('車炮');
      expect(disabledBtn.disabled).toBe(true);
      expect(disabledBtn.getAttribute('aria-label')).toBe('車炮，共 0 題');
      disabledBtn.click();
      render();
      expect(filterButton('全部').getAttribute('aria-pressed')).toBe('true');
      expect(puzzleCount()).toBe('1/5');
    }));

    it('點選清單題目載入並關閉彈窗；按 Esc 關閉彈窗焦點回到選題鈕', fakeAsync(() => {
      create();
      chooseMode('殘局');
      settle();
      TestBed.tick();
      expect(host.querySelector('dialog[open]')).not.toBeNull();

      byLabel('關閉').click();
      render();
      TestBed.tick();
      tick();
      expect(host.querySelector('dialog[open]')).toBeNull();

      const puzzleBtn = host.querySelector<HTMLButtonElement>('.puzzle-btn')!;
      puzzleBtn.focus();
      puzzleBtn.click();
      render();
      TestBed.tick();
      expect(host.querySelector('dialog[open]')).not.toBeNull();

      // Esc 關閉彈窗後焦點回到選題鈕
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      render();
      TestBed.tick();
      expect(host.querySelector('dialog[open]')).toBeNull();
      expect(document.activeElement).toBe(puzzleBtn);

      // 再打開彈窗，點選第 3 題直接關閉並擺出第 3 題
      tick();
      puzzleBtn.click();
      render();
      TestBed.tick();
      const items = host.querySelectorAll<HTMLButtonElement>('.puzzle-item');
      items[2].click();
      render();
      TestBed.tick();
      expect(host.querySelector('dialog[open]')).toBeNull();
      expect(puzzleCount()).toBe('3/75');
    }));

    it('從電腦／雙人切進殘局自動開清單並捲到目前題，關閉後焦點回到選題鈕，不重複打開', fakeAsync(() => {
      const scrollSpy = Element.prototype.scrollIntoView as jest.Mock;
      startAt(ROOKS_PUZZLE);
      create();

      // 雙人／電腦操作列不受影響
      expect(host.querySelector('.puzzle-btn')).toBeNull();
      expect(byLabel('悔棋')).toBeTruthy();
      expect(byLabel('重新開始')).toBeTruthy();

      // 從電腦切進殘局（首次非同步載入）自動開清單，焦點進彈窗，捲到目前題
      const endgameRadio = host.querySelector<HTMLInputElement>('input[name="chess-mode"][value="endgame"]')!;
      endgameRadio.focus();
      chooseMode('殘局');
      settle();
      TestBed.tick();

      const dialog = host.querySelector('dialog[open]');
      expect(dialog).not.toBeNull();
      const closeBtn = dialog!.querySelector<HTMLButtonElement>('.modal-close')!;
      expect(document.activeElement).toBe(closeBtn);
      const currentItem = host.querySelector('.puzzle-item--current')!;
      expect(scrollSpy).toHaveBeenCalledWith({ block: 'center' });
      expect(scrollSpy.mock.instances[scrollSpy.mock.instances.length - 1]).toBe(currentItem);

      // Esc 關閉後焦點回到選題鈕，而非殘局 radio 或 body
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      render();
      TestBed.tick();
      expect(host.querySelector('dialog[open]')).toBeNull();
      const puzzleBtn = host.querySelector<HTMLButtonElement>('.puzzle-btn')!;
      expect(document.activeElement).toBe(puzzleBtn);

      // 已在殘局下再派發殘局 change 不會重複打開
      tick();
      endgameRadio.dispatchEvent(new Event('change'));
      render();
      TestBed.tick();
      expect(host.querySelector('dialog[open]')).toBeNull();

      // 切到雙人再切回殘局（題庫已快取）：再次自動打開，選題後關閉並回焦點到選題鈕
      chooseMode('雙人');
      expect(host.querySelector('.puzzle-btn')).toBeNull();
      chooseMode('殘局');
      TestBed.tick();
      expect(host.querySelector('dialog[open]')).not.toBeNull();
      expect(document.activeElement).toBe(host.querySelector('.modal-close'));
      host.querySelectorAll<HTMLButtonElement>('.puzzle-item')[0].click();
      render();
      TestBed.tick();
      expect(host.querySelector('dialog[open]')).toBeNull();
      expect(document.activeElement).toBe(host.querySelector('.puzzle-btn'));
      expect(puzzleCount()).toBe('1/75');
    }));

    it('載入中切回雙人或已有其他彈窗開啟時，不自動彈出題目清單', fakeAsync(() => {
      let finishLoading!: (puzzles: readonly EndgamePuzzle[]) => void;
      loadPuzzles = () => new Promise((resolve) => (finishLoading = resolve));
      create();

      // 載入中切回雙人：載入完成後不會在雙人模式彈出清單
      chooseMode('殘局');
      chooseMode('雙人');
      finishLoading(ENDGAME_PUZZLES);
      settle();
      TestBed.tick();
      expect(host.querySelector('dialog[open]')).toBeNull();

      // 重建元件測另一個情境：載入中玩家先打開規則彈窗，載入完不應疊開第二個彈窗
      fixture.destroy();
      let finishSecond!: (puzzles: readonly EndgamePuzzle[]) => void;
      loadPuzzles = () => new Promise((resolve) => (finishSecond = resolve));
      create();
      chooseMode('殘局');
      byLabel('遊戲規則').click();
      render();
      TestBed.tick();
      expect(host.querySelectorAll('dialog[open]')).toHaveLength(1);

      finishSecond(ENDGAME_PUZZLES);
      settle();
      TestBed.tick();
      expect(host.querySelectorAll('dialog[open]')).toHaveLength(1);
    }));

    it('主題篩選列固定時設定 --modal-scroll-pad-top 並支援 ResizeObserver，捲到目前題會扣掉篩選列高度', fakeAsync(() => {
      const origResizeObserver = globalThis.ResizeObserver;
      let resizeCb: ResizeObserverCallback | null = null;
      const disconnect = jest.fn();
      globalThis.ResizeObserver = class {
        constructor(cb: ResizeObserverCallback) {
          resizeCb = cb;
        }
        observe() {}
        unobserve() {}
        disconnect = disconnect;
      } as unknown as typeof ResizeObserver;

      let filterHeight = 100;
      const offsetSpy = jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
        return this.classList?.contains('puzzle-filters') ? filterHeight : 0;
      });
      const clientSpy = jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (this: HTMLElement) {
        return this.classList?.contains('modal-body') ? 400 : 0;
      });
      const rectSpy = jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        if (this.classList?.contains('modal-body')) return new DOMRect(0, 100, 300, 400);
        if (this.classList?.contains('puzzle-filters')) return new DOMRect(0, 100, 300, filterHeight);
        // 模擬原本被 scrollIntoView 放在篩選列下方（y=150 < filters.bottom=200）的位置
        if (this.classList?.contains('puzzle-item--current')) return new DOMRect(0, 150, 40, 36);
        return new DOMRect(0, 0, 0, 0);
      });

      const origScrollIntoView = Element.prototype.scrollIntoView;
      Element.prototype.scrollIntoView = function (this: Element) {
        const modalBody = this.closest<HTMLElement>('.modal-body');
        if (modalBody) modalBody.scrollTop = 300;
      };

      try {
        startAt(ROOKS_PUZZLE);
        create();
        chooseMode('殘局');
        settle();
        TestBed.tick();
        render();

        const body = host.querySelector<HTMLElement>('.modal-body')!;
        const modal = host.querySelector<HTMLElement>('app-endgame-puzzle-list app-modal')!;
        expect(modal.style.getPropertyValue('--modal-scroll-pad-top')).toBe('108px');
        expect(modal.style.getPropertyValue('--modal-body-height')).toBe('100dvh');
        // stickyHeight=100、visibleHeight=300、targetTop=232、原本 curTop-bodyTop=50 → delta=-182 → 300-182=118
        expect(body.scrollTop).toBe(118);

        // 篩選列高度因視窗縮放從 2 列變 1 列時，ResizeObserver 同步更新 --modal-scroll-pad-top
        filterHeight = 64;
        resizeCb!([], {} as ResizeObserver);
        render();
        expect(modal.style.getPropertyValue('--modal-scroll-pad-top')).toBe('72px');

        byLabel('關閉').click();
        render();
        TestBed.tick();
        expect(disconnect).toHaveBeenCalled();
      } finally {
        Element.prototype.scrollIntoView = origScrollIntoView;
        offsetSpy.mockRestore();
        clientSpy.mockRestore();
        rectSpy.mockRestore();
        globalThis.ResizeObserver = origResizeObserver;
      }
    }));
  });

  describe('殘局種類：得子', () => {
    const kindInput = (value: string) => host.querySelector<HTMLInputElement>(`input[name="endgame-kind"][value="${value}"]`)!;
    const openList = () => {
      host.querySelector<HTMLButtonElement>('.puzzle-btn')!.click();
      render();
    };
    const browseKind = (value: string) => {
      const input = kindInput(value);
      input.checked = true;
      input.dispatchEvent(new Event('change'));
      render();
    };
    const items = () => Array.from(host.querySelectorAll<HTMLButtonElement>('.puzzle-item'));
    const saved = () => JSON.parse(localStorage.getItem(PROGRESS_KEY)!);
    const enterTactic = () => {
      create();
      chooseMode('殘局');
      settle();
      openList();
      browseKind('tactic');
    };
    const pick = (n: number) => {
      items()[n].click();
      render();
    };
    const groupTitles = () => Array.from(host.querySelectorAll('.puzzle-group h3')).map((h) => h.textContent!.trim());

    it('種類有三顆：殺局、少子殺局、得子，分組標題寫「一步得子」「兩步得子」', fakeAsync(() => {
      create();
      chooseMode('殘局');
      settle();
      openList();
      const labels = Array.from(host.querySelectorAll('.puzzle-kinds .segment')).map((l) => l.textContent!.replace(/\s+/g, ' ').trim());
      expect(labels).toEqual(['殺局 75', '少子殺局 2', '得子 2']);
      browseKind('tactic');
      expect(groupTitles()).toEqual(['一步得子', '兩步得子']);
      browseKind('basic');
      expect(groupTitles()).toEqual(['一步殺']);
    }));

    it('得子的訊息列：種類・主題：先走方，N 步內…；走過之後寫還剩幾步', fakeAsync(() => {
      enterTactic();
      pick(1);
      expect(message()).toContain('得子：紅先，2 步內贏得子力');
      expect(message()).not.toContain('車炮');
      play('a0a4');
      tick(REPLY_DELAY);
      render();
      expect(message()).toContain('走對了，還剩 1 步。');
    }));

    it('走完解法最後一步（對方沒有應著）就過關，訊息寫出得到什麼，並記進過關紀錄', fakeAsync(() => {
      enterTactic();
      pick(1);
      play('a0a4');
      tick(REPLY_DELAY);
      render();
      play('a4i4');
      expect(message()).toContain('過關！得卒');
      expect(saved().solved).toEqual(['t-2']);
      expect(saved().kindCurrent).toEqual({ tactic: 't-2' });
      // 過關後棋盤停用，不能再走
      play('i4i3');
      expect(pieceAt(8, 5)).toContain('車');
    }));

    it('沒有 gain 欄位的題目過關只寫「過關！」', fakeAsync(() => {
      enterTactic();
      pick(0);
      play('a0a5');
      expect(message()).toContain('過關！');
      expect(message()).not.toContain('過關！得');
      expect(saved().solved).toEqual(['t-1']);
    }));

    it('途中真的將死對方也算過關（即使不是解法裡的著法）', fakeAsync(() => {
      enterTactic();
      pick(0);
      const original = ChineseChessService.prototype.makeMove;
      jest.spyOn(ChineseChessService.prototype, 'makeMove').mockImplementation(function (this: ChineseChessService, ...args) {
        const result = original.apply(this, args);
        return { ...result, status: { ...result.status, gameOver: true, winner: PlayerColor.RED, winReason: '將死對方' } };
      });
      play('a0a1');
      expect(message()).toContain('過關！將死');
      expect(saved().solved).toEqual(['t-1']);
    }));

    it('走錯：先說不在解法裡、再退回，不算過關', fakeAsync(() => {
      enterTactic();
      pick(1);
      play('a0a1');
      expect(message()).toContain('這步不在解法裡。');
      tick(REVERT_DELAY);
      render();
      expect(message()).toContain('這步不在解法裡，已退回。');
      expect(pieceAt(0, 9)).toContain('車');
      expect(saved().solved).toEqual([]);
    }));

    it('得子的篩選依得到的子：全部／得車／得馬／得炮，題數從 gain 算；篩選後上下題與選題鈕跟著範圍', fakeAsync(() => {
      tacticPuzzles = [
        ...TACTIC,
        { ...TACTIC[0], id: 't-3', gain: '車' },
        { ...TACTIC[0], id: 't-4', gain: '馬' },
        { ...TACTIC[0], id: 't-5', gain: '車' },
      ];
      enterTactic();
      const filters = () =>
        Array.from(host.querySelectorAll<HTMLButtonElement>('.puzzle-filter')).map((b) => b.textContent!.replace(/\s+/g, ' ').trim());
      expect(filters()).toEqual(['全部5', '得車2', '得馬1', '得炮0']);
      expect(host.querySelector<HTMLButtonElement>('.puzzle-filter[aria-label^="得炮"]')!.disabled).toBe(true);
      host.querySelector<HTMLButtonElement>('.puzzle-filter[aria-label^="得車"]')!.click();
      render();
      expect(items().map((i) => i.textContent!.trim())).toEqual(['1', '2']);
      pick(0);
      expect(host.querySelector('.puzzle-btn')!.getAttribute('aria-label')).toBe('選題，得子，得車，第 1 題，共 2 題');
      expect(host.querySelector('.puzzle-btn .btn-count')!.textContent!.trim()).toBe('1/2');
      host.querySelector<HTMLButtonElement>('button[aria-label="下一題"]')!.click();
      render();
      expect(host.querySelector('.puzzle-btn .btn-count')!.textContent!.trim()).toBe('2/2');
    }));

    it('換種類時篩選回到「全部」；只瀏覽不選題就關掉，生效的篩選不變', fakeAsync(() => {
      tacticPuzzles = [TACTIC[0], { ...TACTIC[0], id: 't-3', gain: '車' }, { ...TACTIC[0], id: 't-4', gain: '馬' }];
      enterTactic();
      host.querySelector<HTMLButtonElement>('.puzzle-filter[aria-label^="得車"]')!.click();
      render();
      pick(0);
      openList();
      browseKind('kill');
      const pressed = () => host.querySelector('.puzzle-filter[aria-pressed="true"]')!.textContent!.replace(/\s+/g, ' ').trim();
      expect(pressed()).toBe('全部75');
      browseKind('tactic');
      expect(pressed()).toBe('得車1');
      host.querySelector<HTMLButtonElement>('.puzzle-filter[aria-label^="得馬"]')!.click();
      render();
      host.querySelector<HTMLButtonElement>('dialog[open] .modal-close')!.click();
      render();
      expect(host.querySelector('.puzzle-btn')!.getAttribute('aria-label')).toContain('得車');
      expect(saved().kind).toBe('tactic');
    }));

    it('規則說明的得子一條：吃回來的要扣掉、扣完仍要多賺約一匹馬、走完最後一步就過關、只算吃子', () => {
      create();
      byLabel('遊戲規則').click();
      render();
      const rule = Array.from(host.querySelectorAll('.rules li'))
        .map((li) => li.textContent!.replace(/\s+/g, ''))
        .find((text) => text.includes('得子：'))!;
      expect(rule).toContain('1到2步內，不論對方怎麼應');
      expect(rule).toContain('吃子之後對方吃回來的要扣掉，扣完仍能多賺至少約一匹馬的子力');
      expect(rule).toContain('走完解法的最後一步就過關，不必將死');
      expect(rule).toContain('計算只看吃子，看不到更遠的反擊');
      expect(rule).not.toContain('吃回來的不算');
    });

    it('殺局的過關訊息分將死與困斃', fakeAsync(() => {
      startAt(ONE_MOVE_PUZZLE);
      create();
      chooseMode('殘局');
      settle();
      const original = ChineseChessService.prototype.makeMove;
      const spy = jest.spyOn(ChineseChessService.prototype, 'makeMove');
      const endWith = (winReason: string) =>
        spy.mockImplementation(function (this: ChineseChessService, ...args) {
          const result = original.apply(this, args);
          return { ...result, status: { ...result.status, gameOver: true, winner: PlayerColor.BLACK, winReason } };
        });
      endWith('對方無棋可走');
      play('f0g2');
      expect(message()).toContain('過關！困斃');
      expect(message()).not.toContain('過關！將死');
      button('重來').click();
      render();
      endWith('將死對方');
      play('f0g2');
      expect(message()).toContain('過關！將死');
    }));

    it('少子殺局的過關訊息帶殺法名稱：優先用 pattern 欄位，沒有就取 source 裡「本站自編・」後面的字', fakeAsync(() => {
      basicPuzzles = [
        { ...BASIC[0], pattern: '馬後炮' },
        { ...BASIC[1], source: '本站自編・重炮' },
      ];
      create();
      chooseMode('殘局');
      settle();
      openList();
      browseKind('basic');
      pick(0);
      play('a6e6');
      expect(message()).toContain('過關！馬後炮');
      openList();
      pick(1);
      play('a5d5');
      expect(message()).toContain('過關！重炮');
    }));

    it('殺局不受影響：殺局的過關還是要分出勝負', fakeAsync(() => {
      startAt(ONE_MOVE_PUZZLE);
      create();
      chooseMode('殘局');
      settle();
      expect(message()).toContain('殺局・');
      expect(message()).toContain('1 步內取勝');
      expect(message()).not.toContain('贏得子力');
    }));

    it('三種種類切換：每種各記目前題，重新開頁回到得子', fakeAsync(() => {
      enterTactic();
      pick(1);
      expect(saved().kind).toBe('tactic');
      expect(saved().kindCurrent).toEqual({ tactic: 't-2' });
      openList();
      browseKind('basic');
      pick(0);
      expect(saved().kind).toBe('basic');
      expect(saved().kindCurrent).toEqual({ tactic: 't-2', basic: 'basic-1' });
      fixture.destroy();
      create();
      chooseMode('殘局');
      settle();
      expect(message()).toContain('少子殺局・');
      openList();
      browseKind('tactic');
      expect(items()[1].classList.contains('puzzle-item--current')).toBe(true);
    }));

    it('舊進度（沒有 tactic）相容：得子從第一題開始，殺局原題不動', fakeAsync(() => {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify({ solved: [ONE_MOVE_PUZZLE], current: ROOKS_PUZZLE, kind: 'basic', kindCurrent: { basic: 'basic-2' } }));
      create();
      chooseMode('殘局');
      settle();
      expect(message()).toContain('少子殺局・');
      openList();
      browseKind('tactic');
      expect(items()[0].classList.contains('puzzle-item--current')).toBe(false);
      pick(0);
      expect(message()).toContain('得子：紅先');
      expect(saved().solved).toEqual([ONE_MOVE_PUZZLE]);
      expect(saved().current).toBe(ROOKS_PUZZLE);
    }));

    it('得子暫時沒有題目：該種類停用，上次停在得子也回到殺局', fakeAsync(() => {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify({ solved: [], current: null, kind: 'tactic', kindCurrent: { tactic: 't-1' } }));
      tacticPuzzles = [];
      create();
      chooseMode('殘局');
      settle();
      expect(message()).toContain('殺局・');
      openList();
      expect(kindInput('tactic').disabled).toBe(true);
      expect(saved().kindCurrent).toEqual({ tactic: 't-1' });
    }));

    it('頁尾出處：得子寫 CCPD 截取局面、答案由本站計算，連到授權檔，不掛 xiangqi-coach', fakeAsync(() => {
      enterTactic();
      const credit = host.querySelector('.puzzle-credit')!;
      expect(credit.textContent!.replace(/\s+/g, '')).toContain('局面取自CCPD（Yu-HanTseng、Bo-NianChen，2026，CCBY4.0，經截取局面），答案由本站計算');
      expect(credit.querySelector('a[href="licenses/endgame-puzzles.txt"]')).toBeTruthy();
      expect(credit.textContent).not.toContain('xiangqi-coach');
    }));
  });

});

describe('殘局用的注入 token：預設值（T4）', () => {
  beforeEach(() => TestBed.configureTestingModule({}));
  afterEach(() => jest.restoreAllMocks());

  it('ENDGAME_PUZZLE_LOADER：動態載入兩種題庫，殺局 75 題、少子殺局的 id 不和殺局重複', async () => {
    const { kill, basic } = await TestBed.inject(ENDGAME_PUZZLE_LOADER)();
    expect(kill).toHaveLength(75);
    expect(kill[0].id).toBe(ENDGAME_PUZZLES[0].id);
    expect(basic.length).toBeGreaterThan(0);
    const ids = new Set(kill.map((p) => p.id));
    expect(basic.filter((p) => ids.has(p.id))).toEqual([]);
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
