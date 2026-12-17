'use strict';
// 第2章 秩序ルート L-4 学士院の書庫塔（作業A15）。2-4 の秩序版。地形は N-4 と同じ（N-4.js の後に読む）。台座は奥の中央
// 衛兵長ガルムが加勢（イリスの護衛として）

BATTLES['L-4'] = {
  name: "第2章　学士院の書庫塔",
  goal: "学士院長メルヴィンを倒せ（奥の中央の台座を壊すと守護像が増えなくなる）",
  victory: {"type": "boss", "tag": "melvin"},
  heights: BATTLES['N-4'].heights,
  terrain: BATTLES['N-4'].terrain,
  rot: 2,
  deploy: [[4, 11], [5, 11], [6, 11], [7, 11], [5, 10], [6, 10], [4, 10], [7, 10]],
  deployDir: 3,
  bgm: 'boss',
  enemies: [
    {"type": "melvin", "lv": 12, "x": 3, "y": 1, "dir": 1, "tag": "melvin", "boss": true},
    {"type": "statue", "lv": 12, "x": 6, "y": 0, "dir": 1, "tag": "pedestal", "name": "守護像の台座", "machine": true, "ai": "still", "bonus": {"hp": -12, "def": 2, "mdef": -6, "spd": -3}},
    {"type": "statue", "lv": 12, "x": 4, "y": 4, "dir": 1, "machine": true},
    {"type": "scholar", "lv": 12, "x": 10, "y": 4, "dir": 1},
    {"type": "guard_archer", "lv": 12, "x": 11, "y": 8, "dir": 1},
  ],
  events: [
    {"id": "start", "when": {"start": true}, "spawn": [{"type": "garm", "lv": 11, "x": 6, "y": 9, "dir": 3, "team": "player", "guest": true}],
     "talk": [
      {"who": "メルヴィン", "text": "執政官の姫君が、底段の鍛冶屋と衛兵長を連れて。……お父上のご命令ですかな。"},
      {"who": "イリス", "text": "いいえ。私の意思です。父が何を恐れているのか、ここの記録を見せていただきます。"},
      {"who": "ガルム", "text": "……姫の護衛だ。鍛冶屋、今日だけは背中を預けてやる。"},
      {"who": "ヨハン", "text": "像は台座から動いとる。奥の真ん中じゃ！"}]},
    {"id": "statue", "when": {"every": 3, "alive": "pedestal"}, "repeat": true,
     "spawn": [{"type": "statue", "lv": 11, "x": 6, "y": 3, "dir": 1, "machine": true}],
     "talk": [{"who": "メルヴィン", "text": "起きなさい。書庫の番人たち。"}]},
    {"id": "pedestal", "when": {"ko": "pedestal"}, "talk": [{"who": "ヨハン", "text": "台座が割れたわい！"}]},
  ],
  intro: "書庫塔の学士院長を倒せ。ガルムは自分で戦う。守護像は物理に強く魔法に弱い。",
};
