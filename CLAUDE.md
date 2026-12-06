# CLAUDE.md

此檔案為 Claude Code (claude.ai/code) 在此程式庫中工作時的指引。

## 開發指令

- **啟動開發伺服器**: `ng serve` (可於 http://localhost:4200 存取)
- **建置專案**: `ng build`
- **執行測試**: `ng test`
- **監看建置**: `ng build --watch --configuration development`
- **啟動 SSR**: `node dist/game/server/server.mjs`

## 專案架構

這是一個支援伺服器端渲染 (SSR) 的 Angular 22 應用程式，實作各種瀏覽器遊戲。專案使用：

- **前端**: Angular 與獨立元件、基於 signals 的狀態管理
- **樣式**: TailwindCSS v4 + 全站共用「木作遊戲櫃」設計系統（規格見 `docs/design-system.md`）
- **建置**: Angular CLI 搭配 esbuild
- **測試**: Jasmine + Karma

### 主要結構

- `src/app/app.ts` - 主應用程式元件
- `src/app/app.routes.ts` - 延遲載入路由設定
- `src/app/home/` - 首頁元件（遊戲卡片＋`game-thumb/` 縮圖、giscus 留言）
- `src/app/snake/` - 貪食蛇遊戲實作
- `src/app/pet-match/` - 寵物連連看（`pet-icon/` 為自繪寵物圖示）
- `src/app/minesweeper/` - 踩地雷遊戲
- `src/app/chinese-chess/` - 中國象棋遊戲 (搭載 XQWLight 專業引擎)
  - `strategies/xqwlight-strategy.ts` - XQWLight 專業引擎
  - `strategies/gemini-ai-strategy.ts` - Gemini AI 策略 (可選)
  - `utils/chinese-chess-config.ts` - XQWLight 原版評分表、難度設定
  - `chinese-chess-ai.service.ts` - AI 策略管理器
- `src/app/shared/` - 共享程式
  - `components/game-header/` - 遊戲標題列（首頁、規則、GitHub Star）
  - `components/modal/` - 木框紙底彈窗（Esc 關閉、焦點管理）
  - `components/icon/` - 共用 SVG 圖示（取代 emoji）
  - `directives/grid-nav.ts` - 棋盤方向鍵導覽（roving tabindex）
  - `utils/records.ts` - 最佳紀錄（localStorage `game-records`），`recordOnFinish()` 在一局結束時交出成績
  - `styles/_bevel.scss` - 斜面、凹槽、焦點框等 mixin
  - `styles/_board-fit.scss` - 棋盤格子大小（放得進視窗寬、高，不捲動）
  - `services/seo.service.ts` - SEO 標籤
- `src/server.ts` - Express SSR 伺服器設定

### 遊戲實作模式

遊戲以獨立的 Angular 元件實作，具備：

- 基於 Signal 的響應式狀態管理
- 觸控／滑鼠／鍵盤操作；棋盤類遊戲套用 `GridNav`，整個棋盤只佔一個 Tab 停留點
- 使用 `setInterval` 的遊戲循環，並在 `ngOnDestroy` 中清理
- 響應式設計與行動裝置專用控制
- 統一版面：`GameHeader` ＋ `.frame` 木框，框內依序為操作列、狀態列、固定高度的 `.message` 訊息列、`.well` 凹槽棋盤
- 控制項只有一種高度 `--control-h`（36px）：按鈕、分段選擇、計數器、訊息列、標題列都用它，不要另做尺寸變體；遊戲本體（棋盤、貪食蛇方向鍵）除外
- 遊戲區域不能有捲軸：格子大小用 `shared/styles/_board-fit.scss` 的 `board-fit($rows, $max, $extra-y)`，同時受視窗寬、高限制
- 共用全域 class（`src/styles.scss`）：`.btn`（`--primary`／`--secondary`）、`.segmented`、`.status`／`.counter`、`.message`（`--danger`／`--success`）
- 顏色只用 `@theme` token（ink、paper、sand、wood、cinnabar…），不要用 Tailwind 預設色（lime、cyan 等）或 emoji
- 勝負、提示都顯示在訊息列，不另開結束彈窗；訊息出現時棋盤不能移動

### 程式碼慣例

- 使用 Angular signals 進行狀態管理，而非傳統的 RxJS observables
- 元件使用 `protected` 可見性給範本可存取的成員
- 獨立元件與明確引入
- SCSS 樣式搭配 TailwindCSS 工具類別
- 遊戲實體的 TypeScript 介面 (Position, Direction 型別)

### 遊戲規則系統

#### GameHeader 遊戲規則功能

每個遊戲都透過 `GameHeader` 提供統一的遊戲規則查看功能：

**使用方式**：

```typescript
// 在遊戲元件中定義規則
protected readonly gameRules: GameRule = {
  title: '遊戲名稱規則',
  rules: [
    '規則說明 1',
    '規則說明 2',
    // ...
  ]
};
```

```html
<!-- 在範本中傳遞規則 -->
<app-game-header title="遊戲名稱" [gameRules]="gameRules"></app-game-header>
```

**功能特色**：

- 標題旁邊的問號圖示按鈕
- 點擊後彈出全螢幕規則說明彈窗
- 支援編號列表形式的規則展示
- 響應式設計，適配手機和桌面
- 可選功能：不傳入 gameRules 則不顯示按鈕

### 目前遊戲

- **貪食蛇 (Snake)**: 暫停/繼續、觸控控制、每吃 5 個加速、最高分
- **寵物連連看 (Pet Connect)**: 5 關、限時、重力補位、重排／提示次數、SVG 連線、最高分
- **踩地雷 (Minesweeper)**: 多難度（記住上次選擇）、計時、右鍵或 F 鍵插旗、點數字翻開周圍、各盤面最佳時間
- **中國象棋 (Chinese Chess)**: 雙人或對電腦（簡單／中等／困難、可執黑），悔棋、SVG 棋盤、上一步標示、中式記譜（黑方阿拉伯數字）棋譜彈窗
  - XQWLight 原版 Alpha-Beta 搜尋引擎
  - 3-7 層可調搜尋深度，8 秒思考時間限制
  - 專業移動驗證和 AI 策略系統
  - **詳細架構說明**: 參見 `src/app/chinese-chess/README.md`

## Token 優化指引

- 優先使用現有檔案，避免建立新檔案
- 使用 Grep 和 Glob 工具進行精確搜尋
- 避免讀取大型或不必要的檔案
- 簡潔回應，避免冗長解釋
- 使用 Task 工具處理複雜搜尋任務
- 完成任務後請主動詢問是否需要更新此檔案

## 程式碼品質檢查清單

### 程式碼品質

- 程式碼符合命名規範
- 沒有硬編碼的魔術數字或字串
- 函數長度合理（建議 < 50 行）
- 複雜邏輯有適當註解說明
- 沒有重複程式碼（DRY 原則）
- 變數和函數名稱語意清楚

## 文件維護指引

### 模組 README 維護

當對以下模組進行重大更新時，請同步更新對應的 README：

- `src/app/chinese-chess/` → 更新 `src/app/chinese-chess/README.md`
- `src/app/pet-match/` → 更新 `src/app/pet-match/README.md`
- `src/app/snake/` → 如有重大架構變更，考慮新增 README
- **新遊戲開發** → 建議為複雜遊戲創建專屬 README

### 需要更新 README 的情況

**核心架構變更**：

- 新增核心服務或重要類別
- 修改主要的遊戲邏輯流程
- 變更 API 介面或型別定義
- 架構重構或設計模式變更

**功能新增**：

- 新增重要的 UI/UX 功能
- 加入新的遊戲機制或規則
- 實作新的 AI 策略或演算法
- 加入效能優化或快取系統

**文件結構建議**：

- 簡單遊戲（如 Snake）：可不需要 README
- 中等複雜度（如 Pet Match）：建議有 README
- 複雜遊戲（如 Chinese Chess）：必須有詳細 README

### 主文件 (CLAUDE.md) 維護

- 完成新功能時請要求更新此檔案
- 變更架構或技術棧時需同步更新
- 新增遊戲或重要元件時請更新遊戲列表
- 新增共享元件時需更新架構說明
