// 曲（BGM）。Gemini で作った6曲（`音楽\` の各フォルダ → `assets\bgm\` に写したもの）。作成中
// 場面で曲を切り替える：タイトル／天秤の間／1〜3章の探索／章の主（対面戦）。Mキーで消音（覚えておく）。
(function () {
  const EG = window.EG = window.EG || {};
  const FILES = {
    title: 'assets/bgm/01_title.mp3', hub: 'assets/bgm/02_hub.mp3',
    ch1: 'assets/bgm/03_ch1.mp3', ch2: 'assets/bgm/04_ch2.mp3', ch3: 'assets/bgm/05_ch3.mp3', duel: 'assets/bgm/06_duel.mp3',
  };
  const VOL = 0.45, FADE = 600;
  const B = EG.BGM = {
    muted: (function () { try { return localStorage.getItem('zankyo_bgm_mute') === '1'; } catch (e) { return false; } })(),
    cur: null, el: null, old: null, unlocked: false, t: 0,
  };
  // 最初の操作まで鳴らさない（ブラウザの決まり）
  const unlock = () => { B.unlocked = true; if (B.el && !B.muted) B.el.play().catch(() => { }); };
  window.addEventListener('keydown', unlock, { once: false }); window.addEventListener('pointerdown', unlock, { once: false });
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyM') B.toggle(); });

  B.toggle = function () {
    B.muted = !B.muted;
    try { localStorage.setItem('zankyo_bgm_mute', B.muted ? '1' : '0'); } catch (e) { }
    if (B.el) { if (B.muted) B.el.pause(); else if (B.unlocked) B.el.play().catch(() => { }); }
  };
  // 今の場面に合う曲の名前
  B.pick = function (V) {
    const m = V.ui && V.ui.mode;
    if (!V.S || m === 'title') return 'title';
    if (m === 'hub') return 'hub';
    if (V.S.duel && !V.S.duel.done) return 'duel';
    return 'ch' + Math.min(3, V.S.chapter || 1);
  };
  B.update = function (V, dt) {
    if (window.EG_NO_BGM) return; // テスト・確認ページでは鳴らさない
    const want = B.pick(V);
    if (want !== B.cur) {
      if (B.el) { B.old = B.el; B.oldT = 0; }
      B.cur = want; B.el = new Audio(FILES[want]); B.el.loop = true; B.el.volume = 0; B.t = 0;
      if (B.unlocked && !B.muted) B.el.play().catch(() => { });
    }
    B.t += dt;
    /* 猛りで曲が速くなる（Gemini 案905・2026-12-21）：章の主の予告に「猛り」が付いている間だけ 1.08倍（音の高さは変えない） */
    if (B.el) { const D = V.S && V.S.duel, rage = !!(D && !D.done && D.intent && /猛り/.test(D.intent.name || '')); const r = rage ? 1.08 : 1; if (B.el.playbackRate !== r) { try { B.el.preservesPitch = true; B.el.playbackRate = r; } catch (e) { } } }
    if (B.el) B.el.volume = B.muted ? 0 : Math.max(0, Math.min(VOL, VOL * B.t / FADE)); // 時間が戻る（dt が負）と負の音量で止まるので、0〜VOL に収める
    if (B.old) { B.oldT += dt; const v = Math.max(0, VOL * (1 - B.oldT / FADE)); B.old.volume = v; if (v <= 0) { B.old.pause(); B.old = null; } }
  };
})();
