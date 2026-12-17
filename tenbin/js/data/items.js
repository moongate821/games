'use strict';
// 武器・防具・装飾品・道具（docs/設定_装備とアイテム.md）
//
// kind    'weapon' | 'armor' | 'acc' | 'use'
// wtype   武器の系統 'sword' | 'hammer' | 'bow' | 'dagger' | 'staff' | 'crossbow'
// atype   防具の系統 'heavy' | 'light' | 'robe'
// mods    能力への加算 { atk, mag, hit, def, mdef, spd, move, jump, mp }
// fx      特殊効果（文章は note。処理は作業A4で実装）
// tier    'T1'〜'T4' | 'unique'
// price   値段（0＝店で売らない）
// only    装備できる人物（名品）

const ITEMS_BASE = {
  // ===== 剣 =====
  iron_sword:    { name: '鉄の剣',     kind: 'weapon', wtype: 'sword', tier: 'T1', mods: { atk: 4 }, price: 120 },
  steel_sword:   { name: '鋼の剣',     kind: 'weapon', wtype: 'sword', tier: 'T2', mods: { atk: 7 }, price: 400 },
  layered_sword: { name: '段鋼の剣',   kind: 'weapon', wtype: 'sword', tier: 'T3', mods: { atk: 11, hit: 5 }, price: 1100, note: 'ヴァル特産の層状鋼' },
  ember_sword:   { name: '焔鍛えの剣', kind: 'weapon', wtype: 'sword', tier: 'T4', mods: { atk: 14, hit: 5 }, fx: ['attackFire'], price: 0, note: '攻撃が火属性になる。ロウの父が打つ' },
  guard_blade:   { name: '守備隊の宝剣', kind: 'weapon', wtype: 'sword', tier: 'unique', mods: { atk: 12, hit: 10, def: 2 }, price: 0 },
  // ===== 槌 =====
  iron_hammer:   { name: '鉄の槌',     kind: 'weapon', wtype: 'hammer', tier: 'T1', mods: { atk: 6, hit: -5 }, price: 150 },
  steel_hammer:  { name: '鋼の槌',     kind: 'weapon', wtype: 'hammer', tier: 'T2', mods: { atk: 9, hit: -5 }, price: 480 },
  miner_maul:    { name: '坑夫の大槌', kind: 'weapon', wtype: 'hammer', tier: 'T3', mods: { atk: 13, hit: -5 }, fx: ['breakGroundMp-2'], price: 1250, note: '足場砕きのMP−2' },
  rock_breaker:  { name: '岩砕き',     kind: 'weapon', wtype: 'hammer', tier: 'T4', mods: { atk: 17, hit: -5 }, fx: ['push2'], price: 0, note: '打ち飛ばしで2マス押し出す' },
  zara_pick:     { name: '鉄兜の誓い', kind: 'weapon', wtype: 'hammer', tier: 'unique', only: ['zara'], mods: { atk: 15 }, fx: ['warCryRange+1'], price: 0, note: 'ザーラ専用のつるはし。鬨の声の範囲+1' },
  // ===== 弓 =====
  hunting_bow:   { name: '狩猟弓',     kind: 'weapon', wtype: 'bow', tier: 'T1', mods: { atk: 3, hit: 5 }, price: 110 },
  long_bow:      { name: '長弓',       kind: 'weapon', wtype: 'bow', tier: 'T2', mods: { atk: 6, hit: 5 }, price: 380 },
  layered_bow:   { name: '段鋼の弓',   kind: 'weapon', wtype: 'bow', tier: 'T3', mods: { atk: 9, hit: 5 }, price: 1050 },
  sky_bow:       { name: '天翔弓',     kind: 'weapon', wtype: 'bow', tier: 'T4', mods: { atk: 12, hit: 10 }, fx: ['rangeMax+1'], price: 0, note: '最大射程+1' },
  feather_bow:   { name: '羽根飾りの短弓', kind: 'weapon', wtype: 'bow', tier: 'unique', mods: { atk: 8, hit: 15 }, fx: ['sienaSpd+2'], price: 0, note: 'シエナの父の形見。シエナが装備すると素早さ+2' },
  // ===== 短剣 =====
  knife:         { name: 'ナイフ',     kind: 'weapon', wtype: 'dagger', tier: 'T1', mods: { atk: 2, hit: 5 }, price: 80 },
  steel_dagger:  { name: '鋼の短剣',   kind: 'weapon', wtype: 'dagger', tier: 'T2', mods: { atk: 5, hit: 5 }, price: 320 },
  fang_dagger:   { name: '毒牙の短剣', kind: 'weapon', wtype: 'dagger', tier: 'T3', mods: { atk: 7, hit: 5 }, fx: ['poison10'], price: 980, note: '攻撃が10%で毒' },
  shadow_blade:  { name: '影刃',       kind: 'weapon', wtype: 'dagger', tier: 'T4', mods: { atk: 10, hit: 10 }, fx: ['backHit+10'], price: 0, note: '背面攻撃の命中+10' },
  shadow_needle: { name: '影縫いの針', kind: 'weapon', wtype: 'dagger', tier: 'unique', mods: { atk: 9, hit: 10 }, fx: ['pin20'], price: 0, note: '攻撃が20%で足止め' },
  // ===== 杖 =====
  oak_staff:     { name: '樫の杖',     kind: 'weapon', wtype: 'staff', tier: 'T1', mods: { mag: 2 }, price: 100 },
  scholar_staff: { name: '学士の杖',   kind: 'weapon', wtype: 'staff', tier: 'T2', mods: { mag: 4, mp: 5 }, price: 360 },
  temple_rod:    { name: '聖堂の錫杖', kind: 'weapon', wtype: 'staff', tier: 'T3', mods: { mag: 6 }, fx: ['heal+10'], price: 1000, note: '回復量+10%' },
  balance_staff: { name: '天秤の杖',   kind: 'weapon', wtype: 'staff', tier: 'T4', mods: { mag: 9 }, fx: ['mpCost-20'], price: 0, note: '消費MP−20%' },
  archivist_pen: { name: '書庫番の羽ペン', kind: 'weapon', wtype: 'staff', tier: 'unique', mods: { mag: 7 }, fx: ['magicRange+1'], price: 0, note: 'テオ・セラが装備すると魔法の射程+1' },
  // ===== 機械弩 =====
  proto_crossbow:{ name: '試作機械弩', kind: 'weapon', wtype: 'crossbow', tier: 'T2', mods: { atk: 5, hit: 5 }, price: 420 },
  better_crossbow:{ name: '改良機械弩', kind: 'weapon', wtype: 'crossbow', tier: 'T3', mods: { atk: 8, hit: 5 }, price: 1150 },
  twin_crossbow: { name: '連装機械弩', kind: 'weapon', wtype: 'crossbow', tier: 'T4', mods: { atk: 11, hit: 5 }, fx: ['boltTwice'], price: 0, note: '射撃が2回攻撃（威力0.6×2）' },
  balance_crossbow:{ name: '大天秤式機械弩', kind: 'weapon', wtype: 'crossbow', tier: 'unique', mods: { atk: 14, hit: 10 }, price: 0 },

  // ===== 防具 =====
  iron_armor:    { name: '鉄の鎧',     kind: 'armor', atype: 'heavy', tier: 'T1', mods: { def: 4, spd: -1 }, price: 140 },
  steel_armor:   { name: '鋼の鎧',     kind: 'armor', atype: 'heavy', tier: 'T2', mods: { def: 7, mdef: 1, spd: -1 }, price: 450 },
  layered_armor: { name: '段鋼の鎧',   kind: 'armor', atype: 'heavy', tier: 'T3', mods: { def: 10, mdef: 2, spd: -1 }, price: 1200 },
  royal_armor:   { name: '天段の近衛鎧', kind: 'armor', atype: 'heavy', tier: 'T4', mods: { def: 13, mdef: 4 }, price: 0 },
  leather_vest:  { name: '革の胴着',   kind: 'armor', atype: 'light', tier: 'T1', mods: { def: 2, mdef: 1 }, price: 90 },
  chain_vest:    { name: '鎖の胴着',   kind: 'armor', atype: 'light', tier: 'T2', mods: { def: 4, mdef: 2 }, price: 330 },
  hunter_cloak:  { name: '狩人の外套', kind: 'armor', atype: 'light', tier: 'T3', mods: { def: 5, mdef: 3 }, fx: ['forestEva+5'], price: 950, note: '森にいるとき回避+5' },
  shadow_garb:   { name: '影の装束',   kind: 'armor', atype: 'light', tier: 'T4', mods: { def: 7, mdef: 4, spd: 1 }, price: 0 },
  linen_robe:    { name: '麻のローブ', kind: 'armor', atype: 'robe', tier: 'T1', mods: { def: 1, mdef: 2 }, price: 80 },
  scholar_robe:  { name: '学士のローブ', kind: 'armor', atype: 'robe', tier: 'T2', mods: { def: 2, mdef: 4, mp: 5 }, price: 300 },
  temple_vest:   { name: '聖堂の法衣', kind: 'armor', atype: 'robe', tier: 'T3', mods: { def: 3, mdef: 6 }, fx: ['immune:silence'], price: 900, note: '沈黙が効かない' },
  skywater_robe: { name: '天水の衣',   kind: 'armor', atype: 'robe', tier: 'T4', mods: { def: 4, mdef: 9 }, fx: ['resist:water'], price: 0, note: '水属性の被ダメージ×0.75' },

  // ===== 装飾品 =====
  leather_boots: { name: '革のブーツ', kind: 'acc', tier: 'T2', mods: { move: 1 }, price: 600 },
  jump_belt:     { name: '跳躍の帯',   kind: 'acc', tier: 'T2', mods: { jump: 1 }, price: 600 },
  fire_charm:    { name: '火の護符',   kind: 'acc', tier: 'T2', fx: ['resist:fire'], price: 450, note: '火属性の被ダメージ×0.75' },
  water_charm:   { name: '水の護符',   kind: 'acc', tier: 'T2', fx: ['resist:water'], price: 450, note: '水属性の被ダメージ×0.75' },
  wind_charm:    { name: '風の護符',   kind: 'acc', tier: 'T2', fx: ['resist:wind'], price: 450, note: '風属性の被ダメージ×0.75' },
  power_ring:    { name: '力の指輪',   kind: 'acc', tier: 'T3', mods: { atk: 3 }, price: 900 },
  wisdom_ring:   { name: '知恵の指輪', kind: 'acc', tier: 'T3', mods: { mag: 3 }, price: 900 },
  gale_feather:  { name: '疾風の羽',   kind: 'acc', tier: 'T3', mods: { spd: 2 }, price: 1000 },
  ward_bangle:   { name: '守りの腕輪', kind: 'acc', tier: 'T2', fx: ['immune:poison'], price: 400, note: '毒が効かない' },
  wake_charm:    { name: '眠気覚まし', kind: 'acc', tier: 'T2', fx: ['immune:sleep'], price: 400, note: '眠りが効かない' },
  gear_watch:    { name: '歯車の懐中時計', kind: 'acc', tier: 'unique', fx: ['wtAfter-10'], price: 0, note: '行動後のWT−10' },
  balance_pendant:{ name: '天秤の首飾り', kind: 'acc', tier: 'unique', mods: { hp: 1, mp: 1, atk: 1, mag: 1, def: 1, mdef: 1, spd: 1 }, fx: ['wtAfter-5'], price: 0, note: '全能力+1、WT−5' },
  soko_coin:     { name: '底段の銀貨', kind: 'acc', tier: 'unique', fx: ['exp+10'], price: 0, note: '経験値+10%' },

  // ===== 道具（消耗品） =====
  potion:        { name: '傷薬',       kind: 'use', range: [0, 1], use: { healHp: 30 }, price: 30 },
  hi_potion:     { name: '上傷薬',     kind: 'use', range: [0, 1], use: { healHp: 80 }, price: 120 },
  ether:         { name: '魔力水',     kind: 'use', range: [0, 1], use: { healMp: 20 }, price: 80 },
  antidote:      { name: '解毒薬',     kind: 'use', range: [0, 1], use: { cure: ['poison'] }, price: 20 },
  panacea:       { name: '万能薬',     kind: 'use', range: [0, 1], use: { cure: 'all' }, price: 100 },
  smelling_salts:{ name: '気付け薬',   kind: 'use', range: [0, 1], use: { revive: 0.25 }, price: 300 },
  powder_bomb:   { name: '投げ火薬',   kind: 'use', range: [1, 3], use: { damage: 20, element: 'fire' }, price: 60 },
  sky_drop:      { name: '天水の雫',   kind: 'use', range: [0, 1], use: { healHp: 9999, healMp: 9999 }, price: 0 },

  // ===== 素材（魔物が落とす。売るか、鍛冶で使う。docs/設定_道中.md） =====
  // mat: 'beast'（生き物・機械の素材）| 'core'（精霊の核）。売値は値段の半分
  lizard_scale:  { name: '砂トカゲの鱗',   kind: 'mat', mat: 'beast', price: 40,  note: '涸れ水路の砂トカゲから' },
  bat_wing:      { name: '大コウモリの翼膜', kind: 'mat', mat: 'beast', price: 50,  note: '崖の大コウモリから' },
  boar_tusk:     { name: '大猪の牙',       kind: 'mat', mat: 'beast', price: 70,  note: '段々畑の大猪から' },
  beetle_shell:  { name: '甲虫の殻',       kind: 'mat', mat: 'beast', price: 80,  note: '坑道の大甲虫から' },
  gear_scrap:    { name: '歯車の欠片',     kind: 'mat', mat: 'beast', price: 90,  note: '暴走した歯車犬から' },
  layered_ore:   { name: '段鋼の鉱石',     kind: 'mat', mat: 'beast', price: 120, note: '道中の宝から' },
  ember_core:    { name: '炉火の核',       kind: 'mat', mat: 'core',  price: 140, note: '炉火の鬼火から。精霊の乱れの結晶' },
  mire_core:     { name: '淀みの核',       kind: 'mat', mat: 'core',  price: 140, note: '淀みの泥人形から' },
  gale_core:     { name: '旋風の核',       kind: 'mat', mat: 'core',  price: 140, note: 'つむじ風の鼬から' },
  shade_core:    { name: '星蝕の欠片',     kind: 'mat', mat: 'core',  price: 240, note: '星蝕の影から。冷たく脈打つ' },
};

