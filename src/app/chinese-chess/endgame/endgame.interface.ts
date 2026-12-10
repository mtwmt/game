/** 殘局種類：殺局（CCPD 實戰題）、少子殺局（本站自編）、得子（CCPD 局面、本站算答案）；之後的新種類加在這裡 */
export type EndgameKind = 'kill' | 'basic' | 'tactic';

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
  /** 得子題得到什麼（棋子名稱，例如「車」）；過關訊息「過關！得車」用，沒有就只寫「過關！」 */
  gain?: string;
  /** 少子殺局的殺法名稱（例如「馬後炮」）；過關訊息「過關！馬後炮」用，沒有就取 source 裡「本站自編・」後面的字 */
  pattern?: string;
  source: string;
}
