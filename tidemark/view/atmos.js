// 空気と光の層（新しい方向・2026-12-22 Claude）。元：引継書冒頭「参考画像5枚の方向へ」の目標
//   洞窟＝暗がりと灯りの暖色／森＝重なる樹冠と道を縁取る草花／湿地＝曲がる水際と薄い霧／夜の町＝家ごとの灯り／各地＝区画ごとの色と空気。
// 通れる所・扉・出来事は変えない（見た目だけ）。本番の草木の絵が届くまでは、コードで描く【仮】。
// 呼ぶ所：view\draw.js の D.render から ground（人物の下）と sky（人物の上・最後）。小地図は main.js が TG.atmos.minimap を呼ぶ。
// 時間帯：S.time（'day'｜'dusk'｜'night'）。潮位（プレイヤーが動かす）とは別。地下の区画は時間に関係なく暗い。
(function () {
  const TG = window.TG = window.TG || {};
  const A = TG.atmos = {};
  const T = 32;
  const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + (s || 0) * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const F = () => TG.field;
  const walk = (map, x, y, tide) => { const l = F().levels(map, x, y, tide); return l.includes(1); };

  // ---- 区画ごとの空気（色・暗さ・霧・舞う粒・草木）----
  // dark：画面を覆う暗さ（0〜1）。fog：霧の色と濃さ。motes：舞う粒。plants：道の縁の草花の色
  const AREA = {
    ashihara: { dark: { day: 0, dusk: 0.38, night: 0.62 }, tint: { day: 'rgba(255,236,200,0.05)', dusk: 'rgba(60,30,80,1)', night: 'rgba(8,14,40,1)' },
      fog: ['rgba(220,235,240,', 0.10], motes: null,
      plants: { grass: ['#5f8f3e', '#7cad4c', '#4a7432'], flowers: ['#f2a7c3', '#fff4d6', '#f6d24a'], ground: ['dirt', 'ridge', 'stone'], trees: true } },
    kazari: { dark: 0.52, tint: 'rgba(6,28,40,1)', fog: ['rgba(90,220,210,', 0.08], motes: { col: 'rgba(120,255,230,', n: 26, glow: true },
      plants: { grass: ['#2f7a6a', '#3f9a84', '#22584e'], flowers: ['#7af0e0', '#bff8ff'], ground: ['kstone', 'kentry', 'kgear', 'klow', 'ksteps', 'kbridge'] } },
    kokuso: { dark: 0.46, tint: 'rgba(30,24,8,1)', fog: ['rgba(230,210,110,', 0.16], motes: { col: 'rgba(250,250,230,', n: 22, glow: false },
      plants: { grass: ['#b8963c', '#d8b858', '#8a7030'], flowers: ['#f0ece0', '#e8d090'], ground: ['gpath', 'gtop', 'gfield'], trees: 'dead' } },
    ori: { dark: 0.42, tint: 'rgba(30,8,32,1)', fog: ['rgba(230,120,150,', 0.08], fog2: ['rgba(110,140,240,', 0.08], motes: { col: 'rgba(255,200,210,', n: 14, glow: false },
      plants: { grass: ['#6a5a7a', '#8a6a8a', '#4a3e58'], flowers: ['#d23a4a', '#2a4aa8', '#e8c040'], ground: ['opath'] } },
    hi: { dark: 0.4, tint: 'rgba(8,24,30,1)', fog: ['rgba(170,230,220,', 0.10], motes: { col: 'rgba(240,250,230,', n: 18, glow: true },
      plants: { grass: ['#5a7a68', '#6a8a74', '#3e5a4a'], flowers: ['#e8e0c8', '#a8e8d8'], ground: ['hfloor', 'hgallery'] } },
    shio: { dark: { day: 0, dusk: 0.25, night: 0.5 }, tint: 'rgba(10,20,40,1)', fog: ['rgba(255,255,255,', 0.03], motes: { col: 'rgba(255,255,255,', n: 8, glow: false },
      plants: { grass: ['#5a9a5a', '#7aba6a', '#3a7a4a'], flowers: ['#e86a8a', '#f0d060', '#8ab0f0'], ground: ['sstone', 'sisle'] } },
    ishi: { dark: 0.62, tint: 'rgba(2,8,10,1)', fog: ['rgba(140,224,255,', 0.06], motes: { col: 'rgba(140,224,255,', n: 16, glow: true },
      plants: { grass: ['#2a4a30', '#3a5a3a', '#1a3020'], flowers: ['#8ae0ff'], ground: ['zstone'] } },
    gaiwa: { dark: 0.45, tint: 'rgba(30,8,10,1)', fog: ['rgba(255,120,90,', 0.08], motes: { col: 'rgba(255,160,120,', n: 18, glow: true },
      plants: { grass: ['#5a4a3a', '#6a5a44'], flowers: ['#ff8060'], ground: ['wpath'] } },
    ro: { dark: 0.48, tint: 'rgba(34,12,4,1)', fog: ['rgba(240,235,230,', 0.14], motes: { col: 'rgba(255,170,90,', n: 22, glow: true },
      plants: { grass: ['#5a4a3a', '#6a5a44', '#3e3428'], flowers: ['#e86a30', '#ffd070'], ground: ['rfloor'] } },
  };
  const conf = (map) => AREA[map.area] || null;
  const darkOf = (map, S) => { const c = conf(map); if (map.indoor) return 0.22; if (!c) return 0; return typeof c.dark === 'number' ? c.dark : c.dark[S.time || 'day']; };
  const tintOf = (map, S) => { const c = conf(map); if (map.indoor) return 'rgba(24,16,8,1)'; if (!c) return 'rgba(0,0,0,1)'; return typeof c.tint === 'string' ? c.tint : c.tint[S.time || 'day']; };
  A.dark = darkOf;

  // ---- 灯り（マスの座標・半径・色）。灯りは区画ごとの暗さを切り抜き、暖色を足す ----
  const WARM = '255,190,110', CYAN = '120,240,230', RED = '255,120,130';
  const LIGHTS = {
    ashihara: [[7.7, 9.1, 3, WARM], [9.3, 9.1, 3, WARM], [32.5, 5.6, 3, WARM], [10.6, 0.6, 2.5, WARM], [14.5, 7.2, 2, WARM], [27.5, 12.2, 2, WARM], [11.5, 20.2, 2, WARM], [3.5, 14.6, 2.5, WARM], [25.5, 8.4, 2.5, WARM],
      [5.5, 11.3, 2.6, WARM], [11.5, 14.3, 2.6, WARM], [14.5, 9.3, 2.6, WARM], [0.5, 12.3, 2.6, WARM]], // 潮待ちの庭の灯籠（data\ashihara_garden.js）
    kazari: [[26.6, 16.2, 3.2, WARM], [30.4, 16.2, 3.2, WARM], [5.5, 4.4, 3.5, '255,140,60'], [10.5, 4.2, 3, CYAN], [31.5, 12, 4.5, CYAN], [35.5, 22, 3, WARM]],
    kokuso: [[8.5, 2.6, 3, WARM], [24.5, 2.6, 3, WARM], [9.5, 2.2, 2, '255,230,150'], [24.5, 17.4, 3.5, '240,240,210'], [28.5, 8.6, 2.5, WARM], [1.5, 2.6, 3, WARM], [38.5, 22.4, 2.5, WARM]],
    ori: [[7.5, 2.6, 3, WARM], [21.5, 2.6, 3, WARM], [34.5, 2.6, 3, '200,220,255'], [20.5, 8.4, 3, '255,230,160'], [3.5, 6.5, 2.5, RED], [35.5, 6.5, 2.5, CYAN], [24.5, 12.4, 2.5, CYAN], [20.5, 21.4, 4, WARM], [1.5, 1.6, 2.5, WARM]],
  };
  LIGHTS.hi = [[6.5, 2.6, 3, WARM], [20.5, 2.6, 3.5, '200,240,230'], [33.5, 2.6, 3, WARM], [12.5, 4.4, 2.5, CYAN], [1.5, 1.6, 2.5, WARM], [6.5, 10.4, 2.5, CYAN], [33.5, 11.4, 2.5, CYAN], [25.5, 14.4, 2.5, CYAN], [22.5, 19.4, 3, '255,240,190'], [8.5, 19.4, 2.5, CYAN]];
  LIGHTS.shio = [[10.5, 2.6, 2.5, WARM], [27.5, 10.6, 3, WARM], [2.5, 1.6, 2.5, WARM], [37.5, 1.6, 2.5, WARM]];
  LIGHTS.ishi = [[2.5, 1.6, 2.5, '140,224,255'], [5.5, 2.6, 3, '140,224,255'], [10.5, 2.6, 2, '140,224,255'], [20.5, 2.6, 2, '140,224,255'], [30.5, 2.6, 2, '140,224,255'], [35.5, 6.4, 2, '140,224,255'], [35.5, 14.4, 2, '140,224,255'], [30.5, 22, 2, '140,224,255'], [18.5, 22, 2, '140,224,255'], [4.5, 17.4, 3, WARM], [8.5, 14.6, 3, '140,224,255'], [32.5, 14.6, 2, WARM]];
  LIGHTS.gaiwa = [[16.5, 4.6, 6, '255,90,60'], [6.5, 14.4, 2.5, WARM], [24.5, 14.4, 2.5, WARM]];
  LIGHTS.ro = [[8.5, 2.6, 3, WARM], [30.5, 2.6, 3, WARM], [1.5, 1.6, 2.5, WARM], [5.5, 10.6, 3, '200,220,255'], [24.5, 10.4, 2.5, '255,120,60'], [20.5, 13.4, 2.5, '255,140,60'], [20.5, 21.4, 5, '255,120,40'], [13.5, 20.4, 2.5, '255,110,60'], [17.5, 10.4, 2.5, '255,110,60']];
  const EMIT = { hearth: [3, '255,150,70'], kfurn: [3.5, '255,140,60'], coal: [2.5, '255,110,60'], kama: [3, '255,140,60'], counter: [2, WARM], stairs: [1.5, WARM], window: [2, '200,220,255'] };
  function lightsOf(map, S, tide) {
    const L = [];
    for (const l of LIGHTS[map.id] || []) L.push(l);
    if (TG.fieldart) for (const l of TG.fieldart.lights(map)) L.push(l); // 描きこみの街灯（view\fieldart.js）
    if (map.id === 'ori' && tide !== 1) L.splice(L.findIndex(l => l[0] === 20.5 && l[1] === 8.4), 1); // 色見本の柱は平潮で光る
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
      const k = map.tiles[y][x], e = EMIT[k];
      if (e) L.push([x + 0.5, y + 0.5, e[0], e[1]]);
      if (!map.indoor && (k === 'door' || k === 'odoor') && (S.time === 'night' || S.time === 'dusk' || darkOf(map, S) > 0.3)) L.push([x + 0.5, y + 0.6, 1.6, WARM]); // 家々の窓明かり
    }
    return L;
  }
  A.lightsOf = lightsOf;

  // ---- 霧の模様（一度だけ作る）----
  let fogTex = null;
  function fogTexture() {
    if (fogTex) return fogTex;
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    for (let i = 0; i < 46; i++) {
      const x = hash(i, 1, 7) * 256, y = hash(i, 2, 7) * 256, r = 30 + hash(i, 3, 7) * 60;
      for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { // 継ぎ目なしに敷き詰められるよう、はみ出しを反対側にも
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
    fogTex = c; return c;
  }
  const tinted = {};
  function fogOf(col) { // 霧の模様を区画の色に染めた物（色ごとに一度だけ）
    if (tinted[col]) return tinted[col];
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.drawImage(fogTexture(), 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col + '1)'; g.fillRect(0, 0, 256, 256);
    return (tinted[col] = c);
  }
  let darkCv = null;

  // ---- 人物の下：影・曲がる水際・草花 ----
  const SOLID = new Set(['wall', 'roof', 'guard', 'stonewall', 'kwall', 'kroof', 'krock', 'pwall', 'grock', 'gsilo', 'gwall', 'groof', 'gbig', 'orock', 'owall', 'oroof', 'iwall', 'kglass', 'kpipe']);
  const WATERY = (k, tide) => k === 'canal' || k === 'odye' || k === 'gbasin' || (k === 'kchan' && tide > 0) || (k === 'kdeep' && tide > 0) || (tide === 2 && (k === 'mboard' || k === 'salt'));
  A.ground = function (g, map, S, V, cx, cy, tide) {
    if (map.indoor) return;
    const c = conf(map); const x0 = Math.max(0, Math.floor(cx / T) - 1), y0 = Math.max(0, Math.floor(cy / T) - 1), x1 = Math.min(map.w - 1, Math.floor((cx + 640) / T) + 1), y1 = Math.min(map.h - 1, Math.floor((cy + 360) / T) + 1);
    const tl = (x, y) => F().tileAt(map, x, y), t = performance.now() / 1000;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const k = tl(x, y), px = x * T - cx, py = y * T - cy;
      // 影：高い物（壁・屋根・岩・サイロ）の南の地面に、柔らかい影
      if (!SOLID.has(k) && SOLID.has(tl(x, y - 1))) { const gr = g.createLinearGradient(0, py, 0, py + 14); gr.addColorStop(0, 'rgba(10,12,20,0.38)'); gr.addColorStop(1, 'rgba(10,12,20,0)'); g.fillStyle = gr; g.fillRect(px, py, T, 14); }
      if (!SOLID.has(k) && SOLID.has(tl(x - 1, y))) { g.fillStyle = 'rgba(10,12,20,0.16)'; g.fillRect(px, py, 5, T); }
      // 曲がる水際：水のマスの縁を波打たせ、岸の角を丸める（水と陸の境に変化を）
      if (WATERY(k, tide)) {
        const land = (xx, yy) => { const n = tl(xx, yy); return n && !WATERY(n, tide) && !SOLID.has(n); };
        const N = land(x, y - 1), S2 = land(x, y + 1), W = land(x - 1, y), E = land(x + 1, y);
        g.strokeStyle = k === 'odye' ? 'rgba(255,240,230,0.18)' : tide === 0 ? 'rgba(90,70,40,0.55)' : 'rgba(255,255,255,0.5)'; g.lineWidth = 1.5; // 染め池は広いので縁を控えめに
        const wob = (i) => Math.sin(i * 0.7 + x * 1.3 + y * 0.9 + t * 1.6) * 1.6;
        g.beginPath();
        if (N) { for (let i = 0; i <= T; i += 4) { const yy = py + 3 + wob(i); i ? g.lineTo(px + i, yy) : g.moveTo(px + i, yy); } }
        if (S2) { for (let i = 0; i <= T; i += 4) { const yy = py + T - 3 + wob(i); i ? g.lineTo(px + i, yy) : g.moveTo(px + i, yy); } }
        if (W) { for (let i = 0; i <= T; i += 4) { const xx = px + 3 + wob(i); i ? g.lineTo(xx, py + i) : g.moveTo(xx, py + i); } }
        if (E) { for (let i = 0; i <= T; i += 4) { const xx = px + T - 3 + wob(i); i ? g.lineTo(xx, py + i) : g.moveTo(xx, py + i); } }
        g.stroke();
        // 岸の角（2方向が陸）は丸く陸が張り出す
        const bank = tide === 0 ? 'rgba(70,58,40,0.85)' : 'rgba(60,72,60,0.55)';
        for (const [a, b, ox, oy, s0] of [[N, W, 0, 0, 0], [N, E, T, 0, 0.5], [S2, E, T, T, 1], [S2, W, 0, T, 1.5]]) if (a && b) { g.fillStyle = bank; g.beginPath(); g.moveTo(px + ox, py + oy); g.arc(px + ox, py + oy, 9, Math.PI * s0, Math.PI * (s0 + 0.5)); g.fill(); }
        // 水草・浅瀬の光（湿地の手ざわり）
        if (c && k !== 'odye' && (N || S2 || W || E) && hash(x, y, 3) < 0.35 && tide > 0) { g.fillStyle = 'rgba(80,140,70,0.75)'; const hx = px + 6 + hash(x, y, 4) * 18, hy = py + 8 + hash(x, y, 5) * 14; g.fillRect(hx, hy, 2, 6); g.fillRect(hx + 3, hy + 2, 2, 5); g.fillRect(hx - 3, hy + 3, 2, 4); }
        continue;
      }
      // 草花：道の縁（壁・岩の際や水際）に群れ、道の真ん中は空ける
      if (!c || !c.plants || !c.plants.ground.includes(k) || !walk(map, x, y, tide)) continue;
      const edgeN = SOLID.has(tl(x, y - 1)) || WATERY(tl(x, y - 1), tide), edgeS = SOLID.has(tl(x, y + 1)) || WATERY(tl(x, y + 1), tide), edgeW = SOLID.has(tl(x - 1, y)) || WATERY(tl(x - 1, y), tide), edgeE = SOLID.has(tl(x + 1, y)) || WATERY(tl(x + 1, y), tide);
      const edges = [edgeN && [0, 0, T, 7], edgeS && [0, T - 7, T, 7], edgeW && [0, 0, 7, T], edgeE && [T - 7, 0, 7, T]].filter(Boolean);
      if (!edges.length && hash(x, y, 9) > 0.12) continue; // 開けた所はまばらに
      const P = c.plants, n = edges.length ? 3 + Math.floor(hash(x, y, 1) * 4) : 1;
      for (let i = 0; i < n; i++) {
        const e = edges.length ? edges[i % edges.length] : [6, 6, 20, 20];
        const gx = px + e[0] + hash(x * 7 + i, y, 11) * e[2], gy = py + e[1] + hash(x, y * 7 + i, 12) * e[3];
        const sway = Math.sin(t * 2 + x + i) * 0.8;
        g.fillStyle = P.grass[(i + x) % P.grass.length];
        g.fillRect(gx, gy - 4, 1, 5); g.fillRect(gx + 2 + sway, gy - 6, 1, 7); g.fillRect(gx + 4, gy - 3, 1, 4); // 草の房
        if (hash(x, y, 20 + i) < 0.3) { g.fillStyle = P.flowers[(x + y + i) % P.flowers.length]; g.fillRect(gx + 1 + sway, gy - 8, 2, 2); }
      }
    }
  };

  // ---- 木（区画を囲む岩・石垣の上に、重なる樹冠。主人公が近づくと薄く）----
  function treesOf(map) {
    if (map._trees) return map._trees;
    const c = conf(map), out = [];
    if (c && c.plants && c.plants.trees && !map.indoor) {
      for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
        const k = map.tiles[y][x];
        if ((k === 'stonewall' || k === 'grock') && hash(x, y, 31) < (k === 'stonewall' ? 0.55 : 0.22)) out.push([x + 0.2 + hash(x, y, 32) * 0.6, y + 0.3 + hash(x, y, 33) * 0.5, 0.8 + hash(x, y, 34) * 0.7, c.plants.trees]);
      }
    }
    map._trees = out; return out;
  }
  function drawTree(g, px, py, s, kind, alpha, t) {
    g.save(); g.globalAlpha = alpha;
    g.fillStyle = 'rgba(10,20,10,0.3)'; g.beginPath(); g.ellipse(px + 6, py + 6, 20 * s, 8 * s, 0, 0, Math.PI * 2); g.fill(); // 木陰
    if (kind === 'dead') { // 穀倉：枯れ木（白い珊瑚がからむ）
      g.strokeStyle = '#4a3a28'; g.lineWidth = 4 * s; g.beginPath(); g.moveTo(px, py); g.lineTo(px, py - 34 * s); g.moveTo(px, py - 20 * s); g.lineTo(px - 12 * s, py - 32 * s); g.moveTo(px, py - 26 * s); g.lineTo(px + 14 * s, py - 40 * s); g.stroke();
      g.fillStyle = '#e8e0d0'; g.fillRect(px - 12 * s, py - 34 * s, 4, 3); g.fillRect(px + 12 * s, py - 42 * s, 4, 3);
      g.restore(); return;
    }
    const sw = Math.sin(t * 0.8 + px * 0.05) * 1.5;
    g.fillStyle = '#4a3020'; g.fillRect(px - 3 * s, py - 18 * s, 6 * s, 18 * s);
    const blobs = [[0, -34, 20], [-14, -26, 14], [14, -26, 14], [-6, -44, 13], [8, -42, 12]];
    for (const [i, cols] of [[0, '#2f5a2a'], [1, '#467a36'], [2, '#6a9e48']]) for (const [bx, by, r] of blobs) { g.fillStyle = cols; g.beginPath(); g.arc(px + bx * s + sw - i * 1.5, py + by * s - i * 2, r * s - i * 3, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(255,255,220,0.25)'; g.beginPath(); g.arc(px - 6 * s + sw, py - 46 * s, 5 * s, 0, Math.PI * 2); g.fill(); // 木もれ日のつや
    g.restore();
  }

  // ---- 人物の上：樹冠・霧・舞う粒・暗さと灯り ----
  A.sky = function (g, map, S, V, cx, cy, tide) {
    const t = performance.now() / 1000, c = conf(map), ppx = V.pl.x * T - cx + 16, ppy = V.pl.y * T - cy;
    // 樹冠
    for (const [x, y, s, kind] of treesOf(map)) {
      const px = x * T - cx, py = y * T - cy; if (px < -80 || px > 720 || py < -40 || py > 440) continue;
      const near = Math.abs(px - ppx) < 40 && py - ppy > -10 && py - ppy < 70;
      drawTree(g, px, py, s, kind, near ? 0.45 : 1, t);
    }
    if (c && !map.indoor) {
      // 霧：区画の色。穀倉は干潮で低い所に濃く（腐れのガスと形で分ける＝ガスは黄色く低く漂う、霧は白っぽく広く）
      const layer = (col, a, sp, oy) => {
        const ox = -(((cx * 0.6 + t * sp) % 256) + 256) % 256, oyy = -(((cy * 0.6 + oy) % 256) + 256) % 256;
        g.save(); g.globalAlpha = a; g.translate(ox, oyy); g.fillStyle = g.createPattern(fogOf(col), 'repeat'); g.fillRect(-ox, -oyy, 640, 360); g.restore();
      };
      let fa = c.fog[1]; if (map.area === 'kokuso') fa = tide === 0 ? 0.26 : tide === 1 ? 0.14 : 0.08;
      layer(c.fog[0], fa, 9, 0);
      if (c.fog2) layer(c.fog2[0], c.fog2[1], -7, 90);
      // 舞う粒（錺＝光る藻、穀倉＝胞子、織＝糸くず）
      if (c.motes) for (let i = 0; i < c.motes.n; i++) {
        const k = (t * (0.03 + hash(i, 0, 41) * 0.04) + hash(i, 1, 41)) % 1, mx = (hash(i, 2, 41) * 700 + Math.sin(t * 0.7 + i) * 20 - cx * 0.3) % 680, my = 380 - k * 400;
        const xx = (mx + 680) % 680 - 20;
        if (c.motes.glow) { const gr = g.createRadialGradient(xx, my, 0, xx, my, 6); gr.addColorStop(0, c.motes.col + '0.9)'); gr.addColorStop(1, c.motes.col + '0)'); g.fillStyle = gr; g.fillRect(xx - 6, my - 6, 12, 12); }
        else { g.fillStyle = c.motes.col + '0.7)'; g.fillRect(xx, my, 2, 2); }
      }
    }
    // 暗さと灯り
    const d = darkOf(map, S); if (d <= 0) { if (c && c.tint && typeof c.tint !== 'string') { g.fillStyle = c.tint.day; g.fillRect(0, 0, 640, 360); } return; }
    darkCv = darkCv || document.createElement('canvas'); darkCv.width = 640; darkCv.height = 360; const dg = darkCv.getContext('2d');
    dg.globalCompositeOperation = 'source-over'; dg.clearRect(0, 0, 640, 360); dg.globalAlpha = d; dg.fillStyle = tintOf(map, S); dg.fillRect(0, 0, 640, 360); dg.globalAlpha = 1;
    dg.globalCompositeOperation = 'destination-out';
    const L = lightsOf(map, S, tide).concat([[V.pl.x + 0.5, V.pl.y + 0.3, map.indoor ? 3.5 : 3.2, '200,240,255']]); // トオノの響針盤の明かり
    const glow = [];
    for (const [lx, ly, r, col] of L) {
      const px = lx * T - cx, py = ly * T - cy, R = r * T * (1 + Math.sin(t * 3 + lx * 2) * 0.03);
      if (px < -R || px > 640 + R || py < -R || py > 360 + R) continue;
      const gr = dg.createRadialGradient(px, py, 0, px, py, R); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      dg.fillStyle = gr; dg.fillRect(px - R, py - R, R * 2, R * 2); glow.push([px, py, R, col]);
    }
    g.drawImage(darkCv, 0, 0);
    g.save(); g.globalCompositeOperation = 'lighter'; // 灯りの暖色を足す
    for (const [px, py, R, col] of glow) { const gr = g.createRadialGradient(px, py, 0, px, py, R * 0.7); gr.addColorStop(0, `rgba(${col},${0.22 * Math.min(1, d * 1.6)})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(px - R, py - R, R * 2, R * 2); }
    g.restore();
  };

  // ---- 右上の小地図（今の水位で歩ける所・水・壁・出入口・主人公）----
  const cache = {};
  A.minimap = function (g, S, V, x, y, w, h) {
    const map = TG.MAPS[S.map]; if (map.indoor) return false;
    const key = S.map + ':' + S.tide + ':' + (S.flags.or_code ? 1 : 0) + (S.flags.muroBoss ? 1 : 0);
    let cv = cache[key];
    if (!cv) {
      cv = cache[key] = document.createElement('canvas'); cv.width = map.w; cv.height = map.h; const cg = cv.getContext('2d');
      for (let yy = 0; yy < map.h; yy++) for (let xx = 0; xx < map.w; xx++) {
        const k = map.tiles[yy][xx], lv = F().levels(map, xx, yy, S.tide);
        cg.fillStyle = lv.includes(1) ? '#d8cfb4' : WATERY(k, S.tide) || lv.includes(2) || lv.includes(0) ? '#3f78b0' : SOLID.has(k) ? '#3a3a44' : '#6a6458';
        cg.fillRect(xx, yy, 1, 1);
      }
      for (const k of Object.keys(map.doors || {}).concat(Object.keys(map.exits || {}), Object.keys(map.portals || {}))) { const [dx, dy] = k.split(',').map(Number); cg.fillStyle = '#f0a040'; cg.fillRect(dx, dy, 1, 1); }
    }
    const s = Math.min(w / map.w, h / map.h), mw = map.w * s, mh = map.h * s, ox = x + (w - mw) / 2, oy = y + (h - mh) / 2;
    g.save(); g.fillStyle = 'rgba(10,20,28,0.8)'; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.strokeStyle = '#e8d9a8'; g.lineWidth = 1; g.strokeRect(x - 2.5, y - 2.5, w + 5, h + 5);
    g.imageSmoothingEnabled = false; g.globalAlpha = 0.95; g.drawImage(cv, ox, oy, mw, mh); g.globalAlpha = 1;
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.strokeRect(ox + V.cam.x / T * s, oy + V.cam.y / T * s, 640 / T * s, 360 / T * s); // 今見えている範囲
    const blink = (performance.now() / 300 | 0) % 2; g.fillStyle = blink ? '#ff5a4a' : '#fff'; g.fillRect(ox + V.pl.x * s - 1, oy + V.pl.y * s - 1, Math.max(3, s), Math.max(3, s));
    g.restore(); return true;
  };
})();
