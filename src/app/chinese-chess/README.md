# Chinese Chess Game (中國象棋遊戲)

## 專案結構

```
src/app/chinese-chess/
├── chinese-chess.ts                    # 主元件 (UI 控制器)
├── chinese-chess.html                  # 元件範本
├── chinese-chess.scss                  # 元件樣式
├── chinese-chess.service.ts            # 遊戲邏輯核心服務
├── chinese-chess-ai.service.ts         # AI 服務統一介面
├── chinese-chess-piece.interface.ts    # 型別定義和介面
├── board-cache.interface.ts            # 棋盤快取介面和工具
├── utils/                              # 工具類和公用函數
│   ├── chinese-chess-validation.ts    # 象棋規則驗證模組
│   ├── chinese-chess-config.ts        # XQWLight 配置和常數
│   ├── chinese-chess-piece-moves.ts   # 棋子走法管理類
│   ├── chinese-chess-openings.ts      # 開局定式和戰略
│   └── lru-cache.ts                   # LRU 快取實現
└── strategies/                         # AI 策略模組
    ├── base-strategy.ts               # 策略基類
    ├── strategy-service.ts            # 策略管理服務
    ├── xqwlight-strategy.ts           # XQWLight 專業引擎
    ├── chessdb-strategy.ts            # ChessDB 雲庫
    └── gemini-ai-strategy.ts          # Gemini AI 策略（可選，目前沒有設定 API Key 的介面）
```

## 架構設計模式

遵循統一的分層架構：

```
介面定義 → 配置 → 驗證 → 工具 → 策略 → 服務 → 元件
```

### 分層職責

1. **Interface 層** - 型別定義和介面
2. **Config 層** - 遊戲配置、XQWLight 常數、開局定式
3. **Validation 層** - 象棋規則驗證（純函數）
4. **Utils 層** - 棋子走法、棋盤快取（純函數）
5. **Strategy 層** - AI 策略實作（XQWLight、Gemini AI）
6. **Service 層** - 狀態管理和業務邏輯
7. **Component 層** - UI 控制和使用者互動

## 核心型別定義

### 基礎介面

```typescript
// 位置
interface Position {
  x: number; // 0-8 (列座標)
  y: number; // 0-9 (行座標)
}

// 棋子
interface ChessPiece {
  id: string;
  type: PieceType;
  color: PlayerColor;
  position: Position;
  isSelected: boolean;
  hasMoved: boolean;
}

// 遊戲狀態
interface GameState {
  board: (ChessPiece | null)[][]; // 9x10 棋盤陣列
  currentPlayer: PlayerColor; // 當前輪到的玩家
  selectedPiece: ChessPiece | null; // 目前選中的棋子
  validMoves: Position[]; // 選中棋子的有效移動位置
  status: GameResult; // 遊戲狀態（將軍／將死／困斃）
  moveHistory: string[]; // 移動歷史記錄（棋譜）
  isVsAI: boolean; // 是否為人機對戰模式
  aiState: AIState; // AI 思考狀態
  hasApiKey: boolean; // 是否有 Gemini API Key
}
```

### 遊戲狀態枚舉

```typescript
enum PieceType {
  KING, // 將/帥
  ADVISOR, // 士/仕
  ELEPHANT, // 象/相
  HORSE, // 馬
  ROOK, // 車/俥
  CANNON, // 炮/砲
  SOLDIER, // 兵/卒
}

enum PlayerColor {
  RED, // 紅方
  BLACK, // 黑方
}

enum GameResult {
  NONE = 'none',
  CHECK = 'check', // 將軍
  CHECKMATE = 'checkmate', // 將死
  STALEMATE = 'stalemate', // 困斃：無棋可走，判負
  FACE_TO_FACE = 'face', // 王見王
}

enum AIState {
  IDLE = 'idle',
  THINKING = 'thinking',
}

enum AIDifficulty {
  EASY = 'easy', // 簡單（3層搜尋）
  MEDIUM = 'medium', // 中等（5層搜尋）
  HARD = 'hard', // 困難（7層搜尋）
}
```

## 核心系統架構

### 1. 配置系統 (utils/chinese-chess-config.ts)

#### XQWLight 棋子價值表

