'use strict';
// 敵AIの性格（作業A8）。戦場データの敵に ai: '性格ID' を書くと上書きできる
// 省略時：boss は 'boss'、弓兵・魔術師・機工士は 'cautious'、僧侶は 'healer'、それ以外は 'charge'
//
// aggro      この距離（マス）以内に相手が来るまで動かない（Infinity＝最初から動く）。一度動き出したら止まらない
// danger     次の手番に狙われるマスの数1つあたりの減点（大きいほど危ない場所を避ける）
// height     立つマスの高さ1あたりの加点（高所を好む）
// finish     相手のHPが減っているほど加点（倒し切りを狙う）。(1 − HP割合) × finish
// focus      狙いたい相手のクラスへの加点 { priest: 8 } など
// keepDist   近づくときに、いちばん近い相手からこの距離を保とうとする（遠距離役）
// healAt     味方のHP割合がこれ未満なら回復の対象にする
// healMul    回復の評価の倍率
// retreatAt  自分のHP割合がこれ未満なら、攻撃より安全なマスへの退避を優先する（0＝しない）
// still      true なら移動しない（その場から届く相手だけ狙う。台座・砲台など）
const AI_PROFILES = {
  charge:   { aggro: Infinity, danger: 0.5, height: 0.5, finish: 8,  focus: { priest: 4 },             keepDist: 0, healAt: 0.7, healMul: 1.2, retreatAt: 0 },
  cautious: { aggro: Infinity, danger: 3,   height: 1.2, finish: 10, focus: { priest: 6, mage: 4 },    keepDist: 3, healAt: 0.7, healMul: 1.2, retreatAt: 0.3 },
  healer:   { aggro: Infinity, danger: 4,   height: 0.6, finish: 4,  focus: {},                        keepDist: 3, healAt: 0.8, healMul: 2.0, retreatAt: 0.4 },
  hold:     { aggro: 5,        danger: 1,   height: 1.0, finish: 8,  focus: { priest: 4 },             keepDist: 0, healAt: 0.7, healMul: 1.2, retreatAt: 0 },
  boss:     { aggro: 6,        danger: 1,   height: 0.8, finish: 12, focus: { priest: 6 },             keepDist: 0, healAt: 0.6, healMul: 1.2, retreatAt: 0 },
  still:    { aggro: Infinity, danger: 0,  height: 0,   finish: 8,  focus: {},                        keepDist: 0, healAt: 0,   healMul: 1,   retreatAt: 0, still: true },
};
function aiProfileId(u) {
  if (u.ai) return u.ai;
  if (u.boss) return 'boss';
  if (u.cls === 'priest') return 'healer';
  if (['archer', 'mage', 'engineer'].includes(u.cls)) return 'cautious';
  return 'charge';
}

// 賢い動き（2026-12-17。Claude）。敵・自動の味方の両方にかかる
//   back / side：背後・側面から殴れる位置を選ぶ上乗せ（ダメージ計算とは別に、回り込みを好む）
//   pack：殴れないとき、味方の隣に寄って固まる上乗せ（1人あたり。最大 packMax 人）
//   lone：殴れないとき、相手に狙われる数（危険度）1あたりの減点。danger を見ない性格にもかける
//   face：手番の終わりに、近くの相手に背中・側面を見せない向きを選ぶ（相手の移動＋この値の距離まで数える）
const AI_SMART = { back: 6, side: 2, pack: 1.5, packMax: 2, lone: 0.6, face: 3 };
