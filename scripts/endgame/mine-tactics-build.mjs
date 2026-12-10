// mine-tactics.mjs --build：從 verified.jsonl 挑題、寫出 tactic-puzzles.ts（用法見 mine-tactics.mjs 檔頭）
import { readFileSync, writeFileSync } from 'node:fs';

const FOLDER = { 中局: 'mid', 全盤戰術: 'tac', 對局: 'game', 開局: 'open' };
const TYPE_NAME = { rook: '車', horse: '馬', cannon: '炮' };
// 要和 endgame-utils.ts 的 TACTIC_GAINS 一致（畫面的篩選用同一份；.mjs 不好 import，所以這裡另寫）
const GAINS = ['車', '馬', '炮'];
const GAIN_VALUE = { 車: 9, 炮: 5, 馬: 4 }; // 和 tactic-solver.ts 的 PIECE_VALUE 一致
const ORDER = ['rook', 'horse', 'cannon'];

/** 配額：1 步 8 題（純白吃最多 3 題）、2 步 18 題 */
const QUOTA = { 1: 8, 2: 18 };
const MAX_PURE = 3;
const MAX_LINES = 50;

const HEADER = `// 得子題庫（自動產生，請勿手動編輯；產生方式見 scripts/endgame/mine-tactics.mjs 檔頭）
//
// 局面：Chinese Chess Practical Dataset (CCPD) 的實戰棋譜走到 source 那一手之後的局面
//   Copyright (c) 2026 Yu-Han Tseng
//   署名：Yu-Han Tseng and Bo-Nian Chen (2026), Chinese Chess Practical Dataset (CCPD)
//   https://github.com/Yvonne761/Chinese-Chess-Practical-Dataset （commit 368a47a947773dd8692c026e286dd19b6277b993）
//   授權：CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
//   本站的修改：從棋譜截取局面（source 是「CCPD 內的檔案路徑#走了幾手」）、主題與難度由本站標示。
//
// 答案（lines）：本站以自己的規則程式窮舉計算（tactic-solver.ts），沒有使用外部引擎或外部答案。
//   「得子」＝玩家 N 步內，不論對方怎麼應，走完最後一步、雙方把能吃的子吃完之後，子力淨賺至少 3 分
//   （車 9、炮 5、馬 4、士象 2、兵 1、過河兵 2）；N 步內有殺法的局面不收。
//   已知限制：吃子延伸只看吃子，看不到更遠的反擊。
//
// fen：棋子擺法（大寫紅方）；first：先走的一方；moves：玩家幾手內得子；gain：得到的子
// lines：所有達標變化，每條是以空格分開的 ICCS 著法（a–i 為紅方視角由左到右，0–9 由紅方底線往上），
//        玩家與對方輪流，最後一步是玩家的吃子，或走完讓對方無棋可走（將死、困斃）；source：CCPD 內的檔案路徑#截取的手數
import type { EndgamePuzzle } from './endgame.interface';

export const TACTIC_PUZZLES: readonly EndgamePuzzle[] = `;

function theme(row) {
  const types = ORDER.filter((t) => row.mineTypes.includes(t));
  const count = (t) => row.mineTypes.filter((x) => x === t).length;
  if (types.length === 2) return types.map((t) => TYPE_NAME[t]).join('');
  if (types.length === 1) return (count(types[0]) > 1 ? '雙' : '單') + TYPE_NAME[types[0]];
  return types.length ? '綜合' : '兵卒';
}

/** 深 2 反擊檢查：每條解法走完後，對方、玩家各再走一手（全寬），再做吃子延伸，最差淨賺不能低於 gain 分值 - 1 */
async function makeDeepCheck(loadModule) {
  const S = await loadModule('src/app/chinese-chess/endgame/tactic-solver.ts');
  const U = await loadModule('src/app/chinese-chess/endgame/endgame-utils.ts');
  const P = await loadModule('src/app/chinese-chess/endgame/ccpd-parser.ts');
  const other = (c) => (c === 'red' ? 'black' : 'red');
  const apply = (board, piece, to) => {
    const from = piece.position, taken = board[to.y][to.x];
    board[to.y][to.x] = piece; board[from.y][from.x] = null; piece.position = to;
    return () => { board[from.y][from.x] = piece; board[to.y][to.x] = taken; piece.position = from; };
  };
  const search = (board, side, player, depth) => {
    if (depth === 0) return S.settledMaterial(board, side, player);
    const moves = S.legalMoves(board, side);
    if (!moves.length) return side === player ? -1000 : 1000;
    const values = moves.map(({ piece, to }) => {
      const undo = apply(board, piece, to);
      const value = search(board, other(side), player, depth - 1);
      undo();
      return value;
    });
    return side === player ? Math.max(...values) : Math.min(...values);
  };
  return (row) => {
    const start = U.boardFromFen(row.fen, 'd');
    const base = S.material(start, row.first);
    const seen = new Set();
    let worst = Infinity;
    for (const line of row.lines) {
      const { board } = S.playLine(start, row.first, line, base);
      const fen = P.boardToFen(board);
      if (seen.has(fen) || !S.legalMoves(board, other(row.first)).length) continue;
      seen.add(fen);
      worst = Math.min(worst, search(board, other(row.first), row.first, 2) - base);
    }
    return worst >= GAIN_VALUE[row.gainPiece] - 1;
  };
}

