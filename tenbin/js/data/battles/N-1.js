'use strict';
// 第2章 中立ルート N-1（作業A15。形式は js/data/battles/index.js）
// 上（天段衛兵）と下（解放同盟）の二方向から敵。ベルトランの転機。両方とも敵陣営（互いには戦わない）

BATTLES['N-1'] = {
  name: "第2章　境界段の関所",
  goal: "8ラウンド関所を守り抜け（ベルトランが倒れたら負け）",
  victory: {"type": "defend", "rounds": 8},
  lose: {"protect": ["bertrand"]},
  heights: [
    '444444444444',
    '444444444444',
    '333344443333',
    '332233332233',
    '222222222222',
    '222222222222',
    '222222222222',
    '221122221122',
    '111111111111',
    '000000000000',
    '000000000000',
    '000000000000',
  ],
  terrain: [
    'ssssssssssss',
    'sssssccsssss',
    'ssssssssssss',
    'ssssssssssss',
    'rrssssssssrr',
    'rrsscsscssrr',
    'rrssssssssrr',
    'dddddddddddd',
    'dddddcdddddd',
    'wwwkkwwkkwww',
    'gggggggggggg',
    'gggggggggggg',
  ],
  props: [[0, 4, 'tower'], [1, 4, 'wall'], [0, 5, 'wall'], [1, 5, 'wall'], [0, 6, 'tower'], [1, 6, 'wall'], [11, 4, 'tower'], [10, 4, 'wall'], [11, 5, 'wall'], [10, 5, 'wall'], [11, 6, 'tower'], [10, 6, 'wall'], [5, 1, 'barrels'], [6, 1, 'barrels'], [4, 5, 'barrels'], [7, 5, 'barrels'], [5, 8, 'barrels'], [0, 0, 'banner'], [11, 0, 'banner'], [0, 11, 'tree'], [11, 11, 'tree']],
  rot: 2,
  deploy: [[5, 5], [6, 5], [5, 6], [6, 6], [3, 5], [8, 5]],
  deployDir: 3,
  bgm: 'route_neutral',
  enemies: [
    {"type": "guard", "lv": 8, "x": 4, "y": 1, "dir": 1},
    {"type": "guard", "lv": 8, "x": 7, "y": 1, "dir": 1},
    {"type": "guard_archer", "lv": 8, "x": 1, "y": 0, "dir": 1},
    {"type": "miner", "lv": 8, "x": 4, "y": 10, "dir": 3},
    {"type": "miner", "lv": 8, "x": 7, "y": 10, "dir": 3},
    {"type": "league_archer", "lv": 8, "x": 2, "y": 11, "dir": 3},
    {"type": "dork", "lv": 9, "x": 6, "y": 11, "dir": 3, "tag": "dork", "boss": true},
  ],
  events: [
    {"id": "start", "when": {"start": true}, "join": ["bertrand", "iris"], "joinAt": [6, 6],
     "talk": [
      {"who": "ベルトラン", "text": "上からは衛兵、下からは同盟か。……どちらも、関所を開けろと言っている。"},
      {"who": "イリス", "text": "父の衛兵です。止めます。私の名前で止まるかどうかは……わかりませんが。"},
      {"who": "ロウ", "text": "8ラウンド持ちこたえれば、守備隊の本隊が来る。ベルトランのおっさんを倒させるな！"}]},
    {"id": "dork", "when": {"round": 2}, "talk": [
      {"who": "ドルク", "text": "どけ、守備隊！ ザーラの姐さんの邪魔をするなら、てめえらも天段と同じだ！"},
      {"who": "ベルトラン", "text": "ドルク、ここで血を流せば、天段に口実を与えるだけだ……！"}]},
    {"id": "reinforce_up", "when": {"round": 3}, "spawn": [
      {"type": "guard", "lv": 8, "x": 5, "y": 0, "dir": 1}],
     "talk": [{"who": "衛兵", "text": "守備隊が反乱者をかくまっている！ 隊長もろとも撃て！"}]},
    {"id": "loss", "when": {"round": 4}, "talk": [
      {"who": "守備隊士", "text": "隊長……上からも、下からも……矢が……"},
      {"who": "ベルトラン", "text": "ハンス！……くそ、どちらも、民を守ると言いながら……！"},
      {"who": "ベルトラン", "text": "……わかった。どちらの正義も、民を置き去りにしている。私はもう迷わん。"}]},
    {"id": "reinforce_down", "when": {"round": 5}, "spawn": [
      {"type": "league_archer", "lv": 8, "x": 9, "y": 11, "dir": 3}]},
    {"id": "last", "when": {"round": 8}, "talk": [{"who": "ベルトラン", "text": "あと少しだ。本隊の角笛が聞こえる！"}]},
  ],
  intro: "上の衛兵と下の同盟から関所を守れ。8ラウンド耐えれば勝ち。",
};
