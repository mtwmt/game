// 得子題庫（自動產生，請勿手動編輯；產生方式見 scripts/endgame/mine-tactics.mjs 檔頭）
//
// 局面：Chinese Chess Practical Dataset (CCPD) 的實戰棋譜走到 source 那一手之後的局面
//   Copyright (c) 2026 Yu-Han Tseng
//   署名：Yu-Han Tseng and Bo-Nian Chen (2026), Chinese Chess Practical Dataset (CCPD)
//   https://github.com/Yvonne761/Chinese-Chess-Practical-Dataset （commit 368a47a947773dd8692c026e286dd19b6277b993）
//   授權：CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
//   本站的修改：從棋譜截取局面（source 是「CCPD 內的檔案路徑#走了幾手」）、主題與難度由本站標示。
//
// 答案（lines）：本站以自己的規則程式窮舉計算（tactic-solver.ts），沒有使用外部引擎或外部答案。
//   「得子」＝玩家 N 步內，不論對方怎麼應，走完最後一步、雙方把能吃的子吃完之後，子力淨賺至少 3 分
//   （車 9、炮 5、馬 4、士象 2、兵 1、過河兵 2）；N 步內有殺法的局面不收。
//   已知限制：吃子延伸只看吃子，看不到更遠的反擊。
//
// fen：棋子擺法（大寫紅方）；first：先走的一方；moves：玩家幾手內得子；gain：得到的子
// lines：所有達標變化，每條是以空格分開的 ICCS 著法（a–i 為紅方視角由左到右，0–9 由紅方底線往上），
//        玩家與對方輪流，最後一步是玩家的吃子，或走完讓對方無棋可走（將死、困斃）；source：CCPD 內的檔案路徑#截取的手數
import type { EndgamePuzzle } from './endgame.interface';

