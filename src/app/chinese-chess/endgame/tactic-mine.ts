// 得子題的候選局面篩選：出題腳本用，畫面不引用
//
// 不逐手跑解題器，先看棋譜本身：從某一手 t 起輪到 mover 走，
// 實戰 mover 在 N 步內把子力差拉開至少 MIN_GAIN 分，而且接下來對方一手、自己一手之後也沒被吃回去。
// 這樣篩出來的只是候選局面，要送進 tactic-solver 驗證（驗證才算數，這裡只縮小範圍）。
import { PlayerColor } from '../chinese-chess-piece.interface';
import { boardFromFen, fromIccs } from './endgame-utils';
import { applyMove, boardToFen, ParsedGame } from './ccpd-parser';
import { MIN_GAIN, material } from './tactic-solver';

export interface Candidate {
  /** 走完幾手之後的局面（就是 source 的 #N） */
  plies: number;
  /** 那個局面的棋子擺法 */
  fen: string;
  first: 'red' | 'black';
  /** 實戰裡 mover 幾步就賺到了（1 到 maxMoves） */
  moves: number;
  /** 實戰裡 mover 走的第一步（ICCS） */
  actual: string;
  /** 實戰的子力差變化（mover 視角） */
  swing: number;
}

/** 棋譜每一手之後的子力差（紅方減黑方），第 0 項是起始局面 */
export function materialSeries(game: ParsedGame): number[] {
  const board = boardFromFen(game.fen, 'mine');
  const series = [material(board, PlayerColor.RED)];
  for (const move of game.moves) {
    const { from, to } = fromIccs(move);
    applyMove(board, from, to);
    series.push(material(board, PlayerColor.RED));
  }
  return series;
}

/** 候選局面：maxMoves 步內實戰就賺到 minGain 以上、之後兩手還保持住，而且更少的步數賺不到 */
export function findCandidates(game: ParsedGame, maxMoves = 2, minGain = MIN_GAIN): Candidate[] {
  const series = materialSeries(game);
  const found: Candidate[] = [];
  for (let t = 0; t < game.moves.length; t++) {
    const redMoves = (game.first === PlayerColor.RED) === (t % 2 === 0);
    const sign = redMoves ? 1 : -1;
    const gainAfter = (plies: number): number => sign * (series[Math.min(plies, series.length - 1)] - series[t]);
    for (let n = 1; n <= maxMoves; n++) {
      const done = t + 2 * n - 1; // mover 走完第 n 步之後的手數
      if (done + 2 > game.moves.length) break;
      if (n > 1 && gainAfter(t + 2 * (n - 1) - 1) >= minGain) break; // 更少的步數就賺到了：交給較小的 n
      if ([done, done + 1, done + 2].every((p) => gainAfter(p) >= minGain)) {
        found.push({ plies: t, fen: '', first: redMoves ? 'red' : 'black', moves: n, actual: game.moves[t], swing: gainAfter(done + 1) });
        break;
      }
    }
  }
  // 第二趟：重播到每個候選局面，記下擺法
  const board = boardFromFen(game.fen, 'mine');
  let next = 0;
  for (let t = 0; next < found.length; t++) {
    while (next < found.length && found[next].plies === t) found[next++].fen = boardToFen(board);
    if (t < game.moves.length) {
      const { from, to } = fromIccs(game.moves[t]);
      applyMove(board, from, to);
    }
  }
  return found;
}
