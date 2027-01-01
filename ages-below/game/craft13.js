/* 3段目9回目：最上級（レジェンド）18と、新しい土地の材料で作る品110の働き。表は tools/品13_置く物.txt・品14_レアと新しい土地の持つ物.txt。wild.js の後に読む
   とちゅうの数は w.c13 へ置く（保存しない。無ければ作り直す）。保存してよい数だけ p へ置く */
(function (root) {
'use strict';
const R = root.RULES, { DT, at, solid, inside, set, drop, give, take, has, breakCell, clamp, wet, shot, live, later, groundY } = R, IT = R.IT, BI = R.BI, X = R.X, S = R.SPELL, SC = R.SCROLL, FO = R.FO, old = Object.assign({}, X), K = () => root.KODAMA;
const ev = (w, n, o) => w.ev.push([n, o]), mid = f => f.y - f.h / 2, near = (w, x, y, r) => live(w).filter(f => Math.hypot(f.x - x, mid(f) - y) < r + Math.max(f.w, f.h) / 2.6).sort((a, b) => Math.hypot(a.x - x, mid(a) - y) - Math.hypot(b.x - x, mid(b) - y));
const T = w => w.c13 || (w.c13 = { age: 0, sky: 4, wr: .7 }), side = (w, f, d, o) => { if (!f.dead) R.hitFoe(w, f, d, w.p.x, 'trap', o); }, stun = (w, f, s) => { f.stop = Math.max(f.stop || 0, w.t + (f.boss ? s * .2 : s)); }, held = w => { const id = w.p.hot[w.p.sel]; return id && has(w, id) ? IT[id] : {}; };
const cant = (w, why) => { ev(w, 'cant', { x: w.p.x, y: w.p.y - 1, why }); return false; }, S1 = (w, x, y) => solid(w, Math.floor(x), Math.floor(y)), hp = (w, n) => { const p = w.p; if (!p.dead) p.hp = Math.min(p.max, p.hp + n); }, mana = (w, n) => { w.p.mana = Math.min(w.p.mmax, w.p.mana + n); }, tk = (o, k, w, s) => { if (w.t < (o[k] || 0)) return false; o[k] = w.t + s; return true; };
const zone = (w, k, x, y, r, s, o) => { const z = Object.assign({ k, x, y, r, t: w.t + s }, o); w.zones.push(z); return z; }, soft = (w, x, y) => { const q = R.B[at(w, x, y)]; return inside(w, x, y) && q.i && q.solid && q.tier <= Math.max(1, R.best(w)) && q.tier < 99 && !w.own[y * w.W + x] && q.kind !== 'chest' && !q.stele && q.id !== 'part'; };
/* 乗れる雲：少しの間だけ置き、消える（消すのは works.js の zones）。体と重なる所には作らない */
const cloud = (w, l, s) => { let n = 0; for (const [x, y] of l) { if (!inside(w, x, y) || [w.p, ...live(w)].some(e => x + 1 > e.x - e.w / 2 && x < e.x + e.w / 2 && y + 1 > e.y - e.h && y < e.y - .02)) continue; const i = y * w.W + x; if (w.temp[i] && w.fg[i] === BI.cloud) { w.temp[i] = w.t + s; n++; } else n += R.temp1(w, x, y, 'cloud', s) || 0; } if (n) ev(w, 'puff', { x: l[0][0] + .5, y: l[0][1] + .5 }); return n; };
const safe = (w, f) => { s: for (const s of w.shots) if (s.foe && f(s)) { s.foe = 0; s.wait = 1; s.t0 = -99; f.n = (f.n || 0) + 1; } return f.n || 0; }, back = (w, s, k) => { s.foe = 0; s.vx *= -1.2; s.vy *= -1.2; s.dmg *= k; s.t0 = w.t; s.hit = []; ev(w, 'block', { x: s.x, y: s.y }); };
const free = (w, x, y) => y < w.H - 3 && y > 4 && ![-.34, .34].some(a => [.05, .9, 1.75].some(b => S1(w, x + a, y - b))), warp = (w, x, y) => { const p = w.p; ev(w, 'warp', { x: p.x, y: p.y - 1 }); p.x = x; p.y = y; p.vx = p.vy = 0; p.fall = 0; p.hk = null; p.ride = null; p.safe = Math.max(p.safe, w.t + 1); ev(w, 'warp', { x, y: y - 1 }); };
const bossN = w => Object.keys(w.beat).filter(k => FO[k] && FO[k].boss).length, mined = (w, k) => { const c = T(w), n = w.stat.mined, d = c[k] == null ? 0 : n - c[k]; c[k] = n; return d; };
/* ---- 強さ ---- */
X.power = (w, f, by, o, x) => {
  let k = old.power(w, f, by, o, x); if (by === 'dot' || by === 'k' || by === 'trap' || by === 'zap') return k; const p = w.p, F = p.fx, c = T(w), melee = by === 'melee' || by === 'hammer';
  if (o.crouchcut && p.squat > .35) { k *= o.crouchcut; ev(w, 'charged', { x: f.x, y: mid(f) }); } if (o.culling) k *= 2 - Math.max(0, f.hp / f.max); if (o.highk != null) k *= 1 + clamp((f.y - o.y13) / o.highk, 0, 1);
  if (F.h_crown) k *= 1 + .04 * Math.min(12, bossN(w)); if (F.c_titan) k *= 1 + .03 * Math.min(33, p.titan || 0); if (F.c_rubyneck) k *= 1 + .3 * Math.max(0, p.hp / p.max); if (F.c_overclock && w.t % 10 > 7) k *= 1.7;
  if (F.seafury && p.wet) k *= 1.5; if (F.standstill && c.ss) { k *= 2; c.ss = 0; ev(w, 'charged', { x: f.x, y: mid(f) }); } if (by === 'spell') { if (F.h_fullmana && (p.mana >= p.mmax - .5 || c.fm > w.t)) k *= 1.6; if (c.arc > w.t) k *= 1.3; } return melee || by !== 'melee' ? k : k;
};
/* ---- 当てた後 ---- */
X.hit = (w, f, d, by, o) => {
  if (f.debtT > w.t && !f.debtPay) f.debt = (f.debt || 0) + d; old.hit(w, f, d, by, o); if (by === 'dot' || by === 'k' || by === 'trap' || by === 'zap') return; const p = w.p, F = p.fx, c = T(w), x = f.x, y = mid(f);
  if (F.unseen) { delete p.buff.unseen; delete F.unseen; }
  if (o.ages13) { const k = c.age % 5; if (k === 0) stun(w, f, 1); if (k === 1) f.burn = w.t + 5; if (k === 2) f.chill = w.t + 5; if (k === 3) { f.bleedN = 5; f.bleed = w.t + 5; } if (k === 4 && !f.boss) { f.vx = Math.sign(p.x - f.x) * 13; f.vy = -4; } }
  if (o.comet && tk(c, 'cmT', w, .25)) R.starfall(w, x, y, 1, o.dmg * .7); if (o.emberdrink && f.burn > w.t) { hp(w, o.emberdrink); ev(w, 'sip', { x, y, x2: p.x, y2: p.y - 1 }); } if (o.growing) { c.bam = Math.min(o.growing, (c.bamT > w.t ? c.bam || 0 : 0) + 1); c.bamT = w.t + 1.8; }
  if (o.crackall) { if (!f.cracked) ev(w, 'crack', { x, y }); f.cracked = 1; f.weak = Math.max(f.weak || 0, w.t + o.crackall); } if (o.manahit) mana(w, o.manahit); if (o.toxpop) { if (f.poison > w.t) { const q = f.poison - w.t; f.poison = 0; ev(w, 'puff', { x, y }); side(w, f, 6 + q * o.toxpop); } else f.poison = w.t + 5; }
  if (o.dragon && (c.dg = (c.dg || 0) + 1) >= o.dragon) { c.dg = 0; ev(w, 'cast_fire', { x: p.x, y: p.y - 1 }); for (let k = -3; k < 4; k++) shot(w, 'ember', p.x + p.face * .8, p.y - 1.1, p.aim + k * .12, 15 - Math.abs(k), o.dmg * 1.2, { life: .75, burn: 4, pierce: 6, by: 'trap' }); }
  if (o.forget && !f.boss) { f.aware = 0; f.flee = w.t + 5; ev(w, 'petals9', { x, y }); } if (o.rubyhit) { if (f.burn > w.t) { ev(w, 'blast', { x, y, r: 1.6 }); for (const e of near(w, x, y, 2.4)) side(w, e, o.rubyhit); } else f.burn = w.t + 4; }
  if (o.toxarea) for (const e of near(w, x, y, o.toxarea)) e.poison = Math.max(e.poison || 0, w.t + 5); if (o.splinter) shards(w, o, x, y, [f.n]); if (o.mycel) { f.poison = Math.max(f.poison || 0, w.t + 4); f.myc = w.t + 8; } if (by === 'spell' && F.h_rubyc) f.burn = Math.max(f.burn || 0, w.t + 3);
};
const shards = (w, s, x, y, h) => { if (s.spl) return; s.spl = 1; for (let k = 0; k < s.splinter; k++) shot(w, 'pellet', x, y, k * 6.283 / s.splinter + .4, 15, s.dmg * .45, { life: .4, hit: h.slice(), by: 'trap' }); };
X.killed = (w, f) => {
  old.killed(w, f); const p = w.p, F = p.fx, c = T(w), x = f.x, y = mid(f); if (F.c_titan) p.titan = Math.min(33, (p.titan || 0) + 1); if (F.victory) hp(w, 12); if (f.myc > w.t) drop(w, x, y, 'mushroom', 3);
  if (held(w).voidcut && tk(c, 'vdT', w, .5)) zone(w, 'pull', x, y, 7, 1.8, { d: 14 });
  if (f.boss && !f.kid) { p.core13 = (p.core13 || 0) + 1; if (p.core13 >= 3 || w.r() < .35) { p.core13 = 0; drop(w, x, y, 'era_core', 1); } }   /* 3体に1体は、かならず落とす */
};
/* ---- 守り ---- */
X.guard = (w, d, x, o) => {
  const p = w.p, F = p.fx, c = T(w), g = p.guardAt; if (o.dot) return F.mycoskin && p.poison > w.t ? 0 : old.guard(w, d, x, o); const above = live(w).some(f => Math.abs(f.x - x) < .1 && f.y < p.y - 1.9) || w.shots.some(s => s.foe && s.vy > 4 && s.y < p.y - .6 && Math.hypot(s.x - p.x, s.y - p.y + 1) < 2.2), ball = w.shots.some(s => s.foe && Math.hypot(s.x - p.x, s.y - p.y + 1) < 2.2);
  if (F.a_ages) { const r = w.t - (p.agT == null ? -99 : p.agT) >= 15; p.agT = w.t; if (r) { p.safe = w.t + .8; ev(w, 'shell', { x: p.x, y: p.y - 1 }); ev(w, 'charged', { x: p.x, y: p.y - 1 }); for (const f of near(w, p.x, p.y - 1, 6)) stun(w, f, 3); return 0; } }
  if (F.h_upguard && above) d *= .5; if (F.c_petalgd && c.pg) { c.pg = 0; d *= .5; ev(w, 'petals9', { x: p.x, y: p.y - 1 }); } if (F.t_brave && !w.k.down) { d *= .5; w.k.hp -= d; ev(w, 'k_hit', { x: w.k.x, y: w.k.y - .4 }); }
  const r = old.guard(w, d, x, o); if (p.guardAt !== g) {
    if (F.s_sunflare) { ev(w, 'flash_jar', { x: p.x + p.face, y: p.y - 1 }); for (const f of near(w, p.x, p.y - 1, 4)) { side(w, f, 30); f.burn = w.t + 5; } for (const s of w.shots) if (s.foe && Math.hypot(s.x - p.x, s.y - p.y + 1) < 3) back(w, s, 2); }
    if (F.s_upward) { later(w, .02, () => { if (!p.dead) { p.vy = -26; p.fall = 0; p.boost = w.t + .7; } }); ev(w, 'bounce', { x: p.x, y: p.y }); } if (F.s_darkmirror && ball) { mana(w, 15); ev(w, 'sip', { x: x, y: p.y - 1, x2: p.x, y2: p.y - 1 }); } } return r;
};
X.hurt = w => { old.hurt(w); const p = w.p, F = p.fx; p.titan = 0; if (F.c_valve) { p.haste = Math.max(p.haste || 0, w.t + 3); ev(w, 'steam', { x: p.x, y: p.y }); for (const f of near(w, p.x, p.y - 1, 4)) if (!f.boss) { f.vx = (Math.sign(f.x - p.x) || 1) * 17; f.vy = -6; f.stop = 0; } } if (F.marrow) { const l = near(w, p.x, p.y - 1, 14); for (const s of [-.5, .5]) shot(w, 'bone', p.x, p.y - 1.6, l[0] ? Math.atan2(mid(l[0]) - p.y + 1.6, l[0].x - p.x) + s * .5 : -1.57 + s, 14, 26, { ghost: 1, seek: 1, life: 2, by: 'trap' }); } };
X.defOf = w => { let d = old.defOf(w); const p = w.p, F = p.fx; if (F.c_seaguard && p.wet) d += 12; if (F.a_bamboorun && Math.abs(p.vx) > 5) d += 8; if (F.a_fellow) d += 4 * ((w.k.down ? 0 : 1) + (w.pet ? 1 : 0) + w.pals.length); return d; };
X.sight = w => old.sight(w) * (w.p.fx.unseen ? .02 : 1) * (w.p.fx.h_shroom && w.p.squat > .1 ? .12 : 1);
X.reach = (w, it) => { const c = T(w); return old.reach(w, it) + (it.growing && c.bamT > w.t ? c.bam : 0) + (w.p.fx.longblade && it.reach ? 1 : 0); };
const LEAF = ['grass', 'petal_grass', 'leaf_soil', 'bamboo_soil', 'fungus_soil', 'glow_rock']; X.speed = (w, F, on) => old.speed(w, F, on) * (F.l_petalrun && LEAF.includes(on.id) ? 1.35 : 1) * (T(w).wind > w.t ? 1.25 : 1) * (w.p.wet && w.pet && w.pet.id === 'manta' ? 1.6 : 1) * (F.swimfin && w.p.wet ? 1.3 : 1);
X.jump = (w, F) => { const p = w.p, b = R.B[at(w, Math.floor(p.x), Math.floor(p.y + .1))]; return old.jump(w, F) * (b.skyhop && p.coy > w.t ? 1.25 : 1); };   /* 高さは、速さの2乗。1.25で約1.5倍 */
/* 魔力：使った後に数える */
const MOVES = ['blink', 'gates', 'swap', 'goback', 'moon', 'dig', 'hourglass', 'cloudpath', 'airwalk', 'recast', 'blood', 'heal', 'ward', 'haste', 'mirrors'];
X.cost = (w, it) => { const p = w.p, F = p.fx, c = T(w); let n = old.cost(w, it); if (p.mana >= p.mmax - .5) c.fm = w.t + 1.6; if (F.c_infinity && !MOVES.includes(it.spell) && (c.inf = (c.inf || 0) + 1) >= 4) { c.inf = 0; n = 0; const i = w.inp; later(w, .18, () => { if (p.dead) return; const a = Math.atan2(i.ay - p.y + 1.1, i.ax - p.x); ev(w, 'charged', { x: p.x, y: p.y - 1.4 }); S[it.spell](w, { sx: p.x + Math.cos(a) * .7, sy: p.y - 1.1 + Math.sin(a) * .7, a, ax: i.ax, ay: i.ay, d: it.dmg, at: m => { const d = Math.min(m, Math.hypot(i.ax - p.x, i.ay - p.y + 1)); return [p.x + Math.cos(a) * d, p.y - 1 + Math.sin(a) * d]; } }); }); }
  if (F.freecast3 && n) { p.fc13 = (p.fc13 || 0) + 1; n = 0; if (p.fc13 >= 3) { p.fc13 = 0; delete p.buff.freecast3; } } return n; };
/* ---- 使う ---- */
const WHEN = { market: 'night', storm: 'night' }, ORDER = ['day', 'dusk', 'night'];
X.use = (w, it, id, c) => {
  const p = w.p, t = T(w);
  if (it.kind === 'omen' && WHEN[it.omen]) { if (!c.click) return true; const g = it.omen, ph = R.phase(w); p.swing = w.t; p.cd = w.t + .9; if (w.event) { cant(w, 'inevent'); return true; } if (g === 'storm' && !Object.values(w.awake).some(v => v)) { cant(w, 'allsleep'); return true; } if (g === 'market' && !w.spawn.bed) { cant(w, 'nobed'); return true; } take(w, id, 1); ev(w, 'omen', { x: p.x, y: p.y - 1, k: g, now: ph === 'night' }); w.next = { k: g, day: w.day }; if (ph === 'night') R.begin(w, g); return true; }
  if (it.tune === 'dawn') { if (!c.click) return true; if (w.t < (p.dawnT || 0)) { cant(w, 'wait'); return true; } p.dawnT = w.t + 40; p.cd = w.t + .9; p.swing = w.t; hp(w, p.max * .5); p.poison = p.burn = p.chill = 0; w.k.down = 0; w.k.hp = w.k.max; p.safe = Math.max(p.safe, w.t + 5); ev(w, 'music', { x: p.x, y: p.y - 2 }); ev(w, 'dawn13', { x: p.x, y: p.y - 1 }); ev(w, 'heal', { x: p.x, y: p.y - 1 }); return true; }
  if (it.tune === 'hush') { if (!c.click) return true; p.cd = w.t + 5; p.swing = w.t; ev(w, 'music', { x: p.x, y: p.y - 2 }); const n = safe(w, s => Math.hypot(s.x - p.x, s.y - p.y + 1) < 10 && (ev(w, 'break13', { x: s.x, y: s.y }), 1)); mana(w, n * 5); return true; }
  if (it.tune === 'tailwind') { if (!c.click) return true; p.cd = w.t + 12; p.swing = w.t; t.tail = w.t + 8; ev(w, 'music', { x: p.x, y: p.y - 2 }); return true; }
  const s0 = p.swing, r = old.use(w, it, id, c);
  if (it.kind === 'scythe' && p.swing === w.t && s0 !== w.t) { if (it.voidcut) safe(w, s => Math.hypot(s.x - p.x, s.y - p.y + 1) < it.reach + 1.2 && (ev(w, 'break13', { x: s.x, y: s.y }), 1)); if (it.maple) for (let k = 0; k < it.maple; k++) shot(w, 'leaf9', c.sx, c.sy, c.a + (k - 1) * .22, 14, it.dmg * .5, { life: .9, pierce: 2, by: 'shot', wavey: 14 * (k - 1) }); } return r;
};
X.after = (w, it, a, n) => {
  old.after(w, it, a, n); const p = w.p, c = T(w), x = p.x + Math.cos(a) * .8, y = p.y - 1.1 + Math.sin(a) * .8; if (it.ages13) { shot(w, 'wave13', x, y, a, 18, it.dmg * .5, { life: .7, pierce: 7, sea: 1, ages13: 1, age: c.age % 5, by: 'shot' }); later(w, .02, () => { c.age++; }); }
  if (it.chipping && (c.gl = (c.gl || 0) + 1) >= it.chipping) { c.gl = 0; for (let k = -2; k < 3; k++) shot(w, 'chip13', x, y, a + k * .16, 19, it.dmg * .5, { life: .5, by: 'shot' }); ev(w, 'break', { x, y, id: 'glass' }); }
  if (it.jets && p.wet) for (const k of [-.18, 0, .18]) shot(w, 'trident9', x, y, a + k, 18, it.dmg * .5, { life: .9, sea: 1, pierce: 2, by: 'shot' }); if (it.petalheal && n > 1) { hp(w, it.petalheal); ev(w, 'petals9', { x: p.x, y: p.y - 1 }); }
  if (it.worldq && (p.ground || p.wet)) { ev(w, 'quake', { x: p.x, y: p.y, r: 6 }); for (const s of [0, Math.PI]) shot(w, 'quake', p.x + Math.cos(s), p.y - .4, s, 16, it.dmg * .6, { run: 1, life: 1.2, pierce: 20, by: 'shot', crush: 1, up: 1 }); } if (it.rebound && p.ground) { p.vy = -23; p.boost = w.t + .7; p.fall = 0; ev(w, 'steam', { x: p.x + p.face, y: p.y }); }
};
X.bow = (w, it, id, am, c, v, d, o) => {
  const p = w.p, A = IT[am] || {}; for (const q of ['rubyhit', 'cloudland', 'toxarea', 'splinter']) if (A[q]) o[q] = A[q]; if (A.upshot) o.up = 1; if (it.forget) o.forget = 1; if (it.highshot) { o.highk = it.highshot; o.y13 = p.y; }
  if (it.moonbeam) { shot(w, 'beam13', c.sx, c.sy, c.a, v, d, { life: 1, ghost: 1, sea: 1, pierce: 99, g: 0, item0: id }); ev(w, 'bow', { x: c.sx, y: c.sy }); return true; } if (it.kickback) { p.vx -= Math.cos(c.a) * 7; if (Math.sin(c.a) > .4) { p.vy = Math.min(p.vy, -Math.sin(c.a) * 9.5); p.fall = 0; p.boost = w.t + .2; } ev(w, 'steam', { x: c.sx, y: c.sy }); } return old.bow(w, it, id, am, c, v, d, o);
};
/* ---- 飛ぶ物 ---- */
const fluid = (w, x, y, a, b) => { const X0 = Math.floor(x), Y0 = Math.floor(y), l = []; for (let j = Y0 - 2; j < Y0 + 3; j++) for (let i = X0 - 3; i < X0 + 4; i++) if (inside(w, i, j) && Math.hypot(i - X0, j - Y0) < 3.2 && a(R.B[at(w, i, j)]) && ![w.p, ...live(w)].some(e => i + 1 > e.x - e.w / 2 && i < e.x + e.w / 2 && j + 1 > e.y - e.h && j < e.y - .02)) l.push([i, j]); for (const [i, j] of l) set(w, i, j, b); if (l.length) ev(w, 'geyser', { x, y }); return l.length; };
X.fly = (w, s, age) => {
  const p = w.p, F = p.fx, c = T(w), I = IT[s.item0] || {}; if (s.foe) { if (F.slowshots) { s.x -= s.vx * DT * .5; s.y -= s.vy * DT * .5; s.t0 += DT * .5; if (s.g) s.vy -= s.g * DT * .5; } return old.fly(w, s, age); }
  if (c.tail > w.t && ['shot', 'melee', 'spell'].includes(s.by) && !s.run && !s.curve && !s.seek && !s.back) s.curve = 1; if (I.cloudturn && !s.ct && (s.turn === 1 || age > s.back)) { s.ct = 1; const x = Math.floor(s.x), y = Math.floor(s.y); cloud(w, [[x, y], [x - 1, y], [x + 1, y]], 6); } if (I.mirrorfly) for (const q of w.shots) if (q.foe && Math.hypot(q.x - s.x, q.y - s.y) < 1.3) back(w, q, 1.5);
  if (s.lava13 && tk(s, 'lvT', w, .12)) zone(w, 'fire', s.x, groundY(w, s.x, s.y - .5), .8, 4, { d: 9 }); if (s.petrify && R.B[at(w, Math.floor(s.x), Math.floor(s.y))].id === 'water') { fluid(w, s.x, s.y, b => b.id === 'water', 'basalt'); s.item = 0; s.t0 = -99; } if (s.quench && R.B[at(w, Math.floor(s.x), Math.floor(s.y))].id === 'lava') { fluid(w, s.x, s.y, b => b.id === 'lava', 'obsidian'); s.item = 0; s.t0 = -99; }
  if ((s.by === 'shot' || s.by === 'spell') && !s.dup13 && !s.run) for (const z of w.zones) if (z.k === 'mirror13' && Math.hypot(z.x - s.x, z.y - s.y) < 1.4) { s.dup13 = 1; const a = Math.atan2(s.vy, s.vx), v = Math.hypot(s.vx, s.vy); for (const e of [-.2, .2]) shot(w, s.k, s.x, s.y, a + e, v, s.dmg, Object.assign({}, s, { vx: Math.cos(a + e) * v, vy: Math.sin(a + e) * v, hit: s.hit.slice(), item: 0, regive: 0 })); ev(w, 'break13', { x: s.x, y: s.y }); break; }
  return old.fly(w, s, age);
};
X.land = (w, s) => {
  old.land(w, s); const x = s.x - s.vx * DT * 1.2, y = s.y - s.vy * DT * 1.2, X0 = Math.floor(x), Y0 = Math.floor(y); if (s.cloudland) { const d = Math.abs(s.vx) > Math.abs(s.vy) ? -Math.sign(s.vx) : 0; cloud(w, d ? [[X0, Y0], [X0 + d, Y0], [X0 + d * 2, Y0]] : [[X0, Y0 - 1], [X0 - 1, Y0 - 1], [X0 + 1, Y0 - 1]], s.cloudland); } if (s.splinter) shards(w, s, x, y, []);
  if (s.geyserjar) { s.item = 0; ev(w, 'geyser', { x, y: groundY(w, x, y - .3) }); const p = w.p; for (const f of near(w, x, y, 2)) { side(w, f, s.dmg); if (!f.boss) { f.vy = -21; f.stop = 0; f.y -= .05; } } if (Math.hypot(p.x - x, p.y - .5 - y) < 2.4) { p.vy = -26; p.fall = 0; p.boost = w.t + .8; } }
  if (s.sowing) { s.item = 0; let n = 0; for (let a = X0 - 4; a < X0 + 5; a++) for (let b = Y0 - 3; b < Y0 + 4; b++) { const q = R.B[at(w, a, b)].id; if (!inside(w, a, b) || at(w, a, b - 1) && R.B[at(w, a, b - 1)].id !== 'tall_grass' || !['dirt', 'grass', 'petal_grass', 'leaf_soil', 'bamboo_soil', 'mud', 'fungus_soil', 'peat'].includes(q)) continue; if (q === 'dirt') { const o = w.own[b * w.W + a]; set(w, a, b, 'grass', !!o); } set(w, a, b - 1, ['herb', 'tall_grass', 'berry', 'tall_grass', 'sakura_grass'][n++ % 5]); } if (n) ev(w, 'heal', { x, y }); }
  if (s.sonar) { s.item = 0; let n = 0; for (let b = Y0 - 12; b < Y0 + 13 && n < 40; b++) for (let a = X0 - 12; a < X0 + 13 && n < 40; a++) if (inside(w, a, b) && Math.hypot(a - X0, b - Y0) < 12.5 && /_ore$/.test(R.B[at(w, a, b)].id)) { zone(w, 'orespot', a + .5, b + .5, 1, s.sonar); if (n++ % 4 === 0) zone(w, 'glow', a + .5, b + .5, 3, s.sonar); } ev(w, 'scan', { x, y }); } if (s.petrify) { s.item = 0; fluid(w, x, y + .6, b => b.id === 'water', 'basalt'); zone(w, 'fire', x, groundY(w, x, y - .3), 1.4, 4, { d: 9 }); } if (s.quench) { s.item = 0; fluid(w, x, y + .6, b => b.id === 'lava', 'obsidian'); }
};
X.stick = (w, s, f) => { if (s.petrify) f.burn = w.t + 5; if (s.quench) f.chill = w.t + 3; return old.stick(w, s, f); };
/* ---- たまる物 ---- */
X.zoneStep = (w, z) => {
  const p = w.p, x = p.x, y = p.y - 1; if (z.k === 'petal13') { z.x = x; z.y = y; if (tk(z, 'at', w, .4)) for (const f of near(w, x, y, z.r)) R.hitFoe(w, f, z.d, x, 'spell'); safe(w, s => Math.hypot(s.x - x, s.y - y) < z.r + .2 && (ev(w, 'break13', { x: s.x, y: s.y }), 1)); return !p.dead; } if (z.k === 'mirror13') return true;
  if (z.k === 'lamps13') { z.x = x; z.y = y; if (tk(z, 'gl', w, .1)) zone(w, 'glow', x, y - 1, 9, .13); if (tk(z, 'at', w, .5)) { const f = near(w, x, y, 11).find(q => !q.sleep && !q.mild); if (f) { const k = z.n = (z.n || 0) + 1, a = w.t * 1.6 + k * 2.09, X1 = x + Math.cos(a) * 1.6, Y1 = y + Math.sin(a) * 1.1; shot(w, 'lamp13', X1, Y1, Math.atan2(mid(f) - Y1, f.x - X1), 15, z.d, { seek: 1, sea: 1, life: 1.5, by: 'spell' }); } } return !p.dead; }
  if (z.k === 'sentry') { const Y = z.y - 1; if (z.post === 'obelisk') { if (tk(z, 'at', w, 1.4)) for (const f of near(w, z.x, Y, 10)) if (!f.mild) { ev(w, 'zap', { x: z.x, y: Y - .7, x2: f.x, y2: mid(f) }); side(w, f, z.d); f.chill = w.t + 2; } return true; } if (z.post === 'spores') { if (tk(z, 'at', w, 1)) { ev(w, 'puff', { x: z.x, y: Y }); for (const f of near(w, z.x, Y, 5)) { if (!(f.poison > w.t)) side(w, f, z.d); f.poison = Math.max(f.poison || 0, w.t + 3); } } return true; }
    if (z.post === 'geyser') { for (const f of live(w)) if (!f.boss && Math.abs(f.x - z.x) < .9 + f.w / 3 && Math.abs(f.y - z.y) < .9 && tk(f, 'gyT', w, 1.6)) { side(w, f, z.d); f.vy = -20; f.vx *= .2; f.stop = 0; f.y -= .05; ev(w, 'geyser', { x: z.x, y: z.y }); } if (!p.dead && Math.abs(p.x - z.x) < .8 && Math.abs(p.y - z.y) < .5 && p.ground && tk(z, 'pT', w, 1)) { p.vy = -27; p.fall = 0; p.boost = w.t + .8; ev(w, 'geyser', { x: z.x, y: z.y }); } return true; } }
  return old.zoneStep(w, z);
};
/* ---- 魔法 ---- */
const SEG = (px, py, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], u = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(px - a[0] - dx * u, py - a[1] - dy * u); };
const NEW = {
  debt(w, c) { const l = near(w, w.p.x, w.p.y - 1, 14); if (!l.length) return false; for (const f of l) { f.debt = 0; f.debtPay = 0; f.debtT = w.t + 4; stun(w, f, 4); R.hitFoe(w, f, c.d, w.p.x, 'spell'); ev(w, 'break13', { x: f.x, y: mid(f) }); } },
  hourglass(w) { const p = w.p, c = T(w), h = (c.hist || [])[0]; if (w.t < (p.hgT || 0) || !h) return false; p.hgT = w.t + 20; if (free(w, h[0], h[1])) warp(w, h[0], h[1]); p.hp = Math.max(p.hp, Math.min(p.max, h[2])); p.mana = Math.max(p.mana, Math.min(p.mmax, h[3])); p.poison = p.burn = p.chill = 0; ev(w, 'second', { x: p.x, y: p.y - 1 }); },
  petalstorm(w, c) { w.zones = w.zones.filter(z => z.k !== 'petal13'); zone(w, 'petal13', w.p.x, w.p.y - 1, 2.8, 6, { d: c.d }); },
  lavawave(w, c) { shot(w, 'lava13', w.p.x + w.p.face, w.p.y - .4, w.p.face > 0 ? 0 : Math.PI, 12, c.d, { run: 1, life: 1.3, pierce: 20, burn: 4, by: 'spell', lava13: 1 }); },
  cloudpath(w, c) { const p = w.p, l = [], a = c.a, x = p.x, y = Math.floor(p.y + .01) + .5; for (let k = 1; k < 9; k++) { const X0 = Math.floor(x + p.face * .2 + Math.cos(a) * k * 1.05), Y0 = Math.floor(y + Math.sin(a) * k * .9); if (!l.some(q => q[0] === X0 && q[1] === Y0)) l.push([X0, Y0]); } return cloud(w, l, 10) ? undefined : false; },
  moonmirror(w, c) { const q = c.at(7); if (S1(w, q[0], q[1])) return false; w.zones = w.zones.filter(z => z.k !== 'mirror13'); zone(w, 'mirror13', q[0], q[1], 1.4, 15); },
  mycel(w, c) { shot(w, 'spore9', c.sx, c.sy, c.a, 14, c.d, { life: 1.6, mycel: 1, by: 'spell', r: .3 }); },
  gravity(w, c) { const l = near(w, c.ax, c.ay, 4).filter(f => !f.boss && Math.hypot(f.x - w.p.x, f.y - w.p.y) < 18); if (!l.length) return false; for (const f of l) { f.lift13 = w.t + 2; f.lift0 = f.y; f.liftD = c.d * 2.2; stun(w, f, 2.2); R.hitFoe(w, f, c.d * .5, f.x, 'spell'); } },
  laser(w, c) { const l = R.beam9(w, c.sx, c.sy, c.a); ev(w, 'laser9', { x: c.sx, y: c.sy, l }); for (const f of live(w)) for (let k = 1; k < l.length; k++) if (SEG(f.x, mid(f), l[k - 1], l[k]) < Math.max(f.w, f.h) / 2 + .2) { R.hitFoe(w, f, c.d, c.sx, 'spell'); break; } },
  lamps(w, c) { w.zones = w.zones.filter(z => z.k !== 'lamps13'); zone(w, 'lamps13', w.p.x, w.p.y - 1, 2, 12, { d: c.d }); }
};
for (const k in NEW) S[k] = (w, c) => { const r = NEW[k](w, c); if (r !== false) { w.p.spell0 = { k, d: c.d }; if (w.p.fx.a_pages) hp(w, 4); } return r; };
R.spellWhy = { hourglass: 'wait', cloudpath: 'full', moonmirror: 'full' };
/* ---- 巻物 ---- */
SC.bridge = w => { const p = w.p, y = Math.floor(p.y + .01), s = p.face; let n = 0; for (let x = Math.floor(p.x), k = 0; k < 24 && n < 20; k++, x += s) { const b = R.B[at(w, x, y)]; if (b.i && b.kind !== 'liquid') { if (n) break; continue; } if (!inside(w, x, y)) break; R.putBlock(w, x, y, 'platform'); w.ev.pop(); n++; } if (!n) return cant(w, 'nogap'); ev(w, 'place', { x: p.x + s * 2, y: y + .5, id: 'platform' }); };
SC.shelter = w => { const p = w.p, X0 = Math.floor(p.x), Y0 = Math.floor(p.y + .01), W = 4, H = 5; if (!p.ground) return cant(w, 'floor'); for (let x = X0 - W; x <= X0 + W; x++) for (let y = Y0 - H; y < Y0; y++) { const b = R.B[at(w, x, y)]; if (!inside(w, x, y) || b.i && b.id !== 'tall_grass' && !(b.nat && b.kind === 'deco' && b.tier < 99 && !b.hot)) return cant(w, 'nospace'); } if (live(w).some(f => Math.abs(f.x - X0) < W + 2 && Math.abs(f.y - Y0) < H)) return cant(w, 'foenear');
  for (let x = X0 - W; x <= X0 + W; x++) { for (let y = Y0 - H; y < Y0; y++) { if (at(w, x, y)) breakCell(w, x, y); const wall = Math.abs(x - X0) === W || y === Y0 - H; if (wall && !(Math.abs(x - X0) === W && y >= Y0 - 2)) R.putBlock(w, x, y, 'plank'); else if (!wall) R.putBlock(w, x, y, 'plank_wall'); } if (!at(w, x, Y0) || R.B[at(w, x, Y0)].kind === 'liquid') R.putBlock(w, x, Y0, 'plank'); } for (const s of [-1, 1]) R.putBlock(w, X0 + s * W, Y0 - 1, 'door'); for (const s of [-2, 2]) R.putBlock(w, X0 + s, Y0 - 3, 'torch'); w.ev = w.ev.filter(e => e[0] !== 'place'); ev(w, 'lampup', { x: X0 + .5, y: Y0 - 3 }); ev(w, 'land', { x: p.x, y: p.y }); };
SC.lift = w => { const p = w.p, X0 = Math.floor(p.x); if (p.y < w.top[X0] + 5) return cant(w, 'isground'); for (let d = 0; d < 40; d++) for (const s of [d, -d]) { const x = X0 + s; if (x < 3 || x > w.W - 4) continue; const y = groundY(w, x, w.top[x] - 3); if (free(w, x + .5, y) && !wet(w, x + .5, y - .5) && !R.B[at(w, x, y - 1)].hot) { warp(w, x + .5, y); return; } } return cant(w, 'full'); };
/* ---- 体の動き ---- */
X.move = (w, i, f) => {
  const p = w.p, c = T(w), air = !p.ground && !p.wet && !p.climb && !p.hk; old.move(w, i, f); if (p.ground || p.wet || p.climb) { c.sky = 4; c.fly = 0; c.wr = .7; }
  if (f.l_skywalk && air && i.jump && c.sky > 0 && (c.fly || p.vy > -3)) { c.fly = 1; c.sky -= DT; p.vy = Math.max(-9, p.vy - 95 * DT); p.fall = 0; p.boost = w.t + .05; if (tk(c, 'skT', w, .18)) ev(w, 'puff', { x: p.x, y: p.y }); } if (!i.jump) c.fly = 0; if (f.l_skywalk && p.vy > 19) p.vy = 19;
  if (f.flutter && air && i.jump && !c.fj && p.vy > -10) { p.vy = -16; p.fall = 0; p.boost = w.t + .25; ev(w, 'jump2', { x: p.x, y: p.y }); } c.fj = !!i.jump; if (f.floaty && !p.wet && p.vy > 3.4 && i.my < .5) { p.vy = 3.4; p.fall = 0; }
  if (p.ball && held(w).gale && air) { if (p.vy > 3) p.vy = 3; p.fall = 0; }
  if (f.c_cloudpocket && air && p.vy > 2 && i.my > .5 && tk(c, 'cpT', w, 5)) { const x = Math.floor(p.x), y = Math.floor(p.y) + 1; cloud(w, [[x, y], [x - 1, y], [x + 1, y]], 5); }
  if (f.l_wallrun && p.hitWall && Math.abs(i.mx) > .3 && i.my < -.3 && !p.wet && c.wr > 0) { c.wr -= DT; p.vy = -11; p.fall = 0; p.boost = w.t + .1; if (tk(c, 'wrT', w, .15)) ev(w, 'step', { x: p.x, y: p.y, id: 'crystal' }); }
  if (f.l_burst) { if (p.ground && i.my > .5 && p.squat > .4) c.sq = w.t + .25; if (i.my < .3 && c.sq > w.t) { c.sq = 0; if (Math.abs(i.mx) > .3) { const s = Math.sign(i.mx); p.dashT = w.t + .38; p.vx = s * 21; p.vy = -3; p.safe = Math.max(p.safe, w.t + .3); ev(w, 'steam', { x: p.x, y: p.y }); } } }
  if (f.l_cloudwalk) { if (p.ground) { const q = Math.floor(p.y + .1) * w.W + Math.floor(p.x); if (w.fg[q] && !(w.temp[q] > w.t)) c.cw = 0; } if (p.ground && Math.abs(i.mx) > .3 && !i.jump && i.my < .3) { const s = Math.sign(i.mx), y = Math.floor(p.y + .01), x = Math.floor(p.x + s * .75); if (!at(w, x, y) && !S1(w, x, y - 1) && (c.cw || 0) < 5) c.cw = (c.cw || 0) + cloud(w, [[x, y]], 4); } }
};
/* ---- 1コマごと ---- */
const GEM = ['crystal', 'ruby', 'amber', 'shard', 'wind_quartz', 'star_piece', 'pearl'], SOIL = b => ['grass', 'dirt', 'petal_grass', 'leaf_soil', 'bamboo_soil', 'fungus_soil', 'snow', 'mud'].includes(b.id);
X.step = (w, i) => {
  const c = T(w), p = w.p, h0 = c.hp0 == null ? p.hp : c.hp0, bf = c.bf || {}; old.step(w, i); const F = p.fx, it = held(w), x = p.x, y = p.y - 1; if (p.dead) { p.titan = 0; c.hist = []; return; }
  if (tk(c, 'hsT', w, .25)) { const h = c.hist = c.hist || []; h.push([p.x, Math.floor(p.y + .01), p.hp, p.mana]); if (h.length > 21) h.shift(); if (!p.ground) h[h.length - 1][1] = p.y; }
  const ate = w.ev.some(e => e[0] === 'eat'); if (ate && F.a_hanami && p.hp > h0 + 3) hp(w, (p.hp - h0) * .5); if (ate && w.pet && w.pet.id === 'panda') { for (const k in p.buff) if (p.buff[k] > (bf[k] || 0) + 1 && p.buff[k] > w.t + 5) p.buff[k] += (p.buff[k] - w.t) * .5; ev(w, 'treat', { x: w.pet.x, y: w.pet.y }); }
  if (F.longair && p.air < (c.air == null ? p.air : c.air)) p.air = (p.air + c.air) / 2; c.air = p.air; if (F.unseen) for (const f of w.foes) if (!f.boss) { f.aware = 0; f.stop = Math.max(f.stop || 0, 0); } 
  /* 掘る道具：まわりの3ます四方 */ { const n = mined(w, 'm9'); if (n && it.dig9 && p.mineAt) { const [a, b] = p.mineAt; for (let v = b - 1; v < b + 2; v++) for (let u = a - 1; u < a + 2; u++) if ((u !== a || v !== b) && soft(w, u, v)) { breakCell(w, u, v); w.ev.pop(); w.stat.mined++; } c.m9 = w.stat.mined; } if (F.c_fossil && n > 0) { p.fos13 = (p.fos13 || 0) + n; if (p.fos13 >= 50) { p.fos13 -= 50; drop(w, x, y, GEM[w.r() * GEM.length | 0], 1); ev(w, 'forged', { x, y }); } } }
  if (p.ball && it.gale) for (const f of near(w, x, y, 3.4)) if (!f.boss && Math.hypot(f.x - p.ball.x, mid(f) - p.ball.y) > 1) f.x += S1(w, f.x + Math.sign(f.x - x) * (f.w / 2 + .1), mid(f)) ? 0 : (Math.sign(f.x - x) || 1) * 3.2 * DT; if (p.ball && it.lavaball && tk(c, 'lbT', w, .16)) { const g = groundY(w, p.ball.x, p.ball.y); if (g - p.ball.y < 2.3) zone(w, 'fire', p.ball.x, g, .8, 2, { d: 9 }); }
  if (F.c_moonmoss && p.y > w.top[clamp(Math.floor(x), 0, w.W - 1)] + 8) mana(w, 5 * DT); if (F.c_petalgd) { if (p.still > 5 && !c.pg) { c.pg = 1; ev(w, 'petals9', { x, y }); } } else c.pg = 0; if (F.standstill) { if (p.still > 2) c.ss = 1; else if (Math.abs(p.vx) > 3) c.ss = 0; } else c.ss = 0;
  if (F.a_obsid) for (const f of near(w, x, y, .7)) if (!(f.burn > w.t + 1)) f.burn = w.t + 4; if (F.mycoskin && p.poison > w.t) { hp(w, (p.poison - w.t) * 5); p.poison = 0; ev(w, 'heal', { x, y }); } if (F.moontea && R.phase(w) === 'night') { hp(w, 3 * DT); mana(w, 6 * DT); }
  if (F.gardenrest && tk(c, 'grT', w, .5)) { c.gr = 0; for (let v = Math.floor(y) - 3; v < y + 4; v++) for (let u = Math.floor(x) - 5; u < x + 6; u++) { const b = R.B[at(w, u, v)]; if (inside(w, u, v) && (R.FORAGE.includes(b.id) || ['sakura_grass', 'fire_flower', 'bone_flower', 'frost_flower', 'moon_moss', 'cloud_berry', 'maple_mushroom'].includes(b.id))) c.gr = 1; } } if (F.gardenrest && c.gr) hp(w, 4 * DT);
  if (F.emberswing && p.swing === w.t && R.MELEE.includes(it.kind) && tk(c, 'esT', w, .4)) shot(w, 'ember', x + Math.cos(p.aim) * .8, y + Math.sin(p.aim) * .8, p.aim, 15, 16 + (it.dmg || 0) * .3, { life: .8, burn: 3, by: 'trap' });
  if (F.lumber && w.ev.some(e => e[0] === 'tree')) for (const d of w.drops) if (d.t === w.t && !d.lum && Object.values(root.WORLD.TREE).concat('wood').includes(d.id)) { d.lum = 1; d.n *= 2; }
  /* 時の借り：止まった間の傷が、もう1度 */ for (const f of w.foes) { if (f.dead) continue; if (f.debtT && w.t > f.debtT) { const d = f.debt || 0; f.debtT = 0; f.debt = 0; if (d) { f.debtPay = 1; ev(w, 'charged', { x: f.x, y: mid(f) }); f.hp -= 0; R.hitFoe(w, f, d, f.x, 'trap'); f.debtPay = 0; } }
    if (f.lift13) { if (w.t < f.lift13) { if (!S1(w, f.x, f.y - f.h - .2) && f.lift0 - f.y < 4.5) f.y -= 4 * DT; f.vy = 0; f.vx = 0; f.lifted = 1; } else if (S1(w, f.x, f.y + .15) || w.t > f.lift13 + 1.5) { f.lift13 = 0; ev(w, 'quake', { x: f.x, y: f.y, r: 1.5 }); side(w, f, f.liftD, { crush: 1 }); } else { stun(w, f, .1); const v = Math.min(24 * DT, 1); let g = 0; while (g < v && !S1(w, f.x, f.y + .1)) { f.y += .1; g += .1; } } } }
  devices(w, c); kodama(w, F, c); pets(w, c); c.hp0 = p.hp; c.bf = Object.assign({}, p.buff);
};
function kodama(w, F, c) {
  const p = w.p, k = w.k; if (k.down) return; if (F.t_fetch && tk(c, 'ftT', w, .5)) { const d = w.drops.filter(d => Math.hypot(d.x - p.x, d.y - p.y) < 22 && Math.hypot(d.x - p.x, d.y - p.y) > 4)[0]; if (d) { ev(w, 'tidy', { x: d.x, y: d.y, x2: p.x, y2: p.y - 1, id: d.id }); d.x = p.x; d.y = p.y - 1; d.vx = d.vy = 0; } }
  if (F.t_star && tk(c, 'tsT', w, 6)) { const f = near(w, k.x, k.y, 13).find(q => !q.sleep && !q.mild); if (f) { R.starfall(w, f.x, mid(f), 2, 24); ev(w, 'k_sing', { x: k.x, y: k.y - .6 }); } else c.tsT = w.t + .5; }
}
function pets(w, c) {
  const m = w.pet, p = w.p; if (!m) return; const f = near(w, m.x, m.y, 9).find(q => !q.sleep && !q.mild);
  if (m.id === 'wyrm' && f && tk(c, 'wyT', w, 3)) { const a = Math.atan2(mid(f) - m.y, f.x - m.x); ev(w, 'cast_fire', { x: m.x, y: m.y }); for (let k = 0; k < 5; k++) later(w, k * .07, () => shot(w, 'ember', m.x, m.y, a + (w.r() - .5) * .2, 14, 22, { life: .75, burn: 4, pierce: 3, ghost: 1, by: 'trap' })); } if (m.id === 'cloud' && f && tk(c, 'clT', w, 4)) { ev(w, 'zap', { x: m.x, y: m.y, x2: f.x, y2: mid(f) }); side(w, f, 30); }
  if (m.id === 'oilcan') for (const z of w.zones) if (z.k === 'sentry' && Math.hypot(z.x - p.x, z.y - p.y) < 14) z.t += DT;
}
/* ---- 置く物 ---- */
function devices(w, c) {
  const p = w.p; for (const [x, y, b] of w.near && w.near.dev || []) { const n = y * w.W + x; if (w.fg[n] !== b.i) continue; const X0 = x + (b.w || 1) / 2, d = Math.hypot(p.x - X0, p.y - y - 1);
    if (b.tail && d < b.tail) c.wind = w.t + .2; if (b.arcane && d < b.arcane) c.arc = w.t + .2; if (b.detox && d < b.detox) p.poison = p.burn = p.chill = 0; if (b.khome && Math.hypot(w.k.x - X0, w.k.y - y) < 8) { if (w.k.down) { if (w.k.down > w.t + 10) w.k.down = w.t + 10; } else w.k.hp = Math.min(w.k.max, w.k.hp + 8 * DT); }
    if (b.hushfield) safe(w, s => Math.hypot(s.x - X0, s.y - y) < b.hushfield && (ev(w, 'break13', { x: s.x, y: s.y }), 1)); if (b.heat && tk(w.fans, 'h' + n, w, .5)) for (const f of near(w, X0, y, b.heat)) if (!f.mild) f.burn = Math.max(f.burn || 0, w.t + 2);
    if (b.bite) { if (w.t > (w.fans['b' + n] || 0)) { const f = live(w).find(f => !f.boss && Math.abs(f.x - X0) < .5 + f.w / 3 && f.y > y + .4 && f.y < y + 1.3); if (f) { w.fans['b' + n] = w.t + 3; side(w, f, b.bite); stun(w, f, 2); ev(w, 'break', { x: X0, y: y + .8, id: 'bone_block' }); } } }
    if (b.chase) { if (w.fans['c' + n] == null) w.fans['c' + n] = w.t + 3; else if (tk(w.fans, 'c' + n, w, 25)) { ev(w, 'shishi13', { x: X0, y }); for (const f of near(w, X0, y, 9)) if (!f.boss) f.flee = w.t + 6; } } }
}
const act0 = R.act2; R.act2 = (w, x, y, q, i, hold) => {
  if (!['arm', 'press'].includes(q.act)) return act0(w, x, y, q, i, hold); if (hold) return true; const X0 = x + .5, s = w.dir[i] ? -1 : 1;
  if (q.act === 'arm') { const pick = d => { for (const v of [0, 1]) for (const u of [1, 2]) { let a = x + d * u, b = y - v; if (R.B[at(w, a, b)].id === 'part') { const j = w.parts[b * w.W + a]; if (j != null) { a = j % w.W; b = j / w.W | 0; } } const k = b * w.W + a; if (w.chests[k]) return k; } return null; }, A = pick(-s), Z = pick(s); if (A == null || Z == null || A === Z) { ev(w, 'cant', { x: X0, y, why: 'twobox' }); return true; } const id = Object.keys(w.chests[A])[0]; if (id) { const m = Math.min(10, w.chests[A][id]); w.chests[A][id] -= m; if (!w.chests[A][id]) delete w.chests[A][id]; w.chests[Z][id] = (w.chests[Z][id] || 0) + m; ev(w, 'tidy', { x: X0 - s, y, x2: X0 + s, y2: y, id }); } }
  if (q.act === 'press') { ev(w, 'quake', { x: X0, y: y + 1, r: 1.2 }); for (const f of live(w)) if (Math.abs(f.x - X0) < .6 + f.w / 2 && f.y > y + .5 && f.y - f.h < y + 5) R.hitFoe(w, f, 60, X0, 'trap', { crush: 1 }); } return true;
};
const touch0 = R.touch2, WISH = ['power', 'guard', 'regen', 'mregen', 'luck']; R.touch2 = (w, x, y, b, i) => {
  const p = w.p, X0 = x + (b.w || 1) / 2;
  if (b.use === 'oracle') { const l = R.ERAS.filter(e => !w.woke[e]).map(e => w.stele[e]).sort((a, c) => Math.hypot(a.x - x, a.y - y) - Math.hypot(c.x - x, c.y - y))[0]; if (!l) { ev(w, 'cant', { x: X0, y, why: 'allstele' }); return true; } const a = l.x / 20 | 0, c = l.y / 20 | 0; for (let v = c - 3; v < c + 4; v++) for (let u = a - 3; u < a + 4; u++) if (u >= 0 && v >= 0 && u < 320 && v < 90) w.seenAt[v * 320 + u] = 1; ev(w, 'scan', { x: X0, y }); ev(w, 'open_map', { x: X0, y }); return true; }
  if (b.use === 'harvest') { if (w.stock[i] === w.day) { ev(w, 'cant', { x: X0, y, why: 'tomorrow' }); return true; } w.stock[i] = w.day; let n = 0; R.owned(w, j => { const q = R.B[w.fg[j]]; if (Math.hypot(j % w.W - x, (j / w.W | 0) - y) > 40) return; if (q.yield) { w.stock[j] = Math.min(q.cap, (w.stock[j] || 0) + q.rate); n++; } if (q.id === 'beehive') { w.stock[j] = Math.min(6, (w.stock[j] || 0) + 2); n++; } }); ev(w, 'music', { x: X0, y: y - 1 }); if (n) ev(w, 'heal', { x: X0, y }); return true; }
  if (b.use === 'wish') { if (!take(w, 'shard', 1)) { ev(w, 'cant', { x: X0, y, why: 'noshard' }); return true; } const k = WISH[w.r() * WISH.length | 0]; p.buff[k] = Math.max(p.buff[k] || 0, w.t + 300); ev(w, 'splash', { x: X0, y, soft: 1 }); ev(w, 'heal', { x: p.x, y: p.y - 1 }); return true; }
  if (b.use === 'dial') { if (has(w, 'shard') < 2) { ev(w, 'cant', { x: X0, y, why: 'noshard' }); return true; } take(w, 'shard', 2); const D = R.D.time, ph = R.phase(w); w.clock = (ph === 'day' ? D.day : ph === 'dusk' ? D.day + D.dusk : D.day + D.dusk + D.night) - .05; ev(w, 'second', { x: X0, y }); return true; }
  return touch0(w, x, y, b, i);
};
/* 朝 */
const phase0 = R.onPhase; R.onPhase = (w, now) => {
  phase0(w, now); if (now !== 'day') return; const p = w.p; R.owned(w, i => { const b = R.B[w.fg[i]], x = i % w.W, y = i / w.W | 0; if (!b.garden && !b.newyear && !b.dreamy) return; const d = Math.hypot(p.x - x, p.y - y);
    if (b.newyear && d < 24 && !p.dead) p.buff.power = Math.max(p.buff.power || 0, w.t + 180); if (b.dreamy && d < 24 && !p.dead) { p.ward = Math.max(p.ward || 0, 40); p.wardT = w.t + 240; }
    if (b.garden) { let n = 0; for (let k = 0; k < 60 && n < 2; k++) { const a = x - 8 + (w.r() * 17 | 0), v = y - 3 + (w.r() * 8 | 0); if (inside(w, a, v) && SOIL(R.B[at(w, a, v)]) && [0, BI.tall_grass].includes(at(w, a, v - 1)) && !w.parts[(v - 1) * w.W + a]) { set(w, a, v - 1, ['sakura_grass', 'herb', 'berry'][w.r() * 3 | 0]); n++; } } } });
};
/* マグマフォージ：インゴットが、ときどき1つ多い */
const craft0 = R.craft; R.craft = (w, i, n) => { const r = R.D.recipes[i], m = craft0(w, i, n); if (m && r.at === 'furnace' && r.out.endsWith('_bar')) { const p = w.p; let f = 0; for (let y = Math.floor(p.y) - 7; y <= p.y + 6 && !f; y++) for (let x = Math.floor(p.x) - 6; x <= p.x + 6; x++) if (R.B[at(w, x, y)].forge) f = 1; if (f) { let k = 0; for (let q = 0; q < m; q++) if (w.r() < .3) k++; if (k) { give(w, r.out, k); ev(w, 'forged', { x: p.x + p.face, y: p.y - 1 }); } } } return m; };
root.CRAFT13 = { NEW: Object.keys(NEW), cloud };
})(window);
