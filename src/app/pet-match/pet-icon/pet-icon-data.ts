/**
 * 連連看寵物圖示（24×24 viewBox）
 * 每個圖形預設以墨色描邊；mirror 會再以中線鏡射畫一次（左右對稱的耳朵、眼睛等）
 * 純資料、不依賴 Angular，方便另外產生預覽表
 */

export interface PetShape {
  d: string;
  fill: string;
  /** 以 x = 12 為軸鏡射再畫一份 */
  mirror?: boolean;
  /** false：不描邊（細節、內耳） */
  stroke?: boolean;
}

export type PetName =
  | 'dog'
  | 'cat'
  | 'mouse'
  | 'hamster'
  | 'rabbit'
  | 'fox'
  | 'bear'
  | 'panda'
  | 'pig'
  | 'frog'
  | 'monkey'
  | 'butterfly';

/** 牌面順序：對應遊戲中的寵物類型編號 */
export const PET_NAMES: readonly PetName[] = [
  'dog',
  'cat',
  'mouse',
  'hamster',
  'rabbit',
  'fox',
  'bear',
  'panda',
  'pig',
  'frog',
  'monkey',
  'butterfly',
];

export const PET_LABELS: Readonly<Record<PetName, string>> = {
  dog: '狗',
  cat: '貓',
  mouse: '老鼠',
  hamster: '倉鼠',
  rabbit: '兔子',
  fox: '狐狸',
  bear: '熊',
  panda: '熊貓',
  pig: '豬',
  frog: '青蛙',
  monkey: '猴子',
  butterfly: '蝴蝶',
};

const INK = '#2b231d';
const CREAM = '#f6f0e2';
const PINK = '#e8a39a';
const PINK_DARK = '#cf7f75';

