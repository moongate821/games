/* 3段目の見た目：新しい飛ぶ物・区域・一瞬の形・着けた物。scene.js の後に読み、SCENE の働きを包む。
   線の輪・ひびは使わず、やわらかい光・もや・帯で見せる */
(function (root) {
'use strict';
const S = 32, R = () => root.RULES, SC = root.SCENE, old = Object.assign({}, SC), { soft, light, puff, ribbon, bubble, hand, jag, mid } = SC.kit; let V = null, c = null, fx = [];
const TAU = 6.283, at = (x, y, a, d) => [x + Math.cos(a) * d, y + Math.sin(a) * d], hh = (z, i, m) => ((i * 7919 + Math.floor(z.x * 13)) % m) / m;
const oval = (x, y, a, b, rot, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x * S, y * S, a * S, b * S, rot, 0, 7); c.fill(); };
/* やわらかい輪の代わり：もやの玉をならべる */
const haze = (x, y, r, col, a, n, sz, ph) => light(() => { for (let i = 0; i < n; i++) { const q = at(x, y, i / n * TAU + (ph || 0), r * (.94 + .06 * Math.sin(i * 5))); soft(q[0], q[1], sz, col, a); } });
/* ---- 飛ぶ物 ---- */
const SHOT = {
  bee(w, s) { const t = w.t * 60 + s.t0 * 9, f = s.vx < 0 ? -1 : 1, { x, y } = s; oval(x - .06 * f, y - .13, .06, .13, .5 * f, `rgba(235,245,255,${.45 + .3 * Math.sin(t)})`); oval(x + .04 * f, y - .13, .05, .12, -.3 * f, `rgba(235,245,255,${.45 - .3 * Math.sin(t)})`); oval(x, y, .17, .11, 0, '#d99a1f'); oval(x - .04 * f, y, .03, .1, 0, '#2a1c10'); oval(x + .05 * f, y, .03, .095, 0, '#2a1c10'); oval(x + .15 * f, y, .07, .075, 0, '#33220f'); },
  lamp(w, s) { light(() => { for (let i = 1; i < 6; i++) soft(s.x - s.vx * i * .02, s.y - s.vy * i * .02, .4 - i * .05, '255,196,96', .4); soft(s.x, s.y, .6, '255,190,90', .7); soft(s.x, s.y, .2, '255,250,225', 1); }); },
  moonray(w, s) { const u = Math.hypot(s.vx, s.vy) || 1; light(() => { ribbon([[s.x, s.y], [s.x - s.vx / u * 1.5, s.y - s.vy / u * 1.5]], 9, '196,214,255', .8); soft(s.x, s.y, .4, '235,242,255', .9); }); },
  icerun(w, s) { const n = 5; light(() => soft(s.x, s.y, 1, '120,190,255', .35)); for (let i = 0; i < n; i++) { const h = (.5 + .5 * Math.abs(Math.sin(i * 2.3 + Math.floor(s.x * 2)))) * (1 - i / 7), X = (s.x - Math.sign(s.vx) * i * .3) * S, Y = (s.y + .4) * S, g = c.createLinearGradient(0, Y - h * S, 0, Y); g.addColorStop(0, 'rgba(240,251,255,.95)'); g.addColorStop(1, 'rgba(96,158,214,.75)'); c.fillStyle = g; c.beginPath(); c.moveTo(X - 6, Y); c.lineTo(X + Math.sign(s.vx) * 4, Y - h * S); c.lineTo(X + 6, Y); c.fill(); } },
  tide(w, s) { const f = Math.sign(s.vx) || 1, t = w.t * 9; for (let i = 0; i < 9; i++) { const u = i / 8, h = Math.sin(u * 2.4) * 1.1; puff(s.x - f * (1 - u) * 1.5, s.y + .4 - h * .5, .3 + h * .35, '58,132,168', .6); } for (let i = 0; i < 6; i++) puff(s.x + f * (.1 - i * .12), s.y - .75 + i * .04 + Math.sin(t + i) * .06, .24, '236,248,252', .75); },
  note(w, s) { const p = (s.pitch || 1) * 24 % 6, col = ['255,214,130', '255,170,150', '210,170,255', '150,205,255', '150,240,200', '240,240,180'][p | 0], y = s.y + Math.sin(w.t * 11 + s.t0 * 7) * .12; light(() => { for (let i = 1; i < 5; i++) soft(s.x - s.vx * i * .025, y - s.vy * i * .025, .34 - i * .05, col, .4); soft(s.x, y, .5, col, .7); soft(s.x, y, .16, '255,255,245', 1); }); },
  petal(w, s) { const a = w.t * 5 + (s.a0 || 0) * 4; light(() => soft(s.x, s.y, .4, '255,150,190', .3)); oval(s.x, s.y, .2, .11 * (.4 + .6 * Math.abs(Math.sin(a))), a * .6, '#e9a0b6'); oval(s.x + .04, s.y, .11, .05, a * .6, '#fbdbe2'); },
  froth(w, s) { bubble(s.x, s.y, .2, .8); bubble(s.x + .18, s.y - .12, .12, .7); bubble(s.x - .15, s.y + .1, .1, .7); },
  net(w, s) { const u = Math.min(1, (w.t - s.t0) * 5) * .8, a = Math.atan2(s.vy, s.vx); c.save(); c.translate(s.x * S, s.y * S); c.rotate(a); c.strokeStyle = 'rgba(214,198,160,.95)'; c.lineWidth = 1.6; c.beginPath(); for (let i = -3; i <= 3; i++) { const q = i / 3 * u * S; c.moveTo(-.35 * S, q * .7); c.quadraticCurveTo(0, q * 1.15, .3 * S, q); const x = i / 3 * .33 * S; c.moveTo(x, -u * S * .9); c.quadraticCurveTo(x + 6, 0, x, u * S * .9); } c.stroke(); c.restore(); },
  rocket(w, s) { const a = Math.atan2(s.vy, s.vx); for (let i = 1; i < 8; i++) puff(s.x - s.vx * i * .02, s.y - s.vy * i * .02 - i * .015, .16 + i * .05, '176,170,168', .4 - i * .045); light(() => { for (let i = 0; i < 4; i++) { const q = at(s.x, s.y, a + Math.PI, .4 + i * .16); soft(q[0], q[1], .34 - i * .05, '255,160,70', .8); } }); c.save(); c.translate(s.x * S, s.y * S); c.rotate(a); c.fillStyle = '#8b5a3a'; c.beginPath(); c.roundRect(-13, -5, 20, 10, 3); c.fill(); c.fillStyle = '#c9a25c'; c.fillRect(-6, -5, 3, 10); c.fillStyle = '#b0493a'; c.beginPath(); c.moveTo(7, -5); c.quadraticCurveTo(17, -2, 17, 0); c.quadraticCurveTo(17, 2, 7, 5); c.fill(); c.restore(); },
  snowroll(w, s) { const r = Math.min(1.1, .42 + (w.t - s.t0) * .4), X = s.x * S, Y = (s.y + .4 - r) * S, g = c.createRadialGradient(X - r * 11, Y - r * 13, r * 4, X, Y, r * S); g.addColorStop(0, '#fff'); g.addColorStop(.7, '#cfe2f0'); g.addColorStop(1, '#88a8c4'); c.fillStyle = g; c.beginPath(); c.arc(X, Y, r * S, 0, 7); c.fill(); for (let i = 0; i < 5; i++) { const q = at(s.x, s.y + .4 - r, s.x * 1.4 / r + i * 1.3, r * .6); puff(q[0], q[1], .16, '110,140,168', .4); } for (let i = 0; i < 4; i++) puff(s.x - Math.sign(s.vx) * (r + i * .2), s.y + .2, .24, '240,248,255', .5 - i * .1); }
};
/* ---- 区域 ---- */
const ZONE = {
  fire(w, z, k) { const g = z.gy || (z.gy = R().groundY(w, z.x, z.y - .6)), n = Math.ceil(z.r * 5); light(() => { soft(z.x, g - .3, z.r * 1.3, '255,110,40', .35 * k); for (let i = 0; i < n; i++) { const u = (w.t * (1.2 + hh(z, i, 31) * .7) + hh(z, i, 53)) % 1, x = z.x + (hh(z, i, 101) - .5) * z.r * 1.7; soft(x + Math.sin(u * 6 + i) * .08, g - .1 - u * .95, .34 * (1 - u) + .08, u < .35 ? '255,206,110' : '255,104,34', .75 * (1 - u) * k); } }); },
  frost(w, z, k) { const g = z.gy || (z.gy = R().groundY(w, z.x, z.y - 1)); light(() => { for (let i = 0; i < z.r * 4; i++) { const x = z.x + (hh(z, i, 97) - .5) * z.r * 1.95; soft(x, g - .02, .55, '130,200,255', .3 * k); const u = (w.t * .4 + hh(z, i, 41)) % 1; soft(x, g - u * 1.1, .09, '235,248,255', .8 * Math.sin(u * Math.PI) * k); } }); },
  spikes(w, z) { for (let i = 0; i < 7; i++) V.item('caltrop', z.x + (i - 3) * .42, z.y - .1 - (i % 2) * .04, .26, i * 1.7); },
  inkcut(w, z, k) { const a = z.a || 0, p = []; for (let i = -4; i <= 4; i++) p.push([z.x + Math.cos(a) * i * .22 - Math.sin(a) * Math.sin(i * 1.4 + w.t * 2) * .1, z.y + Math.sin(a) * i * .22 + Math.cos(a) * Math.sin(i * 1.4 + w.t * 2) * .1]); ribbon(p, 12, '14,10,26', .9 * k); light(() => ribbon(p, 5, '120,96,190', .35 * k)); },
  inkrain(w, z, k) { for (let i = 0; i < 7; i++) puff(z.x + (i - 3) * z.r * .3, z.y + Math.sin(w.t + i) * .15, 1.1, '52,38,84', .8 * k); for (let i = 0; i < 30; i++) { const u = (w.t * 1.5 + hh(z, i, 89)) % 1; c.fillStyle = `rgba(96,72,150,${.9 * k * Math.min(1, (1 - u) * 4)})`; c.fillRect((z.x + (hh(z, i, 71) - .5) * z.r * 1.95) * S, (z.y + .5 + u * 9) * S, 2.4, 15); } },
  ring(w, z, k) { const m = Math.min(1, k * 1.6); for (let i = 0; i < 34; i++) { const q = at(z.x, z.y, i * .185 + Math.sin(i * 3) * .1, z.r * (.78 + .24 * ((i * 7) % 10) / 10)); puff(q[0], q[1], .75, i % 3 ? '176,196,240' : '226,234,252', .26 * m); } },
  moon(w, z, k) { light(() => { soft(z.x, z.y, 2.6, '150,180,255', .4 * k); soft(z.x, z.y, .9, '205,220,255', .55 * k); }); const X = z.x * S, Y = z.y * S, g = c.createRadialGradient(X - 5, Y - 6, 2, X, Y, 18); g.addColorStop(0, `rgba(255,255,248,${k})`); g.addColorStop(.75, `rgba(216,224,246,${k})`); g.addColorStop(1, `rgba(160,176,224,${k})`); c.fillStyle = g; c.beginPath(); c.arc(X, Y, 17, 0, 7); c.fill(); puff(z.x + .12, z.y + .1, .16, '150,164,206', .5 * k); puff(z.x - .18, z.y + .2, .1, '150,164,206', .5 * k); },
  sprout(w, z, k) { for (let i = 0; i < 5; i++) { const b = Math.sin(w.t * 2 + i + z.x) * .12, h = (.7 + hh(z, i, 17) * .8) * k, x = z.x + (i - 2) * .16, p = [[x, z.y], [x + (i - 2) * .1 + b * .5, z.y - h * .55], [x + (i - 2) * .22 + b, z.y - h]]; ribbon(p, 7, '62,112,52', .95); oval(p[2][0], p[2][1], .15, .08, b * 3 + i, '#79b24e'); } },
  gate2(w, z, k) { const x = z.x, y = z.y - 1.1; light(() => { soft(x, y, 1.6, '150,110,255', .35 * k); for (let i = 0; i < 26; i++) { const u = (w.t * .5 + i / 26) % 1, a = i * 2.4 + w.t * 2.4, r = (1 - u) * .9; soft(x + Math.cos(a) * r * .7, y + Math.sin(a) * r * 1.3, .2, i % 3 ? '176,140,255' : '150,225,255', .7 * u * k); } soft(x, y, .5, '235,225,255', .7 * k); }); },
  dust(w, z, k) { for (let i = 0; i < 5; i++) puff(z.x + (hh(z, i, 23) - .5) * 2, z.y - (hh(z, i, 11) - .3) * .8, .7, '206,176,120', .3 * k); },
  sentry(w, z, k) { const b = k < 1 && Math.sin(w.t * 20) > 0 ? .5 : 1; c.save(); c.globalAlpha = b; V.item(z.id, z.x, z.y - .62, .85, 0); c.restore(); const y = z.y - .8; if (z.post === 'fire') light(() => soft(z.x, y, .7, '255,150,60', .5)); if (z.post === 'bolt') light(() => soft(z.x, y - .3, .6 + .1 * Math.sin(w.t * 13), '150,205,255', .5)); if (z.post === 'frost') for (let i = 0; i < 6; i++) { const u = (w.t * .4 + i / 6) % 1; puff(z.x + (i - 2.5) * u * 1.2, z.y - .3, .5 + u * .5, '196,228,250', .22 * (1 - u)); } if (z.post === 'cheer') { const u = (w.t % 2) / 2; haze(z.x, y, u * 5, '255,214,130', .22 * (1 - u), 24, .6, 0); } }
};
/* ---- 一瞬の形 ---- */
const LAST = { claw: .22, reap: .34, ripple: .5, note: .3, spray: .24, sunray: .16, thorns: .8, flash_jar: .5, tick_gun: .1, block: .3 };
function on(n, e) { old.on(n, e); if (LAST[n]) fx.push(Object.assign({}, e, { n, t: 0, d: LAST[n], z: Math.random() * 99 | 0 })); }
const FX = {
  claw(q, u, k) { if (q.f) return light(() => { soft(q.x, q.y, .5 + u * .5, '255,226,170', .7 * k); ribbon([at(q.x, q.y, q.a, -1.1), at(q.x, q.y, q.a, .3)], 20 * k, '255,236,200', .4 * k); }); const s = q.n1 = (q.z % 2 ? 1 : -1); light(() => { for (let i = -1; i <= 1; i++) { const p = []; for (let j = 0; j < 6; j++) { const v = j / 5 * Math.min(1, u * 2.4); p.push([q.x + Math.cos(q.a) * (i * .22 + Math.sin(v * 3) * .25) - Math.sin(q.a) * s * (v - .5) * 1.5, q.y + Math.sin(q.a) * (i * .22 + Math.sin(v * 3) * .25) + Math.cos(q.a) * s * (v - .5) * 1.5]); } ribbon(p, 6, '236,244,255', .9 * k); } }); },
  /* 鎌：線の輪にしない。刃の先ほど明るく太く、後ろへうすく消える光の尾 */
  reap(q, u, k) { const m = Math.min(1, u * 1.7), f = q.s || 1, n = 30, L = 2.3 * Math.sin(Math.min(1, m * 1.15 + .12) * Math.PI * .5) * (1 - u * .35); light(() => { for (let i = 0; i <= n; i++) { const v = i / n, a = -Math.PI / 2 + f * (-1.5 + m * 5.6 - (1 - v) * L * Math.min(1, m * 2.4)); soft(q.x + Math.cos(a) * q.r * (.8 + .08 * v), q.y + Math.sin(a) * q.r * (.62 + .07 * v), .16 + .5 * v * (1.15 - v * .35), '214,220,255', .3 * v * v * k); } }); },
  ripple(q, u, k) { for (let i = 0; i < 18; i++) { const r = at(q.x, q.y, i * .35 + q.z, q.r * Math.sqrt(u) * (.55 + .45 * ((i * 7) % 10) / 10)); puff(r[0], r[1], .7 + u * .5, '250,226,176', .2 * k); } },
  note(q, u, k) { light(() => soft(q.x, q.y, .4 + u * .5, '255,232,180', .5 * k)); },
  spray(q, u, k) { const ice = q.c === 'frost', f = () => { for (let i = 0; i < 12; i++) { const v = (i / 12 + u * .5) % 1, o = Math.sin(i * 4 + q.z) * v * .8, r = at(q.x, q.y, q.a, .3 + v * 5); soft(r[0] - Math.sin(q.a) * o, r[1] + Math.cos(q.a) * o, .25 + v * .55, ice ? '170,220,255' : v < .4 ? '255,214,120' : '255,112,40', .6 * k * (1 - v * .7)); } }; light(f); },
  sunray(q, u, k) { light(() => { ribbon([[q.x, q.y], [q.x2, q.y2]], 24, '255,206,110', .55 * k); ribbon([[q.x, q.y], [q.x2, q.y2]], 8, '255,250,226', .8 * k); soft(q.x2, q.y2, .9, '255,214,130', .6 * k); }); },
  thorns(q, u, k) { const h = Math.sin(Math.min(1, u * 2.4) * 1.57) * 1.15 * Math.min(1, k * 3); for (let i = 0; i < 3; i++) { const x = q.x + (i - 1) * .24, b = (i - 1) * .2; ribbon([[x, q.y + .1], [x + b * .4, q.y - h * .6], [x + b + .08, q.y - h * (i === 1 ? 1.15 : .85)]], 8, '58,92,42', .98); oval(x + b * .5 + .07, q.y - h * .5, .1, .04, -.6, '#8a5a3c'); } },
  flash_jar(q, u, k) { light(() => { soft(q.x, q.y, 6 * (.5 + u), '255,250,226', .7 * k); soft(q.x, q.y, 2, '255,255,255', k); }); },
  tick_gun(q, u, k) { light(() => soft(q.x, q.y, .34, '255,216,140', .9 * k)); },
  block(q, u, k) { light(() => { for (let i = 0; i < 6; i++) { const r = at(q.x, q.y, i * 1.1 + q.z, .2 + u * .7); soft(r[0], r[1], .16, '255,240,200', .8 * k); } }); }
};
function flashes(w, ms) { old.flashes(w, ms); fx = fx.filter(q => { q.t += ms / 1000; return q.t < q.d; }); for (const q of fx) if (V.see(q.x, q.y, 8)) FX[q.n](q, q.t / q.d, 1 - q.t / q.d); }
/* ---- 体に着けた物。頭の中心（1コマの絵を170とした所）は、コマごとに決めてある ---- */
const HEAD = { idle: [[92, 33], [92, 35], [92, 33], [91, 33]], run: [[109, 42], [107, 42], [110, 42], [111, 42], [109, 44], [111, 42]], jump: [[100, 38], [70, 52]], swing: [[103, 38], [66, 56, -.45], [110, 38], [109, 38]], hurt: [[64, 41, -.35]] }, U = .01458;
const own = id => id && V.IM['item/' + id];
function badge(id, x, y, k, flip, rot) { c.save(); c.translate(x * S, y * S); if (flip) c.scale(-1, 1); if (rot) c.rotate(rot); const a = V.IM['item/' + id]; c.drawImage(a.i, -24 * k, -24 * k, 48 * k, 48 * k); c.restore(); }
/* 頭の物ごとの [大きさ, 前へ, 下へ]（ます）。かんむりは上に、面は顔の前に、つばの広い物は大きく */
const FIT = { helm_bat: [.5, -.02, .05], hat_candle: [.42, .01, -.15], mask_crow: [.52, .02, -.01], hat_straw: [.5, .02, -.07], hat_miner: [.42, .02, -.06], crown_gold: [.34, 0, -.13], mask_fox: [.42, .06, -.02], hood_mist: [.5, -.02, .04], helm_horn: [.48, -.02, -.04], hat_wool: [.44, 0, -.02], helm_raptor: [.46, .02, -.03], helm_chitin: [.46, .03, -.03], helm_diver: [.5, .02, .02], hat_wizard: [.54, 0, -.18], circlet_star: [.36, 0, -.05], mask_bone: [.44, .03, 0], crown_king: [.44, .01, -.1], veil_queen: [.5, -.04, .06], helm_jaw: [.5, .03, 0], crown_sea: [.44, .01, -.09] };
/* ドット絵の人は頭が大きいので、位置と大きさを別に持つ（1コマ64の絵の、頭のてっぺん） */
const DOT = { idle: [2, 1, 2, 3], run: [2, 1, 3, 2, 1, 3], jump: [1, 3], swing: [3, 1, 4, 2], hurt: [3] }, DK = 1.7;
function worn(w, pose, fr, x, y) {
  const p = w.p, g = p.wear || {}, f = p.face < 0 ? -1 : 1, hd = (V.IM['char/player_swing'] || {}).hd, m = hd ? 1 : DK, q = FIT[g.head] || [.4, 0, 0];
  if (own(g.head)) {
    let X, Y, r = 0; if (hd) { const l = HEAD[pose] || HEAD.idle, h = l[Math.floor(fr) % l.length] || l[0]; X = (h[0] - 85) * U; Y = (170 - h[1]) * U; r = h[2] || 0; if (V.headAt) [X, Y, r] = V.headAt; } else { const l = DOT[pose] || DOT.idle; X = pose === 'hurt' ? -.2 : .1; Y = (64 - l[Math.floor(fr) % l.length] - 13) / S; r = pose === 'hurt' ? -.2 : 0; }
    badge(g.head, x + (X + q[1] * m) * f, y - Y + q[2] * m, q[0] * (hd ? 1 : 2.15), f < 0, r);
  }
  if (own(g.shield) && pose !== 'swing') badge(g.shield, x + f * (hd ? .3 : .38), y - (hd ? 1 : .55), hd ? .62 : .6, f < 0, 0);
}
function tools(w) {
  old.tools(w); const p = w.p, t = w.t; if (p.dead) return; const [x, y] = V.T(p), H = hand(w), id = p.hot[p.sel], F = p.fx || {};
  if (p.pairB && p.ball) { ribbon([H, [p.pairB.x, p.pairB.y]], 3, '130,130,138', 1); V.item(id, p.pairB.x, p.pairB.y, .7, -t * 6); }
  if (p.souls) light(() => { for (let k = 0; k < p.souls; k++) { const a = t * 3.2 + k * TAU / p.souls, X = x + Math.cos(a) * 2.1, Y = y - 1 + Math.sin(a) * 1.68; soft(X, Y, .45, '150,220,255', .7); soft(X, Y, .15, '240,250,255', 1); } });
  if (F.c_orbit) for (let k = 0; k < 3; k++) { const a = t * 4 + k * TAU / 3; V.item('stone', x + Math.cos(a) * 1.7, y - 1 + Math.sin(a) * 1.36, .34, a * 2); }
  if (p.mir > 0 && p.mirT > t) light(() => { for (let k = 0; k < p.mir; k++) { const a = t * 1.6 + k * TAU / 3, X = x + Math.cos(a) * 1.25; ribbon([[X - .1, y - 1.75], [X + .1, y - .5]], 12, '150,200,240', .26 + .12 * Math.sin(a)); } });
  if (p.ward > 0 && p.wardT > t) light(() => { soft(x, y - 1, 1.7, '130,200,255', .18 + .25 * p.ward / 45); for (let k = 0; k < 10; k++) { const q = at(x, y - 1, k * .63 + t, 1.25); soft(q[0], q[1], .4, '190,226,255', .2); } });
  if (p.airT > t) light(() => { for (let k = -2; k < 3; k++) soft(x + k * .22, y + .05, .3, '210,236,255', .3 + .1 * Math.sin(t * 5 + k)); });
  if (p.haste > t && Math.abs(p.vx) > 3) for (let k = 1; k < 4; k++) light(() => soft(x - Math.sign(p.vx) * k * .4, y - 1, .7, '150,220,255', .22 - k * .05));
  if (p.cheer > t) light(() => soft(x, y - 1, 1.3, '255,206,110', .14 + .05 * Math.sin(t * 6)));
  if (F.a_wind && p.wind > 8 || p.wind > 8) light(() => soft(x - p.face * .25, y - 1.1, .4 + p.wind / 90, '255,196,90', .3 + p.wind / 120));
  const L = {}; for (const f of w.foes) if (f.link && f.linkT > t && !f.dead) (L[f.link] = L[f.link] || []).push(f); for (const k in L) for (let i = 1; i < L[k].length; i++) { const a = L[k][i - 1], b = L[k][i]; ribbon([[a.x, mid(a)], [(a.x + b.x) / 2, (mid(a) + mid(b)) / 2 + .5], [b.x, mid(b)]], 5, '206,200,226', .7); }
}
function shot(w, s) { if (SHOT[s.k]) SHOT[s.k](w, s); else old.shot(w, s); }
function zones(w) { old.zones(w); for (const z of w.zones) if (ZONE[z.k] && V.see(z.x, z.y, z.r + 9)) ZONE[z.k](w, z, Math.min(1, (z.t - w.t) / .8)); }
/* 明るくする場所 */
const LAMP = { fire: 1, moon: 1.4, inkcut: 0, ring: .8, gate2: .8, sentry: .55, frost: .5 };
function lamps(w, put) { for (const z of w.zones) if (LAMP[z.k]) put(z.x, z.y - .4, LAMP[z.k]); if (w.p.fx && w.p.fx.s_beacon) put(w.p.x, w.p.y - 1, 1.5); }
Object.assign(SC, { init(v) { old.init(v); V = v; c = v.c; }, clear() { old.clear(); fx = []; }, on, flashes, tools, shot, zones, worn, lamps, own, SHOTS2: Object.keys(SHOT), ZONES2: Object.keys(ZONE), FX2: Object.keys(FX) });
})(window);
