// 得子題候選數量估計（A4）：整個 CCPD 解析 + 棋譜篩選，不跑解題器
//   node scripts/endgame/tactic-count.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadModule, pgnFiles } from './ccpd-scan.mjs';

const root = new URL('../../', import.meta.url);
const DATASET = fileURLToPath(new URL('docs/ui-review/r-1210/ccpd/Dataset/', root));
const OUT = fileURLToPath(new URL('docs/ui-review/r-1210/tac-data/candidates.jsonl', root));

const parser = await loadModule('src/app/chinese-chess/endgame/ccpd-parser.ts');
const mine = await loadModule('src/app/chinese-chess/endgame/tactic-mine.ts');

const lines = [];
const seen = new Set();
const stats = {};
for (const folder of readdirSync(DATASET)) {
  const s = (stats[folder] = { games: 0, raw: 0, unique: 0, n1: 0, n2: 0 });
  for (const file of pgnFiles(DATASET + folder)) {
    const game = parser.parsePgn(parser.decodeBig5(readFileSync(file)));
    s.games++;
    for (const c of mine.findCandidates(game, 2)) {
      s.raw++;
      const key = `${c.fen}|${c.first}`;
      if (seen.has(key)) continue;
      seen.add(key);
      s.unique++;
      s[`n${c.moves}`]++;
      lines.push(JSON.stringify({ source: file.slice(DATASET.length) + '#' + c.plies, ...c }));
    }
  }
}
writeFileSync(OUT, lines.join('\n') + '\n');
console.log(stats, lines.length);
