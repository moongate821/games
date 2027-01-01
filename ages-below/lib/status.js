/* 状態異常・強化の印 24個。頭の上や体力の横に出す。1ファイルだけで動く。
   使い方: STATUS.draw(ctx, 'poison', {x, y, size, t, badge:true, left:.6, n:3})
   x,y は中心。t は 0..1 で1周の動き（省くと止め絵）。badge:false で丸い台なし。
   left は残り時間 0..1（ふちの輪が減る）。n は重なりの数。 */
(function (root) {
'use strict';
var TAU = Math.PI * 2, S = {}, OUT = '#12141d';
/* 色の段: [光, 主, 影, 台の色] */
var COL = {
  poison:['#e6ff8a','#8fd42e','#3f7a10','#1c3208'], venom:['#f0b8ff','#b44be0','#5c1488','#2a0a42'], para:['#fffbd0','#ffd83a','#b07a00','#3c2c04'],
  sleep:['#dfe6ff','#8ea2ff','#3c4cb0','#141c4a'], confuse:['#ffe0f4','#ff86c8','#a82c78','#40102e'], silence:['#ffffff','#c8d0e0','#6c7690','#232838'],
  stone:['#e8e2d4','#a89c88','#5e5444','#2a251c'], blind:['#e6dcff','#9a86d8','#4a3a80','#1a1236'], charm:['#ffe4ee','#ff5c92','#a8124c','#40081e'],
  fear:['#dff4ff','#8cb8d8','#36587a','#101e30'], bleed:['#ffc0c0','#e8283c','#7a0818','#30040a'], burn:['#fff2b0','#ff8a1e','#b82c04','#3e1002'],
  frost:['#ffffff','#a8e8ff','#3c8cc4','#0c2c48'], freeze:['#ffffff','#7cd0ff','#1f62b8','#081e44'], curse:['#f0ccff','#9a3ce8','#3e0c74','#1a0434'],
  weak:['#e4e4dc','#9a9a86','#4c4c3c','#22221a'], up:['#fff4c0','#ffb020','#b85e00','#40200a'], down:['#d0e0ff','#5c86e0','#24428c','#0c1a40'],
  regen:['#e8ffd8','#5cd860','#187c30','#0a3014'], shield:['#ffffff','#6ce0e8','#1c7c94','#082c38']
};
function fin(c, col, w) { c.lineJoin = 'round'; c.strokeStyle = OUT; c.lineWidth = w || 5; c.stroke(); c.fillStyle = col; c.fill(); }
function poly(c, col, p, w) { c.beginPath(); for (var i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1]); c.closePath(); if (w === 0) { c.fillStyle = col; c.fill(); } else fin(c, col, w); }
function el(c, col, x, y, rx, ry, w) { c.beginPath(); c.ellipse(x, y, rx, ry == null ? rx : ry, 0, 0, TAU); if (w === 0) { c.fillStyle = col; c.fill(); } else fin(c, col, w); }
function ln(c, col, w, p, edge) { c.lineCap = c.lineJoin = 'round'; (edge === 0 ? [[col, w]] : [[OUT, w + 5], [col, w]]).forEach(function (s) { c.beginPath(); for (var i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1]); c.strokeStyle = s[0]; c.lineWidth = s[1]; c.stroke(); }); }
function grad(c, a, b, y0, y1) { var g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
function drop(c, col, x, y, r, w) { c.beginPath(); c.moveTo(x, y - r * 1.7); c.bezierCurveTo(x + r * .35, y - r * .95, x + r, y - r * .5, x + r, y + r * .1); c.arc(x, y + r * .1, r, 0, Math.PI); c.bezierCurveTo(x - r, y - r * .5, x - r * .35, y - r * .95, x, y - r * 1.7); c.closePath(); fin(c, col, w); }
function wave(t, k) { return Math.sin((t * (k || 1)) * TAU); }
function star(c, col, x, y, r, r2, n, a, w) { var p = []; for (var i = 0; i < n * 2; i++) { var q = i % 2 ? r2 : r, g = a + i * Math.PI / n; p.push(x + Math.cos(g) * q, y + Math.sin(g) * q); } poly(c, col, p, w); }
function heartPath(c, x, y, r) { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.7, y - r * .1, x - r * .95, y - r * 1.25, x, y - r * .4); c.bezierCurveTo(x + r * .95, y - r * 1.25, x + r * 1.7, y - r * .1, x, y + r); c.closePath(); }
function def(id, name, group, col, fn, desc) { S[id] = { id: id, name: name, group: group, col: col, fn: fn, desc: desc }; }
function skull(c, k, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(-15, 14); c.bezierCurveTo(-30, 8, -30, -26, 0, -27); c.bezierCurveTo(30, -26, 30, 8, 15, 14); c.lineTo(13, 27); c.lineTo(-13, 27); c.closePath(); fin(c, grad(c, k[0], k[1], -27, 27), 5);
  el(c, OUT, -10, -3, 7.5, 8.5, 0); el(c, OUT, 10, -3, 7.5, 8.5, 0); poly(c, OUT, [0, 6, 4, 13, -4, 13], 0); [-6, 0, 6].forEach(function (i) { ln(c, OUT, 2.6, [i, 18, i, 26], 0); }); c.restore();
}