/** 圓 */
const c = (cx: number, cy: number, r: number) => e(cx, cy, r, r);
/** 橢圓 */
function e(cx: number, cy: number, rx: number, ry: number): string {
  return `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
}

export const PET_SHAPES: Readonly<Record<PetName, readonly PetShape[]>> = {
  // 垂耳、圓頭、淺色口鼻
  dog: [
    { d: 'M5.2 5.6c-2.2 0-3.2 3.2-2.8 6.8.3 2.2 2.2 2.6 3.2.8L7.8 8C7.6 6.6 6.6 5.6 5.2 5.6Z', fill: '#7a5232', mirror: true },
    { d: 'M12 5.2c-3.7 0-6.2 2.7-6.2 6.6 0 4.4 2.7 7.9 6.2 7.9s6.2-3.5 6.2-7.9c0-3.9-2.5-6.6-6.2-6.6Z', fill: '#c9a36b' },
    { d: e(12, 15.6, 3.1, 2.5), fill: CREAM },
    { d: 'M10.5 13.6h3L12 15.3Z', fill: INK },
    { d: c(9.5, 10.6, 0.95), fill: INK, mirror: true, stroke: false },
  ],
  // 尖耳、鬍鬚
  cat: [
    { d: 'M4.8 4l3.6 4a7.4 7.4 0 0 1 7.2 0L19.2 4l.5 7c.4.9.6 1.9.6 2.9 0 4-3.7 6.6-8.3 6.6s-8.3-2.6-8.3-6.6c0-1 .2-2 .6-2.9Z', fill: '#a8a097' },
    { d: 'M6.2 6.6l1.7 2-1.5 1.3Z', fill: PINK, mirror: true, stroke: false },
    { d: e(9.3, 12.6, 1, 1.35), fill: INK, mirror: true, stroke: false },
    { d: 'M11.1 14.8h1.8L12 15.9Z', fill: PINK_DARK },
    { d: 'M3.2 14.6l4.2.6M3.6 17.2l3.9-.8', fill: 'none', mirror: true },
  ],
  // 超大圓耳、尖嘴
  mouse: [
    { d: c(6.4, 7.8, 4.1), fill: '#cfc8bd', mirror: true },
    { d: c(6.4, 7.8, 2.3), fill: PINK, mirror: true, stroke: false },
    { d: 'M12 8.6c-3.6 0-5.8 2.8-5.8 5.8 0 2.5 2.6 5.3 5.8 6.5 3.2-1.2 5.8-4 5.8-6.5 0-3-2.2-5.8-5.8-5.8Z', fill: '#cfc8bd' },
    { d: c(10, 13.4, 0.9), fill: INK, mirror: true, stroke: false },
    { d: c(12, 18.7, 1), fill: PINK_DARK },
  ],
  // 小耳、寬圓臉、白色臉頰
  hamster: [
    { d: c(7, 6.8, 2.1), fill: '#e0b05e', mirror: true },
    { d: e(12, 13.4, 8.6, 7), fill: '#e0b05e' },
    { d: e(7, 15.2, 2.6, 2.1), fill: CREAM, mirror: true, stroke: false },
    { d: c(9, 11.8, 1), fill: INK, mirror: true, stroke: false },
    { d: 'M11.2 13.9h1.6l-.8.9Z', fill: PINK_DARK },
    { d: 'M12 14.8v.7c-.4.5-1 .5-1.4.1M12 15.5c.4.5 1 .5 1.4.1', fill: 'none' },
  ],
  // 長耳
  rabbit: [
    { d: 'M8 10.4C6.6 6.6 6.8 2.4 8.4 2.1s2.9 3.4 2.7 8.3Z', fill: CREAM, mirror: true },
    { d: e(8.9, 6.4, 0.75, 2.7), fill: PINK, mirror: true, stroke: false },
    { d: e(12, 15.2, 6.3, 5.6), fill: CREAM },
    { d: c(9.6, 14.3, 0.9), fill: INK, mirror: true, stroke: false },
    { d: 'M11.1 16.4h1.8L12 17.4Z', fill: PINK_DARK },
    { d: 'M12 17.4v.9c-.5.6-1.4.7-1.9.2M12 18.3c.5.6 1.4.7 1.9.2', fill: 'none' },
  ],
  // 尖耳、倒三角臉、白頰
  fox: [
    { d: 'M3.8 4l4.6 3.4h7.2L20.2 4l-.6 6.8L12 20.6 4.4 10.8Z', fill: '#c8642f' },
    { d: 'M4.4 10.8 12 20.6l7.6-9.8c-2.3.4-4.3 1.6-5.1 3.7H9.5c-.8-2.1-2.8-3.3-5.1-3.7Z', fill: CREAM },
    { d: 'M5.2 5.6l2.4 1.8-2 1.6Z', fill: INK, mirror: true, stroke: false },
    { d: e(9.2, 11.4, 0.8, 1.1), fill: INK, mirror: true, stroke: false },
    { d: c(12, 19, 1.1), fill: INK },
  ],
  // 圓耳、深棕、淺色口鼻
  bear: [
    { d: c(6.4, 7.2, 2.9), fill: '#9a6a40', mirror: true },
    { d: c(6.4, 7.2, 1.4), fill: '#d6b98c', mirror: true, stroke: false },
    { d: e(12, 13.4, 7.5, 6.9), fill: '#9a6a40' },
    { d: e(12, 16, 3.3, 2.6), fill: '#d6b98c' },
    { d: e(12, 14.9, 1.4, 0.95), fill: INK, stroke: false },
    { d: c(8.9, 11.6, 1), fill: INK, mirror: true, stroke: false },
  ],
  // 黑耳、黑眼圈
  panda: [
    { d: c(6.6, 7, 2.7), fill: INK, mirror: true },
    { d: e(12, 13.3, 7.5, 6.9), fill: CREAM },
    { d: 'M7.2 12.2c.6-1.9 2.5-2.8 3.4-1.7.8 1-.2 3.3-1.9 3.8-1.3.3-1.9-.8-1.5-2.1Z', fill: INK, mirror: true, stroke: false },
    { d: c(9.3, 12.3, 0.6), fill: CREAM, mirror: true, stroke: false },
    { d: e(12, 16.2, 1.3, 0.85), fill: INK, stroke: false },
    { d: 'M12 17v.8c-.5.5-1.2.5-1.6.1M12 17.8c.5.5 1.2.5 1.6.1', fill: 'none' },
  ],
  // 折耳、大鼻孔
  pig: [
    { d: 'M4.6 5l5.4 2.4-4 3.6Z', fill: PINK_DARK, mirror: true },
    { d: e(12, 13.4, 7.7, 6.9), fill: PINK },
    { d: e(12, 15.4, 3.3, 2.4), fill: PINK_DARK },
    { d: e(10.9, 15.4, 0.6, 0.95), fill: INK, mirror: true, stroke: false },
    { d: c(8.7, 11.3, 0.95), fill: INK, mirror: true, stroke: false },
  ],
  // 頭頂凸眼、大嘴
  frog: [
    { d: e(12, 14, 8.8, 6.1), fill: '#86a85c' },
    { d: c(7.3, 7.8, 3.1), fill: '#86a85c', mirror: true },
    { d: c(7.3, 7.8, 1.7), fill: CREAM, mirror: true, stroke: false },
    { d: c(7.3, 8, 0.95), fill: INK, mirror: true, stroke: false },
    { d: 'M6.4 15.2c3.1 2.7 8.1 2.7 11.2 0', fill: 'none' },
    { d: c(10.8, 12.6, 0.4), fill: INK, mirror: true, stroke: false },
  ],
  // 側耳、心形淺色臉
  monkey: [
    { d: c(4.4, 12, 2.7), fill: '#8a5e3a', mirror: true },
    { d: c(4.4, 12, 1.4), fill: '#e2c49a', mirror: true, stroke: false },
    { d: e(12, 12, 7.1, 7.3), fill: '#8a5e3a' },
    { d: 'M12 9.4c-1-1.7-4.7-1.7-4.7 1.4 0 1.2.6 2 .4 3-.4 2.1 1.4 4.9 4.3 4.9s4.7-2.8 4.3-4.9c-.2-1 .4-1.8.4-3 0-3.1-3.7-3.1-4.7-1.4Z', fill: '#e2c49a' },
    { d: c(10, 11.8, 0.9), fill: INK, mirror: true, stroke: false },
    { d: c(11.3, 14.5, 0.4), fill: INK, mirror: true, stroke: false },
    { d: 'M10.4 16.3c1 .8 2.2.8 3.2 0', fill: 'none' },
  ],
  // 翅膀剪影
  butterfly: [
    { d: 'M11.2 11.2C9.6 6.4 5.8 3.4 3.4 4.2 1.6 4.8 2.2 9 4.9 10.7c1.7 1.1 4 1 6.3.5Z', fill: '#c9553a', mirror: true },
    { d: 'M11.2 12.6c-2.7.2-5.5 1.4-6.2 3.7-.6 2.5 1.6 4.1 3.5 3.1 1.7-.8 2.5-3.5 2.7-6.8Z', fill: '#e7b04a', mirror: true },
    { d: 'M12 7.4c.7 0 1 .8 1 2v7.4c0 1.2-.3 2-1 2s-1-.8-1-2V9.4c0-1.2.3-2 1-2Z', fill: INK },
    { d: 'M11.6 7.6C11 5.4 10 4.2 9 3.8', fill: 'none', mirror: true },
  ],
};

/** 鏡射變換：以 x = 12 為軸 */
export const MIRROR_TRANSFORM = 'matrix(-1 0 0 1 24 0)';
export const PET_STROKE = INK;
export const PET_STROKE_WIDTH = 1.3;
