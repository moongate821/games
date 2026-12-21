// ④防衛（封護）の最小版（設計\07、設計\11 の段3）。作成中
// ①で踏破した層の一番大きい部屋を16×12に切り出し、罠を置いて、冒険者の一団（剣士・斥候）を迎え撃つ。
// ルールだけ（画面は modes\m4_defense.js）。地形の反応・当たりは①と同じ関数（EG.applyElement・EG.hitUnit）を使う。
(function () {
  const EG = window.EG = window.EG || {};
  const F = () => EG.F;
  const W = 16, H = 12;

  // 罠（④用。①の EG.TRAPS とは別の表）
  EG.DTRAPS = {
    d01: { id: 'd01', name: '針の床', cost: 10, reload: 4, desc: '踏むと物理18（守りで減る）。4刻で戻る' },
    d02: { id: 'd02', name: '油の床', cost: 15, reload: 0, desc: '踏むとまわり3×3が油膜（1回）' },
    d03: { id: 'd03', name: '火口の罠', cost: 15, reload: 6, desc: '踏むと炎14＋足元に火。油の上なら爆炎' },
  };
  // 柵（Gemini 相談 2026-12-20：広い部屋で「動線を作る」ための1つ）。通れない。罠とは別枠。入口→核の道は必ず1本残す
  EG.DTRAPS.f01 = { id: 'f01', name: '柵', cost: 5, reload: 0, fence: true, desc: '通れない。入口から核への道は残す' };
  EG.DTRAP_KEYS = ['d01', 'd02', 'd03', 'f01'];
  EG.DEF_FENCE = { 1: 3, 2: 4, 3: 5, 4: 6, 5: 6 };

  // 冒険者（設計07の3章。最小版は2職）
  EG.ADVENTURERS = {
    sword: { job: 'sword', name: '剣士', hp: 80, atk: 14, def: 10, mag: 0, res: 3, spd: 100, caution: 0.4, stride: 1.5, see: 0, color: '#8a9aaa' },
    scout: { job: 'scout', name: '斥候', hp: 45, atk: 9, def: 4, mag: 0, res: 3, spd: 140, caution: 1.5, stride: 0.6, see: 2, disarm: 0.6, kits: 3, color: '#4f5a2e' }, // 解除の道具は3回分（使い切ると避けて通るだけ）
    // 残り4職（2026-12-20）。部屋に魔物はまだ置けないので、罠と柵への対し方を中心に作った
    mage: { job: 'mage', name: '魔導師', hp: 40, atk: 6, def: 3, mag: 18, res: 8, spd: 90, caution: 1.0, stride: 1.0, see: 3, blast: { range: 3, cast: 2, cd: 10 }, color: '#4a2a5a' }, // 3マス先の罠を感じ取り、遠くから焼き壊す（詠唱2刻・10刻に1回）
    priest: { job: 'priest', name: '僧侶', hp: 55, atk: 6, def: 6, mag: 0, res: 8, spd: 90, caution: 1.2, stride: 1.0, see: 0, heal: { range: 3, amount: 18, cd: 4 }, follow: true, color: '#d8ccb0' }, // 体力50%以下の仲間を回復（4刻に1回）。仲間のすぐ後ろについて行く
    engineer: { job: 'engineer', name: '工兵', hp: 65, atk: 10, def: 8, mag: 0, res: 3, spd: 80, caution: 0.8, stride: 2.0, see: 1, plate: 3, plates: 2, breakFence: 3, color: '#7a5a2a' }, // 隣の罠に鉄板をかぶせて無効化（3刻・鉄板は2枚まで）。柵を壊して近道（3刻）
    celia: { job: 'celia', name: 'セリア', hp: 160, atk: 16, def: 12, mag: 0, res: 6, spd: 105, caution: 0.6, stride: 1.2, see: 1, rally: 1.2, follow: true, noCarry: true, color: '#c8a0a0' }, // 核は奪わない（兄を探しに来ている）。仲間を守ってついて歩く // 4章から（設計07の4章）：剣士の上位。仲間を鼓舞（攻撃+20%）。2026-12-21
    bounty: { job: 'bounty', name: '賞金稼ぎ', hp: 60, atk: 16, def: 6, mag: 0, res: 3, spd: 110, caution: 0.7, stride: 1.0, see: 0, nimble: 0.35, color: '#6a2020' }, // 身軽：罠を踏んでも35%で飛びのく（多段の罠に弱い）
  };
  EG.DEF_WAVES = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 3 };
  EG.ADVENTURERS.ren = { job: 'ren', name: '前の周のレン', hp: 150, atk: 17, def: 10, mag: 8, res: 8, spd: 110, caution: 0.2, stride: 1, see: 1, color: '#c8b0e8' }; // 侵食の結末の後の周：5章の最後の波に加わる（設計01の5章）
  EG.CELIA_RETREAT = 0.5; EG.CELIA_ALLY = 0.6; // セリアは自分が5割、仲間の誰かが6割を切ると一団を退かせる
  EG.ADV_KEYS = ['sword', 'scout', 'mage', 'priest', 'engineer', 'bounty'];
  EG.DEF_PARTY_SIZE = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 4 }; // 一団の人数（設計07の4章は3〜4人。2章は2人のまま＝段3で釣り合いを測った人数）
  EG.DEF_LIMIT = { 1: 4, 2: 6, 3: 8, 4: 10, 5: 12 }; // 置ける罠の数（設計07の2章）
  EG.DEF_TICK_LIMIT = 400;
  EG.DEF_CARRY_SPD = 0.7; // 核を運ぶ者の速さの倍率

  // ①の層を見る用の体（S を下敷きに、床だけ差し替える）
  function view(S, D) { const o = Object.create(S); o.floor = D.fl; o.telegraphs = []; o.seekers = []; return o; }
  EG.defView = view;

  // ---------- 部屋の切り出し ----------
  EG.defBuild = function (S) {
    const src = S.floor;
    const rooms = (src.rooms || []).filter(r => r.role !== 'stage');
    const r = rooms.slice().sort((a, b) => b.w * b.h - a.w * a.h)[0] || { x: 1, y: 1, w: 8, h: 6 };
    const cx = r.x + Math.floor(r.w / 2), cy = r.y + Math.floor(r.h / 2);
    const x0 = Math.max(0, Math.min(src.w - W, cx - 8)), y0 = Math.max(0, Math.min(src.h - H, cy - 6));
    const N = W * H;
    const fl = { w: W, h: H, tiles: new Array(N), terrain: new Array(N).fill(null), tturn: new Array(N).fill(0), seen: new Array(N).fill(1), vis: new Array(N).fill(1), room: new Array(N).fill(0), units: [], traps: [], items: [], chests: [], lights: [], curios: [], rooms: [], stairs: { x: -9, y: -9 } };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const sx = x0 + x, sy = y0 + y, t = F().tile(src, sx, sy);
      fl.tiles[y * W + x] = t === EG.T.STAIRS ? EG.T.FLOOR : (F().walkable(src, sx, sy) ? EG.T.FLOOR : EG.T.WALL);
      const k = F().terrain(src, sx, sy); if (k && k !== 'fire' && k !== 'fog') fl.terrain[y * W + x] = k; // 池（油・水・毒など）はそのまま残す
    }
    // 入口：外周で床になっているところ（①の通路の出口）のうち、部屋の真ん中とつながっているもの。無ければ掘る
    const rcx0 = Math.max(1, Math.min(W - 2, cx - x0)), rcy0 = Math.max(1, Math.min(H - 2, cy - y0));
    fl.tiles[rcy0 * W + rcx0] = EG.T.FLOOR;
    const reach = bfs(fl, rcx0, rcy0, () => 0);
    const edge = [];
    for (let x = 1; x < W - 1; x++) { if (fl.tiles[x] === EG.T.FLOOR) edge.push([x, 0]); if (fl.tiles[(H - 1) * W + x] === EG.T.FLOOR) edge.push([x, H - 1]); }
    for (let y = 1; y < H - 1; y++) { if (fl.tiles[y * W] === EG.T.FLOOR) edge.push([0, y]); if (fl.tiles[y * W + W - 1] === EG.T.FLOOR) edge.push([W - 1, y]); }
    for (let k = edge.length - 1; k >= 0; k--) if (reach[edge[k][1] * W + edge[k][0]] === Infinity) edge.splice(k, 1);
    for (let i = 0; i < W; i++) { fl.tiles[i] = EG.T.WALL; fl.tiles[(H - 1) * W + i] = EG.T.WALL; }
    for (let i = 0; i < H; i++) { fl.tiles[i * W] = EG.T.WALL; fl.tiles[i * W + W - 1] = EG.T.WALL; }
    const rcx = cx - x0, rcy = cy - y0;
    let ent;
    if (edge.length) ent = edge.sort((a, b) => (Math.abs(b[0] - rcx) + Math.abs(b[1] - rcy)) - (Math.abs(a[0] - rcx) + Math.abs(a[1] - rcy)))[0];
    else { // 部屋の真ん中から近い辺へまっすぐ掘る
      const side = rcx0 < W / 2 ? 0 : W - 1; ent = [side, rcy0];
      const step = side ? 1 : -1; for (let x = rcx0; x !== side; x += step) fl.tiles[rcy0 * W + x] = EG.T.FLOOR;
    }
    // 入口のマスを内側へ1つずらす（外周は壁のまま、入口は外周の内側1マス）
    const inx = Math.max(1, Math.min(W - 2, ent[0])), iny = Math.max(1, Math.min(H - 2, ent[1]));
    fl.tiles[iny * W + inx] = EG.T.FLOOR; fl.tiles[ent[1] * W + ent[0]] = EG.T.FLOOR; // 外周に穴（入口の見た目）
    // 外周を壁にしたことで部屋と切れたら、入口から部屋の真ん中へL字に掘る
    const carve = (tx, ty) => { let x = inx, y = iny; while (x !== tx) { x += Math.sign(tx - x); fl.tiles[y * W + x] = EG.T.FLOOR; } while (y !== ty) { y += Math.sign(ty - y); fl.tiles[y * W + x] = EG.T.FLOOR; } };
    if (bfs(fl, inx, iny, () => 0)[rcy0 * W + rcx0] === Infinity) carve(rcx0, rcy0);
    // 入口から届かない床は壁に
    const dist = bfs(fl, inx, iny, () => 0);
    let far = null, fd = -1;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x; if (fl.tiles[i] !== EG.T.FLOOR) continue;
      if (dist[i] === Infinity) { fl.tiles[i] = EG.T.WALL; fl.terrain[i] = null; continue; }
      if (dist[i] > fd) { fd = dist[i]; far = [x, y]; }
    }
    if (!far || fd < 4) { // 部屋が小さすぎる：真ん中を広げる
      for (let y = 3; y <= 8; y++) for (let x = 3; x <= 12; x++) fl.tiles[y * W + x] = EG.T.FLOOR;
      carve(7, 5);
      const d2 = bfs(fl, inx, iny, () => 0); fd = -1;
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (d2[i] !== Infinity && d2[i] > fd) { fd = d2[i]; far = [x, y]; } }
    }
    const D = {
      fl, x0, y0, entrance: { x: inx, y: iny }, gate: { x: ent[0], y: ent[1] },
      core: { x: far[0], y: far[1], taken: false, carrier: null },
      phase: 'place', tick: 0, limit: EG.DEF_LIMIT[S.chapter] || 6, fenceLimit: EG.DEF_FENCE[S.chapter] || 4, fences: [],
      spent: 0, paths: {}, triggers: [], memory: new Set(), kills: 0, retreats: 0, escaped: 0, surrenderKills: 0, result: null, uid: 0,
    };
    return D;
  };

  // 重み付きの道のり（ダイクストラ。192マスなので毎回計算して良い）
  function bfs(fl, gx, gy, cost, pass) {
    const N = fl.w * fl.h, d = new Array(N).fill(Infinity), q = [[0, gx, gy]];
    d[gy * fl.w + gx] = 0;
    while (q.length) {
      let bi = 0; for (let i = 1; i < q.length; i++) if (q[i][0] < q[bi][0]) bi = i;
      const [c, x, y] = q.splice(bi, 1)[0];
      if (c > d[y * fl.w + x]) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy; if (!(pass ? pass(nx, ny) : F().walkable(fl, nx, ny))) continue;
        const nc = c + 1 + cost(nx, ny), ni = ny * fl.w + nx;
        if (nc < d[ni]) { d[ni] = nc; q.push([nc, nx, ny]); }
      }
    }
    return d;
  }
  EG.defDist = bfs;

  // ---------- 配置 ----------
  EG.defTrapAt = (D, x, y) => D.fl.traps.find(t => t.x === x && t.y === y && !t.gone) || null;
  EG.defPlace = function (S, D, key, x, y) {
    const T = EG.DTRAPS[key]; if (!T) return { ok: false, msg: '罠が無い' };
    const cost = EG.defCost(S, key);
    if (D.phase !== 'place') return { ok: false, msg: '今は置けない' };
    if (!F().walkable(D.fl, x, y) || x <= 0 || y <= 0 || x >= W - 1 || y >= H - 1) return { ok: false, msg: '床にだけ置ける' };
    if ((x === D.entrance.x && y === D.entrance.y) || (x === D.core.x && y === D.core.y)) return { ok: false, msg: '入口と核の上には置けない' };
    if (EG.defTrapAt(D, x, y)) return { ok: false, msg: 'もう置いてある' };
    if (T.fence) {
      if (D.fences.length >= D.fenceLimit) return { ok: false, msg: '柵はこの章で' + D.fenceLimit + 'つまで' };
      if (S.inv.echo < cost) return { ok: false, msg: '残響が足りない（' + cost + '）' };
      D.fl.tiles[y * W + x] = EG.T.WALL;
      if (bfs(D.fl, D.entrance.x, D.entrance.y, () => 0)[D.core.y * W + D.core.x] === Infinity) { D.fl.tiles[y * W + x] = EG.T.FLOOR; return { ok: false, msg: '入口から核への道を全部ふさぐことはできない' }; }
      D.fences.push({ x, y, terr: D.fl.terrain[y * W + x] }); D.fl.terrain[y * W + x] = null;
      S.inv.echo -= cost; D.spent += cost;
      return { ok: true, msg: '柵を立てた（残響−' + cost + '）' };
    }
    if (D.fl.traps.filter(t => !t.gone).length >= D.limit) return { ok: false, msg: 'この章で置けるのは' + D.limit + 'つまで' };
    if (S.inv.echo < cost) return { ok: false, msg: '残響が足りない（' + cost + '）' };
    S.inv.echo -= cost; D.spent += cost;
    D.fl.traps.push({ id: key, x, y, found: true, def: true, cd: 0, spent: false });
    return { ok: true, msg: T.name + 'を置いた（残響−' + cost + '）' };
  };
  EG.defFenceAt = (D, x, y) => D.fences.find(f => f.x === x && f.y === y) || null;
  EG.defRemove = function (S, D, x, y) {
    const fe = D.phase === 'place' && EG.defFenceAt(D, x, y);
    if (fe) { D.fences = D.fences.filter(f => f !== fe); D.fl.tiles[y * W + x] = EG.T.FLOOR; D.fl.terrain[y * W + x] = fe.terr || null; const c = EG.defCost(S, 'f01'); S.inv.echo += c; D.spent -= c; return { ok: true, msg: '柵を外した（残響+' + c + '）' }; }
    const t = EG.defTrapAt(D, x, y); if (!t || D.phase !== 'place') return { ok: false };
    D.fl.traps = D.fl.traps.filter(o => o !== t); const c = EG.defCost(S, t.id); S.inv.echo += c; D.spent -= c;
    return { ok: true, msg: EG.DTRAPS[t.id].name + 'を外した（残響+' + c + '）' };
  };

  // ---------- 一団 ----------
  // 罠と柵の値段：1章（手ほどき）は半額。残響が少ない最初の封護でも罠を2〜3つ置ける（段6）
  EG.defCost = (S, key) => { const c = EG.DTRAPS[key].cost; return S && S.chapter <= 1 ? Math.ceil(c / 2) : c; };
  EG.DEF_CH1_HP = 0.8; // 1章の剣士の体力の倍率。罠半額と合わせ、2層後の残響の中央値33で守りきり約9割・残響20で約5割（段6で測った）
  // 一団の組み方（設計07の4章）：天秤が侵食（左）なら討伐隊、保存（右）なら盗掘隊、均衡なら混成（同じ職は2人まで）
  EG.defPartyKind = function (S) { const v = S.balance ? S.balance.value : 0; return v >= 16 ? 'hunt' : v <= -16 ? 'loot' : 'mixed'; };
  EG.DEF_PARTY_NAME = { hunt: '討伐隊', loot: '盗掘隊', mixed: '混成の一団' };
  EG.defParty = function (S) {
    if (S.chapter <= 1) return ['sword']; // 1章（縦切り版）は剣士1人で慣れる
    const n = EG.DEF_PARTY_SIZE[Math.min(5, S.chapter)] || 2, kind = EG.defPartyKind(S);
    const lead = S.chapter >= 4 ? 'celia' : 'sword'; // 4章からはセリアが一団を率いる（盗掘隊には来ない）
    if (kind === 'hunt') return [lead, 'mage', 'priest', 'sword'].slice(0, n);
    if (kind === 'loot') return ['scout', 'engineer', 'bounty', 'scout'].slice(0, n);
    // 混成：先頭は剣士（長）。残りは層ごとに決まる順（乱数の流れを変えないよう、種と層から作る）
    const out = [lead]; let h = ((S.seed >>> 0) * 31 + (S.layer || 0) * 977 + S.chapter * 13) >>> 0;
    while (out.length < n) {
      h = (Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
      const j = EG.ADV_KEYS[1 + (h % 5)];
      if (out.filter(x => x === j).length < 2 && !(lead === 'celia' && j === 'sword' && out.includes('sword'))) out.push(j);
    }
    return out;
  };
  function makeAdv(S, D, job, x, y, leader) {
    const a = EG.ADVENTURERS[job], df = EG.DIFFICULTY[S.difficulty || 'normal'] || { enemyHp: 1, enemyAtk: 1 };
    const hp = Math.round(a.hp * (S.chapter <= 1 ? EG.DEF_CH1_HP : 1 + 0.15 * Math.max(0, Math.min(4, S.chapter) - 2)) * df.enemyHp); // 1章は手ほどき（段6）
    const rally = D.party && D.party.some(pt => pt.job === 'celia') && job !== 'celia' ? EG.ADVENTURERS.celia.rally : 1; // セリアがいれば仲間の攻撃+20%
    return { id: 'a' + (++D.uid), kind: 'adventurer', side: 'adventurer', job, data: 'adv_' + job, name: a.name, x, y, facing: 4, hp, hpMax: hp, atk: Math.round(a.atk * rally), def: a.def, mag: a.mag, res: a.res, spd: a.spd, ap: 0, poise: 40, poiseMax: 40, tags: ['human'], r: {}, status: [], alert: true, leader: !!leader, goal: 'core', wait: 0, busy: 0, surrender: 0, carry: false };
  }
  EG.defStartWave = function (S, D) {
    if (D.phase !== 'place') return [];
    D.phase = 'wave'; D.tick = 0; D.party = [];
    const ev = [];
    D.wave = 1; D.waves = EG.DEF_WAVES[Math.min(5, S.chapter)] || 1; // 5章は3波（設計07の4章）
    EG.defParty(S).slice(0, D.waves > 1 ? 2 : 99).forEach((job, i) => { D.party.push({ job, born: i * 3, made: false }); }); // 3波のときは 2人→3人→全員
    ev.push({ t: 'defWave', n: D.party.length, waves: D.waves });
    return ev;
  };

  // その冒険者にとっての危険の見積もり（設計07の5章）
  function danger(D, u, x, y) {
    let v = 0;
    const tr = EG.defTrapAt(D, x, y);
    if (tr && (tr.known || (EG.ADVENTURERS[u.job].see && F().cheb(u, tr) <= EG.ADVENTURERS[u.job].see))) v = Math.max(v, tr.spent ? 0 : 50);
    if (D.memory.has(x + ',' + y)) v = Math.max(v, 40);
    const k = F().terrain(D.fl, x, y); if (k === 'fire' || k === 'poison') v = Math.max(v, 30);
    return v;
  }

  // ---------- 1刻 ----------
  EG.defTick = function (S, D) {
    const ev = []; if (D.phase !== 'wave') return ev;
    const V = view(S, D), fl = D.fl;
    D.tick++;
    // 入口から順に入ってくる
    for (const pt of D.party) if (!pt.made && D.tick >= pt.born && !F().unitAt(fl, D.entrance.x, D.entrance.y)) {
      const u = makeAdv(S, D, pt.job, D.entrance.x, D.entrance.y, D.party.indexOf(pt) === 0);
      pt.made = true; pt.id = u.id; fl.units.push(u); D.paths[u.id] = [[u.x, u.y]];
      ev.push({ t: 'defEnter', id: u.id, name: u.name, at: [u.x, u.y] });
    }
    // 地形：火の上は焼ける、火は時間で消える
    for (const u of fl.units.slice()) { if (F().terrain(fl, u.x, u.y) === 'fire') EG.hitUnit(V, null, u, { fixed: 6, power: 100, el: 'fire', magic: true, noSide: true }, ev); }
    if (D.tick % 2 === 0) EG.tickTerrain(V, ev);
    for (const t of fl.traps) if (t.cd > 0) t.cd--;
    // 撤退の判断（設計07の6章）
    const advs = fl.units.filter(u => u.kind === 'adventurer');
    const leaderGone = D.party.some((pt, i) => i === 0 && pt.made && !fl.units.some(u => u.id === pt.id));
    const avg = advs.length ? advs.reduce((a, u) => a + u.hp / u.hpMax, 0) / advs.length : 1;
    const allIn = D.party.every(pt => pt.made);
    const celiaHurt = advs.some(u => u.job === 'celia' && (u.hp <= u.hpMax * EG.CELIA_RETREAT || advs.length === 1 || D.party.some(pt => pt.dead) || advs.some(o => o !== u && o.hp <= o.hpMax * EG.CELIA_ALLY))); /* 仲間が倒れるか傷を負えば退く */ // セリアは仲間を死なせたくない：自分が半分を切ると一団を退かせる（2026-12-21）
    if (allIn && (leaderGone || celiaHurt || avg <= 0.25 || D.tick > EG.DEF_TICK_LIMIT)) for (const u of advs) if (u.goal !== 'out') { u.goal = 'out'; ev.push({ t: 'defRetreat', id: u.id, name: u.name, at: [u.x, u.y], why: leaderGone ? 'leader' : celiaHurt ? 'celia' : avg <= 0.25 ? 'hurt' : 'time' }); }
    // 動く
    for (const u of advs) {
      if (u.hp <= 0) continue;
      u.ap += u.spd / 100 * (u.carry ? EG.DEF_CARRY_SPD : 1); // 核を運ぶ者は遅い（Gemini 相談の次点の案）
      while (u.ap >= 1 && u.hp > 0 && fl.units.includes(u)) { u.ap -= 1; act(S, D, V, u, ev); }
    }
    // 倒れた者
    for (const e of ev) if (e.t === 'died') {
      const pt = D.party.find(p => p.id === e.id); if (!pt || pt.dead) continue;
      pt.dead = true; D.kills++;
      if (pt.surrendered) { D.surrenderKills++; S.balance.pending += 2; } // 降参した者を倒した：左+2（設計07の7章）
      if (D.core.carrier === e.id) { D.core.taken = false; D.core.carrier = null; ev.push({ t: 'defCoreBack', at: [D.core.x, D.core.y] }); }
    }
    // 終わり
    if (D.party.every(pt => pt.made) && !fl.units.some(u => u.kind === 'adventurer')) {
      if (D.escaped === 0 && (D.wave || 1) < (D.waves || 1)) { // 次の波：罠はそのまま（使った罠は使ったまま）。少し間を置いて入ってくる
        D.wave++; const jobs = EG.defParty(S).slice(0, D.wave === D.waves ? 99 : 3); if (D.wave === D.waves && S.prevRen) jobs.push('ren'); // 2波目は3人、最後の波は全員（前の周のレンも）
        for (const t of D.fl.traps) { t.gone = false; t.spent = false; t.cd = 0; t.known = false; } // 波の合間に塔が罠を巻き直す（壊された罠・使い切りの罠も戻る）
        D.history = (D.history || []).concat(D.party.map(pt => ({...pt, wave:D.wave-1})));
        for (const pt of D.party) pt.old = true;
        jobs.forEach((job, i) => D.party.push({ job, born: D.tick + 8 + i * 3, made: false }));
        D.party = D.party.filter(pt => !pt.old).concat([]); // 撤退の判断は今の波だけで
        D.memory = new Set(); // 新しい一団は前の波の記憶を持たない
        D.fallUsed = 0; /* 天蓋の落盤も波ごとに1回（案910） */
        ev.push({ t: 'defNextWave', wave: D.wave, waves: D.waves, n: jobs.length });
      } else finish(S, D, ev);
    }
    return ev;
  };

  function act(S, D, V, u, ev) {
    const fl = D.fl, A = EG.ADVENTURERS[u.job];
    // 降参：体力10%以下で3刻止まり、その後は逃げる
    if (u.surrender > 0) { u.surrender--; if (!u.surrender) { u.goal = 'out'; ev.push({ t: 'defFlee', id: u.id, name: u.name, at: [u.x, u.y] }); } return; }
    if (!u.surrendered && u.hp <= u.hpMax * 0.1) { u.surrender = 3; u.surrendered = true; const pt = D.party.find(p => p.id === u.id); if (pt) pt.surrendered = true; ev.push({ t: 'defSurrender', id: u.id, name: u.name, at: [u.x, u.y] }); return; }
    if (u.busy > 0) { // 罠の解除中
      u.busy--; if (u.busy) return;
      const tr = u.disarming; u.disarming = null;
      if (tr && !tr.gone) { if (EG.rng.chance(S, A.disarm)) { tr.gone = true; ev.push({ t: 'defDisarm', id: u.id, name: u.name, at: [tr.x, tr.y], ok: true }); } else { ev.push({ t: 'defDisarm', id: u.id, name: u.name, at: [tr.x, tr.y], ok: false }); if (!tr.spent && !(tr.cd > 0)) fireTrap(S, D, V, u, tr, ev); } } // しくじると、その場で作動する
      return;
    }
    // 時間のかかる仕事（魔導師の詠唱・工兵の鉄板と柵壊し）
    if (u.task) {
      if (--u.task.n > 0) return;
      const k = u.task; u.task = null;
      if ((k.kind === 'blast' || k.kind === 'plate') && !k.tr.gone) { k.tr.gone = true; ev.push({ t: k.kind === 'blast' ? 'defBlast' : 'defPlate', id: u.id, name: u.name, at: [k.tr.x, k.tr.y], trap: k.tr.id }); }
      if (k.kind === 'fence') { const fe = EG.defFenceAt(D, k.x, k.y); if (fe) { D.fences = D.fences.filter(f => f !== fe); fl.tiles[k.y * W + k.x] = EG.T.FLOOR; fl.terrain[k.y * W + k.x] = fe.terr || null; D.brokenFences = (D.brokenFences || 0) + 1; ev.push({ t: 'defBreak', id: u.id, name: u.name, at: [k.x, k.y] }); } }
      return;
    }
    // 斥候：見えた罠を覚える（魔導師は3マス、工兵は隣まで）
    if (A.see) for (const tr of fl.traps) if (!tr.gone && !tr.known && F().cheb(u, tr) <= A.see) { tr.known = true; ev.push({ t: 'defSpot', id: u.id, name: u.name, at: [tr.x, tr.y] }); }
    // 僧侶：体力50%以下の仲間（自分も）を回復
    if (A.heal && !(u.healAt > D.tick)) {
      const t = fl.units.filter(o => o.kind === 'adventurer' && o.hp > 0 && o.hp <= o.hpMax * 0.5 && F().cheb(u, o) <= A.heal.range).sort((a, b) => a.hp / a.hpMax - b.hp / b.hpMax)[0];
      if (t) { const amt = Math.min(A.heal.amount, t.hpMax - t.hp); t.hp += amt; u.healAt = D.tick + A.heal.cd; ev.push({ t: 'defHeal', id: u.id, name: u.name, target: t.name, at: [t.x, t.y], amount: amt }); return; }
    }
    // 魔導師：見えている罠を遠くから焼き壊す（詠唱のあいだは止まる）
    if (A.blast && u.goal !== 'out' && !(u.blastAt > D.tick)) {
      const tr = fl.traps.find(t => !t.gone && t.known && !t.spent && F().cheb(u, t) <= A.blast.range);
      if (tr) { u.task = { kind: 'blast', tr, n: A.blast.cast }; u.blastAt = D.tick + A.blast.cd; ev.push({ t: 'defCast', id: u.id, name: u.name, at: [tr.x, tr.y] }); return; }
    }
    let goal = u.goal === 'core' && !D.core.taken ? D.core : D.entrance;
    if (u.goal === 'core' && D.core.taken && D.core.carrier !== u.id) u.goal = 'out'; // 核は仲間が持った：一緒に帰る
    // 僧侶：仲間のすぐ後ろについて行く（隣にいれば待つ）
    if (A.follow && u.goal === 'core') {
      const ally = fl.units.filter(o => o !== u && o.kind === 'adventurer' && o.goal === 'core' && o.hp > 0 && !EG.ADVENTURERS[o.job].follow).sort( /* ついて歩く者どうしで待ち合って止まらないように */(a, b) => F().cheb(u, a) - F().cheb(u, b))[0];
      if (ally) { if (F().cheb(u, ally) <= 1) return; goal = ally; }
    }
    // 工兵：柵も「壊せば通れる」マスとして道を探す（壊すのに3刻＝重み30）
    const pass = A.breakFence ? (x, y) => F().walkable(fl, x, y) || !!EG.defFenceAt(D, x, y) : null;
    const cost = (x, y) => 10 * A.stride - 1 + danger(D, u, x, y) * A.caution + (pass && EG.defFenceAt(D, x, y) ? 30 : 0);
    const dist = bfs(fl, goal.x, goal.y, cost, pass);
    const here = dist[u.y * fl.w + u.x];
    let best = null, bd = here, blocked = null;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = u.x + dx, ny = u.y + dy; if (!(pass ? pass(nx, ny) : F().walkable(fl, nx, ny))) continue;
      const d = dist[ny * fl.w + nx]; if (d >= bd) continue;
      const o = F().unitAt(fl, nx, ny);
      if (o) { if (!blocked || d < blocked.d) blocked = { o, d, dx, dy }; continue; }
      bd = d; best = [nx, ny, dx, dy];
    }
    if (!best && blocked && here !== Infinity) {
      u.queue = (u.queue || 0) + 1;
      if (u.queue >= 2 && blocked.o.kind === 'adventurer') { // 細い道で仲間とすれ違う（入れ替わる）
        const o = blocked.o, ox = o.x, oy = o.y; o.x = u.x; o.y = u.y; u.x = ox; u.y = oy; u.facing = EG.dirIndex(blocked.dx, blocked.dy);
        D.paths[u.id].push([u.x, u.y]); D.paths[o.id] && D.paths[o.id].push([o.x, o.y]); u.queue = 0;
        ev.push({ t: 'moved', id: u.id, to: [u.x, u.y] }, { t: 'moved', id: o.id, to: [o.x, o.y] });
        stepOn(S, D, V, u, ev); if (o.hp > 0 && fl.units.includes(o)) stepOn(S, D, V, o, ev);
        return;
      }
      return; // 仲間の後ろで待つ（詰まりには数えない）
    }
    u.queue = 0;
    if (here === Infinity || !best) {
      u.wait++;
      if (u.wait >= 5 && u.goal !== 'out') { u.goal = 'out'; ev.push({ t: 'defRetreat', id: u.id, name: u.name, at: [u.x, u.y], why: 'stuck' }); } // 詰まり防止（設計07の6章）
      if (u.wait >= 12 && u.goal === 'out') { leave(S, D, u, ev); } // 帰り道も無い：その場で消える（逃げ切った扱い）
      return;
    }
    u.wait = 0;
    // 斥候：次のマスが見えている罠なら、解除を試す（2刻）
    const tr = EG.defTrapAt(D, best[0], best[1]);
    if (A.disarm && tr && tr.known && !tr.spent && (u.kits == null ? A.kits : u.kits) > 0) { u.kits = (u.kits == null ? A.kits : u.kits) - 1; u.busy = 2; u.disarming = tr; ev.push({ t: 'defDisarmTry', id: u.id, name: u.name, at: [tr.x, tr.y] }); return; }
    // 工兵：次のマスが柵なら壊す、見えている罠なら鉄板をかぶせる（どちらも3刻）
    if (pass && EG.defFenceAt(D, best[0], best[1])) { u.task = { kind: 'fence', x: best[0], y: best[1], n: A.breakFence }; u.facing = EG.dirIndex(best[2], best[3]); ev.push({ t: 'defBreakTry', id: u.id, name: u.name, at: [best[0], best[1]] }); return; }
    if (A.plate && tr && tr.known && !tr.spent && !tr.gone && (u.plates == null ? A.plates : u.plates) > 0) { u.plates = (u.plates == null ? A.plates : u.plates) - 1; u.task = { kind: 'plate', tr, n: A.plate }; ev.push({ t: 'defPlateTry', id: u.id, name: u.name, at: [tr.x, tr.y] }); return; }
    u.x = best[0]; u.y = best[1]; u.facing = EG.dirIndex(best[2], best[3]);
    D.paths[u.id].push([u.x, u.y]);
    ev.push({ t: 'moved', id: u.id, to: [u.x, u.y] });
    stepOn(S, D, V, u, ev);
    if (!fl.units.includes(u) || u.hp <= 0) return;
    if (!D.core.taken && u.goal === 'core' && u.x === D.core.x && u.y === D.core.y && !EG.ADVENTURERS[u.job].noCarry) { D.core.taken = true; D.core.carrier = u.id; u.carry = true; u.goal = 'out'; D.carryAt = { id: u.id, k: D.paths[u.id].length - 1 }; /* 振り返りで持ち帰った道を太く */ ev.push({ t: 'defCoreTaken', id: u.id, name: u.name, at: [u.x, u.y] }); }
    if (u.goal === 'out' && u.x === D.entrance.x && u.y === D.entrance.y) leave(S, D, u, ev);
  }

  function leave(S, D, u, ev) {
    D.fl.units = D.fl.units.filter(o => o !== u);
    const pt = D.party.find(p => p.id === u.id); if (pt) pt.left = true;
    if (u.carry) { D.escaped++; ev.push({ t: 'defEscape', id: u.id, name: u.name, at: [u.x, u.y] }); }
    else { D.retreats++; S.balance.pending -= 1; ev.push({ t: 'defLeft', id: u.id, name: u.name, at: [u.x, u.y] }); } // 撤退：右+1
  }

  // 罠を踏む
  function stepOn(S, D, V, u, ev) {
    const tr = EG.defTrapAt(D, u.x, u.y); if (!tr || tr.spent || tr.cd > 0) return;
    const T = EG.DTRAPS[tr.id];
    // 賞金稼ぎ：身軽に飛びのく（罠は空打ちして、戻るまで止まる）
    const A = EG.ADVENTURERS[u.job];
    if (A && A.nimble && EG.rng.chance(S, A.nimble)) { tr.known = true; D.memory.add(u.x + ',' + u.y); tr.cd = Math.max(T.reload || 0, 3); ev.push({ t: 'defDodge', id: u.id, name: u.name, at: [u.x, u.y] }); return; }
    fireTrap(S, D, V, u, tr, ev);
  }
  // 4章：塔が12刻ごとに左右へ傾く。傾いた側の罠は重く（×1.3）、反対側は軽い（×0.8）（Gemini 案894・2026-12-21）
  EG.DEF_TILT_EVERY = 12;
  /* 5章：天蓋の落盤（Gemini 案910・2026-12-21）。迎え撃つ間、波ごとに1回、選んだマスのまわり3×3へ天井の石を落とす。
     冒険者に固定の傷40。罠の枠は使わない。核を落とさせる形も試したが、運ぶ者を待って落とすだけで95%勝てたのでやめた
     （傷だけ：核のそばの一団へ早めに落とすと65%、運ぶ者を待つと33%。自動配置・20種×3一団で測定） */
  EG.DEF_FALL = { dmg: 40, perWave: 1 };
  EG.defFallReady = (S, D) => !!(S && D && S.chapter >= 5 && D.phase === 'wave' && (D.fallUsed || 0) < EG.DEF_FALL.perWave);
  EG.defFallTarget = function (D) { /* キーやパッドで落とす時の狙い：核を運ぶ者、いなければ核にいちばん近い冒険者 */
    const advs = D.fl.units.filter(u => u.kind === 'adventurer' && u.hp > 0); if (!advs.length) return null;
    const c = advs.find(u => u.carry); if (c) return { x: c.x, y: c.y };
    advs.sort((a, b) => F().cheb(a, D.core) - F().cheb(b, D.core)); return { x: advs[0].x, y: advs[0].y };
  };
  EG.defFall = function (S, D, x, y) {
    const ev = []; if (!EG.defFallReady(S, D)) return ev;
    D.fallUsed = (D.fallUsed || 0) + 1; D.falls = (D.falls || []).concat([[x, y, D.wave]]);
    const V = view(S, D); ev.push({ t: 'defFall', at: [x, y] });
    for (const [ax, ay] of EG.area(x, y, 1)) {
      const u = F().unitAt(D.fl, ax, ay); if (!u || u.kind !== 'adventurer' || u.hp <= 0) continue;
      EG.hitUnit(V, null, u, { fixed: EG.DEF_FALL.dmg, power: 100, noSide: true, poise: 30 }, ev);
    }
    for (const e of ev) if (e.t === 'died') { const pt = D.party.find(p => p.id === e.id); if (pt && !pt.dead) { pt.dead = true; D.kills++; if (pt.surrendered) { D.surrenderKills++; S.balance.pending += 2; } } if (D.core.carrier === e.id) { D.core.taken = false; D.core.carrier = null; ev.push({ t: 'defCoreBack', at: [D.core.x, D.core.y] }); } }
    return ev;
  };
  EG.defTilt = (S, D) => (S.chapter === 4 && D && D.phase === 'wave') ? (Math.floor((D.tick || 0) / EG.DEF_TILT_EVERY) % 2 ? -1 : 1) : 0;
  EG.defTiltMult = (S, D, x) => { const t = EG.defTilt(S, D); if (!t) return 1; return ((x >= D.fl.w / 2) === (t > 0)) ? 1.3 : 0.8; };
  // 罠が作動する（踏んだ・解除にしくじった）。当たるのは u、地形は罠のマスに
  function fireTrap(S, D, V, u, tr, ev) {
    const T = EG.DTRAPS[tr.id], x = tr.x, y = tr.y, tm = EG.defTiltMult(S, D, x);
    tr.known = true; D.memory.add(x + ',' + y); D.triggers.push([x, y, tr.id, D.wave]);
    ev.push({ t: 'trap', id: u.id, name: T.name, at: [x, y], def: tr.id });
    if (tr.id === 'd01') { EG.hitUnit(V, null, u, { fixed: Math.round(18 * tm), power: 100, noSide: true, poise: 10 }, ev); tr.cd = T.reload; }
    else if (tr.id === 'd02') { for (const [ax, ay] of EG.area(x, y, 1)) EG.putTerrain(V, ax, ay, 'oil', ev); tr.spent = true; }
    else if (tr.id === 'd03') {
      const ctx = { src: null, power: 60, depth: 0, hit: new Set() };
      const before = F().terrain(D.fl, x, y);
      EG.hitUnit(V, null, u, { fixed: Math.round(14 * tm), power: 100, el: 'fire', magic: true, noSide: true }, ev);
      EG.applyElement(V, x, y, 'fire', ev, ctx);
      if (!before && !F().terrain(D.fl, x, y)) EG.putTerrain(V, x, y, 'fire', ev);
      tr.cd = T.reload;
    }
  }

  function finish(S, D, ev) {
    D.phase = 'done';
    const lost = D.escaped > 0;
    let echo = 0;
    if (lost) { echo = -Math.min(S.inv.echo, 15); S.balance.pending += 3; } // 核を奪われた：残響−15・左+3（設計07の7章。Gemini 相談で−40から軽く：失敗が怖くて試せなくなるため）
    else echo = D.kills * 25 + D.retreats * 12 + 25;
    // 一度も働かなかった罠（踏まれず、解除もされず）は残響に戻す（置いた分を損しないように）
    // 守り切ったら罠を回収：働かなかった罠は全額、働いた罠は半額が戻る（勝てば黒字になるように。Gemini 相談 2026-12-20）
    let refund = 0; if (!lost) { for (const t of D.fl.traps) { if (t.gone) continue; const used = t.spent || D.triggers.some(q => q[0] === t.x && q[1] === t.y); refund += used ? Math.floor(EG.defCost(S, t.id) / 2) : EG.defCost(S, t.id); } refund += D.fences.length * EG.defCost(S, 'f01'); }
    echo += refund;
    S.inv.echo += echo;
    D.result = { win: !lost, echo, refund, kills: D.kills, retreats: D.retreats, escaped: D.escaped, surrenderKills: D.surrenderKills, ticks: D.tick };
    if (EG.stat) { EG.stat(S, 'defRuns'); if (!lost) EG.stat(S, 'defWins'); }
    ev.push({ t: 'defEnd', win: !lost, echo });
  }

  // 置き方の自動（ボットとテスト用）：核のまわり → 入口からの細い道（1マス幅）の順
  EG.defAutoPlace = function (S, D, plan) {
    plan = plan || ['d02', 'd03', 'd01', 'd01', 'd01', 'd01', 'd03', 'd01'];
    const spots = [];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = D.core.x + dx, y = D.core.y + dy; if (F().walkable(D.fl, x, y)) spots.push([x, y]); }
    const dist0 = bfs(D.fl, D.entrance.x, D.entrance.y, () => 0);
    const narrow = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (!F().walkable(D.fl, x, y)) continue;
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => F().walkable(D.fl, x + dx, y + dy)).length;
      if (n <= 2) narrow.push([x, y, dist0[y * W + x]]);
    }
    narrow.sort((a, b) => a[2] - b[2]);
    for (const q of narrow) spots.push([q[0], q[1]]);
    let i = 0;
    for (const [px, py] of spots) { if (i >= plan.length) break; if (EG.defPlace(S, D, plan[i], px, py).ok) i++; }
    return i;
  };
  EG.defAutoPlaceOld = function (S, D, plan) {
    const dist = bfs(D.fl, D.entrance.x, D.entrance.y, () => 0);
    const path = []; let x = D.core.x, y = D.core.y;
    for (let k = 0; k < 200; k++) {
      path.push([x, y]); if (x === D.entrance.x && y === D.entrance.y) break;
      let nb = null, nd = dist[y * W + x];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const d = dist[(y + dy) * W + x + dx]; if (F().walkable(D.fl, x + dx, y + dy) && d < nd) { nd = d; nb = [x + dx, y + dy]; } }
      if (!nb) break; x = nb[0]; y = nb[1];
    }
    plan = plan || ['d02', 'd03', 'd01', 'd01', 'd01', 'd01', 'd03', 'd01'];
    let i = 0;
    for (const [px, py] of path.slice(1, -1)) { if (i >= plan.length) break; if (EG.defPlace(S, D, plan[i], px, py).ok) i++; }
    return i;
  };
})();
