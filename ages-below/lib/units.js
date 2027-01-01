/* モンスター・戦車・戦艦・ロボット・未来兵器を部品の組み合わせで描く。全部 右向き。
   UNITS.draw(ctx, 'dragon', {x, y, size, t, state:'idle'|'attack'|'hit'|'down', pal:'fire', v:{}}) */
(function (root) {
'use strict';
var TAU = Math.PI * 2, OUT = '#10121a';
function mix(a, b, k) {
  function n(h, i) { return parseInt(h.substr(1 + i * 2, 2), 16); }
  return '#' + [0, 1, 2].map(function (i) { return ('0' + Math.round(n(a, i) + (n(b, i) - n(a, i)) * k).toString(16)).slice(-2); }).join('');
}
function colors(p, metal) {
  if (metal) return { hi: mix(p[1], '#c8d0dc', .72), mid: mix(p[2], '#7c8698', .68), lo: mix(p[3], '#343a48', .68), ac: p[2], eye: p[1] };
  return { hi: mix(p[1], '#888888', .15), mid: mix(p[2], '#555555', .18), lo: p[3], ac: p[0], eye: p[0] };
}
function fill(c, col) { c.fillStyle = col; c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke(); }
function P(c, col, a) { c.beginPath(); for (var i = 0; i < a.length; i += 2) { if (i) c.lineTo(a[i], a[i + 1]); else c.moveTo(a[i], a[i + 1]); } c.closePath(); fill(c, col); }
function E(c, col, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry == null ? rx : ry), rot || 0, 0, TAU); fill(c, col); }
function R(c, col, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r || 2); else c.rect(x, y, w, h); fill(c, col); }
function L(c, col, w, a) { c.lineCap = 'round'; c.lineJoin = 'round'; [[OUT, w + 3.5], [col, w]].forEach(function (s) { c.beginPath(); for (var i = 0; i < a.length; i += 2) { if (i) c.lineTo(a[i], a[i + 1]); else c.moveTo(a[i], a[i + 1]); } c.strokeStyle = s[0]; c.lineWidth = s[1]; c.stroke(); }); }
function tube(c, col, w, x1, y1, ax, ay, bx, by, x2, y2) { c.lineCap = 'round'; [[OUT, w + 4], [col, w]].forEach(function (s) { c.beginPath(); c.moveTo(x1, y1); c.bezierCurveTo(ax, ay, bx, by, x2, y2); c.strokeStyle = s[0]; c.lineWidth = s[1]; c.stroke(); }); }
function eye(c, col, x, y, r) { E(c, col, x, y, r, r * .8); c.fillStyle = OUT; c.beginPath(); c.arc(x + r * .25, y, r * .38, 0, TAU); c.fill(); }
function lamp(c, col, x, y, r) { var g = c.createRadialGradient(x, y, 0, x, y, r * 2.6); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.6, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r * .55, 0, TAU); c.fill(); }
function horns(c, col, x, y, n, len) { for (var i = 0; i < n; i++) { var dx = (i - (n - 1) / 2) * 9; P(c, col, [x + dx - 4, y, x + dx - len * .45 + (i - (n - 1) / 2) * 4, y - len, x + dx + 4, y]); } }
function wing(c, k, x, y, a, sc, feather) {
  var f = Math.sin(a * TAU) * 24;
  if (feather) { for (var i = 4; i >= 0; i--) P(c, i % 2 ? k.hi : k.mid, [x, y, x - (30 + i * 13) * sc, y - (60 - i * 13 + f) * sc, x - (52 + i * 8) * sc, y - (34 - i * 14 + f * .7) * sc, x - 8, y + 10]); return; }
  P(c, k.lo, [x, y, x - 24 * sc, y - (68 + f) * sc, x - 82 * sc, y - (46 + f) * sc, x - 62 * sc, y - (30 + f * .6) * sc, x - 66 * sc, y - (6 + f * .4) * sc, x - 44 * sc, y - 14 * sc, x - 36 * sc, y + 8 * sc, x - 10, y + 10]);
  L(c, k.mid, 5, [x, y, x - 24 * sc, y - (68 + f) * sc, x - 82 * sc, y - (46 + f) * sc]);
}
function tracks(c, k, x, w, y, a) {
  R(c, '#262a34', x, y, w, 30, 15);
  var n = Math.max(2, Math.floor(w / 26));
  for (var i = 0; i < n; i++) { var cx = x + 16 + i * ((w - 32) / (n - 1)); E(c, k.lo, cx, y + 15, 11); L(c, k.hi, 2, [cx, y + 15, cx + Math.cos(a * TAU * 2) * 8, y + 15 + Math.sin(a * TAU * 2) * 8]); }
}

/* 座標は -100..100。地面は y=+80。a 繰り返しの位相、m 攻撃の伸び、v 変種 */
var U = {};
function def(id, metal, muzzle, fn) { U[id] = { id: id, metal: metal, muzzle: muzzle, fn: fn }; }

