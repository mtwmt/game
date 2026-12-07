# 殘局題庫：來源與授權

`endgame-puzzles.ts` 的 75 道殘局題不是本站原創。它有兩個來源、兩種授權，分開說明：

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
- `endgame-puzzles.ts` 開頭的註解
- 本檔案

改動題庫、版面或重新產生題庫時，這些標示要保留；改了本檔的出處、修改說明或 MIT 全文，授權檔也要跟著改（授權檔是 UTF-8，開頭要保留 BOM，沒有宣告編碼的伺服器才不會顯示成亂碼）。

## 授權範圍

上面的標示只針對題庫資料（`endgame-puzzles.ts`）。同資料夾的 `endgame-utils.ts`、`endgame.interface.ts`、`puzzle-list/` 與各個測試是本站自己寫的程式，不是改編自上述來源。

原作者與 xiangqi-coach 的作者並未為本站或這份改編背書。
