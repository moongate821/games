'use strict';
// 戦闘ルール：移動・射程・計算・行動の実行・手番（WT）

// ---------- 移動 ----------
function canStep(u, a, b) {
  if (!a || !b || TERRAIN[a.t].block || TERRAIN[b.t].block) return false;
  const dh = b.h - a.h;
  if (TERRAIN[a.t].ladder || TERRAIN[b.t].ladder) return Math.abs(dh) <= GIMMICK.ladderMaxStep; // ②はしご
  return dh <= u.st.jump && -dh <= u.st.jump + 1;
}
function moveRange(u) {
  const res = new Map();
  res.set(key(u.x, u.y), { cost: 0, prev: null });
  const q = [tile(u.x, u.y)];
  while (q.length) {
    q.sort((a, b) => res.get(key(a.x, a.y)).cost - res.get(key(b.x, b.y)).cost);
    const a = q.shift();
    const ca = res.get(key(a.x, a.y)).cost;
    for (const [dx, dy] of DIRS) {
      const b = tile(a.x + dx, a.y + dy);
      if (!canStep(u, a, b)) continue;
      const o = unitAt(b.x, b.y);
      if (o && o.team !== u.team) continue;
      const c = ca + TERRAIN[b.t].cost;
      if (c > u.st.move) continue;
      const k = key(b.x, b.y);
      if (res.has(k) && res.get(k).cost <= c) continue;
      res.set(k, { cost: c, prev: key(a.x, a.y) });
      q.push(b);
    }
  }
  for (const [k, v] of res) {
    const [x, y] = unkey(k);
    const o = unitAt(x, y);
    if (o && o !== u) v.blocked = true;
  }
  return res;
}
function pathTo(mm, tx, ty) {
  const path = [];
  let k = key(tx, ty);
  while (k !== null && k !== undefined) { const [x, y] = unkey(k); path.unshift(tile(x, y)); k = mm.get(k).prev; }
  return path;
}

// ---------- 特殊効果の登録先（技・武器・防具・道具の fx） ----------
// 担当：Codex（docs/分担表.md）。js/battle/effects.js で EFFECTS['fxのID'] = { ... } を足すと、
// その fx を持つ技が自動でメニューに出るようになる。rules.js は呼び出すだけ。
//
// EFFECTS[id] = {
//   calc(c, ctx)            命中・ダメージの予測を書き換えて c を返す。ctx = { u, sk, tgt, ax, ay }
//   hits(ctx)               攻撃回数（省略で1）。ctx = { u, sk }
//   async onHit(ctx)        命中してダメージを与えた後。ctx = { u, sk, target, damage, rel }
//   async onUse(ctx)        type 'special'・'heal' などの本体を置き換える。ctx = { u, sk, tx, ty, targets }
//   canTarget(ctx)          対象に選べるか（target 'tile' の技など）。ctx = { u, sk, tx, ty }
//   aiScore(ctx)            敵AIがこの技を使う価値（省略で敵AIは使わない）。ctx = { u, sk, tx, ty, target, from }
// }
//
// 装備の補正（EFFECTS.gear、どれも省略可。Codex の依頼で A10 に追加）
//   skill(u, sk)            使い手ごとに技を差し替える（冪等）。calc・useSkill・canUseSkill・skillTiles の冒頭で通す
//   redirect(u, sk, o, preview)  攻撃の対象を差し替える（かばう・反射）。戻り値が実際に当たる相手
//   endTurn(u)              WTが決まった後に呼ぶ
//   cross(u)                移動の1歩ごと。true を返すとそこで移動を止める（罠）
const EFFECTS = {};
function gearSkill(u, sk) { return sk && EFFECTS.gear && EFFECTS.gear.skill ? EFFECTS.gear.skill(u, sk) : sk; }
function redirectTarget(u, sk, o, preview = false) {
  return EFFECTS.gear && EFFECTS.gear.redirect ? EFFECTS.gear.redirect(u, sk, o, preview) || o : o;
}

