import { Signal, computed, effect, signal, untracked } from '@angular/core';

/** 所有遊戲的最佳紀錄存在同一個 localStorage 項目，key 由各遊戲自訂 */
const STORAGE_KEY = 'game-records';

/** higher：分數越高越好；lower：時間越短越好 */
export type RecordOrder = 'higher' | 'lower';

export interface RecordResult {
  /** 這一局之前的最佳紀錄；沒有紀錄時為 null */
  previous: number | null;
  /** 這一局是否刷新紀錄 */
  isNew: boolean;
}

function readAll(): Record<string, number> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    // 預先渲染時沒有 localStorage，無痕模式可能無法讀寫
    return {};
  }
}

/** 讀取某個遊戲的最佳紀錄 */
export function readRecord(key: string): number | null {
  const value = readAll()[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/**
 * 交出一局的成績：比之前好就存起來
 * 第一局一定算新紀錄
 */
export function submitRecord(key: string, value: number, order: RecordOrder): RecordResult {
  const previous = readRecord(key);
  const isNew = previous === null || (order === 'higher' ? value > previous : value < previous);
  if (isNew) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readAll(), [key]: value }));
    } catch {
      // 存不了就只在這一局顯示
    }
  }
  return { previous, isNew };
}

/**
 * 一局結束時交出成績，回傳這一局的紀錄比較；遊戲還沒結束時為 null
 * 需在元件建構時（injection context）呼叫
 *
 * @param finished 這一局是否已結束
 * @param key 紀錄名稱
 * @param value 這一局的成績
 * @param order 分數越高越好或時間越短越好
 */
export function recordOnFinish(
  finished: () => boolean,
  key: () => string,
  value: () => number,
  order: RecordOrder
): Signal<RecordResult | null> {
  const result = signal<RecordResult | null>(null);
  // 包成 computed：只有「結束與否」改變時才觸發，結束後狀態再更新也不會重複交成績
  const isFinished = computed(finished);
  effect(() => {
    const done = isFinished();
    untracked(() => {
      if (!done) return result.set(null);
      const score = value();
      // 分數制遊戲 0 分不算紀錄，只顯示之前的最高分
      result.set(order === 'higher' && score <= 0 ? { previous: readRecord(key()), isNew: false } : submitRecord(key(), score, order));
    });
  });
  return result.asReadonly();
}
