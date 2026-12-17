'use strict';
// 技と状態（docs/設定_クラスと技.md 3章・5章）
//
// 技の項目
//   name   表示名
//   type   'phys'(物理) | 'magic'(魔法) | 'heal'(回復) | 'buff'(強化) | 'debuff'(弱体) | 'special'(特殊)
//   power  威力（攻撃側の能力に掛ける倍率）
//   range  [最小, 最大]（マンハッタン距離）
//   target 'enemy' | 'ally' | 'self' | 'any' | 'tile'
//   area   'single'(省略時) | 'sweep'(前方3) | 'cross'(十字) | 'line3'(直線3) | 'radius2'(周囲2)
//   melee        近接（高低差2を超えると届かない）
//   heightBonus  高所で最大射程が伸びる
//   noHeight     高低差の補正を受けない（機械弩）
//   element      'fire' | 'water' | 'wind'
//   hitBonus     命中の加算
//   status       { id, dur, chance? } かける状態（chance 省略＝必ず）
//   fx           特殊効果の一覧。js/battle/rules.js の IMPLEMENTED_FX にないものは、まだ使えない（作業A4で実装）
//   mp, wt       消費MP、行動後に加わるWT
//   desc         説明文

const SKILLS = {
  // ----- 共通 -----
  attack:       { name: '攻撃',     type: 'phys', power: 1.0, range: [1, 1], target: 'enemy', melee: true, mp: 0, wt: 30 },
  staff:        { name: '杖打ち',   type: 'phys', power: 1.0, range: [1, 1], target: 'enemy', melee: true, mp: 0, wt: 30 },

  // ----- 戦士 -----
  sweep:        { name: 'なぎ払い', type: 'phys', power: 0.8, range: [1, 1], target: 'enemy', melee: true, area: 'sweep', mp: 4, wt: 40, desc: '前方3マスをまとめて攻撃' },
  taunt:        { name: '挑発',     type: 'buff', range: [0, 0], target: 'self', status: { id: 'taunt', dur: 2 }, mp: 3, wt: 20, desc: '2手番の間、敵に狙われやすくなる' },
  power_strike: { name: '渾身',     type: 'phys', power: 1.6, range: [1, 1], target: 'enemy', melee: true, hitBonus: -10, mp: 6, wt: 60, desc: '威力1.6。命中−10' },
  rally:        { name: '鼓舞',     type: 'buff', range: [0, 1], target: 'ally', area: 'cross', status: { id: 'atkUp', dur: 3 }, mp: 8, wt: 40, desc: '十字範囲の味方の物攻+20%（3手番）' },

  // ----- 弓兵 -----
  shoot:        { name: '射撃',     type: 'phys', power: 0.9,  range: [2, 4], target: 'enemy', heightBonus: true, mp: 0, wt: 30, desc: '高所ほど射程が伸びる' },
  aimed:        { name: '狙い撃ち', type: 'phys', power: 1.25, range: [2, 4], target: 'enemy', heightBonus: true, hitBonus: 25, mp: 4, wt: 50, desc: '命中+25、次の手番が遅れる' },
  pin_shot:     { name: '足止め射撃', type: 'phys', power: 0.6, range: [2, 4], target: 'enemy', heightBonus: true, status: { id: 'pin', dur: 2 }, mp: 5, wt: 40, desc: '命中すると足止め（2手番）' },
  double_shot:  { name: '連射',     type: 'phys', power: 0.6,  range: [2, 4], target: 'enemy', heightBonus: true, fx: ['twice'], mp: 6, wt: 50, desc: '2回攻撃（1回ずつ命中判定）' },
  hawk_eye:     { name: '鷹の目',   type: 'buff', range: [0, 0], target: 'self', status: { id: 'hawk', dur: 3 }, mp: 6, wt: 20, desc: '最大射程+1・命中+10（3手番）' },

  // ----- 魔術師 -----
  fire:         { name: 'ファイア', type: 'magic', power: 1.3, range: [1, 4], target: 'enemy', heightBonus: true, element: 'fire',  mp: 6, wt: 50 },
  aqua:         { name: 'アクア',   type: 'magic', power: 1.3, range: [1, 4], target: 'enemy', heightBonus: true, element: 'water', mp: 6, wt: 50 },
  wind:         { name: 'ウィンド', type: 'magic', power: 1.3, range: [1, 4], target: 'enemy', heightBonus: true, element: 'wind',  mp: 6, wt: 50 },
  sleep:        { name: 'スリープ', type: 'debuff', range: [1, 4], target: 'enemy', status: { id: 'sleep', dur: 3, chance: 'magic' }, mp: 8, wt: 40, desc: '眠り。成功率＝60＋(魔攻−相手魔防)×2％' },
  silence:      { name: 'サイレンス', type: 'debuff', range: [1, 4], target: 'enemy', area: 'cross', status: { id: 'silence', dur: 3, chance: 'magic' }, mp: 10, wt: 40, desc: '十字範囲に沈黙' },
  flame_pillar: { name: 'フレイムピラー', type: 'magic', power: 1.1, range: [1, 4], target: 'enemy', heightBonus: true, area: 'cross', element: 'fire',  mp: 14, wt: 70, desc: '十字範囲の火の中級魔法' },
  tidal_wave:   { name: 'タイダルウェイブ', type: 'magic', power: 1.1, range: [1, 4], target: 'enemy', heightBonus: true, area: 'cross', element: 'water', fx: ['waterBoost'], mp: 14, wt: 70, desc: '十字範囲。水のマスにいる相手には威力×1.2' },
  tempest:      { name: 'テンペスト', type: 'magic', power: 1.1, range: [1, 4], target: 'enemy', heightBonus: true, area: 'cross', element: 'wind', fx: ['push'], mp: 14, wt: 70, desc: '十字範囲。命中した相手を1マス押し出す' },

  // ----- 僧侶 -----
  heal:         { name: 'ヒール',   type: 'heal', power: 1.6, range: [0, 3], target: 'ally', mp: 5, wt: 40 },
  protect:      { name: 'プロテクト', type: 'buff', range: [0, 3], target: 'ally', status: { id: 'protect', dur: 3 }, mp: 4, wt: 30, desc: '物防×1.3（3手番）' },
  shell:        { name: 'シェル',   type: 'buff', range: [0, 3], target: 'ally', status: { id: 'shell', dur: 3 }, mp: 4, wt: 30, desc: '魔防×1.3（3手番）' },
  cure:         { name: 'キュア',   type: 'heal', power: 0, range: [0, 3], target: 'ally', fx: ['cure'], mp: 4, wt: 30, desc: '状態異常をすべて治す' },
  heal_all:     { name: 'ヒールオール', type: 'heal', power: 1.0, range: [0, 3], target: 'ally', area: 'cross', mp: 12, wt: 60, desc: '十字範囲を回復' },
  raise:        { name: 'レイズ',   type: 'heal', power: 0, range: [1, 1], target: 'ally', fx: ['revive'], mp: 20, wt: 70, desc: '戦闘不能の味方をHP30%で復帰' },

  // ----- 槌兵 -----
  knockback:    { name: '打ち飛ばし', type: 'phys', power: 0.8, range: [1, 1], target: 'enemy', melee: true, fx: ['push'], mp: 4, wt: 40, desc: '相手を1マス押し出す。段差2以上を落ちると落下ダメージ' },
  break_ground: { name: '足場砕き', type: 'special', range: [1, 1], target: 'tile', fx: ['lowerTile'], mp: 6, wt: 50, desc: 'マスの高さを−1。崩れる足場は即崩壊' },
  cover:        { name: 'かばう',   type: 'buff', range: [1, 1], target: 'ally', fx: ['cover'], mp: 5, wt: 20, desc: '次の自分の手番まで、対象への攻撃を代わりに受ける' },
  heavy_swing:  { name: '大振り',   type: 'phys', power: 1.8, range: [1, 1], target: 'enemy', melee: true, hitBonus: -15, mp: 8, wt: 70, desc: '威力1.8。命中−15' },

  // ----- 斥候 -----
  dagger:       { name: '攻撃',     type: 'phys', power: 1.0, range: [1, 1], target: 'enemy', melee: true, mp: 0, wt: 25, desc: '短剣はWTが軽い' },
  steal:        { name: '盗む',     type: 'special', range: [1, 1], target: 'enemy', fx: ['steal'], mp: 0, wt: 30, desc: '相手の持ち物を奪う' },
  trap:         { name: '罠設置',   type: 'special', range: [1, 1], target: 'tile', fx: ['trap'], mp: 5, wt: 30, desc: '踏んだ敵に20ダメージ＋足止め' },
  backstab:     { name: '背撃ち',   type: 'phys', power: 1.0, range: [1, 1], target: 'enemy', melee: true, fx: ['backstab'], mp: 6, wt: 40, desc: '背面からなら威力2.0' },
  poison_blade: { name: '毒刃',     type: 'phys', power: 0.8, range: [1, 1], target: 'enemy', melee: true, status: { id: 'poison', dur: 4, chance: 70 }, mp: 6, wt: 40, desc: '70%で毒' },

  // ----- 機工士 -----
  bolt:         { name: '射撃',     type: 'phys', power: 1.0, range: [3, 5], target: 'enemy', noHeight: true, mp: 0, wt: 40, desc: '高低差の補正を受けない' },
  operate:      { name: '機関操作', type: 'special', range: [1, 3], target: 'tile', fx: ['operate'], mp: 0, wt: 30, desc: '昇降機・水門・レバーを動かす' },
  turret:       { name: '砲台設置', type: 'special', range: [1, 1], target: 'tile', fx: ['turret'], mp: 10, wt: 50, desc: '3手番残る砲台を置く' },
  repair:       { name: '修理',     type: 'heal', power: 1.2, range: [1, 1], target: 'any', fx: ['machineOnly'], mp: 6, wt: 40, desc: '機械を回復' },
  smoke:        { name: '煙幕弾',   type: 'debuff', range: [2, 4], target: 'enemy', area: 'cross', status: { id: 'blind', dur: 2 }, mp: 8, wt: 40, desc: '十字範囲の命中−30（2手番）' },

  // ----- 聖騎士 -----
  holy_strike:  { name: '聖撃',     type: 'phys', power: 1.2, range: [1, 1], target: 'enemy', melee: true, fx: ['holy'], mp: 6, wt: 40, desc: '(物攻＋魔攻)÷2で、相手の魔防の半分を防御として計算' },
  paladin_heal: { name: 'ヒール',   type: 'heal', power: 1.2, range: [0, 2], target: 'ally', mp: 6, wt: 40 },
  guard_stance: { name: '守護の構え', type: 'buff', range: [0, 0], target: 'self', status: { id: 'guard', dur: 1 }, mp: 4, wt: 20, desc: '物防・魔防+30%（次の手番まで）' },
  healing_light:{ name: '癒しの光', type: 'heal', power: 0.8, range: [0, 1], target: 'ally', area: 'cross', mp: 12, wt: 50 },

  // ----- 固有技（docs/設定_人物.md） -----
  flame_strike: { name: '焔打ち',   type: 'phys', power: 1.4, range: [1, 1], target: 'enemy', melee: true, element: 'fire', mp: 4, wt: 40, desc: '火属性の物理攻撃' },
  sure_shot:    { name: '必中の一矢', type: 'phys', power: 1.0, range: [2, 4], target: 'enemy', heightBonus: true, hitBonus: 200, mp: 6, wt: 50, desc: '命中100%' },
  water_mirror: { name: '水鏡',     type: 'buff', range: [0, 0], target: 'self', fx: ['reflect'], mp: 10, wt: 30, desc: '次に受ける魔法を1回跳ね返す' },
  prayer:       { name: '祈り',     type: 'heal', power: 0.6, range: [0, 0], target: 'ally', area: 'radius2', fx: ['cure'], mp: 12, wt: 50, desc: '周囲2マスの味方の状態異常を治し、小回復' },
  earth_split:  { name: '地割り',   type: 'phys', power: 1.0, range: [1, 1], target: 'enemy', melee: true, area: 'line3', fx: ['lowerTile'], mp: 8, wt: 60, desc: '正面の直線3マスを攻撃し、高さを1下げる' },
  roof_run:     { name: '屋根渡り', type: 'buff', range: [0, 0], target: 'self', fx: ['freeAction', 'roofRun'], mp: 3, wt: 0, desc: 'この手番、移動+1・ジャンプ+3。WTは増えない' },
  oath_shield:  { name: '誓いの盾', type: 'buff', range: [0, 1], target: 'ally', area: 'cross', status: { id: 'oath', dur: 2 }, mp: 10, wt: 40, desc: '隣接する味方の受けるダメージ−30%（2手番）' },
  war_cry:      { name: '鬨の声',   type: 'buff', range: [0, 0], target: 'ally', area: 'radius2', status: { id: 'warCry', dur: 3 }, fx: ['wtMinus20'], mp: 12, wt: 40, desc: '周囲2マスの味方の物攻+25%・WT−20' },
  arbitrate:    { name: '仲裁',     type: 'special', range: [1, 3], target: 'enemy', fx: ['delayWt60'], mp: 10, wt: 40, desc: '敵1体の行動を遅らせる（WT+60）' },
  balance_needle:{ name: '天秤の針', type: 'special', range: [1, 4], target: 'any', fx: ['swapWt'], mp: 14, wt: 50, desc: '2体のWTを入れ替える' },
};

