// 対面戦のボット（釣り合いを測る用）。作成中
// うまい：予告のマスから無料の一歩で逃げ、ボスに当たる札を威力の順に使う。下手：逃げない・最初に当たる札を使う。
(function () {
  const EG = window.EG;
  EG.bot = EG.bot || {};
  const inTg = (S, x, y) => S.telegraphs.some(t => t.tiles.some(q => q[0] === x && q[1] === y));
  function tilesOf(S, p, c, d) { const r = EG.cardTiles(S, p, c, d); return Array.isArray(r) ? r : (r && r.tiles) || []; }

  // 1回の対面戦。S は対面戦を始めた状態
  EG.bot.playDuel = function (S, skill) {
    const p = EG.player(S); let rounds = 0;
    for (let guard = 0; guard < 600 && !S.over && !S.duel.done && rounds < 40; guard++) {
      const D = S.duel, b = EG.getUnit(S, D.boss); if (!b) break;
      const free = (x, y) => EG.F.walkable(S.floor, x, y) && !EG.F.unitAt(S.floor, x, y) && EG.F.terrain(S.floor, x, y) !== 'pit';
      if (skill && inTg(S, p.x, p.y)) {
        // よける：無料の一歩で出られれば出る。出られなければ、無料の一歩＋灯1の二歩目で出る（3×3の技）
        const opts = EG.DIRS.filter(([dx, dy]) => free(p.x + dx, p.y + dy) && !inTg(S, p.x + dx, p.y + dy));
        if (opts.length && (D.freeStep || D.energy >= 1)) { EG.duelAct(S, { type: 'move', dx: opts[0][0], dy: opts[0][1] }); continue; }
        if (D.freeStep && D.energy >= 1) {
          const two = EG.DIRS.find(([dx, dy]) => free(p.x + dx, p.y + dy) && EG.DIRS.some(([ex, ey]) => free(p.x + dx + ex, p.y + dy + ey) && !inTg(S, p.x + dx + ex, p.y + dy + ey)));
          if (two) { EG.duelAct(S, { type: 'move', dx: two[0], dy: two[1] }); continue; }
        }
        // よけきれない（部屋全体）：構えの札があれば先に使う（2026-12-21）
        if (!EG.hasStatus(p, 'guard') && !EG.hasStatus(p, 'mirror')) {
          const gi = p.hand.findIndex(cid => { const c = EG.CARDS[cid]; return c && (cid === 'c03' || cid === 'c45') && EG.duelCost(c) <= D.energy; });
          if (gi >= 0) { const ev = EG.duelAct(S, { type: 'card', slot: gi, dir: 0 }); if (ev.some(e => e.t === 'card')) continue; }
        }
      }
      const cu = D.copy && EG.getUnit(S, D.copy);
      let best = null;
      p.hand.forEach((cid, i) => {
        const c = EG.CARDS[cid]; if (EG.duelCost(c) > D.energy) return;
        for (let d = 0; d < 8; d++) {
          const tiles = tilesOf(S, p, c, d);
          const hitB = tiles.some(q => q[0] === b.x && q[1] === b.y), hitC = cu && tiles.some(q => q[0] === cu.x && q[1] === cu.y);
          const ward = EG.hasStatus(b, 'ward');
          let sc = hitC && ward ? (c.power || 40) + 60 : hitB ? (c.power || 40) * (ward ? 0.5 : 1) + 50 : hitC ? (c.power || 40) / 2 + 30 : (c.shape === 'self' && !c.power ? 15 : -1);
          if (!skill) sc = sc > 0 ? 1 : -1;
          if (!best || sc > best.sc) best = { i, d, sc };
          if (c.shape === 'self') break;
        }
      });
      if (best && best.sc > 0) {
        const ev = EG.duelAct(S, { type: 'card', slot: best.i, dir: best.d });
        if (!ev.some(e => e.t === 'card')) { EG.duelAct(S, { type: 'wait' }); rounds++; }
        continue;
      }
      if (D.freeStep && EG.F.cheb(p, b) > 1) {
        const dx = Math.sign(b.x - p.x), dy = Math.sign(b.y - p.y);
        if (!skill || !inTg(S, p.x + dx, p.y + dy)) { const ev = EG.duelAct(S, { type: 'move', dx, dy }); if (ev.some(e => e.t === 'moved')) continue; }
      }
      if (D.energy >= 1 && EG.F.cheb(p, b) === 1) { const ev = EG.duelAct(S, { type: 'move', dx: Math.sign(b.x - p.x), dy: Math.sign(b.y - p.y) }); if (ev.some(e => e.t === 'attack')) continue; }
      EG.duelAct(S, { type: 'wait' }); rounds++;
    }
    const b = EG.getUnit(S, S.duel.boss);
    return { win: !!S.duel.done, rounds, bossHp: b ? b.hp : 0, hp: EG.player(S).hp, phase: S.duel.phase + 1 };
  };

  // 章を通して（拠点つき）から、そのままボスへ。opts: {chapter, skill, seedBase}
  EG.bot.runBoss = function (n, opts) {
    opts = opts || {}; const skill = opts.skill == null ? 1 : opts.skill;
    let reach = 0, win = 0; const bossHp = [], rounds = [];
    for (let s = 1; s <= n; s++) {
      const S = EG.newGame(s * 97 + (opts.seedBase || 0), opts.chapter || 1, opts.difficulty);
      let f = 0, ok = true;
      if (!opts.direct) {
        for (; f < EG.CONST.FLOORS_PER_CHAPTER; f++) {
          if (f > 0) { EG.bot.editDeck(S, skill); S.layer++; S.floorNo++; EG.enterFloor(S, (S.seed + S.layer * 101) >>> 0); S.player.hp = S.player.hpMax; }
          if (EG.bot.playFloor(S, skill, {}) !== 'clear') { ok = false; break; }
        }
      }
      if (!ok) continue;
      reach++;
      EG.bot.editDeck(S, skill); S.floorNo++; S.player.hp = S.player.hpMax;
      EG.duelStart(S);
      const r = EG.bot.playDuel(S, skill);
      if (r.win) win++; bossHp.push(r.bossHp); rounds.push(r.rounds);
    }
    return { n, reach, win, winOfReach: reach ? Math.round(win / reach * 100) + '%' : '-', bossHpLeft: bossHp.join(','), rounds: rounds.join(',') };
  };
})();
