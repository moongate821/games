/* 高い空の雲、手に持つ灯り、家を引いて見る画面。線の輪・ひびは使わない */
(function (root) {
'use strict';
const S = 32, SC = root.SCENE, R = () => root.RULES, old = Object.assign({}, SC), { light, soft, hand } = SC.kit; let V, c;
/* ---- 雲：やわらかい丸を重ねた絵を、初めの1度だけ作る。ドット絵の時は、小さく作って3色に分ける ---- */
const CL = {}, KIND = { fair: ['255,255,255', '168,190,222'], ash: ['176,164,166', '104,92,100'] };
function cloud(kind, i, real) {
  const key = kind + i + real; if (CL[key]) return CL[key]; const k = real ? 1 : .25, W = 420, H = 170, e = document.createElement('canvas'), g = e.getContext('2d'); e.width = W * k; e.height = H * k; g.scale(k, k); const r = n => { const v = Math.sin((i + 1) * 127.1 + n * 311.7) * 43758.5; return v - Math.floor(v); };
  const blob = (x, y, q, a) => { const l = g.createRadialGradient(x, y, 0, x, y, q); l.addColorStop(0, `rgba(${KIND[kind][0]},${a})`); l.addColorStop(.55, `rgba(${KIND[kind][0]},${a * .55})`); l.addColorStop(1, `rgba(${KIND[kind][0]},0)`); g.fillStyle = l; g.fillRect(x - q, y - q, q * 2, q * 2); };
  for (let n = 0; n < 26; n++) { const u = n / 25, h = Math.sin(u * Math.PI); blob(50 + u * 320, 118 - h * r(n) * 62, 20 + h * (20 + r(n + 40) * 26), .62); } for (let n = 0; n < 14; n++) blob(70 + n * 21, 124 + r(n + 80) * 8, 24, .5);
  g.globalCompositeOperation = 'source-atop'; const s = g.createLinearGradient(0, 40, 0, 150); s.addColorStop(0, `rgba(${KIND[kind][1]},0)`); s.addColorStop(1, `rgba(${KIND[kind][1]},.85)`); g.fillStyle = s; g.fillRect(0, 0, W, H);
  if (!real) { const m = g.getImageData(0, 0, e.width, e.height), d = m.data, t = KIND[kind].map(q => q.split(',').map(Number)); for (let p = 0; p < d.length; p += 4) { const y = (p / 4 / e.width | 0) / e.height, z = y < .5 ? 0 : y < .68 ? .4 : .85; d[p + 3] = d[p + 3] > 120 ? 255 : 0; for (let q = 0; q < 3; q++) d[p + q] = t[0][q] + (t[1][q] - t[0][q]) * z; } g.putImageData(m, 0, 0); }
  return CL[key] = e;
}
const mod = (a, b) => (a % b + b) % b; let ashy = 0;
/* 景色の絵より上の、1色の空に出す。o：横幅・高さ・大きさ・絵のふちの高さ line・まん中の高さ my */
function sky(w, o) {
  const { W, H, Z, line, my, camx, real } = o; ashy += ((R().biome(w, camx + W / S / Z / 2) === 'volcano' ? 1 : 0) - ashy) * .04; const f = Math.max(0, Math.min(1, (line - H * .06) / (H * .5))); if (f <= 0) return; c.imageSmoothingEnabled = real;
  const g = c.createLinearGradient(0, 0, 0, line); g.addColorStop(0, `rgba(48,100,186,${.42 * f * (1 - ashy)})`); g.addColorStop(1, 'rgba(48,100,186,0)'); c.fillStyle = g; c.fillRect(0, 0, W, line);
  const put = (kind, i, x, y, k, a) => { if (a > .01 && y > -170 * k && y < H + 170 * k) { const e = cloud(kind, i, real); c.globalAlpha = a; c.drawImage(e, Math.round(x), Math.round(y - 85 * k), 420 * k, 170 * k); } };
  const both = (i, x, y, k, a) => { put('fair', i, x, y, k, a * (1 - ashy)); if (ashy > .01) put('ash', i, x, y, k, a * ashy); };
  for (let q = 0; q < 3; q++) { const sp = [.05, .11, .2][q], k = Z * [.32, .5, .8][q], T = W + 420 * k; for (let i = 0; i < 7; i++) { const s = q * 7 + i, x = mod(s * 733.3 * Z + w.t * (3 + q * 4) * Z - camx * S * Z * sp, T) - 420 * k, alt = 60 + mod(s * 67, 190), y = H * .5 + (alt - my) * S * Z * sp * .8 - H * .12 * (1 - q * .3); both(s % 6, x, y, k * (.8 + s % 3 * .2), [.5, .6, .62][q] * Math.max(0, Math.min(1, (line + H * .05 - y) / (H * .16)))); } }
  /* 空の島の下に広がる雲の海 */
  const a = Math.max(0, Math.min(1, (225 - my) / 40)); if (a > 0) for (let q = 0; q < 3; q++) { const k = Z * (.7 + q * .3), step = 210 * k, n = Math.ceil(W / step) + 3, y = H * (.74 + q * .1 + .1 * Math.max(0, Math.min(1, (my - 60) / 140))), off = w.t * (4 + q * 3) * Z - camx * S * Z * (.06 + q * .05), b = Math.floor(off / step); for (let i = -2; i < n; i++) both(mod(i - b + q * 2, 6), i * step + mod(off, step), y + mod((i - b) * 37, 5) * 5 * k, k, a * [.5, .62, .75][q]); }
  c.globalAlpha = 1;
}
/* 空の石は、暗い水に見えないように、明るい青みの石にする（読みこんだ絵に1度だけ） */
const lend = root.LANDS.lend; root.LANDS.lend = IM => {
  lend(IM); const q = IM['tex/sky_stone']; if (!q || q.sky11) return; const e = document.createElement('canvas'), g = e.getContext('2d'), W = e.width = q.i.width, H = e.height = q.i.height; g.drawImage(q.i, 0, 0); g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgb(92,108,132)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(214,226,244,.55)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-in'; g.drawImage(q.i, 0, 0); q.i = e; q.sky11 = 1;
};
/* ---- 手に持つ灯り：選んでいると、まわりが少し広く見える。ちょうちん類は、歩くとゆれる ---- */
const STICK = { torch: 1, candle: 1 }, HANG = { lantern: 1, paper_lamp: 1, oil_lamp: 1, crystal_lamp: 1, deep_lamp: 1, star_lamp: 1, glow_jar: 1, ruby_lamp: 1, spore_lamp: 1 }, TONE = { deep_lamp: '120,220,230', crystal_lamp: '190,170,255', star_lamp: '255,240,170', glow_jar: '190,245,150', spore_lamp: '170,235,190', ruby_lamp: '255,120,110' };
const lit = w => { const p = w.p, id = p.hot[p.sel]; return id && (STICK[id] || HANG[id]) && !p.dead && !p.boatT && R().has(w, id) ? id : null; };
const sw = { a: 0, v: 0, t: 0, vx: 0 };
function lamp(w) {
  const id = lit(w), t = w.t; if (!id) { sw.a = sw.v = 0; sw.t = t; return; } const p = w.p, [x, y] = hand(w), wet = R().wet(w, x, y), dt = Math.max(0, Math.min(.05, t - sw.t)); sw.t = t;
  if (dt) { const acc = (p.vx - sw.vx) / dt; sw.vx = p.vx; sw.v += (-46 * sw.a - 2.6 * sw.v + Math.max(-60, Math.min(60, acc)) * .5 + Math.abs(p.vx) * .9 * Math.sin(t * 9)) * dt; sw.a = Math.max(-.8, Math.min(.8, sw.a + sw.v * dt)); }
  const st = STICK[id], tone = TONE[id] || '255,190,100', fl = .9 + .06 * Math.sin(t * 13) + .04 * Math.sin(t * 29 + 1), real = root.VIEW.real, rot = st ? p.face * (real ? 1.05 : .6) - sw.a * .3 : sw.a, k = (st ? .62 : .56) * (real ? 1 : st ? .7 : .55), d = k * (st ? .95 : .85), gx = st ? x + Math.sin(rot) * d : x - Math.sin(rot) * d, gy = st ? y - Math.cos(rot) * d : y + Math.cos(rot) * d;
  const diag = id === 'torch' && real;   /* リアルのたいまつの絵は、少し右へかたむいている */ V.item(id, x, y, k, diag ? rot - .25 : rot, diag ? 20 : 24, diag ? 38 : st ? 36 : 5); if (!wet || !st) light(() => { soft(gx, gy, 1.9 * fl, tone, .16); soft(gx, gy, .42 * fl, tone, .36); });
}
Object.assign(SC, { init(v) { old.init(v); V = v; c = v.c; }, sky, lit, swing: () => sw.a, tools(w) { old.tools(w); lamp(w); }, lamps(w, put) { old.lamps(w, put); const id = lit(w); if (id && !(w.dark > w.t)) put(w.p.x, w.p.y - 1.4, HANG[id] ? 1.5 : 1.35); } });
/* ---- 家をながめる：1枚だけ広く描いて、近くから遠くへゆっくり引く ---- */
const css = `.homev{position:fixed;inset:0;z-index:60;border:0;padding:0;margin:0;width:100%;background:#07070f;color:#f4ead2;font:inherit;overflow:hidden;cursor:pointer}
.homev canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;animation:hvout 4.2s cubic-bezier(.3,0,.15,1) both}
.homev p{position:absolute;left:0;right:0;bottom:0;margin:0;padding:46px 20px max(22px,env(safe-area-inset-bottom));text-align:center;background:linear-gradient(transparent,rgba(6,6,14,.82));animation:hvtx .8s 2.6s both}.homev b{display:block;font-size:24px}.homev span{font-size:15px;opacity:.9}
@keyframes hvout{from{transform:scale(2.3)}to{transform:scale(1)}}@keyframes hvtx{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.homev canvas,.homev p{animation:none}}`;
let made = 0;
root.HOMEVIEW = { open(w, done) {
  if (!made) { made = document.createElement('style'); made.textContent = css; document.head.appendChild(made); }
  const s = w.spawn, b = document.createElement('button'), p = document.createElement('p'), h = document.createElement('b'), n = document.createElement('span'), score = R().home(w), l = w.res.filter(q => Math.abs(q.x - s.x) < 40).length; b.type = 'button'; b.className = 'homev'; b.setAttribute('aria-label', '建てた家のながめ。押すと閉じます');
  h.textContent = `${w.day}日目の、わが家`; n.textContent = `すみ心地 ${score}　いっしょに暮らす人 ${l}　押すと閉じます`; p.append(h, n); b.append(root.VIEW.photo(w, s.x, s.y - 3), p);
  const end = () => { b.remove(); done && done(); }; b.onclick = e => { e.stopPropagation(); end(); }; b.onkeydown = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } }; (document.getElementById('ui') || document.body).appendChild(b); b.focus({ preventScroll: true }); return b;
} };
})(window);
