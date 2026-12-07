import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SPONSOR_LINK } from '../shared/components/sponsor/sponsor-link';
import { Snake } from './snake';
import { Position } from './snake.interface';
import { GAME_CONFIG, INITIAL_POSITIONS } from './utils/snake-config';
import { SnakeLogic } from './utils/snake-logic';

const RECORDS_KEY = 'game-records';
const { boardSize, gameSpeed, scorePerFood } = GAME_CONFIG;
const START = INITIAL_POSITIONS.snake;
/** 不在蛇前進路線上的食物位置，避免測試中途意外吃到 */
const FOOD_OUT_OF_THE_WAY: Position = { x: 0, y: 0 };
/** 從起點一路往右，第幾步會撞牆 */
const STEPS_TO_RIGHT_WALL = boardSize - START.x;

describe('Snake', () => {
  let fixture: ComponentFixture<Snake>;
  let host: HTMLElement;
  let generateFood: jest.SpiedFunction<typeof SnakeLogic.generateFoodPosition>;
  let hidden = false;

  const cellIndex = (p: Position) => p.y * boardSize + p.x;
  const dots = () => Array.from(host.querySelectorAll('.board .dot'));
  const indexOfDot = (state: string) =>
    dots().findIndex((dot) => dot.classList.contains(`dot--${state}`));
  const countOfDot = (state: string) =>
    dots().filter((dot) => dot.classList.contains(`dot--${state}`)).length;
  /** 把 &nbsp; 與換行都收成一個空白，方便比對文字 */
  const textOf = (selector: string) =>
    Array.from(host.querySelectorAll(selector)).map((el) => el.textContent?.replace(/\s+/g, ' ').trim());
  const message = () => textOf('.message')[0];
  const mainButton = () => host.querySelector<HTMLButtonElement>('.status .btn--primary')!;
  /** 標題列的「遊戲規則」鈕與規則彈窗的關閉鈕 */
  const openRules = () => {
    host.querySelector<HTMLButtonElement>('button[aria-label="遊戲規則"]')!.click();
    fixture.detectChanges();
  };
  const closeRules = () => {
    host.querySelector<HTMLButtonElement>('.modal-close')!.click();
    fixture.detectChanges();
  };

  const press = (key: string) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key }));
    fixture.detectChanges();
  };
  /** 按一個可以取消的鍵，回傳遊戲有沒有 preventDefault（瀏覽器的預設動作，例如空白鍵按到焦點所在的按鈕） */
  const pressAndCheckPrevented = (key: string) => {
    const event = new KeyboardEvent('keydown', { key, cancelable: true });
    window.dispatchEvent(event);
    fixture.detectChanges();
    return event.defaultPrevented;
  };
  /** 模擬切到別的分頁／切回來 */
  const setHidden = (value: boolean) => {
    hidden = value;
    document.dispatchEvent(new Event('visibilitychange'));
    fixture.detectChanges();
  };
  const advance = (steps: number) => {
    tick(gameSpeed * steps);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    localStorage.clear();
    hidden = false;
    jest.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
    generateFood = jest
      .spyOn(SnakeLogic, 'generateFoodPosition')
      .mockReturnValue(FOOD_OUT_OF_THE_WAY);

    await TestBed.configureTestingModule({
      imports: [Snake],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  /** 食物位置在元件初始化時決定，所以要先設定好替身再建立元件 */
  const createSnake = () => {
    fixture = TestBed.createComponent(Snake);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  };

  afterEach(() => {
    fixture.destroy();
    jest.restoreAllMocks();
    localStorage.clear();
  });

  it('贊助在標題列（連到綠界），木框下方沒有贊助區', () => {
    createSnake();
    const links = host.querySelectorAll<HTMLAnchorElement>('app-game-header a.sponsor-btn');
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute('href')).toBe(SPONSOR_LINK.href);
    expect(host.querySelector('app-sponsor')).toBeNull();
  });

  it('一開始等待開始：蛇在起點、分數為零', () => {
    createSnake();

    // 開始鈕只有圖示，訊息用同一個圖示指它
    expect(message()).toContain('按上方');
    expect(host.querySelector('.message app-icon')).not.toBeNull();
    expect(mainButton().getAttribute('aria-label')).toBe('開始');
    expect(textOf('.counter')).toEqual(['分數 0000', '長度 001']);
    expect(dots()).toHaveLength(boardSize * boardSize);
    expect(indexOfDot('head')).toBe(cellIndex(START));
    expect(indexOfDot('food')).toBe(cellIndex(FOOD_OUT_OF_THE_WAY));
  });

  it('空白鍵開始後每一步前進一格，方向鍵轉向，不能直接掉頭', fakeAsync(() => {
    createSnake();

    press(' ');
    expect(mainButton().getAttribute('aria-label')).toBe('暫停');

    advance(1);
    expect(indexOfDot('head')).toBe(cellIndex({ x: START.x + 1, y: START.y }));

    press('ArrowUp');
    advance(1);
    expect(indexOfDot('head')).toBe(cellIndex({ x: START.x + 1, y: START.y - 1 }));

    // 往上走時按下不會掉頭，繼續往上
    press('ArrowDown');
    advance(1);
    expect(indexOfDot('head')).toBe(cellIndex({ x: START.x + 1, y: START.y - 2 }));
  }));

  it('同一步內連按上、左：依序在兩步生效，不會直接掉頭', fakeAsync(() => {
    createSnake();
    press(' ');
    advance(1);

    press('ArrowUp');
    press('ArrowLeft');
    advance(1);
    expect(indexOfDot('head')).toBe(cellIndex({ x: START.x + 1, y: START.y - 1 }));
    advance(1);
    expect(indexOfDot('head')).toBe(cellIndex({ x: START.x, y: START.y - 1 }));
  }));

  it('蛇有身體時同一步內連按兩鍵，不會撞到自己', fakeAsync(() => {
    generateFood.mockReturnValueOnce({ x: START.x + 1, y: START.y });
    createSnake();
    press(' ');
    advance(1);
    expect(countOfDot('body')).toBe(1);

    press('ArrowUp');
    press('ArrowLeft');
    advance(2);

    expect(countOfDot('crash')).toBe(0);
    expect(indexOfDot('head')).toBe(cellIndex({ x: START.x, y: START.y - 1 }));
  }));

  it('排隊中的方向也不能反向：上之後的下會被忽略', fakeAsync(() => {
    createSnake();
    press(' ');
    press('ArrowUp');
    press('ArrowDown');
    advance(2);

    expect(indexOfDot('head')).toBe(cellIndex({ x: START.x, y: START.y - 2 }));
  }));

  it('離開頁面再回來，上一局還沒走的方向不會留到新的一局', fakeAsync(() => {
    createSnake();
    press(' ');
    press('ArrowUp');
    fixture.destroy();

    createSnake();
    press(' ');
    advance(1);
    expect(indexOfDot('head')).toBe(cellIndex({ x: START.x + 1, y: START.y }));
  }));

  it('暫停會丟掉還沒走的轉向，繼續後照原方向走', fakeAsync(() => {
    createSnake();
    press(' ');
    advance(1);

    press('ArrowUp');
    press('ArrowLeft');
    press(' ');
    press(' ');
    advance(2);

    expect(indexOfDot('head')).toBe(cellIndex({ x: START.x + 3, y: START.y }));
  }));

  it('暫停時蛇不動，再按空白鍵繼續', fakeAsync(() => {
    createSnake();
    press(' ');
    advance(1);
    const pausedAt = indexOfDot('head');

    press(' ');
    expect(message()).toBe('已暫停');
    expect(mainButton().getAttribute('aria-label')).toBe('繼續');
    advance(5);
    expect(indexOfDot('head')).toBe(pausedAt);

    press(' ');
    advance(1);
    expect(indexOfDot('head')).toBe(pausedAt + 1);
  }));

  it('按狀態列的按鈕也能開始', fakeAsync(() => {
    createSnake();

    mainButton().click();
    fixture.detectChanges();
    advance(1);

    expect(indexOfDot('head')).toBe(cellIndex({ x: START.x + 1, y: START.y }));
  }));

  it('吃到食物加分、變長', fakeAsync(() => {
    generateFood.mockReturnValueOnce({ x: START.x + 2, y: START.y });
    createSnake();

    press(' ');
    advance(2);

    expect(textOf('.counter')).toEqual([
      `分數 ${String(scorePerFood).padStart(4, '0')}`,
      '長度 002',
    ]);
    expect(countOfDot('body')).toBe(1);
    // 吃掉後換新的食物
    expect(indexOfDot('food')).toBe(cellIndex(FOOD_OUT_OF_THE_WAY));
  }));

  it('撞牆後結束；零分不算紀錄；再玩一次回到起點', fakeAsync(() => {
    createSnake();
    press(' ');
    advance(STEPS_TO_RIGHT_WALL);

    expect(message()).toContain('撞到了，得分 0');
    expect(host.querySelector('.message')?.classList).toContain('message--danger');
    expect(indexOfDot('crash')).toBe(cellIndex({ x: boardSize - 1, y: START.y }));
    expect(localStorage.getItem(RECORDS_KEY)).toBeNull();

    // 結束後計時器已停，蛇不再前進
    advance(3);
    expect(indexOfDot('crash')).toBe(cellIndex({ x: boardSize - 1, y: START.y }));

    press(' ');
    expect(message()).toContain('按上方');
    expect(indexOfDot('head')).toBe(cellIndex(START));
    expect(countOfDot('crash')).toBe(0);
  }));

  it('有得分時記下最高分，下一局沒破紀錄就顯示先前的最高分', fakeAsync(() => {
    generateFood.mockReturnValueOnce({ x: START.x + 1, y: START.y });
    createSnake();

    press(' ');
    advance(STEPS_TO_RIGHT_WALL);
    expect(message()).toContain(`新紀錄！得分 ${scorePerFood}`);
    expect(JSON.parse(localStorage.getItem(RECORDS_KEY) ?? '{}')).toEqual({ snake: scorePerFood });

    host.querySelector<HTMLButtonElement>('.message-actions .btn')!.click();
    fixture.detectChanges();
    press(' ');
    advance(STEPS_TO_RIGHT_WALL);
    expect(message()).toContain(`撞到了，得分 0，最高 ${scorePerFood}`);
  }));

  it('進行中打開規則會暫停；關掉後維持暫停，由玩家按繼續', fakeAsync(() => {
    createSnake();
    press(' ');
    advance(1);
    const before = indexOfDot('head');
    // 先確認蛇在走
    expect(before).toBe(cellIndex({ x: START.x + 1, y: START.y }));

    openRules();
    expect(host.querySelector('dialog.modal')).not.toBeNull();
    expect(message()).toBe('已暫停');
    expect(mainButton().getAttribute('aria-label')).toBe('繼續');
    advance(5);
    expect(indexOfDot('head')).toBe(before);

    closeRules();
    expect(host.querySelector('dialog.modal')).toBeNull();
    advance(5);
    expect(indexOfDot('head')).toBe(before);
    expect(message()).toBe('已暫停');

    press(' ');
    advance(1);
    expect(indexOfDot('head')).toBe(before + 1);
  }));

  // 方向鍵不另外測：規則開著時遊戲一定不是進行中（打開就自動暫停），方向鍵本來就不會轉向，測不出差別
  it('規則開著時，空白鍵不會動到後面的遊戲', fakeAsync(() => {
    createSnake();

    // 等待中：空白鍵不會在彈窗後面開始一局
    openRules();
    press(' ');
    advance(2);
    expect(mainButton().getAttribute('aria-label')).toBe('開始');
    expect(indexOfDot('head')).toBe(cellIndex(START));
    closeRules();

    // 進行中開規則（自動暫停）：空白鍵不會在彈窗後面繼續
    press(' ');
    advance(1);
    openRules();
    press(' ');
    advance(3);
    expect(message()).toBe('已暫停');
    closeRules();
    press(' ');
    advance(1);
    expect(indexOfDot('head')).toBe(cellIndex({ x: START.x + 2, y: START.y }));
  }));

  it('規則開著時不攔空白鍵（留給彈窗的關閉鈕）；關著時才攔', fakeAsync(() => {
    createSnake();
    // 規則關著：空白鍵是遊戲鍵，要擋掉瀏覽器的預設動作
    expect(pressAndCheckPrevented(' ')).toBe(true);

    openRules();
    expect(pressAndCheckPrevented(' ')).toBe(false);

    closeRules();
    expect(pressAndCheckPrevented(' ')).toBe(true);
  }));

  it('切到別的分頁會自動暫停；回來時維持暫停，由玩家按繼續', fakeAsync(() => {
    createSnake();
    press(' ');
    advance(1);
    const before = indexOfDot('head');
    expect(before).toBe(cellIndex({ x: START.x + 1, y: START.y }));

    setHidden(true);
    expect(message()).toBe('已暫停');
    advance(5);
    expect(indexOfDot('head')).toBe(before);

    setHidden(false);
    advance(3);
    expect(indexOfDot('head')).toBe(before);
    expect(message()).toBe('已暫停');
    expect(mainButton().getAttribute('aria-label')).toBe('繼續');

    press(' ');
    advance(1);
    expect(indexOfDot('head')).toBe(before + 1);
  }));
});