/* ---- 体の異常 ---- */
def('poison', '毒', '体の異常', 'poison', function (c, k, t) {
  drop(c, grad(c, k[0], k[2], 22, 80), 50, 56, 22, 5); c.globalAlpha = .75; el(c, k[0], 42, 57, 4.5, 8, 0); c.globalAlpha = 1;
  [[24, 74, 6, 0], [76, 68, 7.5, .35], [70, 32, 5, .7]].forEach(function (b) { var u = (t + b[3]) % 1; c.globalAlpha = Math.min(1, (1 - u) * 2.2); el(c, k[1], b[0] + wave(t + b[3]) * 2, b[1] - u * 14, b[2], b[2], 3.5); el(c, k[0], b[0] - 2 + wave(t + b[3]) * 2, b[1] - 2 - u * 14, b[2] * .3, b[2] * .3, 0); }); c.globalAlpha = 1;
}, '少しずつ体力が減る');
def('venom', '猛毒', '体の異常', 'venom', function (c, k, t) {
  drop(c, grad(c, k[0], k[2], 10, 92), 50, 60, 29, 5); skull(c, ['#fff8ff', '#e2c4f4'], 50, 62 + wave(t) * 1.2, .62);
  [[18, 40, .1], [82, 36, .6]].forEach(function (b) { var u = (t + b[2]) % 1; c.globalAlpha = Math.min(1, (1 - u) * 2); el(c, k[1], b[0], b[1] - u * 12, 5.5, 5.5, 3.5); }); c.globalAlpha = 1;
}, '毒より速く体力が減る');
def('paralyze', '麻痺', '体の異常', 'para', function (c, k, t) {
  var j = wave(t, 4) * 1.6; poly(c, grad(c, k[0], k[1], 14, 88), [58 + j, 12, 27 + j, 54, 47 + j, 54, 39 - j, 89, 74 - j, 42, 53 - j, 42], 5.5);
  if (Math.floor(t * 8) % 2 === 0) { ln(c, k[0], 3.4, [15, 34, 23, 40, 17, 46, 25, 52]); ln(c, k[0], 3.4, [84, 56, 76, 62, 83, 68, 75, 74]); } else { ln(c, k[0], 3.4, [17, 58, 24, 63, 18, 69, 26, 75]); ln(c, k[0], 3.4, [82, 28, 75, 33, 82, 39, 74, 44]); }
}, '時々、体が動かない');
def('sleep', '睡眠', '体の異常', 'sleep', function (c, k, t) {
  function Z(x, y, s, a) { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); poly(c, grad(c, k[0], k[1], -12, 12), [-11, -13, 12, -13, 12, -7, -2, 6, 12, 6, 12, 13, -12, 13, -12, 7, 2, -6, -11, -6], 5 / s); c.restore(); }
  Z(32 + wave(t) * 2, 70, 1.35, -.12); Z(56 + wave(t + .2) * 2.5, 46, 1, .08); Z(74 + wave(t + .4) * 3, 26, .72, .2);
}, '目を覚ますまで動けない');
def('confuse', '混乱', '体の異常', 'confuse', function (c, k, t) {
  c.lineCap = 'round'; [[OUT, 13], [k[1], 7.5], [k[0], 2.4]].forEach(function (s) { c.beginPath(); for (var i = 0; i <= 60; i++) { var a = i / 60 * TAU * 2.1 + t * TAU, r = 3 + i / 60 * 25; c.lineTo(50 + Math.cos(a) * r, 52 + Math.sin(a) * r * .92); } c.strokeStyle = s[0]; c.lineWidth = s[1]; c.stroke(); });
  [0, 1, 2].forEach(function (i) { var a = -t * TAU + i * TAU / 3; star(c, '#fff0a0', 50 + Math.cos(a) * 38, 50 + Math.sin(a) * 34, 9, 4, 5, a, 3.5); });
}, 'ねらった相手に動けない');
def('silence', '沈黙', '体の異常', 'silence', function (c, k, t) {
  c.beginPath(); c.moveTo(20, 22); c.lineTo(80, 22); c.quadraticCurveTo(90, 22, 90, 32); c.lineTo(90, 58); c.quadraticCurveTo(90, 68, 80, 68); c.lineTo(48, 68); c.lineTo(32, 84); c.lineTo(34, 68); c.lineTo(20, 68); c.quadraticCurveTo(10, 68, 10, 58); c.lineTo(10, 32); c.quadraticCurveTo(10, 22, 20, 22); c.closePath(); fin(c, grad(c, k[0], k[1], 22, 84), 5);
  [30, 50, 70].forEach(function (x, i) { el(c, k[2], x, 45, 4.6, 4.6, 0); }); var p = 1 + wave(t) * .05; c.save(); c.translate(50, 46); c.scale(p, p); ln(c, '#ff4c5c', 8, [-26, -22, 26, 22]); ln(c, '#ff4c5c', 8, [26, -22, -26, 22]); c.restore();
}, '魔法を唱えられない');
def('petrify', '石化', '体の異常', 'stone', function (c, k, t) {
  poly(c, grad(c, k[0], k[2], 14, 88), [32, 18, 62, 13, 84, 34, 86, 64, 66, 87, 34, 85, 14, 66, 16, 36], 5); poly(c, k[1], [32, 18, 62, 13, 56, 38, 28, 42], 0); poly(c, k[0], [34, 21, 58, 17, 53, 34, 31, 37], 0);
  c.globalAlpha = .55; poly(c, k[2], [86, 64, 66, 87, 34, 85, 54, 66], 0); c.globalAlpha = 1; ln(c, OUT, 3.4, [58, 15, 49, 34, 60, 47, 46, 60, 54, 86], 0); ln(c, OUT, 2.8, [60, 47, 76, 52, 85, 50], 0); ln(c, OUT, 2.8, [46, 60, 30, 58, 16, 66], 0);
  var u = t; c.globalAlpha = Math.sin(u * Math.PI); star(c, '#fff', 30 + u * 34, 28 + u * 8, 7, 1.8, 4, 0, 0); c.globalAlpha = 1;
}, '体が石になる');
def('blind', '暗闇', '体の異常', 'blind', function (c, k, t) {
  /* 目かくしの布を巻いた顔。結び目の端がゆれる */
  var o = wave(t) * 3; poly(c, k[1], [80, 42, 97, 34 + o, 93, 48 + o, 82, 50], 4.5); poly(c, k[2], [80, 48, 95, 58 - o, 86, 66 - o, 78, 54], 4.5);
  c.beginPath(); c.ellipse(48, 51, 32, 36, 0, 0, TAU); fin(c, grad(c, '#fffaf0', '#d8c8b8', 16, 88), 5);
  c.save(); c.beginPath(); c.ellipse(48, 51, 34.5, 38.5, 0, 0, TAU); c.clip(); poly(c, grad(c, k[1], k[2], 34, 60), [8, 35, 88, 35, 88, 60, 8, 60], 5); c.globalAlpha = .75; ln(c, k[0], 2.6, [18, 42, 46, 45, 78, 41], 0); ln(c, OUT, 2.2, [20, 53, 44, 51, 60, 54], 0); c.globalAlpha = 1; c.restore();
  ln(c, OUT, 4, [38, 76, 48, 73, 58, 76], 0);
}, '攻撃が当たりにくい');
def('charm', '魅了', '心の異常', 'charm', function (c, k, t) {
  var p = 1 + Math.max(0, wave(t, 2)) * .08; c.save(); c.translate(50, 56); c.scale(p, p); heartPath(c, 0, 0, 27); fin(c, grad(c, k[0], k[1], -26, 26), 5); c.globalAlpha = .8; c.save(); c.rotate(-.6); el(c, '#fff', -9, -16, 8, 4.5, 0); c.restore(); c.globalAlpha = 1; c.restore();
  [[20, 34, 0], [80, 30, .5]].forEach(function (b) { var u = (t + b[2]) % 1; c.globalAlpha = Math.min(1, (1 - u) * 2); heartPath(c, b[0], b[1] - u * 14, 7); fin(c, k[1], 3.5); }); c.globalAlpha = 1;
}, '相手の味方をしてしまう');
def('fear', '恐怖', '心の異常', 'fear', function (c, k, t) {
  var j = wave(t, 6) * 1.3; c.save(); c.translate(j, 0); c.beginPath(); c.ellipse(50, 52, 31, 35, 0, 0, TAU); fin(c, grad(c, k[0], k[1], 18, 88), 5);
  el(c, '#fff', 38, 44, 9, 11, 3); el(c, '#fff', 62, 44, 9, 11, 3); el(c, OUT, 38, 46, 3, 3.6, 0); el(c, OUT, 62, 46, 3, 3.6, 0); ln(c, OUT, 4, [30, 70, 36, 65, 42, 71, 48, 65, 54, 71, 60, 65, 66, 71, 70, 67], 0); ln(c, k[2], 3, [30, 27, 41, 31], 0); ln(c, k[2], 3, [70, 27, 59, 31], 0); c.restore();
  drop(c, '#5cc4ff', 86, 30 + (t * 16) % 16, 6, 3.5);
}, 'おびえて動きが鈍る');
def('bleed', '出血', '体の異常', 'bleed', function (c, k, t) {
  drop(c, grad(c, k[1], k[2], 14, 80), 40, 54, 21, 5); c.globalAlpha = .8; el(c, k[0], 32, 55, 4, 7.5, 0); c.globalAlpha = 1; drop(c, k[1], 72, 40, 10, 4.5); var u = t; c.globalAlpha = 1 - u * .85; drop(c, k[1], 66, 68 + u * 14, 7, 4); c.globalAlpha = 1;
}, '動くたびに体力が減る');
def('burn', '燃焼', '体の異常', 'burn', function (c, k, t) {
  function F(s, col, ph) { var a = wave(t + ph) * 4 * s, b = wave(t + ph + .3) * 3 * s; c.beginPath(); c.moveTo(50, 90); c.bezierCurveTo(50 - 46 * s, 90, 50 - 34 * s, 90 - 40 * s, 50 - 18 * s + b, 90 - 50 * s); c.bezierCurveTo(50 - 16 * s, 90 - 40 * s, 50 - 8 * s, 90 - 44 * s, 50 - 6 * s, 90 - 48 * s); c.bezierCurveTo(50 - 2 * s, 90 - 62 * s, 50 - 6 * s + a, 90 - 74 * s, 50 + 8 * s + a, 90 - 82 * s); c.bezierCurveTo(50 + 8 * s, 90 - 62 * s, 50 + 44 * s, 90 - 48 * s, 50 + 30 * s, 90 - 14 * s); c.bezierCurveTo(50 + 24 * s, 90 - 2 * s, 50 + 10 * s, 90, 50, 90); c.closePath(); if (s === 1) fin(c, col, 5.5); else { c.fillStyle = col; c.fill(); } }
  F(1, grad(c, k[1], k[2], 10, 90), 0); F(.68, k[1], .2); F(.42, k[0], .5);
}, '火がついて体力が減る');
def('frostbite', '凍傷', '体の異常', 'frost', function (c, k, t) {
  c.save(); c.translate(50, 50); c.rotate(wave(t) * .06); for (var e = 0; e < 2; e++) for (var i = 0; i < 6; i++) { c.save(); c.rotate(i * TAU / 6); var col = e ? k[0] : OUT, w = e ? 5 : 11; ln(c, col, w, [0, 0, 0, -37], 0); ln(c, col, w * (e ? .8 : .95), [-11, -34, 0, -24, 11, -34], 0); ln(c, col, w * (e ? .7 : .9), [-8, -19, 0, -12, 8, -19], 0); c.restore(); } el(c, k[1], 0, 0, 6, 6, 0); c.restore();
}, '寒さで動きが遅くなる');
def('freeze', '凍結', '体の異常', 'freeze', function (c, k, t) {
  poly(c, grad(c, k[1], k[2], 12, 88), [50, 10, 85, 28, 85, 70, 50, 90, 15, 70, 15, 28], 5); poly(c, k[0], [50, 10, 85, 28, 50, 47, 15, 28], 0); c.globalAlpha = .55; poly(c, k[1], [50, 47, 85, 28, 85, 70, 50, 90], 0); c.globalAlpha = 1; ln(c, '#fff', 2.6, [15, 28, 50, 47, 85, 28], 0); ln(c, '#fff', 2.6, [50, 47, 50, 88], 0);
  c.globalAlpha = .75; ln(c, '#fff', 4, [24, 44, 24, 60], 0); ln(c, '#fff', 3, [33, 52, 33, 62], 0); c.globalAlpha = Math.max(0, wave(t)); star(c, '#fff', 70, 24, 12, 2.6, 4, 0, 0); c.globalAlpha = 1;
}, '氷の中で動けない');
def('curse', '呪い', '心の異常', 'curse', function (c, k, t) {
  [-1, 1].forEach(function (d) { var a = wave(t + (d > 0 ? .3 : 0)) * 4; c.beginPath(); c.moveTo(50 + d * 14, 78); c.bezierCurveTo(50 + d * 50, 74, 50 + d * 22 + a, 46, 50 + d * 38 + a, 12); c.bezierCurveTo(50 + d * 12, 26, 50 + d * 20, 52, 50 + d * 6, 66); c.closePath(); fin(c, k[2], 4.5); });
  skull(c, k, 50, 54, 1); el(c, '#ff4c6a', 40, 51, 3.2, 3.2, 0); el(c, '#ff4c6a', 60, 51, 3.2, 3.2, 0);
}, '回復できない');
def('weaken', '弱体', '体の異常', 'weak', function (c, k, t) {
  c.save(); c.translate(50, 50); c.rotate(Math.PI / 4); c.translate(-50, -50); poly(c, grad(c, '#f4f6fa', '#98a2b4', 10, 60), [50, 4, 58, 16, 58, 44, 51, 40, 47, 47, 42, 42, 42, 16], 4.5); var d = 5 + wave(t) * 2; poly(c, '#98a2b4', [42, 50 + d, 47, 55 + d, 51, 48 + d, 58, 52 + d, 58, 66 + d, 42, 66 + d], 4.5); poly(c, '#b88a3c', [32, 66 + d, 68, 66 + d, 68, 74 + d, 32, 74 + d], 4.5); poly(c, '#6a4424', [45, 74 + d, 55, 74 + d, 55, 90 + d, 45, 90 + d], 4.5); c.restore();
  arrow(c, k, 26, 28 + wave(t) * 3, 1, .8);
}, '力が出せない');