def('slime', false, [60, 30], function (c, k, a, m, v) {
  var s = 1 + Math.sin(a * TAU) * .07, w = 64 / s + m * 14, h = 100 * s - m * 24;
  c.beginPath(); c.moveTo(-w, 80); c.bezierCurveTo(-w - 8, 80 - h * .7, -w * .5, 80 - h, m * 20, 80 - h); c.bezierCurveTo(w * .7 + m * 20, 80 - h, w + 8 + m * 30, 80 - h * .6, w + m * 20, 80); c.closePath(); fill(c, k.mid);
  E(c, k.hi, -w * .38, 80 - h * .66, 13, 8, -.6);
  eye(c, '#fff', 8 + m * 20, 80 - h * .48, 9); eye(c, '#fff', 34 + m * 20, 80 - h * .48, 9);
  if (v.horn) horns(c, k.ac, 6 + m * 20, 80 - h + 4, v.horn, 28);
  if (v.crown) P(c, '#e8b83c', [-22, 80 - h, -26, 58 - h, -10, 70 - h, 2, 54 - h, 14, 70 - h, 30, 58 - h, 26, 80 - h]);
});
def('beast', false, [86, -8], function (c, k, a, m, v) {
  var s = Math.sin(a * TAU), heavy = v.heavy || 1, i;
  var nt = v.tail == null ? 1 : v.tail;
  for (var t = 0; t < nt; t++) { if (nt > 1) { var ta = Math.PI * (.98 + .52 * t / (nt - 1)) + s * .05, tx = -46 + Math.cos(ta) * 54, ty = 6 + Math.sin(ta) * 74; tube(c, t % 2 ? k.hi : k.mid, 10, -46, 6, -46 + Math.cos(ta - .5) * 24, 6 + Math.sin(ta - .5) * 30, -46 + Math.cos(ta + .3) * 40, 6 + Math.sin(ta + .3) * 54, tx, ty); E(c, k.ac, tx, ty, 6); } else if (v.horse) tube(c, k.ac, 11, -54, 0, -76, 0, -78, 24, -72 + s * 5, 48); else tube(c, k.mid, 9, -48, 6, -86, -8, -70, -20, -80, -40 + s * 8); }
  if (v.mane === 1 && !v.horse && nt === 1) E(c, k.lo, -80, -42 + s * 8, 8, 11);
  [[-42, 1, k.lo], [22, -1, k.lo], [-30, -1, k.mid], [36, 1, k.mid]].forEach(function (g) { L(c, g[2], 13 * heavy, [g[0], 18, g[0] + s * 10 * g[1], 48, g[0] + s * 18 * g[1], 76]); });
  if (v.wings) wing(c, k, -6, -14, a, 1, v.feather);
  E(c, k.mid, -10, 10, 50, 28 * heavy); E(c, k.hi, -16, 0, 30, 11);
  if (v.stripe) for (i = 0; i < 6; i++) P(c, k.lo, [-52 + i * 14, -12 + Math.abs(i - 2.5) * 3, -46 + i * 14, -14 + Math.abs(i - 2.5) * 3, -47 + i * 14, 18]);
  if (v.shell) { c.beginPath(); c.moveTo(-66, 20); c.bezierCurveTo(-62, -62, 40, -62, 46, 20); c.closePath(); fill(c, k.lo); for (i = 0; i < 3; i++) P(c, k.hi, [-46 + i * 26, -4, -36 + i * 26, -24, -22 + i * 26, -24, -14 + i * 26, -4, -24 + i * 26, 10, -38 + i * 26, 10]); }
  if (v.spikes) for (i = 0; i < 5; i++) P(c, k.ac, [-46 + i * 16, -12, -44 + i * 16, -34, -34 + i * 16, -16]);
  for (var h = (v.heads || 1) - 1; h >= 0; h--) {
    var hx = 46 + m * 16 - h * 8, hy = (v.horse ? -46 : v.shell ? 2 : -16) - h * 26 + s * 2;
    L(c, k.mid, 20, [26, 2, hx - 6, hy + 4]);
    if (v.horse) { L(c, k.mid, 22, [24, 0, hx - 8, hy + 4]); for (i = 0; i < 5; i++) P(c, k.ac, [12 + i * 7, -2 - i * 10, -4 + i * 7, -4 - i * 10 + s * 2, 20 + i * 6, -16 - i * 10]); }
    else if (v.mane) for (i = 0; i < 14; i++) { var an = i * TAU / 14; P(c, i % 2 ? k.lo : k.ac, [hx - 6 + Math.cos(an) * 14, hy + 2 + Math.sin(an) * 14, hx - 6 + Math.cos(an + .2) * 46, hy + 2 + Math.sin(an + .2) * 44, hx - 6 + Math.cos(an + .5) * 14, hy + 2 + Math.sin(an + .5) * 14]); }
    E(c, k.mid, hx, hy, 24, 21);
    if (v.snout) { E(c, k.hi, hx + 20, hy + 6, 13, 10); E(c, OUT, hx + 29, hy + 1, 4, 3); if (v.tusk) { P(c, '#f4f0e0', [hx + 14, hy + 10, hx + 22, hy + (v.tusk > 1 ? 36 : -8), hx + 22, hy + 10]); } }
    else P(c, k.mid, [hx + 10, hy - 8, hx + 40, hy + 1, hx + 36, hy + 10, hx + 8, hy + 8]);
    if (m > .3) P(c, k.lo, [hx + 10, hy + 9, hx + 34, hy + 22, hx + 6, hy + 19]);
    P(c, '#f4f0e0', [hx + 24, hy + 9, hx + 28, hy + 16, hx + 31, hy + 9]);
    if (v.shell) {} else if (v.ear) { E(c, k.lo, hx - 14, hy - 18, 7 * v.ear); E(c, k.mid, hx + 3, hy - 20, 7 * v.ear); }
    else { P(c, k.lo, [hx - 16, hy - 12, hx - 14, hy - 36, hx - 2, hy - 18]); P(c, k.mid, [hx - 6, hy - 16, hx + 2, hy - 40, hx + 10, hy - 16]); }
    eye(c, k.eye, hx + 10, hy - 6, 5);
    if (v.horn) horns(c, '#e8e0c8', hx + 4, hy - 18, v.horn, 26);
  }
});
def('dragon', false, [88, -40], function (c, k, a, m, v) {
  var s = Math.sin(a * TAU), i;
  tube(c, k.mid, 15, -30, 28, -70, 60, -90, 20 + s * 10, -96, -8 + s * 12);
  P(c, k.ac, [-92, -4 + s * 12, -104, -30 + s * 12, -84, -16 + s * 12]);
  if (!v.nowing) wing(c, k, -18, -10, a + .5, .85, v.feather);
  [[-28, k.lo], [20, k.lo], [-16, k.mid], [32, k.mid]].forEach(function (g) { L(c, g[1], 14, [g[0], 24, g[0] + 8, 52, g[0] + 2, 76]); P(c, '#e8e0c8', [g[0] + 4, 72, g[0] + 16, 80, g[0], 80]); });
  E(c, k.mid, -6, 20, 40, 30); E(c, k.hi, 6, 30, 26, 17);
  for (var h = (v.heads || 1) - 1; h >= 0; h--) {
    var hx = 48 + m * 14 - h * 30, hy = -44 - h * 12 + s * 4 + h * h * 2;
    tube(c, h ? k.lo : k.mid, 18, 14, 10, 44, -4, 16, hy + 14, hx - 6, hy + 4);
    P(c, k.mid, [hx - 16, hy - 6, hx - 2, hy - 16, hx + 24, hy - 8, hx + 42, hy, hx + 40, hy + 7, hx + 6, hy + 8, hx - 10, hy + 14]);
    if (m > .2) P(c, k.lo, [hx + 2, hy + 9, hx + 36, hy + 20, hx + 8, hy + 20]);
    for (i = 0; i < 4; i++) P(c, '#f4f0e0', [hx + 12 + i * 7, hy + 7, hx + 15 + i * 7, hy + 13, hx + 18 + i * 7, hy + 7]);
    horns(c, '#e8e0c8', hx - 4, hy - 10, v.horn || 2, 22); eye(c, k.eye, hx + 10, hy - 5, 5);
  }
  if (v.spikes !== 0) for (i = 0; i < 4; i++) P(c, k.ac, [-34 + i * 13, -4, -32 + i * 13, -22, -23 + i * 13, -8]);
});
def('serpent', false, [86, -30], function (c, k, a, m, v) {
  var pts = [], i;
  for (i = 0; i <= 22; i++) { var u = i / 22; pts.push([-86 + u * 140 + m * u * 20, 52 + Math.sin(u * 9 + a * TAU) * 18 * (1 - u * .5) - Math.pow(u, 3) * 82]); }
  for (i = 0; i < 22; i++) { var w = 6 + Math.sin(Math.min(1, i / 16) * Math.PI / 2) * 18; L(c, i % 2 ? k.mid : k.hi, w, [pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]]); if (v.fins && i % 3 === 0) P(c, k.ac, [pts[i][0] - 4, pts[i][1] - w / 2, pts[i][0] - 10, pts[i][1] - w / 2 - 16, pts[i][0] + 6, pts[i][1] - w / 2]); }
  var h = pts[22];
  if (v.hood) E(c, k.lo, h[0] - 8, h[1] + 8, 20, 30, -.4);
  E(c, k.mid, h[0] + 8, h[1], 22, 15, .1); eye(c, k.eye, h[0] + 14, h[1] - 5, 5);
  if (m > .2) P(c, k.lo, [h[0] + 14, h[1] + 8, h[0] + 34, h[1] + 16, h[0] + 8, h[1] + 16]);
  L(c, '#e0303c', 2, [h[0] + 28, h[1] + 4, h[0] + 40, h[1] + 7, h[0] + 46, h[1] + 3]);
  if (v.horn) horns(c, '#e8e0c8', h[0], h[1] - 10, v.horn, 22);
});
def('bird', false, [78, -14], function (c, k, a, m, v) {
  var y = Math.sin(a * TAU) * 7, i;
  wing(c, k, 2, -8 + y, a, 1, !v.bat);
  if (v.tail) for (i = 0; i < 4; i++) L(c, i % 2 ? k.ac : k.mid, 6, [-30, 12 + y, -60 - i * 6, 26 + i * 12 + y, -92 + i * 4, 22 + i * 18 + Math.sin(a * TAU + i) * 8]);
  E(c, k.mid, 0, 8 + y, 34, 22, -.15); E(c, k.hi, 8, 16 + y, 20, 10);
  E(c, k.mid, 36 + m * 14, -14 + y, 18, 17);
  if (v.bat) { P(c, k.lo, [26, -26 + y, 26, -54 + y, 40, -30 + y]); P(c, k.mid, [38, -30 + y, 50, -52 + y, 52, -24 + y]); }
  else P(c, '#e8b83c', [50 + m * 14, -18 + y, 78 + m * 14, -10 + y, 50 + m * 14, -4 + y]);
  eye(c, k.eye, 42 + m * 14, -18 + y, 5);
  L(c, '#d0a040', 4, [-4, 28 + y, -8, 48 + y]); L(c, '#d0a040', 4, [12, 28 + y, 12, 48 + y]);
  if (v.horn) horns(c, k.ac, 34 + m * 14, -28 + y, v.horn, 22);
  wing(c, k, 16, -2 + y, a, .55, !v.bat);
});
def('insect', false, [82, 8], function (c, k, a, m, v) {
  var s = Math.sin(a * TAU * 2);
  if (v.wings) { c.save(); c.globalAlpha *= .55; E(c, '#dff4ff', -18, -34 + s * 8, 46, 14, -.5); E(c, '#dff4ff', 8, -36 - s * 8, 40, 12, -1.1); c.restore(); }
  for (var i = 0; i < (v.legs || 3); i++) { var x = -34 + i * 26, d = i % 2 ? 1 : -1; L(c, k.lo, 6, [x, 20, x - 14 + s * 6 * d, 40, x - 22 + s * 10 * d, 78]); }
  if (v.sting) { L(c, k.mid, 11, [-62, 4, -84, -28, -62, -54, -30, -52]); P(c, k.ac, [-32, -60, -6, -42, -30, -44]); }
  E(c, k.mid, -36, 8, 36, 27, -.2); E(c, k.lo, -50, 6, 4, 24); E(c, k.lo, -30, 8, 4, 26);
  E(c, k.mid, 6, 14, 24, 20); E(c, k.hi, 36 + m * 10, 12, 20, 17);
  L(c, k.lo, 5, [44 + m * 10, 20, 68 + m * 18, 16, 74 + m * 18, 28 - m * 14]); L(c, k.lo, 5, [46 + m * 10, 14, 70 + m * 18, 0, 80 + m * 18, -4 + m * 14]);
  eye(c, k.eye, 40 + m * 10, 6, 6); eye(c, k.eye, 50 + m * 10, 12, 4);
  L(c, k.lo, 2.5, [38, -2, 46, -26, 62, -32]);
  if (v.horn) P(c, k.lo, [40, -4, 76 + m * 14, -46, 54, 0]);
});
def('spider', false, [70, 20], function (c, k, a, m) {
  var s = Math.sin(a * TAU);
  for (var i = 0; i < 4; i++) { var d = (i % 2 ? 1 : -1) * s * 6; L(c, k.lo, 6, [-10 + i * 8, 14, -74 + i * 16, -26 + d, -92 + i * 22, 78]); L(c, k.mid, 6, [2 + i * 8, 18, 10 + i * 24 + m * 8, -30 - d, 18 + i * 25, 78]); }
  E(c, k.mid, -26, 8, 36, 30); P(c, k.ac, [-28, -10, -18, 6, -28, 22, -38, 6]);
  E(c, k.hi, 26 + m * 12, 18, 22, 19);
  [[30, 10, 5], [42, 12, 5], [36, 2, 3], [46, 4, 3]].forEach(function (e) { eye(c, k.eye, e[0] + m * 12, e[1], e[2]); });
  P(c, '#f4f0e0', [34 + m * 12, 30, 38 + m * 12, 46, 42 + m * 12, 30]);
});
def('golem', false, [84, 4], function (c, k, a, m, v) {
  var s = Math.sin(a * TAU) * 3;
  R(c, k.lo, -34, 40, 24, 40, 5); R(c, k.lo, 14, 40, 24, 40, 5);
  P(c, k.lo, [-44, -28 + s, -66, -16, -72, 40, -50, 44, -46, 4, -30, -6]);
  P(c, k.mid, [-42, -36 + s, 40, -40 + s, 46, -2, 24, 46 + s, -28, 46 + s, -46, 0]);
  P(c, k.hi, [-32, -28 + s, -2, -30 + s, -10, -6, -36, -2]);
  R(c, k.mid, -12, -64 + s, 36, 28, 8); lamp(c, k.eye, 6, -51 + s, 4); lamp(c, k.eye, 18, -51 + s, 4);
  lamp(c, k.ac, 0, 4 + s, 9);
  P(c, k.mid, [30, -28 + s, 54, -30, 68 + m * 26, -m * 12, 56 + m * 26, 12 - m * 12]);
  R(c, k.hi, 54 + m * 26, -10 - m * 12, 34, 34, 8);
  if (v.spikes) { horns(c, k.ac, -20, -36 + s, 3, 24); horns(c, k.ac, 32, -40 + s, 2, 20); }
});
def('ghost', false, [70, -10], function (c, k, a, m, v) {
  var y = Math.sin(a * TAU) * 9;
  c.save(); c.globalAlpha *= .85; c.beginPath(); c.moveTo(-40, -4 + y); c.bezierCurveTo(-40, -76 + y, 46, -76 + y, 46, -6 + y);
  c.quadraticCurveTo(48, 30 + y, 34, 56 + y); c.quadraticCurveTo(24, 34 + y, 12, 62 + y); c.quadraticCurveTo(0, 38 + y, -20, 68 + y); c.quadraticCurveTo(-24, 40 + y, -58, 60 + y); c.quadraticCurveTo(-40, 30 + y, -40, -4 + y); fill(c, k.mid); c.restore();
  E(c, OUT, -2 + m * 8, -24 + y, 8, 12); E(c, OUT, 24 + m * 8, -24 + y, 8, 12); lamp(c, k.eye, m * 8, -22 + y, 3); lamp(c, k.eye, 26 + m * 8, -22 + y, 3);
  E(c, OUT, 14 + m * 8, 4 + y, 7, 6 + m * 10);
  L(c, k.hi, 9, [34, 4 + y, 56 + m * 18, -6 + y, 70 + m * 18, 6 + y]);
  if (v.hood) P(c, k.lo, [-46, -10 + y, -30, -66 + y, 6, -86 + y, 46, -62 + y, 52, -6 + y, 36, -44 + y, 6, -58 + y, -28, -40 + y]);
  if (v.scythe) { L(c, '#8a6a40', 6, [52 + m * 18, 50 + y, 78 + m * 8, -60 + y]); P(c, '#d8e0ec', [78, -60 + y, 36, -76 + y, 22, -46 + y, 46, -62 + y]); }
});
def('humanoid', false, [74, -6], function (c, k, a, m, v) {
  var s = Math.sin(a * TAU), skel = v.bone, body = skel ? '#e8e0cc' : k.mid, back = skel ? '#a8a08c' : k.lo, big = v.heavy || 1, i;
  if (v.wings) wing(c, k, -12, -28, a, .9, v.feather);
  if (v.tail) L(c, body, 7, [-10, 22, -40, 46, -64, 30 + s * 6]);
  L(c, back, 13 * big, [-8, 26, -18 - s * 6, 52, -24 - s * 10, 78]); L(c, back, 11 * big, [-10, -26, -34, -4, -30, 20]);
  if (skel) { L(c, body, 6, [0, 26, 2, -28]); for (i = 0; i < 4; i++) L(c, body, 4, [-16 + i, -22 + i * 9, 2, -26 + i * 9, 20 - i, -20 + i * 9]); E(c, body, 0, 26, 16, 8); }
  else { P(c, body, [-20 * big, -32, 24 * big, -32, 14 * big, 28, -12 * big, 28]); R(c, k.lo, -15 * big, 20, 31 * big, 11, 3); }
  L(c, body, 13 * big, [8, 26, 18 + s * 6, 52, 22 + s * 10, 78]);
  if (v.nohead) { E(c, k.lo, 2, -34, 11 * big, 5); lamp(c, k.eye, 2, -40, 7); lamp(c, k.ac, 4, -52, 4); }
  else E(c, body, 8, -50, 20 * big, 19);
  if (v.nohead) {}
  else if (v.oneEye) eye(c, '#fff', 16, -52, 9);
  else if (skel) { E(c, OUT, 10, -52, 5, 6); E(c, OUT, 23, -52, 4, 5); lamp(c, k.eye, 11, -52, 2); }
  else { eye(c, k.eye, 12, -53, 5); eye(c, k.eye, 25, -53, 4); }
  if (!v.nohead) L(c, OUT, 1, [12, -40, 24, -40]);
  if (v.wrap) for (i = 0; i < 6; i++) L(c, k.hi, 3, i < 2 ? [-9, -58 + i * 14, 25, -62 + i * 14] : [-17, -40 + i * 12, 18, -46 + i * 12]);
  if (v.hair) P(c, k.lo, [-12, -56, 6, -72, 28, -62, 8, -58, -2, -40, -14, 4, -30, 12]);
  if (v.ears) P(c, body, [-8, -56, -38, -70, -6, -44]);
  if (v.tusk) { P(c, '#f4f0e0', [12, -38, 16, -50, 19, -38]); P(c, '#f4f0e0', [23, -39, 27, -49, 29, -39]); }
  if (v.horn) horns(c, '#e8e0c8', 8, -64, v.horn, 26);
  var hx = 46 + m * 24, hy = -6 - m * 8;
  if (v.weapon === 'sword') P(c, '#dfe8f5', [hx - 3, hy - 4, hx + 18 + m * 30, hy - 58 + m * 44, hx + 7, hy + 4]);
  if (v.weapon === 'axe') { L(c, '#8a6a40', 6, [hx - 6, hy + 14, hx + 14 + m * 24, hy - 50 + m * 34]); P(c, '#b8c4d4', [hx + 14 + m * 24, hy - 50 + m * 34, hx + 42 + m * 20, hy - 44 + m * 34, hx + 26 + m * 20, hy - 20 + m * 34]); }
  if (v.weapon === 'club') { L(c, '#8a6a40', 10, [hx, hy, hx + 16 + m * 26, hy - 40 + m * 30]); E(c, '#96702c', hx + 20 + m * 28, hy - 50 + m * 32, 15, 19, .5 + m); }
  if (v.weapon === 'staff') { L(c, '#8a6a40', 5, [hx - 4, hy + 40, hx + 8, hy - 46]); lamp(c, k.ac, hx + 9, hy - 52, 8); }
  L(c, body, 12 * big, [14, -26, 34 + m * 10, -8, hx, hy]); E(c, body, hx, hy, 8 * big);
  if (v.cape) P(c, k.lo, [-14, -32, -52 - s * 6, 56, -20, 46, -6, -20]);
});
def('plant', false, [78, -30], function (c, k, a, m, v) {
  var s = Math.sin(a * TAU) * 6, i, an;
  for (i = 0; i < 5; i++) L(c, '#3c7c2c', 7, [0, 68, (i - 2) * 30, 58 - (i % 2) * 14, (i - 2) * 42 + s, 80]);
  L(c, '#4c9c3c', 15, [0, 68, -16 + s, 30, 8, 0, 20 + s + m * 24, -26]);
  P(c, '#58b83c', [-6, 30, -52, 14 + s, -46, 40, -8, 40]); P(c, '#58b83c', [6, 10, 56, 18 - s, 40, 38, 4, 20]);
  var x = 28 + s + m * 24, y = -38, o = .25 + m * .5;
  c.beginPath(); c.moveTo(x, y); c.arc(x, y, 30, o, TAU - o); c.closePath(); fill(c, k.mid);
  for (i = 0; i < 5; i++) { an = o + i * .08; P(c, '#f4f0e0', [x + Math.cos(an) * (8 + i * 4), y + Math.sin(an) * (8 + i * 4), x + Math.cos(an - .12) * (13 + i * 4), y + Math.sin(an - .12) * (13 + i * 4), x + Math.cos(an + .12) * (13 + i * 4), y + Math.sin(an + .12) * (13 + i * 4)]); }
  E(c, k.hi, x - 8, y - 16, 7, 5); E(c, k.ac, x - 14, y + 8, 5);
  if (v.spikes) for (i = 0; i < 6; i++) { an = 2.2 + i * .55; P(c, k.lo, [x + Math.cos(an) * 28, y + Math.sin(an) * 28, x + Math.cos(an + .1) * 46, y + Math.sin(an + .1) * 46, x + Math.cos(an + .25) * 28, y + Math.sin(an + .25) * 28]); }
});
def('fish', false, [80, 0], function (c, k, a, m, v) {
  var s = Math.sin(a * TAU) * 12, y = Math.sin(a * TAU + 1) * 5;
  P(c, k.lo, [-46, y, -84, -28 + s, -70, y + s * .5, -86, 26 + s]);
  P(c, k.ac, [-10, -30 + y, 2, -60 + y, 24, -26 + y]);
  E(c, k.mid, 4, y, 56, 32); E(c, k.hi, 4, 12 + y, 40, 15);
  eye(c, '#fff', 34, -10 + y, 9);
  P(c, OUT, [60, y - 2, 28 + m * 6, 8 + y, 58, 14 + m * 16 + y]);
  for (var i = 0; i < 4; i++) P(c, '#f4f0e0', [34 + i * 6, 7 + y - i * 2.4, 37 + i * 6, 14 + y - i * 2, 40 + i * 6, 5 + y - i * 2.4]);
  P(c, k.lo, [-6, 14 + y, -20, 42 + y - s * .5, 12, 24 + y]);
  if (v.horn) P(c, '#e8e0c8', [52, -16 + y, 98 + m * 10, -30 + y, 56, -6 + y]);
  if (v.lure) { L(c, k.mid, 3, [28, -26 + y, 52, -66 + y, 74, -44 + y]); lamp(c, k.eye, 74, -44 + y, 6); }
});
def('tentacle', false, [70, -6], function (c, k, a, m, v) {
  for (var i = 0; i < 7; i++) {
    var x = -36 + i * 12, ph = a * TAU + i;
    tube(c, i % 2 ? k.lo : k.mid, 11, x, 16, x - 24 + Math.sin(ph) * 14, 46, x + 10 + (i - 3) * 14, 58, x + (i - 3) * 20 + Math.cos(ph) * 10 + (i > 4 ? m * 34 : 0), 76 - (i > 4 ? m * 70 : 0));
  }
  E(c, k.mid, -4, -22 + Math.sin(a * TAU) * 4, 44, 50); E(c, k.hi, -20, -46, 12, 18, .4);
  if (v.oneEye) eye(c, '#fff', 14, -10, 18); else { eye(c, k.eye, 4, -4, 10); eye(c, k.eye, 30, -6, 9); }
});
def('eyeball', false, [62, 0], function (c, k, a, m, v) {
  var y = Math.sin(a * TAU) * 9;
  for (var i = 0; i < (v.stalks || 0); i++) { var an = -2.7 + i * .55, x2 = Math.cos(an) * 78, y2 = Math.sin(an) * 72 + y + Math.sin(a * TAU + i) * 6; L(c, k.mid, 7, [Math.cos(an) * 36, Math.sin(an) * 36 + y, x2, y2]); eye(c, '#fff', x2, y2, 9); }
  if (v.wings) wing(c, k, -34, y, a, .8);
  E(c, k.mid, 0, y, 48, 46); E(c, '#f4f0e8', 10, y, 32, 30); E(c, k.ac, 20 + m * 6, y, 17, 19); E(c, OUT, 24 + m * 8, y, 7, 12);
});
def('mimic', false, [70, 20], function (c, k, a, m) {
  var o = 8 + Math.max(0, Math.sin(a * TAU)) * 8 + m * 34, i;
  R(c, '#7a4a1c', -56, 24, 112, 52, 4); R(c, '#d8a62c', -56, 24, 112, 10); R(c, '#d8a62c', -46, 24, 10, 52); R(c, '#d8a62c', 36, 24, 10, 52);
  P(c, '#300810', [-52, 24, 56, 24, 56, 24 - o, -52, 20]);
  c.save(); c.translate(-56, 24); c.rotate(-o / 90); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(56, -54, 112, 0); c.closePath(); fill(c, '#90581f'); R(c, '#d8a62c', 0, -7, 112, 8);
  for (i = 0; i < 8; i++) P(c, '#f4f0e0', [6 + i * 13, 0, 12 + i * 13, 14, 18 + i * 13, 0]);
  eye(c, k.eye, 66, -16, 9); eye(c, k.eye, 90, -14, 7); c.restore();
  for (i = 0; i < 8; i++) P(c, '#f4f0e0', [-48 + i * 13, 25, -42 + i * 13, 12, -36 + i * 13, 25]);
  L(c, '#d8405c', 9, [0, 24, 46, 30 + m * 6, 70 + m * 18, 48 - m * 20]);
});

