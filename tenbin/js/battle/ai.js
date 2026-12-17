'use strict';
// 敵AIと脅威範囲

// ---------- 敵AI ----------
function approachMap(u) {
  const d = new Array(N * N).fill(Infinity), q = [];
  for (const p of opponents(u)) for (const [dx, dy] of DIRS) {
    const t = tile(p.x + dx, p.y + dy);
    if (t && !TERRAIN[t.t].block && d[key(t.x, t.y)] !== 0) { d[key(t.x, t.y)] = 0; q.push(t); }
  }
  while (q.length) {
    const b = q.shift();
    for (const [dx, dy] of DIRS) {
      const a = tile(b.x + dx, b.y + dy);
      if (!canStep(u, a, b)) continue;
      const k = key(a.x, a.y);
      if (d[k] > d[key(b.x, b.y)] + 1) { d[k] = d[key(b.x, b.y)] + 1; q.push(a); }
    }
  }
  return d;
}

// 次の手番に、そのマスを狙える相手の数（危険度）
function dangerMap(u) {
  const d = new Array(N * N).fill(0);
  for (const o of opponents(u)) {
    const set = new Set(), mm = moveRange(o);
    const sks = o.skills.map((s) => SKILLS[s]).filter((s) => s && s.target === 'enemy' && ['phys', 'magic'].includes(s.type) && s.mp <= o.mp);
    for (const [k, info] of mm) {
      if (info.blocked) continue;
      const [x, y] = unkey(k);
      for (const sk of sks) for (const t of skillTiles(o, sk, x, y)) set.add(key(t.x, t.y));
    }
    for (const k of set) d[k]++;
  }
  return d;
}

// ---------- 自動で動く味方の目的地（自動対戦・加勢以外の味方） ----------
// 到達が勝利条件の戦場の目的地と、まだ起きていない到達イベント（レバー・スイッチなど、地形やフラグを変えるもの）
function playerGoals(u) {
  if (u.team !== 'player' || !counts(u)) return [];
  const def = Battle.def(), out = [];
  const add = (v) => { if (v && (!v.who || v.who === u.memberId)) for (const [x, y] of v.tiles || []) out.push([x, y]); };
  if (def.victory && def.victory.type === 'reach') add(def.victory);
  (def.events || []).forEach((e, i) => {
    // optional: true の寄り道（1-4 の水売りの救出など）は目的地にしない。自動対戦の勝率を、寄り道なしの基準で測るため
    if (e.when && e.when.reach && !e.optional && !S.firedEvents.has(e.id || `#${i}`) && (e.tiles || e.win || e.flag)) add(e.when.reach);
  });
  return out;
}
// 目的地までの歩数（approachMap と同じ作り）
function goalMap(u, goals) {
  const d = new Array(N * N).fill(Infinity), q = [];
  for (const [x, y] of goals) { const t = tile(x, y); if (t) { d[key(x, y)] = 0; q.push(t); } }
  while (q.length) {
    const b = q.shift();
    for (const [dx, dy] of DIRS) {
      const a = tile(b.x + dx, b.y + dy);
      if (!canStep(u, a, b)) continue;
      const k = key(a.x, a.y);
      if (d[k] > d[key(b.x, b.y)] + 1) { d[k] = d[key(b.x, b.y)] + 1; q.push(a); }
    }
  }
  return d;
}
// 目的地にいちばん近い味方ひとりが「走り役」になり、戦わずに目的地へ向かう
function goalMove(u, mm, danger) {
  const goals = playerGoals(u);
  if (!goals.length) return null;
  const gm = goalMap(u, goals), mine = gm[key(u.x, u.y)];
  if (mine === Infinity) return null;
  for (const o of S.units) {
    if (o === u || o.team !== 'player' || !o.auto || !counts(o)) continue;
    const og = goalMap(o, playerGoals(o))[key(o.x, o.y)];
    if (og < mine || (og === mine && S.units.indexOf(o) < S.units.indexOf(u))) return null;
  }
  let mv = null, ms = Infinity;
  for (const [k, info] of mm) {
    if (info.blocked) continue;
    const [x, y] = unkey(k);
    const s = gm[k] * 10 + (danger ? danger[k] * 3 : 0);
    if (s < ms) { ms = s; mv = { x, y }; }
  }
  return mv ? { move: mv, mm } : null;
}

