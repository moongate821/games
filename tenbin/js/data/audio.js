'use strict';
// BGM の設定（作業A11）。曲ファイルは assets/bgm/ID.mp3。曲の一覧と依頼文は assets/bgm/制作指示.md
// 戦場データに bgm:'ID' を書くとその戦場の曲を上書きできる（省略時：ボスのいる戦場は boss、ほかは battle）
const BGM = {
  dir: 'assets/bgm/',
  // 出来ている曲（ここに無い ID は鳴らさない。曲を足したらここにも足す）
  tracks: ['title', 'city', 'daily', 'tension', 'sorrow', 'battle', 'boss', 'final', 'victory', 'defeat', 'route_chaos', 'route_law', 'route_neutral', 'ending'],
  // 画面ごとの曲。story は台本の bgm 命令に従い、無ければ daily
  screen: { title: 'title', city: 'city', town: 'city', prepare: 'city', settings: 'title', saves: 'title', story: 'daily' },
  once: ['victory', 'defeat'],   // ループしない曲
  fadeMs: 900,                   // 曲を切り替えるときのフェード
  volumeScale: 0.006,            // 設定の音量（0〜100）× この値 ＝ 再生音量（30％で 0.18）
  // 台本の古い ID の読み替え
  alias: { sad: 'sorrow', boss_battle: 'boss' },
};

// 効果音（作業A17）。素材ファイルを使わず、ブラウザの音声合成で鳴らす（js/core/sfx.js）
// 音1つ＝部品の配列。部品：{ wave:'sine'|'triangle'|'square'|'sawtooth'|'noise', f:始めの高さHz, to:終わりの高さ, dur:秒, vol:0〜1, at:開始の遅れ秒, lp:ノイズの低域通過Hz }
const SFX = {
  volumeScale: 0.004,  // 設定の音量（0〜100）× この値
  sounds: {
    hit:     [{ wave: 'noise', dur: 0.12, vol: 0.9, lp: 1400 }, { wave: 'triangle', f: 140, to: 60, dur: 0.14, vol: 0.8 }],
    hitBack: [{ wave: 'noise', dur: 0.16, vol: 1.0, lp: 2200 }, { wave: 'triangle', f: 180, to: 50, dur: 0.18, vol: 1.0 }],
    miss:    [{ wave: 'noise', dur: 0.18, vol: 0.35, lp: 3500 }],
    shoot:   [{ wave: 'noise', dur: 0.08, vol: 0.4, lp: 5000 }, { wave: 'sine', f: 900, to: 500, dur: 0.12, vol: 0.25 }],
    cast:    [{ wave: 'sine', f: 520, to: 780, dur: 0.35, vol: 0.35 }, { wave: 'sine', f: 784, to: 1170, dur: 0.35, vol: 0.2, at: 0.06 }],
    heal:    [{ wave: 'sine', f: 660, dur: 0.12, vol: 0.4 }, { wave: 'sine', f: 880, dur: 0.12, vol: 0.4, at: 0.08 }, { wave: 'sine', f: 1100, dur: 0.2, vol: 0.35, at: 0.16 }],
    buff:    [{ wave: 'triangle', f: 440, to: 660, dur: 0.22, vol: 0.4 }],
    debuff:  [{ wave: 'triangle', f: 440, to: 300, dur: 0.25, vol: 0.4 }],
    ko:      [{ wave: 'triangle', f: 260, to: 55, dur: 0.55, vol: 0.8 }, { wave: 'noise', dur: 0.3, vol: 0.3, lp: 600, at: 0.1 }],
    levelUp: [523, 659, 784, 1046].map((f, i) => ({ wave: 'square', f, dur: 0.14, vol: 0.18, at: i * 0.09 })),
    lift:    [{ wave: 'sawtooth', f: 55, to: 70, dur: 0.7, vol: 0.25 }, { wave: 'noise', dur: 0.7, vol: 0.2, lp: 300 }],
    crack:   [{ wave: 'noise', dur: 0.08, vol: 0.6, lp: 2500 }, { wave: 'noise', dur: 0.06, vol: 0.4, lp: 2500, at: 0.1 }],
    collapse:[{ wave: 'noise', dur: 0.8, vol: 0.9, lp: 500 }, { wave: 'triangle', f: 90, to: 40, dur: 0.6, vol: 0.6 }],
    fall:    [{ wave: 'sine', f: 600, to: 120, dur: 0.35, vol: 0.4 }, { wave: 'noise', dur: 0.15, vol: 0.7, lp: 800, at: 0.35 }],
    click:   [{ wave: 'square', f: 1200, dur: 0.03, vol: 0.3 }, { wave: 'square', f: 800, dur: 0.03, vol: 0.3, at: 0.05 }],
    retreat: [{ wave: 'sine', f: 440, to: 330, dur: 0.3, vol: 0.3 }, { wave: 'sine', f: 330, to: 220, dur: 0.4, vol: 0.3, at: 0.25 }],
    spawn:   [{ wave: 'sine', f: 300, to: 900, dur: 0.4, vol: 0.3 }, { wave: 'noise', dur: 0.3, vol: 0.2, lp: 4000, at: 0.1 }],
  },
  // 仕掛けの Bus 'gimmick' の kind → 音
  gimmick: { lift: 'lift', crack: 'crack', collapse: 'collapse', fall: 'fall', switch: 'click', torch: 'click', hurt: 'hit' },
};
