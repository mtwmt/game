# CLAUDE.md

此檔案為 Claude Code (claude.ai/code) 在此程式庫中工作時的指引。

## 開發指令

- **啟動開發伺服器**: `ng serve` (可於 http://localhost:4200 存取)
- **建置專案**: `ng build`
- **執行測試**: `npm test`（Jest；`npm run test:watch` 監看、`npm run test:coverage` 覆蓋率；`ng test` 已不能用）
- **監看建置**: `ng build --watch --configuration development`
- **啟動 SSR**: `node dist/game/server/server.mjs`

## 專案架構

這是一個支援伺服器端渲染 (SSR) 的 Angular 22 應用程式，實作各種瀏覽器遊戲。專案使用：

- **前端**: Angular 與獨立元件、基於 signals 的狀態管理
- **樣式**: TailwindCSS v4 + 全站共用「木作遊戲櫃」設計系統（規格見 `docs/design-system.md`）
- **建置**: Angular CLI 搭配 esbuild
- **測試**: Jest + jest-preset-angular（jsdom；設定在 `jest.config.js`、`setup-jest.ts`；jsdom 沒有 `ResizeObserver`、`matchMedia`，需要時在測試裡自帶替身）

### 主要結構

- `src/app/app.ts` - 主應用程式元件
- `src/app/app.routes.ts` - 延遲載入路由設定
- `src/app/home/` - 首頁元件（遊戲卡片＋`game-thumb/` 縮圖，卡片右側常駐 `play` 圖示表示可進入；giscus 留言）
- `src/app/snake/` - 貪食蛇遊戲實作
- `src/app/pet-match/` - 寵物連連看（`pet-icon/` 為自繪寵物圖示）
- `src/app/minesweeper/` - 踩地雷遊戲
- `src/app/chinese-chess/` - 中國象棋遊戲 (搭載 XQWLight 專業引擎)
  - `strategies/xqwlight-strategy.ts` - XQWLight 專業引擎
  - `strategies/gemini-ai-strategy.ts` - Gemini AI 策略 (可選)
  - `utils/chinese-chess-config.ts` - XQWLight 原版評分表、難度設定
  - `chinese-chess-ai.service.ts` - AI 策略管理器
  - `utils/chinese-chess-notation.ts` - 中式記譜（紅方中文數字、黑方阿拉伯數字；同一路多顆同兵種用前／後，三顆用前／中／後）
  - `endgame/` - 殘局模式：`basic-mate-puzzles.ts` 少子殺局（本站自編）、`endgame-puzzles.ts` 殺局題庫（由 `scripts/endgame/convert-puzzles.py` 轉檔產生、動態 import；題目 CCPD（CC BY 4.0）、答案樹 xiangqi-coach（MIT），出處見該資料夾 README）、`tactic-puzzles.ts` 得子題庫（CCPD 局面、答案由本站計算，動態 import；出題用的 `tactic-solver.ts`、`tactic-mine.ts`、`ccpd-parser.ts` 畫面不引用、不進建置產物）、`endgame-utils.ts`（種類、FEN、ICCS、解法樹、主題篩選、進度）、`puzzle-list/`（題目清單彈窗獨立元件）
  - 測試：`chinese-chess.service.spec.ts`、`chinese-chess.spec.ts`、`utils/chinese-chess-notation.spec.ts`、`endgame/endgame-utils.spec.ts`、`endgame/endgame-puzzles.spec.ts`（在 `npm test` 裡重播 75 題全部 4232 條解法）、`endgame/tactic-puzzles.spec.ts`（得子：重新解每一題、答案樹一字不差）、`endgame/ccpd-parser.spec.ts`（CCPD 棋譜解析 75/75）、`endgame/basic-mate-puzzles.spec.ts`（少子殺局；解題器 `endgame/mate-solver.ts`、出題腳本 `scripts/endgame/solve-basic-mates.mjs`、找局面的 `find-basic-mates.mjs`）
- `src/app/shared/` - 共享程式
  - `components/game-header/` - 標題列（規則、贊助、首頁；GitHub Star 只在首頁：首頁傳 `[showHome]="false" [showStar]="true"`，是自己的木鈕連到 repo、不顯示星數，離贊助鈕 16px；贊助鈕每頁都有，木底蜂蜜斜面，窄的時候依標題列寬度用 `@container` 依序縮：首頁鈕只留圖示 →「請我喝杯咖啡」改「贊助」、Star 只留圖示 → 只留杯子）
  - `components/modal/` - 木框紙底彈窗（Esc 關閉、焦點管理、選用 `returnFocus` 指定關閉後焦點目標）
  - `components/icon/` - 共用 SVG 圖示（取代 emoji）
  - `components/sponsor/` - 隨喜贊助：`sponsor-link.ts` 的 `SPONSOR_LINK` 是唯一一份網址、連結屬性與看得到的字（「請我喝杯咖啡」「贊助」；`aria-label` 以看得到的字開頭）；`<app-sponsor />` 是首頁的大贊助卡（遊戲列表與留言之間）；每頁標題列另有 `GameHeader` 的贊助鈕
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
- 遊戲頁整頁不捲動：木框下面不放任何東西（贊助在標題列），頁尾只在首頁顯示（`app.scss` 的 `.shell:has(.frame)` 在遊戲頁隱藏頁尾）
- 控制項只有一種高度 `--control-h`（36px）：按鈕、分段選擇、計數器、訊息列、標題列都用它，不要另做尺寸變體；遊戲本體（棋盤、貪食蛇方向鍵）除外
- 遊戲只做直版，不另做橫版版面（手機橫放沿用同一套版面，`board-fit` 自動縮小格子）
- 遊戲區域不能有捲軸：格子大小用 `shared/styles/_board-fit.scss` 的 `board-fit($rows, $max, $extra-y)`，同時受視窗寬、高限制
- 共用全域 class（`src/styles.scss`）：`.btn`（`--primary`／`--secondary`；停用用 `disabled`，有焦點又要暫時停用時用 `aria-disabled="true"`，兩者共用同一套停用外觀，點擊由元件自己擋）、`.segmented`、`.status`／`.counter`、`.message`（`--danger`／`--success`）
- 顏色只用 `@theme` token（ink、paper、sand、wood、cinnabar…），不要用 Tailwind 預設色（lime、cyan 等）或 emoji
- 勝負、提示都顯示在訊息列，不另開結束彈窗；訊息出現時棋盤不能移動

### 程式碼慣例

- 使用 Angular signals 進行狀態管理，而非傳統的 RxJS observables
- 元件使用 `protected` 可見性給範本可存取的成員
- 獨立元件與明確引入
- SCSS 樣式搭配 TailwindCSS 工具類別
- 遊戲實體的 TypeScript 介面 (Position, Direction 型別)
- 測試檔放在被測檔案旁邊（`*.spec.ts`）；元件測試從 DOM 與鍵盤事件驅動，計時器用 `fakeAsync`／`tick`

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
<!-- 在範本中傳遞規則；有計時或會自己動的遊戲，接 rulesOpenChange 在看規則時暫停 -->
<app-game-header
  title="遊戲名稱"
  [gameRules]="gameRules"
  (rulesOpenChange)="onRulesOpenChange($event)"
></app-game-header>
```

`rulesOpenChange: boolean`：規則彈窗打開時送 `true`、關閉時送 `false`（關閉鈕、Esc、點遮罩都算），狀態有變才送。遊戲的處理比照「切到別的分頁」：分頁隱藏或規則開著就暫停；連連看、踩地雷在兩者都沒有時自動恢復，貪食蛇只暫停、由玩家按繼續。規則開著時，掛在 `window`／`document` 上的遊戲鍵盤操作要先略過，空白鍵才會按到彈窗的關閉鈕。

**功能特色**：

- 標題旁邊的問號圖示按鈕
- 點擊後彈出全螢幕規則說明彈窗
- 支援編號列表形式的規則展示
- 響應式設計，適配手機和桌面
- 可選功能：不傳入 gameRules 則不顯示按鈕

### 目前遊戲

- **貪食蛇 (Snake)**: 暫停/繼續、觸控控制、每吃 5 個加速、最高分；切到別的分頁或看規則時自動暫停，回來由玩家按繼續
- **寵物連連看 (Pet Connect)**: 5 關、限時、重力補位、重排／提示次數、SVG 連線、最高分；切到別的分頁或看規則時倒數暫停，回來自動繼續；提示框留到那一對消掉為止（認牌不認格子，補位後跟著走；連不起來、重排、換關、新遊戲、時間到才收），框亮著時再按提示不扣次數
- **踩地雷 (Minesweeper)**: 多難度（記住上次選擇）、計時、右鍵或 F 鍵插旗、點數字翻開周圍、各盤面最佳時間；手機專家盤面依螢幕計算、至少 11×12／23 雷；過關後第二顆鈕是「挑戰中級／專家」「回到初級」；切到別的分頁或看規則時計時暫停，回來自動繼續
- **中國象棋 (Chinese Chess)**: 雙人、對電腦（訊息列的「難度」鈕隨時可換簡單／中等／困難、開局可改執黑）或殘局，悔棋（分出勝負後停用）、訊息列文字寫出輪到誰、殘局提示只標答案落點、SVG 棋盤、上一步標示、中式記譜（黑方阿拉伯數字；同一路多顆用前／中／後）棋譜彈窗；沒有計時，看規則不用暫停
  - 殘局：三種題——「殺局」75 題（一步殺 10、兩步殺 23、三步殺 42）與「少子殺局」18 題（本站自編，`basic-mate-puzzles.ts`），限定步數內將死或困斃對方，第三種「得子」（`tactic-puzzles.ts`，CCPD 局面、答案由本站計算；過關＝走完解法最後一步、對方在解法裡沒有應著，途中將死也算；分組標題「一步得子」…，訊息列「得子：先走方，N 步內贏得子力」（不放兵種組合），過關訊息帶 `gain`：「過關！得車」；少子殺局過關帶殺法名稱 `pattern`（沒有就取 `source`「本站自編・」後面的字）：「過關！馬後炮」；殺局過關分「過關！將死」「過關！困斃」）；對方照題庫解法應著，走錯退回，有提示、選題清單（操作列「選題」鈕帶 `grid` 格子圖示、操作列寬度 ≥ 320px 時顯示「選題」字樣（320px 窄螢幕只留圖示與題號），從雙人／電腦切進殘局時自動打開清單並捲到目前題，關閉後焦點回選題鈕；清單頂端切種類、下面是篩選（殺局、少子殺局：全部／車馬／馬炮／車炮／其他主題；得子：全部／得車／得馬／得炮，依題目的 `gain`）；切種類、切篩選只是瀏覽，點了題目才生效；篩選僅記在記憶體、不寫入 localStorage，上一題／下一題與題號跟隨種類與篩選範圍）與訊息列「種類・主題」顯示，進度存 localStorage `chess-endgame`（三種共用過關紀錄、各自記住目前題，相容舊資料）
    - 進出殘局會保存原本的對局，回到雙人／電腦時擺回去
    - 題庫載入失敗時訊息列顯示錯誤，可以按「重試」；重試仍失敗改成「還是載入不了，請重新整理頁面。」＋「重新整理」（玩家按了才重新整理，不會自動重新整理）；重試中是同一顆按鈕標成 `aria-disabled`，焦點留在上面
    - 離線時的失敗不累計，顯示「目前離線，連上網路後再按重試。」＋「重試」，不給重新整理；顯示「重新整理」之後才斷線的，按下去也改回離線訊息與「重試」
    - 題庫載入方式（`ENDGAME_PUZZLE_LOADER`，預設動態 import）、重新整理（`PAGE_RELOAD`）、有沒有網路（`IS_ONLINE`，預設讀 `navigator.onLine`）都用注入 token，測試用 providers 換掉
    - 授權：題目 CCPD（CC BY 4.0）、答案樹 xiangqi-coach（MIT）；授權全文在 `public/licenses/endgame-puzzles.txt`，題目清單的「MIT 授權」連到它；轉檔腳本 `scripts/endgame/convert-puzzles.py`
    - 75 題 4232 條解法的重播測試在 `npm test` 裡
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
