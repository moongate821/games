// 起動・画面の大きさ・毎フレームの流れ・テストの入口（設計\11の3章）。
(function () {
  const EG = window.EG = window.EG || {};
  const { LW, LH } = EG.VIEW;
  const cv = document.getElementById('game');
  const ctx = cv.getContext('2d');
  let k = 1;

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const padH = EG.phonePad && EG.phonePad.update() ? EG.phonePad.H + 16 : 0; // スマホ縦：下に大きな操作部
    const style=getComputedStyle(document.body);
    const aw=innerWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
    const ah=innerHeight-padH-38-parseFloat(style.paddingBottom);
    const extra=padH?Math.max(0,Math.min(126,ah-aw*LH/LW-16)):0;
    document.body.style.setProperty('--extra',extra+'px');
    const fit=Math.max(.1,Math.min(aw/LW,ah/LH));
    // 整数倍（ドットがにじまない）。小さい画面では小数も許す
    const ideal=fit*dpr;
    k=(!padH && ideal>=1 && Math.floor(ideal)/ideal>.9)?Math.floor(ideal):ideal; // 縦持ちは幅いっぱいに（小数の倍率）
    cv.width = Math.round(LW * k); cv.height = Math.round(LH * k);
    cv.style.width = (cv.width / dpr) + 'px'; cv.style.height = (cv.height / dpr) + 'px';
    ctx.imageSmoothingEnabled = false;
    document.querySelector('#rail').style.width=cv.style.width;
    const stage=document.querySelector('#stage');
    stage.style.width=cv.style.width;stage.style.height=cv.style.height;
    document.body.style.paddingTop = padH ? Math.max(8, Math.round((ah - cv.height / dpr - extra) / 2)) + 'px' : ''; // 残りの高さの真ん中へ
  }
  window.addEventListener('resize', resize); resize();

  EG.input.toLogical = (cx, cy) => {
    const r = cv.getBoundingClientRect();
    return { x: (cx - r.left) / r.width * LW, y: (cy - r.top) / r.height * LH };
  };
  EG.input.attachCanvas(cv);
  EG.input.onCommand = (cmd) => { try { if(cmd.c==='book'||EG.book.active()) EG.book.command(cmd);
    else EG.M1.onCommand(cmd); } catch (e) { showError(e); } };

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(100, now - last); last = now;
    try {
      if(EG.book.active()){requestAnimationFrame(frame);return;}
      EG.M1.update(dt);
      EG.book.tick();
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.imageSmoothingEnabled = false;
      EG.M1.draw(ctx, now);
      EG.skin.sync(now);
    } catch (e) { showError(e); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  function showError(e) {
    console.error(e);
    const el = document.getElementById('err');
    el.textContent = 'エラー: ' + (e && e.message) + '\n' + (e && e.stack || '').split('\n').slice(0, 3).join('\n');
    el.style.display = 'block';
  }
  window.addEventListener('error', (e) => showError(e.error || e));

  // ---------- テストの入口 ----------
  // #m1&seed=12&ch=2   #reaction=oil,fire   #reveal   #diff=hard
  const q = {};
  location.hash.replace(/^#/, '').split('&').forEach(kv => { if (!kv) return; const [a, b] = kv.split('='); q[a] = b == null ? true : decodeURIComponent(b); });
  EG.hashQuery = q;
  if (q.m3) { // #m3&seed=3&ch=1：③視察をすぐ試す（扉の前に立たせて入る）
    EG.startRun(+(q.seed || 7), +(q.ch || 1), { difficulty: q.diff }); const S = EG.M1.S; S.inv.echo = +(q.echo || 80);
    const ins = EG.M3.plan(S);
    if (ins) { const p = EG.player(S); p.x = ins.door.x + ins.door.fx; p.y = ins.door.y + ins.door.fy; EG.M1.cam.x = p.x; EG.M1.cam.y = p.y; EG.computeVisible(S); EG.M3.tryEnter(EG.M1, -ins.door.fx, -ins.door.fy); }
  } else if (q.m4) { // #m4&seed=3&ch=2：④封護をすぐ試す
    EG.startRun(+(q.seed || 7), +(q.ch || 2), { difficulty: q.diff }); EG.M1.S.inv.echo = +(q.echo || 120); EG.M4.open(EG.M1);
  } else if (q.m1 || q.reaction || q.seed) {
    if (q.reaction || q.notalk) EG.M1.noTalk = true; // 反応の小部屋（と &notalk）では会話の箱を出さない
    EG.startRun(+(q.seed || 7), +(q.ch || 1), { difficulty: q.diff });
    if (q.reveal) EG.M1.reveal = true;
    if (q.reaction) setupReactionRoom(q.reaction.split(','));
  }

  // 反応だけを試す小部屋：プレイヤーの右2マス先に地形の池、その上に敵
  function setupReactionRoom(spec) {
    const S = EG.M1.S, fl = S.floor, p = EG.player(S);
    const terrain = spec[0] || 'oil', el = spec[1] || 'fire';
    // 周りを広い床にする（13×9）
    fl.units = [p];
    for (let y = p.y - 4; y <= p.y + 4; y++) for (let x = p.x - 2; x <= p.x + 10; x++) {
      if (!EG.F.inb(fl, x, y) || x <= 0 || y <= 0 || x >= fl.w - 1 || y >= fl.h - 1) continue;
      fl.tiles[y * fl.w + x] = EG.T.FLOOR; fl.terrain[y * fl.w + x] = null; fl.room[y * fl.w + x] = 0;
    }
    fl.rooms[0] = { x: p.x - 2, y: p.y - 4, w: 13, h: 9, role: 'start' };
    fl.traps = []; fl.chests = []; fl.lights = []; fl.items = [];
    for (let y = p.y - 1; y <= p.y + 1; y++) for (let x = p.x + 3; x <= p.x + 6; x++) EG.F.setTerrain(fl, x, y, terrain);
    const e1 = EG.makeEnemy(S, 'm01', p.x + 4, p.y, 'e900'); e1.alert = false; e1.ai = 'guard';
    const e2 = EG.makeEnemy(S, 'm02', p.x + 5, p.y + 1, 'e901'); e2.alert = false; e2.ai = 'guard';
    fl.units.push(e1, e2);
    const cardFor = { fire: 'c06', thunder: 'c13', ice: 'c11' }[el] || 'c06';
    p.hand = [cardFor, 'c07', 'c09']; p.facing = 2;
    EG.computeVisible(S);
    EG.M1.log = [];
  }
  // 敵の guard（部屋から出ない）：最小版では「その場で殴るだけ」として扱う
})();