const IMPLEMENTED_TYPES = new Set(['phys', 'magic', 'heal', 'buff', 'debuff', 'special']);
const IMPLEMENTED_AREAS = new Set(['single', 'sweep', 'cross', 'radius2', 'line3', 'all']);
function statusReady(id) { return !!STATUS[id]; }
function skillReady(sk) {
  if (!sk || !IMPLEMENTED_TYPES.has(sk.type)) return false;
  if (!IMPLEMENTED_AREAS.has(sk.area || 'single')) return false;
  if ((sk.fx || []).some((f) => !EFFECTS[f])) return false;
  if (sk.status && !statusReady(sk.status.id)) return false;
  if (sk.type === 'special' && !(sk.fx || []).some((f) => EFFECTS[f] && EFFECTS[f].onUse)) return false;
  return true;
}

// ---------- 状態（毒・足止め・沈黙・眠りなど） ----------
function equipFx(u) {
  const list = [];
  for (const slot of ['weapon', 'armor', 'acc']) {
    const it = u.equip && u.equip[slot] && ITEMS[u.equip[slot]];
    if (it && it.fx) list.push(...it.fx);
  }
  return list;
}
function isImmune(u, id) {
  if (u.machine && ['poison', 'sleep', 'silence'].includes(id)) return true;
  return equipFx(u).includes(`immune:${id}`);
}
// 成功率（％）。chance が 'magic' なら 60＋(魔攻−相手魔防)×2
function statusChance(u, o, st) {
  if (st.chance === undefined) return 100;
  if (st.chance === 'magic') return clamp(Math.round(60 + (eff(u, 'mag') - eff(o, 'mdef')) * 2), 5, 95);
  return st.chance;
}
function applyStatus(u, o, st) {
  if (!st || isImmune(o, st.id)) return false;
  if (Math.random() * 100 >= statusChance(u, o, st)) return false;
  o.status[st.id] = st.dur;
  popup(o, STATUS[st.id].name, STATUS[st.id].kind === 'bad' ? '#d59aff' : '#9fd3ff');
  log(`　${o.name}は${STATUS[st.id].name}になった`);
  Bus.emit('status', { unit: u, target: o, status: st.id });
  return true;
}
function blocked(u, what) {
  return Object.keys(u.status).some((id) => { const b = STATUS[id] && STATUS[id].block; return b === 'all' || b === what; });
}
function canMove(u) { return !blocked(u, 'move'); }
function canUseSkill(u, sk) {
  sk = gearSkill(u, sk);
  if (!sk || sk.mp > u.mp) return false;
  if (sk.type !== 'phys' && blocked(u, 'magic')) return false;
  return !blocked(u, 'all');
}
// 対象に選べるマスか
function canTargetTile(u, sk, tx, ty, ax = u.x, ay = u.y) {
  if (sk.target === 'tile') {
    return (sk.fx || []).every((f) => !EFFECTS[f] || !EFFECTS[f].canTarget || EFFECTS[f].canTarget({ u, sk, tx, ty }));
  }
  return areaTiles(u, sk, tx, ty, ax, ay).some((a) => validTarget(u, sk, unitAt(a.x, a.y)));
}

// ---------- 状態を反映した能力値 ----------
function eff(u, k) {
  let v = u.st[k] ?? 0;
  for (const id of Object.keys(u.status)) {
    const s = STATUS[id];
    if (s && s.mods && s.mods[k]) v *= s.mods[k];
    if (s && s.add && s.add[k]) v += s.add[k];
  }
  return v;
}
function statusMul(u, k) {
  let m = 1;
  for (const id of Object.keys(u.status)) { const s = STATUS[id]; if (s && s.mods && s.mods[k]) m *= s.mods[k]; }
  return m;
}
function statusAdd(u, k) {
  let a = 0;
  for (const id of Object.keys(u.status)) { const s = STATUS[id]; if (s && s.add && s.add[k]) a += s.add[k]; }
  return a;
}

