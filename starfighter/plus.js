// 遊びやすさの改良(2026-12-08)。ほかのファイルの後に読み込み、既存の関数を包んで足す。
//  ・画面の外の敵・ボス・ミサイル・目的地の方向を示す矢印 / 先読みの照準 / 敵の体力 / 命中の印 / 得点の表示 / 被弾した方向
//  ・はじめての操作ヒント / 一時停止から「やり直す」「タイトルへ」 / ゲームオーバーの成績 / 発進の演出を飛ばす
//  ・設定: 画面の揺れ・光の点滅・走査線・上下反転・矢印・オート射撃・振動・ヒント・消音(保存する)
//  ・ゲームパッドで、タイトル・一時停止・設定の画面を操作
// 確認用: #noplus で、この層を切る。
(function () {
  if (/noplus/.test(location.hash)) return;
  const DEF = { shake: true, flash: true, scan: true, invert: false, guides: true, autofire: false, vib: true, hints: true, mute: false, cockpit: false, fa: true };
  const OPT = Object.assign({}, DEF);
  { const s = sfLoad(); for (const k in DEF) if (typeof s['o_' + k] === 'boolean') OPT[k] = s['o_' + k]; }
  const setOpt = (k, v) => { OPT[k] = v; sfSave({ ['o_' + k]: v }); };
  const LSg = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const LSs = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* 保存できなくても、遊べる */ } };
  const cin = () => window.__cin || {};
  invertY = OPT.invert;
  if (OPT.mute && !SND.muted) SND.toggle();

  // ---------- 短いお知らせ ----------
  let toastTxt = '', toastUntil = 0;
  function toast(t, ms = 1800) { toastTxt = t; toastUntil = performance.now() + ms; }
  const onoff = v => v ? 'ON' : 'OFF';

  // ---------- 見た目の設定 ----------
  const _rumble = rumble; rumble = function (a, b, c) { if (OPT.vib) _rumble(a, b, c); };
  const _crt = drawCRT; drawCRT = function () { if (OPT.scan) _crt(); };
  const _scene = drawScene;
  drawScene = function () {
    const s = shake, f = flash, w = whiteFlash, pl = P, h = pl ? pl.hitT : 0;
    if (!OPT.shake) shake = 0;
    if (!OPT.flash) { flash = f * 0.2; whiteFlash = w * 0.18; if (pl) pl.hitT = 0; }
    try { _scene(); } finally { shake = s; flash = f; whiteFlash = w; if (pl) pl.hitT = h; }
  };

  // ---------- 命中・撃破・被弾の手ごたえ ----------
  let hitT = 0, killT = 0;
  const pops = [], hurts = [];
  onPlayerHit = function (t, before) {
    hitT = 9;
    if (t.dead) {
      killT = 18;
      if (t.pts) pops.push({ p: [...t.p], s: '+' + scoreOf(t.pts * chainMul()), t: 0, big: t.pts * chainMul() >= 1000 });
      if (pops.length > 12) pops.shift();
    }
  };
  const _hurt = hurtPlayer;
  hurtPlayer = function (d, src) {
    const s0 = P.shield, me = P;
    _hurt(d, src);
    if (!coop && me.shield < s0 && src && d > 1) { hurts.push({ p: [...src], t: 0 }); if (hurts.length > 6) hurts.shift(); }
  };

  // ---------- 画面の案内(矢印・照準・体力) ----------
  const onScreen = c => { if (c[2] <= 20) return false; const q = sc(c); return q[0] > 40 && q[0] < W - 40 && q[1] > 40 && q[1] < H - 40; };
  function edgeArrow(p, col, size, label, alpha = 0.9) {
    const c = toCam(p[0], p[1], p[2]); if (onScreen(c)) return false;
    let x = c[0], y = -c[1]; if (Math.hypot(x, y) < 1) { x = 0; y = 1; }
    const a = Math.atan2(y, x), ex = CX + Math.cos(a) * 430, ey = CY + Math.sin(a) * 215, ctx = drawingContext;
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${alpha})`; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(size, 0); ctx.lineTo(-size * 0.7, size * 0.7); ctx.lineTo(-size * 0.25, 0); ctx.lineTo(-size * 0.7, -size * 0.7); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
    if (label) { ctx.save(); ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${alpha})`; ctx.fillText(label, ex - Math.cos(a) * 52, ey - Math.sin(a) * 28); ctx.restore(); }
    return true;
  }
  const kk = d => (d / 1000).toFixed(1) + 'K';
  function drawGuides() {
    let capital = false;
    for (const s of ships) {
      if (!s.alive || s.wt > 0) continue; const d = vlen(vsub(s.p, P.p)); if (d > 14000) continue; capital = true;
      edgeArrow(s.p, s === bossShip ? [255, 80, 80] : [255, 160, 80], s === bossShip ? 17 : 12, (s === bossShip ? 'BOSS ' : 'SHIP ') + kk(d));
    }
    const near = []; for (const f of fighters) { if (f.cloaked || f.wt > 0 || f.type === 'swarm') continue; const d = vlen(vsub(f.p, P.p)); if (d < 2600) near.push([d, f]); }
    near.sort((a, b) => a[0] - b[0]); let n = 0; for (const [d, f] of near) { if (edgeArrow(f.p, f.col.rgb, 8, '', Math.max(0.35, 1 - d / 3200))) n++; if (n >= 3) break; }
    if (Math.floor(frameCount / 6) % 2 === 0) for (const b of specialBullets) if (b.owner === 'e' && b.homing && vlen(vsub(b.p, P.p)) < 1800) edgeArrow(b.p, [255, 40, 40], 10, '!');
    if (!capital && !bossSpawned && !zoneInside) edgeArrow(DEST, [80, 255, 140], 13, 'DEST ' + kk(vlen(vsub(DEST, P.p))));
  }
  const aimPoint = () => cockpit ? [CX, CY] : projW(vadd(P.p, vmul(basisYP(P.yaw, P.pitch, 0).f, 1500)));
  function aimTarget(radius) {   // 照準の近くにいる敵と、弾が当たる先読みの位置(弾の速さ90、自機の速度を引き継ぐ)
    const rt = aimPoint(); if (!rt) return null; let best = null, bd = radius;
    for (const t of lockTargets()) {
      const d = vlen(vsub(t.p, P.p)); if (d > 4200) continue;
      const tv = t.v || (t.ship && t.ship.v) || [0, 0, 0], lp = vadd(t.p, vmul(vsub(tv, P.vel), d / 90)), q = projW(lp); if (!q) continue;
      const dd = Math.hypot(q[0] - rt[0], q[1] - rt[1]); if (dd < bd) { bd = dd; best = { t, q, d, dd }; }
    }
    return best;
  }
  function drawAim() {
    const a = aimTarget(150); if (!a) return; const q0 = projW(a.t.p), ctx = drawingContext, on = a.dd < 34, col = on ? '255,225,80' : '150,230,255';
    ctx.save(); ctx.strokeStyle = `rgba(${col},.95)`; ctx.lineWidth = on ? 2.4 : 1.4; ctx.beginPath(); ctx.arc(a.q[0], a.q[1], 7, 0, TWO_PI); ctx.stroke();
    if (q0 && Math.hypot(q0[0] - a.q[0], q0[1] - a.q[1]) > 12) { ctx.setLineDash([3, 4]); ctx.strokeStyle = `rgba(${col},.45)`; ctx.beginPath(); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(a.q[0], a.q[1]); ctx.stroke(); }
    ctx.restore();
  }
  function drawBars() {
    const ctx = drawingContext; ctx.save();
    const bar = (p, r, frac, col) => { const q = projW(p); if (!q) return; const w = Math.max(24, Math.min(70, r * q[2] * 1.6)), y = q[1] - Math.max(14, Math.min(60, r * q[2])) - 7; ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(q[0] - w / 2 - 1, y - 1, w + 2, 5); ctx.fillStyle = col; ctx.fillRect(q[0] - w / 2, y, w * Math.max(0, Math.min(1, frac)), 3); };
    for (const f of fighters) if (!f.cloaked && !(f.wt > 0) && f.hp < f.maxHp && vlen(vsub(f.p, P.p)) < 3000) bar(f.p, f.r, f.hp / f.maxHp, '#ff8a70');
    for (const s of ships) if (s.alive && !(s.wt > 0)) for (const p of s.all) if (p.alive && p.hp < p.maxhp && vlen(vsub(p.p, P.p)) < 4500) bar(p.p, p.r, p.hp / p.maxhp, p.part === 'bridge' ? '#ff6a5e' : p.part === 'gen' ? '#ffc850' : '#ff7ad8');
    ctx.restore();
  }
  function drawFeel(dt) {
    const ctx = drawingContext, rt = aimPoint(); ctx.save();
    if (rt && (hitT > 0 || killT > 0)) {
      const kill = killT > 0, r0 = kill ? 10 + (18 - killT) * 0.7 : 9, r1 = r0 + (kill ? 11 : 7);
      ctx.strokeStyle = kill ? `rgba(255,90,70,${Math.min(1, killT / 9)})` : `rgba(255,255,255,${hitT / 9})`; ctx.lineWidth = kill ? 3 : 2; ctx.beginPath();
      for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.moveTo(rt[0] + x * r0 * 0.75, rt[1] + y * r0 * 0.75); ctx.lineTo(rt[0] + x * r1 * 0.75, rt[1] + y * r1 * 0.75); }
      ctx.stroke();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const o of pops) { const q = projW(o.p); if (!q) continue; const a = Math.min(1, (48 - o.t) / 16); ctx.font = `bold ${o.big ? 19 : 13}px sans-serif`; const y = q[1] - 18 - o.t * 0.8; ctx.fillStyle = `rgba(0,0,0,${0.7 * a})`; ctx.fillText(o.s, q[0] + 1, y + 1); ctx.fillStyle = o.big ? `rgba(255,205,90,${a})` : `rgba(230,245,255,${a})`; ctx.fillText(o.s, q[0], y); }
    for (const h of hurts) {   // 被弾した方向を、照準のまわりの赤い弧で示す
      const c = toCam(h.p[0], h.p[1], h.p[2]); let x = c[0], y = -c[1]; if (c[2] < 0 && Math.hypot(x, y) < 60) { x = 0; y = 1; }
      const a = Math.atan2(y, x); ctx.strokeStyle = `rgba(255,70,50,${Math.max(0, 1 - h.t / 45)})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(CX, CY, 132, a - 0.32, a + 0.32); ctx.stroke();
    }
    const sh = P.shield / maxSh();
    if (sh < 0.25) {
      const k = (1 - sh / 0.25) * (OPT.flash ? 0.75 + 0.25 * Math.sin(frameCount * 0.14) : 0.6), g = ctx.createRadialGradient(CX, H / 2, H * 0.42, CX, H / 2, W * 0.62);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(255,30,20,${0.38 * k})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  // ---------- はじめての操作ヒント ----------
  let tut = LSg('sf_tut') === '1' ? 99 : 0, tutT = 0, tutDone = 0;
  const dev = () => touchMode ? 2 : padList().length ? 1 : 0;
  const HINTS = [
    [i => Math.abs(i.mx) + Math.abs(i.my) > 0.4, ['矢印キーで、向きを変える', '左スティックで、向きを変える', '画面の左をドラッグして、向きを変える'], ['Arrow keys to steer', 'Left stick to steer', 'Drag the left side to steer']],
    [i => i.fire, ['Space を押して、射撃', 'A または R1 で、射撃', 'FIRE を押して、射撃'], ['Hold Space to fire', 'A or R1 to fire', 'Hold FIRE to shoot']],
    [i => i.boost, ['Shift で、ブースト(緑の矢印が目的地)', 'R2 で、ブースト(緑の矢印が目的地)', 'BOOST で加速(緑の矢印が目的地)'], ['Shift to boost (green arrow = destination)', 'R2 to boost (green arrow = destination)', 'BOOST to speed up (green arrow = destination)']],
    [i => i.release, ['X を押し続けて狙い、離すと誘導弾', 'B か L1 を押し続けて、離すと誘導弾', 'LOCK を押し続けて、離すと誘導弾'], ['Hold X to lock, release to fire missiles', 'Hold B / L1, release for missiles', 'Hold LOCK, release for missiles']],
    [i => i.roll, ['Q か E で、バレルロール(弾をはね返す)', '右スティックを弾いて、バレルロール', 'ROLL で、弾をはね返す'], ['Q / E: barrel roll reflects shots', 'Flick right stick to barrel roll', 'ROLL reflects enemy shots']],
  ];
  function drawHint(dt) {
    if (!OPT.hints || tut >= HINTS.length || demo || coop || stage > 2) return;
    const h = HINTS[tut]; tutT += dt;
    if (!tutDone && curInp && h[0](curInp) && tutT > 40) tutDone = 1;
    if (tutDone) tutDone += dt;
    if (tutDone > 50 || tutT > 780) { tut++; tutT = 0; tutDone = 0; if (tut >= HINTS.length) LSs('sf_tut', '1'); return; }
    const s = TR(h[1][dev()], h[2][dev()]), ctx = drawingContext, y = cockpit ? 404 : 468, a = Math.min(1, tutT / 15);
    ctx.save(); ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const w = ctx.measureText(s).width + 60;
    ctx.globalAlpha = a; ctx.fillStyle = 'rgba(0,14,24,.82)'; ctx.fillRect(CX - w / 2, y - 17, w, 34); ctx.strokeStyle = tutDone ? '#7dffa8' : '#6fe3ee'; ctx.lineWidth = 1.5; ctx.strokeRect(CX - w / 2, y - 17, w, 34);
    ctx.fillStyle = tutDone ? '#7dffa8' : '#eaf7fb'; ctx.fillText((tutDone ? '✓ ' : '') + s, CX, y); ctx.restore();
  }

  // ---------- HUD に足す ----------
  let last = 0;
  const _hud = drawFlightHUD;
  drawFlightHUD = function () {
    _hud();
    if (window.__cinNoDraw) return;
    const now = performance.now(), dt = Math.min(3, (now - last) / 16.667 || 1); last = now;
    if (!paused) {
      if (hitT > 0) hitT -= dt; if (killT > 0) killT -= dt;
      for (const o of pops) o.t += dt; while (pops.length && pops[0].t >= 48) pops.shift();
      for (const h of hurts) h.t += dt; while (hurts.length && hurts[0].t >= 45) hurts.shift();
    }
    if (state === 'play' && mode === 'fight' && !P.dead && !coop) {
      if (cin().launch) { drawingContext.save(); drawingContext.font = '13px sans-serif'; drawingContext.textAlign = 'right'; drawingContext.fillStyle = 'rgba(200,230,240,.75)'; drawingContext.fillText(TR('Enter / タップで飛ばす', 'Enter / tap to skip'), W - 28, H - 24); drawingContext.restore(); }
      else { drawBars(); if (OPT.guides) { drawGuides(); drawAim(); } drawFeel(dt); drawHint(paused ? 0 : dt); }
    }
    if (performance.now() < toastUntil) { const ctx = drawingContext; ctx.save(); ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const w = ctx.measureText(toastTxt).width + 36; ctx.fillStyle = 'rgba(0,12,22,.88)'; ctx.fillRect(CX - w / 2, 161, w, 30); ctx.fillStyle = '#ffe3a8'; ctx.fillText(toastTxt, CX, 176); ctx.restore(); }
  };

  // ---------- レーダー: ミサイルと、小惑星帯の大きな岩 ----------
  const _radar = drawRadar;
  drawRadar = function () {
    _radar();
    const cx = W / 2, cy = H - 92, kx = 128 / 9000, ky = 58 / 9000, b = basisYP(P.yaw, P.pitch, 0), ctx = drawingContext;
    const dotAt = (p, col, s) => { const d = vsub(p, P.p), x = cx + dot(d, b.r) * kx, y = cy - dot(d, b.f) * ky; if (Math.abs(x - cx) > 142 || Math.abs(y - cy) > 66) return; ctx.fillStyle = col; ctx.fillRect(x - s / 2, y - s / 2, s, s); };
    ctx.save(); ctx.shadowBlur = 0;
    let n = 0; for (const a of asteroids) { if (a.r < 140) continue; dotAt(a.p, 'rgba(200,175,140,.55)', 3); if (++n > 40) break; }
    if (Math.floor(frameCount / 5) % 2 === 0) for (const m of specialBullets) if (m.owner === 'e' && m.homing) dotAt(m.p, '#ff3b30', 4);
    ctx.restore();
  };

  // ---------- オート射撃 ----------
  const _ri = readInput;
  readInput = function () {
    const r = _ri();
    if (OPT.autofire && !demo && state === 'play' && mode === 'fight' && !P.dead && !r.fire) { const a = aimTarget(55); if (a && a.d < 3200) r.fire = true; }
    return r;
  };

  // ---------- ステージのやり直し・タイトルへ ----------
  let snap = null;
  const _reset = resetForStage;
  resetForStage = function () {
    _reset();
    if (P) snap = { stage, node: campaign.node, score: P.score, credits: P.credits, lives: P.lives, kills: P.kills, shield: P.shield, up: Object.assign({}, P.up) };
    hurts.length = 0; pops.length = 0;
  };
  function resume() { paused = false; SND.ext.hold(false); SND.resume(); clearFlightInput(); }
  function retryStage() {
    if (!snap || coop || state !== 'play') return;
    resume(); stage = snap.stage; campaign.node = snap.node;
    Object.assign(P, { score: snap.score, credits: snap.credits, lives: Math.max(1, snap.lives), kills: snap.kills, dead: false, deadT: 0, invuln: 150, hitT: 0, acidT: 0, slowT: 0, confT: 0, energy: 100, rollT: 0, uT: 0 });
    Object.assign(P.up, snap.up); P.shield = Math.max(snap.shield, maxSh() * 0.5); P.boost = boostMax(); chain = 0; chainT = 0; warningT = 0; shake = 0; flash = 0; whiteFlash = 0;
    resetForStage(); if (cin().key !== undefined) { cin().key = ''; cin().radio.length = 0; }
    syncAppUI(true); toast(TR('このステージを、最初から', 'Stage restarted'));
  }
  function toTitle() {
    if (state === 'play') resume(); paused = false;
    state = 'title'; coop = false; cockpit = false; newGame(); saveData = loadSave();
    if (cin().key !== undefined) { cin().key = ''; cin().pst = ''; cin().radio.length = 0; cin().objT = 0; cin().launch = null; }
    syncAppUI(true); refreshSettingsUI();
  }
  window.__plus = { OPT, retryStage, toTitle, toast, aimTarget };

  let armed = null, armT = 0;
  function confirmBtn(btn, key, fn) {   // 2回押して実行(押しまちがい防止)
    if (armed === btn && performance.now() - armT < 4000) { armed = null; btn.textContent = TR(btn._ja, HTML_EN[key]); fn(); return; }
    armed = btn; armT = performance.now(); btn._ja = btn._ja || btn.textContent; btn.textContent = TR('もう一度押すと実行', 'Press again to confirm');
  }
  const retryBtn = appEl('pause-retry'), quitBtn = appEl('pause-title');
  retryBtn.addEventListener('click', () => { confirmBtn(retryBtn, 'p_retry', retryStage); retryBtn.blur(); });
  quitBtn.addEventListener('click', () => { confirmBtn(quitBtn, 'p_back', toTitle); quitBtn.blur(); });
  const _sync = syncAppUI;
  syncAppUI = function (force) {
    const before = uiStamp; _sync(force);
    if (before !== uiStamp || force) {
      retryBtn.hidden = coop || mode !== 'fight';
      if (armed) { armed.textContent = TR(armed._ja, HTML_EN[armed.dataset.i18n]); armed = null; }
      appEl('pause-info').textContent = paused ? 'SECTOR ' + String(stage).padStart(2, '0') + ' ' + sectorName() + '  ・  SCORE ' + P.score + '  ・  CR ' + P.credits + '  ・  ' + diffName() : '';
      if (appEl('continue-button') && saveData) appEl('continue-button').textContent = TR('続きから · ', 'Continue · ') + String(saveData.stage).padStart(2, '0');
    }
  };
  const _refresh = refreshSettingsUI;
  refreshSettingsUI = function () {
    _refresh();
    let best = 0; try { best = (JSON.parse(LSg(diffRankKey()) || '[]')[0]) || 0; } catch (e) { best = 0; }
    if (best) appEl('title-status').textContent += TR('　／　ベスト ', '  /  Best ') + best;
  };

  // ---------- 開始・設定の引きつぎ ----------
  const _newGame = newGame;
  newGame = function () {
    const real = state === 'select' || state === 'over';
    chain = 0; chainT = 0; bestChain = 0;
    _newGame();
    if (real) { P.fa = OPT.fa; if (!coop) cockpit = OPT.cockpit; }
  };
  const _cont = continueGame;
  continueGame = function () { _cont(); if (state === 'play') { P.fa = OPT.fa; cockpit = OPT.cockpit; } };

  const skipLaunch = () => { const l = cin().launch; if (l && l.t > 20 && l.t < 190) { l.t = 190; return true; } return false; };
  const _kp = keyPressed;
  keyPressed = function (event) {
    if (state === 'over' && keyCode === 27 && overReady()) { toTitle(); return false; }
    if (state === 'play' && keyCode === ENTER && skipLaunch()) return false;
    const b = { inv: invertY, ck: cockpit, mu: SND.muted, li: lite, fa: P && P.fa };
    const r = _kp(event);
    if (state === 'play') {
      if (invertY !== b.inv) { setOpt('invert', invertY); toast(TR('上下反転 ', 'Invert Y ') + onoff(invertY)); }
      if (cockpit !== b.ck) setOpt('cockpit', cockpit);
      if (lite !== b.li) { sfSave({ lite }); toast(TR('軽量表示 ', 'Light mode ') + onoff(lite)); }
      if (P && P.fa !== b.fa) { setOpt('fa', P.fa); toast(TR('姿勢制御 ', 'Flight assist ') + onoff(P.fa)); }
    }
    if (SND.muted !== b.mu) { setOpt('mute', SND.muted); toast(SND.muted ? TR('消音', 'Muted') : TR('音を出す', 'Sound on')); syncOpts(); }
    return r;
  };
  const titleRect = { x: W - 200, y: 130, w: 170, h: 40 };
  document.addEventListener('pointerdown', e => {
    if (e.target && e.target.closest && e.target.closest('#app-ui, #toolbar')) return;
    if (state === 'play' && cin().launch) { skipLaunch(); return; }
    if (overReady()) {
      const cv = document.querySelector('canvas'), r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
      if (inRect({ x, y }, titleRect)) { toTitle(); e.preventDefault(); }
    }
  }, true);
  const _touch = touchStarted;
  touchStarted = function (event) {
    if (overReady() && touches.some(t => inRect(t, titleRect))) return false;   // タイトルへのボタンは、pointerdown で処理した
    return _touch(event);
  };

  // ---------- ゲームオーバーの成績 ----------
  let lite0 = lite, liteNoted = false;
  const _draw = draw;
  draw = function () {
    _draw();
    if (!lite0 && lite && fpsN > 120 && fpsAvg > 34 && !liteNoted) { liteNoted = true; toast(TR('処理が重いため、軽量表示に切り替えました', 'Switched to light mode for smoother play'), 4000); }
    lite0 = lite;
    if (state !== 'over' || !rankSaved) return;
    announceT = 0;
    push(); noStroke();
    const mine = ranking.indexOf(P.score);
    if (mine === 0 && P.score > 0) { drawingContext.shadowBlur = 0; centerTextAt('NEW RECORD!', CX + 300, H / 2 - 145, 22, [255, 214, 90]); }
    centerText(TR('撃破 ' + P.kills + '　　最大連続撃破 ' + bestChain + '　　到達 ' + sectorName(), 'DESTROYED ' + P.kills + '    BEST CHAIN ' + bestChain + '    REACHED ' + sectorName()), H / 2 + 137, 15, [200, 225, 235], false);
    if (overReady()) {
      fill(0, 20, 36, 230); rect(titleRect.x, titleRect.y, titleRect.w, titleRect.h, 6); noFill(); stroke(120, 220, 240); strokeWeight(1.2); rect(titleRect.x, titleRect.y, titleRect.w, titleRect.h, 6); noStroke();
      fill(220, 240, 248); textAlign(CENTER, CENTER); textSize(14); text(TR('タイトルへ (Esc / B)', 'TITLE (Esc / B)'), titleRect.x + titleRect.w / 2, titleRect.y + titleRect.h / 2);
    }
    pop();
  };

  // ---------- 設定画面の項目 ----------
  const KEYS = ['shake', 'flash', 'scan', 'invert', 'guides', 'autofire', 'vib', 'hints', 'mute'];
  function syncOpts() { for (const k of KEYS) { const el = appEl('opt-' + k); if (el) el.checked = k === 'mute' ? SND.muted : OPT[k]; } }
  for (const k of KEYS) appEl('opt-' + k).addEventListener('change', e => {
    const v = e.target.checked; setOpt(k, v);
    if (k === 'invert') invertY = v;
    if (k === 'mute' && SND.muted !== v) SND.toggle();
    if (k === 'hints' && v) { tut = 0; tutT = 0; tutDone = 0; LSs('sf_tut', '0'); }
  });
  appEl('settings-button').addEventListener('click', syncOpts); appEl('pause-settings').addEventListener('click', syncOpts);
  syncOpts(); refreshSettingsUI();

  // ---------- ゲームパッドで、画面のボタンを操作 ----------
  let prev = {}, menuAt = 0;
  const screenNow = () => ['settings-screen', 'help-screen', 'install-screen', 'pause-screen', 'title-screen'].map(appEl).find(el => !el.hidden);
  const items = s => [...s.querySelectorAll('button,input,select')].filter(el => !el.hidden && el.offsetParent !== null);
  window.padMenuBusy = () => {
    if (performance.now() - menuAt < 350) return true;
    const s = screenNow(); if (!s) return false; if (s.id !== 'title-screen') return true;
    const f = document.activeElement; return !!(f && s.contains(f) && f.id !== 'launch-button');
  };
  function padMenu() {
    requestAnimationFrame(padMenu);
    const gp = padList()[0]; if (!gp) { prev = {}; return; }
    const B = i => !!(gp.buttons[i] && gp.buttons[i].pressed), ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
    const now = { u: B(12) || ay < -0.6, d: B(13) || ay > 0.6, l: B(14) || ax < -0.6, r: B(15) || ax > 0.6, a: B(0), b: B(1) };
    const hit = k => now[k] && !prev[k];
    if (state === 'over' && hit('b') && overReady()) { menuAt = performance.now(); toTitle(); }
    if (state === 'play' && cin().launch && (hit('a') || hit('b'))) skipLaunch();
    const s = screenNow();
    if (s && state !== 'select') {
      const list = items(s); let i = list.indexOf(document.activeElement);
      const go = j => { const el = list[(j + list.length) % list.length]; if (!el) return; for (const o of list) o.classList.remove('padfocus'); el.classList.add('padfocus'); el.focus(); menuAt = performance.now(); SND.se('tick'); };
      const f = document.activeElement, isRange = i >= 0 && f.type === 'range';
      if (hit('d') || (hit('r') && !isRange)) go(i + 1);
      else if (hit('u') || (hit('l') && !isRange)) go(i < 0 ? 0 : i - 1);
      else if (isRange && (hit('l') || hit('r'))) { f.value = +f.value + (hit('r') ? 1 : -1) * (+f.step || 5); f.dispatchEvent(new Event('input', { bubbles: true })); }
      else if (hit('a') && i >= 0 && !(s.id === 'title-screen' && f.id === 'launch-button')) { menuAt = performance.now(); f.click(); }
      else if (hit('a') && i < 0 && s.id === 'pause-screen') { menuAt = performance.now(); appEl('resume-button').click(); }
      else if (hit('b')) { const c = { 'settings-screen': 'close-settings', 'help-screen': 'close-help', 'install-screen': 'close-install', 'pause-screen': 'resume-button' }[s.id]; if (c) { menuAt = performance.now(); appEl(c).click(); } }
    }
    prev = now;
  }
  requestAnimationFrame(padMenu);
  window.addEventListener('gamepaddisconnected', () => { if (state === 'play' && !paused) { togglePause(true); toast(TR('コントローラーの接続が切れました', 'Controller disconnected'), 4000); } });
})();
