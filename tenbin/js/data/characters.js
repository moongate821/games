'use strict';
// 人物（docs/設定_人物.md）
//
// 仲間：CHARACTERS[id]
//   cls / lv / elem   初期クラス・初期レベル・属性
//   apt               適性クラス（クラスチェンジできる先）
//   extra             クラスに関係なく覚える追加の技 [[技ID, 習得Lv]]（テオの召喚「水鏡の古竜」など）
//   bonus             個人補正（能力値への加算。heal は回復量の倍率加算）
//   unique            固有技 { skill, lv }
//   equip             初期装備
//   start             最初から仲間にいる
//   joinNote          加入の条件（シナリオ側で処理する。ここは説明）

const CHARACTERS = {
  rou:      { name: 'ロウ',     cls: 'warrior', lv: 1,  elem: 'fire',  apt: ['warrior', 'hammer', 'paladin'], bonus: { atk: 1 },
              growthBonus: { hp: 1 }, unique: { skill: 'flame_strike', lv: 1 }, equip: { weapon: 'iron_sword', armor: 'iron_armor', acc: null }, start: true },
  siena:    { name: 'シエナ',   cls: 'archer',  lv: 2,  elem: 'wind',  apt: ['archer', 'scout'], bonus: { hit: 5, spd: 1 },
              unique: { skill: 'sure_shot', lv: 6 }, equip: { weapon: 'hunting_bow', armor: 'leather_vest', acc: null }, start: true },
  teo:      { name: 'テオ',     cls: 'mage',    lv: 2,  elem: 'water', apt: ['mage', 'engineer'], bonus: { mag: 1, mp: 5 },
              unique: { skill: 'water_mirror', lv: 8 }, extra: [['summon_dragon', 22]], equip: { weapon: 'oak_staff', armor: 'linen_robe', acc: null }, start: true },
  hanna:    { name: 'ハンナ',   cls: 'priest',  lv: 3,  elem: 'wind',  apt: ['priest', 'paladin'], bonus: { mdef: 2, heal: 0.1 },
              unique: { skill: 'prayer', lv: 10 }, equip: { weapon: 'oak_staff', armor: 'linen_robe', acc: null }, start: true },
  grad:     { name: 'グラド',   cls: 'hammer',  lv: 5,  elem: 'none',  apt: ['hammer', 'warrior'], bonus: { hp: 6, def: 1, spd: -1 },
              unique: { skill: 'earth_split', lv: 5 }, equip: { weapon: 'iron_hammer', armor: 'iron_armor', acc: null }, joinNote: '1-2 採掘場：ロウが隣で説得、または撃破' },
  mine:     { name: 'ミーネ',   cls: 'scout',   lv: 4,  elem: 'wind',  apt: ['scout', 'archer'], bonus: { jump: 1, spd: 1, hp: -3 },
              unique: { skill: 'roof_run', lv: 1 }, equip: { weapon: 'knife', armor: 'leather_vest', acc: null }, joinNote: '1-4 市場の戦闘前' },
  johann:   { name: 'ヨハン',   cls: 'engineer', lv: 6, elem: 'water', apt: ['engineer'], bonus: { hp: -4, operateRange: 1 },
              unique: { skill: null, passive: 'overload', lv: 8 }, equip: { weapon: 'proto_crossbow', armor: 'chain_vest', acc: 'gear_watch' }, joinNote: '1-3 昇降機の発着場の戦闘後' },
  iris:     { name: 'イリス',   cls: 'paladin', lv: 8,  elem: 'wind',  apt: ['paladin', 'priest'], bonus: { mdef: 2, mp: 5 },
              unique: { skill: 'oath_shield', lv: 8 }, equip: { weapon: 'steel_sword', armor: 'steel_armor', acc: null }, joinNote: '秩序・中立ルートの分岐直後', paladinOk: true },
  zara:     { name: 'ザーラ',   cls: 'hammer',  lv: 12, elem: 'fire',  apt: ['hammer', 'warrior'], bonus: { atk: 2, def: 1 },
              unique: { skill: 'war_cry', lv: 12 }, equip: { weapon: 'zara_pick', armor: 'steel_armor', acc: null }, joinNote: '混沌ルート C-4 後' },
  bertrand: { name: 'ベルトラン', cls: 'warrior', lv: 12, elem: 'none', apt: ['warrior', 'hammer', 'paladin'], bonus: { def: 2, mdef: 1 },
              unique: { skill: 'arbitrate', lv: 12 }, equip: { weapon: 'guard_blade', armor: 'steel_armor', acc: null }, joinNote: '中立ルートの分岐直後' },
  sera:     { name: 'セラ',     cls: 'mage',    lv: 14, elem: 'water', apt: ['mage', 'engineer'], bonus: { spd: 2, mag: 1 },
              unique: { skill: 'balance_needle', lv: 14 }, equip: { weapon: 'scholar_staff', armor: 'scholar_robe', acc: null }, joinNote: '中立ルート N-4 後' },
};

