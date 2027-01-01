/* 水・仕掛け・出来事・くらし。RULES.works(w) が毎コマ、touch が「さわった」時、onPhase が昼夜の変わり目 */
(function (root) {
'use strict';
const R = root.RULES, { DT, at, solid, inside, set, drop, give, take, has, clamp, wet, phase, groundY, root0 } = R, IT = R.IT, BI = R.BI, K = () => root.KODAMA, SIDE = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const ev = (w, n, o) => w.ev.push([n, o]), cell = (w, i) => R.B[w.fg[i]];
/* ---- 水：1ますずつ満ちた水。下へ、無ければ低い所のある横へ。数は変わらない ---- */
function put(w, i, id) { const x = i % w.W, y = i / w.W | 0, o = w.dirty, a = w.roadAt; set(w, x, y, id); w.dirty = o; w.roadAt = a; }
const open = q => !q.i || q.id === 'tall_grass' || q.id === 'torch' || q.id === 'candle';
function water(w) {
  if (!w.flow.size || w.t < (w.flowAt || 0)) return; w.flowAt = w.t + .05; const W = w.W, l = [...w.flow]; if (l.length > 380) l.length = 380; for (const i of l) { w.flow.delete(i); if (cell(w, i).kind !== 'liquid' || i + W >= w.fg.length) continue; if (open(cell(w, i + W))) { put(w, i, 0); put(w, i + W, 'water'); continue; }
    const s = w.r() < .5 ? 1 : -1; for (const d of [s, -s]) { let k = 1, ok = 0; while (k < 9 && open(cell(w, i + d * k))) { if (open(cell(w, i + d * k + W))) { ok = k; break; } k++; } if (ok) { put(w, i, 0); put(w, i + d, 'water'); break; } } }
}
/* ---- 近くにある物を調べる（半秒ごと） ---- */
function scan(w) {
  const p = w.p, X = Math.floor(p.x), Y = Math.floor(p.y), n = { dev: [], doll: [], lamp: 0 }, W = w.W; for (let y = Math.max(0, Y - 30); y < Math.min(w.H, Y + 30); y++) for (let x = Math.max(0, X - 46); x < Math.min(W, X + 46); x++) { const b = R.B[w.fg[y * W + x]]; if (!b.i || b.id === 'part') continue; const d = Math.hypot(x + .5 - p.x, y - p.y);
    if (b.sig || b.act || b.dev || b.burn || b.drink || b.lift || b.alarm || b.warp || b.live) n.dev.push([x, y, b]); if (b.decoy) n.doll.push([x, y]); if (b.warm && d < 7) n.warm = 1; if (b.mana_near && d < 8) n.mana = 1; if (b.ward && d < 42) n.ward = 1; if (b.calm && d < 26) n.calm = 1; if (b.id === 'bookcase' && d < 14) n.book = 1; if (b.id === 'rune_desk' && d < 14) n.desk = 1; if (b.id === 'wind_chime' && d < 24) n.chime = 1; }
  n.bookcase = n.book && n.desk; w.near = n; if (!p.dead) for (let y = Y - 14; y <= Y + 14; y += 7) for (let x = X - 21; x <= X + 21; x += 7) if (inside(w, x, y)) w.seenAt[(y / 20 | 0) * 320 + (x / 20 | 0)] = 1;
}
/* ---- 合図：つながった銅線を伝わり、となりの仕掛けを動かす ---- */
function signal(w, x, y, hold, skip) { const st = [[x, y]], seen = new Set([y * w.W + x, skip]), done = new Set(); let n = 0; while (st.length && n++ < 500) { const [a, b] = st.pop(); for (const [dx, dy] of SIDE) { const X = a + dx, Y = b + dy, i = Y * w.W + X; if (!inside(w, X, Y) || seen.has(i)) continue; const q = cell(w, i); if (q.wire && w.dir[i] !== 2) { seen.add(i); st.push([X, Y]); } else if (q.act || q.id === 'gate_open') { if (!done.has(i)) { done.add(i); act(w, X, Y, q, i, hold); } } } } if (!hold) ev(w, 'signal', { x: x + .5, y: y + .5, n: done.size }); return done.size; }
function act(w, x, y, q, i, hold) {
  if (R.act2 && R.act2(w, x, y, q, i, hold)) return;
  if (q.act === 'fan') { w.fans[i] = w.t + (hold ? .6 : 4); return; } if (hold) return; const s = w.dir[i] ? -1 : 1;
  if (q.act === 'gate') set(w, x, y, 'gate_open', true); else if (q.id === 'gate_open') { if (![w.p, ...w.foes].some(e => Math.abs(e.x - x - .5) < .5 + e.w / 2 && e.y > y && e.y - e.h < y + 1)) set(w, x, y, 'gate', true); }
  else if (q.act === 'dart') { R.shot(w, 'arrow', x + .5 + s * .8, y + .5, s > 0 ? 0 : Math.PI, 24, 26, { life: 1.6, g: 4, by: 'trap' }); ev(w, 'bow', { x, y }); }
  else if (q.act === 'flame') { for (let k = 0; k < 4; k++) R.later(w, k * .08, () => R.shot(w, 'ember', x + .5 + s * .8, y + .5, (s > 0 ? 0 : Math.PI) + (w.r() - .5) * .3, 9, 12, { life: .5, burn: 4, pierce: 5, by: 'trap' })); ev(w, 'cast_fire', { x: x + .5, y: y + .5 }); }
  else if (q.act === 'pump') { let Y = y + 1; while (Y < y + 14 && !(R.B[at(w, x, Y)].kind === 'liquid') && !solid(w, x, Y)) Y++; if (R.B[at(w, x, Y)].kind === 'liquid' && open(R.B[at(w, x, y - 1)])) { set(w, x, Y, 0); set(w, x, y - 1, 'water'); ev(w, 'splash', { x: x + .5, y: y - .5, soft: 1 }); } }
  else if (q.act === 'drill') { let Y = y + 1; while (Y < y + 40 && open(R.B[at(w, x, Y)])) Y++; const b = R.B[at(w, x, Y)]; if (Y < y + 40 && b.tier <= 3 && !w.own[Y * w.W + x] && b.kind !== 'liquid' && !b.stele && b.kind !== 'chest') { const n = w.drops.length; R.breakCell(w, x, Y); const l = w.drops.splice(n), c = SIDE.map(d => (y + d[1]) * w.W + x + d[0]).find(j => w.chests[j]); for (const d of l) { if (c != null) w.chests[c][d.id] = (w.chests[c][d.id] || 0) + d.n; else drop(w, x + .5, y - .5, d.id, d.n); } } }
}
function devices(w) {
  const p = w.p, D = w.near.dev || [], tick = Math.floor(w.t / .25) !== Math.floor((w.t - DT) / .25);
  for (const [x, y, b] of D) { const i = y * w.W + x; if (w.fg[i] !== b.i) continue;
    if (b.act === 'fan' && w.fans[i] > w.t) { for (const e of [p, ...w.foes, ...w.drops]) { const H = y - (e.y || 0); if (Math.abs(e.x - x - .5) < .95 && H > -.3 && H < 9) { e.vy = Math.max(-11, e.vy - 95 * DT); if (e === p) { p.fall = 0; p.boost = w.t + .1; } } } if (tick) ev(w, 'jet', { x: x + .5, y: y - .3, soft: 1 }); }
    if (!tick) continue;
    if (b.sig === 'plate') { const on = [p, w.k.down ? p : w.k, ...w.foes, ...w.crit].some(e => Math.abs(e.x - x - .5) < .7 && Math.abs(e.y - y - 1) < .6); if (on && !w.stock[i]) { w.stock[i] = 1; signal(w, x, y); } else if (!on) delete w.stock[i]; else signal(w, x, y, 1); }
    if (b.sig === 'timer' && Math.floor(w.t / 3) !== Math.floor((w.t - .25) / 3)) signal(w, x, y); if (b.sig === 'lever' && w.stock[i]) signal(w, x, y, 1);
    if (b.burn) for (const f of R.live(w)) if (Math.abs(f.x - x - .5) < f.w / 2 + .6 && f.y > y - .2 && f.y - f.h < y + 1) f.burn = w.t + 3;
    if (b.drink && w.t > (w.fans['s' + i] || 0)) { w.fans['s' + i] = w.t + 1; let n = 0; for (let Y = y - 5; Y <= y + 5; Y++) for (let X = x - 5; X <= x + 5; X++) if (n < 14 && inside(w, X, Y) && R.B[at(w, X, Y)].kind === 'liquid') { set(w, X, Y, 0); n++; } }
    if (b.alarm && w.t > (w.fans['a' + i] || 0)) { const f = R.live(w).find(e => !e.sleep && !e.mild && Math.hypot(e.x - x, e.y - y) < 20); if (f) { w.fans['a' + i] = w.t + 7; ev(w, 'alarm', { x: x + .5, y: y + .5, side: f.x > x ? 1 : -1 }); } }
    if (b.live && !w.own[i]) { /* 生きた壁：ゆっくり開いたり閉じたり */ const k = Math.floor(w.t / 5 + x * .13 + y * .07); if (k % 2 && w.temp['l' + i] == null) { /* 見た目だけ息をする。となりを通ると、すき間があく */ if (Math.hypot(p.x - x - .5, p.y - 1 - y) < 2.1) { set(w, x, y, 0); w.temp['l' + i] = w.t + 5; ev(w, 'wall_breath', { x: x + .5, y: y + .5 }); } } }
    if (b.lift && Math.abs(p.x - x - .5) < .75 && Math.abs(p.y - y - 1) < .7 && !p.dead) p.onLift = [x, y, w.t];
    if (b.warp && !p.dead && w.gates.length > 1) { const on = Math.abs(p.x - x - .5) < .6 && Math.abs(p.y - y - 1) < .7; if (on && !p.warped) { const g = w.gates, k = g[(g.indexOf(i) + 1) % g.length]; if (k !== i && cell(w, k).warp) { ev(w, 'warp', { x: p.x, y: p.y - 1 }); p.x = k % w.W + .5; p.y = (k / w.W | 0) + 1; p.vx = p.vy = 0; p.warped = k; ev(w, 'warp', { x: p.x, y: p.y - 1 }); break; } } } }
  if (p.warped != null && Math.hypot(p.x - p.warped % w.W - .5, p.y - (p.warped / w.W | 0) - 1) > 1.2) p.warped = null;
}
function lift(w, i) { const p = w.p, l = p.onLift; if (!l || w.t - l[2] > .4 || Math.abs(i.my) < .5 || w.t < (p.liftT || 0)) return; const [x, y] = l, s = i.my < 0 ? -1 : 1, Y = y + s; if (R.B[at(w, x, y)].lift && Math.abs(p.x - x - .5) < .8 && open(R.B[at(w, x, Y)]) && (s > 0 || !solid(w, x, Y - 2) && !solid(w, x, Y - 1))) { p.liftT = w.t + .06; set(w, x, y, 0); set(w, x, Y, 'lift', true); p.y = Y + 1; p.x = x + .5; p.vy = 0; p.fall = 0; p.onLift = [x, Y, w.t]; ev(w, 'lift', { x: x + .5, y: Y }); } }
/* ---- さわる。何かしたら true ---- */
/* 碑は、絵（横2ます・高さ2ます半）のどこを押しても調べられる。かたい物や壁を置く時・敵が近い時は、足もとの1ますだけ */
function steleAt(w, cx, cy, ax, ay) {
  const p = w.p, h = R.B[at(w, cx, cy)], it = R.IT[p.hot[p.sel]]; if (h.i && h.id !== 'tall_grass' && h.kind !== 'liquid' || it && (it.wall || it.place && R.B[BI[it.place]].solid)) return null;
  for (let y = cy; y < cy + 3; y++) for (let x = cx - 1; x < cx + 2; x++) { const b = R.B[at(w, x, y)]; if (b.stele && Math.abs(ax - x - .5) < 1.05 && ay > y - 1.5) return w.foes.some(f => !f.dead && !f.sleep && !f.mild && Math.hypot(f.x - p.x, f.y - p.y) < 6) ? null : [x, y, b.stele]; } return null;
}
function touch(w, cx, cy, ax, ay, kind) {
  const p = w.p; for (const c of w.res) if (Math.abs(ax - c.x) < .8 && ay < c.y + .2 && ay > c.y - 2.1) { if (c.id === 'healer') { if (p.hp < p.max) { p.hp = p.max; p.poison = 0; ev(w, 'heal', { x: p.x, y: p.y - 1 }); } } ev(w, 'talk', { x: c.x, y: c.y - 1, id: c.id }); return true; }
  const dig = ['pick', 'axe', 'mat', 'hand'].includes(kind) && R.B[at(w, cx, cy)].solid || kind === 'block' || kind === 'wall';   /* 生き物と重なった所でも、掘る・置くを先にする */
  if (kind !== 'net' && !dig) for (const c of w.crit) { const q = R.CR[c.id]; if (Math.abs(ax - c.x) < c.w / 2 + .2 && ay < c.y + .2 && ay > c.y - c.h - .2) { if (q.wool) { if (w.t < c.wool) { ev(w, 'cant', { x: c.x, y: c.y - 1, why: 'wool' }); return true; } c.wool = w.t + 600; drop(w, c.x, c.y - 1, q.wool, 2); ev(w, 'shear', { x: c.x, y: c.y - .5 }); return true; } if (R.critTouch && R.critTouch(w, c, q)) return true; if (q.nose) { if (w.t < c.wool) { ev(w, 'cant', { x: c.x, y: c.y - 1, why: 'nose' }); return true; } c.wool = w.t + 60; w.scan = Math.max(w.scan || 0, w.t + 6); ev(w, 'scan', { x: c.x, y: c.y - .5 }); return true; } if (q.ride || c.id === 'longneck') { p.ride = p.ride ? null : { c, t: w.t + 90 }; ev(w, 'ride', { x: c.x, y: c.y - 1, on: !!p.ride }); return true; } } }
  if (p.ride && kind === 'hand') { p.ride = null; return true; }
  { const s = steleAt(w, cx, cy, ax, ay); if (s) { ev(w, 'stele', { x: s[0] + .5, y: s[1] + .5, era: s[2] }); return true; } }
  const [x, y] = at(w, cx, cy) === BI.part ? root0(w, cx, cy) : [cx, cy], b = R.B[at(w, x, y)], i = y * w.W + x, X = x + .5, Y = y + .5; if (!b.i) return false; const pick = kind === 'pick';
  if (b.stele) { ev(w, 'stele', { x: X, y: Y, era: b.stele }); return true; } if (b.kind === 'chest' && !pick) { ev(w, 'open_chest', { x: X, y: Y, k: i }); return true; }
  if (kind === 'wrench' && (b.act || b.belt || b.wire)) { if (b.wire && !b.solid) { w.dir[i] = w.dir[i] === 2 ? 0 : 2; } else w.dir[i] = w.dir[i] ? 0 : 1; w.touched.push(x, y); ev(w, 'wrench', { x: X, y: Y, v: w.dir[i] }); return true; }
  if (pick && b.kind !== 'door') return false;
  if (b.sig === 'lever') { w.stock[i] = w.stock[i] ? 0 : 1; w.touched.push(x, y); signal(w, x, y); return true; } if (b.id === 'beehive') { if (w.stock[i]) { give(w, 'honey', w.stock[i]); w.stock[i] = 0; } else ev(w, 'cant', { x: X, y, why: 'honey' }); return true; }
  if (b.bed) { w.spawn = { x: x + (b.w || 1) / 2, y: y + 1, bed: 1 }; w.homeAt = 0; const ok = !w.foes.some(f => !f.sleep && !f.mild && Math.hypot(f.x - p.x, f.y - p.y) < 16); if (b.id === 'grand_bed' && phase(w) === 'night' && ok) { const T = R.D.time; w.clock = T.day + T.dusk + T.night - .1; p.hp = p.max; ev(w, 'sleep_bed', { x: X, y }); } else ev(w, 'bed', { x: X, y }); return true; }
  if (R.touch2 && R.touch2(w, x, y, b, i)) return true;
  switch (b.use) {
    case 'bath': p.poison = p.chill = p.burn = 0; p.buff.regen = w.t + 60; ev(w, 'splash', { x: X, y, soft: 1 }); return true;
    case 'music': w.k.hp = w.k.max; p.buff.mate = w.t + 180; ev(w, 'music', { x: X, y }); return true;
    case 'map': ev(w, 'open_map', { x: X, y }); return true; case 'sky': ev(w, 'forecast_event', { x: X, y, next: w.next }); return true;
    case 'rack': { const v = k => { const q = IT[k]; return q ? (R.MELEE.includes(q.kind) || ['bow', 'staff', 'toss'].includes(q.kind) ? 1000 + (q.dmg || 0) / (q.cd || 400) * 400 : q.kind === 'pick' ? 5000 + q.tier * 10 + q.speed : 0) : -1; }, h = Object.keys(p.inv).filter(k => v(k) > 0).sort((a, c) => v(c) - v(a)), pk = h.find(k => IT[k].kind === 'pick'), o = p.hot.filter(k => k && v(k) <= 0), n = [pk].concat(h.filter(k => k !== pk && IT[k].kind !== 'pick').slice(0, 5), o).filter(Boolean).slice(0, 10); while (n.length < 10) n.push(null); p.hot = n; ev(w, 'equip', { x: X, y }); return true; }
    case 'tea': if (phase(w) !== 'night' || p.teaDay === w.day) { ev(w, 'cant', { x: X, y, why: 'tea' }); return true; } p.teaDay = w.day; p.mana = p.mmax; p.hp = Math.min(p.max, p.hp + 40); p.buff.mregen = w.t + 90; ev(w, 'eat', { x: X, y }); return true;
    case 'fill': if (has(w, 'bucket')) { p.pail = 12; ev(w, 'splash', { x: X, y, soft: 1 }); } else ev(w, 'cant', { x: X, y, why: 'nobucket' }); return true;
    case 'sign': { const k = w.marks.findIndex(m => m[0] === x && m[1] === y); if (k < 0) w.marks.push([x, y]); else w.marks.splice(k, 1); ev(w, 'mark', { x: X, y, on: k < 0 }); return true; } }
  if (b.kind === 'door') { const t = R.B[at(w, x, y - 1)].kind === 'door'; void t; return false; } return false;
}
/* ---- くらしの点：寝床の近くにある、ちがう種類の家具 ---- */
function home(w) { const s = w.spawn, seen = {}; let n = 0; if (s.bed) for (let y = Math.floor(s.y - 16); y < s.y + 12; y++) for (let x = Math.floor(s.x - 24); x < s.x + 24; x++) { const b = R.B[at(w, x, y)]; if (b.home && !seen[b.id]) { seen[b.id] = 1; n += b.home; } if (b.gild && !seen.gild) { seen.gild = 1; n += 3; } } w.homeScore = n; return n; }
/* ---- 出来事 ---- */
const EVENTS = ['starfall', 'fog', 'storm', 'market', 'windy', 'redmoon', 'shoal', 'glimmer', 'aurora'], WHEN = { starfall: 'night', fog: 'dusk', storm: 'night', market: 'night', windy: 'day', redmoon: 'night', shoal: 'day', glimmer: 'day', aurora: 'night' };
function plan(w) { const l = EVENTS.filter(e => (e !== 'storm' || Object.values(w.awake).some(v => v)) && (e !== 'market' || w.spawn.bed) && (e !== 'redmoon' || w.day > 3)); const last = w.next && w.next.k; const o = l.filter(e => e !== last); w.next = { k: o[w.r() * o.length | 0] || 'starfall', day: w.day + 1 + (w.r() * 2 | 0) }; }
function onPhase(w, now) {
  if (now === 'dusk' && WHEN[w.event] === 'day') { ev(w, 'event_end', { x: w.p.x, y: w.p.y, k: w.event }); w.event = ''; }
  if (now === 'day') { if (w.event) { ev(w, 'event_end', { x: w.p.x, y: w.p.y, k: w.event }); w.event = ''; } grow(w); home(w); R.arrive(w); if (!w.next || w.next.day < w.day) plan(w); }
  const n = w.next; if (n && n.day === w.day && WHEN[n.k] === now && !w.event) begin(w, n.k); if (now === 'night') for (const [x, y, b] of w.near.dev || []) if (b.sig === 'night') signal(w, x, y);
}
function begin(w, k) { w.event = k; w.evAt = w.t; w.wave = 0; ev(w, 'event', { x: w.p.x, y: w.p.y - 2, k }); if (k === 'market' && !w.res.some(c => c.id === 'trader') && w.spawn.bed) { const s = R.safeSpot(w); w.res.push({ id: 'trader', x: s[0] + 1.2, y: s[1], vx: 0, vy: 0, face: -1 }); } }
function events(w) {
  const p = w.p; if (!w.event || p.dead) return; if (R.EVENT2 && R.EVENT2[w.event]) R.EVENT2[w.event].step(w);
  if (w.event === 'starfall' && w.t > (w.starAt || 0)) { w.starAt = w.t + 5 + w.r() * 6; const x = clamp(p.x + (w.r() - .5) * 46, 5, w.W - 6), y = w.top[x | 0]; if (p.y < y + 20) { R.shot(w, 'meteor', x - 5, y - 26, 1.38, 22, 30, { life: 3, blast: 2, high: y - 6, star: 1, by: 'spell' }); ev(w, 'meteor', { x, y: y - 12 }); } }
  if (w.event === 'storm' && w.wave < 3 && w.t > w.evAt + 8 + w.wave * 28 && !w.foes.some(f => f.boss)) { const l = R.ERAS.filter(e => w.awake[e]), e = l[w.wave % l.length]; w.wave++; ev(w, 'wave', { x: p.x, y: p.y - 2, era: e, n: w.wave }); const top = w.top[clamp(p.x | 0, 0, w.W - 1)], out = p.y < top + 10; for (let k = 0; k < 3 + w.wave; k++) { const s = k % 2 ? 1 : -1, x = clamp(Math.floor(p.x + s * (13 + k * 2)), 3, w.W - 4), y = out ? groundY(w, x, w.top[x] - 6) : groundY(w, x, p.y - 3), n = R.ERA_FOES[e].filter(q => !R.NEEDW.includes(R.FO[q].ai)); if (!solid(w, x, y - 1) && Math.abs(y - p.y) < 22) R.spawn(w, n[k % n.length], x + .5, y - .1, { risen: e, era: 'night', loot: k === 0 ? ['shard', 3] : 0 }); } }
}
/* 朝ごとに、そだつ・たまる */
/* 人が置いたますだけを見る。4ますずつ見て、空の所を速く飛ばす（世界が広いので、全部を1つずつ見ると朝に画面が止まる） */
R.owned = (w, f) => { const o = w.own, v = new Uint32Array(o.buffer, o.byteOffset, o.length >> 2); for (let k = 0; k < v.length; k++) if (v[k]) for (let i = k * 4; i < k * 4 + 4; i++) if (o[i]) f(i); };
function grow(w) { R.owned(w, i => { if (w.fg[i] === BI.beehive) w.stock[i] = Math.min(6, (w.stock[i] || 0) + 2); }); for (const i in w.chests) { const b = cell(w, i), c = w.chests[i]; if (b.grow === 'plant') { const k = Object.keys(c).find(q => R.FORAGE.includes(q) || q === 'dirt' && 0 || q === 'wood'); if (k) c[k] = Math.min(60, c[k] + Math.min(4, 1 + c[k])); } if (b.grow === 'fish') { const k = Object.keys(c).find(q => IT[q].fish); if (k) c[k] = Math.min(20, c[k] + 1); } if (b.brew && c.berry) { const n = Math.min(4, Math.ceil(c.berry / 3)); c.berry -= Math.min(c.berry, n * 3); if (!c.berry) delete c.berry; c.fruit_wine = (c.fruit_wine || 0) + n; } } }
function zones(w) {
  const p = w.p; w.zones = w.zones.filter(z => { if (w.t > z.t || !R.X.zoneStep(w, z)) return false; if (z.k === 'rain' && !p.dead) { const d = (a, b) => Math.abs(a - z.x) < z.r && b > z.y - 1 && b < z.y + 9; if (d(p.x, p.y)) p.hp = Math.min(p.max, p.hp + (5 + p.max * .035) * DT); if (d(w.k.x, w.k.y)) w.k.hp = Math.min(w.k.max, w.k.hp + 9 * DT); } if (z.k === 'pull') for (const d of w.drops) if (Math.hypot(d.x - z.x, d.y - z.y) < 14) { d.vx = (z.x - d.x) * 3; d.vy = (z.y - d.y) * 3 - 1; } return true; });
  for (const k in w.temp) if (w.t > w.temp[k]) { if (k[0] === 'l') { const i = +k.slice(1), x = i % w.W, y = i / w.W | 0; if ([p, ...w.foes].some(e => Math.abs(e.x - x - .5) < .5 + e.w / 2 && e.y > y && e.y - e.h < y + 1)) { w.temp[k] = w.t + 1; continue; } if (!w.fg[i]) set(w, x, y, 'living'); delete w.temp[k]; continue; } const b = cell(w, k); if (['vine', 'earth', 'rope_line', 'snow', 'ice', 'cloud'].includes(b.id)) set(w, k % w.W, k / w.W | 0, 0); delete w.temp[k]; }
}
function works(w) {
  const n = Math.floor(w.t * 2) !== Math.floor((w.t - DT) * 2); if (n || !w.near.dev) scan(w); if (w.t > w.homeAt) { w.homeAt = w.t + 6; home(w); } water(w); devices(w); lift(w, w.inp || { my: 0 }); zones(w); events(w); R.critters(w); R.folk(w); const p = w.p; if (p.ride && (w.t > p.ride.t || p.wet || p.dead)) p.ride = null;
}
Object.assign(R, { works, touch, onPhase, signal, home, plan, begin, scan, EVENTS });
})(window);
