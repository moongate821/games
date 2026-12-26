// 種付き乱数（mulberry32）。状態は S.rng（32bit整数）に持つので、セーブ・再現ができる。
// 写した元：3.ゲーム\新作ダンジョン_四重迷宮\実装\core\rng.js（2026-12-22、名前空間だけ TG に変えた）
(function () {
  const TG = window.TG = window.TG || {};
  const R = TG.rng = {
    next(S) {
      let t = (S.rng = (S.rng + 0x6D2B79F5) >>> 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(S, a, b) { return a + Math.floor(R.next(S) * (b - a + 1)); },
    pick(S, arr) { return arr[Math.floor(R.next(S) * arr.length)]; },
    chance(S, p) { return R.next(S) < p; },
    shuffle(S, arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(R.next(S) * (i + 1));
        const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
      return arr;
    },
    weighted(S, pairs) { // [[値, 重み], ...]
      let sum = 0; for (const p of pairs) sum += p[1];
      let r = R.next(S) * sum;
      for (const p of pairs) { r -= p[1]; if (r < 0) return p[0]; }
      return pairs[pairs.length - 1][0];
    },
  };
})();
