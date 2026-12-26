// 町と家の中を歩く決まり（画面を知らない。出来事の列を返す）。
// 水位：0＝干潮、1＝平潮、2＝満潮。高さ（lv）：1＝通りの高さ、0＝運河の底、2＝舟の上（満潮の水面。乗り場でだけ乗り降りする）。
// 考え方の元：3.ゲーム\新作RPG_灰の灯火と約束の旅\ゲーム\src\game.js（walkable・safeLoadPosition・扉の行き来）、
//             3.ゲーム\制作共通資料\使い回せる仕組みとやり方.md 2-2（状態と画面を分け、出来事の列を返す）。2026-12-22
(function () {
  const TG = window.TG = window.TG || {};
  const LOW = 0, MID = 1, HIGH = 2;
  TG.TIDE_NAMES = ['干潮', '平潮', '満潮'];

  // マスの種類 → 水位ごとに立てる高さの一覧（[] なら通れない）。数字は1か所（ここ）だけに置く
  const ALWAYS1 = [[1], [1], [1]];
  const NEVER = [[], [], []];
  TG.TILE = {
    stone: ALWAYS1, board: ALWAYS1, dirt: ALWAYS1, ridge: ALWAYS1, grate: ALWAYS1,
    steps: [[0, 1], [1], [1]],      // 石段：干潮だけ運河の底へ降りられる
    canal: [[0], [], [2]],          // 運河：干潮は底を歩ける。平潮は水。満潮は舟で進める
    bridge: [[0, 1], [1], [1, 2]],  // 太鼓橋：いつでも渡れる。干潮は下もくぐれる。満潮は舟で下をくぐれる
    pier: [[], [1], [2]],           // 浮き桟橋：平潮だけ。干潮は傾き、満潮は舟を通すため閉じる（舟は通れる）
    mboard: [[1], [1], []],         // 水没市場の板：満潮で沈む
    salt: [[1], [1], []],           // 塩の池：満潮で沈む
    drain: [[1], [], []],           // 排水溝：干潮だけ入れる（入ると出口 grate へ抜ける）
    wall: NEVER, door: NEVER, gdoor: NEVER, roof: NEVER, guard: NEVER, lift: NEVER, counter: NEVER, behind: NEVER,
    post: NEVER, barrel: NEVER, reeds: NEVER, stonewall: NEVER, sluice: NEVER, prop: NEVER, boat: NEVER,
    outlet: NEVER, gwin: NEVER, window: NEVER, hatch: NEVER, chest: NEVER, // 1章：古い排水口・詰所の窓・床下の口・記録庫の箱
    // 家の中
    floor: ALWAYS1, exit: ALWAYS1,
    iwall: NEVER, desk: NEVER, shelf: NEVER, hearth: NEVER, stairs: NEVER, futon: NEVER, table: NEVER, bench: NEVER, hull: NEVER,
    gearshelf: NEVER, kfurn: NEVER, anvil: NEVER, shaft: NEVER, // 錺区画の工房・動力室
    // 2章 錺区画（沈んだ職人の区画）。高い通りはいつも歩ける。低い通りは満潮で沈む。深い床（動力室の前）は干潮だけ
    kstone: ALWAYS1, kentry: ALWAYS1, kgear: ALWAYS1,
    klow: [[1], [1], []], kdeep: [[1], [], []],
    kchan: [[0], [], []],           // 水路：干潮だけ底を歩ける（舟は無い）
    ksteps: [[0, 1], [1], [1]],     // 水路へ降りる石段
    kbridge: [[1], [1], [1]],       // 石橋
    krock: NEVER, kroof: NEVER, kwall: NEVER, kglass: NEVER, kdoor: NEVER, kpipe: NEVER, pwall: NEVER, pdoor: NEVER, wheel: NEVER, klift: NEVER, kbox: NEVER,
    // 3章 穀倉区画（沈んだ農と醸造の区画）。土手はいつも歩ける。低い畑は干潮で毒ガスが溜まり、満潮で沈む（平潮だけ）。
    // サイロの蓋は満潮だけ浮いて足場になる。サイロの屋上はいつも立てる（ただし蓋を渡らないと行けない）
    gpath: ALWAYS1, gtop: ALWAYS1, gstair: ALWAYS1, // gstair：織区画へ下りる石段（4章）
    gfield: [[], [1], []],
    glid: [[], [], [1]],
    grock: NEVER, gbasin: NEVER, gsilo: NEVER, ghatch: NEVER, groof: NEVER, gwall: NEVER, gdoor: NEVER, gbig: NEVER, ggate: NEVER,
    vat: NEVER, sacks: NEVER, jar: NEVER, coal: NEVER,
    // 4章 織区画（沈んだ染め物と機織りの区画）。紅の幕（軽い絹）は満潮で浮いて下をくぐれる。藍の幕（重い麻）は干潮で床の溝に伏して踏み越えられる。平潮はどちらも壁
    opath: ALWAYS1, ostair: ALWAYS1,
    ored: [[], [], [1]],
    // 5章 碑区画：石の床・石段・回廊はいつも／沈んだ書庫と書庫の石段は干潮だけ／東の水路は満潮だけ泳いで渡れる
    hfloor: ALWAYS1, hstair: ALWAYS1, hgallery: ALWAYS1, hpool: [[1], [], []], hswim: [[], [], [1]],
    hdeep: NEVER, hrock: NEVER, hbook: NEVER, hroof: NEVER, hwall: NEVER, hdoor: NEVER, hgate: NEVER, hsluice: NEVER, hbasin: NEVER, hstele: NEVER, hcase: NEVER,
    // 6章 炉区画：床と石段はいつも／冷えた配管は満潮だけ／下の通風路は干潮だけ／蒸気の通路は干潮だけ通れない（蒸気が満ちる）
    rfloor: ALWAYS1, rstair: ALWAYS1, rpipe: [[], [], [1]], rduct: [[1], [], []], rsteam: [[], [1], [1]],
    // 7章 汐垣・上層：石畳・島はいつも／浮き橋は満潮だけ／地下文庫は干潮だけ
    sstone: ALWAYS1, sisle: ALWAYS1, slift: ALWAYS1, sbridge: [[], [], [1]], spool: [[1], [], []],
    smoat: NEVER, swallo: NEVER, sroof: NEVER, swall: NEVER, sdoor: NEVER, sboard: NEVER, swall2: NEVER, shq: NEVER, sroof2: NEVER, scase: NEVER, stree: NEVER,
    // 8章 礎区画：石の回廊はいつも／東の回廊は干潮だけ／南の回廊は満潮だけ泳ぐ
    zstone: ALWAYS1, zlift: ALWAYS1, zlow: [[1], [], []], zhigh: [[], [], [1]],
    zrock: NEVER, zdeep: NEVER, zgauge: NEVER, zconsole: NEVER, zdrain: NEVER, zpillar: NEVER, zcase: NEVER,
    // 終章 外輪壁
    wpath: ALWAYS1, wstair: ALWAYS1, wrock: NEVER, wcliff: NEVER, wsea: NEVER, wgate: NEVER, wheart: NEVER,
    rhot: NEVER, rrock: NEVER, rroof: NEVER, rwall: NEVER, rdoor: NEVER, rgate: NEVER, rgauge: NEVER, rpipeV: NEVER, rboiler: NEVER, rvalve: NEVER,
    bench2: NEVER, witness: NEVER, lectern: NEVER, // 碑区画の家の中：裁きの台・証言台・書見台
    oblue: [[1], [], []],
    orock: NEVER, odye: NEVER, oroof: NEVER, owall: NEVER, odoor: NEVER, ogate: NEVER, opillar: NEVER, ovat: NEVER, oloom: NEVER,
    dyevat: NEVER, kama: NEVER, weave: NEVER, bolts: NEVER, // 織区画の家の中：藍の甕・大釜・機織り機・反物の山 // 穀倉の家の中：仕込み樽・米俵の山・種籾の甕・塩熱炭の箱
  };

  const DIRS = { down: [0, 1], left: [-1, 0], right: [1, 0], up: [0, -1] };
  TG.DIRS = DIRS;
  TG.dirName = (dx, dy) => dy > 0 ? 'down' : dy < 0 ? 'up' : dx < 0 ? 'left' : 'right';
  const BACK = { up: 'down', down: 'up', left: 'right', right: 'left' };

  const F = TG.field = {};
  // 仲間全員の体力を最大に（宿・負けて宿へ戻った時）
  TG.fullParty = () => { const p = {}; for (const id in (TG.FIGHTERS || {})) p[id] = { hp: TG.FIGHTERS[id].hp }; return p; };
  F.tileAt = (map, x, y) => (x < 0 || y < 0 || x >= map.w || y >= map.h) ? null : map.tiles[y][x];
  F.levels = (map, x, y, tide) => { const k = F.tileAt(map, x, y); return k ? (TG.TILE[k] || NEVER)[map.indoor ? MID : tide] : []; };
  F.personAt = (S, x, y) => S.people.find(p => p.x === x && p.y === y && !p.hidden) || null;
  F.spot = (map, x, y) => { let s = map.spots[x + ',' + y]; if (s && s.ref) s = map.spots[s.ref]; return s || null; };

  // 地図の人物を状態に置く（位置は地図の決まりから。保存しない）
  F.placePeople = function (S) {
    const map = TG.MAPS[S.map];
    S.people = (map.people || []).filter(p => !p.if || p.if(S)).map(p => ({ id: p.id, x: p.x, y: p.y, dir: p.dir }));
  };
  F.personDef = (S, id) => (TG.MAPS[S.map].people || []).find(p => p.id === id) || null;

  // シキの小舟。S.boat＝{map,x,y}（乗っている時はトオノと同じマス）。絵は2マス：右隣が水なら右へ、でなければ左へ伸びる
  const BOAT = 2;
  F.boatPartner = (map, x, y) => (F.levels(map, x + 1, y, HIGH).includes(BOAT) ? 1 : F.levels(map, x - 1, y, HIGH).includes(BOAT) ? -1 : 1);
  F.riding = (S) => S.player.lv === BOAT;
  F.boatAt = function (S, x, y) { // 泊めてある舟のマス（乗っていない時だけ、通れない）
    const b = S.boat; if (!b || b.map !== S.map || F.riding(S) || y !== b.y) return false;
    return x === b.x || x === b.x + F.boatPartner(TG.MAPS[S.map], b.x, b.y);
  };

  // 1歩の判定：行き先の高さに今の高さがあれば、そのまま。石段の上からなら、行き先の高さへ乗り換える。
  // 舟の高さ（2）とほかの高さは、歩いては行き来しない（乗り場でだけ乗り降りする）
  // 段差としてふるまう石段（どの区画の石段も同じ扱い。錺の ksteps が漏れて道具箱へ降りられなかった：Codex 指摘 2026-12-22）
  const STEP_KINDS = new Set(['steps', 'ksteps']);
  F.isSteps = (k) => STEP_KINDS.has(k);
  F.stepResult = function (S, map, from, x, y) {
    let L = F.levels(map, x, y, S.tide);
    if (from.lv === BOAT) return L.includes(BOAT) && !F.personAt(S, x, y) ? { lv: BOAT } : null;
    L = L.filter(l => l !== BOAT);
    if (!L.length) return null;
    if (F.personAt(S, x, y) || F.boatAt(S, x, y)) return null;
    if (L.includes(from.lv)) return { lv: from.lv };
    const here = F.tileAt(map, from.x, from.y);
    if (F.isSteps(here)) return { lv: L[0] };
    if (F.isSteps(F.tileAt(map, x, y))) return { lv: L.includes(from.lv) ? from.lv : L[0] };
    return null;
  };

  // 別の地図へ移る（扉・出口・抜け道）。区画が変われば買い戻しの記録は消える。lv：着いた時の高さ（2＝舟に乗ったまま）
  const HOME_BOAT = { map: 'ashihara', x: 0, y: 16 };
  F.goTo = function (S, to, x, y, dir, lv) {
    const from = S.map;
    lv = lv == null ? 1 : lv;
    S.map = to; S.player.x = x; S.player.y = y; S.player.dir = dir; S.player.lv = lv;
    if (lv === BOAT) S.boat = { map: to, x, y };
    else if (to === 'ashihara' && S.boat && S.boat.map !== 'ashihara') S.boat = Object.assign({}, HOME_BOAT); // 舟を屋根の水路に置いてきた時は、シキが船着き場へ戻しておく
    if (TG.MAPS[to].tideLock && TG.MAPS[to].tideLock(S)) S.tide = 1; // 礎区画：起動盤を動かすまで平潮に固定
    F.placePeople(S);
    if (TG.shop) TG.shop.changeArea(S, TG.MAPS[to].area);
    return [{ t: 'mapChanged', from, to, x, y }];
  };

  // 歩く。結果は出来事の列
  F.move = function (S, dx, dy) {
    const map = TG.MAPS[S.map], p = S.player, ev = [];
    const dir = TG.dirName(dx, dy);
    if (p.dir !== dir) { p.dir = dir; ev.push({ t: 'turn', dir }); }
    const nx = p.x + dx, ny = p.y + dy;
    // 扉：上へ歩いて入る（enter で向きを変えられる。穀倉の大サイロの門は土手から下へ）
    const door = map.doors && map.doors[nx + ',' + ny];
    if (door && dir === (door.enter || 'up') && (!door.if || door.if(S))) return ev.concat(F.goTo(S, door.to, door.x, door.y, door.dir));
    const r = F.stepResult(S, map, p, nx, ny);
    if (!r) { ev.push({ t: 'bump', x: nx, y: ny }); return ev; }
    ev.push({ t: 'moved', fx: p.x, fy: p.y, x: nx, y: ny, lv: r.lv, flv: p.lv });
    p.x = nx; p.y = ny; p.lv = r.lv;
    if (F.riding(S)) { S.boat.x = nx; S.boat.y = ny; }
    // 出口：踏んだら外へ
    const ex = map.exits && map.exits[nx + ',' + ny];
    if (ex && (!ex.if || ex.if(S))) return ev.concat(F.goTo(S, ex.to, ex.x, ex.y, ex.dir, ex.lv));
    if (ex && ex.no) ev.push({ t: 'say', name: '', lines: ex.no.map(s => ['語り', '', s]) });
    // 踏むと起きること（ボス戦など）
    for (const tr of map.triggers || []) if (nx >= tr.x0 && nx <= tr.x1 && ny >= tr.y0 && ny <= tr.y1 && (!tr.if || tr.if(S))) ev.push(Object.assign({}, tr.ev));
    // 排水溝：入ったら出口へ抜ける
    if (F.tileAt(map, nx, ny) === 'drain') {
      const g = F.find(map, 'grate');
      if (g) { ev.push({ t: 'warp', x: g[0], y: g[1], why: 'drain' }); p.x = g[0]; p.y = g[1]; p.lv = 1; p.dir = 'down'; }
    }
    return ev;
  };
  F.find = function (map, kind) {
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) if (map.tiles[y][x] === kind) return [x, y];
    return null;
  };

  // 水位を変える（調律）。仲間全員の足元が、新しい水位でも立てる時だけ許す（場面仕様の決まり）
  F.canSetTide = function (S, tide) {
    if (tide < LOW || tide > HIGH) return { ok: false, why: 'limit' };
    if (!S.flags.tuner) return { ok: false, why: 'locked' };
    const map = TG.MAPS[S.map];
    if (map.indoor) return { ok: false, why: 'indoor' };
    if (map.tideLock && map.tideLock(S)) return { ok: false, why: 'mapLock' }; // 礎区画：起動盤を動かすまで水位は動かない
    if (F.riding(S)) return { ok: false, why: 'boat' }; // 舟の上では変えられない（降りる所が無くなるため）
    for (const m of [S.player]) {
      const L = F.levels(map, m.x, m.y, tide);
      if (F.isSteps(F.tileAt(map, m.x, m.y))) continue; // 石段の上なら、どの水位でも上の段へ移れる
      if (!L.includes(m.lv)) return { ok: false, why: tide > S.tide ? 'deep' : 'shallow', x: m.x, y: m.y };
    }
    return { ok: true };
  };
  // opt.prev：直前（1.5秒以内）の切り替えの元の水位。満潮→平潮→干潮と一気に下げたかを見る（残像）
  F.setTide = function (S, tide, opt) {
    const c = F.canSetTide(S, tide);
    if (!c.ok) return [{ t: 'tideRefused', why: c.why, to: tide }];
    const from = S.tide; S.tide = tide;
    const map = TG.MAPS[S.map], p = S.player;
    if (!F.levels(map, p.x, p.y, tide).includes(p.lv)) p.lv = 1; // 石段の上で底にいた時は、上の段へ
    const ev = [{ t: 'tide', from, to: tide }];
    const z = map.zanzo;
    if (z && from === MID && tide === LOW && opt && opt.prev === HIGH && Math.abs(p.x - z.x) <= z.r && Math.abs(p.y - z.y) <= z.r && (!z.if || z.if(S)))
      ev.push({ t: 'zanzo', on: z.scene });
    for (const te of map.tideEvents || []) if (te.to === tide && (!te.if || te.if(S))) ev.push({ t: 'talk', name: '', on: te.scene }); // 錺：満潮で大水車が暴れる
    return ev;
  };

  // 読みこみ時の位置の補正（灰の灯火の safeLoadPosition と同じ考え）：立てないマスなら、近くの立てるマスへ。
  // 近い順（1マスの輪→2マスの輪…）に探す。見つからなければ地図の開始点へ。
  F.safePosition = function (S) {
    if (!TG.MAPS[S.map]) S.map = 'ashihara';
    const map = TG.MAPS[S.map], p = S.player;
    if (F.levels(map, p.x, p.y, S.tide).includes(p.lv) && !F.personAt(S, p.x, p.y)) return null;
    if (F.riding(S)) S.boat = { map: S.map, x: p.x, y: p.y }; // 舟の上で立てなくなったら、舟はそこに残して岸へ
    for (let r = 1; r < 8; r++) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const L = F.levels(map, p.x + dx, p.y + dy, S.tide);
        if (L.length && !F.personAt(S, p.x + dx, p.y + dy) && !(map.exits && map.exits[(p.x + dx) + ',' + (p.y + dy)])) {
          const from = [p.x, p.y]; p.x += dx; p.y += dy; p.lv = L.includes(1) ? 1 : L[0];
          return { from, to: [p.x, p.y] };
        }
      }
    }
    const st = map.start; p.x = st.x; p.y = st.y; p.lv = st.lv;
    return { from: null, to: [p.x, p.y] };
  };

  // 道探し（テスト用・案内用）：今の地図と水位で、(x,y,lv) から行ける所を全部返す（扉・出口の先は数えない）
  F.reach = function (S, sx, sy, slv) {
    const map = TG.MAPS[S.map], seen = new Set(), q = [[sx, sy, slv]];
    seen.add(sx + ',' + sy + ',' + slv);
    while (q.length) {
      const [x, y, lv] = q.shift();
      for (const d of Object.values(DIRS)) {
        const r = F.stepResult(S, map, { x, y, lv }, x + d[0], y + d[1]);
        if (!r) continue;
        let nx = x + d[0], ny = y + d[1], nlv = r.lv;
        if (F.tileAt(map, nx, ny) === 'drain') { const g = F.find(map, 'grate'); if (g) { nx = g[0]; ny = g[1]; nlv = 1; } }
        const k = nx + ',' + ny + ',' + nlv;
        if (!seen.has(k)) { seen.add(k); q.push([nx, ny, nlv]); }
      }
    }
    return seen;
  };

  // 目の前を調べる。結果は「何をするか」の出来事（会話・店・宿・扉）。会話の中身は画面側が story で決める
  F.facing = function (S) { const p = S.player, d = DIRS[p.dir]; return [p.x + d[0], p.y + d[1]]; };
  F.interact = function (S) {
    const map = TG.MAPS[S.map];
    let [x, y] = F.facing(S);
    const p = S.player, here = (n, l) => [{ t: 'say', name: n, lines: l.map(s => ['語り', '', s]) }];
    // 抜け道（窓・床下の口・古い排水口）：need＝立っている高さ（0 運河の底・1 床・2 舟の上）。条件が合わなければ no の行
    let po = map.portals && map.portals[x + ',' + y];
    if (po && po.ref) po = map.portals[po.ref];
    if (po && po.if && !po.if(S) && !po.no) po = null; // 条件が合わず、断りの言葉も無い抜け道は、無い物として扱う（錺の大昇降機：3章までは前の場面のまま）
    if (po && (po.need == null || po.need === p.lv)) {
      if (po.if && !po.if(S)) return here(po.name, typeof po.no === 'function' ? po.no(S) : po.no);
      let tx = po.x, ty = po.y, tlv = po.lv;
      if (po.toBoat) { tx = S.boat.x; ty = S.boat.y; tlv = BOAT; }
      if (F.riding(S) && tlv !== BOAT) S.boat = { map: S.map, x: p.x, y: p.y }; // 舟は窓の下に残す
      return [{ t: 'say', name: po.name, lines: (po.say || []).map(s => ['語り', '', s]) }].filter(e => e.lines.length).concat(F.goTo(S, po.to, tx, ty, po.dir, tlv));
    }
    // 流れ着いた物（満潮だけ、舟から拾う）
    const fl = (map.floats || []).find(f => f.x === x && f.y === y && (!f.if || f.if(S)));
    if (fl) return [{ t: 'talk', name: fl.name, on: fl.scene }];
    // 舟の上：乗り場でだけ降りる
    if (F.riding(S)) {
      if (map.landings && map.landings.includes(x + ',' + y) && F.levels(map, x, y, S.tide).includes(1) && !F.personAt(S, x, y)) {
        S.boat = { map: S.map, x: p.x, y: p.y };
        const fx = p.x, fy = p.y; p.x = x; p.y = y; p.lv = 1;
        return [{ t: 'land', fx, fy, x, y }];
      }
      const L = F.levels(map, x, y, S.tide);
      if (L.includes(1)) return here('岸', ['岸が高くて、ここでは降りられない。杭の立っている乗り場で降りよう。']);
      return [];
    }
    // 泊めてある舟
    if (F.boatAt(S, x, y)) {
      if (!S.flags.canalBoss) return here('シキの小舟', ['シキの小舟。よく手入れされている。', '持ち主にことわらずに乗るわけにはいかない。']);
      if (S.tide !== HIGH) return here('シキの小舟', [S.tide === LOW ? '舟は泥の上に座りこんでいる。' : '舟が水に浮いている。', '満潮まで上げれば、屋根の高さまで水が来て、漕ぎ出せる。']);
      const fx = p.x, fy = p.y; p.x = x; p.y = y; p.lv = BOAT; S.boat = { map: S.map, x, y };
      return [{ t: 'board', fx, fy, x, y }];
    }
    // 扉
    const door = map.doors && map.doors[x + ',' + y];
    if (door && (!door.if || door.if(S))) return F.goTo(S, door.to, door.x, door.y, door.dir);
    // 台の向こうの店員（台をはさんで話す）
    let who = F.personAt(S, x, y), across = false;
    if (!who && F.tileAt(map, x, y) === 'counter') {
      const d = DIRS[S.player.dir];
      who = F.personAt(S, x + d[0], y + d[1]); across = !!who;
      if (!who) return [{ t: 'say', name: '台', lines: [['語り', '', '店の台だ。正面に回って、奥の人に声をかけよう。']] }];
    }
    if (who) {
      const def = F.personDef(S, who.id) || {};
      who.dir = BACK[S.player.dir];
      if (def.role === 'shop') {
        const c = TG.shop.canTrade(S, def.shop);
        return [{ t: 'shop', id: who.id, name: def.name, shop: def.shop, ok: c.ok, why: c.why }];
      }
      if (def.role === 'inn') return [{ t: 'inn', id: who.id, name: def.name, front: across && S.player.dir === 'up' }];
      if (def.battle && def.battle.if(S)) return [Object.assign({ t: 'battle' }, def.battle.ev)];
      return [{ t: 'talk', id: who.id, name: def.name || who.id, on: def.talk || 'talk:' + who.id }];
    }
    const spot = F.spot(map, x, y);
    if (spot && spot.ripple != null) return TG.ripples.interact(S,spot.ripple);
    if (spot && spot.lantern && TG.lanterns.started(S)) return TG.lanterns.interact(S,spot);
    if (spot && spot.battle && spot.battle.if(S)) return [Object.assign({ t: 'battle' }, spot.battle.ev)];
    if (spot) return spot.scene ? [{ t: 'talk', name: spot.name, on: spot.scene }] : [{ t: 'say', name: spot.name, lines: spot.text.map(s => ['語り', '', s]) }];
    const k = F.tileAt(map, x, y);
    if (k === 'door') return [{ t: 'say', name: '長屋', lines: [['語り', '', '格子窓の向こうは暗い。戸締まりがしてあって、留守のようだ。']] }];
    if (k === 'canal' && S.tide !== LOW && !map.indoor) return [{ t: 'say', name: '運河', lines: [['語り', '', S.tide === HIGH ? '水がなみなみと満ちている。舟がほしい。' : '運河。底は見えない。']] }];
    return [];
  };

  // 新しい状態（保存するのはこれだけ。JSONにできる物だけ）
  TG.newState = function (opt) {
    opt = opt || {};
    const mapId = opt.map || 'ashihara', map = TG.MAPS[mapId];
    const st = opt.at || map.start;
    const S = {
      version: 2, map: mapId, area: map.area, tide: MID, rng: (opt.seed >>> 0) || 20261222,
      flags: { tuner: opt.tuner !== undefined ? !!opt.tuner : true, story: {} }, answers: {},
      gold: TG.START ? TG.START.gold : 0, items: Object.assign({}, TG.START ? TG.START.items : {}), buyback: [],
      members: ['toono'], party: TG.fullParty ? TG.fullParty() : {},
      boat: { map: 'ashihara', x: 0, y: 16 },
      player: { x: st.x, y: st.y, dir: st.dir, lv: st.lv },
      people: [],
    };
    F.placePeople(S);
    return S;
  };
  // はじめから：家の中、響針盤はまだ無い
  TG.newGame = function (seed) { return TG.newState({ seed, map: 'house', tuner: false }); };
})();
