/* 3段目7回目：新しい土地の働き。溶岩のやけど・蒸気の口・水晶の洞の魔力・竹の林のかくれ場。arms6.js の後に読む */
(function (root) {
'use strict';
const R = root.RULES, { DT, at } = R, X = R.X, old = Object.assign({}, X), ev = (w, n, o) => w.ev.push([n, o]);
const cell = (w, x, y) => R.B[at(w, Math.floor(x), Math.floor(y))], hot = (w, e) => cell(w, e.x, e.y - .15).hot || cell(w, e.x, e.y - e.h * .5).hot;
X.step = (w, i) => {
  old.step(w, i); const p = w.p; if (p.dead) return;
  if (hot(w, p) && !(p.fx.l_magma || p.fx.fireproof)) { p.vy = Math.min(p.vy, 3); p.burn = Math.max(p.burn || 0, w.t + 2); if (w.t > (p.lavaT || 0)) { p.lavaT = w.t + .6; R.hurt(w, 14 + p.max * .06, p.x, { dot: 1 }); p.vy = -13; ev(w, 'scorch', { x: p.x, y: p.y }); } }
  const b = cell(w, p.x, p.y + .1); if (p.ground && b.vent && w.t > (p.ventT || 0)) { p.ventT = w.t + .5; p.vy = -27; p.boost = w.t + 1; p.ground = false; p.fall = 0; ev(w, 'steam', { x: p.x, y: p.y }); }
  if (w.t > (w.landT || 0)) { w.landT = w.t + .5; w.spotNow = R.spot(w, p.x, p.y - 1); for (const f of w.foes) if (!f.dead && !f.boss && !f.under && !R.FO[f.id].fire && hot(w, f)) { R.hitFoe(w, f, 16, f.x, 'trap'); f.vy = -9; } }
  if (w.spotNow === 'crystal') p.mana = Math.min(p.mmax, p.mana + 6 * DT);
};
})(window);
