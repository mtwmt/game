# Chinese Chess Game (中國象棋遊戲)

## 專案結構

```
src/app/chinese-chess/
├── chinese-chess.ts                    # 主元件 (UI 控制器)
├── chinese-chess.spec.ts               # 元件測試：進出殘局保存對局、載入失敗、提示、走錯訊息、焦點
├── chinese-chess.html                  # 元件範本
├── chinese-chess.scss                  # 元件樣式
├── chinese-chess.service.ts            # 遊戲邏輯核心服務
├── chinese-chess.service.spec.ts       # 走步測試：帥將落點、換了盤面不會拿到舊落點
├── chinese-chess-ai.service.ts         # AI 服務統一介面
├── chinese-chess-piece.interface.ts    # 型別定義和介面
├── utils/                              # 工具類和公用函數
│   ├── chinese-chess-validation.ts    # 象棋規則驗證模組
│   ├── chinese-chess-config.ts        # XQWLight 配置和常數
│   ├── chinese-chess-piece-moves.ts   # 棋子走法管理類
│   ├── chinese-chess-notation.ts      # 中式記譜（純函式，含前／中／後）＋ .spec.ts
│   ├── debug-log.ts                   # debugLog()：除錯訊息只在開發模式（isDevMode）印
│   └── chinese-chess-openings.ts      # 開局定式和戰略
├── strategies/                         # AI 策略模組
│   ├── base-strategy.ts               # 策略基類
│   ├── strategy-service.ts            # 策略管理服務
│   ├── xqwlight-strategy.ts           # XQWLight 專業引擎
│   ├── chessdb-strategy.ts            # ChessDB 雲庫
│   └── gemini-ai-strategy.ts          # Gemini AI 策略（可選，目前沒有設定 API Key 的介面）
└── endgame/                            # 殘局模式（見下文「殘局模式」）
    ├── endgame.interface.ts           # EndgamePuzzle、EndgameKind、EndgameLibrary 型別
    ├── endgame-utils.ts               # FEN 擺盤、ICCS 座標轉換、解法樹、主題篩選、進度儲存＋ .spec.ts
    ├── puzzle-list/                   # 殘局題目清單彈窗獨立元件（種類切換、主題篩選、步數分組、出處頁尾、returnFocus 透傳）
    ├── basic-mate-puzzles.ts          # 少子殺局題庫（本站自編、自動產生，見 endgame/README.md）＋ .spec.ts
    ├── mate-solver.ts                 # 窮舉解題器（出題腳本與測試用，畫面不引用）
    ├── replay-line.ts                 # 測試輔助：用本站規則重播解法
    ├── endgame-puzzles.ts             # 殺局題庫（自動產生，動態 import，請勿手動編輯）
    ├── endgame-puzzles.spec.ts        # 用本站規則重播全部 4232 條解法
    ├── tactic-puzzles.ts              # 得子題庫（CCPD 局面、答案由本站計算，自動產生，動態 import，請勿手動編輯）
    ├── tactic-puzzles.spec.ts         # 重新解每一題、答案樹一字不差、重播合法、終點規則、困斃算輸
    ├── tactic-solver.ts               # 得子解題器（出題與測試用，畫面不引用、不進建置產物）
    ├── tactic-mine.ts                 # 從 CCPD 棋譜挖得子候選局面（出題腳本用，畫面不引用、不進建置產物）
    ├── ccpd-parser.ts                 # CCPD 棋譜解析（出題與測試用，畫面不引用、不進建置產物）
    ├── ccpd-parser.fixtures.ts        # 解析測試用的 CCPD 棋譜片段（CC BY 4.0，檔頭有出處）
    ├── ccpd-parser.spec.ts            # 解析驗收（75/75，fixture 不依賴 docs/）
    └── README.md                      # 題庫來源與授權：題目 CCPD（CC BY 4.0）、答案樹 xiangqi-coach（MIT）
```

題庫的轉檔腳本在專案根目錄的 `scripts/endgame/convert-puzzles.py`（見「殘局模式 → 重新產生題庫」）；少子殺局由 `scripts/endgame/solve-basic-mates.mjs` 產生，`scripts/endgame/find-basic-mates.mjs` 幫忙找局面；得子題庫由 `scripts/endgame/mine-tactics.mjs`（出題，另有 `ccpd-scan.mjs`、`tactic-count.mjs` 等量測腳本）產生（都見 `endgame/README.md`，得子見該檔「得子」一節）。

## 架構設計模式

遵循統一的分層架構：

```
介面定義 → 配置 → 驗證 → 工具 → 策略 → 服務 → 元件
```

### 分層職責

1. **Interface 層** - 型別定義和介面
2. **Config 層** - 遊戲配置、XQWLight 常數、開局定式
3. **Validation 層** - 象棋規則驗證（純函數）
4. **Utils 層** - 棋子走法、記譜（純函數）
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

- `getPieceMoves(piece, board)` - 依棋子種類分派，回傳照走法走得到的位置（還沒濾掉走完被將軍、將帥照面）
- `getKingMoves()` - 將/帥可走位置
- `getAdvisorMoves()` - 士/仕可走位置
- `getElephantMoves()` - 象/相可走位置
- `getHorseMoves()` - 馬可走位置（L 型走法）
- `getRookMoves()` - 車可走位置（直線）
- `getCannonMoves()` - 炮可走位置（隔子吃子）
- `getSoldierMoves()` - 兵/卒可走位置

**設計特色**：

