'use strict';
// 地形の仕掛け（作業A6）。scenario_v0.2.md 4章の6つの仕組み
// ①高さが変わるマス（昇降機）②はしご ④崩れる足場 ⑤暗闇 ⑥ダメージ床 ＋ スイッチ（events の tiles）
// ③押し出し・落下は技の効果（effects.js の push）。落下の処理は fallUnit() を使える
//
// 戦場データに書くもの（js/data/battles/index.js）
//   地形 'l' はしご・'e' 昇降機・'b' 木の足場・'m' 鉱滓・'x' 穴 は地形の文字だけで働く
//   lift:    { heights: [0, 4], every: 1 }   昇降機の床（地形 'e'）がこの高さを順に回る。every ラウンドごと
//   crumble: { tiles: [[x, y], ...], perRound: 2 }  手番に関係なく、毎ラウンド端から崩れる（3-2 大堰）
//   water:   { levels: [0, 2], every: 2 }  水位（N-3 貯水槽）。元の高さが水位より低いマスは水（'w'）になり、高さ＝水位（泳ぐ者も一緒に上下）
//   scale:   { left: [[x, y]...], right: [...], base: 2, max: 2 }  天秤の皿（3-3）。乗っている人数の差で左右の高さが変わる。
//            多い側が下がり、少ない側が上がる（差は max まで）。手番の終わりごとに釣り合いを取り直す。乗っている者も一緒に動く
//   dark:    { lights: [[x, y, 半径]], torches: [[x, y]], torchRadius: 2 }  暗闇（光の届くマスだけ見える）
//
// 予告（docs/設定_演出.md「地形ギミックの演出」）：描画は tile の次の値を見る
//   t.nextH   昇降機の次の高さ（数字を出す）
//   t.crack   次に崩れる（ひび割れを描く）
//   t.torch   拾える松明
// Bus：'gimmick' { kind: 'lift' | 'crack' | 'collapse' | 'fall' | 'hurt' | 'torch' | 'switch', tiles?, unit?, damage? }
//      'seal' { tiles, caster, left, right }  天秤で黒竜を封じた（3-3、trySeal）

