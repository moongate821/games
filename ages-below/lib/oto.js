/* 音の部品（どのブラウザゲームにも入れられる）。使う物: oto.js と、書き出した「音」フォルダ
   OTO.init('音/一覧.json') のあと
     OTO.bgm('嵐の決戦場', {fade: 1})   … くり返し再生。前の曲と入れ替わる。同じ曲なら何もしない
     OTO.bgm(null)                      … 曲を消していく
     OTO.jingle('勝利')                 … 短い合図。曲は小さくなり、終わると戻る
     OTO.se('剣の一振り', {vol: 1, pan: 0, rate: 1}) … 効果音。3種類から毎回ちがう物を選ぶ
     OTO.amb('雨') / OTO.amb('雨', false) / OTO.amb(null) … 環境音。いくつも重ねられる。null で全部消す
     OTO.volume('bgm', .6) / OTO.volume('se', .8) / OTO.mute(true)  … 覚えておく
   file:// で開くゲームは、入れる.py --file で作る「音データ.js」を先に読みこむ（init の引数は要らない）。 */
(function (root) {
'use strict';
var AC = root.AudioContext || root.webkitAudioContext, ctx = null, out = {}, list = null, base = '', buf = {}, cur = null, want = null, beds = {}, wantA = {}, last = {}, live = {}, KEY = 'oto_settings';
var set = { bgm: .6, se: .8, amb: .5, mute: false }; try { Object.assign(set, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch (e) {} }
function boot() {
  if (ctx || !AC) return; ctx = new AC();
  out.master = ctx.createGain(); out.master.connect(ctx.destination);
  ['bgm', 'se', 'amb'].forEach(function (k) { out[k] = ctx.createGain(); out[k].connect(out.master); });
  out.duck = ctx.createGain(); out.duck.connect(out.bgm); apply();
}
function apply() { if (!ctx) return; var t = ctx.currentTime; out.master.gain.setTargetAtTime(set.mute ? 0 : 1, t, .02); out.bgm.gain.setTargetAtTime(set.bgm, t, .05); out.se.gain.setTargetAtTime(set.se, t, .02); out.amb.gain.setTargetAtTime(set.amb, t, .05); }
function unlock() { boot(); if (ctx && ctx.state === 'suspended' && !document.hidden) ctx.resume(); again(); }
function again() { if (want && !cur) bgm(want.name, want.o); Object.keys(wantA).forEach(function (n) { if (!beds[n]) amb(n, true, wantA[n]); }); }
['pointerdown', 'keydown', 'touchend'].forEach(function (e) { root.addEventListener(e, unlock, { passive: true }); });
document.addEventListener('visibilitychange', function () { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
function bytes(f) {
  var d = root.OTO_DATA && root.OTO_DATA.files[f];
  if (d) { var s = atob(d), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return Promise.resolve(a.buffer); }
  var P = list && list.pack; if (P && P.at[f]) { var q = P.at[f]; return (packed || (packed = load(P.file).catch(function (e) { packed = null; throw e; }))).then(function (b) { return b.slice(q[0], q[0] + q[1]); }); }   /* 公開版：短い音は1つのファイルにまとめてある（tools/公開版.py） */
  return load(f);
}
var packed = null;
function load(f) {
  var go = function (k) { return fetch(base + f).then(function (r) { if (!r.ok) throw new Error('音が読めません: ' + f); return r.arrayBuffer(); }).catch(function (e) { if (k > 1) throw e; return new Promise(function (ok) { setTimeout(ok, 500 * (k + 1)); }).then(function () { return go(k + 1); }); }); }; return go(0);
}
function get(f) { return buf[f] || (buf[f] = bytes(f).then(function (b) { return new Promise(function (ok, ng) { ctx.decodeAudioData(b, ok, ng); }); }).catch(function (e) { delete buf[f]; console.warn('[OTO]', e.message || e); return null; })); }
function init(url) {
  if (root.OTO_DATA) { list = root.OTO_DATA.list; again(); return Promise.resolve(list); }
  base = url.replace(/[^\/]*$/, ''); return fetch(url, { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) { list = j; again(); return j; });
}
function bgm(name, o) {
  o = o || {}; want = name ? { name: name, o: o } : null; if (!ctx || !list || ctx.state !== 'running') { if (!name) stop(o.fade); return; }
  if (cur && cur.name === name) return; stop(o.fade); if (!name) return;
  var e = list.bgm[name]; if (!e) return console.warn('[OTO] 曲がありません:', name);
  var me = cur = { name: name, g: ctx.createGain() }; me.g.connect(out.duck);
  get(e.file).then(function (b) {
    if (!b) { if (cur === me) cur = null; return; } if (cur !== me) return; var s = me.s = ctx.createBufferSource(), t = ctx.currentTime, f = o.fade == null ? .8 : o.fade; s.buffer = b; s.loop = true; s.loopStart = e.loopStart; s.loopEnd = e.loopEnd; s.connect(me.g);
    me.g.gain.setValueAtTime(0, t); me.g.gain.linearRampToValueAtTime(o.vol == null ? 1 : o.vol, t + Math.max(.02, f)); s.start(t, 0);
  });
}
function stop(f) { if (!cur) return; var c = cur, t = ctx.currentTime; f = f == null ? .8 : f; cur = null; if (!c.s) return; c.g.gain.cancelScheduledValues(t); c.g.gain.setValueAtTime(c.g.gain.value, t); c.g.gain.linearRampToValueAtTime(0, t + f); c.s.stop(t + f + .05); var e = list && list.bgm[c.name]; if (e) delete buf[e.file];   /* 時掘り：曲は1つだけ持つ（iPadの記憶を食わない） */ }
function amb(name, on, o) {
  if (name === null) return Object.keys(wantA).forEach(function (n) { amb(n, false, on); });
  if (on && typeof on === 'object') { o = on; on = true; } o = o || {}; var f = o.fade == null ? 1.5 : o.fade, t;
  if (on === false) { delete wantA[name]; var b = beds[name]; delete beds[name]; if (b && b.s) { t = ctx.currentTime; b.g.gain.cancelScheduledValues(t); b.g.gain.setValueAtTime(b.g.gain.value, t); b.g.gain.linearRampToValueAtTime(0, t + f); b.s.stop(t + f + .05); } return; }
  wantA[name] = o; if (!ctx || !list || ctx.state !== 'running') return; if (beds[name]) { if (beds[name].s) beds[name].g.gain.setTargetAtTime(o.vol == null ? 1 : o.vol, ctx.currentTime, .2); return; }
  var e = (list.amb || {})[name]; if (!e) return console.warn('[OTO] 環境音がありません:', name); var me = beds[name] = { g: ctx.createGain() }; me.g.gain.value = 0; me.g.connect(out.amb);
  get(e.file).then(function (b) { if (!b || beds[name] !== me) return; var s = me.s = ctx.createBufferSource(); t = ctx.currentTime; s.buffer = b; s.loop = true; s.loopStart = e.loopStart; s.loopEnd = e.loopEnd; s.connect(me.g); me.g.gain.setValueAtTime(0, t); me.g.gain.linearRampToValueAtTime(wantA[name].vol == null ? 1 : wantA[name].vol, t + Math.max(.02, f)); s.start(t, e.loopStart + Math.random() * (e.loopEnd - e.loopStart)); });
}
function jingle(name, o) {
  if (!ctx || !list) return; var e = list.jingle[name]; if (!e) return console.warn('[OTO] 合図がありません:', name);
  get(e.file).then(function (b) { if (!b) return; var s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime, d = out.duck.gain; s.buffer = b; g.gain.value = (o && o.vol) || 1; s.connect(g); g.connect(out.bgm);
    d.cancelScheduledValues(t); d.setTargetAtTime(.12, t, .06); d.setTargetAtTime(1, t + e.sec * .8, .5); s.start(); if (o && o.end) s.onended = o.end; });
}
function se(name, o) {
  o = o || {}; if (!ctx || !list || ctx.state !== 'running') return; var e = list.se[name]; if (!e) return console.warn('[OTO] 効果音がありません:', name);
  if ((live[name] || 0) >= 6) return;                                   /* 同じ音を重ねすぎない */
  var n = e.files.length, i = Math.floor(Math.random() * n); if (n > 1 && i === last[name]) i = (i + 1) % n; last[name] = i;
  get(e.files[i]).then(function (b) { if (!b) return; var s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = o.rate || 1; g.gain.value = o.vol == null ? 1 : o.vol; s.connect(g);
    if (o.pan && ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = o.pan; g.connect(p); p.connect(out.se); } else g.connect(out.se); live[name] = (live[name] || 0) + 1; s.onended = function () { live[name]--; }; s.start(); });
}
root.OTO = { init: init, bgm: bgm, amb: amb, jingle: jingle, se: se, unlock: unlock,
  preload: function (names) { boot(); return Promise.all([].concat.apply([], names.map(function (n) { var e = list.se[n]; return e ? e.files : list.jingle[n] ? [list.jingle[n].file] : list.bgm[n] ? [list.bgm[n].file] : (list.amb || {})[n] ? [list.amb[n].file] : []; })).map(get)); },
  volume: function (k, v) { if (v == null) return set[k]; set[k] = Math.max(0, Math.min(1, v)); apply(); save(); }, mute: function (v) { if (v == null) return set.mute; set.mute = !!v; apply(); save(); },
  has: function (n) { return !!(list && list.bgm[n]); },
  names: function () { return { bgm: Object.keys(list.bgm), jingle: Object.keys(list.jingle), se: Object.keys(list.se), amb: Object.keys(list.amb || {}) }; }, state: function () { return { ctx: ctx && ctx.state, bgm: cur && cur.name, playing: !!(cur && cur.s), amb: Object.keys(beds) }; }, _out: function () { return { ctx: ctx, master: out.master }; } };
})(window);
