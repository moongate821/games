// フロア生成（設計\04の2章）。同じ種なら同じフロア。確かめに通らなければ種+1で作り直す。
(function () {
  const EG = window.EG = window.EG || {};

  EG.generateFloor = function (seed, chapter) {
    for (let k = 0; k < 20; k++) {
      const fl = tryGen((seed + k * 7919) >>> 0, chapter);
      if (fl && validate(fl)) { fl.seed = seed; fl.genTries = k + 1; return fl; }
    }
    // 予備（ここに来ることはほぼ無い。テストで回数を数える）
    const fl = tryGen(12345, chapter); fl.seed = seed; fl.genTries = 99; return fl;
  };

  function tryGen(seed, chapter) {
    const R = { rng: seed >>> 0 };
    const rnd = EG.rng;
    const W = EG.CONST.FLOOR_W, H = EG.CONST.FLOOR_H, T = EG.T;
    const fl = {
      w: W, h: H, chapter,
      tiles: new Array(W * H).fill(T.WALL), terrain: new Array(W * H).fill(null), tturn: new Array(W * H).fill(0),
      room: new Array(W * H).fill(-1), seen: new Array(W * H).fill(0),
      rooms: [], units: [], traps: [], items: [], chests: [], lights: [], spawns: [], start: null, stairs: null,
    };
    // 1. 部屋
    const want = rnd.int(R, 7, 11);
    for (let a = 0; a < 300 && fl.rooms.length < want; a++) {
      const w = rnd.int(R, 4, 10), h = rnd.int(R, 4, 8);
      const x = rnd.int(R, 1, W - w - 2), y = rnd.int(R, 1, H - h - 2);
      if (fl.rooms.some(r => x < r.x + r.w + 2 && x + w + 2 > r.x && y < r.y + r.h + 2 && y + h + 2 > r.y)) continue;
      fl.rooms.push({ x, y, w, h, role: 'battle' });
    }
    if (fl.rooms.length < 5) return null;
    fl.rooms.forEach((r, i) => {
      for (let yy = r.y; yy < r.y + r.h; yy++) for (let xx = r.x; xx < r.x + r.w; xx++) { fl.tiles[yy * W + xx] = T.FLOOR; fl.room[yy * W + xx] = i; }
    });
    // 2. 通路：最小全域木＋15%の余分
    const cen = fl.rooms.map(r => [r.x + (r.w >> 1), r.y + (r.h >> 1)]);
    const inT = [0], edges = [];
    const d2 = (a, b) => (cen[a][0] - cen[b][0]) ** 2 + (cen[a][1] - cen[b][1]) ** 2;
    while (inT.length < fl.rooms.length) {
      let best = null;
      for (const a of inT) for (let b = 0; b < fl.rooms.length; b++) {
        if (inT.includes(b)) continue;
        if (!best || d2(a, b) < best[2]) best = [a, b, d2(a, b)];
      }
      inT.push(best[1]); edges.push([best[0], best[1]]);
    }
    for (let a = 0; a < fl.rooms.length; a++) for (let b = a + 1; b < fl.rooms.length; b++) {
      if (edges.some(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a))) continue;
      if (d2(a, b) < 400 && rnd.chance(R, 0.15)) edges.push([a, b]);
    }
    const carve = (x, y) => { if (fl.tiles[y * W + x] === T.WALL) fl.tiles[y * W + x] = T.FLOOR; };
    for (const [a, b] of edges) {
      let [x, y] = cen[a]; const [tx, ty] = cen[b];
      const hFirst = rnd.chance(R, 0.5);
      if (hFirst) { while (x !== tx) { carve(x, y); x += Math.sign(tx - x); } while (y !== ty) { carve(x, y); y += Math.sign(ty - y); } }
      else { while (y !== ty) { carve(x, y); y += Math.sign(ty - y); } while (x !== tx) { carve(x, y); x += Math.sign(tx - x); } }
      carve(x, y);
    }
    // 3. 部屋の用途（設計04の2章の表）
    const order = rnd.shuffle(R, fl.rooms.map((_, i) => i));
    const startRoom = order[0];
    fl.rooms[startRoom].role = 'start';
    const sr = fl.rooms[startRoom];
    fl.start = { x: sr.x + (sr.w >> 1), y: sr.y + (sr.h >> 1) };
    // 出口：入口から歩いて最も遠い部屋
    const dist = bfsDist(fl, fl.start.x, fl.start.y);
    let far = -1, fd = -1;
    fl.rooms.forEach((r, i) => {
      if (i === startRoom) return;
      const dd = dist[(r.y + (r.h >> 1)) * W + r.x + (r.w >> 1)];
      if (dd > fd) { fd = dd; far = i; }
    });
    fl.rooms[far].role = 'exit';
    const er = fl.rooms[far];
    fl.stairs = { x: er.x + (er.w >> 1), y: er.y + (er.h >> 1) };
    fl.tiles[fl.stairs.y * W + fl.stairs.x] = T.STAIRS;
    const rest = order.filter(i => i !== startRoom && i !== far);
    const take = (role, n) => { for (let k = 0; k < n && rest.length; k++) fl.rooms[rest.shift()].role = role; };
    take('treasure', rnd.int(R, 1, 2));
    take('light', 1);
    if (chapter >= 2) take('terrain', rnd.int(R, 1, 2));
    // 残りは戦い

    // 4. 中身
    const pool = EG.SPAWN[Math.min(chapter, 5)] || EG.SPAWN[1];
    const freeIn = (r, wallSide) => {
      const cells = [];
      for (let yy = r.y; yy < r.y + r.h; yy++) for (let xx = r.x; xx < r.x + r.w; xx++) {
        if (fl.tiles[yy * W + xx] !== T.FLOOR) continue;
        if (wallSide) {
          const nearWall = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => fl.tiles[(yy + dy) * W + xx + dx] === T.WALL);
          if (!nearWall) continue;
          // 通路の出入口を塞がない：上下左右に床が3つ以上ある所には置かない
          const doorNext = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => fl.tiles[(yy + dy) * W + xx + dx] !== T.WALL && fl.room[(yy + dy) * W + xx + dx] < 0);
          if (doorNext) continue;
        }
        cells.push([xx, yy]);
      }
      return cells;
    };
    const used = new Set([fl.start.y * W + fl.start.x, fl.stairs.y * W + fl.stairs.x]);
    const takeCell = (cells) => {
      const c = rnd.shuffle(R, cells).find(([x, y]) => !used.has(y * W + x) && Math.max(Math.abs(x - fl.start.x), Math.abs(y - fl.start.y)) > 3);
      if (c) used.add(c[1] * W + c[0]);
      return c;
    };
    fl.rooms.forEach((r, i) => {
      if (r.role === 'battle' || r.role === 'terrain') {
        const lo = chapter <= 1 ? 1 : 2, hi = chapter <= 1 ? 3 : 4; // 1章は1〜3体（設計04の2章は2〜4。2026-12-19 調整）
        const n = r.role === 'battle' ? rnd.int(R, lo, Math.max(lo, Math.min(hi, 1 + ((r.w * r.h) / 12 | 0)))) : rnd.int(R, 1, 2);
        for (let k = 0; k < n; k++) { const c = takeCell(freeIn(r)); if (c) fl.spawns.push({ id: rnd.weighted(R, pool), x: c[0], y: c[1] }); }
      }
      if (r.role === 'treasure') {
        const c = takeCell(freeIn(r, true)); if (c) fl.chests.push({ x: c[0], y: c[1], opened: false, trap: (((c[0] * 73856093) ^ (c[1] * 19349663) ^ seed) >>> 0) % EG.CONST.CHEST_TRAP_EVERY === 0, sealed: chapter >= 2 && (((c[0] * 83492791) ^ (c[1] * 2654435761) ^ seed) >>> 0) % 3 === 1 }); // 封印の宝箱（2章・案100 #82） // 罠つきは乱数を使わずに決める（1章の床の形を変えないため）
        for (let k = 0; k < rnd.int(R, 1, 2); k++) { const t = takeCell(freeIn(r)); if (t) fl.traps.push({ id: 't01', x: t[0], y: t[1], found: false, spent: false }); }
      }
      if (chapter >= 2 && (r.role === 'battle' || r.role === 'terrain') && rnd.chance(R, EG.CONST.POT_CHANCE)) { const c = takeCell(freeIn(r, true)); if (c) (fl.pots = fl.pots || []).push({ x: c[0], y: c[1] }); } // 聖油の壺（2章）
      if (r.role === 'light') { const c = takeCell(freeIn(r, true)); if (c) fl.lights.push({ x: c[0], y: c[1], lit: false }); }
      if (r.role === 'terrain') {
        const kind = rnd.pick(R, chapter >= 5 ? ['ice', 'water', 'oil', 'fog', 'poison'] : chapter >= 4 ? ['ice', 'water', 'oil', 'fog'] : chapter >= 3 ? ['ice', 'water', 'fog'] : chapter >= 2 ? ['water', 'oil'] : ['water']); // 3章：氷と霧（設計04）
        const cx = r.x + rnd.int(R, 1, r.w - 2), cy = r.y + rnd.int(R, 1, r.h - 2);
        const rad = rnd.int(R, 1, 2);
        for (let yy = cy - rad; yy <= cy + rad; yy++) for (let xx = cx - rad; xx <= cx + rad; xx++) {
          if (yy < r.y || xx < r.x || yy >= r.y + r.h || xx >= r.x + r.w) continue;
          if (Math.abs(xx - cx) + Math.abs(yy - cy) > rad + 1) continue;
          if (fl.tiles[yy * W + xx] === T.FLOOR) { fl.terrain[yy * W + xx] = kind; if (kind === 'fog' && fl.tturn) fl.tturn[yy * W + xx] = 99999; } // 部屋の霧は消えない
        }
      }
    });
    // 通路の罠
    const corridor = [];
    for (let i = 0; i < W * H; i++) if (fl.tiles[i] === T.FLOOR && fl.room[i] < 0) corridor.push([i % W, (i / W) | 0]);
    const nTrap = rnd.int(R, 3, 5);
    for (let k = 0; k < nTrap; k++) { const t = takeCell(corridor); if (t) { const id = chapter >= 4 ? rnd.weighted(R, [['t01', 2], ['t03', 1], ['t05', 1], ['t07', 1], ['t08', 1], ['t09', 1], ['t11', 3]].concat(chapter >= 5 ? [['t12', 2], ['t10', 1]] : [])) : chapter >= 3 ? rnd.weighted(R, [['t01', 2], ['t02', 1], ['t03', 1], ['t04', 1], ['t05', 1], ['t06', 1], ['t07', 2], ['t08', 2], ['t09', 1], ['t10', 1]]) : chapter >= 2 ? rnd.weighted(R, [['t01', 3], ['t02', 1], ['t03', 1], ['t04', 1], ['t05', 1], ['t06', 1]]) : 't01'; fl.traps.push({ id, x: t[0], y: t[1], found: !!EG.TRAPS[id].visible, spent: false }); } }
    // 落ちている物（部屋の壁ぎわに1〜2個）
    for (let k = 0; k < rnd.int(R, 1, 2); k++) {
      const r = fl.rooms[rest.length ? rnd.pick(R, order) : order[0]];
      const c = takeCell(freeIn(r, true));
      if (c) fl.items.push({ x: c[0], y: c[1], kind: rnd.chance(R, 0.5) ? 'item' : 'mat', id: null, n: 1 });
    }
    fl.items.forEach(it => { if (!it.id) it.id = it.kind === 'item' ? 'i01' : rnd.pick(R, Object.keys(EG.MATERIALS)); });
    // 迷宮の置き物（2章〜・案100 #83〜90）：1層に1つ、部屋の壁ぎわに。最後に置くので、ほかの配置は変わらない
    // 5章：天蓋の窓から差す光の帯（Gemini 案906・907）。帯の幅 w、位置 shift は手番で動く
    if (chapter >= 5) fl.light = { w: 3, shift: 0 };
    fl.curios = [];
    if (chapter >= 2) {
      const kinds = ['altar', 'pool', 'gear', 'portrait', 'kaleido', 'steps', 'rune', 'statue'];
      const room = fl.rooms[rnd.pick(R, order)];
      const c = takeCell(freeIn(room, true));
      if (c) fl.curios.push({ x: c[0], y: c[1], id: kinds[rnd.int(R, 0, kinds.length - 1)], used: false });
    }
    return fl;
  }

  function bfsDist(fl, sx, sy) {
    const W = fl.w, d = new Array(fl.w * fl.h).fill(-1);
    const q = [[sx, sy]]; d[sy * W + sx] = 0;
    for (let qi = 0; qi < q.length; qi++) {
      const [x, y] = q[qi];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (!EG.F.walkable(fl, nx, ny) || d[ny * W + nx] >= 0) continue;
        d[ny * W + nx] = d[y * W + x] + 1; q.push([nx, ny]);
      }
    }
    return d;
  }

  // 確かめ（設計04の2章の5）：入口→出口・宝箱・灯火に届く、敵と罠が入口の3マス以内に無い
  function validate(fl) {
    const reach = EG.reachable(fl, fl.start.x, fl.start.y);
    const W = fl.w;
    if (!reach[fl.stairs.y * W + fl.stairs.x]) return false;
    const adjReach = (o) => EG.DIRS.some(([dx, dy]) => reach[(o.y + dy) * W + o.x + dx]);
    if (!fl.chests.every(adjReach)) return false;
    if (!fl.lights.every(adjReach)) return false;
    const near = (o) => Math.max(Math.abs(o.x - fl.start.x), Math.abs(o.y - fl.start.y)) <= 3;
    if (fl.spawns.some(near) || fl.traps.some(near)) return false;
    if (fl.spawns.some(s => !reach[s.y * W + s.x])) return false;
    return true;
  }
  EG.validateFloor = validate;
})();
