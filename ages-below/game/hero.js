/* 主人公（リアル）を、部品と関節で動かす。絵の枚数にしばられず、毎コマなめらか。
   部品は char/player_swing の3枚目（腕を前へのばした姿）と player_run の4枚目（マフラー）から、読みこみの後に1度だけ切り出す。
   角度：足と腕は「まっすぐ下」が0で、前が正。体は前へ倒すと正。長さの単位は、もとの絵のドット（1コマ256） */
(function (root) {
'use strict';
const S = 32, D = Math.PI / 180, { sin, cos, min, max, abs, PI, atan2, hypot, exp, floor } = Math, cl = (v, a, b) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t, sm = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };
const LEG = .9, ARM = .82, THIGH = 53.8 * LEG, SHIN = 67 * LEG, UP = 44.6 * ARM, FORE = 45 * ARM, LEAN0 = 24 * D, K = 2 / 217 * S * .955;
/* 部品：コマ、形、軸の点、もとの角度、大きさ */
const PART = {
  torso: [2, [[126, 81], [140, 78], [153, 80], [164, 90], [169, 101], [164, 112], [161, 126], [153, 141], [146, 148], [138, 156], [131, 161], [99, 143], [104, 134], [101, 131], [95, 122], [94, 112], [101, 96], [113, 85]], [125, 150], LEAN0, 1],
  head: [2, [[139, 40], [193, 40], [193, 66], [186, 90], [172, 92], [158, 82], [148, 74], [139, 68]], [157, 84], 0, 1],
  thigh: [2, [[112, 150], [120, 142], [146, 146], [166, 153], [186, 163], [197, 176], [197, 188], [184, 190], [170, 187], [148, 181], [126, 175], [114, 165]], [130, 159], 71.6 * D, LEG],
  shin: [2, [[169, 172], [176, 166], [190, 166], [198, 175], [199, 206], [196, 234], [217, 246], [217, 257], [168, 257], [171, 236], [170, 206]], [183, 177], 0, LEG],
  upper: [2, [[130, 104], [131, 90], [139, 82], [151, 83], [165, 97], [187, 119], [186, 131], [177, 138], [163, 128], [143, 114]], [147, 94], 45 * D, ARM],
  fore: [2, [[166, 126], [170, 114], [182, 113], [206, 139], [215, 143], [223, 149], [223, 161], [213, 166], [203, 161], [196, 155], [174, 137]], [179, 123], 48.6 * D, ARM],
  scarf: [3, [[50, 70], [120, 66], [140, 72], [152, 84], [170, 97], [170, 111], [160, 109], [140, 92], [112, 92], [84, 104], [74, 104], [50, 92]], [157, 90], 0, 1, 'run'] };
let P = null, key = null;
function cut(img, fr, pts, dark) { const x0 = floor(min(...pts.map(q => q[0]))) - 2, y0 = floor(min(...pts.map(q => q[1]))) - 2, W = max(...pts.map(q => q[0])) - x0 + 3 | 0, H = max(...pts.map(q => q[1])) - y0 + 3 | 0, e = document.createElement('canvas'), g = e.getContext('2d'); e.width = W; e.height = H;
  g.save(); g.translate(-x0, -y0); g.beginPath(); pts.forEach((q, i) => { const n = pts[(i + 1) % pts.length], mx = (q[0] + n[0]) / 2, my = (q[1] + n[1]) / 2; i ? g.quadraticCurveTo(q[0], q[1], mx, my) : g.moveTo(mx, my); }); { const q = pts[0], n = pts[1]; g.quadraticCurveTo(q[0], q[1], (q[0] + n[0]) / 2, (q[1] + n[1]) / 2); } g.clip(); g.drawImage(img, fr * 256, 0, 256, 256, 0, 0, 256, 256); g.restore();
  if (dark) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(14,12,20,.34)'; g.fillRect(0, 0, W, H); } return { e, x0, y0, W, H }; }
/* 手前の腕の影：上着と同じ色なので、腕の形が分かるように、後ろへやわらかく落とす */
function shadowOf(p) { const m = 5, e = document.createElement('canvas'), g = e.getContext('2d'); e.width = p.W + m * 2; e.height = p.H + m * 2; g.globalAlpha = .16; for (let a = 0; a < 12; a++) for (const d of [1.6, 3.6]) g.drawImage(p.e, m + cos(a * PI / 6) * d, m + sin(a * PI / 6) * d); g.globalAlpha = 1; g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(16,10,12,.5)'; g.fillRect(0, 0, e.width, e.height); return Object.assign({}, p, { e, x0: p.x0 - m, y0: p.y0 - m }); }
/* マフラーは赤い所だけ残す */
function red(p) { const g = p.e.getContext('2d'), d = g.getImageData(0, 0, p.W, p.H), a = d.data; for (let i = 0; i < a.length; i += 4) { const r = cl((a[i] / (max(a[i + 1], a[i + 2]) + 8) - 1.55) * 3, 0, 1); a[i + 3] *= r; } g.putImageData(d, 0, 0); return p; }
function build(IM) { const a = IM['char/player_swing'], b = IM['char/player_run']; if (!a || !a.hd || !b || a.w !== 256) return false; if (key === a.i) return true; key = a.i; P = {};
  for (const k in PART) { const q = PART[k], im = q[5] ? b.i : a.i, make = d => Object.assign(cut(im, q[0], q[1], d), { px: q[2][0], py: q[2][1], a0: q[3], z: q[4] }); P[k] = make(0); if (['thigh', 'shin', 'upper', 'fore'].includes(k)) P[k + 'B'] = make(1); if (k === 'upper' || k === 'fore') P[k + 'S'] = shadowOf(P[k]); }
  red(P.scarf); return true; }
/* 足の形の表（1周を8つに分けた [もも, ひざ]）。間は曲線でつなぐ */
const RUN = [[34, 10], [21, 30], [1, 27], [-23, 16], [-33, 34], [-10, 92], [24, 104], [46, 58]], WALK = [[23, 5], [13, 14], [-1, 7], [-15, 8], [-23, 26], [-4, 56], [17, 54], [28, 22]];
function cyc(T, u, k) { const n = T.length, f = ((u % 1) + 1) % 1 * n, i = floor(f), t = f - i, g = j => T[(i + j + n) % n][k], a = g(-1), b = g(0), c = g(1), d = g(2); return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }
/* 今の姿：[体の傾き, 手前のもも, ひざ, 奥のもも, ひざ, 手前の腕, ひじ, 奥の腕, ひじ, 頭] （度） */
const N = 10, IDLE = t => { const b = sin(t * 2.1); return [2.5 + b * .8, 13 + b * .6, 15 + b * 1.6, -11 + b * .6, 7 + b * 1.6, -9 + b * 1.8, 25 + b * 4, 3 - b * 1.6, 31 - b * 4, -b * .8]; };
const GO = (u, k) => { const T = (n, v, j) => mix(cyc(WALK, v, j), cyc(RUN, v, j), k), a = cos(u * 2 * PI), e = cos(u * 2 * PI - .55); return [mix(5, 15, k) + sin(u * 4 * PI) * 1.4, T(0, u, 0), T(0, u, 1), T(0, u + .5, 0), T(0, u + .5, 1), mix(-27, -50, k) * a + mix(-5, -6, k), mix(30, 88, k) - e * mix(15, 22, k), mix(27, 48, k) * a + mix(-3, -6, k), mix(30, 88, k) + e * mix(15, 22, k), mix(0, -4, k)]; };
const RISE = [9, 58, 74, -22, 22, 38, 86, -48, 60, -8], FALL = [2, 34, 44, 2, 52, 92, 40, -74, 46, 8], HURT = [-22, 34, 46, -14, 40, 52, 70, 12, 76, -16], SIT = [3, 78, 80, 70, 76, 40, 52, 36, 50, 0];
const CLIMB = v => { const a = sin(v), b = cos(v); return [5, 42 + a * 26, 66 + a * 34, 42 - a * 26, 66 - a * 34, 128 - a * 30, 46 + b * 8, 128 + a * 30, 46 - b * 8, -8]; };
/* 立ったまま時々する仕草：[手前の腕, ひじ, 奥の腕, ひじ, 頭, 体]。かぶとを直す・腰に手を当てる・手首を見る・肩を回す */
const GEST = [t => [97 + sin(t * 7) * 3, 84 + sin(t * 7) * 5, 0, 46, 5, -1], () => [-42, 86, -34, 82, -4, -2], t => [34, 98 + sin(t * 5) * 4, 8, 58, 12, 2], t => [-24 + sin(t * 5) * 20, 74 - sin(t * 5) * 22, -20 - sin(t * 5) * 18, 70 + sin(t * 5) * 20, 0, 1]];
const FRESH = () => ({ t: -1, x: 0, u: 0, k: 0, W: { idle: 1, go: 0, rise: 0, fall: 0, climb: 0, hurt: 0, sit: 0 }, arm: 0, face: 1, sq: 0, vy: 0, off: null, two: null, r: 50, ready: 0, still: 0, id: null, lunge: 0, tail: 0 });
let Z = FRESH();
const CUT = ['sword', 'claw', 'scythe', 'whip'], CHOP = ['pick', 'hammer', 'axe', 'walltool', 'net'], FAR = ['bow', 'staff', 'harp', 'rocket'];
/* 長い剣は両手：手前の手はつばのすぐ下、奥の手は柄の先（てこにして刃を回す）。短剣・細剣・片手剣だけ片手 */
const ONE = new Set(['dagger', 'sword_glow', 'sword_gourmet', 'sabre', 'sword_deep', 'sword_second', 'sword_queen', 'sword_pair', 'sword_shell']), isLong = (k, id) => k === 'scythe' || k === 'sword' && !ONE.has(id), GRIP = 27;
/* 手前の手の通り道（肩から。前・下が正）。斬りおろし：屋根の構え→前へ伸ばす→腰の前。斬りあげ：腰の横→前→肩の上 */
const DOWN = [[4, -15], [24, -34], [52, -28], [69, -4], [66, 20], [50, 42]], RISEUP = [[24, 54], [44, 48], [64, 24], [70, -2], [64, -20], [55, -33]];
function along(T, s) { const f = cl(s, 0, 1) * (T.length - 1), i = min(T.length - 2, floor(f)), t = f - i, g = (j, k) => T[cl(i + j, 0, T.length - 1)][k]; return [0, 1].map(k => { const a = g(-1, k), b = g(0, k), c = g(1, k), d = g(2, k); return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }); }
/* 刃の向き（ねらいからのずれ）。u は振り始めから0〜1 */
function blade(kind, u, up) { if (CUT.includes(kind)) { const a = up ? .95 : -2.15, b = up ? -1.75 : .9, e = u < .42 ? 1.06 * (1 - Math.pow(1 - u / .42, 2.4)) : mix(1.06, 1, sm((u - .42) / .58)); return a + (b - a) * e; }
  if (CHOP.includes(kind)) return u < .42 ? mix(-1.95, .42, Math.pow(u / .42, 1.7)) : u < .54 ? .42 : mix(.42, -1.95, sm((u - .54) / .46)); return 0; }
/* 2つの骨で、手を目あてへ届かせる。[上の腕, 前の腕]（下が0） */
function reach(x, y) { const d = cl(hypot(x, y), 16, UP + FORE - .5), a = atan2(x, y), c = Math.acos(cl((UP * UP + d * d - FORE * FORE) / (2 * UP * d), -1, 1)), A = a - c, ex = sin(A) * UP, ey = cos(A) * UP, m = d / max(.01, hypot(x, y)); return [A, atan2(x * m - ex, y * m - ey)]; }
/* 当たりの「ため」で世界の時計が止まっても、振る腕は止めない（V.ms＝画面の1コマの長さ） */
function clockOf(w, ms) { if (Z.sw0 !== w.p.swing) { Z.sw0 = w.p.swing; Z.sw = max(0, min(.05, w.t - w.p.swing)); if (w.t - w.p.swing > .05) Z.sw = w.t - w.p.swing; } else Z.sw = max(Z.sw + min(.05, ms / 1000), w.t - w.p.swing); return Z.sw; }
function step(w, x, it, ms) {
  const p = w.p, t = (Z.ck = (Z.w === w ? Z.ck : 0) + min(.1, ms / 1000)); let dt = t - Z.t; if (Z.t < 0 || dt < 0 || dt > .6 || Z.w !== w) { Z = FRESH(); Z.w = w; Z.ck = t; clockOf(w, 0); Z.x = x; Z.face = p.face; dt = 0; } Z.t = t; const ez = (a, b, r) => a + (b - a) * (1 - exp(-dt * r)), v = abs(p.vx), dx = x - Z.x; Z.x = x;
  const st = w.t - p.hurtAt < .25 ? 'hurt' : p.boatT ? 'sit' : p.climb ? 'climb' : !p.ground ? (p.vy < 2 ? 'rise' : 'fall') : v > .5 ? 'go' : 'idle';
  for (const k in Z.W) Z.W[k] = ez(Z.W[k], k === st ? 1 : 0, st === 'hurt' ? 40 : st === 'rise' ? 26 : 16);
  Z.still = st === 'idle' && !Z.id && w.t - p.swing > 1 && !p.fish ? Z.still + dt : 0;
  Z.k = ez(Z.k, cl((v - 2.5) / 4.5, 0, 1), 9); if (abs(dx) < 1.5) Z.u += dx * p.face / mix(2, 3.7, Z.k); if (Z.vy > 9 && p.ground && !Z.g) Z.sq = min(1, Z.vy / 26); Z.g = p.ground; Z.vy = p.vy; Z.sq = ez(Z.sq, 0, 11); Z.face = cl(Z.face + cl(p.face - Z.face, -dt * 26, dt * 26), -1, 1); Z.tail = ez(Z.tail, cl(p.vx * p.face / 8 + .0, -.6, 1), 6); Z.fall = ez(Z.fall || 0, p.ground ? 0 : cl(p.vy / 20, -.8, 1), 9);
  /* 手に持つ物 */
  const D0 = it ? cl((it.cd || 300) / 1000, .26, CHOP.includes(it.kind) ? .3 : .42) : .3, since = clockOf(w, ms), on = it && since >= 0 && since < D0, far = it && FAR.includes(it.kind);
  if (on) { Z.id = p.hot[p.sel]; Z.kind = it.kind; Z.last = t; } if (Z.id && (p.hot[p.sel] !== Z.id || p.climb && !on || p.boatT)) Z.id = null; const rest = Z.id ? t - Z.last : 9, hold = far ? .35 : 1.5; Z.show = on ? 1 : Z.id && rest < hold ? cl((hold - rest) / .2, 0, 1) : 0; if (!Z.show) Z.id = null;
  const fish = p.fish && !on; Z.arm = ez(Z.arm, on || Z.show > .5 || fish ? 1 : 0, on ? 60 : 12);
  if (on || Z.show || fish) { const A = atan2(sin(p.aim), cos(p.aim) * p.face), u = cl(since / D0, 0, 1); let off, r, base = A;
    if (fish) { base = -.55; off = 0; r = 56; } else if (far) { off = 0; r = it.kind === 'staff' ? (u < .16 ? mix(48, 34, u / .16) : u < .42 ? mix(34, 67, sm((u - .16) / .26)) : mix(67, 47, sm((u - .42) / .58))) : 60 - 5 * exp(-u * 9); }
    else if (on) { off = blade(it.kind, u, p.cut); r = it.kind === 'spear' ? 40 + 31 * sin(cl(u * 1.5, 0, 1) * PI) : CUT.includes(it.kind) ? 44 + 28 * sin(cl(u * 1.7, 0, 1) * PI) : 37 + 27 * sin(cl(u * 2, 0, 1) * PI); }
    else { base = 0; const run = Z.W.go * Z.k; off = isLong(it ? Z.kind : '', Z.id) ? mix(-.62, -2.05, run) : CUT.includes(Z.kind) ? mix(-.3, 2.45, run) : mix(.38, 2.45, run); r = 40; }   /* 構えたまま。走る時は後ろへ流す */
    let g = base + off; if (Z.off === null) Z.off = g; const q = on || fish ? 60 : 11; Z.off = ez(Z.off, g, q); Z.r = ez(Z.r, r, q); const cut = on && !far && it.kind !== 'spear'; Z.mode = on || fish; Z.hang = ez(Z.hang == null ? (on ? 0 : 1) : Z.hang, on || fish ? 0 : 1, on ? 60 : 11); Z.base = ez(Z.base == null ? base : Z.base, on ? A : base, 60); Z.lag = cut ? 1 : 0;
    if (Z.id && isLong(Z.kind, Z.id)) { let h; if (on) { const a = p.cut ? .95 : -2.15, b = p.cut ? -1.75 : .9, q = along(p.cut ? RISEUP : DOWN, (off - a) / (b - a)), A2 = A * .8; h = [q[0] * cos(A2) - q[1] * sin(A2), q[0] * sin(A2) + q[1] * cos(A2)]; } else { const run = Z.W.go * Z.k, b = sin(t * 2.1) * 1.4; h = [mix(45, 25, run), mix(44 + b, 16, run)]; } Z.two = Z.two || h; const q2 = on ? 60 : 10; Z.two = [ez(Z.two[0], h[0], q2), ez(Z.two[1], h[1], q2)]; } else Z.two = null;
    Z.push = ez(Z.push || 0, on ? cut || it.kind === 'spear' ? cl((off - (p.cut ? .95 : -2.15)) / (p.cut ? -2.7 : 3.05), 0, 1) : .35 : 0, 30); }
  else { Z.off = null; Z.two = null; Z.push = ez(Z.push || 0, 0, 12); Z.hang = null; Z.base = null; }
  Z.lunge = ez(Z.lunge, on && !far && Z.W.idle > .4 ? 1 : 0, on ? 24 : 9);
}
function pose(w) { const o = Array(N).fill(0), t = w.t, W = Z.W, add = (q, k) => { if (k > .002) for (let i = 0; i < N; i++) o[i] += q[i] * k; }; let s = 0; for (const k in W) s += W[k]; s = s || 1;
  add(IDLE(t), W.idle / s); add(GO(Z.u, Z.k), W.go / s); add(RISE, W.rise / s); add(FALL.map((q, i) => i > 4 && i < 9 ? q + sin(t * 11 + i) * 5 : q), W.fall / s); add(CLIMB(w.p.y * 3.4), W.climb / s); add(HURT, W.hurt / s); add(SIT, W.sit / s);
  { const g = Z.still - 3.5, i = floor(g / 6.5), u = (g - i * 6.5) / 2.4; if (g > 0 && u < 1) { const q = GEST[i % GEST.length](t), k = sm(min(u, 1 - u) * 4.5) * W.idle / s * (1 - Z.arm); [5, 6, 7, 8, 9, 0].forEach((j, n) => { o[j] = mix(o[j], q[n], k); }); } }
  if (Z.sq > .01) { o[0] += Z.sq * 16; o[1] += Z.sq * 38; o[2] += Z.sq * 72; o[3] += Z.sq * 26; o[4] += Z.sq * 64; }
  const L = Z.lunge, m = (i, v) => { o[i] = mix(o[i], v, L); }; if (L > .01) { const q = Z.push || 0; m(1, mix(22, 46, q)); m(2, mix(30, 44, q)); m(3, mix(-20, -38, q)); m(4, mix(18, 8, q)); }
  if (Z.arm > .01 && Z.mode) o[0] += Z.arm * mix(-7, 13, Z.push || 0); return o; }
function part(c, q, x, y, a, flip) { c.save(); c.translate(x, y); c.rotate(a); c.scale(q.z, q.z); c.drawImage(q.e, q.x0 - q.px, q.y0 - q.py); c.restore(); }
/* マフラー：たての細い帯に分けて、しっぽほど大きくゆらす */
function scarf(c, x, y, t) { const q = P.scarf, n = 18, W = q.W / n, wind = max(.12, Z.tail), droop = (1 - cl(wind * 1.5, 0, 1)) * .5 - (Z.fall || 0) * .75; c.save(); c.translate(x, y); for (let i = 0; i < n; i++) { const X = q.x0 + i * W - q.px, d = max(0, -X - 14) / 90, k = d * d * .5 + d * .5, Y = sin(t * (5 + wind * 6) + d * 5.2) * k * (5 + wind * 3) + droop * d * 78, sx = 1 - (1 - cl(wind * 1.6, 0, 1)) * .22; c.drawImage(q.e, i * W, 0, W + .8, q.H, X < -14 ? -14 + (X + 14) * sx : X, q.y0 - q.py + Y, W * (X < -14 ? sx : 1) + .9, q.H); } c.restore(); }
function draw(w, V, c, x, y, o) {
  const p = w.p, id0 = p.hot[p.sel], it = id0 && root.RULES.has(w, id0) ? root.RULES.IT[id0] : null, HELD = ['pick', 'sword', 'bow', 'staff', 'spear', 'hammer', 'whip', 'axe', 'walltool', 'net', 'rocket', 'claw', 'scythe', 'harp'];
  if (!build(V.IM)) return false; step(w, x, it && HELD.includes(it.kind) ? it : null, V.ms || 16); const q = pose(w).map(v => v * D), lean = q[0], t = w.t;
  /* 足を先に決め、いちばん低い足の裏が地面に着く高さへ腰を置く */
  const foot = (a, b) => { const s = a - b, kx = sin(a) * THIGH, ky = cos(a) * THIGH, h = [[-13, 76], [6, 78], [30, 78]].map(z => [kx + (cos(s) * z[0] + sin(s) * z[1]) * LEG, ky + (-sin(s) * z[0] + cos(s) * z[1]) * LEG]); return { kx, ky, s, low: max(...h.map(z => z[1])) }; }, A = foot(q[1], q[2]), B = foot(q[3], q[4]), hang = Z.W.rise + Z.W.fall + Z.W.climb, low = max(A.low, B.low), hop = Z.W.go * Z.k * (1 - cos(Z.u * 4 * PI + 1.9)) * 2.6, hy = -(mix(low, 112, cl(hang, 0, 1) * .75) + hop) , hx = -sin(lean) * 14 + Z.lunge * (Z.push || 0) * 7;
  const up = (dx, dy) => { const r = lean - LEAN0, a = cos(r), b = sin(r); return [hx + dx * a - dy * b, hy + dx * b + dy * a]; }, neck = up(32, -66), sh = up(20, -56), shB = up(25, -57);
  let n1 = q[5] - lean * .4, n2 = n1 + q[6], f1 = q[7] - lean * .4, f2 = f1 + q[8], bl = 0; const G = Z.arm, wep = Z.id && Z.show > 0, long = wep && !!Z.two, two = long || wep && ['bow', 'hammer', 'axe', 'pick', 'scythe', 'spear', 'harp', 'rocket'].includes(Z.kind);
  if (G > .01 && Z.off !== null) { const h = Z.hang || 0, off = Z.off, ba = Z.base || 0, sw = off - ba, ha = mix(ba + sw * .78, 1.15 - Z.W.go * Z.k * .1, h), r = mix(Z.r, 57 + sin(t * 2.1) * 1.4, h), R = Z.two ? reach(Z.two[0], Z.two[1]) : reach(cos(ha) * r, sin(ha) * r), near = (a, b) => a + atan2(sin(b - a), cos(b - a)) * G; n1 = near(n1, R[0]); n2 = near(n2, R[1]); bl = off;
    if (two) { const X = sh[0] + sin(n1) * UP + sin(n2) * FORE, Y = sh[1] + cos(n1) * UP + cos(n2) * FORE, pull = Z.kind === 'bow' ? -34 + 18 * exp(-(w.t - p.swing) * 14) : Z.kind === 'harp' ? -10 + 6 * sin(t * 14) : long ? -GRIP : Z.kind === 'spear' ? -24 : 22, R2 = reach(X + cos(off) * pull - shB[0], Y + sin(off) * pull - shB[1]); f1 = near(f1, R2[0]); f2 = near(f2, R2[1]); }
    else if (Z.mode) { const b = -1.05 + (Z.push || 0) * -.35; f1 = mix(f1, b, G * .8); f2 = mix(f2, b + 1.2, G * .8); } }
  const arm = (a, b, s, far) => { const ex = s[0] + sin(a) * UP, ey = s[1] + cos(a) * UP, F = far ? 'B' : ''; if (!far) { part(c, P.upperS, s[0] - 1, s[1] + 2.5, -(a - P.upper.a0)); part(c, P.foreS, ex - 1, ey + 2.5, -(b - P.fore.a0)); } part(c, P['upper' + F], s[0], s[1], -(a - P.upper.a0)); part(c, P['fore' + F], ex, ey, -(b - P.fore.a0)); return [ex + sin(b) * FORE, ey + cos(b) * FORE]; }, tip = (a, b, s) => [s[0] + sin(a) * UP + sin(b) * FORE, s[1] + cos(a) * UP + cos(b) * FORE], leg = (a, f, dx, far) => { const F = far ? 'B' : '', X = hx + dx, Y = hy; part(c, P['shin' + F], X + f.kx, Y + f.ky, -f.s); part(c, P['thigh' + F], X, Y, -(a - P.thigh.a0)); };
  const H = tip(n1, n2, sh), s = abs(Z.face) < .66 ? (p.face < 0 ? -.66 : .66) : Z.face, hr = q[9] + lean * .22;
  if (o.feet) V.shadow(x, y - .02, o.feet, .34); c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; if (o.a != null) c.globalAlpha = o.a; c.translate(x * S, y * S + 1.5); c.scale(s * K, K);
  arm(f1, f2, shB, 1); leg(q[3], B, 5, 1); leg(q[1], A, -1, 0); part(c, P.torso, hx, hy, lean - LEAN0);
  const weapon = () => { if (!wep) return; const k = Z.kind, bow = k === 'bow' && !root.RULES.isGun(root.RULES.IT[Z.id]), g = c.globalAlpha; c.save(); c.globalAlpha = g * Z.show; c.translate(H[0], H[1]); c.scale(1 / K, 1 / K); if (long) V.item(Z.id, 0, 0, 1, bl + PI / 4, 14.2, 33.8); else V.item(Z.id, 0, 0, .85, bl + PI / 4, k === 'harp' ? 24 : k === 'claw' ? 16 : bow ? 27 : 9, k === 'harp' ? 24 : k === 'claw' ? 32 : bow ? 21 : 39); c.restore(); }, high = H[1] < neck[1] + 6;
  /* 奥の手の指：柄の先をにぎる所だけ、武器の上に重ねる */
  const fist = () => { if (!long) return; const T2 = tip(f1, f2, shB); c.save(); c.globalAlpha *= Z.show; c.beginPath(); c.arc(T2[0], T2[1], 12.5, 0, 7); c.clip(); part(c, P.fore, shB[0] + sin(f1) * UP, shB[1] + cos(f1) * UP, -(f2 - P.fore.a0)); c.restore(); };
  if (!high) { weapon(); fist(); arm(n1, n2, sh, 0); } else if (long) { weapon(); fist(); } scarf(c, neck[0], neck[1] + 5, t); part(c, P.head, neck[0], neck[1], hr); if (high) { if (!long) weapon(); arm(n1, n2, sh, 0); } c.restore();
  const z = K / S, cx = 8.6 * cos(hr) + 27 * sin(hr), cy = 8.6 * sin(hr) - 27 * cos(hr); V.headAt = [(neck[0] + cx) * z * abs(s), -(neck[1] + cy) * z, hr]; V.handAt = { t: w.t, x: x + H[0] * z * s, y: y + H[1] * z }; return true;
}
/* ドット絵：体は絵のコマのまま、刃の向きとこぶしの位置だけを、なめらかにつなぐ。[コマ, 手のx, 手のy, 向き, 濃さ] */
let Y = { t: -1 };
function dot(w, it, id) { const p = w.p, t = w.t, since = t - p.swing, D0 = .28; if (!it || since < 0 || since > D0 + (abs(p.vx) > .6 || !p.ground ? 0 : .24)) { Y.t = -1; return null; }
  const far = FAR.includes(it.kind), thrust = it.kind === 'spear', A = atan2(sin(p.aim), cos(p.aim) * p.face), u = min(1, since / D0), off = far || thrust ? 0 : blade(it.kind, u, p.cut), f = far || thrust ? 2 : off < -1 ? 1 : off < .45 ? 2 : 3, g = A + off;
  /* 手の遠さ：曲げてためる→伸ばす→曲げてもどす */
  const r = it.kind === 'bow' || it.kind === 'harp' || it.kind === 'rocket' ? 19 - 3 * exp(-u * 9) : thrust || far ? 11 + 10.5 * sin(cl(u * 1.5, 0, 1) * PI) : CUT.includes(it.kind) ? 12.5 + 8.5 * sin(cl(u * 1.7, 0, 1) * PI) : 12.5 + 8 * sin(cl(u * 2, 0, 1) * PI);
  let dt = t - Y.t; if (Y.t < 0 || dt < 0 || dt > .4 || Y.id !== id) { Y = { r, g, h: A + off * .82, id }; dt = 0; } const k = 1 - exp(-dt * 42); Y.t = t; Y.r += (r - Y.r) * k; Y.g += (g - Y.g) * k; Y.h += (A + off * .82 - Y.h) * k; return [f, Y.r, Y.h, Y.g, cl((D0 + .24 - since) / .1, 0, 1), it.kind, isLong(it.kind, id)]; }
/* ---- ドット絵の主人公：体の絵から腕だけを外し、「肩・ひじ・手」の腕を1ドットずつ描いて重ねる ---- */
const PC = { '#': [36, 32, 57], q: [35, 115, 119], p: [25, 68, 86], o: [84, 194, 170], e: [255, 182, 55], x: [235, 130, 56], b: [153, 80, 54], n: [255, 241, 153], c: [67, 49, 74], C: [50, 38, 62], k: [192, 57, 40] };
const DW = 88, DH = 68, DX = 12, DY = 4, SF = [24, 38], SB = [41, 38], U1 = 10, U2 = 11, HEM = 49;
const LOW = { idle: [0, -1, 0, 1], run: [0, -1, 1, 0, -1, 1], jump: [-1, 1], swing: [1, -1, 2, 0] };
/* 背中の荷物と胴の、腕にかくれていた所（立ち姿1コマ目の、36〜48行・横20〜33） */
const HID = ['hq##qqqqkkkkkk', 'bb##qqqqqqqkkk', 'b###qqqqqqqqqk', 'bc##qqqqqqqqqq', 'bc#qqqqqqqqqqq', 'bc#qqqqqqqqqqq', 'bc#qqqqqqqqqqq', 'bc#qqqqqqqqqqq', 'cc#qqccccccccc', 'cc#qqccccccccc', 'ccqqqccccccccc', 'ccqqqccccccccc', '##qqqqqqqqqqqq'];
let DB = null, DQ = null;
function dotBody(IM) { const a = IM['char/player_idle']; if (!a || a.hd) return null; if (DB && DB.key === a.i) return DB; const get = n => { const m = IM['char/player_' + n]; if (!m) return null; const e = document.createElement('canvas'); e.width = m.n * 64; e.height = 64; const g = e.getContext('2d', { willReadFrequently: true }); g.drawImage(m.i, 0, 0, e.width, 64, 0, 0, e.width, 64); return g.getImageData(0, 0, e.width, 64); };
  const I = get('idle'), top = fr => { const o = new Uint8ClampedArray(64 * 64 * 4), dy = LOW.idle[fr], is = (i, k) => o[i] === PC[k][0] && o[i + 1] === PC[k][1] && o[i + 2] === PC[k][2]; for (let y = 0; y < HEM; y++) for (let x = 0; x < 64; x++) { const Y0 = y + dy; if (Y0 < 0) continue; const i = (y * 64 + x) * 4, j = (Y0 * I.width + fr * 64 + x) * 4; for (let k = 0; k < 4; k++) o[i + k] = I.data[j + k]; }
    const put = (x, y, k) => { const i = (y * 64 + x) * 4; o[i] = PC[k][0]; o[i + 1] = PC[k][1]; o[i + 2] = PC[k][2]; o[i + 3] = 255; };
    for (let y = 33; y < HEM; y++) { let edge = 0; for (let x = y < 36 ? 43 : 42; x < 64; x++) { const i = (y * 64 + x) * 4; if (edge) o[i + 3] = 0; else if (o[i + 3] && (is(i, 'c') || is(i, '#')) && x >= (y < 36 ? 44 : 43)) { put(x, y, '#'); edge = 1; } } }
    HID.forEach((r, n) => { for (let k = 0; k < r.length; k++) if (n > 1 || k > 1) put(20 + k, 36 + n, r[k] === 'h' ? 'b' : r[k]); }); return o; };
  const T = [0, 1, 2, 3].map(top), out = { key: a.i };
  for (const n in LOW) { const m = get(n); if (!m) return null; out[n] = LOW[n].map((dy, fr) => { const o = new Uint8ClampedArray(DW * DH * 4), src = T[n === 'idle' ? fr : n === 'run' && fr > 2 || n === 'swing' && fr === 3 ? 3 : 0], lf = n === 'swing' ? 0 : fr, ldy = LOW[n][lf], set = (x, y, d, j) => { y += DY; x += DX; if (y >= 0 && y < DH) for (let k = 0; k < 4; k++) o[(y * DW + x) * 4 + k] = d[j + k]; };
    for (let y = 0; y < HEM; y++) for (let x = 0; x < 64; x++) set(x, y + dy, src, (y * 64 + x) * 4);
    for (let y = HEM + ldy; y < 64; y++) for (let x = 0; x < 64; x++) { const j = (y * m.width + lf * 64 + x) * 4, d = m.data; if (y < HEM + 5 && x > 45 && (d[j] === 153 && d[j + 1] === 80 || d[j] === 67)) continue; if (d[j + 3]) set(x, y, d, j); }
    for (let y = HEM + dy; y < HEM + ldy; y++) for (let x = 18; x < 47; x++) set(x, y, [...PC['#'], 255], 0);
    if (dy > ldy) for (let x = 18; x < 47; x++) for (let y = HEM + ldy; y < HEM + dy; y++) set(x, y, src, ((HEM - 1) * 64 + x) * 4); return o; }); }
  return DB = out; }
/* 1本の腕。a＝上の腕、b＝前の腕の角度（真下が0、前が正）。太さのある線を、ふち→中の順にぬる */
function dotArm(o, s, a, b, back, z) { const ex = s[0] + sin(a) * U1 * z, ey = s[1] + cos(a) * U1 * z, hx = ex + sin(b) * U2 * z, hy = ey + cos(b) * U2 * z, set = (x, y, k) => { if (x < 0 || y < 0 || x >= DW || y >= DH) return; const i = (y * DW + x) * 4, q = PC[k]; o[i] = q[0]; o[i + 1] = q[1]; o[i + 2] = q[2]; o[i + 3] = 255; };
  const line = (x0, y0, x1, y1, r, f) => { const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1, l = Math.sqrt(L); for (let y = floor(min(y0, y1) - r - 1); y <= max(y0, y1) + r + 1; y++) for (let x = floor(min(x0, x1) - r - 1); x <= max(x0, x1) + r + 1; x++) { const px = x + .5 - x0, py = y + .5 - y0, u = cl((px * dx + py * dy) / L, 0, 1), d = hypot(px - u * dx, py - u * dy); if (d <= r) { const k = f(u, d, (px * dy - py * dx) / l, px - u * dx, py - u * dy); if (k) set(x + DX, y + DY, k); } } };
  const M = back ? 'c' : 'q', V1 = back ? 'C' : 'p', G = back ? 'b' : 'x', G2 = back ? 'b' : 'b', low = (d, x, y) => y > 1.1 && d > 1.5;
  line(s[0], s[1], ex, ey, 4.1, () => '#'); line(s[0], s[1], ex, ey, 3.1, (u, d, w, x, y) => low(d, x, y) ? V1 : M); if (!back) line(s[0] - .4, s[1] - .6, s[0] + sin(a) * 2, s[1] + cos(a) * 2, 2.2, () => 'o');
  line(ex, ey, hx, hy, 3.9, () => '#'); line(ex, ey, hx, hy, 2.9, (u, d, w, x, y) => u > .62 && u < .8 ? (back ? M : 'e') : low(d, x, y) ? V1 : M); line(ex, ey, ex, ey, 2.4, () => M);
  line(hx, hy, hx, hy, 4.5, () => '#'); line(hx, hy, hx, hy, 3.6, (u, d, w, x, y) => y > 1.2 && d > 2.2 || x > 1.6 && d > 2.8 ? G2 : G); if (!back) line(hx - 1.2, hy - 1.4, hx, hy - 1.4, .7, () => 'n'); return [hx, hy]; }
const near2 = (a, b) => { while (b - a > PI) b -= 2 * PI; while (a - b > PI) b += 2 * PI; return b; };
/* n・f は体のコマ、W は dot() の答え。[手の x, 手の y]（ます、右向き）を返す */
function dotDraw(w, IM, n, f, W) { const B = dotBody(IM); if (!B || !B[n]) return null; const p = w.p, t = w.t, L = B[n], fr = ((floor(f) % L.length) + L.length) % L.length, dy = LOW[n][fr], b = sin(t * 2.1); let q, rate = 20;
  const go = f / 6 * 2 * PI, ik = (s, x, y) => { const m = U1 + U2 - .6, X = x - s[0], Y0 = y - s[1], h = hypot(X, Y0) || 1, d = cl(h, 6, m), a = atan2(X, Y0), c = Math.acos(cl((U1 * U1 + d * d - U2 * U2) / (2 * U1 * d), -1, 1)), A = a - c, r = atan2(X / h * d - sin(A) * U1, Y0 / h * d - cos(A) * U1); return [A / D, r / D]; };
  if (p.climb) { const a = sin(p.y * 3.4); q = [128 - a * 30, 172 - a * 26, 122 + a * 30, 166 + a * 26]; } else if (p.fish) q = [22, 92, 30, 98];
  else if (n === 'run') { const a = cos(go), e = cos(go - .5); q = [-12 + 44 * a, 0, -4 - 44 * a, 0]; q[1] = q[0] + 78 + 24 * e; q[3] = q[2] + 78 - 24 * e; }
  else if (n === 'jump') q = fr ? [84 + sin(t * 11) * 6, 124 + sin(t * 11) * 9, 62 - sin(t * 11) * 6, 118] : [-34, 52, 48, 128];
  else if (n === 'swing') q = [-20, 62, 12, 74]; else q = [-24 + b * 3, 58 + b * 9, 10 - b * 3, 62 - b * 6];
  if (!DQ || t < DQ.t || t - DQ.t > .4) DQ = { t, q: q.map(v => v * D), still: 0 }; const dt = t - DQ.t; DQ.t = t; DQ.still = n === 'idle' && !p.climb && !p.fish && t - p.swing > 1 ? DQ.still + dt : 0;
  { const g = DQ.still - 3.5, i = floor(g / 6.5), u = g - i * 6.5; if (g > 0 && u < 2.4) { rate = 11; const v = sin(t * 6); q = [[...ik(SF, 33 + v, 21), q[2], q[3]], [-52, 40, 34, -28], [24, 118 + v * 6, q[2], q[3]], [-24 + v * 20, 62 - v * 6, 4 - v * 18, 70]][i % 4]; } }
  if (W) { const h = W[2], X = SF[0] + cos(h) * W[1], Y0 = SF[1] + sin(h) * W[1], A = ik(SF, X, Y0), k = W[4]; if (k > .99) { q[0] = A[0]; q[1] = A[1]; rate = 70; } if (W[6]) { const B2 = ik(SB, X - cos(W[3]) * 6, Y0 - sin(W[3]) * 6); q[2] = B2[0]; q[3] = B2[1]; } else if (W[5] === 'bow' || W[5] === 'harp') { const B2 = ik(SB, X - 7, Y0 + 1); q[2] = B2[0]; q[3] = B2[1]; } }
  const e = 1 - exp(-dt * rate); DQ.q = DQ.q.map((v, i) => v + (near2(v, q[i] * D) - v) * e);
  if (!DQ.A) { for (const k of 'AB') { const c = document.createElement('canvas'); c.width = DW; c.height = DH; DQC[k] = DQC[k] || c; } DQ.A = 1; }
  const A = L[fr], o = new Uint8ClampedArray(DW * DH * 4), v = DQ.q, m = new Uint8ClampedArray(DW * DH * 4); dotArm(o, [SB[0], SB[1] + dy], v[2], v[3], 1, 1); for (let i = 0; i < A.length; i += 4) if (A[i + 3]) { o[i] = A[i]; o[i + 1] = A[i + 1]; o[i + 2] = A[i + 2]; o[i + 3] = 255; }
  const H = dotArm(m, [SF[0], SF[1] + dy], v[0], v[1], 0, 1); DQC.A.getContext('2d').putImageData(new ImageData(o, DW, DH), 0, 0); DQC.B.getContext('2d').putImageData(new ImageData(m, DW, DH), 0, 0);
  for (const k of 'AB') IM['char/dot' + k] = { i: DQC[k], w: DW, h: DH, n: 1 }; return [(H[0] - 32) / S, (H[1] - 64) / S]; }
const DQC = {};
root.HERO = { draw, dot, dotDraw, get DQ() { return DQ; }, build, blade, get Z() { return Z; }, reset() { Z = FRESH(); } };
})(window);
