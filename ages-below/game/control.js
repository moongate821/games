/* 操作。キー・マウス・コントローラー・指を、全部いつでも同時に受ける（最後にさわった物で切りかえない。軽い傾きも効く）。
   CTRL.read(w, 秒) → RULES.step に渡す入力   CTRL.poll() 毎コマ1度   CTRL.on = {menu(方向|ok|back|tabL|tabR), act(名前)} 
   指：左はし＝動く棒（上に倒すと跳ぶ・はしごを登る）、ほかの所＝押した所へ仕事。右下＝跳ぶ */
(function (root) {
'use strict';
const K = { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], jump: ['Space'], use: ['KeyJ', 'KeyZ'] };
const down = new Set(), T = {}, api = { on: { menu() {}, act() {} }, live: () => false, last: 'key', stickUp: true, vib: 1, mouse: null, aim: null };
let stick = null, was = {}, jumpId = null, rep = 0;
const any = n => K[n].some(k => down.has(k));
let tap = null, hop = null, jumpT = null;   /* 1コマより短いタップも、次の1コマまで残す */
const seen = (w, q) => { if (q.r == null) q.r = w.t; return w.t > q.r; };   /* 読んだ後に、遊びが1コマ進んだか */
function clear() { tap = null; hop = null; down.clear(); for (const k in T) delete T[k]; stick = null; jumpId = null; if (api.mouse) api.mouse.b = 0; still(); draw(); }
addEventListener('keydown', e => { if (e.target.matches && e.target.matches('textarea,input')) return; if (e.ctrlKey || e.metaKey || e.altKey) return; api.last = 'key'; const c = e.code; if (/^(Arrow|Space|Tab)/.test(c)) e.preventDefault();
  if (!api.live()) { const d = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'ok', KeyZ: 'ok', KeyJ: 'ok', Space: 'ok', Escape: 'back', KeyX: 'back', KeyE: 'back', KeyQ: 'tabL', KeyR: 'tabR' }[c]; if (d) { e.preventDefault(); if (!(e.repeat && d !== 'up' && d !== 'down')) api.on.menu(d); } return; }
  if (e.repeat) return; down.add(c); if (/^Digit\d$/.test(c)) api.on.act('hot', (+c[5] + 9) % 10); const a = { KeyE: 'bag', KeyC: 'craft', KeyQ: 'prev', KeyR: 'next', KeyF: 'mate', KeyM: 'map', Escape: 'menu', KeyP: 'menu' }[c]; if (a) api.on.act(a); });
addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => { clear(); api.on.act('leave'); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { clear(); api.on.act('leave'); } }); addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (api.live() && Math.abs(e.deltaY) > 4) { const n = performance.now(); if (n - rep > 60) { rep = n; api.on.act(e.deltaY > 0 ? 'next' : 'prev'); } } }, { passive: true });
/* ---- 指とマウス ---- */
const zone = () => Math.min(innerWidth * .3, innerWidth / 2 - 6.2 * VIEW.css()), jr = () => Math.max(38, Math.min(58, innerHeight * .075)), jc = () => [innerWidth - jr() - 22 - api.safe.r, innerHeight - jr() - 20 - api.safe.b];
api.safe = { r: 0, b: 0, l: 0 };
const cv = () => document.getElementById('cv');
addEventListener('pointerdown', e => { if (e.target !== cv() || !api.live()) { if (e.pointerType === 'touch') api.last = 'touch'; return; } if (e.pointerType === 'mouse') { api.last = 'key'; api.mouse = { x: e.clientX, y: e.clientY, b: e.buttons }; draw(); return; } api.last = 'touch'; e.preventDefault(); const [jx, jy] = jc();
  if (Math.hypot(e.clientX - jx, e.clientY - jy) < jr() * 1.25) { jumpId = e.pointerId; jumpT = {}; } else if (!stick && e.clientX < zone()) stick = { id: e.pointerId, x: e.clientX, y: e.clientY, mx: 0, my: 0 }; else T[e.pointerId] = { x: e.clientX, y: e.clientY }; draw(); }, { passive: false });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { if (e.target === cv()) api.mouse = { x: e.clientX, y: e.clientY, b: e.buttons }; else if (!e.buttons && api.mouse) api.mouse.b = 0; return; } if (stick && e.pointerId === stick.id) { const R = 52, dx = e.clientX - stick.x, dy = e.clientY - stick.y, l = Math.hypot(dx, dy), q = l > R * 1.5 ? 1 - R * 1.5 / l : 0; stick.x += dx * q; stick.y += dy * q; const x = (e.clientX - stick.x) / R, y = (e.clientY - stick.y) / R; stick.mx = x; stick.my = y; draw(); } else if (T[e.pointerId]) { T[e.pointerId].x = e.clientX; T[e.pointerId].y = e.clientY; } });
