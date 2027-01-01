/* 3段目3回目の置く物の働き。表は tools/品5_くらしの回の置く物.txt。works.js から R.act2・R.touch2 で呼ばれ、R.X.step と朝（R.onPhase）を包む */
(function (root) {
'use strict';
const R = root.RULES, { DT, at, solid, set, drop, give, take, has, live, inside } = R, IT = R.IT, X = R.X, old = { step: X.step, zone: X.zoneStep }, ev = (w, n, o) => w.ev.push([n, o]), mid = f => f.y - f.h / 2;
const base = (w, x, y) => R.B[at(w, x, y)], pass = (w, x, y, i, s) => { const back = i - s; R.signal(w, x, y, 0, back); };   /* 来た側へは返さない */
/* 合図を受けた時。true なら、ここで終わり */
R.act2 = (w, x, y, q, i, hold) => {
  const p = w.p, X0 = x + .5, s = w.dir[i] ? -1 : 1; if (!['bolt', 'fling', 'mend', 'lamp', 'delay', 'count', 'drop'].includes(q.act)) return false; if (hold) return true;
  if (q.act === 'bolt') { for (const f of live(w).filter(f => !f.mild && Math.hypot(f.x - X0, mid(f) - y) < 9).sort((a, b) => Math.hypot(a.x - X0, mid(a) - y) - Math.hypot(b.x - X0, mid(b) - y)).slice(0, 3)) { ev(w, 'zap', { x: X0, y: y + .3, x2: f.x, y2: mid(f) }); R.hitFoe(w, f, 32, X0, 'trap'); } }
  if (q.act === 'fling') { for (const e of [p, ...w.foes, ...w.drops]) if (Math.abs(e.x - X0) < .7 + (e.w || 0) / 2 && e.y <= y + .4 && e.y > y - 1.3) { if (e.boss) continue; e.vy = e === p ? -27 : -21; if (e === p) { p.boost = w.t + .8; p.fall = 0; } e.stop = 0; e.ground = false; if (e.y > y) e.y = y; } ev(w, 'bounce', { x: X0, y }); }
  if (q.act === 'mend') { if (w.fans['m' + i] > w.t) { ev(w, 'cant', { x: X0, y, why: 'wait' }); return true; } w.fans['m' + i] = w.t + 20; if (Math.hypot(p.x - X0, p.y - y) < 6) { p.hp = Math.min(p.max, p.hp + 30 + p.max * .15); p.poison = 0; } w.k.hp = Math.min(w.k.max, w.k.hp + 40); ev(w, 'geyser', { x: X0, y: y - .6 }); ev(w, 'heal', { x: p.x, y: p.y - 1 }); }
  if (q.act === 'lamp') { set(w, x, y, q.light ? 'signal_lamp' : 'signal_lamp_on', true); }
  if (q.act === 'delay') { ev(w, 'signal', { x: X0, y: y + .5, n: 0 }); R.later(w, 1, () => { if (at(w, x, y) === q.i) pass(w, x, y, i, s); }); }
  if (q.act === 'count') { w.stock[i] = (w.stock[i] || 0) + 1; if (w.stock[i] >= 4) { w.stock[i] = 0; R.later(w, .02, () => { if (at(w, x, y) === q.i) pass(w, x, y, i, s); }); } else ev(w, 'wrench', { x: X0, y: y + .5, v: 0 }); }
  if (q.act === 'drop' && q.solid) { set(w, x, y, 'drop_open', true); w.fans['d' + i] = w.t + 3; ev(w, 'break', { x: X0, y: y + .5, id: 'plank' }); } return true;
};
/* さわった時 */
R.touch2 = (w, x, y, b, i) => {
  const X0 = x + (b.w || 1) / 2; if (b.yield) { if (w.stock[i]) { give(w, b.yield, w.stock[i]); w.stock[i] = 0; } else ev(w, 'cant', { x: X0, y, why: 'honey' }); return true; }
  if (b.use === 'mill') { if (!has(w, 'stone') || w.p.inv.stone < 4) { ev(w, 'cant', { x: X0, y, why: 'stone' }); return true; } take(w, 'stone', 4); give(w, 'sand', 3); w.p.milled = (w.p.milled || 0) + 1; if (w.p.milled % 6 === 0) give(w, ['copper_ore', 'iron_ore', 'sulfur', 'crystal'][w.r() * 4 | 0], 1); ev(w, 'chip', { x: X0, y, id: 'stone' }); return true; } return false;
};
X.step = (w, i) => {
  old.step(w, i); const p = w.p, D = w.near && w.near.dev || [], tick = Math.floor(w.t / .25) !== Math.floor((w.t - DT) / .25);
  for (const [x, y, b] of D) {
    const n = y * w.W + x; if (w.fg[n] !== b.i) continue; const X0 = x + .5;
    if (b.sig === 'foe' && tick) { const on = live(w).some(f => !f.sleep && !f.mild && Math.hypot(f.x - X0, f.y - y) < 9); if (on && !w.stock[n]) { w.stock[n] = 1; R.signal(w, x, y); } else if (!on) delete w.stock[n]; else R.signal(w, x, y, 1); }
    if (b.id === 'drop_open' && tick && !(w.fans['d' + n] > w.t) && ![p, w.k, ...w.foes].some(e => Math.abs(e.x - X0) < .5 + (e.w || .8) / 2 && e.y > y && e.y - (e.h || 1) < y + 1)) set(w, x, y, 'drop_floor', true);
    if (b.suck) for (const d of w.drops) { const dx = X0 - d.x, dy = y + .4 - d.y, l = Math.hypot(dx, dy); if (l < b.suck && w.t - d.t > .5 && Math.hypot(p.x - d.x, p.y - 1 - d.y) > 2.4) { d.x += dx / l * 9 * DT; d.y += dy / l * 9 * DT; d.vx = d.vy = 0; if (l < .8 && w.chests[n]) { w.chests[n][d.id] = (w.chests[n][d.id] || 0) + d.n; d.t = -1e9; d.n = 0; ev(w, 'place', { x: X0, y, id: d.id }); } } }
    if (b.bubbler && R.wet(w, X0, y - .5)) { let t = y - 1; while (t > y - 16 && R.wet(w, X0, t - .5)) t--; if (Math.abs(p.x - X0) < 1 && p.y > t + .5 && p.y < y + 1) { p.vy = Math.max(-9, p.vy - 60 * DT); p.air = 12; } if (tick && w.r() < .3) ev(w, 'foam', { x: X0 + (w.r() - .5) * .6, y: y - w.r() * 2 }); }
  }
  w.drops = w.drops.some(d => !d.n) ? w.drops.filter(d => d.n) : w.drops;
  for (const f of w.foes) if (!f.dead && !f.boss && f.ground && f.on === 'sticky_floor') { f.vx *= .72; f.chill = Math.max(f.chill || 0, w.t + .2); if (f.vy < 0) f.vy = 0; }
};
/* 朝：たまる・かわる・かかる */
const FOOD = ['berry', 'herb', 'mushroom', 'lotus', 'cactus', 'fern', 'reed', 'cotton', 'fiber', 'moss', 'straw', 'kelp', 'snow_berry', 'acorn'];
const phase0 = R.onPhase; R.onPhase = (w, now) => {
  phase0(w, now); if (now !== 'day') return; const Y = {}; for (const b of R.B) if (b.yield) Y[b.i] = b; R.owned(w, i => { const b = Y[w.fg[i]]; if (b) w.stock[i] = Math.min(b.cap, (w.stock[i] || 0) + b.rate); });
  for (const i in w.chests) { const b = R.B[w.fg[i]], c = w.chests[i], x = i % w.W, y = i / w.W | 0; if (b.grow === 'soil') { let n = 0; for (const k of FOOD) while (c[k] && n < 8) { if (!--c[k]) delete c[k]; n++; } if (n) { c.dirt = (c.dirt || 0) + n; const s = Math.floor(n / 4); if (s) c.seed_pod = (c.seed_pod || 0) + s; } } if (b.grow === 'trap') { let wet = null; for (let a = -2; a <= 2 && !wet; a++) for (let v = -1; v < 3; v++) if (inside(w, x + a, y + v) && base(w, x + a, y + v).kind === 'liquid') { wet = [x + a, y + v]; break; } if (wet) for (let k = 0; k < 2; k++) { const id = R.catchOf(w, wet[0] + .5, wet[1], 2); c[id] = (c[id] || 0) + 1; } } }
};
})(window);
