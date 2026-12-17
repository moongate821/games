'use strict';
// 道中（分かれ道の地図）。docs/設定_道中.md 1章。数値と文章は js/data/road.js
// 街で「○○へ」を選ぶと、戦場の前に3つの節を通る。進み具合は Game.state.road[戦場ID] に残る（セーブされる）
// 地図と戦果の描画は js/scenes/road.js。

const Road = {
  id: null,          // 行き先の戦場
  arrive: null,      // 着いたら呼ぶ（出撃準備）
  saved: null,       // 遭遇戦の間、本筋の Game.mission を預かる
  pending: null,     // 遭遇戦の後にすること

  // ---------- 決まった乱数（戦場ごとに同じ道） ----------
  rng(seed) {
    let h = 2166136261;
    for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  },
  pickW(r, table) {
    const total = Object.values(table).reduce((a, b) => a + b, 0); let x = r() * total;
    for (const [k, w] of Object.entries(table)) if ((x -= w) < 0) return k;
    return Object.keys(table)[0];
  },
  chapter(id) {
    if (id.startsWith('3-')) return 3;
    if (/^[NCL]-/.test(id)) return 2;
    return ['1-3', '1-4'].includes(id) ? 1.5 : 1;
  },
  missionLv(id) {
    const es = BATTLES[id]?.enemies || [];
    return es.length ? es.reduce((a, e) => a + (e.lv || 1), 0) / es.length : 3;
  },
  // 出撃する仲間（出撃枠の先頭から ROAD_RULES.party 人。空なら加入順）の平均Lv
  partyLv() {
    const all = joined(), ids = (Game.mission?.lineup || []).filter(Boolean);
    let ms = ids.map((m) => all.find((p) => p.id === m)).filter(Boolean);
    if (!ms.length) ms = all;
    ms = ms.slice(0, ROAD_RULES.party);
    return ms.length ? ms.reduce((a, m) => a + m.lv, 0) / ms.length : 1;
  },
  monsters(id) {
    const ch = this.chapter(id);
    return Object.entries(ROAD_MONSTERS).filter(([k]) => +k <= ch).flatMap(([, list]) => list);
  },
  state(id = this.id) {
    const s = Game.state;
    s.road = s.road || {};
    return (s.road[id] = s.road[id] || { step: 0, picks: [], done: false });
  },
  // 節の並び：[[種類, 種類], ...]
  plan(id) {
    const r = this.rng('road:' + id), out = [];
    for (let i = 0; i < ROAD_RULES.steps; i++) {
      const a = this.pickW(r, ROAD_RULES.weights);
      let b = a; for (let k = 0; k < 20 && b === a; k++) b = this.pickW(r, ROAD_RULES.weights);
      out.push([a, b]);
    }
    if (!out.some((p) => p.includes('battle'))) out[1][0] = 'battle'; // 遭遇戦は必ず一つは選べる
    return out;
  },

  // ---------- 入口 ----------
  needed(id) { return !Game.debug && BATTLES[id] && !ROAD_RULES.skip.includes(id) && !this.state(id).done; },
  go(id, arrive) {
    this.id = id; this.arrive = arrive;
    if (!this.needed(id)) { arrive(); return; }
    this.show();
  },
  show(msg = '') {
    const id = this.id, st = this.state(), plan = this.plan(id);
    if (typeof Music !== 'undefined') Music.play('daily');
    RoadView.map(id,st,plan,msg);
  },
  choose(kind) {
    const st = this.state();
    st.picks[st.step] = kind;
    ({ battle: () => this.encounter({}), merchant: () => this.merchant(), treasure: () => this.treasure(), camp: () => this.camp(), event: () => this.event() })[kind]();
  },
  next(msg = '') {
    const st = this.state();
    st.step = Math.min(ROAD_RULES.steps, st.step + 1);
    delete BATTLES.road;
    if (typeof Saves !== 'undefined') Saves.write('auto');
    this.show(msg);
  },
  finish() {
    this.state().done = true;
    this.arrive();
  },

  // ---------- 報酬 ----------
  give(items) {
    const names = [];
    for (const [id, n] of Object.entries(items || {})) if (ITEMS[id] && n > 0) { stock(id, n); names.push(ITEMS[id].name + (n > 1 ? '×' + n : '')); }
    return names;
  },
  expAll(n) {
    if (!n || typeof Progress === 'undefined') return [];
    const up = [];
    for (const m of joined()) if (Progress.gainExp(m, n)) up.push(m.name);
    return up;
  },
  affixFor(it) {
    const ok = Object.entries(AFFIXES).filter(([, a]) => a.on.includes(it.kind) && (!a.wtype || a.wtype.includes(it.wtype)) && (!a.rare || Math.random() < 0.2));
    return ok.length ? ok[Math.floor(Math.random() * ok.length)][0] : null;
  },
  randomGear(tiers, affix) {
    const ids = Object.entries(ITEMS).filter(([, it]) => ['weapon', 'armor'].includes(it.kind) && tiers.includes(it.tier) && it.price > 0 && !it.only).map(([id]) => id);
    const id = ids[Math.floor(Math.random() * ids.length)];
    const af = affix ? this.affixFor(ITEMS[id]) : null;
    return af ? joinItemId(id, af, 0) : id;
  },
  randomMat(withCore) {
    const ids = Object.entries(ITEMS).filter(([, it]) => it.kind === 'mat' && (withCore || it.mat === 'beast')).map(([id]) => id);
    return ids[Math.floor(Math.random() * ids.length)];
  },
  loot(guarded) {
    const ch = Math.floor(this.chapter(this.id)), T = ROAD_TREASURE, tiers = T.tierByChapter[ch];
    if (guarded) return { [this.randomGear(tiers, true)]: 1 };
    const kind = this.pickW(Math.random, Object.fromEntries(T.table));
    if (kind === 'mat') return { [this.randomMat(ch >= 2)]: 1 + Math.floor(Math.random() * 2) };
    if (kind === 'gear') return { [this.randomGear(tiers, Math.random() < T.affixChance)]: 1 };
    if (kind === 'use') return { [T.uses[Math.floor(Math.random() * T.uses.length)]]: 1 + Math.floor(Math.random() * 2) };
    return { sky_drop: 1 };
  },

  // ---------- 節の中身 ----------
  treasure(fromEvent = false) {
    if (!fromEvent && Math.random() < ROAD_RULES.guardChance) {
      this.encounter({ guard: true, intro: '宝箱の前に、魔物が陣取っている！' });
      return;
    }
    const got = this.give(this.loot(false));
    this.next('◆ ' + (fromEvent ? '' : '道ばたの岩陰に、古い箱が埋もれていた。') + got.join('、') + 'を手に入れた。');
  },
  camp() {
    const here = new Set(joined().map((m) => m.id));
    const talks = ROAD_CAMP.filter((c) => here.has(c.who));
    const t = talks[Math.floor(Math.random() * talks.length)];
    const finish = () => {
      const up = this.expAll(ROAD_RULES.campExp);
      this.next('☾ 焚き火を囲んで、一夜を明かした。全員が経験値＋' + ROAD_RULES.campExp + (up.length ? '。' + up.join('、') + 'のLvが上がった！' : '。'));
    };
    if (!t || typeof Dialogue === 'undefined') { finish(); return; }
    SCRIPTS.__road = [...t.lines.map(([who, text]) => ({ who, text })), { end: true }];
    Dialogue.play('__road', finish);
  },
  merchant() {
    const ch = Math.floor(this.chapter(this.id)), tiers = ROAD_TREASURE.tierByChapter[ch], R = ROAD_RULES.merchant;
    const stockIds = [this.randomGear(tiers, true)];
    while (stockIds.length < R.count) {
      const id = Math.random() < 0.5 ? this.randomGear(tiers, false) : ROAD_TREASURE.uses[Math.floor(Math.random() * ROAD_TREASURE.uses.length)];
      if (!stockIds.includes(id)) stockIds.push(id);
    }
    const limited = Object.fromEntries(stockIds.map((id) => [id, ITEMS[id].kind === 'use' ? 3 : 1]));
    Market.open({ title: '行商人', place: '道中　／　' + BATTLES[this.id].name + 'への道', greet: '「おや、義勇隊の方々。掘り出し物がありますよ。素材も高く買いましょう」',
      stock: stockIds, limited, buyRate: R.buyRate, matRate: R.matRate, back: () => this.next('⚖ 行商人と別れた。'), backLabel: '先へ進む' });
  },
  event() {
    const ch = this.chapter(this.id), r = this.rng('event:' + this.id + ':' + this.state().step);
    const list = ROAD_EVENTS.filter((e) => !e.from || e.from <= ch);
    const ev = list[Math.floor(r() * list.length)];
    const here = new Set(joined().map((m) => m.id));
    Game.page('road', '道中　／　出来事', ev.title, '<p>' + ev.text + '</p>');
    for (const c of ev.choices) {
      if (c.need && !here.has(c.need)) continue;
      const b = action(c.label, () => this.resolve(c));
      if (c.cost?.item && !Game.state.bag[c.cost.item]) { b.disabled = true; b.textContent += '（' + ITEMS[c.cost.item].name + 'がない）'; }
      if (c.cost?.gold && Game.state.gold < c.cost.gold) b.disabled = true;
    }
  },
  resolve(c) {
    let res = c.result || {};
    if (res.gamble) res = res.gamble[Math.floor(Math.random() * res.gamble.length)];
    if (c.cost?.item) stock(c.cost.item, -1);
    if (c.cost?.gold) Game.state.gold -= c.cost.gold;
    const lines = [c.after].filter(Boolean);
    const got = this.give(res.items);
    if (res.gold && !res.battle) { Game.state.gold += res.gold; got.push('銀貨' + res.gold + '枚'); }
    if (got.length) lines.push(got.join('、') + 'を手に入れた。');
    if (res.exp) { const up = this.expAll(res.exp); lines.push('全員が経験値＋' + res.exp + (up.length ? '（' + up.join('、') + 'がLvアップ）' : '')); }
    if (res.battle) { this.encounter({ kind: res.battle, prize: res.gold || 0, intro: lines.join('<br>') }); return; }
    if (res.treasure) { const g = this.give(this.loot(false)); lines.push('◆ ' + g.join('、') + 'を見つけた。'); }
    this.next('？ ' + (lines.join('　') || '何事もなかった。'));
  },

  // ---------- 遭遇戦 ----------
  // 遭遇戦の戦場データを組み立てる（バランス確認からも呼ぶ）
  build(id, opt = {}) {
    const ch = this.chapter(id);
    const mapKey = Object.keys(ROAD_MAPS)[Math.floor(Math.random() * Object.keys(ROAD_MAPS).length)], map = ROAD_MAPS[mapKey];
    const strong = opt.kind === 'strong' || opt.guard;
    const base = (this.missionLv(id) + (opt.partyLv ?? this.partyLv())) / 2; // 行き先の敵と仲間のLvの中間
    const lv = Math.max(2, Math.round(base) + ROAD_RULES.lvOffset + (strong ? ROAD_RULES.strongLv : 0));
    let types;
    if (opt.kind === 'mercenary') types = ROAD_MERCENARIES.map((m) => m.type);
    else {
      const pool = this.monsters(id), weighted = pool.flatMap((t) => (map.like.includes(t) ? [t, t] : [t]));
      const c = ROAD_RULES.count, n = Math.min(c.max, c.base + (ch >= 2 ? c.ch2 : 0) + (strong ? c.strong : Math.random() < 0.5 ? c.random : 0));
      types = Array.from({ length: n }, () => weighted[Math.floor(Math.random() * weighted.length)]);
    }
    const enemies = types.map((type, i) => {
      const [x, y] = map.enemyAt[i % map.enemyAt.length];
      return { type, lv: opt.kind === 'mercenary' ? lv + ROAD_RULES.mercLv : lv, x, y, dir: 1, machine: !!ENEMY_TYPES[type]?.machine };
    });
    const battle = { name: '道中　' + map.name, goal: opt.kind === 'mercenary' ? '傭兵を倒せ' : '魔物を全滅させよ', victory: { type: 'annihilate' },
      heights: map.heights, terrain: map.terrain, rot: 2, deploy: ROAD_DEPLOY.slice(0, ROAD_RULES.party), deployDir: 3, enemies, bgm: 'battle', expRate: ROAD_RULES.expRate, gold: 0 };
    return { battle, types, map };
  },
  // opt：{ guard, kind: 'normal'|'strong'|'mercenary', prize, intro }
  encounter(opt) {
    const id = this.id;
    const { battle, types, map } = this.build(id, opt);
    BATTLES.road = battle;
    const enemies = battle.enemies;
    this.pending = { opt, lv: enemies.reduce((a, e) => a + e.lv, 0), map: map.name };
    // 出撃準備：本筋の出撃枠の顔ぶれを先頭から使う（遭遇戦は ROAD_RULES.party 人）
    this.saved = Game.mission;
    const lineup = (Game.mission.lineup || joined().map((m) => m.id)).filter(Boolean).slice(0, ROAD_RULES.party);
    while (lineup.length < ROAD_RULES.party) lineup.push('');
    Game.mission = { id: 'road', road: true, win: null, lose: null, lineup };
    this.pending.title = map.name + 'で' + [...new Set(types.map((t) => ENEMY_TYPES[t].name))].join('・') + 'に出くわした！';
    this.prepareEncounter();
  },
  // 遭遇戦の出撃準備（配置を変えると Game.prepare 経由でここに戻る）
  prepareEncounter() {
    const p = this.pending, es = BATTLES.road.enemies;
    Game.page('road', '道中　／　遭遇戦', p.title,
      (p.opt.intro ? '<p>' + p.opt.intro + '</p>' : '') + '<p>敵 Lv' + es[0].lv + '　' + es.length + '体。道中は仲間' + ROAD_RULES.party + '人で戦う。勝てば銀貨と素材。負けても先へは進める（銀貨を1割落とす）。</p><div id="formation"></div>');
    Formation.draw();
    action('戦う', () => this.fight()).disabled = !Formation.members().length;
    action('編成・装備', () => Camp.open(joined()[0], () => this.prepareEncounter()));
  },
  fight() {
    Game.screen = 'battle'; scene.hidden = true; battlePage.hidden = false;
    if (typeof syncSpeed === 'function') syncSpeed();
    Camera.reset(); Fx.reset();
    Formation.start((data) => Game.result(data));
  },
  // 戦闘の終わり（Game.result から回ってくる）
  battleEnd(data) {
    const p = this.pending || { opt: {}, lv: 0 };
    Game.mission = this.saved || Game.mission; this.saved = null;
    const s = Game.state, lines = [];
    if (data.win) {
      settleBag(s.bag);
      const gold = p.lv * ROAD_RULES.goldPerLv + (p.opt.prize || 0);
      s.gold += gold; lines.push('銀貨 ' + gold + ' 枚');
      const mats = {};
      for (const u of S.units) if (u.team === 'enemy' && !u.alive && u.mat) {
        mats[u.mat] = (mats[u.mat] || 0) + 1;
        if (this.chapter(this.id) >= 2 && ITEMS[u.mat].mat === 'beast' && Math.random() < ROAD_RULES.coreChance) { const c = this.randomMat(true); if (ITEMS[c].mat === 'core') mats[c] = (mats[c] || 0) + 1; }
      }
      lines.push(...this.give(mats));
      if (p.opt.guard) lines.push(...this.give(this.loot(true)).map((n) => '◆ ' + n));
    } else {
      const lost = Math.floor(s.gold * ROAD_RULES.loseGold);
      s.gold -= lost; lines.push(lost ? '銀貨を ' + lost + ' 枚落とした' : '落とす銀貨もなかった');
    }
    const ups = Object.entries(data.members || {}).filter(([, m]) => m.levels).map(([id]) => CHARACTERS[id].name);
    delete BATTLES.road;
    const st = this.state(); st.step = Math.min(ROAD_RULES.steps, st.step + 1);
    if (typeof Saves !== 'undefined') Saves.write('auto');
    RoadView.result(p.map||'',data.win,lines,ups);
    action('先へ進む', () => this.show(data.win ? '⚔ 遭遇戦に勝った。' : '⚔ 遭遇戦に敗れたが、なんとか逃げ延びた。'));
    action('街に戻る', () => Game.backToCity());
  },
};