function up(e) { if (e.pointerType === 'mouse') { if (api.mouse) api.mouse.b = e.buttons; return; } if (stick && stick.id === e.pointerId) stick = null; if (jumpId === e.pointerId) { jumpId = null; if (e.type === 'pointerup') hop = jumpT; } const q = T[e.pointerId]; if (q && e.type === 'pointerup') tap = q; delete T[e.pointerId]; draw(); }
addEventListener('pointerup', up); addEventListener('pointercancel', up);
function draw() { const b = document.getElementById('pads'); if (!b) return; const on = api.live() && api.last === 'touch'; b.className = on ? 'on' : ''; if (!on) return; if (!b.firstChild) b.innerHTML = '<div class="st"><i></i></div><div class="jp"><span>跳ぶ</span></div>'; const s = b.children[0], j = b.children[1], r = jr(), [x, y] = jc(); j.style.cssText = `left:${x - r}px;top:${y - r}px;width:${r * 2}px;height:${r * 2}px`; j.classList.toggle('hot', jumpId != null); const sx = stick ? stick.x : Math.max(86, zone() * .42), sy = stick ? stick.y : innerHeight - 130; s.style.cssText = `left:${sx - 56}px;top:${sy - 56}px;opacity:${stick ? 1 : .45}`; let mx = 0, my = 0; if (stick) { const l = Math.max(1, Math.hypot(stick.mx, stick.my)); mx = stick.mx / l; my = stick.my / l; } s.firstChild.style.transform = `translate(${mx * 34}px,${my * 34}px)`; }
addEventListener('resize', draw);
/* ---- コントローラー ---- */
function pad() { const l = navigator.getGamepads ? navigator.getGamepads() : []; for (const g of l) if (g && g.connected) return g; return null; }
function poll() { const g = pad(), n = {}; if (!g) { was = {}; return; } g.buttons.forEach((b, i) => { if (b.pressed || b.value > .4) n['b' + i] = 1; }); const x = g.axes[0] || 0, y = g.axes[1] || 0; if (y < -.55) n.up = 1; if (y > .55) n.down = 1; if (x < -.55) n.left = 1; if (x > .55) n.right = 1; for (const [a, b] of [['b12', 'up'], ['b13', 'down'], ['b14', 'left'], ['b15', 'right']]) if (n[a]) n[b] = 1;
  if (Object.keys(n).length || Math.hypot(x, y) > .3) { if (api.last !== 'pad') { api.last = 'pad'; draw(); } } const t = performance.now(), dir = ['up', 'down', 'left', 'right'].find(d => n[d]);
  for (const k in n) { const fresh = !was[k]; if (api.live()) { if (fresh) { const a = { b3: 'craft', b2: 'mate', b4: 'prev', b5: 'next', b8: 'bag', b9: 'menu', b10: 'map' }[k]; if (a) api.on.act(a); } } else if (fresh) { const m = { up: 'up', down: 'down', left: 'left', right: 'right', b0: 'ok', b1: 'back', b9: 'back', b3: 'back', b4: 'tabL', b5: 'tabR' }[k]; if (m) { rep = t + 380; api.on.menu(m); } } }
  if (!api.live() && dir && was[dir] && t > rep) { rep = t + 110; api.on.menu(dir); } was = n; }
