// 視界（設計\04の3章）。部屋の中は部屋全体、通路は周囲1マス。
(function () {
  const EG = window.EG = window.EG || {};
  EG.computeVisible = function (S) {
    const fl = S.floor, p = EG.player(S);
    if (!fl || !p) return;
    const W = fl.w, H = fl.h;
    if (!fl.vis || fl.vis.length !== W * H) fl.vis = new Uint8Array(W * H);
    fl.vis.fill(0);
    const mark = (x, y) => {
      if (x < 0 || y < 0 || x >= W || y >= H) return;
      fl.vis[y * W + x] = 1; fl.seen[y * W + x] = 1;
    };
    const fog = fl.terrain[p.y * W + p.x] === 'fog';
    const rid = fl.room[p.y * W + p.x];
    if (rid >= 0 && !fog) {
      const r = fl.rooms[rid];
      for (let y = r.y - 1; y <= r.y + r.h; y++) for (let x = r.x - 1; x <= r.x + r.w; x++) mark(x, y);
    }
    const rad = 1;
    for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) mark(p.x + dx, p.y + dy);
    // 部屋の入口（通路から1マス先が部屋なら、その部屋も見える＝入る前に中が分かる）
  };
  EG.isVisible = function (S, x, y) {
    const fl = S.floor; if (!fl || !fl.vis) return false;
    if (x < 0 || y < 0 || x >= fl.w || y >= fl.h) return false;
    return fl.vis[y * fl.w + x] === 1;
  };
})();
