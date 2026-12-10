// 找局面：在指定子力與可擺範圍內隨機擺子，用本站規則篩出「剛好 N 步、第一步唯一、
// 每顆子都有作用、最長防守的每條變化都以指定殺法收尾」的局面。
// 用法（專案根目錄）：node scripts/endgame/find-basic-mates.mjs <殺法> [要幾個] [種子] [步數]
// 殺法名稱見下面的 MOTIFS。最多找 100 秒，快慢不同的機器用同一個種子不一定找到一樣的結果；
// 挑中的局面抄進 basic-mate-input.json（那份才是題目的依據），終局盤面要人工核對殺法名稱。
import { build } from 'esbuild';

const bundled = await build({
  stdin: {
    contents: `
      export * from './mate-solver';
      export { boardFromFen, fromIccs } from './endgame-utils';
      export { ChessValidation } from '../utils/chinese-chess-validation';
      export { PieceMovesManager } from '../utils/chinese-chess-piece-moves';`,
    resolveDir: 'src/app/chinese-chess/endgame',
    loader: 'ts',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
});
const lib = await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`);
const { solve, setupProblems, boardFromFen, fromIccs, ChessValidation, PieceMovesManager } = lib;

// 座標：x 0-8（a-i），y 0-9（0 是黑方底線）
const area = (x0, x1, y0, y1) => {
  const out = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push([x, y]);
  return out;
};
const RK = area(3, 5, 7, 9);
const BK = area(3, 5, 0, 2);
const BA = [[3, 0], [5, 0], [4, 1], [3, 2], [5, 2]];
const BE = [[2, 0], [6, 0], [0, 2], [4, 2], [8, 2], [2, 4], [6, 4]];
const ANY = area(0, 8, 0, 9);
const ATT = area(0, 8, 0, 6);
const BP = area(0, 8, 5, 8);
/** 加權：目標格重複 n 次再接上其他格，讓隨機擺子偏向目標附近 */
const prefer = (target, rest, n = 4) => [...Array(n).fill(target).flat(), ...rest];
const EFILE = area(4, 4, 2, 9);
const BOTTOM = area(0, 8, 0, 0);

// 終局判斷：board 是將死（或困斃）後的盤面，last 是最後一步
const at = (b, x, y) => b[y]?.[x] ?? null;
const find = (b, color, type) => b.flat().filter((p) => p && p.color === color && p.type === type);
const checkers = (b) => {
  const king = find(b, 'black', 'king')[0].position;
  return b.flat().filter((p) => p && p.color === 'red' && PieceMovesManager.getPieceMoves(p, b).some((m) => m.x === king.x && m.y === king.y));
};
const between = (b, from, to) => {
  const out = [];
  const dx = Math.sign(to.x - from.x);
  const dy = Math.sign(to.y - from.y);
  for (let x = from.x + dx, y = from.y + dy; x !== to.x || y !== to.y; x += dx, y += dy) if (at(b, x, y)) out.push(at(b, x, y));
  return out;
};
const king = (b) => find(b, 'black', 'king')[0].position;
const only = (b, type) => {
  const c = checkers(b);
  return c.length === 1 && c[0].type === type ? c[0] : null;
};
/** 拿掉某顆紅子（不是將軍的那顆）後黑方就有棋可走：表示它參與了封鎖 */
const needed = (b, piece) => {
  const { x, y } = piece.position;
  b[y][x] = null;
  const free = ChessValidation.hasLegalMove(b, 'black');
  b[y][x] = piece;
  return free;
};
/** 紅帥是靠照面封住黑將去路：把帥挪出那條線黑方就有棋可走 */
const kingHelps = (b) => {
  const rk = find(b, 'red', 'king')[0];
  const from = rk.position;
  for (const [x, y] of RK) {
    if (x === from.x || at(b, x, y)) continue;
    b[from.y][from.x] = null;
    b[y][x] = rk;
    rk.position = { x, y };
    const free = ChessValidation.hasLegalMove(b, 'black');
    b[y][x] = null;
    b[from.y][from.x] = rk;
    rk.position = from;
    if (free) return true;
  }
  return false;
};
const inCheck = (b) => ChessValidation.isInCheck(b, 'black');
const dist = (a, c) => Math.abs(a.x - c.x) + Math.abs(a.y - c.y);

const MOTIFS = {
  馬後炮: {
    red: [['N', ATT], ['C', ANY]], black: [['a', BA], ['a', BA]], optionalBlack: true,
    test: (b) => {
      const c = only(b, 'cannon');
      if (!c) return false;
      const s = between(b, c.position, king(b));
      return s.length === 1 && s[0].type === 'horse' && s[0].color === 'red' && dist(s[0].position, king(b)) === 2;
    },
  },
  重炮: {
    red: [['C', ANY], ['C', ANY]], black: [['a', BA], ['a', BA], ['b', BE]],
    test: (b) => {
      const c = only(b, 'cannon');
      if (!c) return false;
      const s = between(b, c.position, king(b));
      return s.length === 1 && s[0].type === 'cannon' && s[0].color === 'red';
    },
  },
  悶宮: {
    red: [['C', ANY]], black: [['a', BA], ['a', BA], ['b', BE], ['r', ANY]],
    test: (b) => {
      const c = only(b, 'cannon');
      if (!c) return false;
      const s = between(b, c.position, king(b));
      return s.length === 1 && s[0].color === 'black' && s[0].type === 'advisor' && find(b, 'black', 'advisor').length === 2 && king(b).x === 4 && king(b).y === 0;
    },
  },
  臥槽馬: {
    red: [['N', ATT], ['R', ANY]], black: [['a', BA], ['a', BA], ['b', BE]],
    test: (b) => {
      const n = only(b, 'horse');
      return !!n && n.position.y === 1 && (n.position.x === 2 || n.position.x === 6);
    },
  },
  掛角馬: {
    red: [['N', ATT], ['R', ANY]], black: [['a', BA], ['a', BA], ['b', BE]],
    test: (b) => {
      const n = only(b, 'horse');
      return !!n && n.position.y === 2 && (n.position.x === 3 || n.position.x === 5);
    },
  },
  釣魚馬: {
    red: [['N', ATT], ['R', ANY]], black: [['a', BA], ['a', BA], ['b', BE]],
    test: (b) => {
      const r = only(b, 'rook');
      const n = find(b, 'red', 'horse')[0];
      return !!r && !!n && n.position.y === 2 && (n.position.x === 2 || n.position.x === 6) && needed(b, n);
    },
  },
  白臉將: {
    red: [['R', ANY]], black: [['a', BA], ['a', BA], ['b', BE]],
    test: (b) => !!only(b, 'rook') && kingHelps(b),
  },
  單車: {
    red: [['R', ANY]], black: [['a', BA], ['p', BP], ['b', BE]],
    test: (b) => !!only(b, 'rook'),
  },
  雙車錯: {
    red: [['R', ANY], ['R', ANY]], black: [['a', BA], ['a', BA], ['r', ANY]],
    test: (b) => {
      const r = only(b, 'rook');
      const other = find(b, 'red', 'rook').find((p) => p !== r);
      return !!r && !!other && needed(b, other) && r.position.y === king(b).y && Math.abs(other.position.y - king(b).y) === 1 && !kingHelps(b);
    },
  },
  鐵門栓: {
    red: [['R', ANY], ['C', area(4, 4, 3, 7)]],
    // 中士、中象被中炮鎖住後黑方沒棋可動，要有一顆閒子才做得出兩步以上
    black: [['a', [[4, 1]]], ['b', [[4, 2]]], ['n', ANY]],
    test: (b) => {
      const r = only(b, 'rook');
      const c = find(b, 'red', 'cannon')[0];
      // 車從肋道（d、f 路）沉底收殺
      return !!r && !!c && c.position.x === 4 && king(b).x === 4 && r.position.y === 0 &&
        (r.position.x === 3 || r.position.x === 5) && needed(b, c);
    },
  },
  大膽穿心: {
    red: [['R', ANY], ['R', ANY]], black: [['a', BA], ['a', BA], ['b', BE]],
    first: (b, move) => {
      const { from, to } = fromIccs(move);
      if (b[from.y][from.x].type !== 'rook' || to.x !== 4 || to.y !== 1 || b[1][4]?.type !== 'advisor') return false;
      // 要是棄車：走進去之後黑方吃得回這隻車
      b[to.y][to.x] = b[from.y][from.x];
      b[from.y][from.x] = null;
      b[to.y][to.x].position = to;
      return b.flat().some((p) => p?.color === 'black' &&
        PieceMovesManager.getPieceMoves(p, b).some((m) => m.x === to.x && m.y === to.y) &&
        ChessValidation.leavesOwnKingSafe(b, p, to));
    },
    test: (b) => !!only(b, 'rook'),
  },
  車沉底: {
    // 黑將已離開底線，車沉到黑方底線、在將的正下方沿直線往上將軍；帥或其他子封住左右。
    // 原本想做「海底撈月」，但查到的定義是車炮配合、趕走守肋的車再成對面笑，對不上；用這個條件找到的 basic-14 名稱用「車兵殺」
    red: [['R', ANY]], extraRed: [['C', ANY], ['P', area(0, 8, 0, 4)], ['N', ATT]],
    black: [['a', BA], ['a', BA], ['b', BE], ['b', BE]],
    final: {
      red: [['R', BOTTOM]], extraRed: [['C', ANY], ['P', area(0, 8, 0, 4)], ['N', ATT]],
      bk: area(3, 5, 1, 2), black: [['a', BA], ['a', BA], ['b', BE], ['b', BE], ['p', BP]],
    },
    test: (b) => {
      const r = only(b, 'rook');
      const k = king(b);
      return !!r && k.y >= 1 && r.position.y === 0 && r.position.x === k.x;
    },
  },
  天地炮: {
    // 天炮在中路（e 路）、地炮沉底（黑方底線），兩炮都參與成殺（將軍或封住去路）；可另帶一顆車、馬或兵
    red: [['C', prefer(EFILE, ANY)], ['C', prefer(BOTTOM, ANY)]],
    extraRed: [['P', area(0, 8, 0, 4)], ['N', ATT], ['R', ANY]],
    bk: prefer([[4, 0], [3, 0], [5, 0]], BK), black: [['a', BA], ['a', BA], ['b', BE], ['p', BP]],
    final: {
      red: [['C', area(4, 4, 1, 9)], ['C', [...area(0, 3, 0, 0), ...area(5, 8, 0, 0)]]],
      extraRed: [['P', area(0, 8, 0, 4)], ['N', ATT], ['R', ANY]],
      bk: BK, black: [['a', BA], ['a', BA], ['b', BE], ['b', BE], ['p', BP]],
    },
    test: (b) => {
      const cs = find(b, 'red', 'cannon');
      const c = checkers(b);
      if (cs.length !== 2 || !c.length) return false;
      const [p, q] = cs;
      const shape = (sky, earth) => sky.position.x === 4 && earth.position.y === 0 && earth.position.x !== 4;
      if (!shape(p, q) && !shape(q, p)) return false;
      // 將軍的炮不能是隔著紅馬將軍（那是馬後炮）
      const horseScreen = c.some((x) => x.type === 'cannon' && between(b, x.position, king(b)).some((p) => p.color === 'red' && p.type === 'horse'));
      return !horseScreen && c.some((x) => x.type === 'cannon') && cs.every((x) => c.includes(x) || needed(b, x));
    },
  },
  二鬼拍門: {
    // 經典形：兩兵貼住九宮，分別在將門兩側 d8、f8，封住 d9、e8、f9；黑將在 e9，由第三顆子將死。
    // 終局的黑卒有一顆放在 e 路還沒過河的位置（e6、e5）：它只能直走、離不開 e 路，可以當炮架（basic-10 這樣找到）
    red: [['P', prefer([[3, 1], [5, 1], [2, 1], [6, 1], [3, 2], [5, 2]], area(1, 7, 0, 3))], ['P', prefer([[3, 1], [5, 1], [2, 1], [6, 1], [3, 2], [5, 2]], area(1, 7, 0, 3))]],
    extraRed: [['N', ATT], ['R', ANY], ['C', ANY]], extraRedAlways: true,
    bk: prefer([[4, 0]], BK), black: [['p', BP], ['p', BP], ['b', BE]],
    final: {
      red: [['P', [[3, 1]]], ['P', [[5, 1]]]], extraRed: [['N', ATT], ['R', ANY], ['C', ANY]], extraRedAlways: true,
      bk: [[4, 0]], black: [['p', area(4, 4, 3, 4)], ['p', BP], ['b', BE], ['a', BA]],
    },
    test: (b) => {
      const ps = find(b, 'red', 'soldier');
      const k = king(b);
      return ps.length === 2 && k.x === 4 && k.y === 0 && inCheck(b) && ps.every((p) => needed(b, p) || checkers(b).includes(p)) &&
        ps.some((p) => p.position.x === 3 && p.position.y === 1) && ps.some((p) => p.position.x === 5 && p.position.y === 1);
    },
  },
  八角馬: {
    // 馬與黑將分在九宮對角（例如將 d9、馬 f7），馬不將軍、封住將的兩條去路，車將死
    red: [['N', prefer(area(2, 6, 0, 4), ATT)], ['R', ANY]], bk: prefer([[3, 0], [5, 0]], BK),
    black: [['a', BA], ['b', BE], ['b', BE]],
    test: (b) => {
      const r = only(b, 'rook');
      const n = find(b, 'red', 'horse')[0];
      const k = king(b);
      const corners = [[3, 0], [5, 0], [3, 2], [5, 2]];
      const corner = (p) => corners.some(([x, y]) => p.x === x && p.y === y);
      return !!r && !!n && corner(k) && corner(n.position) && n.position.x !== k.x && n.position.y !== k.y && needed(b, n);
    },
  },
  馬兵: {
    red: [['N', ATT], ['P', area(0, 8, 0, 4)]], black: [['a', BA], ['a', BA], ['b', BE]],
    test: (b) => checkers(b).length === 1,
  },
  困斃: {
    red: [['N', ATT], ['P', area(0, 8, 0, 4)]], black: [['a', BA], ['b', BE], ['b', BE]],
    test: (b) => !inCheck(b),
  },
};

const argv = process.argv.slice(2);
// --retro：先擺出符合殺法的將死終局，再往回退 2N-1 手得到開局（終局條件嚴格、正向隨機擺子找不到時用）
const retro = argv.includes('--retro');
const [name, wanted = '3', seed = '1', movesArg = '1'] = argv.filter((a) => a !== '--retro');
if (!Object.hasOwn(MOTIFS, name ?? '') || (retro && !MOTIFS[name].final)) {
  console.error(`用法：node scripts/endgame/find-basic-mates.mjs <殺法> [要幾個] [種子] [步數] [--retro]\n殺法：${Object.keys(MOTIFS).join('、')}\n可用 --retro：${Object.keys(MOTIFS).filter((k) => MOTIFS[k].final).join('、')}`);
  process.exit(1);
}
const motif = MOTIFS[name];
const moves = Number(movesArg);
let state = Number(seed) * 2654435761 % 4294967296 || 1;
const random = () => {
  state ^= state << 13; state >>>= 0;
  state ^= state >>> 17;
  state ^= state << 5; state >>>= 0;
  return state / 4294967296;
};

const toFen = (pieces) => {
  const grid = Array.from({ length: 10 }, () => Array(9).fill(null));
  for (const [ch, x, y] of pieces) grid[y][x] = ch;
  return grid.map((row) => {
    let out = '', empty = 0;
    for (const c of row) {
      if (!c) empty++;
      else { out += (empty || '') + c; empty = 0; }
    }
    return out + (empty || '');
  }).join('/');
};

function randomPosition(spec = motif) {
  const used = new Set();
  const pieces = [];
  const put = (ch, squares) => {
    const free = squares.filter(([x, y]) => !used.has(x + ',' + y));
    if (!free.length) return; // 固定位置的子被先擺的子佔走時略過
    const [x, y] = free[Math.floor(random() * free.length)];
    used.add(x + ',' + y);
    pieces.push([ch, x, y]);
  };
  put('K', RK);
  put('k', spec.bk ?? BK);
  for (const [ch, sq] of spec.red) put(ch, sq);
  if (spec.extraRed && (spec.extraRedAlways || random() < 0.5)) {
    const [ch, sq] = spec.extraRed[Math.floor(random() * spec.extraRed.length)];
    put(ch, sq);
  }
  // 黑方子力隨機取一部分，總數最多 7
  const room = 7 - pieces.length;
  const extra = spec.black.filter(() => random() < 0.65).slice(0, room);
  for (const [ch, sq] of extra) put(ch, sq);
  return pieces;
}

const CHAR = { king: 'k', advisor: 'a', elephant: 'b', horse: 'n', rook: 'r', cannon: 'c', soldier: 'p' };
const piecesOf = (b) => b.flat().filter(Boolean)
  .map((p) => [p.color === 'red' ? CHAR[p.type].toUpperCase() : CHAR[p.type], p.position.x, p.position.y]);
const facing = (b) => {
  const r = find(b, 'red', 'king')[0].position;
  const k = king(b);
  return r.x === k.x && between(b, r, k).length === 0;
};
const place = (b, p, to) => {
  b[p.position.y][p.position.x] = null;
  b[to.y][to.x] = p;
  p.position = to;
};

/** 退一手（不還原吃子）：隨機挑一顆 color 的子，放回一個走得到它現在位置的空格；退完的局面要合法 */
function unmove(b, color) {
  const options = [];
  for (const p of b.flat().filter((q) => q?.color === color)) {
    const t = p.position;
    for (const [x, y] of ANY) {
      if (at(b, x, y)) continue;
      place(b, p, { x, y });
      if (PieceMovesManager.getPieceMoves(p, b).some((m) => m.x === t.x && m.y === t.y)) options.push([p, { x, y }]);
      place(b, p, t);
    }
  }
  while (options.length) {
    const [p, from] = options.splice(Math.floor(random() * options.length), 1)[0];
    const t = p.position;
    place(b, p, from);
    // 退完輪到 color 走：對方不能正被將軍，將帥不能照面
    const other = color === 'red' ? 'black' : 'red';
    if (!ChessValidation.isInCheck(b, other) && !facing(b)) return true;
    place(b, p, t);
  }
  return false;
}

function retroPosition() {
  const b = boardFromFen(toFen(randomPosition(motif.final)), 'r');
  if (facing(b) || !inCheck(b) || ChessValidation.isInCheck(b, 'red') || ChessValidation.hasLegalMove(b, 'black') || !motif.test(b)) return null;
  for (let i = 0; i < 2 * moves - 1; i++) if (!unmove(b, i % 2 ? 'black' : 'red')) return null;
  return piecesOf(b);
}

function finals(fen, lines) {
  const longest = Math.max(...lines.map((l) => l.split(' ').length));
  return lines.filter((l) => l.split(' ').length === longest).map((line) => {
    const b = boardFromFen(fen, 'f');
    for (const move of line.split(' ')) {
      const { from, to } = fromIccs(move);
      const p = b[from.y][from.x];
      b[to.y][to.x] = p;
      b[from.y][from.x] = null;
      p.position = to;
    }
    return b;
  });
}

const results = [];
const seen = new Set();
const deadline = Date.now() + 100_000;
let tried = 0;
while (results.length < Number(wanted) * 4 && Date.now() < deadline) {
  tried++;
  const pieces = retro ? retroPosition() : randomPosition();
  if (!pieces) continue;
  const fen = toFen(pieces);
  if (seen.has(fen) || setupProblems(fen, 'red').length) continue;
  seen.add(fen);
  if (moves > 1 && solve(fen, 'red', moves - 1).shortest !== null) continue;
  const s = solve(fen, 'red', moves);
  if (s.shortest !== moves || s.firstMoves.length !== 1) continue;
  if (motif.first && !motif.first(boardFromFen(fen, 'x'), s.firstMoves[0])) continue;
  if (!finals(fen, s.lines).every((b) => motif.test(b))) continue;
  // 每顆子（將帥以外）都要有作用：拿掉後就不再是同一手 N 步殺
  const idle = pieces.some((piece, i) => {
    if (piece[0].toLowerCase() === 'k') return false;
    const rest = toFen(pieces.filter((_, j) => j !== i));
    if (setupProblems(rest, 'red').length) return false;
    const r = solve(rest, 'red', moves);
    return r.shortest === moves && r.firstMoves.join() === s.firstMoves.join();
  });
  if (idle) continue;
  // 趣味分：第一步的應著越多、開局可走的著法越多越好
  const replies = new Set(s.lines.map((l) => l.split(' ')[1]).filter(Boolean)).size;
  results.push({ fen, first: s.firstMoves[0], lines: s.lines.length, replies, count: pieces.length, sample: s.lines[s.lines.length - 1] });
}
results.sort((a, b) => b.replies - a.replies || b.count - a.count);
console.log(`${name} N=${moves}${retro ? ' retro' : ''} tried=${tried} found=${results.length}`);
for (const r of results.slice(0, Number(wanted))) console.log(`  ${r.fen} ${r.first} 子=${r.count} 應著=${r.replies} 解=${r.lines} 例=${r.sample}`);
