/* 3段目5回目の見た目：つりの引き合い（糸の張り・残りの長さ・水の中の影）と、すみの雨。look5.js の後に読む */
(function (root) {
'use strict';
const S = 32, SC = root.SCENE, old = Object.assign({}, SC), { soft, light, puff } = SC.kit; let V = null, c = null;
const pill = (x, y, w, h) => { c.beginPath(); c.roundRect(x, y, w, h, h / 2); };
Object.assign(SC, { init(v) { old.init(v); V = v; c = v.c; },
  zones(w) { old.zones(w); for (const z of w.zones) if (z.k === 'squidink' && V.see(z.x, z.y, 8)) { const k = Math.max(0, Math.min(1, (z.t - w.t) / .8)); for (let i = 0; i < 14; i++) { const a = i * 2.4 + w.t * .25, r = z.r * Math.sqrt((i + .5) / 14) * .85; puff(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r * .8, 1.05, i % 3 ? '40,38,72' : '70,64,112', .62 * k); } light(() => { for (let i = 0; i < 9; i++) soft(z.x + Math.cos(i * 4.1 + w.t * .5) * z.r * .7, z.y + Math.sin(i * 2.9 + w.t * .7) * z.r * .6, .16, '170,210,255', (.5 + .4 * Math.sin(w.t * 3 + i)) * k); }); } },
  tools(w) {
    old.tools(w); const p = w.p, f = p.fish, g = f && f.fight; if (!g || p.dead) return; const [x, y] = V.T(p), t = w.t, big = .5 + g.str * .28;
    /* 水の中の影と、しぶき */
    for (let i = 0; i < 4; i++) puff(f.x + Math.sin(t * 5 + i * .7) * .12 - (i - 1.5) * big * .36, f.y + .7 + g.far * .5, big * (.42 - Math.abs(i - 1.3) * .08), '10,20,38', .85); if (g.pull) for (let i = 0; i < 6; i++) { const u = (t * 2.4 + i / 6) % 1; puff(f.x + Math.sin(i * 4) * .7 * u, f.y - Math.sin(u * Math.PI) * (.4 + g.str * .15), .1, '226,242,252', .8 * (1 - u)); }
    /* 目もり：上が糸の張り、下が残りの長さ */
    const W = 2.6 * S, X = x * S - W / 2, Y = (y - 3.5) * S, T = Math.min(1, g.ten), col = T < .55 ? '120,206,150' : T < .8 ? '244,196,84' : '236,92,72', q = T > .8 ? Math.sin(t * 40) * 1.4 : 0; c.save(); c.translate(q, 0); c.fillStyle = 'rgba(18,20,30,.78)'; pill(X - 5, Y - 5, W + 10, 27); c.fill(); c.fillStyle = 'rgba(255,255,255,.16)'; pill(X, Y, W, 9); c.fill(); c.fillStyle = `rgb(${col})`; pill(X, Y, Math.max(9, W * T), 9); c.fill(); c.fillStyle = 'rgba(255,255,255,.16)'; pill(X, Y + 13, W, 4); c.fill(); c.fillStyle = 'rgb(150,200,240)'; pill(X, Y + 13, Math.max(4, W * Math.max(0, Math.min(1, 1 - g.far / 1.35))), 4); c.fill(); c.restore();
  } });
})(window);
