// 数値の置き場（設計\03・04・08）。ここ以外に数値を散らさない。
(function () {
  const EG = window.EG = window.EG || {};
  EG.CONST = {
    AP_ACT: 100,          // 行動できる行動値
    AP_WAIT: 50,
    DEF_SCALE: 5,         // 軽減 = 100/(100+守×5)（設計03の4章、2026-12-19 調整）
    CHAIN_MAX: 8,         // 反応の連鎖の上限
    FIRE_TURNS: 3,
    FOG_TURNS: 3,
    BURN_PCT: 0.04,       // 0.08→0.06（2026-12-19）→0.04（2026-12-20：2章で炎上が被害の約半分）
    POISON_PCT: 0.05,
    HAND_SIZE: 3,
    RESHUFFLE_AP: 200,    // 再調律で2手番動けない
    THIN_DECK: 13,        // この枚数以下のデッキは再調律が3手番（Gemini相談 2026-12-19）
    DECK_MIN: 12, DECK_MAX: 20,
    REWARD_SKIP_ECHO: 15, // 報酬を選ばないときの残響
    REWARD_COOLDOWN: 2,   // 直近2回に出した札は出さない
    LINGER_HINT: 200, LINGER_HOUND: 300, // 長居の罰（設計04の7章）
    FLOOR_W: 48, FLOOR_H: 32,
    SEARCH_CHANCE: 0.6,
    TRAP_HIDDEN_SPOT_CHANCE: 0.0,
    PLAYER: { hp: 60, atk: 10, def: 5, mag: 10, res: 4, spd: 100, poise: 30 },
    ATTACK_POWER: 100, ATTACK_POISE: 10,
    LIGHT_HEAL_PCT: 0.3,
    FLOORS_PER_CHAPTER: 3,
    NOTICE_DIST: 2,       // この距離なら見えなくても気づく
    BLEED_PCT: 0.05,      // 出血（2026-12-19 案100）
    MUD_AP: 50,           // 泥濘に入ると行動値−50
    CHEST_TRAP_EVERY: 4,  // 4つに1つの宝箱は罠つき（鍵穴から青い火）
    POT_CHANCE: 0.35,     // 2章の部屋に聖油の壺が出る割合
  };
  // 属性：炎 水 氷 雷 土 霊
  EG.ELEM = {
    fire:    { name: '炎', color: '#ff8a3d' },
    water:   { name: '水', color: '#4aa3ff' },
    ice:     { name: '氷', color: '#9fe6ff' },
    thunder: { name: '雷', color: '#ffe14a' },
    earth:   { name: '土', color: '#b08450' },
    spirit:  { name: '霊', color: '#b48cff' },
  };
  EG.TERRAIN_NAME = { water: '水たまり', oil: '油膜', ice: '氷床', fire: '炎上', poison: '毒沼', fog: '霧', ash: '灰', mud: '泥濘', pit: '穴' };
  EG.STATUS_NAME = { burn: '炎上', freeze: '凍結', shock: '感電', poison: '毒', silence: '沈黙', slow: '鈍足', fear: '怯え', guard: '構え', broken: '崩れ', mirror: '鏡盾', bleed: '出血', chill: '刻印', blind: '目くらみ', rot: '腐蝕', mired: '泥まみれ', curse: '呪い', hoard: '蓄え', rage: '猛り', exposed: '弱み', ward: '写しの盾' };
  EG.CURIO_NAME = { altar: '祭壇', pool: '鏡像の泉', gear: '朽ちた観測機', portrait: '囁く肖像画', kaleido: '古い万華鏡', steps: '残った足跡', rune: '血文字の碑', statue: '番人の石像' };
  EG.CHAPTER_NAME = { 1: '基壇層', 2: '水時計の回廊', 3: '鏡面回廊', 4: '天秤の軋み', 5: '最上天蓋' };
  // 難易度（設計02の6章）。ふつう＝全部×1
  EG.DIFFICULTY = {
    easy:   { enemyHp: 0.8, enemyAtk: 0.8 },
    normal: { enemyHp: 1, enemyAtk: 1 },
    hard:   { enemyHp: 1.2, enemyAtk: 1.15 },
  };
})();
