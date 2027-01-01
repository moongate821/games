/* 3段目2回目の品の働き。表は tools/品4_敵と主の回.txt。arms2.js・foes2.js の後に読み、RULES.X を包む */
(function (root) {
'use strict';
const R = root.RULES, { DT, at, solid, inside, drop, give, take, has, breakCell, clamp, wet, shot, live, later, groundY } = R, IT = R.IT, X = R.X, S = R.SPELL, FO = R.FO, old = Object.assign({}, X);
const ev = (w, n, o) => w.ev.push([n, o]), mid = f => f.y - f.h / 2, near = (w, x, y, r) => live(w).filter(f => Math.hypot(f.x - x, mid(f) - y) < r + Math.max(f.w, f.h) / 2.6).sort((a, b) => Math.hypot(a.x - x, mid(a) - y) - Math.hypot(b.x - x, mid(b) - y)), side = (w, f, d, o) => { if (!f.dead) R.hitFoe(w, f, d, w.p.x, 'trap', o); }, stun = (w, f, s) => { f.stop = Math.max(f.stop || 0, w.t + (f.boss ? s * .2 : s)); };
const held = w => { const id = w.p.hot[w.p.sel]; return id && has(w, id) ? IT[id] : {}; }, wallBy = (w, f) => [-1, 1].some(s => solid(w, Math.floor(f.x + s * (f.w / 2 + .6)), Math.floor(mid(f)))), solidOf = (w, x, y) => solid(w, Math.floor(x), Math.floor(y));
Object.assign(X, {
  power(w, f, by, o, x) { let k = old.power(w, f, by, o, x); const p = w.p; if (by === 'dot' || by === 'k' || by === 'trap') return k; if (p.copyT > w.t && held(w).copyd) k *= 1 + Math.min(1.2, p.copy / 30); if (o.crash && wallBy(w, f)) k *= o.crash; if (o.cull && f.hp < f.max / 2) k *= o.cull; if (o.farther) k *= 1 + Math.min(2, Math.hypot(f.x - o.x0, mid(f) - o.y0) / 14); if (p.settled) { k *= p.settled; p.settled = 0; ev(w, 'charged', { x: f.x, y: mid(f) }); } if (p.fx.c_cloak && p.veiled) { k *= 3; } if (by === 'spell' && p.wickN > w.t) k *= 2; return k; },
  hit(w, f, d, by, o) {
    old.hit(w, f, d, by, o); if (by === 'dot' || by === 'k' || by === 'trap' || by === 'zap') return; const p = w.p; p.fought = w.t; p.veiled = 0;
    if (o.copyd) { p.copy = FO[f.id].dmg; p.copyT = w.t + 8; } if (o.crash && wallBy(w, f)) stun(w, f, 1.6); if (o.skid && !f.boss) f.skid = { t: w.t + .9, v: (f.x < p.x ? -1 : 1) * 17, hit: [f.n] }; if (o.numb) { f.numb = (f.numb || 0) + 1; if (f.numb >= o.numb) { f.numb = 0; stun(w, f, 3); ev(w, 'zap_ring', { x: f.x, y: mid(f), r: 1.4 }); } } if (o.weaken) weaken(w, f, o.weaken); if (o.yank && !f.boss) { f.vx = Math.sign(p.x - f.x) * 17; f.vy = -7; }
    if (o.vx != null && IT[o.item0] && IT[o.item0].rehop && !o.turn && o.vx != null) { const e = live(w).filter(q => q !== f && !o.hit.includes(q.n) && Math.hypot(q.x - f.x, mid(q) - mid(f)) < 9).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0]; if (e) { const a = Math.atan2(mid(e) - o.y, e.x - o.x), v = Math.hypot(o.vx, o.vy); o.vx = Math.cos(a) * v; o.vy = Math.sin(a) * v; o.back += .35; } }
  },
  killed(w, f) { old.killed(w, f); if (w.p.fx.c_serpent && !f.kid) spout(w, f.x, f.y - .4, f.x < w.p.x ? Math.PI : 0, 24); },
  guard(w, d, fromX, o) {
    const p = w.p, fx = p.fx; if (!o.dot) { if (p.coilT > w.t) return 0; if (fx.a_root && p.still > .5) { d *= .5; ev(w, 'arm', { x: p.x, y: p.y }); } } const g = p.guardAt, r = old.guard(w, d, fromX, o); if (fx.s_bash && p.guardAt !== g) for (const f of near(w, p.x + p.face, p.y - 1, 2.6)) if (!f.boss) { f.vx = Math.sign(f.x - p.x || 1) * 24; f.vy = -9; f.stop = 0; side(w, f, 14); f.vx = Math.sign(f.x - p.x || 1) * 24; f.skid = { t: w.t + .5, v: f.vx, hit: [f.n] }; }
    if (r > 0 && !o.dot && fx.egg) { delete p.buff.egg; fx.egg = 0; p.safe = w.t + .8; ev(w, 'shell', { x: p.x, y: p.y - 1 }); return 0; } return r;
  },
  hurt(w) { old.hurt(w); const p = w.p; p.fought = w.t; p.veiled = 0; if (p.fx.c_gust) { for (const s of [0, Math.PI]) ev(w, 'gust', { x: p.x, y: p.y - 1, a: s }); for (const f of near(w, p.x, p.y - 1, 5)) if (!f.boss) { side(w, f, 4); f.vx = Math.sign(f.x - p.x || 1) * 19; f.vy = -10; f.skid = { t: w.t + .35, v: f.vx, hit: null }; } } if (p.fx.c_cold && p.hp < p.max * .3 && w.t > (p.coldT || 0)) { p.coldT = w.t + 60; ev(w, 'spike', { x: p.x, y: p.y }); for (const f of near(w, p.x, p.y - 1, 7)) { stun(w, f, 4); f.chill = w.t + 8; } } },
  wear(w, f) { old.wear(w, f); if (f.firm) f.a_steady = 1; if (f.l_rebound) f.nofall = 1; },
  sight(w) { return old.sight(w) * (w.p.veiled ? .15 : 1); },
  landed(w, f) { old.landed(w, f); const p = w.p; if (f.l_rebound && p.fall > 13) { p.reb = Math.min(24, p.fall * .82); p.fall = 0; ev(w, 'bounce', { x: p.x, y: p.y }); } },
  move(w, i, f) {
    old.move(w, i, f); const p = w.p; if (p.reb) { if (i.my < .5) { p.vy = -p.reb; p.boost = w.t + .5; } p.reb = 0; }
    if (f.h_hang && i.jump && !p.wet && (p.vy < 0 || p.hang) && solidOf(w, p.x, p.y - p.h - .25) && !p.ground) { p.vy = 0; p.fall = 0; p.hang = 1; } else p.hang = 0;
    if (f.c_wing) { if (p.ground || p.wet || p.climb) p.wingN = 2.5; else if (i.jump && p.wingN > 0 && p.vy > -7) { p.wingN -= DT; p.vy = Math.max(-7.5, p.vy - 95 * DT); p.boost = w.t + .1; p.fall = 0; if (w.t > (p.wingT || 0)) { p.wingT = w.t + .3; ev(w, 'jump2', { x: p.x, y: p.y }); } } }
    if (f.c_jet && p.wet && i.jump && !p.jetJ && w.t > (p.jetT || 0)) { p.jetT = w.t + .7; p.vx = Math.cos(p.aim) * 19; p.vy = Math.sin(p.aim) * 15; p.dashT = w.t + .25; p.push = { vx: p.vx, t: w.t + .22 }; ev(w, 'jet', { x: p.x, y: p.y }); } p.jetJ = !!i.jump; if (f.c_float && p.wet && !i.jump && i.my < .3 && !(p.jetT - .45 > w.t)) { p.vy = 0; if (Math.abs(i.mx) < .1) p.vx *= .8; }
    if (f.a_coil) { if (i.my > .5 && p.ground && !(p.coilN > w.t)) { p.coilT = w.t + 2; p.coilN = w.t + 7; ev(w, 'chip', { x: p.x, y: p.y, id: 'sand' }); } if (p.coilT > w.t && !(i.my > .5)) p.coilT = 0; }
  },
  step(w, i) {
    old.step(w, i); const p = w.p, f = p.fx, x = p.x, y = p.y - 1, tk = (k, s) => { if (w.t < (p[k] || 0)) return false; p[k] = w.t + s; return true; }; if (p.dead) return;
    if (p.coilT > w.t) p.safe = Math.max(p.safe, w.t + .05); if (f.a_moth && R.lights(w, x, y, 6)) { p.hp = Math.min(p.max, p.hp + 5 * DT); p.mana = Math.min(p.mmax, p.mana + 14 * DT); }
    if (f.a_storm && !p.ground && !p.wet && tk('astT', .7)) for (const e of near(w, x, y, 7).slice(0, 2)) { ev(w, 'zap', { x: e.x, y: mid(e) - 8, x2: e.x, y2: mid(e) }); side(w, e, 24); }
    if (f.h_gaze) for (const e of live(w)) if (Math.sign(e.x - x) === p.face && Math.abs(e.x - x) < 9 && Math.abs(mid(e) - y) < 4) e.chill = Math.max(e.chill || 0, w.t + .3);
    if (f.h_wick) { if (p.still > 2) p.wick = 1; } else p.wick = 0; if (f.l_mudstep && p.ground && Math.abs(p.vx) > 5 && tk('mudT', .3)) { w.zones.push({ k: 'mudtrack', x, y: p.y, r: .9, t: w.t + 4 }); }
    if (f.c_foam && w.t > (p.foamT || 0)) for (const s of w.shots) if (s.foe && Math.hypot(s.x - x, s.y - y) < 2) { p.foamT = w.t + 5; s.t0 = -99; s.foe = 0; s.wait = 1; ev(w, 'splash_soft', { x: s.x, y: s.y }); ev(w, 'foam', { x: s.x, y: s.y }); break; }
    if (f.c_cloak) { if (w.t - (p.fought || 0) > 3 && !p.veiled) { p.veiled = 1; ev(w, 'gust', { x, y, a: 0 }); } } else p.veiled = 0; if (f.c_sap && p.still > .8 && tk('sapT', .6)) { let n = 0; for (const e of near(w, x, y, 7).slice(0, 4)) { side(w, e, 6); n += 2.5; ev(w, 'sip', { x: e.x, y: mid(e), x2: x, y2: y }); } p.hp = Math.min(p.max, p.hp + n); }
    if (f.c_trail && p.ground && Math.abs(p.vx) > 1 && tk('trT', .5)) { const l = w.zones.filter(z => z.trail); if (l.length > 24) w.zones.splice(w.zones.indexOf(l[0]), 1); w.zones.push({ k: 'glow', trail: 1, x, y: p.y - .3, r: 7, t: w.t + 30 }); }
    if (f.c_mouse) { const n = w.stat.mined; if (p.mouseN != null) for (let k = Math.min(9, n - p.mouseN); k > 0; k--) if (w.r() < .06) { drop(w, x, y, 'gear', 1); ev(w, 'chip', { x, y, id: 'copper_plate' }); } p.mouseN = n; } else p.mouseN = null;
    if (p.still > 1 && held(w).settle) p.settled = held(w).settle; else if (!held(w).settle) p.settled = 0;
    for (const e of w.foes) {
      if (e.dead) continue; if (e.weakT && w.t > e.weakT) { e.k1 = e.k0; e.weakT = 0; } if (e.skid) { if (w.t > e.skid.t) e.skid = null; else { e.vx = e.skid.v; e.hurtAt = w.t; if (e.skid.hit) for (const q of live(w)) if (!e.skid.hit.includes(q.n) && Math.abs(q.x - e.x) < (q.w + e.w) / 2 + .2 && Math.abs(mid(q) - mid(e)) < 1.5) { e.skid.hit.push(q.n); side(w, q, 36); side(w, e, 18); ev(w, 'pound', { x: q.x, y: q.y }); } } }
      if (e.pup) { if (w.t > e.pup) { e.pup = 0; e.mild = 0; } else { e.mild = 1; const q = foeOf(w, e); if (q && Math.hypot(q.x - e.x, mid(q) - mid(e)) < (q.w + e.w) / 2 + 1 && w.t > (e.pupT || 0)) { e.pupT = w.t + .6; R.hitFoe(w, q, FO[e.id].dmg * 1.4 + 6, e.x, 'trap'); ev(w, 'foe_swing', { x: q.x, y: mid(q), face: e.face }); } } }
    }
    for (const m of w.pals) if (m.fetch) for (const d of w.drops) { const D = Math.hypot(d.x - p.x, d.y - p.y); if (D > 1.5 && D < 22) { const a = Math.atan2(p.y - 1 - d.y, p.x - d.x); d.x += Math.cos(a) * 11 * DT; d.y += Math.sin(a) * 11 * DT; d.vx = d.vy = 0; m.x += (d.x - m.x) * .1; m.y += (d.y - .5 - m.y) * .1; break; } }
  },
  zoneStep(w, z) { if (z.k === 'mudtrack') { for (const f of live(w)) if (Math.abs(f.x - z.x) < z.r + f.w / 2 && Math.abs(f.y - z.y) < 1.2) f.chill = Math.max(f.chill || 0, w.t + 1.2); return true; } return old.zoneStep(w, z); },
  fly(w, s, age) {
    if (s.slide) { if (age > s.slide) s.t0 = -99; if (!s.dir) s.dir = Math.sign(s.vx) || 1; const r = .3; if (solidOf(w, s.x + s.dir * (r + .15), s.y - .1)) { s.dir *= -1; s.hit = []; ev(w, 'block', { x: s.x, y: s.y }); } if (solidOf(w, s.x, s.y + .32) && s.vy >= 0) { s.y = Math.floor(s.y + .32) - .31; s.vy = -s.g * DT; } s.vx = s.dir * 14; if (w.t > (s.sw || 0)) { s.sw = w.t + .5; s.hit = []; } s.pierce = 99; }
    if (s.up1) for (const f of live(w)) if (!f.boss && Math.abs(f.x - s.x) < 1.2 && f.y > s.y - 6 && f.y < s.y + 1.5) { f.x += (s.x - f.x) * .3; f.vx = s.vx; if (f.y > s.y - 3.4) f.vy = -9; f.stop = Math.max(f.stop || 0, 0); f.lift = w.t + .1; } return old.fly(w, s, age);
  },
  boom(w, s) { old.boom(w, s); if (s.needles) for (let k = 0; k < s.needles; k++) shot(w, 'thorn', s.x, s.y - .3, k * 6.283 / s.needles + .3, 15, s.dmg * .6, { life: .8, by: 'trap', pierce: 1 }); if (s.weaken) for (const f of near(w, s.x, s.y, s.blast + .4)) weaken(w, f, s.weaken); },
  land(w, s) { old.land(w, s); if (s.hatch) { ev(w, 'cast_minion', { x: s.x, y: s.y - .5 }); w.pals = w.pals.filter(m => !m.fetch); w.pals.push({ x: s.x - s.vx * DT, y: s.y - 1, vx: 0, vy: 0, t: w.t + s.hatch, d: 10, at: 0, face: 1, fetch: 1 }); } },
  bow(w, it, id, am, c, v, d, o) { const A = IT[am] || {}; if (A.cull) o.cull = A.cull; if (A.yank) o.yank = 1; if (it.farther) Object.assign(o, { farther: 1, x0: c.sx, y0: c.sy, life: 3, g: 5 }); return old.bow(w, it, id, am, c, v, d, o); },
  use(w, it, id, c) { const r = old.use(w, it, id, c); if (r && it.despair && w.p.cd > w.t) w.p.cd = w.t + it.cd / 1000 * (.4 + .6 * w.p.hp / w.p.max); return r; },
  after(w, it, a, n) {
    old.after(w, it, a, n); const p = w.p, x = p.x, y = p.y - 1.1; if (it.carve) { const t = R.best(w); let m = 0; for (let d = .8; d < it.reach + .6 && m < it.carve; d += .5) for (const s of [0, -.5, .5]) { const cx = Math.floor(x + Math.cos(a) * d - Math.sin(a) * s), cy = Math.floor(y + Math.sin(a) * d + Math.cos(a) * s), q = R.B[at(w, cx, cy)]; if (inside(w, cx, cy) && q.solid && q.kind === 'solid' && q.tier <= t && !w.own[cy * w.W + cx] && m < it.carve) { breakCell(w, cx, cy); w.stat.mined++; m++; } } }
    if (it.powder && has(w, 'gunpowder')) { take(w, 'gunpowder', 1); const X0 = x + Math.cos(a) * 2, Y0 = y + Math.sin(a) * 1.4; ev(w, 'blast', { x: X0, y: Y0, r: 3 }); for (const f of near(w, X0, Y0, 3)) R.hitFoe(w, f, it.dmg * 1.2, x, 'blast'); }
  },
  cost(w, it) { const p = w.p; if (p.wick) { p.wick = 0; p.still = 0; p.wickN = w.t + 3; ev(w, 'charged', { x: p.x, y: p.y - 2 }); } return old.cost(w, it); }
});
function weaken(w, f, s) { if (!f.weakT) f.k0 = f.k1; f.k1 = (f.k0 || 1) * .5; f.weakT = w.t + s; }
const foeOf = (w, e) => live(w).filter(q => q !== e && !(q.pup > w.t) && Math.hypot(q.x - e.x, q.y - e.y) < 18).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0];
const spout = (w, x, y, a, d) => shot(w, 'spout', x, y, a, 9, d, { run: 1, life: 1.6, pierce: 99, up1: 1, by: 'spell', sea: 1 });
Object.assign(S, {
  puppet: (w, c) => { const f = near(w, c.ax, c.ay, 3).find(e => !e.boss && !(e.pup > w.t)); if (!f) return false; f.pup = w.t + 8; f.sleep = 0; f.stop = 0; ev(w, 'sip', { x: w.p.x, y: w.p.y - 1, x2: f.x, y2: mid(f) }); },
  spout: (w, c) => { const s = Math.cos(c.a) < 0 ? -1 : 1; spout(w, w.p.x + s, groundY(w, w.p.x + s, w.p.y - 1.5) - .4, s > 0 ? 0 : Math.PI, c.d); },
  sap: (w, c) => { const p = w.p, l = near(w, p.x, p.y - 1, 10); if (!l.length) return false; for (const f of l) { R.hitFoe(w, f, c.d, p.x, 'spell'); p.hp = Math.min(p.max, p.hp + 5); ev(w, 'sip', { x: f.x, y: mid(f), x2: p.x, y2: p.y - 1 }); } }
});
/* だれをねらうか：あやつられた敵は、ほかの敵。像のそばの敵は、像 */
R.aimAt = (w, f) => { if (f.pup > w.t) { const q = foeOf(w, f); return q ? { x: q.x, y: q.y } : { x: f.x + .01, y: f.y }; } if (f.boss) return null; for (const z of w.zones) if (z.k === 'sentry' && z.post === 'lure' && Math.hypot(z.x - f.x, z.y - f.y) < 14) return { x: z.x, y: z.y }; return null; };
})(window);
