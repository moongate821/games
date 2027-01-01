/* 手ごたえ：ますの角かっこ・掘る粉・置いた時のはまり・初めて作った時の場面。look5.js と ui.js の後に読む。計算には手を出さない（見た目だけ） */
(function (root) {
'use strict';
const S = 32, SC = root.SCENE, old = { init: SC.init, clear: SC.clear, on: SC.on, flashes: SC.flashes }, { soft, light, puff } = SC.kit; let V = null, c = null, fx = [], beat = 0;
/* 土の仲間の粉の色 */
const DUST = { dirt: '142,104,70', grass: '142,112,72', mud: '110,84,62', sand: '216,186,128', snow: '232,240,250', ice: '200,228,246', wood: '176,132,84', trunk: '176,132,84', plank: '186,142,92', leaves: '120,150,84', clay: '176,116,88' }, dust = id => DUST[id] || (/sand/.test(id) ? DUST.sand : /snow|frost/.test(id) ? DUST.snow : /wood|plank|log/.test(id) ? DUST.wood : '156,150,146'), HARDISH = /stone|ore|brick|rock|slate|fossil|iron|gold|crystal|basalt|amber/;
/* ---- 振動：手ごたえと同じ出来事につなぐ。[細かい, 重い, ミリ秒]。foe_hit・hurt・boss_come・boss_die は roles.js にある ---- */
const IT_STR = id => { const i = root.RULES.IT[id]; return i && i.str || 0; }, SOFTISH = /dirt|grass|sand|snow|mud|clay|leaves|moss/, buzz = (v, k) => { if (v && root.CTRL && CTRL.rumble) CTRL.rumble(k == null ? v : [v[0] * k, v[1] * k, v[2]]); }, later = l => { for (const [t, v] of l) setTimeout(() => buzz(v), t); };
const mat = (id, a, b, d) => HARDISH.test(id) ? a : SOFTISH.test(id) ? d : b, HAPT = {
  chip: e => mat(e.id, [.3, .34, 42], [.24, .16, 34], [.14, .06, 26]), break: e => mat(e.id, [.42, .62, 85], [.36, .34, 65], [.26, .2, 48]), place: () => [.2, .4, 38], tree: () => [.5, .9, 320], block: () => [.45, .5, 70], charged: () => [.4, .6, 120], heavy: () => [.2, .5, 90], bite: () => { later([[130, [.7, .3, 70]]]); return [.7, .3, 70]; }, catch: e => IT_STR(e.id) > 1 ? [.6, .9, 320] : [.3, .5, 180], hooked: () => [.6, .6, 160], tug: e => [.25 + e.s * .12, .3 + e.s * .2, 200], reel: e => [.08 + e.k * .5, e.k * e.k * .5, 60], linecut: () => [.9, .1, 60], fishaway: () => [.1, .2, 120], cast_fire: () => [.2, .1, 40], cast_ice: () => [.25, .05, 40], cast_gear: () => [.2, .2, 50] },
  /* 遠いほど弱い物 */ FAR = { blast: [.6, .9, 200], rubble: [.3, .6, 120], quake: [.5, .9, 180], spike: [.3, .5, 80], boss_roar: [.35, .5, 260], boss_rage: [.7, .9, 420], pound: [.4, .7, 120], crack: [.4, .6, 120], foe_swing: [.1, .25, 60] };
const feelIt = (n, e) => { const w = root.G && root.G.w, p = w && w.p; if (!p || p.dead || e.x == null) return; const d = Math.hypot(e.x - p.x, e.y - p.y + 1); if (FAR[n]) { const k = Math.max(0, 1 - d / 16); if (k > .12) buzz(FAR[n], k * k); return; } if (!HAPT[n]) return; if (['chip', 'break'].includes(n) && (d > 7 || w.t - p.swing > .35)) return; if (n === 'place' && d > 9) return; if (n === 'heavy' && d > 4) return; buzz(HAPT[n](e)); };
let heart = 0;
Object.assign(SC, {
  init(v) { old.init(v); V = v; c = v.c; }, clear() { old.clear(); fx = []; },
  on(n, e) {
    old.on(n, e); feelIt(n, e || {}); if (n === 'chip') { beat = 1; fx.push({ k: 'chip', x: e.x, y: e.y, id: e.id, t: 0, d: .3, s: Math.random() * 9 }); } if (n === 'break') fx.push({ k: 'break', x: e.x, y: e.y, id: e.id, t: 0, d: .5, s: Math.random() * 9 });
    if (n === 'place') { const h = V && root.G && root.G.w ? root.G.w.p : null, near = h && !h.dead && Math.hypot(h.x - e.x, h.y - e.y) < 9; fx.push({ k: 'place', x: e.x, y: e.y, id: e.id, t: 0, d: .34, hx: near ? h.x + h.face * .4 : null, hy: near ? h.y - 1.1 : 0 }); } if (fx.length > 40) fx.splice(0, fx.length - 40);
  },
  flashes(w, ms) {
    old.flashes(w, ms); const dt = ms / 1000, p = w.p; if (!p.dead && p.hp < p.max * .3 && w.t > heart || heart > w.t + 2) { heart = w.t + 1.15; if (p.hp < p.max * .3) buzz([.05, .3, 70]); } beat = Math.max(0, beat - dt * 6); fx = fx.filter(q => (q.t += dt) < q.d);
    for (const q of fx) { if (!V.see(q.x, q.y, 3)) continue; const u = q.t / q.d, C = dust(q.id);
      if (q.k === 'chip') { for (let i = 0; i < 3; i++) { const a = q.s + i * 2.1; puff(q.x + Math.cos(a) * (.2 + u * .5), q.y + Math.sin(a) * .25 - u * .15, .2 + u * .22, C, .5 * (1 - u)); } if (HARDISH.test(q.id)) light(() => { for (let i = 0; i < 4; i++) { const a = q.s * 3 + i * 1.7, r = u * (.7 + i * .12); soft(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r + u * u * .7, .09, '255,214,140', (1 - u) * .95); } }); }
      if (q.k === 'break') for (let i = 0; i < 6; i++) { const a = q.s + i * 1.05, r = .15 + Math.sqrt(u) * .75; puff(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r * .7 - u * .2, .3 + u * .3, C, .5 * (1 - u)); }
      if (q.k === 'place') { const f = Math.min(1, q.t / .11); if (q.hx != null && f < 1) V.item(q.id, q.hx + (q.x - q.hx) * f, q.hy + (q.y - q.hy) * f - Math.sin(f * Math.PI) * .5, .5 + f * .4, f * 1.2); if (f >= 1) { const v = (q.t - .11) / .23, r = .5 + .16 * (1 - v) * (1 - v); c.fillStyle = `rgba(255,240,205,${.32 * (1 - v)})`; c.beginPath(); c.roundRect((q.x - r) * S, (q.y - r) * S, r * 2 * S, r * 2 * S, 5); c.fill(); for (const s of [-1, 1]) puff(q.x + s * (.4 + v * .45), q.y + .42 - v * .1, .16 + v * .16, C, .5 * (1 - v)); } }
    }
  },
  /* ますの角かっこ。白＝置ける、赤＝できない、金＝掘れる。ひと打ちごとに、きゅっと縮む */
  frame(x, y, W, H, col, dig) { const o = 3 - 5 * (dig ? beat : 0) + Math.sin(performance.now() / 260) * .8, L = 9, X = x * S - o, Y = y * S - o, X2 = (x + W) * S + o, Y2 = (y + H) * S + o; for (const [w, s] of [[5, 'rgba(8,8,18,.55)'], [2.6, col]]) { c.strokeStyle = s; c.lineWidth = w; c.lineCap = 'square'; c.beginPath(); for (const [a, b, i, j] of [[X, Y, 1, 1], [X2, Y, -1, 1], [X, Y2, 1, -1], [X2, Y2, -1, -1]]) { c.moveTo(a + i * L, b); c.lineTo(a, b); c.lineTo(a, b + j * L); } c.stroke(); } c.lineCap = 'butt'; }
});
/* ---- 初めて作った道具・武器・防具：材料が集まり、3つ打って、できあがり。押すとすぐ飛ばせる ---- */
const SHOW = new Set('pick axe sword bow staff spear hammer whip chain claw scythe harp armor head legs shield charm rod hook net sentry mount glider boat diving bell'.split(' ')), TOOL = { loom: 'silk', kitchen: 'soup', alchemy: 'ink', rune_desk: 'black_quill', gear_bench: 'wrench' }, css = `
.forge{position:fixed;inset:0;z-index:60;border:0;padding:0;margin:0;width:100%;background:rgba(6,6,14,.86);color:#f4ead2;font:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;cursor:pointer}
.forge .fb{position:relative;width:min(520px,88vw);height:min(280px,54vh);overflow:hidden;border-radius:10px;border:2px solid #a98246;background:radial-gradient(circle at 50% 62%,rgba(255,176,86,.34),rgba(60,38,24,.25) 46%,rgba(10,8,14,.7) 88%),repeating-linear-gradient(90deg,#2a1e18 0 46px,#231813 46px 48px)}
.forge .fb>*{position:absolute;left:50%;top:50%}.forge img{width:64px;height:64px;object-fit:contain;margin:-32px}
.forge .st{width:132px;height:132px;margin:0 -66px;top:46%}.forge .mt{animation:fgin .42s cubic-bezier(.5,0,.8,.5) both}
.forge .tl{width:84px;height:84px;margin:-66px -8px;transform-origin:90% 90%;animation:fghit .3s .42s 3 both cubic-bezier(.6,0,.9,.4),fgbye .15s 1.36s forwards}
.forge .sp{width:7px;height:7px;margin:-3px;border-radius:50%;background:#ffdc94;box-shadow:0 0 10px 3px rgba(255,170,70,.75);opacity:0;animation:fgsp .3s .64s 3 both ease-out}
.forge .gl{width:360px;height:360px;margin:-200px -180px;border-radius:50%;background:radial-gradient(circle,rgba(255,238,196,.95),rgba(255,200,120,.35) 38%,transparent 68%);opacity:0;animation:fggl .9s 1.34s both ease-out}
.forge .ot{width:116px;height:116px;margin:-86px -58px;opacity:0;animation:fgot .5s 1.4s both cubic-bezier(.2,1.5,.4,1);filter:drop-shadow(0 0 14px rgba(255,214,140,.7))}
.forge .nm{opacity:0;animation:fgnm .3s 1.55s both;text-align:center;max-width:88vw;min-height:64px}.forge .nm b{display:block;font-size:24px}.forge .nm span{font-size:15px;opacity:.85}
@keyframes fgin{from{transform:translate(var(--x),var(--y)) scale(1)}80%{opacity:1}to{transform:translate(0,14px) scale(.45);opacity:0}}
@keyframes fghit{0%{transform:rotate(34deg)}72%{transform:rotate(-24deg)}82%{transform:rotate(-20deg)}to{transform:rotate(34deg)}}
@keyframes fgbye{to{opacity:0}}@keyframes fgsp{0%{opacity:0;transform:translate(0,12px)}4%{opacity:1}to{opacity:0;transform:translate(var(--x),var(--y))}}
@keyframes fggl{0%{opacity:0;transform:scale(.4)}22%{opacity:1}to{opacity:.32;transform:scale(1)}}
@keyframes fgot{from{opacity:0;transform:translateY(34px) scale(.5)}to{opacity:1;transform:none}}@keyframes fgnm{to{opacity:1}}
.forge.dn .tl,.forge.dn .mt,.forge.dn .sp{display:none}.forge.dn *{animation-delay:0s!important;animation-duration:.12s!important}
@media (prefers-reduced-motion:reduce){.forge .mt,.forge .tl,.forge .sp{display:none}.forge *{animation-delay:0s!important;animation-duration:.01s!important}}`;
const FEEL = root.FEEL = { SHOW, HAPT, FAR, wants: (w, r) => SHOW.has(root.RULES.IT[r.out].kind) && !w.made[r.out], open: false,
  forge(r, name, desc, ic, done) {
    if (!FEEL.css) { FEEL.css = document.createElement('style'); FEEL.css.textContent = css; document.head.appendChild(FEEL.css); }
    const b = document.createElement('button'), T = [], im = (id, cl, st) => { const e = document.createElement('div'); e.innerHTML = ic(id, 'l'); const i = e.querySelector('img') || e.firstElementChild; i.className = cl; i.alt = ''; if (st) i.style.cssText += st; return i; }, box = document.createElement('div'), tail = document.createElement('div'); b.type = 'button'; b.className = 'forge'; b.setAttribute('aria-label', name + 'ができた。押すと閉じます'); box.className = 'fb';
    box.appendChild(im(r.at && root.RULES.IT[r.at] ? r.at : 'workbench', 'st')); Object.keys(r.need).slice(0, 5).forEach((k, i, l) => { const a = Math.PI * (1 + (i + .5) / l.length); box.appendChild(im(k, 'mt', `--x:${Math.round(Math.cos(a) * 210)}px;--y:${Math.round(Math.sin(a) * 105)}px;animation-delay:${i * .05}s`)); });
    for (let k = 0; k < 9; k++) { const s = document.createElement('i'), a = Math.PI * (1.08 + k * .105); s.className = 'sp'; s.style.cssText = `--x:${Math.round(Math.cos(a) * (60 + k * 37 % 50))}px;--y:${Math.round(Math.sin(a) * (40 + k * 53 % 50))}px`; box.appendChild(s); } box.appendChild(im(TOOL[r.at] || 'hammer_stone', 'tl')); const g = document.createElement('i'); g.className = 'gl'; box.append(g, im(r.out, 'ot'));
    tail.className = 'nm'; const h = document.createElement('b'), p = document.createElement('span'); h.textContent = name; p.textContent = desc; tail.append(h, p); b.append(box, tail); let st = 0; const say = n => { try { root.CUE.fire(n, {}); } catch (e) { /* 音が無くても進む */ } };
    const end = () => { if (st > 1) return; st = 2; T.forEach(clearTimeout); FEEL.open = false; b.remove(); done(); }, ready = () => { if (st) return; st = 1; b.classList.add('dn'); say('get_first'); buzz([.6, .5, 220]); T.push(setTimeout(end, 2600)); };
    for (let k = 0; k < 3; k++) T.push(setTimeout(n => { say(n); buzz([.3 + k * .12, .4 + k * .2, 60 + k * 15]); }, 640 + k * 300, ['loom', 'rune_desk', 'alchemy', 'kitchen'].includes(r.at) ? 'chip_soft' : 'chip_hard')); T.push(setTimeout(() => { if (!st) { st = 1; say('get_first'); buzz([.6, .5, 220]); T.push(setTimeout(end, 2600)); } }, 1420)); b.onclick = e => { e.stopPropagation(); st ? end() : (T.forEach(clearTimeout), ready()); }; b.onkeydown = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } };
    (document.getElementById('ui') || document.body).appendChild(b); FEEL.open = true; b.focus({ preventScroll: true });
  } };
})(window);
