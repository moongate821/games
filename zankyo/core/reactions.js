// 属性と地形の反応（設計\03の5章の表）。連鎖は最大 CHAIN_MAX 段。
// ctx = { src: 攻撃した体 or null, power: 技の威力%, depth, hit: Set(一度当たった体のid) }
(function () {
  const EG = window.EG = window.EG || {};
  const F = () => EG.F;

  function area(x, y, r) {
    const out = [];
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) out.push([x + dx, y + dy]);
    return out;
  }
  EG.area = area;

  // 地形を置く（置くこと自体が反応を起こすことがある：炎の上に油→爆炎、炎の上に水→消える）
  EG.putTerrain = function (S, x, y, kind, ev, ctx) {
    const fl = S.floor;
    if (!F().walkable(fl, x, y)) return;
    const cur = F().terrain(fl, x, y);
    if (cur === 'fire' && kind === 'oil') {
      F().setTerrain(fl, x, y, 'oil');
      EG.explosion(S, x, y, ev, Object.assign({ power: 40, depth: 0, hit: new Set(), src: null }, ctx || {}));
      return;
    }
    if (cur === 'fire' && (kind === 'water' || kind === 'ice')) { F().setTerrain(fl, x, y, kind === 'water' ? 'ash' : 'water'); ev.push({ t: 'reaction', kind: 'extinguish', at: [x, y] }); return; }
    const turns = kind === 'fire' ? EG.CONST.FIRE_TURNS : kind === 'fog' ? EG.CONST.FOG_TURNS : 0;
    F().setTerrain(fl, x, y, kind, turns);
    ev.push({ t: 'terrain', at: [x, y], kind });
  };

  // 属性をマスに当てる → 反応
  EG.applyElement = function (S, x, y, el, ev, ctx) {
    const fl = S.floor;
    if (!el || !F().walkable(fl, x, y)) return;
    ctx = ctx || { src: null, power: 60, depth: 0, hit: new Set() };
    if (ctx.depth > EG.CONST.CHAIN_MAX) { ev.push({ t: 'chainCap', at: [x, y] }); return; }
    const t = F().terrain(fl, x, y);
    const set = (k, turns) => F().setTerrain(fl, x, y, k, turns);
    const cd = fl.traps && fl.traps.find(tr => tr.x === x && tr.y === y && EG.TRAPS[tr.id] && EG.TRAPS[tr.id].conduit);
    if (cd) { // 溜まる導線（案100 #67）：属性を2回受けると、まわり3×3へ放つ
      cd.found = true; cd.charge = (cd.charge || 0) + 1; cd.el = el;
      if (cd.charge < EG.TRAPS[cd.id].conduit) ev.push({ t: 'conduitCharge', at: [x, y], n: cd.charge, el });
      else {
        cd.charge = 0; ev.push({ t: 'conduit', at: [x, y], el });
        for (const [ax, ay] of area(x, y, 1)) {
          const u = F().unitAt(fl, ax, ay);
          if (u && u.kind !== 'obstacle' && !ctx.hit.has(u.id)) { ctx.hit.add(u.id); EG.hitUnit(S, ctx.src, u, { power: 80, el, magic: true, fixed: 10, noSide: true, poise: 15 }, ev); }
          if ((ax !== x || ay !== y) && ctx.depth < EG.CONST.CHAIN_MAX) EG.applyElement(S, ax, ay, el, ev, Object.assign({}, ctx, { depth: ctx.depth + 1 }));
        }
      }
    }
    switch (el) {
      case 'fire':
        if (t === 'oil') EG.explosion(S, x, y, ev, ctx);
        else if (t === 'water') { set('fog', EG.CONST.FOG_TURNS); ev.push({ t: 'reaction', kind: 'steam', at: [x, y] }); }
        else if (t === 'ice') { // 氷×炎＝熱の霧（案100 #32）：氷が消え、まわりまで霧になる
          set('fog', EG.CONST.FOG_TURNS); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = F().terrain(fl, x + dx, y + dy); if (F().walkable(fl, x + dx, y + dy) && (!k || k === 'ice' || k === 'ash')) F().setTerrain(fl, x + dx, y + dy, 'fog', EG.CONST.FOG_TURNS); }
          ev.push({ t: 'reaction', kind: 'heatfog', at: [x, y] });
        }
        else if (t === 'fire') { fl.tturn[y * fl.w + x] += 2; ev.push({ t: 'reaction', kind: 'spread', at: [x, y] }); }
        else if (t === 'poison') {
          set('fire', EG.CONST.FIRE_TURNS); ev.push({ t: 'reaction', kind: 'phosphor', at: [x, y] }); // 毒×炎＝緑の燐火（案100 #34）：燃え続け、腐蝕で回復を止める
          for (const [ax, ay] of area(x, y, 1)) { const u = F().unitAt(fl, ax, ay); if (u && u.kind !== 'obstacle') { EG.addStatus(S, u, 'poison', 2, ev); EG.addStatus(S, u, 'rot', 3, ev); } }
        }
        else if (t === 'fog') { set(null); ev.push({ t: 'reaction', kind: 'clear', at: [x, y] }); }
        break;
      case 'water':
        if (t === 'fire') { set('ash'); ev.push({ t: 'reaction', kind: 'extinguish', at: [x, y] }); }
        else if (t === 'poison') set(null);
        else if (t === 'water') { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!F().terrain(fl, x + dx, y + dy)) F().setTerrain(fl, x + dx, y + dy, 'water'); ev.push({ t: 'reaction', kind: 'flood', at: [x, y] }); }
        else if (t === 'fog') { // 霧×水＝しずく：霧が晴れて、あたりが水たまりに
          set('water'); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (F().walkable(fl, x + dx, y + dy) && !F().terrain(fl, x + dx, y + dy)) F().setTerrain(fl, x + dx, y + dy, 'water');
          ev.push({ t: 'reaction', kind: 'rain', at: [x, y] });
        }
        break;
      case 'ice':
        if (t === 'water') {
          set('ice'); ev.push({ t: 'reaction', kind: 'freeze', at: [x, y] });
          const u = F().unitAt(fl, x, y); if (u) EG.addStatus(S, u, 'freeze', 1, ev);
        }
        else if (t === 'fire') { set('water'); ev.push({ t: 'reaction', kind: 'extinguish', at: [x, y] }); }
        else if (t === 'poison') set(null);
        else if (t === 'oil') { set('ice'); ev.push({ t: 'reaction', kind: 'brittle', at: [x, y] }); } // 油×氷＝もろい霜（よく滑る）
        break;
      case 'thunder':
        if (t === 'water') EG.electrocute(S, x, y, ev, ctx);
        else if (t === 'oil') EG.electrocute(S, x, y, ev, ctx, 'oil'); // 油×雷＝走る火花：燃やさずに油の上を感電
        else if (t === 'poison') { // 毒×雷＝紫の破裂：毒がはじけて周りに打撃
          set(null); ev.push({ t: 'reaction', kind: 'toxicburst', at: [x, y] });
          for (const [ax, ay] of area(x, y, 1)) { const u = F().unitAt(fl, ax, ay); if (u && u.kind !== 'obstacle' && !ctx.hit.has(u.id)) { ctx.hit.add(u.id); EG.hitUnit(S, ctx.src, u, { power: ctx.power * 0.8, magic: true, fixed: 10, noSide: true, poise: 10 }, ev); if (u.hp > 0) EG.addStatus(S, u, 'poison', 3, ev); } }
        }
        break;
      case 'earth':
        if (t === 'fire') set('ash');
        else if (t === 'ice') { // 氷×土＝砕氷：破片が飛ぶ
          set(null); ev.push({ t: 'reaction', kind: 'shatter', at: [x, y] });
          for (const [ax, ay] of area(x, y, 1)) { const u = F().unitAt(fl, ax, ay); if (u && u !== ctx.src && u.kind !== 'obstacle' && !ctx.hit.has(u.id)) { ctx.hit.add(u.id); EG.hitUnit(S, ctx.src, u, { power: ctx.power * 0.8, fixed: 10, noSide: true, poise: 15 }, ev); } }
        }
        else if (t === 'water') { set('mud'); ev.push({ t: 'reaction', kind: 'mud', at: [x, y] }); } // 水×土＝ぬかるみ
        else if (t === 'pit') { /* 穴は土では埋まらない */ }
        else if (t) set(null);
        break;
      case 'spirit':
        if (t === 'fog') { // 霧×霊＝ささやき：霧の中の敵がおびえる
          ev.push({ t: 'reaction', kind: 'whisper', at: [x, y] });
          const u = F().unitAt(fl, x, y); if (u && u !== ctx.src && u.kind === 'monster') EG.addStatus(S, u, 'fear', 2, ev);
        }
        break;
    }
  };

  // 爆炎：3×3を炎上に、威力×2の炎。となりの油にも連鎖
  EG.explosion = function (S, x, y, ev, ctx) {
    const fl = S.floor;
    ev.push({ t: 'reaction', kind: 'explosion', at: [x, y], depth: ctx.depth });
    const tiles = area(x, y, 1).filter(([ax, ay]) => F().walkable(fl, ax, ay));
    const chain = [];
    for (const [ax, ay] of tiles) {
      const before = F().terrain(fl, ax, ay);
      F().setTerrain(fl, ax, ay, 'fire', EG.CONST.FIRE_TURNS);
      if (before === 'oil' && !(ax === x && ay === y)) chain.push([ax, ay]);
    }
    for (const [ax, ay] of tiles) {
      const u = F().unitAt(fl, ax, ay);
      if (u && !ctx.hit.has(u.id)) {
        ctx.hit.add(u.id);
        EG.hitUnit(S, ctx.src, u, { power: ctx.power * 2, el: 'fire', magic: true, poise: 30, fixed: 12 }, ev);
        if (u.hp > 0) EG.addStatus(S, u, 'burn', 2, ev);
      }
    }
    for (const [ax, ay] of chain) {
      if (ctx.depth + 1 > EG.CONST.CHAIN_MAX) { ev.push({ t: 'chainCap', at: [ax, ay] }); break; }
      EG.explosion(S, ax, ay, ev, Object.assign({}, ctx, { depth: ctx.depth + 1 }));
    }
  };

  // 感電：つながった水たまり全体（最大64マス）
  EG.electrocute = function (S, x, y, ev, ctx, kind) {
    kind = kind || 'water';
    const fl = S.floor, W = fl.w;
    const seen = new Set([y * W + x]); const q = [[x, y]]; const cells = [];
    while (q.length && cells.length < 64) {
      const [cx, cy] = q.shift(); cells.push([cx, cy]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy, k = ny * W + nx;
        if (seen.has(k) || F().terrain(fl, nx, ny) !== kind) continue;
        seen.add(k); q.push([nx, ny]);
      }
    }
    ev.push({ t: 'reaction', kind: kind === 'oil' ? 'sparkrun' : 'electrocute', at: [x, y], cells });
    for (const [cx, cy] of cells) {
      const u = F().unitAt(fl, cx, cy);
      if (u && !ctx.hit.has(u.id)) {
        ctx.hit.add(u.id);
        EG.hitUnit(S, ctx.src, u, { power: ctx.power * (kind === 'oil' ? 0.7 : 1), el: 'thunder', magic: true, poise: 20, fixed: 12 }, ev);
        if (u.hp > 0) EG.addStatus(S, u, 'shock', 1, ev);
      }
    }
  };

  // 時間で消える地形（1刻ごと）
  EG.tickTerrain = function (S, ev) {
    const fl = S.floor;
    for (let i = 0; i < fl.terrain.length; i++) {
      const t = fl.terrain[i];
      if (t !== 'fire' && t !== 'fog') continue;
      fl.tturn[i]--;
      if (fl.tturn[i] <= 0) fl.terrain[i] = t === 'fire' ? 'ash' : null;
    }
  };
})();
