# 殘局題庫：來源與授權

`endgame-puzzles.ts` 的 75 道殘局題不是本站原創。它有兩個來源、兩種授權，分開說明（「得子」題 `tactic-puzzles.ts` 只用 CCPD 的局面、答案由本站計算，不用 xiangqi-coach，見最後的「得子」一節）：

| 部分 | 內容 | 來源 | 授權 |
| --- | --- | --- | --- |
| 題目 | 局面（`fen`、`first`）、限制手數（`moves`）、主題、難度、出處（`source`） | CCPD 的實戰棋譜 | CC BY 4.0 |
| 答案樹 | 每一題的全部必勝變化（`lines`） | xiangqi-coach 重建 | MIT |

## 題目：CCPD（CC BY 4.0）

- **名稱**：Chinese Chess Practical Dataset (CCPD)
- **版權**：Copyright (c) 2026 Yu-Han Tseng
- **署名**：Yu-Han Tseng and Bo-Nian Chen (2026), Chinese Chess Practical Dataset (CCPD)
- **出處**：https://github.com/Yvonne761/Chinese-Chess-Practical-Dataset
- **使用的版本**：commit `368a47a947773dd8692c026e286dd19b6277b993`
- **授權**：Creative Commons Attribution 4.0 International (CC BY 4.0)
  https://creativecommons.org/licenses/by/4.0/

局面是從 CCPD 的棋譜截取的（截取由 xiangqi-coach 完成，見下一節）。每一題的 `source` 欄位記著它在 CCPD 裡的位置，格式是「檔案路徑#截取的手數」，例如 `Dataset/殘局/00000010.pgn#24`。75 題來自 CCPD 的兩個資料夾：`Dataset/殘局/` 35 題（id 以 `ccpd-endgame-` 開頭）、`Dataset/殺局_殺法_練習題/` 40 題（id 以 `ccpd-tactics-` 開頭）。

### 本站對題目做的修改（CC BY 4.0 要求標示）

1. 每一題只保留局面、限制手數、主題、難度、出處與 id，其他欄位不保留。
2. 主題與難度的文字由簡體轉為繁體（例如「车马」改為「車馬」、「入门」改為「入門」）。
3. 依限制手數與難度重新排序（一步殺、兩步殺、三步殺；同一組內依來源的難度評分 `rating` 由低到高）。
4. 格式改寫成 TypeScript：局面只留 FEN 的棋子擺法，先走的一方另存成 `first`。

局面本身沒有更動。

## 答案樹：xiangqi-coach（MIT）

- **專案**：https://github.com/Amadeus-ddc/xiangqi-coach
- **檔案**：`server/ccpd-puzzles.json`（版本 `2026-10-12.1`）
- **xiangqi-coach 做的事**：從 CCPD 的棋譜截取局面，以引擎用 AND/OR 窮舉重建每一題在限制手數內的全部必勝變化。
- **本站的修改**：每一條變化由著法陣列改寫成以空格分開的 ICCS 字串；著法內容沒有更動。

### MIT 授權全文

