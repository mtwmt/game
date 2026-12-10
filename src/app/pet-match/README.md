# 寵物連連看架構文件

## 專案結構

```
src/app/pet-match/
├── pet-match.interface.ts              # 型別定義
├── pet-match.service.ts                # 核心遊戲服務（狀態管理）
├── pet-match.ts                        # UI 元件
├── pet-match.html                      # 範本檔案
├── pet-match.scss                      # 棋盤與牌的樣式（共用元件樣式在 src/styles.scss）
├── pet-icon/
│   ├── pet-icon-data.ts                # 12 種寵物的 SVG 圖形資料、名稱
│   └── pet-icon.ts                     # <app-pet-icon> 寵物圖示元件
└── utils/
    ├── pet-match-config.ts             # 配置與常數（含動態棋盤計算）
    ├── pet-match-validation.ts         # 驗證邏輯
    ├── pet-match-logic.ts              # 遊戲邏輯工具（棋盤、重力）
    └── pet-match-pathfinding.ts        # 路徑搜尋演算法
```

## 架構設計模式

遵循與踩地雷相同的分層架構：

```
介面定義 → 配置 → 驗證 → 工具 → 服務 → 元件
```

### 分層職責

1. **Interface 層** - 型別定義和介面
2. **Config 層** - 遊戲配置和常數
3. **Validation 層** - 驗證邏輯（純函數）
4. **Utils 層** - 遊戲邏輯工具（純函數）
5. **Service 層** - 狀態管理和業務邏輯
6. **Component 層** - UI 控制和使用者互動

## 核心型別定義

### 基礎介面

```typescript
// 方塊
interface Tile {
  id: number;
  petType: number; // 0-11，對應12種寵物
  position: Position; // 棋盤座標
  selected: boolean; // 是否被選中
}

// 座標
interface Position {
  x: number; // 列座標
  y: number; // 行座標
}

// 路徑片段
interface PathSegment {
  start: Position;
  end: Position;
  direction: 'horizontal' | 'vertical';
}

// 遊戲狀態
interface GameState {
  board: (Tile | null)[][];
  width: number;
  height: number;
  petTypes: number;
  score: number;
  level: number;
  moves: number;
  remainingTiles: number;
  gameStatus: GameStatus;
  levelStatus: LevelStatus;
  gameTime: number;
  countdownTime: number;
  // 道具系統
  totalShufflesUsed: number;
  totalHintsUsed: number;
  maxShufflesPerGame: number;
  maxHintsPerGame: number;
  // 提示系統
  hintTiles: Tile[];
  showHint: boolean;
}
```

### 遊戲狀態枚舉

```typescript
enum GameStatus {
  WAITING = 'waiting',
  PLAYING = 'playing',
  TIME_UP = 'timeup',
  NO_MOVES = 'nomoves',
  COMPLETE = 'complete',
}

enum LevelStatus {
  PLAYING = 'playing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

type LevelType = 'classic' | 'down' | 'up' | 'left' | 'right';
```

## 核心系統架構

### 1. 配置系統 (pet-match-config.ts)

#### PC 版配置

```typescript
const GAME_CONFIG = {
  width: 7,
  height: 10,
  petTypes: 12,
  maxLevelTime: 300, // 5分鐘
};
```

#### 動態棋盤計算（手機版）

**特色**：自動根據螢幕尺寸計算最適合的棋盤配置

```typescript
calculateOptimalMobileBoard(screenWidth, screenHeight);
```

**關鍵特性**：

- ✅ 使用共用的 `calculateOptimalBoard()` 工具
- ✅ **確保總格子數為雙數**（配對遊戲需求）
- ✅ 自動調整寵物類型數量
- ✅ 針對連連看優化參數：
  - `cellSize: 42px`（牌 42px，已含 2px 縫，與 `pet-match.scss` 的 `--cell` 一致）
  - `paddingHorizontal: 38px`、`borderTotal: 6px`、`gapTotal: 0`
  - `paddingVertical: 234px`（標題列、操作列、狀態列、訊息列與木框）
  - `maxBoardWidth: 10`（手機版限制）
  - 例：390×664（iPhone 13）算出 8×10，320×568（iPhone SE）算出 6×7

**雙數保證邏輯**：

```typescript
if (totalCells % 2 !== 0) {
  // 優先減少高度
  if (board.height > minBoardSize) {
    board.height--;
  } else if (board.width > minBoardSize) {
    // 如果高度已最小，則減少寬度
    board.width--;
  }
}
```

#### 遊戲常數

