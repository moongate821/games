'use strict';
// ユニットの能力計算と、戦闘の開始（Battle.start）

// ---------- 能力計算 ----------
const STAT_KEYS = ['hp', 'mp', 'atk', 'mag', 'def', 'mdef', 'spd', 'move', 'jump'];

function equipMods(equip) {
  const sum = {};
  for (const slot of ['weapon', 'armor', 'acc']) {
    const it = equip && equip[slot] && ITEMS[equip[slot]];
    if (!it || !it.mods) continue;
    for (const [k, v] of Object.entries(it.mods)) sum[k] = (sum[k] || 0) + v;
  }
  return sum;
}

// 能力値 ＝ クラス基本値 ＋ floor((Lv−1) × 成長値) ＋ 個人補正 ＋ 装備
// 戻り値の hit は命中への加算、heal は回復量の倍率加算
function computeStats(clsId, lv, bonus = {}, equip = {}, growthBonus = {}) {
  const c = CLASSES[clsId];
  const eq = equipMods(equip);
  const st = { hit: 0, heal: 0 };
  for (const k of STAT_KEYS) {
    const g = (c.growth[k] || 0) + (growthBonus[k] || 0);
    st[k] = c.base[k] + Math.floor((lv - 1) * g) + (bonus[k] || 0) + (eq[k] || 0);
  }
  st.hit = (bonus.hit || 0) + (eq.hit || 0);
  st.heal = bonus.heal || 0;
  st.hp = Math.max(1, st.hp); st.mp = Math.max(0, st.mp);
  st.spd = Math.max(1, st.spd); st.move = Math.max(1, st.move); st.jump = Math.max(0, st.jump);
  return st;
}

// 使える技のID一覧（クラスの技は習得Lv以上、固有技は人物のLv以上）。まだ実装していない技は除く
function skillsFor(clsId, lv, uniq, extra = []) {
  const list = CLASSES[clsId].skills.filter(([, l]) => lv >= l).map(([id]) => id);
  if (uniq && uniq.skill && lv >= uniq.lv && !list.includes(uniq.skill)) list.push(uniq.skill);
  for (const [id, l] of extra || []) if (lv >= l && !list.includes(id)) list.push(id);
  return list.filter((id) => skillReady(SKILLS[id]));
}

// ---------- ユニットを作る ----------
function makeUnit(base) {
  return { status: {}, alive: true, anim: null, ...base, hp: base.st.hp, mp: base.st.mp };
}
function makePlayerUnit(m, pos, dir, idx) {
  const c = CHARACTERS[m.id] || {};
  const st = computeStats(m.cls, m.lv, c.bonus, m.equip, c.growthBonus);
  return makeUnit({ id: idx, memberId: m.id, name: m.name, cls: m.cls, lv: m.lv, team: 'player',
    x: pos[0], y: pos[1], dir, elem: c.elem || 'none', equip: m.equip, st,
    skills: skillsFor(m.cls, m.lv, c.unique, c.extra), wt: 50 + ((idx * 13) % 20), exp: m.exp || 0, member: m });
}
// e.member：仲間になる人物を敵として出す（1-2 のグラドなど）。名前・クラス・属性・固有技は CHARACTERS から
function makeEnemyUnit(e, idx) {
  const t = e.member ? { ...CHARACTERS[e.member] } : ENEMY_TYPES[e.type] || {};
  const cls = e.cls || t.cls, equip = e.equip || t.equip || {};
  e = { ...e, unique: e.unique || t.unique, bonus: e.bonus || t.bonus };
  const st = computeStats(cls, e.lv, e.bonus, equip, t.growthBonus);
  // 隠し報酬の代償（SECRET_BOOST）。増援・召喚で出る敵にもかかる
  const mul = Battle.boost.mul;
  if (mul !== 1 && (SECRET_BOOST.boss || !e.boss)) for (const k of SECRET_BOOST.stats) if (st[k]) st[k] = Math.round(st[k] * mul);
  // 難易度（DIFFICULTY、js/data/unlocks.js）。ボスにもかかる
  const dm = Battle.boost.diff || 1;
  if (dm !== 1) for (const k of DIFFICULTY_STATS) if (st[k]) st[k] = Math.max(1, Math.round(st[k] * dm));
  return makeUnit({ id: idx, name: e.name || t.name, cls, lv: e.lv, team: 'enemy', boss: !!e.boss,
    x: e.x, y: e.y, dir: e.dir, elem: e.elem || t.elem || 'none', equip, st,
    skills: t.skills ? t.skills.filter((id) => SKILLS[id] && skillReady(SKILLS[id])) : skillsFor(cls, e.lv, e.unique),
    wt: 75 + ((idx * 13) % 20), tag: e.tag || null, machine: !!(e.machine || t.machine), ai: e.ai || t.ai || null,
    art: t.art || null, beast: !!t.beast, mat: t.mat || null, type: e.type || null });
}