const ease = (x, y) => { const l = Math.hypot(x, y); if (l < .14) return [0, 0]; const k = Math.min(1, (l - .08) / .62) / l; return [x * k, y * k]; };
/* ---- 1つの入力にする ---- */
function read(w) {
  const p = w.p, o = { mx: 0, my: 0, jump: false, use: false, ax: p.x + p.face * 1.5, ay: p.y - 1 }, g = pad(); let ad = null;
  const add = (x, y) => { o.mx += x; o.my += y; }; add((any('right') ? 1 : 0) - (any('left') ? 1 : 0), (any('down') ? 1 : 0) - (any('up') ? 1 : 0)); if (stick) add(...ease(stick.mx, stick.my));
  if (g) { add(...ease(g.axes[0] || 0, g.axes[1] || 0)); add((was.b15 ? 1 : 0) - (was.b14 ? 1 : 0), (was.b13 ? 1 : 0) - (was.b12 ? 1 : 0)); if (was.b0) o.jump = true; if (was.b7 || was.b6 || was.b1) o.use = true; const x = g.axes[2] || 0, y = g.axes[3] || 0; if (Math.hypot(x, y) > .3) ad = [x, y]; }
  o.mx = Math.max(-1, Math.min(1, o.mx)); o.my = Math.max(-1, Math.min(1, o.my)); if (hop && seen(w, hop)) hop = null; if (jumpId != null) seen(w, jumpT); if (jumpId != null || hop || any('jump')) o.jump = true; if (any('use')) o.use = true;
  const on = RULES.ladderBy(w, p) >= 0 || [p.y - .6, p.y - .02, p.y + .05].some(y => RULES.B[RULES.at(w, Math.floor(p.x), Math.floor(y))].kind === 'ladder'); if ((any('up') || stick && api.stickUp && o.my < -.6) && !on) o.jump = true;
  if (tap && seen(w, tap)) tap = null; for (const k in T) seen(w, T[k]); const t = Object.values(T)[0] || tap; let hit = null; if (t) { hit = VIEW.world(t.x, t.y); o.use = true; const c = smart(w, hit); o.ax = c[0]; o.ay = c[1]; }
  else if (o.use && !(api.mouse && api.mouse.b)) { const d = ad || (Math.hypot(o.mx, o.my) > .3 ? [o.mx, o.my] : [p.face, 0]), c = auto(w, d, !!ad); o.ax = c[0]; o.ay = c[1]; }
  else if (ad) { const l = Math.hypot(...ad); o.ax = p.x + ad[0] / l * 3; o.ay = p.y - 1.1 + ad[1] / l * 3; }
  else if (api.mouse && api.last === 'key') { hit = VIEW.world(api.mouse.x, api.mouse.y); const c = far(w, hit) ? smart(w, hit) : hit; o.ax = c[0]; o.ay = c[1]; if (api.mouse.b & 1) o.use = true; }
  api.aim = { x: o.ax, y: o.ay, on: o.use || !!ad || api.last === 'key' && !!api.mouse }; return o;
}
const kind = w => { const id = w.p.hot[w.p.sel]; return id && RULES.has(w, id) ? RULES.IT[id] : { kind: 'hand' }; }, digs = k => ['pick', 'hand', 'mat', 'ammo', 'armor', 'axe', 'charm', 'walltool', 'wrench', 'head', 'legs', 'shield'].includes(k), REACH_ = { sword: 5, spear: 6, hammer: 5, chain: 6, whip: 7, toss: 13, throw: 13, bow: 16, staff: 15, claw: 6, scythe: 6, harp: 15 }, far = (w, h) => Math.hypot(Math.floor(h[0]) + .5 - w.p.x, Math.floor(h[1]) + .5 - w.p.y + 1.1) > RULES.REACH, mid = (x, y) => [x + .5, y + .5];
/* 掘る時：さわったますに物があればそこ。無ければ、体からその方向へ見て最初の物 */
function smart(w, h) { const it = kind(w), p = w.p, x = Math.floor(h[0]), y = Math.floor(h[1]); if (!digs(it.kind)) return h; if (!far(w, h) && RULES.at(w, x, y)) return h; if (w.foes.some(f => Math.hypot(f.x - h[0], f.y - f.h / 2 - h[1]) < 1.8)) return h; const ox = p.x, oy = p.y - 1.1, l = Math.hypot(h[0] - ox, h[1] - oy) || 1, n = Math.min(l, RULES.REACH); for (let s = .4; s <= n; s += .15) { const a = Math.floor(ox + (h[0] - ox) / l * s), b = Math.floor(oy + (h[1] - oy) / l * s); if (RULES.solid(w, a, b)) return mid(a, b); } return h; }
/* ねらう棒を使わない時：向いている方の、いちばん近い仕事 */
function auto(w, d, fine) { const it = kind(w), p = w.p, x = Math.floor(p.x), y = Math.floor(p.y - .05), l = Math.hypot(...d), v = Math.abs(d[1]) > Math.abs(d[0]) * 1.2 ? 1 : 0, s = v ? Math.sign(d[1]) : Math.sign(d[0]) || p.face, far2 = [p.x + d[0] / l * 5, p.y - 1.1 + d[1] / l * 5];
  if (REACH_[it.kind]) { if (fine) return far2; const f = w.foes.filter(q => !q.sleep && !q.gone && !q.mild).map(q => [q, Math.hypot(q.x - p.x, q.y - p.y)]).filter(q => q[1] < REACH_[it.kind] && RULES.lineFree(w, p.x, p.y - 1.1, q[0].x, q[0].y - q[0].h / 2)).sort((a, b) => a[1] - b[1])[0]; return f ? [f[0].x, f[0].y - f[0].h / 2] : far2; }
  if (digs(it.kind)) { if (fine) return smart(w, far2); const c = v ? (s > 0 ? [[0, 1], [0, 2], [p.x % 1 > .5 ? 1 : -1, 1]] : [[0, -2], [0, -3], [0, -4]]) : [[s, -1], [s, 0], [s, -2], [2 * s, -1], [2 * s, 0], [s, 1]]; for (const [a, b] of c) if (RULES.at(w, x + a, y + b)) return mid(x + a, y + b); return mid(x + (v ? 0 : s), y + (v ? s * 2 : -1)); }
  if (['hook', 'rod', 'net', 'spy'].includes(it.kind)) { if (fine) return it.kind === 'rod' ? pool(w, d) || far2 : far2; return it.kind === 'rod' ? pool(w, [p.face, 0]) || far2 : it.kind === 'hook' ? [p.x + (Math.abs(d[0]) / l || .35) * p.face * 6, p.y - 1.1 - (d[1] < -.2 || Math.abs(d[1]) < .3 ? 6 : -3)] : far2; } if (fine) { const n = 3; return [p.x + d[0] / l * n, p.y - 1.1 + d[1] / l * n]; } const id = p.hot[p.sel], c = v ? (s > 0 ? [[0, 1], [0, 2], [1, 1], [-1, 1]] : [[0, -2], [0, -1], [0, 0], [0, -3]]) : [[s, 0], [s, -1], [s, 1], [2 * s, 0], [2 * s, 1], [2 * s, -1], [s, -2]]; if (it.place === 'ladder') c.unshift([0, 0], [0, -1]); if (it.place || it.wall) for (const [a, b] of c) if (!RULES.canPlace(w, x + a, y + b, id)) return mid(x + a, y + b); return mid(x + s, y); }
