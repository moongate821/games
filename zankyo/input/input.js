// 入力をひとつにまとめる（設計\09の1章）。キーボード・コントローラ・タッチ → 同じ「命令」。
// 命令：{c:'dir',dx,dy,run} {c:'ok'} {c:'cancel'} {c:'card',n} {c:'wait'} {c:'search'} {c:'item'} {c:'tap',x,y}
(function () {
  const EG = window.EG = window.EG || {};
  const IN = EG.input = { device: 'key', onCommand: null, toLogical: null };
  const emit = (cmd) => { if (IN.onCommand) IN.onCommand(cmd); };

  // ---------- キーボード ----------
  const held = new Set();
  const pend = new Set(); // 斜め待ちの40msのあいだに押された方向キー（すぐ離しても1歩は確定させる。2026-12-20 試遊の改善）
  let dirTimer = null;
  const DIRKEY = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0],
    Numpad8: [0, -1], Numpad2: [0, 1], Numpad4: [-1, 0], Numpad6: [1, 0], Numpad7: [-1, -1], Numpad9: [1, -1], Numpad1: [-1, 1], Numpad3: [1, 1] };
  function heldDir() {
    let dx = 0, dy = 0;
    for (const k of held) if (DIRKEY[k] && !k.startsWith('Numpad')) { dx += DIRKEY[k][0]; dy += DIRKEY[k][1]; }
    return [Math.sign(dx), Math.sign(dy)];
  }
  window.addEventListener('gamepaddisconnected', () => emit({ c: 'padlost' })); // 案943：外れたら知らせる（④は一時停止）
  window.addEventListener('keydown', (e) => {
    IN.device = 'key';
    const k = e.code;
    if (DIRKEY[k]) {
      e.preventDefault();
      const repeat = e.repeat;
      held.add(k);
      if (k.startsWith('Numpad')) { emit({ c: 'dir', dx: DIRKEY[k][0], dy: DIRKEY[k][1], run: e.shiftKey }); return; }
      // 斜め：2つの矢印をほぼ同時に押したら斜め（40msだけ待って合わせる）
      if (repeat) { const [dx, dy] = heldDir(); if (dx || dy) emit({ c: 'dir', dx, dy, run: e.shiftKey, repeat: true }); return; }
      clearTimeout(dirTimer); pend.add(k);
      const run = e.shiftKey;
      dirTimer = setTimeout(() => {
        let dx = 0, dy = 0; for (const q of new Set([...held, ...pend])) if (DIRKEY[q] && !q.startsWith('Numpad')) { dx += DIRKEY[q][0]; dy += DIRKEY[q][1]; }
        pend.clear(); dirTimer = null; dx = Math.sign(dx); dy = Math.sign(dy);
        if (dx || dy) emit({ c: 'dir', dx, dy, run });
      }, 40);
      return;
    }
    if (e.repeat) return;
    if (k === 'KeyZ' || k === 'Enter' || k === 'Space') { e.preventDefault(); emit({ c: 'ok' }); }
    else if (k === 'KeyX' || k === 'Escape') emit({ c: 'cancel' });
    else if (k === 'Digit1' || k === 'Digit2' || k === 'Digit3' || k === 'Digit4' || k === 'Digit5') emit({ c: 'card', n: +k.slice(5) - 1 }); // 4・5は対面戦（手札5枚）
    else if (k === 'Period' || k === 'KeyQ' || k === 'Numpad5') emit({ c: 'wait' });
    else if (k === 'KeyR') emit({ c: 'search' });
    else if (k === 'KeyI') emit({ c: 'item' });
    else if (k === 'KeyG') emit({c:'guidePath'});
    else if (k === 'KeyH' || k === 'F1') { e.preventDefault(); emit({ c: 'help' }); } // 連鎖の早見表（2026-12-21）
    else if (k === 'F8') { e.preventDefault(); emit({ c: 'copylog' }); } // 直近の記録を写す（不具合の報告用）
    else if (k === 'KeyT') emit({ c: 'check' }); // 拠点：デッキの点検（試し引き）
  });
  window.addEventListener('keyup', (e) => { held.delete(e.code); });
  window.addEventListener('blur', () => { held.clear(); pend.clear(); clearTimeout(dirTimer); dirTimer = null; });

  // ---------- コントローラ ----------
  // PS4などの非標準配置も、ここで標準の番号にそろえる（手引き5-7）
  IN.normalizePad = function (gp) {
    const b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
    const ax = (i) => gp.axes[i] || 0;
    const out = { a: b(0), b: b(1), x: b(2), y: b(3), lb: b(4), rb: b(5), lt: b(6), rt: b(7), select: b(8), start: b(9), rs: b(11), dx: 0, dy: 0 };
    let dx = 0, dy = 0;
    if (gp.mapping === 'standard') {
      if (b(12)) dy = -1; if (b(13)) dy = 1; if (b(14)) dx = -1; if (b(15)) dx = 1;
    } else if (gp.axes.length > 9) {
      // 十字キーが軸9（ハット）の機種
      const h = ax(9);
      if (h >= -1.05 && h <= 1.05) {
        const idx = Math.round((h + 1) / (2 / 7)); // 0=上 1=右上 … 7=左上
        const map = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
        if (map[idx]) [dx, dy] = map[idx];
      }
    }
    if (!dx && !dy) {
      const lx = ax(0), ly = ax(1), dead = 0.5;
      // 斜めは45度の扇で判定
      if (Math.hypot(lx, ly) > dead) {
        const ang = Math.atan2(ly, lx), oct = Math.round(ang / (Math.PI / 4));
        const m = { 0: [1, 0], 1: [1, 1], 2: [0, 1], 3: [-1, 1], 4: [-1, 0], '-4': [-1, 0], '-3': [-1, -1], '-2': [0, -1], '-1': [1, -1] };
        [dx, dy] = m[oct] || [0, 0];
      }
    }
    out.dx = dx; out.dy = dy;
    return out;
  };
  let prev = null, dirSince = 0, dirLast = 0, lastDir = '';
  function pollPads(now) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let gp = null; for (const p of pads) if (p && p.connected) { gp = p; break; }
    if (gp) {
      const s = IN.normalizePad(gp);
      const pr = prev || {};
      const edge = (k) => s[k] && !pr[k];
      const any = ['a', 'b', 'x', 'y', 'lb', 'rb', 'start', 'rs'].some(edge) || s.dx || s.dy;
      if (any) IN.device = 'pad';
      if (edge('start')) emit({c:'book'});
      if (edge('a')) emit({ c: 'ok' });
      if (edge('b')) emit({ c: 'cancel' });
      if (edge('x')) emit({ c: 'card', n: 0 });
      if (edge('y')) emit({ c: 'card', n: 1 });
      if (edge('rb')) emit({ c: 'card', n: 2 });
      if (edge('lb')) emit({ c: 'search' });
      if (edge('rs')) emit({ c: 'wait' });
      if (edge('select')) emit({ c: 'help' }); // 反応の早見表（2026-12-21）
      const key = s.dx + ',' + s.dy;
      if (s.dx || s.dy) {
        if (key !== lastDir) { dirSince = now; dirLast = now; emit({ c: 'dir', dx: s.dx, dy: s.dy, run: s.b }); }
        else if (now - dirSince > 220 && now - dirLast > 120) { dirLast = now; emit({ c: 'dir', dx: s.dx, dy: s.dy, run: s.b, repeat: true }); }
      }
      lastDir = (s.dx || s.dy) ? key : '';
      prev = s;
    }
    requestAnimationFrame(pollPads);
  }
  requestAnimationFrame(pollPads);
  // 裏のタブで rAF が止まっても、パッドは表に戻れば再開する

  // ---------- タッチ・マウス ----------
  IN.attachCanvas = function (canvas) {
    canvas.addEventListener('pointerdown', (e) => {
      IN.device = e.pointerType === 'mouse' ? 'mouse' : 'touch';
      const p = IN.toLogical ? IN.toLogical(e.clientX, e.clientY) : { x: e.offsetX, y: e.offsetY };
      if (e.button !== 0 || e.isPrimary === false) return;
      emit({ c: 'tap', x: p.x, y: p.y });
      e.preventDefault();
    });
  };
})();
