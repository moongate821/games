// 描画（ルールを変えない。状態 S と画面の状態 V を読んで描くだけ）。
// 画像の並びは art_requests\manifest.js（TM.SHEETS）を読む。画像は art_requests\out\ の Codex の納品物。
// 町は第2便の本番素材（tiles_ashihara_ground・build、objects_ashihara、boat_ashihara。2026-12-22 Claude 検査合格）で描く。
// 家の中の家具と、歩く絵の無い町の人だけは、まだ下の PLACEHOLDER・drawStandIn でコードで描く【仮】（第3便で頼む）。
// 決まり（マスの種類）は変えず、まわりのマスを見て絵を選ぶ（戸口の上の軒先＝戸口の上半分、2×2の物は左上〜右下など）。
(function () {
  const TG = window.TG = window.TG || {};
  const T = 32, VW = 640, VH = 360;
  const D = TG.draw = { T, VW, VH, img: {}, tiles: {}, ready: false, missing: new Set() };
  const ART = 'img/art/';

  function loadImg(src) {
    return new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  }
  function cut(im, sh, name) {
    const i = sh.cells.indexOf(name); if (i < 0 || !im) return null;
    const c = document.createElement('canvas'); c.width = sh.cw; c.height = sh.ch;
    c.getContext('2d').drawImage(im, (i % sh.cols) * sh.cw, Math.floor(i / sh.cols) * sh.ch, sh.cw, sh.ch, 0, 0, sh.cw, sh.ch);
    return c;
  }
  function tileCanvas(fn) { const c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; fn(g); return c; }
  // 見た目だけの乱数（ルールの乱数とは別。演出の有無で結果が変わらないように）
  function noise(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function speckle(g, base, dots, seed, n) {
    g.fillStyle = base; g.fillRect(0, 0, T, T);
    const r = noise(seed); for (let i = 0; i < n; i++) { g.fillStyle = dots[Math.floor(r() * dots.length)]; g.fillRect(Math.floor(r() * 16) * 2, Math.floor(r() * 16) * 2, 2, 2); }
  }

  // 【仮】第1便に無いマスの代わりの絵
  const PLACEHOLDER = {
    guard: (g) => { g.fillStyle = '#7d8088'; g.fillRect(0, 0, T, T); g.fillStyle = '#5c5f66'; for (let y = 0; y < T; y += 8) { g.fillRect(0, y, T, 1); const o = (y / 8) % 2 ? 8 : 0; for (let x = o; x < T; x += 16) g.fillRect(x, y, 1, 8); } g.fillStyle = '#9a9da5'; for (let y = 1; y < T; y += 8) g.fillRect(0, y, T, 1); },
    gdoor: (g) => { PLACEHOLDER.guard(g); g.fillStyle = '#3a3026'; g.fillRect(4, 4, 24, 28); g.fillStyle = '#5a4634'; g.fillRect(6, 6, 20, 26); g.fillStyle = '#b08d3c'; g.fillRect(21, 18, 3, 3); },
    stonewall: (g) => { g.fillStyle = '#6e6a62'; g.fillRect(0, 0, T, T); g.fillStyle = '#56524b'; for (let y = 0; y < T; y += 10) { g.fillRect(0, y, T, 2); const o = (y / 10) % 2 ? 10 : 0; for (let x = o; x < T; x += 20) g.fillRect(x, y, 2, 10); } },
    steps: (g) => { g.fillStyle = '#a49c8b'; g.fillRect(0, 0, T, T); for (let i = 0; i < 4; i++) { g.fillStyle = '#c4bca9'; g.fillRect(0, i * 8, T, 5); g.fillStyle = '#7a7364'; g.fillRect(0, i * 8 + 5, T, 3); } },
    lift: (g) => { g.fillStyle = '#4b4f55'; g.fillRect(0, 0, T, T); g.fillStyle = '#8a6a32'; g.fillRect(2, 0, 4, T); g.fillRect(26, 0, 4, T); g.fillStyle = '#2b2e33'; for (let y = 2; y < T; y += 6) g.fillRect(6, y, 20, 2); },
    counter: (g) => { g.fillStyle = '#6b4a2e'; g.fillRect(0, 0, T, T); g.fillStyle = '#9c7048'; g.fillRect(0, 10, T, 10); g.fillStyle = '#c89a62'; g.fillRect(0, 10, T, 2); g.fillStyle = '#4a321e'; g.fillRect(0, 20, T, 12); },
    sluice: (g) => { g.fillStyle = '#4f4a3f'; g.fillRect(0, 0, T, T); g.fillStyle = '#6d5b40'; for (let x = 2; x < T; x += 7) g.fillRect(x, 4, 5, 26); g.fillStyle = '#7f6a3a'; g.fillRect(0, 10, T, 3); g.fillRect(0, 22, T, 3); },
    bridge: (g) => { g.fillStyle = '#8c3b2a'; g.fillRect(0, 0, T, T); g.fillStyle = '#a8533a'; for (let y = 1; y < T; y += 5) g.fillRect(0, y, T, 3); g.fillStyle = '#5e2519'; g.fillRect(0, 0, 3, T); g.fillRect(29, 0, 3, T); },
    grate: (g) => { g.drawImage(D.tiles.stone, 0, 0); g.fillStyle = '#2a2a2a'; g.fillRect(6, 6, 20, 20); g.fillStyle = '#6a6a6a'; for (let x = 8; x < 26; x += 4) g.fillRect(x, 6, 2, 20); },
    salt0: (g) => { speckle(g, '#e9e2cf', ['#ffffff', '#d8cfb8', '#f6f1e3'], 11, 70); g.fillStyle = '#c9bea3'; g.fillRect(0, 31, T, 1); g.fillRect(31, 0, 1, T); },
    salt1: (g) => { speckle(g, '#a9d4d8', ['#ffffff', '#c7e6e8', '#8fc3c9'], 12, 40); g.fillStyle = '#7fb0b6'; g.fillRect(0, 31, T, 1); g.fillRect(31, 0, 1, T); },
    drain0: (g) => { PLACEHOLDER.salt0(g); g.fillStyle = '#1f1f1f'; g.beginPath(); g.ellipse(16, 18, 11, 8, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#555'; for (let x = 8; x < 26; x += 4) g.fillRect(x, 12, 2, 12); },
    behind: (g) => { g.fillStyle = '#5a4430'; g.fillRect(0, 0, T, T); g.fillStyle = '#4a3624'; for (let y = 0; y < T; y += 8) g.fillRect(0, y, T, 1); },
    // 家の中【仮】（第3便で頼む）
    floor: (g) => { g.fillStyle = '#b48a5a'; g.fillRect(0, 0, T, T); g.fillStyle = '#a07848'; for (let y = 0; y < T; y += 8) g.fillRect(0, y + 7, T, 1); g.fillStyle = '#c69c6a'; g.fillRect(0, 0, T, 1); g.fillStyle = '#8c6840'; g.fillRect(((T / 2) | 0), 0, 1, 8); g.fillRect(6, 8, 1, 8); g.fillRect(22, 16, 1, 8); g.fillRect(12, 24, 1, 8); },
    exit: (g) => { PLACEHOLDER.floor(g); g.fillStyle = '#d8c79a'; g.fillRect(4, 4, 24, 24); g.fillStyle = '#5a4634'; g.fillRect(4, 26, 24, 2); g.fillStyle = '#7a5a3a'; g.beginPath(); g.moveTo(16, 24); g.lineTo(10, 14); g.lineTo(22, 14); g.fill(); },
    // 1章の【仮】：古い排水口（干潮は格子の奥が暗い穴）、詰所の窓（外から）、窓・床下の口・記録庫の箱（中から）
    outletOpen: (g) => { g.fillStyle = '#5c5850'; g.fillRect(4, 10, 24, 22); g.fillStyle = '#141414'; g.beginPath(); g.arc(16, 22, 10, Math.PI, 0); g.fillRect(6, 22, 20, 10); g.fill(); g.fillStyle = '#8a8478'; for (let x = 8; x < 26; x += 5) g.fillRect(x, 12, 2, 20); },
    outletWet: (g) => { g.fillStyle = '#5c5850'; g.fillRect(4, 10, 24, 22); g.fillStyle = '#26424a'; g.beginPath(); g.arc(16, 22, 10, Math.PI, 0); g.fillRect(6, 22, 20, 10); g.fill(); g.fillStyle = '#8a8478'; for (let x = 8; x < 26; x += 5) g.fillRect(x, 12, 2, 20); },
    winOut: (g) => { g.fillStyle = '#2b2620'; g.fillRect(7, 6, 18, 20); g.fillStyle = '#e8c870'; g.fillRect(9, 8, 14, 16); g.fillStyle = '#4a3624'; g.fillRect(15, 8, 2, 16); g.fillRect(9, 15, 14, 2); },
    window: (g) => { PLACEHOLDER.iwall(g); g.fillStyle = '#4a3624'; g.fillRect(5, 4, 22, 20); g.fillStyle = '#9cc8e0'; g.fillRect(7, 6, 18, 16); g.fillStyle = '#4a3624'; g.fillRect(15, 6, 2, 16); g.fillRect(7, 13, 18, 2); },
    hatch: (g) => { PLACEHOLDER.floor(g); g.fillStyle = '#5a3a22'; g.fillRect(4, 4, 24, 24); g.fillStyle = '#3a2614'; for (let y = 6; y < 28; y += 6) g.fillRect(4, y, 24, 1); g.fillStyle = '#b08d3c'; g.fillRect(14, 14, 4, 4); },
    chest: (g) => { PLACEHOLDER.floor(g); g.fillStyle = '#4a3020'; g.fillRect(3, 8, 26, 20); g.fillStyle = '#6a4a30'; g.fillRect(3, 8, 26, 6); g.fillStyle = '#8a8478'; g.fillRect(3, 13, 26, 2); g.fillRect(14, 12, 4, 6); },
    iwall: (g) => { g.fillStyle = '#e4d6b4'; g.fillRect(0, 0, T, T); g.fillStyle = '#6b4a2e'; g.fillRect(0, 0, 3, T); g.fillRect(0, 26, T, 6); g.fillStyle = '#c8b892'; g.fillRect(3, 24, T, 2); },
    desk: (g) => { PLACEHOLDER.floor(g); g.fillStyle = '#5a3a22'; g.fillRect(1, 8, 30, 20); g.fillStyle = '#7a5232'; g.fillRect(1, 8, 30, 4); g.fillStyle = '#efe6cc'; g.fillRect(5, 12, 12, 8); g.fillStyle = '#c9a54a'; g.beginPath(); g.arc(24, 16, 4, 0, Math.PI * 2); g.fill(); },
    shelf: (g) => { g.fillStyle = '#e4d6b4'; g.fillRect(0, 0, T, T); g.fillStyle = '#6b4a2e'; g.fillRect(2, 0, 28, 30); g.fillStyle = '#3e2a18'; for (const y of [3, 13, 23]) g.fillRect(4, y, 24, 7); g.fillStyle = '#9fc3b8'; g.fillRect(6, 4, 4, 6); g.fillStyle = '#d0a070'; g.fillRect(14, 14, 8, 6); g.fillStyle = '#c86a4a'; g.fillRect(20, 4, 5, 6); },
    hearth: (g) => { PLACEHOLDER.floor(g); g.fillStyle = '#4a4440'; g.fillRect(3, 3, 26, 26); g.fillStyle = '#8a8076'; g.fillRect(6, 6, 20, 20); g.fillStyle = '#e06a2a'; g.fillRect(12, 12, 8, 8); g.fillStyle = '#ffc04a'; g.fillRect(14, 14, 4, 4); },
    stairs: (g) => { g.fillStyle = '#7a5a3a'; g.fillRect(0, 0, T, T); for (let i = 0; i < 4; i++) { g.fillStyle = '#a07a50'; g.fillRect(2, i * 8, 28, 5); g.fillStyle = '#4a3624'; g.fillRect(2, i * 8 + 5, 28, 3); } },
    futon: (g) => { PLACEHOLDER.floor(g); g.fillStyle = '#e8e2d2'; g.fillRect(3, 2, 26, 28); g.fillStyle = '#4a6a9a'; g.fillRect(3, 10, 26, 20); g.fillStyle = '#ffffff'; g.fillRect(8, 4, 16, 5); },
    table: (g) => { PLACEHOLDER.floor(g); g.fillStyle = '#6b4a2e'; g.fillRect(4, 8, 24, 16); g.fillStyle = '#8c6440'; g.fillRect(4, 8, 24, 3); g.fillStyle = '#f0ece0'; g.fillRect(9, 12, 5, 5); g.fillRect(18, 13, 5, 5); },
    bench: (g) => { PLACEHOLDER.floor(g); g.fillStyle = '#7a5232'; g.fillRect(1, 8, 30, 14); g.fillStyle = '#d8b480'; g.fillRect(4, 10, 18, 4); g.fillStyle = '#4a3624'; g.fillRect(3, 22, 3, 8); g.fillRect(26, 22, 3, 8); },
    hull: (g) => { PLACEHOLDER.floor(g); g.fillStyle = '#9a6a3a'; g.fillRect(0, 8, T, 18); g.fillStyle = '#c08a50'; g.fillRect(0, 8, T, 3); g.fillStyle = '#6a4424'; for (let x = 4; x < T; x += 8) g.fillRect(x, 11, 1, 15); },
  };
  // 家の中の壁より下の段の家具・台の下の床。台（counter）は家の中でも町と同じ絵

  // ---- 第4便の名前で引く【仮】（art_requests\request_05_batch4.md の名前と同じ。本番の絵が届けばそちらが先） ----
  const fillN = (base, dots, seed, n) => (g) => speckle(g, base, dots, seed, n);
  const bricks = (base, line, h) => (g) => { g.fillStyle = base; g.fillRect(0, 0, T, T); g.fillStyle = line; for (let y = 0; y < T; y += h) { g.fillRect(0, y, T, 1); for (let x = ((y / h) % 2) * 8; x < T; x += 16) g.fillRect(x, y, 1, h); } };
  const KW = ['#5a4f3c', '#2f6f78', '#1f4f7a']; // 錺の水の色（干潮の泥・平潮・満潮）
  const kwater = (t) => (g) => { speckle(g, KW[t], t ? ['#4a8f98', '#3a7a88', '#8fd0d8'] : ['#6a5e48', '#3e3628', '#4f8a6a'], 30 + t, t ? 26 : 40); if (t) { g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(4, 10, 10, 1); g.fillRect(18, 22, 9, 1); } };
  const kedge = (t) => (g) => { kwater(t)(g); g.fillStyle = '#3d4446'; g.fillRect(0, 0, T, t === 0 ? 12 : t === 1 ? 7 : 4); g.fillStyle = '#6a7472'; g.fillRect(0, 0, T, 3); };
  const kstone = (seed, moss) => (g) => { speckle(g, '#5e6664', ['#6e7774', '#4c5452', '#7a6a5a'], seed, 50); g.fillStyle = '#454c4a'; g.fillRect(0, 15, T, 1); g.fillRect(15, 0, 1, 15); g.fillRect(7, 16, 1, 16); if (moss) { g.fillStyle = '#5fe0d0'; for (const [x, y] of [[4, 6], [20, 4], [11, 24], [26, 20]]) g.fillRect(x, y, 3, 2); } };
  const shallow = (fn, a) => (g) => { fn(g); g.fillStyle = `rgba(47,111,120,${a})`; g.fillRect(0, 0, T, T); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(5, 12, 8, 1); g.fillRect(19, 25, 7, 1); };
  const obj = (fn) => fn; // 置き物（透明の背景）
  const PH_NAMED = {
    錆びた石畳: kstone(41, false), 青い藻の石畳: kstone(42, true), 機巧の床: (g) => { g.fillStyle = '#4a4f55'; g.fillRect(0, 0, T, T); g.strokeStyle = '#6a7078'; g.lineWidth = 2; g.beginPath(); g.arc(16, 16, 9, 0, Math.PI * 2); g.stroke(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.fillStyle = '#6a7078'; g.fillRect(16 + Math.cos(a) * 11 - 2, 16 + Math.sin(a) * 11 - 2, 4, 4); } },
    // 低い所は干潮でも濡れて少し暗い（満潮で沈む所が分かるように）
    低い通り_干潮: shallow(kstone(43, true), 0.16), 低い通り_平潮: shallow(kstone(43, true), 0.55), 低い通り_満潮: kwater(2),
    深い床_干潮: fillN('#4e4a3a', ['#5fe0d0', '#3a3628', '#6a6048'], 44, 46), 深い床_平潮: kwater(1), 深い床_満潮: kwater(2),
    水路_干潮: kwater(0), 水路_平潮: kwater(1), 水路_満潮: kwater(2), 水路の縁_干潮: kedge(0), 水路の縁_平潮: kedge(1), 水路の縁_満潮: kedge(2),
    石段_干潮: (g) => { kwater(0)(g); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#6e7774' : '#808a86'; g.fillRect(0, i * 8, T, 7); } },
    石段_平潮: (g) => { PH_NAMED.石段_干潮(g); g.fillStyle = 'rgba(47,111,120,0.5)'; g.fillRect(0, 16, T, 16); },
    石段_満潮: (g) => { PH_NAMED.石段_干潮(g); g.fillStyle = 'rgba(31,79,122,0.6)'; g.fillRect(0, 8, T, 24); },
    岩壁: fillN('#2e3230', ['#3e4442', '#22262a', '#4a504c', '#1f6a62'], 45, 70), 入口の石段: (g) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#7a8480' : '#949e9a'; g.fillRect(0, i * 8, T, 7); } g.fillStyle = '#2e3230'; g.fillRect(0, 0, 3, T); g.fillRect(29, 0, 3, T); },
    石橋_上: (g) => { kstone(46, false)(g); g.fillStyle = '#3a3e3c'; g.fillRect(0, 0, T, 6); g.fillStyle = '#8a9490'; g.fillRect(0, 0, T, 2); },
    石橋_下: (g) => { kstone(47, false)(g); g.fillStyle = '#3a3e3c'; g.fillRect(0, 26, T, 6); g.fillStyle = '#8a9490'; g.fillRect(0, 26, T, 2); },
    工房の屋根: bricks('#7a3e2c', '#5a2a1c', 6), 工房の軒先: (g) => { bricks('#7a3e2c', '#5a2a1c', 6)(g); g.fillStyle = '#3a2418'; g.fillRect(0, 26, T, 6); },
    工房の壁: bricks('#6a5a4a', '#4a3e32', 8), 工房のステンドグラス: (g) => { bricks('#6a5a4a', '#4a3e32', 8)(g); const c = ['#d84a3a', '#e8c040', '#3a7ad8', '#40b080']; for (let i = 0; i < 4; i++) { g.fillStyle = c[i]; g.fillRect(7 + (i % 2) * 9, 5 + (i >> 1) * 10, 8, 9); } g.strokeStyle = '#2a2420'; g.lineWidth = 2; g.strokeRect(6, 4, 20, 22); },
    工房の戸口_上: (g) => { bricks('#7a3e2c', '#5a2a1c', 6)(g); g.fillStyle = '#2a1e16'; g.fillRect(5, 14, 22, 18); g.fillStyle = '#a07a3a'; g.fillRect(4, 12, 24, 3); },
    工房の戸口_下: (g) => { g.fillStyle = '#2a1e16'; g.fillRect(0, 0, T, T); g.fillStyle = '#6a5a4a'; g.fillRect(0, 0, 5, T); g.fillRect(27, 0, 5, T); g.fillStyle = '#4a3624'; g.fillRect(7, 4, 18, 28); },
    動力室の壁: (g) => { g.fillStyle = '#4c5258'; g.fillRect(0, 0, T, T); g.fillStyle = '#3a3e44'; g.fillRect(0, 15, T, 2); g.fillStyle = '#7a8088'; for (const [x, y] of [[3, 3], [28, 3], [3, 20], [28, 20]]) g.fillRect(x, y, 2, 2); g.fillStyle = '#8a4a2a'; g.fillRect(10, 24, 6, 8); },
    動力室の扉_上: (g) => { PH_NAMED.動力室の壁(g); g.fillStyle = '#30343a'; g.fillRect(3, 8, 26, 24); g.fillStyle = '#6a7078'; g.fillRect(3, 8, 26, 3); },
    動力室の扉_下: (g) => { g.fillStyle = '#30343a'; g.fillRect(0, 0, T, T); g.fillStyle = '#4c5258'; g.fillRect(0, 0, 3, T); g.fillRect(29, 0, 3, T); g.fillStyle = '#8a9298'; g.fillRect(20, 12, 4, 6); g.fillStyle = '#5fa0a8'; for (const y of [18, 23, 28]) g.fillRect(3, y, 26, 1); },
    管の壁: (g) => { g.fillStyle = '#3e4246'; g.fillRect(0, 0, T, T); g.fillStyle = '#8a5a3a'; g.fillRect(0, 6, T, 7); g.fillRect(0, 20, T, 5); g.fillStyle = '#b07a4a'; g.fillRect(0, 6, T, 2); g.fillRect(12, 4, 4, 11); },
    大昇降機_左上: (g) => { g.fillStyle = '#2a2e32'; g.fillRect(0, 0, T, T); g.fillStyle = '#6a7078'; g.fillRect(0, 0, T, 3); g.fillRect(0, 0, 3, T); g.fillStyle = '#9a8a5a'; g.fillRect(20, 0, 3, T); },
    大昇降機_右上: (g) => { g.fillStyle = '#2a2e32'; g.fillRect(0, 0, T, T); g.fillStyle = '#6a7078'; g.fillRect(0, 0, T, 3); g.fillRect(29, 0, 3, T); g.fillStyle = '#9a8a5a'; g.fillRect(9, 0, 3, T); },
    大昇降機_左下: (g) => { g.fillStyle = '#3a3e44'; g.fillRect(0, 0, T, T); g.fillStyle = '#6a7078'; g.fillRect(0, 29, T, 3); g.fillRect(0, 0, 3, T); for (let x = 6; x < T; x += 6) g.fillRect(x, 0, 1, 29); },
    大昇降機_右下: (g) => { g.fillStyle = '#3a3e44'; g.fillRect(0, 0, T, T); g.fillStyle = '#6a7078'; g.fillRect(0, 29, T, 3); g.fillRect(29, 0, 3, T); for (let x = 3; x < 29; x += 6) g.fillRect(x, 0, 1, 29); },
    // 置き物（透明）
    歯車の山: obj((g) => { for (const [x, y, r] of [[11, 22, 8], [22, 24, 6], [17, 14, 6]]) { g.fillStyle = '#8a5a2a'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.fillStyle = '#3a2a1a'; g.beginPath(); g.arc(x, y, r / 3, 0, Math.PI * 2); g.fill(); } }),
    青く光る藻: obj((g) => { g.fillStyle = 'rgba(95,224,208,0.85)'; for (const [x, y] of [[6, 24], [10, 20], [14, 26], [20, 22], [24, 27], [17, 18]]) g.fillRect(x, y, 3, 4); }),
    計器台: obj((g) => { g.fillStyle = '#5a4a3a'; g.fillRect(10, 18, 12, 14); g.fillStyle = '#c8a050'; g.beginPath(); g.arc(16, 13, 9, 0, Math.PI * 2); g.fill(); g.fillStyle = '#f0e8d0'; g.beginPath(); g.arc(16, 13, 6, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#c0392b'; g.lineWidth = 2; g.beginPath(); g.moveTo(16, 13); g.lineTo(21, 9); g.stroke(); }),
    割れたガラス: obj((g) => { const c = ['#d84a3a', '#e8c040', '#3a7ad8']; c.forEach((k, i) => { g.fillStyle = k; g.beginPath(); g.moveTo(6 + i * 8, 26); g.lineTo(10 + i * 8, 20); g.lineTo(13 + i * 8, 27); g.fill(); }); }),
    錆びた樽: obj((g) => { g.fillStyle = '#6a3e26'; g.fillRect(8, 10, 16, 20); g.fillStyle = '#8a5a3a'; g.fillRect(8, 12, 16, 3); g.fillRect(8, 24, 16, 3); }),
    鉄の管: obj((g) => { g.fillStyle = '#7a5a3a'; g.fillRect(4, 18, 24, 8); g.fillStyle = '#a07a4a'; g.fillRect(4, 18, 24, 2); g.fillRect(14, 8, 6, 12); }),
    炉の残骸: obj((g) => { g.fillStyle = '#5a5250'; g.fillRect(6, 14, 20, 16); g.fillStyle = '#2a2220'; g.fillRect(11, 20, 10, 8); g.fillStyle = '#e8a040'; g.fillRect(13, 25, 2, 2); g.fillRect(17, 24, 2, 2); }),
    軸受け_空: obj((g) => { g.fillStyle = '#4a4e54'; g.fillRect(4, 12, 24, 18); g.fillStyle = '#1a1c20'; g.beginPath(); g.arc(16, 20, 7, 0, Math.PI * 2); g.fill(); }),
    軸受け_はまった: obj((g) => { g.fillStyle = '#4a4e54'; g.fillRect(4, 12, 24, 18); g.fillStyle = '#e8c040'; g.beginPath(); g.arc(16, 20, 8, 0, Math.PI * 2); g.fill(); g.fillStyle = '#8a6a20'; g.beginPath(); g.arc(16, 20, 3, 0, Math.PI * 2); g.fill(); }),
    錆びた看板: obj((g) => { g.fillStyle = '#4a3624'; g.fillRect(14, 16, 4, 16); g.fillStyle = '#8a5a3a'; g.fillRect(4, 6, 24, 12); g.fillStyle = '#d8c8a0'; g.fillRect(7, 10, 18, 2); g.fillRect(7, 13, 12, 2); }),
    鎖の山: obj((g) => { g.strokeStyle = '#6a7078'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(8 + (i % 3) * 8, 20 + (i >> 1) % 2 * 6, 4, 3, 0, 0, Math.PI * 2); g.stroke(); } }),
    // 家の中（第4便の名前。木の家・詰所の石・錺の鉄）
    石の床: bricks('#8a8680', '#6e6a64', 16), 石の壁: bricks('#6e6a64', '#55524c', 8),
    錆びた鉄の床: (g) => { speckle(g, '#4c5054', ['#5a5e62', '#6a4a32', '#3e4246'], 48, 40); g.fillStyle = '#3a3e42'; g.fillRect(0, 15, T, 2); g.fillRect(15, 0, 2, T); },
    錆びた鉄の壁: (g) => { g.fillStyle = '#3e4448'; g.fillRect(0, 0, T, T); g.fillStyle = '#7a4a2a'; g.fillRect(0, 26, T, 6); g.fillStyle = '#6a7078'; for (const x of [4, 14, 24]) g.fillRect(x, 4, 2, 2); },
    金床: (g) => { PH_NAMED.錆びた鉄の床(g); g.fillStyle = '#2a2c30'; g.fillRect(6, 12, 20, 8); g.fillRect(11, 20, 10, 10); g.fillStyle = '#6a7078'; g.fillRect(6, 12, 20, 2); },
    歯車の棚: (g) => { PH_NAMED.錆びた鉄の壁(g); g.fillStyle = '#5a4030'; g.fillRect(2, 0, 28, 30); for (const [x, y, r] of [[9, 8, 5], [22, 8, 4], [10, 21, 4], [21, 22, 6]]) { g.fillStyle = '#c89a40'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); } },
    工房の炉: (g) => { PH_NAMED.錆びた鉄の床(g); g.fillStyle = '#5a5250'; g.fillRect(3, 3, 26, 26); g.fillStyle = '#2a1a14'; g.fillRect(9, 12, 14, 12); g.fillStyle = '#e86a30'; g.fillRect(12, 18, 8, 4); },
    動力の軸: (g) => { PH_NAMED.錆びた鉄の床(g); g.fillStyle = '#6a7078'; g.fillRect(10, 0, 12, T); g.fillStyle = '#8a9098'; g.fillRect(10, 0, 3, T); g.fillStyle = '#c0a050'; g.fillRect(6, 22, 20, 6); },
  };
  // ---- 3章 穀倉区画の【仮】（第5便 art_requests\request_06_batch5.md の名前と同じ） ----
  const GW = ['#5a5030', '#3a5a50', '#2a4a6a']; // 溜め池の色（干潮の泥とガス・平潮・満潮）
  const gwater = (t) => (g) => { speckle(g, GW[t], t ? ['#4a7a70', '#3a6a68', '#9ad0c8'] : ['#6a6038', '#4a4228', '#a89a50'], 60 + t, t ? 24 : 40); if (t === 0) { g.fillStyle = 'rgba(210,200,90,0.35)'; g.fillRect(0, 0, T, T); } else { g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(5, 9, 9, 1); g.fillRect(19, 23, 8, 1); } };
  const gedge = (t) => (g) => { gwater(t)(g); g.fillStyle = '#5a4a32'; g.fillRect(0, 0, T, t === 0 ? 12 : t === 1 ? 7 : 4); g.fillStyle = '#8a7a52'; g.fillRect(0, 0, T, 3); };
  const gdirt = (seed, grass) => (g) => { speckle(g, '#8a7450', ['#9a8460', '#76603e', '#a89068'], seed, 46); if (grass) { g.fillStyle = '#7a8a3a'; for (const [x, y] of [[4, 8], [9, 6], [22, 20], [26, 24], [14, 26]]) { g.fillRect(x, y, 2, 4); g.fillRect(x + 2, y + 1, 1, 3); } } };
  const field = (t) => (g) => { if (t === 2) return gwater(2)(g); speckle(g, '#5a4630', ['#6a5438', '#4a3824', '#e8e0c8'], 70, 40); g.fillStyle = '#3a2c1c'; for (let y = 4; y < T; y += 8) g.fillRect(0, y, T, 2); if (t === 0) { g.fillStyle = 'rgba(210,200,90,0.45)'; g.fillRect(0, 0, T, T); g.fillStyle = 'rgba(230,220,120,0.5)'; g.fillRect(4, 10, 12, 3); g.fillRect(16, 22, 12, 3); } };
  const silo = (top) => (g) => { g.fillStyle = '#8a8270'; g.fillRect(0, 0, T, T); g.fillStyle = '#e0d8c8'; for (const [x, y] of [[3, 5], [18, 3], [9, 17], [24, 21], [14, 27]]) g.fillRect(x, y, 5, 4); g.fillStyle = '#6a6250'; g.fillRect(0, 30, T, 2); if (top) { g.fillStyle = '#5a5240'; g.fillRect(0, 0, T, 6); g.fillStyle = '#a89e88'; g.fillRect(0, 0, T, 2); } };
  const lid = (t) => (g) => { if (t === 2) { g.fillStyle = '#4a3a24'; g.beginPath(); g.ellipse(16, 21, 14, 9, 0, 0, Math.PI * 2); g.fill(); } // 満潮：手前の厚み
    g.save(); g.globalAlpha = t === 2 ? 1 : t === 1 ? 0.35 : 0.8; g.fillStyle = '#7a6a4a'; g.beginPath(); g.ellipse(16, 17, 14, 11, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#9a8a62'; g.beginPath(); g.ellipse(16, 15, 12, 8, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#d8d0c0'; g.fillRect(9, 13, 5, 3); g.fillRect(19, 17, 4, 3); g.restore();
    if (t === 1) { g.fillStyle = 'rgba(58,106,104,0.9)'; g.fillRect(0, 15, T, 3); g.fillRect(0, 4, 5, 24); g.fillRect(27, 4, 5, 24); g.fillStyle = 'rgba(200,240,235,0.5)'; g.fillRect(4, 15, 24, 1); } // 平潮：水面の線で外周が途切れる（まだ乗れない）
    if (t === 2) { g.strokeStyle = '#f0e2b0'; g.lineWidth = 2; g.beginPath(); g.ellipse(16, 15, 12, 8, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); } // 満潮：明るい上縁
    if (t === 2) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(2, 26, 8, 1); g.fillRect(22, 28, 8, 1); } };
  Object.assign(PH_NAMED, {
    雨戸: (g) => { g.fillStyle = '#6a4a30'; g.fillRect(4, 3, 24, 26); g.fillStyle = '#4a3220'; for (let y = 6; y < 28; y += 5) g.fillRect(4, y, 24, 1); g.fillStyle = '#8a6a44'; g.fillRect(4, 3, 24, 2); g.fillStyle = '#2a1a10'; g.fillRect(15, 3, 2, 26); },
    土手の道: gdirt(71, false), 土手の道_草: gdirt(72, true), 穀倉の岩壁: fillN('#3a3428', ['#4a4232', '#2a261e', '#e0d8c8', '#5a5240'], 73, 64),
    畑_干潮: field(0), 畑_平潮: field(1), 畑_満潮: field(2),
    溜め池_干潮: gwater(0), 溜め池_平潮: gwater(1), 溜め池_満潮: gwater(2), 溜め池の縁_干潮: gedge(0), 溜め池の縁_平潮: gedge(1), 溜め池の縁_満潮: gedge(2),
    サイロの蓋_干潮: obj(lid(0)), サイロの蓋_平潮: obj(lid(1)), サイロの蓋_満潮: obj(lid(2)),
    サイロの屋上: (g) => { g.fillStyle = '#7a705a'; g.fillRect(0, 0, T, T); g.strokeStyle = '#5a5240'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, T - 1, T - 1); g.fillStyle = '#e0d8c8'; g.fillRect(6, 8, 4, 3); g.fillRect(22, 20, 4, 3); },
    珊瑚のサイロ: silo(false), 珊瑚のサイロ_上: silo(true),
    サイロの屋上の口: (g) => { silo(true)(g); g.fillStyle = '#2a2418'; g.beginPath(); g.ellipse(16, 18, 11, 9, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#8a6a3a'; g.fillRect(12, 12, 2, 14); g.fillRect(18, 12, 2, 14); g.fillRect(12, 16, 8, 2); g.fillRect(12, 22, 8, 2); },
    納屋の屋根: bricks('#6a5a3a', '#4a3e26', 5), 納屋の戸口_上: (g) => { bricks('#6a5a3a', '#4a3e26', 5)(g); g.fillStyle = '#2a2016'; g.fillRect(5, 16, 22, 16); g.fillStyle = '#a07a3a'; g.fillRect(4, 14, 24, 3); },
    納屋の壁: (g) => { g.fillStyle = '#b8a078'; g.fillRect(0, 0, T, T); g.fillStyle = '#6a4a2e'; g.fillRect(0, 0, 3, T); g.fillRect(29, 0, 3, T); g.fillRect(0, 14, T, 3); g.fillStyle = '#a08860'; g.fillRect(6, 20, 8, 1); g.fillRect(18, 6, 8, 1); },
    納屋の戸口_下: (g) => { g.fillStyle = '#2a2016'; g.fillRect(0, 0, T, T); g.fillStyle = '#b8a078'; g.fillRect(0, 0, 5, T); g.fillRect(27, 0, 5, T); g.fillStyle = '#e8e0c8'; g.fillRect(7, 2, 18, 10); g.fillStyle = '#3a6a9a'; g.fillRect(9, 4, 14, 2); },
    大サイロの壁: silo(false), 大サイロの壁_上: silo(true),
    大サイロの門_左: (g) => { silo(true)(g); g.fillStyle = '#f0ece0'; g.fillRect(4, 8, 28, 24); g.fillStyle = '#d8d0b8'; for (const [x, y] of [[8, 12], [16, 20], [24, 14], [10, 26]]) { g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill(); } },
    大サイロの門_右: (g) => { silo(true)(g); g.fillStyle = '#f0ece0'; g.fillRect(0, 8, 28, 24); g.fillStyle = '#d8d0b8'; for (const [x, y] of [[6, 14], [14, 24], [22, 12]]) { g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill(); } },
    大サイロの門_開: (g) => { silo(true)(g); g.fillStyle = '#1a160e'; g.fillRect(2, 8, 28, 24); g.fillStyle = '#6a5a3a'; g.fillRect(2, 8, 28, 3); },
    案山子: obj((g) => { g.fillStyle = '#6a4a2e'; g.fillRect(15, 10, 3, 22); g.fillRect(6, 14, 20, 3); g.fillStyle = '#c8b078'; g.beginPath(); g.moveTo(8, 10); g.lineTo(16, 2); g.lineTo(25, 10); g.fill(); g.fillStyle = '#f0ece0'; g.fillRect(12, 3, 8, 3); g.fillStyle = '#8a5a3a'; g.fillRect(10, 17, 13, 9); }),
    腐った穀物の山: obj((g) => { g.fillStyle = '#3a3020'; g.beginPath(); g.ellipse(16, 24, 14, 8, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#f0ece0'; for (const [x, y] of [[8, 20], [14, 17], [22, 21], [18, 26]]) { g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fill(); } }),
    荷車: obj((g) => { g.fillStyle = '#7a5a36'; g.fillRect(3, 12, 26, 10); g.fillStyle = '#5a3e24'; g.beginPath(); g.arc(9, 25, 5, 0, Math.PI * 2); g.arc(23, 25, 5, 0, Math.PI * 2); g.fill(); g.fillStyle = '#c8b078'; g.fillRect(6, 7, 9, 6); g.fillRect(16, 8, 8, 5); }),
    胞子の塊: obj((g) => { g.fillStyle = 'rgba(240,236,224,0.9)'; for (const [x, y, r] of [[10, 24, 5], [17, 22, 6], [23, 26, 4], [14, 28, 3]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); } }),
    珊瑚の枝: obj((g) => { g.strokeStyle = '#e8e0d0'; g.lineWidth = 3; g.beginPath(); g.moveTo(16, 30); g.lineTo(16, 14); g.lineTo(10, 6); g.moveTo(16, 18); g.lineTo(24, 9); g.moveTo(16, 22); g.lineTo(8, 16); g.stroke(); }),
    割れた甕: obj((g) => { g.fillStyle = '#8a5a3a'; g.beginPath(); g.moveTo(8, 30); g.lineTo(6, 18); g.lineTo(14, 12); g.lineTo(16, 30); g.fill(); g.beginPath(); g.moveTo(19, 30); g.lineTo(20, 20); g.lineTo(27, 24); g.lineTo(26, 30); g.fill(); }),
    ガスの立て札: obj((g) => { g.fillStyle = '#4a3624'; g.fillRect(14, 16, 4, 16); g.fillStyle = '#e8d890'; g.fillRect(4, 4, 24, 14); g.fillStyle = '#c0392b'; g.fillRect(7, 7, 18, 2); g.fillRect(7, 11, 12, 2); }),
    米俵: obj((g) => { g.fillStyle = '#c8b078'; g.beginPath(); g.ellipse(16, 22, 12, 8, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#8a7040'; g.fillRect(8, 16, 2, 13); g.fillRect(22, 16, 2, 13); }),
    // 穀倉の家の中（第5便 tiles_interior2）
    仕込み樽: (g) => { PLACEHOLDER.floor(g); g.fillStyle = '#7a5232'; g.beginPath(); g.ellipse(16, 18, 14, 13, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#4a321e'; g.fillRect(2, 10, 28, 3); g.fillRect(2, 22, 28, 3); g.fillStyle = '#c8a070'; g.beginPath(); g.ellipse(16, 8, 10, 4, 0, 0, Math.PI * 2); g.fill(); },
    米俵の山: (g) => { PLACEHOLDER.floor(g); for (const [x, y] of [[9, 22], [23, 22], [16, 12]]) { g.fillStyle = '#c8b078'; g.beginPath(); g.ellipse(x, y, 8, 6, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#8a7040'; g.fillRect(x - 5, y - 5, 1, 10); g.fillRect(x + 4, y - 5, 1, 10); } },
    種籾の甕: (g) => { PH_NAMED.石の床(g); g.fillStyle = '#6a4a30'; g.beginPath(); g.ellipse(16, 20, 11, 11, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#e8d8a0'; g.fillRect(9, 6, 14, 6); g.fillStyle = '#3a2a1a'; g.fillRect(9, 11, 14, 2); },
    塩熱炭の箱: (g) => { PH_NAMED.石の床(g); g.fillStyle = '#5a3e24'; g.fillRect(3, 6, 26, 22); g.fillStyle = '#7a1e14'; for (const [x, y] of [[7, 10], [14, 12], [21, 9], [10, 18], [18, 20], [24, 17]]) g.fillRect(x, y, 5, 4); g.fillStyle = '#e86a30'; g.fillRect(15, 13, 2, 2); },
  });
  // 4章 織区画の【仮】（第6便 tiles_ori_ground・tiles_ori_build・objects_ori・tiles_interior3）。幕は水位で形が変わる
  const owater = (red, t) => (g) => { const c = red ? ['#6a1a24', '#8a2230', '#a02a3a'] : ['#1a2a5a', '#22367a', '#2a4290']; g.fillStyle = c[t]; g.fillRect(0, 0, T, T); g.fillStyle = red ? 'rgba(255,150,160,0.25)' : 'rgba(150,180,255,0.25)'; for (let i = 0; i < 4; i++) g.fillRect((i * 9 + t * 5) % 26, 6 + i * 7, 8, 1); if (t === 0) { g.fillStyle = red ? '#4a1018' : '#101a3a'; g.fillRect(0, 22, T, 10); } };
  const curtain = (red, t) => (g) => { // 石畳の通路に吊るした幕。紅：満潮で浮き上がって下が空く／藍：干潮で溝に伏す
    PH_NAMED.織の石畳(g); const c = red ? '#d23a4a' : '#2a4aa8', d = red ? '#9a2030' : '#18306a';
    if (t > 0) { g.fillStyle = t === 2 ? 'rgba(40,80,130,0.45)' : 'rgba(60,110,140,0.3)'; g.fillRect(0, t === 2 ? 8 : 18, T, T); } // 通路に水が来ている
    if (red && t === 2) { g.fillStyle = c; g.fillRect(0, 0, T, 7); g.fillStyle = d; for (let x = 0; x < T; x += 6) g.fillRect(x, 4, 3, 6); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(0, 8, T, 1); return; }
    if (!red && t === 0) { g.fillStyle = '#4a4438'; g.fillRect(0, 12, T, 9); g.fillStyle = c; g.fillRect(0, 14, T, 5); g.fillStyle = d; for (let x = 2; x < T; x += 7) g.fillRect(x, 14, 2, 5); return; }
    g.fillStyle = c; g.fillRect(1, 0, 30, T); g.fillStyle = d; for (let x = 4; x < 30; x += 6) g.fillRect(x, 0, 2, T); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(1, 0, 30, 2); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(1, 29, 30, 3); };
  const pillar = (t) => (g) => { PH_NAMED.織の石畳(g); g.fillStyle = '#5a4a38'; g.fillRect(9, 0, 14, T); const cols = t === 1 ? ['#d23a4a', '#d23a4a', '#d23a4a'] : t === 0 ? ['#d23a4a', '#2a4aa8', '#e8c040'] : ['#e8c040', '#d23a4a', '#2a4aa8']; cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(11, 4 + i * 9, 10, 6); }); if (t === 1) { g.fillStyle = '#fff4b0'; g.fillRect(9, 2, 14, 1); g.fillRect(9, 30, 14, 1); } };
  Object.assign(PH_NAMED, {
    織の石畳: fillN('#8a8478', ['#7a7468', '#9a9488', '#6a6458'], 81, 30), 織の石畳_糸: (g) => { fillN('#8a8478', ['#7a7468', '#9a9488'], 82, 24)(g); g.strokeStyle = '#d23a4a'; g.lineWidth = 1; g.beginPath(); g.moveTo(4, 26); g.quadraticCurveTo(16, 18, 28, 24); g.stroke(); },
    織の岩壁: fillN('#3a3038', ['#4a3e48', '#2a2228', '#6a2a34', '#2a3460'], 83, 50),
    染料の池_紅_干潮: owater(true, 0), 染料の池_紅_平潮: owater(true, 1), 染料の池_紅_満潮: owater(true, 2),
    染料の池_藍_干潮: owater(false, 0), 染料の池_藍_平潮: owater(false, 1), 染料の池_藍_満潮: owater(false, 2),
    紅の幕_干潮: curtain(true, 0), 紅の幕_平潮: curtain(true, 1), 紅の幕_満潮: curtain(true, 2),
    藍の幕_干潮: curtain(false, 0), 藍の幕_平潮: curtain(false, 1), 藍の幕_満潮: curtain(false, 2),
    色見本の柱_干潮: pillar(0), 色見本の柱_平潮: pillar(1), 色見本の柱_満潮: pillar(2),
    織の石段: (g) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#6a6458' : '#8a8478'; g.fillRect(0, i * 8, T, 7); } g.fillStyle = '#d23a4a'; g.fillRect(0, 0, T, 2); },
    染め屋の屋根: bricks('#3a3a4a', '#262632', 6), 染め屋の戸口_上: (g) => { bricks('#3a3a4a', '#262632', 6)(g); g.fillStyle = '#2a4aa8'; g.fillRect(4, 14, 24, 18); g.fillStyle = '#fff'; g.fillRect(14, 18, 4, 10); },
    染め屋の壁: (g) => { g.fillStyle = '#d8d0c0'; g.fillRect(0, 0, T, T); g.fillStyle = '#4a3a2a'; g.fillRect(0, 0, 3, T); g.fillRect(29, 0, 3, T); g.fillStyle = '#d23a4a'; g.fillRect(6, 6, 6, 18); g.fillStyle = '#2a4aa8'; g.fillRect(20, 6, 6, 18); },
    染め屋の戸口_下: (g) => { g.fillStyle = '#1a1620'; g.fillRect(0, 0, T, T); g.fillStyle = '#d8d0c0'; g.fillRect(0, 0, 5, T); g.fillRect(27, 0, 5, T); g.fillStyle = '#2a4aa8'; g.fillRect(6, 0, 20, 14); g.fillStyle = '#18306a'; g.fillRect(15, 0, 2, 14); },
    文書蔵の扉_閉: (g) => { g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, T, T); g.fillStyle = '#3a3a3a'; g.fillRect(4, 2, 24, 30); g.fillStyle = '#8a7a50'; g.fillRect(14, 14, 4, 6); g.fillStyle = '#1e3a5a'; g.fillRect(4, 2, 24, 3); },
    文書蔵の扉_開: (g) => { g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, T, T); g.fillStyle = '#0a0a10'; g.fillRect(4, 2, 24, 30); g.fillStyle = '#3a3a3a'; g.fillRect(4, 2, 4, 30); },
    染め甕_紅: (g) => { owater(true, 1)(g); g.fillStyle = '#6a4a30'; g.beginPath(); g.ellipse(16, 18, 13, 12, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#c0283a'; g.beginPath(); g.ellipse(16, 12, 10, 5, 0, 0, Math.PI * 2); g.fill(); },
    染め甕_藍: (g) => { owater(false, 1)(g); g.fillStyle = '#6a4a30'; g.beginPath(); g.ellipse(16, 18, 13, 12, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#1a2a6a'; g.beginPath(); g.ellipse(16, 12, 10, 5, 0, 0, Math.PI * 2); g.fill(); },
    大機_左: (g) => { PH_NAMED.織の石畳(g); g.fillStyle = '#6a4a2e'; g.fillRect(2, 2, 5, 30); g.fillRect(2, 4, 30, 4); g.fillStyle = '#d23a4a'; g.fillRect(10, 10, 22, 16); },
    大機_中: (g) => { PH_NAMED.織の石畳(g); g.fillStyle = '#6a4a2e'; g.fillRect(0, 4, T, 4); for (let x = 0; x < T; x += 4) { g.fillStyle = x % 8 ? '#2a4aa8' : '#d23a4a'; g.fillRect(x, 10, 4, 16); } },
    大機_右: (g) => { PH_NAMED.織の石畳(g); g.fillStyle = '#6a4a2e'; g.fillRect(25, 2, 5, 30); g.fillRect(0, 4, 30, 4); g.fillStyle = '#2a4aa8'; g.fillRect(0, 10, 22, 16); },
    色見本の布: obj((g) => { g.fillStyle = '#5a4a38'; g.fillRect(4, 2, 24, 3); [['#d23a4a', 5], ['#2a4aa8', 13], ['#e8c040', 21]].forEach(([c, x]) => { g.fillStyle = c; g.fillRect(x, 5, 6, 22); }); }),
    反物の山: obj((g) => { [[8, 24, '#d23a4a'], [22, 24, '#2a4aa8'], [15, 15, '#e8c040']].forEach(([x, y, c]) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 8, 6, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x - 5, y, 2, 5, 0, 0, Math.PI * 2); g.fill(); }); }),
    糸車: obj((g) => { g.strokeStyle = '#6a4a2e'; g.lineWidth = 2; g.beginPath(); g.arc(14, 15, 10, 0, Math.PI * 2); g.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(14 - Math.cos(a) * 10, 15 - Math.sin(a) * 10); g.lineTo(14 + Math.cos(a) * 10, 15 + Math.sin(a) * 10); g.stroke(); } g.fillStyle = '#6a4a2e'; g.fillRect(4, 26, 24, 4); g.fillStyle = '#d23a4a'; g.fillRect(25, 12, 4, 8); }),
    藍の玉: obj((g) => { g.fillStyle = '#1a2a6a'; for (const [x, y] of [[10, 22], [20, 22], [15, 14]]) { g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill(); } g.fillStyle = 'rgba(150,180,255,0.6)'; g.fillRect(12, 12, 2, 2); }),
    織の立て看板: obj((g) => { g.fillStyle = '#4a3624'; g.fillRect(14, 16, 4, 16); g.fillStyle = '#e8e0d0'; g.fillRect(4, 4, 24, 14); g.fillStyle = '#d23a4a'; g.fillRect(7, 7, 8, 2); g.fillStyle = '#2a4aa8'; g.fillRect(17, 7, 8, 2); g.fillStyle = '#3a3a3a'; g.fillRect(7, 12, 18, 2); }),
    布くず: obj((g) => { g.fillStyle = 'rgba(210,58,74,0.8)'; g.fillRect(6, 24, 10, 3); g.fillStyle = 'rgba(42,74,168,0.8)'; g.fillRect(16, 27, 9, 3); }),
    // 織区画の家の中（第6便 tiles_interior3）
    藍の甕: (g) => { PLACEHOLDER.floor(g); g.fillStyle = '#6a4a30'; g.beginPath(); g.ellipse(16, 18, 13, 12, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#1a2a6a'; g.beginPath(); g.ellipse(16, 11, 10, 5, 0, 0, Math.PI * 2); g.fill(); },
    大釜: (g) => { PLACEHOLDER.floor(g); g.fillStyle = '#3a3a3a'; g.beginPath(); g.ellipse(16, 18, 14, 12, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#7a1e14'; g.fillRect(8, 26, 16, 4); g.fillStyle = '#5a5a60'; g.beginPath(); g.ellipse(16, 10, 11, 4, 0, 0, Math.PI * 2); g.fill(); },
    機織り機: (g) => { PLACEHOLDER.floor(g); g.fillStyle = '#6a4a2e'; g.fillRect(3, 4, 3, 26); g.fillRect(26, 4, 3, 26); g.fillRect(3, 4, 26, 3); g.fillStyle = '#d23a4a'; g.fillRect(7, 10, 18, 6); g.fillStyle = '#2a4aa8'; g.fillRect(7, 16, 18, 6); },
    反物の棚: (g) => { PLACEHOLDER.shelf(g); [['#d23a4a', 4], ['#2a4aa8', 12], ['#e8c040', 20]].forEach(([c, x]) => { g.fillStyle = c; g.fillRect(x, 8, 7, 6); g.fillRect(x, 20, 7, 6); }); },
  });
  // 第4便の名前 → 今までの【仮】（家の中・1章の残り）
  const PH_ALIAS = { 床板: 'floor', 内壁: 'iwall', 出口の敷物: 'exit', 机: 'desk', 棚: 'shelf', 囲炉裏: 'hearth', 階段: 'stairs', 布団: 'futon', 卓: 'table', 長椅子: 'bench', 作りかけの舟: 'hull', 台の奥: 'behind', 窓: 'window', 床下の口: 'hatch', 記録庫の箱: 'chest', 古い排水口_開: 'outletOpen', 古い排水口_濡れ: 'outletWet', 詰所の窓: 'winOut' };
  for (const k in PH_ALIAS) PH_NAMED[k] = (g) => PLACEHOLDER[PH_ALIAS[k]](g);

  D.load = async function () {
    const S = (window.TM && TM.SHEETS) || {};
    // 制作予定のシートは目録に残す。未納の絵は既存の描画関数を使う。
    const files = TG.artFiles;
    const names = Object.keys(S).filter(n => !files || files.has(S[n].file));
    const ims = await Promise.all(names.map(n => loadImg(ART + S[n].file)));
    names.forEach((n, i) => { D.img[n] = ims[i]; });
    const ts = S.tiles_ashihara_test, ti = D.img.tiles_ashihara_test;
    const map = { stone: '石畳', board: '板の道', dirt: '土の道', reeds: '葦の茂み', canal0: '運河_干潮', canal1: '運河_平潮', canal2: '運河_満潮',
      bank: '護岸の縁', wall: '長屋の壁', door: '長屋の戸口', roof: '屋根の軒先', post: '係留杭', barrel: '樽' };
    for (const k in map) D.tiles[k] = (ts && ti && cut(ti, ts, map[k])) || tileCanvas(g => { g.fillStyle = '#888'; g.fillRect(0, 0, T, T); });
    for (const k in PLACEHOLDER) D.tiles[k] = tileCanvas(PLACEHOLDER[k]);
    // 第2便：名前で引けるように全部切り出す（届いていなければ空のまま → 第1便と【仮】で描く）
    D.art = {};
    // 第2便・第4便：32×32 のマスの絵は、全部名前で引けるように切り出す（届いていなければ空のまま → 【仮】で描く）
    for (const n of names) {
      const sh = S[n]; if (n === 'tiles_ashihara_test' || n.startsWith('walk_') || n.startsWith('face_') || !D.img[n]) continue;
      if ((sh.cw === 32 && sh.ch === 32) || n === 'boat_ashihara') sh.cells.forEach(c => { if (c !== '空き') D.art[c] = cut(D.img[n], sh, c); });
    }
    // 2章の【仮】：マスの絵の名前で登録（本番の絵が届けば D.art が先に使われる）
    for (const k in PH_NAMED) D.tiles[k] = tileCanvas(PH_NAMED[k]);
    D.big = {}; // 大きな絵（大水車 96×96）
    if (S.wheel_kazari && D.img.wheel_kazari) S.wheel_kazari.cells.forEach(c => { D.big[c] = cut(D.img.wheel_kazari, S.wheel_kazari, c); });
    // 太鼓橋は平潮の水が描きこまれた不透明の絵。水の色だけ抜いて、水位ごとの水の上に重ねる（干潮は下をくぐれる）
    if (D.art['運河_平潮']) {
      const wc = D.art['運河_平潮'].getContext('2d').getImageData(0, 0, T, T).data, water = new Set();
      for (let i = 0; i < wc.length; i += 4) water.add((wc[i] << 16) | (wc[i + 1] << 8) | wc[i + 2]);
      for (const q of ['左上', '右上', '左下', '右下']) {
        const src = D.art['太鼓橋_' + q]; if (!src) continue;
        const c = document.createElement('canvas'); c.width = c.height = T; const cg = c.getContext('2d'); cg.drawImage(src, 0, 0);
        const id = cg.getImageData(0, 0, T, T), d = id.data;
        for (let i = 0; i < d.length; i += 4) if (water.has((d[i] << 16) | (d[i + 1] << 8) | d[i + 2])) d[i + 3] = 0;
        cg.putImageData(id, 0, 0); D.art['橋抜き_' + q] = c;
      }
    }
    D.v2 = !!D.art['石畳'];
    // 人物の歩く絵：シートごとに12コマを切り出す
    D.walk = {};
    for (const n of names) if (n.startsWith('walk_') && D.img[n]) D.walk[n] = S[n].cells.map(c => cut(D.img[n], S[n], c));
    if (!D.walk.walk_ayame && TG.ayameFrames) D.walk.walk_ayame = TG.ayameFrames();
    D.walk.walk_koyori = TG.lanternArt.frames;
    D.ready = true;
  };

  // 第2便の絵の選び方：マスの種類＋水位＋まわりのマス → 絵の名前（重ねる順）。'O:' は置き物（透明）を重ねる
  const TIDE3 = ['干潮', '平潮', '満潮'];
  function quad(map, x, y, kind) {
    const L = TG.field.tileAt(map, x - 1, y) !== kind, U = TG.field.tileAt(map, x, y - 1) !== kind;
    return U ? (L ? '左上' : '右上') : (L ? '左下' : '右下');
  }
  function water(map, x, y, tide) { // 運河の水（上が陸なら護岸の上の縁）
    const up = TG.field.tileAt(map, x, y - 1);
    return (up && !isWaterish(up, tide) && up !== 'boat') ? '護岸の上の縁_' + TIDE3[tide] : '運河_' + TIDE3[tide];
  }
  const doorTo = (map, x, y) => { const d = map.doors && map.doors[x + ',' + y]; return d ? d.to : null; };
  const fakeDoor = (map, x, y) => !doorTo(map, x, y) && !(map.spots && map.spots[x + ',' + y]);
  function art2(map, kind, x, y, tide) {
    const t3 = TIDE3[tide], tl = (xx, yy) => TG.field.tileAt(map, xx, yy);
    switch (kind) {
      case 'stone': return ['石畳'];
      case 'board': return ['板の道'];
      case 'dirt': return ['土の道'];
      case 'ridge': return ['塩田の板の道'];
      case 'salt': return ['塩田_' + t3];
      case 'stonewall': return ['石垣'];
      case 'canal': case 'boat': return [water(map, x, y, tide)];
      case 'mboard': return tide === 2 ? [water(map, x, y, tide)] : ['板の道'];
      case 'pier': return [water(map, x, y, tide), 'O:浮き桟橋_' + t3];
      case 'bridge': return [water(map, x, y, tide), '橋抜き_' + quad(map, x, y, 'bridge')];
      case 'steps': return ['石段_' + t3];
      case 'drain': return ['排水溝_' + t3];
      case 'grate': return ['格子の出口'];
      case 'outlet': return ['石畳', tide === 0 ? 'O:古い排水口_開' : 'O:古い排水口_濡れ'];
      case 'gwin': return ['詰所の白壁', 'O:詰所の窓'];
      case 'sluice': return [tl(x - 1, y) === 'sluice' ? '水門跡_右' : '水門跡_左'];
      case 'lift': return ['昇降機_' + quad(map, x, y, 'lift')];
      case 'gdoor': return ['詰所の扉_' + (tl(x - 1, y) === 'gdoor' ? '右下' : '左下')];
      case 'guard':
        if (tl(x, y + 1) === 'gdoor') return ['詰所の扉_' + (tl(x - 1, y + 1) === 'gdoor' ? '右上' : '左上')];
        return [y === 0 ? '詰所の瓦' : y <= 4 ? '詰所の白壁' : '詰所の石垣'];
      case 'roof': // 戸口の上の軒先は、2マスの戸口の上半分（行き先の無い戸は格子窓・雨戸にしたので、ふつうの軒先）
        if (tl(x, y + 1) === 'door' && !fakeDoor(map, x, y + 1)) return [doorTo(map, x, y + 1) === 'inn' ? '宿の暖簾_上' : '長屋の戸口_上'];
        if (tl(x, y + 1) === 'wall' && doorTo(map, 8, 9) && y === 8 && x >= 6 && x <= 11) return ['宿の屋根'];
        return ['長屋の軒先'];
      case 'door': // 入れない長屋の戸は、格子窓か閉じた雨戸（Codex の見直し案。入れる戸だけ戸口に見せる）
        if (fakeDoor(map, x, y)) return (x + y) % 2 ? ['長屋の窓'] : ['長屋の壁', 'O:雨戸'];
        return [doorTo(map, x, y) === 'inn' ? '宿の暖簾_下' : '長屋の戸口_下'];
      case 'wall':
        if (y === 9 && x >= 6 && x <= 11) return ['宿の壁'];
        if (y === 14 && x >= 2 && x <= 5) return ['舟小屋の壁'];
        return [x % 5 === 3 ? '長屋の窓' : '長屋の壁'];
      case 'counter': return [(x >= 20 ? '古紙屋の台_' : '店の台_') + (tl(x - 1, y) === 'counter' ? '右' : '左')];
      case 'behind': return ['店の奥の壁'];
      case 'post': return [...art2(map, map.base[y][x], x, y, tide), 'O:柱の潮位線'];
      case 'barrel': return [...art2(map, map.base[y][x], x, y, tide), 'O:樽'];
      case 'reeds': return [...art2(map, map.base[y][x], x, y, tide), 'O:葦の茂み'];
      case 'prop': return [...art2(map, map.base[y][x], x, y, tide), 'O:' + propName(map, x, y)];
    }
    return null;
  }
  const propName = (map, x, y) => { const n = map.props[x + ',' + y]; return typeof n === 'function' ? n(D.S) : n; };
  // 2章 錺区画：マスの種類＋水位＋まわり → 絵の名前（第4便 tiles_kazari_*・objects_kazari）
  function artK(map, kind, x, y, tide) {
    const t3 = TIDE3[tide], tl = (xx, yy) => TG.field.tileAt(map, xx, yy);
    switch (kind) {
      case 'kstone': return [(x * 7 + y * 13) % 11 === 0 ? '青い藻の石畳' : '錆びた石畳'];
      case 'kentry': return ['入口の石段'];
      case 'kgear': return ['機巧の床'];
      case 'klow': return ['低い通り_' + t3];
      case 'kdeep': return ['深い床_' + t3];
      case 'kchan': { const u = tl(x, y - 1); return [(u && u !== 'kchan' && u !== 'kbox' && u !== 'kbridge') ? '水路の縁_' + t3 : '水路_' + t3]; }
      case 'kbox': return ['水路_' + t3].concat(tide === 0 ? ['O:錆びた樽'] : []);
      case 'ksteps': return ['石段_' + t3];
      case 'kbridge': return [tl(x, y - 1) === 'kbridge' ? '石橋_下' : '石橋_上'];
      case 'krock': return ['岩壁'];
      case 'kroof': return [tl(x, y + 1) === 'kdoor' ? '工房の戸口_上' : '工房の軒先'];
      case 'kwall': return ['工房の壁'];
      case 'kglass': return ['工房のステンドグラス'];
      case 'kdoor': return ['工房の戸口_下'];
      case 'kpipe': return ['管の壁'];
      case 'pwall': return [tl(x, y + 1) === 'pdoor' ? '動力室の扉_上' : '動力室の壁'];
      case 'pdoor': return tide === 0 ? ['動力室の扉_下'] : ['動力室の扉_下', 'tint:' + tide];
      case 'wheel': return ['低い通り_' + t3].concat(tl(x - 1, y) !== 'wheel' && tl(x, y - 1) !== 'wheel' ? ['wheel:' + tide] : []);
      case 'klift': return ['大昇降機_' + quad(map, x, y, 'klift')];
      case 'prop': return [...artK(map, map.base[y][x], x, y, tide), 'O:' + propName(map, x, y)];
    }
    return null;
  }
  // 3章 穀倉区画：マスの種類＋水位＋まわり → 絵の名前（第5便 tiles_kokuso_*・objects_kokuso）
  function artG(map, kind, x, y, tide) {
    const t3 = TIDE3[tide], tl = (xx, yy) => TG.field.tileAt(map, xx, yy), wet = (k) => k === 'gbasin' || k === 'glid';
    switch (kind) {
      case 'gpath': return [(x * 5 + y * 11) % 7 === 0 ? '土手の道_草' : '土手の道'];
      case 'gtop': return ['サイロの屋上'];
      case 'gfield': return ['畑_' + t3];
      case 'gbasin': return [wet(tl(x, y - 1)) || tl(x, y - 1) === 'gsilo' ? '溜め池_' + t3 : '溜め池の縁_' + t3];
      case 'glid': return [...artG(map, 'gbasin', x, y, tide), 'O:サイロの蓋_' + t3];
      case 'gsilo': return [tl(x, y - 1) === 'gsilo' ? '珊瑚のサイロ' : '珊瑚のサイロ_上'];
      case 'ghatch': return ['サイロの屋上の口'];
      case 'grock': return ['穀倉の岩壁'];
      case 'groof': return [tl(x, y + 1) === 'gdoor' ? '納屋の戸口_上' : '納屋の屋根'];
      case 'gwall': return ['納屋の壁'];
      case 'gdoor': return ['納屋の戸口_下'];
      case 'gbig': return [tl(x, y - 1) === 'gbig' || tl(x, y - 1) === 'ggate' ? '大サイロの壁' : '大サイロの壁_上'];
      case 'ggate': return [D.S && D.S.flags.muroBoss ? '大サイロの門_開' : tl(x - 1, y) === 'ggate' ? '大サイロの門_右' : '大サイロの門_左'];
      case 'klift': return ['大昇降機_' + quad(map, x, y, 'klift')];
      case 'gstair': return ['織の石段']; // 織区画へ下りる石段
      case 'prop': return [...artG(map, map.base[y][x], x, y, tide), 'O:' + propName(map, x, y)];
    }
    return null;
  }
  // 5章 碑区画の【仮】（第8便 tiles_hi_ground・tiles_hi_build・objects_hi・tiles_interior4 で本番に）。白い石・刻んだ文字・青緑の水
  const HW = ['#222a28', '#2f6a70', '#1f4a72']; // 干潮の深みは暗い泥（書庫の床と見分ける）
  const hwater = (t) => (g) => { speckle(g, HW[t], t ? ['#4a8a90', '#3a7688', '#9ad8e0'] : ['#4e5a50', '#33403a', '#6a7a6a'], 90 + t, t ? 24 : 36); if (t) { g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect((t * 7) % 20, 10, 9, 1); g.fillRect(18, 24, 8, 1); } };
  const carve = (g) => { g.fillStyle = 'rgba(60,56,48,0.45)'; for (let i = 0; i < 4; i++) g.fillRect(5 + (i % 2) * 12, 6 + i * 6, 8 - (i % 3), 2); };
  const scale = (st) => (g) => { PH_NAMED.碑の石床(g); g.fillStyle = '#8a8270'; g.fillRect(14, 4, 4, 22); g.fillRect(4, 8, 24, 3);
    const tilt = st === 0 ? 0 : st === 1 ? 4 : -4; g.fillStyle = st === 1 ? '#5fc0a8' : '#c8c0a8'; g.fillRect(3, 12 + tilt, 9, 4); g.fillRect(20, 12 - tilt, 9, 4); g.fillStyle = '#3a3630'; g.fillRect(10, 26, 12, 4); };
  Object.assign(PH_NAMED, {
    碑の石床: fillN('#c8c0ac', ['#b8b09c', '#d8d0bc', '#a8a08c'], 91, 34), 碑の石床_字: (g) => { fillN('#c8c0ac', ['#b8b09c', '#d8d0bc'], 92, 24)(g); carve(g); },
    碑の岩壁: fillN('#5a5850', ['#6a675e', '#4a4840', '#7a7468'], 93, 50), 碑の深み_干潮: hwater(0), 碑の深み_平潮: hwater(1), 碑の深み_満潮: hwater(2),
    書庫の床_干潮: (g) => { fillN('#8a8674', ['#6a7a6a', '#7a786a', '#5a6a5e'], 94, 40)(g); carve(g); }, 書庫の床_平潮: hwater(1), 書庫の床_満潮: hwater(2),
    東の水路_干潮: hwater(0), 東の水路_平潮: hwater(1), 東の水路_満潮: (g) => { hwater(2)(g); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(4, 4, 6, 1); g.fillRect(20, 16, 6, 1); g.fillRect(10, 26, 8, 1); },
    回廊の石床: (g) => { fillN('#d8d0bc', ['#c8c0ac', '#e8e0cc'], 95, 26)(g); g.fillStyle = '#9a927e'; g.fillRect(0, 29, T, 3); },
    書架の列: (g) => { g.fillStyle = '#6a6458'; g.fillRect(0, 0, T, T); for (let y = 2; y < T; y += 10) { g.fillStyle = '#d8d0bc'; for (let x = 2; x < T; x += 5) g.fillRect(x, y, 4, 8); g.fillStyle = '#4a463e'; g.fillRect(0, y + 8, T, 2); } },
    碑の屋根: bricks('#8a8a90', '#5a5a62', 8), 碑の壁: (g) => { g.fillStyle = '#e0d8c4'; g.fillRect(0, 0, T, T); g.fillStyle = '#b8b09c'; g.fillRect(4, 0, 3, T); g.fillRect(25, 0, 3, T); carve(g); },
    碑の戸口: (g) => { g.fillStyle = '#e0d8c4'; g.fillRect(0, 0, T, T); g.fillStyle = '#1a1a1e'; g.fillRect(6, 4, 20, 28); g.fillStyle = '#b8b09c'; g.fillRect(4, 2, 24, 3); },
    法廷の扉_閉: (g) => { g.fillStyle = '#e0d8c4'; g.fillRect(0, 0, T, T); g.fillStyle = '#7a766a'; g.fillRect(3, 2, 26, 30); g.fillStyle = '#c8c0a8'; g.fillRect(15, 6, 2, 22); g.fillRect(6, 10, 20, 2); g.fillRect(5, 13, 6, 2); g.fillRect(21, 13, 6, 2); },
    法廷の扉_開: (g) => { g.fillStyle = '#e0d8c4'; g.fillRect(0, 0, T, T); g.fillStyle = '#0a0a10'; g.fillRect(3, 2, 26, 30); g.fillStyle = '#7a766a'; g.fillRect(3, 2, 5, 30); g.fillRect(24, 2, 5, 30); },
    秤の水門_未: scale(0), 秤の水門_干潮: scale(1), 秤の水門_平潮: scale(2), 秤の水門_満潮: scale(2),
    秤の皿_干潮: (g) => { g.fillStyle = '#8a8270'; g.fillRect(0, 0, T, T); g.fillStyle = '#3e4a44'; g.fillRect(3, 3, 26, 26); }, 秤の皿_平潮: (g) => { g.fillStyle = '#8a8270'; g.fillRect(0, 0, T, T); hwater(1)(g); g.fillStyle = '#8a8270'; g.fillRect(0, 0, T, 3); },
    秤の皿_満潮: (g) => { hwater(2)(g); g.fillStyle = '#8a8270'; g.fillRect(0, 0, T, 2); },
    判決の碑: (g) => { PH_NAMED.碑の石床(g); g.fillStyle = '#7a766a'; g.fillRect(8, 2, 16, 28); g.fillStyle = '#9a968a'; g.fillRect(8, 2, 16, 3); g.fillStyle = '#3a3630'; for (let i = 0; i < 5; i++) g.fillRect(11, 8 + i * 4, 10, 1); },
    石の頁箱: (g) => { PH_NAMED.書庫の床_干潮(g); g.fillStyle = '#6a665a'; g.fillRect(4, 8, 24, 18); g.fillStyle = '#8a8676'; g.fillRect(4, 8, 24, 4); g.fillStyle = '#e8d8a0'; g.fillRect(13, 15, 6, 4); },
    碑の石段: (g) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#a8a08c' : '#c8c0ac'; g.fillRect(0, i * 8, T, 7); } g.fillStyle = '#5fc0a8'; g.fillRect(0, 0, T, 2); },
    書物の山: obj((g) => { for (const [x, y] of [[8, 24], [20, 22], [14, 14]]) { g.fillStyle = '#d8d0bc'; g.fillRect(x - 6, y - 4, 12, 8); g.fillStyle = '#8a8270'; g.fillRect(x - 6, y + 2, 12, 2); } }),
    書見台: obj((g) => { g.fillStyle = '#7a766a'; g.fillRect(14, 14, 4, 16); g.fillStyle = '#d8d0bc'; g.fillRect(6, 8, 20, 8); g.fillStyle = '#3a3630'; g.fillRect(9, 11, 6, 1); g.fillRect(17, 11, 6, 1); }),
    紙くず: obj((g) => { g.fillStyle = 'rgba(232,224,200,0.85)'; g.fillRect(6, 24, 6, 4); g.fillRect(18, 26, 5, 3); }),
    // 碑区画の家の中（第8便 tiles_interior4）
    裁きの台: (g) => { PH_NAMED.石の床(g); g.fillStyle = '#5a564c'; g.fillRect(0, 6, T, 22); g.fillStyle = '#8a8676'; g.fillRect(0, 6, T, 4); g.fillStyle = '#e8d8a0'; g.fillRect(10, 12, 12, 8); },
    証言台: (g) => { PH_NAMED.石の床(g); g.fillStyle = '#6a665a'; g.fillRect(6, 10, 20, 18); g.fillStyle = '#9a968a'; g.fillRect(4, 8, 24, 4); },
    書見台_中: (g) => { PH_NAMED.石の床(g); PH_NAMED.書見台(g); },
  });
  // 5章 碑区画：マスの種類＋水位＋まわり → 絵の名前。秤の水門は閉じた時の水位で傾きが変わる
  function artH(map, kind, x, y, tide) {
    const t3 = TIDE3[tide], tl = (xx, yy) => TG.field.tileAt(map, xx, yy), f = D.S ? D.S.flags : {};
    const scaleKey = x < 12 && y < 15 ? 'hiB' : x > 28 ? 'hiA' : 'hiC';
    switch (kind) {
      case 'hfloor': return [(x * 5 + y * 3) % 7 === 0 ? '碑の石床_字' : '碑の石床'];
      case 'hrock': return ['碑の岩壁'];
      case 'hdeep': return ['碑の深み_' + t3];
      case 'hpool': return ['書庫の床_' + t3];
      case 'hswim': return ['東の水路_' + t3];
      case 'hgallery': return ['回廊の石床'];
      case 'hbook': return ['書架の列'];
      case 'hroof': return ['碑の屋根'];
      case 'hwall': return ['碑の壁'];
      case 'hdoor': return ['碑の戸口'];
      case 'hgate': return [f.hi_open ? '法廷の扉_開' : '法廷の扉_閉'];
      case 'hsluice': { const v = f[scaleKey]; return ['秤の水門_' + (v ? TIDE3[v - 1] : '未')]; }
      case 'hbasin': { const v = f[scaleKey]; return ['秤の皿_' + (v ? TIDE3[v - 1] : t3)]; }
      case 'hstele': return ['判決の碑'];
      case 'hcase': return [f.hi_page ? '書庫の床_' + t3 : '石の頁箱'];
      case 'hstair': return ['碑の石段'];
      case 'prop': return [...artH(map, map.base[y][x], x, y, tide), 'O:' + propName(map, x, y)];
    }
    return null;
  }
  // 6章 炉区画の【仮】（第9便 tiles_ro_*・objects_ro で本番に）。煤けた鉄・赤い熱・白い湯気
  const rhot = (t) => (g) => { speckle(g, ['#5a2a1a', '#4a3a3a', '#2a4a5a'][t], t === 0 ? ['#a04a20', '#e86a30', '#6a3020'] : t === 1 ? ['#6a4a4a', '#8a5a40', '#3a3a3a'] : ['#3a6a7a', '#5a8a9a', '#2a4a5a'], 120 + t, 30); if (t < 2) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(6, 6, 6, 6); g.fillRect(20, 18, 8, 8); } };
  const rfl = fillN('#4a4644', ['#5a5654', '#3a3634', '#6a5040'], 121, 40);
  const steam = (g) => { g.fillStyle = 'rgba(240,240,240,0.55)'; for (const [x, y, r] of [[8, 10, 7], [20, 8, 8], [14, 22, 9], [26, 20, 6]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); } };
  Object.assign(PH_NAMED, {
    炉の鉄床: rfl, 炉の鉄床_鋲: (g) => { rfl(g); g.fillStyle = '#7a7470'; for (const [x, y] of [[4, 4], [26, 4], [4, 26], [26, 26]]) g.fillRect(x, y, 3, 3); },
    炉の岩壁: fillN('#2a2422', ['#3a3230', '#1a1614', '#5a2a1a'], 122, 50),
    煮え湯_干潮: rhot(0), 煮え湯_平潮: rhot(1), 煮え湯_満潮: rhot(2),
    配管_干潮: (g) => { rhot(0)(g); g.fillStyle = '#c84a20'; g.fillRect(6, 0, 20, T); g.fillStyle = '#ffb070'; g.fillRect(9, 0, 3, T); },
    配管_平潮: (g) => { rhot(1)(g); g.fillStyle = '#8a4a30'; g.fillRect(6, 0, 20, T); g.fillStyle = '#c08060'; g.fillRect(9, 0, 3, T); },
    配管_満潮: (g) => { rhot(2)(g); g.fillStyle = '#5a6a70'; g.fillRect(6, 0, 20, T); g.fillStyle = '#9aaab0'; g.fillRect(9, 0, 3, T); g.fillStyle = '#3a4a50'; g.fillRect(6, 14, 20, 3); },
    通風路_干潮: (g) => { g.fillStyle = '#3a3430'; g.fillRect(0, 0, T, T); g.fillStyle = '#5a504a'; for (let y = 2; y < T; y += 6) g.fillRect(2, y, 28, 2); },
    通風路_平潮: rhot(1), 通風路_満潮: rhot(2),
    蒸気の通路_干潮: (g) => { rfl(g); steam(g); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 0, T, T); }, 蒸気の通路_平潮: (g) => { rfl(g); g.fillStyle = '#6a5040'; g.fillRect(0, 0, 3, T); g.fillRect(29, 0, 3, T); }, 蒸気の通路_満潮: (g) => { rfl(g); g.fillStyle = 'rgba(60,110,130,0.35)'; g.fillRect(0, 18, T, 14); },
    炉の屋根: bricks('#4a3a34', '#2a201c', 8), 炉の壁: (g) => { g.fillStyle = '#6a5a50'; g.fillRect(0, 0, T, T); g.fillStyle = '#8a4a30'; g.fillRect(0, 10, T, 4); g.fillStyle = '#3a302a'; g.fillRect(0, 28, T, 4); },
    炉の戸口: (g) => { g.fillStyle = '#6a5a50'; g.fillRect(0, 0, T, T); g.fillStyle = '#140e0c'; g.fillRect(6, 4, 20, 28); g.fillStyle = '#e86a30'; g.fillRect(6, 4, 20, 2); },
    大水門_閉: (g) => { g.fillStyle = '#4a4a50'; g.fillRect(0, 0, T, T); g.fillStyle = '#6a6a72'; for (let x = 0; x < T; x += 8) g.fillRect(x, 0, 2, T); g.fillStyle = '#e8e4dc'; g.fillRect(0, 20, T, 3); },
    大水門_開: (g) => { rhot(2)(g); g.fillStyle = '#4a4a50'; g.fillRect(0, 0, 4, T); g.fillRect(28, 0, 4, T); },
    大水門_溶接: (g) => { PH_NAMED.大水門_閉(g); g.fillStyle = '#ffe080'; for (let x = 3; x < T; x += 8) g.fillRect(x, 0, 2, T); },
    圧力計: (g) => { rfl(g); g.fillStyle = '#c8c0a8'; g.beginPath(); g.arc(16, 16, 11, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#c83a30'; g.lineWidth = 2; g.beginPath(); g.moveTo(16, 16); g.lineTo(25, 10); g.stroke(); },
    太い配管: (g) => { rfl(g); g.fillStyle = '#7a4a30'; g.fillRect(8, 0, 16, T); g.fillStyle = '#a06a40'; g.fillRect(10, 0, 3, T); g.fillStyle = '#5a3a24'; g.fillRect(6, 12, 20, 4); },
    カマドの釜: (g) => { g.fillStyle = '#3a3430'; g.fillRect(0, 0, T, T); g.fillStyle = '#5a5048'; g.fillRect(0, 0, T, 6); g.fillStyle = '#e86a30'; g.fillRect(8, 12, 16, 10); g.fillStyle = '#ffd070'; g.fillRect(12, 15, 8, 4); },
    カマドの釜_消: (g) => { g.fillStyle = '#3a3430'; g.fillRect(0, 0, T, T); g.fillStyle = '#5a5048'; g.fillRect(0, 0, T, 6); g.fillStyle = '#1a1614'; g.fillRect(8, 12, 16, 10); },
    安全弁: (g) => { rfl(g); g.fillStyle = '#8a6a40'; g.fillRect(12, 6, 8, 22); g.fillStyle = '#c83a30'; g.beginPath(); g.arc(16, 8, 7, 0, Math.PI * 2); g.fill(); },
    炉の石段: (g) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#4a4644' : '#6a6260'; g.fillRect(0, i * 8, T, 7); } g.fillStyle = '#e86a30'; g.fillRect(0, 0, T, 2); },
    工具の箱: obj((g) => { g.fillStyle = '#8a3a2a'; g.fillRect(5, 14, 22, 14); g.fillStyle = '#5a2a1a'; g.fillRect(5, 14, 22, 3); g.fillStyle = '#c0c0c8'; g.fillRect(12, 9, 8, 5); }),
    塩熱炭の山: obj((g) => { g.fillStyle = '#5a1e14'; g.beginPath(); g.moveTo(4, 28); g.lineTo(16, 10); g.lineTo(28, 28); g.fill(); g.fillStyle = '#e86a30'; g.fillRect(14, 18, 3, 3); g.fillRect(19, 23, 2, 2); }),
    配管の継ぎ手: obj((g) => { g.fillStyle = '#7a4a30'; g.fillRect(4, 12, 24, 10); g.fillStyle = '#c0a050'; g.fillRect(13, 10, 6, 14); g.fillStyle = 'rgba(240,240,240,0.6)'; g.fillRect(15, 2, 3, 8); }),
    煤: obj((g) => { g.fillStyle = 'rgba(20,16,14,0.6)'; g.beginPath(); g.ellipse(16, 26, 9, 3, 0, 0, Math.PI * 2); g.fill(); }),
  });
  function artR(map, kind, x, y, tide) {
    const t3 = TIDE3[tide], f = D.S ? D.S.flags : {};
    switch (kind) {
      case 'rfloor': return [(x * 3 + y * 5) % 6 === 0 ? '炉の鉄床_鋲' : '炉の鉄床'];
      case 'rrock': return ['炉の岩壁'];
      case 'rhot': return ['煮え湯_' + t3];
      case 'rpipe': return ['配管_' + t3];
      case 'rduct': return ['通風路_' + t3];
      case 'rsteam': return ['蒸気の通路_' + t3];
      case 'rroof': return ['炉の屋根'];
      case 'rwall': return ['炉の壁'];
      case 'rdoor': return ['炉の戸口'];
      case 'rgate': return [f.ch6open === true ? '大水門_開' : f.ch6open === false ? '大水門_溶接' : '大水門_閉'];
      case 'rgauge': return ['圧力計'];
      case 'rpipeV': return ['太い配管'];
      case 'rboiler': return [f.kamadoBoss ? 'カマドの釜_消' : 'カマドの釜'];
      case 'rvalve': return ['安全弁'];
      case 'rstair': return ['炉の石段'];
      case 'prop': return [...artR(map, map.base[y][x], x, y, tide), 'O:' + propName(map, x, y)];
    }
    return null;
  }

  // 7章 汐垣・上層／8章 礎区画／終章 外輪壁の【仮】（Codex の本番の絵が来るまで）。上層は白い石と青空・礎は闇と苔・外輪壁は赤い結晶と外海
  const wat = (base, dots, seed) => (t) => fillN(base[t], dots[t], seed + t, 36);
  const moat = wat(['#2a4a5a', '#2a5a7a', '#3a7aa0'], [['#3a5a6a', '#1a3a4a'], ['#3a6a8a', '#4a7a9a'], ['#5a9ac0', '#8ac0e0']], 140);
  const deep = wat(['#0a1418', '#0c1a20', '#102430'], [['#14222a', '#0a1014'], ['#16262e', '#0a1418'], ['#1a3040', '#2a4a5a']], 150);
  const sst = fillN('#d8d4c8', ['#e8e4d8', '#c8c4b8', '#bcb8aa'], 160, 30), zst = fillN('#3a403c', ['#4a524a', '#2a302c', '#3a5a40'], 161, 40);
  const wpt = fillN('#6a5a4a', ['#7a6a5a', '#5a4a3a', '#8a7a64'], 162, 40);
  const isl = fillN('#c8d4b8', ['#d8e4c8', '#b0c098', '#e8f0d8'], 163, 30);
  const over = (a, b) => (g) => { a(g); b(g); };
  const lowWet = (t, dry) => t === 0 ? dry : (g) => { dry(g); g.fillStyle = t === 1 ? 'rgba(30,70,100,0.75)' : 'rgba(40,100,150,0.9)'; g.fillRect(0, 0, T, T); };
  const NEWPH = {
    上層の石畳: sst, 本部の島: isl, 上層の外壁: fillN('#a8a49a', ['#b8b4aa', '#989488'], 164, 30),
    上層の屋根: (g) => { g.fillStyle = '#4a6a9a'; g.fillRect(0, 0, T, T); g.fillStyle = '#5a7aaa'; for (let y = 2; y < T; y += 8) g.fillRect(0, y, T, 3); },
    上層の白壁: (g) => { g.fillStyle = '#eceae4'; g.fillRect(0, 0, T, T); g.fillStyle = '#c8c4b8'; g.fillRect(0, T - 4, T, 4); },
    上層の戸口: (g) => { NEWPH.上層の白壁(g); g.fillStyle = '#6a4a2a'; g.fillRect(8, 6, 16, 26); g.fillStyle = '#e8c860'; g.fillRect(20, 18, 2, 2); },
    寮の掲示板: (g) => { NEWPH.上層の白壁(g); g.fillStyle = '#8a6a40'; g.fillRect(4, 6, 24, 18); g.fillStyle = '#f0ece0'; g.fillRect(7, 9, 8, 10); g.fillRect(17, 9, 8, 7); g.fillStyle = '#c83a30'; g.fillRect(9, 11, 4, 2); },
    本部の屋根: (g) => { g.fillStyle = '#2a3a5a'; g.fillRect(0, 0, T, T); g.fillStyle = '#c8b060'; g.fillRect(0, T - 3, T, 3); },
    本部の壁: (g) => { g.fillStyle = '#d8dce4'; g.fillRect(0, 0, T, T); g.fillStyle = '#8a9ab0'; g.fillRect(14, 0, 4, T); },
    本部の扉: (g) => { NEWPH.本部の壁(g); g.fillStyle = '#3a4a6a'; g.fillRect(6, 4, 20, 28); g.fillStyle = '#c8b060'; g.fillRect(15, 4, 2, 28); },
    昇降路: (g) => { sst(g); g.fillStyle = '#5a5a60'; g.fillRect(4, 2, 24, 28); g.fillStyle = '#8a8a90'; g.fillRect(6, 4, 9, 24); g.fillRect(17, 4, 9, 24); g.fillStyle = '#e8c860'; g.fillRect(14, 0, 4, 3); },
    文庫の金庫: (g) => { sst(g); g.fillStyle = '#4a4a50'; g.fillRect(5, 6, 22, 22); g.fillStyle = '#7a7a80'; g.beginPath(); g.arc(16, 17, 5, 0, Math.PI * 2); g.fill(); },
    文庫の金庫_開: (g) => { sst(g); g.fillStyle = '#4a4a50'; g.fillRect(5, 6, 22, 22); g.fillStyle = '#1a1a1c'; g.fillRect(8, 9, 16, 16); },
    上層の木: obj((g) => { g.fillStyle = '#6a4a2a'; g.fillRect(14, 18, 4, 12); g.fillStyle = '#4a8a4a'; g.beginPath(); g.arc(16, 13, 11, 0, Math.PI * 2); g.fill(); g.fillStyle = '#6aaa5a'; g.beginPath(); g.arc(12, 10, 5, 0, Math.PI * 2); g.fill(); }),
    花壇: obj((g) => { g.fillStyle = '#8a7a6a'; g.fillRect(3, 18, 26, 10); g.fillStyle = '#4a8a4a'; g.fillRect(5, 14, 22, 5); for (const [x, c] of [[8, '#e86a8a'], [16, '#f0d060'], [23, '#8ab0f0']]) { g.fillStyle = c; g.fillRect(x, 11, 4, 4); } }),
    寮の旗: obj((g) => { g.fillStyle = '#8a8a90'; g.fillRect(8, 2, 3, 28); g.fillStyle = '#2a3a6a'; g.fillRect(11, 3, 16, 12); g.fillStyle = '#e8e8f0'; g.fillRect(16, 6, 6, 6); }),
    礎の石床: zst, 礎の岩: fillN('#14181a', ['#1a2022', '#0c1012', '#20302a'], 165, 50),
    礎の石柱: (g) => { zst(g); g.fillStyle = '#5a625a'; g.fillRect(9, 0, 14, T); g.fillStyle = '#6a7a6a'; g.fillRect(11, 0, 3, T); g.fillStyle = '#3a6a4a'; g.fillRect(9, 20, 14, 4); },
    起動盤: (g) => NEWPH._console(g, '#2a302c'), 起動盤_動: (g) => NEWPH._console(g, '#8ae0ff'),
    _console: (g, col) => { NEWPH.礎の岩(g); g.fillStyle = '#5a625a'; g.beginPath(); g.arc(16, 18, 12, 0, Math.PI * 2); g.fill(); g.strokeStyle = col; g.lineWidth = 2; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; g.beginPath(); g.moveTo(16, 18); g.lineTo(16 + Math.cos(a) * 10, 18 + Math.sin(a) * 10); g.stroke(); } },
    排水扉: (g) => NEWPH._drain(g, '#2a302c'), 排水扉_光: (g) => NEWPH._drain(g, '#8ae0ff'),
    _drain: (g, col) => { NEWPH.礎の岩(g); g.fillStyle = '#4a524a'; g.fillRect(2, 0, 28, T); g.fillStyle = col; for (let i = 0; i < 7; i++) g.fillRect(4 + i * 4, 10, 2, 12); },
    最古の計測小屋: (g) => { NEWPH.礎の岩(g); g.fillStyle = '#5a5040'; g.fillRect(4, 8, 24, 22); g.fillStyle = '#e8d8a0'; g.fillRect(12, 16, 8, 6); },
    最古の計測小屋_空: (g) => { NEWPH.礎の岩(g); g.fillStyle = '#5a5040'; g.fillRect(4, 8, 24, 22); g.fillStyle = '#1a1810'; g.fillRect(12, 16, 8, 6); },
    焚き火: obj((g) => { g.fillStyle = '#5a3a24'; g.fillRect(6, 24, 20, 4); g.fillStyle = '#e86a30'; g.beginPath(); g.moveTo(10, 24); g.lineTo(16, 12); g.lineTo(22, 24); g.fill(); g.fillStyle = '#3a3a3a'; g.fillRect(9, 14, 14, 6); }),
    最初の移民の碑: obj((g) => { g.fillStyle = '#5a625a'; g.fillRect(9, 6, 14, 24); g.fillStyle = '#3a6a4a'; g.fillRect(9, 6, 14, 4); g.fillStyle = '#8a928a'; for (let i = 0; i < 4; i++) g.fillRect(12, 13 + i * 4, 8, 1); }),
    外輪壁の道: wpt, 外輪壁の岩肌: fillN('#4a3a30', ['#5a4a3a', '#3a2a22', '#6a5040'], 166, 50), 外輪壁の岩: fillN('#2a2420', ['#3a302a', '#1a1612'], 167, 50),
    外輪壁の石段: (g) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#5a4a3a' : '#7a6a54'; g.fillRect(0, i * 8, T, 7); } },
    外海: (g) => { fillN('#1a4a7a', ['#2a6a9a', '#3a8ab0', '#e8f0f8'], 168, 30)(g); },
    外輪の大水門: (g) => { g.fillStyle = '#3a3a40'; g.fillRect(0, 0, T, T); g.fillStyle = '#5a5a62'; for (let x = 0; x < T; x += 8) g.fillRect(x, 0, 3, T); g.fillStyle = '#2a2a30'; g.fillRect(0, 14, T, 4); },
    外輪の大水門_開: (g) => { NEWPH.外海(g); g.fillStyle = '#3a3a40'; g.fillRect(0, 0, 5, T); g.fillRect(27, 0, 5, T); },
    塩熱の心臓: (g) => NEWPH._heart(g, false), 塩熱の心臓_静: (g) => NEWPH._heart(g, true),
    _heart: (g, calm) => { NEWPH.外輪壁の岩(g); g.fillStyle = calm ? '#e8a060' : '#c83a30'; g.beginPath(); g.moveTo(16, 2); g.lineTo(28, 16); g.lineTo(16, 30); g.lineTo(4, 16); g.fill(); g.fillStyle = calm ? '#ffe0a0' : '#ff8060'; g.fillRect(13, 10, 6, 10); },
    葦原の荷車: obj((g) => { g.fillStyle = '#8a6a40'; g.fillRect(4, 12, 24, 10); g.fillStyle = '#3a2a1a'; g.beginPath(); g.arc(9, 25, 4, 0, Math.PI * 2); g.arc(23, 25, 4, 0, Math.PI * 2); g.fill(); g.fillStyle = '#c8b890'; g.fillRect(6, 6, 20, 6); }),
    苗の鉢: obj((g) => { g.fillStyle = '#8a5a3a'; g.fillRect(9, 18, 14, 10); }),
    苗の鉢_芽: obj((g) => { g.fillStyle = '#8a5a3a'; g.fillRect(9, 18, 14, 10); { g.fillStyle = '#5aba5a'; g.fillRect(15, 8, 2, 10); g.fillRect(10, 10, 6, 3); g.fillRect(16, 7, 6, 3); } }),
  };
  for (const t of [0, 1, 2]) {
    NEWPH['堀の水_' + TIDE3[t]] = moat(t); NEWPH['浮き橋_' + TIDE3[t]] = t === 2 ? over(moat(2), (g) => { g.fillStyle = '#a07a4a'; g.fillRect(4, 0, 24, T); g.fillStyle = '#c09a6a'; for (let y = 3; y < T; y += 8) g.fillRect(4, y, 24, 2); }) : over(moat(t), (g) => { g.fillStyle = 'rgba(160,122,74,0.35)'; g.fillRect(4, 0, 24, T); });
    NEWPH['地下文庫_' + TIDE3[t]] = lowWet(t, sst);
    NEWPH['礎の淵_' + TIDE3[t]] = deep(t);
    NEWPH['礎の低い回廊_' + TIDE3[t]] = lowWet(t, zst);
    NEWPH['礎の高い回廊_' + TIDE3[t]] = t === 2 ? deep(2) : over(deep(t), (g) => { g.fillStyle = 'rgba(90,100,90,0.5)'; g.fillRect(0, T - 6, T, 6); });
    NEWPH['外海_' + TIDE3[t]] = NEWPH.外海;
  }
  for (const tt of [0, 1, 2]) for (const on of [0, 1]) NEWPH['水位計_' + TIDE3[tt] + (on ? '_連動' : '')] = (g) => { NEWPH.礎の岩(g); g.fillStyle = '#5a625a'; g.fillRect(8, 2, 16, 28); g.fillStyle = on ? '#8ae0ff' : '#e8d8a0'; g.fillRect(11, 6, 10, 18); g.fillStyle = '#c83a30'; g.fillRect(15, tt === 0 ? 20 : tt === 1 ? 14 : 8, 2, 4); }; // 針の高さ＝合わせる水位
  Object.assign(PH_NAMED, NEWPH);
  function artLate(map, kind, x, y, tide) {
    const t3 = TIDE3[tide], f = D.S ? D.S.flags : {};
    switch (kind) {
      case 'sstone': return ['上層の石畳']; case 'sisle': return ['本部の島']; case 'swallo': return ['上層の外壁'];
      case 'sroof': return ['上層の屋根']; case 'swall': return ['上層の白壁']; case 'sdoor': return ['上層の戸口']; case 'sboard': return ['寮の掲示板'];
      case 'sroof2': return ['本部の屋根']; case 'swall2': return ['本部の壁']; case 'shq': return ['本部の扉'];
      case 'slift': case 'zlift': return ['昇降路'];
      case 'smoat': return ['堀の水_' + t3]; case 'sbridge': return ['浮き橋_' + t3]; case 'spool': return ['地下文庫_' + t3];
      case 'scase': return [f.sh_page ? '文庫の金庫_開' : '文庫の金庫']; case 'stree': return ['上層の石畳', 'O:上層の木'];
      case 'zstone': return ['礎の石床']; case 'zrock': return ['礎の岩']; case 'zdeep': return ['礎の淵_' + t3];
      case 'zlow': return ['礎の低い回廊_' + t3]; case 'zhigh': return ['礎の高い回廊_' + t3];
      case 'zpillar': return ['礎の石柱']; case 'zconsole': return [f.is_open ? '起動盤_動' : '起動盤']; case 'zdrain': return [f.is_linked ? '排水扉_光' : '排水扉'];
      case 'zcase': return [f.is_page ? '最古の計測小屋_空' : '最古の計測小屋'];
      case 'zgauge': { const G = (TG.GAUGES || []).find(gg => gg.at === x + ',' + y) || { tide: 1 }; return ['水位計_' + TIDE3[G.tide] + (f[G.id] ? '_連動' : '')]; }
      case 'wpath': return ['外輪壁の道']; case 'wstair': return ['外輪壁の石段']; case 'wrock': return ['外輪壁の岩']; case 'wcliff': return ['外輪壁の岩肌'];
      case 'wsea': return ['外海_' + t3]; case 'wgate': return [f.ending === 'B' || f.ending === 'C' ? '外輪の大水門_開' : '外輪の大水門']; case 'wheart': return [f.shinzoBoss ? '塩熱の心臓_静' : '塩熱の心臓'];
      case 'prop': { const b = map.base[y][x], n = propName(map, x, y); return [...artLate(map, b, x, y, tide), 'O:' + (n === '苗の鉢' && f.ch3seed === true ? '苗の鉢_芽' : n)]; }
    }
    return null;
  }
  // 4章 織区画：マスの種類＋水位＋まわり → 絵の名前（第6便 tiles_ori_*・objects_ori）。池は西が紅、東が藍
  function artO(map, kind, x, y, tide) {
    const t3 = TIDE3[tide], tl = (xx, yy) => TG.field.tileAt(map, xx, yy), red = x < 20;
    switch (kind) {
      case 'opath': return [(x * 7 + y * 3) % 9 === 0 ? '織の石畳_糸' : '織の石畳'];
      case 'ostair': return ['織の石段'];
      case 'hstair': return ['碑の石段']; // 5章 碑区画へ下りる石段（織区画の南東）
      case 'odye': return ['染料の池_' + (red ? '紅' : '藍') + '_' + t3];
      case 'ored': return ['紅の幕_' + t3];
      case 'oblue': return ['藍の幕_' + t3];
      case 'orock': return ['織の岩壁'];
      case 'oroof': return [tl(x, y + 1) === 'odoor' ? '染め屋の戸口_上' : '染め屋の屋根'];
      case 'owall': return ['染め屋の壁'];
      case 'odoor': return ['染め屋の戸口_下'];
      case 'ogate': return [D.S && D.S.flags.or_code ? '文書蔵の扉_開' : '文書蔵の扉_閉'];
      case 'opillar': return ['色見本の柱_' + t3];
      case 'ovat': return [red ? '染め甕_紅' : '染め甕_藍'];
      case 'oloom': return [tl(x - 1, y) !== 'oloom' ? '大機_左' : tl(x + 1, y) !== 'oloom' ? '大機_右' : '大機_中'];
      case 'prop': return [...artO(map, map.base[y][x], x, y, tide), 'O:' + (propName(map, x, y) === '立て看板' ? '織の立て看板' : propName(map, x, y))];
    }
    return null;
  }
  // 家の中：第4便 tiles_interior の名前。床と壁は家ごと（木・詰所の石・錺の鉄）
  function artIn(map, kind, x, y) {
    const iron = map.style === 'iron', stone = map.id === 'guard' || map.style === 'stone';
    const fl = iron ? '錆びた鉄の床' : stone ? '石の床' : '床板';
    switch (kind) {
      case 'floor': return [fl];
      case 'iwall': return [iron ? '錆びた鉄の壁' : stone ? '石の壁' : '内壁'];
      case 'exit': return ['出口の敷物'];
      case 'counter': return [fl, D.art && D.art['店の台_左'] ? '店の台_' + (TG.field.tileAt(map, x - 1, y) === 'counter' ? '右' : '左') : 'counter'];
      case 'barrel': return [fl, D.art && D.art['樽'] ? 'O:樽' : 'barrel'];
      case 'gearshelf': return ['歯車の棚']; case 'kfurn': return ['工房の炉']; case 'anvil': return ['金床']; case 'shaft': return ['動力の軸'];
      case 'bench2': return ['裁きの台']; case 'witness': return ['証言台']; case 'lectern': return ['書見台_中']; // 碑区画
      case 'dyevat': return ['藍の甕']; case 'kama': return ['大釜']; case 'weave': return ['機織り機']; case 'bolts': return ['反物の棚']; // 織区画
      case 'vat': return ['仕込み樽']; case 'sacks': return ['米俵の山']; case 'jar': return ['種籾の甕']; case 'coal': return ['塩熱炭の箱']; // 穀倉
    }
    const N = { desk: '机', shelf: '棚', hearth: '囲炉裏', stairs: '階段', futon: '布団', table: '卓', bench: '長椅子', hull: '作りかけの舟', behind: '台の奥', window: '窓', hatch: '床下の口', chest: '記録庫の箱' };
    return N[kind] ? [N[kind]] : null;
  }
  // マスの種類＋水位 → 描く絵（重ねる順に並べる）
  function layers(kind, tide, map, x, y) {
    if (map.indoor) { const a = artIn(map, kind, x, y); if (a) return a; }
    if (map.area === 'kazari') { const a = artK(map, kind, x, y, tide); if (a) return a; }
    if (map.area === 'kokuso') { const a = artG(map, kind, x, y, tide); if (a) return a; }
    if (map.area === 'ori') { const a = artO(map, kind, x, y, tide); if (a) return a; }
    if (map.area === 'hi') { const a = artH(map, kind, x, y, tide); if (a) return a; }
    if (map.area === 'ro') { const a = artR(map, kind, x, y, tide); if (a) return a; }
    if (map.area === 'shio' || map.area === 'ishi' || map.area === 'gaiwa') { const a = artLate(map, kind, x, y, tide); if (a) return a; }
    if (D.v2 && !map.indoor) { const a = art2(map, kind, x, y, tide); if (a) return a; }
    switch (kind) {
      case 'stone': return ['stone'];
      case 'board': return ['board'];
      case 'dirt': case 'ridge': return ['dirt'];
      case 'reeds': return ['reeds'];
      case 'canal': return ['canal' + tide];
      case 'mboard': return tide === 2 ? ['canal2'] : ['board'];
      case 'pier': return tide === 1 ? ['canal1', 'board'] : tide === 0 ? ['canal0', 'pierTilt'] : ['canal2', 'pierShut'];
      case 'salt': return tide === 2 ? ['canal2'] : ['salt' + tide];
      case 'drain': return tide === 0 ? ['drain0'] : tide === 1 ? ['salt1'] : ['canal2'];
      case 'bridge': return ['canal' + tide, 'bridge'];
      case 'barrel': return D.indoor ? ['floor', D.v2 ? 'O:樽' : 'barrel'] : ['barrel'];
      case 'counter': return D.indoor ? ['floor', 'counter'] : ['counter'];
      default: return [kind];
    }
  }
  function drawLayer(g, name, x, y) {
    if (name === 'pierTilt') { g.save(); g.globalAlpha = 0.85; g.translate(x + 16, y + 16); g.rotate(-0.12); g.drawImage(D.tiles.board, -16, -12); g.restore(); return; }
    if (name === 'pierShut') { g.fillStyle = '#5a4634'; g.fillRect(x, y + 12, T, 4); return; }
    if (name.startsWith('tint:')) { g.fillStyle = name === 'tint:2' ? 'rgba(31,79,122,0.75)' : 'rgba(47,111,120,0.6)'; g.fillRect(x, y + (name === 'tint:2' ? 0 : 14), T, name === 'tint:2' ? T : 18); return; } // 動力室の扉が水に沈む
    if (name.startsWith('wheel:') && !D.flush) { D.later.push([name, x, y]); return; } // 3×3 の大水車は、まわりのマスを描いた後に重ねる
    if (name.startsWith('wheel:')) { // 大水車（3×3）。満潮は速く、平潮はゆっくり回る。干潮は止まる
      const td = +name.slice(6), f = td === 0 ? 1 : ((performance.now() / (td === 2 ? 120 : 420)) | 0) % 2 + 1;
      if (D.big && D.big['回転_' + f]) { g.drawImage(D.big['回転_' + f], x, y); return; }
      const cx0 = x + 48, cy0 = y + 48, a0 = td === 0 ? 0 : performance.now() / (td === 2 ? 180 : 700);
      g.strokeStyle = '#6a4a2a'; g.lineWidth = 6; g.beginPath(); g.arc(cx0, cy0, 40, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 4; for (let i = 0; i < 8; i++) { const a = a0 + i * Math.PI / 4; g.beginPath(); g.moveTo(cx0, cy0); g.lineTo(cx0 + Math.cos(a) * 44, cy0 + Math.sin(a) * 44); g.stroke(); g.fillStyle = '#8a6a3a'; g.fillRect(cx0 + Math.cos(a) * 42 - 5, cy0 + Math.sin(a) * 42 - 5, 10, 10); }
      g.fillStyle = '#4a4e54'; g.beginPath(); g.arc(cx0, cy0, 9, 0, Math.PI * 2); g.fill();
      if (td === 2) { g.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 6; i++) g.fillRect(x + Math.random() * 96, y + 70 + Math.random() * 20, 4, 2); }
      return;
    }
    if (name.startsWith('O:')) name = name.slice(2);
    const t = (D.art && D.art[name]) || D.tiles[name]; if (t) g.drawImage(t, x, y); else D.missing.add(name); // 絵の名前の書き間違いを見つける
  }
  const isWaterish = (k, tide) => k === 'canal' || k === 'bridge' || (k === 'pier' && tide !== 1) || (tide === 2 && (k === 'mboard' || k === 'salt' || k === 'drain' || k === 'klow')) || (tide > 0 && (k === 'kchan' || k === 'kdeep' || k === 'kbox'));

  // 【仮】歩く絵が無い町の人（フミ・宿の主人など）。2頭身の丸い形で色だけ変える。絵は第3便で頼む
  function drawStandIn(g, L, dir, px, py) {
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(px + 16, py + 45, 9, 3, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2a2020'; g.fillRect(px + 10, py + 30, 12, 15);
    g.fillStyle = L.body; g.fillRect(px + 9, py + 28, 14, 14);
    if (L.apron) { g.fillStyle = L.apron; g.fillRect(px + 12, py + 31, 8, 11); }
    g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(px + 16, py + 20, 10, 0, Math.PI * 2); g.fill();
    g.fillStyle = L.hair; g.beginPath(); g.arc(px + 16, py + 17, 10, Math.PI, 0); g.fill();
    if (dir === 'up') { g.beginPath(); g.arc(px + 16, py + 20, 10, 0, Math.PI); g.fill(); return; }
    g.fillStyle = '#1c1c1c';
    const ox = dir === 'left' ? -3 : dir === 'right' ? 3 : 0;
    if (dir !== 'right') g.fillRect(px + 11 + ox, py + 20, 2, 3);
    if (dir !== 'left') g.fillRect(px + 19 + ox, py + 20, 2, 3);
    g.fillStyle = '#d06050'; g.fillRect(px + 15 + ox, py + 26, 3, 1);
  }
  // 小舟を (x,y) のマスに描く（2マス分。side＝もう1マスの向き）
  function drawBoat(g, map, x, y, tide, cx, cy, side) {
    side = side || TG.field.boatPartner(map, Math.round(x), Math.round(y));
    const f = tide === 0 ? 1 : ((performance.now() / 460) | 0) % 2 + 1, ox = side < 0 ? -T : 0;
    const px = Math.round(x * T - cx) + ox, py = Math.round(y * T - cy) + (tide === 0 ? 3 : tide === 2 ? -2 : 0);
    if (D.art && D.art['小舟_1']) g.drawImage(D.art['小舟_' + f], px, py);
    else { g.fillStyle = '#7a5434'; g.fillRect(px + 4, py + 10, 56, 16); }
  }
  // 人物のコマの足元（新しい方向：頭身を上げた 48×64 などのコマも受ける。目録の walk_* に foot:[x,y] を書く）
  const footOf = (sheet) => { const sh = sheet && window.TM && TM.SHEETS[sheet]; return (sh && sh.foot) || (sh && sh.cw ? [sh.cw / 2, sh.ch - 2] : [16, 46]); };
  D.footOf = footOf;
  D.render = function (g, S, V) {
    const map = TG.MAPS[S.map]; D.S = S;
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#0d1b24'; g.fillRect(0, 0, VW, VH);
    D.indoor = !!map.indoor;
    const cx = Math.round(V.cam.x), cy = Math.round(V.cam.y);
    const x0 = Math.max(0, Math.floor(cx / T)), y0 = Math.max(0, Math.floor(cy / T));
    const x1 = Math.min(map.w - 1, Math.floor((cx + VW) / T)), y1 = Math.min(map.h - 1, Math.floor((cy + VH) / T));
    const tide = V.tideShown; D.later = [];
    for (let y = Math.max(0, y0 - 2); y <= y1; y++) for (let x = Math.max(0, x0 - 2); x <= x1; x++) {
      const k = map.tiles[y][x], px = x * T - cx, py = y * T - cy;
      if (TG.fieldart && TG.fieldart.tile(g, map, k, x, y, px, py)) { if (TG.fieldart.keepO(map, k)) for (const L of layers(k, tide, map, x, y)) if (typeof L === 'string' && L.startsWith('O:')) drawLayer(g, L, px, py); } // 描きこんだ地図（view\fieldart.js）は下絵を写し、上乗せの部品だけ描く
      else for (const L of layers(k, tide, map, x, y)) drawLayer(g, L, px, py);
      // 水と陸の境：陸の下に護岸の影を入れて、段差を見せる（第2便では上の縁は絵にあるので、左右だけ）
      if (isWaterish(k, tide) || k === 'boat') {
        const land = (xx, yy) => { const n = TG.field.tileAt(map, xx, yy); return n && !isWaterish(n, tide); };
        const deep = tide === 0 ? 0.7 : 0.5; // 干潮は底が見えるので、護岸の壁を濃く
        if (!D.v2 && land(x, y - 1)) { g.fillStyle = `rgba(20,30,35,${deep})`; g.fillRect(px, py, T, tide === 0 ? 8 : 5); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(px, py + (tide === 0 ? 8 : 5), T, 1); }
        if (land(x - 1, y)) { g.fillStyle = `rgba(20,30,35,${deep * 0.8})`; g.fillRect(px, py, 4, T); }
        if (land(x + 1, y)) { g.fillStyle = `rgba(20,30,35,${deep * 0.8})`; g.fillRect(px + T - 4, py, 4, T); }
      }
    }
    D.flush = true; for (const [n, lx, ly] of D.later) drawLayer(g, n, lx, ly); D.flush = false; D.later = [];
    if (TG.dress) TG.dress.draw('under', g, map, S, V, cx, cy); // 町の見た目の飾り（view\dress.js）
    if (TG.atmos) TG.atmos.ground(g, map, S, V, cx, cy, tide); // 影・曲がる水際・道の縁の草花（view\atmos.js）
    if (TG.fieldart) TG.fieldart.under(g, map, S, V, cx, cy, tide); // 水際の泡・睡蓮（view\fieldart.js）
    // 乗り場の杭
    if (!map.indoor) for (const k of map.landings || []) {
      const [lx, ly] = k.split(',').map(Number), px = lx * T - cx, py = ly * T - cy;
      g.fillStyle = '#3b2a1c'; g.fillRect(px + 24, py + 10, 5, 22); g.fillStyle = '#8a6a48'; g.fillRect(px + 24, py + 10, 5, 3);
      g.fillStyle = '#d8c8a0'; g.fillRect(px + 23, py + 18, 7, 2); // 縄
    }
    // 流れ着いた物（上下にゆれる）
    for (const f of map.floats || []) if (!f.if || f.if(S)) drawLayer(g, 'O:' + f.prop, f.x * T - cx, f.y * T - cy + Math.sin(performance.now() / 400) * 2 - 4);
    // 泊めてある小舟（2マス。干潮は底に着いて止まる、それ以外は櫂が動く）
    const riding = TG.field.riding(S);
    if (S.boat && S.boat.map === S.map && !riding) drawBoat(g, map, S.boat.x, S.boat.y, tide, cx, cy);
    if (map.lurk && map.lurk.if(S)) { // 水の下にひそむ物の影と泡（見た目だけ）
      const lx = map.lurk.x * T - cx + 16, ly = map.lurk.y * T - cy + 16, tt = performance.now() / 1000;
      g.fillStyle = 'rgba(20,30,20,0.45)'; g.beginPath(); g.ellipse(lx + Math.sin(tt) * 6, ly, 34, 12, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 3; i++) { const k = (tt * 0.8 + i / 3) % 1; g.fillRect(lx - 10 + i * 10, ly - k * 14, 2, 2); }
    }
    if ((D.v2 || map.area === 'kazari') && map.deco) for (const [x, y, n] of map.deco) drawLayer(g, 'O:' + n, x * T - cx, y * T - cy);
    // 人物（足元の y の順に）
    const ents = S.people.filter(p => !p.hidden).map(p => { const d = map.people.find(q => q.id === p.id); return { sheet: d.sheet, look: d.look, prop: d.prop, mini: d.mini, ghost: d.ghost, x: p.x, y: p.y, dir: p.dir, frame: 1, lv: 1 }; });
    ents.push({ sheet: 'walk_toono', x: V.pl.x, y: V.pl.y, dir: S.player.dir, frame: V.pl.frame, lv: S.player.lv });
    ents.sort((a, b) => a.y - b.y);
    const ROW = { down: 0, left: 1, right: 2, up: 3 };
    for (const e of ents) {
      const fr = D.walk[e.sheet];
      if (e.prop) { drawLayer(g, 'O:' + e.prop, Math.round(e.x * T - cx), Math.round(e.y * T - cy)); continue; } // 封鎖の荷など
      if (e.mini === 'cloth') { // 【仮】染め布の影（紅と藍の布が人の形にふくらんで漂う）。絵は第6便 enemy_cloth（戦闘用）
        const bx = Math.round(e.x * T - cx), by = Math.round(e.y * T - cy), tt = performance.now() / 300;
        for (let i = 0; i < 2; i++) { const ox = bx + 8 + i * 10, sw = Math.sin(tt + i) * 3; g.fillStyle = i ? '#2a4aa8' : '#d23a4a'; g.beginPath(); g.moveTo(ox, by - 6); g.quadraticCurveTo(ox + 10 + sw, by + 10, ox + 4 + sw, by + 30); g.lineTo(ox - 4 + sw, by + 30); g.quadraticCurveTo(ox - 6, by + 10, ox, by - 6); g.fill(); }
        g.fillStyle = '#fff'; g.fillRect(bx + 11, by + 4, 3, 3); g.fillRect(bx + 19, by + 4, 3, 3); g.fillStyle = '#1a1a1a'; g.fillRect(bx + 12, by + 5, 1, 1); g.fillRect(bx + 20, by + 5, 1, 1);
        continue;
      }
      if (e.mini === 'snake') { // 【仮】配管蛇（配管に巻きつく機械の蛇）。絵は第9便 enemy_haikan（戦闘用）
        const bx = Math.round(e.x * T - cx), by = Math.round(e.y * T - cy), tt = performance.now() / 250;
        for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#8a6a40' : '#c08a50'; g.beginPath(); g.arc(bx + 16 + Math.sin(tt + i) * 7, by + 28 - i * 5, 5, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = '#ffd070'; g.fillRect(bx + 14 + Math.sin(tt + 6) * 7, by - 4, 3, 3);
        continue;
      }
      if (e.mini === 'choritsu') { // 【仮】古の調律機（苔むした石の巨人。胸に七つの錠の輪）。絵は boss_choritsu（戦闘用）
        const bx = Math.round(e.x * T - cx), by = Math.round(e.y * T - cy), k = Math.sin(performance.now() / 700);
        g.fillStyle = '#5a625a'; g.fillRect(bx - 4, by - 26, 40, 58); g.fillStyle = '#3a6a4a'; g.fillRect(bx - 4, by - 26, 40, 6);
        g.strokeStyle = `rgba(140,224,255,${0.5 + 0.3 * k})`; g.lineWidth = 2; g.beginPath(); g.arc(bx + 16, by + 2, 10, 0, Math.PI * 2); g.stroke();
        continue;
      }
      if (e.mini === 'heart') { // 【仮】塩熱の心臓（大水門の内側で脈打つ赤い結晶）。絵は boss_shinzo（戦闘用）
        const bx = Math.round(e.x * T - cx), by = Math.round(e.y * T - cy), k = 1 + Math.sin(performance.now() / 260) * 0.12;
        g.save(); g.translate(bx + 16, by + 4); g.scale(k, k); g.fillStyle = '#c83a30'; g.beginPath(); g.moveTo(0, -26); g.lineTo(18, 0); g.lineTo(0, 26); g.lineTo(-18, 0); g.fill(); g.fillStyle = '#ff9070'; g.fillRect(-4, -12, 8, 16); g.restore();
        continue;
      }
      if (e.mini === 'boiler') { // 【仮】カマド（釜の上に焚き口が赤く光る）。絵は第9便 boss_kamado（戦闘用）
        const bx = Math.round(e.x * T - cx), by = Math.round(e.y * T - cy), k = 0.6 + Math.sin(performance.now() / 200) * 0.4;
        g.fillStyle = '#4a4440'; g.fillRect(bx - 16, by - 20, 64, 52); g.fillStyle = '#6a625a'; g.fillRect(bx - 16, by - 20, 64, 6);
        g.fillStyle = `rgba(255,${120 + 60 * k | 0},40,1)`; g.fillRect(bx + 4, by + 2, 24, 16); g.fillStyle = '#2a2420'; g.fillRect(bx + 26, by - 34, 8, 16);
        continue;
      }
      if (e.mini === 'slab' || e.mini === 'slab3') { // 【仮】迷い石板・碑守（判決を刻んだ石板が立つ）。絵は第8便 enemy_slab・boss_himori（戦闘用）
        const bx = Math.round(e.x * T - cx), by = Math.round(e.y * T - cy), n = e.mini === 'slab3' ? 3 : 1, tt = performance.now() / 600;
        for (let i = 0; i < n; i++) { const ox = bx + (n === 3 ? -10 + i * 13 : 6), oy = by - 14 + (i === 1 ? -8 : 0) + Math.sin(tt + i) * 1.5; g.fillStyle = '#8a867a'; g.fillRect(ox, oy, 18, 40); g.fillStyle = '#b8b4a6'; g.fillRect(ox, oy, 18, 3); g.fillStyle = '#c83a30'; for (let k = 0; k < 4; k++) g.fillRect(ox + 4, oy + 8 + k * 7, 10, 2); }
        continue;
      }
      if (e.mini === 'rats') { // 【仮】からくり鼠の群れ（小さな真鍮の鼠が3匹）。絵は第4便 enemy_rats（戦闘用）
        const bx = Math.round(e.x * T - cx), by = Math.round(e.y * T - cy), tt = performance.now() / 120;
        for (let i = 0; i < 3; i++) { const rx = bx + 6 + i * 9 + Math.sin(tt + i * 2) * 1.5, ry = by + 14 + (i % 2) * 8; g.fillStyle = '#b08a3a'; g.beginPath(); g.ellipse(rx, ry, 6, 4, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#6a5222'; g.fillRect(rx - 4, ry + 3, 3, 3); g.fillRect(rx + 2, ry + 3, 3, 3); g.fillStyle = '#e8c040'; g.fillRect(rx - 6, ry - 5, 3, 3); g.fillStyle = '#1a1a1a'; g.fillRect(rx - 5, ry - 1, 1, 1); }
        continue;
      }
      const ft = footOf(e.sheet); // 足元の点（目録の foot。無ければ 32×48 の (16,46)）。頭身を上げた大きいコマでも、足元はマスの下辺の中央にそろう
      let px = Math.round(e.x * T - cx) + 16 - ft[0], py = Math.round(e.y * T - cy) + 32 - ft[1];
      if (e.lv === 2) { // 舟の上：舟を描き、シキを後ろの席に、トオノを前に（腰から下は舟に隠れる）
        const bx = Math.round(e.x), by = Math.round(e.y), side = TG.field.boatPartner(map, bx, by);
        const sx = px + side * T;
        const under = [bx, bx + side].some(qx => TG.field.tileAt(map, qx, by) === 'bridge'); // 橋の下では身をかがめる（描かない）
        g.save(); g.beginPath(); g.rect(Math.min(px, sx) - 8, py - 16, 2 * T + 16, under ? 0 : ft[1] + 6); g.clip(); // 腰から下は舟に隠れる（足元から 6px 下まで見せる）
        const fs = footOf('walk_shiki');
        if (S.members.includes('shiki') && D.walk.walk_shiki) g.drawImage(D.walk.walk_shiki[ROW[e.dir] * 3 + 1], sx + ft[0] - fs[0], py + ft[1] - fs[1] - 12);
        if (fr) g.drawImage(fr[ROW[e.dir] * 3 + 1], px, py - 12);
        g.restore();
        drawBoat(g, map, e.x, e.y, 2, cx, cy, side);
        for (const [qx, qy] of [[bx, by], [bx + side, by]]) if (TG.field.tileAt(map, qx, qy) === 'bridge') drawLayer(g, D.v2 ? '橋抜き_' + quad(map, qx, qy, 'bridge') : 'bridge', qx * T - cx, qy * T - cy);
        continue;
      }
      if (e.lv === 0) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(px + ft[0], py + ft[1], 9, 3, 0, 0, Math.PI * 2); g.fill(); }
      if (e.ghost) { g.save(); g.globalAlpha = 0.5 + 0.15 * Math.sin(performance.now() / 400); g.filter = 'saturate(0.2) brightness(1.4) hue-rotate(180deg)'; } // 残像（隠しボス）：青白く透ける
      if (fr) g.drawImage(fr[ROW[e.dir] * 3 + e.frame], px, py);
      else if (e.look) drawStandIn(g, e.look, e.dir, px, py);
      else { g.fillStyle = '#e0a030'; g.fillRect(px + 8, py + 14, 16, 32); }
      if (e.ghost) g.restore();
      if (e.ghost) { const gl = g.createRadialGradient(px + 16, py + 30, 0, px + 16, py + 30, 30); gl.addColorStop(0, 'rgba(180,220,255,0.35)'); gl.addColorStop(1, 'rgba(180,220,255,0)'); g.fillStyle = gl; g.fillRect(px - 14, py, 60, 60); }
      // 運河の底にいる時、太鼓橋の下をくぐる
      if (e.lv === 0) {
        const tx = Math.round(e.x), ty = Math.round(e.y);
        for (const [bx, by] of [[tx, ty], [tx, ty - 1]]) if (TG.field.tileAt(map, bx, by) === 'bridge') drawLayer(g, D.v2 ? '橋抜き_' + quad(map, bx, by, 'bridge') : 'bridge', bx * T - cx, by * T - cy);
      }
    }
    if (TG.dress) TG.dress.draw('over', g, map, S, V, cx, cy); // 屋根の上に張り出す飾り（近づくと薄く）
    if (TG.fieldart) TG.fieldart.over(g, map, S, V, cx, cy); // 樹冠（主人公のまわりは透かす）
    if (TG.atmos) TG.atmos.sky(g, map, S, V, cx, cy, tide); // 樹冠・区画の霧・舞う粒・暗さと灯り（view\atmos.js）
    TG.rippleArt.draw(g,map,S,tide,cx,cy);
    // 水位を変えた時の波の演出（見た目だけ）
    if (map.id==='ashihara') {
      TG.lanternArt.water(g,S,V,cx,cy);
      TG.lanternArt.lights(g,S,V,cx,cy);
    }
    if (V.wave > 0) {
      const a = V.wave; g.fillStyle = `rgba(${V.waveUp ? '120,200,255' : '255,240,200'},${0.35 * a})`; g.fillRect(0, 0, VW, VH);
      g.strokeStyle = `rgba(255,255,255,${0.7 * a})`; g.lineWidth = 2;
      const r = (1 - a) * 420; g.beginPath(); g.ellipse(V.pl.x * T - cx + 16, V.pl.y * T - cy + 24, r, r * 0.45, 0, 0, Math.PI * 2); g.stroke();
    }
  };
})();
