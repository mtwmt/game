// 少子殺局的解題與產生腳本。走法規則直接用本站程式（src/app/chinese-chess/endgame/mate-solver.ts）。
//
// 用法（在專案根目錄，需先 npm install 過；用專案裡的 esbuild 載入 TypeScript）
//   檢查一個局面（FEN 只要棋子擺法，大寫紅方；先走方 red／black；步數 N）：
//     node scripts/endgame/solve-basic-mates.mjs "4k4/9/4N4/C8/9/9/9/9/9/4K4" red 1
//     印出擺法問題、最少幾步取勝、子數、第一步正解、答案樹。
//   由題目清單重新產生題庫：
//     node scripts/endgame/solve-basic-mates.mjs --build
//     讀 scripts/endgame/basic-mate-input.json，寫 src/app/chinese-chess/endgame/basic-mate-puzzles.ts。
//     任何一題不合品質門檻就報錯、不寫檔。題目依步數排列；id 寫在清單裡、不重編（玩家的過關紀錄存 id），
//     新題用下一個沒用過的號碼。
//
// 品質門檻：雙方合計 3 到 7 顆；剛好 N 步取勝；第一步正解最多 2 個；開局雙方都沒被將軍、
//           對方有棋可走；將帥不照面；棋子位置與數量是實戰可能出現的。
// 產生後要跑 npm test（basic-mate-puzzles.spec.ts 會重算並重播全部解法）。
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = new URL('../../', import.meta.url);
const path = (relative) => fileURLToPath(new URL(relative, root));
const INPUT = path('scripts/endgame/basic-mate-input.json');
const OUTPUT = path('src/app/chinese-chess/endgame/basic-mate-puzzles.ts');
const LEVELS = { 1: '入門', 2: '基礎', 3: '進階' };

const HEADER = `// 少子殺局題庫（本站自編，自動產生，請勿手動編輯）
//
// 局面由本站自行擺設，答案樹以本站規則窮舉算出，沒有使用外部題庫或引擎。
// 產生方式：改 scripts/endgame/basic-mate-input.json 後執行
//   node scripts/endgame/solve-basic-mates.mjs --build
//
// fen：棋子擺法（大寫紅方）；first：先走的一方；moves：玩家幾手內取勝
// lines：所有必勝變化，每條是以空格分開的 ICCS 著法（a–i 為紅方視角由左到右，0–9 由紅方底線往上），
//        玩家與對方輪流；source：本站自編・<殺法名>
import type { EndgamePuzzle } from './endgame.interface';

export const BASIC_MATE_PUZZLES: readonly EndgamePuzzle[] = `;

async function loadSolver() {
  const bundled = await build({
    entryPoints: [path('src/app/chinese-chess/endgame/mate-solver.ts')],
    bundle: true,
    format: 'esm',
    platform: 'node',
    write: false,
  });
  const source = Buffer.from(bundled.outputFiles[0].text).toString('base64');
  return import(`data:text/javascript;base64,${source}`);
}

const pieceCount = (fen) => fen.replace(/[^a-z]/gi, '').length;

function inspect({ setupProblems, solve }, fen, first, moves) {
  const problems = setupProblems(fen, first);
  const count = pieceCount(fen);
  if (count < 3 || count > 7) problems.push(`子數 ${count}`);
  const solution = solve(fen, first, moves);
  if (solution.shortest !== moves) problems.push(`最少步數是 ${solution.shortest ?? `超過 ${moves}`}，不是 ${moves}`);
  if (solution.firstMoves.length !== 1) problems.push(`第一步正解有 ${solution.firstMoves.length} 個`);
  return { problems, count, ...solution };
}

function buildPuzzles(solver) {
  const entries = JSON.parse(readFileSync(INPUT, 'utf8')).sort((a, b) => a.moves - b.moves);
  const ids = entries.map((entry) => entry.id);
  if (ids.some((id, i) => !/^basic-\d+$/.test(id) || ids.indexOf(id) !== i)) throw new Error('id 要是不重複的 basic-<數字>');
  const puzzles = entries.map(({ id, theme, pattern, fen, first, moves }) => {
    const result = inspect(solver, fen, first, moves);
    if (!pattern) throw new Error(`${id} 沒有殺法名稱 pattern`);
    if (result.problems.length) throw new Error(`${id} ${pattern} ${fen}：${result.problems.join('；')}`);
    console.log(
      `${id} ${pattern} ${moves} 步 ${result.count} 子 第一步 ${result.firstMoves.join(' ')} 解法 ${result.lines.length} 條`
    );
    return { id, theme, level: LEVELS[moves], fen, first, moves, lines: result.lines, pattern, source: `本站自編・${pattern}` };
  });
  writeFileSync(OUTPUT, HEADER + JSON.stringify(puzzles, null, 1) + ';\n');
  console.log(`寫入 ${puzzles.length} 題：${OUTPUT}`);
}

const args = process.argv.slice(2);
if (args[0] === '--build') {
  buildPuzzles(await loadSolver());
} else if (args.length === 3 && ['red', 'black'].includes(args[1])) {
  const [fen, first, moves] = args;
  console.log(inspect(await loadSolver(), fen, first, Number(moves)));
} else {
  console.error('用法：node scripts/endgame/solve-basic-mates.mjs <FEN> <red|black> <步數>  或  --build');
  process.exit(1);
}
