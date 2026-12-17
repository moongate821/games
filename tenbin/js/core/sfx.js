'use strict';
// 効果音（作業A17）。Bus の戦闘イベントを聞いて鳴らすだけで、戦闘の状態は変えない。音の形は js/data/audio.js の SFX
const Sfx = {
  ctx: null, noiseBuf: null,
  volume() {
    const v = typeof Game !== 'undefined' && Game.state && Game.state.options ? Game.state.options.volume : 30;
    return (v || 0) * SFX.volumeScale;
  },
  play(id) {
    const parts = SFX.sounds[id], vol = this.volume();
    if (!parts || !vol || !window.AudioContext) return;
    try {
      this.ctx = this.ctx || new AudioContext();
      const c = this.ctx, now = c.currentTime;
      for (const p of parts) {
        const t0 = now + (p.at || 0), t1 = t0 + p.dur, g = c.createGain();
        g.gain.setValueAtTime(vol * p.vol, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t1);
        let src;
        if (p.wave === 'noise') {
          src = c.createBufferSource(); src.buffer = this.noise();
          const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = p.lp || 2000;
          src.connect(f).connect(g);
        } else {
          src = c.createOscillator(); src.type = p.wave;
          src.frequency.setValueAtTime(p.f, t0);
          if (p.to) src.frequency.exponentialRampToValueAtTime(p.to, t1);
          src.connect(g);
        }
        g.connect(c.destination); src.start(t0); src.stop(t1 + 0.02);
      }
    } catch { /* 音声出力不可でも続ける */ }
  },
  noise() {
    if (this.noiseBuf) return this.noiseBuf;
    const c = this.ctx, b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return (this.noiseBuf = b);
  },
};
Bus.on('skill', ({ skill }) => {
  if (!skill || skill.type === 'phys' && skill.melee) return;   // 近接は命中音だけ
  Sfx.play(skill.type === 'phys' ? 'shoot' : 'cast');
});
Bus.on('hit', ({ rel }) => Sfx.play(rel === 'back' ? 'hitBack' : 'hit'));
Bus.on('miss', () => Sfx.play('miss'));
Bus.on('heal', () => Sfx.play('heal'));
Bus.on('buff', ({ unit, target }) => Sfx.play(unit && target && unit.team !== target.team ? 'debuff' : 'buff'));
Bus.on('ko', () => Sfx.play('ko'));
Bus.on('levelUp', () => Sfx.play('levelUp'));
Bus.on('retreat', () => Sfx.play('retreat'));
Bus.on('spawn', () => Sfx.play('spawn'));
Bus.on('gimmick', ({ kind }) => Sfx.play(SFX.gimmick[kind]));
