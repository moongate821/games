/* 3段目4回目の持つ物の働き。表は tools/品7_四体の主の回.txt。foes3.js の後に読み、RULES.X を包む */
(function (root) {
'use strict';
const R = root.RULES, { DT, at, solid, drop, has, clamp, wet, shot, live, later, groundY } = R, IT = R.IT, X = R.X, S = R.SPELL, FO = R.FO, old = Object.assign({}, X);
const ev = (w, n, o) => w.ev.push([n, o]), mid = f => f.y - f.h / 2, near = (w, x, y, r) => live(w).filter(f => Math.hypot(f.x - x, mid(f) - y) < r + Math.max(f.w, f.h) / 2.6).sort((a, b) => Math.hypot(a.x - x, mid(a) - y) - Math.hypot(b.x - x, mid(b) - y)), side = (w, f, d) => { if (!f.dead) R.hitFoe(w, f, d, w.p.x, 'trap'); }, heal = (w, n) => { const p = w.p; if (!p.dead) p.hp = Math.min(p.max, p.hp + n); }, FOOD = id => (R.D.recipes.some(r => r.need[id] && IT[r.out].kind === 'food'));
/* まわりの明るさ：0 まっ暗 〜 1 明るい */
const bright = (w, x, y) => { const top = w.top[clamp(x | 0, 0, w.W - 1)], out = y < top + 6 && R.phase(w) !== 'night'; return out ? 1 : R.lights(w, Math.floor(x), Math.floor(y), 6) ? .8 : 0; };
Object.assign(X, {
  wear(w, f) { old.wear(w, f); if (f.a_bearfur || f.snowblood) f.warm = 1; },
  power(w, f, by, o, x) {
    let k = old.power(w, f, by, o, x); const p = w.p; if (by === 'dot') return k; if (f.inkT > w.t) k *= 1.3; if (w.zones.some(z => z.k === 'sentry' && z.post === 'spot' && Math.hypot(z.x - f.x, z.y - f.y) < 8)) k *= 1.4; if (by === 'k' || by === 'trap') return k;
    if (p.fx.a_bearfur && p.rageT > w.t) k *= 1 + .1 * p.rage; if (p.fx.h_back && x != null && !f.boss && Math.sign(x - f.x) !== f.face) k *= 1.5; if (o.wetten && (f.wet || p.wet || wet(w, f.x, mid(f)))) k *= o.wetten; if (o.eclipse) k *= 2 - bright(w, p.x, p.y - 1); return k;
  },
  hit(w, f, d, by, o) {
    old.hit(w, f, d, by, o); if (['dot', 'k', 'trap', 'zap'].includes(by)) return; const p = w.p, melee = by === 'melee' || by === 'hammer';
    if (o.kinhit) for (const e of live(w)) if (e !== f && e.id === f.id && Math.hypot(e.x - f.x, e.y - f.y) < 18) { ev(w, 'sip', { x: f.x, y: mid(f), x2: e.x, y2: mid(e) }); side(w, e, d * o.kinhit); }
    if (o.reel && !f.boss && FO[f.id].speed) { f.vx = Math.sign(p.x - f.x) * 15; f.vy = -4; f.hurtAt = w.t; } if (o.inked || melee && p.fx.inkhand) f.inkT = w.t + 8; if (o.soulburst) f.soulT = w.t + .1, f.soulD = o.soulburst;
    if (by === 'spell' && p.fx.c_mothl && !w.dusting) { w.dusting = 1; ev(w, 'puff', { x: f.x, y: mid(f) }); for (const e of near(w, f.x, mid(f), 3.5)) if (e !== f) side(w, e, d * .5); w.dusting = 0; }
    if (melee && p.fx.a_tick && (p.tickN = (p.tickN || 0) + 1) >= 8) { p.tickN = 0; w.frozen = Math.max(w.frozen || 0, w.t + 1); ev(w, 'time_slow', { x: p.x, y: p.y - 1 }); }
  },
  killed(w, f) { old.killed(w, f); const p = w.p; if (f.soulT >= w.t) for (const e of near(w, f.x, mid(f), 9).filter(q => q !== f).slice(0, 3)) { ev(w, 'sip', { x: f.x, y: mid(f), x2: e.x, y2: mid(e) }); later(w, .3, () => side(w, e, f.soulD)); } if (p.fx.c_pouch && !f.kid && !f.shade) for (const q of FO[f.id].drop) if (FOOD(q[0]) && w.r() < q[3]) drop(w, f.x, mid(f), q[0], q[1]); },
  guard(w, d, fromX, o) {
    const p = w.p, g = p.guardAt; let r = old.guard(w, d, fromX, o); if (o.dot) return r; if (p.guardAt !== g && p.fx.s_prism) for (const s of [-.25, 0, .25]) shot(w, 'arrow_light', p.x + p.face * .8, p.y - 1.1, (p.face > 0 ? 0 : Math.PI) + s, 22, 20, { life: 1, light: 1, by: 'trap' });
    if (r > 0 && p.fx.h_snow && p.snowG > 0) { const q = Math.min(p.snowG, r); p.snowG -= q; r -= q; ev(w, 'break', { x: p.x, y: p.y - 1.6, id: 'snow' }); if (r <= 0) { p.safe = Math.max(p.safe, w.t + .6); p.snowT = w.t + 8; return 0; } }
    if (r > 0 && p.fx.a_harvest && p.hp - r < p.max * .3 && w.t > (p.harT || 0)) { p.harT = w.t + 90; w.zones.push({ k: 'doll', x: p.x, y: groundY(w, p.x, p.y - .5), r: 1, t: w.t + 5 }); ev(w, 'smoke', { x: p.x, y: p.y - 1, r: 1.4 }); heal(w, p.max * .3); p.safe = Math.max(p.safe, w.t + 1.6); return 0; } return r;
  },
  hurt(w) { old.hurt(w); const p = w.p; p.snowT = w.t + 8; if (p.fx.a_bearfur) { p.rage = Math.min(5, (p.rageT > w.t ? p.rage : 0) + 1); p.rageT = w.t + 8; } },
  speed(w, f, on) { return old.speed(w, f, on) * (f.l_march ? 1 + .6 * Math.min(1, (w.p.march || 0) / 4) : 1); },
  move(w, i, f) { old.move(w, i, f); const p = w.p; if (f.a_moonfall && !p.ground && !p.wet && !p.climb && !p.plunge) { if (p.vy > 6 && !(i.my > .5)) { p.vy = 6; p.fall = 0; } p.mana = Math.min(p.mmax, p.mana + 14 * DT); } if (f.l_march) { const s = Math.abs(i.mx) > .3 ? Math.sign(i.mx) : 0; if (s && s === p.marS && !p.hitWall) p.march = Math.min(4, (p.march || 0) + DT); else p.march = 0; p.marS = s; } },
  step(w, i) {
    const p0 = w.p, h0 = p0.hp, ate = p0.eat; old.step(w, i); const p = w.p, f = p.fx, y = p.y - 1; if (p.dead) { p.march = 0; return; } if (f.h_snow) { if (p.snowG == null) p.snowG = 40; if (p.snowG < 40 && w.t > (p.snowT || 0)) p.snowG = 40; }
    if (f.c_give) { if (p.eatWas != null && p.eat > p.eatWas) { const n = p.hp - (p.hpWas || h0); if (n > 0) p.mana = Math.min(p.mmax, p.mana + n); } p.eatWas = p.eat; p.hpWas = p.hp; } else p.eatWas = null; void ate;
    if (f.c_crow && w.t > (p.crowT || 0)) { const e = near(w, p.x, y, 10)[0]; if (e) { p.crowT = w.t + 3; ev(w, 'wind_crow', { x: p.x, y: y - 1.4, x2: e.x, y2: mid(e) }); later(w, .3, () => side(w, e, 22)); } }
    if (f.c_paw) for (const e of near(w, p.x, y, 9)) if (!e.boss && e.hp < e.max * .5) e.flee = w.t + .4; if (f.c_core && p.still > .4) { if (w.t > (p.coreT || 0)) { p.coreT = w.t + .4; for (const e of near(w, p.x, y, 2.6)) side(w, e, 13); } }
    if (f.snowblood && R.biome(w, p.x) === 'snow' && p.y < w.top[clamp(p.x | 0, 0, w.W - 1)] + 8) heal(w, 3 * DT); if (f.prismic) for (const s of w.shots) if (s.foe && s.pj == null && Math.hypot(s.x - p.x, s.y - y) < 2) { s.pj = 1; if (w.r() < .5) { s.t0 = -99; s.foe = 0; s.wait = 1; ev(w, 'fake', { x: s.x, y: s.y }); } }
    if (f.busy && p.swing === w.t && p.cd > w.t) p.cd = w.t + (p.cd - w.t) * .8;
  },
  zoneStep(w, z) {
    if (z.k === 'sentry' && z.post === 'spot') return true; if (z.k === 'pillar') { if (w.t > (z.at || 0)) { z.at = w.t + .3; for (const f of live(w)) if (Math.abs(f.x - z.x) < z.r + f.w / 2 && Math.abs(mid(f) - z.y) < 9) R.hitFoe(w, f, z.d, z.x, 'spell'); } return true; }
    if (z.k === 'doll' && z.pop && w.t > z.t - .05) { ev(w, 'blast', { x: z.x, y: z.y - 1, r: 2 }); for (const f of near(w, z.x, z.y - 1, 2.6)) side(w, f, z.pop); return false; } return old.zoneStep(w, z);
  },
  fly(w, s, age) { if (s.pz != null && s.bounce < s.pz) { s.pz = s.bounce; const f = near(w, s.x, s.y, 14).filter(e => R.lineFree(w, s.x, s.y, e.x, mid(e)))[0]; if (f) { const v = Math.max(20, Math.hypot(s.vx, s.vy)), a = Math.atan2(mid(f) - s.y, f.x - s.x); s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; s.g = 0; ev(w, 'zap_ring', { x: s.x, y: s.y }); } } return old.fly(w, s, age); },
  land(w, s) { old.land(w, s); if (!s.rime) return; const X0 = Math.floor(s.x - s.vx * DT * 1.5), d = Math.sign(s.vx) || 1; for (let k = 0; k < 3; k++) { const a = X0 + (k - 1) * d, g = Math.floor(groundY(w, a + .5, s.y - 1)); ev(w, 'spike', { x: a + .5, y: g }); for (const f of near(w, a + .5, g - 1, 1)) { side(w, f, s.dmg * .6); f.chill = w.t + 3; } for (let j = 1; j < 3; j++) R.temp1(w, a, g - j, 'ice', 6); } },
  bow(w, it, id, am, c, v, d, o) { const A = IT[am] || {}; for (const q of ['rime', 'inked']) if (A[q]) o[q] = A[q]; if (it.ricochet) { o.bounce = it.ricochet; o.pz = it.ricochet; } return old.bow(w, it, id, am, c, v, d, o); },
  after(w, it, a, n) { old.after(w, it, a, n); const p = w.p; if (it.round) { ev(w, 'whirl', { x: p.x, y: p.y - 1 }); for (const f of near(w, p.x, p.y - 1, it.reach)) if (Math.sign(f.x - p.x) === -Math.sign(Math.cos(a) || 1)) R.hitFoe(w, f, it.dmg, p.x, 'hammer', it); } }
});
Object.assign(S, {
  pillar: (w, c) => { const D = Math.min(13, Math.hypot(c.ax - w.p.x, c.ay - w.p.y + 1)), a = Math.atan2(c.ay - w.p.y + 1, c.ax - w.p.x); w.zones.push({ k: 'pillar', x: w.p.x + Math.cos(a) * D, y: w.p.y - 1 + Math.sin(a) * D, r: 1.2, t: w.t + 1.6, d: c.d * .45 }); },
  dolls: (w, c) => { for (const d of [-3, 0, 3]) { const x = c.ax + d, y = groundY(w, x, w.p.y - 3); w.zones.push({ k: 'doll', x, y, r: 1, t: w.t + 4, pop: c.d }); } },
  cogs: (w, c) => { for (let k = 0; k < 8; k++) shot(w, 'gear', w.p.x, w.p.y - 1, k * Math.PI / 4, 13, c.d, { life: .9, by: 'spell', pierce: 3, ghost: 1 }); }
});
})(window);
