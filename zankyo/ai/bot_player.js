// 自動プレイヤー（設計\11の5章）。①を遊び、報酬を選び、拠点でデッキを組む。釣り合いの調整に使う。
// skill: 1=うまい（手札の札を複製の上で試し撃ちして一番よい手を選ぶ）／0.4=下手（目についた札を使う・時々判断を誤る）
(function () {
  const EG = window.EG = window.EG || {};
  const F = () => EG.F;

  function clone(S) { return EG.save.deserialize(EG.save.serialize(S)); }

  // 試し撃ちの点数：敵へのダメージ＋倒した数×25＋崩し×6−自分の被害×2.5（敵の番の反撃まで含めて1手先を読む）
  function scoreAction(S, act, keep) {
    const C = clone(S);
    const hp0 = C.player.hp;
    const ev = EG.playerAct(C, Object.assign({ actor: 'p' }, act));
    if (C.over) return -500;
    if (ev.some(e => e.t === 'rejected')) return -999;
    let sc = 0;
    for (const e of ev) {
      if (e.t === 'damage' && e.id !== 'p' && !String(e.id).startsWith('o')) sc += e.amount;
      if (e.t === 'died' && e.id !== 'p' && !String(e.id).startsWith('o')) sc += 25;
      if (e.t === 'broken' && e.id !== 'p') sc += 6;
      if (e.t === 'status' && e.id !== 'p' && (e.add === 'freeze' || e.add === 'shock')) sc += 5;
    }
    sc -= Math.max(0, hp0 - C.player.hp) * 2.5;
    // 引き寄せ：引いた敵を次の一撃で背後から叩ける
    if (ev.some(e => e.t === 'pulled' && e.n > 0)) sc += 8;
    if (keep) keep.C = C;
    return sc;
  }

  // 2手先読み（うまいボット）：上位の候補だけ、その後の自分の一番よい手（攻撃だけ）を半分の重みで足す
  function followUp(C) {
    const p = EG.player(C); if (!p || C.over) return 0;
    const foes = C.floor.units.filter(u => u !== p && u.side !== 'tower' && u.hp > 0 && u.kind !== 'obstacle' && EG.F.cheb(u, p) <= 5);
    if (!foes.length) return 0;
    let bs = 0;
    for (const u of foes) if (EG.F.cheb(u, p) === 1) bs = Math.max(bs, scoreAction(C, { type: 'move', dx: Math.sign(u.x - p.x), dy: Math.sign(u.y - p.y) }));
    p.hand.forEach((cid, slot) => { const c = EG.CARDS[cid]; if (!(c.power > 0) || c.shape === 'self') return; for (let d = 0; d < 8; d++) { const tg = EG.cardTiles(C, p, c, d); if (!tg.tiles.some(([x, y]) => foes.some(f => f.x === x && f.y === y))) continue; bs = Math.max(bs, scoreAction(C, { type: 'card', slot, dir: d })); } });
    return bs;
  }

  function goodTurn(S) {
    const p = EG.player(S), fl = S.floor;
    const foes = fl.units.filter(u => u !== p && u.side !== 'tower' && u.hp > 0 && u.kind !== 'obstacle');
    const near = foes.filter(u => F().cheb(u, p) <= 5);
    const adjN = foes.filter(u => F().cheb(u, p) === 1).length;
    if (p.hp < p.hpMax * 0.35 && S.inv.items.i01 > 0) return { type: 'item', item: 'i01' };
    // 予告されたマスから逃げる
    const danger = (x, y) => S.telegraphs.some(tg => tg.tiles.some(([a, b]) => a === x && b === y));
    if (danger(p.x, p.y)) for (const [dx, dy] of EG.DIRS) if (F().canStep(fl, p.x, p.y, dx, dy) && !F().unitAt(fl, p.x + dx, p.y + dy) && !danger(p.x + dx, p.y + dy)) return { type: 'move', dx, dy };
    if (near.length) {
      let best = null, bs = -1e9; const cands = [];
      const consider = (act, bonus) => { const k = {}; const s = scoreAction(S, act, k) + (bonus || 0); cands.push({ act, s, C: k.C }); if (s > bs) { bs = s; best = act; } };
      // 位置取り：その場で待つ・8方向へ動く（下がる・回りこむ）も同じ物差しで比べる
      const close = foes.some(u => F().cheb(u, p) <= 2);
      if (close) consider({ type: 'wait' }, -2);
      if (close) for (const [dx, dy] of EG.DIRS) if (F().canStep(fl, p.x, p.y, dx, dy) && !F().unitAt(fl, p.x + dx, p.y + dy)) consider({ type: 'move', dx, dy }, -1);
      // ふつうの攻撃
      for (const u of foes) if (F().cheb(u, p) === 1) consider({ type: 'move', dx: Math.sign(u.x - p.x), dy: Math.sign(u.y - p.y) });
      p.hand.forEach((cid, slot) => {
        const c = EG.CARDS[cid];
        if (c.shape === 'self' || c.shape === 'around' || c.shape === 'sight') {
          // 守り・山札の札は状況で点数をつける
          let b = 0;
          if (c.fx.some(f => f.id === 'mirror')) b = adjN >= 2 ? 30 : adjN === 1 ? 10 : 0;
          else if (c.fx.some(f => f.id === 'guard')) b = adjN >= 2 ? 14 : 0;
          else if (c.fx.some(f => f.t === 'refresh')) b = p.hand.filter(h => EG.CARDS[h].power > 0).length <= 1 ? 9 : 0;
          else if (c.fx.some(f => f.t === 'recall')) b = p.discard.length && EG.CARDS[p.discard[p.discard.length - 1]].power >= 120 ? 7 : 0;
          else if (c.fx.some(f => f.t === 'step')) b = 0;
          consider({ type: 'card', slot, dir: p.facing }, b);
          return;
        }
        for (let d = 0; d < 8; d++) consider({ type: 'card', slot, dir: d });
      });
      // 2手先：上位4つを読み直す（倒した・大きく減らした手の次の一手まで）
      if (EG.bot.lookahead !== false && cands.length > 1) {
        cands.sort((a, b) => b.s - a.s);
        // 位置取りの札（引き寄せ・背後取りなど）は1手目の点が低くても、次の一撃と合わせて読む（2026-12-21：上位4つに入らず、ほとんど使われなかった）
        const pos = []; for (const c of cands) { if (c.act.type !== 'card' || c.s <= -500) continue; const cd = EG.CARDS[p.hand[c.act.slot]]; if (cd && cd.role === 'position' && !pos.some(q => q.act.slot === c.act.slot)) pos.push(c); }
        const look = cands.slice(0, 4).concat(pos.filter(c => cands.indexOf(c) >= 4));
        for (const c of look) { if (c.s <= -500 || !c.C) continue; const t = c.s + 0.5 * followUp(c.C); if (!c.done) { c.t = t; } }
        const top = look.filter(c => c.t != null).sort((a, b) => b.t - a.t)[0];
        if (top) { best = top.act; bs = Math.max(bs, top.s); }
      }
      // 何もしないより良い手が無く、敵が離れているなら道を進む
      if (best && (close || bs > 0)) return best;
    }
    // 道：見えている警戒中の敵へ（近ければ）、いなければ宝箱・灯火・出口
    const vis = foes.filter(u => EG.isVisible(S, u.x, u.y) && u.alert && u.kind !== 'obstacle').sort((a, b) => F().cheb(a, p) - F().cheb(b, p))[0];
    let tgt = vis && F().cheb(vis, p) <= 5 ? vis : null;
    if (!tgt) {
      const ch = fl.chests.filter(c => !c.opened && fl.seen[c.y * fl.w + c.x]).sort((a, b) => F().cheb(a, p) - F().cheb(b, p))[0];
      const li = fl.lights.filter(l => !l.lit && fl.seen[l.y * fl.w + l.x] && p.hp < p.hpMax * 0.8)[0];
      tgt = li || ch || fl.stairs;
    }
    // 人は燃えている床を避けて通る（2026-12-20：避けないボットが2章で炎上の被害ばかり受けていた）
    const avoid = (x, y) => { const t = F().terrain(fl, x, y); return t === 'fire' ? 12 : 0; };
    let st = EG.pathStep(fl, p.x, p.y, tgt.x, tgt.y, { self: 'p', toBlocked: true, maxNodes: 4000, avoid });
    if (!st && tgt !== fl.stairs) st = EG.pathStep(fl, p.x, p.y, fl.stairs.x, fl.stairs.y, { self: 'p', avoid });
    return st ? { type: 'move', dx: st.dx, dy: st.dy } : { type: 'wait' };
  }

  function poorTurn(S, skill) {
    const p = EG.player(S), fl = S.floor;
    const foes = fl.units.filter(u => u !== p && u.side !== 'tower' && u.hp > 0 && u.kind !== 'obstacle');
    const lazy = () => EG.rng.next({ rng: (S.turn * 7919 + S.seed) >>> 0 }) > skill;
    if (p.hp < p.hpMax * 0.25 && S.inv.items.i01 > 0 && !lazy()) return { type: 'item', item: 'i01' };
    // 初めての人も赤い予告は半分くらい気づいてよける（測りの道具として、下手すぎないように）
    const danger = (x, y) => S.telegraphs.some(tg => tg.tiles.some(([a, b]) => a === x && b === y));
    if (danger(p.x, p.y) && !lazy() && !lazy()) for (const [dx, dy] of EG.DIRS) if (F().canStep(fl, p.x, p.y, dx, dy) && !F().unitAt(fl, p.x + dx, p.y + dy) && !danger(p.x + dx, p.y + dy)) return { type: 'move', dx, dy };
    const adj = foes.filter(u => F().cheb(u, p) === 1)[0];
    if (adj) {
      const d = EG.dirIndex(Math.sign(adj.x - p.x), Math.sign(adj.y - p.y));
      const s = p.hand.findIndex(c => EG.CARDS[c].shape === 'adj' && EG.CARDS[c].power > 0);
      if (s >= 0 && !lazy()) return { type: 'card', slot: s, dir: d };
      return { type: 'move', dx: Math.sign(adj.x - p.x), dy: Math.sign(adj.y - p.y) };
    }
    if (!lazy()) for (let s = 0; s < p.hand.length; s++) {
      const c = EG.CARDS[p.hand[s]]; if (c.shape !== 'line' || !(c.power > 0)) continue;
      for (let d = 0; d < 8; d++) { const tg = EG.cardTiles(S, p, c, d); if (tg.tiles.some(([x, y]) => { const u = F().unitAt(fl, x, y); return u && u !== p; })) return { type: 'card', slot: s, dir: d }; }
    }
    const vis = foes.filter(u => EG.isVisible(S, u.x, u.y) && u.alert).sort((a, b) => F().cheb(a, p) - F().cheb(b, p))[0];
    // 見えている宝箱は開けに行く（初めての人はたいてい開ける）
    const chest = fl.chests.filter(c => !c.opened && fl.seen[c.y * fl.w + c.x] && F().cheb(c, p) <= 8)[0];
    const tgt = vis && F().cheb(vis, p) <= 4 ? vis : chest || fl.stairs;
    let st = EG.pathStep(fl, p.x, p.y, tgt.x, tgt.y, { self: 'p', toBlocked: true });
    if (!st && tgt !== fl.stairs) st = EG.pathStep(fl, p.x, p.y, fl.stairs.x, fl.stairs.y, { self: 'p' });
    return st ? { type: 'move', dx: st.dx, dy: st.dy } : { type: 'wait' };
  }

  EG.bot = {
    turn(S, skill) { skill = skill == null ? 1 : skill; return skill >= 0.75 ? goodTurn(S) : poorTurn(S, skill); },
    // 報酬：うまいボットは攻め・位置取りを好み、デッキが18枚を超えたら選ばない。下手は1枚目を取る
    chooseReward(S, offers, skill) {
      if (skill < 0.75) return 0;
      if (S.player.deckList.length >= 18) return -1;
      const pref = { attack: 3, position: 3, combo: 2, control: 2, defense: 1, deck: 1 };
      let bi = 0, bv = -1; offers.forEach((id, i) => { const c = EG.CARDS[id]; const v = (pref[c.role] || 1) + c.rarity; if (v > bv) { bv = v; bi = i; } });
      return bi;
    },
    // 拠点：うまいボットは「一歩」と2枚目以降の「構え」を外して薄くする（14枚は保つ）
    editDeck(S, skill) {
      if (skill < 0.75) return;
      const p = S.player;
      for (const id of ['c02', 'c03']) { while (p.deckList.length > 14 && p.deckList.filter(x => x === id).length > (id === 'c03' ? 1 : 0)) EG.deckRemove(p, id); }
    },
    selfHarm(S, act) {
      const C = clone(S); const hp = C.player.hp;
      EG.resolveAction(C, Object.assign({ actor: 'p' }, act));
      return Math.max(0, hp - C.player.hp);
    },
    // 1フロアを1回遊ぶ（報酬も選ぶ）。結果：'clear'|'dead'|'timeout'
    playFloor(S, skill, stats) {
      for (let t = 0; t < 700; t++) {
        const ev = EG.playerAct(S, EG.bot.turn(S, skill));
        if (stats) for (const e of ev) {
          if (e.t === 'reaction' && e.kind === 'explosion') stats.explosion = (stats.explosion || 0) + 1;
          if (e.t === 'damage' && e.from === 'p' && e.side > 1.3) stats.backstab = (stats.backstab || 0) + 1;
          if (e.t === 'reshuffle') stats.reshuffle = (stats.reshuffle || 0) + 1;
          if (e.t === 'card') { stats.cards = stats.cards || {}; stats.cards[e.card] = (stats.cards[e.card] || 0) + 1; }
        }
        while (S.pendingReward > 0) { const offers = EG.makeOffers(S); if (EG.takeReward(S, offers, EG.bot.chooseReward(S, offers, skill)).invalid) EG.takeReward(S, offers, -1); }
        if (ev.some(e => e.t === 'stairs')) return 'clear';
        if (S.over) return 'dead';
      }
      return 'timeout';
    },
    // n回、1フロアを遊ばせて結果をまとめる
    run(n, chapter, opts) {
      opts = opts || {};
      const skill = opts.skill == null ? 1 : opts.skill;
      let clear = 0, dead = 0, timeout = 0, turns = 0, hpLeft = 0; const stats = {};
      for (let s = 1; s <= n; s++) {
        const S = EG.newGame(s * 31 + (opts.seedBase || 0), chapter, opts.difficulty);
        const r = EG.bot.playFloor(S, skill, stats);
        if (r === 'clear') { clear++; turns += S.turn; hpLeft += S.player.hp / S.player.hpMax; } else if (r === 'dead') dead++; else timeout++;
      }
      return { chapter, skill, n, clearRate: Math.round(clear / n * 100) + '%', dead, timeout, avgTurns: clear ? Math.round(turns / clear) : 0, avgHpLeft: clear ? Math.round(hpLeft / clear * 100) + '%' : '-', perRun: { explosion: +((stats.explosion || 0) / n).toFixed(2), backstab: +((stats.backstab || 0) / n).toFixed(2), reshuffle: +((stats.reshuffle || 0) / n).toFixed(2) } };
    },
    // 1章（3層）を通しで：層の間で拠点（体力回復・デッキ編集）
    runChapter(n, opts) {
      opts = opts || {};
      const skill = opts.skill == null ? 1 : opts.skill;
      let full = 0; const reached = [0, 0, 0, 0]; const deckSizes = []; const stats = {};
      for (let s = 1; s <= n; s++) {
        const S = EG.newGame(s * 97 + (opts.seedBase || 0), opts.chapter || 1, opts.difficulty);
        let f = 0;
        for (; f < EG.CONST.FLOORS_PER_CHAPTER; f++) {
          if (f > 0) { EG.bot.editDeck(S, skill); S.layer++; S.floorNo++; EG.enterFloor(S, (S.seed + S.layer * 101) >>> 0); S.player.hp = S.player.hpMax; }
          if (EG.bot.playFloor(S, skill, stats) !== 'clear') break;
        }
        reached[f]++; if (f === EG.CONST.FLOORS_PER_CHAPTER) full++;
        deckSizes.push(S.player.deckList.length);
      }
      const cards = Object.entries(stats.cards || {}).sort((a, b) => b[1] - a[1]);
      const total = cards.reduce((a, e) => a + e[1], 0);
      return { skill, n, chapterClear: Math.round(full / n * 100) + '%', stoppedAtFloor: reached, avgDeck: +(deckSizes.reduce((a, b) => a + b, 0) / n).toFixed(1), cardUse: cards.slice(0, 20).map(([id, k]) => EG.CARDS[id].name + ' ' + Math.round(k / total * 100) + '%').join(' / ') };
    },
  };
})();
