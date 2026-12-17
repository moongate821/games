'use strict';
// 第2章 混沌ルート C-2（作業A15）。天段への大階段（高さ0→6）。防壁（岩）と木箱のバリケードで射線を切りながら登る攻城戦

BATTLES['C-2'] = {
  name: "第2章　天段への大階段",
  goal: "階段の頂上（最上段の中央）にたどり着け",
  victory: {"type": "reach", "tiles": [[5, 0], [6, 0]]},
  heights: [
    '666666666666',
    '666666666666',
    '555555555555',
    '555555555555',
    '444444444444',
    '444444444444',
    '333333333333',
    '333333333333',
    '222222222222',
    '111111111111',
    '000000000000',
    '000000000000',
  ],
  terrain: [
    'ssssssssssss',
    'ssrrsssssrrs',
    'ssssssssssss',
    'cccssccssccc',
    'ssssssssssss',
    'ssrrrssrrrss',
    'ssssssssssss',
    'ccssccccsscc',
    'ssssssssssss',
    'ssssssssssss',
    'ssssssssssss',
    'ssssssssssss',
  ],
  rot: 2,
  deploy: [[4, 11], [5, 11], [6, 11], [7, 11], [5, 10], [6, 10], [4, 10], [7, 10]],
  deployDir: 3,
  bgm: 'route_chaos',
  enemies: [
    {"type": "guard_archer", "lv": 7, "x": 1, "y": 0, "dir": 1},
    {"type": "guard_archer", "lv": 7, "x": 10, "y": 0, "dir": 1},
    {"type": "court_mage", "lv": 9, "x": 6, "y": 1, "dir": 1},
    {"type": "heavy_guard", "lv": 9, "x": 5, "y": 4, "dir": 1, "ai": "hold"},
    {"type": "heavy_guard", "lv": 9, "x": 6, "y": 4, "dir": 1, "ai": "hold"},
    {"type": "guard", "lv": 9, "x": 2, "y": 6, "dir": 1},
  ],
  events: [
    {"id": "start", "when": {"start": true}, "spawn": [{"member": "zara", "guest": true, "x": 6, "y": 9, "dir": 3}],
     "talk": [
      {"who": "ザーラ", "text": "百年、あたいらはこの階段を見上げてきた。今日は、上から見下ろしてやるさね。"},
      {"who": "シエナ", "text": "防壁の陰から陰へ。真っ直ぐ登ったら、上の弓手のいい的だよ。"}]},
    {"id": "reinforce", "when": {"round": 3}, "spawn": [
      {"type": "guard", "lv": 9, "x": 0, "y": 2, "dir": 1}],
     "talk": [{"who": "衛兵", "text": "両脇から回り込め！ 底段の暴徒を階段から叩き落とせ！"}]},
    {"id": "league", "when": {"round": 3}, "spawn": [
      {"type": "miner", "lv": 8, "x": 3, "y": 11, "dir": 3, "team": "player", "guest": true},
      {"type": "league_archer", "lv": 8, "x": 8, "y": 11, "dir": 3, "team": "player", "guest": true}],
     "talk": [{"who": "同盟の坑夫", "text": "姐さん、後詰めが来たぜ！"}]},
  ],
  intro: "防壁で射線を切りながら、大階段を登りきれ。",
};
