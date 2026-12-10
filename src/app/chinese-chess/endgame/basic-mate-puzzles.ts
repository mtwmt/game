// 少子殺局題庫（本站自編，自動產生，請勿手動編輯）
//
// 局面由本站自行擺設，答案樹以本站規則窮舉算出，沒有使用外部題庫或引擎。
// 產生方式：改 scripts/endgame/basic-mate-input.json 後執行
//   node scripts/endgame/solve-basic-mates.mjs --build
//
// fen：棋子擺法（大寫紅方）；first：先走的一方；moves：玩家幾手內取勝
// lines：所有必勝變化，每條是以空格分開的 ICCS 著法（a–i 為紅方視角由左到右，0–9 由紅方底線往上），
//        玩家與對方輪流；source：本站自編・<殺法名>
import type { EndgamePuzzle } from './endgame.interface';

export const BASIC_MATE_PUZZLES: readonly EndgamePuzzle[] = [
 {
  "id": "basic-1",
  "theme": "馬炮",
  "level": "入門",
  "fen": "4k4/9/4N4/C8/9/9/9/9/9/4K4",
  "first": "red",
  "moves": 1,
  "lines": [
   "a6e6"
  ],
  "source": "本站自編・馬後炮"
 },
 {
  "id": "basic-2",
  "theme": "雙炮",
  "level": "入門",
  "fen": "3k5/9/9/3C5/C8/9/9/9/9/4K4",
  "first": "red",
  "moves": 1,
  "lines": [
   "a5d5"
  ],
  "source": "本站自編・重炮"
 },
 {
  "id": "basic-3",
  "theme": "單車",
  "level": "入門",
  "fen": "3k1a3/9/9/9/9/9/9/9/5R3/4K4",
  "first": "red",
  "moves": 1,
  "lines": [
   "f1d1"
  ],
  "source": "本站自編・白臉將"
 },
 {
  "id": "basic-4",
  "theme": "單炮",
  "level": "入門",
  "fen": "3ak4/4a4/9/9/C8/9/9/9/9/5K3",
  "first": "red",
  "moves": 1,
  "lines": [
   "a5a9"
  ],
  "source": "本站自編・悶宮"
 },
 {
  "id": "basic-5",
  "theme": "車馬",
  "level": "入門",
  "fen": "4k4/4a4/5R3/7N1/9/9/9/9/3K5/9",
  "first": "red",
  "moves": 1,
  "lines": [
   "h6g8"
  ],
  "source": "本站自編・臥槽馬"
 },
 {
  "id": "basic-6",
  "theme": "車馬",
  "level": "入門",
  "fen": "4ka3/3Ra2N1/b8/9/9/9/9/9/9/4K4",
  "first": "red",
  "moves": 1,
  "lines": [
   "h8f7"
  ],
  "source": "本站自編・掛角馬"
 },
 {
  "id": "basic-7",
  "theme": "雙車",
  "level": "基礎",
  "fen": "9/4k4/3a5/9/3r5/R8/9/5KR2/9/9",
  "first": "red",
  "moves": 2,
  "lines": [
   "a4a8 e8e7 g2g7",
   "a4a8 e8e9 g2g9"
  ],
  "source": "本站自編・雙車錯"
 },
 {
  "id": "basic-8",
  "theme": "車馬",
  "level": "基礎",
  "fen": "9/4k4/b8/N8/9/8R/9/9/3K5/9",
  "first": "red",
  "moves": 2,
  "lines": [
   "a6c7 e8e7 i4i7",
   "a6c7 e8e9 i4i9",
   "a6c7 e8f8 i4f4"
  ],
  "source": "本站自編・釣魚馬"
 },
 {
  "id": "basic-9",
  "theme": "雙炮",
  "level": "基礎",
  "fen": "3k5/9/8b/9/7C1/9/9/9/5C3/4K4",
  "first": "red",
  "moves": 2,
  "lines": [
   "h5d5 d9d8 f1d1",
   "h5d5 i7g5 f1d1",
   "h5d5 i7g9 f1d1"
  ],
  "source": "本站自編・重炮"
 },
 {
  "id": "basic-10",
  "theme": "雙兵",
  "level": "基礎",
  "fen": "3ak4/5P3/b2P5/9/9/9/9/9/9/3K5",
  "first": "red",
  "moves": 2,
  "lines": [
   "d7d8 a7c5 d8d9",
   "d7d8 a7c9 d8d9",
   "d7d8 d9e8 d8e8"
  ],
  "source": "本站自編・二鬼拍門"
 },
 {
  "id": "basic-11",
  "theme": "馬兵",
  "level": "基礎",
  "fen": "4k1b2/3P5/9/9/8N/9/9/5K3/9/9",
  "first": "red",
  "moves": 2,
  "lines": [
   "i5g6 g9e7 g6e7",
   "i5g6 g9i7 g6i7"
  ],
  "source": "本站自編・困斃"
 },
 {
  "id": "basic-12",
  "theme": "雙車",
  "level": "基礎",
  "fen": "2b1ka3/4a4/4R4/9/7R1/9/9/4K4/9/9",
  "first": "red",
  "moves": 2,
  "lines": [
   "e7e8 e9d9 h5d5",
   "e7e8 f9e8 h5h9"
  ],
  "source": "本站自編・大膽穿心"
 },
 {
  "id": "basic-13",
  "theme": "車炮",
  "level": "基礎",
  "fen": "3nk4/4a4/4b4/4C4/9/5R3/9/9/9/4K4",
  "first": "red",
  "moves": 2,
  "lines": [
   "e0f0 d9b8 f4f9",
   "e0f0 d9c7 f4f9"
  ],
  "source": "本站自編・鐵門栓"
 },
 {
  "id": "basic-14",
  "theme": "單車",
  "level": "進階",
  "fen": "9/9/b2k5/9/9/9/9/9/5K1R1/9",
  "first": "red",
  "moves": 3,
  "lines": [
   "f1e1 a7c5 e1e0 c5a7 h1d1",
   "f1e1 a7c5 e1e0 c5e7 h1d1",
   "f1e1 a7c5 e1e0 d7d8 h1d1",
   "f1e1 a7c5 e1e2 c5a7 h1d1",
   "f1e1 a7c5 e1e2 c5e7 h1d1",
   "f1e1 a7c5 e1e2 d7d8 h1d1",
   "f1e1 a7c5 h1h0 c5a7 h0d0",
   "f1e1 a7c5 h1h0 c5e7 h0d0",
   "f1e1 a7c5 h1h0 d7d8 h0d0",
   "f1e1 a7c5 h1h2 c5a7 h2d2",
   "f1e1 a7c5 h1h2 c5e7 h2d2",
   "f1e1 a7c5 h1h2 d7d8 h2d2",
   "f1e1 a7c5 h1h3 c5a7 h3d3",
   "f1e1 a7c5 h1h3 c5e7 h3d3",
   "f1e1 a7c5 h1h3 d7d8 h3d3",
   "f1e1 a7c5 h1h4 c5a7 h4d4",
   "f1e1 a7c5 h1h4 c5e7 h4d4",
   "f1e1 a7c5 h1h4 d7d8 h4d4",
   "f1e1 a7c5 h1h5 c5a7 h5d5",
   "f1e1 a7c5 h1h5 c5e7 h5d5",
   "f1e1 a7c5 h1h5 d7d8 h5d5",
   "f1e1 a7c5 h1h6 c5a7 h6d6",
   "f1e1 a7c5 h1h6 c5e7 h6d6",
   "f1e1 a7c5 h1h6 d7d8 h6d6",
   "f1e1 a7c9 e1e0 c9a7 h1d1",
   "f1e1 a7c9 e1e0 c9e7 h1d1",
   "f1e1 a7c9 e1e0 d7d8 h1d1",
   "f1e1 a7c9 e1e2 c9a7 h1d1",
   "f1e1 a7c9 e1e2 c9e7 h1d1",
   "f1e1 a7c9 e1e2 d7d8 h1d1",
   "f1e1 a7c9 h1h0 c9a7 h0d0",
   "f1e1 a7c9 h1h0 c9e7 h0d0",
   "f1e1 a7c9 h1h0 d7d8 h0d0",
   "f1e1 a7c9 h1h2 c9a7 h2d2",
   "f1e1 a7c9 h1h2 c9e7 h2d2",
   "f1e1 a7c9 h1h2 d7d8 h2d2",
   "f1e1 a7c9 h1h3 c9a7 h3d3",
   "f1e1 a7c9 h1h3 c9e7 h3d3",
   "f1e1 a7c9 h1h3 d7d8 h3d3",
   "f1e1 a7c9 h1h4 c9a7 h4d4",
   "f1e1 a7c9 h1h4 c9e7 h4d4",
   "f1e1 a7c9 h1h4 d7d8 h4d4",
   "f1e1 a7c9 h1h5 c9a7 h5d5",
   "f1e1 a7c9 h1h5 c9e7 h5d5",
   "f1e1 a7c9 h1h5 d7d8 h5d5",
   "f1e1 a7c9 h1h6 c9a7 h6d6",
   "f1e1 a7c9 h1h6 c9e7 h6d6",
   "f1e1 a7c9 h1h6 d7d8 h6d6",
   "f1e1 d7d8 e1e0 a7c5 h1d1",
   "f1e1 d7d8 e1e0 a7c9 h1d1",
   "f1e1 d7d8 e1e0 d8d7 h1d1",
   "f1e1 d7d8 e1e0 d8d9 h1d1",
   "f1e1 d7d8 e1e2 a7c5 h1d1",
   "f1e1 d7d8 e1e2 a7c9 h1d1",
   "f1e1 d7d8 e1e2 d8d7 h1d1",
   "f1e1 d7d8 e1e2 d8d9 h1d1",
   "f1e1 d7d8 h1h0 a7c5 h0d0",
   "f1e1 d7d8 h1h0 a7c9 h0d0",
   "f1e1 d7d8 h1h0 d8d7 h0d0",
   "f1e1 d7d8 h1h0 d8d9 h0d0",
   "f1e1 d7d8 h1h2 a7c5 h2d2",
   "f1e1 d7d8 h1h2 a7c9 h2d2",
   "f1e1 d7d8 h1h2 d8d7 h2d2",
   "f1e1 d7d8 h1h2 d8d9 h2d2",
   "f1e1 d7d8 h1h3 a7c5 h3d3",
   "f1e1 d7d8 h1h3 a7c9 h3d3",
   "f1e1 d7d8 h1h3 d8d7 h3d3",
   "f1e1 d7d8 h1h3 d8d9 h3d3",
   "f1e1 d7d8 h1h4 a7c5 h4d4",
   "f1e1 d7d8 h1h4 a7c9 h4d4",
   "f1e1 d7d8 h1h4 d8d7 h4d4",
   "f1e1 d7d8 h1h4 d8d9 h4d4",
   "f1e1 d7d8 h1h5 a7c5 h5d5",
   "f1e1 d7d8 h1h5 a7c9 h5d5",
   "f1e1 d7d8 h1h5 d8d7 h5d5",
   "f1e1 d7d8 h1h5 d8d9 h5d5",
   "f1e1 d7d8 h1h6 a7c5 h6d6",
   "f1e1 d7d8 h1h6 a7c9 h6d6",
   "f1e1 d7d8 h1h6 d8d7 h6d6",
   "f1e1 d7d8 h1h6 d8d9 h6d6"
  ],
  "source": "本站自編・單車殺"
 },
 {
  "id": "basic-15",
  "theme": "車馬",
  "level": "進階",
  "fen": "5a3/4k4/6R2/9/9/4N4/9/9/5K3/9",
  "first": "red",
  "moves": 3,
  "lines": [
   "g7d7 e8e9 e4f6 f9e8 f6g8"
  ],
  "source": "本站自編・臥槽馬"
 },
 {
  "id": "basic-16",
  "theme": "馬炮",
  "level": "進階",
  "fen": "9/3ka4/9/9/1N7/9/9/3C5/9/3K5",
  "first": "red",
  "moves": 3,
  "lines": [
   "b5d4 e8d7 d4e6 d8e8 d2e2"
  ],
  "source": "本站自編・馬後炮"
 },
 {
  "id": "basic-17",
  "theme": "雙車",
  "level": "進階",
  "fen": "9/9/2Ra1k3/9/R8/7r1/9/9/3K5/9",
  "first": "red",
  "moves": 3,
  "lines": [
   "c7d7 f7f8 a5a8 f8f9 d7d9",
   "c7d7 f7f8 d7d8 f8f7 a5a7",
   "c7d7 f7f8 d7d8 f8f9 a5a9"
  ],
  "source": "本站自編・雙車錯"
 },
 {
  "id": "basic-18",
  "theme": "車馬",
  "level": "進階",
  "fen": "4ka3/9/5a3/4N4/9/9/9/9/9/R2K5",
  "first": "red",
  "moves": 3,
  "lines": [
   "e6c7 f7e8 a0a9 e8d9 a9d9",
   "e6c7 f7e8 d0e0",
   "e6c7 f9e8 a0a9 e8d9 a9d9"
  ],
  "source": "本站自編・釣魚馬"
 }
];
