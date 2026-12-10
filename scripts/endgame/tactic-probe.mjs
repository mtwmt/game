// 得子題量測：從 CCPD 小資料夾挑候選、跑解題器，列出每題的解法條數、位元組與時間
//   node scripts/endgame/tactic-probe.mjs [資料夾名，預設 中局] [最多局數，預設 300]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadModule, pgnFiles } from './ccpd-scan.mjs';

const root = new URL('../../', import.meta.url);
const DATASET = fileURLToPath(new URL('docs/ui-review/r-1210/ccpd/Dataset/', root));
const folder = process.argv[2] ?? '中局';
const limit = Number(process.argv[3] ?? 300);

const parser = await loadModule('src/app/chinese-chess/endgame/ccpd-parser.ts');
const mine = await loadModule('src/app/chinese-chess/endgame/tactic-mine.ts');
const solver = await loadModule('src/app/chinese-chess/endgame/tactic-solver.ts');
const utils = await loadModule('src/app/chinese-chess/endgame/endgame-utils.ts');

let games = 0, candidates = 0, solved = 0;
const t0 = Date.now();
for (const file of pgnFiles(DATASET + folder).slice(0, limit)) {
  const text = parser.decodeBig5(readFileSync(file));
  const game = parser.parsePgn(text);
  if (game.error) continue;
  games++;
  for (const c of mine.findCandidates(game, Number(process.env.MAXN ?? 2))) {
    candidates++;
    const pos = parser.positionAfter(text, c.plies);
    const board = utils.boardFromFen(pos.fen, 'p');
    const side = pos.toMove === 'red' ? 'red' : 'black';
    const t1 = Date.now();
    const sol = solver.solveTactic(board, side, c.moves);
    const ms = Date.now() - t1;
    const fmt = (format) => {
      const t = Date.now();
      const r = solver.solveTactic(board, side, c.moves, 3, format);
      return { lines: r.lines.length, bytes: r.lines.join('|').length, ms: Date.now() - t };
    };
    const forcing = fmt('forcing'), stubborn = fmt('stubborn');
    if (sol.lines.length) {
      solved++;
      console.log(JSON.stringify({ file: file.slice(DATASET.length), plies: c.plies, n: c.moves, first: sol.firstMoves, actual: c.actual, lines: sol.lines.length, bytes: sol.lines.join('|').length, ms, forcing, stubborn, base: sol.base, fen: pos.fen, side }));
    }
  }
}
console.error({ games, candidates, solved, sec: (Date.now() - t0) / 1000 });
