'use strict';
// 第2章 中立ルート N-4 学士院の書庫塔（作業A15）。2-4 の中立版。本棚（岩）と吹き抜けの2階（高さ3）、はしご
// 学士院長メルヴィンは3ラウンドごとに守護像を1体よみがえらせる。2階の右奥の「台座」を壊すと止まる

BATTLES['N-4'] = {
  name: "第2章　学士院の書庫塔",
  goal: "学士院長メルヴィンを倒せ（右奥の台座を壊すと守護像が増えなくなる）",
  victory: {"type": "boss", "tag": "melvin"},
  heights: [
    '333333333333',
    '333333333333',
    '333333333333',
    '330000000033',
    '330000000033',
    '330000000033',
    '330000000033',
    '330000000033',
    '330000000033',
    '000000000000',
    '000000000000',
    '000000000000',
  ],
  terrain: [
    'ssssssssssss',
    'ssssssssssss',
    'ssssssssssss',
    'sslsrssrslss',
    'ssssssssssss',
    'ssrrsrrsrrss',
    'ssssssssssss',
    'sslrrssrrlss',
    'ssssssssssss',
    'ssssssssssss',
    'ssssssssssss',
    'ssssssssssss',
  ],
  rot: 2,
  deploy: [[4, 11], [5, 11], [6, 11], [7, 11], [5, 10], [6, 10], [4, 10], [7, 10]],
  deployDir: 3,
  bgm: 'boss',
  joinOnWin: ["sera"],
  enemies: [
    {"type": "melvin", "lv": 11, "x": 6, "y": 1, "dir": 1, "tag": "melvin", "boss": true},
    {"type": "statue", "lv": 9, "x": 10, "y": 0, "dir": 1, "tag": "pedestal", "name": "守護像の台座", "machine": true, "ai": "still", "bonus": {"hp": -12, "def": 2, "mdef": -6, "spd": -3}},
    {"type": "statue", "lv": 9, "x": 4, "y": 4, "dir": 1, "machine": true},
    {"type": "scholar", "lv": 9, "x": 1, "y": 4, "dir": 1},
    {"type": "guard_archer", "lv": 9, "x": 0, "y": 8, "dir": 1},
    {"type": "temple_priest", "lv": 9, "x": 7, "y": 1, "dir": 1},
  ],
  events: [
    {"id": "start", "when": {"start": true}, "talk": [
      {"who": "メルヴィン", "text": "ようこそ、底段の諸君。わたくしの書庫に、泥のついた靴で上がり込むとは。"},
      {"who": "メルヴィン", "text": "知ってどうなさる。真実は、知った者の数だけ重くなる。この街は、その重さに耐えられませんよ。"},
      {"who": "ロウ", "text": "耐えられるかどうかは、俺たちが決める。どけ、じいさん！"},
      {"who": "ヨハン", "text": "あの像は台座から動いとる。右奥の台座を壊せば、もう起き上がらんはずじゃ。"}]},
    {"id": "statue", "when": {"every": 3, "alive": "pedestal"}, "repeat": true,
     "spawn": [{"type": "statue", "lv": 9, "x": 6, "y": 3, "dir": 1, "machine": true}],
     "talk": [{"who": "メルヴィン", "text": "起きなさい。書庫の番人たち。"}]},
    {"id": "pedestal", "when": {"ko": "pedestal"}, "talk": [
      {"who": "ヨハン", "text": "台座が割れた！ これでもう増えんわい！"}]},
    {"id": "sera", "when": {"hpBelow": {"tag": "melvin", "ratio": 0.5}}, "talk": [
      {"who": "？？？", "text": "先生、もうおやめなさい。隠すための知識なんて、知識じゃないわ。"},
      {"who": "メルヴィン", "text": "セラ……破門した弟子が、何の用です。"}]},
  ],
  intro: "書庫塔の2階にいる学士院長を倒せ。守護像は物理に強く魔法に弱い。",
};