```typescript
export const PIECE_VALUES = {
  [PieceType.KING]: 10000, // 將/帥價值最高
  [PieceType.ROOK]: 600, // 車
  [PieceType.CANNON]: 300, // 炮
  [PieceType.HORSE]: 300, // 馬
  [PieceType.ADVISOR]: 20, // 士
  [PieceType.ELEPHANT]: 20, // 象
  [PieceType.SOLDIER]: 100, // 兵
};
```

#### 位置評估表（Position Square Tables）

每種棋子都有 90 個位置的評估分數，用於評估棋子在不同位置的價值。

```typescript
export const POSITION_VALUES = {
  [PieceType.KING]: [
    /* 90個位置分數 */
  ],
  [PieceType.ADVISOR]: [
    /* 90個位置分數 */
  ],
  // ... 其他棋子
};
```

#### AI 難度配置

```typescript
export const AI_CONFIG = {
  [AIDifficulty.EASY]: { depth: 3, timeLimit: 8000 },
  [AIDifficulty.MEDIUM]: { depth: 5, timeLimit: 8000 },
  [AIDifficulty.HARD]: { depth: 7, timeLimit: 8000 },
};
```

### 2. 驗證系統 (utils/chinese-chess-validation.ts)

提供所有象棋規則的驗證邏輯（純函數）：

#### 基礎驗證

- `isValidPosition()` - 檢查座標有效性
- `isWithinPalace()` - 檢查是否在九宮格內
- `canCrossRiver()` - 檢查是否可過河

#### 移動驗證

- `isValidKingMove()` - 將/帥移動規則
- `isValidAdvisorMove()` - 士/仕移動規則
- `isValidElephantMove()` - 象/相移動規則
- `isValidHorseMove()` - 馬移動規則（含蹩馬腳）
- `isValidRookMove()` - 車移動規則
- `isValidCannonMove()` - 炮移動規則
- `isValidSoldierMove()` - 兵/卒移動規則

#### 特殊規則檢查

- `isKingsFacingEachOther()` - 王見王檢測
- `isInCheck()` - 將軍檢測
- `isCheckmate()` - 將死檢測
- `isStalemate()` - 困斃檢測（無棋可走，判負）
- `leavesOwnKingSafe()` - 走完自己的將帥是否安全（不被將軍、不照面）；玩家可走位置與電腦選步都用它過濾
- `hasLegalMove()` - 是否還有合法的棋可走

### 3. 棋子走法系統 (utils/chinese-chess-piece-moves.ts)

**核心類別**：`PieceMovesManager`

#### 主要方法

- `getValidMoves(piece, board)` - 獲取棋子所有合法移動
- `getKingMoves()` - 將/帥可走位置
- `getAdvisorMoves()` - 士/仕可走位置
- `getElephantMoves()` - 象/相可走位置
- `getHorseMoves()` - 馬可走位置（L 型走法）
- `getRookMoves()` - 車可走位置（直線）
- `getCannonMoves()` - 炮可走位置（隔子吃子）
- `getSoldierMoves()` - 兵/卒可走位置

**設計特色**：

- 所有方法都是靜態純函數
- 自動過濾會導致自己被將軍的移動
- 支援蹩馬腳、象眼等特殊規則

### 4. 開局系統 (utils/chinese-chess-openings.ts)

**核心功能**：開局定式庫，提升開局階段的 AI 表現

#### 開局類型

```typescript
export const OPENING_MOVES = {
  // 中炮過河車
  CENTER_CANNON_RIVER_ROOK: [
    'h2e2', // 炮二平五
    'b9c7', // 馬８進７
    'h0g2', // 馬二進三
    // ...
  ],

  // 屏風馬
  SCREEN_HORSES: [
    'h2e2', // 炮二平五
    'h9g7', // 馬８進７
    'b0c2', // 馬二進三
    // ...
  ],

  // ... 更多開局定式
};
```

### 5. XQWLight AI 引擎 (strategies/xqwlight-strategy.ts)

**核心演算法**：Alpha-Beta 搜尋 + 位置評估

#### 主要方法

