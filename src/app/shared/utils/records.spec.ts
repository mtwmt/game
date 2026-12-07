import { readRecord, submitRecord } from './records';

const STORAGE_KEY = 'game-records';

const stored = (): unknown => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');

describe('最佳紀錄', () => {
  beforeEach(() => localStorage.clear());

  afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
  });

  describe('readRecord', () => {
    it('沒有紀錄時回傳 null', () => {
      expect(readRecord('snake')).toBeNull();
    });

    it('讀出指定遊戲的紀錄，其他遊戲不受影響', () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ snake: 120, 'minesweeper-easy': 0 }));

      expect(readRecord('snake')).toBe(120);
      expect(readRecord('minesweeper-easy')).toBe(0);
      expect(readRecord('pet-match')).toBeNull();
    });

    it('存的內容壞掉或不是數字時當作沒有紀錄', () => {
      localStorage.setItem(STORAGE_KEY, '{不是 JSON');
      expect(readRecord('snake')).toBeNull();

      localStorage.setItem(STORAGE_KEY, JSON.stringify('120'));
      expect(readRecord('snake')).toBeNull();

      localStorage.setItem(STORAGE_KEY, JSON.stringify({ snake: '120', 'pet-match': null }));
      expect(readRecord('snake')).toBeNull();
      expect(readRecord('pet-match')).toBeNull();
    });
  });

  describe('submitRecord', () => {
    it('第一局一定算新紀錄並存起來', () => {
      expect(submitRecord('snake', 30, 'higher')).toEqual({ previous: null, isNew: true });
      expect(readRecord('snake')).toBe(30);
    });

    it('分數制：比之前高才刷新，平手或較低都保留原紀錄', () => {
      submitRecord('snake', 30, 'higher');

      expect(submitRecord('snake', 30, 'higher')).toEqual({ previous: 30, isNew: false });
      expect(submitRecord('snake', 20, 'higher')).toEqual({ previous: 30, isNew: false });
      expect(readRecord('snake')).toBe(30);

      expect(submitRecord('snake', 50, 'higher')).toEqual({ previous: 30, isNew: true });
      expect(readRecord('snake')).toBe(50);
    });

    it('計時制：比之前短才刷新', () => {
      submitRecord('minesweeper-easy', 45, 'lower');

      expect(submitRecord('minesweeper-easy', 45, 'lower')).toEqual({ previous: 45, isNew: false });
      expect(submitRecord('minesweeper-easy', 60, 'lower')).toEqual({ previous: 45, isNew: false });
      expect(readRecord('minesweeper-easy')).toBe(45);

      expect(submitRecord('minesweeper-easy', 31, 'lower')).toEqual({ previous: 45, isNew: true });
      expect(readRecord('minesweeper-easy')).toBe(31);
    });

    it('各遊戲的紀錄存在同一個項目裡，互不覆蓋', () => {
      submitRecord('snake', 30, 'higher');
      submitRecord('minesweeper-easy', 45, 'lower');
      submitRecord('snake', 40, 'higher');

      expect(stored()).toEqual({ snake: 40, 'minesweeper-easy': 45 });
    });
  });

  describe('localStorage 不能用時', () => {
    it('沒有 localStorage（預先渲染）：讀不到紀錄，交成績也不丟例外', () => {
      const storage = jest
        .spyOn(window, 'localStorage', 'get')
        .mockReturnValue(undefined as unknown as Storage);

      expect(readRecord('snake')).toBeNull();
      expect(storage).toHaveBeenCalledTimes(1);
      expect(submitRecord('snake', 30, 'higher')).toEqual({ previous: null, isNew: true });
    });

    it('存不進去（無痕模式、容量已滿）：這一局仍回報比較結果，原紀錄不變', () => {
      submitRecord('snake', 30, 'higher');
      const setItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('full', 'QuotaExceededError');
      });

      expect(submitRecord('snake', 50, 'higher')).toEqual({ previous: 30, isNew: true });
      expect(setItem).toHaveBeenCalledTimes(1);
      expect(readRecord('snake')).toBe(30);
    });
  });
});
