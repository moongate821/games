// 札の対面戦（章末ボス。設計\05 の5章・設計\08 の2章）。作成中
// 小さな部屋でボスと向き合う。毎ラウンド 灯3・手札5枚。ボスは次の行動を予告し、こちらが「終える」と実行する。
// ルールの体（打撃・地形・反応）は①と同じものを使う。ここはラウンドの進め方とボスの行動表だけ。
(function () {
  const EG = window.EG = window.EG || {};
  const F = () => EG.F, C = () => EG.CONST;

  // ---- ボス（設計\08 の2章。体は初見の勝率35〜45%を目安に、ボットで測って決める）----
  EG.BOSSES = {
    b1: { id: 'b1', name: '石秤の門衛', chapter: 1, hp: 180, /* 2026-12-20：210も試したが、同じ盤面44で勝ちの数が変わらず（25→25）戻した。体力では強さが動かない */ atk: 10, def: 6, mag: 6, res: 3, spd: 100, poise: 60, ai: 'boss', tags: ['construct'], r: { thunder: 1.3, earth: 0.7 }, echo: 60, glyph: '門', color: '#8a8070', phaseFx: 'tilt',
      phases: [['smash', 'guard', 'press'], ['twin', 'press', 'smash', 'quake'], ['tilt', 'press', 'twin', 'quake']] }, /* 2026-12-21：よけきれない技（press＝3×3・quake＝部屋全体）を足した */
    b2: { id: 'b2', name: '潮騒の監査官', chapter: 2, hp: 270, /* 190→270（2026-12-21：猛りと合わせて44%） */ atk: 9, def: 4, mag: 10, res: 5, spd: 100, poise: 50, ai: 'boss', tags: ['spirit'], r: { thunder: 1.4, water: 0.5, fire: 1.2 }, echo: 80, glyph: '潮', color: '#3e6a80', phaseFx: 'torrent',
      phases: [['call', 'spear', 'surge'], ['flood', 'pillar', 'storm', 'spear'], ['oiltide', 'storm', 'pillar', 'surge']] },
    b3: { id: 'b3', name: '二重像の司書', chapter: 3, hp: 380, /* 330→420→380（2026-12-21：朗読と写しの盾を足したので下げた。43%） */ atk: 8, def: 4, mag: 12, res: 6, spd: 100, poise: 60, ai: 'boss', tags: ['humanoid'], r: { spirit: 0.7, fire: 1.3 }, echo: 100, glyph: '司', color: '#8a9aaa', phaseFx: 'mirror',
      phases: [['tome', 'copy', 'column', 'recite'], ['mirror', 'tome', 'copy', 'recite', 'column'], ['swap', 'cross', 'copy', 'recite']] }, /* 写しがいる間は本体の被ダメージ半分（ward） */
    b3c: { id: 'b3c', name: '司書の写し', chapter: 3, hp: 50, atk: 6, def: 2, mag: 8, res: 4, spd: 100, poise: 20, ai: 'boss', tags: ['spirit'], r: { spirit: 0.7, fire: 1.3 }, echo: 0, glyph: '写', color: '#5a6878' },
    // ---- 2026-12-21 4章・5章（Gemini 改良案 891〜935） ----
    b4: { id: 'b4', name: '折れた分銅・ガルド', chapter: 4, hp: 340, /* 420→340（2026-12-21 ボットで測った） */ atk: 12, def: 7, mag: 8, res: 5, spd: 100, poise: 70, ai: 'boss', tags: ['construct', 'humanoid'], r: { thunder: 1.3, earth: 0.6 }, echo: 120, glyph: '錘', color: '#a08050', phaseFx: 'tilt', wardMult: 0.8,
      phases: [['weight', 'swing', 'press'], ['stake', 'weight', 'swing', 'quake'], ['weight', 'swing', 'stake', 'press', 'quake']] }, /* 天秤の傾きで技がずれる（案898）。杭で傾きを止める（案893） */
    b4s: { id: 'b4s', name: '固定の杭', chapter: 4, hp: 45, atk: 0, def: 6, mag: 0, res: 6, spd: 100, poise: 99, ai: 'boss', tags: ['construct'], r: { thunder: 1.5, earth: 0.5 }, echo: 0, glyph: '杭', color: '#6a5a40' },
    b5: { id: 'b5', name: '残響の天秤', chapter: 5, hp: 540, atk: 12, def: 6, mag: 12, res: 7, spd: 100, poise: 80, ai: 'boss', tags: ['spirit', 'construct'], r: { spirit: 0.8 }, echo: 200, glyph: '秤', color: '#e0d0a0', phaseFx: 'mirror',
      phases: [['echo', 'dawn', 'echo', 'press'], ['barrage', 'echo', 'dawn', 'quake'], ['dawn', 'barrage', 'echo', 'recite', 'barrage']] }, /* 光と影の境目が安全（案909）・過去の主の技（案912）・連続着弾（案931） */
  };
  Object.assign(EG.ENEMIES, EG.BOSSES); // makeEnemy で作れるように
  EG.BOSS_OF = { 1: 'b1', 2: 'b2', 3: 'b3', 4: 'b4', 5: 'b5' };
  // 行動の名前と予告の言葉（画面に出す）
  EG.BOSS_ACT = {
    smash: '殴る（十字）', guard: '構える', twin: '両腕の振り下ろし（2列）', tilt: '天秤の傾き（部屋の半分が穴に）',
    call: '水を呼ぶ（3×3）', spear: '水の槍（横一列）', flood: '浸水（左右端は陸）', pillar: '雷の柱（縦2列・水に伝導）', oiltide: '油の高潮（半分が油に）',
    tome: '裁断の一行（横一列）', column: '縦の裁断（縦一列）', copy: '写しを呼ぶ', cross: '十字の裁断（横と縦）', mirror: '鏡の壁（打撃を弱め、近くの打撃を返す）', swap: '主と位置を交換・魔法攻撃',
    press: '石秤の踏みしめ（自分のまわり3×3。2歩で逃げる）', quake: '天秤の地鳴り（部屋全体。構えで半分）',
    surge: '高波（自分のまわり3×3。2歩で逃げる）', storm: '雷雨（部屋全体。水の上は倍。構えで半分）',
    recite: '目録の朗読（部屋全体。構えで半分）',
    weight: '分銅の落下（3×3。傾いた側へずれる）', swing: '天秤の揺れ（傾いた側の3列）', stake: '杭を打つ（傾きが止まり、本体が硬くなる）',
    dawn: '天蓋の光（部屋全体。光と影の境目の列だけ安全）', barrage: '連続着弾（3×3を2か所）',
  };
  // 5章の主が真似る、過去の章の主の技（Gemini 案912）
  EG.BOSS_ECHO = ['press', 'surge', 'recite', 'twin', 'tome', 'pillar', 'cross', 'weight'];
  // よけきれない技の威力（2026-12-21。ボス直前の盤面で測って決めた）
  EG.BOSS_POW = { press: 125, quake: 85, surge: 100, storm: 65, recite: 80, weight: 105, swing: 95, dawn: 105, barrage: 95 }; /* 4〜5章：最初のデッキで直接挑む測り方で 3章25%・4章28%・5章23%（2026-12-21） */
  // 猛り：長引くとボスの技が強くなる（from ラウンド目から1ラウンドごとに step 倍ずつ）。早く倒すほど楽
  // 2026-12-21：ボス直前の盤面（1章38・2章43・3章40、最大体力は前の章の主の分を足す）で、うまいボットの勝率 1章39%・2章44%・3章43%（目標35〜45%）
  EG.BOSS_RAGE = { b1: { from: 5, step: 0.2 }, b2: { from: 4, step: 0.2 }, b3: { from: 9, step: 0.10 }, b4: { from: 7, step: 0.15 }, b5: { from: 8, step: 0.12 } };
  EG.WARD_MULT = 0.9; // 写しの盾：本体の被ダメージ倍率
  const PW = (k) => EG.BOSS_POW[k];
  const ARENA_W = 11, ARENA_H = 7; // 内側 9×5（設計の 7×5 より少し横に広く：予告をよける余地）
  const ENERGY = 3, HAND = 5;

  // 札の灯（エネルギー）。一歩は0、大技（格3）は2、ほかは1
  EG.duelCost = function (card) {
    if (card.duelCost != null) return card.duelCost;
    if (card.id === 'c02') return 0;
    return (card.rarity || 1) >= 3 ? 2 : 1;
  };

  function buildArena(chapter) {
    const W = ARENA_W, H = ARENA_H, T = EG.T;
    const fl = {
      w: W, h: H, chapter, duel: true,
      tiles: new Array(W * H).fill(T.WALL), terrain: new Array(W * H).fill(null), tturn: new Array(W * H).fill(0),
      room: new Array(W * H).fill(-1), seen: new Array(W * H).fill(1),
      rooms: [{ x: 1, y: 1, w: W - 2, h: H - 2, role: 'boss' }], units: [], traps: [], items: [], chests: [], lights: [], curios: [], spawns: [],
      start: { x: 2, y: 3 }, stairs: { x: 0, y: 0 },
    };
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { fl.tiles[y * W + x] = T.FLOOR; fl.room[y * W + x] = 0; }
    return fl;
  }
  const inner = (fl) => { const out = []; for (let y = 1; y < fl.h - 1; y++) for (let x = 1; x < fl.w - 1; x++) out.push([x, y]); return out; };

  // ---- 始める ----
  EG.duelStart = function (S) {
    const bid = EG.BOSS_OF[S.chapter]; if (!bid) return false;
    const fl = buildArena(S.chapter);
    if (S.chapter >= 5) fl.light = { w: 3, shift: 0 }; // 5章：光の帯（ラウンドごとに1列動く）
    S.floor = fl; S.telegraphs = []; S.seekers = [];
    const p = S.player;
    p.x = fl.start.x; p.y = fl.start.y; p.ap = 100; p.status = []; p.poise=p.poiseMax; p.begun=false; p.facing = 2; p.stock = 0;
    fl.units.push(p);
    const b = EG.makeEnemy(S, bid, 8, 3, 'e' + (S.nextUid++));
    b.alert = true; b.facing = 6; b.isBoss = true;
    fl.units.push(b);
    S.duel = { boss: b.id, bossData: bid, bossAt: [b.x, b.y], copy: null, round: 0, energy: ENERGY, freeStep: true, phase: 0, plan: 0, intent: null, done: false, pitUntil: -1, tilt: 1 };
    p.deck = EG.rng.shuffle(S, p.deckList.slice()); p.hand = []; p.discard = [];
    const ev = [];
    newRound(S, ev);
    EG.computeVisible(S);
    return true;
  };

  function boss(S) { return EG.getUnit(S, S.duel.boss); }

  function newRound(S, ev) {
    const D = S.duel, p = EG.player(S);
    D.round++;
    D.freeStep = true;
    if (S.floor.light && D.round > 1) S.floor.light.shift++;
    if (D.bossData === 'b4' && !D.copy && D.round > 1) { D.tilt = -D.tilt; ev.push({ t: 'bossTilt', tilt: D.tilt }); } // 杭が無ければ毎ラウンド傾きが変わる
    p.discard.push(...p.hand.splice(0)); // 手札は毎ラウンド全部捨てて引き直す
    EG.drawCards(S, p, HAND, ev, true);
    if (D.pitUntil >= 0 && D.round >= D.pitUntil) { for (const [x, y] of inner(S.floor)) if (F().terrain(S.floor, x, y) === 'pit') F().setTerrain(S.floor, x, y, null); D.pitUntil = -1; ev.push({ t: 'bossPitClose' }); }
    plan(S, ev);
  }

  // ---- 予告 ----
  function plan(S, ev, force) {
    const D = S.duel, b = boss(S), p = EG.player(S), fl = S.floor;
    if (!b || b.hp <= 0) { D.intent = null; S.telegraphs = []; return; }
    const table = EG.BOSSES[b.data].phases[D.phase];
    let key = force || table[D.plan % table.length]; if (!force) D.plan++;
    let echoName = '';
    if (key === 'echo') { key = EG.rng.pick(S, EG.BOSS_ECHO); echoName = '残響：'; } // 過去の主の技を真似る
    if (key === 'stake' && D.copy) key = 'weight';
    if (key === 'copy' && D.copy && EG.getUnit(S, D.copy) && EG.getUnit(S, D.copy).hp > 0) key = 'cross'; // 写しがいれば十字
    const row = (y) => inner(fl).filter(t => t[1] === y), col = (x) => inner(fl).filter(t => t[0] === x);
    let tiles = [];
    switch (key) {
      case 'smash': tiles = [[p.x, p.y], [p.x + 1, p.y], [p.x - 1, p.y], [p.x, p.y + 1], [p.x, p.y - 1]]; break;
      case 'twin': { const y2 = p.y <= 1 ? p.y + 1 : p.y >= fl.h - 2 ? p.y - 1 : (EG.rng.chance(S, 0.5) ? p.y + 1 : p.y - 1); tiles = row(p.y).concat(row(y2)); break; }
      case 'tilt': { const left = p.x <= 5; tiles = inner(fl).filter(t => left ? t[0] <= 4 : t[0] >= 6); break; }
      case 'call': case 'press': case 'surge': tiles = EG.area(p.x, p.y, 1); break;
      case 'quake': case 'storm': case 'recite': tiles = inner(fl); break;
      case 'spear': case 'tome': tiles = row(p.y); break;
      case 'pillar': { let x2 = 1 + EG.rng.int(S, 0, fl.w - 3); if (x2 === p.x) x2 = p.x === 1 ? 2 : p.x - 1; tiles = col(p.x).concat(col(x2)); break; }
      case 'flood': tiles = inner(fl).filter(([x])=>x>1&&x<fl.w-2); break;
      case 'oiltide': { const left = p.x <= 5; tiles = inner(fl).filter(t => left ? t[0] <= 5 : t[0] >= 5); break; }
      case 'column': tiles = col(p.x); break;
      case 'weight': tiles = EG.area(Math.max(1, Math.min(fl.w - 2, p.x + (D.tilt || 1))), p.y, 1); break;
      case 'swing': tiles = inner(fl).filter(t => (D.tilt || 1) > 0 ? t[0] >= fl.w - 4 : t[0] <= 3); break; /* 傾いた側の3列（半分だと逃げきれなかった） */
      case 'dawn': tiles = inner(fl).filter(([x]) => !(fl.light && EG.isLit(fl, x) !== EG.isLit(fl, x - 1))); break;
      case 'barrage': { const sx = p.x <= 5 ? 2 : -2; tiles = EG.area(p.x, p.y, 1); for (const t of EG.area(p.x + sx, p.y, 1)) if (!tiles.some(q => q[0] === t[0] && q[1] === t[1])) tiles.push(t); break; }
      case 'stake': tiles = []; break;
      case 'cross': tiles = row(p.y).concat(col(p.x).filter(t => t[1] !== p.y)); break;
      case 'copy': case 'guard': case 'mirror': case 'swap': tiles = []; break;
    }
    tiles = tiles.filter(([x, y]) => F().walkable(fl, x, y));
    const rg = rageFor(S,b), ov = rg ? D.round - rg.from : -1;
    const rageTxt = ov >= 0 && tiles.length ? '・猛り×' + (1 + rg.step * (ov + 1)).toFixed(2) : '';
    D.intent = { key, name: echoName + EG.BOSS_ACT[key] + (key === 'weight' || key === 'swing' ? ((D.tilt || 1) > 0 ? '・右へ傾き' : '・左へ傾き') : '') + rageTxt, tiles, all: key === 'quake' || key === 'storm' || key === 'recite' || key === 'dawn' };
    S.telegraphs = tiles.length ? [{ owner: b.id, kind: D.intent.all ? 'bossAll' : 'boss', tiles, turn: S.turn }] : [];
    ev.push({ t: 'bossIntent', key, name: D.intent.name, at: [b.x, b.y], tiles });
  }

  EG.duelForce = function (S, key) { plan(S, [], key); };
  // 猛りまであと何ラウンドか（0以下＝今の予告がもう猛り）。表示と強さの判定で同じものを使う
  function rageFor(S,b){
    const base=EG.BOSS_RAGE[b.data];
    if(!base||!S.stageFalls||S.difficulty!=='normal'||(S.cycle||1)!==1)return base;
    return {...base,from:base.from+2*Math.min(2,S.stageFalls)};
  }
  EG.rageLeft = function (S) { const D = S.duel, b = D && EG.getUnit(S, D.boss), rg = b && rageFor(S,b); return rg ? rg.from - D.round : 99; }; // 確認ページ用：予告を決め打ちする

  // ---- 実行 ----
  function hitTiles(S, b, tiles, o, ev) {
    const fl = S.floor;
    const rg = S.duel && rageFor(S,b), over = rg ? S.duel.round - rg.from : -1;
    if (over >= 0 && o.power) o = Object.assign({}, o, { power: Math.round(o.power * (1 + rg.step * (over + 1))) });
    for (const [x, y] of tiles) {
      const v = F().unitAt(fl, x, y);
      if (v && v.hp > 0 && v.side !== b.side) {
        const grd = o.shard && v.kind === 'player' && EG.hasStatus(v, 'guard'), n0 = ev.length;
        EG.hitUnit(S, b, v, Object.assign({ noSide: true }, o), ev);
        if (grd && b.hp > 0 && v.hp > 0) { /* 5章：構えで受けた天蓋の破片を弾き返す（Gemini 案917・2026-12-21）。受けた傷の8割（最低6）を主へ */
          const got = ev.slice(n0).filter(e => e.t === 'damage' && e.id === v.id).reduce((a, e) => a + e.amount, 0);
          const back = Math.max(6, Math.round(got * 0.8)); b.hp -= back;
          ev.push({ t: 'shardReflect', at: [b.x, b.y], amount: back }); ev.push({ t: 'damage', id: b.id, amount: back, at: [b.x, b.y] });
          if (b.hp <= 0) EG.killUnit(S, b, ev, v);
        }
      }
      if (S.over) return;
    }
  }
  function execute(S, b, ev) {
    const D = S.duel, fl = S.floor, it = D.intent; if (!it) return;
    const tiles = it.tiles;
    EG.removeStatus(b, 'guard');
    ev.push({ t: 'bossAct', key: it.key, name: it.name, at: [b.x, b.y], tiles, boss: b.data, all: !!it.all });
    switch (it.key) {
      case 'smash': hitTiles(S, b, tiles, { power: 130, poise: 20 }, ev); break;
      case 'guard': EG.addStatus(S, b, 'guard', 1, ev); break;
      case 'twin': hitTiles(S, b, tiles, { power: 150, poise: 50 }, ev); break;
      case 'tilt':
        hitTiles(S, b, tiles, { power: 90, poise: 30 }, ev);
        for (const [x, y] of tiles) if (!F().unitAt(fl, x, y) || F().unitAt(fl, x, y) === EG.player(S)) F().setTerrain(fl, x, y, 'pit');
        D.pitUntil = D.round + 2; break;
      case 'call': hitTiles(S, b, tiles, { power: 60, el: 'water', magic: true }, ev); for (const [x, y] of tiles) EG.putTerrain(S, x, y, 'water', ev, { src: b, power: 40 }); break;
      case 'spear': hitTiles(S, b, tiles, { power: 120, el: 'water', magic: true, poise: 20 }, ev); break;
      case 'flood':
        for(const [x,y] of inner(fl))if((x===1||x===fl.w-2)&&F().terrain(fl,x,y)==='water')F().setTerrain(fl,x,y,null);
        for (const [x,y] of tiles)if(!F().terrain(fl,x,y))F().setTerrain(fl,x,y,'water');
        break;
      case 'pillar': {
        // 雷柱2本で命中済みの集合を共有し、同じ水面の起点ごとに感電し直さない。
        const hit=new Set([b.id]);
        hitTiles(S,b,tiles,{power:70,el:'thunder',magic:true},ev);
        for(const [x,y] of tiles)EG.applyElement(S,x,y,'thunder',ev,{src:b,power:50,depth:0,hit});
        break;
      }
      case 'oiltide': hitTiles(S, b, tiles, { power: 80, el: 'water', magic: true }, ev); for (const [x, y] of tiles) F().setTerrain(fl, x, y, 'oil'); break;
      case 'tome': case 'column': hitTiles(S, b, tiles, { power: 130, magic: true, poise: 15 }, ev); break;
      case 'cross': hitTiles(S, b, tiles, { power: 100, magic: true, poise: 15 }, ev); break;
      case 'mirror': EG.addStatus(S, b, 'mirror', 2, ev); break;
      case 'press': hitTiles(S, b, tiles, { power: PW('press'), poise: 30 }, ev); break;
      case 'surge': hitTiles(S, b, tiles, { power: PW('surge'), el: 'water', magic: true, poise: 20 }, ev); for (const [x, y] of tiles) if (!F().terrain(fl, x, y)) F().setTerrain(fl, x, y, 'water'); break;
      case 'quake': hitTiles(S, b, tiles, { power: PW('quake'), poise: 25 }, ev); break;
      case 'storm': {
        const p = EG.player(S), wet = F().terrain(fl, p.x, p.y) === 'water';
        hitTiles(S, b, tiles, { power: wet ? PW('storm') * 2 : PW('storm'), el: 'thunder', magic: true }, ev); break;
      }
      case 'recite': hitTiles(S, b, tiles, { power: PW('recite'), magic: true, poise: 15 }, ev); break;
      case 'weight': hitTiles(S, b, tiles, { power: PW('weight'), poise: 35 }, ev); break;
      case 'swing': hitTiles(S, b, tiles, { power: PW('swing'), poise: 25 }, ev); break;
      case 'dawn': hitTiles(S, b, tiles, { power: PW('dawn'), el: 'spirit', magic: true, poise: 15 }, ev); break;
      case 'barrage': hitTiles(S, b, tiles, { power: PW('barrage'), poise: 20, shard: true }, ev); break;
      case 'stake': {
        const p = EG.player(S);
        const spots = inner(fl).filter(([x, y]) => !F().unitAt(fl, x, y) && F().cheb({ x, y }, p) >= 2 && F().cheb({ x, y }, b) >= 2 && F().terrain(fl, x, y) !== 'pit');
        if (spots.length) {
          const [x, y] = EG.rng.pick(S, spots);
          const c = EG.makeEnemy(S, 'b4s', x, y, 'e' + (S.nextUid++)); c.alert = true; c.isCopy = true; c.noAttack = true; c.noShare = true;
          fl.units.push(c); D.copy = c.id; ev.push({ t: 'bossStake', at: [x, y] });
          EG.addStatus(S, b, 'ward', 99, ev); /* 杭がある間は傾きが止まり、本体が硬い */
        }
        break;
      }
      case 'copy': {
        const p = EG.player(S);
        const spots = inner(fl).filter(([x, y]) => !F().unitAt(fl, x, y) && F().cheb({ x, y }, p) >= 2 && F().terrain(fl, x, y) !== 'pit');
        if (spots.length) {
          const [x, y] = EG.rng.pick(S, spots);
          const c = EG.makeEnemy(S, 'b3c', x, y, 'e' + (S.nextUid++)); c.alert = true; c.isCopy = true;
          fl.units.push(c); D.copy = c.id; ev.push({ t: 'bossCopy', at: [x, y] });
          EG.addStatus(S, b, 'ward', 99, ev); /* 写しが盾になる：本体の被ダメージ半分 */
        }
        break;
      }
      case 'swap': {
        const p = EG.player(S), px = p.x, py = p.y;
        p.x = b.x; p.y = b.y; b.x = px; b.y = py;
        ev.push({ t: 'bossSwap', a: [b.x, b.y], b: [p.x, p.y], at: [b.x, b.y] });
        EG.hitUnit(S, b, p, { power: 50, magic: true, noSide: true }, ev);
        break;
      }
    }
    S.telegraphs = [];
  }

  // 写しへの打撃の半分は本体へ（設計\08 の3章ボス）
  function copyShare(S, before, ev) {
    const D = S.duel; if (!D.copy) { const b0 = boss(S); if (b0 && EG.hasStatus(b0, 'ward')) EG.removeStatus(b0, 'ward'); return; }
    const c = EG.getUnit(S, D.copy), b = boss(S);
    const lost = before - (c ? Math.max(0, c.hp) : 0);
    if (lost > 0 && b && b.hp > 0 && !(c && c.noShare) && !(EG.BOSSES[D.bossData] && D.bossData === 'b4')) {
      const d = Math.floor(lost / 2); if (d > 0) { b.hp -= d; ev.push({ t: 'damage', id: b.id, amount: d, at: [b.x, b.y], share: true }); if (b.hp <= 0) EG.killUnit(S, b, ev, EG.player(S)); }
    }
    if (!c || c.hp <= 0) { D.copy = null; if (b && b.hp > 0) { EG.removeStatus(b, 'ward'); EG.addStatus(S, b, 'exposed', 2, ev); ev.push({ t: 'bossExposed', at: [b.x, b.y], stake: D.bossData === 'b4' }); } } /* Gemini 案339 */
  }

  // 段階（体力 66%・33%）で行動表と部屋の地形が変わる
  function phaseCheck(S, ev) {
    const D = S.duel, b = boss(S); if (!b || b.hp <= 0) return;
    const want = b.hp <= b.hpMax * 0.33 ? 2 : b.hp <= b.hpMax * 0.66 ? 1 : 0;
    if (want <= D.phase) return;
    D.phase = want; D.plan = 0;
    const fl = S.floor, cells = inner(fl).filter(([x, y]) => !F().unitAt(fl, x, y));
    const some = (n) => EG.rng.shuffle(S, cells.slice()).slice(0, n);
    if (b.data === 'b1') for (const [x, y] of some(5)) F().setTerrain(fl, x, y, 'ash');
    if (b.data === 'b2') for (const [x, y] of some(want === 1 ? 8 : 5)) F().setTerrain(fl, x, y, want === 1 ? 'water' : 'oil');
    if (b.data === 'b3') for (const [x, y] of some(6)) F().setTerrain(fl, x, y, want === 1 ? 'fog' : 'ice', 99999);
    if (b.data === 'b4') for (const [x, y] of some(5)) F().setTerrain(fl, x, y, want === 1 ? 'ash' : 'oil');
    if (b.data === 'b5') for (const [x, y] of some(4)) F().setTerrain(fl, x, y, want === 1 ? 'fog' : 'water', 99999);
    b.poise = b.poiseMax; EG.removeStatus(b, 'broken');
    ev.push({ t: 'bossPhase', phase: want + 1, at: [b.x, b.y], fx: EG.BOSSES[b.data].phaseFx, name: b.name });
    // すでに示した技と範囲は維持。次のラウンドから新しい表を引く。
  }

  // 勝利後の帰路には決闘の床・継続ダメージ・障害物を持ち越さない。旧保存でも同じ処理を通す。
  EG.secureExit = function (S) {
    if (!S.duel?.done || !S.floor?.duel) return;
    const fl=S.floor, p=EG.player(S);
    fl.terrain.fill(null); fl.tturn.fill(0);
    fl.units=fl.units.filter(u=>u.kind!=='obstacle');
    p.status=p.status.filter(t=>!['burn','bleed','poison'].includes(t.id));
  };
  function winCheck(S, ev) {
    const D = S.duel, b = boss(S);
    if (D.done || S.over) return;
    if (b && b.hp > 0) { D.bossAt = [b.x, b.y]; return; }
    const bd = EG.BOSSES[D.bossData]; // 倒れたボスは一覧から外れているので、覚えておいた種類と場所を使う
    D.done = true; S.telegraphs = []; D.intent = null;
    for (const u of S.floor.units) if (u.isCopy) u.hp = 0;
    S.floor.units = S.floor.units.filter(u => u.hp > 0 || u.kind === 'player');
    EG.secureExit(S);
    S.bossDone = S.bossDone || {}; S.bossDone[S.chapter] = true;
    S.inv.echo += bd.echo;
    { const p = EG.player(S); p.hpMax += 10; p.hp = Math.min(p.hpMax, p.hp + 10); } // 最大体力+10（設計02の3章）
    S.rareNext = true; S.pendingReward = (S.pendingReward || 0) + 1; // 格3以上の報酬3択
    // 部屋の中央に上り階段が開く（踏むと拠点へ）
    // 足元に出ると「踏む」ことができないので、人のいない床を選ぶ（段6で見つけた）
    const fl = S.floor; let sx = 5, sy = 3;
    for (const [x, y] of [[5, 3], [5, 2], [4, 3], [6, 3], [5, 4], [4, 2], [6, 2], [4, 4], [6, 4]]) { if (F().walkable(fl, x, y) && !F().unitAt(fl, x, y)) { sx = x; sy = y; break; } }
    fl.tiles[sy * fl.w + sx] = EG.T.STAIRS; fl.stairs = { x: sx, y: sy }; F().setTerrain(fl, sx, sy, null);
    ev.push({ t: 'bossDown', name: bd.name, echo: bd.echo, at: b ? [b.x, b.y] : D.bossAt, stairs: [sx, sy] });
  }

  // ---- こちらの行動（M1 の act から呼ぶ）----
  // a: {type:'card',slot,dir} | {type:'move',dx,dy} | {type:'wait'}（＝ラウンドを終える）
  // 今の場所のまま「待つ」と章の主の技で何点受けるか（写しの状態で試す。試遊レビュー第2回：攻め切るか回復するかを決められるように）
  // 芯の突破報酬。最初の接近にも1〜2ラウンド使う。
  EG.breachRounds = S => S.difficulty==='normal'&&(S.cycle||1)===1 ? 4+Math.min(2,S.stageFalls||0) : 2;
  EG.duelExpect = function (S,guardSlot) {
    try {
      const C = EG.save.deserialize(EG.save.serialize(S)); if (!C.duel || C.duel.done) return null;
      if(guardSlot!=null){
        const card=EG.CARDS[EG.player(C).hand[guardSlot]];
        if(!card||card.id!=='c03'||C.duel.energy<EG.duelCost(card))return null;
        const played=EG.duelAct(C,{type:'card',slot:guardSlot,dir:0});
        if(!played.some(e=>e.t==='card'))return null;
      }
      const ev = EG.duelAct(C, { type: 'wait' }); let n = 0;
      for (const e of ev) { if (e.t === 'bossIntent') break; if (e.t === 'damage' && e.id === 'p' && e.amount > 0) n += e.amount; }
      return n;
    } catch (e) { return null; }
  };
  EG.duelAct = function (S, a) {
    const D = S.duel, p = EG.player(S);
    if (D.done) return EG.playerAct(S, a); // 倒した後はふつうに歩いて階段へ
    let ev = [];
    if (S.over) return ev;
    if (a.type==='item' && a.item==='i01' && S.difficulty==='normal' && (S.cycle||1)===1) {
      const why=D.usedMedicine?'決闘の薬は1回まで':D.energy<1?'薬には灯が1つ必要':p.hp>=p.hpMax?'体力は満タン':'';
      if(why)return [{t:'rejected',why}];
      const result=EG.resolveAction(S,{actor:'p',type:'item',item:'i01'});
      if(result.some(e=>e.t==='heal')){D.usedMedicine=true;D.energy--;}
      return result;
    }
    const copyBefore = D.copy && EG.getUnit(S, D.copy) ? EG.getUnit(S, D.copy).hp : 0;
    if (a.type === 'card') {
      const cid = p.hand[a.slot], card = cid && EG.CARDS[cid];
      if (!card) { ev.push({ t: 'rejected', why: '札が無い' }); return ev; }
      const cost = EG.duelCost(card);
      if (D.energy < cost) { ev.push({ t: 'rejected', why: '灯が足りない（' + cost + '）' }); return ev; }
      ev = EG.resolveAction(S, { actor: 'p', type: 'card', slot: a.slot, dir: a.dir });
      if (!ev.some(e => e.t === 'card')) return ev;
      D.energy -= cost;
    } else if (a.type === 'move') {
      const nx = p.x + a.dx, ny = p.y + a.dy, v = F().unitAt(S.floor, nx, ny);
      const isHit = v && v.side !== p.side;
      const cost = isHit ? 1 : (D.freeStep ? 0 : 1);
      if (D.energy < cost) { ev.push({ t: 'rejected', why: isHit ? '灯が足りない（打つ＝1）' : '灯が足りない（2歩目から1）' }); return ev; }
      ev = EG.resolveAction(S, { actor: 'p', type: 'move', dx: a.dx, dy: a.dy });
      if (!ev.some(e => e.t === 'moved' || e.t === 'attack' || e.t === 'damage')) return ev;
      if (!isHit && D.freeStep) D.freeStep = false; else D.energy -= cost;
    } else if (a.type === 'wait') {
      ev.push({ t: 'duelEnd', round: D.round });
      endRound(S, ev);
    } else { ev.push({ t: 'rejected', why: '対面戦ではできない' }); return ev; }
    copyShare(S, copyBefore, ev);
    winCheck(S, ev);
    if (!D.done && !S.over) phaseCheck(S, ev);
    EG.computeVisible(S);
    return ev;
  };

  function endRound(S, ev) {
    const D = S.duel, b = boss(S), p = EG.player(S), fl = S.floor;
    // ボスと写し：手番の始め（燃焼・毒・崩れ・凍結はここで効く。崩れ・凍結なら予告の行動が止まる）
    for (const u of fl.units.slice()) {
      if (u.kind !== 'monster' || u.hp <= 0) continue;
      const ok = EG.beginTurn(S, u, ev);
      if (S.over) return;
      if (u === b && b.hp > 0) { if (ok) execute(S, b, ev); else { ev.push({ t: 'bossStunned', at: [b.x, b.y] }); S.telegraphs = []; } }
      if (S.over) return;
    }
    winCheck(S, ev); if (D.done) return;
    // 写しは近ければ打つ
    if (D.copy) { const c = EG.getUnit(S, D.copy); if (c && c.hp > 0 && !c.noAttack && F().cheb(c, p) === 1) ev.push(...EG.resolveAction(S, { actor: c.id, type: 'attack', target: p.id })); }
    if (S.over) return;
    // 時間：地形と寿命（①の1刻ぶん×2）
    for (let k = 0; k < 2; k++) EG.tickTerrain(S, ev);
    for (const o of fl.units) if (o.life != null && --o.life <= 0) { o.hp = 0; ev.push({ t: 'crumble', id: o.id, name: o.name, sub: o.sub, at: [o.x, o.y] }); }
    fl.units = fl.units.filter(o => !(o.life != null && o.life <= 0));
    // こちらの手番の始め
    const ok = EG.beginTurn(S, p, ev);
    if (S.over) return;
    winCheck(S, ev); if (D.done) return;
    D.energy = ok ? ENERGY : 1; // 凍結・崩れのラウンドは灯1
    newRound(S, ev);
  }
})();