// ---------- スキル範囲・計算 ----------
function skillTiles(u, sk, px, py) {
  sk = gearSkill(u, sk);
  const from = tile(px, py), list = [];
  for (const t of S.tiles) {
    const d = Math.abs(t.x - px) + Math.abs(t.y - py);
    let [mn, mx] = sk.range;
    if (sk.heightBonus) mx += Math.max(0, Math.floor((from.h - t.h) / 2));
    if (mx > 0 && sk.type !== 'heal' && sk.type !== 'buff') mx += statusAdd(u, 'rangeMax');
    if (d < mn || d > mx) continue;
    if (sk.melee && Math.abs(from.h - t.h) > 2) continue;
    list.push(t);
  }
  return list;
}
function validTarget(u, sk, o) {
  if (!o || !o.alive) return false;
  if (sk.target === 'enemy') return o.team !== u.team;
  if (sk.target === 'ally') return o.team === u.team;
  if (sk.target === 'self') return o === u;
  if (sk.target === 'any') return true;
  return false;
}
function areaTiles(u, sk, tx, ty, ax = u.x, ay = u.y) {
  const t = tile(tx, ty);
  const area = sk.area || 'single';
  if (area === 'sweep') {
    const d = DIRS[dirToward(ax, ay, tx, ty)];
    return [t, tile(tx - d[1], ty + d[0]), tile(tx + d[1], ty - d[0])].filter(Boolean);
  }
  if (area === 'cross') return [t, ...DIRS.map(([dx, dy]) => tile(tx + dx, ty + dy))].filter(Boolean);
  if (area === 'line3') {
    const d = DIRS[dirToward(ax, ay, tx, ty)];
    return [0, 1, 2].map((i) => tile(tx + d[0] * i, ty + d[1] * i)).filter(Boolean);
  }
  if (area === 'radius2') return S.tiles.filter((a) => Math.abs(a.x - tx) + Math.abs(a.y - ty) <= 2);
  if (area === 'all') return S.tiles.slice();
  return [t];
}
function relDir(ax, ay, tgt) {
  if (tgt.status && tgt.status.sleep) return 'back';
  const f = DIRS[tgt.dir];
  const dx = ax - tgt.x, dy = ay - tgt.y;
  const dot = dx * f[0] + dy * f[1];
  const cr = dx * f[1] - dy * f[0];
  if (Math.abs(dot) >= Math.abs(cr) && dot !== 0) return dot > 0 ? 'front' : 'back';
  return 'side';
}
function elemMul(a, b) {
  if (!a || !b || a === 'none' || b === 'none' || a === b) return 1;
  if (ELEM_BEATS[a] === b) return ELEM_MUL.strong;
  if (ELEM_BEATS[b] === a) return ELEM_MUL.weak;
  return 1;
}
function calc(u, sk, tgt, ax = u.x, ay = u.y) {
  sk = gearSkill(u, sk);
  const notes = [];
  if (sk.type === 'heal') {
    const amt = Math.round(eff(u, 'mag') * sk.power * (1 + (u.st.heal || 0)));
    return { heal: amt, min: amt, max: amt, hit: 100, notes };
  }
  if (sk.type === 'buff' || sk.type === 'special') return { buff: true, hit: 100, notes: sk.desc ? [sk.desc] : [] };
  if (sk.type === 'debuff') return { debuff: true, hit: statusChance(u, tgt, sk.status), notes: [`${STATUS[sk.status.id].name}の成功率`] };
  const ah = tile(ax, ay).h, th = tile(tgt.x, tgt.y).h, dh = sk.noHeight ? 0 : ah - th;
  const rd = relDir(ax, ay, tgt);
  const phys = sk.type === 'phys';
  const atk = phys ? eff(u, 'atk') : eff(u, 'mag');
  const def = phys ? eff(tgt, 'def') : eff(tgt, 'mdef');
  if (phys && tgt.status.protect) notes.push('相手はプロテクト中');
  if (!phys && tgt.status.shell) notes.push('相手はシェル中');
  const base = Math.max(1, atk * sk.power - def * 0.5);
  let mul = { front: 1, side: 1.2, back: 1.5 }[rd];
  if (rd === 'back') notes.push('背面！ ×1.5');
  if (rd === 'side') notes.push('側面 ×1.2');
  const hm = clamp(dh * 0.1, -0.3, 0.3);
  mul *= 1 + hm;
  if (hm > 0) notes.push(`高所 +${Math.round(hm * 100)}%`);
  if (hm < 0) notes.push(`低所 ${Math.round(hm * 100)}%`);
  if (sk.element) {
    const e = elemMul(sk.element, tgt.elem);
    mul *= e;
    if (e > 1) notes.push(`属性有利 ×${ELEM_MUL.strong}`);
    if (e < 1) notes.push(`属性不利 ×${ELEM_MUL.weak}`);
  }
  const taken = statusMul(tgt, 'dmgTaken');
  if (taken !== 1) { mul *= taken; notes.push(`相手の被ダメージ ×${taken}`); }
  const dmg = base * mul;
  const eva = TERRAIN[tile(tgt.x, tgt.y).t].eva;
  let hit;
  if (phys) {
    hit = 90 + { front: -10, side: 0, back: 20 }[rd] + dh * 5 + (sk.hitBonus || 0) + (u.st.hit || 0) + statusAdd(u, 'hit') - eva;
    if (eva > 0) notes.push(`相手は${TERRAIN[tile(tgt.x, tgt.y).t].name}（回避+${eva}）`);
    if (eva < 0) notes.push(`相手は${TERRAIN[tile(tgt.x, tgt.y).t].name}（回避${eva}）`);
  } else hit = 95;
  hit = clamp(Math.round(hit), 5, 100);
  let c = { dmg, min: Math.max(1, Math.floor(dmg * 0.9)), max: Math.max(1, Math.ceil(dmg * 1.1)), hit, notes, rd };
  for (const f of sk.fx || []) if (EFFECTS[f] && EFFECTS[f].calc) c = EFFECTS[f].calc(c, { u, sk, tgt, ax, ay }) || c;
  if (sk.status && sk.type !== 'debuff') c.notes.push(`命中すると${STATUS[sk.status.id].name}（${statusChance(u, tgt, sk.status)}%）`);
  return c;
}