const Gimmick = {
  // 戦闘の開始時（initState から）
  init() {
    const d = Battle.def();
    S.lift = null; S.scaffolds = []; S.crumble = null; S.dark = null; S.water = null; S.scale = null;
    // ①昇降機
    const liftTiles = S.tiles.filter((t) => TERRAIN[t.t].lift);
    if (liftTiles.length) {
      const cfg = d.lift || { heights: [0, 4], every: 1 };
      S.lift = { tiles: liftTiles, heights: cfg.heights, every: cfg.every || 1, at: 0 };
      for (const t of liftTiles) t.h = cfg.heights[0];
      this.markLift();
    }
    // ①水位
    if (d.water) {
      for (const t of S.tiles) { t.baseH = t.h; t.baseT = t.t; }
      S.water = { levels: d.water.levels, every: d.water.every || 2, at: 0 };
      this.applyWater(); this.markWater();
    }
    // ①天秤の皿
    if (d.scale) {
      const pick = (list) => list.map(([x, y]) => tile(x, y)).filter(Boolean);
      S.scale = { left: pick(d.scale.left), right: pick(d.scale.right), base: d.scale.base ?? 2, max: d.scale.max ?? 2, sealMin: d.scale.sealMin ?? 1, tilt: 0 };
      this.balance(true);
    }
    // ④木の足場：つながった 'b' のマスを1つの足場とみなす
    const seen = new Set();
    for (const t of S.tiles) {
      if (!TERRAIN[t.t].crumble || seen.has(t)) continue;
      const group = [], q = [t]; seen.add(t);
      while (q.length) {
        const a = q.shift(); group.push(a);
        for (const [dx, dy] of DIRS) {
          const b = tile(a.x + dx, a.y + dy);
          if (b && TERRAIN[b.t].crumble && !seen.has(b)) { seen.add(b); q.push(b); }
        }
      }
      S.scaffolds.push({ tiles: group, load: TERRAIN[t.t].crumble, cracked: false });
    }
    // ④時間で崩れる足場
    if (d.crumble) S.crumble = { order: d.crumble.tiles.map(([x, y]) => tile(x, y)).filter(Boolean), per: d.crumble.perRound || 1, next: 0 };
    if (S.crumble) this.markCrumble();
    // ⑤暗闇
    if (d.dark) {
      S.dark = { lights: (d.dark.lights || []).map(([x, y, r]) => ({ x, y, r })), torchRadius: d.dark.torchRadius || 2 };
      for (const [x, y] of d.dark.torches || []) { const t = tile(x, y); if (t) t.torch = true; }
    }
  },

  // ---------- ①昇降機 ----------
  markLift() {
    const L = S.lift;
    const next = L.heights[(L.at + 1) % L.heights.length];
    for (const t of L.tiles) t.nextH = GIMMICK.liftWarn ? next : null;
  },
  moveLift() {
    const L = S.lift;
    L.at = (L.at + 1) % L.heights.length;
    const h = L.heights[L.at];
    for (const t of L.tiles) t.h = h;
    log(`昇降機が動いた（高さ${h}）`);
    Bus.emit('gimmick', { kind: 'lift', tiles: L.tiles, h });
    this.markLift();
  },

  // ---------- ①水位 ----------
  waterLevel(at = S.water.at) { return S.water.levels[at % S.water.levels.length]; },
  floods(t, lv) { return !TERRAIN[t.baseT].block && t.baseH < lv; },
  applyWater() {
    const lv = this.waterLevel();
    for (const t of S.tiles) {
      if (this.floods(t, lv)) { t.t = 'w'; t.h = lv; } else { t.t = t.baseT; t.h = t.baseH; }
    }
  },
  markWater() {
    const next = this.waterLevel(S.water.at + 1);
    for (const t of S.tiles) {
      const h = this.floods(t, next) ? next : t.baseH;
      t.nextH = GIMMICK.liftWarn && h !== t.h ? h : null;
    }
  },
  moveWater() {
    const before = this.waterLevel();
    S.water.at = (S.water.at + 1) % S.water.levels.length;
    const lv = this.waterLevel();
    this.applyWater();
    log(lv > before ? `<span style="color:#9fd4ff">水位が上がった（高さ${lv}）</span>` : `水位が下がった（高さ${lv}）`);
    Bus.emit('gimmick', { kind: 'lift', tiles: S.tiles.filter((t) => this.floods(t, Math.max(lv, before))), h: lv, water: true });
    this.markWater();
  },

  // ---------- ①天秤の皿 ----------
  // force：守護機構などが無理に傾ける量（次の釣り合いまで足す）
  balance(quiet = false, force = 0) {
    const C = S.scale, on = (ts) => ts.filter((t) => unitAt(t.x, t.y)).length;
    const tilt = clamp(on(C.left) - on(C.right) + force, -C.max, C.max);
    const changed = tilt !== C.tilt;
    C.tilt = tilt;
    for (const t of C.left) t.h = C.base - tilt;
    for (const t of C.right) t.h = C.base + tilt;
    if (changed && !quiet) {
      log(`天秤が傾いた（左 ${C.base - tilt}・右 ${C.base + tilt}）`);
      Bus.emit('gimmick', { kind: 'lift', tiles: [...C.left, ...C.right], scale: true });
    }
  },

  // ---------- ④崩れる足場 ----------
  load(group) { return group.tiles.filter((t) => unitAt(t.x, t.y)).length; },
  checkScaffolds() {
    for (const g of S.scaffolds) {
      if (g.gone) continue;
      const n = this.load(g);
      if (n < g.load) continue;
      if (g.cracked) { g.gone = true; this.collapse(g.tiles); continue; }
      g.cracked = true;
      for (const t of g.tiles) t.crack = true;
      log(`<span style="color:#ffcf7a">木の足場がきしんでいる……（${g.load}人以上が乗ったまま次の手番が終わると崩れる）</span>`);
      Bus.emit('gimmick', { kind: 'crack', tiles: g.tiles });
    }
  },
  markCrumble() {
    const C = S.crumble;
    for (const t of C.order.slice(C.next, C.next + C.per)) t.crack = true;
  },
  crumbleRound() {
    const C = S.crumble;
    const tiles = C.order.slice(C.next, C.next + C.per);
    if (!tiles.length) return;
    C.next += C.per;
    this.collapse(tiles);
    this.markCrumble();
  },
  // マスを穴にし、乗っていたユニットを落とす
  collapse(tiles) {
    const riders = tiles.map((t) => unitAt(t.x, t.y)).filter(Boolean);
    for (const t of tiles) { t.t = 'x'; t.crack = false; }
    log('<b>足場が崩れた！</b>');
    Bus.emit('gimmick', { kind: 'collapse', tiles });
    for (const u of riders) this.fallUnit(u);
  },
  // 足もとが無くなったユニットを、いちばん近くて低い通れるマスへ落とす。行き先が無ければ撤退
  fallUnit(u, from = tile(u.x, u.y)) {
    const ok = (t) => t && !TERRAIN[t.t].block && !unitAt(t.x, t.y) && t.h <= from.h;
    const dest = S.tiles.filter(ok).sort((a, b) =>
      (Math.abs(a.x - u.x) + Math.abs(a.y - u.y)) - (Math.abs(b.x - u.x) + Math.abs(b.y - u.y)) || a.h - b.h)[0];
    if (!dest) { despawn(u, '奈落へ落ちて撤退した'); u.fell = true; return; }
    const dh = Math.max(1, from.h - dest.h);
    u.x = dest.x; u.y = dest.y;
    const dmg = Math.max(1, Math.round(u.st.hp * GIMMICK.fallPerHeight * dh));
    log(`${u.name}は落ちた`);
    Bus.emit('gimmick', { kind: 'fall', unit: u, tiles: [dest], damage: dmg });
    dealDamage(u, u, dmg, { rel: 'front' });
  },

  // ---------- ⑤暗闇 ----------
  isLit(x, y) {
    if (!S.dark) return true;
    const near = (p, r) => Math.abs(p.x - x) + Math.abs(p.y - y) <= r;
    if (S.dark.lights.some((l) => near(l, l.r))) return true;
    return S.units.some((u) => u.alive && u.torch && near(u, S.dark.torchRadius));
  },
  // 描画とパネル用：そのユニットが見えるか（味方は常に見える）
  visible(u) { return u.team === 'player' || this.isLit(u.x, u.y); },

  // ---------- 呼ばれる場所（rules.js） ----------
  onRound() {
    if (S.lift && (S.round - 1) % S.lift.every === 0) this.moveLift();
    if (S.water && S.round > 1 && (S.round - 1) % S.water.every === 0) this.moveWater();
    if (S.crumble) this.crumbleRound();
  },
  onTurnStart(u) {
    const T = TERRAIN[tile(u.x, u.y).t];
    if (T.hurt && u.alive) {
      const d = Math.min(u.hp - 1, Math.max(1, Math.floor(u.st.hp * T.hurt)));
      if (d > 0) { u.hp -= d; popup(u, `${d}`, '#ff7a4a'); log(`${u.name}は${T.name}で${d}ダメージ`); }
      Bus.emit('gimmick', { kind: 'hurt', unit: u, damage: d });
    }
  },
  onMoved(u) {
    const t = tile(u.x, u.y);
    if (t.torch) {
      delete t.torch; u.torch = true;
      log(`${u.name}は松明を拾った`);
      Bus.emit('gimmick', { kind: 'torch', unit: u, tiles: [t] });
    }
  },
  onTurnEnd(u) {
    if (S.scaffolds.length) this.checkScaffolds();
    if (S.scale) { this.balance(); if (u && u.team === 'player') this.trySeal(); }
  },

  // ---------- 天秤で黒竜を封じる（提案6、3-3） ----------
  // 黒竜の予告中に、左右の皿にsealMin 人以上ずつ乗り、人数（味方だけ）が等しい状態で味方の手番を終えると封印。
  // 予告を消し、その戦闘ではもう唱えない（S.eclipseUsed は spirits.js が予告時に立てる）
  // Bus：'seal' { tiles: 皿のマス, caster, left, right }
  // 封印の人数は味方だけを数える（敵が乗っても数に入らない。皿の傾きは balance() が敵味方とも数える）
  scaleCount() {
    const C = S.scale; if (!C) return null;
    const on = (ts) => ts.filter((t) => { const o = unitAt(t.x, t.y); return o && o.alive && o.team === 'player'; }).length;
    return { left: on(C.left), right: on(C.right) };
  },
  sealReady() {
    const n = this.scaleCount();
    return !!n && n.left >= S.scale.sealMin && n.left === n.right;
  },
  // 黒竜の予告が出た（events の when.flag 'eclipse_warn' で知らせる）
  onTelegraph(t) { if (t.skill.eclipse && S.scale) S.flags.eclipse_warn = true; },
  trySeal() {
    const eclipse = S.telegraphs.filter((t) => t.skill.eclipse);
    if (!eclipse.length || !this.sealReady()) return false;
    const n = this.scaleCount();
    S.telegraphs = S.telegraphs.filter((t) => !t.skill.eclipse);
    for (const t of eclipse) Bus.emit('telegraphCancel', t);
    S.eclipseSealed = true;
    S.flags.eclipse_sealed = true;
    log(`<b>天秤が水平になった。鎖が光り、黒竜は封じられた</b>（左 ${n.left}・右 ${n.right}）`);
    Bus.emit('seal', { tiles: [...S.scale.left, ...S.scale.right], caster: eclipse[0].caster, left: n.left, right: n.right });
    return true;
  },
  // イベントの tiles：[[x, y, 高さ, 地形?]] マスを書き換える（スイッチで橋が下りる など）
  setTiles(list) {
    const changed = [];
    for (const [x, y, h, t] of list) {
      const a = tile(x, y); if (!a) continue;
      if (h !== undefined && h !== null) a.h = h;
      if (t) a.t = t;
      changed.push(a);
    }
    Bus.emit('gimmick', { kind: 'switch', tiles: changed });
  },
};
Bus.on('telegraph', (t) => Gimmick.onTelegraph(t));
