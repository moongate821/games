/* 3段目4回目の見た目：たる・しびれる水・月の光・わら人形・見はりの光。look4.js の後に読む。線の輪・ひびは使わない */
(function (root) {
'use strict';
const S = 32, SC = root.SCENE, old = Object.assign({}, SC), { soft, light, puff, ribbon } = SC.kit; let V = null, c = null, fx = [];
const beam = (x, y0, y1, r, k) => light(() => { for (let y = y0; y < y1; y += .8) { soft(x, y, r * 1.5, '170,190,255', .16 * k); soft(x, y, r * .7, '225,232,255', .24 * k); } soft(x, y1, r * 1.8, '210,220,255', .4 * k); });
const ZONE = {
  keg(w, z) { V.item('barrel', z.x, z.y - .5, .95, z.vx ? w.t * z.vx * .6 : Math.sin(w.t * 26) * .05 * (z.boom - w.t < .8 ? 2 : .4)); light(() => { soft(z.x + .1, z.y - 1.1, .3 + .1 * Math.sin(w.t * 34), '255,190,80', 1); soft(z.x + .1, z.y - 1.1, .12, '255,250,220', 1); }); },
  shock(w, z, k) { light(() => { for (let i = 0; i < 5; i++) soft(z.x + Math.sin(i * 3 + w.t * 9) * .6, z.y + Math.cos(i * 5 + w.t * 7) * .4, .3, '150,230,255', .4 * k); }); },
  moonray(w, z, k) { const on = w.t > z.on; beam(z.x, z.y - 13, z.y, on ? .9 : .3, on ? 1.3 : .35); },
  pillar(w, z, k) { beam(z.x, z.y - 9, z.y + 8, z.r, 1.2 * k); }
};
SC.foe4 = (w, f, x, y, o, q) => {
  const t = w.t, a = q.ai, m = y - f.h / 2; if (f.bee) { V.item('bee_jar', x, y + .1, .32, Math.sin(t * 30) * .2); for (const s of [-1, 1]) puff(x + s * .18, y - .25 + Math.sin(t * 50) * .06, .14, '240,246,255', .6); return true; }
  if (a === 'pit') for (let i = 0; i < 16; i++) { const u = (t * .5 + i / 16) % 1, s = i % 2 ? 1 : -1; puff(x + s * (1 - u) * 4.8, y + .05 + Math.sin(i * 7) * .05, .34 * (1 - u * .5), i % 3 ? '222,190,130' : '178,140,88', .7 * Math.sin(u * Math.PI)); }
  if (a === 'watch' && f.beam != null) { const hot = t - (f.eye || -9) < .3; light(() => { for (let r = .6; r < 9; r += .55) soft(x + Math.cos(f.beam) * r, m + Math.sin(f.beam) * r, .3 + r * .16, hot ? '255,120,80' : '255,226,150', .22 * (1 - r / 10)); }); }
  if (a === 'twin') { o.rot = f.act === 'down' ? .5 : f.spin; o.pivot = .5; if (f.act === 'down') o.a = .55; } if (f.shade) { o.a = .55; light(() => soft(x, m, f.h * .6, '150,120,230', .3)); } if (a === 'stack') { const k = (f.h || q.h) / q.h; o.sx = .6 + .4 * k; o.sy = k; }
  if (a === 'prism') light(() => soft(x, m, 1.1, '190,235,255', .22 + .08 * Math.sin(t * 3))); if (f.inkT > t) light(() => soft(x, m, f.h * .7, '120,240,200', .35));
  if (f.coc > t) { for (let i = 0; i < 16; i++) puff(x + Math.cos(i * 2.4) * 1.5, m + Math.sin(i * 2.4) * 1.3, .9, i % 2 ? '236,232,246' : '206,200,226', .85); light(() => soft(x, m, 2.4, '220,200,255', .25 + .1 * Math.sin(t * 5))); return true; } if (f.gone) return true; return false;
};
const foe0 = SC.foe2; SC.foe2 = (w, f, x, y, o, q) => SC.foe4(w, f, x, y, o, q) || foe0(w, f, x, y, o, q);
Object.assign(SC, { init(v) { old.init(v); V = v; c = v.c; }, clear() { old.clear(); fx = []; }, on(n, e) { old.on(n, e); if (n === 'wind_crow') fx.push(Object.assign({ t: 0 }, e)); },
  flashes(w, ms) { old.flashes(w, ms); fx = fx.filter(q => (q.t += ms / 1000) < .45); for (const q of fx) { const u = Math.min(1, q.t / .3), X = q.x + (q.x2 - q.x) * u, Y = q.y + (q.y2 - q.y) * u - Math.sin(u * Math.PI) * .8; for (const s of [-1, 1]) ribbon([[X, Y], [X - .35, Y + s * .25 * Math.sin(q.t * 50)]], 6, '26,24,36', .9); puff(X, Y, .24, '26,24,36', .95); } },
  shot(w, s) { if (s.k === 'snowroll') { V.item('snowball', s.x, s.y + .1, 1.5, w.t * Math.sign(s.vx) * 9); puff(s.x, s.y + .6, .5, '240,246,255', .5); return; } if (s.k === 'spider_cog' || s.k === 'moon_scale') light(() => soft(s.x, s.y, .7, s.k === 'moon_scale' ? '200,180,255' : '255,180,90', .5)); old.shot(w, s); },
  zones(w) { old.zones(w); for (const z of w.zones) if (ZONE[z.k] && V.see(z.x, z.y, z.r + 12)) ZONE[z.k](w, z, Math.max(0, Math.min(1, (z.t - w.t) / .4))); },
  tools(w) { old.tools(w); const p = w.p, t = w.t, F = p.fx || {}; if (p.dead) return; const [x, y] = V.T(p); if (F.c_core && p.still > .4) for (const s of [0, Math.PI]) V.item('gear', x + Math.cos(t * 5 + s) * 1.7, y - 1 + Math.sin(t * 5 + s) * 1.2, .5, t * 9); if (F.h_snow && p.snowG > 0) for (let k = 0; k < 6; k++) puff(x + Math.cos(t * 1.4 + k) * .8, y - 1 + Math.sin(t * 1.4 + k) * 1, .2, '240,246,255', .5 * p.snowG / 40); if (F.a_bearfur && p.rageT > t) light(() => soft(x, y - 1, 1.1, '255,110,60', .08 * p.rage)); if (F.l_march && p.march > 1) for (let k = 1; k < 4; k++) puff(x - p.face * k * .4, y - .15, .2, '230,220,200', .12 * p.march); },
  ZONES5: Object.keys(ZONE) });
})(window);
