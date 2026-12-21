// 戦闘の芯（設計\03）。すべての行動は resolveAction を通す（関所）。
(function () {
  const EG = window.EG = window.EG || {};
  const F = () => EG.F, C = () => EG.CONST;

  // ---------- 状態異常 ----------
  EG.hasStatus = (u, id) => u.status.some(s => s.id === id);
  EG.addStatus = function (S, u, id, turns, ev) {
    if (!u || u.hp <= 0) return;
    if (u.boss && (id === 'freeze' || id === 'fear')) turns--;
    if (turns <= 0) return;
    const s = u.status.find(s => s.id === id);
    if (s) s.turns = Math.max(s.turns, turns); else u.status.push({ id, turns });
    if (id === 'shock') u.ap -= 50;
    ev.push({ t: 'status', id: u.id, add: id });
  };
  EG.removeStatus = (u, id) => { u.status = u.status.filter(s => s.id !== id); };
  EG.healMult = u => EG.hasStatus(u, 'rot') ? 0 : EG.hasStatus(u, 'curse') ? 0.5 : 1; // 腐蝕は回復しない、呪いは半分

  // 背後・側面の倍率（守る側の向きと、攻撃側の位置）
  function sideMult(def, att) {
    if (!att) return 1;
    const d = EG.dirIndex(Math.sign(att.x - def.x), Math.sign(att.y - def.y));
    if (d < 0) return 1;
    const diff = Math.abs(d - def.facing), m = Math.min(diff, 8 - diff);
    return m <= 1 ? 1.0 : (m === 2 ? 1.2 : 1.5);
  }
  EG.sideMult = sideMult;

  // ---------- ダメージ式（設計03の4章） ----------
  // 5章の光の帯（Gemini 案906・907）：x 列が光の中か
  EG.isLit = function (fl, x) { return !!(fl && fl.light) && Math.floor((x + fl.light.shift) / fl.light.w) % 2 === 0; };
  EG.computeDamage = function (S, att, def, o) {
    const A = att ? (o.magic ? att.mag : att.atk) : (o.fixed || 10);
    const base = A * (o.power || 100) / 100;
    const D = o.ignoreDef ? 0 : (o.magic ? def.res : def.def);
    const red = 100 / (100 + D * C().DEF_SCALE);
    const el = o.el ? (def.r[o.el] != null ? def.r[o.el] : 1) : 1;
    const side = o.noSide ? 1 : sideMult(def, att);
    const broken = EG.hasStatus(def, 'broken') ? 1.5 : 1;
    const frozen = (!o.magic && EG.hasStatus(def, 'freeze')) ? 1.5 : 1;
    const guard = (o.pierceGuard ? 1 : EG.hasStatus(def, 'mirror') ? 0.4 : EG.hasStatus(def, 'guard') ? 0.5 : 1) * (EG.hasStatus(def, 'ward') ? ((EG.ENEMIES[def.data] || {}).wardMult || EG.WARD_MULT || 0.9) : 1); /* ward＝写しの盾（3章ボス） */
    const chill = (o.el === 'ice' && EG.hasStatus(def, 'chill')) ? 2 : 1;            // 零度の刻印
    const rot = (EG.hasStatus(def, 'rot') ? 1.2 : 1) * (EG.hasStatus(def, 'exposed') ? 1.2 : 1); // 腐蝕・血文字の弱み                                   // 緑の燐火の腐蝕
    const lit = (S && S.floor && S.floor.light && def.kind !== 'player' && (def.tags || []).some(t => t === 'spirit' || t === 'undead') && EG.isLit(S.floor, def.x)) ? 1.3 : 1; /* 光の中の霊は弱る */
    const fog = (def.kind === 'player' && o.el === 'fire' && S && S.floor && F().terrain(S.floor, def.x, def.y) === 'fog') ? 0.5 : 1; // 霞の中は炎が弱まる
    const bal = 1; // 天秤の倍率は精算の仕組みと一緒に入れる（設計03の7章）
    const fl = o.noRand ? 1 : (0.9 + 0.2 * EG.rng.next(S));
    let v = base * red * el * side * broken * frozen * guard * bal * fl * chill * rot * fog * lit;
    if (el < 0) return Math.round(v); // 吸収（負＝回復）
    if (el === 0) return 0;
    return Math.max(1, Math.round(v));
  };

  // 体に当てる（ダメージ・崩し・死亡）
  EG.hitUnit = function (S, att, def, o, ev) {
    if (!def || def.hp <= 0) return 0;
    const dmg = EG.computeDamage(S, att, def, o);
    if (dmg < 0) {
      def.hp = Math.min(def.hpMax, def.hp - Math.round(dmg * EG.healMult(def)));
      ev.push({ t: 'heal', id: def.id, amount: -dmg, at: [def.x, def.y] });
      return 0;
    }
    def.hp -= dmg;
    const grd = !o.pierceGuard && (EG.hasStatus(def, 'guard') || EG.hasStatus(def, 'mirror')); /* 構えで受けた印（演出用） */
    ev.push({ t: 'damage', id: def.id, name: def.name, amount: dmg, el: o.el || null, from: att ? att.id : null, fromName: att ? att.name : null, at: [def.x, def.y], side: sideMult(def, att), guarded: grd || undefined, weak: (o.el && def.r && def.r[o.el] > 1.05) || undefined, resist: (o.el && def.r && def.r[o.el] != null && def.r[o.el] < 0.95) || undefined });
    if (EG.hasStatus(def, 'guard')) EG.removeStatus(def, 'guard');
    const shellN = def.kind === 'monster' && EG.ENEMIES[def.data] && EG.ENEMIES[def.data].shell;
    if (shellN && def.hp > 0 && !def.shellBroken && (def.shellHits = (def.shellHits || 0) + 1) >= shellN) { def.shellBroken = true; def.def = Math.floor(def.def / 2); def.spd = Math.round(def.spd * 1.5); ev.push({ t: 'shellBreak', id: def.id, name: def.name, at: [def.x, def.y] }); }
    if (EG.hasStatus(def, 'mirror') && att && !o.magic && att.hp > 0 && F().cheb(att, def) === 1 && !o.reflected) {
      ev.push({ t: 'reflect', id: def.id, at: [att.x, att.y] });
      EG.hitUnit(S, null, att, { power: 100, fixed: 12, noSide: true, reflected: true }, ev);
    }
    if (o.el === 'fire' && EG.hasStatus(def, 'freeze')) EG.removeStatus(def, 'freeze');
    if (o.el === 'ice' && EG.hasStatus(def, 'chill')) { EG.removeStatus(def, 'chill'); ev.push({ t: 'chillBreak', at: [def.x, def.y] }); }
    if (def.kind !== 'player' && att && att.kind === 'player') { def.alert = true; def.last = { x: att.x, y: att.y }; }
    if (def.hp <= 0) { EG.killUnit(S, def, ev, att); return dmg; }
    if (o.poise) {
      def.poise -= o.poise;
      if (def.poise <= 0 && !EG.hasStatus(def, 'broken')) {
        def.poise = 0; EG.addStatus(S, def, 'broken', 1, ev);
        ev.push({ t: 'broken', id: def.id, at: [def.x, def.y] });
      }
    }
    return dmg;
  };

  EG.killUnit = function (S, u, ev, att) {
    u.hp = 0;
    ev.push({ t: 'died', id: u.id, name: u.name, at: [u.x, u.y], data: u.data, kind: u.kind, facing: u.facing }); // data/kind/facing は演出用
    const fl = S.floor;
    if (u.kind === 'player') { S.over = true; ev.push({ t: 'gameover' }); return; }
    fl.units = fl.units.filter(x => x !== u);
    S.telegraphs = S.telegraphs.filter(tg => tg.owner !== u.id);
    const d = EG.ENEMIES[u.data];
    if (u.statueGuard) { S.rareNext = true; S.pendingReward = (S.pendingReward || 0) + 1; ev.push({ t: 'statueReward', at: [u.x, u.y] }); } // 番人を倒した：珍しい札が確実に
    if (u.onDeath && u.onDeath.terrain) { ev.push({ t: 'potBreak', at: [u.x, u.y] }); for (const [ax, ay] of EG.area(u.x, u.y, u.onDeath.area)) EG.putTerrain(S, ax, ay, u.onDeath.terrain, ev); } // 聖油の壺
    if (d && d.onDeath && d.onDeath.explode) EG.explosion(S, u.x, u.y, ev, { src: null, power: d.onDeath.explode, depth: 0, hit: new Set([u.id]) }); // 灯虫は倒れると爆ぜる
    if (d) {
      S.inv.echo += d.echo;
      ev.push({ t: 'gain', what: 'echo', n: d.echo, at: [u.x, u.y] });
      if (d.drop && EG.rng.chance(S, d.drop.p)) fl.items.push({ x: u.x, y: u.y, kind: 'mat', id: d.drop.mat, n: 1 });
      S.balance.pending += 0.5; // 天秤：魔物を倒す 左+0.5（設計03の7章）
      if (d.onDeath && d.onDeath.terrain) {
        for (const [ax, ay] of EG.area(u.x, u.y, d.onDeath.area)) EG.putTerrain(S, ax, ay, d.onDeath.terrain, ev);
      }
    }
  };

  // ---------- 札 ----------
  EG.drawCards = function (S, u, n, ev, free) {
    for (let k = 0; k < n; k++) {
      if (u.deck.length === 0) {
        if (u.discard.length === 0) return;
        u.deck = EG.rng.shuffle(S, u.discard.splice(0));
        if (!free && u.kind === 'player' && S.rebound) { S.rebound = false; ev.push({ t: 'reshuffle', id: u.id, thin: false, rebound: true }); } // 譜面の綴じ直し
        else if (!free) {
          const total = u.deck.length + u.hand.length; // 混ぜ直した山＋手札＝デッキの枚数（捨て札は空）
          const thin = total <= C().THIN_DECK;
          u.ap -= C().RESHUFFLE_AP + (thin ? C().AP_ACT : 0);
          ev.push({ t: 'reshuffle', id: u.id, thin });
        }
      }
      u.hand.push(u.deck.pop());
    }
  };

  // 札が届くマス（向き dir で）。描画の予告にも使う
  EG.cardTiles = function (S, u, card, dir) {
    const fl = S.floor, [dx, dy] = EG.DIRS[dir];
    const out = { tiles: [], hit: null, center: null };
    if (card.shape === 'self') { out.tiles.push([u.x, u.y]); return out; }
    if (card.shape === 'arc' || card.shape === 'fan') { // 前の3マス（fan はさらに外側の3マスも）
      const ds = [dir, (dir + 1) % 8, (dir + 7) % 8];
      for (const d of ds) { const [ax, ay] = EG.DIRS[d]; if (F().walkable(fl, u.x + ax, u.y + ay)) out.tiles.push([u.x + ax, u.y + ay]); }
      if (card.shape === 'fan') for (const d of ds) { const [ax, ay] = EG.DIRS[d]; const x1 = u.x + ax, y1 = u.y + ay, x2 = u.x + ax * 2, y2 = u.y + ay * 2; if (F().walkable(fl, x1, y1) && !F().blocksMove(fl, x1, y1) && F().walkable(fl, x2, y2)) out.tiles.push([x2, y2]); }
      out.center = [u.x + dx, u.y + dy];
      return out;
    }
    if (card.shape === 'around') { // 自分のまわり radius マス（向きは関係ない）
      const r = card.radius || 1;
      for (const [ax, ay] of EG.area(u.x, u.y, r)) if ((ax !== u.x || ay !== u.y) && F().walkable(fl, ax, ay)) out.tiles.push([ax, ay]);
      out.center = [u.x, u.y];
      return out;
    }
    if (card.shape === 'sight') { // 見えている敵（range マス以内）を近い順に maxHit 体まで。向きは関係ない
      const foes = fl.units.filter(v => v !== u && v.side !== u.side && v.kind !== 'obstacle' && v.hp > 0 && F().cheb(u, v) <= (card.range || 5) && (u.kind !== 'player' || !fl.vis || fl.vis[v.y * fl.w + v.x]));
      foes.sort((a, b) => card.pickStrong ? (b.hp - a.hp || a.id.localeCompare(b.id)) : (F().cheb(u, a) - F().cheb(u, b) || a.id.localeCompare(b.id)));
      for (const v of foes.slice(0, card.maxHit || 4)) out.tiles.push([v.x, v.y]);
      out.center = [u.x, u.y];
      return out;
    }
    if (card.shape === 'bounce') { // 壁ではね返る球（残響の跳弾）。はね返るたび威力が上がる
      let x = u.x, y = u.y, bdx = dx, bdy = dy, b = 0, hits = 0; out.mult = []; out.bounces = [];
      for (let i = 0; i < card.range; i++) {
        if (!F().canStep(fl, x, y, bdx, bdy) || F().blocksMove(fl, x + bdx, y + bdy)) {
          if (b >= (card.bounces || 2)) break;
          let ndx = F().walkable(fl, x + bdx, y) ? bdx : -bdx, ndy = F().walkable(fl, x, y + bdy) ? bdy : -bdy;
          if (ndx === bdx && ndy === bdy) { ndx = -bdx; ndy = -bdy; }
          bdx = ndx; bdy = ndy; b++; out.bounces.push([x, y]);
          if (!F().canStep(fl, x, y, bdx, bdy) || F().blocksMove(fl, x + bdx, y + bdy)) break;
        }
        x += bdx; y += bdy;
        out.tiles.push([x, y]); out.mult.push(1 + 0.3 * b);
        const v = F().unitAt(fl, x, y);
        if (v && v !== u && v.side !== u.side) { hits++; if (hits >= (card.maxHit || 3)) break; }
      }
      out.center = out.tiles.length ? out.tiles[out.tiles.length - 1] : null;
      return out;
    }
    if (card.shape === 'adj') { out.tiles.push([u.x + dx, u.y + dy]); out.center = [u.x + dx, u.y + dy]; return out; }
    if (card.shape === 'line') {
      let x = u.x, y = u.y, ldx = dx, ldy = dy, ld = dir;
      for (let i = 0; i < card.range; i++) {
        x += ldx; y += ldy;
        if (!F().walkable(fl, x, y)) break;
        out.tiles.push([x, y]);
        const mr = fl.traps.find(t => t.x === x && t.y === y && EG.TRAPS[t.id] && EG.TRAPS[t.id].mirror);
        if (mr) { ld = (ld + 2) % 8; [ldx, ldy] = EG.DIRS[ld]; out.bend = [x, y]; } // 鏡の枠：直角に曲がる
        if (F().blocksMove(fl, x, y)) break;
        if (F().unitAt(fl, x, y) && !card.pierce) break; // 最初に当たった物で止まる（貫く札は止まらない）
      }
      out.center = out.tiles.length ? out.tiles[out.tiles.length - 1] : null;
      return out;
    }
    // area3 / cross：中心は向いた方へ dist マス（壁の手前で止まる）
    let cx = u.x, cy = u.y;
    for (let i = 0; i < (card.dist || 2); i++) {
      if (!F().walkable(fl, cx + dx, cy + dy)) break;
      cx += dx; cy += dy;
      if (F().unitAt(fl, cx, cy)) break;
    }
    out.center = [cx, cy];
    const pts = card.shape === 'cross' ? [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] : EG.area(0, 0, 1);
    for (const [ox, oy] of pts) if (F().walkable(fl, cx + ox, cy + oy)) out.tiles.push([cx + ox, cy + oy]);
    return out;
  };

  function useCard(S, u, card, dir, ev) {
    if (EG.hasStatus(u, 'silence') && card.el) { ev.push({ t: 'rejected', why: '沈黙で札が使えない' }); return false; }
    const fl = S.floor;
    u.facing = dir;
    const tg = EG.cardTiles(S, u, card, dir);
    if (card.shape === 'sight' && !tg.tiles.length) { ev.push({ t: 'rejected', why: '見える敵がいない' }); return false; }
    if (EG.hasStatus(u, 'mired') && !['self', 'adj', 'around', 'arc'].includes(card.shape)) { ev.push({ t: 'rejected', why: '泥まみれで遠くへの札が使えない' }); return false; }
    ev.push({ t: 'card', id: u.id, card: card.id, tiles: tg.tiles, el: card.el, from: [u.x, u.y], dir }); // from/dir は演出用
    const firstFoe = () => { for (const [x, y] of tg.tiles) { const v = F().unitAt(fl, x, y); if (v && v !== u && v.side !== u.side && v.kind !== 'obstacle') return v; } return null; };
    const evStart = ev.length, hitSet = new Set();
    let power = card.power;
    if (EG.hasStatus(u, 'hoard') && (u.stock || 0) >= 5 && card.power > 0) { power *= 2; u.stock = 0; u._stockUsed = true; ev.push({ t: 'stockFire', at: [u.x, u.y] }); } // 残響の蓄え：5枚で威力2倍
    if (u.engraved && u.engraved[card.id]) power = Math.round(power * (1 + 0.15 * u.engraved[card.id])); // 刻板の焼印
    if ((u.weathered || []).includes(card.id)) power = Math.round(power * 0.7); // 刻板の風化（囁く肖像画の代わり）
    if (S.kaleido && S.kaleido.layer === S.layer && S.turn < S.kaleido.until && card.el === S.kaleido.el) power = Math.round(power * 1.3); // 古い万華鏡
    for (const fx of card.fx) {
      if (fx.t === 'shade') { // 依代の影：敵の背後に影を立たせ、背後から斬る
        const v = firstFoe();
        if (!v) { ev.push({ t: 'rejected', why: '届く敵がいない' }); return false; }
        const [dx, dy] = EG.DIRS[dir];
        const spots = [[v.x + dx, v.y + dy], [v.x + dy, v.y - dx], [v.x - dy, v.y + dx]];
        const spot = spots.find(([x, y]) => F().walkable(fl, x, y) && !F().blocksMove(fl, x, y) && !F().unitAt(fl, x, y));
        if (!spot) { ev.push({ t: 'rejected', why: '影を立てる場所が無い' }); return false; }
        const o = EG.makeObstacle(S, 'shade', spot[0], spot[1], { name: '依代の影', hp: 10, life: fx.life, side: u.side });
        o.atk = u.atk; o.shadeOwner = u.id; o.facing = EG.dirIndex(Math.sign(v.x - o.x), Math.sign(v.y - o.y));
        fl.units.push(o);
        ev.push({ t: 'shade', from: [u.x, u.y], at: spot, to: [v.x, v.y] });
        EG.hitUnit(S, o, v, { power, el: card.el, poise: card.poise || 0 }, ev);
        return true;
      }
      if (fx.t === 'sacrifice') { // 自分の体力を削って強打（設計05、Gemini案「断罪の刃」）
        const cost = Math.max(1, Math.floor(u.hp * fx.pct));
        if (u.hp - cost < 1) { ev.push({ t: 'rejected', why: '体力が足りない' }); return false; }
        u.hp -= cost; ev.push({ t: 'damage', id: u.id, name: u.name, amount: cost, dot: true, at: [u.x, u.y] });
        const v = firstFoe(); if (v && v.status.some(s => s.id !== 'guard')) power = Math.round(power * fx.vsStatus);
      }
      if (fx.t === 'backstab') { // 敵の背後へ回りこむ
        const v = firstFoe();
        if (!v) { ev.push({ t: 'rejected', why: '届く敵がいない' }); return false; }
        const [dx, dy] = EG.DIRS[dir];
        const spots = [[v.x + dx, v.y + dy], [v.x + dy, v.y - dx], [v.x - dy, v.y + dx]];
        const spot = spots.find(([x, y]) => F().walkable(fl, x, y) && !F().blocksMove(fl, x, y) && !F().unitAt(fl, x, y));
        if (!spot) { ev.push({ t: 'rejected', why: '回りこむ場所が無い' }); return false; }
        const from = [u.x, u.y]; u.x = spot[0]; u.y = spot[1];
        u.facing = EG.dirIndex(Math.sign(v.x - u.x), Math.sign(v.y - u.y));
        ev.push({ t: 'moved', id: u.id, from, to: [u.x, u.y], blink: true });
        enterTile(S, u, ev);
        EG.hitUnit(S, u, v, { power, el: card.el, poise: card.poise || 0 }, ev);
        return true;
      }
    }
    for (const fx of card.fx) {
      if (fx.t === 'step') {
        const [dx, dy] = EG.DIRS[dir];
        if (F().canStep(fl, u.x, u.y, dx, dy) && !F().unitAt(fl, u.x + dx, u.y + dy)) moveUnit(S, u, dx, dy, ev);
      }
      if (fx.t === 'status' && !fx.onHit) EG.addStatus(S, u, fx.id, fx.turns, ev);
      if (fx.t === 'recall') { // 直前に捨てた札を山札の上へ
        const c = u.discard.pop();
        if (c) { u.deck.push(c); ev.push({ t: 'recall', card: c }); } else ev.push({ t: 'recall', card: null });
      }
      if (fx.t === 'steady') { // 重りの札：次の塔の軋みを1回止める（案896）
        S.creakHold = true; ev.push({ t: 'steady' });
      }
      if (fx.t === 'refresh') { // ほかの手札を捨てて、手札を満タンまで引き直す
        u.refill = true;
      }
      if (fx.t === 'pull') { // 最初の敵を手前へ引き寄せ、よろけて背中を向ける
        const v = firstFoe();
        if (v) {
          const [dx, dy] = EG.DIRS[dir];
          let moved = 0;
          while (F().cheb(v, u) > 1) {
            const nx = v.x - dx, ny = v.y - dy;
            if (!F().walkable(fl, nx, ny) || F().blocksMove(fl, nx, ny) || F().unitAt(fl, nx, ny)) break;
            const from = [v.x, v.y]; v.x = nx; v.y = ny; moved++;
            ev.push({ t: 'moved', id: v.id, from, to: [v.x, v.y], pulled: true });
            enterTile(S, v, ev);
            if (v.hp <= 0) break;
          }
          v.facing = EG.dirIndex(dx, dy); // 引かれた勢いで背中を向ける＝次の一撃は背後
          ev.push({ t: 'pulled', id: v.id, n: moved, at: [v.x, v.y] });
          if (power > 0 && v.hp > 0) { hitSet.add(v.id); EG.hitUnit(S, u, v, { power, el: card.el, magic: !!card.magic, poise: card.poise || 0 }, ev); } // 引いてから打つ札（煤の渦巻き）
        }
      }
      if (fx.t === 'gather') { // 見えている敵を1マスずつ引き寄せる
        for (const [x, y] of tg.tiles) {
          const v = F().unitAt(fl, x, y); if (!v || v === u || v.side === u.side || v.kind === 'obstacle') continue;
          const sx = Math.sign(u.x - v.x), sy = Math.sign(u.y - v.y), nx = v.x + sx, ny = v.y + sy;
          if (F().cheb(v, u) <= 1 || !F().canStep(fl, v.x, v.y, sx, sy) || F().unitAt(fl, nx, ny)) continue;
          const from = [v.x, v.y]; v.x = nx; v.y = ny;
          ev.push({ t: 'moved', id: v.id, from, to: [v.x, v.y], pulled: true });
          enterTile(S, v, ev);
        }
      }
      if (fx.t === 'wall') { // 岩柱・写し身（時間で崩れる置き物）
        const [x, y] = tg.tiles[0] || [];
        if (x == null || !F().walkable(fl, x, y) || F().unitAt(fl, x, y) || F().blocksMove(fl, x, y)) { ev.push({ t: 'rejected', why: '置けない' }); return false; }
        const o = EG.makeObstacle(S, fx.sub, x, y, { name: fx.name, hp: fx.hp, life: fx.life, taunt: !!fx.taunt, side: u.side });
        fl.units.push(o);
        ev.push({ t: 'wall', sub: fx.sub, at: [x, y] });
      }
      if (fx.t === 'brand') { // 烙印：次の自分の手番の始めに爆ぜる
        S.telegraphs.push({ owner: u.id, kind: 'brand', tiles: tg.tiles.map(p => p.slice()), power: fx.power });
        ev.push({ t: 'telegraph', id: u.id, kind: 'brand', at: tg.center || tg.tiles[0], tiles: tg.tiles });
      }
      if (fx.t === 'selfTerrain') EG.putTerrain(S, u.x, u.y, fx.kind, ev);
      if (fx.t === 'seeker') { // 球電：前のマスに紫電を置く（敵がいればすぐ感電）
        const [x, y] = tg.tiles[0] || [];
        if (x == null || !F().walkable(fl, x, y) || F().blocksMove(fl, x, y)) { ev.push({ t: 'rejected', why: '放てない' }); return false; }
        const v = F().unitAt(fl, x, y);
        if (v && (v.side === u.side || v.kind === 'obstacle')) { ev.push({ t: 'rejected', why: '放てない' }); return false; }
        if (v) { ev.push({ t: 'seeker', from: [u.x, u.y], to: [x, y], at: [x, y], zap: true }); EG.hitUnit(S, u, v, { power: fx.power, el: 'thunder', magic: true, poise: 15, noSide: true }, ev); if (v.hp > 0) EG.addStatus(S, v, 'shock', 1, ev); }
        else { (S.seekers = S.seekers || []).push({ x, y, power: fx.power, life: fx.turns, layer: S.layer }); ev.push({ t: 'seeker', from: [u.x, u.y], to: [x, y], at: [x, y], born: true }); }
      }
      if (fx.t === 'douse') for (const [x, y] of tg.tiles) if (F().terrain(fl, x, y) === 'fire') { F().setTerrain(fl, x, y, 'ash'); ev.push({ t: 'reaction', kind: 'extinguish', at: [x, y] }); }
      if (fx.t === 'icewall') { // 前の1マスに氷柱（体力15）。隣の敵は凍える
        const [x, y] = tg.tiles[0] || [];
        if (x == null || !F().walkable(fl, x, y) || F().unitAt(fl, x, y) || F().blocksMove(fl, x, y)) { ev.push({ t: 'rejected', why: '置けない' }); return false; }
        fl.units.push({ id: 'o' + (S.nextUid++), kind: 'obstacle', side: 'tower', name: '氷柱', x, y, facing: 4, hp: fx.hp, hpMax: fx.hp, atk: 0, def: 3, mag: 0, res: 0, spd: 0, ap: -1e9, poise: 99, poiseMax: 99, tags: ['ice'], r: { fire: 2 }, status: [] });
        EG.putTerrain(S, x, y, 'ice', ev);
        for (const [ax, ay] of EG.area(x, y, 1)) { const v = F().unitAt(fl, ax, ay); if (v && v.side !== u.side && v.kind !== 'obstacle') EG.addStatus(S, v, 'freeze', 1, ev); }
        ev.push({ t: 'icewall', at: [x, y] });
      }
    }
    // ダメージ
    const hitList = [];
    if (power > 0) {
      for (let ti = 0; ti < tg.tiles.length; ti++) { const [x, y] = tg.tiles[ti];
        const v = F().unitAt(fl, x, y);
        if (v && v !== u && !hitSet.has(v.id)) {
          if (v.side === u.side && v.kind === 'obstacle' && card.shape !== 'line' && card.shape !== 'adj') continue; // 自分の岩柱・写し身は巻きこまない
          hitSet.add(v.id); hitList.push(v);
          let pw = power; if (tg.mult) pw = Math.round(pw * tg.mult[ti]); // 跳弾：はね返った後ほど強い
          for (const fx of card.fx) if (fx.t === 'vsTag' && v.tags && v.tags.includes(fx.tag)) pw = Math.round(pw * fx.mult);
          if (card.fx.some(fx => fx.t === 'judge')) pw = Math.round(pw * Math.min(3, 1 + v.hpMax / 40)); // 強い敵ほど重い
          for (let h = 0; h < (card.hits || 1) && v.hp > 0; h++) EG.hitUnit(S, u, v, { power: pw, el: card.el, magic: !!card.magic, poise: card.poise || 0, ignoreDef: !!card.ignoreDef }, ev);
          for (const fx of card.fx) if (fx.t === 'status' && fx.onHit && v.hp > 0) EG.addStatus(S, v, fx.id, fx.turns, ev);
        }
      }
    } else {
      for (const [x, y] of tg.tiles) { // 威力0の札も、当たった敵に状態をつける（封緘の帯・沈み潮）
        const v = F().unitAt(fl, x, y);
        if (!v || v === u || v.side === u.side || v.kind === 'obstacle') continue;
        hitList.push(v);
        for (const fx of card.fx) if (fx.t === 'status' && fx.onHit) EG.addStatus(S, v, fx.id, fx.turns, ev);
      }
    }
    for (const v of hitSet) { const w = EG.getUnit(S, v); if (w && !hitList.includes(w)) hitList.push(w); }
    // 当てた後の効果
    for (const fx of card.fx) {
      if (fx.t === 'knock') for (const v of hitList) { // 押し返す。壁や体にぶつかると追加の打撃
        if (v.hp <= 0 || v.kind === 'obstacle') continue;
        const sx = Math.sign(v.x - u.x), sy = Math.sign(v.y - u.y);
        for (let i = 0; i < (fx.n || 1); i++) {
          if (!F().canStep(fl, v.x, v.y, sx, sy) || F().unitAt(fl, v.x + sx, v.y + sy)) { ev.push({ t: 'slam', id: v.id, at: [v.x, v.y] }); EG.hitUnit(S, null, v, { power: 100, fixed: 6, noSide: true, poise: 10 }, ev); break; }
          const from = [v.x, v.y]; v.x += sx; v.y += sy;
          ev.push({ t: 'moved', id: v.id, from, to: [v.x, v.y], knocked: true });
          enterTile(S, v, ev); if (v.hp <= 0) break;
        }
      }
      if (fx.t === 'strip') for (const v of hitList) if (v.hp > 0 && v.status.some(s => s.id === 'guard' || s.id === 'mirror')) { EG.removeStatus(v, 'guard'); EG.removeStatus(v, 'mirror'); ev.push({ t: 'strip', id: v.id, at: [v.x, v.y] }); }
      if (fx.t === 'cancel') for (const v of hitList) if (v.hp > 0 && S.telegraphs.some(t => t.owner === v.id)) { S.telegraphs = S.telegraphs.filter(t => t.owner !== v.id); v.cd = Math.max(v.cd || 0, 1); ev.push({ t: 'cancel', id: v.id, at: [v.x, v.y] }); }
      if (fx.t === 'drain') { // 与えた打撃の一部を回復
        let sum = 0; for (let i = evStart; i < ev.length; i++) { const e = ev[i]; if (e.t === 'damage' && e.id !== u.id && !e.dot && !String(e.id).startsWith('o')) sum += e.amount; }
        const h = Math.min(u.hpMax - u.hp, Math.round(sum * fx.pct * EG.healMult(u))); if (h > 0) { u.hp += h; ev.push({ t: 'heal', id: u.id, amount: h, at: [u.x, u.y], drain: true }); }
      }
      if (fx.t === 'quickOnKill' && ev.slice(evStart).some(e => e.t === 'died' && e.id !== u.id && e.kind !== 'obstacle')) { u.ap += 50; ev.push({ t: 'quick', id: u.id, at: [u.x, u.y] }); }
      if (fx.t === 'wisp') { // 倒した敵から鬼火が跳ぶ（倒し続ける限り max 回まで）
        const kills = ev.slice(evStart).filter(e => e.t === 'died' && e.id !== u.id && e.kind !== 'obstacle').map(e => e.at);
        const done = new Set(); let jumps = 0;
        for (const k0 of kills) {
          let cur = k0;
          while (jumps < fx.max) {
            const cand = fl.units.filter(v => v.hp > 0 && v !== u && v.side !== u.side && v.kind !== 'obstacle' && !done.has(v.id) && Math.max(Math.abs(v.x - cur[0]), Math.abs(v.y - cur[1])) <= fx.range);
            if (!cand.length) break;
            cand.sort((a, b) => Math.max(Math.abs(a.x - cur[0]), Math.abs(a.y - cur[1])) - Math.max(Math.abs(b.x - cur[0]), Math.abs(b.y - cur[1])) || a.id.localeCompare(b.id));
            const v = cand[0]; done.add(v.id); jumps++;
            ev.push({ t: 'wisp', from: cur, to: [v.x, v.y], at: [v.x, v.y] });
            const to = [v.x, v.y];
            EG.hitUnit(S, u, v, { power: fx.power, el: 'fire', magic: true, poise: 5, noSide: true }, ev);
            if (v.hp > 0) { EG.addStatus(S, v, 'burn', 2, ev); break; }
            cur = to;
          }
        }
      }
      if (fx.t === 'iceAround' && tg.center) for (const [x, y] of EG.area(tg.center[0], tg.center[1], 1)) EG.applyElement(S, x, y, 'ice', ev, { src: u, power: 40, depth: 0, hit: new Set() });
    }
    // 地形
    for (const fx of card.fx) if (fx.t === 'terrain') for (const [x, y] of tg.tiles) EG.putTerrain(S, x, y, fx.kind, ev, { src: u, power: 60 });
    // 属性の反応（直線は届いた先のマス、範囲は全マス）
    if (card.el) {
      const ctx = { src: u, power: card.power || 60, depth: 0, hit: new Set() };
      const targets = card.shape === 'line' ? (tg.center ? [tg.center] : []) : tg.tiles;
      // 直線は通り道の水・油にも反応（炎の矢が油の上を通れば爆ぜる）
      const all = card.shape === 'line' ? tg.tiles : targets;
      for (const [x, y] of all) { if (card.oilOnly && F().terrain(fl, x, y) !== 'oil') continue; EG.applyElement(S, x, y, card.el, ev, ctx); }
    }
    return true;
  }

  // ---------- 移動 ----------
  function moveUnit(S, u, dx, dy, ev) {
    const fl = S.floor;
    const from = [u.x, u.y];
    u.x += dx; u.y += dy;
    u.facing = EG.dirIndex(dx, dy);
    ev.push({ t: 'moved', id: u.id, from, to: [u.x, u.y] });
    // 氷床：もう1マス滑る
    if (F().terrain(fl, u.x, u.y) === 'ice' && F().canStep(fl, u.x, u.y, dx, dy) && !F().unitAt(fl, u.x + dx, u.y + dy)) {
      const f2 = [u.x, u.y]; u.x += dx; u.y += dy;
      ev.push({ t: 'moved', id: u.id, from: f2, to: [u.x, u.y], slide: true });
    }
    enterTile(S, u, ev);
  }

  function enterTile(S, u, ev) {
    const fl = S.floor;
    const t = F().terrain(fl, u.x, u.y);
    if (t === 'fire') EG.addStatus(S, u, 'burn', 3, ev);
    if (t === 'poison') EG.addStatus(S, u, 'poison', 5, ev);
    if (t === 'mud' && u.kind !== 'obstacle') { u.ap -= C().MUD_AP; ev.push({ t: 'mud', id: u.id, at: [u.x, u.y] }); }
    if (t === 'pit' && u.kind !== 'obstacle' && u.hp > 0) { ev.push({ t: 'fall', id: u.id, at: [u.x, u.y] }); EG.hitUnit(S, null, u, { power: 100, fixed: 8, noSide: true }, ev); if (u.hp > 0) EG.addStatus(S, u, 'broken', 1, ev); } // 陥没の穴
    if (u.kind !== 'player') return;
    // 罠（塔の罠は侵入者＝冒険者と主人公に効く。①では主人公だけ踏む）
    const tr = fl.traps.find(tr => tr.x === u.x && tr.y === u.y && !tr.spent);
    const trD = tr && EG.TRAPS[tr.id];
    if (tr && trD.spikes) { // 突き出る針：突き出ている手番に踏むと打撃、足が止まる
      tr.found = true;
      if (S.turn % trD.spikes === 0) { ev.push({ t: 'spike', at: [u.x, u.y] }); EG.hitUnit(S, null, u, { power: trD.power, fixed: trD.fixed, noSide: true, poise: 10 }, ev); u.ap -= 50; }
    } else if (tr && trD.creak) { // 軋み板：分銅がまわり3×3の敵に落ち、天秤が揺れる（板ごとに侵食か保存か決まっている）。戻るまで creak 手番
      tr.found = true;
      if (!tr.cdUntil || S.turn >= tr.cdUntil) {
        tr.cdUntil = S.turn + trD.creak; const side = ((tr.x * 7 + tr.y * 13) % 2) ? 1 : -1;
        ev.push({ t: 'creakBoard', at: [u.x, u.y], side });
        for (const [ax, ay] of EG.area(u.x, u.y, 1)) { const v = F().unitAt(fl, ax, ay); if (v && v !== u && v.kind === 'monster' && v.hp > 0) EG.hitUnit(S, null, v, { power: 100, fixed: 16, noSide: true, poise: 30 }, ev); }
        if (S.balance) S.balance.pending = (S.balance.pending || 0) + side * 2;
      }
    } else if (tr && trD.skyshard) { // 天蓋の鏡片：光の帯を自分の列へ寄せる
      tr.found = true; tr.spent = true;
      if (fl.light) { for (let s = 0; s < fl.light.w * 2; s++) { if (EG.isLit(fl, u.x)) break; fl.light.shift++; } ev.push({ t: 'skyShift', at: [u.x, u.y], toLight: true }); }
    } else if (tr && !(trD.pendulum || trD.conduit || trD.mirror)) {
      tr.found = true; tr.spent = true;
      const d = trD;
      ev.push({ t: 'trap', id: tr.id, name: d.name, at: [u.x, u.y] });
      if (d.power > 0) EG.hitUnit(S, null, u, { power: d.power, fixed: d.fixed, noSide: true, poise: 10 }, ev);
      if (d.mist) { for (const [ax, ay] of EG.area(u.x, u.y, 1)) EG.putTerrain(S, ax, ay, (ax === u.x || ay === u.y) ? 'fog' : 'water', ev); ev.push({ t: 'mist', at: [u.x, u.y] }); }
      if (d.magnet) { // 4マス内の敵が1マス寄ってくる（敵に気づかれる）
        for (const v of fl.units) {
          if (v.kind !== 'monster' || v.hp <= 0 || F().cheb(v, u) > d.magnet || F().cheb(v, u) <= 1) continue;
          v.alert = true; v.last = { x: u.x, y: u.y };
          const sx = Math.sign(u.x - v.x), sy = Math.sign(u.y - v.y);
          if (F().canStep(fl, v.x, v.y, sx, sy) && !F().unitAt(fl, v.x + sx, v.y + sy)) { const from = [v.x, v.y]; v.x += sx; v.y += sy; ev.push({ t: 'moved', id: v.id, from, to: [v.x, v.y], pulled: true }); }
        }
        ev.push({ t: 'magnet', at: [u.x, u.y] });
      }
      if (d.hourglass) { for (const v of fl.units) if (v.kind === 'monster' && v.hp > 0 && EG.isVisible(S, v.x, v.y)) v.ap += d.hourglass; ev.push({ t: 'hourglass', at: [u.x, u.y] }); }
      if (d.burnCard && u.hand.length && u.hp > 0) { // 手札が1枚燃えて捨て札へ。代わりを1枚引く
        const i = EG.rng.int(S, 0, u.hand.length - 1), c = u.hand.splice(i, 1)[0];
        u.discard.push(c); ev.push({ t: 'burnCard', card: c, at: [u.x, u.y] });
        EG.drawCards(S, u, 1, ev, true);
      }
      if (d.trip && u.hp > 0) { EG.addStatus(S, u, 'broken', 1, ev); ev.push({ t: 'trip', at: [u.x, u.y] }); }
    }
    // 拾い物（拾うのはレンだけ。階段もレンだけ：引き寄せた敵が階段に乗って層が終わらないように）
    if (u.kind !== 'player') return;
    const got = fl.items.filter(it => it.x === u.x && it.y === u.y);
    for (const it of got) {
      if (it.kind === 'mat') { S.inv.materials[it.id] = (S.inv.materials[it.id] || 0) + it.n; ev.push({ t: 'gain', what: 'mat', id: it.id, n: it.n, at: [u.x, u.y] }); }
      if (it.kind === 'item') { S.inv.items[it.id] = (S.inv.items[it.id] || 0) + it.n; ev.push({ t: 'gain', what: 'item', id: it.id, n: it.n, at: [u.x, u.y] }); }
      if (it.kind === 'echo') { S.inv.echo += it.n; ev.push({ t: 'gain', what: 'echo', n: it.n, at: [u.x, u.y] }); }
    }
    fl.items = fl.items.filter(it => !(it.x === u.x && it.y === u.y));
    if (F().tile(fl, u.x, u.y) === EG.T.STAIRS) ev.push({ t: 'stairs' });
  }

  // ---------- 手番の始め（設計03の8章） ----------
  // 返り値 false ＝ この手番は動けない
  EG.beginTurn = function (S, u, ev) {
    const fl = S.floor;
    const brands = S.telegraphs.filter(t => t.owner === u.id && t.kind === 'brand');
    if (brands.length) { // 自分の烙印が爆ぜる（設計\12 の灼熱の烙印）
      S.telegraphs = S.telegraphs.filter(t => !brands.includes(t));
      for (const b of brands) {
        ev.push({ t: 'brand', tiles: b.tiles, at: b.tiles[0] });
        for (const [x, y] of b.tiles) {
          const v = F().unitAt(fl, x, y);
          if (v && v !== u && v.side !== u.side) EG.hitUnit(S, u, v, { power: b.power, el: 'fire', magic: true, poise: 20, noSide: true }, ev);
          EG.applyElement(S, x, y, 'fire', ev, { src: u, power: 60, depth: 0, hit: new Set() });
        }
      }
      if (S.over) return false;
    }
    if (u.kind === 'player') {
      for (const o of fl.units.slice()) if (o.sub === 'shade' && o.hp > 0 && o.shadeOwner === u.id) { // 依代の影：となりの敵を斬る
        const v = fl.units.find(w => w.kind === 'monster' && w.hp > 0 && F().cheb(w, o) === 1);
        if (v) { ev.push({ t: 'shadeStrike', from: [o.x, o.y], to: [v.x, v.y], at: [v.x, v.y] }); EG.hitUnit(S, o, v, { power: 60, poise: 10 }, ev); }
      }
      if (S.seekers && S.seekers.length) stepSeekers(S, u, ev);
      if (S.over) return false;
    }
    if (F().terrain(fl, u.x, u.y) === 'fire') EG.addStatus(S, u, 'burn', 3, ev);
    const skip = EG.hasStatus(u, 'freeze') || EG.hasStatus(u, 'broken');
    if (EG.hasStatus(u, 'burn')) {
      const d = Math.max(1, Math.ceil(u.hpMax * C().BURN_PCT));
      u.hp -= d; ev.push({ t: 'damage', id: u.id, amount: d, el: 'fire', dot: true, at: [u.x, u.y] });
      if (u.hp <= 0) { EG.killUnit(S, u, ev, null); return false; }
    }
    if (EG.hasStatus(u, 'poison') && u.hp > 1) {
      const d = Math.min(u.hp - 1, Math.max(1, Math.ceil(u.hpMax * C().POISON_PCT)));
      u.hp -= d; ev.push({ t: 'damage', id: u.id, amount: d, el: null, dot: true, poison: true, at: [u.x, u.y] });
    }
    if (EG.hasStatus(u, 'bleed')) {
      const d = Math.max(1, Math.ceil(u.hpMax * C().BLEED_PCT));
      u.hp -= d; ev.push({ t: 'damage', id: u.id, amount: d, el: null, dot: true, bleed: true, at: [u.x, u.y] });
      if (u.hp <= 0) { EG.killUnit(S, u, ev, null); return false; }
    }
    const wasBroken = EG.hasStatus(u, 'broken');
    for (const s of u.status) if (s.id !== 'guard') s.turns--;
    u.status = u.status.filter(s => s.turns > 0 || s.id === 'guard');
    if (wasBroken && !EG.hasStatus(u, 'broken')) u.poise = u.poiseMax;
    if (skip) ev.push({ t: 'skip', id: u.id, at: [u.x, u.y] });
    return !skip;
  };

  // 球電：近い敵へ2マス寄り、触れたら感電。寿命が尽きたら消える
  function stepSeekers(S, u, ev) {
    const fl = S.floor;
    S.seekers = S.seekers.filter(s => s.layer === S.layer);
    for (const s of S.seekers.slice()) {
      const v = fl.units.filter(w => w.kind === 'monster' && w.hp > 0 && F().cheb(w, s) <= 8).sort((a, b) => F().cheb(a, s) - F().cheb(b, s) || a.id.localeCompare(b.id))[0];
      const from = [s.x, s.y];
      if (v) for (let k = 0; k < 2 && F().cheb(v, s) > 1; k++) {
        const sx = Math.sign(v.x - s.x), sy = Math.sign(v.y - s.y);
        const step = [[sx, sy], [sx, 0], [0, sy]].find(([ax, ay]) => (ax || ay) && F().canStep(fl, s.x, s.y, ax, ay) && !F().unitAt(fl, s.x + ax, s.y + ay));
        if (!step) break; s.x += step[0]; s.y += step[1];
      }
      s.life--;
      if (v && F().cheb(v, s) <= 1) {
        ev.push({ t: 'seeker', from, to: [s.x, s.y], at: [v.x, v.y], zap: true });
        EG.hitUnit(S, u, v, { power: s.power, el: 'thunder', magic: true, poise: 15, noSide: true }, ev);
        if (v.hp > 0) EG.addStatus(S, v, 'shock', 1, ev);
        EG.applyElement(S, v.x, v.y, 'thunder', ev, { src: u, power: 60, depth: 0, hit: new Set([v.id]) });
        S.seekers = S.seekers.filter(q => q !== s);
      } else if (s.life <= 0) { ev.push({ t: 'seeker', from, to: [s.x, s.y], at: [s.x, s.y], fizzle: true }); S.seekers = S.seekers.filter(q => q !== s); }
      else ev.push({ t: 'seeker', from, to: [s.x, s.y], at: [s.x, s.y] });
    }
  }

  const effSpd = u => EG.hasStatus(u, 'slow') ? u.spd * 0.5 : u.spd;
  const order = u => u.kind === 'player' ? 0 : 1;

  // 時間を進める：プレイヤーの番が来たら止まる
  EG.advance = function (S, ev) {
    const fl = S.floor;
    for (let guard = 0; guard < 20000; guard++) {
      if (S.over) return;
      let best = null;
      for (const u of fl.units) {
        if (u.hp <= 0 || u.ap < C().AP_ACT) continue;
        if (!best || u.ap > best.ap || (u.ap === best.ap && order(u) < order(best))) best = u;
      }
      if (!best) {
        for (const u of fl.units) if (u.hp > 0) u.ap += effSpd(u);
        S.tick++;
        EG.tickTerrain(S, ev);
        for (const o of fl.units) if (o.life != null && --o.life <= 0) { o.hp = 0; ev.push({ t: 'crumble', id: o.id, name: o.name, sub: o.sub, at: [o.x, o.y] }); }
        if (fl.units.some(o => o.life != null && o.life <= 0)) fl.units = fl.units.filter(o => !(o.life != null && o.life <= 0));
        continue;
      }
      if (!best.begun) {
        best.begun = true;
        const ok = EG.beginTurn(S, best, ev);
        if (S.over) return;
        if (best.hp <= 0) continue;
        if (!ok) { best.ap -= C().AP_ACT; best.begun = false; continue; }
      }
      if (best.kind === 'player') return;
      EG.enemyAct(S, best, ev);
      best.begun = false;
    }
  };

  // ---------- 関所 ----------
  // action: {actor, type:'move'|'attack'|'card'|'wait'|'search'|'item', ...}
  EG.resolveAction = function (S, a) {
    const ev = [];
    const u = EG.getUnit(S, a.actor);
    if (!u || u.hp <= 0 || S.over) { ev.push({ t: 'rejected', why: 'no actor' }); return ev; }
    const fl = S.floor;
    let cost = C().AP_ACT;
    switch (a.type) {
      case 'move': {
        const nx = u.x + a.dx, ny = u.y + a.dy;
        const v = F().unitAt(fl, nx, ny);
        if (v && v.side !== u.side) return EG.resolveAction(S, { actor: u.id, type: 'attack', target: v.id });
        if (v) { ev.push({ t: 'rejected', why: '塞がっている' }); return ev; }
        if (u.kind === 'player') {
          const ch = F().chestAt(fl, nx, ny);
          if (ch) { u.facing = EG.dirIndex(a.dx, a.dy); openChest(S, ch, ev); break; }
          const li = F().lightAt(fl, nx, ny);
          if (li) {
            u.facing = EG.dirIndex(a.dx, a.dy);
            if (li.lit) { ev.push({ t: 'rejected', why: '灯火はもう灯っている' }); return ev; }
            li.lit = true; S.balance.pending -= 1;
            const h = Math.round(u.hpMax * C().LIGHT_HEAL_PCT * EG.healMult(u) * (li.relit ? 1.5 : 1)); u.hp = Math.min(u.hpMax, u.hp + h); // 揺れで消えた灯火を灯し直すと1.5倍（案900）
            ev.push({ t: 'light', at: [nx, ny], heal: h, relit: !!li.relit }); li.relit = false;
            break;
          }
        }
        if (u.kind === 'player') {
          const cu = (fl.curios || []).find(c => c.x === nx && c.y === ny);
          if (cu) {
            u.facing = EG.dirIndex(a.dx, a.dy);
            if (cu.used) { ev.push({ t: 'rejected', why: 'もう何も起きない' }); return ev; }
            if (!useCurio(S, cu, ev)) return ev;
            break;
          }
        }
        if (!F().canStep(fl, u.x, u.y, a.dx, a.dy)) {
          // 壁へ向かう＝向きだけ変える（手番は使わない）
          const d = EG.dirIndex(a.dx, a.dy); if (d >= 0) u.facing = d;
          ev.push({ t: 'rejected', why: '壁' }); return ev;
        }
        if (EG.hasStatus(u, 'fear') && a.dx === 0 && a.dy === 0) { ev.push({ t: 'rejected' }); return ev; }
        moveUnit(S, u, a.dx, a.dy, ev);
        break;
      }
      case 'attack': {
        const v = EG.getUnit(S, a.target);
        if (!v || F().cheb(u, v) !== 1) { ev.push({ t: 'rejected', why: '届かない' }); return ev; }
        u.facing = EG.dirIndex(Math.sign(v.x - u.x), Math.sign(v.y - u.y));
        const dd0 = EG.ENEMIES[u.data];
        const lantern = !!(dd0 && dd0.lantern && F().terrain(fl, v.x, v.y) === 'fog');
        ev.push({ t: 'attack', id: u.id, target: v.id, from: [u.x, u.y], to: [v.x, v.y], claw2: !!(dd0 && dd0.claw2), lantern }); // from/to は演出用
        let power = C().ATTACK_POWER;
        if (EG.hasStatus(u, 'rage')) power *= 1.3;                                     // 番犬の咆哮
        if (dd0 && dd0.claw2) power *= 1 + 0.5 * (1 - v.hp / v.hpMax);                  // 二本爪：弱っているほど痛い
        if (lantern) power *= 1.6;                                                      // ランタン打ち：霧の中に強い
        // 群れ：近い仲間1体ごとに+10%（最大+30%）
        if (u.ai === 'swarm') {
          const n = fl.units.filter(o => o !== u && o.ai === 'swarm' && o.hp > 0 && F().cheb(o, u) <= 2).length;
          power *= 1 + Math.min(0.3, n * 0.1);
        }
        const dealt = EG.hitUnit(S, u, v, { power, poise: C().ATTACK_POISE }, ev);
        const dd = EG.ENEMIES[u.data];
        if (dd && dd.claw2 && dealt > 0 && v.hp > 0) EG.addStatus(S, v, 'bleed', 2, ev);
        if (dd && dd.drainAtk && dealt > 0 && u.hp > 0) { const h = Math.min(u.hpMax - u.hp, Math.round(dealt * dd.drainAtk * EG.healMult(u))); if (h > 0) { u.hp += h; ev.push({ t: 'heal', id: u.id, amount: h, at: [u.x, u.y], drain: true, from: [v.x, v.y] }); } }
        break;
      }
      case 'card': {
        const cid = u.hand[a.slot];
        const card = cid && EG.CARDS[cid];
        if (!card) { ev.push({ t: 'rejected', why: '札が無い' }); return ev; }
        if (!useCard(S, u, card, a.dir, ev)) return ev;
        if (EG.hasStatus(u, 'hoard') && cid !== 'c84') { if (u._stockUsed) u._stockUsed = false; else { u.stock = Math.min(5, (u.stock || 0) + 1); ev.push({ t: 'stock', n: u.stock, at: [u.x, u.y] }); } }
        u.hand.splice(a.slot, 1); u.discard.push(cid);
        cost = card.ap;
        if (S.duel && !S.duel.done && u.kind === 'player') { u.refill = false; } // 対面戦：引き直しはラウンドの始めだけ
        else if (u.refill) { u.refill = false; u.discard.push(...u.hand.splice(0)); EG.drawCards(S, u, EG.CONST.HAND_SIZE, ev); }
        else EG.drawCards(S, u, 1, ev);
        break;
      }
      case 'wait': {
        cost = C().AP_WAIT;
        if (a.cycle != null && u.hand[a.cycle]) {
          // 手札を1枚、山札の底へ戻して引き直す（設計05の2章）
          const c = u.hand.splice(a.cycle, 1)[0]; u.deck.unshift(c); EG.drawCards(S, u, 1, ev);
          ev.push({ t: 'cycle', card: c });
        } else ev.push({ t: 'wait', id: u.id });
        break;
      }
      case 'search': {
        let found = 0;
        for (const tr of fl.traps) if (!tr.found && !tr.spent && F().cheb(tr, u) <= 1 && EG.rng.chance(S, C().SEARCH_CHANCE)) { tr.found = true; found++; }
        ev.push({ t: 'search', found });
        break;
      }
      case 'item': {
        const it = EG.ITEMS[a.item];
        if (!it || !(S.inv.items[a.item] > 0)) { ev.push({ t: 'rejected', why: '道具が無い' }); return ev; }
        S.inv.items[a.item]--;
        if(a.item==='i01'){EG.removeStatus(u,'poison');EG.removeStatus(u,'bleed');}
        if (it.heal) { const h = Math.min(u.hpMax-u.hp,Math.round(u.hpMax * it.heal * EG.healMult(u))); u.hp += h; ev.push({ t: 'heal', id: u.id, amount: h, at: [u.x, u.y] }); }
        break;
      }
      case 'skill': {
        if (!EG.enemySkill(S, u, a, ev)) return ev;
        break;
      }
      default: ev.push({ t: 'rejected', why: 'unknown' }); return ev;
    }
    u.ap -= cost;
    if (u.kind === 'player') { S.turn++; u.begun = false; }
    return ev;
  };

  // 迷宮の置き物を調べる（案100 #83〜90）
  EG.poolHealth=p=>Math.max(Math.round(p.hpMax*0.2),p.hpMax-p.hp);
  function useCurio(S, cu, ev) {
    const p = EG.player(S), fl = S.floor;
    cu.used = true;
    switch (cu.id) {
      case 'altar': { // 祭壇の供物：手札を1枚捧げ、体力を戻し、まわりの炎と毒を清める
        if (!p.hand.length) { cu.used = false; ev.push({ t: 'rejected', why: '捧げる札が無い' }); return false; }
        const c = p.hand.shift(); p.discard.push(c);
        const h = Math.min(p.hpMax - p.hp, Math.round(p.hpMax * 0.3 * EG.healMult(p))); p.hp += h;
        for (const [x, y] of EG.area(p.x, p.y, 2)) { const t = F().terrain(fl, x, y); if (t === 'fire' || t === 'poison') F().setTerrain(fl, x, y, null); }
        ev.push({ t: 'curio', id: 'altar', at: [cu.x, cu.y], card: c, heal: h });
        if (h > 0) ev.push({ t: 'heal', id: p.id, amount: h, at: [p.x, p.y] });
        EG.drawCards(S, p, 1, ev, true);
        break;
      }
      case 'pool': { // 鏡像の泉：体力が「失った分」と入れ替わり、手札も引き直す（危ない賭け）
        const before = p.hp; p.hp = EG.poolHealth(p); // 満タンで触っても2割は残す
        p.discard.push(...p.hand.splice(0)); EG.drawCards(S, p, C().HAND_SIZE, ev, true);
        ev.push({ t: 'curio', id: 'pool', at: [cu.x, cu.y], before, after: p.hp });
        break;
      }
      case 'gear': { // 朽ちた観測機：この層の地図と罠が分かる
        for (let i = 0; i < fl.w * fl.h; i++) if (fl.tiles[i] !== EG.T.WALL) fl.seen[i] = 1;
        for (const tr of fl.traps) tr.found = true;
        ev.push({ t: 'curio', id: 'gear', at: [cu.x, cu.y] });
        break;
      }
      case 'portrait': { // 囁く肖像画：出口と宝箱を教える代わりに、デッキの札が1枚風化する（威力0.7倍。拠点の鎖の洗浄で戻る）
        const W = fl.w; fl.seen[fl.stairs.y * W + fl.stairs.x] = 1; for (const ch of fl.chests) fl.seen[ch.y * W + ch.x] = 1;
        const cands = p.deckList.filter(id => !(p.weathered || []).includes(id));
        const w = cands.length ? EG.rng.pick(S, cands) : null;
        if (w) (p.weathered = p.weathered || []).push(w);
        ev.push({ t: 'curio', id: 'portrait', at: [cu.x, cu.y], card: w });
        break;
      }
      case 'kaleido': { // 古い万華鏡：色が回って1色で止まる。この層の40手番、その属性の札が1.3倍
        const el = EG.rng.pick(S, ['fire', 'ice', 'thunder', 'spirit', 'earth']);
        S.kaleido = { el, until: S.turn + 40, layer: S.layer };
        ev.push({ t: 'curio', id: 'kaleido', at: [cu.x, cu.y], el });
        break;
      }
      case 'steps': { // 残った足跡：まだ開けていない宝箱（無ければ出口）への道が見える
        const tgt = fl.chests.find(c => !c.opened) || fl.stairs;
        const path = trail(fl, p, tgt);
        for (const [x, y] of path) fl.seen[y * fl.w + x] = 1;
        ev.push({ t: 'curio', id: 'steps', at: [cu.x, cu.y], path });
        break;
      }
      case 'rune': { // 血文字の碑：この層の魔物の弱みが分かる（受ける打撃+20%）
        let n = 0; for (const v of fl.units) if (v.kind === 'monster' && v.hp > 0) { EG.addStatus(S, v, 'exposed', 30, ev); n++; }
        ev.push({ t: 'curio', id: 'rune', at: [cu.x, cu.y], n });
        break;
      }
      case 'statue': { // 番人の石像：強い番人が目覚める。倒せば珍しい札が確実に出る
        const spot = EG.area(cu.x, cu.y, 1).find(([x, y]) => F().walkable(fl, x, y) && !F().blocksMove(fl, x, y) && !F().unitAt(fl, x, y));
        if (!spot) { cu.used = false; ev.push({ t: 'rejected', why: '石像は動かない' }); return false; }
        const g = EG.makeEnemy(S, S.chapter >= 3 ? 'm13' : 'm04', spot[0], spot[1], 'e' + (S.nextUid++));
        g.hp = g.hpMax = Math.round(g.hpMax * 1.4); g.name = '番人の' + g.name; g.statueGuard = true; g.alert = true; g.last = { x: p.x, y: p.y };
        fl.units.push(g);
        ev.push({ t: 'curio', id: 'statue', at: [cu.x, cu.y], spawn: spot });
        break;
      }
    }
    return true;
  }
  // 足跡の道（幅優先。置物のマスにも入れる＝目的の宝箱まで）
  function trail(fl, a, b) {
    const W = fl.w, prev = new Map([[a.y * W + a.x, -1]]), q = [[a.x, a.y]];
    for (let qi = 0; qi < q.length; qi++) {
      const [x, y] = q[qi]; if (x === b.x && y === b.y) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = ny * W + nx; if (!F().walkable(fl, nx, ny) || prev.has(k)) continue; prev.set(k, y * W + x); q.push([nx, ny]); }
    }
    const out = []; let k = b.y * W + b.x; if (!prev.has(k)) return out;
    while (k >= 0 && k !== a.y * W + a.x) { out.unshift([k % W, (k / W) | 0]); k = prev.get(k); }
    return out;
  }

  function openChest(S, ch, ev) {
    ch.opened = true;
    let echo = EG.rng.int(S, 6, 14);
    if (ch.sealed) { S.rareNext = true; ev.push({ t: 'chestSeal', at: [ch.x, ch.y] }); } // 封印の鎖を解く：次の3択は珍しい札が出やすい
    if (ch.trap) { // 鍵穴から青い火が漏れていた宝箱：毒の煙が出るが、残響が多い
      ev.push({ t: 'chestTrap', at: [ch.x, ch.y] });
      EG.addStatus(S, EG.player(S), 'poison', 3, ev);
      echo = Math.round(echo * 1.6);
    }
    if (S.coinBuff > 0) { echo = Math.round(echo * 1.5); S.coinBuff--; ev.push({ t: 'coin', at: [ch.x, ch.y] }); } // 古銭の打刻
    S.inv.echo += echo;
    ev.push({ t: 'chest', at: [ch.x, ch.y] });
    ev.push({ t: 'gain', what: 'echo', n: echo, at: [ch.x, ch.y] });
    const mat = EG.rng.pick(S, Object.keys(EG.MATERIALS));
    const n = EG.rng.int(S, 1, 3);
    S.inv.materials[mat] = (S.inv.materials[mat] || 0) + n;
    ev.push({ t: 'gain', what: 'mat', id: mat, n, at: [ch.x, ch.y] });
    // 札の報酬3択は段2で入れる（設計05の3章）
    S.pendingReward = (S.pendingReward || 0) + 1;
  }

  // 長居の罰（設計04の7章）：200手番で出口の方角が光る、300手番で秤の番犬が来る
  function lingering(S, ev) {
    const fl = S.floor;
    fl.age = (fl.age || 0) + 1; // この層での主人公の行動回数
    if (fl.age === C().LINGER_HINT) {
      const W = fl.w; fl.seen[fl.stairs.y * W + fl.stairs.x] = 1;
      ev.push({ t: 'linger', stage: 1, at: [fl.stairs.x, fl.stairs.y] });
    }
    if (fl.age === C().LINGER_HOUND && !fl.hound) {
      const p = EG.player(S);
      const dist = (function () { // 主人公から歩いて6〜10マスの床を探す
        const W = fl.w, d = new Array(fl.w * fl.h).fill(-1), q = [[p.x, p.y]]; d[p.y * W + p.x] = 0;
        for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!F().walkable(fl, nx, ny) || d[ny * W + nx] >= 0) continue; d[ny * W + nx] = d[y * W + x] + 1; q.push([nx, ny]); } }
        return q.filter(([x, y]) => d[y * W + x] >= 6 && d[y * W + x] <= 10 && !F().unitAt(fl, x, y));
      })();
      const spot = dist.length ? EG.rng.pick(S, dist) : null;
      if (spot) {
        const h = EG.makeEnemy(S, 'm90', spot[0], spot[1], 'e' + (S.nextUid++));
        h.alert = true; h.last = { x: p.x, y: p.y };
        fl.units.push(h); fl.hound = true;
        ev.push({ t: 'linger', stage: 2, at: spot });
      }
    }
  }

  // 動く罠（振り子の刃）：周期の1手番前に予告し、次に一列を斬る
  function floorTraps(S, ev) {
    const fl = S.floor;
    for (const tr of fl.traps) {
      const d = EG.TRAPS[tr.id]; if (!d || !d.pendulum) continue;
      const ph = S.turn % d.pendulum;
      const mine = S.telegraphs.find(t => t.owner === 'trap' && t.trapAt && t.trapAt[0] === tr.x && t.trapAt[1] === tr.y);
      if (ph === d.pendulum - 1 && !mine) {
        const horiz = F().walkable(fl, tr.x - 1, tr.y) || F().walkable(fl, tr.x + 1, tr.y);
        const tiles = [[tr.x, tr.y], horiz ? [tr.x - 1, tr.y] : [tr.x, tr.y - 1], horiz ? [tr.x + 1, tr.y] : [tr.x, tr.y + 1]].filter(([x, y]) => F().walkable(fl, x, y));
        S.telegraphs.push({ owner: 'trap', kind: 'pendulum', tiles, trapAt: [tr.x, tr.y], turn: S.turn });
        if (EG.isVisible(S, tr.x, tr.y)) ev.push({ t: 'telegraph', id: 'trap', kind: 'pendulum', at: [tr.x, tr.y], tiles });
      } else if (ph === 0 && mine) {
        S.telegraphs = S.telegraphs.filter(t => t !== mine);
        ev.push({ t: 'pendulum', at: [tr.x, tr.y], tiles: mine.tiles, seen: EG.isVisible(S, tr.x, tr.y) });
        for (const [x, y] of mine.tiles) { const v = F().unitAt(fl, x, y); if (v && v.kind !== 'obstacle') EG.hitUnit(S, null, v, { power: d.power, fixed: d.fixed, noSide: true, poise: 20 }, ev); }
      }
    }
  }

  // 4章：塔の軋み（Gemini 案891・934）。CREAK 手番ごとに塔が傾き、全員が1マス滑る。1手番前に知らせる。
  // 滑った先に誰かいればぶつかって両方が打たれる（敵どうしの事故も起きる）
  const CREAK = 12;
  EG.CREAK = CREAK;
  EG.isEven = S => !!S.balance && Math.abs((S.balance.value || 0) + (S.balance.pending || 0)) <= 4; // 均衡（±4以内）
  function towerCreak(S, ev) {
    const fl = S.floor; if (!fl || fl.duel || (fl.chapter || S.chapter) !== 4) return;
    const ph = S.turn % CREAK, dir = Math.floor((ph === CREAK - 1 ? S.turn + 1 : S.turn) / CREAK) % 2 ? -1 : 1; /* 予告と同じ向きに滑る（向きは滑る手番で決める） */
    if (ph === CREAK - 1) { ev.push({ t: 'creakWarn', dir, hold: !!S.creakHold, even: EG.isEven(S) }); return; }
    if (ph !== 0 || S.turn === 0) return;
    if (S.creakHold) { S.creakHold = false; ev.push({ t: 'creakHeld' }); return; } // 重りの札で1回止まる（案896）
    const even = EG.isEven(S); // 天秤が均衡なら、ぶつかった時の傷をレンだけ天秤が半分肩代わり（案903）
    const us = fl.units.filter(v => v.hp > 0 && v.kind !== 'obstacle').sort((a, b) => dir > 0 ? b.x - a.x : a.x - b.x); // 傾く側から順に
    let slid = 0;
    for (const v of us) {
      const nx = v.x + dir;
      if (!F().walkable(fl, nx, v.y)) continue;
      const o = F().unitAt(fl, nx, v.y);
      if (o) { if (o.kind !== 'obstacle') { const fx6 = u => (even && u.kind === 'player') ? 3 : 6; EG.hitUnit(S, null, v, { fixed: fx6(v), power: 100, noSide: true }, ev); EG.hitUnit(S, null, o, { fixed: fx6(o), power: 100, noSide: true }, ev); ev.push({ t: 'slam', at: [nx, v.y] }); } continue; }
      const from = [v.x, v.y]; v.x = nx; ev.push({ t: 'moved', id: v.id, from, to: [v.x, v.y], pulled: true }); slid++; v._slid = true;
    }
    for (const v of us) if (v._slid) { delete v._slid; if (v.hp > 0) enterTile(S, v, ev); } // 全員が滑り終わってから床を判定（Codex デバッグ第1回：滑って階段・軋み板に乗っても反応しなかった）
    if (S.balance) S.balance.pending = (S.balance.pending || 0) + dir * 1;
    for (const li of fl.lights) if (li.lit) { li.lit = false; li.relit = true; ev.push({ t: 'lightOut', at: [li.x, li.y] }); } // 揺れで灯火が消える。灯し直すと効きが強い（案900）
    ev.push({ t: 'creak', dir, n: slid, even });
  }
  // 5章：光の帯は8手番ごとに1マス動く。手番の始めに光の中なら天秤が保存へ、影なら侵食へ少し寄る
  function skyLight(S, ev) {
    const fl = S.floor; if (!fl || !fl.light || fl.duel) return;
    const p = EG.player(S); if (p && S.balance) S.balance.pending = (S.balance.pending || 0) + (EG.isLit(fl, p.x) ? -0.1 : 0.1);
    if (S.turn % 8 === 0) { fl.light.shift++; ev.push({ t: 'skyShift' }); }
  }

  // プレイヤーの行動 → 敵の番 → 視界更新、までを1つに
  EG.playerAct = function (S, action) {
    const ev = EG.resolveAction(S, Object.assign({ actor: 'p' }, action));
    if (ev.some(e => e.t === 'rejected') && !ev.some(e => e.t === 'moved' || e.t === 'damage' || e.t === 'card')) return ev;
    if (ev.some(e => e.t === 'stairs')) { EG.computeVisible(S); return ev; }
    EG.advance(S, ev);
    floorTraps(S, ev);
    towerCreak(S, ev);
    skyLight(S, ev);
    lingering(S, ev);
    EG.computeVisible(S);
    return ev;
  };
})();
