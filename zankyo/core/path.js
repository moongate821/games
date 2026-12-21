// 道探し（A*、8方向、斜めは角を切らない）。
(function () {
  const EG = window.EG = window.EG || {};
  // 返り値：最初の1歩 {dx,dy} か null。opts.avoid(x,y) で追加の重さ、opts.maxNodes で上限
  EG.pathStep = function (fl, sx, sy, tx, ty, opts) {
    opts = opts || {};
    const F = EG.F, W = fl.w, H = fl.h;
    const maxNodes = opts.maxNodes || 1500;
    const start = sy * W + sx, goal = ty * W + tx;
    if (start === goal) return null;
    const g = new Map(); const from = new Map();
    g.set(start, 0);
    const open = [{ i: start, f: 0 }];
    let n = 0;
    const h = (x, y) => Math.max(Math.abs(x - tx), Math.abs(y - ty));
    while (open.length && n < maxNodes) {
      // 小さい配列なので線形で最小を取る（十分速い）
      let bi = 0; for (let k = 1; k < open.length; k++) if (open[k].f < open[bi].f) bi = k;
      const cur = open.splice(bi, 1)[0];
      n++;
      if (cur.i === goal) break;
      const cx = cur.i % W, cy = (cur.i / W) | 0;
      for (const [dx, dy] of EG.DIRS) {
        if(opts.straight && dx && dy)continue;
        const nx = cx + dx, ny = cy + dy;
        if (!F.inb(fl, nx, ny)) continue;
        const ni = ny * W + nx;
        // 目的地が宝箱・灯火台など「ぶつかって使う物」なら、その手前まで来られれば良い（toBlocked）
        if (!F.canStep(fl, cx, cy, dx, dy) && !(ni === goal && opts.toBlocked && F.walkable(fl, nx, ny))) continue;
        if (ni !== goal && opts.blockUnits !== false) {
          const u = F.unitAt(fl, nx, ny);
          if (u && u.id !== opts.self) {
            // 仲間は少し重い（回りこむ）が通れる扱い：詰まり防止
            if (F.cheb({ x: nx, y: ny }, { x: sx, y: sy }) <= 1) continue;
          }
        }
        let cost = (dx && dy) ? 1.01 : 1;
        if (opts.avoid) cost += opts.avoid(nx, ny);
        const ng = g.get(cur.i) + cost;
        if (!g.has(ni) || ng < g.get(ni)) {
          g.set(ni, ng); from.set(ni, cur.i);
          open.push({ i: ni, f: ng + h(nx, ny) });
        }
      }
    }
    if (!from.has(goal)) return null;
    if(opts.preview){
      const path=[];
      for(let i=goal;i!==start;i=from.get(i))path.push(i-from.get(i));
      return path.reverse();
    }
    let c = goal, prev = from.get(c);
    while (prev !== start) { c = prev; prev = from.get(c); }
    return { dx: (c % W) - sx, dy: ((c / W) | 0) - sy };
  };

  // 入力1回を1辺として数える。氷に乗った時は、滑り切った位置から次の入力へ。
  EG.walkGuide = function(fl,p,chest){
    const w=fl.w,F=EG.F, start=p.y*w+p.x, queue=[start], prev=new Map([[start,null]]);
    const goals=new Set((chest?fl.chests.filter(c=>!c.opened&&fl.seen[c.y*w+c.x]):[fl.stairs]).map(c=>c.y*w+c.x));
    if(!goals.size)return null;
    for(let i=0;i<queue.length;i++){
      const k=queue[i],x=k%w,y=Math.floor(k/w);
      if(goals.has(k)){
        const out=[];
        for(let e=prev.get(k);e;e=prev.get(e.from))out.push(e);
        return out.reverse();
      }
      for(const [dx,dy,name] of [[0,-1,'上'],[1,0,'右'],[0,1,'下'],[-1,0,'左']]){
        let a=x+dx,b=y+dy,j=b*w+a;
        if(!F.canStep(fl,x,y,dx,dy)&&!(chest&&F.inb(fl,a,b)&&goals.has(j)))continue;
        const slide=F.terrain(fl,a,b)==='ice'&&F.canStep(fl,a,b,dx,dy)&&!F.unitAt(fl,a+dx,b+dy)&&!F.blocksMove(fl,a,b);
        if(slide)j+=dy*w+dx;
        if(prev.has(j)||chest&&j===fl.stairs.y*w+fl.stairs.x)continue;
        prev.set(j,{from:k,name,slide});queue.push(j);
      }
    }
    return null;
  };

  // 歩いて届くか（生成の確かめ用。置物は通れない、ユニットは無視）
  EG.reachable = function (fl, sx, sy) {
    const F = EG.F, W = fl.w;
    const seen = new Uint8Array(fl.w * fl.h);
    const q = [[sx, sy]]; seen[sy * W + sx] = 1;
    while (q.length) {
      const [x, y] = q.pop();
      for (const [dx, dy] of EG.DIRS) {
        const nx = x + dx, ny = y + dy;
        if (!F.inb(fl, nx, ny) || seen[ny * W + nx]) continue;
        if (!F.canStep(fl, x, y, dx, dy)) continue;
        seen[ny * W + nx] = 1; q.push([nx, ny]);
      }
    }
    return seen;
  };
})();
