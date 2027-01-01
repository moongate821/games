/* 3段目9回目の見た目：レジェンドの品と、新しい土地の材料で作る品。落ちている珍しい物の光。線の輪・ひびは使わない */
(function (root) {
'use strict';
const S = 32, SC = root.SCENE, R = () => root.RULES, old = Object.assign({}, SC), { light, puff, soft, ribbon } = SC.kit; let V, c, fx = [];
const RARE = { 3: '110,180,255', 4: '205,130,255', 5: '255,196,80' }, AGE = ['130,240,255', '255,130,50', '190,225,255', '255,80,90', '190,120,255'];
const leaf = (x, y, a, b, rot, col, al) => { c.save(); c.globalAlpha *= al == null ? 1 : al; c.fillStyle = col; c.beginPath(); c.ellipse(x * S, y * S, a * S, b * S, rot, 0, 7); c.fill(); c.restore(); };
const petal = (x, y, i, t, al) => leaf(x, y, .16, .08, i * 1.7 + t * 4, i % 3 ? '#f2a6c2' : '#fde0e8', al);
const SHOT = {
  wave13(w, s) { const a = Math.atan2(s.vy, s.vx), q = AGE[s.age || 0], l = [], m = []; for (let i = -4; i < 5; i++) { const b = i * .22, r = Math.cos(b) * 1.1 - .75; l.push([s.x + Math.cos(a) * r - Math.sin(a) * i * .3, s.y + Math.sin(a) * r + Math.cos(a) * i * .3]); } for (const e of l.slice(1, -1)) m.push(e); light(() => { ribbon(l, 20, q, .35); ribbon(m, 8, q, .85); ribbon(m.slice(1, -1), 3, '255,255,255', .9); soft(s.x, s.y, 1.3, q, .35); }); },
  chip13(w, s) { const a = Math.atan2(s.vy, s.vx) + w.t * 14; leaf(s.x, s.y, .2, .09, a, '#2a2434'); leaf(s.x, s.y - .02, .1, .03, a, '#a79cc4'); },
  beam13(w, s) { const u = Math.hypot(s.vx, s.vy) || 1, a = s.vx / u, b = s.vy / u, l = [[s.x - a * 4.2, s.y - b * 4.2], [s.x - a * 2, s.y - b * 2], [s.x, s.y]]; puff(s.x - a, s.y - b, .5, '30,18,48', .5); light(() => { ribbon(l, 18, '150,90,255', .4); ribbon(l, 7, '255,190,110', .8); ribbon(l.slice(1), 3, '255,250,235', 1); soft(s.x, s.y, .9, '255,200,130', .7); }); },
  lava13(w, s) { for (let i = 0; i < 6; i++) { const h = Math.sin(i / 5 * 3.14); puff(s.x - Math.sign(s.vx) * i * .3, s.y - h * .75, .42, '120,34,18', .75); } light(() => { for (let i = 0; i < 6; i++) soft(s.x - Math.sign(s.vx) * i * .3, s.y - Math.sin(i / 5 * 3.14) * .8, .5, i % 2 ? '255,120,40' : '255,190,80', .6); soft(s.x, s.y, 1.9, '255,100,30', .35); }); },
  lamp13(w, s) { light(() => { soft(s.x, s.y, .75, '120,235,210', .6); soft(s.x, s.y, .28, '255,250,220', .95); }); }
};
const ZONE = {
  petal13(w, z, a) { for (let i = 0; i < 44; i++) { const q = i * 2.4 + w.t * (4.5 - i % 3), r = z.r * (.45 + i % 7 * .09); petal(w.p.x + Math.cos(q) * r, w.p.y - 1 + Math.sin(q) * r * .75, i, w.t, a * .9); } light(() => soft(w.p.x, w.p.y - 1, z.r, '255,190,215', .22 * a)); },
  mirror13(w, z, a) { const b = Math.sin(w.t * 2) * .08; light(() => { soft(z.x, z.y + b, 1.7, '170,215,255', .4 * a); soft(z.x, z.y + b, .9, '235,245,255', .55 * a); }); leaf(z.x, z.y + b, .62, .95, 0, 'rgba(196,222,246,.5)', a); leaf(z.x - .16, z.y - .25 + b, .16, .42, .4, 'rgba(255,255,255,.75)', a); },
  lamps13(w, z, a) { for (let k = 0; k < 3; k++) { const q = w.t * 1.6 + k * 2.09, x = w.p.x + Math.cos(q) * 1.6, y = w.p.y - 1 + Math.sin(q) * 1.1; c.save(); c.globalAlpha *= a; V.item('palace_lamp', x, y, .6, 0); c.restore(); light(() => soft(x, y, 1, '130,240,215', .5 * a)); } }
};
const LEN = { break13: 420, dawn13: 1800, shishi13: 700 };
const FX = {
  break13(e, u) { light(() => { for (let i = 0; i < 7; i++) { const a = i * .9 + 1, d = u * 1.1; soft(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d + u * u * .5, .14 * (1 - u) + .05, i % 2 ? '200,225,255' : '255,245,225', .9 * (1 - u)); } soft(e.x, e.y, .6, '220,235,255', .5 * (1 - u)); }); },
  dawn13(e, u) { const k = Math.sin(u * 3.14); light(() => { soft(e.x, e.y, 6 + u * 3, '255,190,110', .4 * k); soft(e.x, e.y - .4, 2.6, '255,235,190', .5 * k); for (let i = 0; i < 24; i++) { const q = i * 2.4, v = (u + i / 24) % 1; soft(e.x + Math.sin(q) * (1 + i % 5 * .6), e.y + 1.2 - v * 3.6, .14, '255,230,150', .8 * k * Math.sin(v * 3.14)); } }); },
  shishi13(e, u) { for (let i = 0; i < 6; i++) puff(e.x + (i - 2.5) * .3 * (1 + u), e.y + .7 - u * .5, .18, '200,225,240', .5 * (1 - u)); }
};
/* 体のまわり */
function body(w) {
  const p = w.p, F = p.fx || {}, k = w.c13 || {}, x = p.x, y = p.y - 1; if (p.dead) return; if (k.pg) for (let i = 0; i < 7; i++) petal(x + Math.cos(w.t * 1.4 + i * .9) * .95, y + Math.sin(w.t * 1.8 + i * .9) * .8, i, w.t, .85);
  if (k.tail > w.t) for (let i = 0; i < 8; i++) { const u = (w.t * 1.3 + i / 8) % 1; puff(x + (u - .5) * 3 * p.face, y + Math.sin(i * 4 + u * 4) * .8, .16, '214,240,226', .4 * Math.sin(u * 3.14)); }
  light(() => { if (F.a_ages && w.t - (p.agT == null ? -99 : p.agT) >= 15) soft(x, y, 1.5, '255,214,130', .24 + .06 * Math.sin(w.t * 3)); if (F.c_titan && p.titan) soft(x, y, .8 + p.titan * .03, '255,110,70', Math.min(.5, .06 + p.titan * .014)); if (F.c_overclock && w.t % 10 > 7) soft(x, y, 1.4, '255,190,80', .4 + .1 * Math.sin(w.t * 14)); if (k.ss) soft(x, y, 1.1, '255,235,190', .25 + .08 * Math.sin(w.t * 6)); if (F.unseen) soft(x, y, 1, '190,210,255', .18); if (F.freecast3) for (let i = 0; i < 3 - (p.fc13 || 0); i++) soft(x + Math.cos(w.t * 2 + i * 2.1) * .7, y - 1.1 + Math.sin(w.t * 3 + i) * .1, .2, '200,150,255', .85); if (k.fly) for (let i = 0; i < 6; i++) { const u = (w.t * 2.4 + i / 6) % 1; soft(x + (i % 2 ? .22 : -.22), p.y + u * 1.2, .32 * (1 - u) + .06, '255,226,150', .7 * (1 - u)); } });
  for (const f of w.foes) if (!f.dead && V.see(f.x, f.y, 4)) { if (f.debtT > w.t) light(() => soft(f.x, f.y - f.h / 2, Math.max(f.w, f.h) * .7 + .4, '130,225,255', .3 + .06 * Math.sin(w.t * 9))); if (f.lift13) for (let i = 0; i < 6; i++) { const u = (w.t * 1.2 + i / 6) % 1; puff(f.x + Math.sin(i * 4) * f.w * .6, f.y + .5 - u * 1.4, .15, '190,170,220', .6 * (1 - u)); } if (f.myc > w.t) puff(f.x, f.y - f.h - .15, .22, '226,190,200', .7); }
}
Object.assign(SC, { init(v) { old.init(v); V = v; c = v.c; }, clear() { old.clear(); fx = []; },
  on(n, e) { old.on(n, e); if (FX[n]) fx.push(Object.assign({}, e, { n, t: 0, d: LEN[n] })); },
  flashes(w, ms) { old.flashes(w, ms); fx = fx.filter(e => (e.t += ms) < e.d); for (const e of fx) if (V.see(e.x, e.y, 9)) FX[e.n](e, e.t / e.d, w); },
  shot(w, s) { return SHOT[s.k] ? SHOT[s.k](w, s) : old.shot(w, s); },
  zones(w) { old.zones(w); for (const z of w.zones) if (ZONE[z.k] && V.see(z.x, z.y, 6)) ZONE[z.k](w, z, Math.max(0, Math.min(1, (z.t - w.t) / .5)));
    const l = w.drops.filter(d => (R().IT[d.id] || {}).rare > 2 && V.see(d.x, d.y, 1)).slice(0, 30); if (l.length) light(() => { for (const d of l) { const r = R().IT[d.id].rare, q = RARE[r], b = .8 + .2 * Math.sin(w.t * 3 + d.t * 9); soft(d.x, d.y, .35 + r * .1, q, .45 * b); if (r > 3) for (let i = 0; i < 4; i++) { const u = (w.t * .6 + i / 4 + d.t) % 1; soft(d.x + Math.sin(i * 2.6 + d.t) * .3, d.y + .2 - u * (r > 4 ? 1.8 : 1), .09, q, .9 * Math.sin(u * 3.14)); } } }); body(w); } });
})(window);