// 名前のない敵の種類（docs/設定_人物.md 4章）。戦場データから type で呼ぶ
const ENEMY_TYPES = {
  guard:         { name: '天段衛兵',   cls: 'warrior', elem: 'water', equip: { weapon: 'iron_sword', armor: 'iron_armor' } },
  guard_archer:  { name: '衛兵弓手',   cls: 'archer',  elem: 'fire',  equip: { weapon: 'hunting_bow', armor: 'leather_vest' } },
  court_mage:    { name: '宮廷魔導士', cls: 'mage',    elem: 'fire',  equip: { weapon: 'oak_staff', armor: 'linen_robe' } },
  temple_priest: { name: '聖堂神官',   cls: 'priest',  elem: 'water', equip: { weapon: 'oak_staff', armor: 'linen_robe' } },
  assassin:      { name: '暗殺者',     cls: 'scout',   elem: 'wind',  equip: { weapon: 'knife', armor: 'leather_vest' } },
  miner:         { name: '同盟の坑夫', cls: 'hammer',  elem: 'fire',  equip: { weapon: 'iron_hammer', armor: 'iron_armor' } },
  league_archer: { name: '同盟の射手', cls: 'archer',  elem: 'fire',  equip: { weapon: 'hunting_bow', armor: 'leather_vest' } },
  mercenary:     { name: '傭兵',       cls: 'warrior', elem: 'none',  equip: { weapon: 'iron_sword', armor: 'iron_armor' } },
  // 名前のある敵（docs/設定_人物.md 2章）。unique は固有技、bonus は個人補正
  garm:          { name: '衛兵長ガルム', cls: 'warrior', elem: 'fire', equip: { weapon: 'steel_sword', armor: 'iron_armor' },
                   bonus: { hp: 12, def: 3 }, unique: { skill: 'guard_stance', lv: 1 } },
  fen:           { name: '影のフェン',   cls: 'scout',   elem: 'wind', equip: { weapon: 'knife', armor: 'leather_vest' },
                   bonus: { hp: 20, def: 2, spd: 2, hit: 10 }, unique: { skill: 'poison_blade', lv: 1 } },
  // 第2章（A15 中立ルート）
  dork:          { name: '副官ドルク',   cls: 'hammer',  elem: 'fire', equip: { weapon: 'miner_maul', armor: 'steel_armor' },
                   bonus: { hp: 16, atk: 2, def: 1 }, unique: { skill: 'rally', lv: 1 } },
  melvin:        { name: '学士院長メルヴィン', cls: 'mage', elem: 'wind', equip: { weapon: 'balance_staff', armor: 'scholar_robe' },
                   bonus: { hp: 30, mp: 30, mdef: 3, def: 1 }, ai: 'boss' },
  // 守護像：機械（毒・眠り・沈黙が効かない）。物防が高く魔防が低い。戦場データで machine: true を付ける
  statue:        { name: '守護像',       cls: 'hammer',  elem: 'none', equip: { weapon: 'iron_hammer', armor: 'steel_armor' },
                   bonus: { hp: 10, def: 6, mdef: -6, spd: -2, move: -1, jump: -1 } },
  scholar:       { name: '学士院の衛士', cls: 'mage',    elem: 'wind', equip: { weapon: 'scholar_staff', armor: 'scholar_robe' } },
  // 第3章（A16）
  orsein:        { name: '執政官オルセイン', cls: 'mage', elem: 'water', equip: { weapon: 'balance_staff', armor: 'scholar_robe' },
                   bonus: { hp: 45, mp: 40, mdef: 4, def: 2, mag: 2 }, unique: { skill: 'tidal_wave', lv: 1 }, ai: 'boss' },
  core:          { name: '天秤核の守護機構', cls: 'hammer', elem: 'none', equip: { weapon: 'rock_breaker', armor: 'layered_armor' },
                   bonus: { hp: 70, def: 8, mdef: -6, atk: 3, move: -1 }, ai: 'boss' },
  beetle:        { name: '坑道の大甲虫', cls: 'hammer',  elem: 'none', equip: { armor: 'iron_armor' },
                   bonus: { hp: 8, atk: 2, def: 3, mdef: -2, spd: 1 }, ai: 'hold' },
  neighbor:      { name: '底段の男',     cls: 'warrior', elem: 'fire', equip: { weapon: 'iron_sword', armor: 'leather_vest' }, bonus: { hp: -4 } },
  heavy_guard:   { name: '天段の重装兵', cls: 'warrior', elem: 'water', equip: { weapon: 'steel_sword', armor: 'steel_armor' }, bonus: { def: 2 } },
  // ===== 魔物（道中。docs/設定_道中.md 2章）=====
  // skills：使う技だけに絞る（クラスの技表の代わり）。art：assets/unit/<art>.png（無ければクラスの絵）。mat：倒すと得る素材
  sand_lizard:   { name: '砂トカゲ',     cls: 'scout',   elem: 'none', art: 'm_lizard', mat: 'lizard_scale', beast: true,
                   equip: { weapon: 'steel_dagger' }, bonus: { hp: -6, spd: 2, move: 1 }, skills: ['dagger', 'poison_blade'] },
  cliff_bat:     { name: '大コウモリ',   cls: 'scout',   elem: 'wind', art: 'm_bat', mat: 'bat_wing', beast: true,
                   equip: { weapon: 'knife' }, bonus: { hp: -10, def: -1, spd: 3, jump: 4, move: 1 }, skills: ['dagger', 'backstab'] },
  terrace_boar:  { name: '大猪',         cls: 'hammer',  elem: 'none', art: 'm_boar', mat: 'boar_tusk', beast: true,
                   equip: { weapon: 'iron_hammer', armor: 'leather_vest' }, bonus: { hp: 14, mdef: -2 }, skills: ['attack', 'knockback'] },
  cave_beetle:   { name: '大甲虫',       cls: 'hammer',  elem: 'none', art: 'm_beetle', mat: 'beetle_shell', beast: true,
                   equip: { armor: 'iron_armor' }, bonus: { hp: 6, atk: 2, def: 3, mdef: -2 }, skills: ['attack', 'break_ground'] },
  gear_hound:    { name: '歯車犬',       cls: 'warrior', elem: 'none', art: 'm_gearhound', mat: 'gear_scrap', beast: true, machine: true,
                   equip: { weapon: 'iron_sword', armor: 'iron_armor' }, bonus: { def: 2, mdef: -3, spd: 1 }, skills: ['attack', 'power_strike'] },
  ember_wisp:    { name: '炉火の鬼火',   cls: 'mage',    elem: 'fire', art: 'm_wisp', mat: 'ember_core', beast: true,
                   equip: { weapon: 'scholar_staff' }, bonus: { hp: -4, jump: 3, mdef: 2 }, skills: ['fire', 'flame_pillar'] },
  mire_golem:    { name: '淀みの泥人形', cls: 'hammer',  elem: 'water', art: 'm_golem', mat: 'mire_core', beast: true,
                   equip: { weapon: 'steel_hammer', armor: 'steel_armor' }, bonus: { hp: 20, spd: -2, move: -1, mdef: -2 }, skills: ['attack', 'heavy_swing'] },
  gale_weasel:   { name: 'つむじ風の鼬', cls: 'archer',  elem: 'wind', art: 'm_weasel', mat: 'gale_core', beast: true,
                   equip: { weapon: 'long_bow' }, bonus: { hp: -4, spd: 2 }, skills: ['shoot', 'double_shot'] },
  eclipse_shade: { name: '星蝕の影',     cls: 'mage',    elem: 'none', art: 'm_shade', mat: 'shade_core', beast: true,
                   equip: { weapon: 'temple_rod', armor: 'scholar_robe' }, bonus: { hp: 6, mag: 2, jump: 2 }, skills: ['aqua', 'sleep', 'tidal_wave'] },
  water_seller:  { name: '水売りのネル', cls: 'warrior', elem: 'water', equip: { armor: 'leather_vest' }, bonus: { hp: 40, def: 12, mdef: 12, atk: -6 } }, // 1-4 の市場の井戸で取り残される（提案7）
};