```
MIT License

Copyright (c) 2026 Amadeus and Xiangqi Coach contributors
Copyright (c) 2026 XiangqiNotebook Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## 重新產生題庫

轉檔腳本在版控內：`scripts/endgame/convert-puzzles.py`（輸入檔、版本、用法寫在腳本開頭）。

```bash
python3 scripts/endgame/convert-puzzles.py <ccpd-puzzles.json 的路徑> src/app/chinese-chess/endgame/endgame-puzzles.ts
npm test
```

- 腳本會連同上面兩段版權聲明一起寫出檔頭，不要手動刪掉。
- `npm test` 裡的 `endgame-puzzles.spec.ts` 會用本站自己的規則把每一條解法重播一次：每一步都是合法棋、輪到的一方正確、最後一步之後對方被將死或困斃。換了來源版本時，更新上面的 commit 與版本號。

## 標示的位置

- 題目清單彈窗的頁尾（`endgame/puzzle-list/puzzle-list.html`；從其他玩法切進殘局自動打開，或按操作列「選題」打開，關閉後焦點回到選題鈕）：CCPD（含 CC BY 4.0 連結）與 xiangqi-coach（「MIT 授權」連到下面的授權檔）
- 網站上的授權檔 `public/licenses/endgame-puzzles.txt`（部署後在網站根目錄的 `licenses/endgame-puzzles.txt`）：本檔的 CCPD 署名、版權行、CC BY 4.0 連結、修改說明，以及 xiangqi-coach 的兩行版權聲明與 MIT 全文，純文字。建置時註解會被拿掉、本檔不會部署，MIT 要求的版權聲明與許可文字靠它跟著網站出去
- 規則彈窗（`chinese-chess.ts` 的 `gameRules`）
- 「得子」題的標示：題目清單頁尾「局面取自 CCPD（Yu-Han Tseng、Bo-Nian Chen，2026，CC BY 4.0，經截取局面），答案由本站計算（授權全文）。」；`tactic-puzzles.ts` 檔頭（CCPD 署名、版權行、commit、CC BY 4.0、修改說明、答案由本站計算）；`ccpd-parser.fixtures.ts` 檔頭（CCPD 片段的出處與授權）；授權檔 `public/licenses/endgame-puzzles.txt` 的第三節
- `endgame-puzzles.ts` 開頭的註解
- 本檔案

改動題庫、版面或重新產生題庫時，這些標示要保留；改了本檔的出處、修改說明或 MIT 全文，授權檔也要跟著改（授權檔是 UTF-8，開頭要保留 BOM，沒有宣告編碼的伺服器才不會顯示成亂碼）。

## 授權範圍

上面的標示只針對題庫資料（`endgame-puzzles.ts`；`tactic-puzzles.ts` 的授權見「得子」一節）。同資料夾的 `basic-mate-puzzles.ts`（見下一節）、`endgame-utils.ts`、`endgame.interface.ts`、`mate-solver.ts`、`tactic-solver.ts`、`tactic-mine.ts`、`ccpd-parser.ts`、`puzzle-list/` 與各個測試是本站自己寫的，不是改編自上述來源。例外是 `ccpd-parser.fixtures.ts`：它是 CCPD 棋譜開頭的片段（CC BY 4.0），不是本站原創，檔頭有出處、授權與修改說明。

原作者與 xiangqi-coach 的作者並未為本站或這份改編背書。

## 少子殺局

`basic-mate-puzzles.ts` 是本站自編的另一種題：雙方合計 3 到 7 顆子的基本殺法（馬後炮、重炮、白臉將、悶宮、臥槽馬、掛角馬、釣魚馬、雙車錯、天地炮、二鬼拍門、困斃、大膽穿心、鐵門栓、八角馬、車兵殺），限定 1 到 3 步將死或困斃對方。上面的 CCPD、xiangqi-coach 授權與它無關。

- **題目來源**：本站自編。用 `scripts/endgame/find-basic-mates.mjs` 在指定的子力與範圍內擺子、以本站規則篩選，再人工核對終局殺法（basic-1、basic-2 是直接擺的）；沒有抄現代棋書或網站的題目與編排，沒有下載題庫或引擎。殺法名稱是象棋的通用術語。
- **殺法名稱**：每題的 `pattern` 是殺法名稱（過關訊息「過關！馬後炮」用），`source` 是「本站自編・」加同一個名稱。
- **終局型**：同一個殺法名稱可以有幾題（例如一步版和三步版），但終局不能是同一型。`basic-mate-puzzles.spec.ts` 比對每條最長防守走完後紅方各子（含帥）的兵種與相對黑將的位置，左右鏡像算同一型；它只擋得住換個位置或左右翻過來的重複，殺法是不是同一型仍要看終局盤面。
- **殺法名稱的依據**：終局要對得上該殺法的定義才用這個名稱；對不上就改用描述性的名稱（例如 basic-14 原想叫海底撈月，但查到的定義是車炮配合成對面笑，所以叫「車兵殺」）。
- **答案樹**：和 75 題同一種意義，由 `mate-solver.ts` 以本站規則窮舉。玩家節點列出「剩餘步數內必勝」的全部著法（不只最快的），對方節點列出全部合法應著。解題器重算 75 題的結果和原答案樹 4232 條完全相同。不判長將、長捉。
- **品質門檻**：剛好 N 步取勝、第一步正解唯一、每顆子都必要（拿掉任一子就不再是同一手開始的 N 步殺）、開局雙方沒被將軍、對方有棋可走。`solve-basic-mates.mjs --build` 與 spec 檢查前兩項和後兩項；「每顆子都必要」在 `find-basic-mates.mjs` 出題時篩。

### 增改題目

改 `scripts/endgame/basic-mate-input.json`（id、主題、殺法名稱 `pattern`、步數、先走方、FEN），再產生題庫：

```bash
node scripts/endgame/solve-basic-mates.mjs "<FEN>" red 2   # 先檢查單一局面
node scripts/endgame/solve-basic-mates.mjs --build         # 重新產生 basic-mate-puzzles.ts
npm test
```

找局面用 `find-basic-mates.mjs <殺法> [要幾個] [種子] [步數] [--retro]`。不加 `--retro` 是在殺法指定的子力範圍內隨機擺子；終局條件嚴格、隨機擺子找不到時加 `--retro`：先擺出符合殺法的將死終局，再往回退 2N−1 手得到開局（天地炮、二鬼拍門這樣找到；二鬼拍門的炮架是 e 路還沒過河的黑卒，它只能直走、離不開 e 路）。兩種都再經過同樣的篩選，最長防守的終局都要符合殺法條件。

題目依步數排列。id 寫在清單裡、不會重編（玩家的過關紀錄存 id）：新題用下一個沒用過的號碼，刪掉的號碼不要再用。

## 得子

`tactic-puzzles.ts` 是第三種題：玩家 1 到 2 步內贏得對方的子。**局面取自 CCPD（CC BY 4.0，經截取局面），答案由本站自己計算，沒有用 xiangqi-coach 或任何外部引擎**；授權文字見 `public/licenses/endgame-puzzles.txt` 第三節。`source` 是「CCPD 內的檔案路徑#走了幾手」，id 是 `ccpd-tactic-<資料夾簡稱>-<檔號>-p<手數>`（mid 中局、tac 全盤戰術、game 對局、open 開局）。

### 「得子」的定義（`tactic-solver.ts`）

- **一句話**：N 步內，不論對方怎麼應，你走完最後一步、雙方把能吃的都吃完之後，淨賺至少 3 分（約一匹馬）。
- **子力分值**（`PIECE_VALUE`）：車 9、炮 5、馬 4、士象 2、兵 1、過河兵 2，將帥不計。
- **吃子延伸**（`settledMaterial`）：最後一步之後輪到對方，雙方都可以「收手」或吃子，只走吃子直到沒有划算的吃子（最多 8 手）；被將軍的一方要走所有解將著法，沒有就是被將死。所以「吃了又被吃回來」不算得子。
- **排除**：N 步內有殺法的局面（那是殺局，用 `mate-solver.ts` 查）；開局先走方被將軍或擺法不合理（`setupProblems`）；走完任何一條解法之後對方有 1 到 2 步殺。
- **終點只有兩種：吃子，或走完讓對方無棋可走（將死、困斃）**：安靜的將軍、威脅不算終點，要等吃到子才算達標；將死、困斃的終點也收進答案樹（不吃子的將死若不認，解題器會把它當成「玩家破解不了」，答案樹就錯了）。殺局排除只針對「N 步內有必殺」的局面。兵過河與否看結算當下的位置；吃子延伸中被將死或困斃算輸。
- **答案樹**：玩家節點列出全部達標著法，對方節點列出全部合法應著；對方任何一個應著能破解，這一步就不算正解。一條解法以玩家的終點著法結尾（吃子，或走完對方無棋可走；奇數步），對方在解法裡沒有應著。2 步題要求「1 步得不到」。
- **`gain`**：最差那條解法裡玩家吃到的最大一顆子（車、馬、炮），用來寫過關訊息「過關！得車」。**要名副其實**：最差那條解法的淨賺至少是那顆子的分值減 1（得車 ≥ 8、得炮 ≥ 4、得馬 ≥ 3），不符合的題直接不收（`--build` 篩選、spec 逐題檢查）；所以炮換車（淨賺 4）這種題不會出現，達標本身仍只看淨賺 ≥ 3 分。
- **已知限制**：吃子延伸只看吃子，看不到更遠的反擊（例如吃了之後被捉雙、被牽制）；殺法只查到 2 步。規則說明用一句白話帶過：「題目只算到雙方吃子的結果，更遠的反擊沒有算進去。」

### 題目怎麼挑的

1. `scripts/endgame/ccpd-scan.mjs`（解析率與 75 題驗收）、`tactic-count.mjs`：解析 CCPD 全部 58,842 份棋譜（Big5、中文記譜，解析器 `ccpd-parser.ts`，每一手用本站規則驗證），用棋譜自己篩候選局面（`tactic-mine.ts`：實戰 1 到 2 步內子力差拉開 3 分以上、之後兩手沒被吃回去），約 11 萬個、用局面去重。
2. `mine-tactics.mjs --solve`：固定亂數種子洗牌後取前 N 個候選，逐一用 `tactic-solver.ts` 解題，做殺局排除與得子後的 1 到 2 步殺檢查，輸出 `verified.jsonl`。
3. `mine-tactics.mjs --build`：從驗證過的題挑 1 步 8 題（純白吃最多 3 題）、2 步其餘，限制第一步正解最多 2 個、深 2 反擊檢查（每條解法走完後對方、玩家各再走一手，再做吃子延伸，最差淨賺要 ≥ gain 分值 − 1；只對入選的候選跑，不過的換下一個）、一份棋譜最多一題、每題最多 50 條解法，得到的子、先走方、中局殘局、主題盡量分散，寫出 `tactic-puzzles.ts`。
4. 解析器與題庫的測試都在 `npm test` 裡：`ccpd-parser.spec.ts` 把現有 75 題的 source 走到那一手，局面與先走方必須 75/75 一樣（fixture 是小型的 PGN 片段，檔頭有 CC BY 4.0 出處；測試不依賴 `docs/`）；`tactic-puzzles.spec.ts` 重新解每一題，答案樹必須和題庫一字不差，並用本站規則重播每條解法。

### 為什麼 1 到 2 步、答案樹全列

量測 3 步：一題 2 萬到 4 萬條解法、約 0.5 到 1 MB、解一題 8 到 30 秒，題庫太大、`npm test` 也無法重解，所以只做 1、2 步。2 步題平均約 55 條、約 3 KB，解一題不到 0.1 秒。

### 重新出題

```bash
node scripts/endgame/tactic-count.mjs            # 需要 CCPD 資料集，放在 .data/ccpd/ 或用 CCPD_DIR 指定（不在版控內）
node scripts/endgame/mine-tactics.mjs --solve --limit 4000
node scripts/endgame/mine-tactics.mjs --build
npm test
```
