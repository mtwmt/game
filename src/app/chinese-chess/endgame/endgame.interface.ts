/** 殘局種類：殺局（CCPD 實戰題）、少子殺局（本站自編）；之後的新種類加在這裡 */
export type EndgameKind = 'kill' | 'basic';

/** 各種類的題庫 */
export type EndgameLibrary = Readonly<Record<EndgameKind, readonly EndgamePuzzle[]>>;

/** 一道殘局題（資料格式見 endgame-puzzles.ts 開頭的說明） */
export interface EndgamePuzzle {
  id: string;
  theme: string;
  level: string;
  fen: string;
  first: 'red' | 'black';
  /** 玩家幾手內取勝 */
  moves: number;
  /** 所有必勝變化：以空格分開的 ICCS 著法，玩家與對方輪流 */
  lines: string[];
  source: string;
}
