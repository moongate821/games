'use strict';
// 地形と属性（docs/設定_クラスと技.md 4章）

// 1文字の地形ID。色は段ごとの基調色（docs/設定_演出.md 1章）に合わせる
// ladder: 跳躍に関係なく、隣のマスと上下できる（②はしご）
// lift:   戦場データ lifts の昇降機の床（①高さが変わるマス）
// crumble: 乗った人数がこの数以上で、ひび → 次の手番の終わりに崩れて穴になる（④崩れる足場）
// hurt:   手番の開始時に最大HPのこの割合のダメージ（⑥ダメージ床）
const TERRAIN = {
  g: { name: '草地',     eva: 0,   cost: 1,  top: '#6f9a4a', side: '#5a4a36' },
  f: { name: '森',       eva: 15,  cost: 1,  top: '#3f6e3a', side: '#4d3f2e' },
  w: { name: '水',       eva: -15, cost: 2,  top: '#3d74a8', side: '#2e5578' },
  r: { name: '岩',       eva: 0,   cost: 99, top: '#8a8580', side: '#5e5a56', block: true },
  s: { name: '石畳',     eva: 0,   cost: 1,  top: '#8d8a82', side: '#5f5b54' },
  d: { name: '乾いた土', eva: 0,   cost: 1,  top: '#9a7a52', side: '#5e4630' },
  o: { name: '屋根',     eva: 5,   cost: 1,  top: '#8a5a3c', side: '#4f3828' },
  b: { name: '木の足場', eva: 0,   cost: 1,  top: '#b08a5a', side: '#6b5236', crumble: 2 },
  l: { name: 'はしご',   eva: -5,  cost: 1,  top: '#a07848', side: '#5a4a36', ladder: true },
  e: { name: '昇降機',   eva: 0,   cost: 1,  top: '#7d8f96', side: '#3f4c52', lift: true },
  m: { name: '鉱滓',     eva: 0,   cost: 2,  top: '#6b3a2a', side: '#3a2018', hurt: 0.1 },
  c: { name: '木箱',     eva: 0,   cost: 99, top: '#9b7444', side: '#6a4c2a', block: true },
  x: { name: '穴',       eva: 0,   cost: 99, top: '#1b1714', side: '#120f0d', block: true },
  h: { name: '建物',     eva: 0,   cost: 99, top: '#7a7064', side: '#4f463c', block: true },
  k: { name: '橋',       eva: 0,   cost: 1,  top: '#9a7a4e', side: '#5a4430' },
};

// 小物（戦場の景色。絵は assets/prop/<id>.png、128×192 で下の 64px がマスのひし形・中心 y=160）
// block: 置いたマスは通れない（地形が通れるものなら、戦闘の始めに 'h' 建物に変える）
// block でない小物は飾り。そのマスには立てる（木の下・街灯の横など）
const PROPS = {
  tree:     { name: '木' },
  pine:     { name: '針葉樹' },
  bush:     { name: '茂み' },
  deadtree: { name: '枯れ木' },
  banner:   { name: '旗' },
  lamp:     { name: '街灯' },
  house:    { name: '家',       block: true },
  house2:   { name: '二階家',   block: true },
  wall:     { name: '城壁',     block: true },
  tower:    { name: '見張り塔', block: true },
  crag:     { name: '岩山',     block: true },
  boulders: { name: '岩',       block: true },
  barrels:  { name: '樽',       block: true },
  well:     { name: '井戸',     block: true },
  statue:   { name: '天秤像',   block: true },
  stall:    { name: '屋台',     block: true },
};
// 地形ごとの既定の小物（戦場データ props で置いたマスと 'none' のマスは除く）。マスの位置で順に選ぶ
const TERRAIN_PROPS = { f: ['tree', 'tree', 'pine'], r: ['boulders', 'crag', 'boulders'], h: ['house'] };
// 仕掛けの数値（作業A6）
const GIMMICK = {
  ladderMaxStep: 6,    // はしごで上下できる最大の高さの差
  fallPerHeight: 0.06, // 落下ダメージ：最大HP × 落ちた高さ × この値（最低1）
  liftWarn: true,      // 昇降機は1ラウンド前に行き先の高さを予告する
};

// 属性：火→風→水→火（矢印の先に強い）。none＝無属性
const ELEM_NAME = { fire: '火', wind: '風', water: '水', none: '無' };
const ELEM_BEATS = { fire: 'wind', wind: 'water', water: 'fire' };
const ELEM_MUL = { strong: 1.3, weak: 0.7 };
