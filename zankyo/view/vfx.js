// 攻撃と魔法の演出（作成中）。見本＝コンセプトアート 09_fx_physical_fire / 10_fx_magic / 11_fx_chain_explosion.mp4
// ルールの出来事（ev）を読み、時間差をつけて光・粒・衝撃波を出す。ゲームの結果は変えない（見た目だけ）。
// 座標：x,y はマス単位（整数＝マスの左上）。粒は世界のドット単位。描くときに画面へ直す。
(function () {
  const EG = window.EG = window.EG || {};
  const TS = 16;
  const X = EG.VFX = { list: [], parts: [], max: 500, hold: new Map() };
  const R = Math.random;
  const C = {
    white: '#fff0c8', gold: '#ffd24a', amber: '#ffb04a', fire: '#ff6a1a', blood: '#6a2020', blood2: '#a0302a',
    water: '#4aa3ff', water2: '#9fd8ff', ice: '#9fe6ff', thunder: '#ffe14a', spirit: '#b48cff', smoke: '#1d1a22', oil: '#0b0a0c',
  };
  // 光の球の色の組（うまくいった光の球を、属性や場面ごとに使い回す）
  const PAL = {
    blue: { deep: '#2a5aa0', mid: '#4aa3ff', light: '#9fe6ff', ring: '#e8f6ff', spark: ['#9fe6ff', '#4aa3ff', '#ffffff', '#b48cff'] },
    fire: { deep: '#a0302a', mid: '#ff6a1a', light: '#ffb04a', ring: '#fff0c8', spark: ['#ff6a1a', '#ffb04a', '#ffd24a', '#fff0c8'] },
    spirit: { deep: '#3a2a6a', mid: '#b48cff', light: '#d8c8ff', ring: '#f0e8ff', spark: ['#b48cff', '#d8c8ff', '#ffffff', '#9fe6ff'] },
    blood: { deep: '#3a1414', mid: '#a0302a', light: '#ff5a4a', ring: '#ffb0a0', spark: ['#a0302a', '#ff5a4a', '#ff3a2a', '#fff0c8'] },
    gold: { deep: '#7a5a2a', mid: '#c8a040', light: '#ffd24a', ring: '#fff0c8', spark: ['#ffd24a', '#c8a040', '#fff0c8', '#ffffff'] },
    ice: { deep: '#2a5aa0', mid: '#9fe6ff', light: '#cfefff', ring: '#ffffff', spark: ['#9fe6ff', '#ffffff', '#cfefff', '#4aa3ff'] },
    earth: { deep: '#4a3420', mid: '#b08450', light: '#e0c090', ring: '#fff0c8', spark: ['#b08450', '#e0c090', '#6b5a48', '#fff0c8'] },
    poison: { deep: '#2a4a14', mid: '#8ac83a', light: '#c8f07a', ring: '#f0ffd0', spark: ['#8ac83a', '#c8f07a', '#b48cff', '#f0ffd0'] },
  };
  X.PAL = PAL;
  const ELC = { fire: '#ff6a1a', ice: '#9fe6ff', thunder: '#ffe14a', spirit: '#b48cff', earth: '#b08450', water: '#4aa3ff' };
  const ELP = { fire: 'fire', ice: 'ice', thunder: 'gold', spirit: 'spirit', earth: 'earth', water: 'blue' };
  function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')'; }
  const cen = (p) => [p[0] + 0.5, p[1] + 0.5];
  const DIRV = () => EG.DIRS;

  // ---------- 置く ----------
  function add(kind, delay, life, o) { const f = Object.assign({ kind, t: -delay, life, started: false }, o); X.list.push(f); return f; }
  // 粒：world px。mode 'add'＝光る（加算）、'norm'＝煙・血など
  function part(o) {
    if (X.parts.length >= X.max) return;
    X.parts.push(Object.assign({ t: -(o.delay || 0), life: 500, vx: 0, vy: 0, g: 0, drag: 0, size: 1, grow: 0, mode: 'add', col: C.amber, a: 1 }, o));
  }
  function burst(wx, wy, n, o) {
    for (let i = 0; i < n; i++) {
      const a = (o.ang != null ? o.ang + (R() - 0.5) * (o.spread || 1) : R() * Math.PI * 2), sp = (o.sp || 60) * (0.4 + R() * 0.8);
      part(Object.assign({}, o, { x: wx + (R() - 0.5) * (o.jit || 2), y: wy + (R() - 0.5) * (o.jit || 2), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * (o.flat || 1) + (o.up ? -o.up * (0.5 + R()) : 0), life: (o.life || 500) * (0.6 + R() * 0.6), col: Array.isArray(o.col) ? o.col[(R() * o.col.length) | 0] : o.col }));
    }
  }
  const W = (tile) => (tile + 0.5) * TS; // マスの中心 → world px

  // ---------- 出来事から演出を作る ----------
  // 各出来事に e._d（文字を出すまでの遅れ ms）をつける。m1 の show() がそれを使う。
  X.spawn = function (ev, S, prevTerrain) {
    let tl = 0;            // 時間の流れ（前の技が当たってから次へ）
    let tileDelay = {};    // そのマスに技が届く時刻
    let chainBase = null;  // 連鎖爆炎の始まり
    let last = 0;
    const key = (p) => p[0] + ',' + p[1];
    const at = (p, fallback) => (p && tileDelay[key(p)] != null ? tileDelay[key(p)] : fallback);
    const first = {}; // マスに最初に届く時刻
    const seenFirst = () => { for (const k in tileDelay) if (first[k] == null) first[k] = tileDelay[k]; };
    for (const e of ev) {
      seenFirst();
      switch (e.t) {
        case 'card': { const r = cardFx(e, tl, tileDelay); last = r.impact; tl = r.end; break; }
        case 'attack': {
          if (!e.from || !e.to) break;
          if (e.id === 'p') slash(e.from, e.to, tl, 1); else { let t = tl; if (e.lantern) { add('glow', t, 240, { at: e.from, col: '#ffb04a', r: 22 }); t += 140; } claw(e.from, e.to, t); if (e.claw2) claw(e.from, e.to, t + 90); tl = t; } // ランタン打ち＝明滅の後に、二本爪＝2回
          last = tl + 70; tl += 160; break;
        }
        case 'moved':
          if (e.blink) afterimage(e.from, e.to, Math.max(0, last - 120));
          if (e.id === 'p' && S && S.inv && S.inv.echo >= 60) burst(W(e.from[0]), W(e.from[1]) + 2, Math.min(8, 2 + (S.inv.echo / 40) | 0), { delay: 0, col: ['#4aa3ff', '#9fe6ff'], sp: 8, up: 6, g: -10, life: 520 }); // 残響の尾：多く持つほど
          if (e.knocked) dust(e.from, last, 3);
          if (e.pulled) { const f = X.list.find(f => f.kind === 'chain' && !f.victim); if (f) { f.victim = e.id; f.vfrom = e.from; f.vto = e.to; } }
          break;
        case 'reaction': {
          let d;
          if (e.kind === 'explosion') {
            if (chainBase == null || e.depth === 0) chainBase = at(e.at, last);
            d = chainBase + e.depth * 130;
            explosion(e.at, d);
            for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) tileDelay[(e.at[0] + ox) + ',' + (e.at[1] + oy)] = d;
          } else {
            d = at(e.at, last);
            if (e.kind === 'electrocute') electrocute(e.cells || [e.at], d);
            else if (e.kind === 'freeze') frost(e.at, d, 10);
            else if (e.kind === 'steam' || e.kind === 'melt' || e.kind === 'extinguish') puff(e.at, d, '#c9c4bc', 5);
            else if (e.kind === 'toxic') puff(e.at, d, '#8ac83a', 6);
            else if (e.kind === 'flood') splash(e.at, d, 0.6);
            else if (e.kind === 'spread') flame(e.at, d, 0.6);
            else if (e.kind === 'sparkrun') { electrocute(e.cells || [e.at], d); for (const c of (e.cells || [])) puff(c, d + 60, '#1d1a22', 1); } // 油の上を走る火花と黒い煙
            else if (e.kind === 'toxicburst') { X.pulse(e.at, d, { pal: 'poison', sc: 0.4 }); puff(e.at, d, '#8ac83a', 6); }
            else if (e.kind === 'rain') { for (let i = 0; i < 14; i++) part({ delay: d + i * 25, x: W(e.at[0]) + (R() - 0.5) * 30, y: W(e.at[1]) - 30, vx: 0, vy: 160, life: 200, col: C.water2 }); splash(e.at, d + 200, 0.6); }
            else if (e.kind === 'shatter') { frost(e.at, d, 12); X.pulse(e.at, d, { pal: 'ice', sc: 0.3, debris: true, shake: 3 }); }
            else if (e.kind === 'mud') { burst(W(e.at[0]), W(e.at[1]) + 4, 8, { delay: d, col: ['#46321c', '#6b5a48', '#2a1c12'], sp: 30, up: 30, g: 200, life: 420, mode: 'norm', size: 2 }); }
            else if (e.kind === 'whisper') { for (let i = 0; i < 3; i++) add('ghost', d + i * 120, 600, { x: e.at[0] + (R() - 0.5) * 0.6, y: e.at[1] - 0.2, a: 0.35 }); puff(e.at, d, '#d8c8ff', 3); }
            else if (e.kind === 'brittle') { frost(e.at, d, 6); puff(e.at, d, '#1d1a22', 2); }
            else if (e.kind === 'heatfog') { puff(e.at, d, '#ffffff', 10); X.pulse(e.at, d, { pal: 'ice', sc: 0.35 }); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) puff([e.at[0] + dx, e.at[1] + dy], d + 80, '#e0e0e8', 3); } // 熱の霧
            else if (e.kind === 'phosphor') { for (let i = 0; i < 14; i++) part({ delay: d + i * 20, x: W(e.at[0]) + (R() - 0.5) * 12, y: W(e.at[1]) + 5, vx: (R() - 0.5) * 8, vy: -20 - R() * 30, life: 600, col: R() < 0.5 ? '#8ac83a' : '#c8f07a' }); puff(e.at, d + 200, '#1d1a22', 3); } // 緑の燐火
          }
          e._d = d; last = Math.max(last, d); tl = Math.max(tl, d + 120);
          break;
        }
        case 'terrain': {
          const d = at(e.at, last);
          if (e.kind === 'fire') flame(e.at, d, 0.8);
          else if (e.kind === 'water') splash(e.at, d, 0.7);
          else if (e.kind === 'oil') splat(e.at, d);
          else if (e.kind === 'ice') frost(e.at, d, 5);
          e._d = d; break;
        }
        case 'damage': {
          const d = e.dot ? Math.max(last, tl - 100) : at(e.at, last) + 30; // 燃える・毒は技が終わってから
          e._d = d;
          if (e.id === 'p' && !e.dot) add('hurt', d, 260, {});
          if (!e.dot && !e.el) bleed(e.at, d, e.amount);
          break;
        }
        case 'died': { // 当たるまでは体を残し、白く光って崩れる
          const d = at(e.at, last) + 90; e._d = d; dust(e.at, d);
          const ed = EG.ENEMIES && EG.ENEMIES[e.data]; if (ed && ed.hp >= 60) X.pulse(e.at, d + 60, { pal: 'blood', sc: 0.6, debris: true, shake: 4 }); // 大きな敵は重く崩れる
          if (e.data) add('corpse', 0, d + 160, { at: e.at, hitAt: d, u: { id: e.id + '_vfx', kind: e.kind || 'monster', data: e.data, x: e.at[0], y: e.at[1], facing: e.facing || 4, hp: 1, hpMax: 1, status: [], alert: true, tags: [] } });
          break;
        }
        case 'broken': e._d = at(e.at, last) + 60; add('cross', e._d, 260, { at: e.at, col: '#ffffff' }); break;
        case 'heal': e._d = last; burst(W(e.at[0]), W(e.at[1]) + 4, 8, { delay: last, col: ['#8ae08a', '#c8f0a0'], sp: 10, up: 30, life: 600, g: -10 }); break;
        case 'icewall': e._d = last; break;
        case 'status': { const u = S && EG.getUnit(S, e.id); e._d = (u ? at([u.x, u.y], last) : last) + 40; break; }
        case 'pulled': e._d = last + 120; break;
        case 'chest': e._d = last; X.pulse(e.at, last, { pal: 'gold', sc: 0.4 }); break;             // 宝箱：金の光
        case 'light': e._d = last; X.pulse(e.at, last, { pal: 'fire', sc: 0.5 }); break;             // 灯火：温かい炎の輪
        case 'linger': e._d = last;
          if (e.stage === 1) X.pulse(e.at, last, { pal: 'gold', sc: 0.6 });                         // 出口が光る
          else X.pulse(e.at, last, { pal: 'blood', sc: 0.9, distort: true, debris: true, shake: 6 }); // 秤の番犬が放たれる
          break;
        case 'reflect': e._d = last; X.pulse(e.at, last, { pal: 'ice', sc: 0.35 }); burst(W(e.at[0]), W(e.at[1]), 12, { delay: last, col: [C.gold, C.white], sp: 90, life: 300 }); break;
        case 'gameover': { const p = S && EG.player(S); if (p) { X.pulse([p.x, p.y], last + 200, { pal: 'spirit', sc: 0.8, distort: true }); for (let i = 0; i < 40; i++) part({ delay: last + 250 + i * 15, x: W(p.x) + (R() - 0.5) * 10, y: W(p.y) + (R() - 0.5) * 10, vx: (R() - 0.5) * 20, vy: -30 - R() * 40, life: 1200, col: R() < 0.5 ? '#9fe6ff' : '#4aa3ff' }); } break; } // 残響の散華：青白い粒になって崩れる
        case 'reshuffle': { const p = S && EG.player(S); if (p) X.cardRite([p.x, p.y], [], { t0: last, n: e.thin ? 5 : 7, pal: 'spirit', speed: 0.8 }); e._d = last; break; } // 再調律：札が頭上に並び、回って手へ戻る
        case 'gain': e._d = e.at ? at(e.at, last) + 120 : last; break;
        // ---- 案100（設計\12）の出来事 ----
        case 'telegraph': { // 予告：烙印は床に橙の印、敵の技はその型の色で光る
          const d = tl; e._d = d;
          if (e.kind === 'brand') (e.tiles || []).forEach((p, i) => { add('ringfx', d + i * 30, 360, { at: p, col: C.amber }); add('glow', d + i * 30, 400, { at: p, col: C.fire, r: 10 }); });
          else if (e.kind === 'rite' && e.from) X.cardRite(e.from, [], { t0: d, n: 5, pal: 'blood', sc: 0.7, speed: 0.5 }); // 番犬：黒い札が頭上に
          else if (e.kind === 'pendulum') { add('glow', d, 500, { at: e.at, col: '#c0c8d0', r: 14 }); add('ringfx', d, 400, { at: e.at, col: '#c0c8d0' }); }
          else if (e.from) add('glow', d, 400, { at: e.from, col: ({ spit: '#8ac83a', chain: C.spirit, mud: '#a07040', stomp: '#e0c090', shred: '#9fb8ff' })[e.kind] || '#e8e0c8', r: 14 });
          tl = Math.max(tl, d + 120); break;
        }
        case 'brand': { // 烙印が爆ぜる：橙の柱が縦に
          const b0 = Math.max(last, tl) + 120;
          (e.tiles || []).forEach((p, i) => { add('pillar', b0 + i * 40, 520, { at: p, pal: 'fire', shake: i === 0 ? 4 : 0 }); flame(p, b0 + i * 40 + 60, 0.7); tileDelay[key(p)] = b0 + i * 40 + 60; });
          e._d = b0; last = b0 + 100; tl = Math.max(tl, last + 200); break;
        }
        case 'skill': { // 敵の技
          if (!e.from) { e._d = last; break; }
          const d = tl, tiles = e.tiles || [];
          if (e.kind === 'spit') { const c = centerOf(tiles) || e.from; add('lob', d, 260, { from: e.from, to: c, col: '#6a8a2a' }); tiles.forEach(p => { tileDelay[key(p)] = d + 260; puff(p, d + 260, '#8ac83a', 2); }); last = d + 260; tl = d + 360; }
          else if (e.kind === 'volley') { const to = tiles[tiles.length - 1] || e.from; add('thrust', d, 240, { from: e.from, to }); for (let i = 0; i < 6; i++) part({ delay: d + i * 20, x: W(e.from[0]), y: W(e.from[1]) - 3, vx: (to[0] - e.from[0]) * 60 + (R() - 0.5) * 40, vy: (to[1] - e.from[1]) * 60 + (R() - 0.5) * 40, life: 320, col: '#e8e0c8' }); tiles.forEach((p, i) => { tileDelay[key(p)] = d + 30 + i * 25; }); last = d + 60; tl = d + 260; }
          else if (e.kind === 'chain') { add('chain', d, 480, { from: e.from, to: tiles[tiles.length - 1] || e.from, owner: e.id }); last = d + 160; tl = d + 360; }
          else if (e.kind === 'rite') { const s = X.cardRite(e.from, tiles, { t0: d, n: 6, pal: 'blood', speed: 0.6 }); tiles.forEach((p, i) => { tileDelay[key(p)] = s + i * 60 + 30; }); last = s; tl = s + 300; }
          else if (e.kind === 'mud') { const c = centerOf(tiles) || e.from; add('lob', d, 260, { from: e.from, to: c, col: '#6a5030' }); tiles.forEach(p => { tileDelay[key(p)] = d + 260; burst(W(p[0]), W(p[1]) + 4, 4, { delay: d + 260, col: ['#46321c', '#6b5a48'], sp: 30, up: 25, g: 200, life: 380, mode: 'norm', size: 2 }); }); last = d + 260; tl = d + 360; } // 泥の塊
          else if (e.kind === 'stomp') { X.pulse(e.from, d + 60, { pal: 'earth', sc: 0.6, shake: 6, debris: true }); tiles.forEach(p => { const r = Math.max(Math.abs(p[0] - e.from[0]), Math.abs(p[1] - e.from[1])); tileDelay[key(p)] = d + 60 + r * 70; dust(p, d + 60 + r * 70, 2); }); last = d + 130; tl = d + 300; } // 踏み鳴らし：振動が2マス先まで
          else if (e.kind === 'shred') { const xs = tiles.map(p => p[0]), ys = tiles.map(p => p[1]), a = [Math.min(...xs), Math.min(...ys)], b = [Math.max(...xs), Math.max(...ys)]; add('shadow', d, 500, { tiles, soft: true }); add('thrust', d + 120, 300, { from: a, to: b }); tiles.forEach(p => { tileDelay[key(p)] = d + 140 + (Math.abs(p[0] - a[0]) + Math.abs(p[1] - a[1])) * 15; }); last = d + 160; tl = d + 360; } // 記憶の裁断：黒い帯→斬る
          e._d = d; break;
        }
        case 'wall': { const d = last; e._d = d; X.pulse(e.at, d, { pal: e.sub === 'decoy' ? 'spirit' : 'earth', sc: 0.3, debris: e.sub !== 'decoy', shake: e.sub === 'decoy' ? 0 : 3 }); if (e.sub === 'decoy') add('pillar', d, 520, { at: e.at, pal: 'spirit' }); else dust(e.at, d, 8); break; }
        case 'crumble': e._d = last; dust(e.at, last, 8); if (e.sub === 'decoy') puff(e.at, last, '#9fb8ff', 4); break;
        case 'potBreak': { const d = at(e.at, last) + 20; e._d = d; splat(e.at, d); burst(W(e.at[0]), W(e.at[1]), 8, { delay: d, col: ['#5a3a1c', '#2a1c12', '#c8a040'], sp: 60, up: 30, g: 200, life: 420, mode: 'norm', size: 2 }); break; }
        case 'slam': e._d = at(e.at, last) + 80; dust(e.at, e._d, 6); add('cross', e._d, 220, { at: e.at, col: '#ffffff' }); break;
        case 'strip': e._d = at(e.at, last) + 40; burst(W(e.at[0]), W(e.at[1]) - 4, 8, { delay: e._d, col: ['#c0d8ff', '#ffffff'], sp: 60, life: 300 }); break; // 構え・盾がはがれる
        case 'cancel': e._d = at(e.at, last) + 60; X.pulse(e.at, e._d, { pal: 'gold', sc: 0.25 }); puff(e.at, e._d, '#c9c4bc', 3); break;
        case 'quick': e._d = last + 80; add('card', e._d, 400, { at: e.at, col: C.gold }); break;
        case 'wisp': { // 鬼火：倒した敵から青緑の火の玉が跳ぶ
          const d = Math.max(last, tl - 60); add('orbfly', d, 220, { from: e.from, to: e.to, pal: 'spirit' }); flame(e.to, d + 220, 0.6);
          tileDelay[key(e.to)] = d + 220; e._d = d + 220; last = d + 220; tl = d + 320; break;
        }
        case 'burnCard': e._d = last; add('card', last, 600, { at: e.at, col: '#ff3a2a' }); flame(e.at, last + 100, 0.5); break; // 呪符：手札が燃える
        case 'trip': e._d = last + 40; dust(e.at, last, 10); add('cross', last + 40, 260, { at: e.at, col: '#b08450' }); break;
        case 'mud': e._d = last; break;
        case 'mist': e._d = last; puff(e.at, last, '#d8d8e0', 10); splash(e.at, last + 100, 0.5); break; // 霧吹き口
        case 'magnet': e._d = last; add('pillar', last, 500, { at: e.at, pal: 'blue' }); electrocute([e.at], last + 60); break; // 磁石の柱
        case 'hourglass': e._d = last; for (let i = 0; i < 16; i++) part({ delay: last + i * 30, x: W(e.at[0]) + (R() - 0.5) * 4, y: W(e.at[1]) - 14, vx: 0, vy: 40, life: 400, col: '#e0c090' }); X.pulse(e.at, last + 300, { pal: 'gold', sc: 0.3 }); break; // 時の砂時計
        case 'chestSeal': { e._d = last; for (let i = 0; i < 3; i++) burst(W(e.at[0]) - 4 + i * 4, W(e.at[1]), 6, { delay: last + i * 60, col: ['#141018', '#c8a040', '#fff0c8'], sp: 70, life: 360 }); X.pulse(e.at, last + 200, { pal: 'gold', sc: 0.7 }); add('pillar', last + 200, 700, { at: e.at, pal: 'gold' }); break; } // 封印の鎖が弾ける
        case 'chestTrap': e._d = last; puff(e.at, last + 80, '#8ac83a', 8); add('glow', last, 500, { at: e.at, col: '#4aa3ff', r: 16 }); break; // 鍵穴の青火→毒の煙
        case 'stairs': { const p = S && EG.player(S); if (p) { add('pillar', last, 700, { at: [p.x, p.y], pal: 'blue', shake: 0 }); X.pulse([p.x, p.y], last + 80, { pal: 'blue', sc: 0.45 }); } e._d = last; break; } // 階段：天井から光が差す
        // ---- 案100の残り（2026-12-20） ----
        case 'seeker': { // 球電：紫の小さな球が寄っていき、触れると雷
          const d = e.born ? last : Math.max(last, tl);
          add('orbfly', d, 240, { from: e.from, to: e.to, pal: 'spirit' });
          if (e.zap) { add('bolt', d + 240, 220, { from: e.to, to: e.at }); X.pulse(e.at, d + 240, { pal: 'spirit', sc: 0.3 }); tileDelay[key(e.at)] = d + 260; }
          else if (e.fizzle) puff(e.to, d + 240, '#b48cff', 4);
          else electrocute([e.to], d + 240);
          e._d = d + 240; last = d + 260; tl = Math.max(tl, d + 320); break;
        }
        case 'shade': { const d = last; afterimage(e.from, e.at, d); add('ghost', d + 100, 500, { x: e.at[0], y: e.at[1], a: 0.6 }); add('slash', d + 160, 220, { from: e.at, to: e.to, scale: 1.2 }); tileDelay[key(e.to)] = d + 200; e._d = d + 200; last = d + 200; tl = Math.max(tl, d + 320); break; } // 依代の影
        case 'shadeStrike': { const d = Math.max(last, tl); add('ghost', d, 300, { x: e.from[0], y: e.from[1], a: 0.5 }); add('slash', d + 60, 220, { from: e.from, to: e.to }); tileDelay[key(e.to)] = d + 100; e._d = d + 100; last = d + 100; tl = d + 220; break; }
        case 'stock': e._d = last; add('card', last + 60, 500, { at: e.at, col: C.spirit }); break;     // 残響の蓄え：頭上の札が1枚増える
        case 'stockFire': e._d = last; X.pulse(e.at, last, { pal: 'spirit', sc: 0.5, distort: true }); break;
        case 'chillBreak': { const d = at(e.at, last); e._d = d; frost(e.at, d, 12); add('ringfx', d, 300, { at: e.at, col: '#ffffff' }); break; } // 刻印が砕ける
        case 'fall': { const d = at(e.at, last) + 40; e._d = d; dust(e.at, d, 8); break; }
        case 'spike': e._d = last + 30; burst(W(e.at[0]), W(e.at[1]) + 4, 10, { delay: last, col: ['#ffffff', '#c8c8d0'], sp: 20, ang: -Math.PI / 2, spread: 0.8, life: 260 }); add('cross', last + 30, 200, { at: e.at, col: '#ffffff' }); break;
        case 'pendulum': { const d = Math.max(last, tl); e._d = d; if (e.seen) { const a = e.tiles[1] || e.at, b = e.tiles[2] || e.at; add('slash', d, 320, { from: a, to: b, scale: 1.8, low: true }); e.tiles.forEach(p => { tileDelay[key(p)] = d + 120; }); } last = Math.max(last, d + 120); tl = Math.max(tl, d + 260); break; } // 振り子の刃
        case 'conduitCharge': e._d = last; add('glow', last, 500, { at: e.at, col: ELC[e.el] || C.water, r: 10 + e.n * 4 }); break;
        case 'conduit': { const d = at(e.at, last) + 60; e._d = d; X.pulse(e.at, d, { pal: ELP[e.el] || 'blue', sc: 0.6, shake: 4, distort: true }); for (const [ax, ay] of EG.area(e.at[0], e.at[1], 1)) tileDelay[ax + ',' + ay] = d + 40; last = Math.max(last, d + 40); tl = Math.max(tl, d + 200); break; } // 溜まる導線が弾ける
        case 'gaze': { const d = Math.max(last, tl); e._d = d + 120; add('glow', d, 500, { at: e.from, col: '#ffffff', r: 10 }); add('thrust', d + 100, 320, { from: e.from, to: e.to }); add('ringfx', d + 200, 400, { at: e.to, col: '#b48cff' }); tl = Math.max(tl, d + 200); break; } // 呪いの目の視線
        case 'roar': { const d = Math.max(last, tl); e._d = d; for (let i = 0; i < 3; i++) X.pulse(e.at, d + i * 150, { pal: 'blood', sc: 0.4 + 0.2 * i, distort: i === 2, shake: i === 2 ? 5 : 0 }); tl = Math.max(tl, d + 300); break; } // 番犬の咆哮：赤黒い輪が3重
        case 'curio': { // 迷宮の置き物（案100 #83〜90）
          const d = last; e._d = d;
          if (e.id === 'altar') { add('pillar', d + 200, 700, { at: e.at, pal: 'gold', shake: 0 }); X.cardRite(e.at, [], { t0: d, n: 3, pal: 'gold', sc: 0.5, speed: 0.5 }); }
          else if (e.id === 'pool') { add('ripple', d, 900, { at: e.at }); add('ghost', d + 200, 800, { x: e.at[0], y: e.at[1] - 0.2, a: 0.6 }); X.pulse(e.at, d + 300, { pal: 'blue', sc: 0.4, distort: true }); }
          else if (e.id === 'gear') { X.pulse(e.at, d, { pal: 'gold', sc: 0.35 }); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; part({ delay: d + i * 30, x: W(e.at[0]), y: W(e.at[1]), vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, life: 700, col: '#ffd24a' }); } }
          else if (e.id === 'portrait') { add('glow', d, 600, { at: e.at, col: '#ff3a2a', r: 14 }); add('ringfx', d + 200, 500, { at: e.at, col: '#ff3a2a' }); }
          else if (e.id === 'kaleido') { ['#ff6a1a', '#9fe6ff', '#b48cff'].forEach((c, i) => add('glow', d + i * 160, 300, { at: e.at, col: c, r: 12 })); X.pulse(e.at, d + 500, { pal: ELP[e.el] || 'spirit', sc: 0.4 }); }
          else if (e.id === 'steps') { (e.path || []).forEach((p, i) => { if (i % 2) return; part({ delay: d + i * 40, x: W(p[0]) + (i % 4 ? 3 : -3), y: W(p[1]) + 3, vx: 0, vy: 0, life: 1400, col: '#9fd8ff', a: 0.8, size: 2 }); }); }
          else if (e.id === 'rune') { for (let i = 0; i < 6; i++) part({ delay: d + i * 50, x: W(e.at[0]) - 4 + i * 1.5, y: W(e.at[1]) - 3 + (i % 3) * 2, vx: 0, vy: 6, life: 900, mode: 'norm', col: '#c02a20', size: 2 }); X.pulse(e.at, d + 300, { pal: 'blood', sc: 0.35 }); }
          else if (e.id === 'statue') { X.pulse(e.at, d, { pal: 'blood', sc: 0.5, debris: true, shake: 5 }); dust(e.at, d, 12); if (e.spawn) dust(e.spawn, d + 200, 8); }
          break;
        }
        case 'coin': e._d = last; X.pulse(e.at, last + 100, { pal: 'gold', sc: 0.3 }); for (let i = 0; i < 3; i++) add('ringfx', last + 100 + i * 120, 400, { at: e.at, col: '#c8a040' }); break; // 古銭：波紋
        case 'bossIntent': e._d = last; add('glow', last, 500, { at: e.at, col: '#ff3a2a', r: 16 }); break;
        case 'bossAct': {
          const d = last; e._d = d;
          const big = { quake: 'tilt', storm: 'thunder', recite: 'hymn', twin: 'execution', tilt: 'tilt', flood: 'torrent', oiltide: 'torrent', pillar: 'thunder', swap: 'mirror', mirror: 'mirror', cross: 'hymn', guard: null }[e.key];
          let t = d;
          if (big) t = X.bossMove(big, e.at, e.tiles && e.tiles.length ? e.tiles : undefined, { t0: d });
          const pal = { press: 'earth', surge: 'blue', quake: 'earth', storm: 'gold', recite: 'spirit', call: 'blue', spear: 'blue', pillar: 'gold', tome: 'spirit', column: 'spirit', cross: 'spirit', smash: 'earth', twin: 'blood', tilt: 'gold', oiltide: 'blue' }[e.key];
          (e.tiles || []).forEach((p, i) => { if (i % 2 === 0 && pal) X.pulse(p, t + i * 25, { pal, sc: 0.22 }); tileDelay[key(p)] = t + 120; });
          if (e.key === 'guard') add('ringfx', d, 500, { at: e.at, col: '#c8b890' });
          last = Math.max(last, t + 200);
          break;
        }
        case 'bossPhase': e._d = last; X.bossMove(e.fx || 'tilt', e.at, undefined, { t0: last }); X.pulse(e.at, last + 300, { pal: 'blood', sc: 0.8, distort: true, shake: 6 }); last += 700; break;
        case 'bossCopy': e._d = last; add('ghost', last, 700, { x: e.at[0], y: e.at[1], a: 0.7 }); X.pulse(e.at, last, { pal: 'ice', sc: 0.35 }); break;
        case 'bossSwap': e._d = last; add('tiltfx', last, 500, { flip: true }); break;
        case 'bossStunned': e._d = last; add('ringfx', last, 600, { at: e.at, col: '#9fe6ff' }); break;
        case 'bossDown': e._d = last; X.pulse(e.at, last, { pal: 'gold', sc: 1.0, distort: true, debris: true, shake: 8 }); add('pillar', last + 400, 1000, { at: e.stairs, pal: 'gold' }); last += 800; break;
        case 'statueReward': e._d = last; X.pulse(e.at, last + 200, { pal: 'gold', sc: 0.6 }); add('pillar', last + 200, 700, { at: e.at, pal: 'gold' }); break;
        default: if (e.at) e._d = last;
      }
    }
    seenFirst();
    // そのマスに最初の演出が届く前には、数字も文字も出さない
    for (const e of ev) if (e.at && e._d != null && first[key(e.at)] != null) e._d = Math.max(e._d, first[key(e.at)]);
    // 長すぎないように（次の操作の邪魔をしない）
    for (const f of X.list) if (f.t < -1100) f.t = -1100;
    // 地形が変わったマスは、演出が届くまで前の地形を見せる
    if (prevTerrain && S && S.floor) {
      const fl = S.floor; X.holdW = fl.w;
      for (let i = 0; i < fl.terrain.length; i++) {
        if ((prevTerrain[i] || null) === (fl.terrain[i] || null)) continue;
        const x = i % fl.w, y = (i / fl.w) | 0, d = Math.min(1100, at([x, y], last));
        if (d > 0) X.hold.set(i, { t: -d, kind: prevTerrain[i] || null });
      }
    }
  };
  // render2d から：そのマスに今見せる地形
  X.terrainAt = function (x, y, cur) { if (!X.hold.size) return cur; const h = X.hold.get(y * X.holdW + x); return h ? h.kind : cur; };

  // 札ごとの演出。戻り値 { impact: 当たる時刻, end: 次の技が始まってよい時刻 }
  function cardFx(e, t0, tileDelay) {
    const c = EG.CARDS[e.card] || {}, from = e.from, tiles = e.tiles || [], dv = DIRV()[e.dir] || [0, 1];
    const lastTile = tiles.length ? tiles[tiles.length - 1] : [from[0] + dv[0], from[1] + dv[1]];
    const mark = (speed, base) => tiles.forEach((p, i) => { tileDelay[p[0] + ',' + p[1]] = t0 + (base || 0) + i * speed; });
    const key = (p) => p[0] + ',' + p[1];
    switch (e.card) {
      case 'c01': slash(from, tiles[0] || lastTile, t0, 1.2); mark(0, 60); return { impact: t0 + 60, end: t0 + 200 };
      case 'c05': sweep(from, tiles[0] || lastTile, t0); mark(0, 70); return { impact: t0 + 70, end: t0 + 200 };
      case 'c04': add('thrust', t0, 260, { from, to: lastTile }); mark(25, 30); sparksAlong(from, lastTile, t0); return { impact: t0 + 40, end: t0 + 220 };
      case 'c25': mark(0, 140); add('cross', t0 + 140, 300, { at: tiles[tiles.length - 1] || lastTile, col: '#ff3a2a', big: true }); return { impact: t0 + 140, end: t0 + 260 };
      case 'c46': {
        add('tendrils', t0, 420, { at: from });
        const tgt = tiles[0] || lastTile;
        add('blade', t0 + 230, 520, { at: tgt, shake: 5 });
        X.pulse(tgt, t0 + 300, { pal: 'blood', sc: 0.55, distort: true });
        mark(0, 300);
        burst(W(tgt[0]), W(tgt[1]) + 5, 22, { delay: t0 + 300, col: [C.blood2, '#ff3a2a', C.blood], sp: 110, flat: 0.5, life: 520, mode: 'norm', g: 120, size: 2 });
        return { impact: t0 + 300, end: t0 + 420 };
      }
      case 'c06': { // 炎の矢
        const sp = 55; add('arrow', t0, sp * tiles.length + 60, { from, to: lastTile, sp, el: 'fire' });
        mark(sp, sp);
        return { impact: t0 + sp, end: t0 + sp * tiles.length + 80 };
      }
      case 'c43': { // 導火線：火が油の筋を走る
        const sp = 45; add('fuse', t0, sp * tiles.length + 200, { from, tiles, sp }); mark(sp, sp);
        return { impact: t0 + sp, end: t0 + sp * tiles.length + 60 };
      }
      case 'c13': add('bolt', t0, 260, { from, to: lastTile, shake: 2 }); mark(15, 40); return { impact: t0 + 40, end: t0 + 200 };
      case 'c11': { const sp = 60; add('breath', t0, sp * tiles.length + 300, { from, to: lastTile, dv, sp }); mark(sp, sp); return { impact: t0 + sp, end: t0 + sp * tiles.length + 60 }; }
      case 'c08': mark(0, 60); flame(tiles[0] || lastTile, t0 + 30, 1); add('ringfx', t0 + 30, 300, { at: tiles[0] || lastTile, col: C.fire }); return { impact: t0 + 60, end: t0 + 180 };
      case 'c07': case 'c09': { // 投げて広げる
        const ctr = centerOf(tiles) || lastTile;
        add('lob', t0, 220, { from, to: ctr, col: e.card === 'c07' ? '#2a241e' : C.water });
        mark(0, 220);
        return { impact: t0 + 220, end: t0 + 300 };
      }
      case 'c44': mark(0, 40); add('icewall', t0, 520, { at: tiles[0] || lastTile, shake: 2 }); X.pulse(tiles[0] || lastTile, t0 + 20, { pal: 'ice', sc: 0.32 }); return { impact: t0 + 40, end: t0 + 200 };
      case 'c45': add('mirror', t0, 520, { at: from, dv }); return { impact: t0, end: t0 + 160 };
      case 'c03': add('guard', t0, 320, { at: from, dv }); return { impact: t0, end: t0 + 120 };
      case 'c02': dust(e.from, t0, 4); return { impact: t0, end: t0 + 60 };
      case 'c47': { // 残響の光球：光を溜めて放ち、渦を巻いて炸裂
        const ctr = centerOf(tiles) || lastTile, d = X.orbSkill(from, ctr, e.dir, null, { t0, pal: 'blue' });
        mark(0, d - t0); for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) tileDelay[(ctr[0] + ox) + ',' + (ctr[1] + oy)] = d;
        return { impact: d, end: d + 300 };
      }
      case 'c48': { // 刻板の陣：札が頭上に弧に並び、敵へ光の柱
        const d = X.cardRite(from, tiles, { t0, pal: 'gold' });
        tiles.forEach((p, i) => { tileDelay[p[0] + ',' + p[1]] = d + i * 60 + 30; });
        return { impact: d, end: d + 300 };
      }
      case 'c26': { add('chain', t0, 480, { from, to: lastTile }); mark(0, 160); return { impact: t0 + 160, end: t0 + 360 }; }
      // ---- 案100（設計\12）の札 ----
      case 'c49': { const to = tiles[0] || lastTile; for (let i = 0; i < 3; i++) { add('thrust', t0 + i * 90, 150, { from, to }); add('cross', t0 + i * 90 + 30, 160, { at: to, col: '#ffffff' }); } mark(0, 40); return { impact: t0 + 40, end: t0 + 320 }; } // 刻針の連打
      case 'c50': { const mid = tiles[0] || lastTile; add('slash', t0, 260, { from, to: mid, scale: 1.5, low: true }); tiles.forEach((p, i) => puff(p, t0 + 80 + i * 30, '#1d1a22', 2)); mark(0, 70); return { impact: t0 + 70, end: t0 + 240 }; } // 灰の弧月
      case 'c51': add('lob', t0, 240, { from, to: lastTile, col: '#9a9aa8' }); dust(lastTile, t0 + 240, 6); mark(0, 240); return { impact: t0 + 240, end: t0 + 320 }; // 鉛の分銅
      case 'c52': { const ctr = centerOf(tiles) || lastTile; add('lob', t0, 200, { from, to: ctr, col: '#6b6b72' }); add('pillar', t0 + 200, 560, { at: ctr, pal: 'blue', shake: 4 }); add('bolt', t0 + 220, 260, { from: [ctr[0], ctr[1] - 3], to: ctr }); tiles.forEach(p => { tileDelay[key(p)] = t0 + 240; }); return { impact: t0 + 240, end: t0 + 400 }; } // 避雷の杭
      case 'c53': { const sp = 50; add('breath', t0, sp * tiles.length + 260, { from, to: lastTile, dv, sp }); mark(sp, sp); frost(lastTile, t0 + sp * tiles.length, 10); X.pulse(lastTile, t0 + sp * tiles.length + 20, { pal: 'ice', sc: 0.3 }); return { impact: t0 + sp, end: t0 + sp * tiles.length + 200 }; } // 氷結の足枷
      case 'c55': mark(0, 60); return { impact: t0 + 60, end: t0 + 160 }; // 烙印：予告の出来事で描く
      case 'c56': { const d = X.cardRite(from, tiles, { t0, n: 5, pal: 'spirit', speed: 0.6 }); tiles.forEach((p, i) => { tileDelay[key(p)] = d + i * 60; }); return { impact: d, end: d + 200 }; } // 引き寄せの陣
      case 'c57': case 'c58': { const d = X.cardRite(from, tiles, { t0, pal: e.card === 'c57' ? 'ice' : 'fire' }); tiles.forEach((p, i) => { tileDelay[key(p)] = d + i * 60 + 30; }); return { impact: d, end: d + 300 }; } // 霜の陣・炎の雨
      case 'c59': { for (let i = 0; i < 3; i++) { add('ringfx', t0 + i * 150, 420, { at: from, col: C.spirit }); add('glow', t0 + i * 150, 420, { at: from, col: C.spirit, r: 18 + i * 10 }); } X.pulse(from, t0 + 300, { pal: 'spirit', sc: 0.3 }); tiles.forEach(p => { tileDelay[key(p)] = t0 + 60 + Math.max(Math.abs(p[0] - from[0]), Math.abs(p[1] - from[1])) * 110; }); return { impact: t0 + 170, end: t0 + 500 }; } // 弔いの鐘
      case 'c60': { X.pulse(from, t0, { pal: 'earth', sc: 0.28, debris: true, shake: 5 }); tiles.forEach(p => dust(p, t0 + 60, 3)); mark(0, 60); return { impact: t0 + 60, end: t0 + 300 }; } // 墓碑の踏み潰し
      case 'c61': mark(0, 40); return { impact: t0 + 40, end: t0 + 200 }; // 隆起の拳：wall の出来事で描く
      case 'c62': { tiles.forEach((p, i) => { splash(p, t0 + 40 + i * 40, 0.8); }); mark(40, 40); return { impact: t0 + 40, end: t0 + 260 }; } // 潮騒の壁
      case 'c63': { const sp = 45; add('arrow', t0, sp * tiles.length + 60, { from, to: lastTile, sp, el: 'spirit' }); add('chain', t0 + sp * tiles.length, 420, { from: lastTile, to: from, rev: true }); mark(sp, sp); return { impact: t0 + sp, end: t0 + sp * tiles.length + 300 }; } // 魂の糸切り
      case 'c64': { X.cardRite(lastTile, [], { t0, n: 5, pal: 'gold', sc: 0.6, speed: 0.45 }); mark(0, 300); return { impact: t0 + 300, end: t0 + 420 }; } // 封緘の帯
      case 'c65': { const to = tiles[0] || lastTile; add('cross', t0, 160, { at: to, col: '#ffffff' }); add('slash', t0 + 200, 240, { from, to, scale: 1.4 }); add('glow', t0 + 200, 260, { at: to, col: '#ff3a2a', r: 14 }); mark(0, 220); return { impact: t0 + 220, end: t0 + 400 }; } // 針孔の抜刀
      case 'c66': { add('thrust', t0, 200, { from, to: lastTile }); add('card', t0 + 120, 400, { at: lastTile, col: C.gold }); mark(30, 60); return { impact: t0 + 60, end: t0 + 260 }; } // 帳簿の裁断
      case 'c67': { tiles.forEach(p => { const n = 5; for (let i = 0; i < n; i++) part({ delay: t0 + i * 15, x: W(from[0]), y: W(from[1]) - 3, vx: (p[0] - from[0]) * 260 + (R() - 0.5) * 50, vy: (p[1] - from[1]) * 260 + (R() - 0.5) * 50, life: 160, col: R() < 0.5 ? C.ice : '#ffffff', cross: true }); tileDelay[key(p)] = t0 + 80 + Math.max(Math.abs(p[0] - from[0]), Math.abs(p[1] - from[1])) * 40; }); return { impact: t0 + 80, end: t0 + 260 }; } // 硝子の破片
      case 'c68': { const ctr = centerOf(tiles) || lastTile; add('lob', t0, 220, { from, to: ctr, col: '#ff8a3d' }); tiles.forEach(p => puff(p, t0 + 220, '#e8e4dc', 2)); mark(0, 220); return { impact: t0 + 220, end: t0 + 320 }; } // 沸騰の飛沫
      case 'c69': { add('thrust', t0, 260, { from, to: lastTile }); afterimage(from, lastTile, t0); add('guard', t0 + 120, 320, { at: from, dv }); mark(25, 30); return { impact: t0 + 40, end: t0 + 260 }; } // 影の槍
      case 'c70': { const near = [from[0] + dv[0], from[1] + dv[1]]; add('chain', t0, 480, { from, to: lastTile }); add('swirl', t0 + 160, 500, { at: near }); flame(near, t0 + 200, 0.8); mark(0, 160); tileDelay[key(near)] = t0 + 200; return { impact: t0 + 160, end: t0 + 380 }; } // 煤の渦巻き
      case 'c71': { const ctr = centerOf(tiles) || lastTile; add('lob', t0, 220, { from, to: ctr, col: C.water }); add('ripple', t0 + 220, 600, { at: ctr }); mark(0, 220); return { impact: t0 + 220, end: t0 + 300 }; } // 沈み潮
      case 'c72': { tiles.forEach((p, i) => { dust(p, t0 + i * 45, 4); add('cross', t0 + i * 45, 180, { at: p, col: '#b08450' }); }); mark(45, 30); return { impact: t0 + 30, end: t0 + 45 * tiles.length + 120 }; } // 亀裂の走査
      case 'c73': { const p = tiles[0] || lastTile; add('pillar', t0 + 150, 600, { at: p, pal: 'gold', shake: 3 }); add('pillar', t0 + 380, 600, { at: p, pal: 'blood', shake: 6 }); X.pulse(p, t0 + 420, { pal: 'gold', sc: 0.5 }); mark(0, 420); return { impact: t0 + 420, end: t0 + 650 }; } // 天秤の判決
      case 'c74': mark(0, 40); return { impact: t0 + 40, end: t0 + 200 }; // 写し身：wall の出来事で描く
      // ---- 案100の残り（2026-12-20） ----
      case 'c75': { const to = tiles[0] || lastTile; add('thrust', t0, 200, { from: [to[0], to[1] + 1], to: [to[0], to[1] - 1] }); for (let i = 0; i < 10; i++) part({ delay: t0 + 40 + i * 10, x: W(to[0]) + (R() - 0.5) * 8, y: W(to[1]), vx: (R() - 0.5) * 40, vy: -60 - R() * 50, g: 120, life: 600, mode: 'norm', col: R() < 0.5 ? '#e8e0c8' : '#b8a888', size: 2 }); mark(0, 60); return { impact: t0 + 60, end: t0 + 220 }; } // 斬り上げ：縦の裂け目と紙片
      case 'c76': { // 残響の跳弾：青白い球が壁ではね返る
        const pts = [from]; let pd = null;
        for (let i = 0; i < tiles.length; i++) { const pv = i ? tiles[i - 1] : from, dd = [tiles[i][0] - pv[0], tiles[i][1] - pv[1]]; if (pd && (dd[0] !== pd[0] || dd[1] !== pd[1])) pts.push(pv); pd = dd; }
        pts.push(lastTile);
        let t = t0; const sp = 45;
        for (let i = 1; i < pts.length; i++) { const n = Math.max(1, Math.abs(pts[i][0] - pts[i - 1][0]), Math.abs(pts[i][1] - pts[i - 1][1])); add('orbfly', t, n * sp, { from: pts[i - 1], to: pts[i], pal: 'blue' }); if (i < pts.length - 1) X.pulse(pts[i], t + n * sp, { pal: 'blue', sc: 0.25 + 0.08 * i }); t += n * sp; }
        tiles.forEach((p, i) => { tileDelay[key(p)] = t0 + (i + 1) * sp; });
        X.pulse(lastTile, t, { pal: 'blue', sc: 0.4 });
        return { impact: t0 + sp, end: t + 120 };
      }
      case 'c77': { tiles.concat([from]).forEach((p, i) => puff(p, t0 + i * 20, '#e8e8f0', 4)); add('glow', t0, 600, { at: from, col: '#ffffff', r: 26 }); mark(0, 80); return { impact: t0 + 80, end: t0 + 260 }; } // 白夜の霞
      case 'c78': { const c0 = centerOf(tiles) || lastTile; add('thrust', t0, 260, { from: [c0[0] - 1, c0[1]], to: [c0[0] + 1, c0[1]] }); add('thrust', t0 + 60, 260, { from: [c0[0], c0[1] - 1], to: [c0[0], c0[1] + 1] }); tiles.forEach(p => puff(p, t0 + 120, '#ffffff', 4)); X.pulse(c0, t0 + 80, { pal: 'fire', sc: 0.3 }); mark(0, 100); return { impact: t0 + 100, end: t0 + 300 }; } // 蒸気の裂帛
      case 'c79': { const sp = 50, hit = t0 + sp * tiles.length; add('arrow', t0, sp * tiles.length + 60, { from, to: lastTile, sp, el: 'ice' }); add('ringfx', hit, 500, { at: lastTile, col: '#2a5aa0', big: 1.4 }); X.pulse(lastTile, hit, { pal: 'ice', sc: 0.25 }); mark(sp, sp); return { impact: t0 + sp, end: hit + 160 }; } // 零度の刻印
      case 'c80': mark(0, 120); return { impact: t0 + 120, end: t0 + 200 }; // 球電：seeker の出来事で描く
      case 'c81': { tiles.forEach((p, i) => { dust(p, t0 + i * 20, 6); for (let k = 0; k < 4; k++) part({ delay: t0 + i * 20 + k * 30, x: W(p[0]) - 8, y: W(p[1]) + (R() - 0.5) * 10, vx: 60 + R() * 40, vy: (R() - 0.5) * 10, life: 500, mode: 'norm', col: R() < 0.5 ? '#c8a870' : '#8a7040', size: 2 }); }); mark(20, 60); return { impact: t0 + 60, end: t0 + 300 }; } // 砂塵の幕
      case 'c82': { const to = tiles[0] || lastTile; X.pulse(to, t0 + 60, { pal: 'earth', sc: 0.3, debris: true, shake: 4 }); dust(to, t0 + 60, 10); add('shadow', t0 + 60, 700, { tiles: [to], soft: true }); mark(0, 80); return { impact: t0 + 80, end: t0 + 260 }; } // 陥没の口
      case 'c83': mark(0, 200); return { impact: t0 + 200, end: t0 + 260 }; // 依代の影：shade の出来事で描く
      case 'c84': X.cardRite(from, [], { t0, n: 5, pal: 'spirit', sc: 0.6, speed: 0.6 }); return { impact: t0, end: t0 + 300 }; // 残響の蓄え
      case 'c41': add('card', t0, 500, { at: from, col: C.gold }); return { impact: t0, end: t0 + 160 };
      case 'c42': add('swirl', t0, 700, { at: from }); X.cardRite(from, [], { t0, n: 5, pal: 'spirit', sc: 0.8, speed: 0.6 }); X.pulse(from, t0 + 600, { pal: 'spirit', sc: 0.45 }); return { impact: t0, end: t0 + 240 };
      default: // 札の形ごとの汎用
        if (c.shape === 'line') { const sp = 50; add('arrow', t0, sp * tiles.length + 60, { from, to: lastTile, sp, el: c.el }); mark(sp, sp); return { impact: t0 + sp, end: t0 + sp * tiles.length + 80 }; }
        if (c.shape === 'adj') { slash(from, tiles[0] || lastTile, t0, 1); mark(0, 60); return { impact: t0 + 60, end: t0 + 200 }; }
        mark(0, 60); return { impact: t0 + 60, end: t0 + 160 };
    }
  }
  function centerOf(tiles) { if (!tiles.length) return null; let sx = 0, sy = 0; for (const p of tiles) { sx += p[0]; sy += p[1]; } return [Math.round(sx / tiles.length), Math.round(sy / tiles.length)]; }

  // ---------- 演出の部品 ----------
  function slash(from, to, d, scale) { add('slash', d, 220, { from, to, scale: scale || 1 }); }
  function sweep(from, to, d) { add('slash', d, 220, { from, to, scale: 0.9, low: true }); dust(to, d + 60, 3); }
  function claw(from, to, d) { add('claw', d, 200, { from, to }); }
  function bleed(p, d, amount) {
    const n = Math.min(14, 4 + Math.round((amount || 5) / 4));
    burst(W(p[0]), W(p[1]), n, { delay: d, col: [C.blood, C.blood2, '#3a1414'], sp: 70, life: 420, mode: 'norm', g: 160, flat: 0.7, up: 30, size: 1 });
  }
  function afterimage(from, to, d) { for (let i = 0; i < 3; i++) add('ghost', d + i * 35, 360, { x: from[0] + (to[0] - from[0]) * (i / 3), y: from[1] + (to[1] - from[1]) * (i / 3), a: 0.45 - i * 0.1 }); }
  function sparksAlong(from, to, d) {
    const n = 10; for (let i = 0; i < n; i++) { const k = i / n; part({ delay: d + k * 60, x: W(from[0] + (to[0] - from[0]) * k), y: W(from[1] + (to[1] - from[1]) * k) - 2, vx: (R() - 0.5) * 90, vy: (R() - 0.5) * 90, life: 260, col: R() < 0.5 ? C.gold : C.white }); }
  }
  function explosion(p, d) {
    add('boom', d, 680, { at: p, shake: 6 });
    const wx = W(p[0]), wy = W(p[1]);
    burst(wx, wy, 20, { delay: d + 30, col: [C.amber, C.gold, C.fire, C.white], sp: 120, up: 40, g: 60, life: 700, drag: 1.2 });
    for (let i = 0; i < 7; i++) part({ delay: d + 80 + i * 25, x: wx + (R() - 0.5) * 14, y: wy - 4 + (R() - 0.5) * 6, vx: (R() - 0.5) * 14, vy: -14 - R() * 16, life: 1100, mode: 'norm', col: C.smoke, a: 0.7, size: 4, grow: 6 });
  }
  function electrocute(cells, d) {
    add('arcs', d, 360, { cells, shake: 3 });
    for (const c of cells) burst(W(c[0]), W(c[1]), 3, { delay: d, col: [C.thunder, C.white], sp: 70, life: 200 });
  }
  function frost(p, d, n) { burst(W(p[0]), W(p[1]), n, { delay: d, col: [C.ice, '#ffffff', '#cfefff'], sp: 30, life: 600, jit: 12, cross: true }); }
  function puff(p, d, col, n) { for (let i = 0; i < n; i++) part({ delay: d + i * 30, x: W(p[0]) + (R() - 0.5) * 10, y: W(p[1]) + (R() - 0.5) * 6, vx: (R() - 0.5) * 10, vy: -10 - R() * 12, life: 800, mode: 'norm', col, a: 0.45, size: 3, grow: 5 }); }
  function splash(p, d, s) {
    burst(W(p[0]), W(p[1]) + 3, Math.round(10 * s), { delay: d, col: [C.water, C.water2, '#ffffff'], sp: 45, up: 70, g: 260, life: 500 });
    add('ripple', d, 420, { at: p });
  }
  function splat(p, d) { burst(W(p[0]), W(p[1]) + 3, 6, { delay: d, col: [C.oil, '#2a241e', '#3a3020'], sp: 35, up: 30, g: 200, life: 360, mode: 'norm', size: 2 }); }
  function flame(p, d, s) {
    burst(W(p[0]), W(p[1]) + 4, Math.round(10 * s), { delay: d, col: [C.fire, C.amber, C.gold], sp: 18, up: 50, g: -20, life: 520, jit: 10 });
    add('glow', d, 300, { at: p, col: C.fire, r: 18 * s });
  }
  function dust(p, d, n) { burst(W(p[0]), W(p[1]) + 5, n || 6, { delay: d, col: ['#5c4b32', '#3a332b', '#6b5a48'], sp: 22, flat: 0.4, up: 8, life: 520, mode: 'norm', size: 2, grow: 2, a: 0.8 }); }

  // ---------- 毎フレーム ----------
  X.update = function (dt, V) {
    for (const f of X.list) {
      f.t += dt;
      if (!f.started && f.t >= 0) {
        f.started = true;
        if (f.shake && V) V.shake = Math.max(V.shake || 0, f.shake);
        if (f.kind === 'blade' || f.kind === 'icewall' || f.kind === 'orbboom') onStart(f);
      }
      if (f.started && f.kind === 'arrow') { // 火の粉の尾
        const k = Math.min(1, f.t / (f.sp * Math.max(1, dist(f.from, f.to))));
        const hx = W(f.from[0] + (f.to[0] - f.from[0]) * k), hy = W(f.from[1] + (f.to[1] - f.from[1]) * k) - 3;
        if (k < 1) for (let i = 0; i < 2; i++) part({ x: hx, y: hy, vx: (R() - 0.5) * 20, vy: -10 - R() * 20, life: 320, col: R() < 0.5 ? C.fire : C.amber });
      }
      if (f.started && f.kind === 'fuse') {
        const n = Math.min(f.tiles.length, Math.floor(f.t / f.sp) + 1);
        const p = f.tiles[n - 1]; if (p && R() < 0.8) part({ x: W(p[0]) + (R() - 0.5) * 8, y: W(p[1]) + 4, vx: (R() - 0.5) * 10, vy: -25 - R() * 20, life: 400, col: R() < 0.5 ? C.fire : C.gold });
      }
      if (f.started && f.kind === 'orbcharge' && R() < 0.9) { // 周りから光の粒が吸いこまれる
        const a = R() * Math.PI * 2, r = 18 + R() * 10, cx = W(f.at[0]) + f.dv[0] * 7, cy = W(f.at[1]) + f.dv[1] * 5 - 6;
        part({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.7, vx: -Math.cos(a) * r * 3 - Math.sin(a) * 40, vy: -Math.sin(a) * r * 2 + Math.cos(a) * 30, life: 300, col: R() < 0.5 ? (PAL[f.pal] || PAL.blue).light : '#ffffff', drag: 2 });
      }
      if (f.started && f.kind === 'orbfly') { const k = Math.min(1, f.t / f.life); part({ x: W(f.from[0] + (f.to[0] - f.from[0]) * k), y: W(f.from[1] + (f.to[1] - f.from[1]) * k) - 6, vx: (R() - 0.5) * 30, vy: (R() - 0.5) * 30, life: 350, col: R() < 0.5 ? (PAL[f.pal] || PAL.blue).mid : (PAL[f.pal] || PAL.blue).light }); }
      if (f.started && f.kind === 'orbboom' && f.t < f.life * 0.6 && R() < 0.7 * (f.sc || 1)) { // 渦から火花
        const a = R() * Math.PI * 2, S = f.sc || 1; part({ x: W(f.at[0]) + Math.cos(a) * 14 * S, y: W(f.at[1]) - 4 + Math.sin(a) * 10 * S, vx: Math.cos(a) * 90 * S, vy: Math.sin(a) * 60 * S, life: 380, col: R() < 0.4 ? '#ffffff' : (PAL[f.pal] || PAL.blue).light, drag: 1 });
      }
      if (f.started && f.kind === 'breath') {
        const k = Math.min(1, f.t / (f.sp * Math.max(1, dist(f.from, f.to))));
        if (k < 1) for (let i = 0; i < 3; i++) part({ x: W(f.from[0]) + f.dv[0] * 6, y: W(f.from[1]) + f.dv[1] * 6 - 3, vx: f.dv[0] * (120 + R() * 60) + (R() - 0.5) * 30, vy: f.dv[1] * (120 + R() * 60) + (R() - 0.5) * 30, life: 360, col: R() < 0.5 ? '#ffffff' : C.ice, drag: 1.5 });
      }
    }
    X.list = X.list.filter(f => f.t < f.life);
    for (const [i, h] of X.hold) { h.t += dt; if (h.t >= 0) X.hold.delete(i); }
    const s = dt / 1000;
    for (const q of X.parts) {
      q.t += dt; if (q.t < 0) continue;
      q.vy += q.g * s; if (q.drag) { q.vx *= Math.max(0, 1 - q.drag * s); q.vy *= Math.max(0, 1 - q.drag * s); }
      q.x += q.vx * s; q.y += q.vy * s;
    }
    X.parts = X.parts.filter(q => q.t < q.life);
  };
  function onStart(f) {
    if (f.kind === 'orbboom') { // 破片・石・煙・火花（色の組と大きさに合わせる）
      const wx = W(f.at[0]), wy = W(f.at[1]), P = PAL[f.pal] || PAL.blue, S = f.sc || 1;
      if (f.debris) burst(wx, wy, Math.round(26 * S), { col: ['#6b5a48', '#85663e', '#a89070', '#3a332b'], sp: 130 * S, up: 90, g: 320, life: 900, mode: 'norm', size: 2, flat: 0.8 });
      burst(wx, wy, Math.round(30 * S), { col: P.spark, sp: 160 * S, up: 30, g: 40, life: 700, drag: 1.5 });
      if (f.debris) for (let i = 0; i < 9; i++) part({ delay: 60 + i * 30, x: wx + (R() - 0.5) * 30, y: wy + (R() - 0.5) * 12, vx: (R() - 0.5) * 20, vy: -8 - R() * 12, life: 1300, mode: 'norm', col: '#1d1a22', a: 0.65, size: 5, grow: 8 });
    }
    const wx = W(f.at[0]), wy = W(f.at[1]);
    if (f.kind === 'icewall') burst(wx, wy, 14, { col: [C.ice, '#ffffff', '#cfefff'], sp: 110, up: 40, g: 200, life: 500, size: 2 });
    if (f.kind === 'blade') { /* 粒は spawn で出している */ }
  }
  const dist = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
  // 光の球の大技（見本：作者が見せた動画の「青い光の球」。2Dドット向けに作り直した）
  // from から光を溜め（0.7秒）→ 球を放ち（0.25秒）→ to で渦を巻いて炸裂（1.2秒）。戻り値＝当たる時刻(ms)
  // o = { pal:'blue'|'fire'|'spirit'|'blood'|'gold'|'ice', sc: 大きさ(1), t0: 始まり(ms) }
  X.orbSkill = function (from, to, dir, V, o) {
    o = o || {}; const t0 = o.t0 || 0, pal = o.pal || 'blue', sc = o.sc || 1;
    const dv = EG.DIRS[dir == null ? 2 : dir] || [1, 0];
    add('orbcharge', t0, 720, { at: from, dv, pal });
    add('orbfly', t0 + 700, 240, { from: [from[0] + dv[0] * 0.45, from[1] + dv[1] * 0.3], to, pal });
    X.pulse(to, t0 + 940, { pal, sc, shake: 8, debris: true, distort: true, life: 1250 });
    return t0 + 940;
  };
  // 炸裂だけ（宝箱・灯火・番犬の出現などに使い回す）。o = { pal, sc, shake, debris, distort, life }
  X.pulse = function (at, d, o) {
    o = o || {}; const sc = o.sc || 1, P = PAL[o.pal || 'blue'];
    add('orbboom', d, o.life || Math.round(1250 * (0.5 + sc / 2)), { at, pal: o.pal || 'blue', sc, shake: o.shake || 0, debris: !!o.debris, distort: !!o.distort });
    add('glow', d, Math.round(900 * (0.5 + sc / 2)), { at, col: P.mid, r: 70 * sc });
  };
  // 札の召喚（見本：作者が見せた動画の「主人公の頭上に札が弧を描いて並び、敵へ光の柱が落ちる」）
  // at の頭上に n 枚の刻板が弧に並び → 足元に魔法陣 → 札が targets へ飛び、光の柱が落ちる。
  // targets が空なら札は回りながら主人公へ戻る（再調律など）。戻り値＝柱が落ちる時刻(ms)
  X.cardRite = function (at, targets, o) {
    o = o || {}; const t0 = o.t0 || 0, n = o.n || 7, pal = o.pal || 'gold', sc = o.sc || 1, P = PAL[pal];
    const strike = t0 + Math.round(1000 * (o.speed || 1));
    add('rite', t0, strike - t0 + 650, { at, n, targets: targets || [], strike: strike - t0, pal, sc });
    add('glow', t0 + 300, strike - t0 + 300, { at, col: P.mid, r: 40 * sc });
    (targets || []).forEach((tg, i) => {
      add('pillar', strike + i * 60, 700, { at: tg, pal, shake: i === 0 ? 5 : 0 });
      X.pulse(tg, strike + i * 60 + 40, { pal, sc: 0.5 });
    });
    return strike;
  };
  // ボスの大技の見本（設計\12 の6章。②の対面戦を作るときに使う）。戻り値＝当たる時刻(ms)
  X.bossMove = function (name, at, tiles, o) {
    o = o || {}; const t0 = o.t0 || 0; tiles = tiles || EG.area(at[0], at[1], 1);
    switch (name) {
      case 'tilt': { // 天秤の傾き：上から真鍮の鎖が2本降り、画面が揺れ、金の光
        add('pillar', t0, 900, { at: [at[0] - 3, at[1]], pal: 'gold', shake: 0 }); add('pillar', t0 + 120, 900, { at: [at[0] + 3, at[1]], pal: 'gold', shake: 6 });
        add('tiltfx', t0 + 200, 700, {}); X.pulse(at, t0 + 400, { pal: 'gold', sc: 0.8, distort: true });
        return t0 + 400;
      }
      case 'execution': { // 鐘楼の処刑：大きな影が広がり、1拍の静けさ、衝撃
        add('shadow', t0, 900, { tiles }); X.pulse(at, t0 + 900, { pal: 'blood', sc: 1, shake: 9, debris: true, distort: true });
        tiles.forEach((p, i) => dust(p, t0 + 900 + i * 10, 3));
        return t0 + 900;
      }
      case 'thunder': { // 断罪の雷鳴：太い紫電が3本、残像
        [[-2, -1], [0, 1], [2, 0]].forEach(([dx, dy], i) => { const p = [at[0] + dx, at[1] + dy]; add('pillar', t0 + i * 140, 700, { at: p, pal: 'spirit', shake: 5 }); add('bolt', t0 + i * 140, 300, { from: [p[0], p[1] - 4], to: p }); X.pulse(p, t0 + i * 140 + 40, { pal: 'spirit', sc: 0.4 }); });
        return t0 + 320;
      }
      case 'ash': { // 灰の降下：画面全体に黒い煤が降る
        for (let i = 0; i < 90; i++) part({ delay: t0 + i * 12, x: W(at[0]) + (R() - 0.5) * 300, y: W(at[1]) - 110 - R() * 20, vx: (R() - 0.5) * 12, vy: 50 + R() * 40, life: 2200, mode: 'norm', col: R() < 0.6 ? '#6a6470' : '#9a8a7a', a: 0.85, size: R() < 0.3 ? 3 : 2 });
        tiles.forEach((p, i) => flame(p, t0 + 1200 + i * 30, 0.5));
        return t0 + 1200;
      }
      case 'torrent': { // 残響の奔流：青白い帯が渦を巻いて中心へ集まり、大きく弾ける
        add('orbcharge', t0, 900, { at, dv: [0, 0], pal: 'blue' }); add('swirl', t0, 900, { at });
        X.pulse(at, t0 + 900, { pal: 'blue', sc: 1.1, shake: 8, distort: true, debris: true });
        return t0 + 900;
      }
      case 'coffin': { // 棺の封印：四隅から石柱がせり上がり、暗くなる
        [[-3, -2], [3, -2], [-3, 2], [3, 2]].forEach(([dx, dy], i) => { const p = [at[0] + dx, at[1] + dy]; X.pulse(p, t0 + i * 120, { pal: 'earth', sc: 0.35, debris: true, shake: 4 }); dust(p, t0 + i * 120, 8); });
        add('shadow', t0 + 500, 900, { tiles: EG.area(at[0], at[1], 3), soft: true });
        return t0 + 500;
      }
      case 'hymn': { // 蝕む聖歌：白い光の輪がゆっくり広がり、床が黒ずむ
        for (let i = 0; i < 4; i++) { add('ringfx', t0 + i * 220, 700, { at, col: '#ffffff', big: 2 + i }); add('glow', t0 + i * 220, 700, { at, col: '#d8c8ff', r: 20 + i * 14 }); }
        add('shadow', t0 + 300, 1100, { tiles: EG.area(at[0], at[1], 2), soft: true });
        return t0 + 300;
      }
      case 'rewind': { // 刻限の巻き戻し：時計の輪が逆に回り、散った光が吸い戻され、影が元の場所へ帰る
        add('ringfx', t0, 900, { at, col: '#c8a040', big: true });
        for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, d = 56 + (i % 3) * 10; part({ delay: t0 + i * 20, x: W(at[0]) + Math.cos(a) * d, y: W(at[1]) + Math.sin(a) * d, vx: -Math.cos(a) * d * 1.4, vy: -Math.sin(a) * d * 1.4, life: 650, col: i % 2 ? '#ffe08a' : '#9fe6ff', size: 2 }); }
        (tiles || []).forEach((t, i) => add('ghost', t0 + 150 + i * 50, 700, { x: t[0], y: t[1], a: 0.5 }));
        add('tiltfx', t0 + 300, 400, {});
        X.pulse(at, t0 + 700, { pal: 'gold', sc: 0.7, distort: true });
        return t0 + 700;
      }
      case 'mirror': { // 鏡の反転：銀の枠が光り、左右が入れ替わる閃き
        add('tiltfx', t0, 500, { flip: true }); X.pulse(at, t0 + 200, { pal: 'ice', sc: 0.7, distort: true });
        return t0 + 200;
      }
    }
    return t0;
  };
  X.clear = function () { X.list = []; X.parts = []; X.hold.clear(); };
  X.busy = function () { return X.list.length > 0; };

  // ---------- 描く ----------
  // ctx は地図の描画と同じ座標（render2d の中で呼ぶ）。toS(x,y) はマス→画面の左上。
  X.draw = function (ctx, toS, V, time) {
    const o = toS(0, 0);
    const SX = (wx) => Math.round(o[0] + wx), SY = (wy) => Math.round(o[1] + wy);
    const TX = (tx) => o[0] + (tx + 0.5) * TS, TY = (ty) => o[1] + (ty + 0.5) * TS;
    ctx.save();
    // 鏡盾が効いている間はうっすら光る盾
    const p = V && V.S && EG.player(V.S);
    if (p && EG.hasStatus && EG.hasStatus(p, 'mirror')) {
      const a = V.anim.p || p; ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = rgba('#c0d8ff', 0.25 + 0.1 * Math.sin(time / 150));
      ring(ctx, TX(a.x), TY(a.y) - 2, 10, 12, 1);
    }
    // 体力が3割を切ると、四隅から暗い幕が寄る（視界の収縮）
    if (p && p.hp > 0 && p.hp < p.hpMax * 0.3) {
      ctx.globalCompositeOperation = 'source-over';
      const a = 0.35 + 0.12 * Math.sin(time / 260), cw = ctx.canvas.width, chh = 224;
      for (let i = 0; i < 10; i++) { ctx.fillStyle = 'rgba(0,0,0,' + (a * (1 - i / 10)).toFixed(3) + ')'; ctx.setTransform(1, 0, 0, 1, 0, 0); const sc = cw / 480; ctx.fillRect(0, i * 3 * sc, cw, 3 * sc); ctx.fillRect(0, (chh - 3 - i * 3) * sc, cw, 3 * sc); ctx.fillRect(i * 4 * sc, 0, 4 * sc, chh * sc); ctx.fillRect((480 - 4 - i * 4) * sc, 0, 4 * sc, chh * sc); }
      ctx.restore(); ctx.save();
    }
    // 煙・血（ふつうに重ねる）を先に、光（加算）を後に
    for (const pass of ['norm', 'add']) {
      ctx.globalCompositeOperation = pass === 'add' ? 'lighter' : 'source-over';
      for (const q of X.parts) {
        if (q.t < 0 || q.mode !== pass) continue;
        const k = q.t / q.life, sz = Math.max(1, Math.round(q.size + q.grow * k));
        ctx.fillStyle = rgba(q.col, q.a * (pass === 'add' ? (1 - k) : (1 - k * k)));
        const x = SX(q.x), y = SY(q.y);
        if (q.cross) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
        else if (sz > 2) disc(ctx, x, y, sz / 2);
        else ctx.fillRect(x, y, sz, sz);
      }
      for (const f of X.list) { if (f.t < 0) continue; drawFx(ctx, f, pass, TX, TY, V, time); }
    }
    ctx.restore();
  };

  function drawFx(ctx, f, pass, TX, TY, V, time) {
    const k = Math.min(1, f.t / f.life);
    switch (f.kind) {
      case 'slash': { // 白い弧（09 の1コマ目）
        if (pass !== 'add') return;
        const fx = TX(f.from[0]), fy = TY(f.from[1]), cx = TX(f.to[0]), cy = TY(f.to[1]) - 2;
        const base = Math.atan2(cy - fy, cx - fx), rad = 11 * f.scale;
        const reveal = Math.min(1, k / 0.35), fade = k < 0.35 ? 1 : 1 - (k - 0.35) / 0.65;
        const a0 = base - 1.4, a1 = base + 1.4, n = 22;
        for (let i = 0; i <= n * reveal; i++) {
          const u = i / n, a = a0 + (a1 - a0) * u, w = Math.sin(u * Math.PI) * 2.6 * f.scale;
          const ry = f.low ? 0.45 : 0.8;
          const x = cx - Math.cos(base) * 4 + Math.cos(a) * rad, y = cy - Math.sin(base) * 4 + Math.sin(a) * rad * ry + (f.low ? 5 : 0);
          ctx.fillStyle = rgba('#c9b8a0', 0.5 * fade); ctx.fillRect(Math.round(x - w), Math.round(y - w / 2), Math.ceil(w * 2), Math.ceil(w));
          ctx.fillStyle = rgba(C.white, 0.95 * fade); ctx.fillRect(Math.round(x - w / 2), Math.round(y), Math.max(1, Math.round(w)), 1);
        }
        return;
      }
      case 'claw': { // 敵の爪：赤い3本線
        if (pass !== 'add') return;
        const cx = TX(f.to[0]), cy = TY(f.to[1]) - 2, rv = Math.min(1, k / 0.3), fade = 1 - k;
        ctx.fillStyle = rgba('#ff3a2a', 0.85 * fade);
        for (let j = -1; j <= 1; j++) line(ctx, cx - 5 + j * 3, cy - 6, cx - 5 + j * 3 + 8 * rv, cy - 6 + 11 * rv, 1);
        return;
      }
      case 'thrust': { // まっすぐな光の筋（09 の2コマ目）
        if (pass !== 'add') return;
        const x0 = TX(f.from[0]), y0 = TY(f.from[1]) - 2, x1 = TX(f.to[0]), y1 = TY(f.to[1]) - 2;
        const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1;
        const ex = x1 + dx / L * 6, ey = y1 + dy / L * 6, rv = Math.min(1, k / 0.25), fade = 1 - Math.max(0, (k - 0.25) / 0.75);
        ctx.fillStyle = rgba(C.gold, 0.4 * fade); line(ctx, x0, y0, x0 + (ex - x0) * rv, y0 + (ey - y0) * rv, 3);
        ctx.fillStyle = rgba(C.white, fade); line(ctx, x0, y0, x0 + (ex - x0) * rv, y0 + (ey - y0) * rv, 1);
        return;
      }
      case 'arrow': { // 火の矢（09 の4コマ目）
        if (pass !== 'add') return;
        const T = f.sp * Math.max(1, dist(f.from, f.to)), kk = Math.min(1, f.t / T);
        if (kk >= 1) { const g = 1 - (f.t - T) / Math.max(1, f.life - T); glow(ctx, TX(f.to[0]), TY(f.to[1]) - 2, 14, C.white, 0.6 * g); return; }
        const hx = TX(f.from[0] + (f.to[0] - f.from[0]) * kk), hy = TY(f.from[1] + (f.to[1] - f.from[1]) * kk) - 3;
        const ang = Math.atan2(f.to[1] - f.from[1], f.to[0] - f.from[0]), cx = Math.cos(ang), cy = Math.sin(ang);
        const col = f.el === 'ice' ? C.ice : f.el === 'thunder' ? C.thunder : f.el === 'spirit' ? C.spirit : f.el === 'water' ? C.water : C.fire;
        glow(ctx, hx, hy, 9, col, 0.5);
        ctx.fillStyle = rgba(col, 0.9); line(ctx, hx - cx * 9, hy - cy * 9, hx, hy, 2);
        ctx.fillStyle = rgba(C.white, 1); line(ctx, hx - cx * 4, hy - cy * 4, hx + cx * 2, hy + cy * 2, 1);
        ctx.fillStyle = rgba(C.gold, 1); ctx.fillRect(Math.round(hx - cy * 2), Math.round(hy + cx * 2), 1, 1); ctx.fillRect(Math.round(hx + cy * 2), Math.round(hy - cx * 2), 1, 1);
        return;
      }
      case 'fuse': {
        if (pass !== 'add') return;
        const n = Math.min(f.tiles.length, Math.floor(f.t / f.sp) + 1), fade = 1 - k * 0.6;
        for (let i = 0; i < n; i++) { const p = f.tiles[i]; glow(ctx, TX(p[0]), TY(p[1]) + 3, 7, C.fire, 0.35 * fade); }
        return;
      }
      case 'boom': { // 連鎖爆炎（09 の5コマ目・動画）：白い芯→火の玉→衝撃波の輪
        if (pass !== 'add') return;
        const cx = TX(f.at[0]), cy = TY(f.at[1]);
        glow(ctx, cx, cy, 46, '#ff8a3d', 0.32 * (1 - k)); // 闇を押しのける光
        if (k < 0.12) { ctx.fillStyle = rgba(C.white, 1); disc(ctx, cx, cy, 3 + k / 0.12 * 8); }
        const fk = Math.min(1, k / 0.45), r = 5 + 12 * Math.sqrt(fk), fade = k < 0.45 ? 1 : 1 - (k - 0.45) / 0.55;
        const wob = (time / 40) % 2 < 1 ? 0 : 1;
        ctx.fillStyle = rgba(C.fire, 0.55 * fade); disc(ctx, cx, cy - 2 - fk * 3, r + wob);
        ctx.fillStyle = rgba(C.amber, 0.7 * fade); disc(ctx, cx, cy - 3 - fk * 4, r * 0.7);
        ctx.fillStyle = rgba(C.white, 0.8 * fade * (1 - fk * 0.6)); disc(ctx, cx, cy - 3 - fk * 4, r * 0.35);
        const rr = 4 + 30 * Math.min(1, k / 0.6);
        ctx.fillStyle = rgba('#ffe0b0', 0.7 * Math.max(0, 1 - k / 0.6)); ring(ctx, cx, cy + 2, rr, rr * 0.5, k < 0.3 ? 2 : 1);
        return;
      }
      case 'bolt': { // 雷の針（10 の2コマ目）
        if (pass !== 'add') return;
        const fade = 1 - k, seed = Math.floor(f.t / 50);
        const x0 = TX(f.from[0]), y0 = TY(f.from[1]) - 3, x1 = TX(f.to[0]), y1 = TY(f.to[1]) - 3;
        glow(ctx, x1, y1, 16, C.thunder, 0.4 * fade);
        zig(ctx, x0, y0, x1, y1, seed, fade, 4);
        return;
      }
      case 'arcs': { // 感電：水たまりの中を枝分かれして走る
        if (pass !== 'add') return;
        const fade = 1 - k, seed = Math.floor(f.t / 45), cs = f.cells;
        for (let i = 0; i < cs.length; i++) {
          const a = cs[i]; let b = null, bd = 99;
          for (let j = 0; j < i; j++) { const dd = dist(a, cs[j]); if (dd < bd) { bd = dd; b = cs[j]; } }
          ctx.fillStyle = rgba(C.thunder, 0.12 * fade); ctx.fillRect(Math.round(TX(a[0]) - 8), Math.round(TY(a[1]) - 8), 16, 16);
          if (b) zig(ctx, TX(b[0]), TY(b[1]), TX(a[0]), TY(a[1]), seed + i * 7, fade, 3);
          else glow(ctx, TX(a[0]), TY(a[1]), 14, C.thunder, 0.5 * fade);
        }
        return;
      }
      case 'breath': { // 凍える息：白い冷気の帯（10 の3コマ目）
        if (pass !== 'add') return;
        const T = f.sp * Math.max(1, dist(f.from, f.to)), rv = Math.min(1, f.t / T), fade = f.t < T ? 1 : 1 - (f.t - T) / Math.max(1, f.life - T);
        const x0 = TX(f.from[0]), y0 = TY(f.from[1]) - 3, x1 = TX(f.to[0]) + f.dv[0] * 6, y1 = TY(f.to[1]) + f.dv[1] * 6 - 3;
        ctx.fillStyle = rgba(C.ice, 0.22 * fade); line(ctx, x0, y0, x0 + (x1 - x0) * rv, y0 + (y1 - y0) * rv, 7);
        ctx.fillStyle = rgba('#ffffff', 0.35 * fade); line(ctx, x0, y0, x0 + (x1 - x0) * rv, y0 + (y1 - y0) * rv, 3);
        return;
      }
      case 'icewall': { // 霜柱：床から氷の結晶が突き上がる（10 の4コマ目）
        const cx = TX(f.at[0]), by = TY(f.at[1]) + 6, g = Math.min(1, k / 0.18), fade = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
        if (pass === 'add') {
          glow(ctx, cx, by - 6, 16, C.ice, 0.45 * fade);
          const spikes = [[-5, 9], [-2, 15], [1, 20], [4, 13], [6, 8]];
          for (const [dx, h] of spikes) {
            const hh = Math.round(h * g);
            for (let y = 0; y < hh; y++) { const w = Math.max(1, Math.round(2.5 * (1 - y / h))); ctx.fillStyle = rgba(y > hh - 3 ? '#ffffff' : C.ice, 0.85 * fade); ctx.fillRect(Math.round(cx + dx - w / 2), by - y, w, 1); }
          }
        }
        return;
      }
      case 'ripple': {
        if (pass !== 'add') return;
        const cx = TX(f.at[0]), cy = TY(f.at[1]) + 3, r = 3 + 9 * k;
        ctx.fillStyle = rgba(C.water2, 0.6 * (1 - k)); ring(ctx, cx, cy, r, r * 0.45, 1);
        return;
      }
      case 'glow': if (pass === 'add') glow(ctx, TX(f.at[0]), TY(f.at[1]), f.r || 16, f.col, 0.45 * (1 - k)); return;
      case 'ringfx': if (pass === 'add') { const r = (3 + 8 * k) * (f.big || 1); ctx.fillStyle = rgba(f.col, 0.8 * (1 - k)); ring(ctx, TX(f.at[0]), TY(f.at[1]) + 3, r, r * 0.5, 1); } return;
      case 'lob': { // 放物線で投げる
        const kk = Math.min(1, k * 1.1), x = TX(f.from[0] + (f.to[0] - f.from[0]) * kk), y = TY(f.from[1] + (f.to[1] - f.from[1]) * kk) - Math.sin(kk * Math.PI) * 14 - 2;
        if (kk >= 1) return;
        if (pass === 'norm') { ctx.fillStyle = rgba(f.col, 0.95); disc(ctx, x, y, 2); }
        else if (f.col === C.water) { ctx.fillStyle = rgba(C.water2, 0.6); ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 1, 1); }
        return;
      }
      case 'mirror': { // 鏡盾：丸い光の盾が現れる（10 の5コマ目）
        if (pass !== 'add') return;
        const cx = TX(f.at[0]) + f.dv[0] * 7, cy = TY(f.at[1]) + f.dv[1] * 5 - 3, g = Math.min(1, k / 0.25), fade = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
        const rx = (f.dv[0] && !f.dv[1] ? 4 : 9) * g, ry = 11 * g;
        ctx.fillStyle = rgba('#c0d8ff', 0.18 * fade); disc2(ctx, cx, cy, rx, ry);
        ctx.fillStyle = rgba('#ffffff', 0.9 * fade); ring(ctx, cx, cy, rx, ry, 1);
        if (k < 0.3) glow(ctx, cx, cy, 18, '#c0d8ff', 0.5 * (1 - k / 0.3));
        return;
      }
      case 'guard': {
        if (pass !== 'add') return;
        const cx = TX(f.at[0]) + f.dv[0] * 6, cy = TY(f.at[1]) + f.dv[1] * 4 - 3, fade = 1 - k;
        ctx.fillStyle = rgba('#c0c0ff', 0.8 * fade); ring(ctx, cx, cy, 4, 5, 1);
        ctx.fillStyle = rgba('#ffffff', fade); ctx.fillRect(Math.round(cx) - 1, Math.round(cy) - 3 + Math.round(k * 6), 2, 1);
        return;
      }
      case 'chain': { // 引き寄せ：紫の鎖（10 の6コマ目）
        if (pass !== 'add') return;
        const pa = f.owner ? (V.anim[f.owner] || { x: f.from[0], y: f.from[1] }) : f.rev ? { x: f.from[0], y: f.from[1] } : (V.anim.p || EG.player(V.S)); if (!pa) return;
        const x0 = TX(pa.x), y0 = TY(pa.y) - 3;
        let tx, ty;
        const out = Math.min(1, k / 0.3);
        if (f.victim && V.anim[f.victim] && k > 0.3) { tx = TX(V.anim[f.victim].x); ty = TY(V.anim[f.victim].y) - 3; }
        else { const end = f.vfrom || f.to; tx = x0 + (TX(end[0]) - x0) * out; ty = y0 + (TY(end[1]) - 3 - y0) * out; }
        const L = Math.hypot(tx - x0, ty - y0), n = Math.floor(L / 3), fade = k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25;
        glow(ctx, tx, ty, 8, C.spirit, 0.4 * fade);
        for (let i = 0; i <= n; i++) { const u = i / Math.max(1, n); ctx.fillStyle = rgba(i % 2 ? '#d8c8ff' : C.spirit, 0.9 * fade); ctx.fillRect(Math.round(x0 + (tx - x0) * u) - (i % 2), Math.round(y0 + (ty - y0) * u), i % 2 ? 2 : 1, i % 2 ? 1 : 2); }
        return;
      }
      case 'swirl': { // 残響の息吹：紫の渦と舞う札（10 の6コマ目）
        if (pass !== 'add') return;
        const cx = TX(f.at[0]), cy = TY(f.at[1]) - 2, fade = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
        for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 4 + f.t / 120, r = 3 + i * 0.4 * (0.5 + k); ctx.fillStyle = rgba(C.spirit, 0.5 * fade * (1 - i / 50)); ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.5), 1, 1); }
        for (let j = 0; j < 4; j++) { const a = j / 4 * Math.PI * 2 + f.t / 200, r = 12 + 4 * k; const x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r * 0.5 - k * 8); ctx.fillStyle = rgba('#e8dcc0', 0.85 * fade); ctx.fillRect(x - 1, y - 2, 3, 4); ctx.fillStyle = rgba(C.spirit, fade); ctx.fillRect(x, y - 1, 1, 2); }
        return;
      }
      case 'card': {
        if (pass !== 'add') return;
        const cx = TX(f.at[0]), cy = TY(f.at[1]) - 6 - k * 10, fade = 1 - k;
        glow(ctx, cx, cy, 8, f.col, 0.5 * fade);
        ctx.fillStyle = rgba('#e8dcc0', fade); ctx.fillRect(Math.round(cx) - 2, Math.round(cy) - 3, 5, 7);
        ctx.fillStyle = rgba(f.col, fade); ctx.fillRect(Math.round(cx) - 1, Math.round(cy) - 1, 3, 3);
        return;
      }
      case 'ghost': { // 背後取り：残像（09 の3コマ目）
        if (pass !== 'norm') return;
        const cx = TX(f.x), cy = TY(f.y), a = f.a * (1 - k);
        ctx.fillStyle = rgba('#a89070', a); ctx.fillRect(Math.round(cx) - 3, Math.round(cy) - 4, 6, 9); ctx.fillRect(Math.round(cx) - 2, Math.round(cy) - 8, 4, 4);
        return;
      }
      case 'cross': { // 赤い十字の閃き
        if (pass !== 'add') return;
        const cx = TX(f.at[0]), cy = TY(f.at[1]) - 2, s = (f.big ? 9 : 6) * Math.min(1, k / 0.2), fade = 1 - k;
        glow(ctx, cx, cy, f.big ? 14 : 8, f.col, 0.5 * fade);
        ctx.fillStyle = rgba(f.col, fade); line(ctx, cx - s, cy - s, cx + s, cy + s, 1); line(ctx, cx - s, cy + s, cx + s, cy - s, 1);
        ctx.fillStyle = rgba('#ffffff', fade); ctx.fillRect(Math.round(cx) - 1, Math.round(cy) - 1, 2, 2);
        return;
      }
      case 'tendrils': { // 断罪の刃：自分の血が渦を巻いて立ちのぼる（09 の6コマ目）
        const cx = TX(f.at[0]), cy = TY(f.at[1]), fade = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
        if (pass === 'norm') for (let j = 0; j < 3; j++) for (let i = 0; i < 18; i++) {
          const u = i / 18; if (u > k * 1.6) break;
          const x = cx + Math.sin(u * 6 + j * 2.1 + f.t / 80) * (4 + u * 4), y = cy + 4 - u * 22;
          ctx.fillStyle = rgba(j === 1 ? C.blood2 : C.blood, 0.9 * fade); ctx.fillRect(Math.round(x), Math.round(y), 1, 2);
        }
        else glow(ctx, cx, cy - 6, 12, '#ff3a2a', 0.3 * fade);
        return;
      }
      case 'blade': { // 断罪の刃：赤黒い大きな刃が振り下ろされる
        const cx = TX(f.at[0]), gy = TY(f.at[1]) + 6, drop = Math.min(1, k / 0.15), fade = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45;
        const tipY = gy - 30 + 30 * drop, top = tipY - 30;
        if (pass === 'norm') {
          for (let y = top; y < tipY; y++) { const u = (y - top) / 30; const w = u > 0.85 ? Math.max(1, Math.round((1 - u) / 0.15 * 3)) : 3; ctx.fillStyle = rgba(C.blood, fade); ctx.fillRect(Math.round(cx - w), Math.round(y), w * 2 + 1, 1); }
          ctx.fillStyle = rgba('#3a1414', fade); ctx.fillRect(Math.round(cx) - 6, Math.round(top) - 1, 13, 2); ctx.fillRect(Math.round(cx) - 1, Math.round(top) - 7, 3, 6);
          if (drop >= 1) { ctx.fillStyle = rgba('#050506', 0.8 * fade); for (const [dx, dy] of [[-8, 1], [-5, 3], [6, 2], [9, -1], [2, 4]]) line(ctx, cx, gy, cx + dx, gy + dy, 1); }
        } else {
          ctx.fillStyle = rgba('#ff3a2a', 0.8 * fade); for (let y = top; y < tipY - 2; y++) ctx.fillRect(Math.round(cx) + 3, Math.round(y), 1, 1);
          glow(ctx, cx, tipY - 10, 18, '#ff2a1a', 0.45 * fade);
          if (drop >= 1 && k < 0.3) glow(ctx, cx, gy, 26, '#ff5a3a', 0.6 * (1 - k / 0.3));
        }
        return;
      }
      case 'corpse': {
        if (pass !== 'norm' || !EG.drawUnit) return;
        const o0 = TX(0) - 0.5 * TS, o1 = TY(0) - 0.5 * TS, sx = Math.round(o0 + f.at[0] * TS), sy = Math.round(o1 + f.at[1] * TS);
        if (f.t < f.hitAt) { EG.drawUnit(ctx, f.u, sx, sy, time); return; }
        const kk = (f.t - f.hitAt) / 160; // 白く光って沈む
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - kk); EG.drawUnit(ctx, f.u, sx, sy + Math.round(kk * 4), time);
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba('#ffffff', 0.6 * (1 - kk)); ctx.fillRect(sx + 3, sy + 3 + Math.round(kk * 4), 10, 12); ctx.restore();
        return;
      }
      case 'orbcharge': { // 光を溜める：渦が縮み、球が育つ
        if (pass !== 'add') return;
        const P = PAL[f.pal] || PAL.blue, cx = TX(f.at[0]) + f.dv[0] * 7, cy = TY(f.at[1]) + f.dv[1] * 5 - 6, g = Math.min(1, k / 0.9);
        glow(ctx, cx, cy, 14 + 16 * g, P.mid, 0.35 + 0.25 * g);
        for (let i = 0; i < 36; i++) { const u = ((f.t / 500) + i / 36) % 1, r = (1 - u) * 22, a = i * 0.9 + f.t / 70; ctx.fillStyle = rgba(i % 3 ? P.light : '#ffffff', 0.8 * u); ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.6), 1, 1); }
        ctx.fillStyle = rgba(P.mid, 0.7); disc(ctx, cx, cy, 1.5 + 3.5 * g);
        ctx.fillStyle = rgba('#ffffff', 0.95); disc(ctx, cx, cy, 0.8 + 2 * g);
        if (k > 0.5) { ctx.fillStyle = rgba(P.ring, (k - 0.5) * 1.6); ring(ctx, cx, cy + 9, 6 + 4 * g, 2.5 + 1.5 * g, 1); }
        return;
      }
      case 'orbfly': {
        if (pass !== 'add') return;
        const P = PAL[f.pal] || PAL.blue, kk = k * k, cx = TX(f.from[0] + (f.to[0] - f.from[0]) * kk), cy = TY(f.from[1] + (f.to[1] - f.from[1]) * kk) - 6;
        glow(ctx, cx, cy, 22, P.mid, 0.6);
        ctx.fillStyle = rgba(P.mid, 0.8); disc(ctx, cx, cy, 5);
        ctx.fillStyle = rgba('#ffffff', 1); disc(ctx, cx, cy, 2.5);
        return;
      }
      case 'orbboom': { // 炸裂：白い閃光→渦を巻く光の球→二重の衝撃波→ゆがみ→縮んで消える
        const P = PAL[f.pal] || PAL.blue, S = f.sc || 1, cx = TX(f.at[0]), cy = TY(f.at[1]) - 4 * S;
        const grow = Math.min(1, k / 0.18), shrink = k < 0.62 ? 1 : Math.max(0, 1 - (k - 0.62) / 0.3);
        const r = S * (6 + 16 * Math.sqrt(grow)) * (0.6 + 0.4 * shrink) * (k < 0.62 ? 1 : shrink);
        if (pass === 'norm') {
          // 空気のゆがみ：球の周りを少しだけ拡大して描き直す（熱気のような揺らぎ）
          if (f.distort && k < 0.75 && ctx.getTransform) {
            const m = ctx.getTransform(), R0 = 34 * S, s = 1 + 0.07 * Math.sin(k * 30) * (1 - k);
            ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy + 3, R0, R0 * 0.75, 0, 0, Math.PI * 2); ctx.clip();
            try { ctx.drawImage(ctx.canvas, m.a * (cx - R0) + m.e, m.d * (cy - R0) + m.f, m.a * R0 * 2, m.d * R0 * 2, cx - R0 * s, cy - R0 * s, R0 * 2 * s, R0 * 2 * s); } catch (e) {}
            ctx.restore();
          }
          // 地面のひび（暗い線）
          if (!f.debris) return;
          ctx.fillStyle = rgba('#050506', 0.7 * (1 - k));
          for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.4, L = 10 + (i * 7) % 9; line(ctx, cx, cy + 8, cx + Math.cos(a) * L, cy + 8 + Math.sin(a) * L * 0.45, 1); }
          return;
        }
        glow(ctx, cx, cy, S * (30 + 30 * grow), P.light, 0.55 * shrink);
        if (k < 0.05) { ctx.fillStyle = rgba('#ffffff', 1 - k / 0.05 * 0.5); disc(ctx, cx, cy, S * (6 + k / 0.05 * 9)); }
        // 球の体
        ctx.fillStyle = rgba(P.deep, 0.55 * shrink); disc(ctx, cx, cy, r);
        ctx.fillStyle = rgba(P.mid, 0.55 * shrink); disc(ctx, cx, cy, r * 0.75);
        // 渦の腕（3本が回る）
        for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 26; i++) {
          const u = i / 26, a = arm * 2.094 + u * 4.2 - f.t / 90, rr = r * (0.15 + 0.85 * u);
          ctx.fillStyle = rgba(u < 0.5 ? '#ffffff' : P.light, 0.9 * shrink * (1 - u * 0.5));
          ctx.fillRect(Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr * 0.85), u < 0.4 ? 2 : 1, 1);
        }
        ctx.fillStyle = rgba('#ffffff', 0.95 * shrink); disc(ctx, cx, cy, Math.max(1, r * 0.22));
        ctx.fillStyle = rgba(P.ring, 0.8 * shrink); ring(ctx, cx, cy, r, r * 0.92, 1); // ふち
        // 二重の衝撃波（見下ろしなので横長）
        for (const [d0, sp] of [[0, 1], [0.12, 0.8]]) {
          const kk = (k - d0) / 0.5; if (kk < 0 || kk > 1) continue;
          const rr = S * (8 + 52 * Math.sqrt(kk) * sp);
          ctx.fillStyle = rgba(P.ring, 0.75 * (1 - kk)); ring(ctx, cx, cy + 8 * S, rr, rr * 0.42, kk < 0.3 ? 2 : 1);
        }
        // 足元の光
        ctx.fillStyle = rgba(P.mid, 0.25 * shrink); disc2(ctx, cx, cy + 8 * S, r * 1.3, r * 0.5);
        return;
      }
      case 'rite': { // 札の召喚：頭上の弧・光の鎖・足元の魔法陣・札が飛ぶ
        const P = PAL[f.pal] || PAL.gold, S = f.sc, cx = TX(f.at[0]), cy = TY(f.at[1]), T = f.strike;
        const fade = f.t < T ? 1 : Math.max(0, 1 - (f.t - T) / 650);
        const R1 = 20 * S, pts = [];
        for (let i = 0; i < f.n; i++) {
          const appear = i * 55, a = Math.PI * (0.12 + 0.76 * i / Math.max(1, f.n - 1)); // 頭上の弧（左→右）
          if (f.t < appear) continue;
          const ap = Math.min(1, (f.t - appear) / 120);
          let x = cx - Math.cos(a) * R1, y = cy - 6 - Math.sin(a) * R1 * 0.8 - (1 - ap) * 6;
          const tg = f.targets.length ? f.targets[i % f.targets.length] : null;
          if (f.t > T - 200) { // 飛ぶ：敵へ / いなければ回って主人公へ戻る
            const u = Math.min(1, (f.t - (T - 200)) / 200);
            if (tg) { x = x + (TX(tg[0]) - x) * u * u; y = y + (TY(tg[1]) - 14 - y) * u * u; }
            else { const b = a + u * 3; x = cx - Math.cos(b) * R1 * (1 - u); y = cy - 4 - Math.sin(b) * R1 * 0.8 * (1 - u); }
            if (u >= 1) continue;
          }
          pts.push([x, y, ap]);
        }
        if (pass === 'norm') {
          for (const [x, y, ap] of pts) { // 刻板：暗い板と金のふち
            ctx.fillStyle = rgba('#141218', ap); ctx.fillRect(Math.round(x) - 2, Math.round(y) - 3, 5, 7);
            ctx.fillStyle = rgba(P.mid, ap); ctx.fillRect(Math.round(x) - 2, Math.round(y) - 3, 5, 1); ctx.fillRect(Math.round(x) - 2, Math.round(y) + 3, 5, 1); ctx.fillRect(Math.round(x) - 2, Math.round(y) - 3, 1, 7); ctx.fillRect(Math.round(x) + 2, Math.round(y) - 3, 1, 7);
          }
          return;
        }
        // 光の鎖（札と札のあいだに光の点）
        for (let i = 1; i < pts.length; i++) {
          const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
          for (let j = 0; j < 4; j++) { const u = (j + ((f.t / 120) % 1)) / 4; ctx.fillStyle = rgba(j % 2 ? '#ffffff' : P.light, 0.8 * fade); ctx.fillRect(Math.round(x0 + (x1 - x0) * u), Math.round(y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * 2), 1, 1); }
        }
        for (const [x, y, ap] of pts) { glow(ctx, x, y, 7, P.light, 0.45 * ap); ctx.fillStyle = rgba(P.light, ap); ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
        // 足元の魔法陣（回る点の輪と、内側の渦）
        const g = Math.min(1, Math.max(0, (f.t - 250) / 250)) * fade;
        if (g > 0) {
          const rx = 16 * S, ry = 6.5 * S, gy = cy + 6;
          ctx.fillStyle = rgba(P.mid, 0.25 * g); disc2(ctx, cx, gy, rx, ry);
          ctx.fillStyle = rgba(P.ring, 0.85 * g); ring(ctx, cx, gy, rx, ry, 1); ring(ctx, cx, gy, rx * 0.62, ry * 0.62, 1);
          for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + f.t / 400; ctx.fillStyle = rgba('#ffffff', g); ctx.fillRect(Math.round(cx + Math.cos(a) * rx * 0.81), Math.round(gy + Math.sin(a) * ry * 0.81), 1, 1); }
          for (let i = 0; i < 24; i++) { const u = i / 24, a = u * 6 - f.t / 150; ctx.fillStyle = rgba(P.light, 0.7 * g * (1 - u)); ctx.fillRect(Math.round(cx + Math.cos(a) * rx * 0.55 * u), Math.round(gy + Math.sin(a) * ry * 0.55 * u), 1, 1); }
          // 足元から立つ光
          ctx.fillStyle = rgba(P.light, 0.12 * g); ctx.fillRect(Math.round(cx) - 7, Math.round(gy) - 4, 1, 4); ctx.fillRect(Math.round(cx) + 7, Math.round(gy) - 4, 1, 4); // 魔法陣のふちから細い光（体にかぶらない）
        }
        return;
      }
      case 'pillar': { // 光の柱：天から落ち、ふちに虹色のにじみ（見本の動画の柱）
        if (pass !== 'add') return;
        const P = PAL[f.pal] || PAL.gold, cx = TX(f.at[0]), gy = TY(f.at[1]) + 5;
        const drop = Math.min(1, k / 0.12), fade = k < 0.35 ? 1 : 1 - (k - 0.35) / 0.65, top = gy - 120, bot = top + (gy - top) * drop;
        const w = Math.max(1, Math.round(4 * (k < 0.12 ? 1 : 1 - (k - 0.12) * 0.6)));
        ctx.fillStyle = rgba(P.mid, 0.35 * fade); ctx.fillRect(Math.round(cx) - w - 2, Math.round(top), w * 2 + 5, Math.round(bot - top));
        ctx.fillStyle = rgba('#ff5a4a', 0.35 * fade); ctx.fillRect(Math.round(cx) - w - 3, Math.round(top), 1, Math.round(bot - top)); // 虹のにじみ
        ctx.fillStyle = rgba('#4aa3ff', 0.35 * fade); ctx.fillRect(Math.round(cx) + w + 3, Math.round(top), 1, Math.round(bot - top));
        ctx.fillStyle = rgba('#ffffff', 0.95 * fade); ctx.fillRect(Math.round(cx) - Math.floor(w / 2), Math.round(top), Math.max(1, w), Math.round(bot - top));
        if (drop >= 1) { glow(ctx, cx, gy, 20, P.light, 0.6 * fade); ctx.fillStyle = rgba(P.ring, 0.8 * fade); const r = 4 + 14 * k; ring(ctx, cx, gy, r, r * 0.4, 1); }
        return;
      }
      case 'shadow': { // 大きな影：床が暗く沈む（鐘楼の処刑・棺の封印）
        if (pass !== 'norm') return;
        const a = (f.soft ? 0.35 : 0.6) * (k < 0.8 ? k / 0.8 : 1 - (k - 0.8) / 0.2);
        for (const [x, y] of f.tiles) { ctx.fillStyle = rgba('#000000', a); ctx.fillRect(Math.round(TX(x) - 8), Math.round(TY(y) - 8), 16, 16); }
        return;
      }
      case 'tiltfx': { // 画面の傾き・反転の閃き（地図の上に斜めの光の帯）
        if (pass !== 'add') return;
        const fade = 1 - k, cx = TX(0), w = ctx.canvas.width;
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
        for (let i = 0; i < 6; i++) { const x = (f.flip ? (1 - k) : k) * w * 1.4 - w * 0.2 + i * 6; ctx.fillStyle = rgba(f.flip ? '#cfefff' : '#ffd24a', 0.25 * fade); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 3, 0); ctx.lineTo(x - 60, 224); ctx.lineTo(x - 63, 224); ctx.fill(); }
        ctx.restore();
        return;
      }
      case 'hurt': { // レンが傷を受けた：画面の縁が赤く
        if (pass !== 'norm') return;
        const { LW, HUD_Y } = EG.VIEW, a = 0.35 * (1 - k);
        ctx.fillStyle = rgba('#a0302a', a); ctx.fillRect(0, 0, LW, 3); ctx.fillRect(0, HUD_Y - 3, LW, 3); ctx.fillRect(0, 0, 3, HUD_Y); ctx.fillRect(LW - 3, 0, 3, HUD_Y);
        return;
      }
    }
  }

  // ---------- ドットの形 ----------
  function disc(ctx, cx, cy, r) { if (r <= 0) return; const Rr = Math.ceil(r); for (let y = -Rr; y <= Rr; y++) { const w = Math.floor(Math.sqrt(Math.max(0, r * r - y * y))); if (w < 0) continue; ctx.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2 + 1, 1); } }
  function disc2(ctx, cx, cy, rx, ry) { if (rx <= 0 || ry <= 0) return; const Rr = Math.ceil(ry); for (let y = -Rr; y <= Rr; y++) { const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry)))); ctx.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2 + 1, 1); } }
  function ring(ctx, cx, cy, rx, ry, th) { const n = Math.max(16, Math.round((rx + ry) * 3)); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; ctx.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), th, th); } }
  function line(ctx, x0, y0, x1, y1, w) { const d = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= d; i++) { const t = i / d; ctx.fillRect(Math.round(x0 + (x1 - x0) * t - (w - 1) / 2), Math.round(y0 + (y1 - y0) * t - (w - 1) / 2), w, w); } }
  function glow(ctx, cx, cy, r, col, a) { // 光のにじみ（加算で重ねる前提）
    if (a <= 0 || r <= 0) return;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  // ジグザグの稲妻（seed ごとに形が変わってちらつく）
  function zig(ctx, x0, y0, x1, y1, seed, fade, amp) {
    let s = seed * 9301 + 49297; const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(L / 5)), nx = -(y1 - y0) / (L || 1), ny = (x1 - x0) / (L || 1);
    const pts = [[x0, y0]];
    for (let i = 1; i < n; i++) { const u = i / n, o = (rnd() - 0.5) * 2 * amp; pts.push([x0 + (x1 - x0) * u + nx * o, y0 + (y1 - y0) * u + ny * o]); }
    pts.push([x1, y1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.fillStyle = rgba(C.thunder, 0.45 * fade); line(ctx, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], 3);
      ctx.fillStyle = rgba(C.white, fade); line(ctx, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], 1);
      if (rnd() < 0.3) { const bx = pts[i][0] + (rnd() - 0.5) * 10, by = pts[i][1] + (rnd() - 0.5) * 10; ctx.fillStyle = rgba(C.thunder, 0.7 * fade); line(ctx, pts[i][0], pts[i][1], bx, by, 1); }
    }
  }
})();
