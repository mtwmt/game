import { ChessPiece } from '../chinese-chess-piece.interface';
import { ENDGAME_PUZZLES } from '../endgame/endgame-puzzles';
import { boardFromFen, fromIccs } from '../endgame/endgame-utils';
import { moveNotation } from './chinese-chess-notation';

type Board = (ChessPiece | null)[][];

const START_FEN = 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR';

/** 用 ICCS 著法算記譜（盤面是走之前的） */
function notate(board: Board, move: string): string {
  const { from, to } = fromIccs(move);
  return moveNotation(board, from, to);
}

/** 直接在盤面上走一步，不檢查規則（只用來擺出題目走到一半的局面） */
function play(board: Board, move: string): void {
  const { from, to } = fromIccs(move);
  const piece = board[from.y][from.x]!;
  board[to.y][to.x] = piece;
  board[from.y][from.x] = null;
  piece.position = to;
}

function puzzleBoard(id: string): Board {
  const puzzle = ENDGAME_PUZZLES.find((p) => p.id === id);
  if (!puzzle) throw new Error(`題庫裡沒有 ${id}`);
  return boardFromFen(puzzle.fen, id);
}

describe('moveNotation：一般記譜', () => {
  const start = () => boardFromFen(START_FEN, 'start');

  it('紅方用中文數字：炮二平五、馬二進三、兵七進一、車九進一', () => {
    const board = start();
    expect(notate(board, 'h2e2')).toBe('炮二平五');
    expect(notate(board, 'h0g2')).toBe('馬二進三');
    expect(notate(board, 'c3c4')).toBe('兵七進一');
    expect(notate(board, 'a0a1')).toBe('車九進一');
    expect(notate(board, 'c0e2')).toBe('相七進五');
    expect(notate(board, 'f0e1')).toBe('仕四進五');
    expect(notate(board, 'e0e1')).toBe('帥五進一');
  });

  it('黑方用阿拉伯數字：砲8平5、馬2進3、卒3進1、車1進1', () => {
    const board = start();
    expect(notate(board, 'h7e7')).toBe('砲8平5');
    expect(notate(board, 'b9c7')).toBe('馬2進3');
    expect(notate(board, 'c6c5')).toBe('卒3進1');
    expect(notate(board, 'a9a8')).toBe('車1進1');
    expect(notate(board, 'e9e8')).toBe('將5進1');
  });

  it('退：紅車退回、黑砲退回', () => {
    const board = boardFromFen('3k5/9/9/9/9/9/9/R8/9/c3K4', 'back');
    expect(notate(board, 'a2a0')).toBe('車九退二');
    expect(notate(board, 'a0a5')).toBe('砲1退5');
  });

  it('起點沒有棋子時回傳空字串', () => {
    expect(notate(start(), 'e4e5')).toBe('');
  });
});

describe('moveNotation：同一路兩顆同兵種用前／後（reviewer A2 點名的提示）', () => {
  it('第 67 題 ccpd-tactics-45-p20：d 路兩顆紅車，提示 d9e9 是「前車平五」，另一顆是「後車平五」', () => {
    const board = puzzleBoard('ccpd-tactics-45-p20');
    expect(notate(board, 'd9e9')).toBe('前車平五');
    expect(notate(board, 'd8e8')).toBe('後車平五');
  });

  it('第 74 題 ccpd-tactics-7-p46：e 路兩顆紅炮，提示 e2d2 是「後炮平六」，e6d6 是「前炮平六」', () => {
    const board = puzzleBoard('ccpd-tactics-7-p46');
    expect(notate(board, 'e2d2')).toBe('後炮平六');
    expect(notate(board, 'e6d6')).toBe('前炮平六');
  });

  it('第 63 題 ccpd-tactics-26-p12：g 路兩顆紅馬，提示 g8i7 是「前馬退一」，g7i6 是「後馬退一」', () => {
    const board = puzzleBoard('ccpd-tactics-26-p12');
    expect(notate(board, 'g8i7')).toBe('前馬退一');
    expect(notate(board, 'g7i6')).toBe('後馬退一');
  });

  it('第 42 題 ccpd-endgame-20-p30（黑方）：走完 h1f2、e0e1，f 路兩顆黑馬，f2h3 是「前馬退8」，f3h4 是「後馬退8」', () => {
    const board = puzzleBoard('ccpd-endgame-20-p30');
    play(board, 'h1f2');
    play(board, 'e0e1');
    expect(notate(board, 'f2h3')).toBe('前馬退8');
    expect(notate(board, 'f3h4')).toBe('後馬退8');
  });

  it('黑方的前後也從黑方看：往紅方那邊（棋盤下方）的是前', () => {
    // 黑砲在 b7、b2；黑方的前方是 b2
    const board = boardFromFen('4k4/9/1c7/9/9/9/9/1c7/9/3K5', 'black-order');
    expect(notate(board, 'b2b0')).toBe('前砲進2');
    expect(notate(board, 'b7b8')).toBe('後砲退1');
  });

  it('仕、相在同一路不分前後，照常寫路數', () => {
    const board = boardFromFen('3k5/9/9/9/9/9/9/3A5/9/3AK4', 'advisors');
    expect(notate(board, 'd0e1')).toBe('仕六進五');
    expect(notate(board, 'd2e1')).toBe('仕六退五');
  });
});

describe('moveNotation：三顆以上的兵卒', () => {
  it('三顆紅兵：前兵、中兵、後兵', () => {
    const board = boardFromFen('3k5/9/4P4/4P4/4P4/9/9/9/9/4K4', 'three-red');
    expect(notate(board, 'e7d7')).toBe('前兵平六');
    expect(notate(board, 'e6d6')).toBe('中兵平六');
    expect(notate(board, 'e5f5')).toBe('後兵平四');
  });

  it('三顆黑卒：前方在下', () => {
    const board = boardFromFen('5k3/9/9/9/9/4p4/4p4/4p4/9/3K5', 'three-black');
    expect(notate(board, 'e2d2')).toBe('前卒平4');
    expect(notate(board, 'e3f3')).toBe('中卒平6');
    expect(notate(board, 'e4d4')).toBe('後卒平4');
  });

  it('四顆、五顆兵依序用一到五，從前方數起', () => {
    const four = boardFromFen('3k5/9/4P4/4P4/4P4/4P4/9/9/9/5K3', 'four');
    expect(notate(four, 'e7d7')).toBe('一兵平六');
    expect(notate(four, 'e6d6')).toBe('二兵平六');
    expect(notate(four, 'e5d5')).toBe('三兵平六');
    expect(notate(four, 'e4e5')).toBe('四兵進一');

    const five = boardFromFen('3k5/4P4/4P4/4P4/4P4/4P4/9/9/9/5K3', 'five');
    expect(notate(five, 'e8d8')).toBe('一兵平六');
    expect(notate(five, 'e4d4')).toBe('五兵平六');
  });

  it('不同路的同兵種不算在一起', () => {
    const board = boardFromFen('3k5/9/9/9/9/9/P1P1P1P1P/9/9/4K4', 'spread');
    expect(notate(board, 'e3e4')).toBe('兵五進一');
  });
});