```typescript
const GAME_CONSTANTS = {
  MATCH_SCORE: 10, // 每次配對得分
  MAX_SHUFFLES_PER_GAME: 5, // 重排次數
  MAX_HINTS_PER_GAME: 5, // 提示次數
  PATH_ANIMATION_TIME: 200, // 路徑動畫時間
  SELECTION_CLEAR_TIME: 300, // 選擇清除延遲
  MAX_LEVELS: 5, // 總關卡數
  MAX_TURNS: 2, // 最多2個轉彎
  TIMER_INTERVAL: 1000, // 計時器間隔
};
```

### 2. 驗證系統 (pet-match-validation.ts)

提供所有遊戲操作的驗證邏輯（純函數）：

#### 基礎驗證

- `isValidPosition()` - 檢查座標有效性
- `isValidGameConfig()` - 檢查配置有效性（含雙數檢查）
- `isValidLevel()` - 檢查關卡等級

#### 遊戲狀態檢查

- `canMakeMove()` - 可否進行操作
- `canClickTile()` - 可否點擊方塊
- `canMatch()` - 兩方塊可否配對
- `isLevelComplete()` - 關卡是否完成
- `isGameOver()` - 遊戲是否結束

#### 道具系統檢查

- `canUseShuffle()` - 可否使用重排
- `canUseHint()` - 可否使用提示

### 3. 路徑搜尋系統 (pet-match-pathfinding.ts)

**核心演算法**：最多 2 次轉彎的路徑搜尋

#### 尋路策略（優先順序）

1. **直線路徑**（0 轉彎）

   - 水平直線
   - 垂直直線

2. **L 型路徑**（1 轉彎）

   - 先垂直後水平
   - 先水平後垂直

3. **U 型和ㄈ型路徑**（2 轉彎）

   - 水平-垂直-水平（U 型）
   - 垂直-水平-垂直（ㄈ型）

4. **邊界路徑**
   - 利用棋盤外圍空間
   - 支援上/下/左/右邊界

**路徑驗證規則**：

- 路徑不能被其他方塊阻擋
- 棋盤內位置必須為空
- 棋盤外位置視為有效

### 4. 遊戲邏輯系統 (pet-match-logic.ts)

提供遊戲核心邏輯工具：

#### 棋盤操作

- `initializeBoard()` - 初始化棋盤（確保成對）
- `removeTiles()` - 移除配對方塊
- `getRemainingTileCount()` - 計算剩餘方塊
- `isGameComplete()` - 檢查遊戲完成

#### 重力系統

- `collapseBoardDown()` - 向下重力
- `collapseBoardUp()` - 向上重力
- `collapseBoardLeft()` - 向左重力
- `collapseBoardRight()` - 向右重力

#### 輔助功能

- `hasValidMoves()` - 檢查是否有可用移動
- `findValidPair()` - 尋找有效配對（提示用）
- `formatTime()` - 格式化時間顯示

### 5. 遊戲服務 (pet-match.service.ts)

**職責**：集中管理遊戲狀態和業務邏輯

#### 核心功能

```typescript
class PetMatchService {
  // 響應式狀態
  gameState = signal<GameState>({ ...initialGameState });

  // 設備配置
  setDeviceType(isMobile, screenWidth?, screenHeight?);

  // 遊戲控制
  initializeGame();
  resetGame();
  nextLevel();

  // 遊戲操作
  attemptMatch(tile1, tile2): MatchResult;
  shuffleTiles();
  useHint();

  // 計時管理
  private startLevelTimer();
  private finishLevelTimer(state); // 過關：用時與倒數都補到這一刻（暫停中算到暫停那一刻）再停表
  private stopAllTimers();    // 也清掉暫停狀態

  // 工具方法
  getRemainingShuffles(): number;
  getRemainingHints(): number;
  formatTime(seconds): string;
  cleanup();
}
```

#### 設備適配流程

1. 元件初始化時呼叫 `setDeviceType()`
2. Service 根據設備類型選擇配置：
   - 手機：使用 `calculateOptimalMobileBoard()`
   - PC：使用固定 `GAME_CONFIG`
3. 動態配置應用於所有遊戲操作

### 6. UI 元件 (pet-match.ts)

**職責**：UI 控制和使用者互動

#### 核心職責

- 從 service 獲取 gameState signal
- 使用 computed 派生 UI 所需屬性
- 處理使用者互動事件
- 管理動畫和視覺效果

#### 關鍵設計

- **只在瀏覽器產生盤面**：盤面是亂數且依螢幕大小決定。預先渲染（SSR／prerender）時不產生盤面，避免伺服器的桌機盤面在 hydration 後殘留在手機畫面上。
- **UI 狀態都是 signal**：選中的牌（`selectedIds`）、配對連線（`path`）、回饋文字（`feedback`）。棋盤畫面由 `cells()` 從 `gameState` 與選取狀態衍生。
- **訊息列取代彈窗**：`message()` 依遊戲狀態決定文字、顏色與按鈕（時間到／沒有可消的組合／過關／全部破關），固定高度，棋盤不會移動。