// ---------- 行動実行 ----------
function popup(u, text, color) { S.popups.push({ x: u.x, y: u.y, h: tile(u.x, u.y).h, text, color, t0: performance.now() }); }

// opt.resolve: 予告していた技の発動（MPは予告のときに払い済み）。opt.tiles: 予告したときの範囲
async function useSkill(u, sk, tx, ty, opt = {}) {
  sk = gearSkill(u, sk);
  if (!opt.resolve) u.mp -= sk.mp;
  if (!(tx === u.x && ty === u.y)) u.dir = dirToward(u.x, u.y, tx, ty);
  const who = `<span style="color:${u.team === 'player' ? '#8fb8ff' : '#ff9a8a'}">${u.name}</span>`;
  // 予告型の技（sk.delay 手番後に発動。範囲は予告した時点で決まり、その時そこにいる者に当たる）
  if (sk.delay && !opt.resolve) {
    const t = { id: ++S.telegraphSeq, caster: u, skill: sk, tx, ty, tiles: areaTiles(u, sk, tx, ty), turns: sk.delay };
    S.telegraphs.push(t);
    log(`${who}の${sk.name}　<b>${sk.delay}手番後に発動</b>`);
    Bus.emit('telegraph', t);
    await sleep(650);
    return;
  }
  log(`${who}の${sk.name}`);
  const tiles = opt.tiles || areaTiles(u, sk, tx, ty);
  const targets = tiles.map((t) => unitAt(t.x, t.y)).filter((o) => validTarget(u, sk, o));
  Bus.emit('skill', { unit: u, skill: sk, tx, ty, targets, resolve: !!opt.resolve });
  // 本体を置き換える特殊効果（EFFECTS[...].onUse）
  const user = (sk.fx || []).map((f) => EFFECTS[f]).find((e) => e && e.onUse);
  if (user) { await user.onUse({ u, sk, tx, ty, targets }); await sleep(650); return; }
  for (const target of targets) {
    if (!u.alive) break; // 反射などで使い手が倒れたら止める
    const o = ['phys', 'magic', 'debuff'].includes(sk.type) ? redirectTarget(u, sk, target) : target;
    if (!o || !o.alive) continue;
    if (sk.type === 'debuff') {
      if (!applyStatus(u, o, sk.status)) { popup(o, 'MISS', '#aaaaaa'); log(`　${o.name}には効かなかった`); }
    } else if (sk.type === 'heal') {
      const c = calc(u, sk, o);
      const amt = Math.min(c.heal, o.st.hp - o.hp);
      o.hp += amt;
      popup(o, `+${amt}`, '#7dff9a');
      Bus.emit('heal', { unit: u, target: o, amount: amt });
      log(`　${o.name}のHPが${amt}回復`);
    } else if (sk.type === 'buff') {
      if (sk.status) o.status[sk.status.id] = sk.status.dur;
      popup(o, sk.name, '#9fd3ff');
      Bus.emit('buff', { unit: u, target: o, status: sk.status && sk.status.id });
    } else {
      const hits = Math.max(1, ...(sk.fx || []).map((f) => (EFFECTS[f] && EFFECTS[f].hits ? EFFECTS[f].hits({ u, sk }) : 1)));
      for (let n = 0; n < hits && o.alive && u.alive; n++) {
        const c = calc(u, sk, o);
        if (Math.random() * 100 < c.hit) {
          const dmg = c.min + Math.floor(Math.random() * (c.max - c.min + 1));
          dealDamage(u, o, dmg, { rel: c.rd, skill: sk });
          if (o.alive && sk.status) applyStatus(u, o, sk.status);
          for (const f of sk.fx || []) if (EFFECTS[f] && EFFECTS[f].onHit) await EFFECTS[f].onHit({ u, sk, target: o, damage: dmg, rel: c.rd });
        } else {
          popup(o, 'MISS', '#aaaaaa');
          Bus.emit('miss', { unit: u, target: o, skill: sk });
          log(`　${o.name}はかわした`);
        }
        if (hits > 1) await sleep(250);
      }
    }
  }
  await sleep(650);
}

