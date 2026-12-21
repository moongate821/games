// ③3D一人称（視察）のルール部分（最小版・作成中。設計\06、設計\11 の段4）
// ①の層の「視察の扉」から入り、扉のまわり16×16を一人称で歩く。仕掛けは2つだけ：
//   共鳴の残像：①では壁なのに、斜めから覗くと奥の通路が透ける壁。覗いたまま触れると開き、①の地図にも道ができる。
//   赤い光：隠れた罠を照らす。照らした罠は①でも見えたままになる。
// 画面は modes\m3_3d.js（Three.js）。ここは乱数を使わない（同じ層なら同じ結果。保存と再現のため）。
(function () {
  const EG = window.EG = window.EG || {};
  const F = () => EG.F;
  const SIZE = 16;
  EG.INSPECT = { size: SIZE, fuel: 60, stepCost: 1, redSee: 4, peekMax: 2 };

  const isFloor = (fl, x, y) => x > 0 && y > 0 && x < fl.w - 1 && y < fl.h - 1 && F().walkable(fl, x, y);

  // 2点の歩く距離（届かなければ Infinity）。skip のマスは壁として扱う
  function walkDist(fl, ax, ay, bx, by, limit) {
    const W = fl.w, seen = new Uint8Array(fl.w * fl.h), q = [ax, ay, 0];
    seen[ay * W + ax] = 1;
    for (let qi = 0; qi < q.length; qi += 3) {
      const x = q[qi], y = q[qi + 1], d = q[qi + 2];
      if (x === bx && y === by) return d;
      if (d >= limit) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, ni = ny * W + nx;
        if (seen[ni] || !F().walkable(fl, nx, ny)) continue;
        seen[ni] = 1; q.push(nx, ny, d + 1);
      }
    }
    return Infinity;
  }
  EG.inspectWalkDist = walkDist;

  // 層ごとに1回だけ決める：残像の壁と、視察の扉と、歩ける範囲
  EG.planInspect = function (fl) {
    if (!fl || !fl.rooms || fl.rooms.length < 3) return null;
    const W = fl.w;
    // 残像の壁：まっすぐ1〜3マスの壁で、両端の先が床。回り道が8歩以上あるもの（開くと近道になる）
    let best = null;
    const inner = (x, y) => x > 0 && y > 0 && x < W - 1 && y < fl.h - 1;
    for (let y = 1; y < fl.h - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (!isFloor(fl, x, y)) continue;
      for (const [dx, dy, ax] of [[1, 0, 'x'], [0, 1, 'y']]) {
        const cells = []; let cx = x + dx, cy = y + dy;
        while (cells.length < 3 && inner(cx, cy) && fl.tiles[cy * W + cx] === EG.T.WALL) { cells.push([cx, cy]); cx += dx; cy += dy; }
        if (!cells.length || !isFloor(fl, cx, cy)) continue;
        // 壁のマスの横が床なら、ただの角（残像らしくない）
        if (cells.some(([wx, wy]) => isFloor(fl, wx + dy, wy + dx) || isFloor(fl, wx - dy, wy - dx))) continue;
        if (fl.room[y * W + x] < 0 && fl.room[cy * W + cx] < 0) continue; // 少なくとも片側は部屋
        const d = walkDist(fl, x, y, cx, cy, 80);
        if (d < 8) continue;
        const score = Math.min(d, 80) - cells.length * 4;
        if (best && score <= best.score) continue;
        const tmp = { wall: { x: cells[0][0], y: cells[0][1], cells, sides: [[x, y], [cx, cy]] }, opened: false };
        if (!EG.inspectPeekSpots(tmp).some(p => isFloor(fl, p.x, p.y) && EG.inspectPeek(tmp, p.x, p.y, p.dir, fl))) continue; // 覗ける場所が無い壁は選ばない
        if (!best || score > best.score) best = { x: cells[0][0], y: cells[0][1], cells, axis: ax, sides: [[x, y], [cx, cy]], score, detour: d };
      }
    }
    if (!best) return null;
    const onWall = (x, y) => best.cells.some(c => c[0] === x && c[1] === y);
    // 視察の扉：部屋の壁で、床が1辺だけ。残像の壁から3〜7マス、扉の前から残像の壁の片側へ16×16の中で歩いて届く
    let door = null, dbest = 1e9;
    for (let y = 1; y < fl.h - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (fl.tiles[y * W + x] !== EG.T.WALL || onWall(x, y)) continue;
      const fn = [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(([dx, dy]) => isFloor(fl, x + dx, y + dy));
      if (fn.length !== 1) continue;
      const [fx, fy] = fn[0], ox = x - fx, oy = y - fy;
      if (ox < 0 || oy < 0 || ox >= W || oy >= fl.h || fl.tiles[oy * W + ox] !== EG.T.WALL) continue; // 裏も壁（扉らしく）
      if (fl.room[(y + fy) * W + x + fx] < 0) continue;
      if (fl.stairs && Math.abs(fl.stairs.x - x) + Math.abs(fl.stairs.y - y) < 3) continue;
      const md = Math.min(...best.cells.map(c => Math.abs(x - c[0]) + Math.abs(y - c[1])));
      if (md < 3 || md > 7) continue;
      const v = Math.abs(md - 5) * 10 + (y * W + x) / 1e5;
      if (v >= dbest) continue;
      const d = Math.min(walkDist(fl, x + fx, y + fy, best.sides[0][0], best.sides[0][1], 14), walkDist(fl, x + fx, y + fy, best.sides[1][0], best.sides[1][1], 14));
      if (d > 12) continue;
      dbest = v; door = { x, y, fx, fy };
    }
    if (!door) return null;
    const last = best.cells[best.cells.length - 1], mx = Math.round((door.x + (best.x + last[0]) / 2) / 2), my = Math.round((door.y + (best.y + last[1]) / 2) / 2);
    const x0 = Math.max(0, Math.min(W - SIZE, mx - SIZE / 2)), y0 = Math.max(0, Math.min(fl.h - SIZE, my - SIZE / 2));
    const res0 = { x0, y0, w: Math.min(SIZE, W), h: Math.min(SIZE, fl.h) };
    const okSpot = EG.inspectPeekSpots({ wall: best }).some(p => isFloor(fl, p.x, p.y) && EG.inspectIn(res0, p.x, p.y) && EG.inspectPeek({ wall: best }, p.x, p.y, p.dir, fl));
    if (!okSpot) return null;
    return { door, wall: { x: best.x, y: best.y, cells: best.cells, sides: best.sides, axis: best.axis, detour: best.detour }, x0, y0, w: Math.min(SIZE, W), h: Math.min(SIZE, fl.h), opened: false, visits: 0 };
  };

  // 範囲の中か
  EG.inspectIn = (ins, x, y) => x >= ins.x0 && y >= ins.y0 && x < ins.x0 + ins.w && y < ins.y0 + ins.h;

  // 斜めから覗いているか：壁の端の面から1〜2マス下がり、横へ1〜2マスずれた所に立って、壁の方を向く。
  // 正面（横ずれ0）からはただの壁。間に壁があると見えない（fl を渡したときだけ確かめる）
  EG.inspectPeekSpots = function (ins) {
    const w = ins.wall, cells = w.cells || [[w.x, w.y]], out = [];
    const ends = [[cells[0], w.sides ? w.sides[0] : null], [cells[cells.length - 1], w.sides ? w.sides[1] : null]];
    for (const [e, s] of ends) {
      if (!s) continue;
      const ax = s[0] - e[0], ay = s[1] - e[1], px = ay, py = ax; // ax,ay＝壁から床へ。px,py＝横
      const face = [[0, -1], [1, 0], [0, 1], [-1, 0]].findIndex(([a, b]) => a === -ax && b === -ay);
      for (let k = 1; k <= 2; k++) for (const m of [-2, -1, 1, 2]) out.push({ x: s[0] + ax * k + px * m, y: s[1] + ay * k + py * m, dir: face, fx: e[0] + ax * 0.5, fy: e[1] + ay * 0.5, ex: e[0], ey: e[1] });
    }
    return out;
  };
  EG.inspectPeek = function (ins, x, y, dir, fl) {
    if (!ins || !ins.wall || ins.opened) return false;
    return EG.inspectPeekSpots(ins).some(p => {
      if (p.x !== x || p.y !== y || p.dir !== dir) return false;
      if (!fl) return true;
      // 目から壁の面の真ん中までの線の上に、ほかの壁が無い
      const sx = x + 0.5, sy = y + 0.5, tx = p.fx + 0.5, ty = p.fy + 0.5;
      for (let i = 1; i < 12; i++) {
        const cx = Math.floor(sx + (tx - sx) * i / 12), cy = Math.floor(sy + (ty - sy) * i / 12);
        if (cx === p.ex && cy === p.ey) break;
        if (!F().walkable(fl, cx, cy)) return false;
      }
      return true;
    });
  };
  // 残像の壁を開く（①の地図にも反映）
  EG.inspectOpen = function (S, fl, ins, ev) {
    if (!ins || ins.opened) return false;
    for (const [x, y] of ins.wall.cells || [[ins.wall.x, ins.wall.y]]) { fl.tiles[y * fl.w + x] = EG.T.FLOOR; if (fl.seen) fl.seen[y * fl.w + x] = 1; }
    ins.opened = true;
    if (ev) ev.push({ t: 'inspectOpen', at: [ins.wall.x, ins.wall.y] });
    return true;
  };
  // 赤い光：まわりの隠れた罠を見つける（①の罠にも found が付く）
  EG.inspectReveal = function (fl, ins, x, y, ev) {
    const out = [];
    for (const t of fl.traps || []) {
      if (t.found || t.gone || t.def) continue;
      if (ins && !EG.inspectIn(ins, t.x, t.y)) continue;
      if (Math.max(Math.abs(t.x - x), Math.abs(t.y - y)) > EG.INSPECT.redSee) continue;
      t.found = true; t.viaInspect = true; out.push(t); /* ①で点滅させる印 */
      if (ev) ev.push({ t: 'inspectTrap', at: [t.x, t.y], id: t.id });
    }
    return out;
  };
  // 一歩進めるか（範囲の中・床・自分以外の体がいない）
  // 4方向で歩く。距離と、まだ踏んでいない罠を含む最小消費は別々に求める。
  EG.breachCost = function(st,withTraps){
    const f=st.fl,w=f.w,start=st.y*w+st.x,goal=st.goal.y*w+st.goal.x;
    const cost=new Map([[start,0]]),todo=[start];
    const traps=new Set(f.traps.filter(t=>!t.gone&&!t.stepped).map(t=>t.y*w+t.x));
    for(let i=0;i<todo.length;i++){
      const k=todo[i];
      if(k===goal)continue;
      for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){
        const x=k%w+dx,y=Math.floor(k/w)+dy,j=y*w+x;
        if(!EG.inspectCanStep(f,st.ins,x,y))continue;
        const n=cost.get(k)+1+(withTraps&&j!==goal&&traps.has(j)?6:0);
        if(n<(cost.get(j)??Infinity)){cost.set(j,n);todo.push(j);}
      }
    }
    return cost.get(goal)??Infinity;
  };
  EG.inspectCanStep = function (fl, ins, x, y) {
    if (ins && !EG.inspectIn(ins, x, y)) return false;
    if (!F().walkable(fl, x, y)) return false;
    const u = F().unitAt(fl, x, y);
    return !u || u.id === 'p';
  };
})();