/* ---- 強化と低下。矢印の向きと色、形の3つで見分ける ---- */
function arrow(c, k, x, y, d, s) { c.save(); c.translate(x, y); c.scale(s, s * d); poly(c, grad(c, k[0], k[1], -18, 18), [0, 19, -17, 0, -7, 0, -7, -18, 7, -18, 7, 0, 17, 0], 5 / s); c.restore(); }
function swordP(c) { c.save(); c.translate(42, 52); c.rotate(Math.PI / 4); poly(c, grad(c, '#ffffff', '#a4b2c8', -46, 14), [0, -46, 8, -34, 8, 12, -8, 12, -8, -34], 4.5); ln(c, '#8896b0', 2, [0, -36, 0, 10], 0); poly(c, '#e0a828', [-18, 12, 18, 12, 18, 20, -18, 20], 4.5); poly(c, '#7c4a24', [-5, 20, 5, 20, 5, 36, -5, 36], 4.5); c.restore(); }
function shieldP(c, a, b) { c.beginPath(); c.moveTo(42, 12); c.quadraticCurveTo(58, 22, 74, 22); c.bezierCurveTo(76, 56, 62, 76, 42, 88); c.bezierCurveTo(22, 76, 8, 56, 10, 22); c.quadraticCurveTo(26, 22, 42, 12); c.closePath(); fin(c, grad(c, a, b, 12, 88), 5); c.beginPath(); c.moveTo(42, 22); c.quadraticCurveTo(54, 30, 66, 30); c.bezierCurveTo(66, 54, 56, 68, 42, 77); c.closePath(); c.globalAlpha = .28; c.fillStyle = '#000'; c.fill(); c.globalAlpha = 1; }
function bootP(c) { c.beginPath(); c.moveTo(24, 18); c.lineTo(50, 18); c.lineTo(50, 52); c.bezierCurveTo(56, 60, 76, 60, 78, 74); c.lineTo(78, 80); c.lineTo(22, 80); c.closePath(); fin(c, grad(c, '#d0985c', '#7c4a24', 18, 80), 5); poly(c, '#4a2a12', [20, 78, 80, 78, 80, 87, 20, 87], 4); poly(c, '#f4e4b8', [21, 16, 53, 16, 53, 27, 21, 27], 4); }
[['attack', '攻撃', swordP, '与える傷'], ['defense', '防御', function (c) { shieldP(c, '#e8f0fc', '#7c90b0'); }, '守りの固さ'], ['speed', '速度', bootP, '動く速さ']].forEach(function (a) {
  [['up', '上昇', -1, 'up', '上がる'], ['down', '低下', 1, 'down', '下がる']].forEach(function (b) {
    def(a[0] + '_' + b[0], a[1] + b[1], '強化と低下', b[3], function (c, k, t) { a[2](c, k, t); arrow(c, k, 76, 58 + wave(t) * 4 * b[2], b[2], 1.15); }, a[3] + 'が' + b[4]);
  });
});
def('regen', '再生', '強化と低下', 'regen', function (c, k, t) {
  poly(c, grad(c, k[0], k[1], 18, 82), [40, 18, 60, 18, 60, 40, 82, 40, 82, 60, 60, 60, 60, 82, 40, 82, 40, 60, 18, 60, 18, 40, 40, 40], 5.5); c.globalAlpha = .7; ln(c, '#fff', 3.4, [45, 24, 45, 45, 24, 45], 0); c.globalAlpha = 1;
  [[20, 26, 0], [80, 80, .4], [82, 24, .7]].forEach(function (b) { var u = (t + b[2]) % 1; c.globalAlpha = Math.sin(u * Math.PI); star(c, k[0], b[0], b[1] - u * 10, 8, 2.4, 4, 0, 0); }); c.globalAlpha = 1;
}, '少しずつ体力が戻る');
def('barrier', 'シールド', '強化と低下', 'shield', function (c, k, t) {
  c.save(); c.translate(8, 0); shieldP(c, k[0], k[1]); poly(c, '#fff', [42, 30, 48, 44, 62, 46, 51, 55, 55, 69, 42, 61, 29, 69, 33, 55, 22, 46, 36, 44], 0); c.restore(); var u = t; c.save(); c.beginPath(); c.moveTo(50, 12); c.quadraticCurveTo(66, 22, 82, 22); c.bezierCurveTo(84, 56, 70, 76, 50, 88); c.bezierCurveTo(30, 76, 16, 56, 18, 22); c.quadraticCurveTo(34, 22, 50, 12); c.clip(); c.globalAlpha = .55; poly(c, '#fff', [-30 + u * 140, 0, -14 + u * 140, 0, -44 + u * 140, 100, -60 + u * 140, 100], 0); c.restore();
}, '決まった量の傷を防ぐ');

