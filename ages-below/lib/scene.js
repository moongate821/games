/* 場面転換 12個。1ファイルだけで動く。
   使い方: SCENE.draw(ctx, 'iris', {w, h, t, a, b, color})   t は 0..1。t が .5 をこえたら場面を入れ替える。
   a=前の画面、b=次の画面（canvas か画像）。over が true の物は a,b なしで、今の画面の上に重ねるだけでも使える。 */
(function (root) {
'use strict';
var TAU = Math.PI * 2, T = {};
function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function seg(t, a, b) { return cl((t - a) / (b - a)); }
function io(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function out(t) { return 1 - Math.pow(1 - t, 3); }
function rng(s) { var a = (s * 2654435761) >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/* 閉じて開く動き。k=1 で画面が全部かくれる。まん中に少しだけ「かくれたまま」の間を置く */
function shut(t) { return t < .5 ? io(seg(t, 0, .44)) : 1 - io(seg(t, .56, 1)); }
function def(id, name, over, dur, desc, fn) { T[id] = { id: id, name: name, over: over, dur: dur, desc: desc, fn: fn }; }
function pic(c, im, w, h) { if (im) c.drawImage(im, 0, 0, w, h); }

def('fade_black', '黒フェード', true, 1200, 'ゆっくり暗くなって次へ', function (c, w, h, t, o) { c.globalAlpha = shut(t); c.fillStyle = o.color || '#05060a'; c.fillRect(0, 0, w, h); });
def('flash_white', '白い光', true, 900, '光に包まれて次へ', function (c, w, h, t, o) {
  var k = t < .5 ? Math.pow(seg(t, 0, .46), 2.2) : Math.pow(1 - seg(t, .54, 1), 1.6), R = Math.hypot(w, h) / 2, g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, R * (.15 + k * 1.2)), col = o.color || '#ffffff';
  g.addColorStop(0, col); g.addColorStop(.55, col); g.addColorStop(1, 'rgba(255,255,255,0)'); c.globalAlpha = cl(k * 1.5); c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalAlpha = cl((k - .55) / .4); c.fillStyle = col; c.fillRect(0, 0, w, h);
});
def('iris', '暗転ワイプ', true, 1300, '丸く閉じて、丸く開く', function (c, w, h, t, o) {
  var k = shut(t), cx = o.cx == null ? w / 2 : o.cx, cy = o.cy == null ? h / 2 : o.cy, R = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) * 1.03 * (1 - k); if (k <= 0) return;
  c.fillStyle = o.color || '#05060a'; c.beginPath(); c.rect(0, 0, w, h); if (R > .5) c.arc(cx, cy, R, 0, TAU, true); c.fill('evenodd'); if (R > .5) { c.lineWidth = Math.max(2, h * .012); c.strokeStyle = 'rgba(255,240,200,' + .5 * k + ')'; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke(); }
});
def('slide', '横スライド', false, 900, '画面が横に流れて入れかわる', function (c, w, h, t, o) {
  var k = io(t), v = Math.sin(Math.PI * t), n = 5, i; for (i = n - 1; i >= 0; i--) { var d = i * v * w * .012; c.globalAlpha = i ? .22 : 1; if (i) continue; c.save(); c.translate(-k * w, 0); pic(c, o.a, w, h); c.translate(w, 0); pic(c, o.b, w, h); c.restore(); }
  for (i = 1; i < n; i++) { c.globalAlpha = .28 * v; c.save(); c.translate(-k * w + i * v * w * .014, 0); pic(c, o.a, w, h); c.translate(w, 0); pic(c, o.b, w, h); c.restore(); }
  c.globalAlpha = 1; var x = (1 - k) * w, g = c.createLinearGradient(x - w * .06, 0, x, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + .5 * v + ')'); c.fillStyle = g; c.fillRect(x - w * .06, 0, w * .06, h);
});
def('shutter', '縦シャッター', true, 1100, '鉄の板が上下から閉じる', function (c, w, h, t, o) {
  var k = t < .5 ? Math.pow(seg(t, 0, .4), 2.4) : 1 - io(seg(t, .6, 1)), n = 6, sh = h / 2 / n, i, hit = seg(t, .4, .5), sy = t > .4 && t < .5 ? Math.sin(hit * 20) * (1 - hit) * h * .006 : 0; if (k <= 0) return;
  [0, 1].forEach(function (s) { c.save(); if (s) { c.translate(0, h); c.scale(1, -1); } c.translate(0, (k - 1) * h / 2 + sy); for (i = 0; i < n; i++) { var y = i * sh, g = c.createLinearGradient(0, y, 0, y + sh), L = s ? ['#1b2029', '#3d4654', '#566173'] : ['#66738a', '#3d4654', '#1b2029']; g.addColorStop(0, L[0]); g.addColorStop(.35, L[1]); g.addColorStop(1, L[2]); c.fillStyle = g; c.fillRect(0, y, w, sh + 1); c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, y + sh - 1.5, w, 2); }
    c.fillStyle = '#c89a28'; c.fillRect(0, h / 2 - h * .035, w, h * .035); c.fillStyle = '#16181e'; var q = h * .07; c.save(); c.beginPath(); c.rect(0, h / 2 - h * .035, w, h * .035); c.clip(); for (var x = -q; x < w + q; x += q) { c.beginPath(); c.moveTo(x, h / 2); c.lineTo(x + q * .5, h / 2); c.lineTo(x + q, h / 2 - h * .035); c.lineTo(x + q * .5, h / 2 - h * .035); c.fill(); } c.restore(); c.restore(); });
});
def('swirl', '渦巻き', false, 1400, '画面がねじれて吸いこまれる', function (c, w, h, t, o) {
  var im = t < .5 ? o.a : o.b, k = t < .5 ? Math.pow(t * 2, 2) : Math.pow(2 - t * 2, 2), R = Math.hypot(w, h) / 2, n = 44, i, z = 1 - k * .82; c.fillStyle = '#05060a'; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2);
  for (i = n; i > 0; i--) { var r = R * i / n, a = k * 5.2 * Math.pow(1 - i / n, 1.3) * (t < .5 ? 1 : -1); c.save(); c.beginPath(); c.arc(0, 0, r * (z + .02) + 1, 0, TAU); c.clip(); c.rotate(a + k * (t < .5 ? 1.2 : -1.2)); c.scale(z, z); c.translate(-w / 2, -h / 2); pic(c, im, w, h); c.restore(); }
  c.restore(); c.globalAlpha = Math.pow(k, 3); c.fillStyle = '#05060a'; c.fillRect(0, 0, w, h);
});
def('kaleido', '万華鏡', false, 1600, '鏡の模様がまわって入れかわる', function (c, w, h, t, o) {
  var k = Math.sin(Math.PI * t), im = t < .5 ? o.a : o.b, R = Math.hypot(w, h) / 2, n = 12, i, on = seg(k, .08, .5); pic(c, im, w, h); if (on <= 0) return;
  c.save(); c.globalAlpha = on; c.translate(w / 2, h / 2); c.rotate(t * 1.6); for (i = 0; i < n; i++) { c.save(); c.rotate(i * TAU / n); if (i % 2) c.scale(1, -1); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R * 1.05, -TAU / n / 2 - .006, TAU / n / 2 + .006); c.closePath(); c.clip(); c.rotate(-t * 2.4); var s = .52 + .16 * k, p, q; c.scale(s, s); c.translate(-w / 2 + Math.sin(t * 5) * w * .22, -h * (.62 + .2 * Math.sin(t * 4))); /* 裏返しながら敷きつめて、すき間をなくす */ for (q = -2; q < 3; q++) for (p = -2; p < 3; p++) { c.save(); c.translate(p * w + (p & 1 ? w : 0), q * h + (q & 1 ? h : 0)); c.scale(p & 1 ? -1 : 1, q & 1 ? -1 : 1); pic(c, im, w + .5, h + .5); c.restore(); } c.restore(); } c.restore();
  c.globalAlpha = Math.pow(cl(1 - Math.abs(t - .5) * 7), 1.5) * .95; c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
});
def('scan', '走査線', false, 1100, '古い画面が消えて、つく', function (c, w, h, t, o) {
  var im = t < .5 ? o.a : o.b, k = t < .5 ? seg(t, .06, .48) : 1 - seg(t, .52, .94), y = 1 - out(seg(k, 0, .6)) * .988, x = 1 - Math.pow(seg(k, .6, 1), 2) * .99; c.fillStyle = '#020306'; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2); c.scale(x, y); c.translate(-w / 2, -h / 2); pic(c, im, w, h); c.globalAlpha = cl(k * 1.7); c.fillStyle = '#eaf6ff'; c.fillRect(0, 0, w, h); c.restore();
  if (k > .3) { c.globalCompositeOperation = 'lighter'; var g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * .5 * x + 4); g.addColorStop(0, 'rgba(160,215,255,' + .55 * seg(k, .3, .7) * (1 - seg(k, .92, 1)) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(0, h / 2); c.scale(1, .16); c.translate(0, -h / 2); c.fillStyle = g; c.fillRect(0, 0, w, h); c.restore(); c.globalCompositeOperation = 'source-over'; }
  c.globalAlpha = .28 * Math.sin(Math.PI * t); c.fillStyle = '#000'; var s = Math.max(2, h / 120); for (var i = 0; i < h; i += s * 2) c.fillRect(0, i, w, s);
});
def('focus', '集中線', true, 800, '勢いのある線が中心へ集まる', function (c, w, h, t, o) {
  var k = t < .5 ? Math.pow(seg(t, 0, .45), 1.3) : 1 - out(seg(t, .55, 1)), R = Math.hypot(w, h) / 2 * 1.05, r = rng(7 + Math.floor(t * 18)), n = 110, i; if (k <= 0) return; c.save(); c.translate(w / 2, h / 2); c.fillStyle = o.color || '#07080c';
  for (i = 0; i < n; i++) { var a = (i + r() * .9) / n * TAU, l = R * (1 - k * (.72 + r() * .4)), wd = TAU / n * (.18 + k * 1.1) * (.5 + r()); if (l < 0) l = 0; c.beginPath(); c.moveTo(Math.cos(a) * l, Math.sin(a) * l); c.lineTo(Math.cos(a - wd) * R, Math.sin(a - wd) * R); c.lineTo(Math.cos(a + wd) * R, Math.sin(a + wd) * R); c.closePath(); c.fill(); }
  c.restore(); c.globalAlpha = seg(k, .72, 1); c.fillStyle = o.color || '#07080c'; c.fillRect(0, 0, w, h);
});
def('page', '紙めくり', false, 1300, '本のページのようにめくれる', function (c, w, h, t, o) {
  var k = seg(t, .04, .96); k = k * k * (3 - 2 * k); var tilt = .32 * (1 - k * .55), fx = w * (1.12 - k * 1.45), nx = Math.cos(tilt), ny = Math.sin(tilt), L = Math.hypot(w, h) * 1.6; pic(c, o.b, w, h); if (k >= 1) return;
  /* 折り目: (fx, h) を通り、傾きのある直線。左側が残っているページ */
  function side() { c.beginPath(); c.moveTo(fx + ny * L, h - nx * L); c.lineTo(fx - ny * L, h + nx * L); c.lineTo(fx - ny * L - nx * L * 2, h + nx * L - ny * L * 2); c.lineTo(fx + ny * L - nx * L * 2, h - nx * L - ny * L * 2); c.closePath(); }
  c.save(); c.translate(fx, h); c.rotate(tilt); var g = c.createLinearGradient(0, 0, w * .16, 0); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, -L, w * .16, L * 2); c.restore();
  c.save(); side(); c.clip(); pic(c, o.a, w, h); c.restore();
  c.save(); side(); c.clip(); c.translate(fx, h); c.rotate(tilt); c.scale(-1, 1); c.rotate(-tilt); c.translate(-fx, -h); c.beginPath(); c.rect(0, 0, w, h); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = w * .03; c.fillStyle = '#efe6d2'; c.fill(); c.shadowBlur = 0; c.clip(); c.globalAlpha = .1; pic(c, o.a, w, h); c.globalAlpha = 1; c.translate(fx, h); c.rotate(tilt); g = c.createLinearGradient(0, 0, w * .3, 0); g.addColorStop(0, 'rgba(70,50,20,.5)'); g.addColorStop(.12, 'rgba(255,255,255,.55)'); g.addColorStop(.45, 'rgba(120,95,60,.12)'); g.addColorStop(1, 'rgba(90,70,40,.22)'); c.fillStyle = g; c.fillRect(0, -L, L, L * 2); c.restore();
});
def('shatter', '亀裂割り', false, 1500, '画面にひびが入り、割れて落ちる', function (c, w, h, t, o) {
  var r = rng(o.seed || 5), nx = 8, ny = 5, P = [], i, j, cx = w * .52, cy = h * .46, D = Math.hypot(w, h), cr = seg(t, 0, .24), go = seg(t, .3, 1); for (j = 0; j <= ny; j++) { P[j] = []; for (i = 0; i <= nx; i++) P[j][i] = [w * (i + (i && i < nx ? (r() - .5) * .75 : 0)) / nx, h * (j + (j && j < ny ? (r() - .5) * .75 : 0)) / ny]; }
  pic(c, go > 0 ? o.b : o.a, w, h); if (go >= 1) return; var tri = []; for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { var A = P[j][i], B = P[j][i + 1], C = P[j + 1][i + 1], E = P[j + 1][i]; if (r() < .5) tri.push([A, B, C], [A, C, E]); else tri.push([A, B, E], [B, C, E]); }
  tri.map(function (p) { return { p: p, r: r(), q: r(), z: r() }; }).sort(function (a, b) { return a.z - b.z; }).forEach(function (f) { var p = f.p, mx = (p[0][0] + p[1][0] + p[2][0]) / 3, my = (p[0][1] + p[1][1] + p[2][1]) / 3, d = Math.hypot(mx - cx, my - cy) / D, g = cl((go - d * .35) / .65), al = 1 - seg(g, .6, 1); if (al <= 0) return;
    var dx = (mx - cx) * g * .5, dy = (my - cy) * g * .35 + h * 1.5 * g * g, on = cl((cr - d * .9) * 6); c.save(); c.globalAlpha = al; c.translate(mx + dx, my + dy); c.rotate((f.r - .5) * 3.4 * g); c.scale(1 + g * .3, (1 + g * .3) * Math.max(.12, Math.cos(g * (f.q * 3 + .6)))); c.translate(-mx, -my); c.beginPath(); p.forEach(function (q, n) { n ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); c.save(); c.clip(); pic(c, o.a, w, h); if (go > 0) { c.fillStyle = f.r > .5 ? 'rgba(255,255,255,' + .3 * f.q * Math.min(1, g * 5) + ')' : 'rgba(0,10,30,' + .4 * f.q * Math.min(1, g * 5) + ')'; c.fill(); } c.restore();
    if (on > 0) { c.globalAlpha = al * on; c.strokeStyle = '#0a1420'; c.lineWidth = h * .009; c.lineJoin = 'round'; c.stroke(); c.strokeStyle = '#eaf6ff'; c.lineWidth = h * .0035; c.stroke(); } c.restore(); });
  var fl = t < .1 ? 1 - t / .1 : go > 0 && go < .14 ? 1 - go / .14 : 0; if (fl > 0) { c.globalAlpha = fl * .6; c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); }
});
def('curtain', '幕引き', true, 1800, '赤い幕が左右から閉じて開く', function (c, w, h, t, o) {
  var k = shut(t); if (k <= 0) return; var n = 9; [0, 1].forEach(function (s) { c.save(); if (s) { c.translate(w, 0); c.scale(-1, 1); } var W = w * .515 * (.04 + k * .96) * cl(k * 12), f = W / n; for (var i = 0; i < n; i++) { var x = i * f, g = c.createLinearGradient(x, 0, x + f, 0); g.addColorStop(0, '#3c0208'); g.addColorStop(.3, '#a8121e'); g.addColorStop(.48, '#dc3038'); g.addColorStop(.7, '#8c0c18'); g.addColorStop(1, '#3c0208'); c.fillStyle = g; var sw = Math.sin(t * 14 + i * .9) * h * .008 * (1 - Math.abs(k - .5) * 1.4); c.beginPath(); c.moveTo(x - .6, 0); c.lineTo(x + f + .6, 0); c.lineTo(x + f + sw + .6, h); c.lineTo(x + sw - .6, h); c.closePath(); c.fill(); c.fillStyle = 'rgba(230,180,70,.95)'; c.fillRect(x + sw - .6, h * .955, f + 1.2, h * .014); }
    var e = c.createLinearGradient(W, 0, W + w * .03, 0); e.addColorStop(0, 'rgba(0,0,0,' + .5 * (1 - seg(k, .9, 1)) + ')'); e.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = e; c.fillRect(W, 0, w * .03, h); c.restore(); });
  var y = h * .11 * out(cl(k * 2.2)), m = 8; for (var i = 0; i < m; i++) { var x = w * i / m, q = w / m, g = c.createLinearGradient(0, 0, 0, y); g.addColorStop(0, '#5c0610'); g.addColorStop(.6, '#c41e2a'); g.addColorStop(1, '#7c0a14'); c.fillStyle = g; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y * .5); c.quadraticCurveTo(x + q / 2, y * 1.5, x + q, y * .5); c.lineTo(x + q, 0); c.fill(); c.strokeStyle = '#e0ac44'; c.lineWidth = h * .009; c.beginPath(); c.moveTo(x, y * .5); c.quadraticCurveTo(x + q / 2, y * 1.5, x + q, y * .5); c.stroke(); }
});

function draw(ctx, id, o) {
  var f = T[id]; if (!f) return; var t = cl(o.t || 0); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, o.w, o.h); ctx.clip();
  if (f.over) pic(ctx, t < .5 ? o.a : o.b, o.w, o.h);
  if (t <= 0 || t >= 1) { if (!f.over) pic(ctx, t <= 0 ? o.a : o.b, o.w, o.h); } else f.fn(ctx, o.w, o.h, t, o);
  ctx.restore();
}
/* 連番: 重ねるだけの物は背景が透明。画面を使う物は a,b を渡す */
function sheet(id, o) { o = o || {}; var n = o.frames || 24, cols = 6, w = o.w || 320, h = o.h || 180, cv = document.createElement('canvas'); cv.width = w * cols; cv.height = h * Math.ceil(n / cols); var c = cv.getContext('2d'); for (var i = 0; i < n; i++) { c.save(); c.translate((i % cols) * w, Math.floor(i / cols) * h); draw(c, id, { w: w, h: h, t: (i + .5) / n, a: T[id].over ? null : o.a, b: T[id].over ? null : o.b }); c.restore(); } return cv; }
root.SCENE = { T: T, draw: draw, sheet: sheet };
})(typeof window !== 'undefined' ? window : this);
