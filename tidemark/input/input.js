// 入力をひとつにまとめる。キーボード・コントローラ・タッチ → 同じ「命令」。
// 写した元：3.ゲーム\新作ダンジョン_四重迷宮\実装\input\input.js（2026-12-22）。
// Tidemark 向けに直したところ：8方向→4方向、押している間は歩き続ける（IN.held() を毎フレーム読む）、
// 札の命令を外し、調律（水位を変える）・メニューの命令を足した。
// 命令：{c:'dir',dx,dy} {c:'ok'} {c:'cancel'} {c:'tide',d:+1|-1} {c:'menu'} {c:'help'} {c:'copylog'} {c:'tap',x,y}
(function () {
  const TG = window.TG = window.TG || {};
  const IN = TG.input = { device: 'key', onCommand: null, toLogical: null };
  const emit = (cmd) => { if (IN.onCommand) IN.onCommand(cmd); };

  // ---------- キーボード ----------
  // 押した順を覚え、いちばん新しく押した方向へ歩く（4方向。斜めは作らない）
  const order = [];
  const DIRKEY = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
  let shift = false;
  // 短い単押しを取りこぼさない（四重迷宮の失敗から）：押した瞬間に1回分を記録し、次のフレームで必ず1歩は読む
  let tapped = null;
  window.addEventListener('keydown', (e) => {
    IN.device = 'key';
    const k = e.code;
    shift = e.shiftKey;
    if (DIRKEY[k]) {
      e.preventDefault();
      if (!e.repeat) {
        const i = order.indexOf(k); if (i >= 0) order.splice(i, 1);
        order.push(k);
        tapped = TG.ui?.open() || TG.game?.V.mode !== "field" || TG.game?.V.help ? null : DIRKEY[k];
        emit({ c: 'dir', dx: DIRKEY[k][0], dy: DIRKEY[k][1] }); // メニューや会話の選択に使う
      }
      return;
    }
    if (e.repeat) return;
    if (k === 'KeyZ' || k === 'Enter' || k === 'Space') { e.preventDefault(); emit({ c: 'ok' }); }
    else if (k === 'KeyX' || k === 'Escape') emit({ c: 'cancel' });
    else if (k === 'KeyC') emit({ c: 'tide', d: -1 });   // 水位を下げる
    else if (k === 'KeyV') emit({ c: 'tide', d: +1 });   // 水位を上げる
    else if (k === 'Tab' || k === 'KeyM') { e.preventDefault(); emit({ c: 'menu' }); }
    else if (k === 'F1' || k === 'KeyH') { e.preventDefault(); emit({ c: 'help' }); }
    else if (k === 'F8') { e.preventDefault(); emit({ c: 'copylog' }); }
  });
  window.addEventListener('keyup', (e) => {
    const i = order.indexOf(e.code); if (i >= 0) order.splice(i, 1);
    shift = e.shiftKey;
  });
  window.addEventListener('blur', () => { order.length = 0; tapped = null; });

  // ---------- コントローラ ----------
  // PS4などの非標準配置も、ここで標準の番号にそろえる（手引き5-7）。四重迷宮のものをそのまま使う
  IN.normalizePad = function (gp) {
    const b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
    const ax = (i) => gp.axes[i] || 0;
    const out = { a: b(0), b: b(1), x: b(2), y: b(3), lb: b(4), rb: b(5), lt: b(6), rt: b(7), select: b(8), start: b(9), dx: 0, dy: 0 };
    let dx = 0, dy = 0;
    if (gp.mapping === 'standard') {
      if (b(12)) dy = -1; else if (b(13)) dy = 1; else if (b(14)) dx = -1; else if (b(15)) dx = 1;
    } else if (gp.axes.length > 9) {
      const h = ax(9);
      if (h >= -1.05 && h <= 1.05) {
        const idx = Math.round((h + 1) / (2 / 7));
        const map = [[0, -1], [1, 0], [1, 0], [0, 1], [0, 1], [-1, 0], [-1, 0], [0, -1]]; // 斜めは近い方の4方向へ
        if (map[idx]) [dx, dy] = map[idx];
      }
    }
    if (!dx && !dy) {
      const lx = ax(0), ly = ax(1);
      if (Math.hypot(lx, ly) > 0.5) { if (Math.abs(lx) > Math.abs(ly)) dx = Math.sign(lx); else dy = Math.sign(ly); }
    }
    out.dx = dx; out.dy = dy;
    return out;
  };
  let prev = null, pad = null;
  function pollPads() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let gp = null; for (const p of pads) if (p && p.connected) { gp = p; break; }
    if (gp) {
      const s = IN.normalizePad(gp);
      const pr = prev || {};
      const edge = (k) => s[k] && !pr[k];
      if (['a', 'b', 'x', 'y', 'lb', 'rb', 'start'].some(edge) || s.dx || s.dy) IN.device = 'pad';
      if (edge('a')) emit({ c: 'ok' });
      if (edge('b')) emit({ c: 'cancel' });
      if (edge('lb')) emit({ c: 'tide', d: -1 });
      if (edge('rb')) emit({ c: 'tide', d: +1 });
      if (edge('start') || edge('y')) emit({ c: 'menu' });
      if (edge('select')) emit({ c: 'help' });
      if ((s.dx || s.dy) && (s.dx !== pr.dx || s.dy !== pr.dy)) emit({ c: 'dir', dx: s.dx, dy: s.dy });
      prev = s; pad = s;
    } else pad = null;
    requestAnimationFrame(pollPads);
  }
  requestAnimationFrame(pollPads);

  // 歩く方向（毎フレーム読む）。キーボードが優先、無ければコントローラ。走る＝Shift／コントローラのX
  IN.held = function () {
    if (order.length) { const d = DIRKEY[order[order.length - 1]]; tapped = null; return { dx: d[0], dy: d[1], run: shift }; }
    if (tapped) { const d = tapped; tapped = null; return { dx: d[0], dy: d[1], run: shift }; }
    if (pad && (pad.dx || pad.dy)) return { dx: pad.dx, dy: pad.dy, run: pad.x };
    return null;
  };
  // テスト・自動操作用：押したことにする
  IN.fake = null;

  // ---------- タッチ・マウス ----------
  IN.attachCanvas = function (canvas) {
    canvas.addEventListener('pointerdown', (e) => {
      IN.device = e.pointerType === 'mouse' ? 'mouse' : 'touch';
      if (e.button !== 0 || e.isPrimary === false) return;
      const p = IN.toLogical ? IN.toLogical(e.clientX, e.clientY) : { x: e.offsetX, y: e.offsetY };
      emit({ c: 'tap', x: p.x, y: p.y });
      e.preventDefault();
    });
  };
})();