function draw(ctx, id, o) {
  var it = S[id]; if (!it) return; o = o || {}; var s = o.size || 64, t = ((o.t || 0) % 1 + 1) % 1, k = COL[it.col], b = o.badge !== false;
  ctx.save(); ctx.translate((o.x || 0) - s / 2, (o.y || 0) - s / 2); ctx.scale(s / 100, s / 100);
  if (b) {
    var g = ctx.createRadialGradient(50, 40, 4, 50, 50, 50); g.addColorStop(0, k[2]); g.addColorStop(1, k[3]);
    ctx.beginPath(); ctx.arc(50, 50, 47, 0, TAU); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.beginPath(); ctx.arc(50, 50, 44, -Math.PI / 2, -Math.PI / 2 + TAU * (o.left == null ? 1 : Math.max(0, Math.min(1, o.left)))); ctx.lineWidth = 4; ctx.lineCap = 'butt'; ctx.strokeStyle = k[1]; ctx.stroke();
    ctx.translate(50, 50); ctx.scale(.7, .7); ctx.translate(-50, -50);
  }
  it.fn(ctx, k, t); ctx.restore();
  if (o.n > 1) { ctx.save(); ctx.font = 'bold ' + s * .32 + 'px "Yu Gothic UI",sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.lineWidth = s * .08; ctx.strokeStyle = OUT; ctx.strokeText(o.n, (o.x || 0) + s * .5, (o.y || 0) + s * .5); ctx.fillStyle = '#fff'; ctx.fillText(o.n, (o.x || 0) + s * .5, (o.y || 0) + s * .5); ctx.restore(); }
}
/* 連番: 8コマを横1列。透明の背景 */
function sheet(id, o) { o = o || {}; var n = o.frames || 8, z = o.cell || 128, cv = document.createElement('canvas'); cv.width = z * n; cv.height = z; var c = cv.getContext('2d'); for (var i = 0; i < n; i++) draw(c, id, { x: z * (i + .5), y: z / 2, size: z * .92, t: i / n, badge: o.badge }); return cv; }
root.STATUS = { S: S, COL: COL, draw: draw, sheet: sheet };
})(typeof window !== 'undefined' ? window : this);
