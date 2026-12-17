'use strict';
// 経験値・レベルアップ・クラスチェンジ（作業A3）
// 数値は js/data/classes.js の EXP_RULES・EXP_PER_LEVEL・LEVEL_MAX。仕様は docs/設定_クラスと技.md 1章・2章

const Progress = {
  // ---------- 戦闘中の経験値 ----------
  // 経験値はユニットの u.exp に貯め、100 で戦闘中にレベルアップする（演出は Bus の 'levelUp'）
  // 追いつき補正（A11）：出撃した味方の平均Lvより catchUpGap 以上低い者は、経験値 × catchUpMul（稼ぎ作業を減らす）
  catchUp(u) {
    const team = S.units.filter((p) => p.team === 'player' && p.memberId && !p.summon && !p.guest);
    if (!team.length) return 1;
    const avg = team.reduce((a, p) => a + p.lv, 0) / team.length;
    return avg - u.lv >= EXP_RULES.catchUpGap ? EXP_RULES.catchUpMul : 1;
  },
  award(u, amount, why = '') {
    if (!u || u.team !== 'player' || !u.memberId || u.summon || !u.alive) return 0;
    let n = Math.max(0, Math.round(amount * (equipFx(u).includes('exp+10') ? 1 + EXP_RULES.expGearBonus : 1) * this.catchUp(u) * (Battle.def().expRate ?? 1))); // expRate：道中の戦いは少なめ（js/data/road.js）
    if (n <= 0 || u.lv >= LEVEL_MAX) return 0;
    S.exp[u.memberId] = (S.exp[u.memberId] || 0) + n;
    u.exp = (u.exp || 0) + n;
    Bus.emit('exp', { unit: u, amount: n, why });
    while (u.exp >= EXP_PER_LEVEL && u.lv < LEVEL_MAX) {
      u.exp -= EXP_PER_LEVEL;
      this.levelUpUnit(u);
    }
    if (u.lv >= LEVEL_MAX) u.exp = 0;
    return n;
  },
  // 戦闘中のユニットのレベルを1上げ、能力を計算し直す。上がった分だけHP・MPも増える
  levelUpUnit(u) {
    const before = u.st;
    u.lv++;
    const c = CHARACTERS[u.memberId] || {};
    const st = computeStats(u.cls, u.lv, c.bonus, u.equip, c.growthBonus);
    for (const k of ['hit', 'heal']) st[k] = before[k];
    const gains = {};
    for (const k of STAT_KEYS) if (st[k] !== before[k]) gains[k] = st[k] - before[k];
    u.hp = Math.min(st.hp, u.hp + Math.max(0, gains.hp || 0));
    u.mp = Math.min(st.mp, u.mp + Math.max(0, gains.mp || 0));
    u.st = st;
    const learned = skillsFor(u.cls, u.lv, c.unique, c.extra).filter((id) => !u.skills.includes(id));
    u.skills.push(...learned);
    popup(u, 'LEVEL UP', '#ffd35a');
    log(`<b>${u.name}はLv${u.lv}になった</b>${learned.length ? `　新しい技：${learned.map((id) => SKILLS[id].name).join('・')}` : ''}`);
    Bus.emit('levelUp', { unit: u, lv: u.lv, gains, learned });
  },
  // 戦場の平均敵Lv
  avgEnemyLv() {
    const es = S.units.filter((o) => o.team === 'enemy' && !o.summon);
    return es.length ? es.reduce((a, o) => a + o.lv, 0) / es.length : 1;
  },
  hitExp(u, o) {
    const r = EXP_RULES;
    return clamp(r.hitBase + (o.lv - u.lv) * r.hitPerLv, r.hitMin, r.hitMax);
  },
  supportExp(u) {
    const r = EXP_RULES;
    return Math.max(r.supportMin, Math.round(r.supportBase + (this.avgEnemyLv() - u.lv) * r.supportPerLv));
  },

  // ---------- 戦闘の後 ----------
  // 仲間データ（party）に経験値とレベルを反映し、結果用のまとめを返す
  settle(party, st) {
    const exp = { ...st.exp }, members = {};
    const fought = new Set(st.units.filter((u) => u.memberId).map((u) => u.memberId));
    const gains = Object.values(exp);
    const avg = fought.size ? gains.reduce((a, b) => a + b, 0) / fought.size : 0;
    for (const m of party) {
      const u = st.units.find((x) => x.memberId === m.id);
      const lv0 = m.lv;
      if (u) { m.lv = u.lv; m.exp = u.exp; }
      else {
        const n = Math.round(avg * EXP_RULES.benchRatio);
        if (n > 0) { exp[m.id] = n; this.gainExp(m, n); }
      }
      members[m.id] = { lv: m.lv, exp: m.exp, levels: m.lv - lv0 };
    }
    return { exp, members };
  },
  // 戦闘の外で仲間データに経験値を足す（出撃しなかった仲間・イベントのごほうび）
  gainExp(m, n) {
    m.exp = (m.exp || 0) + n;
    let levels = 0;
    while (m.exp >= EXP_PER_LEVEL && m.lv < LEVEL_MAX) { m.exp -= EXP_PER_LEVEL; m.lv++; levels++; }
    if (m.lv >= LEVEL_MAX) m.exp = 0;
    return levels;
  },

  // ---------- クラスチェンジ（編成画面から使う） ----------
  // 変えられるか：{ ok, reason }
  canChangeClass(m, cls) {
    const c = CHARACTERS[m.id], k = CLASSES[cls];
    if (!k) return { ok: false, reason: 'そのクラスはない' };
    if (m.cls === cls) return { ok: false, reason: 'いまのクラス' };
    if (c && c.apt && !c.apt.includes(cls)) return { ok: false, reason: `${m.name}の適性クラスではない` };
    const req = k.requires;
    if (req && !(c && c.cls === cls)) {
      const hist = m.classes || [m.cls];
      if (m.lv < req.lv) return { ok: false, reason: `Lv${req.lv}以上が必要` };
      if (req.anyOf && !req.anyOf.some((x) => hist.includes(x))) {
        return { ok: false, reason: `${req.anyOf.map((x) => CLASSES[x].name).join('か')}の経験が必要` };
      }
    }
    return { ok: true, reason: '' };
  },
  // 変更する。合わなくなった装備は外して返す（戻り値：外した装備IDの配列。null なら変更できなかった）
  changeClass(m, cls) {
    if (!this.canChangeClass(m, cls).ok) return null;
    m.cls = cls;
    m.classes = [...new Set([...(m.classes || []), cls])];
    const k = CLASSES[cls], removed = [];
    for (const slot of ['weapon', 'armor']) {
      const it = m.equip && m.equip[slot] && ITEMS[m.equip[slot]];
      const allowed = slot === 'weapon' ? k.weapon : k.armor, type = slot === 'weapon' ? it && it.wtype : it && it.atype;
      if (it && allowed && type && ![].concat(allowed).includes(type)) { removed.push(m.equip[slot]); m.equip[slot] = null; }
    }
    return removed;
  },
  // 編成画面の表示用：その仲間の、いまのクラス・レベルでの能力と技
  preview(m, cls = m.cls) {
    const c = CHARACTERS[m.id] || {};
    return { st: computeStats(cls, m.lv, c.bonus, m.equip, c.growthBonus), skills: skillsFor(cls, m.lv, c.unique, c.extra) };
  },
};

// ---------- 戦闘のイベントから経験値を数える ----------
Bus.on('hit', ({ unit, target, damage }) => {
  if (unit && target && unit.team !== target.team && damage > 0) Progress.award(unit, Progress.hitExp(unit, target), 'hit');
});
Bus.on('ko', ({ unit, by }) => {
  if (by && unit && by.team !== unit.team && !unit.summon) Progress.award(by, EXP_RULES.koBonus, 'ko');
});
Bus.on('miss', ({ unit }) => Progress.award(unit, EXP_RULES.miss, 'miss'));
Bus.on('heal', ({ unit, amount }) => { if (amount > 0) Progress.award(unit, Progress.supportExp(unit), 'heal'); });
Bus.on('buff', ({ unit }) => Progress.award(unit, Progress.supportExp(unit), 'buff'));
Bus.on('status', ({ unit, target }) => {
  if (unit && target && unit.team !== target.team) Progress.award(unit, Progress.supportExp(unit), 'status');
});
