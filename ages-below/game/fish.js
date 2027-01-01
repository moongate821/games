/* 3段目5回目：つりの引き合いと、魚・料理・道具の働き。表は tools/品8_つりと料理の回.txt。arms5.js の後に読む */
(function (root) {
'use strict';
const R = root.RULES, { DT, at, has, take, give, clamp, wet, shot, live, later, inside } = R, IT = R.IT, X = R.X, S = R.SPELL, FO = R.FO, old = Object.assign({}, X);
const ev = (w, n, o) => w.ev.push([n, o]), mid = f => f.y - f.h / 2, near = (w, x, y, r) => live(w).filter(f => Math.hypot(f.x - x, mid(f) - y) < r + Math.max(f.w, f.h) / 2.6), side = (w, f, d) => { if (!f.dead) R.hitFoe(w, f, d, w.p.x, 'trap'); }, buff = (w, k) => w.p.buff[k] > w.t, stun = (w, f, s) => { if (!f.boss) f.stop = Math.max(f.stop || 0, w.t + s); };
/* ---- 何がかかるか ---- */
const list = () => R.FISHES || (R.FISHES = R.D.items.filter(i => i.fish)), first = { river_fish: 'now,swamp,coast,town', sand_eel: 'desert', ice_fish: 'snow,ice', mist_fish: 'mist', stone_fish: 'beast', moon_fish: 'coast', abyss_fish: 'sea' }, SIZE = { river_fish: [12, 38], sand_eel: [25, 70], ice_fish: [14, 40], mist_fish: [12, 34], stone_fish: [30, 90], moon_fish: [25, 70], abyss_fish: [18, 60] };
const info = i => ({ at: String(i.at || first[i.id] || '').split(','), when: i.when || (i.id === 'moon_fish' ? 'night' : ''), str: i.str || 0, lo: i.lo || SIZE[i.id][0], hi: i.hi || SIZE[i.id][1], w: i.w || 9, pw: i.pw || (i.id === 'abyss_fish' ? 2 : 1) });
const lureOf = w => { const id = w.p.hot.find(h => h && has(w, h) && IT[h].lure); return id ? { id, k: IT[id].lure } : null; };
function pickFish(w, x, y, pw, rod, lure) {
  const pl = R.kin(R.place(w, x, y)), ph = R.phase(w), big = buff(w, 'bigcatch'), l = [];
  for (const i of list()) {
    const q = info(i); if (!q.at.includes('any') && !q.at.includes(pl) || q.pw > pw) continue; if (q.when === 'night' && ph !== 'night' && lure !== 'glow' || q.when === 'day' && ph === 'night' || (q.when === 'redmoon' || q.when === 'aurora') && w.event !== q.when) continue;
    let k = q.w; if (big && q.str) k *= 1 + q.str * .6; if (rod && rod.lord && q.str === 3) k *= rod.lord; if (lure === 'meat') k *= q.str > 1 ? 1 : 0; if (lure === 'glow' && q.when === 'night') k *= 2; l.push([i, k]);
  }
  if (!l.some(q => q[1])) l.forEach(q => { q[1] = 1; }); let s = w.r() * l.reduce((a, q) => a + q[1], 0); for (const q of l) if ((s -= q[1]) <= 0) return q[0]; return l.length ? l[l.length - 1][0] : null;
}
const other0 = R.catchOf; /* かご・置きあみ：力の弱い魚だけ（定置あみは2まで） */
R.catchOf = (w, x, y, pw, max) => { const v = w.r(); if (v < .12) return other0(w, x, y, pw); for (let k = 0; k < 12; k++) { const i = pickFish(w, x, y, pw); if (i && (i.str || 0) <= (max || 0)) return i.id; } return other0(w, x, y, pw); };
function land(w, i, f) {
  const p = w.p, q = info(i), st = w.stat, cm = f.cm || sizeOf(w, q, f), n = (i.num || 1) + (f.lure === 'dough' && !q.str ? 1 : 0); give(w, i.id, n); st.fish++; st.kinds = st.kinds || {}; st.kinds[i.id] = 1; st.big = st.big || {}; const was = st.big[i.id] || 0, rec = cm > was; if (rec) st.big[i.id] = cm;
  if (rec && was && p.fx.c_tally) give(w, 'shard', 3); if (q.str > 1 && p.fx.c_flag) p.buff.luck = Math.max(p.buff.luck || 0, w.t + 240); ev(w, 'catch', { x: f.x, y: f.y, id: i.id, cm, rec, n }); p.cd = w.t + .5;
}
const sizeOf = (w, q, f) => Math.round((q.lo + (q.hi - q.lo) * Math.min(1, Math.pow(w.r(), f.lure === 'star' ? .8 : 1.7) * (w.p.fx.h_angler ? 1.25 : 1))) * 10) / 10;
/* ---- 引き合い：押している間は巻く、はなすと糸をゆるめる。ten=糸の張り 0〜1、far=魚までの残り 0〜 ---- */
const lineOf = (w, rod) => (rod.line || 1) * (buff(w, 'grip') ? 1.5 : 1) * (w.diff < 1 ? 1.4 : 1);
function tug(w, f, rod) {
  const p = w.p, g = f.fight, on = p.used, s = g.str; if (w.t > g.turn) { g.pull = !g.pull; g.turn = w.t + (g.pull ? .7 + s * .25 + w.r() * .5 : .9 + w.r() * .9); if (g.pull) ev(w, 'tug', { x: f.x, y: f.y, s }); }
  if (on) { g.far -= (.46 / (1 + s * .42)) * (g.pull ? .3 : 1) * DT; g.ten += (g.pull ? .5 + s * .24 : .1) / lineOf(w, rod) * DT; } else { g.ten -= .95 * DT; g.far += (g.pull ? .09 + s * .035 : .03) * DT; } g.ten = Math.max(0, g.ten); f.x += Math.sin(w.t * (g.pull ? 9 : 3)) * (g.pull ? .02 : .006); if (on) { p.lock = 1; if (w.t > (g.tick || 0)) { g.tick = w.t + .15; ev(w, 'reel', { x: p.x, y: p.y - 1, k: g.ten }); } }
  if (g.ten >= 1) { ev(w, 'linecut', { x: f.x, y: f.y, id: g.i.id }); if (f.lure === 'star' && has(w, 'lure_star')) take(w, 'lure_star', 1); p.fish = null; p.cd = w.t + .6; return; } if (g.far > 1.35) { ev(w, 'fishaway', { x: f.x, y: f.y, id: g.i.id }); p.fish = null; return; } if (g.far <= 0) { land(w, g.i, f); p.fish = null; }
}
R.fishing = (w, click, k) => {
  const p = w.p, f = p.fish; if (k !== 'rod' || Math.abs(p.x - f.px) > 3 || !wet(w, f.x, f.y + .5)) { p.fish = null; return; } const rod = IT[p.hot[p.sel]] || {};
  if (!f.set) { f.set = 1; const l = lureOf(w); if (l) { f.lure = l.k; f.eat = l.k !== 'star' ? l.id : 0; f.at = w.t + (f.at - w.t) * .5; } } if (f.fight) return tug(w, f, rod);
  if (!f.bite && w.t > f.at) { f.bite = w.t; if (f.eat) { if (has(w, f.eat)) take(w, f.eat, 1); else if (f.lure) f.lure = null; f.eat = 0; } /* えさは食いついた時にへる。途中でやめてもなくならない */ ev(w, 'bite', { x: f.x, y: f.y }); } if (f.bite && w.t - f.bite > 1.1) { f.bite = 0; f.at = w.t + 2 + w.r() * 3; }
  if (click || rod.autohook && f.bite && w.t - f.bite > .25) {
    if (f.bite) { const v = w.r(), l = p.fx.luck ? 2 : 1, i = v < .13 * l ? null : pickFish(w, f.x, f.y, f.pw, rod, f.lure); if (!i) { const id = other0(w, f.x, f.y, f.pw); if (IT[id].fish) land(w, IT[id], f); else { give(w, id, 1); ev(w, 'catch', { x: f.x, y: f.y, id }); p.cd = w.t + .5; } } else { const q = info(i); f.cm = sizeOf(w, q, f); if (q.str) { f.fight = { i, str: q.str, far: 1, ten: .25, pull: 1, turn: w.t + .7 }; f.bite = 0; p.lock = 1; ev(w, 'hooked', { x: f.x, y: f.y, id: i.id, s: q.str }); return; } land(w, i, f); } } p.lock = 1; p.fish = null;
  }
};
/* ---- 着ける物・食べ物・武器の働き ---- */
const roll = (w, p) => w.r() < p;
Object.assign(X, {
  power(w, f, by, o, x) { let k = old.power(w, f, by, o, x); if (by === 'dot' || by === 'k') return k; const F = w.p.fx; if (F.rush && by === 'melee' && Math.abs(w.p.vx) > 4) k *= 1.4; if (F.moonrage && R.phase(w) === 'night') k *= 1.3; if (F.a_shark && f.hp < f.max * .5) k *= 1.3; return k; },
  hit(w, f, d, by, o) {
    old.hit(w, f, d, by, o); if (['dot', 'k', 'trap', 'zap'].includes(by) || f.dead) return; const F = w.p.fx, melee = by === 'melee' || by === 'hammer';
    if (o.flop) { stun(w, f, .9); if (!f.boss) f.vy = Math.min(f.vy, -9); ev(w, 'splash', { x: f.x, y: mid(f), soft: 1 }); } if (o.suck) { stun(w, f, .8); f.vx = 0; } if (o.bones) for (let k = 0; k < o.bones; k++) shot(w, 'arrow_light', f.x, mid(f) - f.h * .3, -Math.PI / 2 + (k - 1) * 1.1, 13, d * .35, { life: .7, g: 20, by: 'trap', hit: [f.n] });
    if (F.coldhand && melee) f.chill = w.t + 3; if (F.eight && melee && !w.twice && roll(w, .35)) later(w, .14, () => { w.twice = 1; if (!f.dead) { ev(w, 'echo', { x: f.x, y: mid(f), a: 0 }); side(w, f, d * .7); } w.twice = 0; });
  },
  wear(w, f) { old.wear(w, f); if (f.grip) f.a_steady = 1; },
  cost(w, it) { return old.cost(w, it) * (w.p.fx.saver ? .7 : 1); },
  guard(w, d, fromX, o) {
    const p = w.p, F = p.fx; if (!o.dot && F.slip && roll(w, .25)) { ev(w, 'fake', { x: p.x, y: p.y - 1 }); p.safe = Math.max(p.safe, w.t + .4); return 0; } if (!o.dot && F.veil && w.t > (p.veilT || 0)) { p.veilT = w.t + 30; p.safe = Math.max(p.safe, w.t + .8); ev(w, 'shell', { x: p.x, y: p.y - 1 }); return 0; }
    let r = old.guard(w, d, fromX, o); if (!r) return r; if (F.c_scales && p.wet) r *= .5; if (o.dot) return r; if (F.plated && p.still > .3) r *= .5; if (F.s_plate && fromX != null && Math.sign(fromX - p.x) === -p.face) r *= .6; return r;
  },
  hurt(w) { old.hurt(w); const p = w.p; if (p.fx.inkguard) { ev(w, 'ink', { x: p.x, y: p.y - 1 }); for (const f of near(w, p.x, p.y - 1, 5)) stun(w, f, 1.6); } },
  speed(w, f, on) { return old.speed(w, f, on) * (f.l_wader && w.p.wet && !f.swim ? 1.66 : 1); },
  after(w, it, a, n) { old.after(w, it, a, n); const p = w.p; if (it.icetail) shot(w, 'ice', p.x + Math.cos(a) * it.reach * .7, p.y - 1.1 + Math.sin(a) * it.reach * .7, a, 21, it.dmg * .5, { life: .45, chill: 2, pierce: 2, by: 'trap' }); },
  bow(w, it, id, am, c, v, d, o) { if (it.bones) o.bones = it.bones; return old.bow(w, it, id, am, c, v, d, o); },
  step(w, i) { old.step(w, i); const p = w.p; if (p.buff.feastday > w.t && !p.feasted) { p.feasted = 1; for (const k in p.buff) if (k !== 'feastday' && p.buff[k] > w.t) p.buff[k] += 300; ev(w, 'music', { x: p.x, y: p.y - 1 }); } if (!(p.buff.feastday > w.t)) p.feasted = 0; },
  zoneStep(w, z) { if (z.k === 'squidink') { if (w.t > (z.at || 0)) { z.at = w.t + .5; for (const f of live(w)) if (Math.hypot(f.x - z.x, mid(f) - z.y) < z.r + f.w / 2) { f.inkT = w.t + 1; f.chill = w.t + 1; stun(w, f, .3); R.hitFoe(w, f, z.d, z.x, 'spell'); } } return true; } return old.zoneStep(w, z); }
});
S.squidjet = (w, c) => { const p = w.p; w.zones.push({ k: 'squidink', x: p.x, y: p.y - 1, r: 3, t: w.t + 5, d: c.d * .4 }); p.vx = -Math.cos(c.a) * 19; p.vy = -Math.sin(c.a) * 15 - 3; p.fall = 0; p.dashT = w.t + .35; p.safe = Math.max(p.safe, w.t + .45); ev(w, 'ink', { x: p.x, y: p.y - 1 }); };
/* ---- 朝：くんせい小屋・定置あみ ---- */
const phase0 = R.onPhase; R.onPhase = (w, now) => {
  phase0(w, now); if (now !== 'day') return;
  for (const i in w.chests) { const b = R.B[w.fg[i]], c = w.chests[i], x = i % w.W, y = i / w.W | 0; if (b.grow === 'smoke') { let n = 0; for (const f of list()) while (c[f.id] && n < 6) { if (!--c[f.id]) delete c[f.id]; n++; } if (n) c.smoked_fish = (c.smoked_fish || 0) + n; }
    if (b.grow === 'seine') { let q = null; for (let a = -2; a <= 2 && !q; a++) for (let v = -1; v < 3; v++) if (inside(w, x + a, y + v) && R.B[at(w, x + a, y + v)].kind === 'liquid') { q = [x + a, y + v]; break; } if (q) for (let k = 0; k < 4; k++) { const id = R.catchOf(w, q[0] + .5, q[1], 2, 2); c[id] = (c[id] || 0) + 1; } } }
};
const touch0 = R.touch2; R.touch2 = (w, x, y, b, i) => { if (b.id !== 'fish_print') return touch0(w, x, y, b, i); const g = w.stat.big || {}, id = Object.keys(g).sort((a, c) => g[c] - g[a])[0]; ev(w, 'print', { x: x + 1, y: y + .5, id, cm: id ? g[id] : 0, n: Object.keys(g).length, all: list().length }); return true; };
/* 図鑑・道案内のための言葉 */
const PL = { now: '草原', swamp: '沼', desert: '砂漠', snow: '雪山', coast: '海辺', town: '埋もれた町', mist: '霧の王国', ice: '氷の時代', beast: '巨獣の森', sea: '海だった層', any: 'どこの水でも' }, WH = { day: '昼', night: '夜', redmoon: '赤い月の夜', aurora: '光のとばりの夜' };
R.fishInfo = id => { const q = info(IT[id]); return Object.assign(q, { where: q.at.map(a => PL[a]).join('・') + (q.when ? '、' + WH[q.when] : '') + (q.pw > 1 ? '（力2のつりざお）' : ''), pull: ['すぐ上がる', '少し引く', '強く引く', 'とても強く引く'][q.str] }); };
Object.assign(R, { lureOf, pickFish, fishList: list });
})(window);