// 仲間データ（セーブされる形。docs/分担表.md「仲間データ」）を初期値から作る
// 仲間になる人物を敵として出すときの種類（1-2 のグラド）。能力・固有技は人物データと同じ
// 敵として出る仲間（第3章の秩序・中立ルートのザーラ）
ENEMY_TYPES.zara = { name: CHARACTERS.zara.name, cls: CHARACTERS.zara.cls, elem: CHARACTERS.zara.elem, equip: { ...CHARACTERS.zara.equip },
  bonus: { ...CHARACTERS.zara.bonus, hp: 40 }, unique: CHARACTERS.zara.unique, ai: 'boss' };
// 敵として出る仲間（秩序ルート L-1 のシエナ）
ENEMY_TYPES.siena = { name: CHARACTERS.siena.name, cls: CHARACTERS.siena.cls, elem: CHARACTERS.siena.elem, equip: { ...CHARACTERS.siena.equip },
  bonus: CHARACTERS.siena.bonus, unique: CHARACTERS.siena.unique };
ENEMY_TYPES.grad = { name: CHARACTERS.grad.name, cls: CHARACTERS.grad.cls, elem: CHARACTERS.grad.elem, equip: { ...CHARACTERS.grad.equip },
  bonus: CHARACTERS.grad.bonus, unique: CHARACTERS.grad.unique };

