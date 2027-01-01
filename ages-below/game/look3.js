/* 3段目2回目の見た目：新しい敵の見え方、飛ぶ物、区域、一瞬の形、出来事の空気。look2.js の後に読み、SCENE を包む。
   線の輪・ひびは使わず、もや・光・帯だけで見せる */
(function (root) {
'use strict';
const S = 32, R = () => root.RULES, SC = root.SCENE, old = Object.assign({}, SC), { soft, light, puff, ribbon, bubble, mid } = SC.kit, TAU = 6.283; let V = null, c = null, fx = [];
const hh = (z, i, m) => ((i * 7919 + Math.floor(z.x * 13)) % m) / m;
/* ---- 敵。true で、ふつうの絵を出さない ---- */
function foe2(w, f, x, y, o, q) {
  const t = w.t, m = y - f.h / 2, a = q.ai;
  if (f.act === 'pile') { for (let i = 0; i < 9; i++) puff(x + (i - 4) * .16, y - .12 - (1 - Math.abs(i - 4) / 4.5) * .34, .24, i % 2 ? '206,170,112' : '228,196,140', .9); V.item('soldier_seal', x, y - .5 + (f.go - t < 1 ? Math.sin(t * 40) * .04 : 0), .4); return true; }
  if (f.under) { const g = R().groundY(w, x, w.top[Math.max(0, Math.min(w.W - 1, x | 0))] - 4); for (let k = 0; k < 9; k++) puff(x + (k - 4) * .5, g - .1 - Math.abs(Math.sin(t * 11 + k)) * (f.mk ? .9 : .35), .5, '214,178,120', .55); return true; }
  if (f.egg) { V.item('nest_egg', x, y - .35, .55, Math.sin(t * 20) * (f.go - t < 1.5 ? .22 : 0)); return true; }
  if (f.veil) o.a = .1 + .05 * Math.sin(t * 3); if (a === 'wheel' || f.act === 'slide') { o.rot = f.spin || (f.act === 'slide' ? t * 14 * f.dx : 0); o.pivot = .5; if (f.act === 'slide') light(() => { for (let k = 1; k < 4; k++) soft(x - f.dx * k * .5, y - .2, .5, '170,220,255', .3 - k * .07); }); }
  if (a === 'puff' && f.sw > 0) o.sx = o.sy = 1 + f.sw * .45; if (a === 'roost' && f.sleep) { o.rot = Math.PI; o.pivot = .5; } if (a === 'gaze' && f.still) o.white = 0; if (a === 'bounder' && f.act === 'crouch') Object.assign(o, { sx: 1.15, sy: .7 });
  if (a === 'saw' && f.act === 'dash') o.rot = Math.atan2(f.dy, Math.abs(f.dx)); if (a === 'puppet' && f.str) for (const e of f.str) if (!e.dead) ribbon([[x, y - f.h + .2], [(x + e.x) / 2, Math.min(y, e.y) - 2.4], [e.x, e.y - e.h]], 2.4, '216,206,232', .75);
  if (a === 'candle') light(() => { soft(x, y - f.h - .1, .5, '255,190,90', .8); soft(x, y - f.h - .16, .16, '255,250,220', 1); }); if (a === 'moth') light(() => soft(x, m, .8, '240,226,170', .25)); if (a === 'mirror') { o.a = .75; light(() => soft(x, m, 1.2, '190,220,255', .2)); }
  if (a === 'breath' && f.act === 'breathe' && t < f.go) light(() => { for (let k = 0; k < 6; k++) { const u = (t * 1.4 + k / 6) % 1; soft(x + f.dx * (1.6 - u * 1.4), m - .3 + Math.sin(k * 3) * .4 * (1 - u), .16, '210,238,255', .7 * u); } });
  if (f.sip && t - f.sip < .2) stream(x, y - 3, w.p.x, w.p.y - 1, t, '150,230,130'); if (a === 'airthief' && f.steal && t - f.steal < .2) bubble(x, y - f.h - .2, .22, .7); if (f.pup > t) for (const s of [-.3, .3]) ribbon([[x + s, y - f.h * .8], [x + s * .6, y - f.h - 2.6]], 2, '216,206,232', .6);
  if (f.weakT > t) puff(x, m, f.h * .5, '86,64,40', .32); return false;
}
/* 命や息が流れる：粒の帯 */
const stream = (x, y, X, Y, t, col) => light(() => { for (let k = 0; k < 10; k++) { const u = (t * .9 + k / 10) % 1; soft(X + (x - X) * u + Math.sin(k * 4 + t * 3) * .2, Y + (y - Y) * u - Math.sin(u * Math.PI) * .8, .16, col, .75 * Math.sin(u * Math.PI)); } });
const SHOT = {
  venom(w, s) { for (let i = 1; i < 5; i++) puff(s.x - s.vx * i * .02, s.y - s.vy * i * .02, .2 - i * .03, '128,170,60', .5); light(() => soft(s.x, s.y, .34, '190,230,90', .7)); puff(s.x, s.y, .2, '150,196,70', .95); },
  spout(w, s) { const t = w.t * 8, f = Math.sign(s.vx) || 1, X = u => s.x - f * u * u * .9 + Math.sin(t * .4 + u * 3) * .15, H = 5.2; for (let i = 0; i < 26; i++) { const u = i / 25, r = .2 + u * 1.05; puff(X(u), s.y + .4 - u * H, r * 1.25, '206,176,122', .2); } for (let i = 0; i < 70; i++) { const u = (i * .618 + t * .02) % 1, r = .22 + u * 1.15, a = t * (1.5 - u * .6) + i * 2.4; puff(X(u) + Math.cos(a) * r, s.y + .4 - u * H + Math.sin(a) * .16, .13 + u * .16, Math.sin(a) > 0 ? '238,216,170' : '150,120,80', .42); } for (let i = 0; i < 7; i++) puff(s.x + (i - 3) * .3, s.y + .32, .36, '222,196,146', .4); },
  black_quill(w, s) { const a = Math.atan2(s.vy, s.vx); V.item('black_quill', s.x, s.y, .5, a + .8); },
  egg_drake(w, s) { V.item('nest_egg', s.x, s.y, .5, w.t * 6); }, turtle_disc(w, s) { V.item('ice_shell', s.x, s.y, .6, Math.sin(w.t * 20) * .2); light(() => soft(s.x, s.y, .6, '160,215,255', .3)); }
};
const ZONE = {
  foefire(w, z, k) { const g = z.gy || (z.gy = R().groundY(w, z.x, z.y - .6)); light(() => { soft(z.x, g - .2, .8, '255,120,50', .35 * k); for (let i = 0; i < 6; i++) { const u = (w.t * 1.6 + hh(z, i, 53)) % 1; soft(z.x + (hh(z, i, 101) - .5) * .8, g - .1 - u * .8, .26 * (1 - u) + .06, u < .35 ? '255,206,110' : '255,104,34', .75 * k * (1 - u)); } }); },
  powder(w, z, k) { for (let i = 0; i < 12; i++) puff(z.x + Math.cos(i * 2.4 + w.t * .4) * z.r * (.3 + .6 * hh(z, i, 17)), z.y + Math.sin(i * 2.4 + w.t * .5) * z.r * .6, .7, '214,198,140', .42 * k); },
  spore(w, z, k) { const g = z.y; for (let i = 0; i < 14; i++) { const u = (w.t * .25 + hh(z, i, 37)) % 1; puff(z.x + (hh(z, i, 71) - .5) * z.r * 1.8, g - u * 2.6, .5, '160,190,90', .3 * k * Math.sin(u * Math.PI)); } },
  foepoison(w, z, k) { for (let i = 0; i < 6; i++) puff(z.x + (i - 2.5) * .4, z.y - .1, .34, '128,170,60', .5 * k); const u = (w.t * 1.2 + hh(z, 3, 7)) % 1; puff(z.x + Math.sin(z.x * 9) * .6, z.y - .2 - u * .6, .14, '190,226,100', .8 * k * (1 - u)); },
  mudtrack(w, z, k) { for (let i = 0; i < 4; i++) puff(z.x + (i - 1.5) * .42, z.y - .06, .3, '72,52,34', .7 * k); }
};
const FX = {
  swirl(e, u) { light(() => { for (let k = 0; k < 14; k++) { const a = k * .45 + u * 3, r = (e.r || 6) * (1 - u) * (.6 + .4 * ((k * 7) % 10) / 10); soft(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * .6, .2, '150,220,235', .5 * Math.sin(u * Math.PI)); } }); },
  sip(e, u) { light(() => { for (let k = 0; k < 7; k++) { const v = Math.max(0, Math.min(1, u * 1.4 - k * .06)); soft(e.x + (e.x2 - e.x) * v, e.y + (e.y2 - e.y) * v - Math.sin(v * Math.PI) * .7, .2, '170,240,150', .7 * (1 - u)); } }); },
  sip_air(e, u) { for (let k = 0; k < 4; k++) { const v = Math.min(1, u * 1.2 + k * .08); bubble(e.x + (e.x2 - e.x) * v, e.y + (e.y2 - e.y) * v, .12, .7 * (1 - u)); } },
  foam(e, u) { bubble(e.x, e.y - u * 1.2, .3 + u * .15, .8 * (1 - u)); },
  wind_blow(e, u) { const k0 = Math.sin(u * Math.PI); for (let k = 0; k < 5; k++) { const y = e.y + (k - 2) * 1.5, X = e.x + e.s * u * (13 + k * 2); for (let i = 0; i < 12; i++) puff(X - e.s * i * .55, y + Math.sin(i * .5 + u * 5 + k) * .4, .5 - i * .02, '240,246,250', .1 * k0 * (1 - i / 13)); } for (let k = 0; k < 9; k++) { const X = e.x + e.s * (u * (15 + k) - k * 1.1), Y = e.y + Math.sin(k * 5) * 3.4 + Math.sin(u * 9 + k) * .5; c.save(); c.translate(X * S, Y * S); c.rotate(u * 12 + k); c.fillStyle = `rgba(${k % 2 ? '142,160,72' : '176,128,66'},${.9 * k0})`; c.beginPath(); c.ellipse(0, 0, 5, 2.2, 0, 0, 7); c.fill(); c.restore(); } }
}, LEN = { swirl: .5, sip: .6, sip_air: .6, foam: .6, wind_blow: 1.5 };
function flashes(w, ms) { old.flashes(w, ms); fx = fx.filter(q => { q.t += ms / 1000; return q.t < q.d; }); for (const q of fx) if (V.see(q.x, q.y, 18)) FX[q.n](q, q.t / q.d); }
function tools(w) {
  old.tools(w); const p = w.p, t = w.t; if (p.dead) return; const [x, y] = V.T(p), F = p.fx || {}; if (p.bubT > t) bubble(x, y - .95, 1.35, .75); if (p.veiled) light(() => soft(x, y - 1, 1, '160,170,210', .22)); if (p.wick) light(() => { soft(x, y - 2.25, .6, '255,190,90', .8); soft(x, y - 2.3, .2, '255,250,220', 1); }); if (p.coilT > t) for (let k = 0; k < 7; k++) puff(x + (k - 3) * .3, y - .15 - Math.abs(Math.sin(t * 9 + k)) * .3, .4, '214,178,120', .8);
  if (F.c_wing && p.wingT > t) for (const s of [-1, 1]) puff(x + s * .7, y - 1.2 + Math.sin(t * 20) * .2, .4, '214,222,236', .6); if (F.a_root && p.still > .5) for (const s of [-.5, 0, .5]) puff(x + s, y - .05, .2, '96,70,44', .85); if (F.c_foam && t > (p.foamT || 0)) bubble(x + Math.cos(t * 2) * .9, y - 1.2 + Math.sin(t * 2) * .4, .16, .6);
}
function screen(w, cv) {
  old.screen(w, cv); const W = cv.width, H = cv.height, t = w.t, p = w.p, out = p.y < w.top[Math.max(0, Math.min(w.W - 1, p.x | 0))] + 12, g = (a, b) => { const q = c.createLinearGradient(0, 0, 0, H); q.addColorStop(0, a); q.addColorStop(1, b); c.fillStyle = q; c.fillRect(0, 0, W, H); }; if (!out) return;
  if (w.event === 'redmoon') g('rgba(150,24,30,.3)', 'rgba(110,16,30,.14)'); if (w.event === 'windy') g('rgba(226,236,240,.14)', 'rgba(226,236,240,0)');
  if (w.event === 'aurora') { c.save(); c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 22; k++) { const x = (k / 21 * 1.1 - .05 + Math.sin(t * .1 + k * .6) * .025) * W, y = H * (.17 + .06 * Math.sin(k * .42 + t * .16)), rx = W * .055, ry = H * (.17 + .07 * Math.sin(k * .8 + t * .3)); c.save(); c.translate(x, y); c.scale(rx, ry); const q = c.createRadialGradient(0, .25, 0, 0, 0, 1), m = Math.sin(k * .5 + t * .1); q.addColorStop(0, `rgba(${100 + 40 * m | 0},235,185,.2)`); q.addColorStop(.55, `rgba(${110 + 30 * m | 0},150,225,.08)`); q.addColorStop(1, 'rgba(120,110,230,0)'); c.fillStyle = q; c.fillRect(-1, -1, 2, 2); c.restore(); } c.restore(); }
}
Object.assign(SC, { foe2, init(v) { old.init(v); V = v; c = v.c; }, clear() { old.clear(); fx = []; }, on(n, e) { old.on(n, e); if (FX[n]) fx.push(Object.assign({}, e, { n, t: 0, d: LEN[n] })); }, flashes, tools, screen,
  shot(w, s) { if (SHOT[s.k]) SHOT[s.k](w, s); else old.shot(w, s); }, zones(w) { old.zones(w); for (const z of w.zones) if (ZONE[z.k] && V.see(z.x, z.y, z.r + 6)) ZONE[z.k](w, z, Math.min(1, (z.t - w.t) / .6)); }, lamps(w, put) { old.lamps(w, put); for (const z of w.zones) if (z.k === 'foefire') put(z.x, z.y - .4, .7); }, SHOTS3: Object.keys(SHOT), ZONES3: Object.keys(ZONE) });
})(window);