// 性格（js/data/ai.js の AI_PROFILES）に従って、移動先・技・対象を決める
function aiPlan(u) {
  const prof = AI_PROFILES[aiProfileId(u)] || AI_PROFILES.charge;
  let mm = moveRange(u);
  // 待ち伏せ：相手が近づくか、傷を負うまでは動かない
  if (!u.awake && (prof.aggro === Infinity || u.hp < u.st.hp || opponents(u).some((p) => dist(p, u) <= prof.aggro))) u.awake = true;
  if (!canMove(u) || !u.awake || prof.still) mm = new Map([[key(u.x, u.y), mm.get(key(u.x, u.y))]]);
  const danger = prof.danger > 0 ? dangerMap(u) : null;
  const retreat = prof.retreatAt > 0 && u.hp / u.st.hp < prof.retreatAt;
  const dw = prof.danger * (retreat ? 3 : 1);
  if (u.team === 'player' && u.awake) { const run = goalMove(u, mm, danger); if (run) return run; }
  const pos = (k, x, y, info) => tile(x, y).h * prof.height - (danger ? danger[k] * dw : 0) - info.cost * 0.1;
  let best = { score: -Infinity };
  const occ = (tx, ty, px, py) => {
    if (tx === px && ty === py) return u;
    const o = unitAt(tx, ty);
    return o === u ? null : o;
  };
  for (const [k, info] of mm) {
    if (info.blocked) continue;
    const [x, y] = unkey(k);
    const p = pos(k, x, y, info);
    for (const sid of u.skills) {
      const sk = SKILLS[sid];
      if (!sk || !canUseSkill(u, sk) || (sk.status && sk.status.id === 'taunt')) continue;
      const custom = (sk.fx || []).map((f) => EFFECTS[f]).find((e) => e && e.aiScore);
      for (const t of skillTiles(u, sk, x, y)) {
        const o = occ(t.x, t.y, x, y);
        let value = 0;
        if (custom) {
          value = custom.aiScore({ u, sk, tx: t.x, ty: t.y, target: o, from: { x, y } }) || 0;
        } else if (sk.target === 'tile' || sk.type === 'special') {
          continue; // 評価方法のない特殊技は敵AIは使わない
        } else if (!validTarget(u, sk, o)) {
          continue;
        } else if (sk.type === 'debuff') {
          if (o.status[sk.status.id] || isImmune(o, sk.status.id)) continue;
          value = 12 * statusChance(u, o, sk.status) / 100 + (prof.focus[o.cls] || 0) * 0.5;
        } else if (sk.type === 'heal') {
          if (o.hp / o.st.hp >= prof.healAt) continue;
          value = Math.min(calc(u, sk, o, x, y).heal, o.st.hp - o.hp) * prof.healMul;
        } else if (sk.type === 'buff') {
          if (!sk.status || o.status[sk.status.id]) continue;
          value = opponents(u).some((q) => dist(q, o) <= 5) ? 6 : 0;
        } else {
          const c = calc(u, sk, o, x, y);
          value = c.dmg * c.hit / 100;
          if (c.min >= o.hp) value += 60;
          if (o.status.taunt) value += 30;
          // 回り込み（AI_SMART）：背後・側面から殴れる位置を好む
          const rel = relDir(x, y, o);
          value += rel === 'back' ? AI_SMART.back : rel === 'side' ? AI_SMART.side : 0;
          value += (1 - o.hp / o.st.hp) * prof.finish + (prof.focus[o.cls] || 0);
          value -= sk.mp * 0.3;
          if (retreat) value *= 0.5;
        }
        if (value <= 0) continue;
        const score = value + p;
        if (score > best.score) best = { score, x, y, sk, tx: t.x, ty: t.y };
      }
    }
  }
  // 退避中は、技を使うより安全なマスへ下がるほうが良ければ下がる
  let safe = null;
  if (retreat && danger) {
    let bs = Infinity;
    for (const [k, info] of mm) {
      if (info.blocked) continue;
      const [x, y] = unkey(k);
      const s = danger[k] * 10 - tile(x, y).h;
      if (s < bs) { bs = s; safe = { x, y, d: danger[k] }; }
    }
  }
  if (best.sk && !(safe && safe.d === 0 && danger[key(best.x, best.y)] > 1)) {
    return { move: { x: best.x, y: best.y }, skill: best.sk, tx: best.tx, ty: best.ty, mm };
  }
  if (safe) return { move: { x: safe.x, y: safe.y }, mm };
  // 攻撃できない → 近づく（性格に応じて高所・安全・間合いを好む）
  const am = approachMap(u);
  // 殴れないときは、味方と固まり、狙われる数の多いマスで孤立しない（AI_SMART.pack / lone）
  const lone = danger || dangerMap(u);
  const mates = S.units.filter((m) => m.alive && m !== u && m.team === u.team);
  let mv = null, mvScore = Infinity;
  for (const [k, info] of mm) {
    if (info.blocked) continue;
    const [x, y] = unkey(k);
    const near = Math.min(...opponents(u).map((q) => Math.abs(q.x - x) + Math.abs(q.y - y)));
    const tooClose = prof.keepDist && near < prof.keepDist ? (prof.keepDist - near) * 8 : 0;
    const near2 = Math.min(AI_SMART.packMax, mates.filter((m) => Math.abs(m.x - x) + Math.abs(m.y - y) === 1).length);
    const s = am[k] * 10 - tile(x, y).h * prof.height * 2 + (danger ? danger[k] * dw : 0) + tooClose
      - near2 * AI_SMART.pack + (danger ? 0 : lone[k] * AI_SMART.lone);
    if (s < mvScore) { mvScore = s; mv = { x, y }; }
  }
  return { move: mv, mm };
}

