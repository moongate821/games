// 屋外の地図の「描きこみ」（2026-12-22 Claude。作者「コーデックスが日曜日まで起動しないので出来るだけ進めて欲しい」）。
// やり方は Codex の錺区画「玻璃の水路」（art_requests\work\kazari\kazari.js）と同じ：新しい絵の部品は使わず、
// コードで1ドットずつ描いた地面・森・木・石畳・岸を、地図ごとに一度だけ下絵（地図と同じ大きさのキャンバス）に描いておき、毎回それを写す。
// 【決まり】通れるマス・扉・出来事・人の座標は変えない（マスの種類は書き換えない）。水のマス（水位で姿が変わる）は描きこまず、元の絵のまま。
//   木の幹と影は地面の下絵、樹冠は人物より上の下絵に描き、主人公のまわりだけ透かす（木の陰に入っても見失わない）。
// 呼ぶ所：view\draw.js のマスの描画（FA.tile）・人物の前（FA.under）・人物の後（FA.over）。灯りは view\atmos.js の lightsOf が FA.lights を足す。
// 地図ごとの描き方は下の THEMES（区画の持ち主の Codex が描き直したら、その地図の THEMES を外せば元に戻る）。
(function () {
  const TG = window.TG = window.TG || {};
  const T = 32;
  const THEMES = {};
  const FA = TG.fieldart = { THEMES, cache: {}, on: true };

  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const hash = (x, y, k) => { let h = (x * 374761393 + y * 668265263 + k * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function rng(seed) { let s = (Math.abs(seed | 0) % 2147483646) + 1; return () => ((s = s * 16807 % 2147483647) - 1) / 2147483646; }
  function pen(g) {
    const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
    const disc = (x, y, rx, ry, c) => {
      ry = Math.max(0, Math.round(ry)); g.fillStyle = c;
      for (let i = -ry; i <= ry; i++) { const d = ry ? Math.round(rx * Math.sqrt(Math.max(0, 1 - i * i / (ry * ry)))) : Math.round(rx); g.fillRect(Math.round(x - d), Math.round(y + i), 2 * d + 1, 1); }
    };
    return { g, box, disc };
  }

  // ---- 色（区画で入れ替える）----
  const PAL = {
    grass: { base: '#4c8a3c', dark: '#3d7531', deep: '#2f6029', light: '#64a648', tip: '#8fca5c', flowers: ['#f4aacb', '#ffffff', '#ffd95c', '#bfa6ff'] },
    lawn: { base: '#5b9b45', dark: '#4b8839', deep: '#3b7130', light: '#78b754', tip: '#a6dc70', flowers: ['#ffffff', '#ffd95c', '#ff9fb4'] },
    moss: { base: '#3e6b45', dark: '#2f563a', deep: '#22432d', light: '#56875a', tip: '#7fb57a', flowers: ['#9fe8d8', '#d8f0a0'] },
    floor: { base: '#1d3b24', dark: '#16301c', deep: '#10261a', light: '#2b5231', tip: '#3f6e3f', flowers: [] }, // 森の下の暗い地面
    cobble: { mortar: '#4b4a46', out: '#33322e', stones: ['#8e897d', '#9b9689', '#847e71', '#a39d8e'], light: '#c2bcaa', dark: '#6a6559' },
    slab: { mortar: '#3a3f44', out: '#262a2e', stones: ['#77808a', '#6d7680', '#818a93'], light: '#a8b2bb', dark: '#555d66' },
    gravel: { base: '#a39577', dark: '#85785e', light: '#c7bb9b', deep: '#6f644e' },
    soil: { base: '#6b4f33', dark: '#563e27', light: '#86653f', deep: '#45311f' },
    oak: { out: '#14281a', dark: '#24502a', mid: '#377735', light: '#59a043', hi: '#93cf62', bark: '#5b3b25', barkL: '#7f5737', barkO: '#24160d' },
    oak2: { out: '#13261d', dark: '#1f4a33', mid: '#2f6c43', light: '#4c9454', hi: '#86c672', bark: '#4f3522', barkL: '#735033', barkO: '#24160d' },
    autumn: { out: '#3a170d', dark: '#8a3216', mid: '#c45821', light: '#e8892d', hi: '#ffc45e', bark: '#4f3522', barkL: '#735033', barkO: '#24160d' },
    gold: { out: '#382a0c', dark: '#87661a', mid: '#bf9826', light: '#e3c23e', hi: '#fff07e', bark: '#4f3522', barkL: '#735033', barkO: '#24160d' },
    pine: { out: '#0d201a', dark: '#1b4434', mid: '#296348', light: '#43875b', hi: '#69b077', bark: '#4a3020', barkL: '#6a4630', barkO: '#20140c' },
  };
  FA.PAL = PAL;

  // ---- 地面の描き方（1マス 32×32）----
  function tuft(p, x, y, P, tall) {
    const h = tall ? 6 : 4;
    p.box(x, y - h + 2, 1, h - 1, P.deep); p.box(x + 1, y - h, 1, h + 1, P.dark); p.box(x + 2, y - h + 1, 1, h, P.light); p.box(x + 3, y - h + 3, 1, h - 2, P.dark);
    p.box(x + 1, y - h, 1, 1, P.tip); p.box(x + 2, y - h + 1, 1, 1, P.tip);
  }
  function grass(p, X, Y, r, P, o) {
    p.box(X, Y, T, T, P.base);
    for (let i = 0; i < 9; i++) p.box(X + r() * 30, Y + r() * 31, 2 + r() * 4, 1 + r() * 2, r() < 0.6 ? P.dark : P.deep);
    for (let i = 0; i < 5; i++) p.box(X + r() * 31, Y + r() * 31, 1 + r() * 2, 1, P.light);
    const n = (o && o.tufts != null) ? o.tufts : 5;
    for (let i = 0; i < n; i++) tuft(p, X + 2 + r() * 26, Y + 6 + r() * 25, P, r() < 0.3);
    const fl = (o && o.flowers != null) ? o.flowers : 0.25;
    if (P.flowers.length && r() < fl) { // 小さな花の群れ
      const fx = X + 4 + r() * 22, fy = Y + 6 + r() * 20, c = P.flowers[Math.floor(r() * P.flowers.length)];
      for (let i = 0; i < 4 + r() * 4; i++) { const ax = fx + r() * 9 - 4, ay = fy + r() * 7 - 3; p.box(ax, ay + 1, 1, 2, P.deep); p.box(ax - 1, ay - 1, 3, 2, c); p.box(ax, ay - 1, 1, 1, '#fff8d8'); }
    }
  }
  function speckle(p, X, Y, r, P, n) {
    p.box(X, Y, T, T, P.base);
    for (let i = 0; i < (n || 46); i++) { const c = r(); p.box(X + r() * 31, Y + r() * 31, c < 0.15 ? 2 : 1, 1, c < 0.45 ? P.dark : c < 0.8 ? P.light : P.deep); }
    for (let i = 0; i < 2; i++) if (r() < 0.5) { const x = X + 3 + r() * 24, y = Y + 3 + r() * 24; p.box(x - 1, y, 4, 2, P.deep); p.box(x, y - 1, 3, 2, P.light); } // 小石
  }
  function stone(p, x, y, w, h, P, r) {
    const c = P.stones[Math.floor(r() * P.stones.length)];
    p.box(x + 1, y, w - 2, h, P.out); p.box(x, y + 1, w, h - 2, P.out);
    p.box(x + 1, y + 1, w - 2, h - 2, c); p.box(x + 2, y + 1, w - 4, 1, P.light); p.box(x + 1, y + 2, 1, h - 4, P.light);
    p.box(x + 2, y + h - 2, w - 3, 1, P.dark); p.box(x + w - 2, y + 2, 1, h - 3, P.dark);
    if (r() < 0.25) p.box(x + 2 + r() * (w - 5), y + 2 + r() * (h - 4), 2, 1, P.dark); // ひび
  }
  function cobble(p, X, Y, r, P, x, y) {
    p.g.save(); p.g.beginPath(); p.g.rect(X, Y, T, T); p.g.clip();
    p.box(X, Y, T, T, P.mortar);
    for (let row = -1; row < 4; row++) {
      const sy = Y + row * 10 + 1 - ((x * 3) % 2), off = ((row + y * 3) & 1) ? -6 : 0;
      for (let sx = X + off - 2; sx < X + T; ) { const w = 9 + Math.floor(r() * 5); stone(p, sx, sy, w, 9, P, r); sx += w + 1; }
    }
    p.g.restore();
  }

  // ---- 木（幹と影は地面、樹冠は上の下絵）----
  function blobTree(pg, po, x, y, s, P, r) {
    const ow = Math.max(4, Math.round(6 * s)), th = Math.round(12 * s);
    pg.disc(x + 3, y, 15 * s, 5 * s, 'rgba(6,14,8,0.38)');
    pg.box(x - ow / 2 - 1, y - th, ow + 2, th + 1, P.barkO); pg.box(x - ow / 2, y - th, ow, th, P.bark); pg.box(x - ow / 2, y - th, 2, th, P.barkL);
    pg.box(x - ow / 2 - 3, y - 2, ow + 6, 2, P.barkO); pg.box(x - ow / 2 - 2, y - 2, ow + 4, 1, P.bark);
    const cx = x, cy = y - th - 11 * s, R = 15 * s, B = [];
    B.push([0, 0, 12 * s]);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + r() * 0.5, d = R * (0.55 + r() * 0.35); B.push([Math.cos(a) * d, Math.sin(a) * d * 0.8, (7 + r() * 4) * s]); }
    B.sort((a, b) => a[1] - b[1]);
    for (const [dx, dy, rr] of B) po.disc(cx + dx, cy + dy, rr + 1, rr + 1, P.out);
    for (const [dx, dy, rr] of B) po.disc(cx + dx, cy + dy, rr, rr, P.dark);
    for (const [dx, dy, rr] of B) po.disc(cx + dx - 1, cy + dy - 2, rr - 2, rr - 2, P.mid);
    for (const [dx, dy, rr] of B) if (dy < 4 * s) po.disc(cx + dx - 3, cy + dy - 4, Math.max(1, rr - 6), Math.max(1, rr - 6), P.light);
    for (let i = 0; i < 26 * s; i++) { const a = r() * Math.PI * 2, d = r() * R; po.box(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, 2, 1, r() < 0.5 ? P.dark : P.mid); } // 葉の手ざわり
    for (let i = 0; i < 6 * s; i++) po.box(cx - R * 0.6 + r() * R * 0.7, cy - R * 0.7 + r() * R * 0.5, 2, 1, P.hi);
  }
  function pineTree(pg, po, x, y, s, P, r) {
    pg.disc(x + 2, y, 11 * s, 4 * s, 'rgba(6,14,8,0.38)');
    pg.box(x - 2, y - 7 * s, 4, 7 * s + 1, P.barkO); pg.box(x - 1, y - 7 * s, 2, 7 * s, P.bark);
    const tiers = 4, top = y - 46 * s;
    for (const pass of [0, 1]) for (let k = 0; k < tiers; k++) {
      const ty = top + k * 9 * s, h = 15 * s, w = (7 + k * 3.4) * s;
      for (let j = 0; j <= h; j++) {
        const hw = Math.round(w * j / h + (j > h - 3 ? 0 : (hash(k, j, x) < 0.3 ? 1 : 0)));
        if (pass === 0) { po.box(x - hw - 1, ty + j, 2 * hw + 3, 1, P.out); continue; }
        po.box(x - hw, ty + j, 2 * hw + 1, 1, P.dark); po.box(x - hw, ty + j, hw, 1, P.mid);
        if (j % 4 === 1) po.box(x - hw + 1, ty + j, Math.max(1, hw - 2), 1, P.light);
      }
    }
    po.box(x - 1, top - 1, 2, 2, P.hi);
  }
  function bush(p, x, y, s, P, r) {
    p.disc(x + 2, y + 1, 10 * s, 3 * s, 'rgba(6,14,8,0.35)');
    const B = [[0, -6 * s, 7 * s], [-6 * s, -3 * s, 5 * s], [6 * s, -3 * s, 5 * s]];
    for (const [dx, dy, rr] of B) p.disc(x + dx, y + dy, rr + 1, rr * 0.8 + 1, P.out);
    for (const [dx, dy, rr] of B) p.disc(x + dx, y + dy, rr, rr * 0.8, P.dark);
    for (const [dx, dy, rr] of B) p.disc(x + dx - 1, y + dy - 1, rr - 2, (rr - 2) * 0.8, P.mid);
    for (const [dx, dy, rr] of B) p.disc(x + dx - 2, y + dy - 3, Math.max(1, rr - 4), Math.max(1, (rr - 4) * 0.7), P.light);
    if (r() < 0.35) for (let i = 0; i < 3; i++) p.box(x - 5 + r() * 10, y - 9 + r() * 6, 2, 2, ['#f4aacb', '#ffffff', '#ff8a6a'][i % 3]);
  }
  function lamp(p, x, y, col) { // 街灯（柱の根元が (x,y)）
    p.disc(x + 1, y, 5, 2, 'rgba(0,0,0,0.35)');
    p.box(x - 2, y - 26, 4, 26, '#1e1a16'); p.box(x - 1, y - 26, 2, 25, '#5a4a3a');
    p.box(x - 3, y - 2, 6, 2, '#1e1a16');
    p.box(x - 5, y - 36, 10, 11, '#1e1a16'); p.box(x - 4, y - 35, 8, 9, col || '#ffb85a'); p.box(x - 2, y - 35, 4, 9, '#fff2b0');
    p.box(x - 6, y - 38, 12, 3, '#1e1a16'); p.box(x - 3, y - 40, 6, 2, '#1e1a16');
  }
  FA.parts = { grass, speckle, cobble, stone, blobTree, pineTree, bush, lamp, tuft };

  // ---- 曲がった道（点を結んだ線から一定の幅に石を敷く）----
  function smooth(pts, step) { // Catmull-Rom で点を細かく
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let t = 0; t < 1; t += step) { const t2 = t * t, t3 = t2 * t; out.push([0, 1].map(k => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3))); }
    }
    out.push(pts[pts.length - 1]); return out;
  }
  function distTo(line, x, y) { let d = 1e9; for (let i = 0; i < line.length - 1; i++) { const [ax, ay] = line[i], [bx, by] = line[i + 1], vx = bx - ax, vy = by - ay, l = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / l)), dx = ax + vx * t - x, dy = ay + vy * t - y; d = Math.min(d, dx * dx + dy * dy); } return Math.sqrt(d); }
  // pts はマスの座標。kind：'cobble'（石畳）か 'gravel'（砂利道）。ok(x,y) が true のマスにだけ敷く
  function path(p, pts, half, kind, ok, r) {
    const line = smooth(pts.map(([x, y]) => [x * T, y * T]), 0.08);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of line) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    x0 = Math.floor(x0 - half - 2); y0 = Math.floor(y0 - half - 2); x1 = Math.ceil(x1 + half + 2); y1 = Math.ceil(y1 + half + 2);
    const inside = (x, y) => ok(Math.floor(x / T), Math.floor(y / T)) && distTo(line, x, y) < half + (hash(Math.floor(x / 3), Math.floor(y / 3), 5) * 3 - 1.5);
    if (kind === 'gravel') {
      const P = PAL.gravel;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (inside(x, y)) { const h = hash(x, y, 9); p.box(x, y, 1, 1, h < 0.12 ? P.dark : h < 0.2 ? P.light : h < 0.23 ? P.deep : P.base); }
      return;
    }
    const P = PAL.cobble;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (inside(x, y)) p.box(x, y, 1, 1, P.mortar);
    for (let y = y0; y < y1; y += 9) for (let x = x0 + ((y / 9) & 1) * 5; x < x1; x += 10 + Math.floor(r() * 3)) if (inside(x + 5, y + 4) && inside(x + 1, y + 1) && inside(x + 9, y + 7)) stone(p, x, y, 10, 8, P, r);
  }
  FA.path = path;

  // ---- 地図ごとの下絵を作る ----
  function build(map) {
    const th = THEMES[map.id]; if (!th) return null;
    const W = map.w * T, H = map.h * T, r = rng(th.seed || 1);
    const gc = mk(W, H), oc = mk(W, H), pg = pen(gc.getContext('2d')), po = pen(oc.getContext('2d'));
    const kindAt = (x, y) => { const k = map.tiles[y] && map.tiles[y][x]; return k === 'prop' ? map.base[y][x] : k; };
    const covered = new Set(), trees = [], edges = [], wet = [];
    const ctx = { map, kindAt, r, pg, po, trees, PAL, T };
    // 1) マスごとの地面
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
      const k = kindAt(x, y), how = th.paint(x, y, k, ctx); if (!how) continue;
      covered.add(x + ',' + y);
      const X = x * T, Y = y * T, rr = rng((th.seed || 1) * 7919 + x * 131 + y * 977);
      const [name, pal, opt] = Array.isArray(how) ? how : [how];
      if (name === 'grass') grass(pg, X, Y, rr, PAL[pal || 'grass'], opt);
      else if (name === 'cobble') cobble(pg, X, Y, rr, PAL[pal || 'cobble'], x, y);
      else if (name === 'speckle') speckle(pg, X, Y, rr, PAL[pal || 'gravel'], opt && opt.n);
      else if (name === 'forest') { grass(pg, X, Y, rr, PAL.floor, { tufts: 3, flowers: 0 }); const n = (opt && opt.n) || 1; for (let i = 0; i < n; i++) trees.push([X + 6 + rr() * 20, Y + 14 + rr() * 16, (opt && opt.s || 0.9) + rr() * 0.35, th.trees[Math.floor(rr() * th.trees.length)]]); }
      else if (name === 'fill') pg.box(X, Y, T, T, pal);
      else if (typeof name === 'function') name(pg, X, Y, rr, ctx, x, y);
    }
    // 2) 道など、マスをまたぐ描きこみ
    if (th.extra) th.extra(ctx);
    // 3) 岸：陸のマスの水に面した辺に、土手と石の縁
    const water = th.water || (() => false);
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) if (water(kindAt(x, y))) wet.push([x, y, kindAt(x, y)]);
    for (const key of covered) {
      const [x, y] = key.split(',').map(Number), X = x * T, Y = y * T, k = kindAt(x, y);
      if (water(k)) continue;
      const P = th.bank || { face: '#5a4632', faceD: '#3e3022', lip: '#2a2018', top: '#8a7656' };
      const rr = rng(x * 31 + y * 17 + 5);
      if (water(kindAt(x, y + 1))) { // 南が水：土手の正面
        for (let i = 0; i < T; i++) { const h = 6 + Math.round(Math.sin((X + i) / 7) * 1.5 + hash(X + i, Y, 3) * 1.5); pg.box(X + i, Y + T - h, 1, h, (i + Math.floor(hash(X + i, 1, 2) * 3)) % 5 === 0 ? P.faceD : P.face); pg.box(X + i, Y + T - h, 1, 1, P.top); pg.box(X + i, Y + T - 1, 1, 1, P.lip); }
        for (let i = 0; i < 4; i++) if (rr() < 0.7) tuft(pg, X + 2 + rr() * 26, Y + T - 5, PAL[th.edgeGrass || 'grass'], rr() < 0.5);
        edges.push([X, Y + T, 'S']);
      }
      if (water(kindAt(x, y - 1))) { for (let i = 0; i < T; i++) { const h = 2 + Math.round(hash(X + i, Y, 4) * 1.4); pg.box(X + i, Y, 1, h, P.lip); pg.box(X + i, Y + h, 1, 1, P.top); } edges.push([X, Y, 'N']); }
      if (water(kindAt(x - 1, y))) { for (let j = 0; j < T; j++) { const w = 2 + Math.round(hash(X, Y + j, 6) * 1.4); pg.box(X, Y + j, w, 1, P.lip); pg.box(X + w, Y + j, 1, 1, P.top); } edges.push([X, Y, 'W']); }
      if (water(kindAt(x + 1, y))) { for (let j = 0; j < T; j++) { const w = 2 + Math.round(hash(X, Y + j, 7) * 1.4); pg.box(X + T - w, Y + j, w, 1, P.lip); pg.box(X + T - w - 1, Y + j, 1, 1, P.top); } edges.push([X + T, Y, 'E']); }
    }
    // 4) 木（奥から順に。幹は地面、樹冠は上）
    trees.sort((a, b) => a[1] - b[1]);
    for (const [x, y, s, kind] of trees) {
      const rr = rng(Math.round(x * 13 + y * 7));
      if (kind === 'pine') pineTree(pg, po, x, y, s, PAL.pine, rr);
      else if (kind === 'bush') bush(pg, x, y, s, PAL.oak, rr);
      else blobTree(pg, po, x, y, s, PAL[kind] || PAL.oak, rr);
    }
    if (th.after) th.after(ctx);
    return { ground: gc, over: oc, covered, edges, wet, view: mk(640, 360) };
  }
  function cacheOf(map) {
    if (!FA.on || !THEMES[map.id] || map.indoor) return null;
    if (!(map.id in FA.cache)) FA.cache[map.id] = build(map);
    return FA.cache[map.id];
  }
  FA.cacheOf = cacheOf;
  FA.reset = (id) => { if (id) delete FA.cache[id]; else for (const k in FA.cache) delete FA.cache[k]; };

  // マスの描画を置き換える：描きこんだマスなら下絵を写して true（元の地面は描かない）
  FA.tile = function (g, map, k, x, y, px, py) {
    const c = cacheOf(map); if (!c || !c.covered.has(x + ',' + y)) return false;
    g.drawImage(c.ground, x * T, y * T, T, T, px, py, T, T); return true;
  };
  // 元の絵の上乗せ（'O:' で始まる部品。旗・花壇など）を残すか
  FA.keepO = function (map, k) { const th = THEMES[map.id]; return !(th && th.dropO && th.dropO.includes(k)); };

  // 人物の下：水際の白い泡・水面のきらめき・睡蓮（水位で出る・消える）
  FA.under = function (g, map, S, V, cx, cy, tide) {
    const c = cacheOf(map); if (!c) return;
    const th = THEMES[map.id], t = performance.now() / 1000, wet = th.wetAt ? th.wetAt(tide) : true;
    if (!wet) return;
    g.save();
    for (const [X, Y, side] of c.edges) {
      const sx = X - cx, sy = Y - cy; if (sx < -40 || sy < -40 || sx > 680 || sy > 400) continue;
      for (let i = 0; i < T; i += 3) {
        const a = 0.25 + 0.3 * Math.sin(t * 2.2 + (X + Y + i) * 0.37); if (a < 0.2) continue;
        g.fillStyle = `rgba(235,250,255,${a})`;
        if (side === 'S') g.fillRect(sx + i, sy + 1 + Math.round(Math.sin(t * 1.5 + i) * 1), 2, 1);
        else if (side === 'N') g.fillRect(sx + i, sy - 2, 2, 1);
        else if (side === 'W') g.fillRect(sx - 2, sy + i, 1, 2);
        else g.fillRect(sx + 1, sy + i, 1, 2);
      }
    }
    // 水面のさざ波（明るい短い線がゆっくり流れる）
    const show = th.wetKinds ? (k) => th.wetKinds(k, tide) : () => true;
    for (const [x, y, k] of c.wet) {
      const sx = x * T - cx, sy = y * T - cy; if (sx < -T || sy < -T || sx > 640 || sy > 360 || !show(k)) continue;
      for (let i = 0; i < 3; i++) {
        const h = hash(x, y, i + 40), ph = (t * 0.25 + h) % 1, a = Math.sin(ph * Math.PI) * 0.35;
        g.fillStyle = `rgba(200,235,255,${a})`; const rx = sx + ((h * 97 + t * 6) % 26), ry = sy + 4 + i * 10 + hash(x, y, i + 50) * 4;
        g.fillRect(Math.round(rx), Math.round(ry), 4 + Math.round(h * 4), 1); g.fillRect(Math.round(rx) + 2, Math.round(ry) + 1, 3, 1);
      }
    }
    if (th.waterFx) th.waterFx(g, map, S, V, cx, cy, tide, t);
    g.restore();
  };
  // 人物の上：樹冠（主人公のまわりは透かす）
  FA.over = function (g, map, S, V, cx, cy) {
    const c = cacheOf(map); if (!c) return;
    const v = c.view, vg = v.getContext('2d');
    vg.clearRect(0, 0, 640, 360); vg.drawImage(c.over, -cx, -cy);
    const px = V.pl.x * T - cx + 16, py = V.pl.y * T - cy + 4;
    vg.globalCompositeOperation = 'destination-out';
    const gr = vg.createRadialGradient(px, py, 0, px, py, 38); gr.addColorStop(0, 'rgba(0,0,0,0.78)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    vg.fillStyle = gr; vg.fillRect(px - 40, py - 40, 80, 80);
    vg.globalCompositeOperation = 'source-over';
    g.drawImage(v, 0, 0);
  };
  // 灯り（マスの座標・半径・色）。view\atmos.js の lightsOf が足す
  FA.lights = function (map) { const th = FA.on && THEMES[map.id]; return (th && th.lights) || []; };

  // ======================================================================
  // 7章 汐垣・上層（地上）：森に囲まれた堀の町。大通りは石畳、堀の外は芝と小道、本部の島は手入れした芝と砂利道
  // ======================================================================
  const WARM = '255,190,110';
  THEMES.shio = {
    seed: 7007,
    trees: ['oak', 'oak2', 'oak', 'oak2', 'pine', 'oak', 'pine', 'oak2', 'autumn', 'oak', 'oak2', 'gold'], // ほとんど緑、ところどころ紅葉
    water: (k) => k === 'smoat' || k === 'spool' || k === 'sbridge',
    wetKinds: (k, tide) => k === 'smoat' || (k === 'spool' && tide > 0) || (k === 'sbridge' && tide < 2),
    dropO: ['stree'],
    lamps: [[5, 2], [16, 2], [21, 2], [25, 2], [36, 2]],
    paint(x, y, k) {
      if (k === 'swallo') {
        if (y === 2 && x > 1 && x < 38) return ['grass', 'grass', { tufts: 6, flowers: 0.5 }]; // 大通りの北：生け垣と街灯の帯
        return ['forest', null, { n: (x === 0 || x === 39 || y === 0 || y === 23) ? 1 : 2, s: 0.95 }];
      }
      if (k === 'sstone') return (y === 3 || y === 4) ? 'cobble' : ['grass', 'grass', { tufts: 4, flowers: 0.35 }];
      if (k === 'sisle') return ['grass', 'lawn', { tufts: 2, flowers: 0.12 }];
      if (k === 'stree') return ['grass', 'grass', { tufts: 6, flowers: 0.2 }];
      return null;
    },
    extra(ctx) {
      const { pg, map, kindAt, r, trees } = ctx, land = (x, y) => ['sstone', 'stree'].includes(kindAt(x, y)), isle = (x, y) => kindAt(x, y) === 'sisle';
      // 堀の外の小道（大きな木をよけて曲がる）
      path(pg, [[3.5, 4.6], [2.4, 8.5], [5.0, 11.4], [4.6, 15.5], [2.4, 19.2], [3.0, 23.5]], 12, 'cobble', land, r);
      path(pg, [[36.5, 4.6], [37.4, 9.5], [36.0, 14.0], [37.4, 17.5], [36.6, 23.5]], 12, 'cobble', land, r);
      // 本部の島：浮き橋から本部の戸口まで砂利道、島をまわる小道
      path(pg, [[18.5, 7.6], [18.5, 11.5], [22.0, 12.6], [27.5, 12.2], [27.5, 10.8]], 11, 'gravel', isle, r);
      path(pg, [[16.0, 15.6], [21.0, 16.4], [26.0, 15.4], [31.5, 16.2]], 7, 'gravel', isle, r);
      // 島の花壇（平らな縁石と花。通れる所なので背の低い物だけ）
      for (const [bx, by] of [[20, 14], [24, 13.6], [30, 14.4], [16.2, 12.2]]) {
        const X = bx * T, Y = by * T;
        pg.box(X - 1, Y - 1, 26, 12, '#3a332a'); pg.box(X, Y, 24, 10, '#5a4130');
        for (let i = 0; i < 14; i++) { const fx = X + 2 + r() * 20, fy = Y + 2 + r() * 6; pg.box(fx, fy, 2, 2, ['#ff8fa8', '#ffffff', '#ffd95c', '#c9a2ff'][i % 4]); pg.box(fx, fy + 2, 1, 1, '#2f6029'); }
      }
      // 大きな木（stree のマス）と、大通りの北の生け垣
      for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) if (kindAt(x, y) === 'stree') trees.push([x * T + 16, y * T + 28, 1.3, ['autumn', 'oak', 'oak2', 'gold', 'oak'][(x * 3 + y) % 5]]);
      for (let x = 2; x < 38; x++) if (kindAt(x, 2) === 'swallo' && !THEMES.shio.lamps.some(([a]) => a === x)) trees.push([x * T + 8 + r() * 16, 2 * T + 28, 1.0 + r() * 0.2, 'bush']);
    },
    after(ctx) { for (const [x, y] of THEMES.shio.lamps) lamp(ctx.pg, x * T + 16, y * T + 30); },
    lights: [[5.5, 1.9, 2.4, WARM], [16.5, 1.9, 2.4, WARM], [21.5, 1.9, 2.4, WARM], [25.5, 1.9, 2.4, WARM], [36.5, 1.9, 2.4, WARM]],
    edgeGrass: 'grass',
    waterFx(g, map, S, V, cx, cy, tide, t) { // 堀の睡蓮（水が張っている時だけ）
      if (tide === 0) return;
      for (const [x, y] of [[8, 7], [12, 16], [9, 21], [33, 7], [30, 20], [24, 19.5], [11, 11], [33.5, 13]]) {
        const sx = x * T - cx + Math.sin(t * 0.6 + x) * 2, sy = y * T - cy; if (sx < -20 || sy < -20 || sx > 660 || sy > 380) continue;
        g.fillStyle = '#245a2e'; g.beginPath(); g.ellipse(sx, sy, 7, 4, 0, 0.3, Math.PI * 2 - 0.1); g.fill();
        g.fillStyle = '#3f8a45'; g.beginPath(); g.ellipse(sx - 1, sy - 1, 5, 3, 0, 0.3, Math.PI * 2 - 0.1); g.fill();
        if ((x * 7 + y) % 3 === 0) { g.fillStyle = '#ffd0e0'; g.fillRect(sx - 2, sy - 3, 4, 3); g.fillStyle = '#fff'; g.fillRect(sx - 1, sy - 3, 2, 1); }
      }
    },
  };
})();
