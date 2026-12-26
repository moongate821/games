// 町の見た目の飾り（Codex の見直し案 art_requests\work\field_review\review.md、作者「見直し案進めて！」2026-12-22）。
// 通れる所・扉・出来事の座標は変えない。マスの絵の上に、コードで影・管・灯り・湯気・屋根の飾りを重ねるだけ。
// under＝人物より下（地面・壁に付いた物）、over＝人物より上（屋根の上に張り出す物。主人公が近づくと薄くする）。
(function () {
  const TG = window.TG = window.TG || {};
  const T = 32;
  const now = () => performance.now();
  const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const near = (V, x0, x1, y0, y1) => V.pl.x >= x0 && V.pl.x <= x1 && V.pl.y >= y0 && V.pl.y <= y1;

  // 提灯（赤い紙・ゆらぐ灯り）
  function lantern(g, x, y, col) {
    const f = 0.85 + Math.sin(now() / 260 + x) * 0.08;
    const gr = g.createRadialGradient(x, y + 6, 1, x, y + 6, 22);
    gr.addColorStop(0, `rgba(255,190,90,${0.45 * f})`); gr.addColorStop(1, 'rgba(255,160,60,0)');
    g.fillStyle = gr; g.fillRect(x - 22, y - 16, 44, 44);
    rect(g, '#2a1a10', x - 1, y - 6, 2, 5);
    rect(g, '#3a2216', x - 4, y - 2, 8, 2); rect(g, '#3a2216', x - 4, y + 12, 8, 2);
    rect(g, col || '#d0402c', x - 6, y, 12, 12); rect(g, col ? col : '#e86a44', x - 5, y + 1, 10, 10);
    rect(g, `rgba(255,230,150,${0.55 * f})`, x - 3, y + 3, 6, 6);
    rect(g, 'rgba(60,20,10,0.5)', x - 6, y + 4, 12, 1); rect(g, 'rgba(60,20,10,0.5)', x - 6, y + 8, 12, 1);
  }
  // 湯気（ふわっと上る白い玉）
  function steam(g, x, y, seed) {
    const t = now() / 1000;
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.35 + i / 4 + seed) % 1, r = 3 + k * 6;
      g.fillStyle = `rgba(255,255,255,${0.55 * (1 - k)})`;
      g.beginPath(); g.arc(x + Math.sin((k + seed) * 6) * 5, y - k * 34, r, 0, Math.PI * 2); g.fill();
    }
  }
  // 銅の管（横）。真鍮の留め具つき
  function pipeH(g, x0, x1, y, th) {
    th = th || 6;
    rect(g, 'rgba(0,0,0,0.28)', x0, y + th, x1 - x0, 3);
    rect(g, '#6a3a1e', x0, y, x1 - x0, th); rect(g, '#b8693a', x0, y + 1, x1 - x0, th - 3); rect(g, '#eaa266', x0, y + 1, x1 - x0, 1);
    for (let x = x0 + 10; x < x1 - 4; x += 32) { rect(g, '#7a5a1a', x, y - 1, 4, th + 2); rect(g, '#e0c050', x + 1, y - 1, 1, th + 2); }
  }
  function pipeV(g, x, y0, y1, th) {
    th = th || 6;
    rect(g, '#6a3a1e', x, y0, th, y1 - y0); rect(g, '#b8693a', x + 1, y0, th - 3, y1 - y0); rect(g, '#eaa266', x + 1, y0, 1, y1 - y0);
    for (let y = y0 + 8; y < y1 - 4; y += 28) { rect(g, '#7a5a1a', x - 1, y, th + 2, 4); rect(g, '#e0c050', x - 1, y + 1, th + 2, 1); }
  }

  const DR = { under: {}, over: {} };

  // ---------- 葦原：かもめ亭（6〜11, 8〜9・戸口 8,9）・長屋・舟小屋・詰所 ----------
  DR.under.ashihara = (g, map, S, tide, cx, cy) => {
    const X = (x) => x * T - cx, Y = (y) => y * T - cy;
    // 宿：軒下の奥行きの影、暖簾の両脇の提灯
    rect(g, 'rgba(20,10,5,0.28)', X(6), Y(10), 6 * T, 5); rect(g, 'rgba(20,10,5,0.14)', X(6), Y(10) + 5, 6 * T, 4);
    lantern(g, X(7) + 22, Y(9) + 4); lantern(g, X(9) + 10, Y(9) + 4);
    // 宿の看板（かもめの形の板）
    rect(g, '#5a3a22', X(10) + 6, Y(9) + 4, 20, 12); rect(g, '#f0e6d0', X(10) + 8, Y(9) + 6, 16, 8);
    g.strokeStyle = '#2a4a6a'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(10) + 10, Y(9) + 11); g.quadraticCurveTo(X(10) + 13, Y(9) + 7, X(10) + 16, Y(9) + 10); g.quadraticCurveTo(X(10) + 19, Y(9) + 7, X(10) + 22, Y(9) + 11); g.stroke();
    // 長屋：家ごとに物干し（竿と洗濯物）を軒下に。行き先の無い戸は格子窓・雨戸（view\draw.js）
    for (let y = 0; y <= 12; y += 3) for (let x = 1; x < 14; x += 5) {
      if (TG.field.tileAt(map, x, y) !== 'wall' || TG.field.tileAt(map, x + 1, y) !== 'wall' || ((x / 5 | 0) + (y / 3 | 0)) % 2 || (y === 9 && x >= 5)) continue; // 宿の壁には掛けない
      const px = X(x), py = Y(y) + 2;
      rect(g, '#4a3220', px + 2, py, 2, 12); rect(g, '#4a3220', px + 2 * T - 4, py, 2, 12); rect(g, '#8a6a44', px + 2, py + 1, 2 * T - 4, 2);
      const cols = ['#e8e0d0', '#5a7aa8', '#c8504a', '#e8d070'];
      for (let i = 0; i < 4; i++) { const sway = Math.sin(now() / 600 + i + x) * 1; rect(g, cols[(i + y) % 4], px + 8 + i * 13 + sway, py + 3, 9, 9 + (i % 2) * 3); rect(g, 'rgba(0,0,0,0.15)', px + 8 + i * 13 + sway, py + 10 + (i % 2) * 3, 9, 2); }
    }
    // 舟小屋：壁に干した網と浮き
    if (map.tiles[14] && map.tiles[14][4] === 'wall') {
      const px = X(4), py = Y(14);
      g.strokeStyle = 'rgba(70,60,40,0.85)'; g.lineWidth = 1;
      for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(px + 2 + i * 9, py + 4); g.lineTo(px + 2 + i * 9 - 4, py + 28); g.stroke(); }
      for (let j = 0; j <= 4; j++) { g.beginPath(); g.moveTo(px, py + 6 + j * 5.5); g.lineTo(px + 2 * T - 4, py + 6 + j * 5.5); g.stroke(); }
      rect(g, '#d8483a', px + 10, py + 26, 6, 4); rect(g, '#d8483a', px + 40, py + 26, 6, 4);
    }
    // 詰所：扉 (32〜33,6) の上だけ一段高い瓦の門
    if (map.tiles[6] && map.tiles[6][32] === 'gdoor') {
      const x0 = X(31) + 4, x1 = X(35) - 4, y0 = Y(5) - 2;
      rect(g, 'rgba(0,0,0,0.3)', x0 + 4, y0 + 20, x1 - x0 - 8, 4);
      g.fillStyle = '#3a3e48'; g.beginPath(); g.moveTo(x0 - 6, y0 + 20); g.lineTo(x0 + 10, y0); g.lineTo(x1 - 10, y0); g.lineTo(x1 + 6, y0 + 20); g.closePath(); g.fill();
      g.fillStyle = '#5a606c'; for (let x = x0 + 2; x < x1 - 2; x += 6) g.fillRect(Math.round(x), y0 + 4, 2, 15);
      rect(g, '#22252c', x0 + 6, y0 - 3, x1 - x0 - 12, 4); rect(g, '#22252c', x0 + 4, y0 - 7, 6, 8); rect(g, '#22252c', x1 - 10, y0 - 7, 6, 8);
      rect(g, '#e8e6df', X(32) + 18, Y(5) + 22, 28, 9); rect(g, '#2f3a5a', X(32) + 20, Y(5) + 24, 24, 5); // 測水寮の札
    }
  };
  // 葦原：満潮で沈む板（mboard）と、いつも歩ける板・石の境だけに印（沈む側＝濡れ跡と白い塩の筋、残る側＝鉄の留め金）。平潮と干潮だけ
  DR.under.ashihara2 = (g, map, S, tide, cx, cy) => {
    if (tide === 2) return;
    const x0 = Math.max(0, Math.floor(cx / T)), y0 = Math.max(0, Math.floor(cy / T)), x1 = Math.min(map.w - 1, x0 + 21), y1 = Math.min(map.h - 1, y0 + 12);
    const solid = (k) => k === 'board' || k === 'stone' || k === 'pier' || k === 'dirt';
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (map.tiles[y][x] !== 'mboard') continue;
      const px = x * T - cx, py = y * T - cy;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = TG.field.tileAt(map, x + dx, y + dy); if (!solid(n)) continue;
        const ex = dx === 1 ? px + T - 4 : dx === -1 ? px : px, ey = dy === 1 ? py + T - 4 : dy === -1 ? py : py;
        const w = dx ? 4 : T, h = dy ? 4 : T;
        rect(g, 'rgba(40,60,70,0.35)', ex, ey, w, h);                                     // 濡れ跡
        rect(g, 'rgba(250,250,240,0.85)', dx === 1 ? ex + 1 : dx === -1 ? ex + 2 : ex + 2, dy === 1 ? ey + 1 : dy === -1 ? ey + 2 : ey + 2, dx ? 1 : T - 4, dy ? 1 : T - 4); // 白い塩の筋
        if (n === 'board') { const qx = px + dx * T, qy = py + dy * T; for (const k of [8, 22]) { const cx2 = dx ? (dx === 1 ? qx + 2 : qx + T - 6) : qx + k, cy2 = dy ? (dy === 1 ? qy + 2 : qy + T - 6) : qy + k; rect(g, '#3a3e44', cx2, cy2, 4, 4); rect(g, '#9aa0a8', cx2, cy2, 2, 2); } } // 鉄の留め金
      }
    }
  };
  DR.over.ashihara = (g, map, S, tide, cx, cy, V) => {
    const X = (x) => x * T - cx, Y = (y) => y * T - cy;
    // 宿の棟：赤瓦をもう一段（北の通り y=7 にかかるので、そこに人がいる時は薄く）
    g.save(); g.globalAlpha = near(V, 5, 12.5, 6, 8.4) ? 0.4 : 1;
    const x0 = X(6) - 6, x1 = X(12) + 6, y0 = Y(8) - 12;
    g.fillStyle = '#7a2a1c'; g.beginPath(); g.moveTo(x0, y0 + 14); g.lineTo(x0 + 14, y0); g.lineTo(x1 - 14, y0); g.lineTo(x1, y0 + 14); g.closePath(); g.fill();
    g.fillStyle = '#c4543a'; for (let x = x0 + 8; x < x1 - 8; x += 7) g.fillRect(Math.round(x), y0 + 3, 4, 10);
    g.fillStyle = '#e88a5c'; for (let x = x0 + 8; x < x1 - 8; x += 7) g.fillRect(Math.round(x), y0 + 3, 4, 1);
    rect(g, '#3a1a12', x0 + 10, y0 - 4, x1 - x0 - 20, 5); rect(g, '#3a1a12', x0 + 6, y0 - 8, 8, 9); rect(g, '#3a1a12', x1 - 14, y0 - 8, 8, 9);
    g.restore();
    steam(g, X(7) + 20, y0 - 6, 0.1); steam(g, X(10) + 8, y0 - 6, 0.6);
  };

  // ---------- 錺：大水車 (30〜32, 11〜13) へ導水管・架台・落水、工房の煙突と炉、動力室 ----------
  DR.under.kazari = (g, map, S, tide, cx, cy) => {
    const X = (x) => x * T - cx, Y = (y) => y * T - cy, t = now();
    if (map.tiles[11] && map.tiles[11][30] === 'wheel') {
      // 橋の東詰 (22,10) から水車の受け樋へ、低い台に載せた銅管
      for (let x = 23; x <= 29; x += 2) { rect(g, '#3a3e44', X(x) + 12, Y(11) + 8, 6, 10); rect(g, '#5a6068', X(x) + 12, Y(11) + 8, 6, 2); }
      pipeV(g, X(22) + 8, Y(10) + 10, Y(11) + 10);
      pipeH(g, X(22) + 8, X(30) + 4, Y(11) + 4);
      // 架台（両側の柱と梁）
      rect(g, 'rgba(0,0,0,0.3)', X(30) - 4, Y(14) - 2, 3 * T + 8, 4);
      for (const px of [X(30) - 6, X(33) - 2]) { rect(g, '#4a3424', px, Y(11) - 10, 8, 3 * T + 8); rect(g, '#7a5a3a', px + 1, Y(11) - 10, 2, 3 * T + 8); rect(g, '#d8b048', px - 1, Y(12) + 12, 10, 6); rect(g, '#7a5a1a', px + 2, Y(12) + 14, 4, 2); }
      rect(g, '#4a3424', X(30) - 8, Y(11) - 12, 3 * T + 16, 6); rect(g, '#7a5a3a', X(30) - 8, Y(11) - 12, 3 * T + 16, 2);
      // 受け樋と落水（干潮＝濡れ跡だけ、平潮＝細い落水、満潮＝白い飛沫）
      rect(g, '#5a3a22', X(30) - 2, Y(11) - 2, 44, 7); rect(g, '#8a5a32', X(30) - 2, Y(11) - 2, 44, 2);
      const fx = X(31) + 8, top = Y(11) + 5;
      if (tide === 0) { rect(g, 'rgba(40,70,80,0.5)', fx - 2, top, 5, 4); if ((t / 900 | 0) % 3 === 0) rect(g, 'rgba(150,210,220,0.8)', fx, top + 4 + (t / 60) % 12, 1, 2); }
      else {
        const w = tide === 2 ? 6 : 2;
        rect(g, 'rgba(120,200,220,0.75)', fx - w / 2, top, w, 14); rect(g, 'rgba(230,250,255,0.8)', fx - w / 2 + 1, top + ((t / 50) % 10), 1, 4);
        if (tide === 2) { g.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 5; i++) { const a = (t / 140 + i * 1.3) % 6.28; g.fillRect(Math.round(fx + Math.cos(a) * 9), Math.round(top + 12 + Math.sin(a) * 3 - (i % 2) * 2), 2, 2); } }
      }
      // 水車の下から機械室の軸受け (31,17) へ下りる管
      pipeV(g, X(31) + 13, Y(14), Y(16) + 6);
      // 鼠のいる通り (27〜29,16) の両端に灯り
      lantern(g, X(26) + 20, Y(16) + 6, '#c8902c'); lantern(g, X(30) + 12, Y(16) + 6, '#c8902c');
    }
    // 工房：(4,4) の側は橙の炉の明かり、(11,4) は青いガラスの小庇、間を縦樋で区切る
    if (map.tiles[4] && map.tiles[4][4] === 'kdoor') {
      const f = 0.6 + Math.sin(t / 180) * 0.15 + Math.sin(t / 77) * 0.08;
      rect(g, '#2a1a10', X(5) + 6, Y(4) + 10, 20, 14); rect(g, `rgba(255,140,40,${f})`, X(5) + 8, Y(4) + 12, 16, 10); rect(g, `rgba(255,220,120,${f * 0.8})`, X(5) + 12, Y(4) + 16, 8, 4);
      const gr = g.createRadialGradient(X(5) + 16, Y(5) + 4, 2, X(5) + 16, Y(5) + 4, 26); gr.addColorStop(0, `rgba(255,140,40,${0.3 * f})`); gr.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = gr; g.fillRect(X(5) - 12, Y(5) - 22, 56, 50);
      g.fillStyle = 'rgba(80,150,220,0.75)'; g.beginPath(); g.moveTo(X(10) + 4, Y(4) - 2); g.lineTo(X(12) - 4, Y(4) - 2); g.lineTo(X(12), Y(4) + 6); g.lineTo(X(10), Y(4) + 6); g.closePath(); g.fill();
      rect(g, '#2a3440', X(10), Y(4) + 6, 2 * T, 2); for (let x = X(10) + 10; x < X(12); x += 11) rect(g, '#2a3440', x, Y(4) - 2, 1, 8);
      rect(g, 'rgba(255,255,255,0.4)', X(10) + 8, Y(4), 12, 1);
      pipeV(g, X(8) + 13, Y(3) + 6, Y(5) + 4, 5); rect(g, '#5a5e66', X(8) + 10, Y(5) + 2, 11, 4);
    }
    // 動力室：屋根の管を扉 (31,4) へ曲げる。壁に、満潮の水が来る高さの濡れ跡
    if (map.tiles[4] && map.tiles[4][31] === 'pdoor') {
      rect(g, 'rgba(20,50,60,0.35)', X(26), Y(4) + 18, 12 * T, 3); rect(g, 'rgba(120,200,210,0.25)', X(26), Y(4) + 17, 12 * T, 1);
      pipeH(g, X(27) + 4, X(30) + 20, Y(3) + 22, 5); pipeV(g, X(30) + 20, Y(3) + 22, Y(4) + 14, 5);
    }
  };
  DR.over.kazari = (g, map, S, tide, cx, cy, V) => {
    const X = (x) => x * T - cx, Y = (y) => y * T - cy;
    if (!(map.tiles[4] && map.tiles[4][4] === 'kdoor')) return;
    // 工房 (4,4) の高い煙突（北の通り y=2 にかかるので、そこに人がいる時は薄く）と煙
    g.save(); g.globalAlpha = near(V, 2, 4.5, 1, 3.4) ? 0.4 : 1;
    const px = X(3) + 6, top = Y(2) - 6;
    rect(g, '#5a2e22', px, top, 18, Y(3) + 14 - top); rect(g, '#8a4a34', px + 2, top, 4, Y(3) + 14 - top);
    for (let y = top + 6; y < Y(3) + 12; y += 7) rect(g, 'rgba(0,0,0,0.25)', px, y, 18, 1);
    rect(g, '#2a1a14', px - 2, top - 4, 22, 5);
    g.restore();
    steam(g, px + 9, top - 6, 0.3);
  };

  // ---------- 穀倉：発酵蔵 (8,2) の白い妻壁と杉玉、運び屋の詰所 (24,2) の低い庇と荷縄、大サイロの門の両脇の塔 ----------
  DR.under.kokuso = (g, map, S, tide, cx, cy) => {
    const X = (x) => x * T - cx, Y = (y) => y * T - cy;
    if (map.tiles[2] && map.tiles[2][8] === 'gdoor') {
      // 白漆喰の高い妻壁（岩壁の側に立ち上がる）
      const x0 = X(6) + 8, x1 = X(11) - 8, base = Y(1) + 20, apex = Y(0) + 4, mid = (x0 + x1) / 2;
      g.fillStyle = '#efe8d8'; g.beginPath(); g.moveTo(x0, base); g.lineTo(mid, apex); g.lineTo(x1, base); g.closePath(); g.fill();
      g.strokeStyle = '#4a3220'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0 - 4, base + 2); g.lineTo(mid, apex - 3); g.lineTo(x1 + 4, base + 2); g.stroke();
      rect(g, '#4a3220', mid - 1, apex + 6, 3, base - apex - 6); rect(g, '#4a3220', x0 + 10, base - 10, x1 - x0 - 20, 3);
      rect(g, '#2a2016', mid - 6, apex + 14, 12, 8); rect(g, '#8a6a3a', mid - 5, apex + 15, 10, 1); // 小さな換気の窓
      // 杉玉（戸口の右の軒下）
      rect(g, '#3a2a1a', X(9) + 10, Y(2), 2, 6);
      g.fillStyle = '#4a6a2a'; g.beginPath(); g.arc(X(9) + 11, Y(2) + 12, 7, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#6a8a3a'; for (const [dx, dy] of [[-3, -3], [2, -4], [-4, 2], [3, 1], [0, 4]]) g.fillRect(X(9) + 11 + dx, Y(2) + 12 + dy, 2, 2);
    }
    if (map.tiles[2] && map.tiles[2][24] === 'gdoor') {
      // 低い庇（垂木の端つき）
      rect(g, 'rgba(0,0,0,0.3)', X(22) - 4, Y(2) + 8, 6 * T + 8, 4);
      rect(g, '#4a3420', X(22) - 6, Y(2) - 2, 6 * T + 12, 9); rect(g, '#7a5a38', X(22) - 6, Y(2) - 2, 6 * T + 12, 2);
      for (let x = X(22) - 2; x < X(28) + 4; x += 8) rect(g, '#2a1e12', x, Y(2) + 5, 3, 3);
      // 荷縄の束
      for (const px of [X(22) + 16, X(27) + 16]) { g.strokeStyle = '#c8a870'; g.lineWidth = 2; for (let r = 3; r <= 9; r += 3) { g.beginPath(); g.arc(px, Y(2) + 20, r, 0, Math.PI * 2); g.stroke(); } rect(g, '#8a6a40', px - 1, Y(2) + 9, 2, 3); }
    }
    // 大サイロの門のまわり：あふれた胞子（倒す前だけ）
    if (map.tiles[17] && map.tiles[17][24] === 'ggate' && !(S.flags && S.flags.muroBoss)) {
      g.fillStyle = 'rgba(245,240,228,0.9)'; const tt = now() / 900;
      for (const [x, y, r] of [[23.6, 16.9, 5], [24.3, 16.8, 4], [25.0, 16.95, 6], [25.7, 16.85, 4], [24.9, 16.7, 3]]) { g.beginPath(); g.arc(x * T - cx + 16, y * T - cy + Math.sin(tt + x) * 1, r, 0, Math.PI * 2); g.fill(); }
    }
  };
  DR.over.kokuso = (g, map, S, tide, cx, cy, V) => {
    if (!(map.tiles[17] && map.tiles[17][21] === 'gbig')) return;
    const X = (x) => x * T - cx, Y = (y) => y * T - cy;
    // 門の左右の丸い塔（南の土手 y=16 にかかるので、そこに人がいる時は薄く）
    for (const [tx, x0, x1] of [[21, 20.5, 22.6], [28, 27.4, 29.5]]) {
      g.save(); g.globalAlpha = near(V, x0, x1, 15.5, 17.2) ? 0.4 : 1;
      const px = X(tx) + 2, top = Y(17) - 10;
      rect(g, '#7a6248', px, top, 28, Y(20) - top); rect(g, '#a8896a', px + 4, top, 5, Y(20) - top); rect(g, 'rgba(0,0,0,0.25)', px + 22, top, 6, Y(20) - top);
      for (const yy of [top + 24, top + 60]) { rect(g, '#5a3a24', px, yy, 28, 4); rect(g, '#c8a060', px + 2, yy + 1, 24, 1); } // 帯（遠くから門の位置が分かるように）
      g.fillStyle = '#e8e2d2'; for (const [dx, dy] of [[6, 18], [16, 34], [10, 52], [20, 70]]) g.fillRect(px + dx, top + dy, 5, 4);
      g.fillStyle = '#5a4a32'; g.beginPath(); g.moveTo(px - 4, top + 2); g.lineTo(px + 14, top - 14); g.lineTo(px + 32, top + 2); g.closePath(); g.fill();
      rect(g, '#7a6a4a', px - 4, top, 36, 3);
      g.restore();
    }
  };

  // 織区画：Codex の手直し例（view\ori_dress.js。建物ごとの正面・池の沈んだ布）
  DR.under.ori = (g, map, S, tide, cx, cy, V) => { if (typeof window.oriSample === 'function') window.oriSample(g, map, S, V, cx, cy); };

  TG.dress = {
    draw(phase, g, map, S, V, cx, cy) {
      if (map.indoor) return;
      for (const key of [map.area, map.area + '2']) { const f = DR[phase][key]; if (f) f(g, map, S, V.tideShown, cx, cy, V); }
    },
  };
})();