async function enemyTurn(u) {
  await sleep(350);
  const plan = aiPlan(u);
  if (plan.move && (plan.move.x !== u.x || plan.move.y !== u.y)) {
    await moveUnit(u, plan.move.x, plan.move.y, plan.mm);
    S.moved = true;
    if (!u.alive || S.over) return;
    if (u.x !== plan.move.x || u.y !== plan.move.y) plan.skill = null; // 罠で止まった
  }
  if (plan.skill) {
    await sleep(200);
    await useSkill(u, plan.skill, plan.tx, plan.ty);
    S.acted = true; S.actWt = gearSkill(u, plan.skill).wt;
  }
  if (!u.alive || S.over) return;
  u.dir = safeFacing(u);
  await sleep(250);
}

// 手番の終わりの向き（AI_SMART.face）。近くの相手に背中を見せない向きを選ぶ。同点なら最も近い相手の方
function safeFacing(u) {
  const ps = opponents(u);
  if (!ps.length) return u.dir;
  const p0 = ps.reduce((a, b) => (dist(a, u) <= dist(b, u) ? a : b));
  const base = dirToward(u.x, u.y, p0.x, p0.y);
  const near = ps.filter((p) => dist(p, u) <= (p.st.move || 4) + AI_SMART.face);
  let best = base, bestCost = Infinity;
  for (let d = 0; d < DIRS.length; d++) {
    const probe = { x: u.x, y: u.y, dir: d, status: {} };
    let cost = d === base ? -0.1 : 0;
    for (const p of near) { const r = relDir(p.x, p.y, probe); cost += r === 'back' ? 2 : r === 'side' ? 1 : 0; }
    if (cost < bestCost) { bestCost = cost; best = d; }
  }
  return best;
}

// ---------- 脅威範囲（向き決定時に表示） ----------
function threatTiles(u) {
  const set = new Set();
  for (const o of opponents(u)) {
    const mm = moveRange(o);
    const sks = o.skills.map((s) => SKILLS[s]).filter((s) => s.target === 'enemy');
    for (const [k, info] of mm) {
      if (info.blocked) continue;
      const [x, y] = unkey(k);
      for (const sk of sks) for (const t of skillTiles(o, sk, x, y)) set.add(key(t.x, t.y));
    }
  }
  return set;
}