```typescript
class XQWLightStrategy {
  // AI 決策入口
  makeMove(gameState: GameState, difficulty: AIDifficulty): Move;

  // Alpha-Beta 搜尋
  private alphaBeta(
    board: Board,
    depth: number,
    alpha: number,
    beta: number,
    maximizing: boolean,
    startTime: number
  ): number;

  // 棋盤評估
  private evaluateBoard(board: Board, color: PlayerColor): number;

  // 位置評估
  private evaluatePiecePosition(piece: ChessPiece): number;

  // 移動排序（提升剪枝效率）
  private orderMoves(moves: Move[]): Move[];
}
```

**演算法特色**：

- **Alpha-Beta 剪枝** - 減少不必要的搜尋
- **迭代加深** - 在時間限制內盡可能搜尋更深
- **位置評估** - 使用 XQWLight 原版評分表
- **移動排序** - 優先搜尋吃子和將軍移動
- **時間控制** - 8 秒思考時間限制

### 6. 遊戲服務 (chinese-chess.service.ts)

**職責**：集中管理遊戲狀態和業務邏輯

#### 核心功能

```typescript
class ChineseChessService {
  hasApiKey = signal(false);                 // Gemini API Key 狀態

  // 棋局
  initializeBoard(): (ChessPiece | null)[][];
  initializeGameState(): GameState;
  makeMove(gameState, from, to): MoveResult; // 走子並回傳將軍、勝負狀態
  simulateMove(gameState, move): GameState;

  // 規則判斷
  getPossibleMoves(piece, board): Position[];
  isInCheck(board, color): boolean;
  isCheckmate(board, color): boolean;
  isStalemate(board, color): boolean;
  isPerpetualCheck(moveHistory): boolean;
  wouldKingsFaceEachOther(board): boolean;
  isMoveLegal(move, gameState): boolean;

  // 工具
  getPieceSymbol(piece): string;            // 帥／將、仕／士……
  convertToFEN(gameState): string;
  updateApiKeyStatus(): void;
}
```

### 7. AI 服務 (chinese-chess-ai.service.ts)

**職責**：協調不同 AI 策略

#### 核心功能

```typescript
class ChineseChessAiService {
  // AI 移動
  makeAIMove(gameState: GameState): Observable<MoveResult>;

  // 策略選擇
  private selectStrategy(): AIStrategy;

  // 錯誤處理
  private handleAIError(): MoveResult;
}
```

**支援的 AI 策略**：

1. **XQWLight** - 預設專業引擎
2. **Gemini AI** - 可選的 LLM 策略（需 API Key）

### 8. UI 元件 (chinese-chess.ts)

**職責**：UI 控制和使用者互動

#### 核心職責

- 從 service 獲取 gameState signal
- 使用 computed 派生 UI 所需屬性
- 處理使用者互動事件
- 管理棋譜顯示

#### 關鍵設計

- **畫面資料由 computed 衍生**：`points()` 產生 90 個交叉點（棋子、選中、可走、可吃、上一步），`message()` 決定訊息列文字與顏色，`historyRows()` 把棋譜排成每回合一列。
- **上一步**：元件另外記錄 `lastMove`（起點、終點），用來畫四個小角框。
- **記譜**：`generateMoveNotation()` 產生中式記譜「棋子＋路數＋動作」。車、炮、兵、將直走時「進／退」後面寫步數；馬、象、士斜走，寫落點的路數（例如「馬二進三」）。紅方用中文數字、黑方用阿拉伯數字（例如「炮二平五」「砲8平5」）。
- **悔棋**：每一步走之前用 `saveSnapshot()` 深拷貝棋盤存成快照（service 會直接改棋盤物件）。`undoMove()` 雙人退一步；對電腦退到玩家上一步之前，電腦還在思考就一併作廢，並呼叫 `clearCaches()`。
- **執黑**：`playerColor` 決定玩家執哪一方，`aiColor` 是另一方；執黑時電腦執紅先走，`points()` 倒序輸出讓棋盤轉 180 度、黑方在下。只有玩家還沒走第一步時，訊息列會出現「改執黑／改執紅」。

```typescript
class ChineseChess {
  ngOnInit();                       // 設定 SEO、初始化棋局與 AI
  onSquareClick(x, y);              // 選子、換子、走子
  selectMode(mode: Opponent);       // 雙人／簡單／中等／困難
  resetGame();                      // 重新開始，保留目前的對手設定
  openMoveHistoryModal();           // 棋譜彈窗
}
```

