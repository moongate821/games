/* 役割の対応表（game/roles.js）を読み、出来事の名前だけで 絵・音・ゆれ・止め・振動 を出す。
   CUE.fire('foe_die', {x, y, size})  … x,y,size は画面の点（1280×720）
   表の1行： fx 絵 / combo 3段の技 / pal 色 / size 倍率 / se 音（録音の版） / vol / rate / shake ゆれ 0〜1 / stop 止めるms / rumble [細かい,重い,ms] / flash 画面の光 0〜1 / jingle 合図
   時計は遊びの時計なので、一時停止すると絵も音の予定も止まる。表に無い名前は CUE.missing に残る（試験で0を確かめる） */
(function (root) {
'use strict';
var GROUND = { ice_spikes: .7, jump_dust: .7 }; /* 地面から生える絵：絵の中の地面を、出来事の y に合わせる */
var clock = 0, live = [], later = [], shakes = [], api, opt = { shake: 1, flash: 1 }, seed = 1;
function se(n, r, x) { if (root.OTO) OTO.se(n, { vol: r.vol == null ? 1 : r.vol, rate: (r.rate || 1) * (.97 + Math.random() * .06), pan: x == null ? 0 : Math.max(-.6, Math.min(.6, api.pan(x))) }); }
function fire(name, o) {
  o = o || {}; api.count[name] = (api.count[name] || 0) + 1;
  var r = root.ROLES[name]; if (!r) { if (!api.missing[name]) console.error('役割の表に無い出来事: ' + name); api.missing[name] = 1; return; }
  var near = o.x == null || api.near(o.x, o.y); if (!near && !r.far) return;   /* 画面から遠い出来事は鳴らさない */
  if (r.fx) live.push({ f: r.fx, x: o.x, y: o.y - (GROUND[r.fx] || 0) * (o.size || 60) * (r.size || 1), s: (o.size || 60) * (r.size || 1), t0: clock, d: VFX.FX[r.fx].dur * (r.slow || 1), pal: r.pal, seed: seed++, a: o.angle || 0, flip: o.flip });
  if (r.combo) {   /* 当たる時刻は計算（rules.js）が決める。絵と音を、その時刻に合わせてずらす */
    var i = COMBO.info(r.combo, { pal: r.pal, cast: o.delay }), t0 = clock + (o.delay == null ? 0 : o.delay - i.hit);
    COMBO.play(r.combo, { x: o.x, y: o.y, size: (o.size || 60) * (r.size || 1), from: o.from, pal: r.pal, cast: o.delay, now: t0, sound: false, stay: r.stay, flash: opt.flash > 0 });
    i.sounds.forEach(function (s) { later.push({ at: t0 + s[1], n: s[0], v: s[2], x: o.x }); });
  }
  if (r.se) se(r.se, r, o.x); if (r.jingle) OTO.jingle(r.jingle);
  if (r.shake) shakes.push({ t0: clock, k: r.shake, d: 260 + r.shake * 260 });
  if (r.flash) api.flash = Math.max(api.flash, r.flash * opt.flash); if (r.stop) api.stop = Math.max(api.stop, r.stop); if (r.rumble) INPUT.rumble(r.rumble);
}
function step(ms) {
  clock += ms; api.flash = Math.max(0, api.flash - ms / 200);
  later = later.filter(function (s) { if (clock < s.at) return true; if (clock - s.at < 200) se(s.n, { vol: s.v }, s.x); return false; });
  live = live.filter(function (e) { return clock - e.t0 < e.d; }); shakes = shakes.filter(function (e) { return clock - e.t0 < e.d; });
}
function draw(c) {
  live.forEach(function (e) { c.save(); c.translate(e.x, e.y); if (e.a) c.rotate(e.a); if (e.flip) c.scale(1, -1); VFX.draw(c, e.f, { x: 0, y: 0, size: e.s, t: Math.min(.999, (clock - e.t0) / e.d), pal: e.pal, seed: e.seed }); c.restore(); });
  COMBO.draw(c, clock, { w: 1280, h: 720 });
}
function shake() { var k = 0, s = COMBO.shake(clock); shakes.forEach(function (e) { k = Math.max(k, e.k * Math.pow(1 - (clock - e.t0) / e.d, 2)); }); k *= 16; return { x: (Math.sin(clock * .09) * k + s.x) * opt.shake, y: (Math.cos(clock * .117) * k + s.y) * opt.shake }; }
function clear() { live = []; later = []; shakes = []; COMBO.clear(); api.flash = 0; api.stop = 0; }
/* 遊ぶ前に、使う音と技を全部作っておく（最初の引っかかりを防ぐ） */
function ready() {
  var s = {}, cb = {}; Object.keys(ROLES).forEach(function (k) { var r = ROLES[k]; if (r.se) s[r.se] = 1; if (r.jingle) s[r.jingle] = 1; if (r.combo) { cb[r.combo] = 1; COMBO.info(r.combo).sounds.forEach(function (q) { s[q[0]] = 1; }); } });
  Object.keys(cb).forEach(function (id) { COMBO.ready(id); });
  var c = document.createElement('canvas'); c.width = c.height = 128; c = c.getContext('2d');
  Object.keys(ROLES).forEach(function (k) { var r = ROLES[k]; if (r.fx) [.2, .5, .8].forEach(function (t) { VFX.draw(c, r.fx, { x: 64, y: 64, size: 50, t: t, pal: r.pal, seed: 1 }); }); });
  return OTO.preload(Object.keys(s));
}
api = root.CUE = { fire: fire, step: step, draw: draw, shake: shake, clear: clear, ready: ready, opt: opt, missing: {}, count: {}, pan: function () { return 0; }, near: function () { return true; }, flash: 0, stop: 0, now: function () { return clock; }, busy: function () { return live.length; } };
})(window);
