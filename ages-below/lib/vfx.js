/* エフェクト本体。どのゲームにもこの1ファイルを持っていける。
   使い方: VFX.draw(ctx, 'slash_arc', {x, y, size, t, pal:'fire', seed:1})
   t は 0..1 の進み具合。同じ引数なら必ず同じ絵になる（巻き戻し・書き出しができる）。 */
(function (root) {
'use strict';
var TAU = Math.PI * 2;

/* 色の段: [芯(白に近い), 明るい色, 主の色, 暗い色] */
var PAL = {
  fire:['#fff6d0','#ffc24a','#ff5a1f','#8a1200'], ice:['#ffffff','#bff4ff','#4ab8ff','#123f8a'],
  thunder:['#ffffff','#e8f0ff','#8f9bff','#4a22b8'], gold:['#fffbe8','#ffe680','#ffb400','#7a4a00'],
  wind:['#f4fff8','#b8ffd0','#38d98a','#0f6a4a'], water:['#f0fbff','#8fdcff','#1f7fe0','#06306a'],
  earth:['#fff0d8','#e0b070','#a86a2c','#4a2a10'], light:['#ffffff','#fff8c8','#ffe07a','#b88a20'],
  dark:['#f0d8ff','#b060ff','#5a14a8','#14002a'], poison:['#f4ffd0','#b8f040','#5aa010','#243a00'],
  arcane:['#ffeaff','#ff8ae8','#b23cff','#34106e'], blood:['#ffe0e0','#ff6a6a','#d0122c','#4a0010'],
  steel:['#ffffff','#e4eef8','#93a8c0','#3a4a60'], nature:['#f8ffe0','#c8f070','#4caf50','#1b4d22'],
  ki:['#ffffff','#c8fff8','#28e0d0','#075a6a'], sakura:['#fff4f8','#ffc0d8','#ff6fa0','#8a2050'],
  smoke:['#f0f0f0','#c0c0c4','#7c7c84','#38383e']
};

function rng(seed) {
  var a = (seed * 2654435761) >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function seg(t, a, b) { return clamp((t - a) / (b - a)); }
function outC(t) { return 1 - Math.pow(1 - t, 3); }
function outQ(t) { return 1 - Math.pow(1 - t, 5); }
function inC(t) { return t * t * t; }
function fade(t, a) { return 1 - seg(t, a, 1); }

/* ---- 部品 ---- */
function glow(c, x, y, r, col, a) {
  if (r <= 0 || a <= 0) return;
  var g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.globalAlpha = clamp(a); c.fillStyle = g;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1;
}
function dot(c, x, y, r, col, a) {
  if (r <= 0 || a <= 0) return;
  c.globalAlpha = clamp(a); c.fillStyle = col;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1;
}
/* 光る線: 太く暗い→中→細く白い の3層 */
function stroke3(c, p, w, path, a) {
  if (a <= 0 || w <= 0) return;
  c.lineCap = 'round'; c.lineJoin = 'round';
  [[p[3], 3.2, .45], [p[2], 1.8, .8], [p[1], 1, 1], [p[0], .4, 1]].forEach(function (l) {
    c.strokeStyle = l[0]; c.lineWidth = w * l[1]; c.globalAlpha = clamp(a * l[2]);
    c.beginPath(); path(c); c.stroke();
  });
  c.globalAlpha = 1;
}
function line(c, p, w, x1, y1, x2, y2, a) {
  stroke3(c, p, w, function (c) { c.moveTo(x1, y1); c.lineTo(x2, y2); }, a);
}
/* 両端が細い三日月の刃。a0→a1 の弧 */
function crescent(c, x, y, r, a0, a1, w, col, a) {
  if (a <= 0 || w <= 0 || a1 - a0 === 0) return;
  var n = 28, i, k, ang;
  c.globalAlpha = clamp(a); c.fillStyle = col; c.beginPath();
  for (i = 0; i <= n; i++) { ang = a0 + (a1 - a0) * i / n; c.lineTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r); }
  for (i = n; i >= 0; i--) {
    k = i / n; ang = a0 + (a1 - a0) * k;
    var rr = r - w * Math.sin(Math.PI * Math.pow(k, 1.6));
    c.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
  }
  c.closePath(); c.fill(); c.globalAlpha = 1;
}
/* 剣筋1本: 外の残光・主の色・白い刃先 */
function swoosh(c, p, x, y, r, a0, a1, w, t) {
  var head = outQ(seg(t, 0, .4)), tail = Math.pow(seg(t, .26, 1), 1.7);
  var from = a0 + (a1 - a0) * tail, to = a0 + (a1 - a0) * head, al = fade(t, .55);
  crescent(c, x, y, r * 1.06, from, to, w * 1.7, p[3], al * .55);
  crescent(c, x, y, r * 1.02, from, to, w * 1.15, p[2], al * .9);
  crescent(c, x, y, r, from, to, w * .7, p[1], al);
  crescent(c, x, y, r * .995, from + (to - from) * .3, to, w * .28, p[0], al);
  if (head < 1) glow(c, x + Math.cos(to) * r * .94, y + Math.sin(to) * r * .94, w * 1.6, p[0], .9);
}
function sparks(c, p, x, y, seed, t, n, spd, grav, size) {
  var R = rng(seed + 77);
  for (var i = 0; i < n; i++) {
    var ang = R() * TAU, v = spd * (.3 + R() * .7), life = .5 + R() * .5, k = t / life;
    if (k >= 1) continue;
    var d = outC(k) * v, px = x + Math.cos(ang) * d, py = y + Math.sin(ang) * d + grav * k * k;
    var tl = (1 - k) * v * .14;
    c.strokeStyle = R() < .4 ? p[0] : p[1]; c.lineWidth = size * (1 - k); c.lineCap = 'round';
    c.globalAlpha = 1 - k * k; c.beginPath(); c.moveTo(px, py);
    c.lineTo(px - Math.cos(ang) * tl, py - Math.sin(ang) * tl - grav * k * .1); c.stroke();
  }
  c.globalAlpha = 1;
}
function motes(c, p, x, y, seed, t, n, w, h, rise, size) {
  var R = rng(seed + 5);
  for (var i = 0; i < n; i++) {
    var ox = (R() - .5) * w, oy = (R() - .5) * h, d = R() * .5, k = seg(t, d, d + .5);
    if (k <= 0 || k >= 1) continue;
    var px = x + ox + Math.sin(k * 6 + i) * w * .03, py = y + oy - rise * k, a = Math.sin(k * Math.PI);
    glow(c, px, py, size * 3, p[2], a * .7); dot(c, px, py, size * .8, p[0], a);
  }
}
/* 中点変位の稲妻 */
function boltPts(R, x1, y1, x2, y2, disp, depth) {
  var pts = [[x1, y1], [x2, y2]];
  for (var d = 0; d < depth; d++) {
    var next = [pts[0]];
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, o = (R() - .5) * disp;
      next.push([(a[0] + b[0]) / 2 - dy / L * o, (a[1] + b[1]) / 2 + dx / L * o], b);
    }
    pts = next; disp *= .52;
  }
  return pts;
}
function poly(c, p, w, pts, a) {
  stroke3(c, p, w, function (c) { pts.forEach(function (q, i) { i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); }, a);
}
function bolt(c, p, R, x1, y1, x2, y2, w, a, forks) {
  var L = Math.hypot(x2 - x1, y2 - y1), pts = boltPts(R, x1, y1, x2, y2, L * .28, 6);
  poly(c, p, w, pts, a);
  for (var f = 0; f < forks; f++) {
    var s = pts[4 + Math.floor(R() * (pts.length - 16))], ang = Math.atan2(y2 - y1, x2 - x1) + (R() - .5) * 2.2, l = L * (.15 + R() * .25);
    poly(c, p, w * .45, boltPts(R, s[0], s[1], s[0] + Math.cos(ang) * l, s[1] + Math.sin(ang) * l, l * .4, 4), a * .8);
  }
}
function diamond(c, x, y, len, wid, ang, col, a) {
  if (a <= 0 || len <= 0) return;
  c.save(); c.translate(x, y); c.rotate(ang); c.globalAlpha = clamp(a); c.fillStyle = col;
  c.beginPath(); c.moveTo(len, 0); c.lineTo(0, wid); c.lineTo(-len * .35, 0); c.lineTo(0, -wid); c.closePath(); c.fill(); c.restore();
}
/* 時掘り：線の輪は使わない（作者の指示）。あわ・もやの形そのものだけ keep で残す */
function ring(c, p, x, y, r, w, a, sy, keep) {
  if (r <= 0 || !keep) return;
  stroke3(c, p, w, function (c) { c.ellipse(x, y, r, r * (sy || 1), 0, 0, TAU); }, a);
}
function star(c, x, y, r, n, step, rot) {
  for (var i = 0; i <= n; i++) {
    var a = rot + i * step * TAU / n;
    i ? c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
}
function glyph(c, R, s) {
  c.beginPath();
  var px = function () { return (Math.floor(R() * 3) - 1) * s; };
  c.moveTo(px(), -s * 1.3);
  for (var i = 0; i < 3; i++) c.lineTo(px(), px() * 1.3);
  c.stroke();
}
/* 魔法陣。style: 0五芒 1六芒 2八卦 3歯車 4月 5多角 6花 7目 */
function circle(c, p, x, y, r, style, seed, prog, rot, sy, a) {
  if (a <= 0) return;
  var R = rng(seed + 11), i, ang;
  c.save(); c.translate(x, y); c.scale(1, sy);
  glow(c, 0, 0, r * 1.25, p[2], a * .35);
  var w = r * .014, d1 = outC(seg(prog, 0, .5)), d2 = outC(seg(prog, .15, .7)), d3 = outC(seg(prog, .35, 1));
  stroke3(c, p, w, function (c) { c.arc(0, 0, r, rot, rot + TAU * d1); }, a);
  stroke3(c, p, w * .6, function (c) { c.arc(0, 0, r * .84, -rot, -rot + TAU * d1); }, a);
  stroke3(c, p, w * .6, function (c) { c.arc(0, 0, r * .5 * d2, 0, TAU); }, a * d2);
  c.strokeStyle = p[0]; c.lineWidth = w * .8; c.lineCap = 'round';
  var G = Math.floor(24 * d3);
  for (i = 0; i < 24; i++) {
    var R2 = rng(seed * 31 + i);
    if (i >= G) continue;
    c.save(); c.rotate(rot + i * TAU / 24); c.translate(0, -r * .92); c.globalAlpha = a; glyph(c, R2, r * .032); c.restore();
  }
  c.save(); c.rotate(-rot * 1.6);
  var ri = r * .8 * d2, A = a * d2;
  if (style === 0) stroke3(c, p, w * .7, function (c) { star(c, 0, 0, ri, 5, 2, -Math.PI / 2); }, A);
  else if (style === 1) stroke3(c, p, w * .7, function (c) { star(c, 0, 0, ri, 3, 1, -Math.PI / 2); star(c, 0, 0, ri, 3, 1, Math.PI / 2); }, A);
  else if (style === 2) {
    stroke3(c, p, w * .5, function (c) { star(c, 0, 0, ri, 8, 1, 0); }, A);
    c.lineWidth = w * 1.8; c.strokeStyle = p[1]; c.globalAlpha = A;
    for (i = 0; i < 8; i++) {
      c.save(); c.rotate(i * TAU / 8);
      for (var k = 0; k < 3; k++) {
        var yy = -r * (.57 + k * .065), broken = (i >> k) & 1;
        c.beginPath(); c.moveTo(-r * .1, yy); c.lineTo(broken ? -r * .025 : r * .1, yy);
        if (broken) { c.moveTo(r * .025, yy); c.lineTo(r * .1, yy); } c.stroke();
      }
      c.restore();
    }
  } else if (style === 3) {
    stroke3(c, p, w * .7, function (c) {
      for (var j = 0; j <= 48; j++) { var aa = j * TAU / 48, rr = (j % 4 < 2) ? ri : ri * .87; j ? c.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr) : c.moveTo(rr, 0); }
      for (j = 0; j < 6; j++) { aa = j * TAU / 6; c.moveTo(Math.cos(aa) * r * .2, Math.sin(aa) * r * .2); c.lineTo(Math.cos(aa) * ri * .87, Math.sin(aa) * ri * .87); }
    }, A);
  } else if (style === 4) {
    for (i = 0; i < 4; i++) { ang = i * TAU / 4; crescent(c, Math.cos(ang) * r * .66, Math.sin(ang) * r * .66, r * .16, ang + 1.2, ang + 5.1, r * .07, p[1], A); }
    stroke3(c, p, w * .6, function (c) { star(c, 0, 0, ri, 4, 1, 0); star(c, 0, 0, ri, 4, 1, Math.PI / 4); }, A);
  } else if (style === 5) {
    stroke3(c, p, w * .6, function (c) { star(c, 0, 0, ri, 7, 3, -Math.PI / 2); star(c, 0, 0, ri, 7, 1, -Math.PI / 2); }, A);
    for (i = 0; i < 7; i++) { ang = -Math.PI / 2 + i * TAU / 7; ring(c, p, Math.cos(ang) * ri, Math.sin(ang) * ri, r * .07, w * .5, A); }
  } else if (style === 6) {
    for (i = 0; i < 8; i++) { c.save(); c.rotate(i * TAU / 8); stroke3(c, p, w * .5, function (c) { c.moveTo(0, 0); c.quadraticCurveTo(ri * .5, -ri * .35, ri, 0); c.quadraticCurveTo(ri * .5, ri * .35, 0, 0); }, A); c.restore(); }
  } else {
    stroke3(c, p, w * .8, function (c) { c.moveTo(-ri, 0); c.quadraticCurveTo(0, -ri * .8, ri, 0); c.quadraticCurveTo(0, ri * .8, -ri, 0); }, A);
    ring(c, p, 0, 0, ri * .25, w, A);
    for (i = 0; i < 12; i++) { ang = i * TAU / 12; line(c, p, w * .35, Math.cos(ang) * r * .6, Math.sin(ang) * r * .6, Math.cos(ang) * r * .76, Math.sin(ang) * r * .76, A); }
  }
  c.restore(); c.restore();
}
function flames(c, p, x, y, seed, t, n, w, h, a) {
  var R = rng(seed + 3);
  for (var i = 0; i < n; i++) {
    var ox = (R() - .5) * w, d = R(), sp = 1 + R(), k = (t * 2.2 * sp + d) % 1, s = w * (.12 + R() * .14) * (1 - k);
    var px = x + ox * (1 - k * .7) + Math.sin(k * 7 + i) * w * .05, py = y - k * h * (.6 + R() * .4);
    glow(c, px, py, s * 2.2, p[3], a * .5); glow(c, px, py, s * 1.4, p[2], a * .8); glow(c, px, py, s * .7, k < .35 ? p[0] : p[1], a);
  }
}
function crystal(c, p, x, y, h, w, ang, a) {
  c.save(); c.translate(x, y); c.rotate(ang); c.globalAlpha = clamp(a);
  c.fillStyle = p[2]; c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w * .6, -h * .7); c.lineTo(0, -h); c.lineTo(0, 0); c.fill();
  c.fillStyle = p[1]; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -h); c.lineTo(w * .7, -h * .65); c.lineTo(w, 0); c.fill();
  c.strokeStyle = p[0]; c.lineWidth = Math.max(1, w * .12); c.beginPath(); c.moveTo(-w * .6, -h * .7); c.lineTo(0, -h); c.lineTo(0, -h * .1); c.stroke();
  c.restore();
}
/* 普通の重ね方をする塊（煙・岩） */
function puff(c, p, x, y, r, a) {
  var o = c.globalCompositeOperation; c.globalCompositeOperation = 'source-over';
  glow(c, x, y, r * 1.3, p[3], a * .9); glow(c, x - r * .2, y - r * .25, r * .8, p[2], a * .8);
  c.globalCompositeOperation = o;
}
function rock(c, p, x, y, r, rot, seed, a) {
  var R = rng(seed), o = c.globalCompositeOperation; c.globalCompositeOperation = 'source-over';
  c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = clamp(a);
  var pts = []; for (var i = 0; i < 6; i++) { var an = i * TAU / 6, rr = r * (.7 + R() * .5); pts.push([Math.cos(an) * rr, Math.sin(an) * rr]); }
  c.fillStyle = p[3]; c.beginPath(); pts.forEach(function (q) { c.lineTo(q[0], q[1]); }); c.fill();
  c.fillStyle = p[2]; c.beginPath(); c.lineTo(0, 0); c.lineTo(pts[3][0], pts[3][1]); c.lineTo(pts[4][0], pts[4][1]); c.lineTo(pts[5][0], pts[5][1]); c.lineTo(pts[0][0], pts[0][1]); c.fill();
  c.restore(); c.globalCompositeOperation = o;
}
function flash(c, p, x, y, r, t, len) {
  var k = seg(t, 0, len || .22); if (k >= 1) return;
  glow(c, x, y, r * (.5 + k), p[0], 1 - k);
  for (var i = 0; i < 4; i++) diamond(c, x, y, r * (1.6 - k), r * .08 * (1 - k), i * Math.PI / 2 + .4, p[0], 1 - k);
}