export const TACTIC_PUZZLES: readonly EndgamePuzzle[] = [
 {
  "id": "ccpd-tactic-mid-262-p14",
  "theme": "雙車",
  "level": "入門",
  "fen": "2b1kab2/4a4/9/p1pR2N1p/4P4/9/P1P5P/Nr1A5/3K5/2r2A3",
  "first": "black",
  "moves": 1,
  "lines": [
   "b2a2"
  ],
  "gain": "馬",
  "source": "中局/00000262.pgn#14"
 },
 {
  "id": "ccpd-tactic-game-772-p36",
  "theme": "雙馬",
  "level": "入門",
  "fen": "3akab2/9/2n1b1c2/4p3p/c1p6/PN7/2P1P3P/4B4/9/2BAKA1N1",
  "first": "red",
  "moves": 1,
  "lines": [
   "a4a5"
  ],
  "gain": "炮",
  "source": "對局/大師對局/以棋手分類/許銀川/00000772.pgn#36"
 },
 {
  "id": "ccpd-tactic-game-2543-p38",
  "theme": "車馬",
  "level": "入門",
  "fen": "4kab2/4a4/1c2b1n2/6p1p/p1p1P4/1R4P2/2P4rP/N1r1B4/9/2BAKAR2",
  "first": "red",
  "moves": 1,
  "lines": [
   "b4b7"
  ],
  "gain": "炮",
  "source": "對局/大師對局/以棋手分類/許銀川/00002543.pgn#38"
 },
 {
  "id": "ccpd-tactic-game-312-p81",
  "theme": "雙炮",
  "level": "入門",
  "fen": "3k1c3/4a4/5a3/p3P4/1cb3R1p/P5N2/8P/4B4/4A4/4K4",
  "first": "black",
  "moves": 1,
  "lines": [
   "b5g5"
  ],
  "gain": "車",
  "source": "對局/大師對局/以棋手分類/楊官璘/00000312.pgn#81"
 },
 {
  "id": "ccpd-tactic-game-4344-p37",
  "theme": "雙馬",
  "level": "入門",
  "fen": "2b1kabn1/4a4/2n6/p1p1R1C1p/9/2P3P2/P7P/N3B4/4A4/3K1AB2",
  "first": "black",
  "moves": 1,
  "lines": [
   "c7e6"
  ],
  "gain": "車",
  "source": "對局/大師對局/以開局分類/中炮局/00004344.pgn#37"
 },
 {
  "id": "ccpd-tactic-game-1010-p56",
  "theme": "車馬",
  "level": "入門",
  "fen": "4ka3/4ac3/2P1b2r1/r7p/1R7/3Nn4/P3P1p1P/9/4N4/2BAKAB2",
  "first": "red",
  "moves": 1,
  "lines": [
   "e3e4"
  ],
  "gain": "馬",
  "source": "對局/大師對局/以賽事分類/世界盃/00001010.pgn#56"
 },
 {
  "id": "ccpd-tactic-game-5673-p67",
  "theme": "雙炮",
  "level": "入門",
  "fen": "3ak4/4a4/4b4/p8/2b3P1p/7cC/P3N3P/4B4/6c2/3AK4",
  "first": "black",
  "moves": 1,
  "lines": [
   "i5i4"
  ],
  "gain": "炮",
  "source": "對局/大師對局/以賽事分類/全國賽對局譜/00005673.pgn#67"
 },
 {
  "id": "ccpd-tactic-game-10863-p28",
  "theme": "馬炮",
  "level": "入門",
  "fen": "2baka1n1/9/c3b4/p3p1N1p/3n5/2r3P2/P3Pc2P/1C2B1C2/3N5/3AKAB2",
  "first": "red",
  "moves": 1,
  "lines": [
   "e2c4"
  ],
  "gain": "車",
  "source": "對局/大師對局/以賽事分類/全國賽對局譜/00010863.pgn#28"
 },
 {
  "id": "ccpd-tactic-game-2470-p54",
  "theme": "車炮",
  "level": "進階",
  "fen": "2nk1a3/2R1a4/4b4/pr2r3p/6p2/P7P/4P1PC1/1c2B4/4A4/1R2KAB2",
  "first": "red",
  "moves": 2,
  "lines": [
   "h3h9 e7g9 c8c9"
  ],
  "gain": "馬",
  "source": "對局/大師對局/以棋手分類/趙國榮/00002470.pgn#54"
 },
 {
  "id": "ccpd-tactic-game-365-p47",
  "theme": "馬炮",
  "level": "進階",
  "fen": "2bak2C1/4a4/6c2/p3p3p/2pn5/6BN1/P1P1P3P/9/4K1n2/1N1A1A3",
  "first": "black",
  "moves": 2,
  "lines": [
   "g1f3 e1d1 d5c3",
   "g1f3 e1d1 d5e3",
   "g1f3 e1d1 f3h4",
   "g1f3 e1d1 g7d7",
   "g1f3 e1e0 f3h4",
   "g1f3 e1e2 d5c3",
   "g1f3 e1e2 f3h4",
   "g1f3 e1f1 d5e3",
   "g1f3 e1f1 f3h4",
   "g1f3 e1f1 g7f7"
  ],
  "gain": "馬",
  "source": "對局/大師對局/以賽事分類/世界盃/00000365.pgn#47"
 },
 {
  "id": "ccpd-tactic-game-571-p30",
  "theme": "車馬",
  "level": "進階",
  "fen": "2bR1abr1/4k4/1r4nc1/p3p2Rp/2p6/4c1N2/P1P5P/2N1B4/4A4/3K1AB2",
  "first": "red",
  "moves": 2,
  "lines": [
   "g4f6 b7f7 f6e4",
   "g4f6 b7f7 f6h7",
   "g4f6 b7f7 h6h7",
   "g4f6 e8e7 f6e4",
   "g4f6 e8e7 f6h7",
   "g4f6 e8e7 h6h7",
   "g4f6 e8f8 f6e4",
   "g4f6 e8f8 f6h7",
   "g4f6 e8f8 h6h7"
  ],
  "gain": "炮",
  "source": "對局/大師對局/以賽事分類/世界盃/00000571.pgn#30"
 },
 {
  "id": "ccpd-tactic-game-100-p65",
  "theme": "綜合",
  "level": "進階",
  "fen": "4kab2/4a1c2/4b4/p5n2/7Rp/1r7/P3P3P/4BC3/4A4/N3KAB2",
  "first": "black",
  "moves": 2,
  "lines": [
   "b4b0 e1d0 b0a0",
   "b4b0 e2c0 b0a0",
   "b4b0 e2c0 b0c0",
   "b4b0 e2c0 g8g0"
  ],
  "gain": "馬",
  "source": "對局/大師對局/以賽事分類/世界智力運動會/00000100.pgn#65"
 },
 {
  "id": "ccpd-tactic-game-520-p59",
  "theme": "車馬",
  "level": "進階",
  "fen": "4kab2/4a4/4b1n2/p3p3p/6p2/3N3r1/P3P1P1P/3R2N2/4RK3/2r2A3",
  "first": "black",
  "moves": 2,
  "lines": [
   "h4f4 d2f2 f4d4",
   "h4f4 d4f3 f4f3"
  ],
  "gain": "馬",
  "source": "對局/大師對局/以賽事分類/全國賽對局譜/00000520.pgn#59"
 },
 {
  "id": "ccpd-tactic-game-1087-p60",
  "theme": "雙炮",
  "level": "進階",
  "fen": "4kab2/3na2c1/b8/8C/3C2p2/2P1P4/P3n1P2/4B4/4A4/2B1KA3",
  "first": "red",
  "moves": 2,
  "lines": [
   "d5e5 d8e6 e5e3",
   "d5e5 e8d7 e5e3",
   "d5e5 e8d9 e5e3",
   "d5e5 e8d9 i6e6",
   "d5e5 e8f7 e5e3",
   "d5e5 e9d9 e5e3",
   "d5e5 g9e7 e5e3"
  ],
  "gain": "馬",
  "source": "對局/大師對局/以賽事分類/全國賽對局譜/00001087.pgn#60"
 },
 {
  "id": "ccpd-tactic-game-1898-p62",
  "theme": "雙車",
  "level": "進階",
  "fen": "3R1a3/4k1r2/b8/p7p/9/1cp6/P4n2P/4BA3/2r6/1R1K1AB2",
  "first": "red",
  "moves": 2,
  "lines": [
   "d9d8 e8e7 d8g8",
   "d9d8 e8e9 d8g8"
  ],
  "gain": "車",
  "source": "對局/大師對局/以賽事分類/全國賽對局譜/00001898.pgn#62"
 },
 {
  "id": "ccpd-tactic-game-2106-p64",
  "theme": "綜合",
  "level": "進階",
  "fen": "1cR2a3/4k4/3ab1n2/p5p1p/2b3c2/P8/8P/2C1r1N1B/4A4/2BAK4",
  "first": "red",
  "moves": 2,
  "lines": [
   "c9c8 e8e9 c0e2"
  ],
  "gain": "車",
  "source": "對局/大師對局/以賽事分類/全國賽對局譜/00002106.pgn#64"
 },
 {
  "id": "ccpd-tactic-game-3197-p110",
  "theme": "單馬",
  "level": "進階",
  "fen": "6N2/3k5/9/3r4p/9/9/P7P/4p4/2c2K3/3A5",
  "first": "red",
  "moves": 2,
  "lines": [
   "g9f7 d8d7 f7d6",
   "g9f7 d8d9 f7d6",
   "g9f7 d8e8 f7d6"
  ],
  "gain": "車",
  "source": "對局/大師對局/以賽事分類/全國賽對局譜/00003197.pgn#110"
 },
 {
  "id": "ccpd-tactic-game-7130-p61",
  "theme": "馬炮",
  "level": "進階",
  "fen": "4kab2/4a4/c3b4/2p6/p3N3C/2P3P2/1R7/n3B4/4A4/4KAB2",
  "first": "black",
  "moves": 2,
  "lines": [
   "a2c1 e0d0 c1b3"
  ],
  "gain": "車",
  "source": "對局/大師對局/以賽事分類/全國賽對局譜/00007130.pgn#61"
 },
 {
  "id": "ccpd-tactic-game-8062-p179",
  "theme": "單炮",
  "level": "進階",
  "fen": "2b1k4/4ac3/9/9/1P1R5/9/9/3A5/5K3/9",
  "first": "black",
  "moves": 2,
  "lines": [
   "e8f7 d5f5 f8f5"
  ],
  "gain": "車",
  "source": "對局/大師對局/以賽事分類/全國賽對局譜/00008062.pgn#179"
 },
 {
  "id": "ccpd-tactic-game-10330-p28",
  "theme": "綜合",
  "level": "進階",
  "fen": "4kab2/4a4/2c1bc1r1/pR2CR2p/2r2np2/9/P3P1P1P/2N6/4N4/2BAKAB2",
  "first": "red",
  "moves": 2,
  "lines": [
   "b6b9 c7c9 f6f5"
  ],
  "gain": "馬",
  "source": "對局/大師對局/以賽事分類/全國賽對局譜/00010330.pgn#28"
 },
 {
  "id": "ccpd-tactic-game-14738-p68",
  "theme": "單馬",
  "level": "進階",
  "fen": "9/3ka4/b1N2a3/2c5p/6c2/2P6/P7P/4BA3/9/2BAK4",
  "first": "red",
  "moves": 2,
  "lines": [
   "c7e6 d8d7 e6g5",
   "c7e6 d8d9 e6g5"
  ],
  "gain": "炮",
  "source": "對局/大師對局/以賽事分類/全國賽對局譜/00014738.pgn#68"
 },
 {
  "id": "ccpd-tactic-game-15415-p47",
  "theme": "車炮",
  "level": "進階",
  "fen": "2bak1b2/1C2a4/1P2c4/2p5p/6p2/1NPN5/6r1P/4r4/4A4/2RAKR3",
  "first": "black",
  "moves": 2,
  "lines": [
   "e2c2 d4e2 c2c0",
   "e2c2 d4e2 c2e2",
   "e2c2 d4e6 c2c0",
   "e2c2 e1d2 c2c0",
   "e2c2 e1f2 c2c0"
  ],
  "gain": "馬",
  "source": "對局/大師對局/以賽事分類/全國賽對局譜/00015415.pgn#47"
 },
 {
  "id": "ccpd-tactic-game-1642-p97",
  "theme": "單炮",
  "level": "進階",
  "fen": "9/4k4/9/p8/9/6P1P/7c1/4B4/2CKA4/2B2A3",
  "first": "black",
  "moves": 2,
  "lines": [
   "h3h1 d1d0 h1c1",
   "h3h1 d1d2 h1c1",
   "h3h1 e1d0 h1c1",
   "h3h1 e1d2 h1c1",
   "h3h1 e1f2 h1c1"
  ],
  "gain": "炮",
  "source": "對局/大師對局/以賽事分類/各地杯賽/00001642.pgn#97"
 },
 {
  "id": "ccpd-tactic-game-2144-p66",
  "theme": "單車",
  "level": "進階",
  "fen": "c3kab2/9/4ba3/4p4/2c5p/1R7/2P1r3P/B8/4AK3/3A5",
  "first": "red",
  "moves": 2,
  "lines": [
   "b4b9 c5c9 b9a9",
   "b4b9 e7c9 b9a9",
   "b4b9 e7c9 b9c9",
   "b4b9 e9e8 b9a9"
  ],
  "gain": "炮",
  "source": "對局/大師對局/以賽事分類/各地杯賽/00002144.pgn#66"
 },
 {
  "id": "ccpd-tactic-game-2301-p73",
  "theme": "單車",
  "level": "進階",
  "fen": "4kab2/4a4/3Cb4/pR6p/4C4/6r2/P5p1P/9/9/3AKA3",
  "first": "black",
  "moves": 2,
  "lines": [
   "g4e4 d0e1 e4e5",
   "g4e4 f0e1 e4e5"
  ],
  "gain": "炮",
  "source": "對局/大師對局/以賽事分類/各地杯賽/00002301.pgn#73"
 },
 {
  "id": "ccpd-tactic-game-5523-p51",
  "theme": "車炮",
  "level": "進階",
  "fen": "3ak1b2/4a4/2r3C2/p3p1p1p/3P5/9/P7P/C3K4/9/cR1A1A3",
  "first": "black",
  "moves": 2,
  "lines": [
   "c7c2 e2e1 c2a2"
  ],
  "gain": "炮",
  "source": "對局/大師對局/以賽事分類/各地杯賽/00005523.pgn#51"
 }
];
