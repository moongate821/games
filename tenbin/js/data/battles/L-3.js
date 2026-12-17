'use strict';
// 第2章 秩序ルート L-3（作業A15）。廃精錬所の砦。⑥ダメージ床：鉱滓（'m'）の上で手番を始めると傷を負う
// 砦の指揮官は同盟の副官ドルク

BATTLES['L-3'] = {
  name: "第2章　廃精錬所の砦",
  goal: "砦の指揮官ドルクを倒せ",
  victory: {"type": "boss", "tag": "dork"},
  heights: [
    '444444444444',
    '444444444444',
    '443333333344',
    '333222222333',
    '222222222222',
    '222111111222',
    '111111111111',
    '111000000111',
    '000000000000',
    '000000000000',
    '000000000000',
    '000000000000',
  ],
  terrain: [
    'ssssssssssss',
    'ssrrssssrrss',
    'ssssssssssss',
    'rrsmmssmmsrr',
    'ssssssssssss',
    'srrsmmmmsrrs',
    'ssssssssssss',
    'smmssrrssmms',
    'dddddddddddd',
    'ddmddddddmdd',
    'dddddddddddd',
    'dddddddddddd',
  ],
  props: [[2, 1, 'tower'], [3, 1, 'wall'], [8, 1, 'wall'], [9, 1, 'tower'], [0, 3, 'wall'], [1, 3, 'wall'], [10, 3, 'wall'], [11, 3, 'wall'], [1, 5, 'wall'], [2, 5, 'tower'], [9, 5, 'tower'], [10, 5, 'wall'], [0, 0, 'banner'], [11, 0, 'banner']],
  rot: 2,
  deploy: [[4, 11], [5, 11], [6, 11], [7, 11], [5, 10], [6, 10], [4, 10], [7, 10]],
  deployDir: 3,
  enemies: [
    {"type": "dork", "lv": 11, "x": 6, "y": 0, "dir": 1, "tag": "dork", "boss": true},
    {"type": "miner", "lv": 8, "x": 5, "y": 4, "dir": 1},
    {"type": "miner", "lv": 8, "x": 7, "y": 4, "dir": 1},
    {"type": "league_archer", "lv": 8, "x": 1, "y": 0, "dir": 1},
    {"type": "league_archer", "lv": 8, "x": 10, "y": 0, "dir": 1},
    {"type": "mercenary", "lv": 8, "x": 2, "y": 6, "dir": 1},
  ],
  events: [
    {"id": "start", "when": {"start": true}, "talk": [
      {"who": "ドルク", "text": "天段の娘を連れて、よくも来やがったな、鍛冶屋の倅！ 鉱滓の上で焼け死ね！"},
      {"who": "ヨハン", "text": "赤黒い床は鉱滓じゃ。まだ熱い。手番の始めに乗っとると、火傷するぞ。"}]},
    {"id": "dork_half", "when": {"hpBelow": {"tag": "dork", "ratio": 0.5}}, "talk": [
      {"who": "ドルク", "text": "姐さんは……もう上へ向かった。俺たちは、時間を稼げりゃそれでいいんだ！"}]},
    {"id": "reinforce", "when": {"round": 4}, "spawn": [{"type": "miner", "lv": 10, "x": 0, "y": 4, "dir": 0}]},
  ],
  intro: "鉱滓の床を避けながら、砦の上のドルクを倒せ。",
};
