'use strict';
// 第2章 秩序ルート L-2（作業A15）。坑道の奥。⑤暗闇：灯りと松明の近くしか見えない。松明は拾える（gimmicks.js）
// 曲がりくねった坑道を抜けて、左上の隠れ家に到達する

BATTLES['L-2'] = {
  name: "第2章　坑道の奥",
  goal: "同盟の隠れ家（左上）にたどり着け",
  victory: {"type": "reach", "tiles": [[0, 0], [1, 0], [0, 1], [1, 1]]},
  heights: [
    '333300000000',
    '333300003330',
    '003000003030',
    '003333333030',
    '000002000030',
    '022222022220',
    '020000010000',
    '010111111100',
    '010100000100',
    '011110111110',
    '000001000010',
    '000011111110',
  ],
  terrain: [
    'ddddrrrrrrrr',
    'ddddrrrrdddr',
    'rrdrrrrrdrdr',
    'rrdddddddrdr',
    'rrrrrdrrrrdr',
    'rdddddrddddr',
    'rdrrrrrdrrrr',
    'rdrdddddddrr',
    'rdrdrrrrrdrr',
    'rdddrddddddr',
    'rrrrrdrrrrdr',
    'rrrrdddddddr',
  ],
  rot: 2,
  deploy: [[5, 11], [6, 11], [7, 11], [8, 11], [9, 11], [4, 11]],
  deployDir: 3,
  dark: {"lights": [[7, 11, 3], [1, 0, 2]], "torches": [[5, 9], [3, 5], [8, 3]], "torchRadius": 3},
  enemies: [
    {"type": "beetle", "lv": 8, "x": 10, "y": 9, "dir": 1},
    {"type": "beetle", "lv": 8, "x": 1, "y": 7, "dir": 1},
    {"type": "beetle", "lv": 8, "x": 10, "y": 2, "dir": 1},
    {"type": "miner", "lv": 8, "x": 6, "y": 3, "dir": 1, "ai": "hold"},
    {"type": "league_archer", "lv": 8, "x": 2, "y": 3, "dir": 1, "ai": "hold"},
    {"type": "miner", "lv": 8, "x": 2, "y": 1, "dir": 1, "ai": "hold"},
  ],
  events: [
    {"id": "start", "when": {"start": true}, "talk": [
      {"who": "グラド", "text": "暗えな。松明を拾え。灯りのない所にいる奴は、こっちからは見えねえ。"},
      {"who": "イリス", "text": "坑道の壁……継ぎ目がまっすぐです。掘ったのではなく、石を積んで造られている。"}]},
    {"id": "beetle", "when": {"round": 2}, "talk": [{"who": "ハンナ", "text": "何かいる……！ 甲虫よ。暗いところから来るわ、灯りのそばを離れないで。"}]},
    {"id": "water", "when": {"reach": {"tiles": [[5, 4], [5, 5], [4, 5]]}}, "flag": "saw_seep", "talk": [
      {"who": "テオ", "text": "壁から水がにじんでる。……ここは涸れた底段の真下なのに。上の水が、どこかから漏れてきてるんだ。"}]},
  ],
  intro: "暗い坑道を抜け、同盟の隠れ家へ。松明を拾うと周りが見える。",
};