/* ---- 効果 ----  f(c,p,t,s,seed)  原点が中心、s は半径(地面は y=+s*.75) */
var FX = {};
function def(id, name, group, dur, fn) { FX[id] = { id: id, name: name, group: group, dur: dur, fn: fn }; }

/* 剣筋 */
def('slash_arc', '弧斬り', '剣筋', 300, function (c, p, t, s, sd) {
  swoosh(c, p, -s * .1, 0, s * .82, -2.1, 1.5, s * .24, t);
  sparks(c, p, s * .6, s * .1, sd, seg(t, .25, 1), 18, s * .7, s * .2, s * .025);
});
def('slash_up', '斬り上げ', '剣筋', 320, function (c, p, t, s, sd) {
  swoosh(c, p, -s * .1, s * .05, s * .82, 1.9, -1.7, s * .24, t);
  motes(c, p, s * .4, -s * .2, sd, t, 16, s * .8, s * .8, s * .4, s * .025);
});
def('slash_cross', '十字斬り', '剣筋', 560, function (c, p, t, s, sd) {
  [[.0, -.78], [.18, .78]].forEach(function (d, i) {
    var k = seg(t, d[0], d[0] + .7); if (k <= 0) return;
    c.save(); c.rotate(d[1]); swoosh(c, p, 0, i ? s * .62 : -s * .62, s * .9, i ? -2.45 : .7, i ? -.7 : 2.45, s * .17, k); c.restore();
  });
  flash(c, p, 0, 0, s * .45, seg(t, .36, 1), .4); sparks(c, p, 0, 0, sd, seg(t, .36, 1), 36, s, s * .3, s * .025);
});
def('slash_iai', '居合一閃', '剣筋', 700, function (c, p, t, s, sd) {
  var k = outQ(seg(t, .08, .28)), a = fade(t, .5), x0 = -s * .98, x1 = x0 + s * 1.96 * k;
  glow(c, 0, 0, s * .9, p[3], seg(t, 0, .08) * a * .6);
  if (k > 0) {
    var w = s * .06 * (1 - seg(t, .45, 1));
    diamond(c, (x0 + x1) / 2, -(x0 + x1) * .14, (x1 - x0) * .55, w * 1.8, -.27, p[2], a);
    line(c, p, w * .45, x0, -x0 * .28, x1, -x1 * .28, a);
    flash(c, p, x1, -x1 * .28, s * .3, seg(t, .2, 1), .3);
  }
  var R = rng(sd);
  for (var i = 0; i < 26; i++) {
    var u = R() * 2 - 1, v = (R() - .5) * s * .9, kk = seg(t, .3 + R() * .1, 1);
    if (kk > 0) diamond(c, u * s * .9, -u * s * .25 + v * kk, s * .05 * (1 - kk), s * .012, R() * TAU + kk * 4, p[1], 1 - kk);
  }
});
def('slash_thrust', '突き', '剣筋', 380, function (c, p, t, s, sd) {
  var k = outQ(seg(t, 0, .35)), a = fade(t, .45), tip = -s * .8 + s * 1.6 * k;
  diamond(c, tip, 0, s * .5, s * .12 * a, 0, p[3], a);
  diamond(c, tip, 0, s * .4, s * .07 * a, 0, p[1], a); diamond(c, tip, 0, s * .3, s * .03 * a, 0, p[0], a);
  var R = rng(sd);
  for (var i = 0; i < 9; i++) { var y = (R() - .5) * s * .6, l = s * (.3 + R() * .5); line(c, p, s * .008, tip - s * .2 - l, y, tip - s * .2 - l * .2, y * .8, a * .8); }
  var h = seg(t, .28, 1);
  if (h > 0) { ring(c, p, s * .72, 0, s * .45 * outC(h), s * .025 * (1 - h), 1 - h, 1); sparks(c, p, s * .72, 0, sd, h, 20, s * .5, 0, s * .02); }
});
def('slash_spin', '回転斬り', '剣筋', 620, function (c, p, t, s, sd) {
  c.save(); c.scale(1, .5);
  var h = TAU * 1.35 * outC(seg(t, 0, .7)), tl = TAU * 1.35 * Math.pow(seg(t, .22, 1), 1.5), a = fade(t, .65);
  crescent(c, 0, 0, s * .95, tl - 2, h - 2, s * .34, p[3], a * .6);
  crescent(c, 0, 0, s * .92, tl - 2, h - 2, s * .22, p[2], a);
  crescent(c, 0, 0, s * .9, tl - 2 + (h - tl) * .35, h - 2, s * .1, p[0], a);
  c.restore();
  ring(c, p, 0, 0, s * outC(t), s * .015, fade(t, .2) * .6, .5);
  sparks(c, p, 0, 0, sd, seg(t, .3, 1), 24, s, s * .25, s * .022);
});
def('slash_multi', '乱れ斬り', '剣筋', 900, function (c, p, t, s, sd) {
  var R = rng(sd);
  for (var i = 0; i < 8; i++) {
    var st = i * .085, k = seg(t, st, st + .34), ang = R() * TAU, ox = (R() - .5) * s * .8, oy = (R() - .5) * s * .8;
    if (k <= 0 || k >= 1) continue;
    c.save(); c.translate(ox, oy); c.rotate(ang); swoosh(c, p, 0, s * .5, s * .7, -2.3, -.85, s * .12, k); c.restore();
    sparks(c, p, ox, oy, sd + i, k, 8, s * .4, 0, s * .018);
  }
  flash(c, p, 0, 0, s * .6, seg(t, .74, 1), .9);
});
def('slash_heavy', '兜割り', '剣筋', 760, function (c, p, t, s, sd) {
  swoosh(c, p, -s * .55, s * .1, s * .9, -2.0, .6, s * .34, seg(t, 0, .6));
  var h = seg(t, .2, 1);
  if (h <= 0) return;
  var gx = s * .2, gy = s * .66;
  flash(c, p, gx, gy, s * .5, h, .3); ring(c, p, gx, gy, s * .85 * outC(h), s * .03 * (1 - h), 1 - h, .28);
  var R = rng(sd);
  for (var i = 0; i < 7; i++) {
    var ang = -Math.PI * R(), l = s * (.25 + R() * .5) * outQ(seg(h, 0, .3));
    poly(c, p, s * .012 * (1 - h), boltPts(R, gx, gy, gx + Math.cos(ang) * l * 1.4, gy + Math.sin(ang) * l * .25, s * .1, 3), 1 - h);
  }
  for (i = 0; i < 10; i++) { var vx = (R() - .5) * s * 1.3, vy = s * (.4 + R() * .6); rock(c, PAL.earth, gx + vx * h, gy - vy * h * 2 + s * 1.3 * h * h, s * .045 * (1 - h * .5), h * 6 + i, sd + i, 1 - seg(h, .7, 1)); }
});
def('slash_wave', '飛ぶ斬撃', '剣筋', 700, function (c, p, t, s, sd) {
  var x = -s * .9 + s * 1.7 * outC(t), a = fade(t, .75);
  for (var i = 3; i >= 0; i--) crescent(c, x - i * s * .18 - s * .45, 0, s * .7, -1.15, 1.15, s * .3 * (1 - i * .18), i ? p[3] : p[2], a * (1 - i * .24));
  crescent(c, x - s * .45, 0, s * .69, -1.05, 1.05, s * .17, p[1], a);
  crescent(c, x - s * .45, 0, s * .685, -.85, .85, s * .06, p[0], a);
  var R = rng(sd);
  for (i = 0; i < 16; i++) { var y = (R() - .5) * s * 1.2, l = s * R() * .5; line(c, p, s * .006, x - s * .3 - l * 2, y, x - s * .3 - l, y, a * .7); }
});
def('slash_claw', '爪撃', '剣筋', 460, function (c, p, t, s, sd) {
  for (var i = -1; i <= 1; i++) { var k = seg(t, .04 * (i + 1), 1); c.save(); c.translate(i * s * .24, i * s * .05); swoosh(c, p, -s * .7, s * .15, s * .85, -1.15, .75, s * .09, k); c.restore(); }
  sparks(c, p, s * .1, s * .1, sd, seg(t, .25, 1), 22, s * .7, s * .4, s * .018);
});

/* 魔法陣 */
['五芒星陣', '六芒星陣', '八卦陣', '歯車陣', '月相陣', '七曜陣', '花輪陣', '邪眼陣'].forEach(function (nm, st) {
  def('circle_' + st, nm, '魔法陣', 2000, function (c, p, t, s, sd) {
    var a = fade(t, .82), bk = seg(t, 0, .3) - 1, sc = .7 + .3 * (1 + 2.2 * bk * bk * bk + 1.2 * bk * bk);
    circle(c, p, 0, 0, s * .88 * sc, st, sd, seg(t, 0, .55), t * 1.4, 1, a);
    var f = seg(t, .55, .8); if (f > 0 && f < 1) glow(c, 0, 0, s * 1.1, p[0], (1 - f) * .55);
    motes(c, p, 0, s * .1, sd, t, 28, s * 1.5, s * 1.2, s * .35, s * .016);
  });
  def('pillar_' + st, nm + '＋光柱', '魔法陣', 2000, function (c, p, t, s, sd) {
    var a = fade(t, .85), gy = s * .55, up = outQ(seg(t, .42, .6));
    circle(c, p, 0, gy, s * .85, st, sd, seg(t, 0, .4), t * 1.8, .32, a);
    if (up > 0) {
      var w = s * .42 * up * (1 - .75 * seg(t, .65, 1)), h = s * 1.55;
      [[p[3], 1.5, .5], [p[2], 1, .6], [p[1], .55, .75], [p[0], .2, 1]].forEach(function (l) {
        var g = c.createLinearGradient(0, gy - h, 0, gy); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.7, l[0]); g.addColorStop(1, l[0]);
        c.fillStyle = g; c.globalAlpha = a * l[2]; c.fillRect(-w * l[1], gy - h, w * l[1] * 2, h);
      });
      c.globalAlpha = 1;
      for (var i = 0; i < 3; i++) { var k = (t * 2.4 + i / 3) % 1; ring(c, p, 0, gy - k * h * .8, w * 1.7, s * .012, a * (1 - k) * up, .25); }
    }
    motes(c, p, 0, gy - s * .2, sd, t, 30, s * 1.1, s * .4, s * 1.1, s * .018);
  });
});
def('circle_triple', '多重展開陣', '魔法陣', 2200, function (c, p, t, s, sd) {
  var a = fade(t, .85);
  [[0, .85, .62, 0], [1, .62, .05, .15], [5, .42, -.48, .3]].forEach(function (l, i) {
    circle(c, p, 0, s * l[2], s * l[1], l[0], sd + i, seg(t, l[3], l[3] + .35), t * (i % 2 ? -2 : 1.6), .3, a);
  });
  motes(c, p, 0, s * .2, sd, t, 26, s * 1.2, s, s * .6, s * .016);
});