- 所有方法都是靜態純函數
- 不判斷走完會不會被將軍、將帥照面：由 `ChessValidation.leavesOwnKingSafe()` 另外過濾，`ChineseChessService.getPossibleMoves()` 就是兩者合起來
- 支援蹩馬腳、象眼等特殊規則
- `getKingMoves()`／`getPieceMoves()` 以前有 `checkKingFacing`、`wouldMoveCreateKingFacing` 兩個選用參數，沒有任何呼叫端傳入回呼，已拿掉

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
  makeMove(gameState, from, to): MoveResult; // 走子並回傳將軍、勝負狀態（不驗合法性，元件只讓玩家點 getPossibleMoves 的落點）

  // 規則判斷
  getPossibleMoves(piece, board): Position[]; // 合法落點：getPieceMoves 再用 leavesOwnKingSafe 過濾，每次重算、不快取
  isInCheck(board, color): boolean;
  wouldKingsFaceEachOther(board): boolean;  // 委派 ChessValidation，每次重找將帥位置

  // 工具（strategies 在用）
  getRandomLegalMove(gameState, color);
  isValidMove(move, possibleMoves): boolean;
  convertToFEN(gameState): string;
  updateApiKeyStatus(): void;
}
```

- **不快取走步**：以前 `getPossibleMoves()` 有一層 LRU 快取（鍵含整個盤面），但每走一步就清，只有同一手內重複點同一顆棋才命中，一次省幾微秒，沒命中還要多花時間算盤面雜湊；已整個拿掉（連同 `clearCaches()`、`utils/lru-cache.ts`、`CACHE_SIZE`）。`getPossibleMoves()` 只在玩家點棋子、ChessDB 驗證一步、題庫重播測試時呼叫，每次照當下盤面重算；`hasLegalMove()`、XQWLight 搜尋本來就不經過它。
- **將帥照面**：以前用「將帥位置快取＋走步計數」判斷，模擬走子時會讀到過期位置，帥的合法落點被漏掉；現在一律每次掃盤面（`ChessValidation.wouldKingsFaceEachOther`），`getPossibleMoves()` 只用 `ChessValidation.leavesOwnKingSafe()` 過濾一次。

### 7. AI 服務 (chinese-chess-ai.service.ts)

**職責**：協調不同 AI 策略

#### 核心功能

```typescript
class ChineseChessAiService {
  // 電腦走一步：async 方法，回傳起點與終點；找不到可走的棋是 null（元件收到 null 判電腦認輸）
  makeAIMove(gameState: GameState): Promise<{ from: Position; to: Position } | null>;

