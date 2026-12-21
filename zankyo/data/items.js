// 罠・素材・道具（設計\08の5・6章）。最小版の分だけ。
(function () {
  const EG = window.EG = window.EG || {};
  EG.TRAPS = {
    t01: { id: 't01', name: '針の床', fixed: 8, power: 100 },   // 12→8（2026-12-19 ボットで1章が厳しすぎたため）
    t02: { id: 't02', name: '呪符の踏板', fixed: 4, power: 60, burnCard: true }, // 2章（案100）：手札が1枚燃える
    t03: { id: 't03', name: '崩れる床', fixed: 6, power: 100, trip: true },      // 2章（案100）：転んで1手番動けない
    t04: { id: 't04', name: '霧吹き口', fixed: 0, power: 0, mist: true },         // 2章（案100 #63）：まわりが霧と水たまりに
    t05: { id: 't05', name: '磁石の柱', fixed: 0, power: 0, magnet: 3 },          // 2章（案100 #65）：3マス内の敵が1マス寄ってくる（4→3 ボットで調整）
    t07: { id: 't07', name: '振り子の刃', fixed: 10, power: 100, pendulum: 3, visible: true },  // 3章（案100 #61）：3手番ごとに一列を斬る（1手番前に予告）
    t08: { id: 't08', name: '突き出る針', fixed: 8, power: 100, spikes: 2, visible: true },     // 3章（案100 #62）：偶数の手番に突き出る。踏むと打撃＋足が止まる
    t09: { id: 't09', name: '溜まる導線', fixed: 0, power: 0, conduit: 2, visible: true },       // 3章（案100 #67）：属性を2回受けると、まわりへ放つ
    t10: { id: 't10', name: '鏡の枠', fixed: 0, power: 0, mirror: true, visible: true },         // 3章（案100 #68）：直線の札が当たると直角に曲がる
    t11: { id: 't11', name: '軋み板', fixed: 0, power: 0, creak: 4, visible: true },            // 4章（Gemini 案892）：踏むと分銅がまわり3×3の敵に落ち、天秤が揺れる。4手番で戻る
    t12: { id: 't12', name: '天蓋の鏡片', fixed: 0, power: 0, skyshard: true, visible: true },     // 5章（案906・917）：踏むと光の帯が自分の列へ寄る
    t06: { id: 't06', name: '時の砂時計', fixed: 0, power: 0, hourglass: 30 },    // 2章（案100 #70）：見えている敵の行動値+30（50→30 ボットで調整）
  };
  EG.MATERIALS = {
    stone: '石片', moss: '湿り苔', oil: '油の滴', ice: '氷晶', thunder: '雷の羽', spirit: '霊の砂',
  };
  EG.ITEMS = {
    i01: { id: 'i01', name: '苔の薬', heal: 0.3 },
  };
})();
