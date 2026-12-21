// 効果音（作成中・2026-12-21）。音の素材はまだ無いので、ブラウザの中で短い音を合成して鳴らす。
// Gemini 改良案 776（連鎖の段数で和音が上がる）・778（構えの金属音）・784（全体技の予兆の鐘）ほか。
// M キーの消音は曲（EG.BGM）と同じ設定を使う。テスト・確認ページ（EG_NO_BGM）では鳴らさない。
(function () {
  const EG = window.EG = window.EG || {};
  let ac = null, master = null;
  const VOL = 0.18;
  function ctx() {
    if (window.EG_NO_BGM) return null;
    if(EG.prefs?.quiet) return null;
    if (EG.BGM && (EG.BGM.muted || !EG.BGM.unlocked)) return null; // 最初の操作まで鳴らさない（ブラウザの決まり）
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = VOL; master.connect(ac.destination); } catch (e) { return null; } }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  // 1音：波形・高さ（Hz）・長さ（秒）・始まり（秒後）・音量・高さの変化
  function tone(a, type, f, dur, at, vol, f2) {
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  // 雑音（打撃・崩れ）
  function noise(a, dur, at, vol, lp) {
    const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + at;
    s.buffer = buf; f.type = 'lowpass'; f.frequency.value = lp || 1800; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  const SND = {
    hit: (a, t) => { noise(a, 0.08, t, 0.7, 1400); tone(a, 'square', 180, 0.06, t, 0.15, 90); },
    weak: (a, t) => { noise(a, 0.1, t, 0.8, 2400); tone(a, 'square', 520, 0.08, t, 0.18, 260); tone(a, 'triangle', 780, 0.12, t + 0.03, 0.12); },
    hurt: (a, t) => { noise(a, 0.12, t, 0.9, 900); tone(a, 'sawtooth', 140, 0.14, t, 0.2, 70); },
    guard: (a, t) => { tone(a, 'triangle', 1320, 0.25, t, 0.25); tone(a, 'triangle', 1980, 0.18, t, 0.12); noise(a, 0.03, t, 0.4, 5000); }, // 金属の「キン」
    tablet: (a,t)=>{tone(a,'triangle',392,.25,t,.12);tone(a,'sine',784,.45,t+.09,.12);},
    heal: (a, t) => { tone(a, 'sine', 660, 0.18, t, 0.18); tone(a, 'sine', 990, 0.22, t + 0.07, 0.14); },
    die: (a, t) => { noise(a, 0.3, t, 0.6, 600); tone(a, 'sawtooth', 110, 0.3, t, 0.12, 40); },
    trap: (a, t) => { tone(a, 'square', 900, 0.05, t, 0.15); noise(a, 0.15, t + 0.04, 0.7, 2000); },
    card: (a, t) => { noise(a, 0.05, t, 0.25, 4000); tone(a, 'sine', 440, 0.05, t, 0.06, 660); },
    bell: (a, t) => { [220, 330, 554].forEach((f, i) => tone(a, 'sine', f, 1.4, t + i * 0.01, 0.16 - i * 0.03)); }, // 全体技の予兆の鐘
    warn: (a, t) => { tone(a, 'square', 330, 0.12, t, 0.1); tone(a, 'square', 330, 0.12, t + 0.18, 0.1); }, // よけられる予告
    rage: (a, t) => { tone(a, 'sawtooth', 70, 0.6, t, 0.2, 55); noise(a, 0.5, t, 0.3, 300); },
    exposed: (a, t) => { noise(a, 0.2, t, 0.5, 6000); tone(a, 'triangle', 1500, 0.3, t, 0.12, 600); }, // 写しが砕ける
    phase: (a, t) => { tone(a, 'sawtooth', 98, 0.8, t, 0.18); tone(a, 'sawtooth', 147, 0.8, t, 0.12); },
    win: (a, t) => { [392, 494, 587, 784].forEach((f, i) => tone(a, 'triangle', f, 0.5, t + i * 0.12, 0.16)); },
    lose: (a, t) => { [294, 262, 220, 147].forEach((f, i) => tone(a, 'triangle', f, 0.6, t + i * 0.18, 0.15)); },
    open: (a, t) => { tone(a, 'sine', 523, 0.08, t, 0.1); tone(a, 'sine', 784, 0.12, t + 0.06, 0.1); },
  };
  let last = {};
  EG.SFX = {
    // delay は演出の遅れ（ミリ秒）。同じ音は 40ms 以内に重ねない（連鎖で耳が痛くならないように）
    play(name, delay) {
      const a = ctx(); if (!a || !SND[name]) return;
      const now = performance.now() + (delay || 0); if (last[name] && Math.abs(now - last[name]) < 40) return; last[name] = now;
      SND[name](a, (delay || 0) / 1000);
    },
    // 連鎖：段数が増えるほど和音が上がる（1段＝ド、2段＝ミ、3段＝ソ…）
    chain(n, delay) {
      const a = ctx(); if (!a) return; const t = (delay || 0) / 1000;
      const scale = [262, 330, 392, 523, 659, 784, 1046];
      noise(a, 0.18, t, 0.6, 1200);
      for (let i = 0; i < Math.min(n, scale.length); i++) tone(a, 'triangle', scale[i], 0.35, t + i * 0.05, 0.12);
    },
  };
})();