/* ---- 機械 ---- */
def('tank', true, [96, -8], function (c, k, a, m, v) {
  var rec = m * 14, y = v.hover ? -12 + Math.sin(a * TAU) * 4 : 0, guns = v.guns || 1, i;
  if (v.hover) { P(c, k.lo, [-70, 46 + y, 70, 46 + y, 56, 62 + y, -58, 62 + y]); for (i = -1; i <= 1; i++) lamp(c, k.eye, i * 40, 68 + y, 7); }
  else if (v.legs) for (i = 0; i < 4; i++) L(c, k.lo, 11, [-46 + i * 30, 36, -74 + i * 48, 26 + Math.sin(a * TAU + i * 2) * 8, -78 + i * 52, 78]);
  else tracks(c, k, -76, 152, 48, a);
  P(c, k.mid, [-74, 30 + y, -56, 12 + y, 58, 12 + y, 80, 30 + y, 70, 50 + y, -68, 50 + y]);
  R(c, k.hi, -54, 16 + y, 50, 8, 2);
  var tw = v.heavy ? 1.3 : 1;
  for (var g = 0; g < guns; g++) { var gy = -10 + g * 11 - (guns - 1) * 5 + y, len = (v.long || 1) * 78; R(c, k.lo, 16 - rec, gy, len, v.heavy ? 11 : 8, 2); R(c, k.mid, 8 - rec + len, gy - 2, 12, v.heavy ? 15 : 12, 2); if (v.rail) for (i = 0; i < 4; i++) lamp(c, k.eye, 30 + i * 14 - rec, gy + 4, 2.4); }
  P(c, k.mid, [-38 * tw, 14 + y, -30 * tw, -20 + y, 18 * tw, -22 + y, 36 * tw, -4 + y, 34 * tw, 14 + y]);
  R(c, k.hi, -18, -32 + y, 22, 11, 3); L(c, k.lo, 2.5, [-26, -20 + y, -40, -62 + y]); lamp(c, k.eye, 16, -12 + y, 3);
  if (v.pods) { R(c, k.lo, -44, -50 + y, 40, 24, 3); for (i = 0; i < 6; i++) E(c, k.ac, -36 + (i % 3) * 13, -44 + Math.floor(i / 3) * 12 + y, 4); }
});
def('ship', true, [70, -12], function (c, k, a, m, v) {
  var y = Math.sin(a * TAU) * 3, rec = m * 7, i, j;
  if (v.sub) {
    E(c, k.mid, 0, 34 + y, 90, 24); R(c, k.mid, -18, -4 + y, 36, 22, 6); R(c, k.lo, -2, -28 + y, 4, 26); P(c, k.lo, [-80, 34 + y, -98, 14 + y, -92, 34 + y, -98, 54 + y]); for (i = 0; i < 4; i++) lamp(c, k.eye, 10 + i * 20, 32 + y, 3);
    return;
  }
  if (v.carrier) { P(c, k.mid, [-92, 18 + y, 92, 18 + y, 74, 54 + y, -82, 54 + y]); R(c, k.lo, -96, 8 + y, 192, 11, 2); R(c, k.hi, -46, -26 + y, 30, 34, 3); R(c, k.lo, -38, -40 + y, 14, 14); for (i = 0; i < 3; i++) P(c, k.hi, [4 + i * 30, 6 + y, 30 + i * 30, 1 + y, 14 + i * 30, -5 + y]); }
  else {
    P(c, k.mid, [-92, 16 + y, 74, 16 + y, 98, 6 + y, 76, 52 + y, -80, 52 + y]); R(c, k.lo, -80, 40 + y, 156, 8, 2);
    R(c, k.hi, -26, -10 + y, 44, 28, 3); R(c, k.mid, -16, -32 + y, 24, 24, 3); L(c, k.lo, 3, [-4, -32 + y, -4, -66 + y]); L(c, k.lo, 2, [-18, -54 + y, 10, -54 + y]);
    if (v.funnel !== 0) R(c, k.lo, -46, -20 + y, 14, 28, 2);
    var pos = [[48, 2], [26, -12], [-62, 2], [-44, 4]];
    for (i = 0; i < (v.turrets || 3); i++) {
      var q = pos[i], d = q[0] < 0 ? -1 : 1, gx = q[0] + (d > 0 ? 8 - rec : -40 + rec);
      if (!v.missile) { R(c, k.lo, gx, q[1] + 2 + y, 32, 4); R(c, k.lo, gx, q[1] + 9 + y, 32, 4); R(c, k.hi, q[0] - 11, q[1] + y, 22, 15, 5); }
      else for (j = 0; j < 4; j++) R(c, k.ac, q[0] - 12 + j * 7, q[1] + 6 + y, 5, 9);
    }
  }
  c.fillStyle = 'rgba(160,210,255,.55)';
  for (i = 0; i < 9; i++) { c.beginPath(); c.ellipse(-90 + i * 22 + ((a * 22) % 22), 56 + y * .4, 11, 3.4, 0, 0, TAU); c.fill(); }
});
def('spaceship', true, [96, 4], function (c, k, a, m, v) {
  var y = Math.sin(a * TAU) * 4, i, len = v.len || 1, n = v.engines || 3;
  if (v.shape === 'saucer') { E(c, k.mid, 0, 8 + y, 90, 24); E(c, k.hi, 0, -8 + y, 40, 24); E(c, k.lo, 0, 24 + y, 46, 10); for (i = 0; i < 7; i++) lamp(c, i % 2 ? k.eye : k.ac, -66 + i * 22, 10 + y, 3); return; }
  for (i = 0; i < n; i++) { var ey = (i - (n - 1) / 2) * 15 + y; lamp(c, k.eye, -84 * len - 4, ey, 8 + Math.sin(a * TAU * 6 + i) * 1.6); R(c, k.lo, -86 * len, ey - 6, 14, 12, 2); }
  if (v.shape === 'fighter') { P(c, k.lo, [-30, 2 + y, -76, -46 + y, -48, -46 + y, 22, y]); P(c, k.mid, [-72 * len, -14 + y, 10, -14 + y, 92, 4 + y, 10, 18 + y, -72 * len, 16 + y]); E(c, k.ac, 26, -8 + y, 18, 8); P(c, k.hi, [-20, 8 + y, -68, 56 + y, -40, 54 + y, 34, 10 + y]); return; }
  P(c, k.mid, [-84 * len, -22 + y, -20, -30 + y, 96 * len, y, 96 * len, 10 + y, -20, 32 + y, -84 * len, 24 + y]);
  P(c, k.hi, [-60 * len, -22 + y, -24, -26 + y, 60, -6 + y, -58 * len, -6 + y]);
  R(c, k.mid, -52, -46 + y, 36, 24, 4); R(c, k.lo, -44, -58 + y, 18, 12, 2); R(c, k.lo, -30, 26 + y, 60, 12, 4);
  for (i = 0; i < (v.turrets == null ? 3 : v.turrets); i++) { var x = -4 + i * 22; R(c, k.lo, x - m * 6 + 4, -22 + i * 4 + y, 26, 4); R(c, k.hi, x - 8, -26 + i * 4 + y, 16, 10, 4); }
  for (i = 0; i < 11; i++) lamp(c, k.eye, -66 * len + i * 12, 10 + y, 1.6);
  if (v.cannon) { R(c, k.lo, 62, 2 + y, 36, 12, 2); lamp(c, k.ac, 98, 8 + y, 3 + m * 12); }
});
def('robot', true, [86, -10], function (c, k, a, m, v) {
  var s = Math.sin(a * TAU) * 3, w = v.heavy ? 1.35 : v.light ? .72 : 1, i;
  if (v.wings) [-1, 0, 1].forEach(function (j) { P(c, j ? k.lo : k.mid, [-18, -24 + s, -80 - Math.abs(j) * 6, -56 + j * 24 + s, -70, -40 + j * 24 + s, -16, -10 + s]); });
  if (v.jet) { lamp(c, k.eye, -38, 12 + s, 9); R(c, k.lo, -40, -34 + s, 20, 42, 5); }
  if (v.legs === 4) for (i = 0; i < 4; i++) L(c, k.lo, 11, [-20 + i * 14, 26, -66 + i * 44, 34 + Math.sin(a * TAU + i * 1.7) * 8, -70 + i * 48, 78]);
  else if (v.tread) { P(c, k.lo, [-14, 20, 16, 20, 28, 54, -26, 54]); tracks(c, k, -46, 92, 50, a); }
  else [[-22, k.lo], [8, k.mid]].forEach(function (g, j) { L(c, g[1], 16 * w, [g[0] + 6, 22, g[0] - 2 + (j ? 1 : -1) * s * 2, 48]); R(c, g[1], g[0] - 14, 40, 22 * w, 34, 4); R(c, k.hi, g[0] - 16, 70, 34 * w, 11, 3); });
  L(c, k.lo, 13 * w, [-26 * w, -20 + s, -44 * w, 6, -38 * w, 26]);
  if (v.cannon) { R(c, k.lo, -36, -70 + s, 80, 13, 3); R(c, k.mid, 36 - m * 10, -73 + s, 14, 19, 3); }
  P(c, k.mid, [-32 * w, -36 + s, 34 * w, -36 + s, 22 * w, 8 + s, -20 * w, 8 + s]); R(c, k.lo, -16 * w, 8 + s, 32 * w, 20, 4);
  P(c, k.hi, [-22 * w, -32 + s, 4 * w, -32 + s, 0, -12 + s, -18 * w, -14 + s]); lamp(c, k.eye, 8, -18 + s, 6);
  R(c, k.mid, -10, -60 + s, 24, 22, 6); R(c, k.ac, 2, -52 + s, 14, 6, 2);
  if (v.horn) { L(c, '#e8c860', 3, [6, -60 + s, -8, -84 + s]); L(c, '#e8c860', 3, [8, -60 + s, 26, -82 + s]); }
  E(c, k.hi, -28 * w, -30 + s, 12 * w); E(c, k.mid, 28 * w, -30 + s, 14 * w);
  if (v.pods) [-1, 1].forEach(function (d) { R(c, k.lo, d * 34 * w - 13, -58 + s, 26, 20, 3); for (var j = 0; j < 4; j++) E(c, k.ac, d * 34 * w - 6 + (j % 2) * 12, -53 + Math.floor(j / 2) * 9 + s, 3); });
  var hx = 46 + m * 14, hy = -8 - m * 6;
  L(c, k.mid, 13 * w, [28 * w, -28 + s, 32 * w + m * 8, -2, hx, hy]);
  if (v.arm === 'blade') { c.save(); c.translate(hx, hy); c.rotate(-1.15 + m * 1.5); lamp(c, k.ac, 0, -34, 8); R(c, k.ac, -4, -76, 8, 70, 4); R(c, k.lo, -7, -8, 14, 16, 3); c.restore(); }
  else if (v.arm === 'fist') R(c, k.hi, hx - 10 + m * 20, hy - 14, 30, 30, 7);
  else if (v.arm === 'drill') P(c, k.hi, [hx - 4, hy - 16, hx + 46 + m * 10, hy, hx - 4, hy + 16]);
  else { R(c, k.lo, hx - 12 - m * 8, hy - 9, 50, 17, 3); R(c, k.mid, hx + 30 - m * 8, hy - 6, 14, 11, 2); }
  if (v.shield) P(c, k.hi, [-52 * w, -28, -28 * w, -28, -26 * w, 24, -40 * w, 40, -54 * w, 22]);
});
def('drone', true, [66, 10], function (c, k, a, m, v) {
  var y = Math.sin(a * TAU) * 8, spin = Math.abs(Math.cos(a * TAU * 4)) * 26 + 6, n = v.rotors == null ? 2 : v.rotors;
  if (n) [-1, 1].forEach(function (d) { L(c, k.lo, 6, [d * 26, y, d * 56, -20 + y]); E(c, k.hi, d * 56, -26 + y, spin, 3.5); });
  else lamp(c, k.ac, 0, 40 + y, 8);
  E(c, k.mid, 0, y, 38, 24); E(c, k.hi, -8, -10 + y, 18, 9); lamp(c, k.eye, 22 + m * 4, 2 + y, 7);
  R(c, k.lo, 4, 18 + y, 44 - m * 8, 9, 2);
  if (v.sphere) { E(c, k.lo, 0, y, 14); lamp(c, k.eye, 4, y, 6); }
});
def('turret', true, [88, -16], function (c, k, a, m, v) {
  P(c, k.lo, [-44, 80, -28, 28, 28, 28, 44, 80]); R(c, k.mid, -34, 20, 68, 14, 4);
  var rec = m * 12;
  for (var i = 0; i < (v.guns || 2); i++) { var y = -26 + i * 14; R(c, k.lo, 16 - rec, y, 68, 9, 2); R(c, k.mid, 76 - rec, y - 2, 12, 13, 2); }
  c.beginPath(); c.arc(0, 0, 34, Math.PI * .75, Math.PI * 2.25); c.closePath(); fill(c, k.mid); E(c, k.hi, -10, -12, 12, 9); lamp(c, k.eye, 14, -6, 7);
  if (v.dish) { L(c, k.lo, 4, [-14, -28, -24, -52]); E(c, k.hi, -26, -60, 20, 10, -.5); }
});
def('walker', true, [80, -30], function (c, k, a, m, v) {
  var s = Math.sin(a * TAU) * 6, n = v.legs || 2;
  for (var i = 0; i < n; i++) { var x = n === 2 ? -20 + i * 40 : -48 + i * (96 / (n - 1)); L(c, i % 2 ? k.mid : k.lo, 11, [x * .4, -6, x - 30, 22 + (i % 2 ? s : -s), x + 8, 76]); R(c, k.hi, x - 6, 70, 30, 10, 3); }
  if (v.pods) R(c, k.lo, -40, -68, 34, 22, 4);
  P(c, k.mid, [-44, -44, 26, -52, 54, -30, 40, -4, -34, -2]); R(c, k.hi, -30, -40, 34, 14, 4); lamp(c, k.eye, 32, -30, 7);
  R(c, k.lo, 26 - m * 10, -18, 56, 9, 2);
});

