// 画像シートの読みこみと切り出し（Codex の第1・2便、`assets\img\manifest.js` の目録どおり）。作成中
// EG.SPR.draw(ctx, シート, マスの名前, x, y, {flip, alert, alpha, w, h}) で描く。まだ届いていない（読めない）シートは false を返すので、呼ぶ側は仮の絵で描く。
(function () {
  const EG = window.EG = window.EG || {};
  const SPR = EG.SPR = { sheets: {}, index: {}, ready: {}, alertImg: {} };
  const EYE = [255, 210, 74], RED = [255, 59, 42];

  function load(key, sh) {
    const im = new Image();
    im.onload = () => {
      SPR.sheets[key] = im; SPR.ready[key] = true;
      // 魔物の目（#ffd24a ちょうど）を赤くした版を先に作る（警戒時に使う）
      if (/^enemies|^bosses/.test(key)) {
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
        const g = c.getContext('2d'); g.drawImage(im, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
        for (let i = 0; i < a.length; i += 4) if (a[i + 3] && a[i] === EYE[0] && a[i + 1] === EYE[1] && a[i + 2] === EYE[2]) { a[i] = RED[0]; a[i + 1] = RED[1]; a[i + 2] = RED[2]; }
        g.putImageData(d, 0, 0); SPR.alertImg[key] = c;
      }
    };
    im.onerror = () => { SPR.ready[key] = false; };
    im.src = 'assets/img/' + sh.file + '?v=1';
    const idx = SPR.index[key] = {};
    sh.cells.forEach((n, i) => { if (n !== '-') idx[n] = { sx: (i % sh.cols) * sh.cw, sy: Math.floor(i / sh.cols) * sh.ch, w: sh.cw, h: sh.ch }; });
  }
  SPR.init = function () {
    if (!EG.SHEETS || window.EG_NO_SPRITES) return;
    for (const k in EG.SHEETS) load(k, EG.SHEETS[k]);
  };
  SPR.has = (key, name) => !!(SPR.ready[key] && SPR.index[key] && SPR.index[key][name]);
  SPR.draw = function (ctx, key, name, x, y, o) {
    if (!SPR.ready[key]) return false;
    const c = SPR.index[key] && SPR.index[key][name]; if (!c) return false;
    o = o || {};
    const im = o.alert && SPR.alertImg[key] ? SPR.alertImg[key] : SPR.sheets[key];
    const w = o.w || c.w, h = o.h || c.h;
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    if (o.flip) { ctx.save(); ctx.translate(Math.round(x) + w, Math.round(y)); ctx.scale(-1, 1); ctx.drawImage(im, c.sx, c.sy, c.w, c.h, 0, 0, w, h); ctx.restore(); }
    else ctx.drawImage(im, c.sx, c.sy, c.w, c.h, Math.round(x), Math.round(y), w, h);
    if (o.alpha != null) ctx.globalAlpha = 1;
    return true;
  };
  // 一部だけ切り出して描く（札の絵を手札の小窓に）
  SPR.drawPart = function (ctx, key, name, px, py, pw, ph, x, y, w, h) {
    if (!SPR.ready[key]) return false;
    const c = SPR.index[key] && SPR.index[key][name]; if (!c) return false;
    ctx.drawImage(SPR.sheets[key], c.sx + px, c.sy + py, pw, ph, Math.round(x), Math.round(y), w, h);
    return true;
  };
  // 札の id → シートとマスの名前
  SPR.cardCell = function (id) {
    const c = EG.CARDS[id]; if (!c) return null;
    const n = id + '_' + c.name;
    if (SPR.index.cards && SPR.index.cards[n]) return ['cards', n];
    if (SPR.index.cards2 && SPR.index.cards2[n]) return ['cards2', n];
    return null;
  };
  // 向き（EG.DIRS の番号）→ 4方向の名前
  SPR.dir4 = function (f) { const [dx, dy] = EG.DIRS[f] || [0, 1]; if (dx < 0) return '左'; if (dx > 0) return '右'; return dy < 0 ? '上' : '下'; };
  SPR.init();
})();
