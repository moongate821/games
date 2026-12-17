'use strict';
// 第2章 中立ルート N-2（作業A15）。中央の大きな昇降機（地形 'e'）が毎ラウンド 0⇔4 を往復する

BATTLES['N-2'] = {
  name: "第2章　大天秤の機関室",
  goal: "最上段の停止レバー（奥の2マス）にたどり着け",
  victory: {"type": "reach", "tiles": [[5, 0], [6, 0]]},
  heights: [
    '444444444444',
    '444444444444',
    '444400004444',
    '443300003344',
    '333300003333',
    '332200002233',
    '222200002222',
    '221100001122',
    '111111111111',
    '100000000001',
    '000000000000',
    '000000000000',
  ],
  terrain: [
    'rrrrrssrrrrr',
    'ssssssssssss',
    'sssseeeessss',
    'srrseeeesrrs',
    'sssseeeessss',
    'sssseeeessss',
    'srsseeeessrs',
    'sssseeeessss',
    'ssssssssssss',
    'ssssrssrssss',
    'ssssssssssss',
    'ssssssssssss',
  ],
  rot: 2,
  deploy: [[4, 11], [5, 11], [6, 11], [7, 11], [5, 10], [6, 10], [4, 10], [7, 10]],
  deployDir: 3,
  lift: {"heights": [0, 4], "every": 1},
  enemies: [
    {"type": "heavy_guard", "lv": 6, "x": 3, "y": 8, "dir": 1},
    {"type": "heavy_guard", "lv": 6, "x": 8, "y": 8, "dir": 1},
    {"type": "guard_archer", "lv": 6, "x": 0, "y": 4, "dir": 1},
    {"type": "guard_archer", "lv": 6, "x": 11, "y": 4, "dir": 1},
    {"type": "scholar", "lv": 6, "x": 2, "y": 1, "dir": 1},
    {"type": "guard", "lv": 6, "x": 5, "y": 1, "dir": 1, "ai": "hold"},
    {"type": "temple_priest", "lv": 6, "x": 8, "y": 1, "dir": 1},
  ],
  events: [
    {"id": "start", "when": {"start": true}, "talk": [
      {"who": "ヨハン", "text": "聞こえるか、この軋み。大天秤の心臓じゃ。荷を上げ下ろしするだけの機械が、こんな音を出すものか。"},
      {"who": "ヨハン", "text": "真ん中の床ごと上下しとる。上に着いた瞬間に飛び移れ。奥のレバーを倒せば、機関は止まる。"},
      {"who": "テオ", "text": "止めて、中を見よう。何を逃がしているのか、確かめるんだ。"}]},
    {"id": "reinforce", "when": {"round": 4}, "spawn": [
      {"type": "guard", "lv": 10, "x": 1, "y": 1, "dir": 1}],
     "talk": [{"who": "衛兵", "text": "機関に触れさせるな！ 学士院長のご命令だ！"}]},
    {"id": "near", "when": {"reach": {"tiles": [[4, 1], [5, 1], [6, 1], [7, 1]]}}, "talk": [
      {"who": "ヨハン", "text": "あと一歩じゃ！ レバーに手をかけろ！"}]},
  ],
  intro: "上下する床を使って、最上段のレバーへ。",
};
