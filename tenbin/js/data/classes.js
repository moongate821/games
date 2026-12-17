'use strict';
// クラス（docs/設定_クラスと技.md 2章）
// 能力値 ＝ base ＋ floor((Lv−1) × growth) ＋ 個人補正 ＋ 装備
// skills: [技ID, 習得Lv]（summon_* は召喚。技の本体は Codex の js/data/skills.js。テオ固有の summon_dragon は人物側）

const CLASSES = {
  warrior: {
    name: '戦士', mark: '剣', weapon: 'sword', armor: 'heavy',
    base:   { hp: 40, mp: 10, atk: 16, mag: 4, def: 12, mdef: 6, spd: 9, move: 4, jump: 2 },
    growth: { hp: 4.5, mp: 0.5, atk: 1.6, mag: 0.3, def: 1.2, mdef: 0.6, spd: 0.4 },
    skills: [['attack', 1], ['sweep', 1], ['taunt', 1], ['power_strike', 6], ['rally', 12]],
  },
  archer: {
    name: '弓兵', mark: '弓', weapon: 'bow', armor: 'light',
    base:   { hp: 32, mp: 10, atk: 14, mag: 5, def: 8, mdef: 8, spd: 11, move: 4, jump: 3 },
    growth: { hp: 3.5, mp: 0.6, atk: 1.5, mag: 0.4, def: 0.8, mdef: 0.8, spd: 0.6 },
    skills: [['shoot', 1], ['aimed', 1], ['pin_shot', 5], ['double_shot', 10], ['hawk_eye', 15]],
  },
  mage: {
    name: '魔術師', mark: '魔', weapon: 'staff', armor: 'robe',
    base:   { hp: 26, mp: 40, atk: 6, mag: 17, def: 6, mdef: 13, spd: 8, move: 3, jump: 1 },
    growth: { hp: 2.5, mp: 2.5, atk: 0.4, mag: 1.8, def: 0.5, mdef: 1.2, spd: 0.4 },
    skills: [['staff', 1], ['fire', 1], ['aqua', 1], ['wind', 1], ['sleep', 6], ['silence', 8], ['flame_pillar', 12], ['tidal_wave', 12], ['tempest', 12], ['summon_forge', 16], ['summon_whale', 16], ['summon_bird', 16]],
  },
  priest: {
    name: '僧侶', mark: '癒', weapon: 'staff', armor: 'robe',
    base:   { hp: 30, mp: 40, atk: 8, mag: 13, def: 8, mdef: 14, spd: 9, move: 3, jump: 2 },
    growth: { hp: 3.0, mp: 2.2, atk: 0.6, mag: 1.4, def: 0.7, mdef: 1.3, spd: 0.4 },
    skills: [['staff', 1], ['heal', 1], ['protect', 1], ['shell', 4], ['cure', 6], ['heal_all', 12], ['raise', 16], ['summon_balance', 18]],
  },
  hammer: {
    name: '槌兵', mark: '槌', weapon: 'hammer', armor: 'heavy',
    base:   { hp: 46, mp: 8, atk: 18, mag: 3, def: 14, mdef: 5, spd: 7, move: 3, jump: 1 },
    growth: { hp: 5.0, mp: 0.4, atk: 1.8, mag: 0.2, def: 1.4, mdef: 0.5, spd: 0.3 },
    skills: [['attack', 1], ['knockback', 1], ['break_ground', 5], ['cover', 8], ['heavy_swing', 12]],
  },
  scout: {
    name: '斥候', mark: '斥', weapon: 'dagger', armor: 'light',
    base:   { hp: 30, mp: 12, atk: 12, mag: 6, def: 7, mdef: 8, spd: 13, move: 5, jump: 4 },
    growth: { hp: 3.2, mp: 0.6, atk: 1.3, mag: 0.4, def: 0.7, mdef: 0.7, spd: 0.7 },
    skills: [['dagger', 1], ['steal', 1], ['trap', 5], ['backstab', 8], ['poison_blade', 12]],
  },
  engineer: {
    name: '機工士', mark: '機', weapon: 'crossbow', armor: 'light',
    base:   { hp: 34, mp: 20, atk: 12, mag: 12, def: 10, mdef: 9, spd: 8, move: 3, jump: 2 },
    growth: { hp: 3.4, mp: 1.2, atk: 1.2, mag: 1.1, def: 1.0, mdef: 0.9, spd: 0.4 },
    skills: [['bolt', 1], ['operate', 1], ['turret', 5], ['repair', 8], ['smoke', 12], ['summon_gear', 14]],
  },
  paladin: {
    name: '聖騎士', mark: '聖', weapon: 'sword', armor: 'heavy',
    base:   { hp: 44, mp: 30, atk: 16, mag: 12, def: 14, mdef: 12, spd: 9, move: 4, jump: 2 },
    growth: { hp: 4.6, mp: 1.6, atk: 1.5, mag: 1.1, def: 1.3, mdef: 1.1, spd: 0.4 },
    skills: [['attack', 1], ['holy_strike', 1], ['paladin_heal', 1], ['guard_stance', 15], ['healing_light', 20]],
    // 上位クラス：Lv15以上かつ戦士か僧侶の経験が必要（イリスは例外）。判定は作業A3
    requires: { lv: 15, anyOf: ['warrior', 'priest'] },
  },
};

const LEVEL_MAX = 30;
const EXP_PER_LEVEL = 100;
// 経験値の得かた（docs/設定_クラスと技.md 1章）
const EXP_RULES = {
  hitBase: 10, hitPerLv: 4, hitMin: 1, hitMax: 40,   // 敵にダメージ：10＋(相手Lv−自分Lv)×4
  koBonus: 25,                                      // 撃破で追加
  supportBase: 10, supportPerLv: 2, supportMin: 5,  // 回復・強化・弱体：10＋(平均敵Lv−自分Lv)×2
  miss: 2,                                          // 外した
  special: 20,                                      // 機関操作・説得の成功
  benchRatio: 0.5,                                  // 出撃しなかった仲間：出撃メンバー平均の50%
  expGearBonus: 0.1,                                // 装飾品 exp+10
  catchUpGap: 3, catchUpMul: 1.5,                   // 出撃した味方の平均Lvより3以上低い者は経験値1.5倍（A11）
};
// 戦闘不能からの撤退（A12）。数える手番は EFFECT_VALUES.retreatTurns（3）
// 倒れた者の陣営が一巡する（生きている味方の数だけ手番が回る）たびに1減り、0で撤退。それまでに蘇生すれば戦線に戻れる
// 設定「ロスト」が有効なら、勝って戦闘を終えたとき撤退した仲間は隊を去る（noLoss の人物は除く）
const RETREAT_RULES = { noLoss: ['rou'], enemiesToo: true };