var SHOT = /fire_ball|fire_breath|light_beam|bolt_rail|tracer|muzzle|ki_blast|wind_blades|ice_shards|missile|arrow|slash_wave/;
function draw(ctx, id, o) {
  var u = U[id]; if (!u) return;
  var t = o.t || 0, st = o.state || 'idle', v = o.v || {}, s = (o.size || 100) / 100;
  var all = (root.VFX && root.VFX.PAL) || {}, p = all[o.pal || 'nature'] || ['#ffffff', '#99dd99', '#44aa44', '#114422'];
  var k = colors(p, u.metal), m = 0, dx = 0, alpha = 1, a = t % 1;
  if (st === 'attack') m = t < .25 ? -(t / .25) * .3 : t < .42 ? (t - .25) / .17 : Math.max(0, 1 - (t - .42) / .5);
  if (st === 'hit') dx = -14 * Math.sin(Math.min(1, t * 3) * Math.PI) + Math.sin(t * 90) * 5 * Math.max(0, 1 - t * 2);
  if (st === 'down') alpha = t < .35 ? 1 : Math.max(0, 1 - (t - .35) / .45);
  ctx.save(); ctx.translate(o.x || 0, o.y || 0); ctx.scale(s * (o.flip ? -1 : 1), s); ctx.translate(dx, 0);
  if (alpha > 0) {
    ctx.save(); ctx.globalAlpha *= alpha;
    if (st === 'down') { var d = Math.min(1, t / .45); ctx.translate(0, 80); ctx.scale(1 + d * .12, 1 - d * .45); ctx.translate(0, -80); }
    u.fn(ctx, k, st === 'down' ? 0 : a, Math.max(0, m), v);
    ctx.restore();
  }
  if (root.VFX) {
    var mz = u.muzzle, fx = v.fx || 'hit_spark';
    if (st === 'attack' && t > .34) root.VFX.draw(ctx, fx, { x: mz[0] + (SHOT.test(fx) ? 62 : 16), y: mz[1], size: SHOT.test(fx) ? 72 : 52, t: (t - .34) / .66, pal: v.fxPal || o.pal || 'fire', seed: 4 });
    if (st === 'hit') root.VFX.draw(ctx, 'hit_spark', { x: 20, y: 0, size: 60, t: Math.min(.99, t * 2), pal: 'gold', seed: 7 });
    if (st === 'down' && t > .2) root.VFX.draw(ctx, u.metal ? 'explode' : 'death_scatter', { x: 0, y: u.metal ? 30 : 16, size: 80, t: (t - .2) / .8, pal: u.metal ? 'fire' : o.pal || 'dark', seed: 2, blend: u.metal ? 'lighter' : 'source-over' });
  }
  ctx.restore();
}
/* 4行（待機・攻撃・被弾・撃破）の連番シート */
function sheet(id, o) {
  var states = ['idle', 'attack', 'hit', 'down'], frames = o.frames || 12, cell = o.cell || 256;
  var cv = document.createElement('canvas'); cv.width = cell * frames; cv.height = cell * states.length;
  var g = cv.getContext('2d');
  states.forEach(function (st, r) {
    for (var i = 0; i < frames; i++) {
      g.save(); g.beginPath(); g.rect(i * cell, r * cell, cell, cell); g.clip();
      draw(g, id, { x: i * cell + cell * .44, y: r * cell + cell * .52, size: cell * .34, t: i / frames, state: st, pal: o.pal, v: o.v });
      g.restore();
    }
  });
  return cv;
}
root.UNITS = { U: U, draw: draw, sheet: sheet };
})(typeof window !== 'undefined' ? window : this);