const BAG_LIMIT_PER_ITEM = 8;
const GOLD_PER_ENEMY_LV = 15;

// ===== 銘と強化（docs/設定_道中.md 4・5章） =====
// 銘つき・強化済みの品は「元のID~銘+段階」（例：steel_sword~swift+2）。道具袋と装備欄にそのまま入る
const AFFIXES = {
  ridge: {name:'峰渡りの',on:['weapon'],mods:{},rate:1.6,rare:true,fx:'skyHigh',note:'高所からの攻撃ダメージ＋15％'},
  rain: {name:'雨音の',on:['weapon'],mods:{},rate:1.6,rare:true,fx:'skyRain',note:'雨の間、攻撃ダメージ＋20％'},
  moon: {name:'月守りの',on:['armor'],mods:{},rate:1.6,rare:true,fx:'skyMoon',note:'夜間の被ダメージ−15％'},
  grit: {name:'不屈の',on:['armor'],mods:{},rate:1.6,rare:true,fx:'skyLast',note:'残りHPが半分以下なら被ダメージ−15％'},
  might:  { name: '剛力の',   on: ['weapon'], mods: { atk: 2 }, rate: 1.4 },
  keen:   { name: '鋭利な',   on: ['weapon'], mods: { hit: 10 }, rate: 1.3 },
  swift:  { name: '疾風の',   on: ['weapon', 'armor'], mods: { spd: 1 }, rate: 1.5 },
  sage:   { name: '霊験の',   on: ['weapon'], wtype: ['staff'], mods: { mag: 2, mp: 5 }, rate: 1.4 },
  sturdy: { name: '堅牢な',   on: ['armor'], mods: { def: 2 }, rate: 1.4 },
  ward:   { name: '守護の',   on: ['armor'], mods: { mdef: 2 }, rate: 1.4 },
  light:  { name: '軽やかな', on: ['armor'], mods: { jump: 1 }, rate: 1.5 },
  fleet:  { name: '俊足の',   on: ['armor'], mods: { move: 1 }, rate: 2, rare: true },
};
const FORGE = {
  max: 3,
  zeroPrice: 800,                       // 値段0の品（名品・T4）はこの値段として計算
  cost: [null, { rate: 0.3, min: 80, beast: 2, core: 0 }, { rate: 0.5, min: 150, beast: 3, core: 0 }, { rate: 0.8, min: 300, beast: 2, core: 1 }],
  weapon: { main: 2, hit: 2 },          // 1段ごと：主な攻撃（物攻か魔攻）+2、命中+2
  armor: { def: 1, mdef: 1 }, robe: { def: 0, mdef: 2 },
  priceRate: 0.25,                      // 1段ごとに値段+25%
};
// 'base~affix+lv' を分ける
function splitItemId(id) {
  const m = /^([a-z0-9_]+)(?:~([a-z]+))?(?:\+([1-9]))?$/.exec(id);
  return m ? { base: m[1], affix: m[2] || null, lv: +(m[3] || 0) } : null;
}
function joinItemId(base, affix, lv) { return base + (affix ? '~' + affix : '') + (lv ? '+' + lv : ''); }
// 銘・強化を足した品のデータを組み立てる（作れないIDは null）
function deriveItem(id, table) {
  const p = splitItemId(id); if (!p || (!p.affix && !p.lv)) return null;
  const b = table[p.base]; if (!b || !['weapon', 'armor'].includes(b.kind)) return null;
  const af = p.affix ? AFFIXES[p.affix] : null;
  if (p.affix && (!af || !af.on.includes(b.kind) || (af.wtype && !af.wtype.includes(b.wtype)))) return null;
  if (p.lv > FORGE.max) return null;
  const mods = { ...(b.mods || {}) }, add = (k, v) => { if (v) mods[k] = (mods[k] || 0) + v; };
  for (const [k, v] of Object.entries(af ? af.mods : {})) add(k, v);
  if (b.kind === 'weapon') { add((mods.mag || 0) > (mods.atk || 0) ? 'mag' : 'atk', FORGE.weapon.main * p.lv); add('hit', FORGE.weapon.hit * p.lv); }
  else { const f = b.atype === 'robe' ? FORGE.robe : FORGE.armor; add('def', f.def * p.lv); add('mdef', f.mdef * p.lv); }
  const price = b.price ? Math.round(b.price * (af ? af.rate : 1) * (1 + FORGE.priceRate * p.lv)) : 0;
  const effect=af?.fx?{fx:[...(b.fx||[]),af.fx],note:[b.note,af.note].filter(Boolean).join(' ／ ')}:{};
  return { ...b, ...effect, name: (af ? af.name : '') + b.name + (p.lv ? '+' + p.lv : ''), mods, price, base: p.base, affix: p.affix, plus: p.lv };
}
// ITEMS を、組み立てたIDも引けるように包む（Object.keys / entries は元の品だけを返す）
const ITEMS_DERIVED = new Map();
function derivedItem(k) {
  if (typeof k !== 'string' || Object.hasOwn(ITEMS_BASE, k)) return undefined;
  if (!ITEMS_DERIVED.has(k)) ITEMS_DERIVED.set(k, deriveItem(k, ITEMS_BASE));
  return ITEMS_DERIVED.get(k) || undefined;
}
const ITEMS = new Proxy(ITEMS_BASE, {
  get: (t, k) => (k in t ? t[k] : derivedItem(k)),
  has: (t, k) => k in t || !!derivedItem(k),
  getOwnPropertyDescriptor: (t, k) => Object.getOwnPropertyDescriptor(t, k) ||
    (derivedItem(k) ? { value: derivedItem(k), writable: false, enumerable: false, configurable: true } : undefined),
});

