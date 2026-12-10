import { isDevMode } from '@angular/core';

/**
 * 除錯訊息（電腦思考過程、策略切換、難度設定）：只在開發模式（ng serve、測試）印到 console，正式建置不印。
 * 真的錯誤照舊用 console.error／console.warn
 */
export function debugLog(...args: unknown[]): void {
  if (isDevMode()) console.log(...args);
}