/* 雷 */
def('bolt_strike', '落雷', '雷', 460, function (c, p, t, s, sd) {
  var gy = s * .7, R = rng(sd * 13 + Math.floor(t * 14)), a = t < .55 ? 1 : fade(t, .55);
  glow(c, 0, -s * .9, s * .7, p[2], fade(t, .3));
  if (t > .06) bolt(c, p, R, (R() - .5) * s * .3, -s, 0, gy, s * .03 * (1 - .6 * t), a * (Math.floor(t * 14) % 4 === 2 ? .35 : 1), 5);
  var h = seg(t, .08, 1);
  flash(c, p, 0, gy, s * .55, h, .4); ring(c, p, 0, gy, s * .8 * outC(h), s * .022 * (1 - h), 1 - h, .3);
  sparks(c, p, 0, gy, sd, h, 34, s * .9, s * .35, s * .022);
});
def('bolt_chain', '連鎖雷', '雷', 800, function (c, p, t, s, sd) {
  var nodes = [[-.88, .3], [-.35, -.4], [.1, .28], [.52, -.3], [.88, .2]], R = rng(sd * 7 + Math.floor(t * 18));
  for (var i = 0; i < 4; i++) {
    var st = i * .12, k = seg(t, st, st + .55); if (k <= 0 || k >= 1) continue;
    var A = nodes[i], B = nodes[i + 1];
    bolt(c, p, R, A[0] * s, A[1] * s, B[0] * s, B[1] * s, s * .022, 1 - k * k, 2);
    glow(c, B[0] * s, B[1] * s, s * .22, p[1], 1 - k); sparks(c, p, B[0] * s, B[1] * s, sd + i, k, 12, s * .4, 0, s * .018);
  }
});
def('bolt_ball', '雷球', '雷', 1200, function (c, p, t, s, sd) {
  var gr = outC(seg(t, 0, .25)), a = fade(t, .8), R = rng(sd * 3 + Math.floor(t * 24)), r = s * .3 * gr;
  glow(c, 0, 0, r * 3, p[3], a * .8); glow(c, 0, 0, r * 1.6, p[2], a); glow(c, 0, 0, r, p[0], a);
  for (var i = 0; i < 7; i++) { var an = R() * TAU, l = r * (1.6 + R() * 1.4); bolt(c, p, R, Math.cos(an) * r * .4, Math.sin(an) * r * .4, Math.cos(an + (R() - .5)) * l, Math.sin(an + (R() - .5)) * l, s * .01, a, 1); }
});
def('bolt_storm', '雷雨', '雷', 1300, function (c, p, t, s, sd) {
  var R = rng(sd);
  for (var i = 0; i < 7; i++) {
    var x = (R() - .5) * s * 1.7, st = i * .1 + R() * .05, k = seg(t, st, st + .26), x0 = x + (R() - .5) * s * .4;
    puff(c, PAL.smoke, (i / 6 - .5) * s * 1.7, -s * .82, s * .26, Math.min(1, t * 5) * fade(t, .8));
    if (k <= 0 || k >= 1) continue;
    bolt(c, p, rng(sd + i * 9 + Math.floor(t * 20)), x0, -s * .75, x, s * .72, s * .02, 1 - k * k, 2);
    glow(c, x, s * .72, s * .28, p[1], 1 - k);
  }
});
def('bolt_field', '帯電', '雷', 1000, function (c, p, t, s, sd) {
  var R = rng(sd + Math.floor(t * 16) * 5), a = Math.min(1, t * 6) * fade(t, .8);
  glow(c, 0, 0, s * .8, p[3], a * .5);
  for (var i = 0; i < 9; i++) {
    var a1 = R() * TAU, a2 = a1 + .5 + R(), r = s * (.45 + R() * .3);
    bolt(c, p, R, Math.cos(a1) * r * .6, Math.sin(a1) * r, Math.cos(a2) * r * .6, Math.sin(a2) * r, s * .009, a * (.5 + R() * .5), 0);
  }
});
def('bolt_rail', '電磁砲', '雷', 900, function (c, p, t, s, sd) {
  var ch = seg(t, 0, .35), x = -s * .8;
  if (ch < 1) { glow(c, x, 0, s * .25 * ch, p[1], 1); var R0 = rng(sd); for (var i = 0; i < 20; i++) { var an = R0() * TAU, d = s * .5 * (1 - ((ch * 2 + R0()) % 1)); dot(c, x + Math.cos(an) * d, Math.sin(an) * d, s * .012, p[0], ch); } return; }
  var k = seg(t, .35, 1), w = s * .11 * (1 - k), R = rng(sd + Math.floor(t * 20));
  line(c, p, w, x, 0, s, 0, 1 - k * k);
  for (i = 0; i < 2; i++) bolt(c, p, R, x, 0, s, 0, s * .008, 1 - k, 3);
  for (i = 0; i < 4; i++) ring(c, p, x + s * (.2 + i * .42), 0, s * .1 * (1 + k * 2), s * .014 * (1 - k), 1 - k, 2.4);
  flash(c, p, x, 0, s * .4, k, .4);
});

/* 炎 */
def('fire_burst', '火炎爆発', '炎', 900, function (c, p, t, s, sd) {
  var R = rng(sd), e = outQ(seg(t, 0, .5));
  flash(c, p, 0, 0, s * .6, t, .18);
  for (var j = 0; j < 14; j++) { var an = R() * TAU, d = R() * s * .55 * e; puff(c, PAL.smoke, Math.cos(an) * d, Math.sin(an) * d - t * s * .3, s * .26 * (.4 + t), seg(t, .25, .45) * fade(t, .5) * .7); }
  glow(c, 0, -t * s * .1, s * (.45 + e * .5), p[3], fade(t, .3)); glow(c, 0, -t * s * .1, s * (.35 + e * .32), p[2], fade(t, .2)); glow(c, 0, 0, s * .42 * (1 - t * .6), p[0], fade(t, .1));
  for (var i = 0; i < 46; i++) {
    var a2 = R() * TAU, d2 = Math.sqrt(R()) * .78 * s * e, x = Math.cos(a2) * d2, y = Math.sin(a2) * d2 - t * s * .2, r = s * (.14 + R() * .16) * (1 - t * .5);
    glow(c, x, y, r * 1.6, p[3], fade(t, .5)); glow(c, x, y, r, p[2], fade(t, .35)); glow(c, x, y, r * .55, p[0], fade(t, .15));
  }
  ring(c, p, 0, 0, s * e, s * .02 * (1 - t), fade(t, .2), 1);
  sparks(c, p, 0, 0, sd, t, 44, s, s * .5, s * .022);
});
def('fire_pillar', '火柱', '炎', 1500, function (c, p, t, s, sd) {
  var gy = s * .7, up = outQ(seg(t, .1, .35)), a = fade(t, .72);
  ring(c, p, 0, gy, s * .5 * outC(seg(t, 0, .2)), s * .02, a, .3);
  if (up > 0) flames(c, p, 0, gy, sd, t, 90, s * .75, s * 1.7 * up, a * .8);
  motes(c, p, 0, gy - s * .5, sd, t, 30, s, s * .8, s * .7, s * .016);
});
def('fire_ball', '火球', '炎', 1000, function (c, p, t, s, sd) {
  var x = -s * .75 + s * 1.45 * inC(seg(t, .1, .7)), R = rng(sd), hit = seg(t, .7, 1);
  if (t < .7) {
    var g = outC(seg(t, 0, .2)), r = s * .2 * g;
    for (var i = 0; i < 26; i++) { var k = (R() + t * 4) % 1, px = x - k * s * .7 * seg(t, .1, .4), py = (R() - .5) * r * 2 * (1 - k); glow(c, px, py, r * (1 - k), k < .3 ? p[1] : p[2], 1 - k); }
    glow(c, x, 0, r * 1.8, p[2], 1); glow(c, x, 0, r, p[0], 1);
  } else {
    flash(c, p, x, 0, s * .6, hit, .5); flames(c, p, x, s * .25, sd, t, 40, s * .6, s * .8, 1 - hit);
    sparks(c, p, x, 0, sd, hit, 40, s * .8, s * .3, s * .022); ring(c, p, x, 0, s * .7 * outC(hit), s * .025 * (1 - hit), 1 - hit, 1);
  }
});
def('fire_breath', '火炎放射', '炎', 1400, function (c, p, t, s, sd) {
  var R = rng(sd), on = seg(t, 0, .15) * fade(t, .78);
  for (var i = 0; i < 110; i++) {
    var k = (R() + t * 3.2) % 1, spread = (R() - .5) * s * .9 * k, x = -s * .9 + k * s * 1.75, y = spread + Math.sin(k * 9 + i) * s * .03 - k * k * s * .15, r = s * (.04 + k * .16);
    glow(c, x, y, r, k < .25 ? p[0] : k < .5 ? p[1] : k < .8 ? p[2] : p[3], on * (1 - k * k));
  }
});
def('fire_aura', '燃え上がる闘気', '炎', 1500, function (c, p, t, s, sd) {
  var a = Math.min(1, t * 5) * fade(t, .75);
  ring(c, p, 0, s * .7, s * .45, s * .015, a, .28);
  flames(c, p, 0, s * .7, sd, t, 36, s * .9, s * 1.5, a * .55); motes(c, p, 0, s * .2, sd, t, 26, s * .9, s * .8, s * .8, s * .016);
});
def('fire_meteor', '隕石落下', '炎', 1500, function (c, p, t, s, sd) {
  var k = inC(seg(t, 0, .55)), gx = s * .1, gy = s * .65, x = -s * .9 + (gx + s * .9) * k, y = -s + (gy + s) * k, R = rng(sd);
  if (t < .55) {
    ring(c, p, gx, gy, s * .4, s * .012, seg(t, 0, .2), .3);
    for (var i = 0; i < 24; i++) { var u = R(); glow(c, x - u * s * .6 + (R() - .5) * s * .12, y - u * s * .7 + (R() - .5) * s * .12, s * .18 * (1 - u), u < .4 ? p[1] : p[2], 1 - u); }
    rock(c, PAL.earth, x, y, s * .17, t * 12, sd, 1); glow(c, x, y, s * .22, p[1], .7);
  } else {
    var h = seg(t, .55, 1);
    flash(c, p, gx, gy, s * .9, h, .35); flames(c, p, gx, gy, sd, t, 50, s * 1.1, s * .9, 1 - h);
    ring(c, p, gx, gy, s * 1.05 * outQ(h), s * .045 * (1 - h), 1 - h, .3);
    for (i = 0; i < 12; i++) { var vx = (R() - .5) * s * 1.7, vy = s * (.5 + R() * .7); rock(c, PAL.earth, gx + vx * h, gy - vy * h * 2 + s * 1.5 * h * h, s * .055 * (1 - h * .6), h * 7 + i, sd + i, 1 - seg(h, .7, 1)); }
    sparks(c, p, gx, gy, sd, h, 40, s, s * .5, s * .024);
  }
});

/* 氷 */
def('ice_spikes', '氷柱突き上げ', '氷', 1300, function (c, p, t, s, sd) {
  var R = rng(sd), gy = s * .7, br = seg(t, .72, 1); c.globalCompositeOperation = 'source-over';   /* 重ねて光らせると白く飛ぶ */
  ring(c, p, 0, gy, s * .9 * outC(seg(t, 0, .3)), s * .012, fade(t, .6), .25);
  for (var i = 0; i < 9; i++) {
    var x = (i / 8 - .5) * s * 1.5 + (R() - .5) * s * .12, h = s * (.4 + R() * .75) * (1 - Math.abs(i - 4) * .09), k = outQ(seg(t, .08 + i * .035, .26 + i * .035)), w = s * (.07 + R() * .06), an = (i - 4) * .09;
    if (k > 0 && br <= 0) { glow(c, x, gy - h * k * .5, h * .4, p[3], .5); crystal(c, p, x, gy, h * k, w, an, .95); }
    if (br > 0) for (var j = 0; j < 4; j++) { var vx = (R() - .5) * s * .6, vy = R() * s * .5; diamond(c, x + vx * br, gy - h * (j / 4) - vy * br + s * br * br, s * .07 * (1 - br), s * .025, R() * 6 + br * 5, j % 2 ? p[1] : p[2], 1 - br); }
  }
  motes(c, p, 0, s * .2, sd, t, 30, s * 1.7, s * .8, s * .2, s * .014);
});
def('ice_shards', '氷弾', '氷', 800, function (c, p, t, s, sd) {
  var R = rng(sd);
  for (var i = 0; i < 9; i++) {
    var st = i * .045, k = seg(t, st, st + .4), y0 = (R() - .5) * s * 1.3, y1 = (R() - .5) * s * .4;
    if (k <= 0) continue;
    if (k < 1) { var x = -s * .9 + s * 1.55 * k * k, y = y0 + (y1 - y0) * k, an = Math.atan2(y1 - y0, s * 3.1 * k + .01); line(c, p, s * .007, x - s * .3 * k, y - Math.sin(an) * s * .3 * k, x, y, .7); diamond(c, x, y, s * .16, s * .04, an, p[2], 1); diamond(c, x, y, s * .11, s * .018, an, p[0], 1); }
    else { var h = seg(t, st + .4, st + .65); sparks(c, p, s * .65, y1, sd + i, h, 10, s * .35, s * .15, s * .018); glow(c, s * .65, y1, s * .2, p[1], 1 - h); }
  }
});
def('ice_flower', '氷の結晶', '氷', 1600, function (c, p, t, s, sd) {
  var g = outC(seg(t, 0, .45)), a = fade(t, .7);
  glow(c, 0, 0, s * g, p[3], a * .7); c.save(); c.rotate(t * .7);
  for (var i = 0; i < 6; i++) {
    c.save(); c.rotate(i * TAU / 6); line(c, p, s * .016, 0, 0, s * .85 * g, 0, a);
    for (var j = 1; j <= 3; j++) { var x = s * .22 * j * g, l = s * (.28 - j * .06) * seg(t, .1 * j, .2 + .15 * j); line(c, p, s * .009, x, 0, x + l * .7, -l * .7, a); line(c, p, s * .009, x, 0, x + l * .7, l * .7, a); }
    c.restore();
  }
  c.restore(); flash(c, p, 0, 0, s * .5, seg(t, .45, 1), .4); motes(c, p, 0, 0, sd, t, 24, s * 1.7, s * 1.7, -s * .2, s * .014);
});
def('ice_blizzard', '吹雪', '氷', 1700, function (c, p, t, s, sd) {
  var R = rng(sd), a = seg(t, 0, .15) * fade(t, .8);
  for (var i = 0; i < 120; i++) {
    var sp = 1 + R(), k = (R() + t * sp * 1.6) % 1, x = -s + k * s * 2, y = (R() - .5) * s * 1.8 + Math.sin(k * 6 + i) * s * .1 + k * s * .2, z = R();
    if (z < .12) diamond(c, x, y, s * .07, s * .025, t * 9 + i, p[1], a);
    else { line(c, p, s * .003 * (1 + z), x - s * .09 * sp * z, y - s * .012, x, y, a * z); dot(c, x, y, s * .008 + z * s * .008, p[0], a); }
  }
});

/* 風 */
def('wind_tornado', '竜巻', '風', 1600, function (c, p, t, s, sd) {
  var a = seg(t, 0, .2) * fade(t, .75), R = rng(sd);
  for (var i = 0; i < 16; i++) {
    var u = i / 15, y = s * .72 - u * s * 1.5, r = s * (.1 + u * .62), ph = t * 16 + i * 1.3 + R(), x = Math.sin(t * 6 + u * 4) * s * .08 * u;
    c.save(); c.translate(x, y); c.scale(1, .24); crescent(c, 0, 0, r, ph, ph + 3.6, r * .22, i % 3 ? p[2] : p[1], a * .85); crescent(c, 0, 0, r * .9, ph + 3, ph + 5.2, r * .1, p[0], a * .7); c.restore();
  }
  for (i = 0; i < 22; i++) { var k = (R() + t * 1.4) % 1, an = R() * TAU + t * 14, rr = s * (.15 + k * .65); diamond(c, Math.cos(an) * rr, s * .72 - k * s * 1.5 + Math.sin(an) * rr * .24, s * .04, s * .014, an + 1.6, p[1], a); }
});
def('wind_blades', '真空刃', '風', 800, function (c, p, t, s, sd) {
  var R = rng(sd);
  for (var i = 0; i < 6; i++) {
    var st = i * .09, k = seg(t, st, st + .42), y = (R() - .5) * s * 1.2, tilt = (R() - .5) * 1.1;
    if (k <= 0 || k >= 1) continue;
    c.save(); c.translate(-s * .7 + s * 1.5 * k, y); c.rotate(tilt); var a = Math.sin(k * Math.PI);
    crescent(c, -s * .3, 0, s * .36, -1.2, 1.2, s * .12, p[2], a); crescent(c, -s * .3, 0, s * .355, -.9, .9, s * .045, p[0], a);
    line(c, p, s * .004, -s * .45, 0, -s * .1, 0, a * .6); c.restore();
  }
});
def('wind_petals', '花吹雪', '風', 1800, function (c, p, t, s, sd) {
  var R = rng(sd), a = seg(t, 0, .12) * fade(t, .8);
  for (var i = 0; i < 70; i++) {
    var k = (R() + t * (.6 + R() * .5)) % 1, r = s * (.2 + R() * .75), an = R() * TAU + t * 5 * (.5 + R()), x = Math.cos(an) * r + (k - .5) * s * .3, y = Math.sin(an) * r * .55 + (k - .5) * s * .9;
    c.save(); c.translate(x, y); c.rotate(an * 2); c.scale(1, .3 + .7 * Math.abs(Math.sin(t * 9 + i))); c.globalAlpha = a; c.fillStyle = i % 4 ? p[1] : p[2];
    c.beginPath(); c.moveTo(0, -s * .045); c.quadraticCurveTo(s * .045, 0, 0, s * .045); c.quadraticCurveTo(-s * .045, 0, 0, -s * .045); c.fill(); c.restore();
  }
  c.globalAlpha = 1;
});

