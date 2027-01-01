/* 3段の組み合わせ：予兆 → 本体 → 余韻 を1行で呼ぶ。vfx.js・marks.js が必要。sound.js があれば音も鳴る。
   ゲームでの使い方
     COMBO.ready('meteor');                                   // 読みこみ中に1度（最初の引っかかりを防ぐ）
     COMBO.play('meteor', {x, y, size:120, onHit:function(){ 敵のHPを減らす }});
     毎コマ： COMBO.draw(ctx);                                 // 終わった物は自動で消える
   play の指定（どれも省略できる）
     pal 色 ／ from:{x,y} 撃つ人の場所（飛ぶ技だけ）／ cast 予兆の長さms（落ちる・飛ぶ時間より短くはならない）／ stay 床の跡が残るms
     sound:false 音なし ／ vol 音量 ／ seed 形の種 ／ now 始める時刻 ／ onHit ／ onEnd
   返り値 h： h.hit 当たるまでのms、h.total 全体のms、h.cancel() 途中でやめる
   画面のゆれと暗さ（使うかはゲームしだい）： COMBO.shake() → {x,y}、COMBO.draw(ctx, now, {w,h}) で暗転と光も描く */
(function (root) {
'use strict';
/* その効果の中で「当たる」瞬間（0〜1）。書いていない物は、出だしが当たり */
var AT = { fire_meteor:.57, fire_ball:.73, ki_blast:.74, bolt_rail:.34, light_beam:.34, laser_sweep:.34, target_shrink:.8, warn_circle:.8, warn_line:.8, missile_rain:.6, dark_void:.9, slash_heavy:.27, slash_iai:.08, fire_breath:.12, water_wave:.4, pillar_1:.4, pillar_4:.4 };
/* 音の中で一番強く鳴る瞬間（ms）。長い溜めのある音だけ */
/* 撃つ技の絵の中で、出る所と届く所（大きさ1が単位）。3つ目は、届く所の高さ */
var RUN = { fire_ball:[.9, .7, 0], ki_blast:[.9, .7, 0], fire_breath:[.8, 1, 0], missile_rain:[.8, .25, .5] };
var PK = { whoosh_boom:698, beam:453, charge_zap:655, dark:1156, missile:892, ki:737, portal:534 };
var C = {}, live = [];
/* 1行＝[効果, 当たる時刻ms（0が本体の当たり）, 大きさ, 細かい指定]
   細かい指定： x,y ずらし（大きさ1が単位）／ d 長さms ／ p 色 ／ a 濃さ ／ sd 種 ／ on:'from' 撃つ人の所 ／ on:'path' 撃つ人から的まで
   効果の名前が # で始まる物は、残る跡（marks.js） */
function def(id, name, group, pal, cast, desc, pre, main, post, snd, o) { C[id] = { id: id, name: name, group: group, pal: pal, cast: cast, desc: desc, pre: pre, main: main, post: post, snd: snd, shake: (o && o.shake) || 0, dim: (o && o.dim) || 0, flash: (o && o.flash) || 0, path: !!(o && o.path) }; }

def('meteor', '隕石落とし', '空から落とす', 'fire', 1300, '輪が縮み、隕石が落ち、床が燃え残る',
  [['target_shrink', 0, 1.1, { d: 1600, y: .36 }]],
  [['fire_meteor', 0, 1.3], ['shockwave', 20, 1.25, { y: .4, p: 'gold', a: .7 }], ['ground_burst', 30, 1, { y: .1, p: 'earth' }]],
  [['smoke_bomb', 420, 1, { a: .45, d: 1900 }], ['#ember', 60, 1, { d: 3000, y: .2 }]],
  [['warn', -1300, .28], ['whoosh_boom', 0, .8], ['rubble', 60, .5]], { shake: 1, dim: .25, flash: .3 });
def('thunder', '天の雷', '空から落とす', 'thunder', 1100, '床が帯電し、雷が3本続けて落ちる',
  [['warn_circle', 0, .95, { d: 1375, a: .7 }], ['bolt_field', -950, .7, { d: 1000, y: .1 }]],
  [['bolt_strike', 0, 1.35, { d: 620 }], ['bolt_strike', 150, 1.1, { x: -.45, sd: 8 }], ['bolt_strike', 280, 1.1, { x: .45, sd: 5 }], ['light_nova', 0, .9, { y: .35 }], ['shockwave', 20, 1.2, { y: .4 }]],
  [['bolt_field', 420, 1, { d: 1300, y: .15 }], ['#char', 40, .85, { d: 2600 }]],
  [['zap', -950, .3], ['thunder', 0, .8], ['zap', 420, .3]], { shake: .8, dim: .45, flash: .35 });
def('swords', '光剣の裁き', '空から落とす', 'light', 1500, '空が光り、剣の雨のあと光の柱が立つ',
  [['circle_triple', -1500, 1, { d: 2300 }], ['light_rays', -1300, 1.2, { d: 2600, a: .8 }]],
  [['light_swords', -900, 1.15, { d: 1700 }], ['pillar_1', 0, 1.15, { d: 2000 }], ['light_nova', 0, 1.2]],
  [['death_scatter', 700, 1.1, { d: 1500 }]],
  [['magic', -1500, .45], ['multi', -500, .4], ['holy', -60, .8]], { shake: .5, dim: .35, flash: .3 });
def('missiles', '一斉射撃', '空から落とす', 'gold', 1200, '的をしぼり、追尾弾が次々に当たる',
  [['target_shrink', 0, 1, { d: 1500, p: 'blood' }]],
  [['missile_rain', 0, 1.2, { on: 'path', d: 1600 }], ['soft_blast', 0, .8, { x: -.3, y: .1, p: 'fire' }], ['soft_blast', 170, .8, { x: .35, y: -.1, p: 'fire', sd: 4 }], ['soft_blast', 340, 1.2, { p: 'fire', sd: 7 }]],
  [['#char', 200, 1, { d: 2600 }]],
  [['warn', -1200, .28], ['missile', -60, .6], ['boom', 0, .45], ['boom', 340, .7]], { shake: 1, dim: .15, path: true });

def('prison', '氷の牢', '足もとから', 'ice', 1000, '冷気が集まり、凍って、割れて散る',
  [['circle_6', -1000, .8, { d: 1200, a: .8 }], ['ice_blizzard', -900, .9, { d: 1300, a: .6 }]],
  [['freeze', 0, 1.2], ['ice_spikes', 40, 1.2, { d: 1250 }]],
  [['ice_flower', 1250, 1, { d: 1200, a: .8 }], ['light_nova', 1250, .8, { a: .6 }], ['#frost', 0, 1.05, { d: 4000 }]],
  [['wind', -1000, .35], ['freeze', 0, .8]], { shake: .5, dim: .2 });
def('inferno', '業火の柱', '足もとから', 'fire', 1300, '魔法陣から火柱がふき上がる',
  [['circle_triple', -1300, 1, { d: 1700 }], ['fire_aura', -900, .7, { d: 1000, a: .7 }]],
  [['fire_burst', 0, 1.1], ['fire_pillar', 0, 1.5, { d: 1700 }], ['fire_pillar', 120, 1, { x: -.55, y: .1, sd: 5, d: 1400 }], ['fire_pillar', 200, 1, { x: .55, y: .1, sd: 9, d: 1400 }]],
  [['#ember', 150, 1.05, { d: 3300 }]],
  [['magic', -1300, .45], ['fire', 0, .7], ['flame', 80, .6]], { shake: .7, dim: .3, flash: .25 });
def('fangs', '大地の牙', '足もとから', 'earth', 900, '地面が割れ、岩が突き出す',
  [['warn_circle', 0, 1, { d: 1125, p: 'gold', a: .7 }], ['earth_quake', -800, .8, { d: 1100 }]],
  [['ground_burst', 0, 1.3], ['earth_spike', 60, 1.2, { d: 1300 }], ['shockwave', 0, 1.2, { y: .4, p: 'gold', a: .6 }]],
  [['smoke_bomb', 350, 1.1, { a: .4, y: .2, d: 1800 }], ['#mud', 80, 1, { d: 2800 }]],
  [['earth', -900, .4], ['rubble', -120, .7], ['heavy', -200, .5]], { shake: 1 });
def('swamp', '毒の沼', '足もとから', 'poison', 1000, '毒がしたたり、霧になって広がる',
  [['poison_drip', -1000, 1, { d: 1500 }]],
  [['water_splash', 0, 1.2], ['poison_cloud', 0, 1.25, { d: 2600 }], ['poison_cloud', 300, .9, { y: .25, x: .2, sd: 8, d: 2300, a: .7 }]],
  [['water_bubbles', 700, .9, { y: .2, d: 2200 }], ['#oil', 0, 1.1, { d: 3800, y: .14 }]],
  [['acid', -1000, .45], ['water', 0, .5], ['bubble', 200, .6]], {});
def('grasp', '影の手', '足もとから', 'dark', 1100, '影が広がり、手がつかみ、鎖で縛る',
  [['circle_7', -1100, .85, { d: 1500 }], ['dark_drain', -1000, .9, { d: 1200 }]],
  [['dark_hands', -350, 1.3, { d: 2300 }], ['chains', 0, 1, { d: 1700 }], ['hit_crit', 0, .8]],
  [['death_scatter', 1400, 1.1, { d: 1400 }]],
  [['dark', 0, .7], ['chain', 0, .6]], { shake: .4, dim: .4 });

def('fireball', '火球', '撃って当てる', 'fire', 1100, '手もとの陣から火の玉を撃つ。いちばん基本の形',
  [['circle_0', -1100, .4, { on: 'from', d: 900 }]],
  [['fire_ball', 0, 1, { on: 'path', d: 900 }], ['explode', 0, .85], ['shockwave', 0, 1]],
  [['#ember', 60, .7, { d: 2200 }]],
  [['magic', -1100, .35], ['whoosh_boom', 0, .8]], { shake: .5, path: true });
def('railgun', '電磁砲', '撃って当てる', 'thunder', 1200, '電気をため、一直線に撃ち抜く',
  [['bolt_ball', -1200, .6, { on: 'from', d: 1300 }], ['warn_line', 0, 1, { on: 'path', d: 1450, a: .45 }]],
  [['bolt_rail', 0, 1, { on: 'path', d: 1100 }], ['soft_blast', 40, 1.05, { p: 'thunder' }]],
  [['bolt_field', 450, .9, { d: 1200 }], ['smoke_bomb', 350, .5, { on: 'from', a: .4, d: 1300 }], ['#char', 60, .7, { d: 2000 }]],
  [['charge_zap', 0, .8], ['boom', 40, .45], ['zap', 480, .25]], { shake: 1, dim: .3, flash: .3, path: true });
def('breath', '竜の息吹', '撃って当てる', 'fire', 900, '息を吸いこみ、炎を長く吐く',
  [['dark_drain', -900, .7, { on: 'from', d: 900, a: .8 }]],
  [['fire_breath', 0, 1.25, { on: 'path', d: 2000 }], ['fire_burst', 220, .8, { d: 1200 }], ['fire_burst', 850, .85, { sd: 6, d: 1200 }]],
  [['fire_pillar', 1300, .7, { d: 1500, y: .1 }], ['#ember', 300, 1, { d: 3400 }]],
  [['wind', -900, .35], ['fire', 0, .5], ['flame', 20, .8]], { shake: .4, path: true });
def('kiwave', '気功波', '撃って当てる', 'ki', 1200, '気をため、太い光を放つ',
  [['aura', -1200, .75, { on: 'from', d: 1500 }], ['bolt_ball', -1000, .4, { on: 'from', d: 1100 }]],
  [['light_beam', 0, 1, { on: 'path', d: 1500 }], ['explode', 60, .9], ['shockwave', 60, 1.2], ['shockwave', 260, 1.3, { sd: 4 }]],
  [['smoke_bomb', 800, .9, { a: .4, d: 1500 }], ['#char', 120, .8, { d: 2200 }]],
  [['aura', -1200, .4], ['beam', 0, .8], ['boom', 60, .5]], { shake: .8, dim: .25, path: true });
def('tsunami', '大津波', '撃って当てる', 'water', 1000, '水がざわめき、大波がのみこむ',
  [['ripple', -1000, .9, { d: 1300, y: .1 }], ['water_bubbles', -900, .8, { d: 1200 }]],
  [['water_wave', 0, 1.35, { d: 1700 }], ['water_splash', 100, 1.3], ['water_splash', 350, 1, { x: .5, sd: 6 }]],
  [['ripple', 800, 1.1, { d: 1500 }], ['#puddle', 200, 1.05, { d: 3600 }]],
  [['bubble', -1200, .35], ['water', 0, .8], ['wave', 60, .5]], { shake: .5 });

def('iai', '居合 一閃', '武器の技', 'sakura', 900, '花びらが舞い、一閃のあと、遅れて斬れる',
  [['petal_spiral', -900, .9, { d: 1300 }], ['white_flash', -140, .22, { x: -.75, y: .1, d: 160 }]],
  [['slash_iai', 0, 1.5, { d: 800 }], ['slash_multi', 520, 1.1, { p: 'steel', d: 800 }], ['hit_crit', 520, .9]],
  [['wind_petals', 500, 1.1, { d: 2000 }]],
  [['iai', -119, .8], ['multi', 420, .5], ['crit', 520, .5]], { shake: .5, dim: .5 });
def('helmbreak', '兜割り', '武器の技', 'gold', 900, '闘気をため、振り下ろして地面を割る',
  [['aura', -900, .9, { d: 1000 }]],
  [['slash_heavy', 0, 1.35, { d: 800 }], ['ground_burst', 20, 1.15, { p: 'earth' }], ['shockwave', 20, 1.2, { y: .35 }]],
  [['smoke_bomb', 350, .9, { a: .35, y: .2, d: 1500 }], ['#char', 40, .7, { d: 2000 }]],
  [['aura', -900, .4], ['heavy', -231, .8], ['rubble', 0, .45]], { shake: 1, flash: .2 });

def('collapse', '重力崩壊', '空間と召喚', 'dark', 1700, '黒い球が周りを吸いこみ、つぶれて、光と煙があふれ出る',
  [['circle_4', -1700, .9, { d: 1600, a: .7 }], ['dark_drain', -1500, 1.1, { d: 1500 }]],
  [['dark_void', 0, 1.25, { d: 1600 }], ['soft_blast', 0, 1.5, { d: 2000, p: 'dark' }], ['soft_blast', 120, .95, { d: 1700, p: 'arcane', sd: 6, a: .8 }]],
  [],
  [['dark', 0, .8], ['boom', 0, .6], ['shock', 20, .5]], { shake: 1, dim: .5, flash: .25 });
def('summon', '召喚の門', '空間と召喚', 'arcane', 1500, '陣が重なり、門が開いて、光があふれる。当たりの時に味方を出す',
  [['circle_triple', -1500, 1.1, { d: 2400 }]],
  [['portal', -500, 1.15, { d: 2400 }], ['rarity_burst', 0, 1.3, { d: 1500 }], ['light_nova', 0, 1]],
  [['levelup', 200, .9, { d: 1500, a: .5 }]],
  [['magic', -1500, .5], ['portal', 0, .7], ['holy', 0, .35]], { shake: .3, dim: .35, flash: .2 });

def('bless', '癒しの光', '助ける技', 'nature', 800, 'やわらかい光が降り、体力が戻る',
  [['circle_6', -800, .7, { d: 1300, a: .7 }], ['light_rays', -700, 1, { d: 2200, p: 'light', a: .7 }]],
  [['heal', 0, 1.2, { d: 1700 }], ['light_nova', 0, .7, { a: .5 }]],
  [['wind_petals', 500, 1, { d: 2000 }], ['pickup', 900, .8, { p: 'light' }]],
  [['chant_bell', -800, .3], ['heal', -100, .7]], {});
def('fortress', '守りの壁', '助ける技', 'ki', 700, '六角の板が集まり、体を包む',
  [['hex_barrier', -700, .7, { d: 800, a: .7 }], ['ripple', -600, .8, { d: 1000 }]],
  [['shield', 0, 1.15, { d: 2400 }], ['shockwave', 0, 1.2], ['hex_barrier', 0, 1.1, { d: 800 }]],
  [['buff', 500, 1, { d: 1500, p: 'light' }]],
  [['warden_fold', -604, .4], ['shield', -300, .6], ['buff', 500, .3]], {});

function mix(a, b, u) { return a + (b - a) * u; }
/* 時刻の表を作る。t=0 が当たり。予兆の時刻だけを cast に合わせて伸び縮みさせる */
function plan(id, o) {
  var m = C[id], k = o.cast ? o.cast / m.cast : 1, L = [], from = -m.cast * k, end = 0;
  [m.pre, m.main, m.post].forEach(function (ls, ph) { ls.forEach(function (l) {
    var q = l[3] || {}, mk = l[0].charAt(0) === '#', f = mk ? null : root.VFX.FX[l[0]]; if (!mk && !f) throw new Error('COMBO ' + id + '：ない効果 ' + l[0]);
    var d = q.d || (mk ? 2500 : f.dur); if (!ph) d *= k; if (mk && o.stay != null) d = o.stay;
    var s = (ph ? l[1] : l[1] * k) - (AT[l[0]] || 0) * d; if (s < from) from = s; if (s + d > end) end = s + d;
    L.push({ f: mk ? l[0].slice(1) : l[0], mark: mk, s: s, d: d, z: l[2] || 1, q: q, ph: ph });
  }); });
  var S = m.snd.map(function (s) { return [s[0], (s[1] < 0 ? s[1] * k : s[1]) - (PK[s[0]] || 0), s[2]]; });
  return { m: m, L: L, S: S, hit: Math.round(-from), total: Math.round(end - from) };
}
function palOf(P, q, o) { return q.p && !o.pal ? q.p : q.p && q.p !== P.m.pal && /smoke|earth|steel|light/.test(q.p) ? q.p : o.pal || P.m.pal; }
/* ms の時の絵。同じ引数なら必ず同じ絵 */
function paintPlan(ctx, P, o, ms) {
  var s = o.size || 100, x = o.x || 0, y = o.y || 0, fr = o.from || { x: x - s * 2.4, y: y }, t = ms - P.hit, base = ctx.globalAlpha, pass, i;
  var ang = Math.atan2(y - fr.y, x - fr.x), len = Math.hypot(x - fr.x, y - fr.y);
  for (pass = 0; pass < 2; pass++) for (i = 0; i < P.L.length; i++) {
    var l = P.L[i], u = (t - l.s) / l.d; if (l.mark !== !pass || u < 0 || u >= 1) continue; var q = l.q;
    ctx.save(); ctx.globalAlpha = base;
    if (l.mark) { var up = Math.min(1, (t - l.s) / 160); if (root.MARKS) { ctx.globalAlpha = base * up; root.MARKS.draw(ctx, l.f, { x: x + (q.x || 0) * s, y: y + (.42 + (q.y || 0)) * s, size: s * l.z * mix(.7, 1, up), seed: o.seed || 1, t: t / 2400, life: u < .55 ? 1 : (1 - u) / .45, squash: .42, px: 256 }); } }
    else {
      var a = q.a == null ? 1 : q.a, z = s * l.z, v = { t: u, pal: palOf(P, q, o), seed: q.sd || o.seed || 3 };
      if (q.on === 'path') { var R = RUN[l.f] || [1, 1, 0]; v.size = len / (R[0] + R[1]); ctx.translate(mix(fr.x, x, R[0] / (R[0] + R[1])), mix(fr.y, y, R[0] / (R[0] + R[1]))); ctx.rotate(ang); if (Math.cos(ang) < 0) ctx.scale(1, -1); ctx.scale(1, Math.min(1.6, z / v.size)); v.x = 0; v.y = -R[2] * v.size; }
      else { v.x = (q.on === 'from' ? fr.x : x) + (q.x || 0) * s; v.y = (q.on === 'from' ? fr.y : y) + (q.y || 0) * s; v.size = z; }
      if (a < 1) soft(ctx, l.f, v, a); else root.VFX.draw(ctx, l.f, v);
    }
    ctx.restore();
  }
}
/* 効果は中で濃さを決め直すので、薄くする時は、別の紙に描いてから重ねる */
var tmp = null;
function soft(ctx, f, v, a) {
  var m = ctx.getTransform ? ctx.getTransform() : null, k = m ? Math.hypot(m.a, m.b) : 1, n = Math.min(512, Math.max(32, Math.ceil(v.size * k * 3))), r = v.size * 1.5;
  tmp = tmp || document.createElement('canvas'); if (tmp.width < n || tmp.height < n) tmp.width = tmp.height = n;   /* 紙の初めの高さは150なので、高さも見る */
  var c = tmp.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, n);
  c.save(); c.beginPath(); c.rect(0, 0, n, n); c.clip(); root.VFX.draw(c, f, { x: n / 2, y: n / 2, size: n / 3, t: v.t, pal: v.pal, seed: v.seed });
  if (f === 'light_rays') { var e = c.createLinearGradient(0, 0, 0, n * .5); e.addColorStop(.3, '#000'); e.addColorStop(1, 'rgba(0,0,0,0)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = e; c.fillRect(0, 0, n, n * .5); }   /* 上の切れ目をぼかす */
  c.restore();
  ctx.globalAlpha *= a; ctx.globalCompositeOperation = /smoke|poison_cloud/.test(f) ? 'source-over' : 'lighter'; ctx.drawImage(tmp, 0, 0, n, n, v.x - r, v.y - r, r * 2, r * 2);
}
function mood(P, ms) {   /* 暗さ・光・ゆれの強さ */
  var t = ms - P.hit, m = P.m, d = 0;
  if (m.dim) d = t < 0 ? Math.min(1, ms / 300) : Math.max(0, 1 - t / 700);
  return { dim: d * m.dim, flash: t >= 0 && t < 260 ? m.flash * (1 - t / 260) : 0, shake: t >= 0 && t < 520 ? m.shake * Math.pow(1 - t / 520, 2) : 0 };
}
function wash(ctx, w, h, col, a) { if (a <= .003) return; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(0, 0, w, h); ctx.restore(); }
function paint(ctx, id, o) { var P = plan(id, o), M = mood(P, o.ms || 0), w = o.screen; if (w) wash(ctx, w.w, w.h, '#04040c', M.dim); paintPlan(ctx, P, o, o.ms || 0); if (w && o.flash !== false) wash(ctx, w.w, w.h, '#fff', M.flash); }
function info(id, o) { var P = plan(id, o || {}); return { hit: P.hit, total: P.total, path: P.m.path, sounds: P.S.map(function (s) { return [s[0], Math.round(s[1] + P.hit), s[2]]; }) }; }
function clock() { return root.performance ? performance.now() : Date.now(); }
function play(id, o) {
  if (!C[id]) throw new Error('COMBO：ない名前 ' + id); o = o || {};
  var P = plan(id, o), h = { id: id, o: o, P: P, t0: o.now == null ? clock() : o.now, hit: P.hit, total: P.total, done: false, struck: false, snd: null };
  h.cancel = function () { h.done = true; if (h.snd) h.snd.stop(); live = live.filter(function (q) { return q !== h; }); };
  if (o.sound !== false && root.SFX && root.SFX.playAll) h.snd = root.SFX.playAll(info(id, o).sounds, o.pal || C[id].pal, o.vol);
  live.push(h); return h;
}
function draw(ctx, now, scr) {
  if (now == null) now = clock(); var run = live.slice(), D = 0, F = 0;
  run.forEach(function (h) { var M = mood(h.P, now - h.t0); D = Math.max(D, M.dim); if (h.o.flash !== false) F = Math.max(F, M.flash); });
  if (scr) wash(ctx, scr.w, scr.h, '#04040c', D);
  run.forEach(function (h) { var ms = now - h.t0; if (!h.struck && ms >= h.hit) { h.struck = true; if (h.o.onHit) h.o.onHit(h); } if (h.done) return;
    if (ms >= h.total) { h.done = true; live = live.filter(function (q) { return q !== h; }); if (h.o.onEnd) h.o.onEnd(h); return; } if (ms >= 0) paintPlan(ctx, h.P, h.o, ms); });
  if (scr) wash(ctx, scr.w, scr.h, '#fff', F);
  return live.length;
}
function shake(now) { if (now == null) now = clock(); var x = 0, y = 0; live.forEach(function (h) { var k = mood(h.P, now - h.t0).shake * (h.o.size || 100) * .07; if (k) { x += Math.sin(now * .083) * k; y += Math.cos(now * .109) * k; } }); return { x: x, y: y }; }
function clear() { live.slice().forEach(function (h) { h.cancel(); }); }
/* 使う前に、音と床の跡を作っておく */
function ready(ids) { (ids ? [].concat(ids) : Object.keys(C)).forEach(function (id) { var P = plan(id, {}); P.L.forEach(function (l) { if (l.mark && root.MARKS) root.MARKS.draw(document.createElement('canvas').getContext('2d'), l.f, { size: 8, px: 256 }); }); if (root.SFX && root.SFX.ready) P.S.forEach(function (s) { root.SFX.ready(s[0], P.m.pal); }); }); }
function place(id, w, h) { return C[id].path ? { x: w * .72, y: h * .5, size: w * .24, from: { x: w * .13, y: h * .54 } } : { x: w * .5, y: h * .52, size: w * .29 }; }
function sheet(id, o) { o = o || {}; var n = o.frames || 48, z = o.cell || 256, cols = o.cols || 8, cv = document.createElement('canvas'), T = info(id).total; cv.width = z * cols; cv.height = z * Math.ceil(n / cols); var c = cv.getContext('2d');
  for (var i = 0; i < n; i++) { c.save(); c.translate(i % cols * z, Math.floor(i / cols) * z); c.beginPath(); c.rect(0, 0, z, z); c.clip(); var p = place(id, z, z); p.ms = (i + .5) / n * T; p.pal = o.pal; paint(c, id, p); c.restore(); } return cv; }
root.COMBO = { C: C, def: def, play: play, draw: draw, paint: paint, info: info, shake: shake, mood: function (id, ms, o) { return mood(plan(id, o || {}), ms); }, clear: clear, ready: ready, place: place, sheet: sheet, plan: plan, palOf: palOf, soft: soft, RUN: RUN };   /* plan からは、ゲームエンジン用の書き出しが使う */
})(typeof window !== 'undefined' ? window : this);
