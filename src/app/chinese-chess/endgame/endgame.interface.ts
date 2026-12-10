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