/* 水 */
def('water_splash', '水しぶき', '水', 900, function (c, p, t, s, sd) {
  var R = rng(sd), gy = s * .6;
  for (var j = 0; j < 3; j++) { var k = seg(t, j * .14, j * .14 + .7); if (k > 0) ring(c, p, 0, gy, s * .9 * outC(k), s * .02 * (1 - k), 1 - k, .28); }
  for (var i = 0; i < 46; i++) {
    var vx = (R() - .5) * s * 1.6, vy = s * (.6 + R() * 1.1), kk = seg(t, R() * .1, .9);
    if (kk <= 0 || kk >= 1) continue;
    var x = vx * kk, y = gy - vy * kk * 1.9 + vy * 1.9 * kk * kk, an = Math.atan2(vy * 1.9 * (2 * kk - 1), vx);
    diamond(c, x, y, s * .07 * (1 - kk * .5), s * .02, an, i % 3 ? p[1] : p[0], 1 - kk * kk);
  }
  glow(c, 0, gy, s * .4, p[1], fade(t, 0) * .8);
});
def('water_wave', '大波', '水', 1500, function (c, p, t, s, sd) {
  var x = -s * 1.3 + s * 2.4 * t, a = fade(t, .8), gy = s * .7, R = rng(sd);
  [[p[3], 1, 0], [p[2], .84, -s * .1], [p[1], .62, -s * .2]].forEach(function (l, i) {
    var h = s * 1.25 * l[1], ox = x + l[2]; c.globalAlpha = a * (i ? .85 : 1); c.fillStyle = l[0]; c.beginPath();
    c.moveTo(ox - s * 1.1, gy); c.bezierCurveTo(ox - s * .5, gy - h * .25, ox - s * .25, gy - h, ox + s * .15, gy - h);
    c.bezierCurveTo(ox + s * .55, gy - h, ox + s * .6, gy - h * .55, ox + s * .33, gy - h * .55);
    c.bezierCurveTo(ox + s * .2, gy - h * .75, ox - s * .05, gy - h * .5, ox + s * .25, gy); c.fill();
  });
  c.globalAlpha = 1;
  for (var i = 0; i < 34; i++) { var u = R(); dot(c, x + s * (.1 + u * .55) + Math.sin(t * 20 + i) * s * .03, gy - s * (1.2 - u * .5) + (R() - .5) * s * .25, s * .022 * R() + s * .006, p[0], a); }
});
def('water_bubbles', '泡', '水', 1600, function (c, p, t, s, sd) {
  var R = rng(sd);
  for (var i = 0; i < 24; i++) {
    var d = R() * .6, k = seg(t, d, d + .4), x = (R() - .5) * s * 1.4 + Math.sin(k * 8 + i) * s * .06, y = s * .7 - k * s * (.8 + R() * .7), r = s * (.03 + R() * .09);
    if (k <= 0 || k >= 1) continue;
    if (k < .85) { ring(c, p, x, y, r, s * .006, .9, 1, 1); dot(c, x - r * .35, y - r * .35, r * .18, p[0], 1); } else sparks(c, p, x, y, sd + i, seg(k, .85, 1), 7, r * 2.5, 0, s * .012);
  }
});

/* 土 */
def('earth_spike', '岩槍', '土', 1100, function (c, p, t, s, sd) {
  var R = rng(sd), gy = s * .7;
  for (var i = 0; i < 6; i++) {
    var x = -s * .75 + i * s * .3, k = outQ(seg(t, i * .08, i * .08 + .18)), a = fade(t, .8), h = s * (.35 + i * .17);
    if (k <= 0) continue;
    crystal(c, p, x, gy, h * k, s * .13, (R() - .5) * .3, a);
    puff(c, p, x, gy, s * .2 * (.5 + seg(t, i * .08, 1)), fade(t, .3) * .7);
    for (var j = 0; j < 3; j++) { var h2 = seg(t, i * .08, i * .08 + .6), vx = (R() - .5) * s * .6; if (h2 < 1) rock(c, p, x + vx * h2, gy - s * .7 * h2 + s * .8 * h2 * h2, s * .04, h2 * 6, sd + i * 3 + j, 1 - h2 * h2); }
  }
});
def('earth_quake', '地割れ', '土', 1200, function (c, p, t, s, sd) {
  var R = rng(sd), gy = s * .45, a = fade(t, .75);
  for (var i = 0; i < 9; i++) {
    var an = i * TAU / 9 + R() * .5, l = s * (.6 + R() * .4) * outQ(seg(t, .02, .3));
    var pts = boltPts(R, 0, gy, Math.cos(an) * l, gy + Math.sin(an) * l * .35, s * .14, 4);
    var o = c.globalCompositeOperation; c.globalCompositeOperation = 'source-over';
    c.strokeStyle = p[3]; c.lineWidth = s * .05 * a; c.globalAlpha = a; c.beginPath(); pts.forEach(function (q) { c.lineTo(q[0], q[1]); }); c.stroke(); c.globalCompositeOperation = o;
    c.strokeStyle = p[1]; c.lineWidth = s * .012; c.stroke(); c.globalAlpha = 1;
  }
  for (i = 0; i < 16; i++) { var x = (R() - .5) * s * 1.6, k = seg(t, .08 + R() * .2, .95), h = s * (.3 + R() * .7); if (k > 0 && k < 1) rock(c, p, x, gy + (R() - .5) * s * .3 - Math.sin(k * Math.PI) * h, s * (.03 + R() * .06), k * 5 + i, sd + i, 1); }
  for (i = 0; i < 8; i++) puff(c, p, (i / 7 - .5) * s * 1.6, gy + s * .12, s * .25 * (.4 + t), seg(t, .05, .2) * fade(t, .35) * .7);
});
def('earth_wall', '土壁', '土', 1500, function (c, p, t, s, sd) {
  var R = rng(sd), gy = s * .7, a = fade(t, .82);
  for (var row = 0; row < 4; row++) for (var i = 0; i < 6; i++) {
    var k = outQ(seg(t, row * .06 + Math.abs(i - 2.5) * .02, .3 + row * .08)), x = (i - 2.5) * s * .26 + (row % 2) * s * .12;
    if (k > 0) rock(c, p, x, gy + s * .2 - (row + .7) * s * .3 * k, s * .18, (R() - .5) * .5, sd + row * 7 + i, a * k);
  }
  for (i = 0; i < 9; i++) puff(c, p, (i / 8 - .5) * s * 1.7, gy, s * .24 * (.5 + t), fade(t, .2) * .6);
});

/* 光 */
def('light_beam', '聖光線', '光', 1300, function (c, p, t, s, sd) {
  var ch = outC(seg(t, 0, .3)), fr = outQ(seg(t, .3, .42)), a = fade(t, .75), x = -s * .8, R = rng(sd);
  if (fr > 0) {
    var w = s * .24 * a * (1 + Math.sin(t * 60) * .07);
    [[p[3], 1.5, .5], [p[2], 1, .8], [p[1], .65, .95], [p[0], .32, 1]].forEach(function (l) { c.globalAlpha = a * l[2]; c.fillStyle = l[0]; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + s * .3, -w * l[1], x + s * 2 * fr, -w * l[1] * .85); c.lineTo(x + s * 2 * fr, w * l[1] * .85); c.quadraticCurveTo(x + s * .3, w * l[1], x, 0); c.fill(); });
    c.globalAlpha = 1;
    for (var i = 0; i < 22; i++) { var u = (R() + t * 3) % 1; line(c, p, s * .006, x + u * s * 1.8, (R() - .5) * w * 3, x + u * s * 1.8 + s * .15, (R() - .5) * w * .2 + (R() - .5) * w * 2, a * .7); }
  }
  glow(c, x, 0, s * .34 * ch, p[1], a); glow(c, x, 0, s * .17 * ch, p[0], a);
  ring(c, p, x, 0, s * .4 * (1 - ((t * 3) % 1)), s * .008, a * (1 - fr), 1);
});
def('light_rays', '天の光', '光', 1800, function (c, p, t, s, sd) {
  var R = rng(sd), a = seg(t, 0, .25) * fade(t, .72);
  for (var i = 0; i < 9; i++) {
    var x = (R() - .5) * s * 1.4, w = s * (.04 + R() * .12), al = a * (.25 + .3 * Math.abs(Math.sin(t * 4 + i)));
    var g = c.createLinearGradient(0, -s, 0, s * .8); g.addColorStop(0, p[0]); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalAlpha = al; c.fillStyle = g; c.beginPath(); c.moveTo(x * .3 - w * .4, -s); c.lineTo(x * .3 + w * .4, -s); c.lineTo(x + w, s * .8); c.lineTo(x - w, s * .8); c.fill();
  }
  c.globalAlpha = 1; motes(c, p, 0, s * .1, sd, t, 36, s * 1.5, s * 1.3, s * .3, s * .018);
});
def('light_nova', '閃光炸裂', '光', 900, function (c, p, t, s, sd) {
  var R = rng(sd), e = outQ(seg(t, 0, .6)), a = fade(t, .3);
  glow(c, 0, 0, s * (.3 + e), p[2], a); glow(c, 0, 0, s * .5 * (1 - t), p[0], 1);
  for (var i = 0; i < 24; i++) { var an = i * TAU / 24 + R() * .2, l = s * (.5 + R() * .5) * e; diamond(c, Math.cos(an) * l * .35, Math.sin(an) * l * .35, l * .65, s * .025 * (1 - t), an, i % 3 ? p[1] : p[0], a); }
  ring(c, p, 0, 0, s * e, s * .03 * (1 - t), a, 1);
});
def('light_swords', '光剣の雨', '光', 1600, function (c, p, t, s, sd) {
  var R = rng(sd), gy = s * .7;
  for (var i = 0; i < 11; i++) {
    var st = i * .045 + R() * .05, k = inC(seg(t, st, st + .25)), x = (R() - .5) * s * 1.6, a = fade(t, .78);
    if (seg(t, st, st + .25) <= 0) continue;
    var y = -s * 1.2 + (gy + s * 1.2) * k;
    if (k < 1) line(c, p, s * .012, x, y - s * .5, x, y - s * .2, .6);
    diamond(c, x, y - s * .12, s * .16, s * .05, Math.PI / 2, p[2], a); diamond(c, x, y - s * .12, s * .13, s * .022, Math.PI / 2, p[0], a);
    line(c, p, s * .01, x - s * .06, y - s * .13, x + s * .06, y - s * .13, a); line(c, p, s * .01, x, y - s * .14, x, y - s * .24, a);
    if (k >= 1) { var h = seg(t, st + .25, st + .55); ring(c, p, x, gy, s * .2 * outC(h), s * .012 * (1 - h), 1 - h, .3); sparks(c, p, x, gy, sd + i, h, 9, s * .3, s * .1, s * .016); }
  }
});

/* 闇 */
def('dark_void', '重力球', '闇', 1600, function (c, p, t, s, sd) {
  var g = outC(seg(t, 0, .3)), col = inC(seg(t, .75, .9)), r = s * .34 * g * (1 - col), R = rng(sd);
  if (col < 1) {
    for (var i = 0; i < 70; i++) { var k = (R() + t * 1.8) % 1, an = R() * TAU + k * 4, d = s * (1 - k) * .95 + r; dot(c, Math.cos(an) * d, Math.sin(an) * d * .8, s * .018 * k + s * .004, k > .6 ? p[0] : p[1], k * g); }
    glow(c, 0, 0, r * 2.4, p[2], 1);
    for (i = 0; i < 4; i++) { c.save(); c.rotate(t * 9 + i * 1.57); c.scale(1, .35 + i * .08); crescent(c, 0, 0, r * 1.7, 0, 4, r * .3, i % 2 ? p[1] : p[0], .8); c.restore(); }
    var o = c.globalCompositeOperation; c.globalCompositeOperation = 'source-over'; dot(c, 0, 0, r, '#06000e', 1); c.globalCompositeOperation = o;
    ring(c, p, 0, 0, r, s * .012, 1, 1);
  }
  var h = seg(t, .86, 1); if (h > 0) { glow(c, 0, 0, s * (.5 + .5 * h), p[1], 1 - h); glow(c, 0, 0, s * .4, p[0], 1 - h); softRing(c, 0, 0, s * (.4 + .7 * outC(h)), p[2], .5 * (1 - h)); }
});
def('dark_hands', '影の触手', '闇', 1600, function (c, p, t, s, sd) {
  var R = rng(sd), gy = s * .7, a = fade(t, .8);
  var o = c.globalCompositeOperation; c.globalCompositeOperation = 'source-over';
  c.globalAlpha = a * .85; c.fillStyle = '#0a0014'; c.beginPath(); c.ellipse(0, gy, s * .85 * outC(seg(t, 0, .25)), s * .18, 0, 0, TAU); c.fill(); c.globalCompositeOperation = o; c.globalAlpha = 1;
  ring(c, p, 0, gy, s * .85 * outC(seg(t, 0, .25)), s * .01, a, .21);
  for (var i = 0; i < 7; i++) {
    var x = (i / 6 - .5) * s * 1.3, h = s * (.6 + R() * .8) * outC(seg(t, .15 + R() * .2, .65)), ph = R() * 6;
    var prev = [x, gy];
    for (var j = 1; j <= 12; j++) { var u = j / 12, q = [x + Math.sin(u * 5 + t * 8 + ph) * s * .16 * u - x * u * .35, gy - h * u]; line(c, p, s * .035 * (1 - u) + s * .004, prev[0], prev[1], q[0], q[1], a * .85); prev = q; }
  }
});
def('dark_drain', '吸収', '闇', 1400, function (c, p, t, s, sd) {
  var R = rng(sd);
  for (var i = 0; i < 16; i++) {
    var d = R() * .45, k = seg(t, d, d + .5), y0 = (R() - .5) * s, bend = (R() - .5) * s * 1.2;
    if (k <= 0 || k >= 1) continue;
    for (var j = 0; j < 7; j++) { var u = clamp(k - j * .035), x = s * .75 - u * s * 1.5, y = y0 * (1 - u) * (1 - u) + bend * 2 * u * (1 - u); glow(c, x, y, s * .06 * (1 - j / 8), j ? p[2] : p[0], 1 - j / 8); }
  }
  glow(c, -s * .75, 0, s * .3, p[1], seg(t, .3, .6) * fade(t, .75));
});

