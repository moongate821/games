'use strict';
// 序章 P-1（形式は js/data/battles/index.js）

BATTLES['P-1'] = {
  name: "序章　鍛冶通り",
  goal: "衛兵を全滅させよ",
  victory: {"type": "annihilate"},
  heights: [
    '222000000222',
    '222001000222',
    '222000000002',
    '000000000002',
    '222000100222',
    '222111111222',
    '221111111122',
    '221111111111',
    '222000100222',
    '222000000222',
    '222000000022',
    '222000000022',
  ],
  terrain: [
    'rrrssssssrrr',
    'rrrsscsssrrr',
    'rrrssssssssr',
    'sssssssssssr',
    'rrrssscssrrr',
    'rrrssssssrrr',
    'rrddssssssrr',
    'rrdcssssssss',
    'rrrssscssrrr',
    'rrrssssssrrr',
    'rrrsssssssrr',
    'rrrsssssssrr',
  ],
  rot: 2,
  deploy: [[4, 1], [6, 1], [5, 0], [7, 0], [4, 0], [8, 1]],
  deployDir: 1,
  enemies: [
    {"type": "guard", "lv": 1, "x": 1, "y": 3, "dir": 0, "name": "路地の衛兵"},
    {"type": "guard", "lv": 1, "x": 6, "y": 9, "dir": 3},
    {"type": "guard", "lv": 1, "x": 4, "y": 10, "dir": 3},
    {"type": "guard_archer", "lv": 1, "x": 7, "y": 11, "dir": 3},
  ],
  events: [
    {"id": "tutorial", "when": {"start": true}, "talk": [{"who": "ハンナ", "text": "敵の背中を取りなさい。正面より、ずっと効くわ。"}, {"who": "ロウ", "text": "路地の奴、こっちに横っ腹を向けてるじゃねえか。"}]},
  ],
  intro: "鍛冶通りに踏み込んだ衛兵を追い払え。",
};