// game.js へのつなぎ（Codex の画面のファイルには手を入れず、ここで包む）
(function hookGame() {
  // 遭遇戦の終わりは道中へ戻す
  const result = Game.result;
  Game.result = function (data) {
    if (this.mission?.road) { if (this.screen === 'battle') Road.battleEnd(data); return; }
    return result.call(this, data);
  };
  // 遭遇戦の出撃準備で配置を変えたとき（本筋の出撃準備を出すと、遭遇戦のまま自動セーブされてしまう）
  const prepare = Game.prepare;
  Game.prepare = function () {
    if (this.mission?.road) return Road.prepareEncounter();
    return prepare.call(this);
  };
  // 遭遇戦の途中で「撤退」したら、本筋の戦場に戻してから街へ
  const back = Game.backToCity;
  Game.backToCity = function () {
    if (this.mission?.road) { this.mission = Road.saved || this.mission; Road.saved = null; delete BATTLES.road; }
    return back.call(this);
  };
  // 街の「○○へ」の前に道中を挟む
  const city = Game.city;
  Game.city = function (...args) {
    city.apply(this, args);
    if (this.screen !== 'city') return;
    const go = [...scene.querySelectorAll('nav button')].find((b) => b.textContent.endsWith('へ'));
    if (!go || !Road.needed(this.mission.id)) return;
    const st = Road.state(this.mission.id);
    go.textContent = (st.step ? '道中の続き（' + st.step + '/' + ROAD_RULES.steps + '）：' : '') + go.textContent;
    const orig = go.onclick;
    go.onclick = () => Road.go(this.mission.id, () => orig());
  };
})();
