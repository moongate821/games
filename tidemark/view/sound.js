// 音（作成中・2026-12-22）。効果音と場面ごとの曲。
// ・効果音：音の素材は使わず、ブラウザの中で短い音を合成して鳴らす（四重迷宮 view\sfx.js の作りを写して、水の音を足した）。
// ・曲：Gemini で作った曲（mp3）が届くまでの【仮】として、ここで書いた短い旋律をくり返し鳴らす。
//   曲ファイルを assets\bgm\ に置いて data\music.js の TG.MUSIC_FILES に書けば、そちらが優先して鳴る（曲IDは planning\04_music.csv）。
// ・N キーかメニューの「音」で消音（覚えておく。M はメニューに使っている）。最初のキー・クリックまでは鳴らさない（ブラウザの決まり）。テスト（TG_NO_SOUND）では鳴らさない。
(function () {
  const TG = window.TG = window.TG || {};
  const KEY = 'tidemark_mute';
  const FILE_VOL = 0.4; // 曲ファイルの音量（効果音とのつり合いは作者が聴いて決める）
  let ac = null, sfxGain = null, bgmGain = null, unlocked = false;
  let muted = (function () { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } })();

  function ctx() {
    if (window.TG_NO_SOUND || !unlocked) return null;
    if (!ac) {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        sfxGain = ac.createGain(); sfxGain.gain.value = muted ? 0 : 0.2; sfxGain.connect(ac.destination);
        bgmGain = ac.createGain(); bgmGain.gain.value = 0; bgmGain.connect(ac.destination);
      } catch (e) { return null; }
    }
    if (ac.state === 'suspended' && !document.hidden) ac.resume();
    return ac;
  }
  const unlock = () => { if (unlocked) return; unlocked = true; ctx(); };
  window.addEventListener('keydown', unlock); window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyN' && !e.repeat) TG.sound.toggle(); });
  document.addEventListener('visibilitychange', () => { // 裏に回ったら止める（タイマーが間引かれて曲が崩れるため）
    if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume();
    if (M.el) { if (document.hidden) M.el.pause(); else if (!muted && unlocked) M.el.play().catch(() => { }); }
  });

  // ---------- 音の部品 ----------
  // 1音：波形・高さ（Hz）・長さ（秒）・始まり（ac の時刻）・音量・高さの変化・つなぐ先
  function tone(a, type, f, dur, t, vol, f2, out) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out || sfxGain); o.start(t); o.stop(t + dur + 0.03);
  }
  // 雑音（水しぶき・打撃）。lp：こもらせる高さ、hp：シャッという高い音だけ残す時
  function noise(a, dur, t, vol, lp, out, hp) {
    const n = Math.max(1, Math.floor(a.sampleRate * dur)), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = buf; f.type = hp ? 'highpass' : 'lowpass'; f.frequency.value = hp || lp || 1800; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(out || sfxGain); s.start(t);
  }
  // 水の泡（高さが上がる短い音を散らす）
  function bubbles(a, t, n, base) { for (let i = 0; i < n; i++) tone(a, 'sine', base + Math.random() * base, 0.06, t + i * 0.045 + Math.random() * 0.02, 0.08, base * 2.4); }

  // ---------- 効果音 ----------
  const SND = {
    cursor: (a, t) => tone(a, 'square', 880, 0.03, t, 0.05),
    ok: (a, t) => { tone(a, 'square', 660, 0.05, t, 0.07); tone(a, 'square', 990, 0.07, t + 0.04, 0.06); },
    cancel: (a, t) => tone(a, 'square', 440, 0.07, t, 0.06, 330),
    blip: (a, t) => tone(a, 'triangle', 740, 0.04, t, 0.06),
    no: (a, t) => { tone(a, 'square', 220, 0.08, t, 0.08); tone(a, 'square', 196, 0.12, t + 0.09, 0.08); },
    door: (a, t) => { noise(a, 0.12, t, 0.35, 700); tone(a, 'triangle', 196, 0.15, t + 0.05, 0.1, 147); },
    step: (a, t) => noise(a, 0.03, t, 0.12, 900),
    // 響針盤：上げる＝水が満ちる（低い所から上る音＋泡）、下げる＝引いていく
    tideUp: (a, t) => { tone(a, 'sine', 523, 0.5, t, 0.12); tone(a, 'sine', 784, 0.5, t + 0.06, 0.08); noise(a, 0.7, t + 0.05, 0.25, 600); bubbles(a, t + 0.1, 7, 300); tone(a, 'triangle', 220, 0.6, t, 0.1, 440); },
    tideDown: (a, t) => { tone(a, 'sine', 784, 0.5, t, 0.1); tone(a, 'sine', 523, 0.5, t + 0.06, 0.08); noise(a, 0.7, t + 0.05, 0.22, 500); tone(a, 'triangle', 440, 0.6, t, 0.1, 196); },
    splash: (a, t) => { noise(a, 0.35, t, 0.45, 2400); bubbles(a, t + 0.08, 5, 400); },
    item: (a, t) => { [784, 988, 1175, 1568].forEach((f, i) => tone(a, 'square', f, 0.12, t + i * 0.07, 0.06)); },
    zanzo: (a, t) => { [1047, 1319, 1568, 2093].forEach((f, i) => tone(a, 'sine', f, 1.2, t + i * 0.12, 0.05)); noise(a, 1.0, t, 0.08, 0, null, 5000); },
    card: (a, t) => { [523, 659, 784, 1047].forEach((f, i) => tone(a, 'triangle', f, 0.9, t + i * 0.1, 0.09)); },
    encounter: (a, t) => { noise(a, 0.3, t, 0.4, 3000); [330, 440, 554, 659].forEach((f, i) => tone(a, 'square', f, 0.08, t + i * 0.05, 0.08)); },
    // 戦い
    swing: (a, t) => noise(a, 0.08, t, 0.3, 0, null, 2500),
    hit: (a, t) => { noise(a, 0.08, t, 0.7, 1400); tone(a, 'square', 180, 0.06, t, 0.15, 90); },
    big: (a, t) => { noise(a, 0.16, t, 0.9, 2000); tone(a, 'square', 260, 0.12, t, 0.18, 70); tone(a, 'triangle', 900, 0.12, t + 0.02, 0.1); },
    clank: (a, t) => { tone(a, 'triangle', 1320, 0.25, t, 0.2); tone(a, 'triangle', 1980, 0.18, t, 0.1); noise(a, 0.03, t, 0.4, 5000); }, // 盾や水に止められた「キン」
    hurt: (a, t) => { noise(a, 0.12, t, 0.9, 900); tone(a, 'sawtooth', 140, 0.14, t, 0.18, 70); },
    heal: (a, t) => { tone(a, 'sine', 660, 0.18, t, 0.16); tone(a, 'sine', 990, 0.22, t + 0.07, 0.12); tone(a, 'sine', 1320, 0.25, t + 0.14, 0.08); },
    warn: (a, t) => { tone(a, 'square', 330, 0.1, t, 0.08); tone(a, 'square', 330, 0.1, t + 0.15, 0.08); },
    bell: (a, t) => { [220, 330, 554].forEach((f, i) => tone(a, 'sine', f, 1.2, t + i * 0.01, 0.14 - i * 0.03)); }, // 全体技の予兆
    thunder: (a, t) => { noise(a, 0.5, t, 0.8, 4000); tone(a, 'sawtooth', 90, 0.4, t, 0.15, 45); },
    crash: (a, t) => { noise(a, 0.5, t, 0.9, 1200); tone(a, 'sawtooth', 110, 0.4, t, 0.16, 50); bubbles(a, t + 0.2, 6, 250); }, // 打ち上がる・転ぶ
    dive: (a, t) => { noise(a, 0.4, t, 0.4, 800); tone(a, 'sine', 300, 0.4, t, 0.1, 120); },
    combo: (a, t) => { noise(a, 0.3, t, 0.4, 0, null, 3000); [392, 523, 659, 784, 1047].forEach((f, i) => tone(a, 'sawtooth', f, 0.14, t + i * 0.04, 0.06)); },
    down: (a, t) => { tone(a, 'triangle', 330, 0.3, t, 0.12, 110); },
    win: (a, t) => { [392, 494, 587, 784, 587, 784].forEach((f, i) => tone(a, 'square', f, i === 5 ? 0.6 : 0.14, t + i * 0.11, 0.08)); },
    lose: (a, t) => { [294, 262, 220, 147].forEach((f, i) => tone(a, 'triangle', f, 0.6, t + i * 0.18, 0.12)); },
  };
  const last = {};

  // ---------- 曲（【仮】ここで書いた旋律） ----------
  // 旋律は8分音符ごとの音名。「-」は前の音をのばす、「.」は休み。和音は1小節に1つ。
  // 作者が聴いて決めた物ではない（AIは聴けない＝未聴）。Gemini の曲が届いたら差し替える前提。
  const SONGS = {
    bgm_title: { bpm: 112, lead: 'square', drums: 'pop', chords: 'C G Am F C G F C',
      mel: 'E5 G5 C6 - B5 G5 E5 G5 | D5 G5 B5 - A5 G5 D5 - | C5 E5 A5 - G5 E5 C5 E5 | F5 A5 C6 - B5 A5 G5 - | E5 G5 C6 - D6 C6 B5 G5 | B5 - A5 G5 D5 - G5 - | A5 - G5 F5 E5 - F5 - | E5 - D5 - C5 - . .' },
    bgm_ashihara: { bpm: 126, lead: 'square', drums: 'festival', chords: 'F Bb C F Dm Bb C F',
      mel: 'C5 D5 F5 - D5 C5 A4 C5 | D5 F5 G5 - F5 D5 Bb4 - | E5 G5 C6 - A5 G5 E5 G5 | F5 - A5 G5 F5 - . . | A5 - G5 F5 D5 - F5 - | D5 F5 G5 A5 Bb5 - G5 - | C6 - A5 G5 E5 G5 C5 - | F5 - - - . . F5 G5' },
    bgm_battle: { bpm: 152, lead: 'sawtooth', drums: 'rock', chords: 'D A Bm G D A G A',
      mel: 'A5 F#5 D5 F#5 A5 - B5 A5 | E5 A5 C#6 - B5 A5 E5 - | F#5 B5 D6 - C#6 B5 F#5 - | G5 B5 D6 - E6 D6 B5 A5 | A5 F#5 D5 F#5 A5 - D6 - | C#6 - B5 A5 E5 - C#6 - | B5 - A5 G5 D5 G5 B5 - | A5 - E5 - C#5 - E5 - ' },
    bgm_boss: { bpm: 162, lead: 'sawtooth', drums: 'rock', chords: 'Em C D B Em C Am B',
      mel: 'E5 - G5 B5 E6 - D6 B5 | C6 - B5 G5 E5 - G5 - | D5 F#5 A5 D6 - C6 A5 F#5 | D#5 F#5 B5 - A5 F#5 D#5 - | E5 G5 B5 E6 G6 - F#6 E6 | C6 - E6 - G6 - E6 C6 | A5 C6 E6 - D6 C6 A5 - | B5 - D#6 - F#6 - B5 - ' },
    bgm_rest: { bpm: 84, lead: 'triangle', drums: 'none', chords: 'G Em C D G Em C D',
      mel: 'B4 - D5 - G5 - F#5 E5 | E5 - G5 - B5 - A5 G5 | C5 - E5 - G5 - E5 C5 | D5 - F#5 - A5 - . . | B4 - D5 - G5 - B5 - | A5 - G5 - E5 - G5 - | E5 - D5 - C5 - E5 - | D5 - - - . . . .' },
    bgm_sneak: { bpm: 100, lead: 'triangle', drums: 'tick', chords: 'Am Am F E Am Am Dm E',
      mel: 'A4 . C5 . E5 . . D5 | C5 . B4 . A4 . . . | A4 . C5 . F5 . E5 D5 | E5 - - - G#4 - B4 - | A4 . C5 . E5 . A5 . | G5 . E5 . C5 . . . | D5 . F5 . A5 . G5 F5 | E5 - - - . . . . ' },
    // 2章 錺区画：錆びた工房と色ガラス、青く光る藻。からくりの刻むような三拍子寄りの明るい曲【仮】
    bgm_kazari: { bpm: 118, lead: 'square', drums: 'tick', chords: 'Dm Bb C F Dm Bb Gm A',
      mel: 'D5 F5 A5 - G5 F5 E5 F5 | D5 - F5 - Bb5 - A5 G5 | E5 G5 C6 - Bb5 A5 G5 - | F5 A5 C6 - A5 - F5 - | D5 F5 A5 D6 - C6 A5 F5 | Bb5 - A5 G5 F5 - D5 - | G5 - Bb5 - D6 - C6 Bb5 | A5 - C#6 - E6 - A5 - ' },
    // 3章 穀倉区画：腐れの靄と珊瑚のサイロ。のんびりした田の歌に、少し不気味な半音【仮】
    bgm_kokuso: { bpm: 104, lead: 'triangle', drums: 'tick', chords: 'Am F G Em Am F E E',
      mel: 'A4 . C5 . E5 - D5 C5 | A4 - - - F4 . A4 . | G4 . B4 . D5 - C5 B4 | E5 - - - . . . . | A4 . C5 . E5 . A5 . | F5 - E5 D5 C5 - A4 - | E5 . D5 . C5 . B4 . | G#4 - - - B4 - E5 - ' },
    // 4章 織区画：紅と藍の布の迷路。機織りの杼が行き来するような、跳ねる三連寄りの明るい曲【仮】
    // 5章 碑区画【仮】：静かな石の図書館。ゆっくりの三連の分散和音（Gemini の本番の曲が来るまで）
    // 6章 炉区画【仮】：重い機関のリズムと、熱にうなされるような短調（Gemini の本番の曲が来るまで）
    bgm_ro: { bpm: 120, lead: 'sawtooth', drums: 'rock', chords: 'Am F G E Am F Dm E',
      mel: 'A4 - C5 E5 - D5 C5 B4 | A4 - - E5 - - A5 - | F5 - E5 D5 C5 - A4 - | G#4 - B4 - E5 - - - | A4 C5 E5 A5 - G5 E5 C5 | F5 - A5 - C6 - B5 A5 | D5 - F5 - A5 - G5 F5 | E5 - G#5 - B5 - E5 - ' },
    // 7章 汐垣・上層【仮】：明るい長調の行進。上層の乾いた風（Gemini の本番の曲が来るまで）
    bgm_shio: { bpm: 126, lead: 'square', drums: 'rock', chords: 'C G Am F C G F G',
      mel: 'E5 - G5 C6 - B5 G5 E5 | D5 - G5 - B5 - D6 - | C6 - A5 E5 C5 - E5 - | F5 - A5 - C6 - - - | E5 G5 C6 E6 - D6 C6 G5 | B5 - D6 - G6 - F6 E6 | A5 - C6 - F6 - E6 D6 | D6 - B5 - G5 - - - ' },
    // 8章 礎区画【仮】：光の届かない最深部。ゆっくりの短調、水滴のような高い音
    bgm_ishi: { bpm: 76, lead: 'triangle', drums: 'tick', chords: 'Am Em F C Am Em Dm E',
      mel: 'A4 - - E5 - - C5 - | B4 - - G4 - - E4 - | F4 - A4 - C5 - F5 - | E5 - - - G5 - - - | A5 - E5 - C5 - A4 - | B4 - G4 - E4 - - - | D5 - F5 - A5 - D6 - | B5 - G#5 - E5 - - - ' },
    // 終章 外輪壁【仮】：大水門へ上る、高まっていく行進
    bgm_gaiwa: { bpm: 108, lead: 'sawtooth', drums: 'rock', chords: 'Dm Bb C A Dm Bb Gm A',
      mel: 'D5 - F5 A5 - G5 F5 E5 | D5 - - F5 - Bb5 - - | C6 - Bb5 A5 G5 - E5 - | C#5 - E5 - A5 - - - | D5 F5 A5 D6 - C6 A5 F5 | Bb5 - D6 - F6 - E6 D6 | G5 - Bb5 - D6 - C6 Bb5 | A5 - C#6 - E6 - A5 - ' },
    // 塩熱の心臓【仮】：最後の戦い。速い短調、最後に長調へ抜ける
    bgm_last: { bpm: 150, lead: 'sawtooth', drums: 'rock', chords: 'Em C D B Em C Am B',
      mel: 'E5 G5 B5 E6 - D6 B5 G5 | C6 - E6 - G6 - F#6 E6 | D6 - F#6 - A6 - G6 F#6 | D#6 - F#6 - B6 - - - | E6 - B5 - G5 - E5 - | C6 - G5 - E5 - C5 - | A5 - C6 - E6 - D6 C6 | B5 - D#6 - F#6 - B5 - ' },
    bgm_hi: { bpm: 92, lead: 'triangle', drums: 'tick', chords: 'Dm Bb F C Dm Gm A A',
      mel: 'D5 - F5 A5 - G5 F5 E5 | D5 - - - F5 - A5 - | C6 - Bb5 A5 G5 - F5 - | E5 - G5 - C6 - - - | D5 F5 A5 D6 - C6 A5 F5 | G5 - Bb5 - D6 - C6 Bb5 | A5 - C#6 - E6 - - - | A5 - G5 - E5 - C#5 - ' },
    bgm_ori: { bpm: 112, lead: 'square', drums: 'tick', chords: 'Em C D Bm Em C Am B',
      mel: 'E5 G5 B5 - A5 G5 F#5 G5 | E5 - G5 - C6 - B5 A5 | F#5 A5 D6 - C6 B5 A5 - | B5 - F#5 - D5 - B4 - | E5 G5 B5 E6 - D6 B5 G5 | C6 - B5 A5 G5 - E5 - | A5 - C6 - E6 - D6 C6 | B5 - D#6 - F#6 - B5 - ' },
  };
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function midi(s) { const r = /^([A-G])(#|b)?(\d)$/.exec(s); return r ? NOTE[r[1]] + (r[2] === '#' ? 1 : r[2] === 'b' ? -1 : 0) + (+r[3] + 1) * 12 : null; }
  function chord(s) { // 'F#m' → [根音, 3度, 5度]（4の高さ）
    const r = /^([A-G])(#|b)?(m)?/.exec(s); const root = NOTE[r[1]] + (r[2] === '#' ? 1 : r[2] === 'b' ? -1 : 0) + 60;
    return [root, root + (r[3] ? 3 : 4), root + 7];
  }
  function compile(song) { // 旋律を [{m, len}] の並び（8分ごと）に直す
    const toks = song.mel.replace(/\|/g, ' ').trim().split(/\s+/), out = [];
    let held = null; // のばしている音
    for (const k of toks) {
      if (k === '-') { if (held) held.len++; out.push(null); continue; }
      held = k === '.' ? null : { m: midi(k), len: 1 }; out.push(held);
    }
    return { notes: out, chords: song.chords.split(/\s+/).map(chord) };
  }
  const DRUM = { // 8分×8＝1小節の並び。k 太鼓、s 小太鼓、h 刻み
    pop: ['k', 'h', 's', 'h', 'k', 'k', 's', 'h'], festival: ['k', 'h', 'h', 's', 'k', 'h', 's', 'h'],
    rock: ['k', 'h', 's', 'h', 'k', 'k', 's', 'h'], tick: ['h', '', 'h', '', 'h', '', 'h', 'h'], none: [],
  };
  const M = { cur: null, el: null, timer: null, step: 0, next: 0, song: null, data: null };
  function playStep(a, sd, i, t, step) {
    const n = sd.data.notes.length, k = i % n, bar = Math.floor(k / 8), ch = sd.data.chords[bar % sd.data.chords.length];
    const nt = sd.data.notes[k];
    if (nt && nt.m != null) tone(a, sd.song.lead, hz(nt.m), step * nt.len * 0.95, t, sd.song.lead === 'sawtooth' ? 0.05 : 0.08, 0, bgmGain);
    if (k % 8 === 0) for (const m of ch) tone(a, 'triangle', hz(m), step * 7.6, t, 0.025, 0, bgmGain); // 和音（ふわっと）
    if (k % 2 === 0) tone(a, 'triangle', hz(ch[0] - 24 + ((k % 8) === 4 ? 7 : 0)), step * 1.8, t, 0.12, 0, bgmGain); // ベース：根音と5度
    const d = (DRUM[sd.song.drums] || [])[k % 8];
    if (d === 'k') tone(a, 'sine', 120, 0.14, t, 0.25, 45, bgmGain);
    if (d === 's') noise(a, 0.12, t, 0.18, 0, bgmGain, 1500);
    if (d === 'h' || d === 'k' || d === 's') noise(a, 0.03, t, 0.05, 0, bgmGain, 7000);
  }
  function startSynth(id) {
    const a = ctx(); if (!a || !SONGS[id]) return;
    const sd = { song: SONGS[id], data: compile(SONGS[id]) }; M.song = sd; M.step = 0; M.next = a.currentTime + 0.12;
    clearInterval(M.timer);
    M.timer = setInterval(() => {
      if (!ac || ac.state !== 'running' || M.song !== sd) return;
      const step = 60 / sd.song.bpm / 2;
      if (M.next < ac.currentTime - 0.5) M.next = ac.currentTime + 0.05; // 止まっていた後は今から
      while (M.next < ac.currentTime + 0.25) { playStep(ac, sd, M.step, M.next, step); M.step++; M.next += step; }
    }, 40);
  }
  function stopAll() {
    clearInterval(M.timer); M.timer = null; M.song = null;
    if (M.el) { const el = M.el; M.el = null; let v = el.volume; const f = setInterval(() => { v -= 0.05; if (v <= 0) { el.pause(); clearInterval(f); } else el.volume = v; }, 30); }
  }
  function fadeIn() {
    if (!ac) return; const g = bgmGain.gain, t = ac.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(0, t); g.linearRampToValueAtTime(muted ? 0 : 0.5, t + 0.6);
  }

  TG.sound = {
    get muted() { return muted; },
    get state() { return ac ? ac.state : (unlocked ? 'none' : 'locked'); }, // 確かめ用
    toggle() {
      muted = !muted; try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) { }
      if (ac) { sfxGain.gain.value = muted ? 0 : 0.2; bgmGain.gain.value = muted ? 0 : 0.5; }
      if (M.el) { if (muted) M.el.pause(); else M.el.play().catch(() => { }); }
      if (TG.sound.onToggle) TG.sound.onToggle(muted);
    },
  };
  TG.sfx = {
    // delay は演出の遅れ（ミリ秒）。同じ音は 40ms 以内に重ねない
    play(name, delay) {
      const a = ctx(); if (!a || muted || !SND[name]) return;
      const now = performance.now() + (delay || 0); if (last[name] && Math.abs(now - last[name]) < 40) return; last[name] = now;
      SND[name](a, a.currentTime + (delay || 0) / 1000);
    },
    names: () => Object.keys(SND),
  };
  TG.bgm = {
    songs: () => Object.keys(SONGS),
    // 確かめ用：曲ごとの [小節ごとの8分の数]・和音の数・読めなかった音名
    check: () => Object.fromEntries(Object.entries(SONGS).map(([id, s]) => [id, {
      bars: s.mel.split('|').map(b => b.trim().split(/\s+/).length), chords: s.chords.split(/\s+/).length,
      bad: s.mel.replace(/\|/g, ' ').trim().split(/\s+/).filter(k => k !== '-' && k !== '.' && midi(k) == null) }])),
    get cur() { return M.cur; },
    get file() { return M.el ? { src: M.el.src.split('/').pop(), paused: M.el.paused, t: Math.round(M.el.currentTime * 10) / 10, vol: M.el.volume } : null; }, // 確かめ用
    // 毎フレーム呼ぶ：want＝曲ID（null で無音）。最初の操作の後に鳴り始める
    update(want) {
      if (window.TG_NO_SOUND) return;
      if (!unlocked) return;
      if (want === M.cur) return;
      stopAll(); M.cur = want;
      if (!want) return;
      const file = TG.MUSIC_FILES && TG.MUSIC_FILES[want];
      if (file) { // Gemini の曲（届いた物）
        const el = new Audio(file); el.loop = true; el.volume = 0; M.el = el; // 0.6秒かけて音量 FILE_VOL まで上げる
        if (!muted && !document.hidden) el.play().catch(() => { });
        let v = 0; const f = setInterval(() => { if (M.el !== el) { clearInterval(f); return; } v = Math.min(FILE_VOL, v + FILE_VOL / 20); el.volume = v; if (v >= FILE_VOL) clearInterval(f); }, 30);
        if (ac) bgmGain.gain.value = 0;
        return;
      }
      startSynth(want); fadeIn();
    },
  };
})();
