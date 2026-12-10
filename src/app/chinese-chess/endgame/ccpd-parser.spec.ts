import { CCPD_FIXTURES } from './ccpd-parser.fixtures';
import { normalizeNotation, parsePgn, positionAfter, splitPgn, START_FEN } from './ccpd-parser';

describe('CCPD 棋譜解析器', () => {
  it('現有 75 題：把棋譜走到 source 的那一手，局面與先走方都要和題庫一模一樣', () => {
    expect(CCPD_FIXTURES).toHaveLength(75);
    const mismatches = CCPD_FIXTURES.filter((f) => {
      const ply = Number(f.source.split('#')[1]);
      const got = positionAfter(f.pgn, ply);
      return got.error !== null || got.fen !== f.fen.split(' ')[0] || got.toMove !== f.first;
    }).map((f) => f.source);
    expect(mismatches).toEqual([]);
  });

  it('記譜正規化：全形、中文數字與繁簡寫法都收成同一種', () => {
    expect(normalizeNotation('馬６退４')).toBe(normalizeNotation('马6退4'));
    expect(normalizeNotation('炮二平五')).toBe('炮2平5');
    expect(normalizeNotation('砲８平５')).toBe('炮8平5');
  });

  it('拆出 FEN 與著法，略過結果與註解', () => {
    const { fen, moves } = splitPgn('[FEN "4k4/9/9/9/9/9/9/9/9/4K4 w - - 0 1"]\n\n1. 帥五平四 {註解}\n2. 將５平４\n\n1-0\n');
    expect(fen).toContain('4k4');
    expect(moves).toEqual(['帥五平四', '將５平４']);
  });

  it('沒有 FEN 的棋譜從標準開局起算、紅方先走', () => {
    const game = parsePgn('1. 炮二平五\n2. 馬８進７\n3. 馬二進三\n');
    expect(game.error).toBeNull();
    expect(game.fen).toBe(START_FEN);
    expect(game.moves).toEqual(['h2e2', 'h9g7', 'h0g2']);
  });

  it('解析不了的著法要記下原因，不猜', () => {
    const game = parsePgn('1. 炮二平五\n2. 車１進９\n');
    expect(game.moves).toEqual(['h2e2']);
    expect(game.error).toContain('第 2 手');
  });

  it('同一路兩顆同兵種，棋譜沒寫前後但只有一顆走得動：照路數認出來', () => {
    // 紅炮在七路兩顆，後面那顆被自己的炮擋住、進二走不了
    const game = parsePgn('[FEN "3k5/9/9/9/9/2C6/9/2C6/9/4K4 w - - 0 1"]\n\n1. 炮七進二\n');
    expect(game.error).toBeNull();
  });
});