/* 毒 */
def('poison_cloud', '毒霧', '毒', 1800, function (c, p, t, s, sd) {
  var R = rng(sd), a = seg(t, 0, .2) * fade(t, .65);
  for (var i = 0; i < 22; i++) { var x = (R() - .5) * s * 1.4 + Math.sin(t * 3 + i) * s * .08, y = (R() - .2) * s * .7 - t * s * .2; puff(c, p, x, y, s * (.16 + R() * .18) * (.5 + outC(seg(t, 0, .5)) * .6), a * .65); }
  for (i = 0; i < 20; i++) { var d = R() * .6, k = seg(t, d, d + .4); if (k > 0 && k < 1) ring(c, p, (R() - .5) * s * 1.2, s * .5 - k * s * .8, s * .025 + R() * s * .03, s * .006, 1 - k, 1, 1); }
});
def('poison_drip', '毒液', '毒', 1200, function (c, p, t, s, sd) {
  var R = rng(sd), gy = s * .68;
  for (var i = 0; i < 16; i++) {
    var d = R() * .55, k = seg(t, d, d + .3), x = (R() - .5) * s * 1.3;
    if (k <= 0) continue;
    if (k < 1) { var y = -s * .8 + (gy + s * .8) * k * k; line(c, p, s * .02, x, y - s * .15 * k, x, y, 1); dot(c, x, y, s * .035, p[1], 1); }
    else { var h = seg(t, d + .3, d + .6); ring(c, p, x, gy, s * .15 * outC(h) + 1, s * .012 * (1 - h), 1 - h, .3); sparks(c, p, x, gy, sd + i, h, 6, s * .2, s * .1, s * .016); }
  }
  c.globalAlpha = .7 * fade(t, .8); c.fillStyle = p[2]; c.beginPath(); c.ellipse(0, gy, s * .8 * seg(t, .2, .9), s * .08, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
});

/* 補助 */
def('heal', '回復', '補助', 1500, function (c, p, t, s, sd) {
  var a = fade(t, .75), R = rng(sd);
  ring(c, p, 0, s * .65, s * .55 * outC(seg(t, 0, .25)), s * .016, a, .3);
  for (var i = 0; i < 3; i++) { var k = seg(t, i * .18, i * .18 + .6); if (k > 0 && k < 1) ring(c, p, 0, s * .65 - k * s * 1.2, s * .5, s * .01, Math.sin(k * Math.PI), .28); }
  for (i = 0; i < 14; i++) { var d = R() * .55, kk = seg(t, d, d + .45), x = (R() - .5) * s, y = s * .5 - kk * s * 1.1, sz = s * (.04 + R() * .04); if (kk <= 0 || kk >= 1) continue; var al = Math.sin(kk * Math.PI); glow(c, x, y, sz * 2.4, p[2], al * .7); c.globalAlpha = al; c.fillStyle = p[0]; c.fillRect(x - sz * .28, y - sz, sz * .56, sz * 2); c.fillRect(x - sz, y - sz * .28, sz * 2, sz * .56); c.globalAlpha = 1; }
});
function arrows(c, p, t, s, sd, dir) {
  var R = rng(sd), a = fade(t, .75);
  ring(c, p, 0, s * .7 * dir, s * .55, s * .016, a, .3);
  for (var i = 0; i < 9; i++) {
    var d = R() * .5, k = seg(t, d, d + .45), x = (R() - .5) * s * 1.1, y = (s * .6 - k * s * 1.2) * dir, w = s * .09;
    if (k <= 0 || k >= 1) continue;
    var al = Math.sin(k * Math.PI);
    stroke3(c, p, s * .018, function (c) { c.moveTo(x - w, y + w * dir * .8); c.lineTo(x, y); c.lineTo(x + w, y + w * dir * .8); }, al);
    line(c, p, s * .006, x, y + w * dir, x, y + w * 3 * dir, al * .6);
  }
}
def('buff', '能力上昇', '補助', 1200, function (c, p, t, s, sd) { arrows(c, p, t, s, sd, 1); motes(c, p, 0, s * .1, sd, t, 20, s, s, s * .4, s * .015); });
def('debuff', '能力低下', '補助', 1200, function (c, p, t, s, sd) { arrows(c, p, t, s, sd, -1); });
def('shield', '障壁', '補助', 1600, function (c, p, t, s, sd) {
  var g = outC(seg(t, 0, .3)), a = fade(t, .8), r = s * .82 * g, hex = s * .15, hit = seg(t, .5, .75);
  glow(c, 0, 0, r * 1.15, p[3], a * .45); ring(c, p, 0, 0, r, s * .022, a, 1);
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip(); c.lineWidth = s * .008;
  for (var q = -6; q <= 6; q++) for (var j = -6; j <= 6; j++) {
    var x = q * hex * 1.73 + (j & 1) * hex * .87, y = j * hex * 1.5, d = Math.hypot(x, y);
    if (d > r + hex) continue;
    var near = hit > 0 && hit < 1 ? Math.max(0, 1 - Math.abs(Math.hypot(x - r * .7, y) - hit * s * 1.6) / (s * .25)) : 0;
    c.globalAlpha = a * clamp(.1 + .5 * Math.pow(d / (r + 1), 3) + near); c.strokeStyle = near > .4 ? p[0] : p[1];
    c.beginPath(); star(c, x, y, hex * .94, 6, 1, Math.PI / 6); c.stroke();
  }
  c.restore(); c.globalAlpha = 1;
  if (hit > 0 && hit < 1) { flash(c, p, r * .72, 0, s * .35, hit, .8); sparks(c, p, r * .75, 0, sd, hit, 18, s * .5, s * .15, s * .018); }
  crescent(c, 0, 0, r * .9, -2.7, -1.6, s * .08, p[0], a * .5);
});
def('sleep_stun', '気絶の星', '補助', 1600, function (c, p, t, s, sd) {
  var a = seg(t, 0, .1) * fade(t, .85);
  ring(c, p, 0, -s * .35, s * .6, s * .006, a * .5, .3);
  for (var i = 0; i < 5; i++) { var an = t * 9 + i * TAU / 5, x = Math.cos(an) * s * .6, y = -s * .35 + Math.sin(an) * s * .18, r = s * (.09 + Math.sin(an) * .025); glow(c, x, y, r * 2, p[2], a * .6); stroke3(c, p, s * .012, function (c) { star(c, x, y, r, 5, 2, an); }, a); }
});

/* 爆発・衝撃 */
def('explode', '爆発', '衝撃', 1100, function (c, p, t, s, sd) { FX.fire_burst.fn(c, p, t, s * 1.05, sd); var R = rng(sd + 1); for (var i = 0; i < 10; i++) { var an = R() * TAU, v = s * (.6 + R() * .6), h = outC(t); rock(c, PAL.smoke, Math.cos(an) * v * h, Math.sin(an) * v * h + s * .6 * t * t, s * .035, t * 9 + i, sd + i, fade(t, .6)); } });
def('shockwave', '衝撃波', '衝撃', 700, function (c, p, t, s, sd) {
  flash(c, p, 0, 0, s * .4, t, .25);
  for (var i = 0; i < 3; i++) { var k = seg(t, i * .1, i * .1 + .7); if (k > 0) ring(c, p, 0, 0, s * outQ(k), s * (.05 - i * .012) * (1 - k), 1 - k, 1); }
  var R = rng(sd); for (i = 0; i < 26; i++) { var an = R() * TAU, r1 = s * outC(t) * (.5 + R() * .4); line(c, p, s * .007 * (1 - t), Math.cos(an) * r1, Math.sin(an) * r1, Math.cos(an) * r1 * 1.25, Math.sin(an) * r1 * 1.25, 1 - t); }
});
/* 輪郭のない雲。むらのある形を1度だけ作り、色を付けて使い回す */
var CL = {};
function cloud(col, k) {
  var id = col + k; if (CL[id]) return CL[id];
  var n = 128, v = document.createElement('canvas'), c, R = rng(k * 37 + 5), i; v.width = v.height = n; c = v.getContext('2d');
  for (i = 0; i < 46; i++) { var an = R() * TAU, d = Math.sqrt(R()) * 34, x = 64 + Math.cos(an) * d, y = 64 + Math.sin(an) * d, r = 9 + R() * 17 * (1 - d / 60), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(.5, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  c.globalCompositeOperation = 'destination-out';   /* 中に薄い所を作り、のっぺりさせない */
  for (i = 0; i < 16; i++) { x = 24 + R() * 80; y = 24 + R() * 80; r = 5 + R() * 12; g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, n, n); return CL[id] = v;
}
function puffy(c, col, k, x, y, r, rot, a) { if (a <= .004 || r <= 0) return; c.save(); c.globalAlpha = clamp(a); c.translate(x, y); c.rotate(rot); c.drawImage(cloud(col, k), -r, -r, r * 2, r * 2); c.restore(); }
function softRing(c, x, y, r, col, a) {   /* 線にしない衝撃波。幅の広い、うすい光 */
  if (r <= 0 || a <= 0) return; var g = c.createRadialGradient(x, y, r * .45, x, y, r); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.62, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = clamp(a); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1;
}
def('soft_blast', 'やわらかい爆発', '衝撃', 1700, function (c, p, t, s, sd) {
  var R = rng(sd), e = outQ(seg(t, 0, .62)), o = c.globalCompositeOperation, i, an, d, x, y, q, b;
  c.globalCompositeOperation = 'source-over';   /* 煙：火の外がわから残る */
  for (i = 0; i < 15; i++) { an = R() * TAU; d = Math.sqrt(R()) * s * .62 * e; q = R(); b = R(); puffy(c, i % 3 ? PAL.smoke[3] : p[3], i % 5, Math.cos(an) * d, Math.sin(an) * d - t * s * .16 * q, s * (.24 + .24 * b) * (.35 + .8 * outC(t)), b * 6 + t * (q - .5) * 1.4, seg(t, .04, .22) * Math.pow(fade(t, .3), 1.5) * .62); }
  c.globalCompositeOperation = o;
  glow(c, 0, 0, s * (.55 + .5 * e), p[2], .55 * Math.pow(fade(t, 0), 3)); glow(c, 0, 0, s * .62, p[1], .85 * Math.pow(fade(seg(t, 0, .3), 0), 1.4)); glow(c, 0, 0, s * .4, p[0], Math.pow(fade(seg(t, 0, .2), 0), 1.2));
  for (i = 0; i < 26; i++) { an = R() * TAU; d = Math.sqrt(R()); q = R(); b = R(); x = Math.cos(an) * d * s * .66 * e; y = Math.sin(an) * d * s * .66 * e - t * s * .12 * q;
    var life = .42 + .5 * (1 - d) + .12 * q, u = seg(t, 0, life), r = s * (.15 + .17 * b) * (.45 + .75 * outC(u)), rot = b * 6 + t * (q - .5) * 2;   /* まん中ほど長く熱い */
    puffy(c, p[3], i % 5, x, y, r * 1.35, rot, .8 * fade(u, .35)); puffy(c, p[2], (i + 1) % 5, x, y, r * 1.1, rot, .75 * fade(u, .15)); puffy(c, p[1], (i + 2) % 5, x, y, r * .85, rot, .7 * Math.pow(fade(u, 0), 1.7)); puffy(c, p[0], (i + 3) % 5, x, y, r * .6, rot, .8 * Math.pow(fade(seg(u, 0, .45), 0), 1.5)); }
  for (i = 0; i < 34; i++) { an = R() * TAU; q = .35 + R() * .8; b = .45 + R() * .5; u = seg(t, 0, b); if (u >= 1) continue; d = s * q * outC(u); r = s * (.012 + .016 * R()); x = Math.cos(an) * d; y = Math.sin(an) * d + s * .1 * u * u; glow(c, x, y, r * 2.6, p[2], .7 * fade(u, .2)); glow(c, x, y, r, p[0], fade(u, .3)); }   /* 火の粉 */
});
def('hit_spark', '打撃の火花', '衝撃', 320, function (c, p, t, s, sd) {
  var R = rng(sd), a = fade(t, .35);
  glow(c, 0, 0, s * .55 * (1 - t * .4), p[2], a);
  for (var i = 0; i < 12; i++) { var an = i * TAU / 12 + R() * .4, l = s * (i % 2 ? .45 : .85) * outQ(t); diamond(c, Math.cos(an) * l * .45, Math.sin(an) * l * .45, l * .55, s * .045 * (1 - t), an, i % 3 ? p[1] : p[0], a); }
  dot(c, 0, 0, s * .16 * (1 - t), p[0], 1); sparks(c, p, 0, 0, sd, t, 16, s, s * .1, s * .025);
});
def('hit_crit', '会心の一撃', '衝撃', 650, function (c, p, t, s, sd) {
  var a = fade(t, .4), k = outQ(seg(t, 0, .25));
  diamond(c, 0, 0, s * k, s * .09 * a, -.6, p[2], a); diamond(c, 0, 0, -s * k, s * .09 * a, -.6, p[2], a);
  diamond(c, 0, 0, s * .75 * k, s * .035 * a, -.6, p[0], a); diamond(c, 0, 0, -s * .75 * k, s * .035 * a, -.6, p[0], a);
  FX.hit_spark.fn(c, p, seg(t, .05, .7), s * .8, sd);
  ring(c, p, 0, 0, s * .9 * outC(t), s * .03 * (1 - t), 1 - t, 1);
});
def('smoke_bomb', '煙幕', '衝撃', 1600, function (c, p, t, s, sd) {
  var R = rng(sd), e = outQ(seg(t, 0, .35));
  flash(c, PAL.gold, 0, s * .3, s * .3, t, .1);
  for (var i = 0; i < 30; i++) { var an = R() * TAU, d = R() * s * .7 * e; puff(c, PAL.smoke, Math.cos(an) * d, s * .25 + Math.sin(an) * d * .65 - t * s * .25 * R(), s * (.14 + R() * .16) * (.5 + e * .7), fade(t, .45) * .9); }
});

/* 打撃（格闘） */
def('punch', '拳打', '格闘', 360, function (c, p, t, s, sd) {
  var k = outQ(seg(t, 0, .35)), x = -s * .6 + s * 1.1 * k, a = fade(t, .4), R = rng(sd);
  for (var i = 0; i < 10; i++) { var y = (R() - .5) * s * .5; line(c, p, s * .01, x - s * (.4 + R() * .5), y * 1.4, x - s * .15, y * .7, a * .8); }
  crescent(c, x - s * .2, 0, s * .36, -1.3, 1.3, s * .13 * a, p[1], a);
  var h = seg(t, .25, 1); if (h > 0) FX.hit_spark.fn(c, p, h, s * .65, sd);
});
def('kick_arc', '蹴りの軌跡', '格闘', 460, function (c, p, t, s, sd) {
  swoosh(c, p, -s * .1, s * .25, s * .8, 2.6, -.5, s * .3, t);
  var h = seg(t, .32, 1); if (h > 0) { c.save(); c.translate(s * .6, -s * .14); FX.hit_spark.fn(c, p, h, s * .5, sd); c.restore(); }
});
def('rush', '連打', '格闘', 900, function (c, p, t, s, sd) {
  var R = rng(sd);
  for (var i = 0; i < 14; i++) {
    var st = i * .055, k = seg(t, st, st + .2), x = s * .15 + (R() - .5) * s * .8, y = (R() - .5) * s * 1.1;
    if (k <= 0 || k >= 1) continue;
    line(c, p, s * .02 * (1 - k), x - s * .9, y * .5, x, y, 1 - k);
    c.save(); c.translate(x, y); FX.hit_spark.fn(c, p, k, s * .34, sd + i); c.restore();
  }
});
def('palm_wave', '掌底波', '格闘', 800, function (c, p, t, s, sd) {
  var x = -s * .65;
  glow(c, x, 0, s * .35, p[1], fade(t, .2));
  for (var i = 0; i < 4; i++) { var k = seg(t, i * .1, i * .1 + .6); if (k <= 0 || k >= 1) continue; var px = x + s * 1.5 * outC(k); crescent(c, px - s * .2 - k * s * .2, 0, s * (.25 + k * .5), -1.2, 1.2, s * .13 * (1 - k), p[i ? 2 : 1], 1 - k); crescent(c, px - s * .2 - k * s * .2, 0, s * (.248 + k * .5), -.9, .9, s * .045 * (1 - k), p[0], 1 - k); }
  motes(c, p, 0, 0, sd, t, 16, s * 1.4, s * .7, s * .1, s * .016);
});
def('ki_blast', '気弾', '格闘', 1000, function (c, p, t, s, sd) {
  var ch = outC(seg(t, 0, .35)), mv = inC(seg(t, .38, .72)), x = -s * .7 + s * 1.35 * mv, h = seg(t, .72, 1), R = rng(sd);
  if (t < .72) {
    for (var i = 0; i < 24; i++) { var an = R() * TAU, k = (R() + t * 4) % 1, d = s * .6 * (1 - k); if (t < .38) line(c, p, s * .006, -s * .7 + Math.cos(an) * d, Math.sin(an) * d, -s * .7 + Math.cos(an) * d * .7, Math.sin(an) * d * .7, k * ch); else dot(c, x - k * s * .8, (R() - .5) * s * .3 * (1 - k), s * .02 * (1 - k), p[1], 1 - k); }
    var r = s * .22 * ch; glow(c, x, 0, r * 2.4, p[2], .9); glow(c, x, 0, r * 1.2, p[0], 1); ring(c, p, x, 0, r * 1.15, s * .008, .8, 1);
  } else { flash(c, p, x, 0, s * .7, h, .5); ring(c, p, x, 0, s * .85 * outQ(h), s * .04 * (1 - h), 1 - h, 1); sparks(c, p, x, 0, sd, h, 40, s * .9, 0, s * .024); }
});
def('aura', '闘気解放', '格闘', 1500, function (c, p, t, s, sd) {
  var a = Math.min(1, t * 5) * fade(t, .75), R = rng(sd);
  flash(c, p, 0, s * .1, s * .5, t, .2);
  for (var i = 0; i < 3; i++) { var k = (t * 2 + i / 3) % 1; ring(c, p, 0, s * .7, s * (.2 + k * .7), s * .018 * (1 - k), a * (1 - k), .26); }
  for (i = 0; i < 26; i++) { var x = (R() - .5) * s * 1.1, u = (R() + t * (2.4 + R())) % 1, y = s * .7 - u * s * 1.5; diamond(c, x * (1 - u * .35), y, s * .26 * (1 - u), s * .03 * (1 - u), -Math.PI / 2, i % 3 ? p[2] : p[1], a * .9); }
  glow(c, 0, s * .15, s * .75, p[3], a * .7);
});

/* 移動 */
def('dash', '疾走', '移動', 500, function (c, p, t, s, sd) {
  var R = rng(sd), a = fade(t, .4), x = -s * .7 + s * 1.3 * outC(t);
  for (var i = 0; i < 16; i++) { var y = (R() - .5) * s * 1.1, l = s * (.3 + R() * .8); line(c, p, s * .007, x - l, y, x - l * .15, y, a * (.4 + R() * .6)); }
  for (i = 0; i < 7; i++) puff(c, PAL.smoke, -s * .7 + i * s * .17, s * .65 - t * s * .1, s * .12 * (.5 + t), seg(t, i * .05, i * .05 + .1) * fade(t, .3) * .8);
});
def('jump_dust', '跳躍の土煙', '移動', 550, function (c, p, t, s, sd) {
  var R = rng(sd), gy = s * .7, e = outC(t);
  for (var i = 0; i < 16; i++) { var d = i % 2 ? 1 : -1; puff(c, p, d * e * s * (.15 + R() * .65), gy - R() * s * .18 * e, s * (.08 + R() * .1) * (.6 + e), fade(t, .25) * .85); }
  ring(c, PAL.smoke, 0, gy, s * .7 * e, s * .012 * (1 - t), 1 - t, .22);
});
def('landing', '着地の衝撃', '移動', 650, function (c, p, t, s, sd) {
  FX.jump_dust.fn(c, p, t, s * 1.1, sd);
  var R = rng(sd + 2), gy = s * .77;
  for (var i = 0; i < 10; i++) { var vx = (R() - .5) * s * 1.5, vy = s * (.3 + R() * .4); rock(c, p, vx * t, gy - vy * 2 * t + vy * 2 * t * t, s * .035, t * 8, sd + i, fade(t, .6)); }
});
def('teleport', '瞬間移動', '移動', 900, function (c, p, t, s, sd) {
  var R = rng(sd), k = t < .5 ? seg(t, 0, .5) : 1 - seg(t, .5, 1), w = s * .5 * (1 - inC(k));
  c.globalAlpha = .8 * Math.sin(t * Math.PI); c.fillStyle = p[2]; c.beginPath(); c.ellipse(0, 0, w * .5 + s * .02, s * (.6 + k * .4), 0, 0, TAU); c.fill(); c.globalAlpha = 1;
  for (var i = 0; i < 40; i++) { var x = (R() - .5) * s * .9 * (1 - k * .8), y = (R() - .5) * s * 1.6, l = s * (.05 + k * .35 * R()); line(c, p, s * .006, x, y - l, x, y + l, Math.sin(t * Math.PI) * (.4 + R() * .6)); }
  ring(c, p, 0, s * .7, s * .55 * Math.sin(t * Math.PI), s * .014, 1, .25); flash(c, p, 0, 0, s * .45, seg(t, .46, .75), .9);
});
def('afterimage', '残像', '移動', 700, function (c, p, t, s, sd) {
  for (var i = 0; i < 6; i++) {
    var st = i * .07, k = outC(seg(t, st, st + .4)), al = fade(t, st + .15) * (.25 + i * .13);
    if (seg(t, st, 1) <= 0) continue;
    var x = -s * .75 + i * s * .27;
    c.globalAlpha = clamp(al * k); c.fillStyle = i === 5 ? p[1] : p[2];
    c.beginPath(); c.arc(x + s * .08, -s * .42, s * .13, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(x - s * .08, -s * .28); c.lineTo(x + s * .2, -s * .26); c.lineTo(x + s * .08, s * .18); c.lineTo(x + s * .25, s * .65); c.lineTo(x + s * .12, s * .68); c.lineTo(x - s * .03, s * .28); c.lineTo(x - s * .2, s * .68); c.lineTo(x - s * .32, s * .63); c.lineTo(x - s * .12, s * .15); c.fill();
  }
  c.globalAlpha = 1;
});

/* 射撃・投擲 */
def('muzzle', '発砲', '射撃', 260, function (c, p, t, s, sd) {
  var R = rng(sd), a = fade(t, .2), x = -s * .45;
  glow(c, x, 0, s * .5, p[2], a);
  diamond(c, x, 0, s * .85 * (1 - t * .5), s * .16 * (1 - t), 0, p[1], a); diamond(c, x, 0, s * .55, s * .08 * (1 - t), 0, p[0], a);
  diamond(c, x, 0, s * .4, s * .07 * (1 - t), -1.1, p[1], a); diamond(c, x, 0, s * .4, s * .07 * (1 - t), 1.1, p[1], a);
  for (var i = 0; i < 5; i++) puff(c, PAL.smoke, x + s * .3 * t + R() * s * .4, (R() - .5) * s * .2 - t * s * .15, s * .12 * (.3 + t), t * fade(t, .5) * .8);
  sparks(c, p, x, 0, sd, t, 10, s * .8, 0, s * .018);
});
def('tracer', '弾丸', '射撃', 420, function (c, p, t, s, sd) {
  var R = rng(sd);
  for (var i = 0; i < 3; i++) { var k = seg(t, i * .14, i * .14 + .35), y = (R() - .5) * s * .22; if (k > 0 && k < 1) { var x = -s * .9 + s * 1.6 * k; line(c, p, s * .012, x - s * .4 * Math.min(1, k * 3), y, x, y, 1); glow(c, x, y, s * .09, p[0], 1); } var h = seg(t, i * .14 + .35, i * .14 + .6); if (h > 0 && h < 1) sparks(c, p, s * .7, y, sd + i, h, 10, s * .35, s * .2, s * .018); }
});
def('arrow', '矢', '射撃', 650, function (c, p, t, s, sd) {
  var k = seg(t, 0, .45), x = -s * .9 + s * 1.55 * k, wob = k >= 1 ? Math.sin((t - .45) * 90) * fade(t, .45) * .08 * (1 - seg(t, .45, .7)) : 0, a = fade(t, .85);
  if (k < 1) for (var i = -1; i <= 1; i++) line(c, p, s * .004, x - s * .8, i * s * .05, x - s * .35, i * s * .025, .7);
  c.save(); c.translate(x, 0); c.rotate(wob);
  line(c, PAL.earth, s * .012, -s * .5, 0, 0, 0, a); diamond(c, 0, 0, s * .13, s * .045, 0, p[1], a);
  diamond(c, -s * .5, 0, s * .1, s * .06, 0, p[2], a); c.restore();
  if (k >= 1) { var h = seg(t, .45, .85); sparks(c, p, s * .72, 0, sd, h, 14, s * .35, s * .2, s * .018); ring(c, p, s * .72, 0, s * .25 * outC(h), s * .014 * (1 - h), 1 - h, 1); }
});
def('shuriken', '手裏剣', '射撃', 600, function (c, p, t, s, sd) {
  for (var i = 0; i < 3; i++) {
    var k = seg(t, i * .1, i * .1 + .5), y = (i - 1) * s * .4 * k; if (k <= 0 || k >= 1) continue;
    var x = -s * .85 + s * 1.65 * k; line(c, p, s * .008, x - s * .45, y * .7, x, y, .6);
    c.save(); c.translate(x, y); c.rotate(k * 28); for (var j = 0; j < 4; j++) diamond(c, 0, 0, s * .15, s * .04, j * Math.PI / 2, p[2], 1); dot(c, 0, 0, s * .03, p[0], 1); c.restore();
  }
});
def('missile', '誘導弾', '射撃', 1200, function (c, p, t, s, sd) {
  var R = rng(sd);
  for (var i = 0; i < 6; i++) {
    var st = i * .05, k = seg(t, st, st + .6), by = (i % 2 ? 1 : -1) * s * (.5 + R() * .5);
    var P = function (u) { return [(1 - u) * (1 - u) * -s * .85 + 2 * u * (1 - u) * -s * .2 + u * u * s * .65, (1 - u) * (1 - u) * s * .2 + 2 * u * (1 - u) * by + u * u * (i - 2.5) * s * .05]; };
    for (var j = 14; j >= 0; j--) { var u = k - j * .022; if (u <= 0 || u >= 1) continue; var q = P(u); puff(c, PAL.smoke, q[0], q[1], s * (.02 + j * .004), (1 - j / 15) * .8); }
    if (k > 0 && k < 1) { var h = P(k); glow(c, h[0], h[1], s * .1, p[1], 1); dot(c, h[0], h[1], s * .025, p[0], 1); }
    var e = seg(t, st + .6, st + .85); if (e > 0 && e < 1) { flash(c, p, s * .65, (i - 2.5) * s * .05, s * .28, e, .8); sparks(c, p, s * .65, (i - 2.5) * s * .05, sd + i, e, 12, s * .45, s * .1, s * .018); }
  }
});

/* 取得・演出 */
def('pickup', '取得のきらめき', '演出', 700, function (c, p, t, s, sd) {
  var R = rng(sd);
  ring(c, p, 0, 0, s * .6 * outC(t), s * .02 * (1 - t), 1 - t, 1);
  for (var i = 0; i < 10; i++) { var an = R() * TAU, d = s * (.2 + R() * .6) * outC(t), k = seg(t, R() * .3, .7 + R() * .3), r = s * .13 * Math.sin(k * Math.PI), x = Math.cos(an) * d, y = Math.sin(an) * d; for (var j = 0; j < 4; j++) diamond(c, x, y, r, r * .18, j * Math.PI / 2, p[j % 2 ? 1 : 0], 1); glow(c, x, y, r, p[2], .7); }
});
def('levelup', 'レベルアップ', '演出', 1600, function (c, p, t, s, sd) {
  var a = fade(t, .75), R = rng(sd);
  for (var i = 0; i < 18; i++) { var an = i * TAU / 18 + t * .8; diamond(c, Math.cos(an) * s * .4, Math.sin(an) * s * .4, s * .55 * outC(seg(t, 0, .35)), s * .035, an, i % 2 ? p[2] : p[3], a * .7); }
  FX.light_nova.fn(c, p, seg(t, 0, .6), s * .7, sd);
  for (i = 0; i < 26; i++) { var k = seg(t, R() * .4, 1), x = (R() - .5) * s * 1.6; if (k > 0 && k < 1) diamond(c, x, s * .8 - k * s * 1.7, s * .06 * (1 - k), s * .02, -Math.PI / 2, p[1], 1 - k); }
  ring(c, p, 0, 0, s * .35 * outC(seg(t, .1, .4)), s * .02, a, 1);
});
def('coin_burst', '金貨が飛び散る', '演出', 1200, function (c, p, t, s, sd) {
  var R = rng(sd), gy = s * .7;
  for (var i = 0; i < 22; i++) {
    var vx = (R() - .5) * s * 1.7, vy = s * (.7 + R() * 1), k = seg(t, R() * .15, .9), x = vx * k, y = Math.min(gy, gy - s * .3 - vy * k * 2.4 + vy * 2.6 * k * k), w = Math.abs(Math.sin(k * 14 + i));
    if (k <= 0) continue;
    var o = c.globalCompositeOperation; c.globalCompositeOperation = 'source-over'; c.globalAlpha = fade(t, .8);
    c.fillStyle = p[3]; c.beginPath(); c.ellipse(x, y, s * .06 * (w * .85 + .15), s * .06, 0, 0, TAU); c.fill(); c.fillStyle = p[2]; c.beginPath(); c.ellipse(x, y, s * .045 * (w * .85 + .15), s * .045, 0, 0, TAU); c.fill(); c.globalCompositeOperation = o; c.globalAlpha = 1;
    if (w > .93) glow(c, x, y, s * .09, p[0], .8);
  }
});
def('death_scatter', '消滅', '演出', 1400, function (c, p, t, s, sd) {
  var R = rng(sd);
  for (var i = 0; i < 90; i++) { var x0 = (R() - .5) * s * .8, y0 = (R() - .5) * s * 1.4, d = (y0 / s + .7) * .35, k = seg(t, d, d + .45), sz = s * .05; if (k >= 1) continue; var x = x0 + k * k * s * (R() * .7), y = y0 - k * s * .5 * R(); c.globalAlpha = 1 - k; c.fillStyle = k < .1 ? p[3] : k < .5 ? p[1] : p[2]; c.fillRect(x, y, sz * (1 - k * .5), sz * (1 - k * .5)); }
  c.globalAlpha = 1;
});

/* Gemini の指摘で足した分（予兆・防御・状態異常・宝箱） */
def('guard_spark', 'ガード', '衝撃', 380, function (c, p, t, s, sd) {
  var a = fade(t, .3);
  crescent(c, -s * .45, 0, s * .65, -1.25, 1.25, s * .16 * a, p[2], a); crescent(c, -s * .45, 0, s * .645, -.9, .9, s * .05 * a, p[0], a);
  flash(c, p, s * .2, 0, s * .35, t, .4); sparks(c, p, s * .2, 0, sd, t, 22, s * .75, s * .3, s * .025);
});
def('parry', '弾き（パリィ）', '衝撃', 600, function (c, p, t, s, sd) {
  var a = fade(t, .45), k = outQ(seg(t, 0, .2));
  line(c, p, s * .04 * a, -s * .7 * k, s * .7 * k, s * .7 * k, -s * .7 * k, a);
  line(c, p, s * .025 * a, -s * .55 * k, -s * .55 * k, s * .55 * k, s * .55 * k, a);
  flash(c, p, 0, 0, s * .65, t, .45); ring(c, p, 0, 0, s * outQ(t), s * .03 * (1 - t), 1 - t, 1); sparks(c, p, 0, 0, sd, t, 30, s, s * .2, s * .024);
});
def('crack_screen', '亀裂', '衝撃', 900, function (c, p, t, s, sd) {
  var R = rng(sd), a = fade(t, .6), k = outQ(seg(t, 0, .2));
  for (var i = 0; i < 9; i++) { var an = i * TAU / 9 + R() * .5, l = s * (.55 + R() * .45) * k; poly(c, p, s * .009, boltPts(R, 0, 0, Math.cos(an) * l, Math.sin(an) * l, s * .16, 3), a); }
  for (i = 0; i < 12; i++) { var a1 = R() * TAU, r = s * (.15 + R() * .35) * k; line(c, p, s * .006, Math.cos(a1) * r, Math.sin(a1) * r, Math.cos(a1 + .5) * r, Math.sin(a1 + .5) * r, a); }
  flash(c, p, 0, 0, s * .5, t, .2);
});
def('warn_circle', '範囲の予兆', '予兆', 1400, function (c, p, t, s, sd) {
  var k = seg(t, 0, .82), a = seg(t, 0, .1) * fade(t, .9), blink = k > .6 && Math.floor(t * 30) % 2 ? 1 : .6;
  c.globalAlpha = a * .25; c.fillStyle = p[2]; c.beginPath(); c.ellipse(0, s * .4, s * .9, s * .36, 0, 0, TAU); c.fill();
  c.globalAlpha = a * .45 * blink; c.beginPath(); c.ellipse(0, s * .4, s * .9 * k, s * .36 * k, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
  ring(c, p, 0, s * .4, s * .9, s * .015, a * blink, .4);
  var h = seg(t, .82, 1); if (h > 0) { flash(c, p, 0, s * .3, s * .8, h, .9); ring(c, p, 0, s * .4, s * (.9 + h * .2), s * .04 * (1 - h), 1 - h, .4); }
});
def('warn_line', '直線の予兆', '予兆', 1400, function (c, p, t, s, sd) {
  var k = seg(t, 0, .82), a = seg(t, 0, .1) * fade(t, .9), h = s * .26;
  c.globalAlpha = a * .22; c.fillStyle = p[2]; c.fillRect(-s * .95, -h, s * 1.9, h * 2);
  c.globalAlpha = a * .4; c.fillRect(-s * .95, -h, s * 1.9 * k, h * 2); c.globalAlpha = 1;
  line(c, p, s * .01, -s * .95, -h, s * .95, -h, a); line(c, p, s * .01, -s * .95, h, s * .95, h, a);
  for (var i = 0; i < 5; i++) { var x = -s * .8 + ((i / 5 + t * 1.5) % 1) * s * 1.6; line(c, p, s * .012, x - h * .4, -h * .6, x, 0, a * .8); line(c, p, s * .012, x, 0, x - h * .4, h * .6, a * .8); }
  var f = seg(t, .82, 1); if (f > 0) line(c, p, h * (1 - f), -s * .95, 0, s * .95, 0, 1 - f);
});
def('chains', '呪いの鎖', '補助', 1600, function (c, p, t, s, sd) {
  var a = fade(t, .82), k = outC(seg(t, 0, .4)), tight = outC(seg(t, .4, .55));
  [[-.95, -.8, .95, .5], [.95, -.8, -.95, .5], [-1, .15, 1, -.1]].forEach(function (L, i) {
    for (var j = 0; j < 16; j++) { var u = j / 15; if (u > k) break; var x = (L[0] + (L[2] - L[0]) * u) * s, y = (L[1] + (L[3] - L[1]) * u) * s + Math.sin(u * Math.PI) * s * .2 * (1 - tight) * (i - 1); c.save(); c.translate(x, y); c.rotate(Math.atan2(L[3] - L[1], L[2] - L[0])); stroke3(c, p, s * .012, function (c) { c.ellipse(0, 0, s * .085, s * (j % 2 ? .045 : .012), 0, 0, TAU); }, a); c.restore(); }
  });
  flash(c, p, 0, 0, s * .5, seg(t, .42, 1), .35);
});
def('freeze', '凍結', '氷', 1700, function (c, p, t, s, sd) {
  var R = rng(sd), g = outC(seg(t, 0, .3)), br = seg(t, .75, 1), gy = s * .72;
  if (br <= 0) {
    var pts = [[-.38, 0], [-.55, -.6], [-.34, -1.25], [.04, -1.45], [.42, -1.15], [.52, -.5], [.36, 0]];
    c.globalAlpha = .38 * g; c.fillStyle = p[2]; c.beginPath(); pts.forEach(function (q) { c.lineTo(q[0] * s, gy + q[1] * s * g); }); c.closePath(); c.fill();
    c.strokeStyle = p[0]; c.lineWidth = s * .014; c.globalAlpha = g; c.stroke(); c.beginPath(); c.moveTo(-.34 * s, gy - 1.25 * s * g); c.lineTo(-.08 * s, gy - .7 * s * g); c.lineTo(-.38 * s, gy); c.moveTo(-.08 * s, gy - .7 * s * g); c.lineTo(.42 * s, gy - 1.15 * s * g); c.lineWidth = s * .007; c.stroke(); c.globalAlpha = 1;
    for (var i = 0; i < 5; i++) crystal(c, p, (i - 2) * s * .2, gy, s * .28 * g * (.5 + R()), s * .07, (i - 2) * .25, .9);
    glow(c, -s * .2, gy - s * g, s * .2, p[0], Math.max(0, Math.sin(t * 14)) * .8);
  } else for (var j = 0; j < 40; j++) { var x = (R() - .5) * s * .9, y = gy - R() * s * 1.3, vx = x * (1 + R() * 2) * br; diamond(c, x + vx, y - s * .3 * br + s * 1.2 * br * br, s * .1 * (1 - br), s * .035, R() * 6 + br * 6, j % 2 ? p[1] : p[2], 1 - br); }
});
def('ripple', '波紋', '水', 1500, function (c, p, t, s, sd) {
  for (var i = 0; i < 4; i++) { var k = seg(t, i * .15, i * .15 + .55); if (k > 0 && k < 1) ring(c, p, 0, s * .2, s * .95 * outC(k), s * .018 * (1 - k), 1 - k, .36); }
  flash(c, p, 0, s * .2, s * .2, t, .25);
});
def('portal', '次元の門', '演出', 2200, function (c, p, t, s, sd) {
  var g = outC(seg(t, 0, .25)) * (1 - inC(seg(t, .82, 1))), R = rng(sd);
  if (g <= 0) return;
  c.save(); c.scale(.62 * g, g);
  glow(c, 0, 0, s * 1.05, p[3], .9); var o = c.globalCompositeOperation; c.globalCompositeOperation = 'source-over'; dot(c, 0, 0, s * .6, '#05000c', .92); c.globalCompositeOperation = o;
  for (var i = 0; i < 22; i++) { var r = s * (.28 + R() * .6), an = R() * TAU + t * 9 * (1.2 - r / s); crescent(c, 0, 0, r, an, an + 1 + R(), s * .05, i % 3 ? p[2] : p[1], .75); }
  ring(c, p, 0, 0, s * .82, s * .025, 1, 1); c.restore();
  motes(c, p, 0, 0, sd, t, 26, s, s * 1.6, s * .1, s * .016);
});
def('chest_open', '宝箱の開放', '演出', 1800, function (c, p, t, s, sd) {
  var open = outC(seg(t, .25, .42)), a = fade(t, .85), gy = s * .65, w = s * .48, shake = t < .25 ? Math.sin(t * 160) * s * .02 : 0, R = rng(sd);
  c.save(); c.translate(shake, 0);
  if (open > 0) for (var i = 0; i < 9; i++) { var an = -Math.PI / 2 + (i - 4) * .22; diamond(c, Math.cos(an) * s * .45 * open, gy - s * .42 + Math.sin(an) * s * .45 * open, s * .7 * open, s * .05, an, i % 2 ? p[1] : p[2], a * .55); }
  var o = c.globalCompositeOperation; c.globalCompositeOperation = 'source-over'; c.globalAlpha = a;
  c.fillStyle = '#6a3a16'; c.fillRect(-w, gy - s * .38, w * 2, s * .38); c.fillStyle = '#d8a62c'; c.fillRect(-w, gy - s * .4, w * 2, s * .06); c.fillRect(-s * .06, gy - s * .38, s * .12, s * .16);
  c.save(); c.translate(-w, gy - s * .4); c.rotate(-1.9 * open); c.fillStyle = '#80481c'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(w, -s * .36, w * 2, 0); c.fill(); c.fillStyle = '#d8a62c'; c.fillRect(0, -s * .04, w * 2, s * .04); c.restore();
  c.globalCompositeOperation = o; c.globalAlpha = 1; c.restore();
  if (open > 0) { glow(c, 0, gy - s * .4, s * .55, p[1], a * open); motes(c, p, 0, gy - s * .45, sd, t, 30, w * 1.8, s * .2, s * 1.1, s * .02); }
});
def('rarity_burst', 'レア度の光柱', '演出', 1800, function (c, p, t, s, sd) {
  var up = outQ(seg(t, 0, .2)), a = fade(t, .78), gy = s * .62, w = s * .1 * (1 + .15 * Math.sin(t * 20));
  [[p[3], 2.6, .45], [p[2], 1.4, .7], [p[0], .45, 1]].forEach(function (l) { var g = c.createLinearGradient(0, gy - s * 1.6 * up, 0, gy); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, l[0]); c.globalAlpha = a * l[2]; c.fillStyle = g; c.fillRect(-w * l[1] / 2, gy - s * 1.6 * up, w * l[1], s * 1.6 * up); });
  c.globalAlpha = 1; ring(c, p, 0, gy, s * .45 * outC(seg(t, 0, .4)), s * .018, a, .3); glow(c, 0, gy, s * .35, p[1], a); motes(c, p, 0, gy - s * .3, sd, t, 24, s * .7, s * .3, s * .9, s * .018);
});

/* ---- 2026-12-29 Gemini と Codex の案から ---- */
def('space_crack', '空間亀裂', '空間', 900, function (c, p, t, s, sd) {
  var R = rng(sd), g = outQ(seg(t, 0, .16)), back = outC(seg(t, .55, 1)), k = g * (1 - back), i, o = c.globalCompositeOperation;
  for (i = 0; i < 9; i++) { var an = i * TAU / 9 + R() * .5, pts = boltPts(R, 0, 0, Math.cos(an) * s * .9 * k, Math.sin(an) * s * .9 * k, s * .2, 3);
    c.globalCompositeOperation = 'source-over'; c.strokeStyle = '#05020c'; c.lineWidth = s * .07 * k; c.lineJoin = 'round'; c.beginPath(); pts.forEach(function (q) { c.lineTo(q[0], q[1]); }); c.stroke(); c.globalCompositeOperation = o;
    poly(c, p, s * .011, pts, k); }
  for (i = 0; i < 18; i++) { var a = R() * TAU, d = s * (.15 + R() * .75) * k; diamond(c, Math.cos(a) * d, Math.sin(a) * d, s * (.04 + R() * .06), s * .025, a + t * 3, i % 3 ? p[2] : p[0], k * .9); }
  glow(c, 0, 0, s * .5 * k, p[1], k * .7); flash(c, p, 0, 0, s * .5, t, .14);
  if (back > 0) ring(c, p, 0, 0, s * .9 * (1 - back), s * .014, 1 - back, 1);
});
def('mach_cone', '衝撃円錐', '移動', 420, function (c, p, t, s, sd) {
  var R = rng(sd), x = -s * .9 + s * 1.6 * outC(t), a = fade(t, .5), i;
  for (i = 0; i < 3; i++) { var k = seg(t, i * .12, .75 + i * .12), rx = x - s * (.18 + i * .3); if (k > 0 && k < 1) stroke3(c, p, s * .016 * (1 - k), function (c) { c.ellipse(rx, 0, s * (.05 + .1 * k), s * (.16 + i * .16 + k * .22), 0, 0, TAU); }, a); }
  [[1, .3, p[2]], [.55, .8, p[0]]].forEach(function (l) { c.globalAlpha = a * l[1]; c.fillStyle = l[2]; c.beginPath(); c.moveTo(x + s * .12, 0); c.quadraticCurveTo(x - s * .2, -s * .1 * l[0], x - s * .8, -s * .42 * l[0]); c.quadraticCurveTo(x - s * .4, 0, x - s * .8, s * .42 * l[0]); c.quadraticCurveTo(x - s * .2, s * .1 * l[0], x + s * .12, 0); c.fill(); }); c.globalAlpha = 1;
  for (i = 0; i < 12; i++) { var y = (R() - .5) * s * .9, l = s * (.3 + R() * .5); line(c, p, s * .006, x - s * .3 - l, y, x - s * .3, y * .7, a * .8); }
  glow(c, x, 0, s * .22, p[0], a);
});
def('missile_rain', '多重追尾弾', '射撃', 1500, function (c, p, t, s, sd) {
  var R = rng(sd), n = 9;
  for (var i = 0; i < n; i++) { var st = i * .035, k = inC(seg(t, st, st + .62)) * .5 + seg(t, st, st + .62) * .5, up = s * (.7 + R() * .5), sw = (R() - .5) * s * .9, ex = s * (.35 + (R() - .5) * .7);
    var P = function (u) { var w = 1 - u; return [w * w * -s * .85 + 2 * u * w * (-s * .3 + sw) + u * u * ex, w * w * s * .55 + 2 * u * w * -up + u * u * s * .55]; };
    for (var j = 16; j > 0; j--) { var u = k - j * .03; if (u <= 0 || k >= 1 && t > st + .8) continue; var q = P(Math.min(u, 1)); puff(c, PAL.smoke, q[0], q[1], s * (.018 + j * .0035), (1 - j / 17) * .7 * fade(t, .75)); }
    if (k > 0 && k < 1) { var h = P(k), h0 = P(Math.max(0, k - .04)); line(c, p, s * .02, h0[0], h0[1], h[0], h[1], 1); glow(c, h[0], h[1], s * .1, p[1], 1); }
    var e = seg(t, st + .62, st + .86); if (e > 0 && e < 1) { glow(c, ex, s * .55, s * .3 * (.5 + e), p[0], Math.pow(1 - e, 2)); glow(c, ex, s * .55, s * .26 * outC(e), p[2], 1 - e); sparks(c, p, ex, s * .55, sd + i, e, 10, s * .4, s * .1, s * .016); } }
});
def('laser_sweep', '予兆つき照射', '光', 1400, function (c, p, t, s, sd) {
  var x = -s * .85, aim = seg(t, 0, .08), fire = outQ(seg(t, .3, .36)), a = fade(t, .78), an = -.32 + .64 * seg(t, .3, .85), R = rng(sd), w = s * .13 * fire * a * (1 + Math.sin(t * 90) * .08);
  c.save(); c.translate(x, 0); c.rotate(an);
  if (fire <= 0) { c.setLineDash([s * .06, s * .04]); c.lineDashOffset = -t * s * 3; c.strokeStyle = p[1]; c.lineWidth = s * .008; c.globalAlpha = aim * (.5 + .5 * Math.sin(t * 70)); c.beginPath(); c.moveTo(0, 0); c.lineTo(s * 2, 0); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; ring(c, p, 0, 0, s * .4 * (1 - seg(t, 0, .3)), s * .01, aim, 1); }
  else { [[p[3], 2, .4], [p[2], 1.25, .8], [p[1], .8, .9], [p[0], .4, 1]].forEach(function (l) { c.globalAlpha = a * l[2]; c.fillStyle = l[0]; c.fillRect(0, -w * l[1], s * 2 * fire, w * 2 * l[1]); }); c.globalAlpha = 1;
    for (var i = 0; i < 20; i++) { var u = (R() + t * 4) % 1, y = (R() - .5) * w * 4; line(c, p, s * .005, u * s * 1.8, y, u * s * 1.8 + s * .12, y, a * .7); } }
  glow(c, 0, 0, s * (.12 + .16 * fire), p[0], a); c.restore();
});
def('hex_barrier', '六角の防壁', '補助', 700, function (c, p, t, s, sd) {
  var h = s * .16, hx = s * .25, hy = -s * .1, wave = outC(seg(t, 0, .6)) * s * 1.5, a = fade(t, .55);
  for (var q = -5; q <= 5; q++) for (var j = -6; j <= 6; j++) { var x = q * h * 1.73 + (j & 1) * h * .87, y = j * h * 1.5; if (Math.hypot(x * .95, y) > s * .85) continue;
    var d = Math.hypot(x - hx, y - hy), k = Math.max(0, 1 - Math.abs(d - wave) / (s * .28)), on = d < wave ? .55 : 0; if (k + on <= 0) continue;
    c.beginPath(); star(c, x, y, h * .93, 6, 1, Math.PI / 6); c.globalAlpha = a * (k * .45 + on * .3); c.fillStyle = p[2]; c.fill(); c.globalAlpha = a * clamp(k + on); c.strokeStyle = k > .5 ? p[0] : p[1]; c.lineWidth = s * .01; c.stroke(); }
  c.globalAlpha = 1; flash(c, p, hx, hy, s * .4, t, .3); sparks(c, p, hx, hy, sd, t, 14, s * .5, 0, s * .014);
});
def('ground_burst', '岩盤破砕', '土', 1100, function (c, p, t, s, sd) {
  var R = rng(sd), gy = s * .55, i; for (i = 0; i < 9; i++) { var pk = seg(t, R() * .1, .7 + R() * .3); puff(c, PAL.smoke, (i - 4) * s * .2 * (1 + pk * .3), gy - pk * s * .25, s * (.1 + .2 * outC(pk)), (1 - pk) * .7); }
  for (i = 0; i < 7; i++) { var up = outQ(seg(t, .02 + Math.abs(i - 3) * .03, .22 + Math.abs(i - 3) * .03)) * (1 - inC(seg(t, .7, 1))), w = s * .15, x = (i - 3) * s * .25, h = s * (.75 - Math.abs(i - 3) * .15) * up, lean = (i - 3) * s * .07, o = c.globalCompositeOperation;
    if (h > 1) { c.globalCompositeOperation = 'source-over'; c.fillStyle = p[3]; c.beginPath(); c.moveTo(x - w, gy); c.lineTo(x - w * .7 + lean, gy - h); c.lineTo(x + w * .6 + lean, gy - h * .82); c.lineTo(x + w, gy); c.fill(); c.fillStyle = p[2]; c.beginPath(); c.moveTo(x - w, gy); c.lineTo(x - w * .7 + lean, gy - h); c.lineTo(x + lean * .8, gy - h * .8); c.lineTo(x - w * .1, gy); c.fill(); c.strokeStyle = p[1]; c.lineWidth = s * .01; c.beginPath(); c.moveTo(x - w * .7 + lean, gy - h); c.lineTo(x + w * .6 + lean, gy - h * .82); c.stroke(); c.globalCompositeOperation = o; } }
  for (i = 0; i < 16; i++) { var a = -Math.PI * (.15 + R() * .7), k = seg(t, .04, .6 + R() * .4), d = s * (.5 + R() * .8); if (k > 0 && k < 1) rock(c, p, Math.cos(a) * d * k, gy + Math.sin(a) * d * k * 1.5 + s * 1.5 * k * k, s * (.03 + R() * .06), k * 7 + i, sd + i, 1); }
  flash(c, p, 0, gy, s * .5, t, .14);
});
def('white_flash', '命中の白', '衝撃', 160, function (c, p, t, s) {
  var a = t < .6 ? 1 : fade(t, .6); c.globalAlpha = a; c.fillStyle = '#fff'; c.beginPath(); star(c, 0, 0, s * (.62 + t * .2), 8, 3, .2); c.fill();
  c.globalAlpha = a; c.beginPath(); c.arc(0, 0, s * .34, 0, TAU); c.fill(); c.globalAlpha = 1; ring(c, p, 0, 0, s * (.6 + t * .3), s * .02, a, 1);
});
def('petal_spiral', '花の螺旋', '風', 1600, function (c, p, t, s, sd) {
  var R = rng(sd); for (var i = 0; i < 48; i++) { var k = seg(t, R() * .35, .65 + R() * .35), z = i % 3 ? 1 : .6; if (k <= 0 || k >= 1) { R(); R(); continue; }
    var an = R() * TAU + k * 9, r = s * (.12 + .55 * k) * (.7 + R() * .5), x = Math.cos(an) * r, y = s * .75 - k * s * 1.5 + Math.sin(an) * r * .3, w = s * .05 * z;
    c.save(); c.translate(x, y); c.rotate(an * 1.5); c.scale(1, .3 + .7 * Math.abs(Math.sin(an * 2 + i))); c.globalAlpha = Math.sin(k * Math.PI) * z; c.fillStyle = i % 4 ? p[1] : p[2]; c.beginPath(); c.moveTo(0, -w); c.quadraticCurveTo(w, 0, 0, w); c.quadraticCurveTo(-w, 0, 0, -w); c.fill(); c.restore(); }
  c.globalAlpha = 1; ring(c, p, 0, s * .75, s * .4 * outC(seg(t, 0, .4)), s * .01, fade(t, .4), .3);
});
def('target_shrink', '着弾まで縮む輪', '予兆', 1200, function (c, p, t, s, sd) {
  var gy = s * .3, r = s * .52, k = seg(t, 0, .8), hit = seg(t, .8, 1), i; if (hit <= 0) { var near = seg(t, .72, .8);
    c.globalAlpha = .16 + near * .3; c.fillStyle = p[2]; c.beginPath(); c.ellipse(0, gy, r, r * .45, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
    ring(c, p, 0, gy, r, s * (.012 + near * .02), 1, .45); ring(c, p, 0, gy, r * (1.6 - .6 * k), s * .012, .4 + k * .6, .45);
    for (i = 0; i < 4; i++) { var a = i * TAU / 4 + TAU / 8; line(c, p, s * .012, Math.cos(a) * r * 1.12, gy + Math.sin(a) * r * .5, Math.cos(a) * r * .86, gy + Math.sin(a) * r * .39, .9); } }
  else { flash(c, p, 0, gy, s * .7, hit, .9); ring(c, p, 0, gy, r * (1 + outC(hit) * .8), s * .03 * (1 - hit), 1 - hit, .45); sparks(c, p, 0, gy, sd, hit, 12, s * .7, s * .2, s * .02); }
});
def('guard_link', '護衛の結び目', '補助', 1600, function (c, p, t, s, sd) {
  var a = seg(t, 0, .12) * fade(t, .85), b = Math.sin(t * TAU) * s * .08, A = [-s * .7, s * .35 + b], B = [s * .7, s * .35 - b], M = [0, -s * .25], P = function (u) { var w = 1 - u; return [w * w * A[0] + 2 * u * w * M[0] + u * u * B[0], w * w * A[1] + 2 * u * w * M[1] + u * u * B[1]]; };
  stroke3(c, p, s * .014, function (c) { c.moveTo(A[0], A[1]); c.quadraticCurveTo(M[0], M[1], B[0], B[1]); }, a); line(c, p, s * .004, A[0], A[1], B[0], B[1], a * .5);
  [A, B].forEach(function (q) { ring(c, p, q[0], q[1], s * .2, s * .013, a, .4); glow(c, q[0], q[1], s * .2, p[2], a * .5); });
  for (var i = 0; i < 6; i++) { var u = (t * 2 + i / 6) % 1; for (var j = 0; j < 5; j++) { var q = P(Math.max(0, u - j * .02)); dot(c, q[0], q[1], s * .026 * (1 - j / 5), p[0], a * (1 - j / 5)); } }
  c.save(); c.translate(0, s * .05); c.rotate(Math.PI / 4); c.strokeStyle = p[0]; c.lineWidth = s * .014; c.globalAlpha = a; c.strokeRect(-s * .06, -s * .06, s * .12, s * .12); c.restore(); c.globalAlpha = 1;
});
def('rain_reflect', '雨面の残光', '水', 900, function (c, p, t, s, sd) {
  var R = rng(sd), k = outQ(seg(t, 0, .12)), a = k * fade(t, .15), i; glow(c, 0, -s * .3, s * .6, p[1], a); flash(c, p, 0, -s * .3, s * .5, t, .3);
  for (i = 0; i < 12; i++) { var y = s * .22 + i * s * .06, w = s * (.42 - Math.abs(i - 3) * .028), dx = Math.sin(t * 22 + i * 1.7) * s * .04 * (1 + i * .15); c.globalAlpha = a * (.85 - i * .06); c.fillStyle = i % 3 ? p[2] : p[1]; c.beginPath(); c.ellipse(dx, y, w, s * .02, 0, 0, TAU); c.fill(); c.globalAlpha = a * (.7 - i * .05); c.fillStyle = p[0]; c.beginPath(); c.ellipse(dx, y, w * .35, s * .01, 0, 0, TAU); c.fill(); }
  c.globalAlpha = 1; for (i = 0; i < 8; i++) { var x = (R() - .5) * s * 1.6, yy = s * (.25 + R() * .55), q = seg(t, R() * .4, .6 + R() * .4); if (q > 0 && q < 1) { ring(c, p, x, yy, s * .16 * q, s * .006, (1 - q) * .8, .35); if (q < .3) line(c, p, s * .004, x, yy - s * .3 * (1 - q * 3), x, yy - s * .12 * (1 - q * 3), .6); } }
});

function draw(ctx, id, o) {
  var f = FX[id]; if (!f) return;
  var t = clamp(o.t || 0); if (t >= 1) return;
  ctx.save(); ctx.translate(o.x || 0, o.y || 0); if (o.flip) ctx.scale(-1, 1); if (o.angle) ctx.rotate(o.angle);
  ctx.globalCompositeOperation = o.blend || 'lighter';
  f.fn(ctx, PAL[o.pal] || PAL.fire, t, o.size || 100, o.seed == null ? 1 : o.seed);
  ctx.restore();
}
/* 連番シート。透明の背景に普通の重ね方で使えるように書き出す。 */
/* 枠からはみ出す効果は、入るまで縮める（中心は変えない）。返すのは大きさの倍率 */
function fit(id, o) {
  var cv = document.createElement('canvas'), n = 240, u = 40, r = 0; cv.width = cv.height = n; var g = cv.getContext('2d', { willReadFrequently: true });
  for (var i = 0; i < (o.frames || 24); i++) { g.clearRect(0, 0, n, n); draw(g, id, { x: n / 2, y: n / 2, size: u, t: (i + .5) / (o.frames || 24), pal: o.pal, seed: o.seed }); var d = g.getImageData(0, 0, n, n).data;
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 4) r = Math.max(r, Math.abs(x - n / 2), Math.abs(y - n / 2)); }
  return Math.min(1, 1.1 * u / Math.max(1, r));
}
function sheet(id, o) {
  var frames = o.frames || 24, cell = o.cell || 256, cols = o.cols || 6, rows = Math.ceil(frames / cols);
  var cv = document.createElement('canvas'); cv.width = cell * cols; cv.height = cell * rows;
  var g = cv.getContext('2d'), k = fit(id, o);
  for (var i = 0; i < frames; i++) {
    var x = (i % cols) * cell, y = Math.floor(i / cols) * cell;
    g.save(); g.beginPath(); g.rect(x, y, cell, cell); g.clip();
    draw(g, id, { x: x + cell / 2, y: y + cell / 2, size: cell * .44 * k, t: (i + .5) / frames, pal: o.pal, seed: o.seed });
    g.restore();
  }
  return cv;
}

root.VFX = { PAL: PAL, FX: FX, draw: draw, sheet: sheet, rng: rng };
})(typeof window !== 'undefined' ? window : this);