// ダメージを与える（効果の処理からも使う）。眠りはダメージで覚める
function dealDamage(u, o, dmg, { rel = 'front', skill = null, silent = false } = {}) {
  o.hp = Math.max(0, o.hp - dmg);
  popup(o, `${dmg}`, rel === 'back' ? '#ffb347' : '#ffffff');
  if (!silent) log(`　${o.name}に${dmg}ダメージ${rel === 'back' ? '（背面）' : ''}`);
  Bus.emit('hit', { unit: u, target: o, damage: dmg, rel, skill });
  if (o.status.sleep && o.hp > 0) { delete o.status.sleep; log(`　${o.name}は目を覚ました`); }
  if (o.hp <= 0) {
    o.alive = false;
    log(`　<b>${o.name}は倒れた</b>`);
    Bus.emit('ko', { unit: o, by: u });
    cancelTelegraphs(o);
  }
}

// ---------- 予告型の技（A10） ----------
function cancelTelegraphs(caster) {
  for (const t of S.telegraphs.filter((t) => t.caster === caster)) Bus.emit('telegraphCancel', t);
  S.telegraphs = S.telegraphs.filter((t) => t.caster !== caster);
}
// 使い手の手番の開始で数を減らし、0で発動する
async function fireTelegraphs(u) {
  for (const t of S.telegraphs.filter((t) => t.caster === u)) {
    if (--t.turns > 0) { Bus.emit('telegraphTick', t); continue; }
    S.telegraphs = S.telegraphs.filter((x) => x !== t);
    Bus.emit('telegraphFire', t);
    await useSkill(u, t.skill, t.tx, t.ty, { resolve: true, tiles: t.tiles });
    if (!u.alive) return;
  }
}