```typescript
class PetMatch {
  ngOnInit();                 // 設定 SEO；瀏覽器中才 setDeviceType() + initializeGame()，再 syncTimers()（在背景分頁開啟時先暫停）
  onTileClick(tile);          // 選取、取消選取、選滿兩張就配對
  shuffleTiles();
  useHint();
  nextLevel();
  resetGame();
  onMessageAction(action);    // 訊息列右側按鈕：下一關或再玩一次
}
```

## 遊戲流程

### 1. 初始化流程

```
元件初始化
→ 偵測設備類型（isMobile, width, height）
→ setDeviceType()
→ initializeGame()
  → getGameConfig() 根據設備取得配置
  → initializeBoard() 生成配對方塊
  → 啟動倒數計時器
```

### 2. 配對流程

```
玩家點擊方塊
→ onTileClick(tile)
→ PetMatchValidation.canClickTile() 驗證
→ 更新選中狀態
→ 如果選中2個方塊：
  → attemptMatch(tile1, tile2)
    → PetMatchValidation.canMatch() 驗證
    → PetMatchPathfinding.findPath() 尋找路徑
    → 如果找到路徑：
      → 顯示路徑動畫
      → PetMatchLogic.removeTiles() 移除方塊
      → 根據關卡類型應用重力
      → 更新分數和統計
      → 檢查關卡完成
```

### 3. 關卡進程

```
檢查關卡完成
→ PetMatchValidation.isLevelComplete()
→ 如果完成：
  → 用時與倒數補到這一刻，停止計時器（finishLevelTimer）
  → 如果 level >= 5：
    → 設置 COMPLETE 狀態
  → 否則：
    → 設置 COMPLETED 狀態
    → 等待玩家進入下一關
→ 否則檢查是否有可用移動：
  → PetMatchLogic.hasValidMoves()
  → 如果無移動且還有重排：
    → 自動重排
  → 如果無移動且無重排：
    → 設置 NO_MOVES 狀態
```

## 關卡系統

### 重力類型

| 關卡    | 重力類型      | 說明               |
| ------- | ------------- | ------------------ |
| 第 1 關 | CLASSIC       | 無重力，消除後留空 |
| 第 2 關 | GRAVITY_DOWN  | 方塊向下掉落       |
| 第 3 關 | GRAVITY_UP    | 方塊向上飄移       |
| 第 4 關 | GRAVITY_LEFT  | 方塊向左滑動       |
| 第 5 關 | GRAVITY_RIGHT | 方塊向右滑動       |

### 關卡配置

- **每關限時**：5 分鐘
- **總關卡數**：5 關
- **過關條件**：消除所有方塊
- **失敗條件**：時間到或無可用移動

## 道具系統

### 重排功能

- **次數**：整個遊戲共 5 次
- **作用**：重新洗牌所有方塊
- **觸發**：
  - 手動點擊重排按鈕
  - 自動觸發（無可用移動時）

### 提示功能

- **次數**：整個遊戲共 5 次
- **作用**：顯示一組可配對的方塊
- **顯示**：兩張牌加朱砂色虛線內框，閃兩次（尊重「減少動態效果」設定）
- **持續**：框留到那一對消掉為止。點其中一張、點別張牌、消掉別的對子，框都還在；補位後框跟著牌走（框認牌的 `id`，不認格子位置）
- **收掉的時機**：那一對消掉、其中一張跟別張配掉、補位後連不起來、重排（含自動重排）、換關、新遊戲、時間到。收掉本身不扣次數；之後再按提示是新的一對，扣一次。消牌後的判斷在 `dropDeadHint()`
- **框還在時再按提示**：同一對重閃一次、不扣次數，訊息列顯示「提示：虛線框那一對，不扣次數」。重閃靠切換 `.tile--hint-again`（作用在虛線框的 `::after`，換 `animation-name` 才會重新播放）
- 次數用完時按鈕停用（框還在也一樣）

## 計分系統

### 基礎分數

- **成功配對**：每對 10 分

### 統計項目

- 關卡、分數、剩餘時間（狀態列三個計數器）
- 過關時在訊息列顯示用時：算到過關那一刻，不等每秒一次的計時器；倒數也補到同一刻，用時加倒數剛好是關卡時間；系統時鐘往回調時不會是負的（`getElapsedTime()` 下限 0）

## UI/UX 設計

全站共用「木作遊戲櫃」設計系統，規格見 `docs/design-system.md` 3.3 節。

### 版面

