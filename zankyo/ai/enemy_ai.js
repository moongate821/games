// 敵の動き（設計\04の6章）。決めた行動は必ず resolveAction に渡す。
(function () {
  const EG = window.EG = window.EG || {};
  const F = () => EG.F;

  function avoidFn(S, u) {
    const fl = S.floor;
    const reckless = u.ai === 'chaser' && u.hp > u.hpMax * 0.6;
    return (x, y) => {
      const t = F().terrain(fl, x, y);
      if (t === 'fire' || t === 'poison') return reckless ? 1 : 12;
      if (t === 'pit') return 12;
      // 予告されたマスは避ける
      if (S.telegraphs.some(tg => tg.owner !== u.id && tg.tiles.some(([a, b]) => a === x && b === y))) return 6;
      return 0;
    };
  }

  function stepToward(S, u, tx, ty, ev) {
    const st = EG.pathStep(S.floor, u.x, u.y, tx, ty, { self: u.id, avoid: avoidFn(S, u), maxNodes: 900 });
    if (!st) return false;
    const r = EG.resolveAction(S, { actor: u.id, type: 'move', dx: st.dx, dy: st.dy });
    ev.push(...r);
    return !r.some(e => e.t === 'rejected');
  }

  function stepAway(S, u, from, ev) {
    let best = null, bd = F().cheb(u, from);
    for (const [dx, dy] of EG.DIRS) {
      const nx = u.x + dx, ny = u.y + dy;
      if (!F().canStep(S.floor, u.x, u.y, dx, dy) || F().unitAt(S.floor, nx, ny)) continue;
      const d = Math.max(Math.abs(nx - from.x), Math.abs(ny - from.y));
      if (d > bd) { bd = d; best = [dx, dy]; }
    }
    if (!best) return false;
    ev.push(...EG.resolveAction(S, { actor: u.id, type: 'move', dx: best[0], dy: best[1] }));
    return true;
  }

  function wait(S, u, ev) { ev.push(...EG.resolveAction(S, { actor: u.id, type: 'wait' })); }

  EG.enemyAct = function (S, u, ev) {
    const p = EG.player(S);
    if (!p || p.hp <= 0) { u.ap -= 100; return; }
    // 気づく：プレイヤーから見えている、または近い
    const dist = F().cheb(u, p);
    if (EG.isVisible(S, u.x, u.y) || dist <= EG.CONST.NOTICE_DIST) {
      if (!u.alert) ev.push({ t: 'notice', id: u.id, at: [u.x, u.y] });
      u.alert = true; u.last = { x: p.x, y: p.y };
    }
    const fear = EG.hasStatus(u, 'fear');
    if (fear) { if (!stepAway(S, u, p, ev)) wait(S, u, ev); return; }
    // 写し身（レンの置いた身代わり）が近ければ、そちらを狙う
    const decoy = u.alert && S.floor.units.find(o => o.taunt && o.hp > 0 && F().cheb(o, u) <= 4);
    if (decoy) {
      if (F().cheb(decoy, u) === 1) ev.push(...EG.resolveAction(S, { actor: u.id, type: 'attack', target: decoy.id }));
      else if (!stepToward(S, u, decoy.x, decoy.y, ev)) wait(S, u, ev);
      return;
    }

    if (u.ai === 'caster') return casterAct(S, u, p, dist, ev);
    if (u.ai === 'eye') return eyeAct(S, u, p, dist, ev);
    if (['spitter', 'archer', 'warden', 'hound', 'mudder', 'stomper', 'scribe'].includes(u.ai)) { if (telegraphAct(S, u, p, dist, ev)) return; }
    if (u.ai === 'spitter' || u.ai === 'archer' || u.ai === 'mudder' || u.ai === 'scribe') { // 離れて撃つ型：近すぎたら下がる
      if (!u.alert) { wait(S, u, ev); return; }
      if (dist < 3) { if (!stepAway(S, u, p, ev)) { if (dist === 1) ev.push(...EG.resolveAction(S, { actor: u.id, type: 'attack', target: 'p' })); else wait(S, u, ev); } return; }
      if (!stepToward(S, u, p.x, p.y, ev)) wait(S, u, ev);
      return;
    }
    if (u.ai === 'guard' && dist > 1) { wait(S, u, ev); return; } // 番兵は持ち場を離れない

    if (!u.alert) {
      // うろつく（部屋の中を少し）
      if (EG.rng.chance(S, 0.5)) {
        const [dx, dy] = EG.rng.pick(S, EG.DIRS);
        if (F().canStep(S.floor, u.x, u.y, dx, dy) && !F().unitAt(S.floor, u.x + dx, u.y + dy) && S.floor.room[(u.y + dy) * S.floor.w + u.x + dx] === S.floor.room[u.y * S.floor.w + u.x]) {
          ev.push(...EG.resolveAction(S, { actor: u.id, type: 'move', dx, dy }));
          return;
        }
      }
      wait(S, u, ev); return;
    }
    // 隣なら殴る（斜めの角は切らない）
    if (dist === 1 && F().canStep(S.floor, u.x, u.y, Math.sign(p.x - u.x), Math.sign(p.y - u.y)) || (dist === 1 && (p.x === u.x || p.y === u.y))) {
      ev.push(...EG.resolveAction(S, { actor: u.id, type: 'attack', target: 'p' }));
      return;
    }
    const tgt = EG.isVisible(S, u.x, u.y) ? p : (u.last || p);
    if (!stepToward(S, u, tgt.x, tgt.y, ev)) wait(S, u, ev);
    if (u.last && u.x === u.last.x && u.y === u.last.y && !EG.isVisible(S, u.x, u.y)) u.alert = false;
  };

  // 油壺の小人：油の予告 → 油 → 火の予告 → 点火（設計\04の6章 caster。予告は1手番前）
  function casterAct(S, u, p, dist, ev) {
    if (!u.alert) { wait(S, u, ev); return; }
    const mine = S.telegraphs.find(tg => tg.owner === u.id);
    if (mine) { // 予告していたことを実行
      ev.push(...EG.resolveAction(S, { actor: u.id, type: 'skill', skill: mine.kind }));
      return;
    }
    if (u.cd > 0) {
      u.cd--;
      if (dist < 3) { if (!stepAway(S, u, p, ev)) wait(S, u, ev); }
      else if (dist > 5) { if (!stepToward(S, u, p.x, p.y, ev)) wait(S, u, ev); }
      else wait(S, u, ev);
      return;
    }
    if (dist > 5 || !EG.isVisible(S, u.x, u.y)) { if (!stepToward(S, u, p.x, p.y, ev)) wait(S, u, ev); return; }
    const onOil = F().terrain(S.floor, p.x, p.y) === 'oil';
    if (onOil) {
      S.telegraphs.push({ owner: u.id, kind: 'spark', tiles: [[p.x, p.y]] });
      ev.push({ t: 'telegraph', id: u.id, kind: 'spark', at: [p.x, p.y] });
    } else {
      const tiles = EG.area(p.x, p.y, 1).filter(([x, y]) => F().walkable(S.floor, x, y));
      S.telegraphs.push({ owner: u.id, kind: 'oil', tiles });
      ev.push({ t: 'telegraph', id: u.id, kind: 'oil', at: [p.x, p.y] });
    }
    wait(S, u, ev);
  }

  // 呪いの目（案100 #45）：動かない。見えている間、レンに呪い（回復が半分）
  function eyeAct(S, u, p, dist, ev) {
    if (dist === 1) { ev.push(...EG.resolveAction(S, { actor: u.id, type: 'attack', target: 'p' })); return; }
    if (u.cd > 0) { u.cd--; wait(S, u, ev); return; }
    if (u.alert && EG.isVisible(S, u.x, u.y) && dist <= 6) {
      ev.push({ t: 'gaze', id: u.id, from: [u.x, u.y], to: [p.x, p.y], at: [p.x, p.y] });
      EG.addStatus(S, p, 'curse', 3, ev); u.cd = 2;
    }
    wait(S, u, ev);
  }

  // 記憶の裁断の列：レンのいる横一列か縦一列（壁まで、片側7マス）
  function shredLine(S, p, vertical) {
    const fl = S.floor, out = [[p.x, p.y]], [dx, dy] = vertical ? [0, 1] : [1, 0];
    for (const s of [1, -1]) { let x = p.x, y = p.y; for (let i = 0; i < 7; i++) { x += dx * s; y += dy * s; if (!F().walkable(fl, x, y)) break; out.push([x, y]); } }
    return out;
  }

  // 直線（縦・横・斜め）にレンがいて、間に壁が無いか。あればそのマスの列を返す
  function lineTo(S, u, p, maxLen) {
    const dx = p.x - u.x, dy = p.y - u.y;
    if (!(dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy))) return null;
    const sx = Math.sign(dx), sy = Math.sign(dy), n = Math.max(Math.abs(dx), Math.abs(dy));
    if (n < 1 || n > maxLen) return null;
    const tiles = []; let x = u.x, y = u.y;
    for (let i = 0; i < maxLen; i++) {
      if (!F().canStep(S.floor, x, y, sx, sy)) break;
      x += sx; y += sy; tiles.push([x, y]);
      if (i + 1 < n && F().unitAt(S.floor, x, y)) return null; // 間に誰かいる
    }
    return tiles.length >= n ? tiles : null;
  }

  // 予告してから撃つ敵（案100：腐れ吐き・骨の射手・鎖の看守・秤の番犬）。予告したら true
  function telegraphAct(S, u, p, dist, ev) {
    if (!u.alert) return false;
    const mine = S.telegraphs.find(tg => tg.owner === u.id);
    if (mine) { // 予告の後は、レンが必ず1回動ける（速い敵でも、同じ間合いのうちには撃たない）
      if (S.turn <= mine.turn) { wait(S, u, ev); return true; }
      ev.push(...EG.resolveAction(S, { actor: u.id, type: 'skill', skill: mine.kind })); return true;
    }
    if (u.ai === 'hound') { // 番犬の咆哮（案100 #110）：近くの魔物が猛る
      if (u.roarCd > 0) u.roarCd--;
      else if (S.floor.units.some(o => o !== u && o.kind === 'monster' && o.hp > 0 && F().cheb(o, u) <= 3)) {
        ev.push({ t: 'roar', id: u.id, at: [u.x, u.y] });
        for (const o of S.floor.units) if (o !== u && o.kind === 'monster' && o.hp > 0 && F().cheb(o, u) <= 3) EG.addStatus(S, o, 'rage', 4, ev);
        u.roarCd = 6; wait(S, u, ev); return true;
      }
    }
    if (u.cd > 0) { u.cd--; return false; }
    if (!EG.isVisible(S, u.x, u.y)) return false;
    let plan = null;
    const bl = EG.hasStatus(u, 'blind') ? 1 : 0; // 目くらみ：届く距離−1
    if (u.ai === 'mudder' && dist >= 2 && dist <= 5 - bl) plan = { kind: 'mud', tiles: EG.area(p.x, p.y, 1).filter(([x, y]) => F().walkable(S.floor, x, y)) };
    if (u.ai === 'stomper' && dist <= 2) plan = { kind: 'stomp', tiles: EG.area(u.x, u.y, 2).filter(([x, y]) => (x !== u.x || y !== u.y) && F().walkable(S.floor, x, y)) };
    if (u.ai === 'scribe' && dist <= 6 - bl) plan = { kind: 'shred', tiles: shredLine(S, p, (u.shredN || 0) % 2 === 1) };
    if (u.ai === 'spitter' && dist >= 2 && dist <= 5 - bl) plan = { kind: 'spit', tiles: EG.area(p.x, p.y, 1).filter(([x, y]) => F().walkable(S.floor, x, y)) };
    if (u.ai === 'archer' && dist >= 2) { const t = lineTo(S, u, p, 6 - bl); if (t) plan = { kind: 'volley', tiles: t }; }
    if (u.ai === 'warden' && dist >= 2 && dist <= 4 - bl) { const t = lineTo(S, u, p, 4 - bl); if (t) plan = { kind: 'chain', tiles: t }; }
    if (u.ai === 'hound' && dist >= 1 && dist <= 4 - bl) plan = { kind: 'rite', tiles: EG.area(p.x, p.y, 1).filter(([x, y]) => F().walkable(S.floor, x, y)) }; // 逆さの陣
    if (!plan) return false;
    S.telegraphs.push({ owner: u.id, kind: plan.kind, tiles: plan.tiles, turn: S.turn });
    ev.push({ t: 'telegraph', id: u.id, kind: plan.kind, at: [p.x, p.y], from: [u.x, u.y], tiles: plan.tiles });
    wait(S, u, ev);
    return true;
  }

  // 敵の技（resolveAction の 'skill' から呼ばれる）
  EG.enemySkill = function (S, u, a, ev) {
    const tg = S.telegraphs.find(t => t.owner === u.id && t.kind === a.skill);
    if (!tg) { ev.push({ t: 'rejected', why: '予告なし' }); return false; }
    S.telegraphs = S.telegraphs.filter(t => t !== tg);
    if (a.skill === 'oil') {
      ev.push({ t: 'skill', id: u.id, name: '油を撒く' });
      for (const [x, y] of tg.tiles) EG.putTerrain(S, x, y, 'oil', ev, { src: u, power: 60 });
      u.cd = 1;
    } else if (a.skill === 'spark') {
      ev.push({ t: 'skill', id: u.id, name: '火口' });
      const [x, y] = tg.tiles[0];
      const v = F().unitAt(S.floor, x, y);
      if (v) EG.hitUnit(S, u, v, { power: 40, el: 'fire', magic: true, noSide: true }, ev);
      EG.applyElement(S, x, y, 'fire', ev, { src: u, power: 60, depth: 0, hit: new Set() });
      u.cd = 3;
    } else if (a.skill === 'spit') { // 腐った吐瀉：毒の沼＋小さな打撃
      ev.push({ t: 'skill', id: u.id, name: '腐った吐瀉', kind: 'spit', from: [u.x, u.y], tiles: tg.tiles });
      for (const [x, y] of tg.tiles) { const v = F().unitAt(S.floor, x, y); if (v && v.kind === 'player') EG.hitUnit(S, u, v, { power: 45, magic: true, noSide: true }, ev); }
      for (const [x, y] of tg.tiles) if (!F().terrain(S.floor, x, y) || F().terrain(S.floor, x, y) === 'ash') EG.putTerrain(S, x, y, 'poison', ev);
      u.cd = 2;
    } else if (a.skill === 'volley') { // 骨の散弾：列の最初に当たった体へ。近いほど痛い
      ev.push({ t: 'skill', id: u.id, name: '骨の散弾', kind: 'volley', from: [u.x, u.y], tiles: tg.tiles });
      for (const [x, y] of tg.tiles) {
        const v = F().unitAt(S.floor, x, y); if (!v) continue;
        const d = F().cheb(u, v);
        EG.hitUnit(S, u, v, { power: Math.max(40, 110 - d * 15), poise: 10 }, ev);
        if (v.hp > 0 && d <= 1) EG.addStatus(S, v, 'bleed', 2, ev);
        break;
      }
      u.cd = 1;
    } else if (a.skill === 'chain') { // 鎖の鞭：まだ列の上にいれば、隣へ引き寄せて打つ
      ev.push({ t: 'skill', id: u.id, name: '鎖の鞭', kind: 'chain', from: [u.x, u.y], tiles: tg.tiles });
      const p = EG.player(S);
      if (p && tg.tiles.some(([x, y]) => x === p.x && y === p.y)) {
        const sx = Math.sign(p.x - u.x), sy = Math.sign(p.y - u.y);
        let moved = 0;
        while (F().cheb(p, u) > 1) { const nx = p.x - sx, ny = p.y - sy; if (!F().walkable(S.floor, nx, ny) || F().blocksMove(S.floor, nx, ny) || F().unitAt(S.floor, nx, ny)) break; const from = [p.x, p.y]; p.x = nx; p.y = ny; moved++; ev.push({ t: 'moved', id: p.id, from, to: [p.x, p.y], pulled: true }); }
        ev.push({ t: 'pulled', id: p.id, n: moved, at: [p.x, p.y], by: u.id });
        EG.hitUnit(S, u, p, { power: 60, poise: 15, noSide: true }, ev);
      }
      u.cd = 3;
    } else if (a.skill === 'mud') { // 泥の塊：泥濘＋泥まみれ（遠くへの札が使えない）
      ev.push({ t: 'skill', id: u.id, name: '泥の塊', kind: 'mud', from: [u.x, u.y], tiles: tg.tiles });
      for (const [x, y] of tg.tiles) { const v = F().unitAt(S.floor, x, y); if (v && v.kind === 'player') { EG.hitUnit(S, u, v, { power: 40, magic: true, noSide: true }, ev); if (v.hp > 0) EG.addStatus(S, v, 'mired', 2, ev); } }
      for (const [x, y] of tg.tiles) if (!F().terrain(S.floor, x, y) || F().terrain(S.floor, x, y) === 'ash') EG.putTerrain(S, x, y, 'mud', ev);
      u.cd = 2;
    } else if (a.skill === 'stomp') { // 踏み鳴らし：まわり2マス。構えを貫く
      ev.push({ t: 'skill', id: u.id, name: '踏み鳴らし', kind: 'stomp', from: [u.x, u.y], tiles: tg.tiles });
      for (const [x, y] of tg.tiles) { const v = F().unitAt(S.floor, x, y); if (v && v.side !== u.side && v.kind !== 'obstacle') { EG.removeStatus(v, 'guard'); EG.removeStatus(v, 'mirror'); EG.hitUnit(S, u, v, { power: 70, poise: 20, noSide: true, pierceGuard: true }, ev); } }
      u.cd = 3;
    } else if (a.skill === 'shred') { // 記憶の裁断：一列を斬る。3回続けて（横・縦・横）予告する
      ev.push({ t: 'skill', id: u.id, name: '記憶の裁断', kind: 'shred', from: [u.x, u.y], tiles: tg.tiles });
      for (const [x, y] of tg.tiles) { const v = F().unitAt(S.floor, x, y); if (v && v.side !== u.side && v.kind !== 'obstacle') EG.hitUnit(S, u, v, { power: 80, magic: true, poise: 15, noSide: true }, ev); }
      u.shredN = (u.shredN || 0) + 1; u.cd = u.shredN % 3 === 0 ? 3 : 0;
    } else if (a.skill === 'rite') { // 逆さの陣：黒い札が並び、赤黒い柱が落ちる
      ev.push({ t: 'skill', id: u.id, name: '逆さの陣', kind: 'rite', from: [u.x, u.y], tiles: tg.tiles });
      for (const [x, y] of tg.tiles) { const v = F().unitAt(S.floor, x, y); if (v && v.side !== u.side) EG.hitUnit(S, u, v, { power: 110, poise: 25, noSide: true }, ev); }
      u.cd = 4;
    }
    return true;
  };
})();