// ---------- 戦場に出るユニット（召喚・増援。A10） ----------
// def: { type?, cls, lv, name?, elem?, equip?, bonus?, st?（能力を直接指定）, skills?, machine? }
// opts.owner: 呼んだユニット（召喚）。opts.turns: その手番数で消える。opts.team: 省略で owner の陣営、なければ敵
// 召喚されたユニット（owner あり）は勝敗の判定に数えない。味方の召喚ユニットは自動で動く
function freeTileNear(x, y) {
  const ok = (t) => t && !TERRAIN[t.t].block && !unitAt(t.x, t.y);
  if (ok(tile(x, y))) return tile(x, y);
  return S.tiles.filter(ok).sort((a, b) => (Math.abs(a.x - x) + Math.abs(a.y - y)) - (Math.abs(b.x - x) + Math.abs(b.y - y)))[0] || null;
}
function spawnUnit(def, x, y, opts = {}) {
  const t = freeTileNear(x, y);
  if (!t) return null;
  const owner = opts.owner || null;
  const team = opts.team || (owner ? owner.team : 'enemy');
  const base = { ...def, x: t.x, y: t.y, dir: opts.dir ?? (owner ? owner.dir : 1) };
  const u = def.st
    ? makeUnit({ name: def.name, cls: def.cls, lv: def.lv || 1, team, x: t.x, y: t.y, dir: base.dir, elem: def.elem || 'none',
      equip: def.equip || {}, st: { hit: 0, heal: 0, ...def.st }, skills: def.skills || ['attack'], wt: 0 })
    : makeEnemyUnit(base, S.units.length);
  u.id = S.units.length;
  u.team = team;
  u.wt = opts.wt ?? 60;
  u.machine = !!def.machine;
  if (def.skills) u.skills = def.skills.filter((id) => skillReady(SKILLS[id]));
  if (def.tag) u.tag = def.tag;
  if (owner) { u.summon = { owner, turns: opts.turns ?? null }; u.auto = true; }
  if (opts.guest) { u.guest = true; u.auto = true; } // 加勢：自動で戦い、勝敗に数えない
  S.units.push(u);
  log(`${u.name}が現れた`);
  Bus.emit('spawn', { unit: u, owner, summon: !!owner });
  return u;
}
function despawn(u, why = '消えた') {
  if (!u.alive) return;
  u.alive = false; u.gone = true;
  log(`${u.name}は${why}`);
  Bus.emit('despawn', { unit: u });
}
// 勝敗の判定に数えるユニット
function counts(u) { return u.alive && !u.summon && !u.guest; }

function tween(ms, fn) {
  return new Promise((res) => {
    const t0 = performance.now();
    const dur = ms / Speed.battle;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      fn(p);
      if (p < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });
}
async function moveUnit(u, tx, ty, mm = moveRange(u)) {
  const path = pathTo(mm, tx, ty);
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i], b = path[i + 1];
    u.dir = dirToward(a.x, a.y, b.x, b.y);
    const jump = a.h !== b.h;
    Bus.emit('step', { unit: u, from: a, to: b, jump });
    await tween(jump ? 200 : 120, (p) => {
      u.anim = { x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p,
        h: a.h + (b.h - a.h) * p + (jump ? Math.sin(p * Math.PI) * 0.8 : 0) };
    });
    u.x = b.x; u.y = b.y;
    if (EFFECTS.gear && EFFECTS.gear.cross && EFFECTS.gear.cross(u)) break;
    if (!u.alive) break;
  }
  u.anim = null;
  if (u.alive) Gimmick.onMoved(u);
}

// ---------- 手番の流れ（WT制） ----------
function ticksUntil(u, wt = u.wt) { return Math.max(0, Math.ceil(wt / u.st.spd)); }