function newMember(id) {
  const c = CHARACTERS[id];
  return { id, name: c.name, cls: c.cls, lv: c.lv, exp: 0, equip: { ...c.equip }, learned: [], joined: true, classes: [c.cls] };
}
function defaultParty() {
  return Object.keys(CHARACTERS).filter((id) => CHARACTERS[id].start).map(newMember);
}

// 精霊の問い（提案9）：契約した精霊ごとに一度だけ達成できる課題と、戦いのあとに届く返事
// 判定は js/battle/units.js finish（勝ったとき）。達成すると result.vow に精霊id、物語のフラグ vow_<id> が立つ
// 画面（戦果・祠の印）は Codex。まずは光のアウラだけ
const SPIRIT_TRIALS = {
  balance: {
    goal: '契約者を出撃させ、敵を一人説得して勝つ',
    test: (S) => S.units.some((u) => u.team === 'enemy' && u.persuaded),
    reply: [
      '……見ていた。おまえは皿の鎖を切らず、相手の名を聞くところまで引き上げた。',
      '天秤は、重いほうを落とすための道具ではない。釣り合う場所を探すためのものだ。',
      '誓いは果たされた。祠に印を刻んでおこう。',
    ],
  },
};

// 隠し報酬の代償（2026-12-16 オーナー「手に入れたら敵を1.1倍とか、強さとか敵の多さとか」）
// 持ち帰った隠し報酬（js/secrets.js）の数 n に応じて、すべての戦闘（道中を含む）の敵が強く・多くなる
//   能力：HP・物攻・魔攻・物防・魔防 × (1 ＋ perFind × n)、上限 1 ＋ max（boss が false ならボスは除く）
//   数：extraEvery 個ごとに、ボスでも名前つきでもない敵を1体ふやす（最大 extraMax 体。並びは戦場の敵の先頭から）
// 1個ごと ×1.1・2個ごとに＋1体 では、全部取ると通しの自動検証で N-3 から先へ進めなかった（4個で ×1.4・＋2体）→ 半分に
// さらに、全部取ると最終戦（3-3）が6本中3本で8連敗 → ボスは強めない（boss: false）。それでも最終戦は平均5回前後かかるので、上限を ×1.2 に
const SECRET_BOOST = { perFind: 0.05, max: 0.2, stats: ['hp', 'atk', 'mag', 'def', 'mdef'], boss: false, extraEvery: 3, extraMax: 1 };