export async function build({ VERIFIED, OUTPUT, loadModule }) {
  const deepOk = await makeDeepCheck(loadModule);
  const rejected = new Set();
  const rows = readFileSync(VERIFIED, 'utf8').trim().split('\n').map((l) => JSON.parse(l))
    .filter((r) => r.source.split('/')[0] in FOLDER && GAINS.includes(r.gainPiece) && r.lines.length <= MAX_LINES
      // gain 要名副其實：最差那條解法的淨賺至少是那顆子的分值減 1（得車 ≥ 8、得炮 ≥ 4、得馬 ≥ 3），不符合的直接不收
      && r.minGain >= GAIN_VALUE[r.gainPiece] - 1);
  const picked = [];
  const usedFiles = new Set();
  const tally = {};
  const bump = (key) => (tally[key] = (tally[key] ?? 0) + 1);
  const stage = (r) => (r.pieces <= 20 ? 'end' : 'mid');

  const base = (r) => {
    let s = 0;
    if (r.moves === 2) s += (r.firstCapture ? 0 : 3);
    if (r.firstMoves.length === 1) s += 2;
    if (r.actualInFirst) s += 1;
    if (r.moves === 1 && !r.pure) s += 2;
    return s;
  };
  const penalty = (r) =>
    ['g' + r.gainPiece, 's' + r.first, 'p' + stage(r), 't' + theme(r), 'k' + r.moves + r.gainPiece].reduce((a, k) => a + (tally[k] ?? 0) * 1.5, 0);

  for (const moves of [2, 1]) {
    for (let i = 0; i < QUOTA[moves]; i++) {
      let best = null, bestScore = -Infinity;
      for (const r of rows) {
        if (r.moves !== moves || rejected.has(r)) continue;
        const file = r.source.split('#')[0];
        if (usedFiles.has(file)) continue;
        if (moves === 1 && r.pure && picked.filter((p) => p.moves === 1 && p.pure).length >= MAX_PURE) continue;
        // 決定性的小擾動，讓同分時不總是挑檔名最前面的
        const jitter = ((r.source.length * 31 + r.fen.length * 7) % 10) / 100;
        const score = base(r) - penalty(r) + jitter;
        if (score > bestScore) { bestScore = score; best = r; }
      }
      if (!best) break;
      // 深 2 反擊檢查不過的不收（只對入選的候選跑，省時間）
      if (!deepOk(best)) { rejected.add(best); i--; continue; }
      picked.push(best);
      usedFiles.add(best.source.split('#')[0]);
      for (const k of ['g' + best.gainPiece, 's' + best.first, 'p' + stage(best), 't' + theme(best), 'k' + best.moves + best.gainPiece]) bump(k);
    }
  }

  const ids = new Set();
  const puzzles = picked
    .sort((a, b) => a.moves - b.moves || a.source.localeCompare(b.source))
    .map((r) => {
      const [path, ply] = r.source.split('#');
      const parts = path.split('/');
      const num = String(Number(parts.at(-1).replace('.pgn', '')));
      let id = `ccpd-tactic-${FOLDER[parts[0]]}-${num}-p${ply}`;
      for (let n = 2; ids.has(id); n++) id = `ccpd-tactic-${FOLDER[parts[0]]}-${num}-p${ply}-${n}`;
      ids.add(id);
      const level = r.moves === 1 ? '入門' : r.firstCapture || r.firstMoves.length > 1 ? '基礎' : '進階';
      return { id, theme: theme(r), level, fen: r.fen, first: r.first, moves: r.moves, lines: r.lines, gain: r.gainPiece, source: r.source };
    });
  writeFileSync(OUTPUT, HEADER + JSON.stringify(puzzles, null, 1) + ';\n');
  console.log(puzzles.length, '題；', JSON.stringify(tally));
}
