'use strict';
// 第2章 中立ルート N-3（作業A15）。貯水槽の水位が2ラウンドごとに 0⇔2 を行き来する（water）
// 水位が上がると、槽の底のマスは水（移動2・回避−15）になり、高さ2まで持ち上がる。高さ2の島は濡れない

BATTLES['N-3'] = {
  name: "第2章　天水路の貯水槽",
  goal: "衛兵を全滅させよ",
  victory: {"type": "annihilate"},
  heights: [
    '333333333333',
    '333333333333',
    '331000000133',
    '330000000033',
    '330020020033',
    '330000000033',
    '330000000033',
    '330020020033',
    '330000000033',
    '331000000133',
    '333333333333',
    '333333333333',
  ],
  terrain: [
    'ssssssssssss',
    'sssssrrsssss',
    'ssssssssssss',
    'ssssssssssss',
    'ssssdssdssss',
    'ssssssssssss',
    'ssssssssssss',
    'ssssdssdssss',
    'ssssssssssss',
    'ssssssssssss',
    'ssssssssssss',
    'ssssssssssss',
  ],
  rot: 2,
  deploy: [[4, 11], [5, 11], [6, 11], [7, 11], [5, 10], [6, 10], [4, 10], [7, 10]],
  deployDir: 3,
  water: {"levels": [0, 2], "every": 2},
  enemies: [
    {"type": "guard_archer", "lv": 9, "x": 1, "y": 1, "dir": 1},
    {"type": "guard_archer", "lv": 9, "x": 10, "y": 1, "dir": 1},
    {"type": "court_mage", "lv": 9, "x": 4, "y": 0, "dir": 1},
    {"type": "heavy_guard", "lv": 9, "x": 4, "y": 4, "dir": 1},
    {"type": "heavy_guard", "lv": 9, "x": 7, "y": 4, "dir": 1},
    {"type": "guard", "lv": 9, "x": 2, "y": 6, "dir": 1},
    {"type": "temple_priest", "lv": 9, "x": 5, "y": 0, "dir": 1},
  ],
  events: [
    {"id": "start", "when": {"start": true}, "talk": [
      {"who": "テオ", "text": "この貯水槽、底の石が新しい。何度も水を抜いて、何かを直そうとした跡だ。"},
      {"who": "ベルトラン", "text": "水位が上下している。上がれば底は水浸しだ。島か、壁の上に立て。"}]},
    {"id": "crack", "when": {"reach": {"tiles": [[4, 2], [5, 2], [6, 2], [7, 2]]}}, "flag": "saw_crack", "talk": [
      {"who": "ロウ", "text": "なんだ、この壁……ひびが、上まで続いてる。水がにじみ出てるぞ。"},
      {"who": "テオ", "text": "これは貯水槽の壁じゃない。……大堰そのものだ。天水湖をせき止めている、あの大堰の根元なんだよ。"}]},
    {"id": "half", "when": {"round": 4}, "talk": [
      {"who": "イリス", "text": "父が恐れていたのは……これなのですね。"}]},
  ],
  intro: "上下する水位に気をつけて、衛兵を倒せ。奥の壁（上の段の手前）を調べると何かがわかる。",
};