## 遊戲流程

### 1. 初始化流程

```
元件初始化
→ initializeGameState()
  → 創建 9x10 空白棋盤
  → 放置 32 個棋子（紅黑各 16 個）
  → 設置遊戲狀態為 NONE
  → 紅方先行
```

### 2. 玩家移動流程

```
玩家點擊棋盤
→ onSquareClick(position)
→ 如果已選中棋子：
  → makeMove(from, to)
    → ChessValidation.isValidMove() 驗證移動
    → 執行移動
    → checkGameStatus() 檢查將軍/將死
    → updateMoveHistory() 更新棋譜
    → switchPlayer() 切換玩家
    → 如果人機模式且輪到 AI：
      → triggerAIMove()
→ 如果未選中棋子：
  → selectPiece(position)
    → PieceMovesManager.getValidMoves() 計算合法移動
    → 高亮顯示可走位置
```

### 3. AI 移動流程

```
triggerAIMove()
→ ChineseChessAiService.makeAIMove(gameState)
→ StrategyService.executeAIMove()
  → 檢查開局庫（前 10 步）
  → 如果是開局階段：
    → 使用開局定式
  → 否則：
    → XQWLightStrategy.makeMove()
      → alphaBeta() 搜尋最佳移動
      → evaluateBoard() 評估局面
  → 驗證移動合法性
  → 執行移動
  → 更新棋譜
```

重新開始、切換對手、離開頁面時會呼叫 `cancelPendingAI()` 作廢還沒算完的那一步：XQWLight 以 `gameState.currentPlayer` 決定替哪一方搜尋，評分以電腦那一方為正，所以電腦執紅、執黑都能下。根節點直接取 `alphaBetaSearch()` 的結果（以前多了一個負號，會挑最差的一步）。

引擎的計算無法中途停止，所以每次觸發都記下編號 `aiTurn`，算完時編號不同就丟棄結果，避免電腦的一步落到新棋局上。

## 遊戲規則

### 1. 王見王規則

**核心規則**：玩家可以移動造成王見王，但移動後造成王見王的一方立即敗北

**實現邏輯**：

- 移動前不阻擋王見王移動
- 移動後檢查王見王並判定勝負
- AI 會避免造成王見王的移動

### 2. 將軍規則

- 對方的將/帥被己方棋子攻擊，稱為「將軍」
- 被將軍方必須應將（移動將、吃掉攻擊棋子、墊子阻擋）
- 如果無法應將，則為「將死」，遊戲結束

### 3. 棋子移動規則

| 棋子  | 移動規則                       |
| ----- | ------------------------------ |
| 將/帥 | 九宮格內直線走一格             |
| 士/仕 | 九宮格內斜線走一格             |
| 象/相 | 田字走法，不可過河，不可塞象眼 |
| 馬    | 日字走法，不可蹩馬腳           |
| 車    | 直線任意格數                   |
| 炮    | 移動同車，吃子需隔一子         |
| 兵/卒 | 過河前只能直走，過河後可橫走   |

## 控制方式

### 基本操作

- **點擊棋子** - 選中棋子，顯示可走位置（木色圓點）與可吃的子（朱砂外圈）
- **點擊目標位置** - 移動棋子
- **點擊其他位置** - 取消選中，訊息列提示重新選擇
- **鍵盤** - Tab 進入棋盤後用方向鍵移動（共用 `GridNav` directive），Enter 選子、落子

### 功能按鈕

- **對手** - 分段選擇「雙人／簡單／中等／困難」，切換時不重開棋局
- **棋譜** - 按鈕上顯示步數，點開看完整棋譜
- **悔棋** - 雙人退一步；對電腦退回你上一步之前（連同電腦的回應）
- **改執黑／改執紅** - 對電腦、還沒走第一步時出現在訊息列，換邊並重新開局
- **重新開始** - 重置棋局（手機上顯示「重來」；400px 以下悔棋、棋譜只顯示圖示）

## AI 系統

### XQWLight 引擎特性