  // 模式、難度：委派給 StrategyService（ChessDB 優先，XQWLight 備用）
  setAIMode(mode: 'chessdb-only' | 'xqwlight-only' | 'gemini-only' | 'auto'): void;
  setDifficulty(difficulty: 'easy' | 'medium' | 'hard'): void;
  getThinkingDescription(): string;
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
- **記譜**：`utils/chinese-chess-notation.ts` 的純函式 `moveNotation(board, from, to)`，`board` 要用走之前的盤面（元件在 `service.makeMove()` 改動棋盤前先算好）。格式「棋子＋路數＋動作」：車、炮、兵、將直走時「進／退」後面寫步數；馬、象、士斜走，寫落點的路數（例如「馬二進三」）。紅方用中文數字、黑方用阿拉伯數字（例如「炮二平五」「砲8平5」）。
  - 同一路有兩顆同色同兵種：用「前／後」取代路數（「前車平五」「後砲進2」）；三顆用「前／中／後」；四、五顆兵卒用「一兵」到「五兵」。「前」是靠對方那一邊。
  - 仕、相在同一路不分前後（能進的一定在後、能退的一定在前），照常寫路數。
  - 棋譜彈窗、殘局提示都用它。已知限制：兩條直線上都有多顆兵卒時，正式記法還要加路數，這裡沒做。
- **悔棋**：每一步走之前用 `saveSnapshot()` 深拷貝棋盤存成快照（service 會直接改棋盤物件）。`undoMove()` 雙人退一步；對電腦退到玩家上一步之前，電腦還在思考就一併作廢。
- **玩法**：`mode`（`'pvp' | 'ai' | 'endgame'`）對應操作列的分段選擇「雙人／電腦／殘局」。雙人與電腦互換只切 `gameState.isVsAI`，棋局照舊。殘局時 `isVsAI` 為 false，對方照題庫應著，不經過 AI 服務。
- **進出殘局保存對局**：進殘局前 `saveCurrentGame()` 把雙人／電腦對局整個存起來（棋盤深拷貝、快照、上一步、執哪一方、翻轉），離開殘局時 `restoreSavedGame()` 擺回來，`isVsAI` 依離開時選的玩法；還原後輪到電腦就讓電腦接著想。只存在元件記憶體，這次開啟頁面期間有效，不寫 localStorage。
- **難度**：`aiDifficulty`（預設中等）不在分段選擇裡。對電腦且還沒分出勝負時，訊息列一直有一顆「難度：中等」按鈕，按一下由 `cycleDifficulty()` 換下一個（簡單 → 中等 → 困難 → 簡單）。
- **執黑**：`playerColor` 決定玩家執哪一方，`aiColor` 是另一方；執黑時電腦執紅先走，`points()` 倒序輸出讓棋盤轉 180 度、黑方在下。只有玩家還沒走第一步時，訊息列會出現「改執黑／改執紅」（在難度鈕右邊）。
- **翻轉**：`flipped()` 在對電腦執黑、或殘局由黑方先走時為 true，路數與 `points()` 都看它。

```typescript
class ChineseChess {
  ngOnInit();                       // 設定 SEO、初始化棋局與 AI
  onSquareClick(x, y);              // 選子、換子、走子
  selectMode(mode: GameMode);       // 雙人／電腦／殘局
  cycleDifficulty();                // 換下一個電腦難度
  resetGame();                      // 重新開始，保留目前的玩法；殘局則重擺這一題
  openMoveHistoryModal();           // 棋譜彈窗
  prevPuzzle(); nextPuzzle();       // 殘局：上一題、下一題
  openPuzzleList();                 // 殘局：題目清單彈窗（開啟後捲到目前這一題）
  showEndgameHint();                // 殘局：選好解法下一步那顆棋，訊息列寫記譜
  onRetryClick();                   // 殘局：題庫載入失敗後重試；重試仍失敗時同一顆按鈕變成重新整理（按下時已離線就不重新整理，改回重試）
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
    → ChineseChessService.getPossibleMoves() 計算合法落點（每次重算，不快取）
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

重新開始、切換玩法、離開頁面時會呼叫 `cancelPendingAI()` 作廢還沒算完的那一步：XQWLight 以 `gameState.currentPlayer` 決定替哪一方搜尋，評分以電腦那一方為正，所以電腦執紅、執黑都能下。根節點直接取 `alphaBetaSearch()` 的結果（以前多了一個負號，會挑最差的一步）。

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

- **玩法** - 分段選擇「雙人／電腦／殘局」。雙人與電腦互換時不重開棋局；進出殘局會換一盤棋
- **難度** - 對電腦時一直在訊息列，按鈕寫「難度：中等」，按一下換下一個（簡單 → 中等 → 困難），電腦下一次開始搜尋時套用
- **改執黑／改執紅** - 還沒走第一步時出現在難度鈕右邊，換邊並重新開局
- **悔棋** - 雙人退一步；對電腦退回你上一步之前（連同電腦的回應）。分出勝負後停用，要再下按「再來一局」
- **棋譜** - 按鈕上顯示步數，點開看完整棋譜（359px 以下只顯示圖示）
- **重新開始** - 重置棋局，保留目前的玩法
- **殘局** - 操作列右側的悔棋、棋譜、重新開始換成「上一題／選題（格子圖示＋「選題」＋題號）／下一題」，切進殘局時自動打開題目清單；「提示」「重來」在訊息列。詳見「殘局模式」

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

難度在訊息列切換（見「功能按鈕」），預設中等。

## 殘局模式

### 玩法

- 操作列的玩法選「殘局」。題目分三種（`ENDGAME_KINDS`），在題目清單彈窗裡切換：
  - **殺局**（`kill`）：CCPD 實戰題 75 題，依限制手數排列：一步殺 10 題（第 1–10 題）、兩步殺 23 題（第 11–33 題）、三步殺 42 題（第 34–75 題）；紅先 59 題、黑先 16 題。
  - **少子殺局**（`basic`）：本站自編、盤上子很少的經典殺法，資料在 `basic-mate-puzzles.ts`，題數從資料計算。
  - **得子**（`tactic`）：CCPD 局面、答案由本站計算（`tactic-puzzles.ts`，歸資料端）。過關是走完解法最後一步（`nextMoves` 在這一步之後沒有下一著，也就是對方沒有應著），不必分出勝負；途中真的將死對方也算。過關後 `tacticDone` 讓棋盤停用，訊息列「過關！得車」（`EndgamePuzzle.gain` 選用，沒有就只寫「過關！」）。分組標題「一步得子」「兩步得子」（`ENDGAME_GROUP_LABELS`）。
  - 過關訊息（`solvedDetail`）：殺局「過關！將死」「過關！困斃」；少子殺局「過關！馬後炮」（`EndgamePuzzle.pattern` 選用，沒有就取 `source` 裡「本站自編・」後面的字）；得子「過關！得車」（`gain`），途中將死則「過關！將死」；最後一題在後面加「這是最後一題。」。
  - 新增種類：`EndgameKind` 加值、`ENDGAME_KINDS` 加名稱、`importPuzzles()` 加一個 import，清單頁尾補上出處。
- 訊息列寫「種類・主題」，得子不放主題、寫「得子：紅先，N 步內贏得子力」（`ENDGAME_GOAL`），例如「殺局・馬炮：黑先，1 步內取勝」「少子殺局・雙炮：紅先，1 步內取勝」（窄的時候排成兩行，仍在 36px 內：320 寬三種題都是，390 寬的少子殺局也是；得子 320 寬是「得子：紅先，／2 步內贏得子力」兩行，390 寬一行）。
- 目標：在限定步數內將死對方，讓對方無棋可走（困斃）也算。
- 玩家走先走的那一方，對方由題庫應著。黑先的題目棋盤翻轉，玩家永遠在下方。
- 走的不在解法裡：棋子先落下，訊息列顯示「這步不在解法裡。」；約 0.9 秒後退回原位，訊息才換成「這步不在解法裡，已退回。」（文字不比畫面早一步），這一句留到玩家下一次點棋盤。次數不限。
- 「提示」直接在棋盤上選好該走的那顆棋，只用朱砂虛線圈標出該走到的一點（其他合法落點不亮），訊息列寫出記譜（例如「提示：前車平五」）；「重來」重擺這一題。
- 操作列右側是「上一題／選題／下一題」。選題鈕採 `grid` 2×2 格子圖示搭配「選題」字樣與範圍內題號（`.btn-count`；操作列 `.controls` 以 `@container controls (width < 320px)` 在 320px 窄螢幕隱藏「選題」字樣只留圖示與題號，360px 以上顯示完整 `[⊞ 選題 1/75]`；`aria-label`「選題，殺局，第 1 題，共 75 題」，有主題篩選時例如「選題，殺局，車馬，第 1 題，共 35 題」），題號與上一題／下一題都在目前種類與篩選範圍內。
- **切進殘局自動開清單**：從「雙人／電腦」切進「殘局」時，題庫就緒後自動打開題目清單彈窗（獨立元件 `endgame/puzzle-list/`），焦點移入彈窗關閉鈕並把目前這一題捲到可視範圍中間（`scrollIntoView({ block: 'center' })`，不會貼在上下緣）；若載入期間已切走、載入失敗（保留重試後焦點落「提示」鈕）或畫面上已有其他開啟中的彈窗（例如規則）則不自動打開。無論是手動點選題或自動開啟，關閉彈窗（Esc、關閉鈕、點遮罩或選題）後由 `Modal.returnFocus` 將焦點直接還給選題鈕（`.puzzle-btn`）。
- 題目清單彈窗頂部固定兩列：種類分段選擇（`.segmented`，各附題數；沒有題目的種類停用），下面是 36px 篩選鈕，題數依正在看的種類計算、0 題停用：殺局與少子殺局是五顆主題（全部／車馬／馬炮／車炮／其他），得子是四顆依得到的子（全部／得車／得馬／得炮，從 `gain` 算；得子的兵種組合對玩家沒有意義所以不用主題）。篩選的種類差異集中在 `endgame-utils.ts` 的 `buildFilterOptions`、`matchesFilter`、`filterLabel`、`filterGroupLabel`。下方依一步殺、兩步殺、三步殺（得子是一步得子、兩步得子）分組（沒有題目的組不顯示），已過關的格子是木色底，該種類停著的那一題格子裡有一圈內框（鍵盤焦點框畫在格子外，兩者分得開）；頁尾顯示已過關題數與該種類的出處。彈窗內文固定在 Modal 的上限高度（在 `app-modal` 上設 `--modal-body-height`），切到題數少的種類時彈窗不縮放、按鈕不跳動。
- **清單裡切種類、切主題只是瀏覽**（`browseKind`、`browseFilter`）：點了某一題才生效（`choosePuzzle`）；按關閉、Esc 或點遮罩，題目、種類、篩選、進度都不變。每次打開清單都從生效中的種類與主題看起，並把目前這一題捲到可視範圍中間；瀏覽範圍裡沒有停著的題就捲到最上面。瀏覽時換到別的種類，主題從「全部」看起，換回生效中的種類時帶回生效中的主題。
- 過關時棋盤停用，鍵盤焦點交給訊息列最後一顆按鈕：「下一題」；最後一題是「重來」。對方應著、走錯退回時焦點留在棋盤上。
- 換題、重來時（`prevPuzzle`、`nextPuzzle`、殘局的 `resetGame`，都先呼叫 `keepFocusOnBoard()`）：按下的按鈕在換題後不見了（過關後訊息列的「下一題」「重來」換成「提示」「重來」）或變成停用（操作列換到第一題／最後一題），焦點會掉到 body，改交給棋盤的 Tab 停留點（`tabindex="0"` 的交叉點），鍵盤使用者可以直接用方向鍵接著走。按鈕還在、還能按的不動。從題目清單選題時由彈窗把焦點還給「選題」。
- 殘局沒有悔棋與棋譜鈕。

### 流程

```
selectMode('endgame')
→ saveCurrentGame()：存下雙人／電腦對局，設定 pendingAutoOpenPuzzleList = true
→ enterEndgame()
  → cancelPendingAI()，isVsAI 設為 false，失敗次數 puzzleLoadFailures 歸零、離線旗標 puzzlesOffline 清掉
  → 題庫已載入：loadPuzzle(記憶體裡目前種類的題) → maybeAutoOpenPuzzleList() 自動打開題目清單（已有其他彈窗開著則略過）
  → 第一次進殘局：startLoadingPuzzles() → loadPuzzles()
      （ENDGAME_PUZZLE_LOADER 注入，一次回傳三種題 { kill, basic, tactic }；預設動態 import 三個題庫檔，各是獨立的 chunk，任一個失敗就算載入失敗）
      → 成功（onPuzzlesLoaded）：loadEndgameProgress()（只在這時讀一次），過關紀錄整份保留（認不得的 id 也留著），
              種類 = 上次停的（沒有紀錄或那一種沒題目就是殺局），
              題 = 該種類上次停的；沒有紀錄就是第一題還沒過關的 → loadPuzzle()
              （殺局是空的、或讀進度／擺題時丟例外：library 還原成 null，改走下面的失敗）
              → 仍在殘局時消費 pendingAutoOpenPuzzleList 並透過 maybeAutoOpenPuzzleList() 自動開清單（失敗重試後則把焦點交給〔提示〕）
      → 失敗（onPuzzlesFailed，只認最後一次）：清除 pendingAutoOpenPuzzleList，showPuzzlesFailed() 棋盤換成空盤
          → 離線（IS_ONLINE 注入，預設讀 navigator.onLine）：不累計，「目前離線，連上網路後再按重試。」＋〔重試〕
          → 有網路：失敗次數加一，「題庫載入失敗，請檢查網路後再試。」＋〔重試〕
          → 按〔重試〕（onRetryClick）：同一顆按鈕在載入中標成 aria-disabled，再 startLoadingPuzzles()
              → 成功：擺題；焦點原本在〔重試〕就交給訊息列的〔提示〕
              → 有網路時還是失敗：「還是載入不了，請重新整理頁面。」，同一顆按鈕變成〔重新整理〕，
                          玩家按了才 location.reload()（PAGE_RELOAD 注入），不會自動重新整理
              → 按〔重新整理〕時已經離線：不重新整理，改成離線訊息與〔重試〕
  → 載入期間棋盤沿用原本的對局與翻轉方向，訊息列「載入題目中…」

selectMode('pvp' | 'ai')（從殘局離開）
→ restoreSavedGame()：擺回對局；輪到電腦就 triggerAIMove()

loadPuzzle(index)
→ boardFromFen(puzzle.fen, puzzle.id) 擺盤
→ currentPlayer = puzzleFirst(puzzle)
→ 清空快照、上一步、played、提示
→ saveEndgameProgress()（記下目前種類與各種類停的題）

玩家走一步（onSquareClick 一開始就清掉上一次的 feedback 與 endgameNote）
→ makeMove() 發現是殘局，轉給 makeEndgameMove(from, to)
  → 先用走之前的盤面算記譜，存快照，service.makeMove() 走子，processMoveResult() 換手
  → 走完對方被將死或困斃（gameOver 且 winner 是先走方）
      → markPuzzleSolved()，訊息列「過關！」
  → 否則這一步在解法樹裡（nextMoves() 有它）
      → 記進 played，450ms 後 replyEndgameMove()：對方走剩餘步數最長的應著，訊息列「走對了，還剩 N 步。」
  → 都不是
      → 訊息列「這步不在解法裡。」，900ms 後 revertEndgameMove() 用快照退回，訊息換成「這步不在解法裡，已退回。」
```

- 程式沒有另外數步數。限制手數靠「不在解法樹裡的著法一律退回」達成，所以能贏但超過手數的走法也會被退回。
- 對方應著借用 `makeAIMove()` 的走子流程，不呼叫引擎、不經過 `ChineseChessAiService`。
- `endgameBusy` 在對方應著前、走錯等待退回時為 true，`canInteract()` 因此是 false。兩個延遲共用 `endgameTimer`，換題、切換玩法、離開頁面時清掉。
- 殘局重用對局的 `gameState`、`points()`、`GridNav`、記譜與快照，只多了題目、`played`、過關紀錄幾個 signal。
- **題庫載入失敗**：
  - 為什麼重試仍失敗要改給「重新整理」：部署新版後舊頁面要的 chunk 檔名已經不在（404），或瀏覽器把下載失敗的模組記住了，同一頁再 `import()` 都不會成功，只有重新整理才行。重新整理會失去記憶體裡保存的對局，所以只在玩家自己按的時候做。
  - 失敗次數 `puzzleLoadFailures` 每次進殘局歸零，只有有網路時的失敗才累計：1 次給〔重試〕，2 次以上給〔重新整理〕。
  - 離線時不給〔重新整理〕：網站沒有離線快取，離線時重新整理只會換成瀏覽器的離線錯誤頁，記憶體裡保存的對局也沒了。所以失敗時離線就不累計，`puzzlesOffline` 設成 true，訊息改成「目前離線，連上網路後再按重試。」；顯示〔重新整理〕之後才斷線的，按下那一刻再問一次，離線就改回離線訊息與〔重試〕。`puzzlesOffline` 只在進殘局、下一次失敗、載入成功時改，開始載入時不清掉（清掉的話載入中那顆按鈕會消失，焦點掉到 body）。訊息不會自己跟著網路狀態變（沒有監聽 `online`／`offline` 事件）。
  - 收下題庫之後的處理也算載入的一部分：`.then(成功).catch(失敗)`，成功那支丟例外（資料有問題、擺不出題目）或殺局是空的，就把 `library` 還原成 `null` 交給失敗流程，不會停在「載入題目中…」，〔重試〕時從頭再處理一次。
  - 每次載入有編號 `puzzleLoadAttempt`（比照電腦走子的 `aiTurn`）：失敗只認最後一次，載入中離開又重進時，舊的那次晚到的失敗不算；成功不論第幾次都收下。
  - 〔重試〕→ 載入中 → 〔重新整理〕是同一顆按鈕（同一個 `@case`），載入中用 `aria-disabled` 而不是 `disabled`：停用的按鈕不能有焦點，瀏覽器會把焦點丟回 body。停用外觀寫在共用的 `src/styles.scss` `.btn`（`&:disabled, &[aria-disabled='true']`，滑過、按下都排除兩者），象棋自己不另寫。

### 資料格式

`endgame/endgame.interface.ts` 的 `EndgamePuzzle`，殺局是 `endgame/endgame-puzzles.ts` 匯出的 `ENDGAME_PUZZLES`、少子殺局是 `endgame/basic-mate-puzzles.ts` 匯出的 `BASIC_MATE_PUZZLES`（陣列順序就是題號）。下面是殺局的例子：

```typescript
{
  id: 'ccpd-endgame-13-p4',   // 沿用來源的題目 id，進度用它記
  theme: '車馬',              // 兵種組合，例如車馬、馬炮、雙炮、單車
  level: '基礎',              // 入門／基礎／進階（目前和 moves 的 1／2／3 一一對應）
  fen: '…',                   // 棋子擺法，只有 FEN 的第一段
  first: 'black',             // 先走的一方，也就是玩家：'red' | 'black'
  moves: 2,                   // 玩家幾手內取勝
  lines: ['d9d0 e1d0 i3h1', 'd9d0 f0f1 i3h1'], // 所有必勝變化
  source: 'Dataset/殘局/00000013.pgn#4',       // CCPD 內的檔案路徑#截取的手數
}
```

- `theme`、`level` 用在題目清單的篩選選項、題目格 `aria-label`（「第 11 題，車馬，黑先，基礎」）與訊息列目標（例如「殺局・車馬：紅先，2 步內取勝」）。
- `source` 程式沒有用到，留著標示出處。
- `first` 和 `PlayerColor` 之間有明確的對應表 `PUZZLE_FIRST`（`chinese-chess.ts`），程式一律經過 `puzzleFirst(puzzle)` 比較，不靠兩邊字串剛好相同。

### FEN、ICCS 與棋盤座標

棋盤是 `board[y][x]`：x 為 0–8，紅方視角由左到右；y 為 0–9，由上到下，y = 0 是黑方底線、y = 9 是紅方底線。

- **FEN**：十列以 `/` 分開，第一列是 y = 0（黑方底線），每列由 x = 0 寫到 x = 8；數字是連續的空位數，大寫是紅方、小寫是黑方。字母：`k` 將帥、`a` 士、`b` 或 `e` 象、`n` 或 `h` 馬、`r` 車、`c` 炮、`p` 兵卒。`boardFromFen()` 只讀第一段（先走的一方看 `first` 欄位），列數或格數不對會丟錯。
- **棋子 id**：`${題目 id}-${x}-${y}`，同一題內不重複。
- **ICCS**：一步是四個字元「起點＋終點」。直線 `a`–`i` 對應 x = 0–8；橫線 `0`–`9` 由紅方底線往上數，所以 y = 9 − 橫線。一律是紅方視角，黑先的題目棋盤翻轉後也不變。

| ICCS 直線 | a | b | c | d | e | f | g | h | i |
| --------- | - | - | - | - | - | - | - | - | - |
| x         | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| 紅方路數  | 九 | 八 | 七 | 六 | 五 | 四 | 三 | 二 | 一 |
| 黑方路數  | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |

例：第一題的解法 `f0g2`，起點 f0 是 (x 5, y 9)，終點 g2 是 (x 6, y 7)。轉換用 `toIccs(from, to)` 與 `fromIccs(move)`。

### 解法樹用法

`lines` 的每一條是一個完整的必勝變化：以空格分開的 ICCS 著法，玩家、對方、玩家……輪流，最後一步是玩家的殺著，所以長度是奇數（目前只有 1、3、5）。同一題的所有變化合起來就是一棵樹，對方每一種應法都有對應的走法。三步殺的題目也有長度 3 的變化（對方應得不好，提早被殺）。

`nextMoves(lines, played)` 在所有以 `played`（這一題已經走過的著法）開頭的變化裡，列出下一步可以走的著法，回傳 `Map<著法, 走了之後最長還要幾步>`：

```typescript
const lines = ['d9d0 e1d0 i3h1', 'd9d0 f0f1 i3h1'];
nextMoves(lines, []);                  // { d9d0 → 2 }
nextMoves(lines, ['d9d0']);            // { e1d0 → 1, f0f1 → 1 }
nextMoves(lines, ['d9d0', 'e1d0']);    // { i3h1 → 0 }
```

| 用途 | 做法 |
| ---- | ---- |
| 玩家這一步對不對 | `nextMoves(lines, played).has(move)`（直接將死、困斃的不用查，先判過關） |
| 對方應著 | 取值最大的，也就是撐最久的防守 |
| 提示 | 取值最小的，也就是最快取勝的一步：`selectPiece()` 選好那顆棋，用 `moveNotation()` 轉成中式記譜 |
| 還剩幾步 | `movesLeft(puzzle)`：`puzzle.moves - Math.ceil(played.length / 2)`；「走對了，還剩 N 步。」與走過之後的題目目標都用它 |

全部 75 題共 4232 條變化，單題最多 1945 條；`nextMoves()` 每次線性掃過這一題的 `lines`。

### 進度儲存

localStorage 的 `chess-endgame`（`endgame-utils.ts` 的 `loadEndgameProgress()`／`saveEndgameProgress()`），不經過 `shared/utils/records.ts`：

```json
{ "solved": ["ccpd-endgame-10-p24", "basic-1"], "current": "ccpd-endgame-13-p4", "kind": "basic", "kindCurrent": { "basic": "basic-2" } }
```

- `solved` 是三種題共用的過關 id（id 不重複）。記 id 不記題號，題庫重新排序後進度還在；認不得的 id 也保留，只是不計入畫面上的題數。
- `current` 是殺局停的那一題（意義和只有一種題的舊版相同）；`kind` 是上次停在哪個種類，`kindCurrent` 是其他種類各自停的題。舊進度沒有後兩欄，讀進來就是殺局。
- 寫入：`loadPuzzle()`（進入殘局、換題、重來）與過關時。讀取：只在第一次載入題庫時讀一次；之後重進殘局沿用記憶體裡的 `solvedIds`、種類與各種類停的題。
- 讀寫都包在 try/catch 裡，沒有 localStorage（預先渲染、無痕模式）時從頭開始，這次開啟期間的進度仍留在記憶體裡。
- 玩法與主題篩選本身不記：重新整理後回到預設的「電腦」，再點「殘局」會回到上次那一題且篩選為「全部」；單純切換雙人／電腦／殘局期間，篩選保留在元件記憶體。

### 來源與授權

殺局的題庫分兩部分、兩種授權（少子殺局是本站自編；得子的來源另見本節最後）：

- **題目**（局面、限制手數、主題、難度、出處）：Chinese Chess Practical Dataset (CCPD)，Copyright (c) 2026 Yu-Han Tseng；署名 Yu-Han Tseng and Bo-Nian Chen (2026)；CC BY 4.0。
- **答案樹**（`lines`，全部必勝變化）：xiangqi-coach 從 CCPD 截取局面後以引擎重建，MIT 授權（Copyright (c) 2026 Amadeus and Xiangqi Coach contributors；Copyright (c) 2026 XiangqiNotebook Contributors）。

**得子**（`tactic-puzzles.ts`）只取用 CCPD 的局面（CC BY 4.0，經截取局面），答案（`lines`）、主題、難度與 `gain` 都由本站計算或標示，不掛 xiangqi-coach；題目清單頁尾（得子）寫「局面取自 CCPD（Yu-Han Tseng、Bo-Nian Chen，2026，CC BY 4.0，經截取局面），答案由本站計算（授權全文）」並連到授權檔。

完整的出處、本站的修改與 MIT 授權全文見 [`endgame/README.md`](endgame/README.md)。

畫面上的標示有兩處：題目清單彈窗的頁尾（`endgame/puzzle-list/puzzle-list.html`，依正在看的種類換內容）、規則彈窗（`gameRules`）；題庫檔 `endgame-puzzles.ts`、`tactic-puzzles.ts` 開頭的註解也有。改動題庫或版面時這些標示要留著。

殺局頁尾的「MIT 授權」、得子頁尾的「授權全文」連到網站上的授權檔 `public/licenses/endgame-puzzles.txt`（建置後在 `dist/game/browser/licenses/`，網址是網站根目錄下的 `licenses/endgame-puzzles.txt`；連結用相對路徑，跟著 `<base href>` 走）。內容分三節：一、CCPD 的署名、版權行、CC BY 4.0 連結與修改說明；二、xiangqi-coach 的兩行版權聲明與 MIT 全文；三、得子題（局面取自 CCPD、答案由本站計算、與 xiangqi-coach 無關）。和 `endgame/README.md` 一致。建置時註解會被拿掉、README 不會部署，MIT 要求附上的版權聲明與許可文字靠這個檔跟著網站出去。UTF-8，開頭加 BOM：`ng serve` 回的 `text/plain` 沒有宣告編碼，沒有 BOM 時 Chrome 會當成 Big5 顯示亂碼；建置後的伺服器回 `text/plain; charset=utf-8`，有沒有 BOM 都正常。

### 重新產生題庫

`endgame-puzzles.ts` 是轉檔腳本的輸出，不要手動編輯。來源是 xiangqi-coach 的 `server/ccpd-puzzles.json`，腳本在版控內（輸入檔、版本、用法寫在腳本開頭）：

```bash
python3 scripts/endgame/convert-puzzles.py <ccpd-puzzles.json 的路徑> src/app/chinese-chess/endgame/endgame-puzzles.ts
# 印出：題數、一步殺題數、解法總條數（目前是 75 10 4232）
npm test
```

腳本做的事：

1. 讀 JSON 的 `puzzles`，依 `(maxPlayerMoves, rating, id)` 由小到大排序。每一題的 `goal` 必須是 `mate`。
2. 欄位對應：

   | 輸出 | 來源 |
   | ---- | ---- |
   | `id` | `id` |
   | `theme` | `theme` 轉繁體：车马→車馬、马炮→馬炮、车炮→車炮、炮兵→炮兵、车兵→車兵、马兵→馬兵、双炮→雙炮 |
   | `level` | `difficulty` 轉繁體：入门→入門、基础→基礎、进阶→進階 |
   | `fen`、`first` | `fen` 以空白分成兩段：第一段是 `fen`；第二段 `r`→`'red'`、`b`→`'black'` |
   | `moves` | `maxPlayerMoves` |
   | `lines` | `solutions` 的每一條著法陣列用空格接起來 |
   | `source` | `source.path` + `#` + `source.sourcePly` |

