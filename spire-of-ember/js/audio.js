// 自作チップ音源(WebAudio)。データは sfx_data.js / bgm_data.js(どちらも Gemini 作)。
window.Sound = (() => {
  let ac = null, master, sfxBus, bgmBus, noiseBuf, waves = {}, cur = null, timer = null, muted = false, want = null;
  function pulse(duty) {
    const n = 48, re = new Float32Array(n), im = new Float32Array(n);
    for (let i = 1; i < n; i++) { const a = 2 * Math.PI * i * duty; re[i] = Math.sin(a) / (Math.PI * i); im[i] = (1 - Math.cos(a)) / (Math.PI * i); }
    return ac.createPeriodicWave(re, im);
  }
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C();
    master = ac.createGain(); master.gain.value = muted ? 0 : .7;
    const lim = ac.createDynamicsCompressor(); master.connect(lim); lim.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.gain.value = .8; sfxBus.connect(master);
    bgmBus = ac.createGain(); bgmBus.connect(master); setVol();
    waves = { pulse12: pulse(.125), pulse25: pulse(.25), pulse50: pulse(.5) };
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); let v = 0;
    for (let i = 0; i < d.length; i++) { if (i % 3 === 0) v = Math.random() * 2 - 1; d[i] = v; }
    ac.resume();
    if (want) bgm(want);
  }
  function osc(wave, t, dur, bus, g) {
    const o = ac.createOscillator();
    if (wave === 'triangle') o.type = 'triangle'; else o.setPeriodicWave(waves[wave] || waves.pulse50);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + .02); return o;
  }
  function env(t, dur, vol, decay) {
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .003);
    g.gain.linearRampToValueAtTime(vol * (1 - decay), t + Math.max(.01, dur)); g.gain.linearRampToValueAtTime(0, t + dur + .012);
    return g;
  }
  function noise(t, dur, vol, f0, f1, decay, bus) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = env(t, dur, vol, decay); s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
    return s;
  }
  function layer(l, t0) {
    const t = t0 + (l.delay || 0);
    if (l.wave === 'noise') return noise(t, l.dur, l.vol, l.f0, l.f1, l.decay, sfxBus);
    const g = env(t, l.dur, l.vol, l.decay), o = osc(l.wave, t, l.dur, sfxBus, g);
    if (l.steps) l.steps.forEach((hz, i) => o.frequency.setValueAtTime(hz, t + l.dur * i / l.steps.length));
    else { o.frequency.setValueAtTime(l.f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, l.f1), t + l.dur); }
  }
  function play(name) { if (!ac || muted || !SFX[name]) return; const t = ac.currentTime + .005; SFX[name].forEach(l => layer(l, t)); }

  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function hz(n) { const m = /^([A-G])(#?)(\d)$/.exec(n); return m ? 440 * Math.pow(2, (SEMI[m[1]] + (m[2] ? 1 : 0) + (+m[3] - 4) * 12 - 9) / 12) : 0; }
  // 曲の全トラックを、開始位置つきの1本の列にする
  function parse(song) {
    const ev = []; let bars = 0;
    song.tracks.forEach(tr => {
      bars = Math.max(bars, tr.bars.length);
      tr.bars.forEach((b, i) => {
        let p = i * 16;
        b.trim().split(/\s+/).forEach(tok => { const [n, l] = tok.split(':'); if (n !== 'R') ev.push({ p, n, l: +l, wave: tr.wave, vol: tr.vol }); p += +l; });
      });
    });
    ev.sort((a, b) => a.p - b.p); return { ev, len: bars * 16 };
  }
  function note(e, t, u) {
    const dur = Math.max(.03, e.l * u - .012);
    if (e.wave === 'noise') {
      if (e.n === 'K') { const g = env(t, .1, e.vol * 1.6, 1), o = osc('triangle', t, .1, cur.bus, g); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + .1); cur.nodes.push(o); }
      else if (e.n === 'S') cur.nodes.push(noise(t, .1, e.vol, 5200, 1200, 1, cur.bus));
      else cur.nodes.push(noise(t, .035, e.vol * .55, 9000, 6000, 1, cur.bus));
      return;
    }
    const f = hz(e.n); if (!f) return;
    const g = env(t, dur, e.vol, e.wave === 'triangle' ? .25 : .5), o = osc(e.wave, t, dur, cur.bus, g);
    o.frequency.setValueAtTime(f, t); cur.nodes.push(o);
  }
  function tick() {
    while (cur && ac) {
      if (cur.i >= cur.ev.length) { if (!cur.loop) { cur.done = true; return; } cur.i = 0; cur.t0 += cur.len * cur.u; }
      const e = cur.ev[cur.i], t = cur.t0 + e.p * cur.u;
      if (t > ac.currentTime + .15) break;
      if (t > ac.currentTime - .05) note(e, Math.max(t, ac.currentTime), cur.u);
      cur.i++;
    }
    if (cur && cur.nodes.length > 300) cur.nodes.splice(0, 200);
  }
  // 録音の歌(assets/theme.mp3)。あれば theme の代わりに流す。無ければチップ音源版
  const FILES = { theme: 'assets/theme.mp3', ending: 'assets/ending.mp3' }, missing = {}; let rec = null;
  function playFile(name) {
    const a = new Audio(FILES[name]); rec = { a, name }; a.volume = Math.min(1, .8 * vb * dk); a.muted = muted;
    const fail = () => { missing[name] = true; if (rec && rec.a === a) { rec = null; bgm(name); } };
    a.onerror = fail; a.onended = () => { if (rec && rec.a === a) rec = null; }; const p = a.play(); if (p) p.catch(e => { if (e.name !== 'AbortError' && e.name !== 'NotAllowedError') fail(); });
  }
  function stop() {
    if (rec) { const r = rec; rec = null; r.a.onerror = null; r.a.pause(); }
    want = null; clearInterval(timer); timer = null;
    if (cur) { const c = cur; cur = null; c.bus.gain.setTargetAtTime(0, ac.currentTime, .02); c.nodes.forEach(n => { try { n.stop(ac.currentTime + .1); } catch (e) { } }); }
  }
  function bgm(name) {
    if (!ac) { want = name; return; }
    if ((cur && cur.name === name && !cur.done) || (rec && rec.name === name)) return;
    stop(); if (FILES[name] && !missing[name]) return playFile(name); const song = window.BGM && BGM[name]; if (!song) return;
    const p = parse(song); if (!p.ev.length) return;
    const bus = ac.createGain(); bus.connect(bgmBus);
    cur = { name, ev: p.ev, len: p.len, loop: song.loop, u: 60 / song.bpm / 4, t0: ac.currentTime + .06, i: 0, nodes: [], bus };
    timer = setInterval(tick, 40); tick();
  }
  let vb = 1, vs = 1, dk = 1; const setVol = () => { if (ac) { bgmBus.gain.value = .55 * vb * dk; sfxBus.gain.value = .8 * vs; } if (rec) rec.a.volume = Math.min(1, .8 * vb * dk); };
  function vol(b, s) { vb = b; vs = s; setVol(); } function duck(k) { if (dk === k) return; dk = k; setVol(); }
  function mute(v) { muted = v; if (rec) rec.a.muted = v; if (master) master.gain.value = v ? 0 : .7; }
  function pause(v) { if (rec) { if (v) rec.a.pause(); else rec.a.play().catch(() => { }); } if (ac) { if (v) ac.suspend(); else ac.resume(); } }
  return { init, play, vol, duck, bgm, stop, mute, pause, parse, hz, get muted() { return muted; }, get now() { return rec ? rec.name : cur && cur.name; }, get recorded() { return !!rec; }, get state() { return ac ? ac.state : 'none'; }, get ctx() { return ac; }, get master() { return master; } };
})();
