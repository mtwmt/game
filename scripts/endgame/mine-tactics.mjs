// 得子題出題腳本：候選局面 → 解題器驗證 → 挑題 → 寫出 tactic-puzzles.ts
//
// 前置：node scripts/endgame/tactic-count.mjs   （解析 CCPD、依棋譜篩候選，輸出 candidates.jsonl）
//   1) node scripts/endgame/mine-tactics.mjs --solve [--limit 4000]   洗牌（固定種子）後取前 N 個候選逐一解題、做安全檢查，輸出 verified.jsonl
//   2) node scripts/endgame/mine-tactics.mjs --build    從 verified.jsonl 挑 24～30 題，寫出 tactic-puzzles.ts
//   3) npm test    tactic-puzzles.spec.ts 會重新解每一題，答案樹必須和題庫一字不差
//
// 得子的定義見 tactic-solver.ts 檔頭與 docs/ui-review/r-1210/reports/tac-data.md 的 A2。
// 驗證項目：先走方沒被將軍且擺法合理（setupProblems）；N 步內沒有殺法；
//   每條解法走完之後對方沒有 1 到 2 步殺；第一步正解最多 2 個；
//   gain 是最差那條解法裡玩家吃到的最大一顆子，必須是車、馬、炮；--build 再要求淨賺 ≥ 該子分值 - 1（名副其實）。
import { readFileSync, writeFileSync, appendFileSync, existsSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadModule } from './ccpd-scan.mjs';

const root = new URL('../../', import.meta.url);
const path = (relative) => fileURLToPath(new URL(relative, root));
const DIR = path('docs/ui-review/r-1210/tac-data/');
const CANDIDATES = DIR + 'candidates.jsonl';
const VERIFIED = DIR + 'verified.jsonl';
const OUTPUT = path('src/app/chinese-chess/endgame/tactic-puzzles.ts');

const SYMBOL = { rook: '車', cannon: '炮', horse: '馬', advisor: { red: '仕', black: '士' }, elephant: { red: '相', black: '象' }, soldier: { red: '兵', black: '卒' } };
const name = (piece) => {
  const s = SYMBOL[piece.type];
  return typeof s === 'string' ? s : s[piece.color];
};

async function solveAll() {
  const solver = await loadModule('src/app/chinese-chess/endgame/tactic-solver.ts');
  const mate = await loadModule('src/app/chinese-chess/endgame/mate-solver.ts');
  const utils = await loadModule('src/app/chinese-chess/endgame/endgame-utils.ts');
  const parser = await loadModule('src/app/chinese-chess/endgame/ccpd-parser.ts');
  if (existsSync(VERIFIED)) unlinkSync(VERIFIED);
  const stats = { total: 0, skipped: 0, setup: 0, noTactic: 0, tooMany: 0, noLabel: 0, mated: 0, unsafe: 0, ok: 0 };
  // 候選有 11 萬個，出 30 題不需要全跑：用固定亂數種子洗牌後取前 LIMIT 個（--limit N，預設 4000），結果可重現
  const all = readFileSync(CANDIDATES, 'utf8').split('\n').filter(Boolean);
  let seed = 20261210;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  const limitArg = process.argv.indexOf('--limit');
  const limit = limitArg > 0 ? Number(process.argv[limitArg + 1]) : 4000;
  for (const row of all.slice(0, limit)) {
    const c = JSON.parse(row);
    stats.total++;
    if (stats.total % 200 === 0) console.error(JSON.stringify(stats));
    // 現有 75 題取自這兩個資料夾，跳過（也用 source 去重）
    if (c.source.startsWith('殘局/') || c.source.startsWith('殺局_殺法_練習題/')) { stats.skipped++; continue; }
    const fen = c.fen;
    if (mate.setupProblems(fen, c.first).length) { stats.setup++; continue; }
    const player = c.first;
    const board = utils.boardFromFen(fen, 'm');
    let n = 1;
    let sol = solver.solveTactic(board, player, 1);
    if (!sol.lines.length) { n = 2; sol = solver.solveTactic(board, player, 2); }
    if (!sol.lines.length) { stats.noTactic++; continue; }
    if (sol.firstMoves.length > 2 || sol.lines.length > 150) { stats.tooMany++; continue; }
    // 先做便宜的檢查：每條解法的淨賺與吃到的子；吃到的最大一顆要是車馬炮（gain 欄位才寫得出來）
    const other = player === 'red' ? 'black' : 'red';
    let minGain = Infinity, worst = null;
    const ends = [];
    for (const line of sol.lines) {
      const end = solver.playLine(board, player, line, sol.base);
      ends.push(end);
      if (end.gain < minGain) { minGain = end.gain; worst = line; }
    }
    const walk = utils.boardFromFen(fen, 'w');
    const captured = [];
    worst.split(' ').forEach((mv, i) => {
      const { from, to } = utils.fromIccs(mv);
      const target = walk[to.y][to.x];
      if (target && i % 2 === 0) captured.push(target);
      walk[to.y][to.x] = walk[from.y][from.x];
      walk[from.y][from.x] = null;
      walk[to.y][to.x].position = to;
    });
    captured.sort((a, b) => solver.pieceValue(b) - solver.pieceValue(a));
    const top = captured[0];
    if (!top || !['rook', 'cannon', 'horse'].includes(top.type)) { stats.noLabel++; continue; }
    // 殺局排除；得子後對方不能有 1 到 2 步殺（比較貴，最後才做）
    if (mate.solve(fen, player, n).shortest !== null) { stats.mated++; continue; }
    if (ends.some((end) => mate.solve(parser.boardToFen(end.board), other, 2).shortest !== null)) { stats.unsafe++; continue; }
    const first = utils.fromIccs(sol.firstMoves[0]).to;
    const firstCapture = !!board[first.y][first.x];
    const mine = board.flat().filter((p) => p && p.color === player);
    stats.ok++;
    appendFileSync(VERIFIED, JSON.stringify({
      source: c.source, fen, first: player, moves: n, lines: sol.lines, firstMoves: sol.firstMoves,
      actualInFirst: sol.firstMoves.includes(c.actual), minGain, gainPiece: top ? name(top) : null,
      gainValue: top ? solver.pieceValue(top) : 0, pure: !!top && top.type !== 'soldier' && solver.pieceValue(top) === minGain,
      firstCapture, mineTypes: mine.map((p) => p.type), pieces: board.flat().filter(Boolean).length,
    }) + '\n');
    if (stats.ok % 200 === 0) console.error(JSON.stringify(stats));
  }
  console.log(JSON.stringify(stats));
}

if (process.argv.includes('--solve')) await solveAll();
else if (process.argv.includes('--build')) await (await import('./mine-tactics-build.mjs')).build({ VERIFIED, OUTPUT, loadModule, path });
else console.log('用法：--solve 或 --build（見檔頭說明）');