// 状態（強化・弱体・状態異常）。mods は能力への倍率、add は加算
// tick / block など能力値以外の効果は作業A4で rules.js に実装する
const STATUS = {
  taunt:   { name: '挑発',     kind: 'buff' },
  protect: { name: 'プロテクト', kind: 'buff', mods: { def: 1.3 } },
  shell:   { name: 'シェル',   kind: 'buff', mods: { mdef: 1.3 } },
  atkUp:   { name: '鼓舞',     kind: 'buff', mods: { atk: 1.2 } },
  warCry:  { name: '鬨の声',   kind: 'buff', mods: { atk: 1.25 } },
  guard:   { name: '守護',     kind: 'buff', mods: { def: 1.3, mdef: 1.3 } },
  oath:    { name: '誓いの盾', kind: 'buff', mods: { dmgTaken: 0.7 } },
  hawk:    { name: '鷹の目',   kind: 'buff', add: { hit: 10, rangeMax: 1 } },
  blind:   { name: '煙幕',     kind: 'bad',  add: { hit: -30 } },
  poison:  { name: '毒',       kind: 'bad',  tick: 'poison' },
  pin:     { name: '足止め',   kind: 'bad',  block: 'move' },
  silence: { name: '沈黙',     kind: 'bad',  block: 'magic' },
  sleep:   { name: '眠り',     kind: 'bad',  block: 'all' },
};