   其他欄位（包含排序用的 `rating`）不保留。
3. 檔頭註解分開寫題目（CCPD，CC BY 4.0）與答案樹（xiangqi-coach，MIT）的版權聲明與修改說明，並帶入 JSON 的 `commit`（CCPD 的 commit）與 `version`；接著 `import type { EndgamePuzzle }`，再把陣列以 JSON 輸出成 `ENDGAME_PUZZLES`。

重新產生後跑 `npm test`：`endgame/endgame-puzzles.spec.ts` 用本站的規則把每一條 `lines` 重播一遍（每一步合法、輪到的一方正確、最後一步之後對方被將死或困斃，不是吃王或王見王），再確認正式建置通過。題目數量或分組有變時，同步更新本節、該測試的總數與 `CLAUDE.md` 的題數。

## UI/UX 設計

全站共用「木作遊戲櫃」設計系統，規格見 `docs/design-system.md` 3.4 節。

### 版面

```
┌ 木框 ─────────────────────────────────┐
│ [雙人][▓電腦▓][殘局]       [↶][◷12][⟲] │  操作列：玩法｜悔棋、棋譜、重新開始（圖示鈕）
│ ● 你執紅先走。   [難度：中等][改執黑]   │  訊息列：小棋子表示輪到哪一方＋提示或勝負；對電腦時右側是難度，開局多一顆換邊
│ ╔ 紙面 ════════════════════════════╗   │
│ ║ 1 2 3 … 9       （黑方路數，桌機）   ║   │
│ ║ 棋盤：一張 SVG 畫格線，90 顆按鈕    ║   │
│ ║ 九 八 七 … 一   （紅方路數，桌機）   ║   │
│ ╚══════════════════════════════════╝   │
└────────────────────────────────────────┘

殘局時上面兩列換成：
│ [雙人][電腦][▓殘局▓]   [←][⊞ 選題 3/75][→] │  操作列：玩法｜上一題、選題（320px 窄螢幕縮為 [⊞ 3/75]）、下一題
│ ● 殺局・馬炮：紅先，3 步內取勝  [提示][重來] │  訊息列：題目目標、對錯回饋、提示；過關後是〔重來〕〔下一題〕
```

- **格距**：`.layout` 上的 `--cell`，最大 52px，用共用的 `board-fit` 同時受視窗寬、高限制，整個棋盤（含紅方底線）不用捲動
- **上方只有兩列**：三種玩法都是操作列＋訊息列，控制項高度跟全站一樣是 `--control-h`（36px）；切換玩法時棋盤位置不變
- **格線**：一張 inline SVG（`viewBox="0 0 8 9"`），含九宮斜線與炮位、兵位的小 L 角；線寬固定 1.5px
- **點擊區**：每個交叉點都是格距 × 格距的按鈕，`aria-label` 以紅方視角唸位置（例如「紅炮，二路三」）
- **路數**：只在桌機顯示；黑方 1～9、紅方一～九，各自由右往左數，和棋譜一致。翻轉時（對電腦執黑、殘局黑先）上下對調，畫面排列剛好不變

### 棋子與標示

| 狀態 | 樣式 |
| ---- | ---- |
| 棋子 | 圓形，`sand-hi` 表面，2px 斜面，距外緣 3px 一圈細圈，楷體；紅方 `piece-red`、黑方 `ink` |
| 選中 | 斜面反轉，2px 墨色外圈 |
| 可走的空位 | 10px 木色實心點 |
| 提示落點（殘局） | 朱砂虛線圈；吃子時圈在被吃的子上 |
| 可吃的子 | 2px 朱砂外圈 |
| 上一步 | 起點與終點各四個墨色小角 |

### 訊息列

| 狀態 | 文字 |
| ---- | ---- |
| 開局 | 紅方先走，點棋子再點落點。／對電腦：你執紅先走。＋〔難度：中等〕〔改執黑〕 |
| 執黑開局 | 輪到你，電腦：炮二平五＋〔難度：中等〕〔改執紅〕 |
| 一般 | 輪到黑方，上一步：炮二平五（對電腦：輪到你，上一步：…＋〔難度：中等〕） |
| 將軍 | 黑方被將軍！／被將軍了，要先解將。（朱砂色） |
| 電腦思考 | 電腦思考中… |
| 結束 | 紅方勝：將死對方（綠色；對電腦輸時朱砂色）＋〔再來一局〕 |

〔難度：中等〕寫的是目前的難度，按一下換下一個。

殘局的訊息列（`endgameMessage()`）：

| 狀態 | 文字 | 右側按鈕 |
| ---- | ---- | ---- |
| 載入題庫 | 載入題目中…（棋盤沿用原本的對局與方向） | —（按〔重試〕後的載入中：停用樣式的〔重試〕，`aria-disabled`） |
| 載入失敗 | 題庫載入失敗，請檢查網路後再試。（朱砂色；棋盤清空，上一題／選題／下一題停用） | 〔重試〕 |
| 重試仍失敗 | 還是載入不了，請重新整理頁面。（朱砂色） | 〔重新整理〕 |
| 離線時失敗 | 目前離線，連上網路後再按重試。（朱砂色；不累計失敗次數） | 〔重試〕 |
| 題目 | 殺局・車馬：紅先，3 步內取勝（依題目顯示 `{種類}・{主題}` 與紅／黑先）；走過之後是「殺局・車馬：紅先，還剩 2 步」 | 〔提示〕〔重來〕 |
| 提示 | 提示：前車平五（棋盤上選好那顆棋，只用朱砂虛線圈標出該走到的一點） | 〔提示〕〔重來〕 |
| 走對 | 走對了，還剩 2 步。（綠色） | 〔提示〕〔重來〕 |
| 走錯（退回前） | 這步不在解法裡。（朱砂色；棋子還在走錯的位置，約 0.9 秒） | 〔提示〕〔重來〕 |
| 走錯（退回後） | 這步不在解法裡，已退回。（朱砂色；留到下一個動作） | 〔提示〕〔重來〕 |
| 點到不能走的位置 | 這步不能走，請重新選一顆棋子。 | 〔提示〕〔重來〕 |
| 過關 | 過關！（綠色） | 〔重來〕〔下一題〕 |
| 最後一題過關 | 過關！這是最後一題。（綠色） | 〔重來〕 |

對方應著、走錯等待退回的期間，〔提示〕停用、棋盤不能點。殘局的訊息列不顯示「上一步」與「將軍！」。

優先順序是載入失敗、過關、`endgameNote`（提示、走對、走錯）、`feedback`（點到不能走的位置）、題目目標。玩家每點一次棋盤就先清掉 `endgameNote` 與 `feedback`，所以新的動作一定蓋掉舊的訊息；走錯那一句短到 320px 寬加回合圓點也在兩行內、360px 和圓點同一行。

### 棋譜

- 紙底彈窗，每回合一列「1. 炮二平五　馬八進七」
- 紅方那一步用紅字，最新一列砂色底

## 技術細節

### 效能優化

1. **OnPush 變更檢測** - 只在 Signal 變化時檢測
2. **Computed Signals** - 自動記憶化，避免重複計算
3. **Alpha-Beta 剪枝** - 減少搜尋節點數
4. **殘局題庫延遲載入** - `endgame-puzzles.ts`（約 145KB）用動態 import，第一次進殘局才下載；載入失敗可重試，重試仍失敗改給重新整理

合法落點不快取：只在玩家點棋子時算一次，幾微秒，快取的維護成本比省下的多（見「遊戲服務」）。

### 建置預算

`angular.json` 的 `anyComponentStyle` 預算是警告 8kB、錯誤 12kB（加入殘局模式時由 6kB／8kB 調高）。這個設定全專案的元件共用。

### 測試

`npm test`（Jest）。象棋相關的測試都放在被測檔案旁邊：

| 檔案 | 內容 |
| ---- | ---- |
| `chinese-chess.service.spec.ts` | 帥將落點（被仕擋住、卒貼身時的逃路）、換了盤面不會拿到舊落點；對照用的合法棋是獨立算法（在複製的棋盤上走一步，再問 `isInCheck`、`wouldKingsFaceEachOther`） |
| `utils/chinese-chess-notation.spec.ts` | 記譜：紅黑基本寫法、前／後（第 67、74、63、42 題的提示）、三顆與四五顆兵 |
| `chinese-chess.spec.ts` | 元件：進出殘局保存對局（含輪到電腦時接著想、題庫載入中就離開、載入失敗後離開、雙人進殘局後從「電腦」離開時電腦接著走、執黑時載入中與還原後的棋盤方向）、題庫載入失敗與重試（重試仍失敗改成重新整理、離線時不累計也不給重新整理、顯示重新整理後才斷線、題庫資料有問題或是空的也走失敗流程、重試中與成功後的焦點、晚到的舊失敗不算）、進度只讀一次、提示選子、走錯訊息（退回前後兩句）、新動作蓋掉舊訊息、還剩 N 步、過關後焦點、換題與重來後焦點交給棋盤、種類切換（三種：題數、範圍內上下題、訊息列、出處）、得子（走完解法末端或途中將死過關、走錯退回、過關後棋盤停用、「過關！得車」）、過關訊息（殺局將死／困斃、少子殺局殺法名稱）、只瀏覽不選題就關掉時什麼都不變、各種類記住目前題、舊進度相容、少子殺局沒題目與載入失敗、主題篩選（5 顆動態題數、範圍內上下題、空步數分組隱藏、不寫入 localStorage）、得子依得到的子篩選（4 顆、題數從 gain 算、換種類回到「全部」、只瀏覽不生效）、切進殘局自動開題目清單（捲到目前題、Esc／選題關閉焦點回選題鈕、不重複打開、載入中切走或已有其他彈窗時不自動開） |
| `endgame/endgame-utils.spec.ts` | FEN、ICCS、解法樹、主題篩選計算、依種類的篩選（得子依 gain）、進度讀寫 |
| `endgame/endgame-puzzles.spec.ts` | 用本站規則重播殺局 75 題、4232 條解法（約 1 秒） |
| `endgame/tactic-puzzles.spec.ts` | 得子：重新解每一題、答案樹和題庫一字不差、每條解法用本站規則重播都合法、終點規則（吃子或走完對方無棋可走）、困斃算輸、題數與分布（歸資料端） |
| `endgame/ccpd-parser.spec.ts` | CCPD 棋譜解析：75/75 驗收（fixture 在 `ccpd-parser.fixtures.ts`，不依賴 docs/）（歸資料端） |
| `endgame/basic-mate-puzzles.spec.ts` | 少子殺局：重播全部解法、答案樹與解題器一致、沒有更快的殺法、id 不重複、`pattern` 與 `source`（「本站自編・」＋殺法名）一致、同名殺法的終局型（紅方子力與相對黑將的位置，含鏡像）不重複、第一步正解唯一（重播程式在 `endgame/replay-line.ts`） |

元件測試從 DOM 點擊驅動，計時器用 `fakeAsync`／`tick`；元件要在測試自己的 `fakeAsync` 裡建立，計時器才會被推進。題庫載入、重新整理、有沒有網路都用 `InjectionToken` 注入（`ENDGAME_PUZZLE_LOADER`、`PAGE_RELOAD`、`IS_ONLINE`，定義在 `chinese-chess.ts`，附 factory），測試用 `providers` 換成成功、失敗或等待中的載入函式、`jest.fn()` 與可以切換的連線狀態，不改元件的私有欄位；三個 factory 的預設值另有一個頂層 describe 測（真的動態載入三種題庫、呼叫 `location.reload`、讀 `navigator.onLine`，沒有 `defaultView` 時不丟例外）。電腦走子在 `setTimeout` 裡用原生 `await` 等引擎，fakeAsync 推不動，「從電腦離開時電腦接著走」那一條用真的計時器（約 0.6 秒）。

核心邏輯都是純函數，易於單元測試：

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
| AI 系統      | 無    | 無          | 無        | 有（XQWLight） |
| 使用 Service | 有    | 有          | 有        | 有            |
| Signal-based | 是    | 是          | 是        | 是            |
| OnPush       | 是    | 是          | 是        | 是            |
| 純函數設計   | 是    | 是          | 是        | 是            |
| SSR 支援     | 是    | 是          | 是        | 是            |
| 開局庫       | 無    | 無          | 無        | 有            |

## 未來改進方向

- [ ] 支援線上對戰（WebSocket）
- [x] 加入殘局練習模式（見「殘局模式」）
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
- [Chinese Chess Practical Dataset (CCPD)](https://github.com/Yvonne761/Chinese-Chess-Practical-Dataset) - 殘局題目的來源，CC BY 4.0
- [xiangqi-coach](https://github.com/Amadeus-ddc/xiangqi-coach) - 殘局答案樹（`ccpd-puzzles.json`），MIT
- [Angular 最佳實踐](https://angular.dev/best-practices)
- [Angular Signals 指南](https://angular.dev/guide/signals)
