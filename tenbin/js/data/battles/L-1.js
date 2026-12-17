'use strict';
// 第2章 秩序ルート L-1（作業A15）。P-1 と同じ鍛冶通りの夜（地形は P-1.js を借りる。P-1.js の後に読む）
// シエナは隊を離れ（absent）、同盟側に立って現れ、3ラウンド目に去る。路地の奥から伏兵が湧く

BATTLES['L-1'] = {
  name: "第2章　鍛冶通り再訪（夜）",
  goal: "同盟の兵を全滅させよ",
  victory: {"type": "annihilate"},
  heights: BATTLES['P-1'].heights,
  terrain: BATTLES['P-1'].terrain,
  rot: 2,
  deploy: [[4, 1], [6, 1], [5, 0], [7, 0], [4, 0], [8, 1]],
  deployDir: 1,
  absent: ["siena"],
  bgm: 'route_law',
  enemies: [
    {"type": "siena", "lv": 12, "x": 7, "y": 11, "dir": 3, "tag": "siena_foe", "ai": "cautious"},
    {"type": "miner", "lv": 11, "x": 5, "y": 8, "dir": 3},
    {"type": "neighbor", "lv": 9, "x": 1, "y": 3, "dir": 0, "name": "隣の鋳物屋"},
    {"type": "neighbor", "lv": 9, "x": 4, "y": 10, "dir": 3},
    {"type": "league_archer", "lv": 11, "x": 10, "y": 7, "dir": 2},
  ],
  events: [
    {"id": "start", "when": {"start": true}, "join": ["iris"], "joinAt": [6, 0],
     "talk": [
      {"who": "イリス", "text": "同盟の武器庫が、この通りのどこかにあるはずです。……ロウ、ここはあなたの通りですね。"},
      {"who": "隣の鋳物屋", "text": "ロウ……お前、天段の旗の下で、俺たちの通りに来たのか。"},
      {"who": "ロウ", "text": "武器を置いてくれ、おっちゃん。俺は、誰も殺したくない。"}]},
    {"id": "siena", "when": {"round": 2}, "talk": [
      {"who": "シエナ", "text": "……ロウ。あたしはここに残るって言ったよね。弟たちの通りに、天段の兵は入れさせない。"},
      {"who": "ロウ", "text": "シエナ！ 撃つなよ……頼むから。"}]},
    {"id": "siena_out", "when": {"round": 3}, "leave": "siena_foe", "talk": [
      {"who": "シエナ", "text": "……やっぱり、あんたには撃てない。でも、もう一緒には行けない。"},
      {"who": "シエナ", "text": "さよなら、ロウ。……死なないでよ。"}]},
    {"id": "ambush1", "when": {"round": 4}, "spawn": [
      {"type": "miner", "lv": 9, "x": 0, "y": 3, "dir": 0}, {"type": "neighbor", "lv": 8, "x": 11, "y": 7, "dir": 2}],
     "talk": [{"who": "同盟の坑夫", "text": "路地の奥から回れ！ 天段の犬を挟め！"}]},
  ],
  intro: "夜の鍛冶通りで、同盟の兵を鎮めよ。かつての隣人もいる。",
};