- **Alpha-Beta 搜尋** - 專業搜尋算法
- **動態難度** - 3-7 層搜尋深度
- **時間限制** - 最多 8 秒思考時間
- **評分系統** - XQWLight 原版棋子價值表和位置評估
- **開局優化** - 使用開局定式庫

### 棋子價值（基礎分數）

```
將/帥: 10000
車:   600
炮:   300
馬:   300
兵:   100
士:   20
象:   20
```

### 難度設定

| 難度 | 搜尋深度 | 思考時間 | 特性         |
| ---- | -------- | -------- | ------------ |
| 簡單 | 3 層     | 8 秒     | 適合初學者   |
| 中等 | 5 層     | 8 秒     | 有一定挑戰性 |
| 困難 | 7 層     | 8 秒     | 專業級 AI    |

## UI/UX 設計

全站共用「木作遊戲櫃」設計系統，規格見 `docs/design-system.md` 3.4 節。

### 版面

```
┌ 木框 ─────────────────────────────────┐
│ [雙人][簡單][▓中等▓][困難] [↶][◷12][⟲] │  操作列：對手｜悔棋、棋譜、重新開始（圖示鈕）
│ ● 上一步：炮二平五                       │  訊息列：小棋子表示輪到哪一方＋提示或勝負
│ ╔ 紙面 ════════════════════════════╗   │
│ ║ 1 2 3 … 9       （黑方路數，桌機）   ║   │
│ ║ 棋盤：一張 SVG 畫格線，90 顆按鈕    ║   │
│ ║ 九 八 七 … 一   （紅方路數，桌機）   ║   │
│ ╚══════════════════════════════════╝   │
└────────────────────────────────────────┘
```

- **格距**：`.layout` 上的 `--cell`，最大 52px，用共用的 `board-fit` 同時受視窗寬、高限制，整個棋盤（含紅方底線）不用捲動
- **上方只有兩列**：控制項高度跟全站一樣是 `--control-h`（36px）
- **格線**：一張 inline SVG（`viewBox="0 0 8 9"`），含九宮斜線與炮位、兵位的小 L 角；線寬固定 1.5px
- **點擊區**：每個交叉點都是格距 × 格距的按鈕，`aria-label` 以紅方視角唸位置（例如「紅炮，二路三」）
- **路數**：只在桌機顯示；黑方 1～9、紅方一～九，各自由右往左數，和棋譜一致。執黑翻轉時上下對調，畫面排列剛好不變

### 棋子與標示

| 狀態 | 樣式 |
| ---- | ---- |
| 棋子 | 圓形，`sand-hi` 表面，2px 斜面，距外緣 3px 一圈細圈，楷體；紅方 `piece-red`、黑方 `ink` |
| 選中 | 斜面反轉，2px 墨色外圈 |
| 可走的空位 | 10px 木色實心點 |
| 可吃的子 | 2px 朱砂外圈 |
| 上一步 | 起點與終點各四個墨色小角 |

### 訊息列

| 狀態 | 文字 |
| ---- | ---- |
| 開局 | 紅方先走，點棋子再點落點。／對電腦：你執紅先走…＋〔改執黑〕 |
| 執黑開局 | 電腦先走，上一步：炮二平五＋〔改執紅〕 |
| 一般 | 上一步：炮二平五 |
| 將軍 | 將軍！／被將軍了，要先解將。（朱砂色） |
| 電腦思考 | 電腦思考中… |
| 結束 | 紅方勝：將死對方（綠色；對電腦輸時朱砂色）＋〔再來一局〕 |

### 棋譜

- 紙底彈窗，每回合一列「1. 炮二平五　馬八進七」
- 紅方那一步用紅字，最新一列砂色底

## 技術細節

### 效能優化

1. **OnPush 變更檢測** - 只在 Signal 變化時檢測
2. **Computed Signals** - 自動記憶化，避免重複計算
3. **LRU 快取** - 快取移動計算結果
4. **Board 快取** - 快取王位置和棋子列表
5. **Alpha-Beta 剪枝** - 減少搜尋節點數

### LRU 快取系統

```typescript
class LRUCache<K, V> {
  constructor(capacity: number);
  get(key: K): V | undefined;
  set(key: K, value: V): void;
  clear(): void;
}
```

