// 掃描 CCPD 全部 PGN，回報解析成功率；--verify 再對現有 75 題的 source（檔名#手數）比對 FEN 與先走方
//   node scripts/endgame/ccpd-scan.mjs [--verify]
//   CCPD 資料夾（https://github.com/Yvonne761/Chinese-Chess-Practical-Dataset ，commit 368a47a）預設在 .data/ccpd/，
//   可用環境變數 CCPD_DIR 改；中間檔預設在 .data/endgame/，可用 ENDGAME_WORK_DIR 改（.data/ 不進版控）
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = new URL('../../', import.meta.url);
const path = (relative) => fileURLToPath(new URL(relative, root));
const dirFromEnv = (name, fallback) => (process.env[name] ? `${process.env[name].replace(/\/$/, '')}/` : path(fallback));
export const DATASET = dirFromEnv('CCPD_DIR', '.data/ccpd/');
export const WORK_DIR = dirFromEnv('ENDGAME_WORK_DIR', '.data/endgame/');

export async function loadModule(entry) {
  const bundled = await build({ entryPoints: [path(entry)], bundle: true, format: 'esm', platform: 'node', write: false });
  return import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`);
}

export function pgnFiles(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? pgnFiles(`${folder}/${e.name}`) : e.name.endsWith('.pgn') ? [`${folder}/${e.name}`] : []
  );
}

async function verify() {
  const parser = await loadModule('src/app/chinese-chess/endgame/ccpd-parser.ts');
  const { ENDGAME_PUZZLES } = await loadModule('src/app/chinese-chess/endgame/endgame-puzzles.ts');
  let pass = 0;
  for (const p of ENDGAME_PUZZLES) {
    const [file, ply] = p.source.split('#');
    const text = parser.decodeBig5(readFileSync(DATASET + file));
    const got = parser.positionAfter(text, Number(ply));
    const ok = !got.error && got.fen === p.fen.split(' ')[0] && got.toMove === p.first;
    if (ok) pass++;
    else console.log('不符', p.id, p.source, got.error ?? '', got.fen, got.toMove, '應為', p.fen, p.first);
  }
  console.log(`${pass}/${ENDGAME_PUZZLES.length}`);
}

/** 產生 ccpd-parser.fixtures.ts：現有 75 題各自需要的 PGN 前段（只留 FEN 與走到截取那一手為止的著法） */
async function fixture() {
  const parser = await loadModule('src/app/chinese-chess/endgame/ccpd-parser.ts');
  const { ENDGAME_PUZZLES } = await loadModule('src/app/chinese-chess/endgame/endgame-puzzles.ts');
  const rows = ENDGAME_PUZZLES.map((p) => {
    const [file, ply] = p.source.split('#');
    const { fen, moves } = parser.splitPgn(parser.decodeBig5(readFileSync(DATASET + file)));
    const pgn = (fen ? `[FEN "${fen}"]\n\n` : '') + moves.slice(0, Number(ply)).map((m, i) => `${i + 1}. ${m}`).join('\n') + '\n';
    return { source: p.source, fen: p.fen, first: p.first, pgn };
  });
  const header = `// ccpd-parser.spec.ts 用的小型 fixture（自動產生，請勿手動編輯；產生方式：node scripts/endgame/ccpd-scan.mjs --fixture）
//
// 內容是 CCPD 棋譜開頭到截取那一手為止的片段，加上本站題庫記的局面，用來驗證解析器 75/75 重現。
// 出處：Chinese Chess Practical Dataset (CCPD)
//   Copyright (c) 2026 Yu-Han Tseng；署名：Yu-Han Tseng and Bo-Nian Chen (2026)
//   https://github.com/Yvonne761/Chinese-Chess-Practical-Dataset （commit 368a47a947773dd8692c026e286dd19b6277b993）
//   授權：CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
//   本站的修改：只截取棋譜開頭的著法與起始局面，其餘欄位（對局者、賽事等）刪除。
export interface CcpdFixture {
  source: string;
  fen: string;
  first: 'red' | 'black';
  pgn: string;
}

export const CCPD_FIXTURES: readonly CcpdFixture[] = `;
  writeFileSync(path('src/app/chinese-chess/endgame/ccpd-parser.fixtures.ts'), header + JSON.stringify(rows, null, 1) + ';\n');
  console.log(rows.length, '題');
}

async function main() {
  if (process.argv.includes('--fixture')) return fixture();
  if (process.argv.includes('--verify')) return verify();
  const parser = await loadModule('src/app/chinese-chess/endgame/ccpd-parser.ts');
  const dir = DATASET + 'Dataset/';
  const stats = {};
  const errors = [];
  for (const folder of readdirSync(dir)) {
    const s = (stats[folder] = { files: 0, ok: 0, plies: 0 });
    for (const file of pgnFiles(dir + folder).map((f) => f.slice(dir.length + folder.length + 1))) {
      s.files++;
      const text = parser.decodeBig5(readFileSync(dir + folder + '/' + file));
      const g = parser.parsePgn(text);
      s.plies += g.moves.length;
      if (g.error) errors.push(`${folder}/${file}: ${g.error}`);
      else s.ok++;
    }
  }
  console.log(stats);
  console.log(errors.length, '份有問題');
  console.log(errors.slice(0, 30).join('\n'));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