// ---------- 戦闘の開始と終了（docs/分担表.md「戦闘の開始と終了」） ----------
const Battle = {
  id: 'P-2',
  party: null,
  onEnd: null,
  options: {},
  // 隠し報酬の代償：{ finds, mul, extra }。finds は js/secrets.js が入れる関数 Battle.findCount() で数える
  boost: { finds: 0, mul: 1, extra: 0, level: 'normal', diff: 1 },
  findCount: null,
  // battleId: BATTLES のID、party: 仲間データの配列（省略で初期メンバー）、onEnd: 終了時に呼ぶ関数
  // options.placement: { 仲間id: [x, y] } 出撃準備で決めた配置。書かれていない仲間は deploy の空きマスに順に置く
  // options.dirs:      { 仲間id: 向き } 省略で戦場の deployDir
  start(battleId = this.id, party = null, onEnd = null, options = {}) {
    if (!BATTLES[battleId]) throw new Error(`戦場 ${battleId} がない`);
    this.id = battleId;
    this.party = party || defaultParty();
    this.onEnd = onEnd;
    this.options = options || {};
    // 離脱（A15）：戦場データ absent の仲間は、この戦場から隊を離れる（出撃させず、仲間データに away）
    const absent = this.def().absent || [];
    if (absent.length) {
      this.party = this.party.filter((m) => !absent.includes(m.id));
      const all = typeof Game !== 'undefined' && Game.state && !Game.debug ? Game.state.party : [];
      for (const m of all) if (absent.includes(m.id)) { m.joined = false; m.away = true; }
    }
    const n = this.findCount ? this.findCount() : 0, B = SECRET_BOOST;
    const level = (typeof Game !== 'undefined' && !Game.debug && Game.state?.flags?.difficulty) || 'normal';
    this.boost = { finds: n, mul: 1 + Math.min(B.max, B.perFind * n), extra: Math.min(B.extraMax, Math.floor(n / B.extraEvery)),
      level, diff: (DIFFICULTY[level] || DIFFICULTY.normal).mul };
    initState();
    this.addExtraEnemies();
    renderUI();
    nextTurn();
  },
  // 隠し報酬の代償で増える敵。ボス・名前つき（tag）・人物でない敵を写し、元の敵のそばの空きマスに置く
  addExtraEnemies() {
    const pool = (this.def().enemies || []).filter((e) => !e.boss && !e.tag && !e.member && e.type);
    for (let i = 0; i < this.boost.extra && pool.length; i++) {
      const src = pool[i % pool.length], t = freeTileNear(src.x, src.y);
      if (!t) break;
      const u = makeEnemyUnit({ ...src, x: t.x, y: t.y, ai: src.ai === 'hold' ? null : src.ai }, S.units.length);
      u.id = S.units.length; u.extra = true;
      S.units.push(u);
    }
  },
  def() { return BATTLES[this.id]; },
  // 戦場データと仲間から、戦闘開始時のユニット一覧を作る
  buildUnits() {
    const d = this.def();
    const party = (this.party || defaultParty()).filter((m) => m.joined !== false).slice(0, d.deploy.length);
    const place = this.options.placement || {}, dirs = this.options.dirs || {};
    const used = new Set(Object.values(place).map(([x, y]) => `${x},${y}`));
    const free = d.deploy.filter(([x, y]) => !used.has(`${x},${y}`));
    const players = party.map((m, i) => makePlayerUnit(m, place[m.id] || free.shift(), dirs[m.id] ?? d.deployDir ?? 1, i));
    const enemies = d.enemies.map((e, i) => makeEnemyUnit(e, players.length + i));
    return [...players, ...enemies];
  },
  // 戦闘中イベントの表示（会話など）。シーン側が async 関数を入れる：await Battle.onEvent({ talk, event })
  onEvent: null,
  // 結果をまとめて onEnd に渡す
  // exp: { 仲間id: 得た経験値 }、members: { 仲間id: { lv, exp, levels: 上がったLv数 } }（仲間データにも反映済み）
  // flags: 戦闘中に立ったフラグ、join: 説得で加わる人物IDの配列
  finish(win) {
    const enemyLv = S.units.filter((u) => u.team === 'enemy' && !u.summon).reduce((a, u) => a + u.lv, 0);
    const prog = Progress.settle(this.party || [], S);
    const result = { battleId: this.id, win, exp: prog.exp, members: prog.members,
      gold: win ? (this.def().gold ?? enemyLv * GOLD_PER_ENEMY_LV) : 0, items: [], flags: { ...S.flags },
      join: [...new Set([...(S.join || []), ...(win ? this.def().joinOnWin || [] : [])])] };
    // ロスト（A12）：勝ったときだけ確定。負けてやり直すなら失わない
    result.lost = win ? [...(S.lost || [])] : [];
    for (const id of result.lost) {
      const m = (this.party || []).find((p) => p.id === id);
      if (m) { m.joined = false; m.lost = true; }
    }
    if (result.lost.length) result.flags.lost_any = true; // エンディングの格に使う（一人でも失ったら最上級にならない）
    // 一時離脱（A15）：戦場データ leaveOnWin の仲間は、勝ったあと隊を離れる（away。物語で戻すときは joined を戻す）
    result.leave = win ? [...(this.def().leaveOnWin || [])] : [];
    const all = typeof Game !== 'undefined' && Game.state && !Game.debug ? Game.state.party : (this.party || []);
    for (const id of result.leave) {
      const m = all.find((p) => p.id === id);
      if (m) { m.joined = false; m.away = true; }
    }
    // 復帰（A16）：join で戻る仲間の離脱の印を消す（加入そのものはシーン側が joined を立てる）
    if (win && typeof Game !== 'undefined' && Game.state && !Game.debug) {
      for (const id of result.join) { const m = Game.state.party.find((p) => p.id === id); if (m) { m.away = false; m.joined = true; } }
    }
    // 精霊の問い（提案9）：契約中の精霊の課題を、契約者が出撃して勝った戦いで果たしたか（一度だけ）
    if (win && typeof Pacts !== 'undefined' && typeof SPIRIT_TRIALS !== 'undefined' && typeof Game !== 'undefined' && Game.state) {
      const b = Pacts.active(), trial = b && SPIRIT_TRIALS[b.id];
      const deployed = b && S.units.some((u) => u.team === 'player' && u.memberId === b.member && !u.summon);
      if (trial && deployed && !Game.state.flags['vow_' + b.id] && trial.test(S)) {
        result.vow = b.id;
        result.flags['vow_' + b.id] = true;
      }
    }
    // 戦場データ onWin(result)：勝ったときに物語のフラグを足す（第3章の結末の格）
    if (win && this.def().onWin) this.def().onWin(result);
    if (this.onEnd) this.onEnd(result);
    return result;
  },
};