// B9の効果量。設置物の寿命は設置者の手番で数える。
const EFFECT_VALUES = {
  fallThreshold:2, fallRate:.1, water:1.2, revive:.3, pin:2, trap:20,
  stealBase:50, stealDiff:3, stealBack:30, drop:30,
  turretHp:20, turretMin:2, turretMax:5, turretTurns:3, turretLimit:1, overloadLimit:2,
  roofMove:1, roofJump:3, inspire:20, delay:60, itemWt:30, reviveWt:100,
  resist:.75, gearHeal:1.1, mpRatio:.8, boltPower:.6, poisonDur:4,
  deployRange:1, extraPush:2, push:1, retreatTurns:3
};

// 古代の契約。習得条件と表示名を戦闘・編成・試演で共有する。
const CONTRACTS=[
  ['forge','炉の巨人','火の巨人','fire','mage',16,28,90,5,1.5,'半径2に攻撃。床が2手番燃える'],
  ['whale','堰の水竜','水の竜','water','mage',16,28,90,5,1.4,'半径2に攻撃。中心から外へ押し流す'],
  ['bird','嵐翼の大鷲','大鷲','wind','mage',16,28,90,1,1.4,'隣のマスで方向を指定。直線6マスに攻撃、WT＋20'],
  ['balance','天秤の番人','石の巨像','none','priest',18,32,90,4,1.2,'半径2の味方を回復、敵に無属性攻撃'],
  ['gear','真鍮の歯車獣','真鍮の四足獣','none','engineer',14,24,80,1,1,'隣に歯車獣を呼び、3手番援護させる'],
  ['dragon','水鏡の古竜','水鏡の竜','water','teo',22,36,100,5,1.6,'十字範囲に攻撃、味方の状態異常を解除']
];
for(const [id,name,look,element,learn,lv,mp,wt,max,power,desc] of CONTRACTS){
  SKILLS['summon_'+id]={name,element,mp,wt,power,desc,type:'magic',target:'tile',range:[1,max],
    summon:{id,name,look,learn,lv},fx:['contract']};
}
const CONTRACT_RULES={burn:5,duration:2,delay:20,reach:6,gearTurns:3};
