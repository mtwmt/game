import { setupZoneTestEnv } from 'jest-preset-angular/setup-env/zone';

// 專案用 Zone 變更偵測（app.config.ts 的 provideZoneChangeDetection），測試環境也用 zone 版
setupZoneTestEnv();
