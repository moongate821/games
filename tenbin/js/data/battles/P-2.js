'use strict';
// 序章 P-2（形式は js/data/battles/index.js）

BATTLES['P-2'] = {
  name: '序章　下層門の坂',
  goal: '上層衛兵を全滅させよ',
  victory: { type: 'annihilate' },
  heights: [
    '000000000000',
    '000000000000',
    '000000000000',
    '011000000110',
    '222222222222',
    '222222222222',
    '222322223222',
    '222223322222',
    '444444444444',
    '444444444444',
    '444444444444',
    '444444444444',
  ],
  terrain: [
    'gggggggggggg',
    'wwwggggggwww',
    'gfggggggggfg',
    'gggggrrggggg',
    'ggffggggffgg',
    'ggggrgggrggg',
    'gggggggggggg',
    'ffggggggggff',
    'ggrggggggrgg',
    'gggggggggggg',
    'ggfggggggfgg',
    'gggggggggggg',
  ],
  props: [[0, 0, 'house'], [11, 0, 'house2'], [0, 11, 'deadtree'], [11, 11, 'bush']],
  rot: 2,
  gold: 120, // 敵を減らしても序章の稼ぎは鉄の剣1本分に（A8）
  deploy: [[5, 1], [7, 1], [4, 0], [6, 0], [3, 0], [8, 0]],
  deployDir: 1,
  enemies: [
    { type: 'guard',         lv: 1, x: 4, y: 8,  dir: 3, name: '上層衛兵' },
    { type: 'guard',         lv: 1, x: 7, y: 8,  dir: 3, name: '上層衛兵', elem: 'wind' },
    { type: 'guard_archer',  lv: 1, x: 6, y: 9,  dir: 3 },
  ],
  intro: '上の段に陣取る上層衛兵を打ち破れ。',
};
