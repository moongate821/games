'use strict';
// 第2章 混沌ルート C-4 学士院の書庫塔（作業A15）。2-4 の混沌版。地形は N-4 と同じ（N-4.js を先に読むこと）
// 同盟の坑夫が加勢。勝つとザーラが正式に加入し、テオは資料を守るため一時離脱（leaveOnWin）

BATTLES['C-4'] = {
  name: "第2章　学士院の書庫塔",
  goal: "学士院長メルヴィンを倒せ（左奥の台座を壊すと守護像が増えなくなる）",
  victory: {"type": "boss", "tag": "melvin"},
  heights: BATTLES['N-4'].heights,
  terrain: BATTLES['N-4'].terrain,
  rot: 2,
  deploy: [[4, 11], [5, 11], [6, 11], [7, 11], [5, 10], [6, 10], [4, 10], [7, 10]],
  deployDir: 3,
  bgm: 'boss',
  joinOnWin: ["zara"],
  leaveOnWin: ["teo"],
  enemies: [
    {"type": "melvin", "lv": 13, "x": 5, "y": 1, "dir": 1, "tag": "melvin", "boss": true},
    {"type": "statue", "lv": 10, "x": 1, "y": 0, "dir": 1, "tag": "pedestal", "name": "守護像の台座", "machine": true, "ai": "still", "bonus": {"hp": -12, "def": 2, "mdef": -6, "spd": -3}},
    {"type": "statue", "lv": 10, "x": 5, "y": 4, "dir": 1, "machine": true},
    {"type": "statue", "lv": 10, "x": 6, "y": 6, "dir": 1, "machine": true},
    {"type": "scholar", "lv": 10, "x": 10, "y": 4, "dir": 1},
    {"type": "guard_archer", "lv": 10, "x": 11, "y": 8, "dir": 1},
    {"type": "temple_priest", "lv": 10, "x": 4, "y": 1, "dir": 1},
  ],
  events: [
    {"id": "start", "when": {"start": true}, "spawn": [{"member": "zara", "guest": true, "x": 6, "y": 9, "dir": 3}],
     "talk": [
      {"who": "メルヴィン", "text": "同盟の首領まで連れて、わたくしの書庫へ。……本を焼きに来たのですかな。"},
      {"who": "ザーラ", "text": "あんたらが隠してきたもの、全部引きずり出してやるさね。燃やすかどうかは、それからだ。"},
      {"who": "テオ", "text": "……燃やさせない。ここの記録は、街みんなのものだ。"},
      {"who": "ヨハン", "text": "像は台座から動いとる。今度は左奥じゃ！"}]},
    {"id": "statue", "when": {"every": 3, "alive": "pedestal"}, "repeat": true,
     "spawn": [{"type": "statue", "lv": 11, "x": 6, "y": 3, "dir": 1, "machine": true}],
     "talk": [{"who": "メルヴィン", "text": "起きなさい。書庫の番人たち。"}]},
    {"id": "pedestal", "when": {"ko": "pedestal"}, "talk": [{"who": "ヨハン", "text": "台座が割れたわい！"}]},
  ],
  intro: "書庫塔の学士院長を倒せ。守護像は物理に強く魔法に弱い。",
};
