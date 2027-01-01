/* 3段目6回目：巻物・こだまのおやつ・お供・出来事を呼ぶ香と、新しい武器・防具・飾り・料理の働き。表は tools/品9_巻物とお供の回.txt。fish.js の後に読む */
(function (root) {
'use strict';
const R = root.RULES, { DT, at, solid, inside, drop, give, take, has, breakCell, clamp, wet, shot, live, later, groundY } = R, IT = R.IT, X = R.X, S = R.SPELL, FO = R.FO, old = Object.assign({}, X), K = () => root.KODAMA;
const ev = (w, n, o) => w.ev.push([n, o]), mid = f => f.y - f.h / 2, near = (w, x, y, r) => live(w).filter(f => Math.hypot(f.x - x, mid(f) - y) < r + Math.max(f.w, f.h) / 2.6).sort((a, b) => Math.hypot(a.x - x, mid(a) - y) - Math.hypot(b.x - x, mid(b) - y));
const side = (w, f, d, o) => { if (!f.dead) R.hitFoe(w, f, d, w.p.x, 'trap', o); }, stun = (w, f, s) => { if (!f.boss) f.stop = Math.max(f.stop || 0, w.t + s); }, held = w => { const id = w.p.hot[w.p.sel]; return id && has(w, id) ? IT[id] : {}; };
const cant = (w, why) => { ev(w, 'cant', { x: w.p.x, y: w.p.y - 1, why }); return false; }, solidAt = (w, x, y) => solid(w, Math.floor(x), Math.floor(y)), free = (w, x, y) => y < w.H - 3 && y > 4 && ![-.34, .34].some(a => [.05, .9, 1.75].some(b => solidAt(w, x + a, y - b))), hp = (w, n) => { w.p.hp = Math.min(w.p.max, w.p.hp + n); };
const sees = (w, x, y, f) => { const d = Math.hypot(f.x - x, mid(f) - y); for (let k = .5; k < d; k += .5) if (solidAt(w, x + (f.x - x) * k / d, y + (mid(f) - y) * k / d)) return false; return true; }, warp = (w, x, y) => { const p = w.p; ev(w, 'warp', { x: p.x, y: p.y - 1 }); p.x = x; p.y = y; p.vx = p.vy = 0; p.fall = 0; p.hk = null; p.ride = null; p.safe = Math.max(p.safe, w.t + 1); ev(w, 'warp', { x, y: y - 1 }); };
const chart = (w, x, y, r) => { const X0 = x / 20 | 0, Y0 = y / 20 | 0; for (let b = Y0 - r; b <= Y0 + r; b++) for (let a = X0 - r; a <= X0 + r; a++) if (a >= 0 && b >= 0 && a < 320 && b < 90 && Math.hypot(a - X0, b - Y0) <= r + .5) w.seenAt[b * 320 + a] = 1; };
const soft = (w, x, y) => { const q = R.B[at(w, x, y)]; return inside(w, x, y) && q.i && q.tier <= Math.max(1, R.best(w)) && q.tier < 99 && !w.own[y * w.W + x] && q.kind !== 'chest' && q.kind !== 'liquid' && !q.stele && q.id !== 'part'; }, GHOST = ['float', 'shoot', 'mirage'], AMMO = i => i.kind === 'ammo' && !i.lure && i.id !== 'bait', BAR = { copper_ore: 'copper_bar', iron_ore: 'iron_bar', gold_ore: 'gold_bar', mist_ore: 'mist_bar', deep_ore: 'deep_bar' };
/* ---- 巻物。false を返したら、へらない ---- */
const SCROLL = {
  map(w) { chart(w, w.p.x, w.p.y, 8); },
  stele(w) { const e = R.ERAS.filter(q => w.woke[q]).pop(); if (!e) return cant(w, 'nostele'); const s = w.stele[e]; for (let d = 0; d < 9; d++) for (const a of [d, -d]) for (const b of [1, 0, 2, -1]) if (free(w, s.x + a + .5, s.y + b) && solidAt(w, s.x + a + .5, s.y + b + .1)) { warp(w, s.x + a + .5, s.y + b); return; } return cant(w, 'nostele'); },
  retry(w) { const f = w.p.fell; if (!f || !free(w, f.x, f.y)) return cant(w, 'nofell'); warp(w, f.x, f.y); },
  dusk(w) { if (R.phase(w) === 'night') return cant(w, 'isnight'); w.clock = R.D.time.day + R.D.time.dusk - .05; },
  light(w) { const p = w.p, l = []; for (let d = 2; d < 26 && l.length < 12; d++) for (const s of [1, -1]) for (let b = -9; b < 10; b++) { const x = Math.floor(p.x) + s * d, y = Math.floor(p.y) - 1 + b; if (l.length > 11 || !inside(w, x, y) || at(w, x, y) || !solid(w, x, y + 1) || l.some(q => Math.hypot(q[0] - x, q[1] - y) < 6) || R.lights(w, x, y, 5)) continue; l.push([x, y]); } if (!l.length) return cant(w, 'islight'); for (const [x, y] of l) { R.putBlock(w, x, y, 'torch'); ev(w, 'lampup', { x: x + .5, y: y + .5 }); } },
  level(w) { const p = w.p; let n = 0; for (let y = Math.floor(p.y) - 5; y < Math.floor(p.y + .01); y++) for (let x = Math.floor(p.x) - 7; x <= Math.floor(p.x) + 7; x++) if (soft(w, x, y)) { breakCell(w, x, y); w.ev.pop(); n++; } if (!n) return cant(w, 'isflat'); w.stat.mined += n; ev(w, 'quake', { x: p.x, y: p.y, r: 6 }); },
  echo(w) { const k = w.k, p = w.p; k.down = 0; k.hp = k.max; k.path = null; k.x = p.x - p.face; k.y = p.y - .5; if (solidAt(w, k.x, k.y)) k.x = p.x; ev(w, 'heal', { x: k.x, y: k.y }); K().say(w, 'おまたせ！'); },
  seal(w) { R.roads(w); for (const e in w.roads) for (const o of w.roads[e].open) { const s = K().narrow(w, o); if (!s) continue; for (const [x, y] of s) R.putBlock(w, x, y, 'seal'); R.roads(w); return void ev(w, 'sealed', { x: w.p.x, y: w.p.y - 1, era: e, n: s.length }); } return cant(w, 'nohole'); },
  store(w) { const s = w.spawn, l = Object.keys(w.chests).map(i => [+i, Math.hypot(i % w.W - s.x, (i / w.W | 0) - s.y)]).filter(q => q[1] < 26 && w.own[q[0]]).sort((a, b) => a[1] - b[1])[0]; if (!l) return cant(w, 'nobox'); const c = w.chests[l[0]]; let n = 0; for (const id of Object.keys(w.p.inv)) if (IT[id].kind === 'mat' && !w.p.hot.includes(id)) { const m = has(w, id); if (take(w, id, m)) { c[id] = (c[id] || 0) + m; n += m; } } if (!n) return cant(w, 'nomat'); ev(w, 'stored', { x: w.p.x, y: w.p.y - 1, n }); },
  collect(w) { const p = w.p, l = w.drops.filter(d => Math.hypot(d.x - p.x, d.y - p.y) < 60); if (!l.length) return cant(w, 'nodrop'); for (const d of l) { d.x = p.x; d.y = p.y - 1; d.vx = d.vy = 0; d.t = Math.min(d.t, w.t - .4); } },
  ore(w) { const p = w.p, X0 = Math.floor(p.x), Y0 = Math.floor(p.y - 1), l = []; for (let y = Y0 - 10; y <= Y0 + 10; y++) for (let x = X0 - 10; x <= X0 + 10; x++) if (/_ore$/.test(R.B[at(w, x, y)].id || '') && soft(w, x, y)) l.push([x, y, Math.hypot(x - X0, y - Y0)]); if (!l.length) return cant(w, 'noore'); l.sort((a, b) => a[2] - b[2]); for (const [x, y] of l.slice(0, 12)) { const n = w.drops.length; breakCell(w, x, y); w.ev.pop(); w.stat.mined++; ev(w, 'orelift', { x: x + .5, y: y + .5, x2: p.x, y2: p.y - 1 }); for (const d of w.drops.slice(n)) { d.x = p.x; d.y = p.y - 1; } } },
  drain(w) { const p = w.p, X0 = Math.floor(p.x), Y0 = Math.floor(p.y - 1); let n = 0; for (let y = Y0 - 9; y <= Y0 + 9; y++) for (let x = X0 - 9; x <= X0 + 9; x++) if (inside(w, x, y) && R.B[at(w, x, y)].kind === 'liquid' && Math.hypot(x - X0, y - Y0) < 9.5) { R.set(w, x, y, 0); n++; } if (!n) return cant(w, 'nowater'); ev(w, 'splash', { x: p.x, y: p.y - 1 }); },
  banish(w) { const l = near(w, w.p.x, w.p.y - 1, 20).filter(f => !f.boss); if (!l.length) return cant(w, 'nofoe'); for (const f of l) { f.dead = true; ev(w, 'warp', { x: f.x, y: mid(f) }); } },
  twin(w) { if (w.p.dbl) return cant(w, 'same'); w.p.dbl = 1; }
};
const WHEN = { starfall: 'night', fog: 'dusk', windy: 'day', redmoon: 'night', aurora: 'night', shoal: 'day', glimmer: 'day' }, ORDER = ['day', 'dusk', 'night'];
/* ---- 使う ---- */
X.use = (w, it, id, c) => {
  const p = w.p, k = it.kind;
  if (['scroll', 'treat', 'pet', 'omen'].includes(k)) {
    if (!c.click) return true; p.swing = w.t; p.cd = w.t + (it.cd || 500) / 1000;
    if (k === 'scroll') { if (SCROLL[it.scroll](w) !== false) { take(w, id, 1); ev(w, 'scroll', { x: p.x, y: p.y - 1.4, k: it.scroll }); } }
    if (k === 'treat') { if (w.k.down) { cant(w, 'kdown'); return true; } take(w, id, 1); for (const q in p.buff) if (q.startsWith('t_')) delete p.buff[q]; p.buff['t_' + it.treat] = w.t + it.secs; w.k.hp = Math.min(w.k.max, w.k.hp + 40); K().say(w, 'おいしい！ ありがとう'); ev(w, 'treat', { x: w.k.x, y: w.k.y - .5 }); }
    if (k === 'pet') { p.pet = p.pet === id ? null : id; w.pet = null; ev(w, 'pet', { x: p.x, y: p.y - 1, on: !!p.pet, id }); }
    if (k === 'omen') { const g = it.omen, ph = R.phase(w), q = WHEN[g]; if (w.event) { cant(w, 'inevent'); return true; } take(w, id, 1); ev(w, 'omen', { x: p.x, y: p.y - 1, k: g, now: ph === q }); if (ph === q) { w.next = { k: g, day: w.day }; R.begin(w, g); } else w.next = { k: g, day: w.day + (ORDER.indexOf(q) > ORDER.indexOf(ph) ? 0 : 1) }; }
    return true;
  }
  if (it.sawing) { p.cd = w.t + it.cd / 1000; p.swing = w.t; if (w.t > (p.sawT || 0)) { p.sawT = w.t + .3; ev(w, 'sawing', { x: c.ex + Math.cos(c.a) * 1.6, y: c.ey + Math.sin(c.a) * 1.6, a: c.a }); } R.strike(w, it.dmg, X.reach(w, it) + .5, .4, 'melee', it); return true; }
  if (it.trio) { if (w.shots.filter(s => s.item0 === id).length >= it.trio) return true; p.cd = w.t + it.cd / 1000; p.swing = w.t; shot(w, id, c.sx, c.sy, c.a, it.v, it.dmg, { life: 6, back: it.back, bounce: 0, pierce: 99, item0: id, by: 'melee' }); ev(w, 'throw', { x: c.sx, y: c.sy }); return true; }
  if (it.tune === 'parade') { if (!c.click) return true; p.cd = w.t + 6; p.swing = w.t; ev(w, 'music', { x: p.x, y: p.y - 2 }); for (const f of near(w, p.x, p.y - 1, 11)) if (!f.boss) f.march = { t: w.t + 5, s: Math.sign(c.ax - p.x) || 1 }; return true; }
  if (it.greencut) { const n0 = plants(w, it.reap), s = p.swing, r = old.use(w, it, id, c), n = n0 - plants(w, it.reap); if (p.swing !== s && n > 0) { hp(w, Math.min(40, n * it.greencut)); ev(w, 'heal', { x: p.x, y: p.y - 1 }); } return r; }
  return old.use(w, it, id, c);
};
const plants = (w, r) => { const x0 = Math.floor(w.p.x), y0 = Math.floor(w.p.y); let n = 0; for (let y = y0 - 3; y <= y0 + 1; y++) for (let x = x0 - r; x <= x0 + r; x++) if (R.PLANT.includes(R.B[at(w, x, y)].id)) n++; return n; };
/* ---- 魔法 ---- */
Object.assign(S, {
  ground(w, c) { const l = near(w, w.p.x, w.p.y - 1, 16).filter(f => FO[f.id].fly || !f.ground && !wet(w, f.x, mid(f))); if (!l.length) return false; for (const f of l) { ev(w, 'fallrock', { x: f.x, y: mid(f) }); R.hitFoe(w, f, c.d, f.x, 'spell'); if (!f.boss) { f.vy = 20; f.vx = 0; stun(w, f, 1.8); f.downT = w.t + 1.8; } } },
  candles(w, c) { const s = w.p.face; for (let k = 0; k < 6; k++) { const x = w.p.x + s * (1.5 + k * 1.5), y = groundY(w, x, w.p.y - 2.5); if (Math.abs(y - w.p.y) > 4) continue; w.zones.push({ k: 'candle6', x, y, r: .6, t: w.t + 12, d: c.d }); w.zones.push({ k: 'glow', x, y: y - .8, r: 5, t: w.t + 12 }); } },
  blood(w) { const p = w.p; if (p.hp <= 25 || p.mana >= p.mmax) return false; p.hp -= 20; p.mana = Math.min(p.mmax, p.mana + 50); ev(w, 'heal', { x: p.x, y: p.y - 1 }); },
  shrink(w, c) { const f = near(w, c.ax, c.ay, 3.5).find(q => !q.boss && !q.tinyT); if (!f) return false; f.tinyT = w.t + 8; f.tiny0 = [f.w, f.h, f.k1]; f.w *= .55; f.h *= .55; f.k1 = (f.k1 || 1) * .45; ev(w, 'warp', { x: f.x, y: mid(f) }); R.hitFoe(w, f, c.d, w.p.x, 'spell'); }
});
for (const k of Object.keys(S)) { const f = S[k]; S[k] = (w, c) => { const r = f(w, c); if (r !== false) { w.p.spell0 = { k, d: c.d }; if (w.p.fx.a_pages) hp(w, 4); } return r; }; }
S.recast = (w, c) => { const l = w.p.spell0; if (!l || !S[l.k]) { cant(w, 'nospell'); return false; } return S[l.k](w, Object.assign({}, c, { d: l.d })); };
/* ---- 働き ---- */
const GIFT = { now: ['wood', 'fiber', 'herb', 'berry', 'acorn', 'mushroom'], swamp: ['reed', 'lotus', 'herb', 'mud'], desert: ['cotton', 'cactus', 'sand'], snow: ['snow_berry', 'ice', 'wood'], coast: ['kelp', 'shell', 'salt'], town: ['coal', 'copper_ore', 'iron_ore', 'gear'], mist: ['moss', 'glowcap', 'gold_ore', 'mist_drop'], ice: ['ice', 'crystal', 'coal'], beast: ['fern', 'bone', 'seed_pod'], sea: ['coral', 'kelp', 'pearl'] };
Object.assign(X, {
  power(w, f, by, o, x) {
    let k = old.power(w, f, by, o, x); if (by === 'dot' || by === 'k') return k; const p = w.p, F = p.fx; if (by === 'trap' || by === 'zap') return k;
    if (o.bet && p.betT === w.t) k *= o.bet; if (o.lore) k *= 1 + Math.min(1.5, Object.keys(w.stat.kills).length * .03); if (o.savor) { let n = 0; for (const q in p.buff) if (p.buff[q] > w.t && !q.startsWith('t_')) n++; k *= 1 + n * o.savor; }
    if (o.deepk) k *= o.deepk; if (F.h_oni) k *= 1.5; if (F.h_airhelm && p.wet && p.air > 8) k *= 1.4; if (F.l_brake && p.brkT > w.t) { k *= 1.6; p.brkT = 0; ev(w, 'charged', { x: f.x, y: mid(f) }); }
    if (F.c_lastarrow && by === 'shot') { let n = 0; for (const q in p.inv) if (AMMO(IT[q])) n += p.inv[q]; if (n < 10) k *= 2; } const h = held(w).kind; if (F.c_swap && p.swK && h && p.swK !== h && w.t - p.swT < 5) k *= 1.6; if (F.windup && w.t > (p.wuT || 0)) { p.wuT = w.t + 10; k *= 3; ev(w, 'charged', { x: f.x, y: mid(f) }); } return k;
  },
  hit(w, f, d, by, o) {
    old.hit(w, f, d, by, o); if (['dot', 'k', 'trap', 'zap'].includes(by)) return; const p = w.p, F = p.fx, h = held(w).kind; if (h) { p.swK = h; p.swT = w.t; }
    if (o.airy && p.wet) p.air = Math.min(12, p.air + o.airy); if (o.seedy) f.seedy = 1; if (F.snowpile) { f.snowN = (f.snowN || 0) + 1; if (f.snowN >= 6) { f.snowN = 0; stun(w, f, 2.5); f.chill = w.t + 5; f.snowT = w.t + 2.5; ev(w, 'snowed', { x: f.x, y: f.y }); } }
    if (o.behind && w.t > (p.bhT || 0)) { const s = Math.sign(f.x - p.x) || p.face, x = f.x + s * (f.w / 2 + .8); if (free(w, x, p.y)) { p.bhT = w.t + .7; ev(w, 'dash', { x: p.x, y: p.y - .8 }); p.x = x; p.vx = 0; p.face = -s; p.safe = Math.max(p.safe, w.t + .3); } }
    if (F.t_copy && !w.k.down && w.t > (w.k.cpT || 0)) { w.k.cpT = w.t + .2; later(w, .14, () => { if (!f.dead) { R.hitFoe(w, f, d * .4, w.k.x, 'k'); ev(w, 'k_hit', { x: f.x, y: mid(f) }); } }); }
  },
  killed(w, f) {
    old.killed(w, f); const p = w.p, F = p.fx, x = f.x, y = mid(f), h = held(w); if (F.blossom) { hp(w, 10); ev(w, 'heal', { x: p.x, y: p.y - 1 }); } if (f.seedy) { drop(w, x, y, 'herb', 1); drop(w, x, y, 'berry', 2); } if (h.reclaim && p.am0) give(w, p.am0, h.reclaim);
    if (F.c_bounty && !f.kid) { const g = p.bty = p.bty || {}; g[f.id] = (g[f.id] || 0) + 1; if (g[f.id] >= 10) { g[f.id] = 0; drop(w, x, y, 'shard', 5); ev(w, 'charged', { x, y }); } }
    if (F.c_over && f.hp < 0 && !w.over) { const e = near(w, x, y, 7).find(q => q !== f && !q.dead); if (e) { const d = -f.hp; ev(w, 'orelift', { x, y, x2: e.x, y2: mid(e) }); w.over = 1; side(w, e, d); w.over = 0; } }
  },
  guard(w, d, fromX, o) {
    const p = w.p, F = p.fx, g = p.guardAt; if (!o.dot) { if (F.h_oni) d *= 1.3; if (F.flatten && w.inp && w.inp.my > .5) d *= .5; if (F.h_saltface && live(w).some(f => Math.abs(f.x - fromX) < .02 && GHOST.includes(FO[f.id].ai))) d *= .5; }
    const r = old.guard(w, d, fromX, o); if (!o.dot && p.guardAt !== g) {
      if (F.s_extend) { for (const k in p.buff) if (p.buff[k] > w.t) p.buff[k] += 10; ev(w, 'treat', { x: p.x, y: p.y - 1 }); } if (F.s_rewind && w.t > (p.rwT || 0)) { const h = (p.hist || [])[0]; if (h > p.hp) { p.rwT = w.t + 10; p.hp = Math.min(p.max, h); ev(w, 'second', { x: p.x, y: p.y - 1 }); } }
      if (F.s_catch && w.t > (p.caT || 0) && w.shots.some(s => s.foe && Math.hypot(s.x - p.x, s.y - p.y + 1) < 2)) { p.caT = w.t + .5; give(w, 'arrow', 2); }
    } return r;
  },
  defOf(w) { let d = old.defOf(w); const p = w.p; if (p.fx.a_patched) for (const k of ['head', 'legs', 'shield']) if (p.wear && p.wear[k]) d += 4; return d; },
  sight(w) { return old.sight(w) * (w.p.fx.a_nightveil && R.phase(w) === 'night' ? .5 : 1); },
  reach(w, it) { return old.reach(w, it); },
  after(w, it, a, n) {
    old.after(w, it, a, n); const p = w.p, x = p.x + p.face * 1.6;
    if (it.cavein) for (const [k, b] of [-2, -1, 0, 1, 2].entries()) { const cx = Math.floor(x + b), y0 = Math.floor(p.y - 1.5); let y = y0; while (y > y0 - 15 && !solid(w, cx, y)) y--; if (y > y0 - 15 && y0 - y > 1) later(w, .1 + k * .08, () => { shot(w, 'rock', cx + .5, y + 1.4, Math.PI / 2, 4, it.dmg * .8, { g: 30, life: 2.5, pierce: 3, by: 'trap', crush: 1, r: .3 }); ev(w, 'chip', { x: cx + .5, y: y + 1, id: 'stone' }); }); }
    if (it.forging) { const t = {}; for (const d of w.drops) if (BAR[d.id] && Math.hypot(d.x - x, d.y - p.y) < 3.2) (t[d.id] = t[d.id] || []).push(d); for (const id in t) { let m = t[id].reduce((q, d) => q + d.n, 0), z = m / 3 | 0; if (!z) continue; m = z * 3; for (const d of t[id]) { const q = Math.min(m, d.n); d.n -= q; m -= q; } drop(w, x, p.y - .6, BAR[id], z); ev(w, 'forged', { x, y: p.y - .4 }); } w.drops = w.drops.filter(d => d.n > 0); }
    if (it.rewind) for (const z of w.zones) if (z.k === 'sentry') { const L = X.reach(w, it) + 1, dx = z.x - p.x, dy = z.y - .8 - p.y + 1, q = dx * Math.cos(a) + dy * Math.sin(a), s = Math.abs(dy * Math.cos(a) - dx * Math.sin(a)); if (q > 0 && q < L && s < 1.4) { z.t = Math.min(w.t + 120, z.t + it.rewind); ev(w, 'wrench', { x: z.x, y: z.y - 1, v: 1 }); } }
  },
  bow(w, it, id, am, c, v, d, o) {
    const A = IT[am] || {}, p = w.p; for (const q of ['mapper', 'seedy', 'chimes']) if (A[q]) o[q] = A[q]; if (AMMO(A)) p.am0 = am; if (it.deepgun) { o.sea = 1; if (p.wet) o.deepk = it.deepgun; }
    if (it.volley) { const n = Math.min(it.volley, 1 + Math.floor((p.still || 0) * 1.6)); p.still = 0; for (let k = 1; k < n; k++) shot(w, am, c.sx, c.sy, c.a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .07, v, d * .8, Object.assign({ g: 6, life: 2.5 }, o)); } return old.bow(w, it, id, am, c, v, d, o);
  },
  fly(w, s, age) { if (s.mapper && w.t > (s.mpT || 0)) { s.mpT = w.t + .1; chart(w, s.x, s.y, 1); } return old.fly(w, s, age); },
  land(w, s) {
    old.land(w, s); const x = s.x - s.vx * DT * 1.2, y = s.y - s.vy * DT * 1.2; if (s.chimes) { w.zones.push({ k: 'doll', chime: 1, x, y: groundY(w, x, y - .3), r: 1, t: w.t + s.chimes }); ev(w, 'foe_bell', { x, y }); }
    if (s.airroom) { w.zones.push({ k: 'airroom', x, y, r: 3, t: w.t + s.airroom }); ev(w, 'splash', { x, y, soft: 1 }); } if (s.saltring) { w.zones.push({ k: 'saltring', x, y: groundY(w, x, y - .3), r: 3.6, t: w.t + s.saltring }); ev(w, 'puff', { x, y }); }
    if (s.recallto) { const y0 = Math.floor(y) + 1; ev(w, 'mark', { x, y, on: 1 }); w.zones.push({ k: 'homing6', x, y, r: 1, t: w.t + s.recallto }); later(w, s.recallto, () => { if (w.p.dead) return; for (const b of [0, 1, -1, 2]) for (const a of [0, -Math.sign(s.vx) * .6, .8, -.8]) if (free(w, x + a, y0 + b)) return warp(w, x + a, y0 + b); }); }
  },
  zoneStep(w, z) {
    const p = w.p, tick = s => { if (w.t < (z.at || 0)) return false; z.at = w.t + s; return true; };
    if (z.k === 'airroom') { if (!p.dead && Math.hypot(p.x - z.x, p.y - 1.4 - z.y) < z.r) p.air = Math.min(12, p.air + 12 * DT); return true; } if (z.k === 'homing6') return true;
    if (z.k === 'saltring') { for (const f of live(w)) if (!f.boss && Math.abs(f.x - z.x) < z.r + f.w / 2 && Math.abs(f.y - z.y) < 4) { f.vx = (Math.sign(f.x - z.x) || 1) * 11; f.x += Math.sign(f.vx) * 6 * DT; if (solidAt(w, f.x + Math.sign(f.vx) * f.w / 2, mid(f))) f.x -= Math.sign(f.vx) * 6 * DT; } return true; }
    if (z.k === 'candle6') { if (wet(w, z.x, z.y - .3)) return false; if (tick(.4)) for (const f of live(w)) if (Math.abs(f.x - z.x) < z.r + f.w / 2 && Math.abs(f.y - z.y) < 1.6) { side(w, f, z.d); f.burn = w.t + 3; } return true; }
    if (z.k === 'sentry' && z.post === 'cannon') { if (tick(2.2)) { const y = z.y - 1.2, f = near(w, z.x, y, 20).find(q => !q.mild && !q.sleep); if (f) { const T = Math.max(.7, Math.abs(f.x - z.x) / 15), g = 26, vx = (f.x - z.x) / T, vy = (mid(f) - y - .5 * g * T * T) / T; z.a = Math.atan2(vy, vx); shot(w, 'cannon6', z.x, y, z.a, Math.hypot(vx, vy), z.d, { g, life: 4, blast: 2.2, by: 'trap' }); ev(w, 'shot_gun', { x: z.x, y, a: z.a }); } } return true; }
    if (z.k === 'sentry' && z.post === 'pit') { for (const f of live(w)) if (!f.boss && f.ground && Math.abs(f.x - z.x) < 2.2 + f.w / 2 && Math.abs(f.y - z.y) < 1.2) { f.x += clamp(z.x - f.x, -3 * DT, 3 * DT); f.vx = 0; stun(w, f, .2); f.pitT = w.t + .2; if (w.t > (f.pitD || 0)) { f.pitD = w.t + .6; side(w, f, z.d); } } return true; }
    return old.zoneStep(w, z);
  },
  landed(w, f) { const p = w.p, fall = p.fall; old.landed(w, f); if (f.rumble && fall > 7) { ev(w, 'pound', { x: p.x, y: p.y }); for (const e of near(w, p.x, p.y - .5, 3.6)) { side(w, e, 12); stun(w, e, .9); } } },
  move(w, i, f) {
    old.move(w, i, f); const p = w.p, mx = Math.abs(i.mx) > .3; if (p.ground || p.wet || p.climb) p.skN = 2; if (f.skipper && i.jump && !p.skJ && !p.ground && !p.wet && !p.climb && !p.hk && w.t > p.coy && p.skN > 0 && p.vy > -12) { p.skN--; p.vy = -15.5; p.fall = 0; ev(w, 'jump2', { x: p.x, y: p.y }); } p.skJ = !!i.jump;
    if (f.l_brake && p.ground) { if (mx && Math.abs(p.vx) > 5) p.brkA = 1; else if (!mx) { if (p.brkA) { p.brkA = 0; p.brkT = w.t + .7; ev(w, 'land', { x: p.x, y: p.y }); } p.vx = 0; } }
    if (f.l_leapfish) { if (p.wasW6 && !wet(w, p.x, p.y - .7) && p.vy < -2 && !p.ground) { p.vy = -25; p.boost = w.t + .7; p.fall = 0; ev(w, 'splash', { x: p.x, y: p.y, soft: 1 }); } p.wasW6 = wet(w, p.x, p.y - .7); }
    if (f.l_stepup && mx && p.ground) { const s = Math.sign(i.mx), x = p.x + s * .62, y = Math.floor(p.y + .01) - 2; if (solidAt(w, x, y + .5) && free(w, x, y) && !solidAt(w, p.x, p.y - 2.3) && !solidAt(w, p.x, p.y - 3.3)) { p.vy = -14.8; p.boost = w.t + .32; } }
  },
  step(w, i) {
    old.step(w, i); const p = w.p, F = p.fx, k = w.k, x = p.x, y = p.y - 1, tk = (q, s) => { if (w.t < (p[q] || 0)) return false; p[q] = w.t + s; return true; };
    if (p.deathN != null && w.stat.deaths > p.deathN && p.at0) p.fell = { x: p.at0[0], y: p.at0[1] }; p.deathN = w.stat.deaths; if (p.dead) return; if (p.ground && !p.wet && tk('at0T', .4)) p.at0 = [p.x, Math.floor(p.y + .01)];
    if (tk('hsT', .5)) { const h = p.hist = p.hist || []; h.push(Math.round(p.hp)); if (h.length > 6) h.shift(); } const it = held(w);
    if (it.sentinel && !(i.use) && p.cd < w.t) { const L = X.reach(w, it) + .3, f = near(w, x, y, L)[0]; if (f && Math.hypot(f.x - x, mid(f) - y) - f.w / 2 < L && !f.sleep && !f.mild && sees(w, x, y, f)) { const a = Math.atan2(mid(f) - y, f.x - x); p.aim = a; p.face = f.x > x ? 1 : -1; p.cd = w.t + it.cd / 1000 * 1.3; p.swing = w.t; ev(w, 'thrust', { x: x + Math.cos(a) * 1.8, y: y + Math.sin(a) * 1.8, a }); R.strike(w, it.dmg, L, .15, 'melee', Object.assign({}, it, { aim: a })); } }
    if (p.ball && it.wardball) for (const s of w.shots) if (s.foe && Math.hypot(s.x - p.ball.x, s.y - p.ball.y) < 1.2) { s.foe = 0; s.wait = 1; s.t0 = -99; ev(w, 'block', { x: s.x, y: s.y }); }
    if (F.a_honeyed) { if (p.eat > w.t && p.eat !== p.eatS) p.eatS = p.eat = w.t + (p.eat - w.t) / 2; } if (F.a_pitcoat && tk('pcT', .3)) { const f = near(w, x, y, 1.8).find(q => !q.boss && !(q.pcN > w.t)); if (f) { f.pcN = w.t + 5; f.pitT = w.t + 2; stun(w, f, 2); ev(w, 'chip', { x: f.x, y: f.y, id: 'sand' }); } }
    if (F.h_explore && tk('exT', .5)) chart(w, p.x, p.y, 3); if (F.h_cannon && tk('hcT', 4)) { const f = near(w, x, y - 1, 13).find(q => !q.sleep && !q.mild && sees(w, x, y - 1, q)); if (f) { shot(w, 'cannon6', x, y - 1.2, Math.atan2(mid(f) - y + 1.2, f.x - x), 20, 26, { life: 1.6, g: 2, blast: 1.8, by: 'trap' }); ev(w, 'shot_gun', { x, y: y - 1.2, a: -1.2 }); } else p.hcT = w.t + .4; }
    if (F.l_farm && p.ground && Math.abs(p.vx) > 2 && tk('fmT', .45)) { const a = Math.floor(p.x - Math.sign(p.vx) * 1.2), b = Math.floor(p.y + .1); if (R.B[at(w, a, b)].id === 'grass' && !at(w, a, b - 1)) R.set(w, a, b - 1, w.r() < .12 ? 'herb' : 'tall_grass'); }
    if (F.c_tidy && tk('tdT', 2)) { for (const c of R.nearChests(w, p.x, p.y, 4)) for (const id of Object.keys(p.inv)) if (c[1][id] && IT[id].kind === 'mat' && !p.hot.includes(id)) { const n = has(w, id); if (n && take(w, id, n)) { c[1][id] += n; ev(w, 'tidy', { x, y, x2: c[0] % w.W + .5, y2: (c[0] / w.W | 0) + .5, id }); } } }
    if (F.c_smelt) { const n = w.stat.mined; if (p.smN != null && n !== p.smN) for (const d of w.drops) if (d.t === w.t && BAR[d.id] && w.r() < .15) { d.id = BAR[d.id]; ev(w, 'forged', { x: d.x, y: d.y }); } p.smN = n; } else p.smN = null;
    if (F.c_hearth && w.spawn.bed && Math.hypot(p.x - w.spawn.x, p.y - w.spawn.y) < 40) hp(w, 2.2 * DT);
    if (F.c_graze) for (const s of w.shots) if (s.foe && !s.grz) { const d = Math.hypot(s.x - x, s.y - y); if (d < 1.7 && !(Math.abs(s.x - p.x) < .6 && s.y < p.y && s.y > p.y - p.h)) { s.grz = 1; p.mana = Math.min(p.mmax, p.mana + 10); ev(w, 'sip', { x: s.x, y: s.y, x2: x, y2: y }); } }
    if (p.hurtAt !== p.huS) { const d = (p.hpS || p.hp) - p.hp; if (p.hurtAt === w.t || w.t - p.hurtAt < .1) { if (F.aftersafe) p.safe = Math.max(p.safe, w.t + 1.6); if (F.mendback && d > 0) p.mend = (p.mend || 0) + d * .4; } p.huS = p.hurtAt; } p.hpS = p.hp; if (p.mend > 0) { const q = Math.min(p.mend, 5 * DT); p.mend -= q; hp(w, q); p.hpS = p.hp; }
    for (const f of w.foes) { if (f.dead) continue; if (f.tinyT && w.t > f.tinyT) { [f.w, f.h, f.k1] = f.tiny0; f.tinyT = 0; } if (f.downT > w.t && !solidAt(w, f.x, f.y + .3)) f.y += 16 * DT; if (f.march) { if (w.t > f.march.t) f.march = null; else { stun(w, f, .1); f.face = f.march.s; const nx = f.x + f.march.s * 4.2 * DT; if (!solidAt(w, nx + f.march.s * f.w / 2, mid(f)) && !solidAt(w, nx + f.march.s * f.w / 2, f.y - .3)) f.x = nx; else if (f.ground) f.vy = -9; } } }
    treats(w, F, k); pet(w);
  }
});
/* 振るたびに、タイムシャードを1つ食べる剣：当たる前に数える */
const use1 = X.use; X.use = (w, it, id, c) => { if (it.bet && w.t >= w.p.cd && has(w, 'shard')) { take(w, 'shard', 1); w.p.betT = w.t; ev(w, 'charged', { x: c.sx, y: c.sy }); } return use1(w, it, id, c); };
/* ---- おやつを食べたこだま ---- */
function treats(w, F, k) {
  if (k.down) return; const p = w.p, x = k.x, y = k.y - .4, d = Math.hypot(x - p.x, y - p.y + 1), tk = (q, s) => { if (w.t < (k[q] || 0)) return false; k[q] = w.t + s; return true; };
  if (F.t_hold) k.hp = k.max; if (F.t_heal && d < 7) { hp(w, 3 * DT); if (tk('hlT', 2)) ev(w, 'sip', { x, y, x2: p.x, y2: p.y - 1 }); }
  if (F.t_stone && tk('stT', 1)) { const f = near(w, x, y, 11).find(q => !q.sleep && !q.mild && sees(w, x, y, q)); if (f) { shot(w, 'pebble', x, y, Math.atan2(mid(f) - y - .1 * Math.abs(f.x - x), f.x - x), 20, 16, { g: 6, life: 1.4, by: 'k' }); ev(w, 'throw', { x, y }); } else k.stT = w.t + .2; }
  if (F.t_ore && tk('orT', 4)) { let b = null; for (let v = Math.floor(y) - 14; v < y + 14; v++) for (let u = Math.floor(x) - 16; u < x + 16; u++) if (inside(w, u, v)) { const q = R.B[at(w, u, v)], r = /_ore$/.test(q.id || '') && q.tier > 1 ? q.tier * 3 - Math.hypot(u - x, v - y) * .3 : -99; if (r > -90 && (!b || r > b[2])) b = [u + .5, v + .5, r]; } if (b) { w.zones.push({ k: 'orespot', x: b[0], y: b[1], r: 1, t: w.t + 4.2 }); w.zones.push({ k: 'glow', x: b[0], y: b[1], r: 4, t: w.t + 4.2 }); } }
  if (F.t_gift && tk('gfT', 30)) { if (k.gf0) { const l = GIFT[R.kin(R.place(w, p.x, p.y))] || GIFT.now, id = l[w.r() * l.length | 0]; give(w, id, 1); K().say(w, IT[id].name + 'を見つけたよ'); ev(w, 'handover', { x, y }); } k.gf0 = 1; } if (!F.t_gift) { k.gf0 = 0; k.gfT = 0; }
  if (F.t_guard) for (const s of w.shots) if (s.foe && Math.hypot(s.x - x, s.y - y) < 2.4) { s.foe = 0; s.wait = 1; s.t0 = -99; ev(w, 'block', { x: s.x, y: s.y }); }
  if (F.t_light && tk('ltT', .1)) w.zones.push({ k: 'glow', x, y, r: 8, t: w.t + .13 }); if (F.t_push) { for (const f of near(w, x, y, 2.4)) if (!f.boss) { f.vx = (Math.sign(f.x - x) || 1) * 13; f.hurtAt = w.t; if (w.t > (f.puT || 0)) { f.puT = w.t + 1; ev(w, 'gust', { x, y, a: f.x > x ? 0 : Math.PI }); } } }
  if (F.t_sing && tk('sgT', 8)) { const l = near(w, x, y, 10); if (l.length) { ev(w, 'k_sing', { x, y: y - .6 }); for (const f of l) f.chill = w.t + 5; } else k.sgT = w.t + 1; }
}
/* ---- お供 ---- */
function pet(w) {
  const p = w.p; if (p.pet && !has(w, p.pet)) p.pet = null; if (!p.pet) { w.pet = null; return; } const k = IT[p.pet].pet; let m = w.pet; if (!m || Math.hypot(m.x - p.x, m.y - p.y) > 30) m = w.pet = { id: k, x: p.x - p.face, y: p.y - 2, vx: 0, face: p.face, at: w.t + 1 };
  let tx = p.x - p.face * 1.7, ty = p.y - 2.1 + Math.sin(w.t * 2.2) * .22, sp = 4; const x = p.x, y = p.y - 1, tick = s => { if (w.t < m.at) return false; m.at = w.t + s; return true; };
  if (k === 'glowsnail') { const i = w.inp, d = Math.min(9, Math.hypot(i.ax - x, i.ay - y)), a = Math.atan2(i.ay - y, i.ax - x); tx = x + Math.cos(a) * d; ty = y + Math.sin(a) * d - .6; sp = 5; if (w.t > (m.gT || 0)) { m.gT = w.t + .1; w.zones.push({ k: 'glow', x: m.x, y: m.y, r: 9, t: w.t + .13 }); } }
  if (k === 'clockbird') { const f = near(w, x, y, 9).find(q => Math.sign(q.x - x) === -p.face && !q.mild && !q.sleep); if (f) { f.chill = Math.max(f.chill || 0, w.t + .4); if (tick(3)) ev(w, 'petcall', { x: m.x, y: m.y, x2: f.x, y2: mid(f) }); } }
  if (k === 'nautilus' && p.wet) for (const f of near(w, x, y, 4)) if (!f.boss) { const a = Math.atan2(mid(f) - y, f.x - x) + .9; f.vx = Math.cos(a) * 9; f.vy = Math.sin(a) * 9; f.hurtAt = w.t; if (tick(.8)) ev(w, 'splash', { x: f.x, y: mid(f), soft: 1 }); }
  if (k === 'gearmouse') { const n = w.stat.mined; if (m.n != null && n > m.n && w.r() < .3) { const X0 = Math.floor(w.inp.ax), Y0 = Math.floor(w.inp.ay), q = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(d => [X0 + d[0], Y0 + d[1]]).filter(d => soft(w, d[0], d[1]) && R.B[at(w, d[0], d[1])].solid)[0]; if (q) { breakCell(w, q[0], q[1]); w.stat.mined++; m.x = q[0] + .5; m.y = q[1]; } } m.n = w.stat.mined; }
  if (k === 'seahorse' && p.mana < p.mmax && tick(15)) { p.mana = Math.min(p.mmax, p.mana + 25); ev(w, 'sip', { x: m.x, y: m.y, x2: x, y2: y }); }
  if (k === 'firefly') { if (w.t > (m.gT || 0)) { m.gT = w.t + .1; w.zones.push({ k: 'glow', x: m.x, y: m.y, r: 4, t: w.t + .13 }); } if (!m.go && w.t > m.at) { m.at = w.t + 1.5; let b = null; for (let v = Math.floor(y) - 5; v < y + 5; v++) for (let u = Math.floor(x) - 8; u < x + 8; u++) if (inside(w, u, v) && R.FORAGE.includes(R.B[at(w, u, v)].id) && !w.own[v * w.W + u]) { const d = Math.hypot(u - x, v - y); if (!b || d < b[2]) b = [u, v, d]; } m.go = b; } if (m.go) { tx = m.go[0] + .5; ty = m.go[1] + .4; sp = 6; if (Math.hypot(m.x - tx, m.y - ty) < .6) { const n = w.drops.length; if (R.FORAGE.includes(R.B[at(w, m.go[0], m.go[1])].id)) { breakCell(w, m.go[0], m.go[1]); for (const d of w.drops.slice(n)) { d.x = x; d.y = y; } } m.go = null; m.at = w.t + 2; } } }
  if (k === 'frog') { const f = near(w, m.x, m.y, 5.5).find(q => !q.sleep && !q.mild && sees(w, m.x, m.y, q)); if (f && tick(2)) { m.tg = { x: f.x, y: mid(f), t: w.t + .22 }; ev(w, 'tongue', { x: m.x, y: m.y }); side(w, f, 20); } }
  if (k === 'dragonfly') { const f = near(w, x, y, 13).find(q => (FO[q.id].fly || !q.ground && !wet(w, q.x, mid(q))) && !q.sleep && !q.mild); if (f) { tx = f.x; ty = mid(f); sp = 9; if (Math.hypot(m.x - tx, m.y - ty) < f.w / 2 + .7 && tick(.6)) { side(w, f, 24); ev(w, 'foe_strike', { x: tx, y: ty }); } } }
  if (k === 'butterfly' && p.hp < p.max * .5) { hp(w, 3 * DT); if (tick(1.6)) ev(w, 'sip', { x: m.x, y: m.y, x2: x, y2: y }); }
  if (k === 'ammonite') { const e = m.inv || {}; for (const id in e) if ((p.inv[id] || 0) === e[id] - 1 && w.ev.some(q => q[0] === 'eat') && w.r() < .25) { give(w, id, 1); ev(w, 'treat', { x: m.x, y: m.y }); } m.inv = {}; for (const id in p.inv) if (IT[id].kind === 'food') m.inv[id] = p.inv[id]; }
  const vx = (tx - m.x) * sp, q = Math.min(1, 14 / (Math.hypot(vx, (ty - m.y) * sp) || 1)); m.x += vx * q * DT; m.y += (ty - m.y) * sp * q * DT; if (Math.abs(vx) > .6) m.face = Math.sign(vx); else m.face = p.face; m.v = Math.abs(vx * q);
}
Object.assign(R, { SCROLL });
})(window);
