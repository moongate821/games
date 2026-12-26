// 戦闘画面（決まりは core\battle.js。ここは見せ方と命令の選び方だけ）。
// 光の演出の画像：src\img\fx\（灰の灯火 ゲーム\img\fx_hit・light・heal・guard・rain を写した。元は変えていない 2026-12-22）。
// 運河の主の絵：art_requests\out\boss_canal.png（第3便。依頼書 request_04_boss_canal.md）が届けばそれを使い、無ければコードで描いた【仮】。
// 基準の点は各コマの (160,150)＝腹の下の中央。仲間は歩く絵の左向きを2倍で描く。
(function () {
  const TG = window.TG = window.TG || {};
  const Bt = TG.battle, UI = TG.ui;
  const VW = 640, VH = 360;
  const BV = TG.bview = { B: null };
  const FX = { hit: ['fx_hit.png', 4], light: ['fx_light.png', 6], heal: ['fx_heal.png', 6], guard: ['fx_guard.png', 4], rain: ['fx_rain.png', 6] };
  const fxImg = {};
  BV.load = function () {
    return Promise.all(Object.entries(FX).map(([k, [f, n]]) => new Promise(res => {
      const im = new Image(); im.onload = () => { fxImg[k] = { im, n, fw: im.width / n, fh: im.height }; res(); }; im.onerror = () => res(); im.src = 'img/fx/' + f;
    })));
  };

  let S = null, onEnd = null, g = null;
  const st = { busy: 0, fx: [], texts: [], banner: null, shake: 0, flash: 0, cutin: null, waterY: 200, t: 0, hitFlash: {}, lunge: {}, ending: 0, asking: null };
  const WATER_Y = [262, 204, 168]; // 水面の高さ（干潮・平潮・満潮）。運河の戦場
  const FLOOD_Y = [304, 288, 254];  // 詰所の前の石畳にたまる水の高さ（干潮は水なし）
  const EN = () => TG.ENEMIES[BV.B.enemyId];
  const KOKUSO_Y = [304, 294, 280]; // 穀倉：満潮でも浮いたサイロの蓋（足元）が見える高さ
  const levels = () => (EN().stage === 'canal' || !EN().stage ? WATER_Y : EN().stage === 'kokuso' ? KOKUSO_Y : FLOOD_Y); // 詰所の前・錺の機械室は床に水がたまる

  // opt.mode：'ambush'＝忍びこんで不意を突いた（仲間が満タン）、'front'＝正面から挑んだ（相手が先に構える）
  BV.start = function (state, enemyId, done, opt) {
    S = state; onEnd = done; opt = opt || {};
    const E = TG.ENEMIES[enemyId];
    BV.B = Bt.create(S, enemyId, { members: S.members, tide: opt.tide ?? (opt.mode === 'front' ? E.frontTide : undefined) ?? E.startTide ?? S.tide, ambush: opt.mode === 'ambush', front: opt.mode === 'front' });
    const head = opt.mode === 'ambush' ? '不意を突いた！ ' : opt.mode === 'front' ? E.name + 'が 先に構えた！ ' : '';
    Object.assign(st, { mirror: 0, busy: 1.4, fx: [], texts: [], banner: { text: head || E.name + 'が 現れた！', t: 1.4 }, shake: 0.4, flash: 0, cutin: null, cfx: null, holdUntil: 0, waterY: levels()[BV.B.tide], ending: 0, asking: null, hitFlash: {}, lunge: {} });
    addFx('rain', posOf(BV.B.enemies[0]).x, levels()[BV.B.tide] + 10, 1.0, 1.2);
  };

  // ---------- 位置 ----------
  function posOf(c) {
    if (c.side === 'enemy') {
      const B = BV.B, out = Bt.stranded(B, c);
      if (EN().stage !== 'canal') return { x: 190, y: 268 };
      return { x: 190, y: out ? 268 : st.waterY + 52 }; // 水の中は背中と目だけ出る
    }
    const i = BV.B.allies.indexOf(c), n = BV.B.allies.length;
    return { x: (n >= 4 ? 424 + i * 58 : n >= 3 ? 456 + i * 62 : 470 + i * 70) - (st.lunge[c.id] > 0 ? 24 : 0), y: 268 + i * (n >= 4 ? 8 : n >= 3 ? 10 : 14) }; // 4人（ゲンバ加入）は詰めて並べる
  }
  function addFx(k, x, y, scale, dur) { if (fxImg[k]) st.fx.push({ k, x, y, scale: scale || 1, t: 0, dur: dur || 0.5 }); }
  // 連携技の大技が当たる時まで、数字や文字を出さない（t を負にして待たせる）
  function addText(text, x, y, color, size) { st.texts.push({ text, x, y, color, size: size || 16, t: -Math.max(0, (st.holdUntil || 0) - st.t) }); }

  // ---------- 出来事を見せる ----------
  const NOTE = { diff2: '（2段の水圧差！）', shock: '（急に冷えて、ひびが入った！）', topple: '（崩れた石板が当たった！）', up: '（水位で強まった）', down: '（水位で弱まった）', water: '（水の中で届かない）', stranded: '（打ち上がって効く！）', wet: '（湿りで効く）', reflect: '（跳ね返した！）', ignite: '（ガスに火がついた！）', endure: '（踏みとどまった！）' };
  const sfx = (n, d) => TG.sfx && TG.sfx.play(n, d);
  function present(ev) {
    const B = BV.B, X = EN().text;
    NOTE.water = X.noteGuard; NOTE.stranded = X.noteBroken;
    for (const e of ev) {
      const c = e.id && Bt.get(B, e.id);
      switch (e.t) {
        case 'act':
          st.banner = { text: (c ? c.name + '：' : '') + e.name, t: 0.9 };
          st.busy = Math.max(st.busy, 0.9);
          if (e.side === 'ally') { st.lunge[e.id] = 0.35; sfx('swing'); } else { st.shake = Math.max(st.shake, e.wide ? 0.35 : 0.2); st.enemyAct = 0.6; sfx(e.wide ? 'bell' : 'warn'); }
          break;
        case 'dmg': {
          const p = posOf(c);
          addText(String(e.n), p.x + (Math.random() * 20 - 10), p.y - (c.side === 'enemy' ? 70 : 90), c.side === 'enemy' ? '#fff3c4' : '#ff9a84', e.n >= 100 ? 26 : 18);
          if (e.notes && e.notes.length) addText(e.notes.map(n => NOTE[n]).join(''), p.x, p.y - (c.side === 'enemy' ? 96 : 112), '#cfe3e8', 11);
          addFx('hit', p.x, p.y - 40, c.side === 'enemy' ? 1.1 : 0.7, 0.4);
          st.hitFlash[e.id] = 0.25;
          if (c.side === 'enemy') st.shake = Math.max(st.shake, 0.15);
          { const ns = e.notes || []; sfx(c.side === 'ally' ? (e.el === 'thunder' ? 'thunder' : 'hurt') : ns.includes('water') ? 'clank' : (ns.includes('stranded') || e.n >= 150) ? 'big' : 'hit', 120); }
          break;
        }
        // ---- 隠し要素 ----
        case 'pet': { const P = TG.PET, lv = e.lv; st.petAct = 0.6; st.banner = { text: 'キリキリ：' + { peck: 'つつく', bufo: 'ブフォッ！', chirp: 'さえずり' }[e.what], t: 0.8 }; st.busy = Math.max(st.busy, 0.8); sfx(e.what === 'bufo' ? 'no' : e.what === 'chirp' ? 'bell' : 'blip'); break; }
        case 'delay': addText('敵が気をそがれた（ゲージ−' + e.n + '）', 190, 150, '#ffe9a8', 13); break;
        case 'counter': addText('紅鉄の機具が 熱を返す！', 470, 140, '#ffb060', 14); sfx('clank'); break;
        case 'tuneHit': addText('測鉛が 水を打つ！', 330, 150, '#9ac8f0', 13); sfx('splash'); break;
        case 'revive': { const p = posOf(c); addText(c.name + 'が 起き上がった！', p.x, p.y - 110, '#c8f0ff', 14); addFx('heal', p.x, p.y - 30, 0.8, 0.8); sfx('heal'); break; }
        case 'haste': { const p = posOf(c); addText('潮見の飴：すぐ動ける！', p.x, p.y - 110, '#ffd27a', 13); sfx('item'); break; }
        case 'selfCost': { const p = posOf(c); addText('-' + e.n, p.x, p.y - 90, '#ff9a84', 14); break; }
        case 'phase': st.banner = { text: ['', '試練2：弱い水位が巡る（満潮→干潮→平潮）', '試練3：水位を押し上げる。干潮でだけ届く'][e.phase], t: 2.0 }; st.busy = Math.max(st.busy, 1.6); st.flash = Math.max(st.flash, 0.4); sfx('zanzo'); break;
        case 'heal': { sfx('heal'); const p = posOf(c); addText('+' + e.n, p.x, p.y - 90, '#9be59b', 18); addFx('heal', p.x, p.y - 30, 0.6, 0.7); break; }
        case 'cure': { const p = posOf(c); addText('湿りが取れた', p.x, p.y - 100, '#9be59b', 12); break; }
        case 'wet': { const p = posOf(c); addText('湿り' + e.n, p.x, p.y - 104, '#8fc3ff', 11); break; }
        case 'tide':
          addFx('rain', 190, levels()[e.to] + 10, 1.2, 0.9); sfx(e.to > e.from ? 'tideUp' : 'tideDown');
          st.banner = { text: '水位 ' + TG.TIDE_NAMES[e.from] + ' → ' + TG.TIDE_NAMES[e.to], t: 1.0 };
          st.busy = Math.max(st.busy, 1.0);
          break;
        case 'stranded': sfx('crash', 200); if (X.brokenMsg) addText(X.brokenMsg, 190, 150, '#ffe9a8', 14); break;
        case 'buff': sfx('clank'); addText('ぜんまい×' + e.mul.toFixed(1) + '　攻撃が強まった', 190, 132, '#ffb27a', 13); break;
        case 'surge': st.shake = Math.max(st.shake, 0.25); addText('大水車の流れが 打ちつける！', 320, 186, '#8fc3ff', 13); break;
        case 'unwind': addText('ぜんまいが ほどけた', 190, 170, '#9be59b', 13); break;
        // 3章：圧力壁・腐れのガス・火がつく・灰とインクの誓い・破堤・墨の雷雲
        case 'wallUp': { const p = posOf(c); addText('圧力壁！ 次の攻撃を受け止める', p.x - 40, p.y - 120, '#ffd27a', 12); sfx('clank'); break; }
        case 'cover': { const p = posOf(c); addText('ゲンバが かばった！', p.x - 30, p.y - 130, '#ffd27a', 14); st.wallFx = 0.6; sfx('clank'); break; }
        case 'gas': addText('腐れのガスが 仲間を むしばむ……', 320, 186, '#e0d070', 13); break;
        case 'regen': { const p = posOf(c); addText('胞子が育つ +' + e.n, p.x, p.y - 150, '#c8e0a0', 13); break; }
        case 'ignite': st.flash = 0.6; st.shake = Math.max(st.shake, 0.5); st.fire = 1.2; addText('ガスに火がついた！ 殻ごと燃える！', 320, 150, '#ffb060', 16); sfx('big'); break;
        case 'endure': { const p = posOf(c); addText('灰の文字が守った！', p.x, p.y - 124, '#e8e0ff', 12); break; }
        case 'barrier': addText('灰とインクの文字が 味方を包む', 470, 150, '#e8e0ff', 13); break;
        case 'strip': addText('強まりが はがれた', 190, 170, '#9be59b', 13); break;
        case 'armor': addText('守りが崩れた！（戦いの終わりまで半分）', 190, 132, '#ffb27a', 13); break;
        case 'wetFoe': addText('墨の雨で 湿った', 190, 150, '#8fc3ff', 13); break;
        case 'decoy': sfx('zanzo'); addText('水面が鏡になった！ 鏡の影が ' + e.n + '体', 190, 140, '#cfe3ff', 14); break;
        case 'decoyHit': { const p = posOf(c); addText(e.left ? '鏡の影だった！（残り' + e.left + '）' : '鏡の影だった！ 影は もういない', p.x, p.y - 150, '#cfe3ff', 13); st.flash = Math.max(st.flash, 0.2); sfx('clank'); break; }
        case 'decoyGone': addText('鏡の影が 割れた！', 190, 160, '#cfe3ff', 14); break;
        case 'mirror': addText('水面が鏡になった（次の行動を跳ね返す）', 320, 150, '#cfe3ff', 13); st.mirror = 1; break;
        case 'reflect': sfx('zanzo'); st.mirror = 0; st.flash = 0.35; addText('水鏡が ' + (e.n ? '跳ね返した！' : '受け流した！'), 320, 140, '#cfe3ff', 15); break;
        case 'dive': sfx('dive', 200); if (X.guardMsg) addText(X.guardMsg, 190, 140, '#8fc3ff', 14); break;
        // 5章：石板が積み上がる・崩れる
        // 6章：釜に熱がたまる・急に冷えてひびが入る／進水祭り
        case 'heat': addText('釜に熱がたまった（' + e.n + '/' + e.max + '）攻撃が強まる', 190, 140, '#ffb060', 14); sfx('clank'); st.fire = Math.max(st.fire || 0, 0.4 * e.n); break;
        case 'crack': st.shake = Math.max(st.shake, 0.6); st.flash = Math.max(st.flash, 0.4); addText('熱い釜が急に冷えた！ ひびが入る（熱' + e.heat + '）', 190, 126, '#cfe3ff', 16); sfx('crash'); break;
        case 'relock': addText('調律機が錠を' + TG.TIDE_NAMES[e.tide] + 'に合わせ直した', 190, 140, '#8ae0ff', 14); sfx('clank'); break;
        case 'weak': addText('心臓の弱い水位が「' + TG.TIDE_NAMES[e.tide] + '」に巡った', 190, 140, '#ffd27a', 15); sfx('clank'); break;
        case 'push': addText('アザミが水位を押し上げる！', 190, 150, '#9ac8f0', 14); break;
        case 'atkUp': addText('祭り囃子！ 味方全員の攻撃が' + e.mul + '倍', 470, 140, '#ffd27a', 14); break;
        case 'stack': addText('石板が積み上がった（' + e.n + '/' + e.max + '）' + (e.n >= e.max ? '　次は大碑崩し！' : ''), 190, 140, e.n >= e.max ? '#ff9a84' : '#e8e0c8', 14); sfx('clank'); break;
        case 'stackFall': addText('積み上がった石板が 崩れ落ちた', 190, 160, '#e8e0c8', 13); break;
        case 'topple': st.shake = Math.max(st.shake, 0.6); st.flash = Math.max(st.flash, 0.3); addText('積み上がった石板が崩れた！（' + e.stack + '段）', 190, 130, '#ffe9a8', 16); sfx('crash'); break;
        case 'down': if (c.side === 'ally') sfx('down'); if (c.side === 'ally') addText(c.name + 'は倒れた', posOf(c).x, 200, '#ff9a84', 13); break;
        case 'combo': {
          const seen = S.flags.seenCombo && S.flags.seenCombo[e.id];
          const fxDur = CFX[e.id] ? (seen ? 1.1 : 1.6) : 0; // 切り出しの後に、技ごとの大技の演出
          st.cutin = { name: e.name, who: e.who, t: 0, dur: seen ? 1.3 : 2.4, skippable: !!seen, fx: e.id, fxDur }; sfx('combo');
          if (!fxDur) sfx('big', st.cutin.dur * 600);
          (S.flags.seenCombo = S.flags.seenCombo || {})[e.id] = true;
          st.busy = Math.max(st.busy, st.cutin.dur + fxDur + 0.3);
          st.holdUntil = st.t + st.cutin.dur + fxDur * CFX_HIT; // ダメージの数字は大技が当たってから
          if (!fxDur) setTimeout(() => { addFx('light', 190, 300, 1.4, 0.9); st.flash = 0.5; st.shake = 0.6; }, st.cutin.dur * 600);
          break;
        }
        case 'end':
          st.ending = 1.6; st.busy = 1.6;
          st.banner = { text: e.win ? X.win : '全員 倒れてしまった……', t: 1.6 }; sfx(e.win ? 'win' : 'lose', 300);
          break;
      }
    }
  }

  // ---------- 連携技ごとの大技の演出（design 3章の表の「演出と効果」をコードで描いた【仮】。2026-12-22 Claude）----------
  // 切り出しの後に st.cfx として流す。k＝0〜1、HIT（0.55）で当たる。ダメージの数字は当たる時まで出さない（addText の待ち）
  const CFX_HIT = 0.55, EXX = 190, EYY = 205;
  const lerp = (a, b, k) => a + (b - a) * k, clamp01 = (v) => Math.max(0, Math.min(1, v));
  const seg = (k, a, b) => clamp01((k - a) / (b - a));           // k が a〜b の間の進み
  const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }; // 毎フレーム同じ並びの乱数
  function glow(x, y, r, col, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  function ring(x, y, r, col, w) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, Math.max(1, r), 0, Math.PI * 2); g.stroke(); }
  function bolt(x1, y1, x2, y2, seed, col, w) {
    g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1);
    for (let i = 1; i < 8; i++) { const t = i / 8; g.lineTo(lerp(x1, x2, t) + (rnd(seed + i) - 0.5) * 34, lerp(y1, y2, t)); }
    g.lineTo(x2, y2); g.stroke();
  }
  function anchor(x, y, s, rot) { // 錨槌
    g.save(); g.translate(x, y); g.rotate(rot || 0); g.scale(s, s);
    g.strokeStyle = '#2b3340'; g.fillStyle = '#5d6b7c'; g.lineWidth = 6;
    g.fillRect(-5, -60, 10, 80); ring(0, -68, 9, '#5d6b7c', 6); g.fillRect(-26, -46, 52, 8);
    g.beginPath(); g.arc(0, 4, 34, Math.PI * 0.1, Math.PI * 0.9); g.lineWidth = 9; g.strokeStyle = '#5d6b7c'; g.stroke();
    g.fillStyle = '#d8e0e8'; g.fillRect(-3, -58, 3, 70);
    g.restore();
  }
  function wave(x, baseY, w, h, col, foam) { // 右から左へ倒れこむ大波
    g.fillStyle = col; g.beginPath(); g.moveTo(x - w, baseY);
    g.quadraticCurveTo(x - w * 0.4, baseY - h * 0.2, x - w * 0.1, baseY - h); g.quadraticCurveTo(x + w * 0.15, baseY - h * 1.1, x + w * 0.05, baseY - h * 0.7);
    g.quadraticCurveTo(x + w * 0.3, baseY - h * 0.5, x + w * 0.6, baseY); g.closePath(); g.fill();
    g.strokeStyle = foam; g.lineWidth = 4; g.beginPath(); g.moveTo(x - w * 0.35, baseY - h * 0.55); g.quadraticCurveTo(x - w * 0.1, baseY - h * 1.02, x + w * 0.08, baseY - h * 0.75); g.stroke();
  }
  function person(x, y, s, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y - 30 * s, 7 * s, 0, Math.PI * 2); g.fill(); g.fillRect(x - 7 * s, y - 22 * s, 14 * s, 22 * s); g.fillRect(x - 6 * s, y, 4 * s, 10 * s); g.fillRect(x + 2 * s, y, 4 * s, 10 * s); }
  const allyPos = () => BV.B.allies.map(posOf);
  const CFX = {
    rakucho(k) { // 水位を1段下げ、落ちる水ごと錨槌を打ちこむ
      const f = seg(k, 0, 0.5);
      g.fillStyle = `rgba(80,160,215,${0.5 * (1 - seg(k, 0.55, 1))})`; g.fillRect(EXX - 110, 0, 220, f * 300);
      g.strokeStyle = 'rgba(220,240,255,0.6)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { const x = EXX - 100 + i * 25, y = ((k * 900 + i * 53) % 300); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 30); g.stroke(); }
      const ay = k < CFX_HIT ? lerp(-90, EYY + 20, Math.pow(k / CFX_HIT, 2)) : EYY + 20;
      anchor(EXX, ay, 1.4, 0);
      if (k > CFX_HIT) { const p = seg(k, CFX_HIT, 1); ring(EXX, 262, 20 + p * 260, `rgba(220,240,255,${1 - p})`, 6); ring(EXX, 262, p * 150, `rgba(120,190,240,${1 - p})`, 10);
        g.fillStyle = `rgba(200,230,255,${1 - p})`; for (let i = 0; i < 14; i++) { const a = Math.PI + (i / 13) * Math.PI; g.beginPath(); g.arc(EXX + Math.cos(a) * p * 180, 262 + Math.sin(a) * p * 120 + p * p * 60, 6, 0, 7); g.fill(); } }
    },
    mio(k) { // 水面に光る航路標が並ぶ。味方全員の ATB を半分回復
      for (let i = 0; i < 8; i++) {
        const on = seg(k, i * 0.06, i * 0.06 + 0.15); if (!on) continue;
        const x = 40 + i * 80, y = 272 - on * 16;
        g.fillStyle = '#d64a3a'; g.fillRect(x - 4, y - 34, 8, 12); g.fillStyle = '#f4f0e6'; g.fillRect(x - 4, y - 22, 8, 12); g.fillStyle = '#d64a3a'; g.fillRect(x - 4, y - 10, 8, 14);
        glow(x, y - 40, 26, 'rgba(255,240,170,A)', on * (0.7 + 0.3 * Math.sin(k * 30 + i)));
        if (k > 0.5) { g.fillStyle = `rgba(255,240,170,${0.25 * (1 - seg(k, 0.8, 1))})`; g.fillRect(x - 3, 0, 6, y - 40); }
      }
      if (k > CFX_HIT) for (const p of allyPos()) { const q = seg(k, CFX_HIT, 1); glow(p.x, p.y - 30, 50, 'rgba(255,230,140,A)', 0.8 * (1 - q)); g.fillStyle = `rgba(255,250,210,${1 - q})`; g.fillRect(p.x - 2, p.y - 120 + q * 60, 4, 60); }
    },
    ikari(k) { // 大波＋錨を投げて波に乗る＋味方を小回復
      const x = lerp(760, -140, seg(k, 0, 0.8));
      wave(x, 290, 260, 210, 'rgba(50,120,190,0.8)', 'rgba(240,250,255,0.9)');
      anchor(x - 20, 290 - 210 * 0.95, 0.8, -0.6);
      g.strokeStyle = 'rgba(80,60,40,0.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 20, 80); g.lineTo(x + 60, 110); g.stroke();
      if (k > 0.7) for (const p of allyPos()) { const q = seg(k, 0.7, 1); glow(p.x, p.y - 30, 40, 'rgba(140,240,170,A)', 0.5 * (1 - q)); for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(170,255,190,${1 - q})`; g.fillRect(p.x - 20 + rnd(i + p.x) * 40, p.y - 20 - q * 60 - i * 8, 6, 6); } }
    },
    sandan(k) { // 干潮→満潮→平潮。3つの大波が別々の向きから
      const cols = ['rgba(217,194,138,0.85)', 'rgba(40,100,200,0.85)', 'rgba(110,200,210,0.85)'];
      for (let i = 0; i < 3; i++) {
        const p = seg(k, i * 0.25, i * 0.25 + 0.35); if (p <= 0 || p >= 1) continue;
        g.save(); g.translate(EXX, EYY + 40);
        g.rotate(i === 0 ? Math.PI : i === 1 ? 0 : -Math.PI / 2);
        g.globalAlpha = 1 - seg(p, 0.8, 1);
        wave(lerp(420, 40, p), 60, 180, 150, cols[i], 'rgba(255,255,255,0.9)');
        g.restore();
        if (p > 0.85) ring(EXX, EYY + 40, (p - 0.85) * 900, 'rgba(255,255,255,0.8)', 5);
      }
    },
    uzumaki(k) { // 大渦を巻き、槌で叩き上げて落とす
      const r0 = 150 * (1 - seg(k, 0, 0.5) * 0.4), rot = k * 18;
      for (let a = 0; a < 3; a++) {
        g.strokeStyle = `rgba(${a === 1 ? '230,245,255' : '70,150,220'},${0.75 * (1 - seg(k, 0.75, 1))})`; g.lineWidth = 7 - a * 2; g.beginPath();
        for (let t = 0; t < 1; t += 0.02) { const ang = rot + a * 2.1 + t * 9, r = r0 * (1 - t * 0.85); g.lineTo(EXX + Math.cos(ang) * r, EYY + 40 + Math.sin(ang) * r * 0.45); }
        g.stroke();
      }
      if (k > 0.45 && k < 0.8) { const p = seg(k, 0.45, 0.62); anchor(EXX + 40, lerp(330, EYY - 30, p), 1.6, lerp(1.2, -0.2, p)); }
      if (k > CFX_HIT) { const p = seg(k, CFX_HIT, 1); g.fillStyle = `rgba(200,235,255,${0.7 * (1 - p)})`; for (let i = 0; i < 10; i++) g.fillRect(EXX - 90 + i * 20, EYY - 40 - p * 200 - rnd(i) * 60, 4, 40); }
    },
    mizukagami(k) { // 戦場の水面が鏡になり、敵の姿が逆さに映る（真ん中に立つ水の鏡に、逆さの敵）
      const w = seg(k, 0, 0.3) * VW, my = 262;
      g.fillStyle = 'rgba(215,235,255,0.3)'; g.fillRect((VW - w) / 2, my - 6, w, 40);
      g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo((VW - w) / 2, my - 6); g.lineTo((VW + w) / 2, my - 6); g.stroke();
      const o = seg(k, 0.15, 0.4), mx = 330, cy = 165, rx = 92 * o, ry = 112 * o;
      if (o > 0) {
        g.fillStyle = 'rgba(5,15,25,0.35)'; g.fillRect(0, 0, VW, VH);
        g.save(); g.beginPath(); g.ellipse(mx, cy, rx, ry, 0, 0, Math.PI * 2); g.clip();
        const gr = g.createLinearGradient(0, cy - ry, 0, cy + ry); gr.addColorStop(0, '#9fc4dc'); gr.addColorStop(1, '#e6f2fa'); g.fillStyle = gr; g.fillRect(mx - rx, cy - ry, rx * 2, ry * 2);
        g.translate(mx, cy); g.scale(0.85, -0.85); g.translate(-EXX, -175); g.globalAlpha = 0.8;
        for (const e of BV.B.enemies) if (e.hp > 0) drawBoss(e);
        g.restore();
        g.strokeStyle = 'rgba(235,245,255,0.95)'; g.lineWidth = 4; g.beginPath(); g.ellipse(mx, cy, rx, ry, 0, 0, Math.PI * 2); g.stroke();
        for (let i = 0; i < 3; i++) { const q = (k * 2 + i / 3) % 1; g.strokeStyle = `rgba(255,255,255,${0.5 * (1 - q)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(mx, cy, rx * (0.3 + q * 0.7), ry * (0.3 + q * 0.7), 0, 0, Math.PI * 2); g.stroke(); }
        g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(mx - rx * 0.4, cy - ry * 0.5, rx * 0.15, ry * 0.3, -0.4, 0, Math.PI * 2); g.fill();
      }
      if (k > CFX_HIT) glow(mx, cy, 220, 'rgba(220,240,255,A)', 0.7 * (1 - seg(k, CFX_HIT, 1)));
    },
    senbon(k) { // 舟歌＋波の上を滑りながら釘を10本
      const bx = lerp(VW + 40, -60, k), by = 268 + Math.sin(k * 20) * 4;
      g.fillStyle = '#6b4a2b'; g.beginPath(); g.moveTo(bx - 30, by - 8); g.lineTo(bx + 30, by - 8); g.lineTo(bx + 20, by + 4); g.lineTo(bx - 22, by + 4); g.fill();
      g.fillStyle = '#ffd27a'; for (let i = 0; i < 4; i++) { const q = (k * 3 + i / 4) % 1; T('♪', bx + 10 + i * 14, by - 30 - q * 50, 14, `rgba(255,230,160,${1 - q})`); }
      for (let i = 0; i < 10; i++) {
        const t0 = 0.12 + i * 0.065, p = seg(k, t0, t0 + 0.08); if (p <= 0) continue;
        const sx = 470, sy = 220 + rnd(i) * 40, tx = EXX - 40 + rnd(i + 9) * 80, ty = EYY - 30 + rnd(i + 3) * 80;
        if (p < 1) { const x = lerp(sx, tx, p), y = lerp(sy, ty, p); g.strokeStyle = 'rgba(255,200,120,0.5)'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 60, y + (sy - ty) * 0.2); g.stroke(); g.strokeStyle = 'rgba(255,250,230,1)'; g.lineWidth = 3; g.stroke(); }
        else { const q = seg(k, t0 + 0.08, t0 + 0.2); if (q < 1) { glow(tx, ty, 22, 'rgba(255,240,190,A)', 0.8 * (1 - q)); g.fillStyle = `rgba(255,250,220,${1 - q})`; for (let j = 0; j < 6; j++) { const a = j * Math.PI / 3 + i; g.fillRect(tx + Math.cos(a) * q * 26 - 3, ty + Math.sin(a) * q * 26 - 3, 6, 6); } } }
      }
    },
    futten(k) { // 水位を最低まで下げ、底の塩熱を放つ
      const wy = lerp(200, 340, seg(k, 0, 0.35));
      g.fillStyle = `rgba(60,130,200,${0.45 * (1 - seg(k, 0.35, 0.5))})`; g.fillRect(0, wy, VW, VH - wy);
      if (k > 0.3) {
        const p = seg(k, 0.3, 0.7);
        const gr = g.createLinearGradient(0, VH, 0, VH - 260 * p); gr.addColorStop(0, 'rgba(255,90,30,0.85)'); gr.addColorStop(1, 'rgba(255,200,80,0)');
        g.fillStyle = gr; g.fillRect(0, VH - 260 * p, VW * 0.62, 260 * p);
        for (let i = 0; i < 24; i++) { const q = (k * 1.5 + rnd(i)) % 1; g.fillStyle = `rgba(255,${150 + (i % 3) * 30},60,${1 - q})`; g.fillRect(20 + rnd(i + 7) * 360, VH - q * 300, 3, 3); }
        g.strokeStyle = 'rgba(255,220,180,0.25)'; g.lineWidth = 2; for (let j = 0; j < 5; j++) { g.beginPath(); for (let y = 330; y > 90; y -= 10) g.lineTo(EXX - 100 + j * 50 + Math.sin(y / 14 + k * 20) * 6, y); g.stroke(); }
      }
      if (k > CFX_HIT) glow(EXX, EYY + 40, 220, 'rgba(255,150,60,A)', 0.7 * (1 - seg(k, CFX_HIT, 1)));
    },
    hatei(k) { // 蒸気で鎧を緩め、錨槌で吹き飛ばす
      for (let i = 0; i < 9; i++) { const p = seg(k, i * 0.03, 0.5); const a = i * 0.7; g.fillStyle = `rgba(240,240,240,${0.55 * p * (1 - seg(k, 0.6, 1))})`; g.beginPath(); g.arc(EXX + Math.cos(a) * (30 + p * 60), EYY + 20 + Math.sin(a) * (20 + p * 40), 18 + p * 16, 0, 7); g.fill(); }
      if (k > 0.45 && k < 0.75) { const p = seg(k, 0.45, 0.6); g.strokeStyle = `rgba(255,230,190,${1 - seg(k, 0.6, 0.75)})`; g.lineWidth = 16; g.beginPath(); g.arc(EXX + 60, EYY + 40, 140, Math.PI * (1.15 - p * 0.0), Math.PI * (1.15 + p * 0.75)); g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 5; g.stroke(); }
      if (k > CFX_HIT) { const p = seg(k, CFX_HIT, 1); g.strokeStyle = `rgba(255,240,210,${1 - p})`; g.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3; g.beginPath(); g.moveTo(EXX, EYY + 20); g.lineTo(EXX + Math.cos(a) * (40 + p * 90), EYY + 20 + Math.sin(a) * (40 + p * 70)); g.stroke(); }
        g.fillStyle = `rgba(170,170,180,${1 - p})`; for (let i = 0; i < 10; i++) g.fillRect(EXX - 40 + rnd(i) * 80 - p * 120 * (rnd(i + 2) - 0.5) * 2, EYY + p * 100 * rnd(i + 5), 8, 5); }
    },
    hai(k) { // 灰と墨が文字になって味方を包む（踏みとどまる守り）・敵の強まりをはがす
      const W = ['守', '誓', '灰', '墨', '綴', '記'];
      allyPos().forEach((p, j) => {
        for (let i = 0; i < 3; i++) { const t = k * 6 + i * 2.1 + j, r = lerp(110, 34, seg(k, 0, CFX_HIT)); T(W[(i + j) % W.length], p.x + Math.cos(t) * r, p.y - 40 + Math.sin(t) * r * 0.5, 16, `rgba(${i % 2 ? '30,30,40' : '200,200,190'},${0.9 * (1 - seg(k, 0.85, 1))})`, 'center'); }
        if (k > CFX_HIT) { const q = seg(k, CFX_HIT, 1); g.strokeStyle = `rgba(255,230,160,${0.9 * (1 - q * 0.6)})`; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y - 30, 34 + q * 4, Math.PI * 0.2, Math.PI * 1.8); g.stroke(); }
      });
      if (k > 0.4) { const p = seg(k, 0.4, 1); g.fillStyle = `rgba(150,150,160,${1 - p})`; for (let i = 0; i < 12; i++) { const a = i * 0.52; g.fillRect(EXX + Math.cos(a) * p * 140, EYY + 20 + Math.sin(a) * p * 90, 6, 6); } }
    },
    raiun(k) { // 空に墨をまき、黒い雷雲に。雷＋湿り
      const c = seg(k, 0, 0.35);
      g.fillStyle = `rgba(0,0,20,${0.3 * c})`; g.fillRect(0, 0, VW, VH);
      for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${20 + i * 4},${15 + i * 3},${35 + i * 4},${0.9 * c})`; g.beginPath(); g.ellipse(EXX - 170 + i * 46, 50 + rnd(i) * 34, 66 * c, 34 * c, 0, 0, 7); g.fill(); }
      g.strokeStyle = `rgba(150,170,220,${0.5 * c})`; g.lineWidth = 1; for (let i = 0; i < 30; i++) { const x = (rnd(i) * 420 + k * 120) % 420, y = (rnd(i + 30) * 300 + k * 900) % 300 + 60; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y + 14); g.stroke(); }
      for (let b = 0; b < 3; b++) { const t0 = 0.45 + b * 0.1; if (k > t0 && k < t0 + 0.09) { bolt(EXX - 30 + b * 30, 50, EXX - 10 + b * 10, EYY + 30, b * 17 + Math.floor(k * 40), 'rgba(255,250,200,0.95)', 5); bolt(EXX - 30 + b * 30, 50, EXX - 10 + b * 10, EYY + 30, b * 17 + Math.floor(k * 40), 'rgba(255,255,255,1)', 2); g.fillStyle = 'rgba(255,250,210,0.25)'; g.fillRect(0, 0, VW, VH); } }
    },
    kanketsu(k) { // 熱湯の柱が5本噴き上がる
      const order = [2, 0, 4, 1, 3];
      order.forEach((n, i) => {
        const t0 = 0.12 + i * 0.1, p = seg(k, t0, t0 + 0.12), out = seg(k, t0 + 0.25, t0 + 0.45); if (p <= 0 || out >= 1) return;
        const x = EXX - 100 + n * 50, h = 240 * p, gr = g.createLinearGradient(0, 268, 0, 268 - h);
        gr.addColorStop(0, `rgba(255,140,60,${0.9 * (1 - out)})`); gr.addColorStop(0.6, `rgba(255,230,200,${0.9 * (1 - out)})`); gr.addColorStop(1, `rgba(255,255,255,${0.6 * (1 - out)})`);
        g.fillStyle = gr; g.fillRect(x - 12 - 4 * p, 268 - h, 24 + 8 * p, h);
        g.fillStyle = `rgba(245,245,245,${0.6 * (1 - out)})`; for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(x + (j - 1.5) * 12, 268 - h - 6 + Math.sin(k * 30 + j) * 4, 14, 0, 7); g.fill(); }
      });
    },
    koma(k) { // 蒸気でシキが槌ごと独楽のように回る。3回なぎ払い、最後に打ち上げ
      const pass = Math.min(2.999, k / 0.27), i = Math.floor(pass), f = pass - i;
      if (k < 0.81) {
        const x = i % 2 === 0 ? lerp(470, EXX - 150, f) : lerp(EXX - 150, 470, f), y = EYY + 10;
        for (let s = 0; s < 6; s++) { const a = k * 60 + s * 1.05; g.strokeStyle = `rgba(${s % 2 ? '255,170,110' : '240,240,240'},0.85)`; g.lineWidth = 7; g.beginPath(); g.ellipse(x, y, 78 - s * 4, 34 - s * 2, 0, a, a + 0.9); g.stroke(); }
        glow(x, y, 90, 'rgba(255,220,180,A)', 0.5); g.strokeStyle = 'rgba(120,90,60,0.9)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y - 40); g.lineTo(x, y + 30); g.stroke();
        g.fillStyle = 'rgba(240,240,240,0.4)'; for (let s = 1; s < 6; s++) { g.beginPath(); g.arc(x + (i % 2 ? -1 : 1) * s * 24, y + 30, 20 - s * 3, 0, 7); g.fill(); }
      } else { const p = seg(k, 0.81, 1); g.strokeStyle = `rgba(255,240,210,${1 - p})`; g.lineWidth = 6; g.beginPath(); g.moveTo(EXX, EYY + 60); g.lineTo(EXX, EYY + 60 - p * 260); g.stroke(); }
    },
    oomon(k) { // 空から巨大な水門の幻が落ち、蒸気と槌で押しこむ
      const y = k < CFX_HIT ? lerp(-300, EYY - 150, Math.pow(k / CFX_HIT, 2.2)) : EYY - 150, a = 0.85 * (1 - seg(k, 0.85, 1));
      g.save(); g.globalAlpha = a;
      g.fillStyle = 'rgba(90,110,130,0.85)'; g.fillRect(EXX - 120, y, 240, 250);
      g.strokeStyle = 'rgba(40,50,60,0.9)'; g.lineWidth = 8; g.strokeRect(EXX - 120, y, 240, 250); g.beginPath(); g.moveTo(EXX - 120, y); g.lineTo(EXX + 120, y + 250); g.moveTo(EXX + 120, y); g.lineTo(EXX - 120, y + 250); g.stroke();
      g.fillStyle = 'rgba(200,210,220,0.9)'; for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) g.fillRect(EXX - 112 + j * 220, y + 12 + i * 42, 5, 5);
      g.fillStyle = 'rgba(170,220,255,0.5)'; g.fillRect(EXX - 120, y + 250, 240, 6);
      g.restore();
      if (k > CFX_HIT) { const p = seg(k, CFX_HIT, 1); for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(235,235,235,${0.7 * (1 - p)})`; g.beginPath(); g.arc(EXX + (i < 6 ? -1 : 1) * (130 + p * 80 + (i % 6) * 10), EYY + 90 - (i % 6) * 14, 16 + p * 14, 0, 7); g.fill(); } ring(EXX, EYY + 100, p * 260, `rgba(255,255,255,${1 - p})`, 6); }
    },
    shinsui(k) { // 3人で舟を組み上げ、祭り囃子とともに進水させて突っこむ
      for (let i = 0; i < 40; i++) { const q = (k * 0.8 + rnd(i)) % 1; g.fillStyle = ['#ff7a7a', '#ffd27a', '#7fd6c8', '#a9b8ff', '#fff4d6'][i % 5]; g.save(); g.translate(rnd(i + 40) * VW, q * VH); g.rotate(k * 10 + i); g.fillRect(-3, -2, 6, 4); g.restore(); }
      const bx = k < CFX_HIT ? lerp(VW + 160, EXX + 40, Math.pow(k / CFX_HIT, 1.6)) : EXX + 40, by = 262;
      g.fillStyle = '#8a5a32'; g.beginPath(); g.moveTo(bx - 110, by - 30); g.lineTo(bx + 120, by - 30); g.lineTo(bx + 90, by + 10); g.lineTo(bx - 80, by + 10); g.fill();
      g.fillStyle = '#c0392b'; g.fillRect(bx - 110, by - 34, 230, 5);
      g.fillStyle = '#5a3a20'; g.fillRect(bx - 2, by - 150, 5, 120);
      g.fillStyle = '#fff4d6'; g.beginPath(); g.moveTo(bx + 4, by - 145); g.quadraticCurveTo(bx + 70, by - 100, bx + 4, by - 40); g.fill();
      for (let i = 0; i < 5; i++) { g.fillStyle = ['#ff7a7a', '#ffd27a', '#7fd6c8', '#a9b8ff', '#ff7a7a'][i]; g.beginPath(); g.moveTo(bx - 100 + i * 50, by - 34); g.lineTo(bx - 80 + i * 50, by - 34); g.lineTo(bx - 90 + i * 50, by - 52); g.fill(); }
      g.fillStyle = 'rgba(220,240,255,0.8)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(bx + 110 + i * 10, by + 4 - Math.abs(Math.sin(k * 20 + i)) * 20, 6, 0, 7); g.fill(); }
      if (k > CFX_HIT) ring(EXX, EYY + 60, seg(k, CFX_HIT, 1) * 280, `rgba(255,230,160,${1 - seg(k, CFX_HIT, 1)})`, 8);
    },
    zanko(k) { // 水が引き、その区画で暮らした人々の残像が一斉に敵へ歩み出る
      g.fillStyle = `rgba(160,210,255,${0.2 * seg(k, 0, 0.2) * (1 - seg(k, 0.85, 1))})`; g.fillRect(0, 0, VW, VH);
      for (let i = 0; i < 10; i++) {
        const t0 = i * 0.035, p = seg(k, t0, t0 + 0.55), x = lerp(VW + 30 + (i % 3) * 24, EXX + 50 + (i % 5) * 22, p), y = 262 - (i % 4) * 12;
        const fadeOut = k > CFX_HIT ? 1 - seg(k, CFX_HIT, 0.85) : 1;
        person(x + Math.sin(k * 30 + i) * 2, y, 1.7 - (i % 4) * 0.12, `rgba(225,240,255,${0.6 * fadeOut})`);
      }
      if (k > CFX_HIT) { const p = seg(k, CFX_HIT, 1); glow(EXX + 60, EYY + 50, 200, 'rgba(210,235,255,A)', 0.6 * (1 - p)); g.fillStyle = `rgba(235,245,255,${1 - p})`; for (let i = 0; i < 20; i++) g.fillRect(EXX + rnd(i) * 200 - 40, EYY + 100 - p * 160 * rnd(i + 3), 3, 3); }
    },
    shiosen(k) { // 7つの区画の水位計が一斉に鳴り、戦場に1本の光る潮位線を引く
      g.fillStyle = `rgba(5,10,20,${0.7 * (1 - seg(k, 0.9, 1))})`; g.fillRect(0, 0, VW, 100); // 予告欄を隠して、水位計を並べる
      for (let i = 0; i < 7; i++) {
        const on = seg(k, i * 0.05, i * 0.05 + 0.08), x = 70 + i * 82;
        g.fillStyle = 'rgba(20,35,45,0.8)'; g.fillRect(x - 12, 18, 24, 70);
        const lv = (TG.GAUGES && TG.GAUGES[i] ? TG.GAUGES[i].tide : 1);
        g.fillStyle = on ? ['#d9c28a', '#7cc6d6', '#3f86d8'][lv] : 'rgba(255,255,255,0.1)'; g.fillRect(x - 8, 84 - (lv + 1) * 20 * on, 16, (lv + 1) * 20 * on);
        if (on > 0.5) glow(x, 30, 30, 'rgba(255,240,170,A)', 0.6 * (1 - seg(k, 0.85, 1)));
      }
      if (k > 0.42) {
        const p = seg(k, 0.42, CFX_HIT + 0.05), ly = 232;
        g.fillStyle = `rgba(10,15,30,${0.35 * p * (1 - seg(k, 0.9, 1))})`; g.fillRect(0, 96, VW, ly - 96);
        g.strokeStyle = 'rgba(255,240,170,0.95)'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, ly); g.lineTo(VW * p, ly); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 2; g.stroke();
        glow(VW * p, ly, 40, 'rgba(255,250,210,A)', 0.9 * (1 - seg(k, 0.8, 1)));
      }
      if (k > CFX_HIT) glow(EXX, EYY, 260, 'rgba(255,245,200,A)', 0.6 * (1 - seg(k, CFX_HIT, 1)));
    },
  };
  // 当たる時の音（技ごと）。[音の名前, k]
  const CFX_SFX = {
    rakucho: [['tideDown', 0.05], ['crash', CFX_HIT]], mio: [['bell', 0.1], ['bell', 0.3], ['heal', CFX_HIT]], ikari: [['splash', 0.1], ['splash', 0.5], ['heal', 0.75]],
    sandan: [['splash', 0.3], ['splash', 0.55], ['splash', 0.8]], uzumaki: [['splash', 0.05], ['swing', 0.45], ['crash', CFX_HIT]], mizukagami: [['zanzo', 0.1], ['bell', CFX_HIT]],
    senbon: Array.from({ length: 10 }, (_, i) => ['hit', 0.2 + i * 0.065]), futten: [['tideDown', 0.05], ['big', CFX_HIT]], hatei: [['dive', 0.1], ['swing', 0.45], ['crash', CFX_HIT]],
    hai: [['zanzo', 0.1], ['heal', CFX_HIT]], raiun: [['thunder', 0.45], ['thunder', 0.57], ['thunder', 0.69]], kanketsu: Array.from({ length: 5 }, (_, i) => ['splash', 0.12 + i * 0.1]),
    koma: [['swing', 0.05], ['swing', 0.32], ['swing', 0.59], ['crash', 0.82]], oomon: [['warn', 0.1], ['crash', CFX_HIT]], shinsui: [['bell', 0.05], ['bell', 0.25], ['crash', CFX_HIT]],
    zanko: [['zanzo', 0.05], ['big', CFX_HIT]], shiosen: Array.from({ length: 7 }, (_, i) => ['bell', i * 0.05]).concat([['big', CFX_HIT]]),
  };
  const SUPPORT_FX = { mio: 1, mizukagami: 1, hai: 1 };
  function startCfx(id, dur) {
    st.cfx = { id, t: 0, dur, hit: false };
    for (const [n, at] of (CFX_SFX[id] || [['big', CFX_HIT]])) sfx(n, at * dur * 1000);
  }
  function stepCfx(dt) {
    const c = st.cfx; if (!c) return;
    c.t += dt;
    if (!c.hit && c.t >= c.dur * CFX_HIT) {
      c.hit = true;
      if (SUPPORT_FX[c.id]) { st.flash = Math.max(st.flash, 0.25); }
      else { addFx('light', EXX, 300, 1.4, 0.9); st.flash = Math.max(st.flash, 0.45); st.shake = Math.max(st.shake, 0.6); }
    }
    if (c.t >= c.dur) st.cfx = null;
  }
  function drawCfx() {
    const c = st.cfx; if (!c || !CFX[c.id]) return;
    g.save(); CFX[c.id](clamp01(c.t / c.dur)); g.restore();
  }
  BV.CFX = CFX; // テスト用：技ごとに描けるか

  // ---------- 命令 ----------
  const DIR = { '-1': '▼ 水位を下げる', '1': '▲ 水位を上げる' };
  function ask(a) {
    const B = BV.B, F = TG.FIGHTERS[a.id], rows = [], X = EN().text;
    for (const c of Bt.combosFor(B, a.id)) rows.push({ label: '連携：' + TG.COMBOS[c].name, desc: TG.COMBOS[c].desc, run: () => doAct(a, { k: 'combo', id: c }) });
    for (const k of F.cmds) {
      if (k === 'attack' || k === 'anchor') rows.push({ label: TG.SKILLS[k].name, desc: TG.SKILLS[k].desc || X.attack, run: () => doAct(a, { k }) });
      if (k === 'wall') rows.push({ label: TG.SKILLS.wall.name, right: B.wall ? '構え中' : '', off: !!B.wall, desc: TG.SKILLS.wall.desc, run: () => doAct(a, { k: 'wall' }) });
      if (k === 'mend') rows.push({ label: TG.SKILLS.mend.name, desc: TG.SKILLS.mend.desc, run: () => pickAlly(TG.SKILLS.mend.name, (id) => doAct(a, { k: 'mend', target: id })) });
      if (k === 'tune') for (const d of [-1, 1]) {
        const to = B.tide + d;
        rows.push({ label: '調律 ' + DIR[d], right: to >= 0 && to <= 2 ? TG.TIDE_NAMES[to] : '', off: to < 0 || to > 2, desc: TG.SKILLS.tune.desc + X.tune[d < 0 ? 0 : 1], run: () => doAct(a, { k: 'tune', d }) });
      }
      if (k === 'item') rows.push({ label: '道具', desc: '道具を使う。', run: () => itemMenu(a) });
    }
    for (const k of (B.extra && B.extra[a.id]) || []) { // 隠し魔法「潮術」
      const H = TG.HIDDEN_SKILLS[k], off = k === 'ooshio' && B.tide === 1;
      rows.splice(rows.length - 1, 0, { label: '潮術：' + H.name, right: k === 'ooshio' ? (off ? '' : TG.TIDE_NAMES[2 - B.tide]) : '', off, desc: H.desc, run: () => doAct(a, { k }) });
    }
    st.asking = a.id;
    UI.list({ descY: 246, title: a.name + ' の番', x: 412, y: 96, w: 216, rows, info: () => '', onPick: (i) => rows[i].run(), onCancel: () => { } });
  }
  function itemMenu(a) {
    const B = BV.B, ids = TG.BATTLE_ITEMS.filter(id => B.items[id] > 0);
    if (!ids.length) { addText('使える道具が無い', 520, 120, '#ffd27a', 12); return; }
    const w = UI.list({ descY: 246, title: '道具', x: 300, y: 96, w: 230, rows: ids.map(id => ({ id, label: TG.ITEMS[id].name, right: '×' + B.items[id], desc: TG.ITEMS[id].desc })),
      onPick: (i) => {
        const id = w.rows[i].id, it = TG.ITEMS[id];
        if (it.throwFire || it.hpAll) { UI.pop(w); doAct(a, { k: 'item', item: id }); return; }
        const al = it.revive ? B.allies.filter(x => x.hp <= 0) : it.gauge ? B.allies.filter(x => x.hp > 0 && x !== a) : B.allies.filter(x => x.hp > 0); // 白波の羽根は倒れた人、潮見の飴はほかの人
        if (!al.length) { addText(it.revive ? '倒れた仲間はいない' : 'だれもいない', 520, 120, '#ffd27a', 12); return; }
        const t = UI.list({ descY: 246, title: 'だれに？', x: 330, y: 150, w: 210, rows: al.map(x => ({ id: x.id, label: x.name, right: x.hp + '/' + x.mhp })),
          onPick: (j) => { UI.pop(t); UI.pop(w); doAct(a, { k: 'item', item: id, target: t.rows[j].id }); } });
      } });
  }
  function pickAlly(title, then) {
    const al = BV.B.allies.filter(x => x.hp > 0);
    const t = UI.list({ descY: 246, title: title + '：だれに？', x: 330, y: 150, w: 230, rows: al.map(x => ({ id: x.id, label: x.name, right: x.hp + '/' + x.mhp + (x.wet ? ' 湿' + x.wet : '') })),
      onPick: (j) => { UI.pop(t); then(t.rows[j].id); } });
  }
  function doAct(a, cmd) {
    const ev = Bt.act(BV.B, a.id, cmd);
    if (ev[0] && ev[0].t === 'refused') { addText('いまは できない', 520, 120, '#ffd27a', 12); return; }
    UI.clear(); st.asking = null;
    present(ev);
  }

  // ---------- 毎フレーム ----------
  BV.update = function (dt) {
    const B = BV.B; if (!B) return;
    st.t += dt;
    st.waterY += (levels()[B.tide] - st.waterY) * Math.min(1, dt * 3);
    for (const f of st.fx) f.t += dt; st.fx = st.fx.filter(f => f.t < f.dur);
    for (const x of st.texts) x.t += dt; st.texts = st.texts.filter(x => x.t < 1.2);
    for (const k in st.hitFlash) st.hitFlash[k] -= dt;
    for (const k in st.lunge) st.lunge[k] -= dt;
    if (st.banner) { st.banner.t -= dt; if (st.banner.t <= 0) st.banner = null; }
    st.enemyAct = Math.max(0, (st.enemyAct || 0) - dt); st.petAct = Math.max(0, (st.petAct || 0) - dt);
    st.shake = Math.max(0, st.shake - dt); st.flash = Math.max(0, st.flash - dt); st.fire = Math.max(0, (st.fire || 0) - dt); st.wallFx = Math.max(0, (st.wallFx || 0) - dt);
    if (st.cutin) { st.cutin.t += dt; if (st.cutin.t >= st.cutin.dur) { const c = st.cutin; st.cutin = null; if (c.fxDur) startCfx(c.fx, c.fxDur); } }
    stepCfx(dt);
    if (st.busy > 0) { st.busy -= dt; if (st.busy <= 0 && st.ending > 0) finish(); return; }
    if (UI.open()) return; // 命令を選んでいる間は時間が止まる（待つ方式）
    const r = Bt.ready(B);
    if (r.length) { ask(r[0]); return; }
    present(Bt.tick(B, dt));
  };
  function finish() {
    const B = BV.B, win = B.over && B.over.win;
    st.ending = 0; const done = onEnd; onEnd = null;
    if (done) done(win, B);
  }
  BV.command = function (c) {
    if (st.cutin && st.cutin.skippable && (c.c === 'ok' || c.c === 'tap')) { // 見たことのある連携は、切り出しを飛ばして大技へ
      const cu = st.cutin, left = cu.dur - cu.t; st.busy -= left; st.holdUntil -= left; for (const x of st.texts) if (x.t < 0) x.t = Math.min(0, x.t + left);
      st.cutin = null; if (cu.fxDur) startCfx(cu.fx, cu.fxDur); return true;
    }
    return false;
  };

  // ---------- 描く ----------
  const T = (...a) => UI.text(g, ...a), box = (...a) => UI.box(g, ...a);
  function tilePat(name, x, y, w, h) {
    const im = (TG.draw.art && TG.draw.art[name]) || (TG.draw.tiles && TG.draw.tiles[name]); if (!im) { g.fillStyle = '#555'; g.fillRect(x, y, w, h); return; }
    for (let yy = y; yy < y + h; yy += 32) for (let xx = x; xx < x + w; xx += 32) g.drawImage(im, 0, 0, Math.min(32, x + w - xx), Math.min(32, y + h - yy), xx, yy, Math.min(32, x + w - xx), Math.min(32, y + h - yy));
  }
  function drawStage() {
    const B = BV.B, tide = B.tide;
    if (EN().stage === 'kazari') { // 錺区画の機械室の前：管の壁・大水車の影・機巧の床（水は人物の後で重ねる）
      const sky = g.createLinearGradient(0, 0, 0, 172); sky.addColorStop(0, '#0e2a33'); sky.addColorStop(1, '#1f4a52');
      g.fillStyle = sky; g.fillRect(0, 0, VW, 172);
      g.fillStyle = 'rgba(95,224,208,0.25)'; for (let i = 0; i < 14; i++) g.fillRect((i * 53 + 17) % VW, 20 + (i * 37) % 120, 3, 3); // 藻の光
      const a0 = tide === 0 ? 0 : st.t * (tide === 2 ? 2.4 : 0.6); // 奥の大水車（満潮で暴れる）
      g.strokeStyle = 'rgba(120,90,50,0.8)'; g.lineWidth = 8; g.beginPath(); g.arc(520, 90, 70, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 5; for (let i = 0; i < 8; i++) { const a = a0 + i * Math.PI / 4; g.beginPath(); g.moveTo(520, 90); g.lineTo(520 + Math.cos(a) * 76, 90 + Math.sin(a) * 76); g.stroke(); }
      tilePat('管の壁', 0, 108, VW, 32); tilePat('動力室の壁', 0, 140, VW, 32); tilePat('機巧の床', 0, 172, VW, 128);
      g.fillStyle = '#0d1b24'; g.fillRect(0, 300, VW, 60);
      return;
    }
    if (EN().stage === 'kokuso') { // 穀倉区画の大サイロの門の前：暗い洞と珊瑚のサイロ、土手（水とガスは人物の後で重ねる）
      const sky = g.createLinearGradient(0, 0, 0, 172); sky.addColorStop(0, '#1a1814'); sky.addColorStop(1, '#3a3426');
      g.fillStyle = sky; g.fillRect(0, 0, VW, 172);
      for (const [sx, sw] of [[40, 80], [470, 90], [560, 70]]) { g.fillStyle = '#6a6250'; g.fillRect(sx, 40, sw, 132); g.fillStyle = '#d8d0c0'; for (let i = 0; i < 9; i++) g.fillRect(sx + (i * 23) % sw, 48 + (i * 31) % 110, 5, 4); g.fillStyle = '#4a4438'; g.fillRect(sx, 40, sw, 6); } // 珊瑚のサイロ
      g.fillStyle = 'rgba(240,240,220,0.35)'; for (let i = 0; i < 18; i++) { const k = (st.t * 0.05 + i / 18) % 1; g.fillRect((i * 71) % VW, 170 - k * 160, 2, 2); } // 舞う胞子
      tilePat('土手の道', 0, 172, VW, 128);
      g.fillStyle = '#0d1b24'; g.fillRect(0, 300, VW, 60);
      return;
    }
    if (EN().stage === 'ori') { // 織区画の大機場：奥に布の幕の列（紅は満潮で浮き、藍は干潮で伏す）・大機の影・石畳（水は人物の後で重ねる）
      const sky = g.createLinearGradient(0, 0, 0, 172); sky.addColorStop(0, '#1a1426'); sky.addColorStop(1, '#3a2438');
      g.fillStyle = sky; g.fillRect(0, 0, VW, 172);
      g.fillStyle = 'rgba(80,60,40,0.8)'; g.fillRect(420, 40, 8, 132); g.fillRect(600, 40, 8, 132); g.fillRect(420, 40, 188, 8); // 大機の枠
      for (let i = 0; i < 10; i++) { const red = i % 2 === 0, x = 10 + i * 64, sw = Math.sin(st.t * 1.5 + i) * 4; // 幕
        const top = red ? (tide === 2 ? 0 : 24) : 24, bot = red ? (tide === 2 ? 70 : 168) : (tide === 0 ? 168 : 168), h = (!red && tide === 0) ? 14 : bot - top;
        g.fillStyle = red ? '#b02a3a' : '#22408a'; g.beginPath(); g.moveTo(x, (!red && tide === 0) ? 154 : top); g.lineTo(x + 44, (!red && tide === 0) ? 154 : top); g.lineTo(x + 44 + sw, (!red && tide === 0) ? 168 : top + h); g.lineTo(x + sw, (!red && tide === 0) ? 168 : top + h); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.2)'; for (let k = 6; k < 44; k += 10) g.fillRect(x + k, (!red && tide === 0) ? 154 : top, 2, (!red && tide === 0) ? 14 : h); }
      tilePat('織の石畳', 0, 172, VW, 128);
      g.fillStyle = '#0d1b24'; g.fillRect(0, 300, VW, 60);
      return;
    }
    if (EN().stage === 'ro') { // 炉区画の炉心：赤く光る配管の壁、奥に巨大なボイラーの影、鉄の床（水は人物の後で重ねる）
      const sky = g.createLinearGradient(0, 0, 0, 172); sky.addColorStop(0, '#1a0a06'); sky.addColorStop(1, '#4a2210');
      g.fillStyle = sky; g.fillRect(0, 0, VW, 172);
      for (let i = 0; i < 7; i++) { const x = 20 + i * 92; g.fillStyle = tide === 2 ? '#5a6a70' : '#7a4a30'; g.fillRect(x, 20, 22, 152); g.fillStyle = tide === 0 ? '#ff8040' : tide === 1 ? '#c06a40' : '#9aaab0'; g.fillRect(x + 4, 20, 4, 152); }
      g.fillStyle = tide === 2 ? '#5a6a70' : '#8a4a30'; g.fillRect(0, 60, VW, 14); g.fillRect(0, 120, VW, 10);
      g.fillStyle = 'rgba(240,240,240,' + (tide === 0 ? 0.35 : 0.15) + ')'; for (let i = 0; i < 12; i++) { const k = (st.t * 0.08 + i / 12) % 1; g.beginPath(); g.arc((i * 61) % VW, 170 - k * 160, 10 + i % 3 * 5, 0, Math.PI * 2); g.fill(); } // 湯気
      tilePat('炉の鉄床', 0, 172, VW, 128);
      g.fillStyle = '#0d1b24'; g.fillRect(0, 300, VW, 60);
      return;
    }
    if (EN().stage === 'shio') { // 汐垣・上層：青空と白い本部の壁、寮の旗、石畳（水は人物の後で重ねる）
      const sky = g.createLinearGradient(0, 0, 0, 172); sky.addColorStop(0, '#6aa0d8'); sky.addColorStop(1, '#d8e8f0');
      g.fillStyle = sky; g.fillRect(0, 0, VW, 172);
      tilePat('本部の屋根', 0, 50, VW, 32); tilePat('本部の壁', 0, 82, VW, 90);
      for (const px of [80, 540]) { g.fillStyle = '#8a8a90'; g.fillRect(px, 20, 4, 90); g.fillStyle = '#2a3a6a'; g.fillRect(px + 4, 22, 40, 26); g.fillStyle = '#e8e8f0'; g.fillRect(px + 18, 28, 12, 12); }
      tilePat('上層の石畳', 0, 172, VW, 128);
      g.fillStyle = '#0d1b24'; g.fillRect(0, 300, VW, 60);
      return;
    }
    if (EN().stage === 'ishi') { // 礎区画：闇の中の石柱、苔、七つの水位計の青白い光
      g.fillStyle = '#06090a'; g.fillRect(0, 0, VW, 172);
      for (let i = 0; i < 5; i++) { const px = 30 + i * 150; g.fillStyle = '#2a302c'; g.fillRect(px, 10, 40, 162); g.fillStyle = '#2a4a30'; g.fillRect(px, 140, 40, 10); }
      for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(140,224,255,' + (0.3 + 0.2 * Math.sin(st.t * 2 + i)) + ')'; g.fillRect(70 + i * 85, 50, 6, 30); }
      tilePat('礎の石床', 0, 172, VW, 128);
      g.fillStyle = '#0d1b24'; g.fillRect(0, 300, VW, 60);
      return;
    }
    if (EN().stage === 'gaiwa') { // 外輪壁・大水門：赤い結晶の脈、断崖、割れ目の向こうの外海
      const sky = g.createLinearGradient(0, 0, 0, 172); sky.addColorStop(0, '#1a0e14'); sky.addColorStop(1, '#4a2420');
      g.fillStyle = sky; g.fillRect(0, 0, VW, 172);
      tilePat('外輪壁の岩肌', 0, 0, 220, 172); tilePat('外輪壁の岩肌', VW - 220, 0, 220, 172); tilePat('外輪の大水門', 220, 30, VW - 440, 142);
      g.fillStyle = 'rgba(255,90,60,' + (0.15 + 0.1 * Math.sin(st.t * 4)) + ')'; g.fillRect(0, 0, VW, 172);
      tilePat('外輪壁の道', 0, 172, VW, 128);
      g.fillStyle = '#0d1b24'; g.fillRect(0, 300, VW, 60);
      return;
    }
    if (EN().stage === 'hi') { // 碑区画の法廷・書庫：白い石の書架の壁、刻んだ文字の柱、石の床（水は人物の後で重ねる）
      const sky = g.createLinearGradient(0, 0, 0, 172); sky.addColorStop(0, '#0e2026'); sky.addColorStop(1, '#2a4a4a');
      g.fillStyle = sky; g.fillRect(0, 0, VW, 172);
      tilePat('書架の列', 0, 60, VW, 64); tilePat('碑の壁', 0, 124, VW, 48);
      for (const px of [60, 300, 560]) { g.fillStyle = '#c8c0ac'; g.fillRect(px, 30, 26, 142); g.fillStyle = '#8a8270'; for (let i = 0; i < 8; i++) g.fillRect(px + 6, 40 + i * 15, 14, 2); }
      g.fillStyle = 'rgba(200,250,230,0.35)'; for (let i = 0; i < 14; i++) { const k = (st.t * 0.04 + i / 14) % 1; g.fillRect((i * 83) % VW, 170 - k * 150, 2, 2); } // 舞う石の粉
      tilePat('碑の石床', 0, 172, VW, 128);
      g.fillStyle = '#0d1b24'; g.fillRect(0, 300, VW, 60);
      return;
    }
    if (EN().stage === 'guard') { // 測水寮の詰所の前：白壁と石垣、石畳（水は人物の後で重ねる）
      const sky = g.createLinearGradient(0, 0, 0, 170); sky.addColorStop(0, '#8fb8d8'); sky.addColorStop(1, '#dfe9ef');
      g.fillStyle = sky; g.fillRect(0, 0, VW, 170);
      tilePat('詰所の瓦', 0, 46, VW, 32); tilePat('詰所の白壁', 0, 78, VW, 64); tilePat('詰所の石垣', 0, 142, VW, 30);
      tilePat('石畳', 0, 172, VW, 128);
      g.fillStyle = '#0d1b24'; g.fillRect(0, 300, VW, 60);
      return;
    }
    const sky = g.createLinearGradient(0, 0, 0, 170); sky.addColorStop(0, '#f6b26b'); sky.addColorStop(1, '#ffe2b0');
    g.fillStyle = sky; g.fillRect(0, 0, VW, 170);
    // 向こう岸の長屋
    tilePat('長屋の屋根', 0, 78, VW, 32); tilePat('長屋の壁', 0, 110, VW, 32); tilePat('長屋の軒先', 0, 142, VW, 30);
    // 運河（左）と荷揚げ場の石畳（右）
    tilePat('運河_干潮', 0, 172, 420, 128);
    for (let i = 0; i < 3; i++) if (tide === 0) { g.fillStyle = '#8a7f6a'; g.fillRect(60 + i * 110, 282, 70, 10); g.fillStyle = '#b5a98f'; g.fillRect(60 + i * 110, 278, 70, 5); } // 足場の石
    const wy = Math.round(st.waterY);
    g.save(); g.globalAlpha = 0.88; tilePat(tide === 2 ? '運河_満潮' : '運河_平潮', 0, wy, 420, 300 - wy); g.restore();
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(0, wy, 420, 2);
    tilePat('石畳', 420, 172, 220, 128); tilePat('石垣', 412, 172, 10, 128);
    g.fillStyle = '#0d1b24'; g.fillRect(0, 300, VW, 60);
  }
  // 【仮】運河の主（大ナマズ型の塩熱獣）。塩の結晶が熱で光る
  // 【仮】封鎖隊長クズハ（重装歩兵）。大盾と雷の杖。満潮で転ぶ。絵は次の便で頼む
  // 第4便の絵（右向き・基準の点）が届いていれば、それを描いて true
  function drawSheet(e, sheet, bx, by, cellOf, k) {
    const sh = window.TM && TM.SHEETS[sheet], im = TG.draw.img[sheet]; if (!sh || !im) return false;
    const p = posOf(e), i = Math.max(0, sh.cells.indexOf(cellOf()));
    g.save(); if (e.hp <= 0) g.globalAlpha = Math.max(0, st.ending / 1.6);
    if (st.hitFlash[e.id] > 0 && (st.t * 30 | 0) % 2) g.globalAlpha *= 0.5;
    k = k || 1; // 大きな絵は予告の箱にかからないよう縮める
    g.drawImage(im, (i % sh.cols) * sh.cw, Math.floor(i / sh.cols) * sh.ch, sh.cw, sh.ch, p.x - bx * k, p.y - by * k, sh.cw * k, sh.ch * k);
    g.restore(); return true;
  }
  const frame2 = () => ((st.t * 2) | 0) % 2 + 1;
  function drawKuzuha(e) {
    const B = BV.B, p = posOf(e), down = Bt.stranded(B, e), fl = st.hitFlash[e.id] > 0, x = p.x, y = p.y;
    if (drawSheet(e, 'boss_kuzuha', 100, 190, () => e.hp <= 0 ? '倒れ' : st.enemyAct > 0 ? '攻撃' : (down ? '転倒_' : '構え_') + frame2())) return;
    g.save();
    if (e.hp <= 0) g.globalAlpha = Math.max(0, st.ending / 1.6);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x, y, 46, 9, 0, 0, Math.PI * 2); g.fill();
    if (down) { g.translate(x, y); g.rotate(-0.5); g.translate(-x, -y); }
    const steel = fl ? '#fff' : '#6f7d94', dark = fl ? '#fff' : '#3c4658', navy = fl ? '#fff' : '#2f3a5a';
    g.fillStyle = dark; g.fillRect(x - 26, y - 46, 18, 46); g.fillRect(x + 4, y - 46, 18, 46); // 脚
    g.fillStyle = steel; g.fillRect(x - 32, y - 112, 60, 70); // 胴
    g.fillStyle = navy; g.fillRect(x - 20, y - 104, 36, 62); g.fillStyle = '#e8e6df'; g.fillRect(x - 3, y - 104, 4, 62); // 陣羽織と白い線
    g.fillStyle = steel; g.beginPath(); g.arc(x - 2, y - 128, 22, 0, Math.PI * 2); g.fill(); // 兜
    g.fillStyle = '#1b1f28'; g.fillRect(x + 4, y - 132, 16, 5); // 面の切れ目（右向き）
    g.fillStyle = fl ? '#fff' : '#c0392b'; g.fillRect(x - 6, y - 162, 6, 16); // 兜の房
    // 雷の杖（後ろ手）。行動の前に火花
    g.strokeStyle = dark; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 30, y - 70); g.lineTo(x - 58, y - 150); g.stroke();
    if (e.gauge > 80 || st.enemyAct > 0) { g.strokeStyle = '#ffe66b'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x - 58 + Math.sin(st.t * 40 + i) * 10, y - 150 - i * 6); g.stroke(); }
    if (!down) { // 大盾（前に構える）。測水寮の紋＝円に波
      g.fillStyle = steel; g.fillRect(x + 26, y - 120, 30, 104); g.fillStyle = dark; g.fillRect(x + 26, y - 120, 30, 6); g.fillRect(x + 26, y - 22, 30, 6);
      g.strokeStyle = '#e8e6df'; g.lineWidth = 2; g.beginPath(); g.arc(x + 41, y - 70, 10, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(x + 33, y - 70); g.quadraticCurveTo(x + 41, y - 76, x + 49, y - 70); g.stroke();
    }
    g.restore();
    if (down && e.hp > 0) { g.fillStyle = '#6f7d94'; g.fillRect(x + 50, y - 10, 100, 12); } // 落とした大盾
  }
  // 【仮】機巧番ハグルマ（木と真鍮のからくり人形）。絵は第4便 boss_haguruma
  function drawHaguruma(e) {
    const B = BV.B, p = posOf(e), stop = Bt.stranded(B, e), x = p.x, y = p.y;
    if (drawSheet(e, 'boss_haguruma', 160, 230, () => e.hp <= 0 ? '倒れ' : st.enemyAct > 0 ? '攻撃' : (stop ? '止まる_' : '動く_') + frame2(), 0.78)) return;
    const fl = st.hitFlash[e.id] > 0, W = (c) => fl ? '#fff' : c, sw = stop ? 0 : Math.sin(st.t * 4) * 0.25;
    g.save(); if (e.hp <= 0) g.globalAlpha = Math.max(0, st.ending / 1.6);
    g.translate(x, y); g.scale(0.78, 0.78); g.translate(-x, -y); // 予告の箱にかからないよう縮める（本番の絵も同じ倍率）
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x, y, 70, 10, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(95,180,220,0.7)'; g.fillRect(x - 74, y - 190, 26, 90); g.fillStyle = 'rgba(232,192,64,0.7)'; g.fillRect(x - 70, y - 180, 18, 30); // 背中の色ガラスの羽板
    g.fillStyle = W('#6a4a2e'); g.fillRect(x - 34, y - 60, 22, 60); g.fillRect(x + 8, y - 60, 22, 60); // 脚
    g.fillStyle = W('#8a6038'); g.fillRect(x - 48, y - 170, 92, 114); // 胴（木）
    g.fillStyle = W('#c89a40'); g.fillRect(x - 48, y - 170, 92, 6); g.fillRect(x - 48, y - 62, 92, 6);
    g.fillStyle = W('#3a2a1a'); g.fillRect(x - 26, y - 150, 52, 70); // 胸の扉の中
    for (const [gx, gy, r, d] of [[-8, -126, 14, 1], [12, -102, 10, -1]]) { const a = stop ? 0 : st.t * 3 * d; g.save(); g.translate(x + gx, y + gy); g.rotate(a); g.fillStyle = W('#e8c040'); g.beginPath(); for (let i = 0; i < 16; i++) { const rr = i % 2 ? r : r + 4; g.lineTo(Math.cos(i * Math.PI / 8) * rr, Math.sin(i * Math.PI / 8) * rr); } g.fill(); g.fillStyle = '#3a2a1a'; g.beginPath(); g.arc(0, 0, r / 3, 0, Math.PI * 2); g.fill(); g.restore(); }
    g.fillStyle = W('#e8d8b8'); g.beginPath(); g.arc(x + 2, y - 194, 28, 0, Math.PI * 2); g.fill(); // 丸く塗った顔
    g.fillStyle = '#1a1a1a'; g.fillRect(x - 14, y - 212, 14, 5); g.fillRect(x + 8, y - 212, 14, 5); // 太い眉
    if (stop) { g.strokeStyle = '#1a1a1a'; g.lineWidth = 2; for (const ex of [-6, 14]) { g.beginPath(); g.arc(x + ex, y - 198, 5, 0, Math.PI * 1.6); g.stroke(); } } // 目がぐるぐる
    else { g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(x - 6, y - 198, 5, 0, Math.PI * 2); g.arc(x + 14, y - 198, 5, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#c0392b'; g.beginPath(); g.arc(x - 16, y - 184, 5, 0, Math.PI * 2); g.arc(x + 22, y - 184, 5, 0, Math.PI * 2); g.fill(); // 頬
    g.save(); g.translate(x + 40, y - 150); g.rotate(sw + (st.enemyAct > 0 ? -0.9 : 0)); g.fillStyle = W('#6a4a2e'); g.fillRect(-6, 0, 12, 90); g.fillStyle = W('#8a6038'); g.fillRect(-26, 84, 52, 32); g.restore(); // 腕と大木槌
    if (stop) { g.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 4; i++) { const k = (st.t * 0.8 + i / 4) % 1; g.beginPath(); g.arc(x - 10 + i * 8, y - 160 - k * 50, 6 + k * 6, 0, Math.PI * 2); g.fill(); } } // 湯気
    g.restore();
    if (e.mul > 1) T((TG.ENEMIES[e.id].crackOnCool ? '熱×' : 'ぜんまい×') + e.mul.toFixed(1), x - 120, y - 40, 12, '#ffb27a', 'center');
  }
  // 【仮】胞子守オオムロ。絵は第5便 boss_muro（240×240、基準点 (120,230)）。殻の時は傘を閉じ、満潮で傘が開いて目が出る
  function drawMuro(e) {
    const B = BV.B, p = posOf(e), open = Bt.stranded(B, e), x = p.x, y = p.y;
    if (drawSheet(e, 'boss_muro', 120, 230, () => e.hp <= 0 ? '倒れ' : st.enemyAct > 0 ? '攻撃' : (open ? '傘_' : '殻_') + frame2(), 0.8)) return;
    const fl = st.hitFlash[e.id] > 0, W = (c) => fl ? '#fff' : c, br = Math.sin(st.t * 2) * 3;
    g.save(); if (e.hp <= 0) g.globalAlpha = Math.max(0, st.ending / 1.6);
    g.translate(x, y); g.scale(0.8, 0.8); g.translate(-x, -y);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x, y, 80, 12, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = W('#5a4a30'); g.lineWidth = 6; for (const dx of [-60, -30, 30, 60]) { g.beginPath(); g.moveTo(x + dx * 0.6, y - 20); g.quadraticCurveTo(x + dx, y - 10 + br, x + dx * 1.2, y); g.stroke(); } // 根
    g.fillStyle = W('#8a8270'); g.fillRect(x - 56, y - 150, 112, 140); // サイロの胴（珊瑚）
    g.fillStyle = W('#e0d8c8'); for (let i = 0; i < 14; i++) g.fillRect(x - 52 + (i * 29) % 104, y - 144 + (i * 37) % 128, 8, 6);
    g.fillStyle = W('#6a6250'); g.fillRect(x - 56, y - 150, 112, 8); g.fillRect(x - 56, y - 18, 112, 8);
    const cap = open ? 1 : 0.55; // 胞子の傘
    for (const [cx, cy, r] of [[0, -170, 46], [-44, -158, 26], [46, -154, 24]]) { g.fillStyle = W('#f0ece0'); g.beginPath(); g.ellipse(x + cx, y + cy + br, r * (0.6 + 0.4 * cap), r * 0.6 * cap + 6, 0, Math.PI, 0); g.fill(); g.fillStyle = W('#c8b8a0'); for (let k = 0; k < 4; k++) g.fillRect(x + cx - r * 0.5 + k * r / 3, y + cy + br - 4, 3, 4); }
    if (open) { g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(x - 16, y - 112, 7, 0, Math.PI * 2); g.arc(x + 16, y - 112, 7, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 18, y - 116, 3, 3); g.fillRect(x + 14, y - 116, 3, 3); g.fillStyle = '#c0392b'; g.beginPath(); g.arc(x - 30, y - 98, 6, 0, Math.PI * 2); g.arc(x + 30, y - 98, 6, 0, Math.PI * 2); g.fill(); } // 傘が開くと、丸い目とほっぺ
    else { g.strokeStyle = '#1a1a1a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 24, y - 112); g.lineTo(x - 8, y - 112); g.moveTo(x + 8, y - 112); g.lineTo(x + 24, y - 112); g.stroke(); } // 殻の時は細い目
    if (st.enemyAct > 0) { g.fillStyle = 'rgba(240,240,220,0.7)'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(x - 60 + i * 18, y - 200 - (i % 3) * 14, 8, 0, Math.PI * 2); g.fill(); } }
    g.restore();
  }
  // 【仮】測水寮の影アヤメ（幻術使い）。絵は第6便 boss_ayame（240×240、基準点 (120,230)）。平潮だけ本体がはっきり映る。干潮は鏡の影が左右に立つ
  function drawAyame(e) {
    const B = BV.B, p = posOf(e), shown = Bt.stranded(B, e), x = p.x, y = p.y;
    const fig = (fx, a, fl) => { // 細身のくノ一風：紺の装束、紅い襟と長い帯、短刀
      g.save(); g.globalAlpha *= a; const W = (c) => fl ? '#fff' : c, sw = Math.sin(st.t * 3 + fx) * 4;
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(fx, y, 30, 6, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = W('#232845'); g.beginPath(); g.moveTo(fx - 20, y); g.lineTo(fx - 14, y - 70); g.lineTo(fx + 14, y - 70); g.lineTo(fx + 22, y); g.fill(); // 体
      g.fillStyle = W('#9a1e30'); g.fillRect(fx - 15, y - 72, 30, 8); g.beginPath(); g.moveTo(fx - 14, y - 46); g.quadraticCurveTo(fx - 40 + sw, y - 30, fx - 52 + sw, y - 10); g.lineTo(fx - 46 + sw, y - 6); g.quadraticCurveTo(fx - 30, y - 30, fx - 10, y - 40); g.fill(); // 襟と帯
      g.fillStyle = W('#f2d6c0'); g.beginPath(); g.arc(fx, y - 86, 16, 0, Math.PI * 2); g.fill(); // 顔（大きめの丸）
      g.fillStyle = W('#141420'); g.beginPath(); g.arc(fx, y - 92, 17, Math.PI, 0); g.fill(); g.fillRect(fx - 17, y - 92, 6, 18); g.fillRect(fx + 11, y - 92, 6, 10); // 前髪と長い横髪
      g.fillStyle = '#141420'; g.fillRect(fx + 2, y - 86, 6, 2); g.fillRect(fx + 9, y - 86, 4, 2); // 切れ長の目（右向き）
      g.fillStyle = '#c0c8d0'; g.fillRect(fx + 16, y - 52, 22, 3); // 短刀
      g.restore();
    };
    if (drawSheet(e, 'boss_ayame', 120, 230, () => e.hp <= 0 ? '倒れ' : st.enemyAct > 0 ? '攻撃' : (shown ? '映る_' : '幕_') + frame2(), 0.8)) { if (e.decoy) for (let i = 0; i < e.decoy; i++) drawSheet(Object.assign({}, e, { id: e.id + '_d' }), 'boss_ayame', 120 - (i ? 90 : -90), 230, () => '幕_' + frame2(), 0.6); return; }
    g.save(); if (e.hp <= 0) g.globalAlpha = Math.max(0, st.ending / 1.6);
    const fl = st.hitFlash[e.id] > 0;
    fig(x, shown ? 1 : 0.45, fl);
    if (e.decoy) for (let i = 0; i < e.decoy; i++) fig(x + (i ? -80 : 80), 0.4 + Math.sin(st.t * 4 + i) * 0.1, false); // 鏡の影
    if (!shown && B.tide === 2) { g.fillStyle = 'rgba(176,42,58,0.55)'; g.fillRect(x - 70, y - 130, 140, 100); } // 満潮：紅の幕が本体の前に浮く
    g.restore();
  }
  // 【仮】染め布の影。絵は第6便 enemy_cloth
  function drawCloth(e) {
    if (drawSheet(e, 'enemy_cloth', 80, 150, () => e.hp <= 0 ? '倒れ' : st.enemyAct > 0 ? '攻撃' : (Bt.stranded(BV.B, e) ? 'しぼむ_' : 'ふくらむ_') + frame2())) return;
    const p = posOf(e), fl = st.hitFlash[e.id] > 0, down = Bt.stranded(BV.B, e), hgt = down ? 40 : 120;
    g.save(); if (e.hp <= 0) g.globalAlpha = Math.max(0, st.ending / 1.6);
    for (let i = 0; i < 2; i++) { const ox = p.x - 20 + i * 36, sw = Math.sin(st.t * 2 + i) * 8; g.fillStyle = fl ? '#fff' : i ? '#2a4aa8' : '#d23a4a'; g.beginPath(); g.moveTo(ox, p.y - hgt); g.quadraticCurveTo(ox + 40 + sw, p.y - hgt / 2, ox + 20 + sw, p.y); g.lineTo(ox - 16 + sw, p.y); g.quadraticCurveTo(ox - 24, p.y - hgt / 2, ox, p.y - hgt); g.fill(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x - 4, p.y - hgt + 26, 7, 0, Math.PI * 2); g.arc(p.x + 20, p.y - hgt + 26, 7, 0, Math.PI * 2); g.fill(); g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(p.x - 1, p.y - hgt + 27, 3, 0, Math.PI * 2); g.arc(p.x + 23, p.y - hgt + 27, 3, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  // 【仮】からくり鼠の群れ。絵は第4便 enemy_rats
  function drawRats(e) {
    if (drawSheet(e, 'enemy_rats', 80, 90, () => e.hp <= 0 ? '倒れ' : st.enemyAct > 0 ? '攻撃' : '群れ_' + frame2())) return;
    const p = posOf(e), fl = st.hitFlash[e.id] > 0;
    g.save(); if (e.hp <= 0) g.globalAlpha = Math.max(0, st.ending / 1.6);
    for (let i = 0; i < 6; i++) {
      const rx = p.x - 60 + (i % 3) * 44 + Math.sin(st.t * 8 + i) * 4, ry = p.y - (i >> 1 & 1 ? 26 : 4) - (i > 2 ? 8 : 0);
      g.fillStyle = fl ? '#fff' : '#b08a3a'; g.beginPath(); g.ellipse(rx, ry - 10, 16, 10, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#6a5222'; g.beginPath(); g.arc(rx - 8, ry, 4, 0, Math.PI * 2); g.arc(rx + 8, ry, 4, 0, Math.PI * 2); g.fill(); // 歯車の車輪
      g.fillStyle = '#e8c040'; g.beginPath(); g.arc(rx + 12, ry - 18, 5, 0, Math.PI * 2); g.fill(); g.fillStyle = '#1a1a1a'; g.fillRect(rx + 16, ry - 13, 3, 3); // 耳と目（右向き）
    }
    g.restore();
  }
  // 【仮】迷い石板（1枚）・碑守（3枚の石板が人の形に組み上がる）。絵は第8便 enemy_slab・boss_himori
  // 碑守：固い時は石板が横に並んで石垣、満潮で浮いて離れ、積み上がりの段の数だけ上に重なる
  function drawSlabs(e) {
    const B = BV.B, sheet = e.id === 'himori' ? 'boss_himori' : 'enemy_slab', open = Bt.stranded(B, e);
    if (drawSheet(e, sheet, e.id === 'himori' ? 120 : 80, e.id === 'himori' ? 230 : 150, () => e.hp <= 0 ? '倒れ' : st.enemyAct > 0 ? '攻撃' : (open ? '浮く_' : '並ぶ_') + frame2(), e.id === 'himori' ? 0.8 : 1)) return;
    const p = posOf(e), fl = st.hitFlash[e.id] > 0, x = p.x, y = p.y;
    g.save(); if (e.hp <= 0) g.globalAlpha = Math.max(0, st.ending / 1.6);
    const slab = (sx, sy, w, h, rot) => { g.save(); g.translate(sx, sy); g.rotate(rot || 0); g.fillStyle = fl ? '#fff' : '#9a968a'; g.fillRect(-w / 2, -h, w, h); g.fillStyle = '#c8c4b6'; g.fillRect(-w / 2, -h, w, 4); g.fillStyle = '#c83a30'; for (let k = 0; k < 5; k++) g.fillRect(-w / 2 + 6, -h + 12 + k * 14, w - 12, 3); g.restore(); };
    if (e.id === 'sekiban') { slab(x, y - (open ? Math.sin(st.t * 2) * 3 : 0), 46, 110, open ? Math.sin(st.t) * 0.06 : 0); if (open) { g.fillStyle = 'rgba(60,120,130,0.4)'; g.fillRect(x - 23, y - 110, 46, 110); } g.restore(); return; }
    if (!open) { for (let i = 0; i < 3; i++) slab(x - 54 + i * 54, y, 50, 120); g.fillStyle = '#ffe080'; g.fillRect(x - 6, y - 96, 12, 6); } // 石垣（真ん中に光る目）
    else {
      for (let i = 0; i < 3; i++) slab(x - 70 + i * 70, y - 20 - Math.sin(st.t * 1.6 + i) * 8, 46, 100, Math.sin(st.t + i) * 0.12); // 浮いて離れる
      for (let k = 0; k < (e.stack || 0); k++) slab(x + Math.sin(st.t * 3 + k) * (3 + k * 2), y - 130 - k * 42, 60, 40, Math.PI / 2 * 0 + Math.sin(st.t * 2 + k) * 0.08); // 積み上がり
    }
    g.restore();
  }
  // 【仮】測水寮の水兵（浮き盾）・寮長アザミ・古の調律機・塩熱の心臓。本番の絵は Codex に頼む（request_10）
  function drawLateBoss(e) {
    const B = BV.B, p = posOf(e), out = Bt.stranded(B, e), fl = st.hitFlash[e.id] > 0, x = p.x, y = p.y, E = TG.ENEMIES[e.id];
    g.save(); if (e.hp <= 0) g.globalAlpha = Math.max(0, st.ending / 1.6);
    if (e.id === 'keibi') {
      g.fillStyle = fl ? '#fff' : '#3a5a8a'; g.fillRect(x - 22, y - 96, 44, 70); g.fillStyle = '#e8d8c0'; g.beginPath(); g.arc(x, y - 112, 16, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2a3a6a'; g.fillRect(x - 18, y - 130, 36, 10); g.fillStyle = '#2a2a2a'; g.fillRect(x - 16, y - 26, 12, 26); g.fillRect(x + 4, y - 26, 12, 26);
      g.strokeStyle = '#c8c8d0'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 30, y - 150); g.lineTo(x + 30, y); g.stroke(); // 槍
      const sy = out ? y - 40 : y - 90 + Math.sin(st.t * 2) * 3; g.fillStyle = out ? '#7a7a80' : '#c8d8e8'; g.fillRect(x - 56, sy, 30, 56); g.fillStyle = '#2a3a6a'; g.fillRect(x - 46, sy + 18, 10, 10); // 浮き盾（水が引くと下がる）
    } else if (e.id === 'azami') {
      g.fillStyle = fl ? '#fff' : '#2a2a3a'; g.beginPath(); g.moveTo(x - 30, y); g.lineTo(x - 18, y - 110); g.lineTo(x + 18, y - 110); g.lineTo(x + 30, y); g.fill(); // 長い上着
      g.fillStyle = '#e8d8c8'; g.beginPath(); g.arc(x, y - 126, 17, 0, Math.PI * 2); g.fill(); g.fillStyle = '#8a8a90'; g.fillRect(x - 18, y - 146, 36, 12); g.fillRect(x + 8, y - 140, 10, 26); // 灰の髪
      g.fillStyle = '#e8e8e8'; g.fillRect(x - 36, y - 80, 10, 12); g.fillRect(x + 26, y - 80, 10, 12); // 薄い手袋
      g.fillStyle = 'rgba(240,240,250,0.8)'; for (let i = 0; i < 5; i++) { const a = st.t * 1.5 + i * 1.25; g.fillRect(x + Math.cos(a) * 60 - 6, y - 90 + Math.sin(a) * 30, 12, 15); } // 舞う帳簿の頁
      if (!out) { g.fillStyle = 'rgba(90,160,220,0.25)'; g.fillRect(x - 70, y - 170, 140, 170); } // 水の壁
    } else if (e.id === 'choritsu') {
      g.fillStyle = fl ? '#fff' : '#5a625a'; g.fillRect(x - 60, y - 170, 120, 150); g.fillStyle = '#3a6a4a'; g.fillRect(x - 60, y - 170, 120, 14);
      g.fillStyle = '#4a524a'; g.fillRect(x - 90, y - 140, 30, 100); g.fillRect(x + 60, y - 140, 30, 100); g.fillRect(x - 50, y - 20, 36, 20); g.fillRect(x + 14, y - 20, 36, 20);
      const lockY = [y - 60, y - 95, y - 130][e.lock], col = out ? '#ff8a5a' : '#8ae0ff';
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + st.t * (out ? 3 : 0.5); g.fillStyle = col; g.fillRect(x + Math.cos(a) * 34 - 4, y - 95 + Math.sin(a) * 34 - 4, 8, 8); } // 七つの錠
      g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 56, lockY); g.lineTo(x + 56, lockY); g.stroke(); // 錠を合わせた水位の線
      g.fillStyle = '#ffd070'; g.fillRect(x - 24, y - 150, 12, 8); g.fillRect(x + 12, y - 150, 12, 8);
    } else if (e.id === 'shinzo') {
      const k = 1 + Math.sin(st.t * 4) * 0.08, weak = E.weakCycle[e.weakI % E.weakCycle.length];
      g.translate(x, y - 110); g.scale(k, k);
      g.fillStyle = fl ? '#fff' : out ? '#ff6a4a' : '#a02a24'; g.beginPath(); g.moveTo(0, -100); g.lineTo(70, -10); g.lineTo(40, 90); g.lineTo(-40, 90); g.lineTo(-70, -10); g.fill();
      g.fillStyle = out ? '#ffe0a0' : '#ff8060'; g.beginPath(); g.moveTo(0, -60); g.lineTo(30, 0); g.lineTo(0, 60); g.lineTo(-30, 0); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = st.t + i; g.beginPath(); g.arc(0, 0, 100 + i * 6, a, a + 0.6); g.stroke(); } // 渦巻く残像
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = ['#e8a060', '#cfe3e8', '#6ac0f0'][weak]; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillText('弱い水位：' + TG.TIDE_NAMES[weak], x, y - 250);
    } else if (e.id === 'zankyo') { // 【仮】潮守の残響：青白く透ける老いた潮守。手に長い測り竿、足もとに三本の潮位線
      const bob = Math.sin(st.t * 1.6) * 4, a = out ? 0.95 : 0.6;
      const gl = g.createRadialGradient(x, y - 90, 0, x, y - 90, 130); gl.addColorStop(0, `rgba(170,215,255,${out ? 0.45 : 0.25})`); gl.addColorStop(1, 'rgba(170,215,255,0)'); g.fillStyle = gl; g.fillRect(x - 130, y - 220, 260, 260);
      g.globalAlpha *= a;
      g.fillStyle = fl ? '#fff' : '#8fb4cc'; g.beginPath(); g.moveTo(x - 34, y + bob * 0.3); g.lineTo(x - 22, y - 112 + bob); g.lineTo(x + 22, y - 112 + bob); g.lineTo(x + 34, y + bob * 0.3); g.fill(); // 長い外套
      g.fillStyle = '#d8e8f4'; g.beginPath(); g.arc(x, y - 128 + bob, 17, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#5a7a96'; g.beginPath(); g.arc(x, y - 130 + bob, 21, Math.PI * 1.05, Math.PI * 1.95); g.lineTo(x + 22, y - 112 + bob); g.lineTo(x - 22, y - 112 + bob); g.fill(); // 古い潮守の頭巾
      g.fillStyle = '#1e2e3e'; g.fillRect(x - 8, y - 128 + bob, 4, 3); g.fillRect(x + 4, y - 128 + bob, 4, 3); // 細い目
      g.fillStyle = '#f4f8fc'; g.beginPath(); g.moveTo(x - 12, y - 120 + bob); g.quadraticCurveTo(x, y - 76 + bob, x + 12, y - 120 + bob); g.fill(); // 白いひげ
      g.strokeStyle = '#e8d8a0'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 40, y - 190 + bob); g.lineTo(x + 40, y + 4); g.stroke(); // 測り竿
      for (let i = 0; i < 9; i++) { g.fillStyle = '#e8d8a0'; g.fillRect(x + 36, y - 180 + i * 20 + bob, 8, 2); }
      g.globalAlpha = 1;
      const ph = e.phase || 0, col = ['#8ae0ff', '#ffd27a', '#9ac8f0'][ph];
      [y - 30, y - 60, y - 90].forEach((ly, i) => { g.strokeStyle = (ph === 0 && e.lock === i) || (ph === 1 && E.weakCycle[e.weakI % 3] === i) || (ph === 2 && i === 0) ? col : 'rgba(255,255,255,0.18)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 70, ly); g.lineTo(x + 70, ly); g.stroke(); });
      // いまの試練は予告の欄の（ ）に出す（ここに字を書くと予告の欄に隠れる）
    }
    g.restore();
  }
  // 【仮】配管蛇。絵は第9便 enemy_haikan。熱い時は赤く、冷えると灰色に縮む
  function drawSnake(e) {
    const B = BV.B, cold = Bt.stranded(B, e);
    if (drawSheet(e, 'enemy_haikan', 80, 150, () => e.hp <= 0 ? '倒れ' : st.enemyAct > 0 ? '攻撃' : (cold ? '冷え_' : '熱い_') + frame2())) return;
    const p = posOf(e), fl = st.hitFlash[e.id] > 0;
    g.save(); if (e.hp <= 0) g.globalAlpha = Math.max(0, st.ending / 1.6);
    for (let i = 0; i < 10; i++) { const a = st.t * (cold ? 1 : 3) + i * 0.6; g.fillStyle = fl ? '#fff' : cold ? (i % 2 ? '#6a7074' : '#8a9094') : (i % 2 ? '#a04a20' : '#e86a30'); g.beginPath(); g.arc(p.x - 40 + i * 9, p.y - 20 - Math.sin(a) * 14 - i * 6, 12 - i * 0.5, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#ffd070'; g.fillRect(p.x + 46, p.y - 92, 6, 6);
    g.restore();
  }
  // 【仮】暴走熱機関カマド。絵は第9便 boss_kamado（240×240、基準点 (120,230)）。熱で焚き口が明るく、ひびが入ると青白い割れ目
  function drawKamado(e) {
    const B = BV.B, cr = Bt.stranded(B, e), heat = e.heat || 0;
    if (drawSheet(e, 'boss_kamado', 120, 230, () => e.hp <= 0 ? '倒れ' : st.enemyAct > 0 ? '攻撃' : (cr ? 'ひび_' : '燃える_') + frame2(), 0.8)) return;
    const p = posOf(e), fl = st.hitFlash[e.id] > 0, x = p.x, y = p.y;
    g.save(); if (e.hp <= 0) g.globalAlpha = Math.max(0, st.ending / 1.6);
    g.fillStyle = fl ? '#fff' : '#4a4440'; g.beginPath(); g.ellipse(x, y - 70, 70, 74, 0, 0, Math.PI * 2); g.fill(); // 丸い釜
    g.fillStyle = '#6a625a'; g.fillRect(x - 74, y - 20, 148, 20); g.fillStyle = '#2a2420'; g.fillRect(x + 20, y - 176, 22, 50); // 台と煙突
    const k = 0.5 + Math.sin(st.t * 6) * 0.2 + heat * 0.15; g.fillStyle = `rgba(255,${100 + heat * 40},40,${Math.min(1, k)})`; g.fillRect(x - 30, y - 70, 60, 34); // 焚き口
    g.fillStyle = '#ffd070'; g.fillRect(x - 20, y - 112, 12, 8); g.fillRect(x + 8, y - 112, 12, 8); // 目のような覗き窓
    if (cr) { g.strokeStyle = '#cfe3ff'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 40, y - 120); g.lineTo(x - 10, y - 90); g.lineTo(x - 26, y - 60); g.moveTo(x + 30, y - 130); g.lineTo(x + 14, y - 96); g.stroke(); }
    g.fillStyle = 'rgba(240,240,240,0.5)'; for (let i = 0; i < 3 + heat; i++) { const kk = (st.t * 0.6 + i / (3 + heat)) % 1; g.beginPath(); g.arc(x + 31 + Math.sin(i) * 6, y - 180 - kk * 60, 8 + kk * 10, 0, Math.PI * 2); g.fill(); } // 煙
    g.restore();
  }
  function drawFlood() { // 詰所の前の水（人物の足元を隠す）
    if (EN().stage === 'kokuso' && BV.B.tide === 0 && !BV.B.gasBurnt) { // 干潮：床に黄色い腐れのガス
      g.fillStyle = 'rgba(200,190,80,0.35)'; g.fillRect(0, 230, VW, 70);
      g.fillStyle = 'rgba(220,210,110,0.3)'; for (let i = 0; i < 10; i++) { const k = (st.t * 0.3 + i / 10) % 1; g.beginPath(); g.ellipse((i * 67 + st.t * 12) % VW, 290 - k * 50, 30, 10, 0, 0, Math.PI * 2); g.fill(); }
    }
    if (st.fire > 0) { g.fillStyle = `rgba(255,140,40,${0.45 * Math.min(1, st.fire)})`; g.fillRect(0, 200, VW, 100); } // 火がついた
    const wy = Math.round(st.waterY); if (wy >= 300) return;
    const kz = EN().stage === 'kazari';
    const ks = EN().stage === 'kokuso', or = EN().stage === 'ori', hs = EN().stage === 'hi', rs = EN().stage === 'ro';
    const late = { shio: '堀の水_', ishi: '礎の淵_', gaiwa: '外海_' }[EN().stage];
    g.save(); g.globalAlpha = 0.6; tilePat(late ? late + TG.TIDE_NAMES[BV.B.tide] : rs ? '煮え湯_' + TG.TIDE_NAMES[BV.B.tide] : hs ? '碑の深み_' + TG.TIDE_NAMES[BV.B.tide] : or ? '染料の池_藍_' + TG.TIDE_NAMES[BV.B.tide] : ks ? (BV.B.tide === 2 ? '溜め池_満潮' : '溜め池_平潮') : kz ? (BV.B.tide === 2 ? '水路_満潮' : '水路_平潮') : BV.B.tide === 2 ? '運河_満潮' : '運河_平潮', 0, wy, VW, 300 - wy); g.restore();
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(0, wy, VW, 2);
  }
  function drawBoss(e) {
    if (e.hp <= 0 && st.ending <= 0) return;
    if (EN().stage === 'guard') return drawKuzuha(e);
    if (e.id === 'haguruma') return drawHaguruma(e);
    if (e.id === 'rats') return drawRats(e);
    if (TG.enemyPortrait && TG.enemyPortrait(g,e,posOf(e),st.t,Bt.stranded(BV.B,e),st.hitFlash[e.id]>0,st.enemyAct>0,e.hp<=0?Math.max(0,st.ending/1.6):1)) return;
    if (e.id === 'muro') return drawMuro(e);
    if (e.id === 'ayame') return drawAyame(e);
    if (e.id === 'nunokage') return drawCloth(e);
    if (e.id === 'sekiban' || e.id === 'himori') return drawSlabs(e);
    if (e.id === 'haikan') return drawSnake(e);
    if (e.id === 'kamado') return drawKamado(e);
    if (e.id === 'keibi' || e.id === 'azami' || e.id === 'choritsu' || e.id === 'shinzo' || e.id === 'zankyo') return drawLateBoss(e);
    const B = BV.B, p = posOf(e), out = Bt.stranded(B, e), bob = Math.sin(st.t * 2) * (out ? 1 : 3);
    const x = p.x, y = p.y + bob, wy = st.waterY, fl = st.hitFlash[e.id] > 0;
    g.save();
    if (e.hp <= 0) g.globalAlpha = Math.max(0, st.ending / 1.6);
    if (!out) { g.beginPath(); g.rect(0, 0, 420, wy + 2); g.clip(); } // 水の中は水面より上だけ見える
    const sh = window.TM && TM.SHEETS.boss_canal, im = TG.draw.img.boss_canal;
    if (sh && im) { // 本番の絵（第3便）
      const cell = e.hp <= 0 ? '倒れ' : st.enemyAct > 0 ? '攻撃' : (out ? '打ち上がり_' : '水中_') + (((st.t * 2) | 0) % 2 + 1);
      const i = sh.cells.indexOf(cell);
      if (fl && (st.t * 30 | 0) % 2) g.globalAlpha *= 0.5;
      g.drawImage(im, (i % sh.cols) * sh.cw, Math.floor(i / sh.cols) * sh.ch, sh.cw, sh.ch, x - 160, y - 150, sh.cw, sh.ch);
      g.restore();
      if (!out) { g.fillStyle = 'rgba(20,40,50,0.35)'; g.beginPath(); g.ellipse(x, wy + 30, 120, 26, 0, 0, Math.PI * 2); g.fill(); }
      return;
    }
    // 【仮】右向きにするため左右を反転して描く（仲間は右にいる）
    g.translate(x, 0); g.scale(-1, 1); g.translate(-x, 0);
    const body = fl ? '#ffffff' : '#4d4a34', belly = fl ? '#ffffff' : '#8b8456';
    g.fillStyle = body; g.beginPath(); g.ellipse(x, y - 40, 100, 46, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(x + 80, y - 50); g.lineTo(x + 150, y - 85); g.lineTo(x + 150, y - 10); g.closePath(); g.fill(); // 尾
    g.fillStyle = belly; g.beginPath(); g.ellipse(x - 10, y - 18, 80, 18, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2e2b1e'; g.beginPath(); g.ellipse(x - 70, y - 26, 26, 9, 0.1, 0, Math.PI * 2); g.fill(); // 口
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 62, y - 62, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(x - 64, y - 62, 3.5, 0, Math.PI * 2); g.fill();
    g.strokeStyle = fl ? '#fff' : '#2e2b1e'; g.lineWidth = 4; g.lineCap = 'round'; // ひげ
    for (const [dy, sw] of [[-30, 1], [-22, -1]]) { g.beginPath(); g.moveTo(x - 88, y + dy); g.quadraticCurveTo(x - 140, y + dy + 30 * sw + Math.sin(st.t * 3) * 8, x - 175, y + dy + 10 * sw); g.stroke(); }
    // 塩の結晶（熱で光る）
    const glow = out && B.tide === 0 ? 1 : 0.5;
    for (const [dx, dy] of [[-20, -70], [10, -78], [40, -66], [-5, -55], [60, -50]]) {
      g.fillStyle = `rgba(255,${150 + Math.sin(st.t * 4 + dx) * 40 | 0},80,${glow})`; g.beginPath(); g.moveTo(x + dx, y + dy - 7); g.lineTo(x + dx + 5, y + dy); g.lineTo(x + dx, y + dy + 6); g.lineTo(x + dx - 5, y + dy); g.fill();
    }
    g.restore();
    if (!out) { g.fillStyle = 'rgba(20,40,50,0.35)'; g.beginPath(); g.ellipse(x, wy + 30, 120, 26, 0, 0, Math.PI * 2); g.fill(); } // 水の中の影
  }
  // 【仮】キリキリ：真鍮のからくり鳥。仲間の上をふわふわ飛ぶ。動く時は敵へ飛びこむ
  function drawPet() {
    const B = BV.B, P = B.pet, k = Math.max(0, st.petAct || 0) / 0.6, dash = Math.sin(k * Math.PI);
    const x = 385 - dash * 150, y = 205 + Math.sin(st.t * 3) * 6 - dash * 20, fl = Math.sin(st.t * 18);
    g.save(); g.translate(x, y);
    g.fillStyle = '#c89a40'; g.beginPath(); g.ellipse(0, 0, 13, 9, 0, 0, Math.PI * 2); g.fill();        // 胴
    g.beginPath(); g.arc(-11, -7, 7, 0, Math.PI * 2); g.fill();                                         // 頭
    g.fillStyle = '#7a5a2a'; g.beginPath(); g.moveTo(-17, -8); g.lineTo(-25, -5); g.lineTo(-17, -4); g.fill(); // くちばし
    g.fillStyle = '#111'; g.fillRect(-13, -9, 2, 2);
    g.fillStyle = '#e8d090'; for (let i = 0; i < P.lv; i++) { g.beginPath(); g.moveTo(2, -4); g.lineTo(10 + i * 4, -16 - fl * 6); g.lineTo(14 + i * 4, -6); g.fill(); } // 羽根（数＝強さ）
    g.strokeStyle = '#7a5a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(12, 0); g.lineTo(22, 4); g.stroke(); // 尾
    g.restore();
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - 16, y + 16, 32 * Math.min(1, P.gauge / 100), 3);  // お供の時間
  }
  function drawAlly(a) {
    const fr = TG.draw.walk[TG.FIGHTERS[a.id].sheet], p = posOf(a);
    g.save();
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(p.x, p.y, 20, 5, 0, 0, Math.PI * 2); g.fill();
    if (a.hp <= 0) { g.globalAlpha = 0.6; g.translate(p.x, p.y - 12); g.rotate(-Math.PI / 2); g.translate(-p.x, -(p.y - 12)); }
    else if (st.hitFlash[a.id] > 0 && (st.t * 30 | 0) % 2) g.globalAlpha = 0.4;
    const f = fr ? fr[3 + ((a.gauge >= 100 || st.lunge[a.id] > 0) ? ((st.t * 6 | 0) % 2 ? 0 : 2) : 1)] : null;
    if (f) g.drawImage(f, p.x - 32, p.y - 92, 64, 96);
    g.restore();
    if (a.wet) { T('湿' + a.wet, p.x + 18, p.y - 96, 10, '#8fc3ff'); }
  }
  function drawHud() {
    const B = BV.B, n = B.allies.length, cw = 616 / n;
    box(8, 304, 624, 52);
    B.allies.forEach((a, i) => { // 人数で列の幅を分ける（2人・3人）
      const x = 18 + i * cw, w = cw - 20, y = 310, on = st.asking === a.id;
      if (on) { g.fillStyle = 'rgba(232,217,168,0.2)'; g.fillRect(x - 6, y - 4, w + 12, 44); }
      T(a.name, x, y, 13, a.hp <= 0 ? '#ff9a84' : on ? '#ffe9a8' : '#fffaf0');
      T(a.hp + '/' + a.mhp, x + w, y, 12, a.hp < a.mhp * 0.3 ? '#ff9a84' : '#fffaf0', 'right');
      g.fillStyle = '#222'; g.fillRect(x, y + 18, w, 6); g.fillStyle = a.hp < a.mhp * 0.3 ? '#e05050' : '#5ccf7a'; g.fillRect(x, y + 18, w * a.hp / a.mhp, 6);
      T('ATB', x, y + 27, 9, '#9fb3bb');
      g.fillStyle = '#222'; g.fillRect(x + 26, y + 29, w - 26, 7);
      const gv = Math.max(0, a.gauge) / 100; g.fillStyle = gv >= 1 ? ((st.t * 4 | 0) % 2 ? '#ffe066' : '#fff4b0') : '#d9a441'; g.fillRect(x + 26, y + 29, (w - 26) * gv, 7);
      if (a.gauge < 0) { g.fillStyle = 'rgba(120,120,255,0.6)'; g.fillRect(x + 26, y + 29, (w - 26) * (-a.gauge / 100), 7); }
    });
  }
  function drawForecast() {
    const B = BV.B, e = Bt.alive(B.enemies)[0];
    box(8, 8, 396, 82);
    T('水位', 16, 14, 11, '#e8d9a8');
    const cols = ['#d9c28a', '#7cc6d6', '#3f86d8'];
    for (let i = 0; i < 3; i++) { const on = B.tide === i; g.fillStyle = on ? cols[i] : 'rgba(255,255,255,0.12)'; g.fillRect(46 + i * 46, 13, 42, 14); T(TG.TIDE_NAMES[i], 67 + i * 46, 14, 11, on ? '#10202a' : '#9fb3bb', 'center'); }
    if (e) {
      T(e.name, 196, 14, 12, '#fffaf0');
      g.font = 'bold 12px sans-serif'; const bx = Math.max(264, 204 + g.measureText(e.name).width), bw = 396 - bx; // 名前の長さに合わせて体力の棒を置く
      g.fillStyle = '#222'; g.fillRect(bx, 16, bw, 8); g.fillStyle = '#e07a3a'; g.fillRect(bx, 16, bw * e.hp / e.mhp, 8);
      const f = Bt.forecast(B);
      T('次の行動 ▶ ' + f.lines[0], 16, 32, 12, '#ffd27a');
      T(f.lines[1], 16, 50, 11, '#cfe3e8'); T(f.lines[2], 16, 66, 11, '#cfe3e8');
      g.fillStyle = '#222'; g.fillRect(16, 84, 380, 3); g.fillStyle = '#e07a3a'; g.fillRect(16, 84, 380 * Math.max(0, e.gauge) / 100, 3);
    }
  }
  function drawCutin() {
    const c = st.cutin; if (!c) return;
    const k = c.t / c.dur;
    g.fillStyle = `rgba(5,15,25,${Math.min(0.75, k * 4)})`; g.fillRect(0, 0, VW, VH);
    const slide = Math.min(1, k * 3);
    const three = c.who.length >= 3, four = c.who.length >= 4, BAND = { toono: 'rgba(120,210,200,0.85)', shiki: 'rgba(255,170,110,0.85)', yomi: 'rgba(150,160,255,0.85)', genba: 'rgba(215,120,95,0.85)' };
    c.who.forEach((id, i) => { // 2人は上下、3人は3段、4人は4段（下の技の名前に重ならない）。左右から交互に滑りこむ
      const right = i % 2 === 1, y = four ? 14 + i * 66 : three ? 24 + i * 92 : 70 + i * 110, hgt = four ? 58 : three ? 80 : 100, fs = four ? 58 : three ? 80 : 96;
      const x = right ? VW - slide * 330 : -330 + slide * 330;
      g.fillStyle = BAND[id] || 'rgba(200,200,200,0.85)';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 330, y - 16); g.lineTo(x + 330, y + hgt - 20); g.lineTo(x, y + hgt); g.fill();
      const sh = TM.SHEETS[TG.FIGHTERS[id].face], im = TG.draw.img[TG.FIGHTERS[id].face];
      if (sh && im) { const n = Math.max(0, sh.cells.indexOf('真剣')); g.drawImage(im, (n % sh.cols) * sh.cw, Math.floor(n / sh.cols) * sh.ch, sh.cw, sh.ch, x + (right ? 20 : 230), y - 6, fs, fs); }
      T(TG.FIGHTERS[id].name, x + (right ? 130 : 40), y + hgt / 2 - 14, 20, '#10202a');
    });
    if (k > 0.35) {
      const a = Math.min(1, (k - 0.35) * 4);
      g.save(); g.globalAlpha = a;
      T(c.name, VW / 2, 300, 30, '#fff4d6', 'center');
      g.restore();
    }
    if (k > 0.55 && k < 0.7) { g.fillStyle = `rgba(255,255,255,${(0.7 - k) * 6})`; g.fillRect(0, 0, VW, VH); }
    if (c.skippable) T('Z：早送り', VW - 10, VH - 18, 10, '#cfe3e8', 'right');
  }
  BV.draw = function (gg) {
    g = gg; const B = BV.B; if (!B) return;
    g.save();
    if (st.shake > 0) g.translate((Math.random() - 0.5) * 8 * st.shake / 0.4, (Math.random() - 0.5) * 6 * st.shake / 0.4);
    drawStage();
    for (const e of B.enemies) drawBoss(e);
    if (EN().stage === 'kokuso' && B.tide === 2) for (const a of B.allies) { const p = posOf(a); g.fillStyle = '#7a6a4a'; g.beginPath(); g.ellipse(p.x, p.y + 2, 26, 8, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#d8d0c0'; g.fillRect(p.x - 10, p.y - 1, 6, 3); g.fillRect(p.x + 6, p.y + 2, 5, 3); } // 満潮：浮いたサイロの蓋の上に立つ
    for (const a of B.allies) drawAlly(a);
    if (B.pet) drawPet(); // 隠しキャラ キリキリ（お供）
    if (B.wall) { const w = Bt.get(B, B.wall); if (w && w.hp > 0) { const p = posOf(w); g.strokeStyle = `rgba(255,220,160,${0.5 + 0.3 * Math.sin(st.t * 8)})`; g.lineWidth = 3; g.beginPath(); g.arc(p.x - 30, p.y - 48, 40, Math.PI * 0.6, Math.PI * 1.4); g.stroke(); } } // 圧力壁の湯気の盾
    if (EN().stage === 'guard' || EN().stage === 'kazari' || EN().stage === 'kokuso' || EN().stage === 'ori' || EN().stage === 'hi' || EN().stage === 'ro' || EN().stage === 'shio' || EN().stage === 'ishi' || EN().stage === 'gaiwa') drawFlood();
    if (st.mirror) { g.fillStyle = `rgba(200,230,255,${0.12 + Math.sin(st.t * 4) * 0.05})`; g.fillRect(0, 230, VW, 70); } // 水鏡
    for (const f of st.fx) {
      const F = fxImg[f.k], i = Math.min(F.n - 1, Math.floor(f.t / f.dur * F.n)), w = F.fw * f.scale * 0.5, h = F.fh * f.scale * 0.5;
      g.drawImage(F.im, i * F.fw, 0, F.fw, F.fh, f.x - w / 2, f.y - h / 2, w, h);
    }
    for (const x of st.texts) { if (x.t < 0) continue; g.save(); g.globalAlpha = Math.min(1, 2.4 - x.t * 2); T(x.text, x.x, x.y - x.t * 24, x.size, x.color, 'center'); g.restore(); }
    g.restore();
    drawForecast(); drawHud();
    drawCfx(); // 連携の大技は予告欄・体力欄の上に重ねる（全画面の見せ場）
    if (st.banner) { g.font = 'bold 15px sans-serif'; const w = g.measureText(st.banner.text).width + 40; box((VW - w) / 2, 100, w, 30); T(st.banner.text, VW / 2, 107, 15, '#fffaf0', 'center'); }
    if (st.flash > 0) { g.fillStyle = `rgba(255,255,255,${st.flash})`; g.fillRect(0, 0, VW, VH); }
    drawCutin();
  };
  BV.state = st;
})();
