/* 3段目3回目の見た目：雲・人形・月・乗り物など。look3.js の後に読み、SCENE を包む。線の輪・ひびは使わない。
   絵が来るまでは、表の art= の絵を借りる（VIEW.lend）。絵が入れば、ひとりでに本物になる */
(function (root) {
'use strict';
const S = 32, R = () => root.RULES, SC = root.SCENE, old = Object.assign({}, SC), { soft, light, puff, ribbon, bubble } = SC.kit; let V = null, c = null;
const ZONE = {
  thunder(w, z, k) { for (let i = 0; i < 11; i++) { const a = i * 2.4 + w.t * .2, r = z.r * .55; puff(z.x + Math.cos(a) * r * (.3 + (i % 4) * .22), z.y - .2 + Math.sin(a) * .35, .75, i % 3 ? '92,100,122' : '140,150,172', .55 * k); } if (z.at && z.at - w.t > .5) light(() => soft(z.x, z.y, 1.2, '180,210,255', .5 * k)); },
  doll(w, z, k) { c.globalAlpha = k; V.item('charm_doll', z.x, z.y - .7 + Math.sin(w.t * 6) * .04, .95, Math.sin(w.t * 9) * .07); c.globalAlpha = 1; }
};
function tools(w) {
  old.tools(w); const p = w.p, t = w.t; if (p.dead) return; const [x, y] = V.T(p), F = p.fx || {}, id = p.hot[p.sel];
  if (p.grudge > t) for (let k = 0; k < 6; k++) puff(x + Math.sin(t * 2 + k) * .7, y - .3 - ((t * .7 + k / 6) % 1) * 1.7, .34, '70,30,70', .4); if (p.mark0 && p.mark0.t > t) { const m = p.mark0; light(() => { soft(m.x, m.y - 1, 1, '170,150,255', .3 + .1 * Math.sin(t * 3)); soft(m.x, m.y - .1, .5, '220,210,255', .5); }); }
  if (p.sparks > 7) light(() => { for (let k = 0; k < 4; k++) soft(x + Math.sin(t * 19 + k * 2) * .4, y - .1 - (k % 2) * .15, .16, '255,220,120', .8); }); if (p.marchT > t) light(() => soft(x, y - 1, 1.6, '255,210,130', .14 + .06 * Math.sin(t * 7)));
  if (F.a_twin && !w.k.down) light(() => ribbon([[x, y - 1], [(x + w.k.x) / 2, Math.min(y, w.k.y) - 1.6], [w.k.x, w.k.y - .4]], 3, '255,214,140', .22)); if (p.plunge) light(() => { for (let k = 1; k < 5; k++) soft(x, y - 1 - k * .6, .6 - k * .08, '255,230,190', .3); });
  if (p.hold === 'balloon' && id && !p.ground) V.item(id, x, y - 2.5, 1.3, Math.sin(t * 3) * .06);
  if (F.c_hound && p.hint) { const a = Math.atan2(p.hint[1] - y + 1, p.hint[0] - x); light(() => { soft(x + Math.cos(a) * 1.9, y - 1 + Math.sin(a) * 1.9, .3, '255,214,120', .9); soft(x + Math.cos(a) * 2.2, y - 1 + Math.sin(a) * 2.2, .16, '255,244,200', .9); }); }
  for (const f of w.foes) { if (f.dead || !V.see(f.x, f.y, 3)) continue; const m = f.y - f.h / 2; if (f.sandD) for (let k = 0; k < 5; k++) puff(f.x + Math.sin(k * 3 + t * 4) * f.w * .4, f.y - ((t * .9 + k / 5) % 1) * f.h, .16, '226,196,130', .75); if (f.rustN) puff(f.x, m, f.h * .45, '150,74,34', .06 * f.rustN); if (f.flagT > t) V.item(root.VIEW.IM['item/banner'] || root.VIEW.IM['obj/banner'] ? 'banner' : 'cloth', f.x, f.y - f.h - .5 + Math.sin(t * 4) * .06, .4); if (f.liftT > t) for (let k = 0; k < 4; k++) puff(f.x + (k - 1.5) * .3, f.y + .1 + ((t * 1.6 + k / 4) % 1) * .8, .28, '225,238,245', .35); }
}
Object.assign(SC, { init(v) { old.init(v); V = v; c = v.c; }, tools, zones(w) { old.zones(w); for (const z of w.zones) if (ZONE[z.k] && V.see(z.x, z.y, z.r + 6)) ZONE[z.k](w, z, Math.max(0, Math.min(1, (z.t - w.t) / .6))); }, ZONES4: Object.keys(ZONE) });
/* あなたの描き方：小さくなる・丸まる・竜に乗る */
SC.pose = (w, x, y, draw) => {
  const p = w.p, t = w.t; if (p.ride && p.ride.k === 'raptor') { c.save(); c.translate(0, -.5 * S); draw(); c.restore(); V.spr('foe/raptor_move', Math.abs(p.vx) > .6 ? p.x * 1.1 % 6 + 6 : 0, x, y, p.face < 0, 1, { feet: .8, tall: 1.75 }); return; }
  if (p.h0 && p.h < p.h0) { c.save(); c.translate(x * S, y * S); if (p.rolled) { c.translate(0, -.45 * S); c.rotate(p.x * 2.1); c.translate(0, .45 * S); } c.scale(.52, .5); c.translate(-x * S, -y * S); draw(); c.restore(); return; } void t; draw();
};
})(window);