function simulateOrder(n, projWt) {
  const arr = S.units.filter((u) => u.alive).map((u) => ({ u, wt: u === S.current ? projWt : u.wt }));
  const out = [];
  if (S.current) out.push({ u: S.current, now: true });
  for (let i = out.length; i < n; i++) {
    let best = null, bt = Infinity;
    for (const e of arr) {
      const t = ticksUntil(e.u, e.wt);
      if (t < bt || (t === bt && e.u.st.spd > best.u.st.spd)) { bt = t; best = e; }
    }
    for (const e of arr) e.wt -= e.u.st.spd * bt;
    out.push({ u: best.u, pred: best.u === S.current });
    best.wt += 130;
  }
  return out;
}

// 勝敗の判定は js/battle/events.js の judge()（勝利条件4種と敗北条件）
function checkEnd() {
  if (S.over) return true;
  const r = judge();
  if (r === null) return false;
  S.over = true;
  S.mode = 'over';
  const ov = document.getElementById('overlay');
  if (ov) {
    ov.querySelector('.msg').textContent = r ? '勝利！' : '敗北……';
    ov.querySelector('.msg').style.color = r ? '#ffd35a' : '#ff8a7a';
    ov.style.display = 'flex';
  }
  Bus.emit('battleEnd', { win: r });
  Battle.finish(r);
  renderUI();
  return true;
}

async function nextTurn() {
  if (checkEnd()) return;
  const alive = S.units.filter((u) => u.alive);
  let best = null, bt = Infinity;
  for (const u of alive) {
    const t = ticksUntil(u);
    if (t < bt || (t === bt && u.st.spd > best.st.spd)) { bt = t; best = u; }
  }
  for (const u of alive) u.wt -= u.st.spd * bt;
  const u = best;
  // ラウンド：生きている全員が1回ずつ動いたら1つ進む（「○ターン守り切る」の数え方）
  if (S.actedSet.has(u)) { S.round++; S.actedSet.clear(); Bus.emit('round', { round: S.round }); Gimmick.onRound(); }
  S.actedSet.add(u);
  S.current = u; S.moved = false; S.acted = false; S.actWt = null; S.predWt = null;
  S.origin = { x: u.x, y: u.y, dir: u.dir };
  S.range = null; S.moveMap = null; S.skill = null; S.threat = null;
  Gimmick.onTurnStart(u);
  if (u.status.poison) {
    const d = Math.min(u.hp - 1, Math.max(1, Math.floor(u.st.hp * 0.1)));
    if (d > 0) { u.hp -= d; popup(u, `${d}`, '#b46cff'); log(`${u.name}は毒で${d}ダメージ`); }
    Bus.emit('statusTick', { unit: u, status: 'poison', damage: d });
  }
  const asleep = !!u.status.sleep;
  for (const k of Object.keys(u.status)) { if (--u.status[k] <= 0) delete u.status[k]; }
  u.mp = Math.min(u.st.mp, u.mp + 3);
  Bus.emit('turnStart', { unit: u });
  await runBattleEvents();
  if (S.over || checkEnd()) return;
  if (S.telegraphs.length) {
    S.busy = true;
    await fireTelegraphs(u);
    S.busy = false;
    if (checkEnd()) return;
    if (!u.alive) { S.current = null; nextTurn(); return; }
  }
  if (asleep) {
    log(`${u.name}は眠っている`);
    renderUI();
    await sleep(400);
    endTurn();
    return;
  }
  if (u.team === 'player' && !u.auto) {
    S.mode = 'menu';
    renderUI();
  } else {
    S.mode = 'enemy';
    renderUI();
    S.busy = true;
    await enemyTurn(u);
    S.busy = false;
    endTurn();
  }
}

function endTurn() {
  const u = S.current;
  u.wt = 100 + (S.moved ? 20 : 0) + (S.acted ? S.actWt : -20);
  if (EFFECTS.gear && EFFECTS.gear.endTurn && u.alive) EFFECTS.gear.endTurn(u);
  if (u.summon && u.summon.turns !== null && --u.summon.turns <= 0) despawn(u, '光になって消えた');
  Gimmick.onTurnEnd(u);
  S.current = null;
  S.facePreview = null;
  nextTurn();
}