用於快取：

- 合法移動計算結果
- 棋盤評估分數
- 搜尋結果

### 測試友善

所有核心邏輯都是純函數，易於單元測試：

```typescript
// 範例：測試馬的走法
const moves = PieceMovesManager.getHorseMoves(
  { x: 4, y: 4, type: PieceType.HORSE, color: PlayerColor.RED },
  emptyBoard
);
expect(moves.length).toBe(8); // 馬在中心有8個可走位置
```

### 型別安全

- 使用 TypeScript 嚴格模式
- 所有公開 API 都有明確型別定義
- PieceType、PlayerColor、GameResult 使用 enum
- 完整的型別覆蓋率

## 擴展性設計

### 新增 AI 策略

1. 實作 `AIStrategy` 介面
2. 在 `StrategyService` 註冊新策略
3. 在 UI 新增策略選擇選項

```typescript
class NewAIStrategy implements AIStrategy {
  makeMove(gameState: GameState): Move {
    // 實作 AI 邏輯
  }
}
```

### 新增開局定式

修改 `utils/chinese-chess-openings.ts`：

```typescript
export const OPENING_MOVES = {
  // ... 現有開局
  NEW_OPENING: [
    'move1',
    'move2',
    // ...
  ],
};
```

### 新增棋譜格式

目前棋譜只在畫面上顯示，沒有匯出／匯入。要加的話：

1. 在 Service 實作匯出/匯入邏輯（已有 `convertToFEN()` 可產生局面）
2. 支援不同格式（PGN、FEN 等）
3. 在棋譜彈窗加上匯出/匯入按鈕

## 程式碼品質原則

### 關注點分離

- **Interface** - 型別定義
- **Config** - 配置、常數、開局定式
- **Validation** - 規則驗證（純函數）
- **Utils** - 工具函數（純函數）
- **Strategy** - AI 策略實作
- **Service** - 狀態管理
- **Component** - UI 控制

### 可測試性

- 純函數易於測試
- 服務層與 UI 分離
- AI 策略可獨立測試
- 狀態變更可預測

### 可維護性

- 清晰的檔案結構
- 完整的型別定義
- 詳細的註解說明
- 模組化設計

### 可擴展性

- 策略模式 (AI 引擎可抽換)
- 配置驅動 (難度、開局)
- 開放封閉原則
- 介面導向設計

## 與其他遊戲比較

| 特色         | Snake | Minesweeper | Pet Match | Chinese Chess |
| ------------ | ----- | ----------- | --------- | ------------- |
| 架構層級     | 6 層  | 6 層        | 6 層      | 7+ 層         |
| 複雜度       | 低    | 中          | 中        | 高            |
| AI 系統      | ✗     | ✗           | ✗         | ✅ (XQWLight) |
| 使用 Service | ✅    | ✅          | ✅        | ✅            |
| Signal-based | ✅    | ✅          | ✅        | ✅            |
| OnPush       | ✅    | ✅          | ✅        | ✅            |
| 純函數設計   | ✅    | ✅          | ✅        | ✅            |
| SSR 支援     | ✅    | ✅          | ✅        | ✅            |
| 快取系統     | ✗     | ✗           | ✗         | ✅ (LRU)      |
| 開局庫       | ✗     | ✗           | ✗         | ✅            |

## 未來改進方向

- [ ] 支援線上對戰（WebSocket）
- [ ] 加入殘局練習模式
- [ ] AI 自我學習（強化學習）
- [ ] 完整的單元測試覆蓋率
- [ ] E2E 測試
- [ ] 棋譜分析功能
- [ ] 更多開局定式
- [ ] 支援更多棋譜格式（FEN、UCCI）
- [ ] 加入音效和動畫
- [ ] 排行榜系統

## 參考資料

- [XQWLight 引擎](https://www.xqbase.com/computer/xqwlight.htm)
- [中國象棋規則](https://zh.wikipedia.org/wiki/中國象棋)
- [Alpha-Beta 剪枝演算法](https://en.wikipedia.org/wiki/Alpha–beta_pruning)
- [Angular 20 最佳實踐](https://angular.dev/best-practices)
- [Angular Signals 指南](https://angular.dev/guide/signals)
