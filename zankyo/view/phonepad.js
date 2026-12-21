// スマホを縦に持った時の大きな操作部（作成中・2026-12-21。Codex 試遊レビュー第2回：十字が約31px・決定が約17pxで小さい）
// 画面の下の黒い余白に、1つ44px以上のボタンを並べる。横持ち・パソコンでは出さない。実機での確かめはまだ。
(function () {
  const EG = window.EG = window.EG || {};
  const PAD_H = 206;
  let root = null, on = false, holdT = null;
  const touchy = () => ('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0;
  const want = () => touchy() && window.innerHeight > window.innerWidth * 1.2 && window.innerHeight - PAD_H - 38 >= window.innerWidth * 270 / 480;
  function send(cmd) { if (EG.input) { EG.input.device = 'touch'; if (EG.input.onCommand) EG.input.onCommand(cmd); } }
  function release(){
    clearInterval(holdT);holdT=null;
    root?.querySelectorAll('.down').forEach(b=>b.classList.remove('down'));
  }
  window.addEventListener('blur',release);
  window.addEventListener('resize',release);
  document.addEventListener('visibilitychange',release);
  function btn(label, cls, cmd, hold) {
    const b = document.createElement('button'); b.textContent = label; b.className = 'pp ' + (cls || '');
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault(); release(); b.classList.add('down'); send(cmd);
      if (hold && !EG.prefs?.single) { clearInterval(holdT); let n = 0; holdT = setInterval(() => { if (++n > 1) send(Object.assign({ repeat: true }, cmd)); }, 170); }
    });
    const up = () => { b.classList.remove('down'); clearInterval(holdT); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
    return b;
  }
  function build() {
    const st = document.createElement('style');
    st.textContent = '#phonepad{position:fixed;left:0;right:0;bottom:0;height:' + PAD_H + 'px;padding:6px 8px calc(6px + env(safe-area-inset-bottom));box-sizing:border-box;display:none;gap:10px;justify-content:space-between;background:#07060a;border-top:1px solid #2a2420;z-index:5;touch-action:none}' +
      '#phonepad .grid{display:grid;gap:5px}#phonepad .dpad{grid-template-columns:repeat(3,52px);grid-template-rows:repeat(3,52px)}#phonepad .acts{grid-template-columns:repeat(4,1fr);grid-auto-rows:46px;flex:1;max-width:230px}' +
      '#phonepad .pp{font:bold 13px sans-serif;color:#e8dcc4;background:#1c1820;border:1px solid #5a4a3a;border-radius:8px;padding:0;-webkit-tap-highlight-color:transparent;touch-action:none}' +
      '#phonepad .pp.down{background:#3a3020;border-color:#ffd24a}#phonepad .card{color:#ffe0a0}#phonepad .ok{color:#9fe0a0}#phonepad .no{color:#ff9a8a}#phonepad .mid{background:#111;color:#d1b892}' +
      'body.phone{align-items:flex-start!important}';
    document.head.appendChild(st);
    root = document.createElement('div'); root.id = 'phonepad';
    const dp = document.createElement('div'); dp.className = 'grid dpad';
    const D = [[-1, -1, '↖'], [0, -1, '↑'], [1, -1, '↗'], [-1, 0, '←'], [0, 0, '待'], [1, 0, '→'], [-1, 1, '↙'], [0, 1, '↓'], [1, 1, '↘']];
    for (const [dx, dy, l] of D) dp.appendChild(dx || dy ? btn(l, '', { c: 'dir', dx, dy }, true) : btn(l, 'mid', { c: 'wait' }));
    const ac = document.createElement('div'); ac.className = 'grid acts';
    for (let i = 0; i < 5; i++) ac.appendChild(btn('札' + (i + 1), 'card', { c: 'card', n: i }));
    ac.appendChild(btn('早見', '', { c: 'help' }));
    ac.appendChild(btn('調査', '', { c: 'search' }));
    ac.appendChild(btn('薬', '', { c: 'item' }));
    const ok = btn('決定', 'ok', { c: 'ok' }), no = btn('取消', 'no', { c: 'cancel' }); ok.style.gridColumn = 'span 2'; no.style.gridColumn = 'span 2';
    ac.appendChild(ok); ac.appendChild(no);
    root.appendChild(dp); root.appendChild(ac); document.body.appendChild(root);
  }
  EG.phonePad = {
    release, H: PAD_H,
    update() {
      if (!root) build();
      const w = want();
      if (w !== on) { on = w; root.style.display = on ? 'flex' : 'none'; document.body.classList.toggle('phone', on); }
      return on;
    },
    get on() { return on; },
  };
})();
