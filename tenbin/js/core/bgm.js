'use strict';
// BGM の再生（作業A11）。画面の切り替わりと Bus の 'bgm'・'battleEnd' を見て曲を選ぶ
// 演出側の処理には触れない。音量は設定の「音量」（Game.state.options.volume）に従う
const Music = {
  el: null, id: null, story: null, lastScreen: null, unlocked: false,
  volume() { return Math.min(1, (Game.state?.options?.volume ?? 30) * BGM.volumeScale); },
  play(id) {
    id = BGM.alias[id] || id;
    if (!id || id === this.id || !BGM.tracks.includes(id)) return;
    this.id = id;
    const old = this.el, next = new Audio(BGM.dir + id + '.mp3?v=d9ed8fc4496d');
    next.loop = !BGM.once.includes(id);
    next.volume = 0;
    this.el = next;
    next.play().catch(() => { /* 最初のクリックまでは鳴らせない */ });
    this.fade(next, this.volume());
    if (old) this.fade(old, 0, () => old.pause());
  },
  fade(el, to, done) {
    const from = el.volume, t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / BGM.fadeMs);
      el.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      if (k < 1) requestAnimationFrame(step); else if (done) done();
    };
    requestAnimationFrame(step);
  },
  battleTrack() {
    const def = typeof Battle !== 'undefined' && Battle.def ? Battle.def() : null;
    if (def?.bgm) return def.bgm;
    return def?.enemies?.some((e) => e.boss) ? 'boss' : 'battle';
  },
  // 画面が変わったら曲を選ぶ（結果画面は battleEnd で決める）
  watch() {
    const s = Game.screen;
    if (s !== this.lastScreen) {
      this.lastScreen = s;
      if (s === 'battle') this.play(this.battleTrack());
      else if (s === 'story') this.play(this.story || BGM.screen.story);
      else if (BGM.screen[s]) this.play(BGM.screen[s]);
      if (s !== 'story') this.story = null;
    }
    const v = this.volume();
    if (v !== this.lastVol) { if (this.lastVol !== undefined && this.el) this.el.volume = v; this.lastVol = v; }
  },
};
Bus.on('bgm', ({ id }) => { Music.story = id; if (Game.screen === 'story') Music.play(id); });
Bus.on('battleEnd', ({ win }) => Music.play(win ? 'victory' : 'defeat'));
// ブラウザは操作の前に音を出せないので、最初のクリックで鳴らし直す
document.addEventListener('pointerdown', () => { if (Music.el && Music.el.paused) Music.el.play().catch(() => {}); });
setInterval(() => { if (typeof Game !== 'undefined') Music.watch(); }, 250);
