// 状態の形と、地図の小さな道具。描画は知らない。
(function () {
  const EG = window.EG = window.EG || {};
  // 8方向。向き(facing)はこの番号 0..7（0=上、時計回り）
  EG.DIRS = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
  EG.dirIndex = function (dx, dy) {
    for (let i = 0; i < 8; i++) if (EG.DIRS[i][0] === dx && EG.DIRS[i][1] === dy) return i;
    return -1;
  };
  // マスの種類
  EG.T = { WALL: 0, FLOOR: 1, STAIRS: 2 };

  const F = EG.F = {
    idx(fl, x, y) { return y * fl.w + x; },
    inb(fl, x, y) { return x >= 0 && y >= 0 && x < fl.w && y < fl.h; },
    tile(fl, x, y) { return F.inb(fl, x, y) ? fl.tiles[y * fl.w + x] : EG.T.WALL; },
    walkable(fl, x, y) { const t = F.tile(fl, x, y); return t === EG.T.FLOOR || t === EG.T.STAIRS; },
    terrain(fl, x, y) { return F.inb(fl, x, y) ? fl.terrain[y * fl.w + x] : null; },
    setTerrain(fl, x, y, kind, turns) {
      if (!F.walkable(fl, x, y)) return;
      const i = y * fl.w + x;
      fl.terrain[i] = kind || null;
      fl.tturn[i] = turns || 0;
    },
    unitAt(fl, x, y) {
      for (const u of fl.units) if (u.hp > 0 && u.x === x && u.y === y) return u;
      return null;
    },
    chestAt(fl, x, y) { return fl.chests.find(c => c.x === x && c.y === y && !c.opened) || null; },
    lightAt(fl, x, y) { return fl.lights.find(l => l.x === x && l.y === y) || null; },
    blocksMove(fl, x, y) { // 置物（宝箱・灯火台）は通れない
      return !!(F.chestAt(fl, x, y) || F.lightAt(fl, x, y) || (fl.curios && fl.curios.some(c => c.x === x && c.y === y)));
    },
    // 斜め移動は角を切らない（両隣の直交マスが壁でないこと）
    canStep(fl, x, y, dx, dy) {
      const nx = x + dx, ny = y + dy;
      if (!F.walkable(fl, nx, ny) || F.blocksMove(fl, nx, ny)) return false;
      if (dx !== 0 && dy !== 0) {
        if (!F.walkable(fl, x + dx, y) || !F.walkable(fl, x, y + dy)) return false;
      }
      return true;
    },
    cheb(a, b) { return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)); },
  };

  EG.getUnit = function (S, id) {
    if (!S.floor) return null;
    return S.floor.units.find(u => u.id === id) || null;
  };
  EG.player = function (S) { return EG.getUnit(S, 'p'); };

  EG.makePlayer = function () {
    const P = EG.CONST.PLAYER;
    return {
      id: 'p', kind: 'player', side: 'tower', name: 'レン', x: 0, y: 0, facing: 4,
      hp: P.hp, hpMax: P.hp, atk: P.atk, def: P.def, mag: P.mag, res: P.res, spd: P.spd,
      ap: 100, poise: P.poise, poiseMax: P.poise, tags: [], r: {}, status: [],
      hand: [], deck: [], discard: [],
      owned: EG.START_DECK.slice(), deckList: EG.START_DECK.slice(), // 持っている札／デッキ（12〜20枚）
    };
  };

  EG.makeEnemy = function (S, id, x, y, uid) {
    const d = EG.ENEMIES[id];
    const df = EG.DIFFICULTY[S.difficulty || 'normal'];
    const cyc = 1 + 0.15 * Math.max(0, (S.cycle || 1) - 1); // 2周目からは敵が少し強い
    const hp = Math.round(d.hp * df.enemyHp * cyc);
    return {
      id: uid, kind: 'monster', side: 'intruder', data: id, name: d.name, x, y, facing: 4,
      hp, hpMax: hp, atk: Math.round(d.atk * df.enemyAtk), def: d.def, mag: Math.round(d.mag * df.enemyAtk), res: d.res,
      spd: d.spd, ap: EG.rng.int(S, 0, 99), poise: d.poise, poiseMax: d.poise, tags: d.tags.slice(), r: Object.assign({}, d.r),
      status: [], ai: d.ai, alert: false, last: null, cast: 0, cd: 0,
    };
  };

  // 置き物（氷柱・岩柱・写し身・聖油の壺）。kind:'obstacle' は手番を持たない
  EG.makeObstacle = function (S, sub, x, y, o) {
    o = o || {};
    const hp = o.hp || 1;
    return Object.assign({ id: 'o' + (S.nextUid++), kind: 'obstacle', sub, side: o.side || 'neutral', name: o.name || sub, x, y, facing: 4, hp, hpMax: hp, atk: 0, def: o.def || 0, mag: 0, res: 0, spd: 0, ap: -1e9, poise: 99, poiseMax: 99, tags: [sub], r: o.r || {}, status: [] },
      o.life != null ? { life: o.life } : {}, o.taunt ? { taunt: true } : {}, o.onDeath ? { onDeath: o.onDeath } : {});
  };

  // 新しいゲーム
  EG.newGame = function (seed, chapter, difficulty) {
    const S = {
      version: 1, seed: seed >>> 0, rng: (seed * 2654435761) >>> 0, chapter: chapter || 1, layer: 1, floorNo: 1,
      difficulty: difficulty || 'normal', turn: 0, tick: 0, over: false, nextUid: 1,
      balance: { value: 0, pending: 0 },
      player: null, floor: null, telegraphs: [], log: [],
      inv: { echo: 0, materials: {}, items: { i01: 1 } },
    };
    const p = EG.makePlayer();
    S.player = p;
    EG.enterFloor(S, (seed + 1) >>> 0);
    return S;
  };

  // フロアに入る（プレイヤーは S.player を持ち越す）
  EG.enterFloor = function (S, floorSeed) {
    const fl = EG.generateFloor(floorSeed, S.chapter);
    S.floor = fl;
    S.telegraphs = [];
    S.turn = 0;
    const p = S.player;
    p.x = fl.start.x; p.y = fl.start.y; p.ap = 100; p.status = []; p.poise=p.poiseMax; p.begun=false;
    // 手札が空なら引く（デッキはフロアをまたいで持ち越す）
    fl.units.unshift(p);
    // 敵を置く
    if (S.prevRen && S.chapter === 5 && fl.spawns.length) fl.spawns[fl.spawns.length - 1].id = 'm24'; // 侵食の結末の後の周：前の周のレンが最上天蓋をさまよう（設計08）
    // 通常の初周は、部屋に入る度に囲まれないよう同じ部屋の初期配置を段階的に増やす。
    const limit=S.difficulty==='normal' && (S.cycle||1)===1
      ? (S.chapter===1 ? (S.floorNo<=2?1:2) : S.chapter===2?2:3) : Infinity;
    const counts=new Map();
    for (const sp of fl.spawns) {
      if(Number.isFinite(limit)){
        const room=fl.rooms.find(r=>sp.x>=r.x&&sp.y>=r.y&&sp.x<r.x+r.w&&sp.y<r.y+r.h);
        if(room){
          const n=counts.get(room)||0;
          if(n>=limit)continue;
          counts.set(room,n+1);
        }
      }
      const e = EG.makeEnemy(S, sp.id, sp.x, sp.y, 'e' + (S.nextUid++));
      if(Number.isFinite(limit)){
        if(S.chapter===1)e.spd=Math.max(1,Math.round(e.spd*0.9));
        if(S.stageFalls){
          const scale=1-0.1*S.stageFalls;
          e.atk=Math.round(e.atk*scale); e.mag=Math.round(e.mag*scale);
        }
      }
      fl.units.push(e);
    }
    for (const pt of (fl.pots || [])) fl.units.push(EG.makeObstacle(S, 'pot', pt.x, pt.y, { name: '聖油の壺', hp: 1, onDeath: { terrain: 'oil', area: 1 } })); // 2章（案100）
    delete fl.spawns;
    EG.resetPiles(S, p); // 層の始め＝周の始めに、デッキから山札を組み直す
    EG.computeVisible(S);
  };
})();

// 通しの記録（段6）：遊んだ時間・倒した数・倒れた数・視察・封護など。S.stats に貯める
(function () {
  const EG = window.EG;
  EG.stat = function (S, k, n) { if (!S) return; S.stats = S.stats || {}; S.stats[k] = (S.stats[k] || 0) + (n == null ? 1 : n); };
})();