/* つりざお：向いた方の、いちばん近い水面 */
function pool(w, d) { const p = w.p, s = d[0] < 0 ? -1 : 1; for (let k = 2; k < 9; k++) for (let y = -3; y < 6; y++) { const x = Math.floor(p.x + s * k), v = Math.floor(p.y) + y; if (RULES.wet(w, x + .5, v + .5) && Math.hypot(x + .5 - p.x, v + .5 - p.y + 1.1) < 9.6) return mid(x, v); } return null; }
/* 振動 v＝[細かい, 重い, ミリ秒]。強い振動の間は、それより弱い物を出さない。コントローラーを使っている時はコントローラー、指の時は端末（振動の無い端末では何も起きない） */
let hv = 0, ht = 0; function rumble(v) {
  if (!v || !api.vib || document.hidden) return false; const now = performance.now(), q = v[0] + v[1] * 1.5; if (now < ht && q < hv) return false; hv = q; ht = now + v[2]; const k = x => Math.max(0, Math.min(1, x * api.vib));
  if (api.last === 'pad') { const g = pad(), a = g && g.vibrationActuator; if (!a || !a.playEffect) return false; try { const r = a.playEffect('dual-rumble', { startDelay: 0, duration: v[2], weakMagnitude: k(v[0]), strongMagnitude: k(v[1]) }); if (r && r.catch) r.catch(() => {}); } catch (e) { return false; } return true; }
  if (api.last === 'touch' && navigator.vibrate) { const ms = Math.round(v[2] * Math.min(1, .35 + q * .5) * api.vib); try { return ms > 7 && navigator.vibrate(ms); } catch (e) { return false; } } return false;
}
function still() { hv = ht = 0; const g = pad(), a = g && g.vibrationActuator; try { if (a && a.reset) { const r = a.reset(); if (r && r.catch) r.catch(() => {}); } if (api.last === 'touch' && navigator.vibrate) navigator.vibrate(0); } catch (e) { /* 止められない端末 */ } }
document.addEventListener('visibilitychange', () => { if (document.hidden) still(); });
Object.assign(api, { read, poll, clear, draw, rumble, still, state: () => ({ stick, T, jumpId, zone: zone(), jump: jc(), keys: [...down] }) }); if (root.matchMedia && matchMedia('(pointer:coarse)').matches) api.last = 'touch'; root.CTRL = api; root.INPUT = { rumble };
})(window);
