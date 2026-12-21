// ③3D一人称（視察）の画面・最小版（作成中）。ルールは core\inspect.js。
// Three.js（lib\three.module.js r169、MIT）を別のキャンバスに 480×224 で描き、ゲームの画面へ貼る（ドットの手ざわりを保つ）。
// 1マスずつ進む・90度の旋回（設計06の1章）。戦闘・罠の作動は入れない（Gemini 相談 2026-12-20）。
// 入口は2つ：①の「視察の扉」に体当たり（openFloor）／④の配置中に R（openRoom：置いた罠と柵を歩いて見る）。
(function () {
  const EG = window.EG = window.EG || {};
  const M3 = EG.M3 = {};
  const { LW, LH, HUD_Y, TS, VW, VH } = EG.VIEW;
  const FONT = EG.FONT;
  const WALL_H = 1.25, EYE = 0.62, STEP_MS = 220, TURN_MS = 180;
  const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 北・東・南・西
  const FACE = [Math.PI, Math.PI / 2, 0, -Math.PI / 2]; // 板（+Z向き）をその向きへ向ける回転
  let V = null, st = null, R = null; // R＝Three.js の道具一式（一度だけ作る）

  const T3 = () => window.THREE;
  M3.ready = () => !!window.THREE;

  // ---------- 入口 ----------
  M3.openFloor = function (v, ins, face) {
    V = v; const S = V.S, fl = S.floor, p = EG.player(S);
    const take = Math.min(S.inv.echo, EG.INSPECT.fuel);
    S.inv.echo -= take; ins.visits++;
    start({ kind: 'floor', fl, ins, x: p.x, y: p.y, dir: face, fuel: take, fuel0: take, back: 'play', chapter: S.chapter });
    msg('視察──ランタンに残響を ' + take + ' 入れた（1歩で1減る）。←→で向き、↑↓で歩く、1で光の色、Rで触れる、Xで戻る', '#9fd0ff');
    if (take < 10) msg('残響が少ない。灯りはすぐ尽きる。', '#ff8a6a');
  };
  M3.openRoom = function (v, D) {
    V = v;
    const ent = D.entrance, face = DIR.findIndex(([dx, dy]) => EG.F.walkable(D.fl, ent.x + dx, ent.y + dy) && !(ent.x + dx === D.gate.x && ent.y + dy === D.gate.y));
    start({ kind: 'def', fl: D.fl, D, ins: { x0: 0, y0: 0, w: 16, h: 16 }, x: ent.x, y: ent.y, dir: Math.max(0, face), fuel: Infinity, fuel0: Infinity, back: 'defPlace', chapter: V.S.chapter });
    msg('冒険者の目で部屋を歩く──←→で向き、↑↓で歩く、Xで配置へ戻る', '#ff8a6a');
  };
  // 総力戦の③突破（作成中・2026-12-21）：封護の部屋を入口から核まで、限られた灯りで歩き抜ける。罠を踏むと灯りが減る
  M3.openBreach = function (v, D, onClose) {
    V = v;
    const ent = D.entrance, face = DIR.findIndex(([dx, dy]) => EG.F.walkable(D.fl, ent.x + dx, ent.y + dy) && !(ent.x + dx === D.gate.x && ent.y + dy === D.gate.y));
    const fuel = Math.round((Math.abs(D.core.x - ent.x) + Math.abs(D.core.y - ent.y)) * 1.8 + 8) * EG.INSPECT.stepCost;
    start({ kind: 'breach', fl: D.fl, D, ins: { x0: 0, y0: 0, w: 16, h: 16 }, x: ent.x, y: ent.y, dir: Math.max(0, face), fuel, fuel0: fuel, back: 'play', chapter: V.S.chapter, goal: { x: D.core.x, y: D.core.y }, onClose });
    msg('③突破──天秤の芯（部屋の核）まで歩き抜ける。灯りが尽きる前に。罠を踏むと灯りが減る。', '#ffd24a');
  };
  function start(o) {
    st = Object.assign(o, { light: 'white', anim: null, cam: { x: o.x + 0.5, z: o.y + 0.5, a: -o.dir * Math.PI / 2 }, log: [], peek: false, t: 0, flash: 0 });
    V.ui.mode3back = o.back; V.ui.mode = 'inspect';
    if (EG.VFX) EG.VFX.clear();
    if (M3.ready()) build();
  }
  function msg(text, color) { if (!st) return; st.log.push({ text, color: color || '#c8b8a0' }); if (st.log.length > 3) st.log.shift(); }

  M3.close = function () {
    if (!st) return;
    const S = V.S;
    if (st.kind === 'floor') { S.inv.echo += Math.max(0, Math.floor(st.fuel)); EG.computeVisible(S); if (EG.stat) { EG.stat(S, 'inspects'); if (st.ins.opened && !st.ins.counted) { st.ins.counted = true; EG.stat(S, 'walls'); } } } // 残った灯油は残響に戻す。開いた壁の先も見え方を計算し直す
    const cb = st.onClose, res = { reached: !!st.reached };
    if(st.kind==='breach') V.S.breachRecord={steps:st.steps||0,traps:st.D.fl.traps.filter(t=>t.stepped).length,left:Math.floor(st.fuel/EG.INSPECT.stepCost),reached:!!st.reached};
    V.ui.mode = st.back; st = null; dispose();
    if (cb) { cb(res); return; }
    if (V.ui.mode === 'play' && V.log) V.log.push({ text: '視察から戻った。', color: '#9fd0ff', t: 0 });
  };

  // ---------- 操作 ----------
  M3.onCommand = function (cmd) {
    if (!st) return;
    if (st.ending) return;
    if (cmd.c==='cancel' || (cmd.c==='tap' && cmd.y>=HUD_Y && cmd.x>LW-90)) {
      if(st.kind==='breach' && !st.quit) { st.quit=true; msg('もう一度で突破を断念。移動で続行。','#ffc685'); return; }
      return M3.close();
    }
    st.quit=false;
    if (st.anim) { st.queued = cmd; return; }
    if (cmd.c === 'dir') {
      if (cmd.dx && !cmd.dy) return turn(cmd.dx);
      if (cmd.dy) return step(cmd.dy < 0 ? st.dir : (st.dir + 2) % 4, cmd.dy > 0);
      return;
    }
    if (cmd.c === 'card' && cmd.n === 0 && st.kind === 'floor') { st.light = st.light === 'white' ? 'red' : 'white'; msg(st.light === 'red' ? '赤い光──罠の配線が見える。' : '白い光──遠くまで見える。', st.light === 'red' ? '#ff6a5a' : '#e8dcc8'); setLight(); revealAround(); return; }
    if (cmd.c === 'search' || cmd.c === 'ok') return touch();
    if (cmd.c === 'wait') { const near = st.kind === 'floor' && st.ins.wall && !st.ins.opened; if (near) msg('耳を澄ます……どこかの壁が、かすかに響いている。壁の端を斜めから見ると何か見えるかもしれない。', '#c8d8ff'); return; }
    if (cmd.c === 'tap') { // 画面の左右3分の1で旋回、真ん中で前進、下の帯で戻る
      if (cmd.y >= HUD_Y) { if (cmd.x > LW - 90) return M3.close(); if (cmd.x < 90 && st.kind === 'floor') return M3.onCommand({ c: 'card', n: 0 }); return touch(); }
      if (cmd.x < LW / 3) return turn(-1); if (cmd.x > LW * 2 / 3) return turn(1); return step(st.dir, false);
    }
  };
  function turn(s) {
    const a0 = st.cam.a; st.dir = (st.dir + (s > 0 ? 1 : 3)) % 4;
    st.anim = { kind: 'turn', t: 0, dur: TURN_MS, a0, a1: a0 - s * Math.PI / 2, x0: st.cam.x, z0: st.cam.z, x1: st.cam.x, z1: st.cam.z };
  }
  function step(d, backward) {
    const [dx, dy] = DIR[d], nx = st.x + dx, ny = st.y + dy;
    if (st.kind === 'floor' && st.ins.door && nx === st.ins.door.x && ny === st.ins.door.y) return M3.close(); // 扉から出る
    if (!EG.inspectCanStep(st.fl, st.ins, nx, ny)) { bump(nx, ny); return; }
    st.x = nx; st.y = ny;
    st.anim = { kind: 'step', t: 0, dur: backward ? STEP_MS * 1.2 : STEP_MS, a0: st.cam.a, a1: st.cam.a, x0: st.cam.x, z0: st.cam.z, x1: nx + 0.5, z1: ny + 0.5 };
    if (st.fuel !== Infinity && st.fuel > 0) { st.fuel = Math.max(0, st.fuel - EG.INSPECT.stepCost); if (st.fuel === 0) { msg('灯りが尽きた──足元しか見えない。Xで戻れる。', '#ff6a5a'); setLight(); } }
    if (st.kind === 'breach' && !st.ending) {
      st.steps=(st.steps||0)+1;
      const tr = st.D.fl.traps.find(t => !t.gone && t.x === nx && t.y === ny && !t.stepped);
      if (tr) { tr.stepped = true; st.fuel = Math.max(0, st.fuel - 6 * EG.INSPECT.stepCost); st.flash = 1; msg('歩行−1　罠−6　灯りを失った。', '#ff6a5a'); if (EG.SFX) EG.SFX.play('trap'); }
      if (nx === st.goal.x && ny === st.goal.y) { st.reached = true; st.ending = true; msg('天秤の芯に触れた──突破。', '#ffd24a'); if (EG.SFX) EG.SFX.play('win'); st.closeMs=1100; }
      else if (st.fuel <= 0) { st.ending = true; msg('灯りが尽きた──突破できなかった。', '#ff6a5a'); st.closeMs=1100; }
    }
    revealAround();
  }
  function bump(nx, ny) {
    const u = EG.F.unitAt(st.fl, nx, ny);
    if (u && u.id !== 'p') { const e = EG.ENEMIES && EG.ENEMIES[u.data]; msg((e ? e.name : u.name || '何か') + 'が道をふさいでいる。（視察では戦えない）', '#ff8a6a'); return; }
    if (!EG.inspectIn(st.ins, nx, ny)) { msg('この先は視察の範囲の外。', '#9a9080'); return; }
    if (st.kind === 'floor' && st.ins.wall && !st.ins.opened && (st.ins.wall.cells || []).some(c => c[0] === nx && c[1] === ny)) { msg('冷たい壁。けれど、どこか響く……斜めから見てみる？', '#c8d8ff'); return; }
  }
  function touch() {
    if (st.kind !== 'floor') return;
    if (st.peek) {
      const ev = []; EG.inspectOpen(V.S, st.fl, st.ins, ev);
      msg('残像の壁に触れた──壁がほどけ、道になった。①の地図にも道ができた。', '#9fe6ff'); st.flash = 1; build(); return;
    }
    const [dx, dy] = DIR[st.dir], fx = st.x + dx, fy = st.y + dy;
    if (st.ins.wall && !st.ins.opened && (st.ins.wall.cells || []).some(c => c[0] === fx && c[1] === fy)) { msg('正面からでは、ただの壁にしか見えない。', '#9a9080'); return; }
    msg('何もない。', '#6a6058');
  }
  function revealAround() {
    if (st.kind !== 'floor' || st.light !== 'red' || st.fuel <= 0) return;
    const got = EG.inspectReveal(st.fl, st.ins, st.x, st.y, []);
    if (got.length) { msg('赤い光が隠れた罠を照らした（' + got.length + 'つ）。①の地図にも印が付く。', '#ff6a5a'); build(); }
  }

  // ---------- Three.js ----------
  function tools() {
    if (R) return R;
    const THREE = T3();
    const canvas = document.createElement('canvas'); canvas.width = LW; canvas.height = HUD_Y;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1); renderer.setSize(LW, HUD_Y, false);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.Fog(0x000000, 1.2, 5.2);
    const camera = new THREE.PerspectiveCamera(75, LW / HUD_Y, 0.05, 30);
    const amb = new THREE.AmbientLight(0x2a2230, 0.35); scene.add(amb);
    const lamp = new THREE.PointLight(0xffe2c0, 2.0, 5.5, 1.3); scene.add(lamp);
    const plane = new THREE.PlaneGeometry(1, 1), wallPlane = new THREE.PlaneGeometry(1, WALL_H);
    R = { THREE, canvas, renderer, scene, camera, amb, lamp, plane, wallPlane, group: null, tex: {}, mats: [], lights: [] };
    return R;
  }
  // シートの1マスを Three.js の質感に（ドットのまま拡大）
  function tex(key, name, fallback) {
    const id = key + '/' + name;
    if (R.tex[id]) return R.tex[id];
    const c = document.createElement('canvas'), g = c.getContext('2d');
    const cell = EG.SPR && EG.SPR.ready[key] && EG.SPR.index[key] && EG.SPR.index[key][name];
    c.width = cell ? cell.w : 16; c.height = cell ? cell.h : 16;
    if (cell) g.drawImage(EG.SPR.sheets[key], cell.sx, cell.sy, cell.w, cell.h, 0, 0, cell.w, cell.h);
    else if (typeof fallback === 'function') fallback(g, c.width, c.height);
    else { g.fillStyle = fallback || '#333'; g.fillRect(0, 0, c.width, c.height); }
    return R.tex[id] = mk(c);
  }
  function mk(c) { const t = new R.THREE.CanvasTexture(c); t.magFilter = R.THREE.NearestFilter; t.minFilter = R.THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = R.THREE.SRGBColorSpace; return t; }
  function canvasTex(id, w, h, draw) { if (R.tex[id]) return R.tex[id]; const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return R.tex[id] = mk(c); }
  function mat(opts) { const m = new R.THREE.MeshLambertMaterial(opts); R.mats.push(m); return m; }
  const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };

  function dispose() {
    if (!R) return;
    if (R.group) { R.scene.remove(R.group); R.group.traverse(o => { if (o.geometry && o.geometry !== R.plane && o.geometry !== R.wallPlane) o.geometry.dispose(); }); R.group = null; }
    R.mats.forEach(m => m.dispose()); R.mats = [];
    for (const k in R.tex) R.tex[k].dispose(); R.tex = {};
    R.lights.forEach(l => R.scene.remove(l)); R.lights = [];
  }

  function build() {
    tools(); dispose();
    const THREE = R.THREE, g = R.group = new THREE.Group(); R.scene.add(g);
    const fl = st.fl, ins = st.ins, ch = 'ch' + Math.max(1, Math.min(3, st.chapter || 1)) + '_tiles';
    const fenced = !!st.D ? new Set(st.D.fences.map(f => f.x + ',' + f.y)) : new Set();
    // Codex の第4便（③専用の質感 tex3d/chN_floor・chN_walls）が届いていれば、それを使う。無ければ①の床と壁の絵を引き伸ばす
    let n3 = Math.max(1, Math.min(5, st.chapter || 1)); while (n3 > 1 && !(EG.SPR && EG.SPR.ready['tex3d_ch' + n3 + '_walls'])) n3--; const kF = 'tex3d_ch' + n3 + '_floor', kW = 'tex3d_ch' + n3 + '_walls';
    const t3 = (k3, n, tn, fb) => EG.SPR && EG.SPR.has(k3, n) ? tex(k3, n) : tex(ch, tn, fb);
    const floorM = [mat({ map: t3(kF, '床1', '床1', '#3a3a40') }), mat({ map: t3(kF, '床2', '床2', '#38383e') }), mat({ map: t3(kF, '床3_ひび', '床3_ひび', '#36363c') })];
    const ceilM = mat({ map: t3(kF, '天井', '壁_中（面なし）1', '#222228'), color: EG.SPR && EG.SPR.has(kF, '天井') ? 0xffffff : 0x8a8090 });
    const wallM = [mat({ map: t3(kW, '壁1', '壁_面1', '#4a4450') }), mat({ map: t3(kW, '壁2', '壁_面2', '#4a4450') }), mat({ map: t3(kW, '壁3_ひび', '壁_面3_ひび', '#4a4450') })];
    st.ghostM = mat({ map: t3(kW, '残像の壁', '壁_面1', '#4a4450'), transparent: true, opacity: 1, color: 0xc8d8ff });
    const walk = (x, y) => EG.inspectIn(ins, x, y) && EG.F.walkable(fl, x, y);
    const ghostSet = new Set(st.kind === 'floor' && ins.wall && !ins.opened ? (ins.wall.cells || [[ins.wall.x, ins.wall.y]]).map(c => c[0] + ',' + c[1]) : []);
    const isGhost = (x, y) => ghostSet.has(x + ',' + y);
    for (let y = ins.y0; y < ins.y0 + ins.h; y++) for (let x = ins.x0; x < ins.x0 + ins.w; x++) {
      if (walk(x, y) || isGhost(x, y)) {
        const f = new THREE.Mesh(R.plane, floorM[hash(x, y) < 0.7 ? 0 : hash(x, y) < 0.9 ? 1 : 2]); f.rotation.x = -Math.PI / 2; f.position.set(x + 0.5, 0, y + 0.5); g.add(f);
        const c = new THREE.Mesh(R.plane, ceilM); c.rotation.x = Math.PI / 2; c.position.set(x + 0.5, WALL_H, y + 0.5); g.add(c);
        terrain(g, x, y);
        if (!isGhost(x, y)) continue;
      }
      if (fenced.has(x + ',' + y)) { fence(g, x, y); continue; }
      // 壁：歩ける隣のある面だけ立てる
      for (let k = 0; k < 4; k++) {
        const [dx, dy] = DIR[k], nx = x + dx, ny = y + dy;
        if (!walk(nx, ny)) continue;
        const m = isGhost(x, y) ? st.ghostM : wallM[hash(x * 3 + k, y) < 0.75 ? 0 : hash(x * 3 + k, y) < 0.92 ? 1 : 2];
        const w = new THREE.Mesh(R.wallPlane, m);
        w.position.set(x + 0.5 + dx * 0.5, WALL_H / 2, y + 0.5 + dy * 0.5);
        w.rotation.y = FACE[k]; // 面を歩ける側へ向ける
        if (isGhost(x, y)) w.renderOrder = 2;
        g.add(w);
      }
    }
    // 扉（①から来たときの出口）
    if (st.kind === 'floor' && ins.door) {
      const d = ins.door, k = DIR.findIndex(([dx, dy]) => dx === d.fx && dy === d.fy);
      const dm = mat({ map: (EG.SPR && EG.SPR.ready[kW]) ? tex(kW, '視察の扉') : canvasTex('door', 16, 20, drawDoor), transparent: true }); // 第4便の扉の絵（無ければ旧の描画）
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), dm);
      m.position.set(d.x + 0.5 + d.fx * 0.51, 0.5, d.y + 0.5 + d.fy * 0.51); m.rotation.y = FACE[k]; g.add(m);
    }
    // 罠（①：見つけた罠／④：置いた罠）
    for (const t of fl.traps || []) {
      if (t.gone || !EG.inspectIn(ins, t.x, t.y)) continue;
      if (st.kind === 'floor' && !t.found) continue;
      const tx = !!st.D ? canvasTex('dt_' + t.id, 16, 16, (c) => EG.drawDefTrap(c, { id: t.id, cd: 0 }, 0, 0, 0)) : canvasTex('trap', 16, 16, drawTrapMark);
      const m = new THREE.Mesh(R.plane, mat({ map: tx, transparent: true, color: st.kind === 'floor' ? 0xffb090 : 0xffffff }));
      m.rotation.x = -Math.PI / 2; m.position.set(t.x + 0.5, 0.012, t.y + 0.5); m.scale.set(0.9, 0.9, 1); g.add(m);
    }
    // 赤い光：罠どうしをつなぐ配線
    if (st.kind === 'floor' && st.light === 'red') {
      const pts = (fl.traps || []).filter(t => t.found && !t.gone && EG.inspectIn(ins, t.x, t.y));
      const seg = [];
      for (const a of pts) { let b = null, bd = 1e9; for (const o of pts) { if (o === a) continue; const d = Math.abs(o.x - a.x) + Math.abs(o.y - a.y); if (d < bd) { bd = d; b = o; } } if (b && bd <= 8) seg.push(new THREE.Vector3(a.x + 0.5, 0.03, a.y + 0.5), new THREE.Vector3(b.x + 0.5, 0.03, b.y + 0.5)); }
      if (seg.length) { const lg = new THREE.BufferGeometry().setFromPoints(seg); const lm = new THREE.LineBasicMaterial({ color: 0xff3020 }); R.mats.push(lm); g.add(new THREE.LineSegments(lg, lm)); }
    }
    // 体（魔物は立ち絵で。視察では動かない）
    for (const u of fl.units) {
      if (u.id === 'p' || u.hp <= 0 || !EG.inspectIn(ins, u.x, u.y)) continue;
      const e = EG.ENEMIES && EG.ENEMIES[u.data];
      let t = null;
      if (e) { const n = u.data + '_' + e.name + '_下1'; t = EG.SPR.has('enemies_ch1', n) ? tex('enemies_ch1', n) : EG.SPR.has('enemies_ch2', n) ? tex('enemies_ch2', n) : null; }
      if (!t) t = canvasTex('shade', 16, 16, drawShade);
      const sm = new THREE.SpriteMaterial({ map: t, fog: true }); R.mats.push(sm);
      const s = new THREE.Sprite(sm); s.position.set(u.x + 0.5, 0.42, u.y + 0.5); s.scale.set(0.8, 0.8, 1); g.add(s);
    }
    // ④：核と入口
    if (!!st.D) {
      const D = st.D, ct = EG.SPR && EG.SPR.has('icons2', '結晶') ? tex('icons2', '結晶') : canvasTex('core', 16, 16, (c) => { c.fillStyle = '#9fd0ff'; c.fillRect(5, 2, 6, 12); });
      const sm = new THREE.SpriteMaterial({ map: ct, fog: true }); R.mats.push(sm);
      const s = new THREE.Sprite(sm); s.position.set(D.core.x + 0.5, 0.55, D.core.y + 0.5); s.scale.set(0.6, 0.6, 1); g.add(s); st.coreSprite = s;
      addLight(0x7ab8ff, 1.6, 3, D.core.x + 0.5, 0.6, D.core.y + 0.5);
      const em = new THREE.Mesh(R.plane, mat({ color: 0xff6040, transparent: true, opacity: 0.35 })); em.rotation.x = -Math.PI / 2; em.position.set(D.entrance.x + 0.5, 0.01, D.entrance.y + 0.5); g.add(em);
    }
    setLight();
  }
  function addLight(color, inten, dist, x, y, z) { if (R.lights.length >= 4) return null; const l = new R.THREE.PointLight(color, inten, dist, 1.2); l.position.set(x, y, z); R.scene.add(l); R.lights.push(l); return l; }
  function terrain(g, x, y) {
    const k = EG.F.terrain(st.fl, x, y); if (!k) return;
    const col = { oil: 0x2a1c0c, water: 0x1a3a5a, poison: 0x2a4a1a, ice: 0x9ac8e8, fire: 0xff7a20, fog: 0x8a8a90 }[k]; if (!col) return;
    const m = new R.THREE.Mesh(R.plane, mat({ color: col, transparent: true, opacity: k === 'fog' ? 0.25 : 0.7, emissive: k === 'fire' ? 0x802000 : 0x000000 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x + 0.5, 0.008, y + 0.5); g.add(m);
    if (k === 'fire') { const l = addLight(0xff7a30, 1.4, 2.5, x + 0.5, 0.4, y + 0.5); if (l) l.userData.flicker = true; }
  }
  function fence(g, x, y) {
    const wood = mat({ color: 0x5a4028 });
    const bx = new R.THREE.BoxGeometry(0.1, 0.8, 0.1), rail = new R.THREE.BoxGeometry(0.9, 0.08, 0.06);
    for (const o of [-0.35, 0, 0.35]) for (const z of [-0.35, 0, 0.35]) { if (o && z) continue; const p = new R.THREE.Mesh(bx, wood); p.position.set(x + 0.5 + o, 0.4, y + 0.5 + z); g.add(p); }
    for (const h of [0.3, 0.6]) { const a = new R.THREE.Mesh(rail, wood); a.position.set(x + 0.5, h, y + 0.5); g.add(a); const b = new R.THREE.Mesh(rail, wood); b.rotation.y = Math.PI / 2; b.position.set(x + 0.5, h, y + 0.5); g.add(b); }
  }
  function drawDoor(c, w, h) { c.fillStyle = '#141018'; c.fillRect(1, 2, w - 2, h - 2); c.fillStyle = '#2a2430'; c.fillRect(2, 3, w - 4, h - 4); c.fillStyle = '#3a3240'; for (let i = 0; i < 3; i++) c.fillRect(2, 6 + i * 5, w - 4, 1); c.fillStyle = '#7ab8ff'; c.fillRect(7, 9, 2, 4); c.fillRect(6, 10, 4, 2); c.fillStyle = '#c8a040'; c.fillRect(11, 12, 2, 2); }
  function drawTrapMark(c) { c.strokeStyle = '#ff5030'; c.lineWidth = 1; c.beginPath(); c.arc(8, 8, 6, 0, Math.PI * 2); c.stroke(); c.fillStyle = '#ff8a50'; c.fillRect(7, 3, 2, 10); c.fillRect(3, 7, 10, 2); }
  function drawShade(c) { c.fillStyle = '#100c14'; c.fillRect(4, 3, 8, 12); c.fillStyle = '#ff3b2a'; c.fillRect(5, 6, 2, 1); c.fillRect(9, 6, 2, 1); }

  function setLight() {
    if (!R || !st) return;
    const dark = st.fuel <= 0;
    R.lamp.color.set(st.light === 'red' ? 0xc85a50 : 0xffe2c0); // 赤は濃すぎると画面が赤い塊になるので、くすんだ赤
    R.lamp.distance = dark ? 1.4 : st.light === 'red' ? 4.2 : 5.5;
    R.lamp.intensity = dark ? 0.9 : st.light === 'red' ? 1.5 : 2.0;
    R.scene.fog.near = dark ? 0.2 : 1.2; R.scene.fog.far = dark ? 1.7 : st.light === 'red' ? 4.5 : 5.2;
  }

  // ---------- 毎フレーム ----------
  M3.update = function (dt) {
    if (!st) return;
    if(st.closeMs>0 && (st.closeMs-=dt)<=0){M3.close();return;}
    if (!R && M3.ready()) build();
    st.t += dt; st.flash = Math.max(0, st.flash - dt / 600);
    const a = st.anim;
    if (a) {
      a.t += dt; const k = Math.min(1, a.t / a.dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      st.cam.x = a.x0 + (a.x1 - a.x0) * e; st.cam.z = a.z0 + (a.z1 - a.z0) * e; st.cam.a = a.a0 + (a.a1 - a.a0) * e;
      if (k >= 1) { st.anim = null; const q = st.queued; st.queued = null; if (q) M3.onCommand(q); }
    }
    const was = st.peek;
    st.peek = st.kind === 'floor' && !st.anim && EG.inspectPeek(st.ins, st.x, st.y, st.dir, st.fl);
    if (st.peek && !was) msg('斜めから見ると──壁の向こうに通路が透けて見える。Rで触れる。', '#9fe6ff');
    if (st.ghostM && st.kind === 'floor' && st.ins.wall) {
      const near = (st.ins.wall.cells || [[st.ins.wall.x, st.ins.wall.y]]).some(c => Math.max(Math.abs(c[0] - st.x), Math.abs(c[1] - st.y)) <= 3);
      const pulse = 0.5 + 0.5 * Math.sin(st.t / 160);
      st.ghostM.opacity = st.peek ? 0.18 + 0.1 * pulse : 1;
      st.ghostM.depthWrite = !st.peek;
      st.ghostM.emissive.setRGB(st.peek ? 0.15 + 0.15 * pulse : near ? 0.04 * pulse : 0, st.peek ? 0.35 + 0.25 * pulse : near ? 0.08 * pulse : 0, st.peek ? 0.5 + 0.3 * pulse : near ? 0.12 * pulse : 0); // 覗くと青白く光る。近いとかすかに揺らぐ
    }
    if (R) for (const l of R.lights) if (l.userData.flicker) l.intensity = 1.1 + 0.4 * Math.sin(st.t / 70 + l.position.x);
  };

  M3.draw = function (ctx, time) {
    if (!st) return;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, LW, LH);
    if (!M3.ready() || !R) { ctx.fillStyle = '#9a9080'; ctx.font = '10px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('3Dを読みこんでいます……', LW / 2, 110); ctx.textAlign = 'left'; drawHud(ctx, time); return; }
    R.camera.position.set(st.cam.x, EYE, st.cam.z); R.camera.rotation.set(0, st.cam.a, 0);
    R.lamp.position.set(st.cam.x, EYE + 0.05, st.cam.z);
    R.renderer.render(R.scene, R.camera);
    ctx.drawImage(R.canvas, 0, 0);
    if (st.flash > 0) { ctx.fillStyle = 'rgba(160,230,255,' + (st.flash * 0.5).toFixed(2) + ')'; ctx.fillRect(0, 0, LW, HUD_Y); }
    // 言葉
    ctx.textAlign = 'left'; ctx.font = '9px ' + FONT;
    st.log.forEach((l, i) => { ctx.fillStyle = '#000'; ctx.fillText(l.text, 6, 25 + i * 11, LW - 80); ctx.fillStyle = l.color; ctx.fillText(l.text, 5, 24 + i * 11, LW - 80); });
    ctx.font = 'bold 10px ' + FONT; ctx.fillStyle = '#d8c090'; ctx.fillText(st.kind === 'breach' ? '③ 突破　天秤の芯へ' : !!st.D ? '③ 視察　封護の部屋' : '③ 視察　第' + V.S.chapter + '章 第' + V.S.floorNo + '層', 5, 11);
    ctx.fillStyle='#0a171fe0';ctx.fillRect(205,0,70,16);
    ctx.font='bold 10px '+FONT;ctx.fillStyle='#f6dca8';ctx.fillText('◇　'+['北','東','南','西'][st.dir]+'　◇',217,12);
    drawMap(ctx);
    drawHud(ctx, time);
  };
  function drawMap(ctx) {
    const s = 3, ins = st.ins, ox = LW - ins.w * s - 6, oy = 6;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(ox - 2, oy - 2, ins.w * s + 4, ins.h * s + 4);
    for (let y = 0; y < ins.h; y++) for (let x = 0; x < ins.w; x++) {
      const wx = ins.x0 + x, wy = ins.y0 + y;
      if (!EG.F.walkable(st.fl, wx, wy)) continue;
      ctx.fillStyle = '#4a4450'; ctx.fillRect(ox + x * s, oy + y * s, s, s);
    }
    const tr = (st.fl.traps || []).filter(t => !t.gone && (t.found || !!st.D) && EG.inspectIn(ins, t.x, t.y));
    ctx.fillStyle = '#ff6a40'; for (const t of tr) ctx.fillRect(ox + (t.x - ins.x0) * s, oy + (t.y - ins.y0) * s, s, s);
    if (st.kind === 'floor' && ins.door) { ctx.fillStyle = '#7ab8ff'; ctx.fillRect(ox + (ins.door.x - ins.x0) * s, oy + (ins.door.y - ins.y0) * s, s, s); }
    if (!!st.D) { ctx.fillStyle = '#9fd0ff'; ctx.fillRect(ox + st.D.core.x * s, oy + st.D.core.y * s, s, s); }
    // 自分と向き
    const px = ox + (st.x - ins.x0) * s + 1, py = oy + (st.y - ins.y0) * s + 1, [dx, dy] = DIR[st.dir];
    ctx.fillStyle = '#ffd24a'; ctx.fillRect(px - 1, py - 1, 3, 3); ctx.fillRect(px + dx * 2, py + dy * 2, 1, 1); ctx.fillRect(px + dx * 3, py + dy * 3, 1, 1);
  }
  function drawHud(ctx, time) {
    ctx.fillStyle = '#0c1821'; ctx.fillRect(0, HUD_Y, LW, LH - HUD_Y); ctx.fillStyle = '#8e754e'; ctx.fillRect(0, HUD_Y, LW, 1);
    ctx.textAlign = 'left'; ctx.font = '9px ' + FONT;
    if (st.kind === 'breach') { // 突破の灯りと核までの距離
      ctx.fillStyle = '#c8b890'; ctx.fillText('灯り', 8, HUD_Y + 15);
      ctx.fillStyle = '#2a2018'; ctx.fillRect(34, HUD_Y + 8, 100, 7); ctx.fillStyle = st.fuel > st.fuel0 * 0.3 ? '#f6ca83' : '#f27460'; ctx.fillRect(34, HUD_Y + 8, Math.round(100 * st.fuel / Math.max(1, st.fuel0)), 7);
      const left=Math.floor(st.fuel/EG.INSPECT.stepCost);
      if(st.costStep!==st.steps||!st.costInfo){
        st.costStep=st.steps;st.costInfo=[EG.breachCost(st,false),EG.breachCost(st,true)];
      }
      const [dist,need]=st.costInfo;
      ctx.fillStyle=left<need?'#ff806a':'#f6d392';
      ctx.fillText('残り'+left+'歩分　'+['北','東','南','西'][st.dir]+'向き',140,HUD_Y+15);
      ctx.fillText(Number.isFinite(dist)?'芯まで最短 '+dist+'歩　未作動の罠を踏むと灯りをさらに6歩分消費':'芯への道が塞がっている',8,HUD_Y+30);
      if(Number.isFinite(need))ctx.fillText('必要な灯りは最低 '+need+'歩分　'+(left<need?'あと'+(need-left)+'歩分不足':'余裕 '+(left-need)+'歩分'),8,HUD_Y+42);
    } else if (st.kind === 'floor') {
      ctx.fillStyle = '#c8b890'; ctx.fillText('灯り', 8, HUD_Y + 15);
      ctx.fillStyle = '#2a2018'; ctx.fillRect(34, HUD_Y + 8, 100, 7); ctx.fillStyle = st.fuel > 10 ? '#f6ca83' : '#f27460'; ctx.fillRect(34, HUD_Y + 8, Math.round(100 * st.fuel / Math.max(1, st.fuel0)), 7);
      ctx.fillStyle = '#c9d0cf'; ctx.fillText(Math.floor(st.fuel) + ' / ' + st.fuel0, 140, HUD_Y + 15);
      ctx.fillStyle = st.light === 'red' ? '#ff6a5a' : '#e8dcc8'; ctx.fillText('光：' + (st.light === 'red' ? '赤（罠の配線）' : '白（遠くまで）') + '　1で切り替え', 8, HUD_Y + 30);
      ctx.fillStyle = st.ins.opened ? '#9fe6ff' : '#b7c2cb'; ctx.fillText(st.ins.opened ? '残像の壁：開いた' : '残像の壁：まだ（どこかの壁が響く）', 8, HUD_Y + 42);
    } else { ctx.fillStyle = '#ff8a6a'; ctx.fillText('冒険者の目で見る──罠と柵がどう見えるか', 8, HUD_Y + 15); ctx.fillStyle = '#c9d0cf'; ctx.fillText('罠 ' + st.D.fl.traps.length + '　柵 ' + st.D.fences.length, 8, HUD_Y + 30); }
    ctx.fillStyle = '#b8ced0'; ctx.fillText('↑↓ 歩く　←→ 向き　R 触れる', 250, HUD_Y + 15);
    const r = { x: LW - 86, y: HUD_Y + 24, w: 80, h: 18 };
    ctx.fillStyle = st.quit?'#613328':'#20333e'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = '#9a9080'; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.textAlign = 'center'; ctx.font = 'bold 9px ' + FONT; ctx.fillStyle = '#c8c0b0'; ctx.fillText(st.kind==='breach'?(st.quit?'断念を確定':'突破を断念'):'戻る（X）', r.x + r.w / 2, r.y + 12); ctx.textAlign = 'left';
  }

  // ---------- ①の側：扉を描く・入口の判定 ----------
  M3.plan = function (S) { const fl = S && S.floor; if (!fl || S.duel) return null; if (S.chapter === 1 && S.floorNo < 2 && !(EG.hashQuery && EG.hashQuery.m3)) return null; /* 1章は第2層から（段6：順に覚える） */ if (fl.inspect === undefined) fl.inspect = EG.planInspect(fl) || null; return fl.inspect; };
  // ①で、移動先が視察の扉なら③へ（true を返したら①の行動はしない）
  M3.tryEnter = function (v, dx, dy) {
    const S = v.S, ins = M3.plan(S); if (!ins || !ins.door) return false;
    const p = EG.player(S); if (p.x + dx !== ins.door.x || p.y + dy !== ins.door.y) return false;
    M3.openFloor(v, ins, DIR.findIndex(([a, b]) => a === -dx && b === -dy));
    return true;
  };
  M3.drawDoor = function (ctx, v, time) {
    const S = v.S, ins = M3.plan(S); if (!ins || !ins.door) return;
    const fl = S.floor, d = ins.door; if (!fl.seen[d.y * fl.w + d.x] && !v.reveal) return;
    const camX = v.cam.x - VW / 2 + 0.5, camY = v.cam.y - VH / 2 + 0.5;
    const sx = Math.round((d.x - camX) * TS), sy = Math.round((d.y - camY) * TS);
    if (sx < -16 || sy < -16 || sx > LW || sy > HUD_Y) return;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, LW, HUD_Y); ctx.clip();
    ctx.fillStyle = '#141018'; ctx.fillRect(sx + 3, sy + 2, 10, 14); ctx.fillStyle = '#2a2430'; ctx.fillRect(sx + 4, sy + 3, 8, 13);
    ctx.fillStyle = '#3a3240'; ctx.fillRect(sx + 4, sy + 7, 8, 1); ctx.fillRect(sx + 4, sy + 11, 8, 1);
    const p = 0.5 + 0.5 * Math.sin(time / 400); ctx.fillStyle = 'rgba(122,184,255,' + (0.5 + 0.5 * p).toFixed(2) + ')'; ctx.fillRect(sx + 7, sy + 7, 2, 4); ctx.fillRect(sx + 6, sy + 8, 4, 2);
    const pl = EG.player(S);
    if (pl && Math.abs(pl.x - d.x) + Math.abs(pl.y - d.y) <= 2) { ctx.font = 'bold 8px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText('視察の扉（進むと③）', sx + 9, sy - 2); ctx.fillStyle = '#9fd0ff'; ctx.fillText('視察の扉（進むと③）', sx + 8, sy - 3); ctx.textAlign = 'left'; }
    ctx.restore();
  };
  M3.state = () => st;
})();
