// 灯火の螺旋塔 1〜100階。固定60fpsの更新と、256x240の描画。見た目の基準は 資料/コンセプトアート。
(() => {
  const W = 256, H = 240, T = 16, VX = 0, VY = 24, VW = 256, VH = 184, DT = 1 / 60, SAVEKEY = 'spire_ember_v1' + (location.search.includes('test') ? '_test' : ''); // ?test を付けて開くと、ふだんの記録に触らない
  const PX = window.PLUS, METAKEY = SAVEKEY + '_meta', OPT0 = { bgm: 8, sfx: 8, hard: 1, shake: 0, flash: 0, bright: 2, num: 0, foehp: 0, timer: 1, arrow: 1, prompt: 0, runT: 0, grdT: 0, msg: 0, side: 0, size: 1, alpha: 1, vib: 0 };
  const OPTV = { bgm: 11, sfx: 11, hard: ['やさしい', 'ふつう', 'きびしい'], shake: ['あり', 'よわい', 'なし'], flash: ['ふつう', 'ひかえめ'], bright: ['くらい', 'やや暗い', 'ふつう', 'やや明るい', 'あかるい'], num: ['あり', 'なし'], foehp: ['あり', 'なし'], timer: ['あり', 'なし'], arrow: ['あり', 'なし'], prompt: ['あり', 'なし'], runT: ['押す間', '切替'], grdT: ['押す間', '切替'], msg: ['ふつう', '長い'], side: ['右きき', '左きき'], size: ['小', '中', '大'], alpha: ['うすい', 'ふつう'], vib: ['あり', 'なし'] };
  const object = v => v && typeof v === 'object' && !Array.isArray(v);
  const meta = (() => {
    let m = {}; try { const raw = JSON.parse(localStorage.getItem(METAKEY)); if (object(raw)) m = raw; } catch (e) { }
    const options = {}; for (const k in OPT0) { const max = Array.isArray(OPTV[k]) ? OPTV[k].length : OPTV[k], v = m.opt && m.opt[k]; options[k] = Number.isInteger(v) && v >= 0 && v < max ? v : OPT0[k]; }
    const cleanMap = v => object(v) ? Object.fromEntries(Object.entries(v).filter(([k, x]) => /^\d+$/.test(k) && +k < LEVELS.length && Number.isFinite(x) && x >= 0)) : {};
    const stats = {}; if (object(m.st)) for (const [k, v] of Object.entries(m.st)) { if (Number.isFinite(v) && v >= 0) stats[k] = v; else if (object(v)) stats[k] = Object.fromEntries(Object.entries(v).filter(([, n]) => Number.isFinite(n) && n >= 0)); }
    const rec = {}; if (object(m.rec)) for (const [k, v] of Object.entries(m.rec)) if (/^\d+$/.test(k) && +k < LEVELS.length && object(v) && Number.isFinite(v.t) && v.t >= 0 && ['C', 'B', 'A', 'S'].includes(v.r)) rec[k] = { t: v.t, r: v.r, nd: !!v.nd };
    return { st: stats, md: cleanMap(m.md), tries: cleanMap(m.tries), rec, slot: [0, 1, 2].includes(m.slot) ? m.slot : 0, tut: object(m.tut) ? m.tut : {}, opt: options };
  })();
  const opt = k => meta.opt[k], saveMeta = () => { try { localStorage.setItem(METAKEY, JSON.stringify(meta)); } catch (e) { } };
  const st = (k, n) => { meta.st[k] = (meta.st[k] || 0) + (n === undefined ? 1 : n); return meta.st[k]; };
  const cv = document.getElementById('cv'), g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  const DIR = [[0, 1], [0, -1], [-1, 0], [1, 0]]; // 下 上 左 右
  const SWORD = [[0, 4], [60, 6], [700, 9], [1500, 13], [2400, 18]], SHIELD = [[0, .25], [25, .40], [180, .55], [420, .70], [750, .85]];
  const ENEMY = { s: { name: 'slime', hp: 8, atk: 4, spd: 28 }, b: { name: 'bat', hp: 6, atk: 5, spd: 56, ready: .5, rush: 96 }, h: { name: 'haniwa', hp: 14, atk: 7, spd: 36, ready: .8, rush: 64 }, f: { name: 'hidama', hp: 10, atk: 6, spd: 24 }, m: { name: 'mukade', hp: 16, atk: 8, spd: 44 }, a: { name: 'amenbo', hp: 14, atk: 8, spd: 60 }, d: { name: 'dorogame', hp: 18, atk: 9, spd: 26 },
    e: { name: 'bee', hp: 16, atk: 10, spd: 60, bt: [[.75, 92], [.25, 0], [.25, 64], [.25, 0], [.25, 64], [.25, 0]] }, k: { name: 'kabuto', hp: 24, atk: 11, spd: 38 },
    1: { name: 'kinoko', hp: 20, atk: 11, spd: 22, sh: { every: 4, ready: 1.2, all: 1, kind: 4, v: 44, atk: 6, life: 1.3 } }, 2: { name: 'tuta', hp: 22, atk: 12, spd: 42, sh: { every: 1.8, ready: .45, near: 46, kind: 4, v: 150, atk: 10, life: .3 } },
    3: { name: 'dokuro', hp: 26, atk: 13, spd: 34, sh: { every: 3, ready: 1, n: 2, kind: 0, v: 88, atk: 12 } }, 4: { name: 'hammer', hp: 34, atk: 15, spd: 32, smash: 1 },
    5: { name: 'mirror', hp: 28, atk: 13, spd: 30, sh: { every: 3.4, ready: 1, n: 2, kind: 3, v: 140, atk: 14 } }, 6: { name: 'shadow', hp: 24, atk: 14, spd: 54, blink: 1 },
    7: { name: 'icebat', hp: 26, atk: 14, spd: 58, sh: { every: 3, ready: .6, kind: 5, v: 84, atk: 13 } }, 8: { name: 'snow', hp: 36, atk: 15, spd: 24, sh: { every: 3, ready: .8, kind: 5, v: 76, atk: 15 } },
    9: { name: 'paper', hp: 32, atk: 16, spd: 48, bt: [[.75, 80], [.25, 0], [.25, 80], [.25, 0], [.25, 80], [.25, 0]] }, 0: { name: 'ink', hp: 30, atk: 15, spd: 40, sh: { every: 3, ready: .6, kind: 6, v: 80, atk: 15 } },
    '!': { name: 'wind', hp: 36, atk: 17, spd: 64, bt: [[.25, 110], [.25, 0], [.75, 110], [.25, 0], [.25, 110], [.25, 0]] }, '$': { name: 'bird', hp: 46, atk: 19, spd: 46, ready: .6, rush: 104 },
    '&': { name: 'hikari', hp: 42, atk: 18, spd: 44, sh: { every: 3.4, ready: 1, kind: 7, v: 88, atk: 18 } }, '+': { name: 'shin', hp: 54, atk: 21, spd: 48, bt: [[.25, 84], [.25, 0]], sh: { every: 2.2, ready: .5, near: 42, kind: 3, v: 150, atk: 21, life: .24 } } };
  for (const k in ENEMY) ENEMY[k].t = k;
  // ボス(種類 → 名前・絵・寸法・体力・攻撃・当たりの半径)
  const BOSS = { A: ['炉守', 'boss05', 64, 95, 10, 18], V: ['油槽番', 'boss10', 48, 120, 10, 24], W: ['潮汲み', 'boss20', 48, 130, 6, 24], H: ['時守コハゼ', 'boss25', 32, 150, 13, 13], J: ['刻み機ハグルマ', 'boss30', 48, 220, 12, 24], Q: ['煤払いコケガミ', 'boss40', 48, 300, 13, 24], a: ['炉守アカガネ改', 'boss45', 64, 140, 15, 18], N: ['大鍛冶カナトコ', 'boss50', 64, 380, 18, 22], M: ['集光眼ミカガミ', 'boss60', 48, 440, 15, 18], S: ['冷気番シモツキ', 'boss65', 32, 240, 15, 13], Y: ['霜柱ヒョウガ', 'boss70', 48, 520, 18, 18], F: ['帳簿機フミクラ', 'boss80', 48, 580, 18, 18], K: ['風守カザギリ', 'boss85', 32, 320, 18, 13], G: ['風見翼カザグルマ', 'boss90', 64, 660, 20, 24], X: ['遮光殻トバリ', 'boss100', 64, 800, 22, 26] };
  const CNAME = ['灰の基層', '送油の水路', '歯車の昇降室', '煤の温室', '鍛冶の回廊', '鏡の観測層', '凍てつく凝縮層', '記録の書庫', '風切りの外周', '始まりの炉'], CBEAT = ['ト・ト・ト・ト', 'ト・ツー・ト', 'ツー・ト・ト', 'ト・ト・ツー', 'ツー・ツー', 'ツー・ツー', 'ト・ト・ツー', 'ツー・ト・ト', 'ト・ツー・ト', 'ト・ト・ト・ト'];
  const SUBS = ['I06', 'I10', 'I21', 'I28', 'I41', 'I45'], WD = { '(': 2, ')': 3, '[': 1, ']': 0, '{': 2, '}': 3, '|': 1, '/': 0 };
  const FATHER = { BREAK_NONE: 'ツルハシは しまっておけ', STAND: '足を止めるのも 仕事のうちだ', KILL_EXACT: '数をまちがえるな', REFLECT_N: '構えた瞬間なら 返せる', GUARD_N: '正面で 受けよ', DARK: '火消し壺が無ければ 油切れを待て', OIL_KEEP: '走るな。寄り道するな', RHYTHM: '拍は 体で覚えろ', BREAK_N: 'ひびは 裏から見つかる', NO_KILL: '剣を抜くな。息をひそめろ', LIGHT_ORDER: '順をまちがえると 灯はもどる', BOSS_WAY: '急がず 時を待て', SWITCH: '一つずつ 動かしてみろ' };
  const COL = { s: '#4c4c50', b: '#a86040', h: '#d89468', f: '#e87820', m: '#888c90', a: '#58a0c8', d: '#70b048' };
  const S = { mode: 'title', t: 0, freeze: 0, shake: 0, msg: [], msgT: 0, fx: [], paused: false, menu: 0, page: 0 };
  let L, map, P, foes, items, shots, chest, seen, gate, boss, twin, sleepers = [], vines = [];
  LEVELS[3].seenPrize = 'I09'; LEVELS[15].seenPrize = 'I13';
  const hero = () => ({ hp: 40, mhp: 40, oil: 100, sx: 0, gx: 0, got: {}, reach: 0, cleared: false });
  let save = hero(), snap = null;
  const has = id => !!save.got[id], moil = () => (has('I03') ? 140 : 100) + (has('I38') ? 40 : 0), dark = () => save.snuff || save.oil <= 0, bosses = () => [boss, twin].filter(Boolean), alive = () => bosses().some(b => b.mode !== 'dead');
  const lv = (tbl, v) => { let i = 0; while (i < 4 && v >= tbl[i + 1][0]) i++; return i; };
  const rnd = n => Math.floor(Math.random() * n), at = (x, y) => (map[y] && map[y][x]) || '#';
  const SOLID = '#%SDLlT~XZvGgMNFU;', solid = c => SOLID.includes(c) || (c === 'w' && S.tideHi) || (c === 'I' && !S.iron) || (c === 'j' && !dark()), sfx = n => Sound.play(n);
  function say(lines, t) { S.msg = [].concat(lines); S.msgT = (t || 2.5) * (opt('msg') ? 1.6 : 1); }
  // ---- 保存(階の始めの状態だけ) ----
  function readSave() {
    try {
      const data = JSON.parse(localStorage.getItem(SAVEKEY + (meta.slot ? '_s' + meta.slot : '')));
      if (!data) return null;
      const v = data.save;
      if (!Number.isInteger(data.n) || !LEVELS[data.n] || !object(v) || !object(v.got) || !Number.isFinite(v.mhp) || v.mhp <= 0 || v.mhp > 9999 || !Number.isFinite(v.hp) || v.hp < 0 || v.hp > v.mhp || !Number.isFinite(v.oil) || v.oil < 0 || v.oil > 1000) return null;
      const normal = Object.assign({}, v, { got: Object.fromEntries(Object.entries(v.got).filter(([k, n]) => Object.prototype.hasOwnProperty.call(GOODS, k) && (n === true || Number.isFinite(n) && n > 0))), sx: Number.isFinite(v.sx) && v.sx >= 0 ? v.sx : 0, gx: Number.isFinite(v.gx) && v.gx >= 0 ? v.gx : 0, reach: Number.isInteger(v.reach) && LEVELS[v.reach] ? Math.max(data.n, v.reach) : data.n, read: object(v.read) ? v.read : {}, doors: object(v.doors) ? v.doors : {} });
      return { n: data.n, save: normal };
    } catch (e) { return null; }
  }
  function writeSave(n) { try { localStorage.setItem(SAVEKEY + (meta.slot ? '_s' + meta.slot : ''), JSON.stringify({ n, save })); } catch (e) { } }

  const FD = window.FIELD, floorCol = () => Sprites.tiles.FLOOR[2][2], wallCol = k => Sprites.tiles.WALL[3][k], stain = (x, y, k) => S.stain.set(x + ',' + y, k);
  const fire = new Map(); // 燃えている油 'x,y' → 残り秒
  function makeFoe(c, x, y) { return Object.assign({ t: c, x: x * T + 8, y: y * T + 8, tx: x, ty: y, d: rnd(4), mode: 'walk', time: 0, flash: 0, kx: 0, ky: 0, kt: 0, pulse: Math.random() * 4, cd: 1, born: 0 }, ENEMY[c]); }
  // 章の曲(1章=tower、2〜10章=c02〜c10)。100階だけ final
  const fieldBgm = () => { const c = Math.floor(S.floor / 10) + 1, k = 'c' + ('0' + c).slice(-2); return S.floor === 99 ? 'final' : L.boss ? 'boss' : c > 1 && BGM[k] ? k : 'tower'; };
  function load(n) {
    { const m = 40 + 8 * Math.floor(Math.max(save.reach, n) / 10); if (save.mhp < m) { save.hp += m - save.mhp; save.mhp = m; } } save.snuff = false; if (window.__cheat) window.__cheat(save, n); snap = JSON.stringify({ n, save }); save.reach = Math.max(save.reach, n); L = LEVELS[n]; map = L.map.map(r => r.split('')); foes = []; items = []; shots = []; chest = null; seen = null; boss = null; twin = null; gate = null; sleepers = []; vines = []; plates.clear(); mir.clear();
    Object.assign(S, { floor: n, count: 0, done: false, failed: false, fx: [], stele: false, freeze: 0, picks: has('I18') ? 5 : 3, msgT: 0, broke: 0, kills: 0, wedge: 2, flute: 2, balm: 1, hush: 0, hold: 0, frostT: 0, rev: false, standT: 0, order: 0, way: true, iclk: 0, iron: false, van: 0, hotT: 0, cold: 0, shell: 0, evT: 0, noB: -9, idol: null, qs: new Set(), stood: '', page2: 0, inv: false, winSaid: false, stain: new Map(), lowT: 0, out: false, burn: 0, paused: false, wave: 0, waveT: 1.2, beat: null, opened: false, tideHi: false, gates: 0, rt: [], clock: 0, bottle: has('I06') ? 1 : 0, told: false, rang: 0 }); fire.clear(); Sprites.tiles.setChapter(Math.floor(n / 10));
    { const lo = has('I12') ? 80 : 60; if (n > 0 && save.oil < lo) save.oil = lo; } if (L.refill) save.oil = moil();
    writeSave(n);
    for (let y = 0; y < map.length; y++) for (let x = 0; x < map[y].length; x++) {
      const c = map[y][x], cx = x * T + 8, cy = y * T + 8; let clear = true;
      if (c === 'P') P = { x: cx, y: cy, d: n === 0 ? 3 : 1, step: 0, atk: 0, buf: 0, inv: 0, kx: 0, ky: 0, kt: 0, hitSet: null, key: false, hurtT: 0, pickT: 0, guardT: 0, turnT: 9, moving: false, guard: false, run: false };
      else if (ENEMY[c]) foes.push(makeFoe(c, x, y));
      else if (c === 'K') items.push({ k: 0, x: cx, y: cy }); else if (c === 'O' || c === 'o') items.push({ k: 1, x: cx, y: cy });
      else if (c === 'C') chest = { x: cx, y: cy, on: false, open: false }; else if (c === 'c') seen = { x: cx, y: cy };
      else if (c === '?' && L.idol) S.idol = { x: cx, y: cy }; else if (c === '?') { boss = mkBoss(L.boss, cx, cy); if (L.boss === 'a') { boss.x -= 56; twin = mkBoss('a', cx + 56, cy); twin.time = 3; } if ('JQ'.includes(L.boss)) { clear = false; map[y][x] = 'Z'; } }
      else if (c === 'A') boss = { t: 'A', x: cx, y: cy, hp: 95, mhp: 95, mode: 'idle', time: 1.6, dx: 1, dy: 0, flash: 0, face: -1, anim: 0 };
      else if (c === 'V') { boss = { t: 'V', x: cx, y: cy, hp: 120, mhp: 120, mode: 'wind', time: 2.2, d: 0, flash: 0, shot: 0, anim: 0 }; clear = false; map[y][x] = 'Z'; }
      else if (c === 'W') { boss = { t: 'W', x: cx, y: cy, hp: 130, mhp: 130, mode: 'suck', time: 2.5, d: 0, flash: 0, anim: 0 }; clear = false; map[y][x] = 'Z'; }
      else { if (c === 'D') gate = { x, y }; clear = !'#%SEDLlT~XZvGgwyn@<>^uIM*NxFUirp()[]{}|/Yz_;qj'.includes(c); }
      if (c === 'X' && boxed().every(has)) clear = true;
      if (clear) map[y][x] = '.';
    }
    // 記録片だけ取り残した階にもどった場合など、すでに持つ宝は数えない
    if (seen && has(L.seenPrize)) seen = null; if (L.window && !(L.decor || []).some(d => d[2] === 'win10')) L.decor = (L.decor || []).concat([[10, 0, 'win10', '窓の外に 灯りが ' + L.window + 'つ またたいている']]);
    if (has('I33') && gate && (save.doors || {})[n]) map[gate.y][gate.x] = 'd';
    S.prize = (L.prize || []).filter(id => !has(id)); if (!S.prize.length) S.done = true;
    if (L.refill) say('入口の注油台で 灯りが 満ちた', 3); S.bhint = false; floorStart(); S.hasI = map.some(q => q.includes('I')); S.hasZ = map.some(q => q.includes('z')); S.mode = 'intro'; S.t = 0; mapDirty = true; Sound.bgm(fieldBgm());
  }

  const plates = new Map(), mir = new Map(), boxed = () => [].concat(L.box || []); // plates: 重り板 → 残り秒  mir: 回す鏡 → 回した数
  function mkBoss(t, x, y) { const b = BOSS[t]; return { t, x, y, hp: b[3], mhp: b[3], atk: b[4], r: b[5], mode: 'idle', time: 2, d: 0, dx: 1, dy: 0, flash: 0, shot: 1, anim: 0, face: -1, shell: 0, cut: 0, real: 1, hx: x, hy: y }; }

  // ---- 入力 ----
  const held = [], press = {}, btn = { g: false, r: false, b: false }; // btn: 押している間 g=盾 r=ダッシュ
  const KD = { ArrowDown: 0, ArrowUp: 1, ArrowLeft: 2, ArrowRight: 3, KeyS: 0, KeyW: 1, KeyA: 2, KeyD: 3 }, KB = { KeyZ: 'a', Space: 'a', Enter: 'a', KeyX: 'b', KeyP: 'p', KeyR: 'r', KeyM: 'm', Tab: 't', KeyQ: 't', Escape: 'p' }, HB = { KeyC: 'g', KeyL: 'g', ShiftLeft: 'r', ShiftRight: 'r', KeyV: 'r' };
  function setDir(d, on) { const i = held.indexOf(d); if (i >= 0) held.splice(i, 1); if (on) { held.unshift(d); press['d' + d] = true; } }
  addEventListener('keydown', e => { if (e.code in KD || KB[e.code] || HB[e.code]) e.preventDefault(); Sound.init(); if (e.repeat) return; if (/^Digit[1-6]$/.test(e.code) && S.mode === 'play') { const o = subs(), k = +e.code.slice(5) - 1; if (o[k]) { S.sub = k; say(GOODS[o[k]][0], 1.2); } return; } if (e.code === 'KeyF') { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else if (d.documentElement.requestFullscreen) d.documentElement.requestFullscreen().catch(() => { }); return; } if (HB[e.code]) { const k = HB[e.code]; if (opt(k === 'r' ? 'runT' : 'grdT')) btn[k] = !btn[k]; else btn[k] = true; return; } if (e.code in KD) setDir(KD[e.code], true); else if (KB[e.code]) { press[KB[e.code]] = true; if (KB[e.code] === 'b') btn.b = true; } });
  addEventListener('keyup', e => { if (KB[e.code] === 'b') btn.b = false; if (HB[e.code] && !opt(HB[e.code] === 'r' ? 'runT' : 'grdT')) btn[HB[e.code]] = false; if (e.code in KD) setDir(KD[e.code], false); });
  addEventListener('blur', () => { held.length = 0; btn.g = btn.r = btn.b = false; if (S.mode === 'play') S.paused = true; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { held.length = 0; btn.g = btn.r = btn.b = false; if (S.mode === 'play') S.paused = true; Sound.pause(true); if (mv) mv.pause(); } else { Sound.pause(false); if (mv) mv.play().catch(() => { }); } });
  const pad = document.getElementById('pad'); let padId = null, padD = -1;
  function padMove(e) { const r = pad.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2; held.length = 0; if (Math.hypot(dx, dy) < r.width * .1) { padD = -1; return; } const d = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0); held.unshift(d); if (d !== padD) { padD = d; press['d' + d] = true; } }
  pad.addEventListener('pointerdown', e => { e.preventDefault(); Sound.init(); padId = e.pointerId; padD = -1; try { pad.setPointerCapture(padId); } catch (_) { } padMove(e); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === padId) padMove(e); });
  const padEnd = e => { if (e.pointerId === padId) { padId = null; padD = -1; held.length = 0; } };
  pad.addEventListener('pointerup', padEnd); pad.addEventListener('pointercancel', padEnd);
  const toolPointers = new Set(), releaseTool = e => { if (toolPointers.delete(e.pointerId)) btn.b = toolPointers.size > 0; };
  document.querySelectorAll('[data-k]').forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); Sound.init(); press[b.dataset.k] = true; if (b.dataset.k === 'b') { toolPointers.add(e.pointerId); btn.b = true; try { b.setPointerCapture(e.pointerId); } catch (_) { } } }); b.addEventListener('lostpointercapture', releaseTool); });
  ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, releaseTool));
  const clearTouch = () => { toolPointers.clear(); btn.b = false; document.querySelectorAll('[data-h]').forEach(b => b.classList.remove('on')); };
  addEventListener('blur', clearTouch); document.addEventListener('visibilitychange', () => { if (document.hidden) clearTouch(); });
  document.querySelectorAll('[data-h]').forEach(b => { const k = b.dataset.h, on = e => { e.preventDefault(); Sound.init(); btn[k] = opt(k === 'r' ? 'runT' : 'grdT') ? !btn[k] : true; b.classList.toggle('on', btn[k]); try { b.setPointerCapture(e.pointerId); } catch (_) { } }, off = () => { if (opt(k === 'r' ? 'runT' : 'grdT')) return; btn[k] = false; b.classList.remove('on'); }; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off); });
  cv.addEventListener('pointerdown', () => { Sound.init(); if (S.mode !== 'play' || S.paused || S.beat) press.a = true; });
  document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  document.addEventListener('contextmenu', e => e.preventDefault());

  // ---- 移動 ----
  function stepFx() { // 足もとの粒(床の種類ごと)
    const c = at(Math.floor(P.x / T), Math.floor(P.y / T)), k = { x: ['#c8a050', '#a8c050'], y: ['#f0c860', '#c09a3c'], i: ['#f8f0d8', '#a8d8e8'], r: ['#f8c850', '#e87820'], w: ['#58a0c8', '#a8d8e8'], '<': ['#58a0c8', '#a8d8e8'], '>': ['#58a0c8', '#a8d8e8'], '=': ['#985838', '#704028'], d: ['#c8a050', '#806028'] }[c]; if (!k || ('<>'.includes(c) && S.floor > 19)) return;
    for (let i = 0; i < 4; i++) S.fx.push({ x: P.x + rnd(10) - 5, y: P.y + 7, vx: rnd(26) - 13, vy: -8 - rnd(14), t: .2 + Math.random() * .15, col: k[i % 2] });
  }
  function hits(x, y, r) { for (const [a, b] of [[-r, -r], [r - .01, -r], [-r, r - .01], [r - .01, r - .01]]) { const c = at(Math.floor((x + a) / T), Math.floor((y + b) / T)); if (solid(c)) return c; } return null; }
  function movePlayer(d, dist) {
    const [dx, dy] = DIR[d], R = 6, nx = P.x + dx * dist, ny = P.y + dy * dist;
    if (!hits(nx, ny, R)) { P.x = nx; P.y = ny; return; }
    const tx = Math.floor(P.x / T), ty = Math.floor(P.y / T), cx = tx * T + 8, cy = ty * T + 8, ahead = at(tx + dx, ty + dy);
    if (ahead === 'D' && P.key && !L.boss && !L.waves) { const fx = cx + dx * 8, fy = cy + dy * 8; if (Math.abs(fx - P.x) + Math.abs(fy - P.y) < 14) openDoor(); }
    if (ahead === 'D' && !P.key && !L.boss && !L.waves && !(S.clock - P.lockT < 1.6)) { P.lockT = S.clock; say('鍵が かかっている', 1.2); sfx('pick'); burst((tx + dx) * T + 8 - dx * 6, (ty + dy) * T + 8 - dy * 6, '#c8a050', 3); }
    if (ahead === 'D' && (L.boss || L.waves) && !S.opened && !(S.clock - P.lockT < 2.5)) { P.lockT = S.clock; say(L.boss ? '番人が 扉を とざしている' : 'すべての波を しりぞけるまで 開かない', 1.6); sfx('pick'); }
    if (ahead === 'D' && L.rhythm && S.opened && !S.beat) startBeat();
    if (ahead === 'X') { const fx = cx + dx * 8, fy = cy + dy * 8; if (Math.abs(fx - P.x) + Math.abs(fy - P.y) < 14) { const ids = boxed().filter(i => !has(i)); map[ty + dy][tx + dx] = '.'; mapDirty = true; sfx('chestOpen'); ids.forEach(give); say(['保守員の 備品箱だ。', ids.map(i => GOODS[i][0]).join('・') + 'を 手にいれた!'], 5); } }
    if (!solid(ahead)) { // 角の吸着
      if (dx) { const o = cy - P.y; P.y += Math.sign(o) * Math.min(Math.abs(o), dist); if (Math.abs(o) < dist && !hits(nx, P.y, R)) P.x = nx; }
      else { const o = cx - P.x; P.x += Math.sign(o) * Math.min(Math.abs(o), dist); if (Math.abs(o) < dist && !hits(P.x, ny, R)) P.y = ny; }
    } else if (dx) { const lim = cx + dx * 2; if ((lim - P.x) * dx > 0 && !hits(lim, P.y, R)) P.x = lim; }
    else { const lim = cy + dy * 2; if ((lim - P.y) * dy > 0 && !hits(P.x, lim, R)) P.y = lim; }
  }
  function openDoor() { if (!gate || at(gate.x, gate.y) !== 'D') return; map[gate.y][gate.x] = 'd'; P.key = false; mapDirty = true; sfx('door'); say('とびらが ひらいた!'); S.shake = .2; for (let i = 0; i < 14; i++) S.fx.push({ x: gate.x * T + rnd(16), y: gate.y * T + 14, vx: rnd(30) - 15, vy: -rnd(16), t: .3 + Math.random() * .4, col: i % 3 ? floorCol() : '#c8a050' }); (save.doors = save.doors || {})[S.floor] = 1; }

  // ---- 戦い ----
  function burst(x, y, col, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 20 + Math.random() * 50; S.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: .25 + Math.random() * .25, col }); } }
  function spark(x, y) { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + Math.random() * .3, v = 60 + Math.random() * 60; S.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: .16 + Math.random() * .1, col: i % 3 ? '#f8f0d8' : '#f8c850' }); } }
  function pop(x, y, s, col) { if (opt('num') && /^-?[0-9]+$/.test(s)) return; S.fx.push({ x, y, vx: 0, vy: -18, t: .7, s, col }); }
  function lost(f) { const x = Math.floor(f.x / T), y = Math.floor(f.y / T), ok = (a, b) => !solid(at(a, b)) && !'_zE'.includes(at(a, b)); const q = [[0, 0], ...DIR, [1, 1], [-1, 1], [1, -1], [-1, -1]].find(([a, b]) => ok(x + a, y + b)); return q && (q[0] || q[1]) ? { x: (x + q[0]) * T + 8, y: (y + q[1]) * T + 8 } : { x: f.x, y: f.y }; } // 落とし物は歩ける所へ
  function grow(kind, n) {
    const tbl = kind === 'sx' ? SWORD : SHIELD, a = lv(tbl, save[kind]); save[kind] += has('I05') ? n * 1.5 : n; const b = lv(tbl, save[kind]);
    if (b > a) { sfx('levelUp'); say((kind === 'sx' ? '剣' : '盾') + 'の うでまえが ' + (b + 1) + 'に あがった!'); pop(P.x - 18, P.y - 22, 'LEVEL UP', '#f8c850'); }
  }
  function swordBox() { const [dx, dy] = DIR[P.d], e = (lv(SWORD, save.sx) >= 2 ? 2 : 0) + (has('I17') ? 3 : 0), far = 13 + e; return { x: P.x + dx * far, y: P.y + dy * far, rx: dx ? 8 + e : 7, ry: dy ? 8 + e : 7 }; }
  function knock(o, dx, dy, v, t) { o.kx = dx * v; o.ky = dy * v; o.kt = t; }
  function killFx(f) { const [c, k] = PX.kfx[f.name] || ['#888c90', 0]; buzz(20); if (k === 0) return burst(f.x, f.y, c, 16); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, v = k === 1 ? 60 : k === 3 ? 30 + rnd(70) : 10 + rnd(30); S.fx.push({ x: f.x + (k === 3 ? rnd(8) - 4 : 0), y: f.y, vx: Math.cos(a) * v, vy: k === 2 ? -30 - rnd(50) : Math.sin(a) * v, t: .3 + Math.random() * .4, col: i % 4 ? c : '#f8f0d8' }); } }
  function hurtFoe(f, n, dx, dy) {
    if (f.t === 'd' && f.mode === 'shell') { sfx('bossHit'); spark(f.x, f.y); return false; } // ドロガメの殻
    f.hp -= n; f.flash = opt('flash') ? .04 : .12; burst(f.x, f.y, '#f8f0d8', 5); S.fx.push({ x: f.x, y: f.y - 2, vx: 0, vy: 0, t: .14, eff: 1 }); pop(f.x - 4, f.y - 14, '' + n, '#f8f0d8');
    if (f.hp <= 0) { f.dead = true; sfx('kill'); killFx(f); onKill(f); return true; }
    const l = lv(SWORD, save.sx); knock(f, dx, dy, f.t === 'h' && l < 3 ? 40 : l >= 3 ? 170 : 110, .12); if (f.t === 'd') { f.mode = 'shell'; f.time = 1.5; } else if (f.mode !== 'walk') { f.mode = 'walk'; f.cd = 1; } sfx('hit'); return false;
  }
  function strike() {
    const b = swordBox(), l = lv(SWORD, save.sx), [dx, dy] = DIR[P.d], dmg = SWORD[l][1] + (P.combo === 3 ? Math.ceil(SWORD[l][1] * .3) : 0);
    for (const f of foes) {
      if (f.dead || f.born > 0 || P.hitSet.has(f) || L.calm === 'deep' || Math.abs(f.x - b.x) > b.rx + 6 || Math.abs(f.y - b.y) > b.ry + 6) continue;
      P.hitSet.add(f); S.freeze = .045; const front = 'mk'.includes(f.t) && DIR[f.d][0] === -dx && DIR[f.d][1] === -dy; // ムカデの正面は硬い
      if (hurtFoe(f, front ? Math.max(1, dmg >> 1) : dmg, dx, dy)) grow('sx', 3); else grow('sx', 1);
    }
    for (const B of bosses()) if (B.mode !== 'dead' && !P.hitSet.has(B) && Math.abs(B.x - b.x) < b.rx + (B.r || (B.t === 'A' ? 18 : 24)) && Math.abs(B.y - b.y) < b.ry + (B.r || (B.t === 'A' ? 18 : 24))) { P.hitSet.add(B); bossHit(B, dmg, b.x, b.y); if (S.mode !== 'play') return; }
    if (P.combo === 3 && !P.c3 && P.hitSet.size) { P.c3 = true; pop(P.x - 10, P.y - 26, '三連!', '#f8c850'); }
    const tx = Math.floor((P.x + dx * 12) / T), ty = Math.floor((P.y + dy * 12) / T), c = at(tx, ty);
    if (c === 'G' && !P.hitSet.has('G')) {
      P.hitSet.add('G'); spark(tx * T + 8, ty * T + 10); const r = L.rule;
      if (r && r.wind) { if (windOn()) { map[ty][tx] = 'g'; mapDirty = true; S.gates++; sfx('door'); if (S.gates >= r.n) showChest(); else say('風見が 回った', 1.5); } else { sfx('pick'); say('風が 止んでいる', 1.2); } }
      else if (r && r.code === 'RHYTHM') { sfx('guard'); S.rt.push(S.clock); if (S.rt.length > r.beat.length) S.rt.shift(); const ok = S.rt.length === r.beat.length && r.beat.slice(0, -1).every((b, i) => Math.abs(S.rt[i + 1] - S.rt[i] - (b + 1) * .25) < .24); pop(tx * T + 4, ty * T - 6, '♪', '#58a0c8'); if (ok) { sfx('levelUp'); showChest(); } }
      else {
        map[ty][tx] = 'g'; mapDirty = true; S.gates++; sfx('door'); S.shake = .15;
        if (boss && boss.t === 'W') { if (S.gates >= 2 && boss.mode !== 'dead') { boss.mode = 'open'; boss.time = 5; sfx('bossStun'); say('核が 干からびた! いまだ!', 2); } else say('水門が 閉じた。もう一つ!', 1.6); }
        else if (r && r.code === 'SWITCH') { if (S.gates >= r.n) showChest(); else say('水門が 一つ 閉じた', 1.6); }
      }
    }
    if (c === 'L' && !P.hitSet.has('L')) { P.hitSet.add('L'); map[ty][tx] = 'l'; mapDirty = true; sfx('lampOut'); burst(tx * T + 8, ty * T + 4, '#888c90', 8); if (L.rule && L.rule.code === 'LIGHT_ORDER') { const o = L.rule.order; if (o[S.order][0] === tx && o[S.order][1] === ty) { if (++S.order >= o.length) showChest(); else pop(tx * T + 4, ty * T, '' + S.order, '#f8c850'); } else { S.order = 0; map.forEach((q, y) => q.forEach((c, x) => { if (c === 'l') map[y][x] = 'L'; })); sfx('pick'); say('順が ちがう。灯が ひとりでに もどった', 2); } } if (L.rule && L.rule.code === 'PUT_OUT') { S.count++; if (S.count >= L.rule.n) showChest(); } }
  }
  function onKill(f) {
    S.kills++; st('kt'); meta.st.k = meta.st.k || {}; meta.st.k[f.name] = (meta.st.k[f.name] || 0) + 1; if (S.floor >= 80) sleepers.push({ name: f.name, x: f.x, y: f.y }); { const r0 = L.rule; if (r0 && (r0.code === 'NO_KILL' || r0.peace) && !S.done && !S.failed) { S.failed = true; sfx('lampOut'); say('静けさが やぶれた…', 2.5); } }
    if (S.floor < 90 && Math.random() < (has('I09') ? .35 : .15)) items.push(Object.assign({ k: 2 }, lost(f)));
    if (L.rule && L.rule.code === 'KILL_ORDER' && !S.done && !S.failed) { const left = foes.filter(o => !o.dead); if (f.t === L.rule.last && left.some(o => o.t !== L.rule.last)) { S.failed = true; sfx('lampOut'); say('どこかで 箱の気配が 消えた…', 2.5); } else if (!left.length && (!L.waves || S.wave >= L.waves.length)) showChest(); }
    const r = L.rule; if (r && r.code === 'KILL_EXACT' && f.t === r.t) { S.count++; if (S.count === r.n) showChest(); else if (S.count > r.n && chest && chest.on && !chest.open) { chest.on = false; S.failed = true; sfx('lampOut'); burst(chest.x, chest.y, '#784890', 16); say('宝の箱が やみに とけた…', 3); } }
  }
  function showChest() { if (!chest || chest.on || S.done || S.failed) return; chest.on = true; S.done = true; sfx('chestAppear'); burst(chest.x, chest.y, '#f8c850', 22); S.shake = .25; say('どこかで 箱の あらわれる音がした!', 3); }
  function give(id) { save.got[id] = 1; }
  function frontOf(ex, ey) { const [dx, dy] = DIR[P.d], m = Math.abs(ex) > Math.abs(ey) ? [Math.sign(ex), 0] : [0, Math.sign(ey) || 1]; const l = Math.hypot(ex, ey) || 1; return { m, front: P.guard && ((m[0] === dx && m[1] === dy) || (has('I20') && (ex * dx + ey * dy) / l > .26)) }; }
  function hurt(n, m, fire) {
    n = Math.max(1, Math.round(n * [.6, 1, 1.35][opt('hard')])); S.fs.dmg++; buzz(60); if (m[0] || m[1]) S.dirs.push({ x: m[0], y: m[1], t: .6 });
    if (fire && has('I04')) n = Math.ceil(n / 2); sfx('hurt'); P.inv = has('I36') ? 1.3 : .9; P.hurtT = .25; S.shake = .18; knock(P, -m[0], -m[1], has('I36') ? 60 : 120, .13); burst(P.x, P.y, '#b83030', 8); if (lv(SHIELD, save.gx) < 4) save.oil = Math.max(0, save.oil - (has('I19') ? 2 : 5)); S.freeze = .05;
    save.hp -= n; pop(P.x - 4, P.y - 18, '-' + n, '#e87820'); if (save.hp <= 0) die();
  }
  function block(n, dx, dy) { st('g'); buzz(25); if (P.turnT < .15) { st('j'); save.oil = Math.min(moil(), save.oil + 2); pop(P.x - 10, P.y - 34, 'JUST!', '#f8f0d8'); } S.fx.push({ x: P.x + dx * 12, y: P.y + dy * 12, vx: 0, vy: 0, t: .18, eff: 2 }); sfx('guard'); P.inv = .45; P.guardT = .18; spark(P.x + dx * 10, P.y + dy * 10); grow('gx', 2); knock(P, -dx, -dy, lv(SHIELD, save.gx) >= 1 ? 35 : 70, .1); if (n > 0) { save.hp -= n; pop(P.x - 4, P.y - 18, '-' + n, '#e87820'); if (save.hp <= 0) die(); } }
  function touch(f) {
    if (S.fs.t < 1 || L.calm || S.hush > 0 || f.ice > 0 || P.inv > 0 || f.dead || f.born > 0 || Math.abs(f.x - P.x) > 11 || Math.abs(f.y - P.y) > 11) return;
    const { m, front } = frontOf(f.x - P.x, f.y - P.y), [dx, dy] = DIR[P.d], l = lv(SHIELD, save.gx), rush = f.mode === 'charge';
    if (!front) return hurt(f.atk, m);
    knock(f, dx, dy, 120, .14); if (rush) { S.freeze = .04; f.mode = 'rest'; f.time = l >= 3 ? 1.5 : .8; pop(P.x - 14, P.y - 24, 'GUARD!', '#58a0c8'); const r = L.rule; if (r && r.code === 'GUARD_N' && f.t === r.t) guardCount(); }
    block(Math.max(rush ? 0 : 1, Math.round(f.atk * (1 - SHIELD[l][1])) - (rush ? 2 : 1)), dx, dy);
  }
  function guardCount() { S.count++; pop(P.x - 4, P.y - 34, S.count + '/' + L.rule.n, '#f8c850'); if (S.count >= L.rule.n && L.rule.t !== 'H') showChest(); }
  function die() { st('d'); meta.tries[S.floor] = (meta.tries[S.floor] || 0) + 1; saveMeta(); save.hp = 0; S.mode = 'over'; S.t = 0; Sound.stop(); sfx('gameover'); burst(P.x, P.y, '#f8c850', 24); }
  function moveKnock(o, r, dt) { if (o.kt <= 0) return false; o.kt -= dt; const nx = o.x + o.kx * dt, ny = o.y + o.ky * dt; if (!hits(nx, o.y, r)) o.x = nx; if (!hits(o.x, ny, r)) o.y = ny; return true; }
  function shoot(x, y, dx, dy, v, atk, kind, src, life) { shots.push({ x, y, vx: dx * v, vy: dy * v, atk, kind: kind || 0, t: life || 4, mine: false, src }); }
  function shotStep(dt) {
    shots = shots.filter(s => {
      s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt; const tx = Math.floor(s.x / T), ty = Math.floor(s.y / T), c = at(tx, ty);
      if (c === 'y' && !s.kind) ignite(tx, ty);
      if (c === 'U' && (s.kind === 0 || s.mine)) { melt(tx, ty); return false; }
      if (s.t <= 0 || (solid(c) && c !== '~' && !(c === 'Z'))) { if (s.t > 0) burst(s.x, s.y, s.mine ? '#58a0c8' : FD.shot[s.kind] || '#e87820', 5); return false; }
      if (Math.random() < .22) S.fx.push({ x: s.x - s.vx * .03 + rnd(3) - 1, y: s.y - s.vy * .03 + rnd(3) - 1, vx: -s.vx * .1, vy: -s.vy * .1, t: .18, col: s.mine ? '#58a0c8' : FD.shot[s.kind] || '#e87820' });
      if (s.mine) {
        for (const f of foes) if (!f.dead && !(f.born > 0) && Math.abs(f.x - s.x) < 10 && Math.abs(f.y - s.y) < 10) { hurtFoe(f, s.atk, Math.sign(s.vx), Math.sign(s.vy)); return false; }
        for (const b of bosses()) if (b.mode !== 'dead' && b.r && 'MSYG'.includes(b.t) && Math.hypot(b.x - s.x, b.y - s.y) < b.r + 6) { bossShot(b, s); return false; }
        return true;
      }
      if (S.mode === 'play' && P.inv <= 0 && Math.abs(s.x - P.x) < 8 && Math.abs(s.y - P.y) < 9) {
        const { m, front } = frontOf(-s.vx, -s.vy), r = L.rule;
        if (front) {
          const l = lv(SHIELD, save.gx); if (r && r.code === 'GUARD_N' && s.src && s.src.t === r.t) guardCount();
          if (has('I43') && s.kind === 5 && s.src && !s.src.dead) s.src.ice = 3;
          if (l >= 2 || P.turnT < .3) { const k = has('I24') ? 1.4 : 1; sfx('reflect'); spark(s.x, s.y); s.vx *= -1.1 * k; s.vy *= -1.1 * k; const o = s.src; if (o && !o.dead) { const a = Math.atan2(o.y - s.y, o.x - s.x), v = Math.hypot(s.vx, s.vy); s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; } s.mine = true; st('r'); if (++S.rstreak > 1) pop(P.x - 14, P.y - 40, S.rstreak + '連返し', '#58e8f8'); s.t = 3; s.atk = Math.round((l >= 4 ? 14 : 6 + Math.floor(S.floor / 12)) * k); P.guardT = .18; grow('gx', 2); if (r && r.code === 'REFLECT_N' && (r.kind === undefined || r.kind === s.kind)) { S.count++; pop(P.x - 4, P.y - 30, S.count + '/' + r.n, '#f8c850'); if (S.count >= r.n) showChest(); } return true; }
          block(0, DIR[P.d][0], DIR[P.d][1]); P.inv = .2; return false;
        }
        if (s.kind === 5 && S.frostT > 0) { burst(s.x, s.y, '#a8d8e8', 6); return false; }
        if (s.kind === 4) save.oil = Math.max(0, save.oil - 6);
        hurt(s.atk, m, s.kind < 2); if (s.kind === 5 && S.mode === 'play') P.chill = 1.2; return false;
      }
      return true;
    });
  }
  function melt(x, y) { map[y][x] = '#'; mapDirty = true; sfx('oil'); burst(x * T + 8, y * T + 12, '#a8d8e8', 14); stain(x, y + 1, 'wet'); const r = L.rule; if (r && r.code === 'SWITCH') { S.count++; if (S.count >= r.n) showChest(); else say('氷柱が 溶けた', 1.4); } }
  function ignite(x, y) { const k = x + ',' + y; if (at(x, y) !== 'y' || fire.has(k)) return; sfx('shoot'); const q = [[x, y]]; fire.set(k, 2.6); while (q.length) { const [a, b] = q.shift(); for (const [dx, dy] of DIR) { const n = (a + dx) + ',' + (b + dy); if (at(a + dx, b + dy) === 'y' && !fire.has(n)) { fire.set(n, 2.6); q.push([a + dx, b + dy]); } } } }
  // ---- 敵 ----
  const open = (x, y, f) => { const c = at(x, y); return (!solid(c) && c !== 'E' && c !== 'd' && c !== 'n' && c !== 'w' && !'I_zY*@j'.includes(c)) || (c === '%' && f && f.t === 'm'); };
  const can = (f, d) => open(f.tx + DIR[d][0], f.ty + DIR[d][1], f);
  function pickDir(f, straight) {
    if (f.t === 'm') { const turn = { 0: [2, 0, 3, 1], 1: [3, 1, 2, 0], 2: [1, 2, 0, 3], 3: [0, 3, 1, 2] }[f.d]; const d = turn.find(d => can(f, d)); if (d === undefined) return false; f.d = d; return true; } // 右手の壁に沿う
    const opts = [0, 1, 2, 3].filter(d => can(f, d)); if (!opts.length) return false;
    const back = f.d ^ 1, no = opts.filter(d => d !== back); if (straight && opts.includes(f.d) && Math.random() < .85) return true;
    let pool = no.length ? no : opts; if (f.t === 'f') { const away = pool.filter(d => (P.x - f.x) * DIR[d][0] + (P.y - f.y) * DIR[d][1] <= 0); if (away.length && Math.hypot(P.x - f.x, P.y - f.y) < 64) pool = away; }
    f.d = pool[rnd(pool.length)]; return true;
  }
  function walk(f, dist, straight) { // マスの中心から中心へ
    const gx = f.tx * T + 8, gy = f.ty * T + 8, dx = gx - f.x, dy = gy - f.y;
    if (Math.abs(dx) + Math.abs(dy) > dist) { if (Math.abs(dx) > .01) f.x += Math.sign(dx) * Math.min(dist, Math.abs(dx)); else f.y += Math.sign(dy) * Math.min(dist, Math.abs(dy)); return true; }
    f.x = gx; f.y = gy; if (straight === 'line') { if (!can(f, f.d)) return false; } else if (!pickDir(f, straight)) return true;
    f.tx += DIR[f.d][0]; f.ty += DIR[f.d][1]; return true;
  }
  function resnap(f) { f.tx = Math.floor(f.x / T); f.ty = Math.floor(f.y / T); }
  function sees(f, far) {
    const px = Math.floor(P.x / T), py = Math.floor(P.y / T), x = Math.floor(f.x / T), y = Math.floor(f.y / T); let dx = 0, dy = 0;
    if (px === x && py !== y) dy = Math.sign(py - y); else if (py === y && px !== x) dx = Math.sign(px - x); else return -1;
    const n = Math.abs(px - x) + Math.abs(py - y); if (n > (has('I40') ? far >> 1 : far)) return -1;
    for (let i = 1; i <= n; i++) if (!open(x + dx * i, y + dy * i)) return -1;
    return DIR.findIndex(d => d[0] === dx && d[1] === dy);
  }
  // スススライム: 2秒歩き、2秒で「短短短短」と脈打つ(1章の拍の手本)
  const pulsing = f => { const c = f.pulse % 4; return c >= 2 && (c - 2) % .5 < .25; };
  function foeStep(f, dt) {
    if (f.born > 0) { f.born -= dt; return; } if (f.ice > 0) { f.ice -= dt; return; } if (S.hush > 0) { f.pulse += dt; return; } if (L.calm) { f.pulse += dt; if (!pulsing(f) && 'sb1'.includes(f.t) && L.calm !== 'deep') walk(f, f.spd * .5 * dt, false); return; } if (f.flash > 0) f.flash -= dt; f.cd -= dt; f.pulse += dt;
    if (f.kt > 0) { moveKnock(f, 5, dt); if (f.kt <= 0) resnap(f); touch(f); return; }
    if (f.t === 's') { if (!pulsing(f)) walk(f, f.spd * dt, false); }
    else if (f.t === 'm') walk(f, f.spd * dt, false);
    else if (f.t === 'a') { const c = f.pulse % 2, v = c < .25 ? 64 : c < .5 ? 0 : c < 1.25 ? 92 : c < 1.5 ? 0 : c < 1.75 ? 64 : 0; if (v) walk(f, v * dt, true); } // 短・長・短
    else if (f.t === 'd') { if (f.mode === 'shell') { f.time -= dt; if (f.time <= 0) { f.mode = 'walk'; resnap(f); } } else walk(f, f.spd * dt, true); }
    else if (f.smash) {
      if (f.mode === 'ready') { f.time -= dt; if (f.time <= 0) { f.mode = 'rest'; f.time = .7; sfx('wallbreak'); S.shake = .2; const hx = f.x + DIR[f.d][0] * 14, hy = f.y + DIR[f.d][1] * 14; burst(hx, hy, '#888c90', 12); if (P.inv <= 0 && Math.abs(P.x - hx) < 14 && Math.abs(P.y - hy) < 14) { const { m, front } = frontOf(f.x - P.x, f.y - P.y); if (front) block(2, DIR[P.d][0], DIR[P.d][1]); else hurt(f.atk, m); if (S.mode !== 'play') return; } } }
      else if (f.mode === 'rest') { f.time -= dt; if (f.time <= 0) { f.mode = 'walk'; f.cd = 1; resnap(f); } }
      else { walk(f, f.spd * dt, true); const ex = P.x - f.x, ey = P.y - f.y; if (f.cd <= 0 && Math.abs(ex) + Math.abs(ey) < 30 && sees(f, 2) >= 0) { f.d = sees(f, 2); f.mode = 'ready'; f.time = 1; sfx('charge'); } }
    }
    else if (f.blink) {
      walk(f, f.spd * dt, true); if (f.cd <= 0 && Math.hypot(P.x - f.x, P.y - f.y) < 110) { f.cd = 4; const [bx, by] = DIR[P.d], x = Math.floor(P.x / T) - bx * 2, y = Math.floor(P.y / T) - by * 2; if (open(x, y) && open(x + bx, y + by)) { burst(f.x, f.y, '#784890', 10); f.x = x * T + 8; f.y = y * T + 8; resnap(f); f.d = P.d; f.born = .45; sfx('lampOut'); } }
    }
    else if (f.sh) {
      const q = f.sh;
      if (f.mode === 'ready') { f.time -= dt; if (f.time <= 0) { sfx('shoot'); if (q.all) for (const [a, b] of DIR) shoot(f.x, f.y, a, b, q.v, q.atk, q.kind, f, q.life); else shoot(f.x, f.y, DIR[f.d][0], DIR[f.d][1], q.v, q.atk, q.kind, f, q.life); if (--f.left > 0) f.time = .5; else { f.mode = 'walk'; f.cd = q.every; resnap(f); } } }
      else {
        if (f.bt) { let c = f.pulse % f.bt.reduce((a, b) => a + b[0], 0), v = 0; for (const [a, b] of f.bt) { if (c < a) { v = b; break; } c -= a; } if (v) walk(f, v * dt, true); } else walk(f, f.spd * dt, true);
        if (f.cd <= 0 && Math.hypot(P.x - f.x, P.y - f.y) < (q.near || 110)) { const s = sees(f, q.near ? 3 : 7), ex = P.x - f.x, ey = P.y - f.y; if (s >= 0 || (q.all && !q.near)) { f.d = s >= 0 ? s : Math.abs(ex) > Math.abs(ey) ? (ex < 0 ? 2 : 3) : (ey < 0 ? 1 : 0); f.mode = 'ready'; f.time = q.ready; f.left = q.n || 1; } }
      }
    }
    else if (f.bt) { let c = f.pulse % f.bt.reduce((a, b) => a + b[0], 0), v = 0; for (const [a, b] of f.bt) { if (c < a) { v = b; break; } c -= a; } if (v) walk(f, v * dt, true); }
    else if (f.t === 'k') walk(f, f.spd * dt, true);
    else if (f.t === 'f') {
      if (f.mode === 'ready') { f.time -= dt; if (f.time <= 0) { f.mode = 'walk'; f.cd = 3; sfx('shoot'); shoot(f.x, f.y, DIR[f.d][0], DIR[f.d][1], 80, 8 + Math.floor(S.floor / 14), 0, f); resnap(f); } }
      else { walk(f, f.spd * dt, true); if (f.cd <= 0 && Math.hypot(P.x - f.x, P.y - f.y) < 110) { const ex = P.x - f.x, ey = P.y - f.y, s = sees(f, 7); f.d = s >= 0 ? s : Math.abs(ex) > Math.abs(ey) ? (ex < 0 ? 2 : 3) : (ey < 0 ? 1 : 0); f.mode = 'ready'; f.time = .5; } }
    }
    else if (f.mode === 'walk') { walk(f, f.spd * dt, true); if (f.cd <= 0) { const d = sees(f, 5); if (d >= 0 && Math.abs(f.x - (f.tx * T + 8)) + Math.abs(f.y - (f.ty * T + 8)) < 3) { f.x = f.tx * T + 8; f.y = f.ty * T + 8; f.d = d; f.mode = 'ready'; f.time = f.ready; sfx('charge'); } } }
    else if (f.mode === 'ready') { f.time -= dt; if (f.time <= 0) { f.mode = 'charge'; f.time = 1.1; } }
    else if (f.mode === 'charge') { f.time -= dt; if (!walk(f, f.rush * dt, 'line') || f.time <= 0) { f.mode = 'rest'; f.time = .6; } }
    else { f.time -= dt; if (f.time <= 0) { f.mode = 'walk'; f.cd = 1.2; resnap(f); } }
    touch(f);
  }

  // ---- ボス ----
  const pillars = () => map.flat().filter(c => c === 'T').length;
  function bossHitWall(x, y, r) { for (const a of [-r, 0, r]) for (const b of [-r, 0, r]) { const tx = Math.floor((x + a) / T), ty = Math.floor((y + b) / T), c = at(tx, ty); if (solid(c)) return { c, tx, ty }; } return null; }
  function bossTouch(b, r, atk) {
    if (S.hush > 0 || P.inv > 0 || Math.abs(b.x - P.x) > r + 5 || Math.abs(b.y - P.y) > r + 6) return;
    const { m, front } = frontOf(b.x - P.x, b.y - P.y); if (front) { const l = lv(SHIELD, save.gx); block(Math.max(1, Math.round(atk * (1 - SHIELD[l][1])) - 3), DIR[P.d][0], DIR[P.d][1]); knock(P, -m[0], -m[1], 150, .16); pop(P.x - 14, P.y - 24, 'GUARD!', '#58a0c8'); S.freeze = .05; return true; } else { hurt(atk, m); if (S.mode === 'play') knock(P, -m[0], -m[1], 160, .18); }
  }
  function bossStep(b, dt) {
    b.anim += dt; if (b.flash > 0) b.flash -= dt; if (b.mode === 'dead') return; b.time -= dt;
    const ex = P.x - b.x, ey = P.y - b.y;
    if (BOSS2.includes(b.t)) return bossMore(b, dt, ex, ey);
    if (b.t === 'A') {
      if (ex) b.face = ex < 0 ? -1 : 1;
      if (b.mode === 'idle') { const n = Math.hypot(ex, ey) || 1, nx = b.x + ex / n * 32 * dt, ny = b.y + ey / n * 32 * dt; if (!bossHitWall(nx, b.y, 14)) b.x = nx; if (!bossHitWall(b.x, ny, 14)) b.y = ny; if (b.time <= 0) { b.mode = 'ready'; b.time = 1; sfx('charge'); if (Math.abs(ex) > Math.abs(ey)) { b.dx = Math.sign(ex); b.dy = 0; } else { b.dx = 0; b.dy = Math.sign(ey) || 1; } } }
      else if (b.mode === 'ready') { if (b.time <= 0) { b.mode = 'charge'; b.time = 3; if (b.hp <= b.mhp / 2) { sfx('shoot'); for (const a of [-.5, 0, .5]) { const t = Math.atan2(ey, ex) + a; shoot(b.x, b.y, Math.cos(t), Math.sin(t), 72, 7); } } } }
      else if (b.mode === 'charge') {
        const nx = b.x + b.dx * 112 * dt, ny = b.y + b.dy * 112 * dt, h = bossHitWall(nx + b.dx * 2, ny + b.dy * 2, 15);
        if (Math.random() < .5) S.fx.push({ x: b.x - b.dx * 14 + rnd(12) - 6, y: b.y + 18, vx: -b.dx * 20 + rnd(20) - 10, vy: -rnd(14), t: .4, col: '#8a7a68' });
        if (h) {
          S.shake = .35; if (h.c === 'T') { map[h.ty][h.tx] = 't'; mapDirty = true; sfx('bossStun'); burst(h.tx * T + 8, h.ty * T, '#787c72', 26); b.mode = 'stun'; b.time = 3; say('柱が くずれた! 背の炉が ひらいた!', 2.5); }
          else { sfx('wallbreak'); b.mode = pillars() ? 'idle' : 'stun'; b.time = 1.4; }
        } else { b.x = nx; b.y = ny; }
      } else if (b.mode === 'stun' && b.time <= 0) { b.mode = 'idle'; b.time = 1.6; }
      if (b.mode !== 'stun') bossTouch(b, 14, b.mode === 'charge' ? 10 : 6);
    } else if (b.t === 'W') {
      // 潮汲み: 吸う→津波(すき間か盾で)→休み。両脇の水門を閉じると干からびる
      if (b.mode === 'suck') {
        const n = Math.hypot(ex, ey) || 1; if (P.kt <= 0 && n > 40) { const nx = P.x - ex / n * 20 * dt, ny = P.y - ey / n * 20 * dt; if (!hits(nx, P.y, 6)) P.x = nx; if (!hits(P.x, ny, 6)) P.y = ny; }
        if (Math.random() < .5) { const a = Math.random() * 6.28; S.fx.push({ x: b.x + Math.cos(a) * 46, y: b.y + Math.sin(a) * 46, vx: -Math.cos(a) * 60, vy: -Math.sin(a) * 60, t: .5, col: '#58a0c8' }); }
        if (b.time <= 0) {
          b.mode = 'wave'; b.time = 2; sfx('wallbreak'); S.shake = .3; const gap = 2 + rnd(6), N = 13;
          for (let i = 0; i < N; i++) { if (Math.abs(i - gap) <= 1 || Math.abs(N - 1 - gap - i) <= 1) continue; const t = Math.PI * (.04 + .92 * i / (N - 1)); shoot(b.x + Math.cos(t) * 26, b.y + Math.sin(t) * 26, Math.cos(t), Math.sin(t), 70, 6, 2); }
          if (b.hp < b.mhp / 2) for (let i = 0; i < 6; i++) { const t = Math.PI + Math.PI * i / 5; shoot(b.x + Math.cos(t) * 26, b.y + Math.sin(t) * 26, Math.cos(t), Math.sin(t), 56, 6, 2); }
        }
      } else if (b.mode === 'wave') { if (b.time <= 0) { b.mode = 'lull'; b.time = 1.8; } }
      else if (b.mode === 'lull') { if (b.time <= 0) { b.mode = 'suck'; b.time = b.hp < b.mhp / 2 ? 1.8 : 2.5; sfx('charge'); } }
      else if (b.mode === 'open' && b.time <= 0) { b.mode = 'lull'; b.time = 1; S.gates = 0; map.forEach((r, y) => r.forEach((c, x) => { if (c === 'g') map[y][x] = 'G'; })); mapDirty = true; say('水門が ひとりでに 開いた', 1.6); }
    } else {
      // 油槽番: 熱風(押し出し+油弾)→ 向きを止めて息をつく → 背の弁をツルハシで開けると弱点
      if (b.mode === 'wind') {
        b.d = Math.abs(ex) > Math.abs(ey) ? (ex < 0 ? 2 : 3) : (ey < 0 ? 1 : 0); const n = Math.hypot(ex, ey) || 1; if (n < 110 && P.kt <= 0) { const nx = P.x + ex / n * 34 * dt, ny = P.y + ey / n * 34 * dt; if (!hits(nx, P.y, 6)) P.x = nx; if (!hits(P.x, ny, 6)) P.y = ny; }
        if (Math.random() < .6) { const a = Math.random() * 6.28; S.fx.push({ x: b.x + Math.cos(a) * 26, y: b.y + Math.sin(a) * 26, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, t: .5, col: rnd(2) ? '#e87820' : '#7c452a' }); }
        b.shot -= dt; if (b.shot <= 0) { b.shot = b.hp < b.mhp / 2 ? .7 : 1; sfx('shoot'); const t = Math.atan2(ey, ex); shoot(b.x + Math.cos(t) * 28, b.y + Math.sin(t) * 28, Math.cos(t), Math.sin(t), 72, 7, 1); }
        if (b.time <= 0) { b.mode = 'lull'; b.time = 3; say('熱風が やんだ! 背へ まわれ!', 1.6); }
      } else if (b.mode === 'lull') { if (b.time <= 0) { b.mode = 'wind'; b.time = 2.4; b.shot = .5; } }
      else if (b.mode === 'open' && b.time <= 0) { b.mode = 'wind'; b.time = 2.4; b.shot = .5; }
    }
  }
  function valve(b) { const [dx, dy] = DIR[b.d]; return { x: b.x - dx * 24, y: b.y - dy * 24 }; }
  // 3章から先のボス。mode: idle ready charge(攻撃) stun/open(弱点が出る) dead
  const BOSS2 = 'HJQaNMSYFKGX', unit = (x, y) => { const n = Math.hypot(x, y) || 1; return [x / n, y / n]; };
  const ring = (b, n, v, atk, kind, off) => { for (let i = 0; i < n; i++) { const a = (off || 0) + i / n * 6.283; shoot(b.x + Math.cos(a) * b.r, b.y + Math.sin(a) * b.r, Math.cos(a), Math.sin(a), v, atk, kind, b); } };
  const aim = (b, v, atk, kind, off) => { const a = Math.atan2(P.y - b.y, P.x - b.x) + (off || 0); sfx('shoot'); shoot(b.x + Math.cos(a) * b.r, b.y + Math.sin(a) * b.r, Math.cos(a), Math.sin(a), v, atk, kind, b); };
  const slide = (b, vx, vy, dt, r) => { let h = null; const nx = b.x + vx * dt, ny = b.y + vy * dt; if (!bossHitWall(nx, b.y, r)) b.x = nx; else h = 1; if (!bossHitWall(b.x, ny, r)) b.y = ny; else h = h || 2; return h; };
  const dragP = (vx, vy, dt) => { if (P.kt > 0) return; const nx = P.x + vx * dt, ny = P.y + vy * dt; if (!hits(nx, P.y, 6)) P.x = nx; if (!hits(P.x, ny, 6)) P.y = ny; };
  function weaken(b, t, msg) { b.mode = 'open'; b.time = t; sfx('bossStun'); S.shake = .3; S.freeze = .08; burst(b.x, b.y, '#f8c850', 22); if (msg) say(msg, 2); }
  const isOpen = b => b.mode === 'stun' || b.mode === 'open' || (b.t === 'K' && b.mode === 'lull');
  function bossHit(b, dmg, x, y) {
    const op = isOpen(b); let n = op ? dmg : 1; if (!op && 'KFX'.includes(b.t)) n = 0; if (b.t === 'K' && !op && b.time < 2.4) S.way = false; if (b.t === 'a' && map.some(r => r.includes('L')) && n > 1) n = Math.ceil(n / 2);
    b.flash = .1; S.freeze = .04; if (b.t === 'S') b.last = 'sword'; if (b.t === 'X') n = Math.min(n, Math.max(0, b.hp - b.mhp * (1 - .25 * b.cut)));
    b.hp -= n; pop(x - 4, y - 12, n ? '' + n : 'カン', op ? '#f8c850' : '#888c90'); if (op) { sfx('hit'); burst(x, y, '#f04838', 8); grow('sx', 1); } else { sfx('bossHit'); spark(x, y); } if (b.hp <= 0) bossDown(b);
  }
  function bossShot(b, s) { // 返した弾
    b.flash = .15; sfx('bossHit'); burst(s.x, s.y, '#f8f0d8', 12); S.freeze = .05; if (b.mode === 'open' || b.mode === 'stun') { b.hp -= s.atk; b.last = 'shot'; if (b.hp <= 0) bossDown(b); return; }
    if (b.t === 'S') { const n = 20 + s.atk; b.hp -= n; b.last = 'shot'; pop(b.x - 6, b.y - 20, '' + n, '#58a0c8'); if (b.hp <= 0) return bossDown(b); b.mode = 'stun'; b.time = 2.2; sfx('bossStun'); return; }
    b.shell++; pop(b.x - 6, b.y - 24, 'ピシッ', '#a8d8e8'); if (b.shell >= (b.t === 'Y' ? 2 : 3)) { b.shell = 0; weaken(b, 5.5, { M: '殻が 割れた! いまだ!', Y: '氷殻が 砕けた! 尾を たたけ!', G: '軸が 止まった! いまだ!' }[b.t]); }
  }
  function bossMore(b, dt, ex, ey) {
    if (S.hush > 0) return; if (ex) b.face = ex < 0 ? -1 : 1; const [ux, uy] = unit(ex, ey), far = Math.hypot(ex, ey), low = b.hp < b.mhp / 2, t0 = () => b.time <= 0, set = (m, t) => { b.mode = m; b.time = t; };
    if (isOpen(b) && b.t !== 'K') { if (t0()) { if (b.t === 'J') S.qs.clear(); if (b.t === 'Q') { L.map.forEach((r, y) => [...r].forEach((c, x) => { if (c === ';') map[y][x] = ';'; })); say('根が また 伸びた', 1.5); } if (b.t === 'a' && b.lampT === undefined) b.lampT = 0; set('idle', 1.4); mapDirty = true; } return; }
    switch (b.t) {
      case 'H': { // 時守: 突進を盾で受けると怯む
        if (b.mode === 'idle') { if (far > 48) slide(b, ux * 36, uy * 36, dt, 12); else if (far < 30) slide(b, -ux * 40, -uy * 40, dt, 12); if (t0()) { set('ready', .7); sfx('charge'); if (Math.abs(ex) > Math.abs(ey)) { b.dx = Math.sign(ex); b.dy = 0; } else { b.dx = 0; b.dy = Math.sign(ey) || 1; } } }
        else if (b.mode === 'ready') { if (t0()) set('charge', 2.2); }
        else if (slide(b, b.dx * 128, b.dy * 128, dt, 12) || t0()) { sfx('wallbreak'); set('idle', low ? .9 : 1.4); }
        const ch = b.mode === 'charge'; if (bossTouch(b, 12, ch ? b.atk : 7) && ch) { set('stun', 2.6); sfx('bossStun'); say('時守が ひるんだ! いまだ!', 1.5); const r = L.rule; if (r && r.t === 'H' && !S.done) guardCount(); } return; }
      case 'J': { // 刻み機: 長短短の波。四隅の床の歯車をすべて踏むと逆回転
        b.shot -= dt; const seq = [.5, .5, 1.6]; b.i = b.i || 0; if (b.shot <= 0) { sfx('bossHit'); b.mode = 'charge'; const n = 12, g0 = rnd(n); for (let i = 0; i < n; i++) if ((i - g0 + n) % n > 2) { const a = i / n * 6.283; shoot(b.x + Math.cos(a) * 26, b.y + Math.sin(a) * 26, Math.cos(a), Math.sin(a), b.i % 3 === 0 ? 72 : 56, 7, 2, b); } b.shot = seq[b.i++ % 3] * (low ? 1 : 1.2); } else if (b.shot < .3) b.mode = 'ready'; else b.mode = 'idle';
        const c = at(Math.floor(P.x / T), Math.floor(P.y / T)), k = Math.floor(P.x / T) + ',' + Math.floor(P.y / T); if (c === 'q' && !S.qs.has(k)) { S.qs.add(k); sfx('door'); mapDirty = true; pop(P.x - 8, P.y - 20, S.qs.size + '/4', '#f8c850'); if (S.qs.size >= 4) { shots = []; weaken(b, 6.5, '振り子が 逆に まわった! いまだ!'); } } return; }
      case 'Q': { // 煤払い: 吸う→胞子。四本の根を断つと吸気口が開く
        if (b.mode === 'idle') { if (far > 44) dragP(-ux * 22, -uy * 22, dt); if (t0()) { set('ready', .6); sfx('charge'); } }
        else if (b.mode === 'ready') { if (t0()) { set('charge', 1.2); ring(b, low ? 10 : 8, 58, 9, 4, Math.random()); sfx('shoot'); } }
        else if (t0()) set('idle', 2.2);
        if (!map.some(r => r.includes(';'))) weaken(b, 7, '根が 断たれた! 吸気口が 開いた!'); return; }
      case 'a': { // 双子の炉守: 中央の燭台が燃えている間は硬い。しばらくすると灯がもどる
        if (b === boss && b.mode !== 'dead' || (twin === b && boss.mode === 'dead')) { S.lampT = (S.lampT || 0) + dt; if (!map.some(r => r.includes('L'))) { if (S.lampT > 22) { S.lampT = 0; map.forEach((r, y) => r.forEach((c, x) => { if (c === 'l') { map[y][x] = 'L'; mapDirty = true; say('中央の燭台が また 燃えた', 1.6); } })); } } else S.lampT = 0; }
        if (b.mode === 'idle') { if (far > 52) slide(b, ux * 30, uy * 30, dt, 14); else if (far < 36) slide(b, -ux * 30, -uy * 30, dt, 14); if (t0()) { set('ready', .9); sfx('charge'); if (Math.abs(ex) > Math.abs(ey)) { b.dx = Math.sign(ex); b.dy = 0; } else { b.dx = 0; b.dy = Math.sign(ey) || 1; } } }
        else if (b.mode === 'ready') { if (t0()) { set('charge', 3); if (low) aim(b, 72, 10, 0); } }
        else { const h = bossHitWall(b.x + b.dx * 4, b.y + b.dy * 4, 15); if (h) { S.shake = .3; if (h.c === 'T') { map[h.ty][h.tx] = 't'; mapDirty = true; burst(h.tx * T + 8, h.ty * T, '#787c72', 20); } sfx('bossStun'); set('stun', h.c === 'T' ? 3 : 2); } else { b.x += b.dx * 112 * dt; b.y += b.dy * 112 * dt; } }
        bossTouch(b, 14, b.mode === 'charge' ? b.atk : 8); return; }
      case 'N': { // 大鍛冶: 大槌を正面の盾ではじく
        if (b.mode === 'idle') { if (far > 34) slide(b, ux * 30, uy * 30, dt, 20); b.shot -= dt; if (b.shot <= 0 && far > 60) { b.shot = low ? 1 : 1.5; aim(b, 84, 12, 0); } if (t0() && far < 56) { set('ready', low ? .75 : .95); sfx('charge'); } else if (b.time < -3) { b.time = 1; ring(b, 8, 64, 10, 0, Math.random()); sfx('shoot'); } }
        else if (b.mode === 'ready') { if (t0()) { set('charge', .7); sfx('wallbreak'); S.shake = .4; if (far < 62 && P.inv <= 0) { const { m, front } = frontOf(b.x - P.x, b.y - P.y); if (front) { block(1, DIR[P.d][0], DIR[P.d][1]); if (S.mode === 'play') weaken(b, 4.2, '大槌を はじいた! 胸の炉心だ!'); return; } hurt(b.atk, m); if (S.mode !== 'play') return; } if (low) ring(b, 8, 70, 10, 0, .4); } }
        else if (t0()) set('idle', 1.4); return; }
      case 'M': { // 集光眼: 光線を返して殻を割る
        if (b.mode === 'idle') { b.ph = (b.ph || 0) + dt * .6; b.x += (b.hx + Math.cos(b.ph) * 60 - b.x) * dt * 1.5; b.y += (b.hy + Math.sin(b.ph * 2) * 22 - b.y) * dt * 1.5; if (t0()) { set('ready', 1.1); sfx('charge'); } }
        else if (b.mode === 'ready') { if (t0()) { set('charge', 1.7); b.shot = 0; b.n = 3; } }
        else { b.shot -= dt; if (b.n && b.shot <= 0) { b.n--; b.shot = .55; aim(b, low ? 150 : 128, 14, 3); } if (t0()) set('idle', low ? 1.2 : 1.8); }
        bossTouch(b, 16, 9); return; }
      case 'S': { // 冷気番: 返した冷気弾で凍る
        if (b.mode === 'idle') { const s = far < 70 ? -1 : 1; slide(b, ux * 34 * s + uy * 18 + (b.hx - b.x) * .6, uy * 34 * s - ux * 18 + (b.hy - b.y) * .6, dt, 12); if (t0()) { set('ready', .7); sfx('charge'); } }
        else if (b.mode === 'ready') { if (t0()) { set('charge', .6); for (const o of low ? [-.35, 0, .35] : [0]) aim(b, 96, 13, 5, o); } }
        else if (t0()) set('idle', 1.1); bossTouch(b, 12, 8); return; }
      case 'Y': { // 霜柱: 滑って来て、冷気弾。二度返すと殻が砕ける
        if (b.mode === 'idle') { if (far > 52) slide(b, ux * 26, uy * 26, dt, 16); else if (far < 36) slide(b, -ux * 30, -uy * 30, dt, 16); if (t0()) { set('ready', .7); b.rush = !b.rush; sfx('charge'); if (Math.abs(ex) > Math.abs(ey)) { b.dx = Math.sign(ex); b.dy = 0; } else { b.dx = 0; b.dy = Math.sign(ey) || 1; } } }
        else if (b.mode === 'ready') { if (t0()) { if (b.rush) set('charge', 1.6); else { set('shot', .8); for (const o of low ? [-.5, -.25, 0, .25, .5] : [-.3, 0, .3]) aim(b, 92, 15, 5, o); } } }
        else if (b.mode === 'charge') { if (slide(b, b.dx * 130, b.dy * 130, dt, 16) || t0()) { sfx('wallbreak'); S.shake = .2; set('idle', 1); } }
        else if (t0()) set('idle', low ? 1 : 1.5);
        bossTouch(b, 17, b.mode === 'charge' ? b.atk : 9); return; }
      case 'F': { // 帳簿機: 三つの棚のうち、影を落とす本物の留め金をツルハシで砕く
        b.spots = b.spots || [[4, 5], [9, 4], [14, 5]].map(([x, y]) => ({ x: x * T + 8, y: y * T + 8 }));
        if (b.mode === 'idle') { if (t0()) { b.real = rnd(3); b.x = b.spots[b.real].x; b.y = b.spots[b.real].y; set('ready', 7); b.shot = 1; sfx('lampOut'); b.spots.forEach(p => burst(p.x, p.y, '#784890', 10)); } }
        else if (b.mode === 'ready') { b.shot -= dt; if (b.shot <= 0) { b.shot = low ? .75 : 1.1; const p = b.spots[rnd(3)], a = Math.atan2(P.y - p.y, P.x - p.x); sfx('shoot'); shoot(p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 20, Math.cos(a), Math.sin(a), 82, 13, 6, b); } if (t0()) set('idle', .8); }
        for (const p of b.spots) { const q = { x: p.x, y: p.y, t: 'F' }; bossTouch(q, 14, 9); if (S.mode !== 'play') return; } return; }
      case 'K': { // 風守: 風の間は通じない。凪だけ斬れる
        if (b.mode === 'idle') set('wind', 3); if (b.mode === 'wind') { b.ph = b.ph || rnd(4); if (!anchored()) dragP(DIR[b.ph][0] * 46, DIR[b.ph][1] * 46, dt); if (far > 46) slide(b, ux * 44, uy * 44, dt, 12); if (Math.random() < .6) S.fx.push({ x: P.x + rnd(120) - 60, y: P.y + rnd(90) - 45, vx: DIR[b.ph][0] * 120, vy: DIR[b.ph][1] * 120, t: .4, col: '#a8d8e8' }); b.shot -= dt; if (b.shot <= 0) { b.shot = 1.3; aim(b, 90, 14, 8); } if (t0()) { set('lull', low ? 2.2 : 2.8); say('風が 凪いだ', 1); } }
        else if (b.mode === 'lull') { if (t0()) { set('wind', 3); b.ph = rnd(4); sfx('charge'); } return; }
        bossTouch(b, 12, b.atk); return; }
      case 'G': { // 風見翼: 柱の陰で強風をしのぎ、羽根を三度返す
        if (b.mode === 'idle') { if (t0()) { set('ready', 2.6); sfx('charge'); say('強風だ! 柱の陰か 錨で しのげ', 1.4); } }
        else if (b.mode === 'ready') { let wall = false; for (let y = Math.floor(P.y / T) - 1; y > 3; y--) if (at(Math.floor(P.x / T), y) === 'T') wall = true; if (!wall && !anchored()) dragP(0, 92, dt); if (Math.random() < .8) S.fx.push({ x: P.x + rnd(160) - 80, y: P.y + rnd(80) - 70, vx: 0, vy: 150, t: .4, col: '#a8d8e8' }); if (t0()) { set('charge', 3); b.shot = .2; } }
        else { b.shot -= dt; if (b.shot <= 0) { b.shot = low ? .55 : .75; aim(b, 96, 15, 8, (Math.random() - .5) * .3); } if (t0()) set('idle', 1); }
        bossTouch(b, 24, 10); return; }
      case 'X': { // 遮光殻: 回転→弾→止まる(留め金が出る。Bのツルハシで砕く)
        if (b.mode === 'idle') set('ready', 3.6);
        if (b.mode === 'ready') { b.shot -= dt; b.ph = (b.ph || 0) + dt * 1.4; if (b.shot <= 0) { b.shot = .32; sfx('bossHit'); for (const o of low ? [0, 2.094, 4.189] : [0, 3.142]) shoot(b.x + Math.cos(b.ph + o) * 28, b.y + Math.sin(b.ph + o) * 28, Math.cos(b.ph + o), Math.sin(b.ph + o), 70, 14, 7, b); } if (t0()) { set('charge', 2.4); b.shot = .3; } }
        else if (b.mode === 'charge') { b.shot -= dt; if (b.shot <= 0) { b.shot = .7; for (const o of [-.3, 0, .3]) aim(b, 88, 14, 2, o); } if (t0()) { set('lull', 5); say('回転が 止まった。留め金を 砕け!', 1.8); } }
        else if (b.mode === 'lull' && t0()) set('ready', 3);
        if (b.mode !== 'lull') bossTouch(b, 26, b.mode === 'ready' ? b.atk : 8); return; }
    }
  }
  const clasps = b => [[0, 30], [-30, 0], [0, -30], [30, 0]].map(([x, y], i) => ({ x: b.x + x, y: b.y + y, i }));
  function bossTool(dx, dy) { // Bで道具を当てる。効いたら true
    const fx = P.x + dx * 12, fy = P.y + dy * 12;
    for (const b of bosses()) {
      if (b.t === 'F' && b.mode === 'ready') { const i = b.spots.findIndex(p => Math.hypot(p.x - fx, p.y - fy) < 30); if (i >= 0) { P.pickT = .32; if (i === b.real) weaken(b, 5, '留め金が 砕けた! いまだ!'); else { sfx('reflect'); say('手ごたえがない。影が なかった…', 1.5); const p = b.spots[i]; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; shoot(p.x, p.y, Math.cos(a), Math.sin(a), 76, 11, 6, b); } b.time = .3; } return true; } }
      if (b.t === 'X' && b.mode === 'lull') { const c = clasps(b).find(c => !((b.mask || 0) >> c.i & 1) && Math.hypot(c.x - fx, c.y - fy) < 20); if (c) { P.pickT = .32; b.mask = (b.mask || 0) | 1 << c.i; b.cut++; sfx('wallbreak'); burst(c.x, c.y, '#c8a050', 24); weaken(b, 5.5, '留め金が 外れた! あと ' + (4 - b.cut) + 'つ'); return true; } }
    }
    return false;
  }
  function bossDown(b) {
    b = b || boss; b.mode = 'dead'; b.hp = 0; shots = []; S.shake = .8; S.freeze = .25; sfx('bossDie'); for (let i = 0; i < 4; i++) burst(b.x + rnd(30) - 15, b.y + rnd(30) - 15, i % 2 ? '#f8c850' : '#e87820', 14);
    if (b.t === 'a' && map.some(r => r.includes('L'))) S.way = false;
    if (alive()) { say('一体が しずかに とまった…', 2); return; }
    { const k = S.floor + 1; meta.st.bw = meta.st.bw || {}; meta.st.bw[k] = 1; if (!S.fs.dmg) { meta.st.bn = meta.st.bn || {}; meta.st.bn[k] = 1; } checkMedals(); buzz(200); }
    say([BOSS[b.t][0] + 'は しずかに とまった…'].concat(bossData() ? [bossData()[2]] : []), 5); Sound.stop(); S.opened = true; const r = L.rule;
    if (r && r.code === 'BOSS_WAY') { const ok = { A: () => pillars() > 0, a: () => S.way, S: () => b.last === 'shot', K: () => S.way }[b.t](); if (ok) showChest(); else { S.failed = true; say(['しずかに とまった…', '(しるしは 応えなかった)'], 4); } }
    if (r && r.code === 'GUARD_N' && r.t === 'H' && S.count >= r.n) showChest();
    if (L.ev) S.evT = 2.4; if (!L.rhythm && S.floor !== 99) openDoor();
  }
  // ---- 一枚絵の場面と結末 ----
  const evCache = {}; function evImg(n) { if (!evCache[n]) { evCache[n] = new Image(); evCache[n].src = 'assets/' + n + '.png'; } return evCache[n]; }
  function startScene(img, pages, done) { S.mode = 'scene'; S.t = 0; held.length = 0; S.sc = { pages: pages.map(p => Array.isArray(p[0]) ? p : [p, img]), i: 0, done }; S.sc.pages.forEach(p => evImg(p[1])); }
  const SCENES = {
    50: [['大鍛冶は 眠るように とまった。', '壁には 剣と盾と同じ工具が ならぶ。', 'これは 武器では なかったのだ。'], ['剣は 煤落とし。盾は 遮光板。', '柄に 小さく 父の名が 刻まれていた。']],
    55: [['正面から 光をとおすと', '雲の切れ間に 空がのぞいた。', '父は ここで 空を見たのだろうか。'], ['歯車の音が スライムの脈と 同じだ。', '塔は ひとつの拍で 動いている。']],
    75: [['父の机。古いランプ、図面、日誌。', '「一人では 炉と覆いを 同時に扱えぬ。', '　だから 仕掛けを残す」'], ['「満ち引きする水は 海の水だ。', '　この地は 海に浮かぶ 島なのだ」'], ['「レン。灯りを 伏せることを 恐れるな。', '　暗くしてはじめて 見えるものがある」']],
    80: [['棚から 信号の絵表が 広がった。', '「絶えぬ光は 近づくな。', '　刻む光は ここに生きている」'], ['百年 人々は 寒さを恐れ', '灯を 点けっぱなしに していた。', '迎えの船を 追い返していたのだ。'], ['魔物は 拍を忘れないための 番人。', '点けっぱなしの灯を持つ 者を', '止めに 来ていただけだった。']],
    90: [['はじめて見る 外。', '塔は 海に浮かぶ島に 立っていた。', '霧の果てに 水平線がある。'], ['その上で ちいさな点が', '百年 待ち続けている。']]
  };
  function finale() { startScene('ev_100', [['覆いが ひらき 始まりの炉が あらわれた。', '錆びた歯車が 手の中で かるくなる。', '父の仕掛けが まだ 生きている。']], () => { S.mode = 'choice'; S.t = 0; S.pick = 0; S.msgT = 0; }); }
  function normalEnd() {
    meta.st.ne = 1; checkMedals();
    save.normal = true; save.cleared = true;
    startScene('ev_n1', [[['炉は 最大に 燃え上がった。', '村は 赤銅の光に つつまれ', '人々は 手をとりあって よろこんだ。'], 'ev_n1'], [['けれど 水平線で待っていた 灯りが', '一つ、また一つと 遠ざかっていく。'], 'ev_n2'], [['——絶えぬ光は 近づくな。', '答えは まだ 塔の中に ある。'], 'ev_n2']], () => { writeSave(94); S.mode = 'staff'; S.t = 0; S.good = false; });
  }
  const SCORE = [[1, 1, 1, 1], [1, 3, 1], [3, 1, 1], [1, 1, 3], [3, 3], [3, 3], [1, 1, 3], [3, 1, 1], [1, 3, 1], [1, 1, 1, 1]];
  function startScore() { S.mode = 'score'; S.bar = 0; Sound.stop(); const next = () => { if (S.bar >= 10) return trueEnd(); S.beat = { t: -1.4, i: 0, bad: 0, hit: [], win: 0, seq: SCORE[S.bar], done: () => { S.bar++; next(); } }; }; next(); }
  function trueEnd() {
    meta.st.te = 1; checkMedals();
    save.trueEnd = true; save.cleared = true; S.beat = null;
    startScene('ev_t1', [[['レンは 覆いを動かし 光を刻んだ。', '塔で 覚えた 十の小節を。'], 'ev_t1'], [['霧の向こうに 灯りが ともる。', '一つ、二つ……十。', '百年ぶりの 返事だった。'], 'ev_t2'], [['朝。霧が晴れ 船が来る。', '番人たちも 岸にならび', 'しずかに 四つの拍を 刻んでいた。'], 'ev_t3']], () => { writeSave(99); startMovie('ed', () => { S.mode = 'staff'; S.t = 0; S.good = true; }); });
  }
  const STAFF0 = () => ['', '遊んだ時間 ' + Math.floor((meta.st.tm || 0) / 60) + '分', '倒れた数 ' + (meta.st.d || 0), '勲章 ' + Object.keys(meta.md).length + ' / 100', '']; const STAFF = ['灯火の螺旋塔', 'SPIRE OF EMBER', '', '原案・監督', 'この塔を 思いついた人', '', '物語と音楽の相談', 'Gemini', '', '絵', 'Codex', 'コンセプトアート Gemini', '', '主題歌・エンディング曲', 'Gemini', '', '設計・実装・検査', 'Claude Code', '', '', 'ここに 生きている。'];
  function drawEnding() {
    if (S.mode === 'scene') { const p = S.sc.pages[S.sc.i], im = evImg(p[1]); R('#08080e', 0, 0, W, H); if (im.complete && im.width) g.drawImage(im, 0, 0); R('#806028', 0, 160, W, 1); p[0].forEach((s, i) => { const n = Math.floor(S.t * 24) - i * 18; if (n > 0) Sprites.text(g, s.slice(0, n), 10, 170 + i * 20, '#f8f0d8'); }); if (S.t > 1.5 && Math.floor(S.t * 2) % 2) Sprites.text(g, 'A▼', 232, 224, '#f8c850', 11); return true; }
    if (S.mode === 'choice') { const im = evImg('ev_100'), n = records(); R('#08080e', 0, 0, W, H); if (im.complete && im.width) g.drawImage(im, 0, 0); R('#806028', 0, 160, W, 1); [['炉を 灯しつづける', 0], ['覆いを動かし 拍を刻む' + (n < 10 ? ' (' + n + '/10)' : ''), 1]].forEach(([t, i]) => Sprites.text(g, (S.pick === i ? '▶' : '　') + t, 20, 172 + i * 20, S.pick === i ? '#f8c850' : i && n < 10 ? '#545860' : '#f8f0d8')); if (S.msgT > 0) Sprites.text(g, S.msg[0], 20, 218, '#e87820', 11); return true; }
    if (S.mode === 'score') { const im = evImg('ev_t1'), b = S.beat; R('#08080e', 0, 0, W, H); if (im.complete && im.width) { g.globalAlpha = .55; g.drawImage(im, 0, 0); g.globalAlpha = 1; } for (let i = 0; i < 10; i++) R(i < S.bar ? '#f8c850' : '#303038', 30 + i * 20, 12, 12, 5); if (b) { drawBeat(); center((S.bar + 1) + ' / 10 小節', 152, '#f8c850'); const t = b.t; let a = 0; const on = b.seq.some(n => { const z = t >= a && t < a + n * .25; a += (n + 1) * .25; return z; }); R(on ? '#f8f0d8' : '#182030', 0, 170, W, 34); } center('光に あわせて Aを たたけ', 212, '#888c90', 11); return true; }
    if (S.mode === 'staff') { const im = evImg(S.good ? 'ev_t3' : 'ev_n2'); R('#08080e', 0, 0, W, H); if (im.complete && im.width) { g.globalAlpha = S.good && S.t > 46 ? Math.min(1, .35 + (S.t - 46) * .2) : .35; g.drawImage(im, 0, 40); g.globalAlpha = 1; } (S.good ? STAFF.slice(0, -1).concat(STAFF0(), STAFF.slice(-1)) : STAFF.slice(0, -1).concat(['つづきは 95階の まえから', '☆の階に 宝が のこっている'])).forEach((s, i) => { const y = 240 + i * 22 - S.t * 16; if (y > -20 && y < 240) center(s, y, i < 1 ? '#f8c850' : '#f8f0d8', i < 1 ? 18 : 12); }); if (S.t > 46) center(S.good ? 'おわり' : 'おわり ……?', S.good ? 212 : 120, '#f8c850', 14); return true; }
    return false;
  }
  // ---- もちもの ----
  const pageItems = () => S.tab === 1 ? Object.keys(ENEMY).filter(k => LEVELS.slice(0, save.reach + 1).some(l => l.map.some(r => r.includes(k)) || (l.waves || []).some(w => w.includes(k)))).sort((a, b) => { const o = Object.keys(PX.foe); return o.indexOf(ENEMY[a].name) - o.indexOf(ENEMY[b].name); }) : S.tab === 2 ? Object.keys(save.read || {}).map(Number) : Object.keys(save.got).filter(k => GOODS[k]).sort();
  function drawInv() {
    R('#0c0c14', 0, 0, W, H); const o = pageItems(), t = S.tab || 0, top = Math.max(0, Math.min(o.length - 8, S.page2 - 3)); ['道具', '番人図鑑', '石碑'].forEach((s, i) => Sprites.text(g, s, 12 + i * 80, 8, i === t ? '#f8c850' : '#545860')); R('#806028', 0, 24, W, 1);
    if (t === 1 && !has('I16')) { center('苔の標本箱が あれば 拍を 記せる', 100, '#888c90', 11); } else if (t === 2 && !has('I32')) center('古語の辞書が あれば 読み返せる', 100, '#888c90', 11);
    else { o.slice(top, top + 8).forEach((k, i) => { const y = 30 + i * 18, on = top + i === S.page2, c = on ? '#f8c850' : '#a8acb0'; if (t === 0) { k[0] === 'I' ? goodIcon(g, k, 10, y) : Sprites.sheets.record && Sprites.draw(g, 'record', 0, 0, 10, y); Sprites.text(g, GOODS[k][0], 32, y + 2, c); } else if (t === 1) { Sprites.draw(g, ENEMY[k].name, 0, 0, 10, y); Sprites.text(g, FNAME[ENEMY[k].name] || '', 32, y + 2, c); } else Sprites.text(g, (k + 1) + '階 ' + LEVELS[k].name, 12, y + 2, c); });
      const k = o[S.page2]; R('#806028', 0, 174, W, 1); if (k !== undefined) { let l; if (t === 0) { const q = GOODS[k]; l = [q[1], S.floor + 1 >= q[3] && q[4] ? '※' + q[4] : q[2], 'コツ: ' + (PX.item[k] || '')]; } else if (t === 1) { const c = LEVELS.findIndex(l => l.map.some(r => r.includes(k)) || (l.waves || []).some(w => w.includes(k))) / 10 | 0; const e = PX.foe[ENEMY[k].name]; l = [e[0] + e[1], e[2], '拍: ' + CBEAT[c] + '  倒した数 ' + ((meta.st.k || {})[ENEMY[k].name] || 0)].concat(save.reach >= 80 ? [e[3]] : []); } else l = LEVELS[k].hint || []; l.flatMap(q => q.length > 24 ? [q.slice(0, 24), q.slice(24)] : [q]).slice(0, 5).forEach((q, i) => Sprites.text(g, q, 8, 177 + i * 11, '#f8f0d8', 10)); } }
    center('左右:めくる 上下:えらぶ A:もどる', 228, '#545860', 10);
  }
  const FNAME = { slime: 'スススライム', bat: 'サビコウモリ', haniwa: 'ハニワ兵', hidama: 'ヒダマ法師', mukade: 'テツムカデ', amenbo: 'アブラアメンボ', dorogame: 'ドロガメ', bee: 'ゼンマイバチ', kabuto: 'テツカブト', kinoko: 'カサキノコ', tuta: 'ツタムシ', dokuro: 'ヒノコドクロ', hammer: 'カナヅチ兵', mirror: 'カガミメ', shadow: 'カゲボウシ', icebat: 'ツララコウモリ', snow: 'ユキダルマ', paper: 'カミクズ', ink: 'スミボタル', wind: 'カゼノタマ', bird: 'ヨロイトリ', hikari: 'ヒカリムシ', shin: 'シンの兵' };
  function goodIcon(x, id, X, Y) { const n = +id.slice(1) - 1, k = 'goods' + (Math.floor(n / 15) + 1); if (Sprites.sheets[k]) Sprites.draw(x, k, n % 15, 0, X, Y); }
  // ---- 大扉の拍 ----
  function startBeat() { S.beat = { t: -1.2, i: 0, bad: 0, hit: [], win: 0, seq: L.rhythm, done: openDoor }; held.length = 0; say(['大扉の しるしが またたく。', '光に あわせて Aを たたけ'], 3); }
  function beatStep(dt, A) {
    const b = S.beat, seq = b.seq, o = b.t; b.t += dt; if (b.win) { b.win -= dt; if (b.win <= 0) { S.beat = null; b.done(); } return; }
    let at0 = 0; const times = seq.map(n => { const t = at0; at0 += (n + 1) * .25; return t; });
    times.forEach(t => { if (o < t && b.t >= t) sfx('cursor'); });
    if (A) { const j = times.findIndex((t, k) => !b.hit[k] && Math.abs(b.t - t) < .2); if (j >= 0) { b.hit[j] = true; sfx('stele'); } else { b.bad++; sfx('pick'); } }
    if (b.t > at0 + .1) { if (b.hit.filter(Boolean).length === seq.length) { b.win = .8; sfx('levelUp'); if (b.seq === L.rhythm) say('扉が こたえた!', 2); } else { b.t = -1; b.hit = []; b.bad = 0; say('もういちど。光に あわせて Aを たたけ', 2); } }
  }

  // ==== 改良1000: 記録・設定・勲章・地図・案内 ====
  function applyOpt() {
    if (Sound.vol) Sound.vol(opt('bgm') / 8, opt('sfx') / 8); cv.style.filter = opt('bright') === 2 ? '' : 'brightness(' + [.8, .9, 1, 1.12, 1.25][opt('bright')] + ')';
    const c = document.getElementById('ctrl'); if (c) { c.style.flexDirection = opt('side') ? 'row-reverse' : 'row'; c.style.opacity = opt('alpha') ? '' : '.55'; c.querySelectorAll('.ab').forEach(e => { e.style.zoom = [.88, 1, 1.12][opt('size')]; }); }
  }
  const buzz = n => { if (opt('vib') !== 0) return; try { if (navigator.vibrate) navigator.vibrate(n); } catch (e) { } const p = pads(); if (p && p.vibrationActuator) try { p.vibrationActuator.playEffect('dual-rumble', { duration: n, strongMagnitude: .5, weakMagnitude: .4 }).catch(() => { }); } catch (e) { } };
  // 勲章
  const medalNow = m => { const s = meta.st, r = meta.rec, g = Object.keys(save.got); return { reach: () => save.reach >= m[3], bw: () => (s.bw || {})[m[3]], bn: () => (s.bn || {})[m[3]], k: () => ((s.k || {})[m[3]] || 0) >= 20, kt: () => (s.kt || 0) >= m[3], it: () => g.filter(k => k[0] === 'I').length >= m[3], rc: () => g.filter(k => k[0] === 'R').length >= m[3], s: () => Object.values(r).filter(q => q.r === 'S').length >= m[3], nd: () => Object.values(r).filter(q => q.nd).length >= m[3], g: () => (s.g || 0) >= m[3], j: () => (s.j || 0) >= m[3], r: () => (s.r || 0) >= m[3], ins: () => Object.keys(s.ins || {}).length >= m[3], ne: () => s.ne, te: () => s.te, d: () => (s.d || 0) >= m[3], ex: () => (s.ex || 0) >= m[3] }[m[2]](); };
  function checkMedals() { PX.medal.forEach((m, i) => { if (!meta.md[i] && medalNow(m)) { meta.md[i] = 1; S.mq = S.mq || []; S.mq.push(m[0]); } }); saveMeta(); }
  // 階の記録
  const explored = () => { let n = 0, a = 0; map.forEach((r, y) => r.forEach((c, x) => { if (!SOLID.includes(c) && c !== 'n') { a++; if (S.vis.has(x + ',' + y)) n++; } })); return a ? Math.min(100, Math.round(n / a * 100)) : 0; };
  function finishFloor() {
    const n = S.floor, t = S.fs.t, d = S.fs.dmg, p = PX.par[n], r = d === 0 && t <= p ? 'S' : d <= 3 && t <= p * 1.6 ? 'A' : t <= p * 3 ? 'B' : 'C', o = meta.rec[n], rank = 'CBAS'; S.fin = { t, d, p, r, ex: explored(), best: !o || t < o.t };
    meta.rec[n] = { t: o ? Math.min(o.t, t) : t, r: o && rank.indexOf(o.r) > rank.indexOf(r) ? o.r : r, nd: d === 0 || !!(o && o.nd) }; delete meta.tries[n]; meta.st.ex = Math.max(meta.st.ex || 0, S.fin.ex); checkMedals();
  }
  const bossData = () => PX.boss[S.floor + 1];
  // 調べる物を壁に置く
  function placeNotes(n) {
    const f = PX.floor[n], base = L.decor || [], d = new Map(), q = [[Math.floor(P.x / T), Math.floor(P.y / T)]]; d.set(q[0].join(), 0);
    while (q.length) { const [x, y] = q.shift(); for (const [a, b] of DIR) { const k = (x + a) + ',' + (y + b); if (!d.has(k) && !'#SLlTZUNGg;j'.includes(at(x + a, y + b))) { d.set(k, d.get(x + ',' + y) + 1); q.push([x + a, y + b]); } } }
    const c = []; for (const [k, v] of d) { const [x, y] = k.split(',').map(Number); if (v > 2 && at(x, y - 1) === '#' && '.xiryo'.includes(at(x, y)) && !base.some(e => Math.abs(e[0] - x) + Math.abs(e[1] - y + 1) < 3) && at(x - 1, y - 1) !== 'S' && at(x + 1, y - 1) !== 'S') c.push([v, x, y - 1]); }
    c.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const out = base.slice(); let last = null;
    [.3, .72].forEach((p, i) => { let k = Math.floor(c.length * p); while (k < c.length && last && Math.abs(c[k][1] - last[1]) + Math.abs(c[k][2] - last[2]) < 4) k++; if (!c[k] && c.length > 1) k = c[0] === last ? 1 : 0; if (c[k] && c[k] !== last) { last = c[k]; out.push([c[k][1], c[k][2], i ? 'note2' : 'note1', f[1 + i], '', n * 2 + i]); } }); return out;
  }
  function floorStart() {
    S.fs = { t: 0, dmg: 0 }; S.vis = new Set(); S.fin = null; S.ghost = 0; S.banner = boss && bossData() ? 2.6 : 0; S.half = false; S.dirs = []; S.hintT = (meta.tries[S.floor] || 0) >= 2 ? 1.2 : 0; S.dec = placeNotes(S.floor); S.rstreak = 0; S.fullT = 0;
    const tut = { 0: 'move', 1: 'guard', 2: 'attack', 3: 'tool', 5: 'dash' }[S.floor]; S.tut = null;
    if (tut && !meta.tut[tut]) { meta.tut[tut] = 1; S.tut = { move: ['矢印キー(十字)で 歩く', '鍵を 見つけて 扉へ'], guard: ['Cキー(盾)で 構える', '敵の ほうを 向いて 受ける'], attack: ['Zキー(A)で 剣を振る', '三度続けると 三振り目が強い'], tool: ['Xキー(B)で 道具を使う', '使える物の前では Bの合図が出る'], dash: ['Shift(走)で ダッシュ', '走る間は 油の減りが 早い'] }[tut]; }
  }
  function plusStep(dt) {
    S.fs.t += dt; st('tm', dt); const px = Math.floor(P.x / T), py = Math.floor(P.y / T), rr = Math.max(1, Math.floor(light() / T) - 1); if (!dark()) for (let j = -rr; j <= rr; j++) for (let i = -rr; i <= rr; i++) if (i * i + j * j <= rr * rr) S.vis.add((px + i) + ',' + (py + j));
    if (S.banner > 0) S.banner -= dt; S.dirs = S.dirs.filter(d => (d.t -= dt) > 0);
    if (S.hintT > 0) { S.hintT -= dt; if (S.hintT <= 0) say(['ヒント', PX.floor[S.floor][3]], 7); }
    const bd = bossData(); if (bd && boss && alive()) { const hp = bosses().reduce((a, b) => a + b.hp, 0), mh = bosses().reduce((a, b) => a + b.mhp, 0); S.ghost = S.ghost ? Math.max(hp, S.ghost - mh * .12 * dt) : hp; if (!S.half && hp < mh / 2) { S.half = true; say(bd[1], 2); sfx('charge'); } if (!S.bhint && (meta.tries[S.floor] || 0) >= 3 && S.fs.t > 9) { S.bhint = true; say(['助言', bd[3]], 6); } }
    if (save.hp > 0 && save.hp <= save.mhp * .25) { S.hb = (S.hb || 0) - dt; if (S.hb <= 0) { S.hb = .9; sfx('oilLow'); } }
    const n = (S.dec || []).find(d => d[5] !== undefined && Math.abs(d[0] * T + 8 - P.x) < 18 && Math.abs(d[1] * T + 8 - P.y) < 22); if (n) { meta.st.ins = meta.st.ins || {}; if (!meta.st.ins[n[5]]) { meta.st.ins[n[5]] = 1; sfx('stele'); } }
    const q = PX.part[Math.floor(S.floor / 10)]; if (Math.random() < .12) S.fx.push({ x: P.x + rnd(150) - 75, y: P.y + rnd(110) - 55, vx: q[1] + rnd(5) - 2, vy: q[2] + rnd(5) - 2, t: 1.6, col: q[0] });
    if (S.mq && S.mq.length && !(S.mqT > 0)) { S.mqNow = S.mq.shift(); S.mqT = 2.4; sfx('levelUp'); } if (S.mqT > 0) S.mqT -= dt;
    if ((S.mck = (S.mck || 0) + dt) > 2) { S.mck = 0; checkMedals(); }
  }
  // 道具が使える物の前か
  function canB() { const [dx, dy] = DIR[P.d], x = Math.floor(P.x / T), y = Math.floor(P.y / T), f = at(x + dx, y + dy); return (f === '~' && has('I07')) || (f === 'v' && has('I14')) || (f === '%' && has('I01') && S.picks > 0) || ((f === 'M' || (f === 'N' && mir.get((x + dx) + ',' + (y + dy)) !== 9)) && has('I22')) || (f === 'F' && has('I26')) || (f === 'U' && (has('I26') || save.oil > 8)) || (f === ';' && (has('I14') || has('I01'))) || (WD[at(x, y)] !== undefined && has('I34')); }
  const fmt = t => Math.floor(t / 60) + ':' + ('0' + Math.floor(t % 60)).slice(-2);
  const bossName = b => ({ A: '炉守アカガネ', V: '油槽番ドロガマ', W: '潮汲みヌメリ' }[b.t] || BOSS[b.t][0]);
  function drawPlus(cx, cy, px, py, r) {
    const c = Math.floor(S.floor / 10), X = x => VX + x - cx, Y = y => VY + y - cy; g.save(); g.beginPath(); g.rect(VX, VY, VW, VH); g.clip();
    bx.globalCompositeOperation = 'source-over'; bx.fillStyle = PX.tint[c]; bx.fillRect(0, 0, VW, VH); { const m = disc(r, 22); bx.globalCompositeOperation = 'destination-in'; bx.drawImage(m, Math.round(px - m.width / 2), Math.round(py - m.height / 2)); bx.globalCompositeOperation = 'source-over'; } g.globalAlpha = .16; g.globalCompositeOperation = 'overlay'; g.drawImage(buf, VX, VY); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const tw = Math.floor(S.t * 5) % 4; items.forEach(it => { if (it.k === 0 && Math.hypot(it.x - P.x, it.y - P.y) < r) R('#f8f0d8', X(it.x) + [-6, 5, -4, 6][tw], Y(it.y) + [-6, -3, 5, 3][tw], 2, 2); }); if (chest && chest.on && !chest.open) R('#f8f0d8', X(chest.x) + [-7, 6, -5, 7][tw], Y(chest.y) + [-7, -4, 4, 2][tw], 2, 2);
    if (gate && at(gate.x, gate.y) === 'd' && tw < 2) R('#f8c850', X(gate.x * T + 8) - 1, Y(gate.y * T + 8) - 1, 2, 2);
    if (opt('foehp') === 0) foes.forEach(f => { const e = ENEMY[f.t]; if (f.hp < e.hp && f.hp > 0 && Math.hypot(f.x - P.x, f.y - P.y) < r) { R('#0c0c14', X(f.x) - 7, Y(f.y) - 15, 14, 4); R('#e05028', X(f.x) - 6, Y(f.y) - 14, Math.ceil(12 * f.hp / e.hp), 2); } });
    if (P.atk > 0 && Sprites.sheets.effects) { const [dx, dy] = DIR[P.d]; g.save(); g.translate(Math.round(X(P.x) + dx * 16), Math.round(Y(P.y) + dy * 16)); g.rotate([Math.PI / 2, -Math.PI / 2, Math.PI, 0][P.d]); g.globalAlpha = .75; Sprites.draw(g, 'effects', 0, 0, -8, -8); g.restore(); }
    S.fx.forEach(p => { if (p.eff !== undefined && Sprites.sheets.effects) Sprites.draw(g, 'effects', p.eff, 0, X(p.x) - 8, Y(p.y) - 8); });
    if (Sprites.sheets.effects) sleepers.forEach((f, i) => { if ((Math.floor(S.t * 2) + i) % 3 === 0 && Math.hypot(f.x - P.x, f.y - P.y) < r) Sprites.draw(g, 'effects', 5, 0, X(f.x) - 8, Y(f.y) - 18); });
    if (opt('prompt') === 0 && S.mode === 'play' && canB()) { R('#0c0c14', VX + px - 5, VY + py - 27, 11, 12); Sprites.text(g, 'B', VX + px - 3, VY + py - 27, Math.floor(S.t * 4) % 2 ? '#f8c850' : '#f8f0d8', 11); }
    if (opt('arrow') === 0) {
      const pt = (e, c) => { if (!e || Math.hypot(e.x - P.x, e.y - P.y) <= 40) return; const [ux, uy] = unit(e.x - P.x, e.y - P.y); R('#0c0c14', VX + px + ux * 20 - 2, VY + py + uy * 20 - 2, 5, 5); R(c, VX + px + ux * 20 - 1, VY + py + uy * 20 - 1, 3, 3); R(c, VX + px + ux * 24 - 1, VY + py + uy * 24 - 1, 2, 2); };
      const k = items.find(i => i.k === 0), gp = gate && { x: gate.x * T + 8, y: gate.y * T + 8 }, dop = gate && at(gate.x, gate.y) === 'd'; if (S.estF !== map) { S.estF = map; S.est = null; map.forEach((q, y) => q.forEach((c, x) => { if (c === 'E') S.est = { x: x * T + 8, y: y * T + 8 }; })); }
      if (k && !P.key) pt(k, '#f8c850'); else if (dop) pt(S.est || gp, '#f8f0d8'); else if (gp && (P.key || !(L.boss || L.waves))) pt(gp, '#e87820');
      if (chest && chest.on && !chest.open && S.vis.has(Math.floor(chest.x / T) + ',' + Math.floor(chest.y / T))) pt(chest, '#70b048');
    }
    S.dirs.forEach(d => { R('#f04838', VX + px + d.x * 14 - 2, VY + py + d.y * 14 - 2, 5, 5); });
    const low = save.hp <= save.mhp * .25, oil = save.oil <= 15 && !save.snuff; if ((low || oil) && (opt('flash') || Math.floor(S.t * 3) % 2)) { g.globalAlpha = .28; const q = low ? '#b83030' : '#e0a030'; [[0, 0, VW, 4], [0, VH - 4, VW, 4], [0, 0, 4, VH], [VW - 4, 0, 4, VH]].forEach(a => R(q, VX + a[0], VY + a[1], a[2], a[3])); g.globalAlpha = 1; }
    g.restore();
    if (opt('timer') === 0) Sprites.text(g, fmt(S.fs.t), VX + 214 - (subs().length ? 20 : 0), VY + 2, '#888c90', 10);
  }
  function drawOver() { // ボスの名前・知らせ(いちばん上)
    if (boss && alive()) { const mh = bosses().reduce((a, b) => a + b.mhp, 0), hp = bosses().reduce((a, b) => a + b.hp, 0); if (S.ghost > hp) R('#f8f0d8', 50 + Math.ceil(156 * hp / mh), VY + VH - 10, Math.ceil(156 * (S.ghost - hp) / mh), 6); Sprites.text(g, bossName(boss), 50, VY + VH - 25, '#f8f0d8', 10); }
    if (S.banner > 0 && boss && bossData()) { const a = Math.min(1, (2.6 - S.banner) * 4, S.banner * 3), y = VY + 66; R('#0c0c14', VX, y, VW * a, 40); R('#c8a050', VX, y, VW * a, 1); R('#c8a050', VX, y + 39, VW * a, 1); if (a > .9) { center(bossData()[0], y + 5, '#c8a050', 11); center(bossName(boss), y + 18, '#f8f0d8', 15); } }
    if (S.tut && S.mode === 'play' && S.fs.t < 7) { R('#0c0c14', VX + 24, VY + VH - 44, VW - 48, 34); R('#c8a050', VX + 24, VY + VH - 44, VW - 48, 1); S.tut.forEach((s, i) => center(s, VY + VH - 40 + i * 15, i ? '#a8acb0' : '#f8c850', 11)); }
    if (S.mqT > 0) { R('#c8a050', 30, VY + 6, 196, 22); R('#0c0c14', 31, VY + 7, 194, 20); center('勲章 ' + S.mqNow, VY + 11, '#f8c850', 11); }
    if (S.mode === 'play' && S.fs.t < .5) { g.globalAlpha = 1 - S.fs.t * 2; R('#050508', VX, VY, VW, VH); g.globalAlpha = 1; }
  }
  // ---- 休む画面 ----
  const PM = ['つづける', 'もちもの', '地図', 'からだ', '勲章', 'ヒント', '設定', 'やりなおす'];
  function unpause() { S.paused = false; S.inv = false; S.pg = null; if (Sound.duck) Sound.duck(1); }
  function pauseStep(A, B, pr, TB, K) {
    if (S.inv) { const n = pageItems().length; if (K[0]) S.page2 = Math.min(Math.max(0, n - 1), S.page2 + 1); if (K[1]) S.page2 = Math.max(0, S.page2 - 1); if (K[2] || K[3]) { S.tab = ((S.tab || 0) + (K[3] ? 1 : 2)) % 3; S.page2 = 0; sfx('cursor'); } if (A || B) S.inv = false; return; }
    if (S.pg) { if (S.pg === 'opt') optStep(A, B, K); else { if (S.pg === 'medal') medalScroll(K); if (A || B) S.pg = null; } return; }
    if (pr) { unpause(); return retry(); } if (B || TB) { S.inv = true; S.page2 = 0; S.tab = 0; sfx('cursor'); return; }
    S.pm = S.pm || 0; if (K[0]) { S.pm = (S.pm + 1) % PM.length; sfx('cursor'); } if (K[1]) { S.pm = (S.pm + PM.length - 1) % PM.length; sfx('cursor'); }
    if (A) { sfx('cursor'); [unpause, () => { S.inv = true; S.page2 = 0; S.tab = 0; }, () => { S.pg = 'map'; }, () => { S.pg = 'body'; }, () => { S.pg = 'medal'; S.md = 0; }, () => { S.pg = 'hint'; }, () => { S.pg = 'opt'; S.oi = 0; }, () => { unpause(); retry(); }][S.pm](); }
  }
  function medalScroll(K) { const n = PX.medal.length; if (K[0]) S.md = Math.min(n - 1, (S.md || 0) + 1); if (K[1]) S.md = Math.max(0, (S.md || 0) - 1); if (K[3]) S.md = Math.min(n - 1, (S.md || 0) + 9); if (K[2]) S.md = Math.max(0, (S.md || 0) - 9); }
  function optStep(A, B, K) { const o = PX.opt; S.oi = S.oi || 0; if (K[0]) { S.oi = (S.oi + 1) % o.length; sfx('cursor'); } if (K[1]) { S.oi = (S.oi + o.length - 1) % o.length; sfx('cursor'); } const k = o[S.oi][0], num = !Array.isArray(OPTV[k]), n = num ? OPTV[k] : OPTV[k].length; if (K[2] || K[3]) { meta.opt[k] = num ? Math.max(0, Math.min(n - 1, opt(k) + (K[3] ? 1 : -1))) : (opt(k) + (K[3] ? 1 : n - 1)) % n; applyOpt(); saveMeta(); sfx('cursor'); btn.r = btn.g = false; } if (A || B) { S.pg = null; saveMeta(); } }
  function drawPause() {
    if (S.inv) return drawInv(); if (S.pg) return drawPage();
    R('#c8a050', 70, VY + 8, 116, 166); R('#0c0c14', 72, VY + 10, 112, 162); center((S.floor + 1) + '階 ひとやすみ', VY + 16, '#f8c850', 12); PM.forEach((s, i) => Sprites.text(g, (i === (S.pm || 0) ? '▶' : '　') + s, 84, VY + 36 + i * 16, i === (S.pm || 0) ? '#f8c850' : '#f8f0d8', 12));
  }
  function drawPage() {
    R('#0c0c14', 0, 0, W, H); const T1 = s => { Sprites.text(g, s, 10, 8, '#f8c850'); R('#806028', 0, 24, W, 1); }, foot = s => center(s, 226, '#545860', 10);
    if (S.pg === 'map') {
      T1((S.floor + 1) + '階 ' + L.name + '  ' + explored() + '%'); const mw = map[0].length, mh = map.length, z = Math.min(8, Math.floor(240 / mw)), ox = Math.floor((W - mw * z) / 2), oy = Math.floor(30 + (190 - mh * z) / 2);
      map.forEach((r, y) => r.forEach((c, x) => { if (!S.vis.has(x + ',' + y)) return; R(c === 'D' || c === 'd' ? '#e87820' : c === 'E' ? '#f8f0d8' : c === 'S' ? '#58a0c8' : '~vMF%;'.includes(c) ? '#806028' : c === 'Y' ? '#784890' : c === 'w' || (S.floor < 20 && '<>'.includes(c)) ? '#24568a' : c === 'r' ? '#c04820' : c === 'i' ? '#68a8c8' : c === '_' || c === 'z' ? '#402848' : c === '@' || c === '*' ? '#58e8f8' : SOLID.includes(c) || c === 'n' ? '#3a3e48' : '#8a6a48', ox + x * z, oy + y * z, z - 1, z - 1); }));
      items.forEach(i => { const x = Math.floor(i.x / T), y = Math.floor(i.y / T); if (S.vis.has(x + ',' + y)) R(i.k === 0 ? '#f8c850' : '#a8d8e8', ox + x * z + 1, oy + y * z + 1, z - 3, z - 3); }); if (Math.floor(S.t * 3) % 2) R('#f04838', ox + Math.floor(P.x / T) * z, oy + Math.floor(P.y / T) * z, z - 1, z - 1); [chest && chest.on && !chest.open && chest, seen].forEach(o => { if (!o) return; const x = Math.floor(o.x / T), y = Math.floor(o.y / T); if (S.vis.has(x + ',' + y)) R('#70b048', ox + x * z, oy + y * z, z - 1, z - 1); }); (S.dec || []).forEach(d => { if (d[5] !== undefined && S.vis.has(d[0] + ',' + d[1])) R((meta.st.ins || {})[d[5]] ? '#6c7074' : '#a8d8e8', ox + d[0] * z + 2, oy + d[1] * z + 2, z - 5, z - 5); }); foot('赤:いま 黄:鍵 橙:扉 白:階段 青:石碑 緑:宝');
    } else if (S.pg === 'body') {
      T1('からだ'); const bar2 = (y, n, v, tb) => { const l = lv(tb, v), a = tb[l][0], b = l < 4 ? tb[l + 1][0] : a; Sprites.text(g, n + ' ' + (l + 1), 14, y, '#f8f0d8'); bar(70, y + 3, 150, l < 4 ? v - a : 1, l < 4 ? b - a : 1, '#c8a050'); }; bar2(34, '剣', save.sx, SWORD); bar2(52, '盾', save.gx, SHIELD);
      [['体力', Math.ceil(save.hp) + ' / ' + save.mhp], ['油', Math.ceil(save.oil) + ' / ' + moil()], ['攻撃', SWORD[lv(SWORD, save.sx)][1]], ['宝', Object.keys(save.got).filter(k => k[0] === 'I').length + ' / 45'], ['記録片', records() + ' / 10'], ['倒した番人', meta.st.kt || 0], ['受けた数', (meta.st.g || 0) + '  JUST ' + (meta.st.j || 0)], ['返した弾', meta.st.r || 0], ['倒れた数', meta.st.d || 0], ['遊んだ時間', Math.floor((meta.st.tm || 0) / 3600) + '時間' + Math.floor((meta.st.tm || 0) / 60) % 60 + '分']].forEach(([a, b], i) => { Sprites.text(g, a, 14, 74 + i * 14, '#888c90', 11); Sprites.text(g, '' + b, 110, 74 + i * 14, '#f8f0d8', 11); }); foot('A:もどる');
    } else if (S.pg === 'hint') { T1('ヒント'); const h = PX.floor[S.floor][3], l = []; for (let i = 0; i < h.length; i += 19) l.push(h.slice(i, i + 19)); l.forEach((s, i) => Sprites.text(g, s, 12, 44 + i * 18, '#f8f0d8')); (L.hint || []).forEach((s, i) => Sprites.text(g, s, 12, 120 + i * 18, '#c8a050', 11)); if (meta.tries[S.floor]) Sprites.text(g, 'この階で 倒れた数 ' + meta.tries[S.floor], 12, 190, '#888c90', 11); foot('A:もどる'); }
    else if (S.pg === 'medal') { const n = Object.keys(meta.md).length; T1('勲章 ' + n + ' / ' + PX.medal.length); const top = Math.max(0, Math.min(PX.medal.length - 11, (S.md || 0) - 5)); PX.medal.slice(top, top + 11).forEach((m, i) => { const on = meta.md[top + i], cur = top + i === (S.md || 0); Sprites.text(g, (cur ? '▶' : '　') + (on ? '★' : '・') + m[0], 8, 30 + i * 15, on ? '#f8c850' : cur ? '#f8f0d8' : '#545860', 11); }); const m = PX.medal[S.md || 0]; R('#806028', 0, 198, W, 1); Sprites.text(g, m[1], 10, 204, '#f8f0d8', 11); foot('上下:えらぶ 左右:とばす A:もどる'); }
    else if (S.pg === 'opt') { T1('設定'); const top = Math.max(0, Math.min(PX.opt.length - 11, (S.oi || 0) - 5)); PX.opt.slice(top, top + 11).forEach((o, i) => { const cur = top + i === (S.oi || 0), v = OPTV[o[0]]; Sprites.text(g, (cur ? '▶' : '　') + o[1], 8, 32 + i * 16, cur ? '#f8c850' : '#a8acb0', 11); Sprites.text(g, Array.isArray(v) ? v[opt(o[0])] : '' + opt(o[0]), 170, 32 + i * 16, cur ? '#f8f0d8' : '#888c90', 11); }); foot('上下:えらぶ 左右:かえる A:もどる'); }
  }
  // ---- ゲームパッド ----
  const pads = () => { try { return [...navigator.getGamepads()].find(p => p && p.connected); } catch (e) { return null; } }, pd = { d: -1 }; let padOn = false;
  function padStep() {
    const p = pads(); if (!p) { if (padOn) { padOn = false; held.length = 0; btn.g = btn.r = btn.b = false; if (S.mode === 'play') S.paused = true; } return; } padOn = true; const b = i => !!(p.buttons[i] && p.buttons[i].pressed), ax = p.axes[0] || 0, ay = p.axes[1] || 0, v = Math.abs(ay) > Math.abs(ax), d = b(13) || (ay > .5 && v) ? 0 : b(12) || (ay < -.5 && v) ? 1 : b(14) || ax < -.5 ? 2 : b(15) || ax > .5 ? 3 : -1;
    if (d !== pd.d) { if (pd.d >= 0) setDir(pd.d, false); if (d >= 0) setDir(d, true); pd.d = d; } const edge = (i, k) => { const q = b(i); if (q && !pd['b' + i]) { press[k] = true; Sound.init(); } pd['b' + i] = q; }; edge(0, 'a'); edge(2, 'b'); edge(1, 'b'); edge(9, 'p'); edge(8, 't'); edge(3, 't');
    const g0 = b(4) || b(6), r0 = b(5) || b(7), b0 = b(2) || b(1); if (g0 !== pd.g) btn.g = pd.g = g0; if (r0 !== pd.r) btn.r = pd.r = r0; if (b0 !== pd.bb) btn.b = pd.bb = b0;
  }
  // ---- 更新 ----
  function begin(n) { save = hero(); load(n || 0); }
  function retry() { const o = JSON.parse(snap); save = o.save; save.hp = Math.max(save.hp, Math.ceil(save.mhp * .6)); load(o.n); } // やり直しは6割から
  const left = (sv, n) => { const q = LEVELS[n]; return [].concat(q.prize || [], q.seenPrize || []).some(id => !sv.got[id]); };
  const TITLE = () => { const s = readSave(), m = []; if (s) m.push(['つづきから ' + (s.n + 1) + '階', () => { save = s.save; load(s.n); }]); m.push([s && S.sure ? 'ほんとうに はじめから?' : 'はじめから', () => { if (s && !S.sure) { S.sure = true; return; } S.sure = false; S.mode = 'story'; S.page = 0; S.t = 0; Sound.bgm('title'); }]); if (s && s.save.cleared) m.push(['昇降機 ' + ((S.lift || 0) + 1) + '階' + (left(s.save, S.lift || 0) ? '☆' : '') + ' ' + ((meta.rec[S.lift || 0] || {}).r || '-') + ' ' + LEVELS[S.lift || 0].name, () => { save = s.save; load(S.lift || 0); }, true]); m.push(['記録 ' + (meta.slot + 1) + ' (左右できりかえ)', () => { }, false, d => { meta.slot = (meta.slot + d + 3) % 3; saveMeta(); }]); m.push(['設定', () => { S.pg = 'opt'; S.oi = 0; }]); m.push(['勲章', () => { S.pg = 'medal'; S.md = 0; }]); m.push(['映像をみる', () => startMovie(S.film ? 'ed' : 'op', () => { S.film = !S.film; })]); m.push(['音楽をきく', () => { S.mode = 'sound'; S.t = 0; S.song = 0; Sound.stop(); }]); return m; };
  const SONGS = [['theme', '主題歌 ここに生きている'], ['ending', 'エンディング 朝の合図'], ['title', 'タイトル'], ['tower', '1章 灰の基層'], ['c02', '2章 送油の水路'], ['c03', '3章 歯車の昇降室'], ['c04', '4章 煤の温室'], ['c05', '5章 鍛冶の回廊'], ['c06', '6章 鏡の観測層'], ['c07', '7章 凍てつく凝縮層'], ['c08', '8章 記録の書庫'], ['c09', '9章 風切りの外周'], ['c10', '10章 始まりの炉'], ['boss', '巨大ボス'], ['final', '最終ボス 遮光殻トバリ'], ['danger', '油切れ'], ['clear', '階とうは']];
  const STORY = [['太陽が うしなわれて 百年。', '人々は 星油の灯りの中で', 'ひっそりと 生きている。'], ['その星油を おくっていた', '螺旋の塔が しずまりかえり', '頂の灯が 消えかけている。'], ['灯台守の レンは', '父の剣と 盾を背に', '番小屋の地下から 塔へ むかう。']];
  // ---- 動画: 10秒の動画を順に流してつなぐ。無い物はとばす。1本も無ければそのまま次へ ----
  const MOVIES = { op: ['op1', 'op2', 'op3', 'op4'], ed: ['ed1', 'ed2', 'ed3', 'ed4'] }; let mv = null, queue = [], mvDone = null;
  function makeVideo(n) { const v = document.createElement('video'); v.playsInline = true; v.muted = Sound.muted; v.volume = n[0] === 'e' ? .3 : 1; v.preload = 'auto'; v.onerror = () => { v.bad = true; if (mv === v) nextMovie(); }; v.onended = () => { if (mv === v) nextMovie(); }; v.src = 'assets/' + n + '.mp4'; return v; }
  function startMovie(kind, done) { S.mode = 'movie'; S.t = 0; Sound.stop(); mvDone = done; if (kind === 'ed') Sound.bgm('ending'); queue = MOVIES[kind].map(makeVideo); mv = null; nextMovie(); }
  function nextMovie() { if (mv) { mv.pause(); mv = null; } while (queue.length && queue[0].bad) queue.shift(); if (!queue.length) return endMovie(); S.mt = 0; const v = mv = queue.shift(); const p = v.play(); if (p) p.catch(() => { if (mv === v && S.mode === 'movie') { v.bad = true; nextMovie(); } }); }
  function endMovie() { if (S.mode !== 'movie') return; [mv, ...queue].forEach(v => { if (v) { v.onerror = v.onended = null; v.pause(); v.removeAttribute('src'); v.load(); } }); mv = null; queue = []; const d = mvDone; mvDone = null; S.mode = 'title'; S.t = 0; if (d) d(); }
  const ENDS = [['油槽番は 倒れたのではなく', '役目を終えて 止まったように 見えた'], ['星油は 湧くのではなく', '魔物が 漉して いるのだろうか…'], ['塔の歯車は ひとつの拍を 刻んでいた', '長く 短く 短く ——'], ['煤の温室に 海の匂いがした', '根の先には 塩の粒が 光っていた'], ['剣と盾は 工具として 棚に並んでいた', '父も これを にぎって 登ったのだ'], ['光は 正面からしか 見えない', 'ここより 拍は 折り返す'], ['塔は 冷やされていた', '何かを 燃やし続けるために'], ['絶えぬ光は 近づくな', '刻む光は ここに生きている'], ['塔の外は 海だった', '水平線で 灯りが 待っている'], ['', '']].map((e, i) => [[(i + 1) + '章 ' + CNAME[i] + ' おわり', '#f8c850'], [e[0], '#f8f0d8'], [e[1], '#f8f0d8']]);
  function update(dt) {
    padStep(); S.t += dt; if (S.shake > 0) { S.shake -= dt; if (opt('shake') === 2) S.shake = 0; } if (S.msgT > 0) S.msgT -= dt;
    S.fx = S.fx.filter(p => { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.t > 0; });
    if (press.m) Sound.mute(!Sound.muted);
    const A = press.a, B = press.b, TB = press.t, pp = press.p, pr = press.r, K = [0, 1, 2, 3].map(d => press['d' + d]); for (const k in press) delete press[k];
    switch (S.mode) {
      case 'title': { Sound.bgm('title'); if (Sound.duck) Sound.duck(1); if (S.pg === 'opt') { optStep(A, B, K); return; } if (S.pg === 'medal') { medalScroll(K); if (A || B) S.pg = null; return; } S.pg = null; const m = TITLE(); if (K[0] || K[1]) S.sure = false; S.menu = Math.min(S.menu, m.length - 1); if (K[0]) { S.menu = (S.menu + 1) % m.length; sfx('cursor'); } if (K[1]) { S.menu = (S.menu + m.length - 1) % m.length; sfx('cursor'); } if (m[S.menu][3] && (K[2] || K[3])) { m[S.menu][3](K[3] ? 1 : -1); sfx('cursor'); return; } if (m[S.menu][2] && B) { const n = Math.min(LEVELS.length, (readSave().save.reach || 0) + 1); S.lift = ((S.lift || 0) + 10) % n; sfx('cursor'); return; } if (m[S.menu][2] && (K[2] || K[3])) { const n = Math.min(LEVELS.length, (readSave().save.reach || 0) + 1); S.lift = ((S.lift || 0) + (K[3] ? 1 : n - 1)) % n; sfx('cursor'); } if (A) { sfx('cursor'); const h = /f(\d+)/.exec(location.hash); if (h) { const s0 = readSave(); begin(Math.min(LEVELS.length, Math.max(1, +h[1])) - 1); } else m[S.menu][1](); } return; }
      case 'sound': if (K[0] || K[1]) { S.song = (S.song + (K[0] ? 1 : SONGS.length - 1)) % SONGS.length; sfx('cursor'); } if (A && S.t > .3) { Sound.stop(); Sound.bgm(SONGS[S.song][0]); } if (B || pp) { Sound.stop(); S.mode = 'title'; S.t = 0; } return;
      case 'story': if (A && S.t > .4) { S.t = 0; sfx('cursor'); if (++S.page >= STORY.length) startMovie('op', () => begin(0)); } return;
      case 'movie': S.mt += dt; if ((A || B) && S.t > .5) endMovie(); else if (mv && S.mt > 6 && mv.readyState < 2) nextMovie(); return;
      case 'intro': if (S.t > 1.8 || (A && S.t > .4)) { S.mode = 'play'; S.t = 0; } return;
      case 'over': if (S.t > 1.2 && A) retry(); return;
      case 'clear': if (S.t > 3.4 || (A && S.t > 1.5)) { save.hp = Math.min(save.mhp, save.hp + 20 + (S.floor % 10 === 9 ? 999 : 0)); if (S.floor % 10 === 9) { save.cleared = true; writeSave(Math.min(S.floor + 1, LEVELS.length - 1)); S.mode = 'end'; S.t = 0; Sound.bgm('theme'); } else load(S.floor + 1); } return;
      case 'end': if (A && S.t > 1) load(S.floor + 1); return;
      case 'scene': if (A && S.t > .6) { S.t = 0; sfx('cursor'); if (++S.sc.i >= S.sc.pages.length) { const d = S.sc.done; S.mode = 'play'; d(); } } return;
      case 'choice': { const n = records(); if (K[0] || K[1]) { S.pick = 1 - S.pick; sfx('cursor'); } if (A && S.t > .8) { if (S.pick && n < 10) { sfx('pick'); say('拍を 思い出せない(記録片 ' + n + '/10)', 3); } else { sfx('stele'); S.pick ? startScore() : normalEnd(); } } return; }
      case 'score': beatStep(dt, A); return;
      case 'staff': Sound.bgm('ending'); if (S.t > (S.good ? 150 : 60) || ((A || B) && S.t > 4)) { S.mode = 'title'; S.t = 0; S.menu = 0; } return;
    }
    if (S.beat) { beatStep(dt, A); return; }
    if (pp) { S.paused = !S.paused; S.inv = false; S.pg = null; S.pm = 0; if (Sound.duck) Sound.duck(S.paused ? .35 : 1); sfx('cursor'); } if (S.paused) { pauseStep(A, B, pr, TB, K); return; }
    if (pr) { S.paused = true; S.inv = false; S.pg = null; S.pm = 7; sfx('cursor'); return; }
    plusStep(dt);
    if (S.freeze > 0) { S.freeze -= dt; if (A) P.buf = .12; return; }
    if (TB) { const o = subs(); if (o.length) { S.sub = ((S.sub || 0) + 1) % o.length; sfx('cursor'); say(GOODS[o[S.sub]][0], 1.2); } }
    if (S.evT > 0) { S.evT -= dt; if (S.evT <= 0) { S.floor === 99 ? finale() : startScene(L.ev, SCENES[S.floor + 1], () => { Sound.bgm(fieldBgm()); }); return; } }
    for (const k of ['hush', 'hold', 'frostT']) if (S[k] > 0) S[k] -= dt;
    for (const k of ['inv', 'hurtT', 'guardT', 'pickT', 'chill']) if (P[k] > 0) P[k] -= dt; P.turnT += dt;
    if (A) P.buf = .12; else if (P.buf > 0) P.buf -= dt;
    const len = lv(SWORD, save.sx) >= 1 ? .27 : .31, face = d => { P.d = d; };
    const gd = btn.g && (P.atk <= 0 || (has('I39') && P.atk < len - .2)) && P.pickT <= 0; if (gd && !P.guard) { P.turnT = 0; sfx('step'); } P.guard = gd; P.run = btn.r && !gd && held.length > 0 && P.atk <= 0 && P.pickT <= 0; // 構えた瞬間(0.3秒)は弾を返せる
    if (P.atk > 0) { P.atk -= dt; const e = len - P.atk; if (e > .05 && e < .19) strike(); }
    if (S.mode !== 'play') return;
    if (save.snuff && P.buf > 0) { P.buf = 0; say('消灯中は 剣を 振れない', 1.2); } if (P.atk <= 0 && P.buf > 0 && P.pickT <= 0) { P.atk = len; P.buf = 0; P.hitSet = new Set(); P.combo = S.t - (P.lastA || -9) < .62 ? (P.combo || 0) % 3 + 1 : 1; P.lastA = S.t; P.c3 = false; if (held.length) face(held[0]); sfx('swing'); }
    if (B && P.atk <= 0 && P.pickT <= 0) usePick();
    worldStep(dt); if (S.mode !== 'play') return;
    P.moving = false;
    if (P.ice !== undefined) { const o = P.x + P.y; movePlayer(P.ice, 100 * dt); P.d = P.ice; if (Math.random() < .4) stepFx(); if (Math.abs(P.x + P.y - o) < .2 || at(Math.floor(P.x / T), Math.floor(P.y / T)) !== 'i' || P.kt > 0) P.ice = undefined; moveKnock(P, 6, dt); }
    else if (!moveKnock(P, 6, dt) && held.length && P.atk <= 0 && P.pickT <= 0) { face(held[0]); P.moving = true; const o = P.step; const ox = P.x, oy = P.y, go = (has('I02') ? 76 : 64) * speedK() * dt; movePlayer(P.d, go); if (S.beat) return; if (held.length > 1 && held[0] >> 1 !== held[1] >> 1 && Math.abs(P.x - ox) + Math.abs(P.y - oy) < .01 && at(Math.floor(P.x / T) + DIR[P.d][0], Math.floor(P.y / T) + DIR[P.d][1]) === '#') movePlayer(held[1], go); if (!P.was) for (let i = 0; i < 3; i++) S.fx.push({ x: P.x + rnd(8) - 4, y: P.y + 7, vx: -DIR[P.d][0] * 10 + rnd(8) - 4, vy: -4 - rnd(5), t: .22, col: floorCol() }); P.step += dt * (P.guard ? .6 : P.run ? 1.6 : 1); if (P.run && Math.random() < .25) S.fx.push({ x: P.x + rnd(6) - 3, y: P.y + 7, vx: -DIR[P.d][0] * 14, vy: -6, t: .25, col: floorCol() }); if (Math.floor(o / .25) !== Math.floor(P.step / .25)) stepFx(); if (Math.floor(o / .25) !== Math.floor(P.step / .25) && !has('I40')) sfx('step' + (Math.floor(S.floor / 10) + 1)); }
    P.was = P.moving; if (S.beat) return; if (at(Math.floor(P.x / T), Math.floor(P.y / T)) === 'i' && P.ice === undefined && !has('I26') && held.length && P.moving) { const [dx, dy] = DIR[P.d]; if (!solid(at(Math.floor(P.x / T) + dx, Math.floor(P.y / T) + dy))) P.ice = P.d; }
    for (const f of foes) { foeStep(f, dt); if (S.mode !== 'play') return; }
    foes = foes.filter(f => !f.dead); shotStep(dt); if (S.mode !== 'play') return;
    for (const b of bosses()) { bossStep(b, dt); if (S.mode !== 'play') return; }
    if (L.waves && !S.opened && !foes.length) { S.waveT -= dt; if (S.waveT <= 0) { if (S.wave >= L.waves.length) { S.opened = true; openDoor(); sfx('chestAppear'); } else { const w = L.waves[S.wave++], spots = []; map.forEach((r, y) => r.forEach((c, x) => { if ((c === '.' || c === 'x') && y >= (L.spawnY || 0) && Math.hypot(x * T + 8 - P.x, y * T + 8 - P.y) > 64) spots.push([x, y]); })); for (const c of w) { if (!spots.length) break; const [x, y] = spots.splice(rnd(spots.length), 1)[0], f = makeFoe(c, x, y); f.born = .8; foes.push(f); } say('第' + S.wave + '波!', 1.5); sfx('charge'); S.waveT = 1; } } }
    items = items.filter(it => {
      if (Math.abs(it.x - P.x) > 10 || Math.abs(it.y - P.y) > 10) return true;
      if (it.k === 0) { P.key = true; sfx('key'); say('とびらの鍵を 手にいれた!'); }
      else { const v = it.k === 1 ? 35 : 10; if (save.oil >= moil()) { if (!S.fullT || S.t - S.fullT > 3) { S.fullT = S.t; say('灯りは もう満ちている', 1.2); } return true; } save.oil = Math.min(moil(), save.oil + v); sfx('oil'); pop(P.x - 10, P.y - 20, '+' + v, '#f8c850'); say(it.k === 1 ? '星油の小瓶! 灯りが つよくなった' : '星油のしずくを ひろった', 1.5); } return false;
    });
    if (chest && chest.on && !chest.open && Math.abs(chest.x - P.x) < 11 && Math.abs(chest.y - P.y) < 11) {
      chest.open = true; sfx('chestOpen'); burst(chest.x, chest.y, '#f8c850', 16); S.prize.forEach((id, i) => { give(id); S.fx.push({ x: chest.x - 8 + (i - (S.prize.length - 1) / 2) * 18, y: chest.y - 22, vx: 0, vy: -6, t: 2, good: 5, gid: id }); }); if (L.ev && !L.boss) S.evT = 1.6;
      const id = S.prize[0]; say(S.prize.length > 1 ? S.prize.map(i => GOODS[i][0]) .map((n, i) => n + (i ? 'も 手にいれた!' : 'を 手にいれ')) : [GOODS[id][0] + 'を 手にいれた!', fit2(GOODS[id][1])], 5); if (id === 'I03') save.oil = Math.min(moil(), save.oil + 40);
    }
    if (seen && Math.abs(seen.x - P.x) < 11 && Math.abs(seen.y - P.y) < 11) { const id = L.seenPrize; burst(seen.x, seen.y, '#f8c850', 16); S.fx.push({ x: seen.x - 8, y: seen.y - 22, vx: 0, vy: -6, t: 2, good: 5, gid: id }); seen = null; give(id); sfx('chestOpen'); say([GOODS[id][0] + 'を 手にいれた!', fit2(GOODS[id][1])], 5); }
    const tx = Math.floor(P.x / T), ty = Math.floor(P.y / T); S.near = !!L.hint && DIR.some(([a, b]) => at(tx + a, ty + b) === 'S');
    if (S.near && !S.stele) { S.stele = true; sfx('stele'); (save.read = save.read || {})[S.floor] = 1; } if (!S.near) S.stele = false;
    if (!(boss && !alive()) && !save.snuff && !L.still) save.oil = Math.max(0, save.oil - dt * (P.run && P.moving ? 1.5 : 1) * (S.floor >= 90 ? 1.4 : S.floor >= 60 && S.floor < 70 && has('I27') ? .75 : 1) * (at(tx, ty) === 'x' && !has('I15') ? 2 : 1));
    if (save.snuff) { S.cold += dt; if (S.cold > 3 && S.cold % 1 < dt) { save.hp -= 1; pop(P.x - 6, P.y - 18, '-1', '#58a0c8'); if (save.hp <= 0) return die(); } }
    if (save.oil <= 15 && save.oil > 0) { S.lowT -= dt; if (S.lowT <= 0) { sfx('oilLow'); S.lowT = 1.6; } }
    if (save.oil <= 0) { if (!S.out) { S.out = true; sfx('lampOut'); say('灯りが きえた! いそげ!', 3); } S.burn += dt; if (S.burn >= (has('I30') ? 2 : 1)) { const n = has('I30') ? 1 : 2; S.burn = 0; save.hp -= n; pop(P.x - 6, P.y - 18, '-' + n, '#b878c8'); if (save.hp <= 0) return die(); } } else if (S.out) { S.out = false; S.burn = 0; }
    if (!(boss && !alive())) Sound.bgm(!L.boss && save.oil <= 15 ? 'danger' : fieldBgm());
    if (at(tx, ty) === 'E') { finishFloor(); S.mode = 'clear'; S.t = 0; Sound.bgm('clear'); held.length = 0; }
  }
  // 潮・火・流れ・すべる油・台座・鈴
  const phase = (beat, unit, clk) => { const cyc = beat.reduce((a, n) => a + (n + 1) * unit, 0) + unit * 2; let t = clk % cyc; for (const n of beat) { if (t < n * unit) return [true, n * unit - t]; t -= n * unit; if (t < unit) return [false, unit - t]; t -= unit; } return [false, unit * 2 - t]; };
  const windOn = () => !L.windBeat || phase(L.windBeat, .7, S.clock)[0], anchored = () => has('I34') && btn.b, windAt = c => '{}|/'.includes(c) ? true : '()[]'.includes(c) && windOn();
  const subs = () => SUBS.filter(id => has(id) && !(id === 'I41' && save.used41)), records = () => Object.keys(save.got).filter(k => k[0] === 'R').length, fit2 = t => t.length > 24 ? t.slice(0, 23) + '…' : t;
  function speedK() { const c = at(Math.floor(P.x / T), Math.floor(P.y / T)); let k = P.guard ? .5 : P.run ? 1.6 : 1; if (save.snuff) k *= .5; if (c === 'r' && !has('I19')) k *= .7; if (P.chill > 0 && S.frostT <= 0) k *= .6; if (WD[c] !== undefined) { if (anchored()) k *= .6; else if (has('I44') && windAt(c) && WD[c] === P.d) k *= 2; } return k; }
  function fall(n, msg) { const q = P.safe || [P.x, P.y]; burst(P.x, P.y, '#a8d8e8', 10); P.x = q[0]; P.y = q[1]; P.ice = undefined; P.kt = 0; if (P.inv > 0) P.inv = 0; hurt(n, [0, 0]); P.kt = 0; if (S.mode === 'play') say(msg, 1.6); }
  function worldMore(dt, c, px, py) { // 3章から先の仕掛け
    const r = L.rule, k = px + ',' + py; if (S.hold <= 0) S.iclk += dt;
    const iron = L.beat ? phase(L.beat, .8, S.iclk)[0] : S.iclk % 4 < 2.4; if (iron !== S.iron && (iron || S.hasI)) { S.iron = iron; mapDirty = true; if (!iron && at(px, py) !== 'I' && hits(P.x, P.y, 6)) { const q = P.safe; if (q) { P.x = q[0]; P.y = q[1]; } hurt(5, [0, 0]); if (S.mode !== 'play') return; } if (!iron && at(px, py) === 'I') { const q = P.safe; if (q) { P.x = q[0]; P.y = q[1]; } hurt(5, [0, 0]); if (S.mode !== 'play') return; } }
    if (L.vanBeat !== undefined || S.hasZ) { const [on, left] = phase(L.vanBeat || [3, 1, 1], .9, S.iclk), v = on ? (left < (has('I31') ? 1 : .5) ? 1 : 0) : 2; if (v !== S.van) { S.van = v; mapDirty = true; } if (c === 'z' && v === 2) return fall(6, '床が 消えた!'); }
    if (c === '_' && !(has('I44') && P.run)) { const dx = Math.abs(P.x - px * T - 8), dy = Math.abs(P.y - py * T - 8); if (dx < 6 && dy < 6) return fall(8, '足元が 抜けた!'); }
    if (c === 'r' && L.boss !== 'A') { S.hotT += dt; if (S.hotT > .7) { S.hotT = 0; const n = has('I04') ? 1 : 2; save.hp -= n; pop(P.x - 4, P.y - 18, '-' + n, '#e87820'); burst(P.x, P.y + 6, '#e87820', 4); if (save.hp <= 0) return die(); } }
    if (WD[c] !== undefined && windAt(c) && !anchored() && P.kt <= 0) { const [a, b] = DIR[WD[c]]; let m = 150 * dt; const nx = P.x + a * m, ny = P.y + b * m; if (!hits(nx, ny, 6)) { P.x = nx; P.y = ny; } if (Math.random() < .5) S.fx.push({ x: P.x - a * 12 + rnd(10) - 5, y: P.y - b * 12 + rnd(10) - 5, vx: a * 130, vy: b * 130, t: .25, col: '#a8d8e8' }); if (!has('I34') && !S.told) { S.told = true; say('風に 押しもどされる…', 1.6); } }
    if (L.windBeat) { const w = windOn(); if (w !== S.windWas) { S.windWas = w; if (w) sfx('step'); mapDirty = true; } }
    if (c === 'p' && plates.get(k) !== 99) { if (!plates.has(k)) { sfx('pick'); mapDirty = true; } plates.set(k, has('I13') && ![...plates.values()].includes(99) ? 99 : 6); }
    for (const [a, v] of plates) if (v !== 99) { if (v - dt <= 0) { plates.delete(a); mapDirty = true; sfx('pick'); } else plates.set(a, v - dt); }
    if (r && r.plate && !S.done) { const n = map.flat().filter(q => q === 'p').length; if (plates.size >= n) showChest(); }
    if (c === 'q' && S.stood !== k && L.boss !== 'J') { S.rev = !S.rev; sfx('door'); mapDirty = true; say('動く床が 逆になった', 1.2); } S.stood = k;
    if (c === 'Y' && !P.warped) { const w = (L.warps || []).find(w => w.some(q => q[0] === px && q[1] === py)); if (w && Math.abs(P.x - px * T - 8) < 5 && Math.abs(P.y - py * T - 8) < 5) { const q = w[0][0] === px && w[0][1] === py ? w[1] : w[0]; burst(P.x, P.y, '#784890', 14); P.x = q[0] * T + 8; P.y = q[1] * T + 8; P.warped = true; sfx('reflect'); burst(P.x, P.y, '#784890', 14); } } else if (c !== 'Y') P.warped = false;
    if ((c === '*' || c === '@') && !P.moving && P.atk <= 0) { const o = S.standT; S.standT += dt; if (Math.floor(S.standT) > Math.floor(o) && !S.done && ((r && r.code === 'STAND' && c === '*') || (r && r.code === 'DARK' && r.n && dark()))) pop(P.x - 3, P.y - 22, '' + Math.floor(S.standT), '#f8c850'); } else S.standT = 0;
    if (c === '*' && r && r.code === 'STAND' && S.standT >= r.n) showChest();
    if (c === '@' && r && !S.done && !S.failed) {
      const ok = { OIL_KEEP: () => save.oil >= r.n * moil(), BREAK_NONE: () => !S.broke, NO_KILL: () => !S.kills && !(r.nobreak && S.broke), DARK: () => dark() && (!r.n || S.standT >= r.n) }[r.code];
      if (ok && ok()) showChest(); else if (ok && !S.told) { S.told = true; sfx('pick'); say(r.code === 'DARK' ? '灯りが 線を 消している…' : r.code === 'OIL_KEEP' ? '灯りが たりない…' : 'しるしは 応えない…', 2); }
    }
    vines = vines.filter(v => { v.t -= dt; if (v.t > 0 || (Math.abs(P.x - v.x * T - 8) < 15 && Math.abs(P.y - v.y * T - 8) < 15)) return true; map[v.y][v.x] = 'v'; mapDirty = true; return false; });
    for (const d of L.decor || []) if (d[4] === 'oil20' && !S.drank && Math.abs(d[0] * T + 8 - P.x) < 18 && Math.abs(d[1] * T + 8 - P.y) < 22) { S.drank = true; save.oil = Math.min(moil(), save.oil + 20); sfx('oil'); }
  }
  function worldStep(dt) {
    { const c0 = at(Math.floor(P.x / T), Math.floor(P.y / T)); worldMore(dt, c0, Math.floor(P.x / T), Math.floor(P.y / T)); if (S.mode !== 'play') return; }
    S.clock += dt; const px = Math.floor(P.x / T), py = Math.floor(P.y / T), c = at(px, py);
    if (L.tide) { const hi = S.clock % L.tide > L.tide / 2; if (hi !== S.tideHi) { S.tideHi = hi; mapDirty = true; sfx(hi ? 'oil' : 'step'); if (hi && hits(P.x, P.y, 6)) { const s = P.safe || [P.x, P.y]; P.x = s[0]; P.y = s[1]; hurt(4, [0, 0]); if (S.mode !== 'play') return; } } }
    for (const [k, v] of fire) { if (v - dt <= 0) fire.delete(k); else fire.set(k, v - dt); }
    if (!'wzIi_<>^urY()[]{}|/'.includes(c) && !solid(c)) P.safe = [px * T + 8, py * T + 8];
    if (fire.has(px + ',' + py) && P.inv <= 0) { hurt(6, [0, 0], true); if (S.mode !== 'play') return; }
    if ('<>^u'.includes(c) && S.hold <= 0) { const d = { '<': 2, '>': 3, '^': 1, u: 0 }[c] ^ (S.rev ? 1 : 0), v = (S.floor >= 20 ? 40 : 34) * dt, nx = P.x + DIR[d][0] * v, ny = P.y + DIR[d][1] * v; if (!(held.length && held[0] >> 1 !== d >> 1) && !hits(nx, ny, 6)) { P.x = nx; P.y = ny; } }
    if (c === 'y' && !P.guard) { if (held.length) P.slide = held[0]; else if (P.slide !== undefined && P.kt <= 0 && P.atk <= 0) movePlayer(P.slide, 46 * dt); } else P.slide = undefined;
    if (has('I08')) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (at(px + i, py + j) === 'n' && S.clock - S.rang > 1.2) { S.rang = S.clock; sfx('key'); pop(P.x - 4, P.y - 22, '♪', '#f8c850'); }
  }
  function usePick() { // Bは目の前の物に合わせて替わる
    const [dx, dy] = DIR[P.d], x = Math.floor(P.x / T) + dx, y = Math.floor(P.y / T) + dy, f = at(x, y);
    if (f === '~' && has('I07')) { P.pickT = .32; map[y][x] = '='; mapDirty = true; sfx('door'); burst(x * T + 8, y * T + 8, '#985838', 8); burst(x * T + 8, y * T + 12, '#2c6e7e', 6); return; }
    if (bossTool(dx, dy)) return;
    if (f === 'v' && has('I14')) { P.pickT = .32; map[y][x] = '.'; mapDirty = true; sfx('hit'); burst(x * T + 8, y * T + 8, '#70b048', 12); stain(x, y, 'vin'); if (L.regrow) vines.push({ x, y, t: L.regrow }); return; }
    if (has('I14')) { let n = 0; for (const k of [0, 1, 2]) { const a = x - dx + dx * k, b = y - dy + dy * k; if (at(a, b) === 'x') { map[b][a] = '.'; stain(a, b, 'cut'); n++; burst(a * T + 8, b * T + 8, '#c8a050', 8); } } if (n) { P.pickT = .32; mapDirty = true; sfx('swing'); return; } }
    if (f === 'M' && has('I22')) { P.pickT = .32; map[y][x] = '.'; mapDirty = true; sfx('reflect'); S.shake = .15; stain(x, y, 'gla'); burst(x * T + 8, y * T + 8, '#a8d8e8', 18); say('光が 通り 扉が 開いた', 1.4); return; }
    if (f === 'N' && has('I22')) { const k = x + ',' + y, need = (x * 3 + y) % 3 + 1, v = (mir.get(k) || 0); if (v >= 9) return; P.pickT = .32; mir.set(k, v + 1 >= need ? 9 : v + 1); mapDirty = true; sfx('reflect'); if (v + 1 >= need) { S.count++; spark(x * T + 8, y * T + 12); const r = L.rule; if (r && r.code === 'SWITCH') { if (S.count >= r.n) showChest(); else say('光が つながった', 1.4); } } return; }
    if (f === 'F' && has('I26')) { P.pickT = .32; map[y][x] = '.'; mapDirty = true; sfx('wallbreak'); S.shake = .25; stain(x, y, 'ice'); burst(x * T + 8, y * T + 8, '#a8d8e8', 22); return; }
    if (f === 'U') { if (has('I26')) { P.pickT = .32; melt(x, y); return; } if (save.oil > 8) { P.pickT = .32; save.oil -= 8; melt(x, y); return; } }
    if (f === ';' && (has('I14') || has('I01'))) { P.pickT = .32; map[y][x] = '.'; mapDirty = true; sfx('wallbreak'); S.shake = .2; stain(x, y, 'root'); burst(x * T + 8, y * T + 8, '#70b048', 18); return; }
    const no = { '~': '溝が 深い。板が あれば…', v: '枯れた蔓が びっしりだ', M: '鏡の扉だ。手鏡が あれば…', N: '回る鏡だ。手鏡が あれば…', F: '扉が 凍りついている' }[f]; if (no) { say(no, 1.6); return; }
    if (has('I34') && WD[at(x - dx, y - dy)] !== undefined) return;
    if (f === '%' && has('I01')) { P.pickT = .32; if (S.picks > 0) { S.broke++; stain(x, y, 'rub'); map[y][x] = '.'; mapDirty = true; S.picks--; save.oil = Math.max(0, save.oil - 3); sfx('wallbreak'); S.shake = .25; S.freeze = .06; burst(x * T + 8, y * T + 8, wallCol(0), 18); burst(x * T + 8, y * T + 8, wallCol(2), 10); const r = L.rule; if (r && r.code === 'BREAK_N') { S.count++; if (S.count >= r.n) showChest(); } } else { sfx('pick'); say('この階では もう くだけない'); spark(x * T + 8 - dx * 6, y * T + 8 - dy * 6); } return; }
    if (boss && boss.t === 'V' && boss.mode === 'lull' && has('I01')) { P.pickT = .32; const v = valve(boss); if (Math.hypot(v.x - (P.x + dx * 10), v.y - (P.y + dy * 10)) < 18) { boss.mode = 'open'; boss.time = 4; sfx('bossStun'); S.shake = .3; S.freeze = .08; burst(v.x, v.y, '#f8c850', 20); say('排気弁が ひらいた! いまだ!', 2); return; } }
    if (!(boss && alive() && 'VFX'.includes(boss.t)) && useSub()) return;
    if (has('I01')) { P.pickT = .32; sfx('pick'); if (solid(f)) burst(x * T + 8 - dx * 8, y * T + 8 - dy * 8, wallCol(2), 5); } else if (!(S.clock - S.noB < 3)) { S.noB = S.clock; say('まだ 使える道具が ない', 1.2); }
  }
  function useSub() {
    const o = subs(); if (!o.length) return false; const id = o[(S.sub || 0) % o.length];
    if (id === 'I06') { if (S.bottle < 1 || save.oil > moil() - 30) return false; S.bottle--; save.oil = Math.min(moil(), save.oil + 50); sfx('oil'); pop(P.x - 10, P.y - 20, '+50', '#f8c850'); }
    else if (id === 'I10') { if (S.wedge < 1) { say('楔は もう無い', 1.2); return true; } S.wedge--; S.hold = 3; sfx('door'); say('歯車が 止まった', 1.2); }
    else if (id === 'I21') { save.snuff = !save.snuff; S.cold = 0; sfx('lampOut'); mapDirty = true; say(save.snuff ? '灯りを 伏せた' : '灯りを ともした', 1.2); }
    else if (id === 'I28') { if (!S.balm) { say('塗油は もう無い', 1.2); return true; } S.balm = 0; S.frostT = 30; sfx('oil'); say('30秒 冷気を はじく', 1.6); }
    else if (id === 'I41') { save.used41 = true; save.hp = save.mhp; save.oil = moil(); sfx('levelUp'); say('星油の結晶が 溶けた。力が みちる', 2); }
    else if (id === 'I45') { if (!S.flute) { say('もう 吹けない', 1.2); return true; } S.flute--; S.hush = 2; shots = []; sfx('stele'); say('番人たちが 拍に 耳をすます', 1.6); }
    return true;
  }

  // ---- 描画 ----
  const R = (c, x, y, w, h) => { g.fillStyle = c; const a = Math.round(Math.round(x) * RES) / RES, b = Math.round(Math.round(y) * RES) / RES; g.fillRect(a, b, Math.round((Math.round(x) + Math.round(w)) * RES) / RES - a, Math.round((Math.round(y) + Math.round(h)) * RES) / RES - b); }; // 絵は1点単位のまま(画面だけ細かい)
  const center = (s, y, c, z) => Sprites.text(g, s, (W - Sprites.width(s, z)) / 2, y, c, z);
  function bar(x, y, w, v, m, c) { R('#f8f0d8', x - 1, y - 1, w + 2, 8); R('#101018', x, y, w, 6); R(c, x, y, Math.ceil(w * Math.max(0, v) / m), 6); }
  // 地図を光の段ごとに描いておく(変わった時だけ描き直す)
  const mapCv = [0, 1, 2, 3, 4].map(() => Sprites.mk(1, 1)); let mapDirty = true; window.__mapDirty = () => { mapDirty = true; };
  function paintMap() {
    mapDirty = false; const wal = (x, y) => '#%SLlGgnUNj'.includes(at(x, y)), keep = wallPlan(), mw = map[0].length, mh = map.length, opn = (x, y) => x >= 0 && y >= 0 && y < mh && x < mw && !'#%SLlGgnUNj'.includes(map[y][x]), TL = Sprites.tiles, png = Sprites.sheets.tiles && Sprites.sheets.tiles.png;
    mapCv.forEach((c, l) => {
      c.width = mw * T; c.height = mh * T; const x = c.getContext('2d');
      for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) {
        const ch = map[j][i], ox = i * T, oy = j * T, v = (i * 7 + j * 13 + S.floor * 3) % 23, n = { up: opn(i, j - 1), down: opn(i, j + 1), left: opn(i - 1, j), right: opn(i + 1, j), ul: opn(i - 1, j - 1), ur: opn(i + 1, j - 1), dl: opn(i - 1, j + 1), dr: opn(i + 1, j + 1) };
        if (png) { const k = ch === '#' || ch === 'L' || ch === 'l' ? (n.down ? 3 : 2) : { '%': 4, D: 5, d: 6, E: 7, S: 8 }[ch]; Sprites.draw(x, 'tiles', k === undefined ? (v % 5 ? 0 : 1) : k, 0, ox, oy); if (l) { x.globalAlpha = .16 * l; R2(x, '#f8a840', ox, oy); x.globalAlpha = 1; } }
        else if (ch === '#' || ch === 'L' || ch === 'l') { TL.wallCell(x, l, ox, oy, n, v % 2); wallDress(x, l, i, j, ox, oy, n, v, keep.get(i + ',' + j)); } else if (ch === '%') TL.drawCrack(x, l, ox, oy);
        else if (exTile(x, l, ox, oy, ch, i, j, n, v, TL)) { }
        else if (ch === 'S' || ch === 'G' || ch === 'g') TL.wallCell(x, l, ox, oy, n, 0); else if (ch === 'n') TL.wallCell(x, l, ox, oy, n, 1);
        else if (ch === 'w') { TL.drawFloor(x, l, ox, oy, 0); if (S.tideHi && Sprites.sheets.extra2) { Sprites.draw(x, 'extra2', 2, 0, ox, oy); shadeAt(x, l, ox, oy); } else { x.fillStyle = S.tideHi ? ['#1c4878', '#24568a', '#2f6a9c', '#3c80b0', '#58a0c8'][l] : 'rgba(40,90,140,.35)'; x.fillRect(ox, oy + (S.tideHi ? 0 : 4), 16, S.tideHi ? 16 : 8); if (S.tideHi) { x.fillStyle = '#a8d8e8'; x.fillRect(ox + 2, oy + 4, 5, 1); x.fillRect(ox + 8, oy + 10, 6, 1); } } }
        else if (ch === 'y') { TL.drawFloor(x, l, ox, oy, 0); x.fillStyle = ['#2a2410', '#4a3c18', '#6a5420', '#94742c', '#c09a3c'][l]; x.fillRect(ox + 1, oy + 2, 14, 12); x.fillStyle = ['#4a3c18', '#6a5420', '#94742c', '#c09a3c', '#f0c860'][l]; x.fillRect(ox + 3, oy + 4, 4, 1); x.fillRect(ox + 8, oy + 9, 5, 1); }
        else if (ch === '@' && Sprites.sheets.extra2) { Sprites.draw(x, 'extra2', 4, 0, ox, oy); shadeAt(x, l, ox, oy); }
        else if (ch === '=' && Sprites.sheets.extra2) { Sprites.draw(x, 'extra2', 3, 0, ox, oy); shadeAt(x, l, ox, oy); }
        else if (ch === '@') { TL.drawFloor(x, l, ox, oy, 0); x.fillStyle = '#0c0c14'; x.fillRect(ox + 2, oy + 2, 12, 12); x.fillStyle = '#806028'; x.fillRect(ox + 3, oy + 3, 10, 10); x.fillStyle = '#f8c850'; x.fillRect(ox + 6, oy + 6, 4, 4); }
        else if (ch === '=') { x.fillStyle = '#0c0c14'; x.fillRect(ox, oy, 16, 16); x.fillStyle = '#704028'; x.fillRect(ox + 1, oy + 1, 14, 14); x.fillStyle = '#985838'; for (let q = 0; q < 4; q++) x.fillRect(ox + 1 + q * 4, oy + 1, 2, 14); }
        else if (ch === '<' || ch === '>') { TL.drawFloor(x, l, ox, oy, 0); x.fillStyle = 'rgba(60,130,180,.45)'; x.fillRect(ox, oy + 2, 16, 12); x.fillStyle = '#a8d8e8'; for (let e = 0; e < 4; e++) { const a = ch === '>' ? ox + 6 + e : ox + 9 - e; x.fillRect(a, oy + 5 + e, 1, 1); x.fillRect(a, oy + 11 - e, 1, 1); } }
        else if (ch === 'D') TL.drawDoor(x, l, ox, oy, false); else if (ch === 'd') TL.drawDoor(x, l, ox, oy, true); else if (ch === 'E') TL.drawStairs(x, l, ox, oy);
        else if (ch === '~') { R2(x, '#04060a', ox, oy); const e = TL.WALL[l], up = map[j - 1] && map[j - 1][i] !== '~', dn = map[j + 1] && map[j + 1][i] !== '~'; if (up) { x.fillStyle = e[3]; x.fillRect(ox, oy, 16, 2); x.fillStyle = e[1]; x.fillRect(ox, oy + 2, 16, 3); } if (dn) { x.fillStyle = e[3]; x.fillRect(ox, oy + 14, 16, 2); } x.fillStyle = '#12303c'; x.fillRect(ox, oy + 8, 16, 3); x.fillStyle = '#2c6e7e'; x.fillRect(ox + (i * 5) % 9, oy + 8, 5, 1); x.fillRect(ox + (i * 7 + 4) % 10, oy + 10, 4, 1); }
        else { TL.drawFloor(x, l, ox, oy, 0); floorDress(x, l, i, j, ox, oy, ch, v); }
        if (ch === '.' && !S.stain.has(i + ',' + j) && (i * 7 + j * 5 + S.floor * 2) % 13 === 0) orn(x, PX.flo[Math.floor(S.floor / 10)][(i + j) % 2], ox, oy, l);
        if (ch === 'S' && !png) { if (Sprites.sheets.props.png) Sprites.draw(x, 'props', 3, 0, ox, oy); else Sprites.draw(x, 'stele', 0, 0, ox, oy); } if ((ch === 'G' || ch === 'g') && gateArt(x, ch, ox, oy)) { } else if (ch === 'G' || ch === 'g') Sprites.draw(x, 'gate', ch === 'g' ? 1 : 0, 0, ox, oy); if (ch === 'v') Sprites.draw(x, 'vine', 0, 0, ox, oy); if (ch === 'X') Sprites.draw(x, 'props', 2, 0, ox, oy); if (ch === 'l') Sprites.draw(x, 'props', 1, 0, ox, oy);
        if (ch === 't') Sprites.draw(x, 'pillar', 1, 0, ox, oy - 16);
        if (!wal(i, j) && !'~_MFv;TZXDdE'.includes(ch) && !(ch === 'z' && S.van === 2)) { const up = wal(i, j - 1), lf = wal(i - 1, j); x.fillStyle = 'rgba(5,5,10,.34)'; if (up) x.fillRect(ox, oy, 16, 2); if (lf) x.fillRect(ox, oy, 1, 16); x.fillStyle = 'rgba(5,5,10,.18)'; if (up) x.fillRect(ox, oy + 2, 16, 2); if (lf) x.fillRect(ox + 1, oy, 2, 16); if (!up && !lf && wal(i - 1, j - 1)) { x.fillRect(ox, oy, 3, 3); } }
      }
      (S.dec || []).forEach(([i, j, k]) => {
        if (k === 'note1' || k === 'note2') { const ox = i * T, oy = j * T, q = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(ox + a, oy + b, w, h); }; if (k === 'note1') { q('#0c0c14', 3, 6, 10, 8); q('#c8a050', 4, 7, 8, 6); q('#806028', 4, 11, 8, 2); q('#0c0c14', 6, 8, 4, 1); q('#0c0c14', 6, 10, 3, 1); } else { q('#0c0c14', 5, 5, 6, 9); q('#d8d0b0', 6, 6, 4, 7); q('#806028', 6, 7, 3, 1); q('#806028', 6, 9, 4, 1); q('#b83030', 7, 5, 2, 1); } shadeAt(x, l, ox, oy); return; }
        const ox = i * T, oy = j * T, r = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(ox + a, oy + b, w, h); };
        const ea = { tick: [3, 5], code: [3, 6], anvil: [5, 5], arrow: [6, 6], glove: [7, 5], lever: [7, 6], ash: [8, 5], flag: [9, 3], win: [9, 5], hook: [10, 4], win10: [10, 3] }[k];
        if (ea) { if (Sprites.sheets['extra' + ea[0]]) Sprites.draw(x, 'extra' + ea[0], ea[1], 0, ox, oy); }
        else if ((k === 'brush' || k === 'glass') && Sprites.sheets.extra1) Sprites.draw(x, 'extra1', k === 'brush' ? 0 : 1, 0, ox, oy);
        else if (k === 'brush') { r('#0c0c14', 6, 4, 4, 9); r('#985838', 7, 4, 2, 6); r('#0c0c14', 4, 9, 8, 6); r('#c8a050', 5, 10, 6, 2); r('#b8bcb8', 5, 12, 6, 2); }
        else if (k === 'glass') { r('#0c0c14', 4, 6, 8, 6); r('#a8d8e8', 5, 7, 4, 4); r('#58a0c8', 9, 8, 2, 3); r('#f8f0d8', 5, 7, 2, 1); r('#a8d8e8', 11, 12, 2, 2); }
        else if (k === 'line') { r('#d8d0b0', 0, 8, 16, 1); r('#d8d0b0', 3, 12, 10, 1); }
        else if (k === 'mural') { r('#0c0c14', 0, 3, 16, 13); r('#385838', 1, 4, 14, 11); r('#101018', 3, 6, 4, 3); r('#e87820', 4, 7, 1, 1); r('#e87820', 6, 7, 1, 1); r('#f8c850', 5, 10, 1, 1); r('#f8c850', 5, 12, 1, 1); r('#c8a050', 9, 12, 5, 2); r('#f8f0d8', 10, 6, 1, 4); r('#f8f0d8', 12, 6, 1, 2); }
      });
    });
  }
  // 壁の飾りの割りふり: 書き置き > 章の飾り > 管。隣どうしには置かない
  function wallPlan() {
    const m = new Map(), note = new Set((S.dec || []).map(d => d[0] + ',' + d[1])); for (let j = 0; j < map.length; j++) { let last = -9; for (let i = 0; i < map[0].length; i++) {
      if (map[j][i] !== '#' || !map[j + 1] || '#%SLlGgnUNj'.includes(map[j + 1][i])) continue; const v = (i * 7 + j * 13 + S.floor * 3) % 23, o = (i * 5 + j * 11 + S.floor) % 9 === 0, pk = v % 11 === 3 ? 0 : v % 11 === 7 ? 1 : -1; if (!o && pk < 0) continue;
      if ([i - 1, i, i + 1].some(a => note.has(a + ',' + j) || 'SLlGgD'.includes(at(a, j))) || i - last < 2) continue; m.set(i + ',' + j, o ? { o: (i + j * 3 + S.floor) % 4 } : { p: pk }); last = i; } } return m;
  }
  function wallDress(x, l, i, j, ox, oy, n, v, k) {
    const c = Math.floor(S.floor / 10); if (k && n.down && k.p !== undefined && !FD.pipe[c]) Sprites.tiles.drawFace(x, l, ox, oy, k.p ? 7 : 3);
    if ((n.down || n.up) && (i * 11 + j * 5 + S.floor) % 4 === 0) orn(x, FD.cap[c][(i + j) % 2], ox, oy, l); if (!k || !n.down) return;
    if (k.o !== undefined) orn(x, PX.orn[c][k.o], ox, oy, l); else if (FD.pipe[c]) orn(x, FD.pipe[c][k.p], ox, oy, l);
  }
  function floorDress(x, l, i, j, ox, oy, ch, v) {
    const F = Sprites.tiles.FLOOR[l], s = ch === '.' && S.stain.get(i + ',' + j); if (s) return orn(x, FD.stain[s], ox, oy, l);
    if ((i * 3 + j * 5 + S.floor) % 7 === 0) { x.fillStyle = 'rgba(5,5,10,.12)'; x.fillRect(ox, oy + 1, 15, 14); } else if ((i * 5 + j * 2 + S.floor) % 9 === 0) { x.fillStyle = 'rgba(248,240,216,.05)'; x.fillRect(ox, oy + 1, 15, 14); }
    const k = v % 9 === 0 ? 0 : v % 9 === 4 ? 1 : -1; if (k >= 0) for (const q of FD.floor[Math.floor(S.floor / 10)][k].split(';')) { const a = q.slice(1).split(',').map(Number); x.fillStyle = F[q[0] === 'x' ? 1 : 2]; x.fillRect(ox + a[0], oy + a[1], a[2], a[3]); }
  }
  function orn(x, t, ox, oy, l) { for (const q of t.split(';')) { const a = q.slice(1).split(',').map(Number); x.fillStyle = PX.pal[q[0]]; x.fillRect(ox + a[0], oy + a[1], a[2], a[3]); const k = [.62, .42, .2, 0, 0][l]; if (k) { x.fillStyle = 'rgba(8,14,22,' + k + ')'; x.fillRect(ox + a[0], oy + a[1], a[2], a[3]); } } }
  const EXT = { I: () => [3, S.iron ? 2 : 3], q: (i, j) => [3, 4, S.qs.has(i + ',' + j)], v: () => [4, 0], x: () => [4, 2], r: () => [5, 0], p: (i, j) => [5, plates.has(i + ',' + j) ? 2 : 1], N: (i, j) => [6, (mir.get(i + ',' + j) || 0) % 2], Y: () => [6, 3], i: () => [7, 0], F: () => [7, 1], U: () => [7, 3], '*': () => S.floor === 68 ? [7, 4] : [3, 4], z: () => [8, S.van], _: () => [9, 0], '@': () => S.floor === 74 ? [8, 4] : S.floor === 94 ? [10, 5] : S.floor === 81 ? [9, 2] : S.floor === 43 ? [5, 4] : S.floor > 89 ? [10, 2] : null };
  function exTile(x, l, ox, oy, ch, i, j, n, v, TL) {
    if (S.floor < 20 && ch !== 'v') return false;
    if ('><^u'.includes(ch)) { const sh = Sprites.sheets.extra3; TL.drawFloor(x, l, ox, oy, 0); let d = { '<': 2, '>': 3, '^': 1, u: 0 }[ch] ^ (S.rev ? 1 : 0); if (sh) { x.save(); x.translate(ox + 8, oy + 8); if (d < 2) x.rotate(d ? -Math.PI / 2 : Math.PI / 2); x.drawImage(sh.img, (d === 2 ? 1 : 0) * 16, 0, 16, 16, -8, -8, 16, 16); x.restore(); shadeAt(x, l, ox, oy); } return true; }
    if (WD[ch] !== undefined) { TL.drawFloor(x, l, ox, oy, 0); const d = WD[ch], on = '{}|/'.includes(ch) || windOn(); x.fillStyle = on ? '#a8d8e8' : '#505868'; for (let k = 0; k < 3; k++) { if (DIR[d][0]) { x.fillRect(ox + 2 + k * 2, oy + 3 + k * 5, 9, 1); x.fillRect(ox + (d === 3 ? 10 : 3) + k * 2 - (d === 3 ? 0 : 1), oy + 2 + k * 5, 1, 3); } else { x.fillRect(ox + 3 + k * 5, oy + 2 + k * 2, 1, 9); x.fillRect(ox + 2 + k * 5, oy + (d === 0 ? 10 : 3) + k * 2 - (d === 0 ? 0 : 1), 3, 1); } } return true; }
    if (ch === 'j') { TL.wallCell(x, l, ox, oy, n, v); return true; }
    if (ch === 'M') { TL.drawFloor(x, l, ox, oy, 0); x.fillStyle = '#0c0c14'; x.fillRect(ox, oy, 16, 16); x.fillStyle = '#c8a050'; x.fillRect(ox + 1, oy + 1, 14, 14); x.fillStyle = ['#2a4a68', '#386088', '#4880a8', '#68a8c8', '#a8d8e8'][l]; x.fillRect(ox + 3, oy + 3, 10, 10); x.fillStyle = '#f8f0d8'; x.fillRect(ox + 5, oy + 4, 1, 5); x.fillRect(ox + 7, oy + 4, 1, 3); return true; }
    if (ch === ';') { TL.drawFloor(x, l, ox, oy, 0); for (const [a, b, w, h, c] of [[1, 6, 14, 5, '#0c0c14'], [2, 7, 12, 3, '#385838'], [5, 1, 5, 14, '#0c0c14'], [6, 2, 3, 12, '#507840'], [7, 2, 1, 12, '#70b048']]) { x.fillStyle = c; x.fillRect(ox + a, oy + b, w, h); } return true; }
    const e = EXT[ch] && EXT[ch](i, j); if (!e) return false; const sh = Sprites.sheets['extra' + e[0]], wallish = 'NU'.includes(ch);
    if (wallish) TL.wallCell(x, l, ox, oy, n, 0); else TL.drawFloor(x, l, ox, oy, 0);
    if (ch === 'z' && S.van === 2) { x.fillStyle = '#050508'; x.fillRect(ox, oy, 16, 16); x.fillStyle = '#2a2030'; x.fillRect(ox + 1, oy + 1, 14, 1); return true; }
    if (sh) Sprites.draw(x, 'extra' + e[0], e[1], 0, ox, oy + (e[2] ? 1 : 0)); if (!wallish && ch !== 'r') shadeAt(x, l, ox, oy);
    if (ch === 'N' && mir.get(i + ',' + j) === 9) { x.fillStyle = '#58e8f8'; x.fillRect(ox + 7, oy + 10, 2, 6); } return true;
  }
  function gateArt(x, ch, ox, oy) { const c = Math.floor(S.floor / 10) + 1, e = { 4: [4, 3], 8: [8, 3], 9: [9, 1] }[c]; if (!e || !Sprites.sheets['extra' + e[0]]) return false; Sprites.draw(x, 'extra' + e[0], e[1], 0, ox, oy); return true; }
  function shadeAt(x, l, ox, oy) { const a = [.62, .42, .2, 0, 0][l]; if (a) { x.fillStyle = 'rgba(8,14,22,' + a + ')'; x.fillRect(ox, oy, 16, 16); } }
  const R2 = (x, c, ox, oy) => { x.fillStyle = c; x.fillRect(ox, oy, 16, 16); };
  // 網かけの円(2px単位・4x4の網)
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], discs = new Map();
  function disc(r, soft) {
    r = Math.round(r / 2) * 2; const key = r + '_' + soft; let c = discs.get(key); if (c) return c; if (discs.size > 60) discs.clear();
    c = Sprites.mk(r * 2 + 8, r * 2 + 8); const x = c.getContext('2d'), o = r + 4; x.fillStyle = '#fff';
    for (let j = 0; j < c.height; j += 2) for (let i = 0; i < c.width; i += 2) { const d = Math.hypot(i + 1 - o, j + 1 - o) + ((BAYER[(j / 2 % 4) * 4 + i / 2 % 4] + .5) / 16 - .5) * soft; if (d < r) x.fillRect(i, j, 2, 2); }
    discs.set(key, c); return c;
  }
  const buf = Sprites.mk(VW, VH), bx = buf.getContext('2d');
  function masked(paint, px, py, r, soft) { bx.globalCompositeOperation = 'source-over'; bx.clearRect(0, 0, VW, VH); paint(bx); const m = disc(r, soft); bx.globalCompositeOperation = 'destination-in'; bx.drawImage(m, Math.round(px - m.width / 2), Math.round(py - m.height / 2)); bx.globalCompositeOperation = 'source-over'; g.drawImage(buf, VX, VY); }
  function light() { const o = save.oil, add = has('I03') ? 1 : 0; if (save.snuff) return 1.6 * T; let r = o > 40 ? 6 + add : o > 15 ? 3.5 + add : o > 0 ? 2 : has('I30') ? 1.6 : 1.1; if (L.big && o > 15) r += 1.5; if (o <= 40 && Math.floor(S.t * 8) % 2) r -= .25; return r * T; }
  function drawField() {
    if (mapDirty) paintMap(); const mw = map[0].length * T, mh = map.length * T, cl = (v, m, w) => m < w ? (m - w) / 2 : Math.max(0, Math.min(m - w, v));
    let cx = Math.round(cl(P.x - VW / 2, mw, VW)), cy = Math.round(cl(P.y - VH / 2, mh, VH)); if (S.shake > 0) { const k = opt('shake') ? .5 : 1; cx += Math.round((rnd(5) - 2) * k); cy += Math.round((rnd(3) - 1) * k); if (mw >= VW) cx = Math.max(0, Math.min(mw - VW, cx)); if (mh >= VH) cy = Math.max(0, Math.min(mh - VH, cy)); }
    R('#050508', VX, VY, VW, VH); const px = P.x - cx, py = P.y - cy, r = light(), flick = Math.floor(S.t * 6) % 3 === 0 ? 2 : 0, rings = [r, r * .7 - flick, r * .52, r * .36 - flick, r * .2];
    for (let l = 0; l < 5; l++) { if (rings[l] < 6) continue; masked(x => x.drawImage(mapCv[l], -cx, -cy), px, py, rings[l], l ? 8 : 22); }
    drawTiles(cx, cy, r);
    if (fire.size) masked(x => { x.save(); x.translate(-cx, -cy); for (const k of fire.keys()) { const [a, b] = k.split(',').map(Number), f = Math.floor(S.t * 12 + a) % 3; if (Sprites.sheets.extra2) { Sprites.draw(x, 'extra2', 6, 0, a * T, b * T - 2 + (f === 1 ? 1 : 0), null, f === 2); continue; } x.fillStyle = '#b83030'; x.fillRect(a * T + 1, b * T + 4, 14, 11); x.fillStyle = '#e87820'; x.fillRect(a * T + 3, b * T + 2 + f, 9, 11 - f); x.fillStyle = '#f8c850'; x.fillRect(a * T + 5 + f, b * T + 6, 4, 7); } x.restore(); }, px, py, Math.max(r, 90), 8);
    if (L.rule && L.rule.beat) map.forEach((row, j) => row.forEach((c, i) => { if (c !== 'G') return; let a = 0; const t = S.clock % 3, on = L.rule.beat.some(n => { const z = t >= a && t < a + n * .25; a += (n + 1) * .25; return z; }); if (on) { R('#f8c850', VX + i * T - cx + 5, VY + j * T - cy + 9, 6, 6); R('#f8f0d8', VX + i * T - cx + 6, VY + j * T - cy + 10, 4, 4); } }));
    if (L.line && (dark() || has('I23'))) { g.globalAlpha = dark() ? .55 + .35 * Math.sin(S.t * 4) : .3; L.line.forEach(([i, j], k) => { const X = VX + i * T - cx, Y = VY + j * T - cy, q = L.line[k + 1]; if (Y < VY - 16 || Y > VY + VH) return; g.fillStyle = '#58e8f8'; if (q) g.fillRect(X + 7 + Math.min(0, q[0] - i) * 16, Y + 7 + Math.min(0, q[1] - j) * 16, q[0] !== i ? 18 : 2, q[1] !== j ? 18 : 2); else { g.fillRect(X + 2, Y + 7, 12, 2); g.fillRect(X + 7, Y + 2, 2, 12); } }); g.globalAlpha = 1; R('#0c0c14', 0, 0, W, VY); }
    if (has('I25')) (L.warps || []).forEach(w => w.forEach(([i, j], k) => { const o = w[1 - k], X = VX + i * T - cx + 8, Y = VY + j * T - cy + 8, [ux, uy] = unit(o[0] - i, o[1] - j); if (Math.hypot(X - VX - px, Y - VY - py) < r) R('#f8f0d8', X + ux * 10 - 1, Y + uy * 10 - 1, 3, 3); }));
    // 燭台のまわりの小さな光
    map.forEach((row, j) => row.forEach((c, i) => { if (c !== 'L') return; const lx = i * T + 8 - cx, ly = j * T + 8 - cy; if (lx < -40 || ly < -40 || lx > VW + 40 || ly > VH + 40) return; masked(x => x.drawImage(mapCv[2], -cx, -cy), lx, ly, 22 + flick, 8); masked(x => { Sprites.draw(x, 'props', 0, 0, lx - 8, ly - 8); }, lx, ly, 20, 2); }));
    masked(x => {
      x.save(); x.translate(-cx, -cy);
      sleepers.forEach(f => Sprites.draw(x, f.name, 3, 0, f.x - 8, f.y - 9)); if (S.idol) Sprites.draw(x, 'boss05', 4, 0, S.idol.x - 32, S.idol.y - 40);
      items.forEach(it => { shadow(x, it.x, it.y + 7, it.k === 2 ? 6 : it.k ? 8 : 10); Sprites.draw(x, 'items', it.k, 0, it.x - 8, it.y - 9 + (Math.floor(S.t * 3) % 2)); });
      if (seen) shadow(x, seen.x, seen.y + 6, 14); if (chest && chest.on) shadow(x, chest.x, chest.y + 6, 14);
      if (seen) Sprites.draw(x, 'chest', 0, 0, seen.x - 8, seen.y - 8); if (chest && chest.on) Sprites.draw(x, 'chest', chest.open ? 1 : 0, 0, chest.x - 8, chest.y - 8);
      const all = foes.map(f => ({ y: f.y, d: () => drawFoe(x, f) })); all.push({ y: P.y, d: () => drawHero(x) }); bosses().forEach(b => all.push({ y: b.t !== 'A' ? b.y + 14 : b.y + 6, d: () => BOSS2.includes(b.t) ? drawBoss2(x, b) : drawBoss(x, b) }));
      map.forEach((row, j) => row.forEach((c, i) => { if (c === 'T') all.push({ y: j * T + 10, d: () => { shadow(x, i * T + 8, j * T + 14, 16); Sprites.draw(x, 'pillar', 0, 0, i * T, j * T - 16); } }); }));
      all.sort((a, b) => a.y - b.y).forEach(o => o.d());
      S.fx.forEach(p => { if (p.gid && p.gid[0] === 'I') goodIcon(x, p.gid, p.x, p.y); else if (p.good === 5 && Sprites.sheets.record) Sprites.draw(x, 'record', Math.floor(S.t * 4) % 2, 0, p.x, p.y); else if (p.good !== undefined) Sprites.draw(x, 'goods', p.good, 0, p.x, p.y); else if (p.eff !== undefined) { } else if (!p.s) { x.fillStyle = p.col; x.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); } });
      x.restore();
    }, px, py, r, 8);
    if (shots.length) masked(x => { x.save(); x.translate(-cx, -cy);
      shots.forEach(s => { if (Sprites.sheets.shots) { x.save(); x.translate(Math.round(s.x), Math.round(s.y)); x.rotate(Math.round(Math.atan2(s.vy, s.vx) / (Math.PI / 4)) * Math.PI / 4); Sprites.draw(x, 'shots', s.mine ? 7 : [0, 1, 4, 3, 2, 4, 5, 7, 6][s.kind], 0, -8, -8); x.restore(); return; } const a = Math.floor(S.t * 16) % 2, q = (c, dx, dy, n) => { x.fillStyle = c; x.fillRect(Math.round(s.x + dx - n / 2), Math.round(s.y + dy - n / 2), n, n); }, m = Math.hypot(s.vx, s.vy), ux = -s.vx / m, uy = -s.vy / m; const C = s.mine ? ['#2f5a94', '#58a0c8', '#f8f0d8'] : s.kind === 2 ? ['#1c4878', '#2f6a9c', '#a8d8e8'] : s.kind ? ['#402810', '#c8a050', '#f8c850'] : ['#b83030', '#e87820', '#f8f0d8']; q(C[0], ux * 7, uy * 7, 3 + a); q(C[0], 0, 0, 8); q(C[1], ux * 3, uy * 3, 5); q(C[1], 0, 0, 6); q(C[2], 0, 0, 3); });
      x.restore(); }, px, py, r + 44, 12);
    drawNight(cx, cy, r);
    S.fx.forEach(p => { if (!p.s) return; const w = Sprites.width(p.s, 10), X = Math.max(VX + 3, Math.min(VX + VW - w - 3, VX + p.x - cx)), Y = Math.max(VY + 2, Math.min(VY + VH - 13, VY + p.y - cy)); otext(g, p.s, X, Y, p.col, 10); });
    drawPlus(cx, cy, px, py, r);
    if (S.out) { // 油切れ: 闇の縁だけ紫にまたたく
      if (Math.floor(S.t * 4) % 2) { R('#202048', VX, VY, VW, 1); R('#202048', VX, VY + VH - 1, VW, 1); }
    }
    { const o = subs(); if (o.length && !S.beat) { R('#0c0c14', VX + VW - 20, VY + 2, 18, 18); goodIcon(g, o[(S.sub || 0) % o.length], VX + VW - 19, VY + 3); } }
    if (has('I11')) { const on = (S.clock % .5) < .12; R(on ? '#f8c850' : '#403020', VX + 3, VY + 3, 4, 4); }
    if (has('I35') && L.windBeat) { const [on, t] = phase(L.windBeat, .7, S.clock); Sprites.text(g, (on ? '風 ' : '凪 ') + t.toFixed(1), VX + 12, VY + 2, on ? '#a8d8e8' : '#888c90', 10); }
    if (S.frostT > 0) R('#a8d8e8', VX + 2, VY + VH - 3, Math.ceil(S.frostT * 4), 2);
    if (boss && alive()) { R('#0c0c14', 46, VY + VH - 12, 164, 10); bar(50, VY + VH - 10, 156, bosses().reduce((a, b) => a + b.hp, 0), bosses().reduce((a, b) => a + b.mhp, 0), '#e05028'); if (boss.t === 'X') for (let k = 1; k < 4; k++) R('#f8f0d8', 50 + 39 * k, VY + VH - 10, 1, 6); }
  }
  const shadow = (x, X, Y, w) => { X = Math.round(X); Y = Math.round(Y); x.fillStyle = 'rgba(5,5,8,.5)'; x.fillRect(X - w / 2, Y, w, 2); x.fillRect(X - w / 2 + 2, Y - 1, w - 4, 1); x.fillRect(X - w / 2 + 2, Y + 2, w - 4, 1); };
  const otext = (x, s, X, Y, col, z) => { for (const [a, b] of DIR) Sprites.text(x, s, X + a, Y + b, '#0c0c14', z); Sprites.text(x, s, X, Y, col, z); };
  // 仕掛けの動き(地図は描き直さず、上に重ねる)
  function drawTiles(cx, cy, r) {
    const t = S.t, x0 = Math.max(0, Math.floor(cx / T)), x1 = Math.min(map[0].length - 1, Math.floor((cx + VW) / T)), y0 = Math.max(0, Math.floor(cy / T)), y1 = Math.min(map.length - 1, Math.floor((cy + VH) / T)), dop = gate && at(gate.x, gate.y) === 'd'; g.save(); g.beginPath(); g.rect(VX, VY, VW, VH); g.clip();
    const iL = S.hasI && S.hold <= 0 ? (L.beat ? phase(L.beat, .8, S.iclk)[1] : S.iclk % 4 < 2.4 ? 2.4 - S.iclk % 4 : 4 - S.iclk % 4) : 9;
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const c = map[j][i]; if (c === '.' || c === '#') continue; const d = Math.hypot(i * T + 8 - P.x, j * T + 8 - P.y); if (d > r - 4) continue; const X = VX + i * T - cx, Y = VY + j * T - cy, h = (i * 37 + j * 61) % 97, q = (col, a, b, w, e) => R(col, X + a, Y + b, w, e); g.globalAlpha = Math.max(.15, 1 - d / r * .85);
      if (c === 'w') { if (S.tideHi) { const a = Math.floor(t * 5 + h) % 20 - 4; for (const [o, y] of [[0, 4], [9, 10]]) { const b = (a + o) % 16; if (b >= 0 && b < 12) q('#a8d8e8', b, y, 4, 1); } } else if (Math.floor(t * 2 + h) % 5 === 0) q('#58a0c8', h % 12, 6, 3, 1); }
      else if ('<>^u'.includes(c)) { if (S.hold > 0) { q('#f04838', 7, 7, 2, 2); continue; } const dd = { '<': 2, '>': 3, '^': 1, u: 0 }[c] ^ (S.rev ? 1 : 0), [a, b] = DIR[dd], p = Math.floor(t * (S.floor >= 20 ? 24 : 18)) % 16 - 8, col = S.floor >= 20 ? '#f8c850' : '#f8f0d8'; for (const o of [-3, 3]) q(col, 7 + a * p + (a ? 0 : o), 7 + b * p + (b ? 0 : o), a ? 3 : 1, b ? 3 : 1); }
      else if (c === 'y') { const p = (t * 1.2 + h * .13) % 4; if (p < 1 && !fire.has(i + ',' + j)) q('#f8e8a0', 3 + Math.floor(p * 9), 5 + h % 5, 2, 1); }
      else if (c === 'r') { const p = (t + h * .21) % 1.7; if (p < .5) { const a = 2 + h % 11, b = 2 + (h * 3) % 11; q('#f8c850', a, b, 2, 2); if (p > .3) q('#f8f0d8', a, b - 1, 1, 1); } }
      else if (c === 'i') { const p = (t * .8 + h * .17) % 3; if (p < .25) { const a = 3 + h % 10, b = 3 + (h * 5) % 10; q('#fff', a, b - 1, 1, 3); q('#fff', a - 1, b, 3, 1); } }
      else if (WD[c] !== undefined) { const [a, b] = DIR[WD[c]], on = '{}|/'.includes(c) || windOn(); if (on) for (const o of [0, 1]) { const p = Math.floor(t * 46 + h + o * 9) % 18 - 9, e = o * 7 - 4; q('#f8f0d8', 7 + a * p + (a ? 0 : e), 7 + b * p + (b ? 0 : e), a ? 4 : 1, b ? 4 : 1); } else if (h % 3 === 0) q('#888c90', 7, 11 - Math.floor(t * 2) % 2, 2, 1); }
      else if (c === 'z') { if (S.van === 1 && Math.floor(t * 8) % 2) { for (const [a, b, w, e] of [[0, 0, 16, 1], [0, 15, 16, 1], [0, 0, 1, 16], [15, 0, 1, 16]]) q('#f04838', a, b, w, e); } else if (S.van === 0) { q('#f8f0d8', 1, 1, 2, 1); q('#f8f0d8', 13, 14, 2, 1); } else q('#784890', 7, 7, 2, 1); }
      else if (c === 'I') { if (iL < .6 && Math.floor(t * 10) % 2) for (const a of [0, 15]) q(S.iron ? '#f04838' : '#70b048', a, 2, 1, 12); }
      else if (c === 'p') { const v = plates.get(i + ',' + j); if (v === 99) q('#70b048', 3, 14, 10, 1); else if (v) { q('#0c0c14', 2, 13, 12, 3); q(v < 2 ? '#f04838' : '#f8c850', 3, 14, Math.ceil(v / 6 * 10), 1); } }
      else if (c === 'Y') for (let k = 0; k < 3; k++) { const a = t * 2.4 + k * 2.1; q('#b878c8', 7 + Math.round(Math.cos(a) * 6), 7 + Math.round(Math.sin(a) * 4), 2, 1); }
      else if (c === 'l') { const p = (t * 7 + h) % 14; if (p < 9) q('#888c90', 7 + (Math.floor(p / 3) % 2), 4 - Math.floor(p), 1, 2); }
      else if (c === 'S') { if (L.hint && !(save.read || {})[S.floor] && Math.floor(t * 2) % 2) { q('#58e8f8', 3, 2, 1, 3); q('#58e8f8', 2, 3, 3, 1); q('#58e8f8', 12, 8, 1, 1); } }
      else if (c === 'E') { if (dop || !gate) for (let k = 0; k < 2; k++) { const p = (t * 9 + k * 7) % 14; q('#f8c850', 4 + k * 7, 14 - Math.floor(p), 1, 2); } }
      else if (c === 'D') { if (P.key && Math.floor(t * 3) % 2) { q('#f8f0d8', 5, 7, 2, 3); q('#f8f0d8', 9, 7, 2, 3); } }
      else if (c === 'X') { if (Math.floor(t * 2 + h) % 3 === 0) { q('#f8f0d8', 11, 3, 1, 3); q('#f8f0d8', 10, 4, 3, 1); } }
      else if ('q@*'.includes(c)) { const p = Math.floor(t * 2) % 4, n = [[0, 0], [14, 0], [14, 14], [0, 14]][p], lit = c === 'q' ? '#58a0c8' : S.done && (!chest || chest.on) ? '#70b048' : '#f8c850'; q(lit, n[0], n[1], 2, 2); }
      else if (c === '%') { if ((t * 1.1 + h * .3) % 5 < .3) q(wallCol(2), 4 + h % 8, 12, 1, 2); }
      else if (c === 'G') { if (!(L.rule && L.rule.beat) && Math.floor(t * 2) % 2) q('#f8c850', 7, 13, 2, 1); }
      else if (c === '_') { if ((t + h * .3) % 3 < .4) q('#3c4048', h % 12, 12 - Math.floor(((t + h * .3) % 3) * 20), 2, 1); }
    }
    (S.dec || []).forEach(d => { const X = VX + d[0] * T - cx, Y = VY + d[1] * T - cy, D = Math.hypot(d[0] * T + 8 - P.x, d[1] * T + 8 - P.y); if (d[5] === undefined || D > r - 6 || (meta.st.ins || {})[d[5]]) return; g.globalAlpha = 1; if ((t + d[0]) % 1.4 < .35) { R('#f8f0d8', X + 12, Y + 4, 1, 3); R('#f8f0d8', X + 11, Y + 5, 3, 1); } });
    map.forEach((row, j) => row.forEach((c, i) => { if (c !== 'L') return; g.globalAlpha = .9; const p = (t * 10 + i * 5) % 12, X = VX + i * T - cx, Y = VY + j * T - cy; R('#f8c850', X + 7 + (Math.floor(p / 4) % 2) * 2 - 1, Y - Math.floor(p), 1, 1); if (Math.floor(t * 9 + i) % 3 === 0) R('#f8f0d8', X + 7, Y + 2, 2, 2); }));
    g.globalAlpha = 1; g.restore();
  }
  function drawNight(cx, cy, r) { // 灯りの外: 番人の目と 油瓶の光
    g.save(); g.beginPath(); g.rect(VX, VY, VW, VH); g.clip();
    foes.forEach((f, k) => { const d = Math.hypot(f.x - P.x, f.y - P.y); if (d < r || d > r + 42 || f.blink || f.born > 0 || (S.t + k) % 3 < .15) return; const X = Math.round(VX + f.x - cx), Y = Math.round(VY + f.y - cy) - 4, c = L.calm ? '#58a0c8' : f.mode === 'ready' || f.mode === 'charge' ? '#f04838' : '#c88038'; R(c, X - 3, Y, 2, 1); R(c, X + 2, Y, 2, 1); });
    items.forEach(it => { const d = Math.hypot(it.x - P.x, it.y - P.y); if (it.k === 0 || d < r || d > r + 56) return; if (Math.floor(S.t * 3 + it.x) % 3) R('#806028', VX + it.x - cx - 1, VY + it.y - cy, 2, 2); });
    items.forEach(it => { const d = Math.hypot(it.x - P.x, it.y - P.y); if (it.k !== 1 || d > r) return; const m = disc(12, 14); g.globalAlpha = .1 + .03 * Math.sin(S.t * 4); g.drawImage(m, Math.round(VX + it.x - cx - m.width / 2), Math.round(VY + it.y - cy - m.height / 2)); g.globalAlpha = 1; }); g.restore();
  }
  function drawFoe(x, f) {
    if (!Sprites.sheets[f.name]) { x.fillStyle = '#c88038'; x.fillRect(Math.round(f.x) - 4, Math.round(f.y) - 6, 8, 10); return; } // 絵が届くまで
    if (f.born > 0) { if (Math.floor(f.born * 20) % 2) Sprites.draw(x, f.name, 0, 0, f.x - 8, f.y - 8, '#784890'); return; }
    const four = Sprites.sheets[f.name].img.width >= 64, i = L.calm ? (pulsing(f) ? 1 : 0) : f.t === 'd' ? (f.mode === 'shell' ? 1 : 0) : f.t === 'a' ? (f.pulse % 2 > .5 && f.pulse % 2 < 1.25 ? 1 : 0) : f.t === 's' ? (pulsing(f) ? (four ? 2 : 1) : four ? Math.floor(f.pulse * 3) % 2 : 0) : f.mode === 'ready' ? (four ? 2 : 1) : Math.floor(f.pulse * (f.mode === 'walk' ? 6 : 14)) % 2, j = f.mode === 'ready' ? rnd(3) - 1 : 0, fl = 'm0'.includes(f.t) ? f.d === 3 : f.d === 2;
    { const fl = FD.fly.includes(f.name); shadow(x, f.x, f.y + (fl ? 8 : 5), fl ? 8 : 'hkd48'.includes(f.t) ? 14 : 12); } const fy = f.y - 9 + (f.t === 'b' ? -3 : 0); if ('sf06+'.includes(f.t)) for (const [a, b] of [[-1, 0], [1, 0], [0, -1]]) Sprites.draw(x, f.name, i, 0, f.x - 8 + j + a, fy + b, '#6c6470', fl); Sprites.draw(x, f.name, i, 0, f.x - 8 + j, f.y - 9 + (f.t === 'b' ? -3 : 0), f.flash > 0, fl); if (f.ice > 0) { x.fillStyle = 'rgba(168,216,232,.6)'; x.fillRect(Math.round(f.x) - 7, Math.round(f.y) - 8, 14, 15); } if (f.mode === 'ready') otext(x, '!', f.x - 3, f.y - 23 - (Math.floor(S.t * 10) % 2), '#f8c850');
  }
  function drawBoss(x, b) {
    const j = b.mode === 'ready' ? rnd(3) - 1 : 0;
    if (b.t === 'A') { shadow(x, b.x, b.y + 15, 38); const i = { idle: 0, ready: 1, charge: 2, stun: 3, dead: 4 }[b.mode]; Sprites.draw(x, Sprites.sheets.boss05 ? 'boss05' : 'boss10', i, 0, b.x - (Sprites.sheets.boss05 ? 32 : 24) + j, b.y - (Sprites.sheets.boss05 ? 40 : 28) + (b.mode === 'idle' ? Math.floor(b.anim * 4) % 2 : 0), b.flash > 0, b.mode === 'charge' && b.dx ? b.dx > 0 : b.face > 0); if (b.mode === 'stun') for (let k = 0; k < 3; k++) { const a = b.anim * 5 + k * 2.1; x.fillStyle = '#f8c850'; x.fillRect(Math.round(b.x + Math.cos(a) * 14), Math.round(b.y - 34 + Math.sin(a) * 4), 3, 3); } return; }
    if (b.t === 'W') { Sprites.drawFit(x, 'boss20', { suck: 1, wave: 2, lull: 0, open: 3, dead: 4 }[b.mode], 0, b.x, b.y + (b.mode === 'lull' ? Math.floor(b.anim * 3) % 2 : 0), 48, b.flash > 0); return; }
    const v = valve(b), dv = () => { const on = b.mode === 'open', can = b.mode === 'lull'; x.fillStyle = '#0c0c14'; x.fillRect(Math.round(v.x) - 7, Math.round(v.y) - 7, 14, 14); x.fillStyle = b.mode === 'dead' ? '#545860' : on ? '#f8c850' : can && Math.floor(b.anim * 8) % 2 ? '#f8f0d8' : '#c8a050'; x.fillRect(Math.round(v.x) - 5, Math.round(v.y) - 5, 10, 10); x.fillStyle = on ? '#f04838' : '#806028'; x.fillRect(Math.round(v.x) - 2, Math.round(v.y) - 5, 4, 10); x.fillRect(Math.round(v.x) - 5, Math.round(v.y) - 2, 10, 4); };
    if (b.d === 0) dv(); const i = b.mode === 'wind' && b.shot > .75 ? 2 : { wind: 1, lull: 0, open: 3, dead: 4 }[b.mode]; Sprites.draw(x, 'boss10', i, 0, b.x - 24, b.y - 26, b.flash > 0, P.x > b.x); if (b.d !== 0) dv();
  }
  function drawBoss2(x, b) {
    const d = BOSS[b.t], z = d[2], j = b.mode === 'ready' && b.t !== 'F' && b.t !== 'X' ? rnd(3) - 1 : 0, bob = b.mode === 'idle' ? Math.floor(b.anim * 3) % 2 : 0;
    const f = b.mode === 'dead' ? 4 : isOpen(b) ? 3 : { idle: 0, ready: 1, charge: 2, shot: 2, wind: 1, lull: 0 }[b.mode] || 0, fr = b.t === 'K' ? ({ wind: 1, lull: 2, dead: 4 }[b.mode] || 0) : b.t === 'X' && b.mode === 'lull' ? 3 : f;
    const sprite = (X, Y, i, white) => { const size = Math.min(z, (b.r || 18) * 2 + 8); if (b.mode !== 'dead' && 'HNSYKa'.includes(b.t)) shadow(x, X, Y + size / 2 - 3, Math.round(size * .33) * 2); Sprites.drawFit(x, d[1], i, 0, X + j, Y + bob, size, white, 'HaSYK'.includes(b.t) && b.face > 0); };
    if (b.t === 'F' && b.spots && b.mode !== 'dead') { b.spots.forEach((p, i) => { if (i === b.real || b.mode === 'open') { if (i === b.real) { x.fillStyle = has('I31') ? 'rgba(0,0,0,.95)' : 'rgba(5,5,8,.7)'; x.fillRect(Math.round(p.x) - 22, Math.round(p.y) + 18, 44, 7); } } if (b.mode === 'open' ? i === b.real : true) sprite(p.x, p.y, b.mode === 'open' ? 3 : b.mode === 'ready' ? (Math.floor(b.anim * 3) % 2 ? 1 : 0) : 0, b.flash > 0 && i === b.real); }); return; }
    if (b.t === 'M' && b.mode === 'ready') { x.strokeStyle = Math.floor(b.anim * 12) % 2 ? '#58e8f8' : '#2f5a94'; x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(P.x, P.y); x.stroke(); }
    sprite(b.x, b.y, fr, b.flash > 0);
    if (b.t === 'X' && b.mode !== 'dead') clasps(b).forEach(c => { const gone = (b.mask || 0) >> c.i & 1; if (gone) return; const glow = b.mode === 'lull' && (Math.floor(b.anim * 8) % 2 || has('I42')); x.fillStyle = '#0c0c14'; x.fillRect(Math.round(c.x) - 5, Math.round(c.y) - 5, 10, 10); x.fillStyle = glow ? '#f8c850' : '#806028'; x.fillRect(Math.round(c.x) - 4, Math.round(c.y) - 4, 8, 8); x.fillStyle = '#b83030'; x.fillRect(Math.round(c.x) - 1, Math.round(c.y) - 4, 2, 8); });
    if (isOpen(b) && b.t !== 'K') for (let k = 0; k < 3; k++) { const a = b.anim * 5 + k * 2.1; x.fillStyle = '#f8c850'; x.fillRect(Math.round(b.x + Math.cos(a) * 14), Math.round(b.y - z / 2 + Math.sin(a) * 4), 3, 3); }
    if ('MGY'.includes(b.t) && b.shell) for (let k = 0; k < b.shell; k++) { x.fillStyle = '#a8d8e8'; x.fillRect(Math.round(b.x) - 8 + k * 7, Math.round(b.y - z / 2 - 4), 4, 4); }
    if (b.t === 'K' && b.mode === 'lull') Sprites.text(x, '凪', b.x - 5, b.y - 30, '#f8f0d8', 10);
  }
  function drawHero(x) {
    if (S.mode === 'over') return; if (P.inv > 0 && P.guardT <= 0 && P.hurtT <= 0 && Math.floor(S.t * 20) % 2) return;
    shadow(x, P.x, P.y + 6, 12);
    const s = Sprites.sheets.player, [dx, dy] = DIR[P.d], fr = P.hurtT > 0 ? 3 : P.atk > 0 || P.pickT > 0 ? 2 : P.moving ? Math.floor(P.step * 8) % 2 : 0, X = P.x - s.fw / 2, Y = P.y + 8 - s.fh + (!P.moving && !P.guard && P.atk <= 0 && P.pickT <= 0 && P.hurtT <= 0 && P.ice === undefined && S.t % 1.6 > .9 ? 1 : 0), sneak = save.snuff && Sprites.sheets.player2;
    const blade = () => { if (P.atk <= 0 && P.pickT <= 0) return; x.save(); x.translate(Math.round(P.x + dx * 13), Math.round(P.y - 2 + dy * 13)); x.rotate([Math.PI, 0, -Math.PI / 2, Math.PI / 2][P.d]); if (P.atk > 0) Sprites.draw(x, 'blade', 0, 0, -8, -8); else Sprites.draw(x, 'items', 3, 0, -8, -8); x.restore(); };
    const sh = () => { if (!P.guard) return; const bx = Math.round(P.x + dx * 8 - 4 - (dx ? 0 : -1)), by = Math.round(P.y - 4 + dy * 6), w = dx ? 5 : 9, h = dy < 0 ? 6 : 10; x.fillStyle = '#0c0c14'; x.fillRect(bx - 1, by - 1, w + 2, h + 2); x.fillStyle = P.turnT < .3 ? '#f8f0d8' : '#a8acb0'; x.fillRect(bx, by, w, h); x.fillStyle = '#6c7074'; x.fillRect(bx + w - 2, by + 1, 2, h - 1); x.fillStyle = '#c8a050'; x.fillRect(bx + (w >> 1) - 1, by + (h >> 1) - 1, 2, 2); };
    if (P.d === 1) { blade(); sh(); } if (sneak) Sprites.draw(x, 'player2', P.d, 0, X, Y); else Sprites.draw(x, 'player', fr, P.d, X, Y); if (P.d !== 1) { blade(); sh(); }
  }
  const split2 = t => { const k = t.indexOf('。'); return k > 3 && k < t.length - 1 ? [t.slice(0, k + 1), t.slice(k + 1)] : t.length > 21 ? [t.slice(0, 20), t.slice(20)] : [t]; };
  function hud() {
    R('#0c0c14', 0, 0, W, VY); R('#806028', 0, VY - 1, W, 1);
    Sprites.text(g, (S.floor + 1) + 'F', 4, 6, '#f8c850'); Sprites.icon(g, 0, 24, 6); bar(39, 9, 40, save.hp, save.mhp, save.hp <= 10 ? '#e87820' : '#b83030');
    Sprites.icon(g, 1, 84, 6); bar(99, 9, 40, save.oil, moil(), save.oil <= 15 && Math.floor(S.t * 6) % 2 ? '#f8f0d8' : '#f8c850');
    Sprites.icon(g, 2, 144, 6); Sprites.text(g, '' + (lv(SWORD, save.sx) + 1), 157, 6); Sprites.icon(g, 3, 167, 6); Sprites.text(g, '' + (lv(SHIELD, save.gx) + 1), 180, 6);
    let x = 192; if (has('I01')) { Sprites.icon(g, 5, x, 6); Sprites.text(g, '' + S.picks, x + 13, 6); x += 22; } if (has('I02')) { Sprites.icon(g, 6, x, 6); x += 13; } if (P.key) Sprites.icon(g, 4, Math.min(x, 242), 6);
    const by = VY + VH; R('#0c0c14', 0, by, W, H - by); R('#806028', 0, by, W, 1);
    const dn = !S.near && (S.dec || []).find(d => d[3] && Math.abs(d[0] * T + 8 - P.x) < 18 && Math.abs(d[1] * T + 8 - P.y) < 22), m = S.msgT > 0 ? S.msg : S.near ? (S.floor >= 69 && has('I29') && L.rule && FATHER[L.rule.code] && Math.floor(S.t / 3) % 2 ? ['父の訳注', '「' + FATHER[L.rule.code] + '」'] : L.hint) : dn ? (dn[2] === 'win' && has('I37') ? ['単眼鏡に 船が映る。', '灯りが こちらを 待っている'] : dn[3].length > 20 ? split2(dn[3]) : [dn[3]]) : []; m.forEach((s, i) => Sprites.text(g, s, 4, by + (m.length > 1 ? 3 : 10) + i * 14, S.msgT > 0 ? '#f8c850' : '#f8f0d8', m.some(q => q.length > 20) ? 11 : 12));
  }
  function box(lines, y) { const h = lines.length * 18 + 12; R('#c8a050', 30, y, W - 60, h); R('#0c0c14', 32, y + 2, W - 64, h - 4); lines.forEach((s, i) => center(s[0], y + 9 + i * 18, s[1], s[2])); }
  function backdrop() { const t = Sprites.sheets.title; if (t) g.drawImage(t.img, 0, 0); const f = Math.floor(S.t * 8) % 3; R('#f8c850', 213, 13 - (f === 1 ? 1 : 0), 2, 4); R('#e87820', 212 + (f === 2 ? 1 : 0), 15, 3, 2); }
  function drawBeat() { const b = S.beat, seq = b.seq; R('#c8a050', 28, 84, 200, 60); R('#0c0c14', 30, 86, 196, 56); center('光に あわせて Aを たたけ', 92, '#f8f0d8'); let t0 = 0; seq.forEach((n, i) => { const x = 60 + i * 38, on = Math.abs(b.t - t0) < .13; R('#806028', x, 112, n > 1 ? 30 : 18, 18); R(b.hit[i] ? '#f8c850' : on ? '#f8f0d8' : '#202028', x + 2, 114, n > 1 ? 26 : 14, 14); t0 += (n + 1) * .25; }); }
  function draw() {
    g.setTransform(RES, 0, 0, RES, 0, 0); g.imageSmoothingEnabled = false; R('#050508', 0, 0, W, H);
    if (S.mode === 'title') {
      backdrop(); if (Sprites.sheets.logo) g.drawImage(Sprites.sheets.logo.img, 2, 30); else { Sprites.text(g, '灯火の螺旋塔', 25, 37, '#0c0c14', 24); Sprites.text(g, '灯火の螺旋塔', 24, 36, '#f8c850', 24); Sprites.text(g, 'SPIRE OF EMBER', 50, 66, '#e87820', 12); }
      const m = TITLE(), rh = m.length > 6 ? 13 : 15, y = 214 - m.length * rh; if (S.pg) { drawPage(); return; } R('#0c0c14', 92, y - 4, 164, m.length * rh + 6); m.forEach((o, i) => Sprites.text(g, (i === S.menu ? '▶' : '　') + o[0], 94, y + i * rh, i === S.menu ? '#f8c850' : '#888c90', 11)); for (let k = 0; k < 10; k++) { const a = (S.t * (6 + k % 4) + k * 23) % 60; R(k % 2 ? '#e87820' : '#f8c850', 40 + (k * 37) % 50 + Math.sin(S.t + k) * 4, 205 - a * 2, 1, 1); } { const q = readSave(); if (q) Sprites.text(g, '宝' + Object.keys(q.save.got).filter(k => k[0] === 'I').length + '/45 記録片' + Object.keys(q.save.got).filter(k => k[0] === 'R').length + '/10 勲章' + Object.keys(meta.md).length, 4, 4, '#888c90', 10); } R('#0c0c14', 0, 222, W, 18); center('A:剣 B:道具 盾:C ダッシュ:Shift', 225, '#888c90', 11); return;
    }
    if (S.mode === 'sound') { R('#0c0c14', 0, 0, W, H); center('音楽をきく', 10, '#f8c850', 14); const n = SONGS.length, top = Math.max(0, Math.min(n - 11, S.song - 5)); for (let i = top; i < top + 11; i++) Sprites.text(g, (i === S.song ? '▶' : '　') + SONGS[i][1] + (Sound.now === SONGS[i][0] ? ' ♪' : ''), 20, 34 + (i - top) * 16, i === S.song ? '#f8c850' : Sound.now === SONGS[i][0] ? '#e87820' : '#888c90'); center('上下:えらぶ A:きく B:もどる', 222, '#888c90', 11); return; }
    if (S.mode === 'story') { backdrop(); const sy = S.page < 2 ? 156 : 0; R('#0c0c14', 0, sy, W, 84); R('#806028', 0, sy ? sy : 84, W, 1); STORY[S.page].forEach((s, i) => { const n = Math.floor(S.t * 14) - i * 16; if (n > 0) Sprites.text(g, s.slice(0, n), 14, sy + 12 + i * 22, '#f8f0d8'); }); if (S.t > 2.5 && Math.floor(S.t * 2) % 2) Sprites.text(g, 'A▼', 228, sy + 66, '#f8c850'); return; }
    if (S.mode === 'movie') { if (mv && mv.readyState >= 2) { const left = (mv.duration || 10) - mv.currentTime; g.globalAlpha = Math.max(0, Math.min(1, left * 2.5, mv.currentTime * 3)); g.imageSmoothingEnabled = true; g.drawImage(mv, 0, 48, W, 144); g.imageSmoothingEnabled = false; g.globalAlpha = 1; } if (S.t > 1) Sprites.text(g, 'A:とばす', 200, 222, '#505458', 11); return; }
    if (S.mode === 'intro') { const ic = Math.floor(S.floor / 10); center((ic + 1) + '章 ' + CNAME[ic], 62, PX.intro[ic], 11); center((S.floor + 1) + ' F', 82, PX.intro[ic], 18); center(L.name, 112); if (S.t > .35) center(PX.floor[S.floor][0], 142, '#888c90', 11); if (meta.rec[S.floor]) center('記録 ' + meta.rec[S.floor].r + ' ' + fmt(meta.rec[S.floor].t), 172, '#545860', 10); return; }
    if (drawEnding()) return;
    if (S.mode === 'end') { backdrop(); R('#0c0c14', 0, 60, W, 110); R('#806028', 0, 60, W, 1); R('#806028', 0, 170, W, 1); ENDS[Math.floor(S.floor / 10)].forEach((s, i) => center(s[0], 72 + i * 20, s[1], i ? 12 : 14)); const gi = k => Object.keys(save.got).filter(q => q[0] === k).length, all = [0, 0]; LEVELS.slice(0, S.floor + 1).forEach(q => [].concat(q.prize || [], q.seenPrize || []).forEach(id => all[id[0] === 'R' ? 1 : 0]++)); center('剣 ' + (lv(SWORD, save.sx) + 1) + '  盾 ' + (lv(SHIELD, save.gx) + 1) + '  宝 ' + gi('I') + '/' + all[0] + '  記録片 ' + gi('R') + '/' + all[1], 138, '#c8a050', 11); center('A:つぎの章へ', 154, '#888c90', 11); return; }
    drawField(); drawOver(); hud(); if (S.beat) drawBeat();
    if (S.mode === 'over') box([['灯りは ついえた…', '#f04838'], ['A:この階を やりなおす', '#f8f0d8']], 96);
    if (S.mode === 'clear') box([[(S.floor + 1) + '階 とうは!', '#f8c850'], [!L.prize && !L.seenPrize ? '塔は しずかに 上へ つづく' : !S.prize.length || (chest && chest.open) ? '隠された宝も 見つけた' : '宝は まだ 眠っている…', '#f8f0d8']].concat(S.fin ? [['評価 ' + S.fin.r + '  ' + fmt(S.fin.t) + ' / 目安 ' + fmt(S.fin.p), S.fin.r === 'S' ? '#f8c850' : '#a8acb0', 11], ['打たれ ' + S.fin.d + '回 ・ 歩き ' + S.fin.ex + '%' + (S.fin.best ? ' ・ 新記録' : ''), '#888c90', 11]] : []), 84);
    if (S.mode === 'play' && S.paused) drawPause();
  }

  // ---- ループ ----
  let last = 0, acc = 0, RES = 1; // RES: 画面の細かさ(文字をこの細かさで描く)
  function frame(t) { acc += Math.min(.1, (t - last) / 1000 || 0); last = t; while (acc >= DT) { if (!window.__hold) update(DT); acc -= DT; } if (!window.__quiet) draw(); requestAnimationFrame(frame); }
  function fit() { const z = document.getElementById('screen').getBoundingClientRect(), k = Math.min(z.width / W, z.height / H), dpr = devicePixelRatio || 1, n = Math.max(1, Math.floor(k * dpr)) / dpr, s = n > k * .8 ? n : k; cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px'; const q = Math.max(2, Math.min(6, W * s * dpr / W)), cw = Math.round(W * q); if (cw !== cv.width) { cv.width = cw; cv.height = Math.round(H * q); RES = cw / W; cv.__res = RES; Sprites.setHi(true); g.imageSmoothingEnabled = false; } } // 画面の点の数を表示の点の数にそろえる(文字はその細かさで描く)
  addEventListener('resize', fit); fit(); requestAnimationFrame(frame);
  applyOpt(); window.__game = { S, meta, saveMeta, checkMedals, canB, explored, held, press, btn, draw, step(n) { for (let i = 0; i < n; i++) update(DT); if (!window.__quiet) draw(); }, begin, load, at, valve, has, get L() { return L; }, get P() { return P; }, get foes() { return foes; }, get shots() { return shots; }, get items() { return items; }, get chest() { return chest; }, get seen() { return seen; }, get boss() { return boss; }, fire, ignite, get save() { return save; }, get map() { return map; }, get gate() { return gate; }, get twin() { return twin; }, get solidAt() { return (x, y) => solid(at(x, y)); }, plates, mir, clasps, finale, startScore, normalEnd, dark, windOn, isOpen: b => isOpen(b), usePick };
})();