```
┌ 木框 ───────────────────────────────┐
│ [新遊戲] [重排 5] [提示 5]           │  操作列：按鈕顯示剩餘次數，用完停用
│ 關卡 [1]     分數 [0340]  時間 [04:21]│  狀態列：琥珀色計數器，時間為倒數
│ ═══════════════════════░░░░░░        │  時間條（桌機）；手機改在時間計數器下緣
│ 消掉一對 +10                 [下一關] │  訊息列：固定高度
│ ╔ 凹槽 ════════════════════════════╗ │
│ ║ 砂色凸起的牌，牌間 2px 縫         ║ │
│ ╚══════════════════════════════════╝ │
└──────────────────────────────────────┘
```

- **牌的大小**：桌機 44px、手機（≤768px）42px，由 `.layout` 上的 `--cell` 控制
- **剩 30 秒以下**：時間條與時間計數器改成朱砂色

### 牌的狀態

| 狀態 | 樣式 |
| ---- | ---- |
| 一般 | 砂色凸起，自繪寵物 SVG 佔牌面 70% |
| 選中 | 凹下、紙色表面、2px 墨色內框 |
| 提示 | 2px 朱砂虛線內框，閃兩次後留著 |
| 提示＋選中／鍵盤焦點 | 朱砂虛線內框照舊，墨色框移到最外圈（虛線框畫在 `::after`，`outline` 留給選中與焦點） |
| 消除 | 空格，露出凹槽底色 |

### 連線

- 以 SVG 折線疊在棋盤上，座標以「格」為單位（格子中心 = 座標 + 0.5）
- 繞到棋盤外的路段畫在棋盤邊緣外 0.2 格，貼著凹槽邊框
- 3px 朱砂色、圓角接頭，顯示 `PATH_ANIMATION_TIME` 毫秒

### 鍵盤

- 棋盤套用共用的 `GridNav` directive：整個棋盤只佔一個 Tab 停留點，方向鍵移動、Home／End 跳到列頭尾，自動跳過已消掉的空格
- Enter／空白鍵選牌

## 效能優化

### Signal 架構

- 使用 Angular Signals 實現響應式
- Computed 自動計算衍生狀態
- 最小化重新渲染

### 記憶體管理

- `ngOnDestroy` 清除所有計時器
- 整場結束（時間到、沒得消、全破）時以 `recordOnFinish()` 交出總分，訊息列顯示「新紀錄！」或「最高 N」
- 切到別的分頁時（`visibilitychange`）或打開遊戲規則時（`GameHeader` 的 `rulesOpenChange`）暫停倒數；兩者都結束後，把離開的時間補回關卡開始時間再繼續（`pauseTimers()`／`resumeTimers()`）
- 適當的事件監聽器管理
- 避免記憶體洩漏

### 演算法優化

- 早期終止：找到路徑立即返回
- 邊界檢查：避免無效探索
- 純函數設計：易於最佳化

### SSR 支援

- 使用 `isPlatformBrowser` 檢查
- 盤面與計時器僅在瀏覽器環境產生、啟動
- 正確處理 window 物件

## 測試建議

### 單元測試重點

1. **Validation 層**

   - 所有驗證函數的邊界條件
   - 雙數檢查邏輯

2. **Pathfinding 層**

   - 各種路徑類型
   - 邊界情況

3. **Logic 層**

   - 棋盤初始化（確保成對）
   - 重力系統正確性

4. **Service 層**
   - 狀態轉換邏輯
   - 計時器管理

### E2E 測試場景

1. 完整遊戲流程
2. 道具功能測試
3. 關卡進程測試
4. 響應式布局測試

## 擴展性設計

### 新增寵物類型

修改 `pet-match-config.ts`：

```typescript
export const PET_EMOJIS = [..., '🦁', '🐯'];
export const PET_COLORS = [..., 'from-...'];
```

### 新增關卡模式

1. 在 `LevelType` 新增類型
2. 在 `getLevelType()` 新增對應邏輯
3. 在 `PetMatchLogic` 實作重力邏輯

### 新增道具功能

1. 在 `GameState` 新增狀態
2. 在 `GAME_CONSTANTS` 新增配置
3. 在 Service 實作邏輯
4. 在 Validation 新增驗證

## 程式碼品質原則

### 關注點分離

- **Interface**：型別定義
- **Config**：配置和常數
- **Validation**：驗證邏輯（純函數）
- **Utils**：工具函數（純函數）
- **Service**：狀態管理
- **Component**：UI 控制

### 可測試性

- 純函數易於測試
- 服務層與 UI 分離
- 狀態變更可預測

### 可維護性

- 清晰的檔案結構
- 完整的型別定義
- 詳細的註解說明

### 可擴展性

- 模組化設計
- 配置驅動
- 開放封閉原則
