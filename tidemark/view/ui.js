// 画面の部品：会話の箱（顔・名札・文字送り・選択肢）と、選ぶ一覧（メニュー・店・宿・保存枠）。重ねて使う（上の物だけが操作を受ける）。
// 会話の箱の型の元：3.ゲーム\新作ダンジョン_四重迷宮\実装\modes\talk.js（文字送り・開いた直後の押しっぱなしで飛ばさない・選択肢）。2026-12-22
(function () {
  const TG = window.TG = window.TG || {};
  const UI = TG.ui = { stack: [] };
  const VW = 640, VH = 360, CPS = 40; // 1秒に出す文字数
  let g = null;
  UI.top = () => UI.stack[UI.stack.length - 1] || null;
  UI.open = () => UI.stack.length > 0;
  UI.push = (w) => { w.t0 = performance.now(); UI.stack.push(w); return w; };
  UI.pop = (w) => { const i = w ? UI.stack.indexOf(w) : UI.stack.length - 1; if (i >= 0) UI.stack.splice(i, 1); };
  UI.clear = () => { UI.stack.length = 0; };

  // ---------- 会話 ----------
  // lines：[[話す人, 表情, 言葉], ...]。scene があれば選択肢を出す
  UI.say = function (lines, onDone) { return UI.push({ type: 'talk', lines: lines.slice(), i: 0, onDone }); };
  // 場面を出す。出せたら true（出す場面が無ければ false）
  UI.scene = function (S, on, onDone) {
    const r = TG.story.pick(S, on); if (!r) return false;
    if (r.again) { UI.say(r.scene.again, onDone); return true; }
    UI.playScene(S, r.scene, onDone);
    return true;
  };
  UI.playScene = function (S, sc, onDone) {
    TG.story.begin(S, sc);
    if (sc.choice && UI.onPending) UI.onPending(S); // 選ぶ前に閉じても、再開した時にもう一度出せるように記録する
    UI.push({ type: 'talk', lines: sc.lines.slice(), i: 0, scene: sc, S, onDone });
  };
  function talkCommand(w, c) {
    if (w.inChoice) {
      const ch = w.scene.choice;
      if (c.c === 'dir' && c.dy) { w.sel = (w.sel + c.dy + ch.length) % ch.length; return; }
      if (c.c === 'tap') { const i = Math.floor((c.y - w.cy) / 24); if (i >= 0 && i < ch.length) w.sel = i; else return; }
      if (c.c !== 'ok' && c.c !== 'tap') return; // 選択肢のある場面は、取消で閉じない
      const more = TG.story.choose(w.S, w.scene, w.sel);
      if (UI.onChoice) UI.onChoice(w.S, w.scene, w.sel); // 答えを決めたら自動保存（main.js）
      w.chose = true; w.inChoice = false; w.lines = more; w.i = 0; w.t0 = performance.now();
      if (!w.lines.length) finish(w);
      return;
    }
    if (performance.now() - w.t0 < 200) return; // 開いた直後の押しっぱなしで飛ばさない
    if (c.c !== 'ok' && c.c !== 'tap' && c.c !== 'cancel') return;
    const full = w.lines[w.i] ? TG.story.text(w.S, w.lines[w.i][2]) : '';
    if (shown(w) < full.length) { w.t0 = -1e9; return; } // まだ出きっていなければ、まず全部出す
    w.i++; w.t0 = performance.now();
    if (w.i >= w.lines.length) {
      if (w.scene && w.scene.choice && !w.chose) { w.inChoice = true; w.sel = 0; }
      else finish(w);
    }
  }
  function finish(w) { UI.pop(w); if (w.onDone) w.onDone(); }
  const shown = (w) => Math.floor((performance.now() - w.t0) / 1000 * CPS);

  // ---------- 選ぶ一覧 ----------
  // opt：{ title, rows:[{label, right, desc, off}], onPick(i, w), onCancel(w), info(), x, y, w, keep }
  UI.list = function (opt) { return UI.push(Object.assign({ type: 'list', sel: 0, top: 0 }, opt)); };
  const ROWS = 8;
  function listCommand(w, c) {
    const n = w.rows.length;
    if (c.c === 'dir' && c.dy && n) { w.sel = (w.sel + c.dy + n) % n; if (w.sel < w.top) w.top = w.sel; if (w.sel >= w.top + ROWS) w.top = w.sel - ROWS + 1; return; }
    if (c.c === 'cancel') { if (w.onCancel) w.onCancel(w); else UI.pop(w); return; }
    if (c.c === 'tap') {
      const i = w.top + Math.floor((c.y - (w.y + 30)) / 22);
      if (c.x < w.x || c.x > w.x + w.w || i < w.top || i >= Math.min(n, w.top + ROWS)) return;
      w.sel = i;
    } else if (c.c !== 'ok') return;
    const r = w.rows[w.sel]; if (!r || r.off) return;
    w.onPick(w.sel, w);
  }
  const sfx = (n) => TG.sfx && TG.sfx.play(n);
  UI.command = function (c) {
    const w = UI.top(); if (!w) return false;
    // 音：会話を送る「ポッ」、選ぶ「ピッ」、決める・戻る
    if (w.type === 'talk') { if (w.inChoice && c.c === 'dir' && c.dy) sfx('cursor'); else if (c.c === 'ok' || c.c === 'tap') sfx(w.inChoice ? 'ok' : 'blip'); }
    else if (c.c === 'dir' && c.dy) sfx('cursor'); else if (c.c === 'ok' || c.c === 'tap') sfx('ok'); else if (c.c === 'cancel') sfx('cancel');
    if (w.type === 'talk') talkCommand(w, c); else listCommand(w, c);
    return true;
  };

  // ---------- 描く ----------
  function box(x, y, w, h) {
    g.fillStyle = 'rgba(14,30,40,0.92)'; g.fillRect(x, y, w, h);
    g.strokeStyle = '#e8d9a8'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }
  function text(s, x, y, size, color, align, bold) {
    g.font = `${bold === false ? '' : 'bold '}${size || 13}px "BIZ UDPGothic","Yu Gothic UI","Meiryo",sans-serif`;
    g.textAlign = align || 'left'; g.textBaseline = 'top';
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillText(s, x + 1, y + 1);
    g.fillStyle = color || '#fffaf0'; g.fillText(s, x, y);
  }
  UI.text = (gg, ...a) => { g = gg; text(...a); };
  UI.box = (gg, ...a) => { g = gg; box(...a); };
  function wrap(s, x, y, w, lh, size, color) {
    g.font = `bold ${size}px "BIZ UDPGothic","Yu Gothic UI","Meiryo",sans-serif`;
    let line = '', n = 0;
    for (const ch of s) {
      if (ch === '\n' || g.measureText(line + ch).width > w) { text(line, x, y + n * lh, size, color); line = ch === '\n' ? '' : ch; n++; }
      else line += ch;
    }
    text(line, x, y + n * lh, size, color);
  }
  function drawFace(who, ex, x, y, size) {
    const face=TG.rippleArt.faces[who];
    if(face){g.drawImage(face,x,y,size,size);return true}
    if(who==='コヨリ'){g.drawImage(TG.lanternArt.faces[ex==='笑う'?1:0],x,y,size,size);return true}
    const sheetName = TG.FACE_OF[who]; if (!sheetName || !window.TM) return false;
    const sh = TM.SHEETS[sheetName], im = TG.draw.img[sheetName]; if (!sh || !im) return false;
    let i = sh.cells.indexOf(ex || 'ふつう'); if (i < 0) i = 0;
    g.drawImage(im, (i % sh.cols) * sh.cw, Math.floor(i / sh.cols) * sh.ch, sh.cw, sh.ch, x, y, size, size);
    return true;
  }
  function drawTalk(w) {
    const S = w.S;
    if (w.inChoice) {
      const ch = w.scene.choice, bw = 360, bh = 34 + ch.length * 24, bx = (VW - bw) / 2, by = VH - bh - 14; // 会話の箱の場所に出す（話し相手を隠さない）
      box(bx, by, bw, bh); text('どうする？', bx + 14, by + 9, 12, '#e8d9a8');
      w.cy = by + 30;
      ch.forEach((c, i) => {
        const yy = w.cy + i * 24, on = i === w.sel;
        if (on) { g.fillStyle = 'rgba(232,217,168,0.22)'; g.fillRect(bx + 8, yy - 2, bw - 16, 22); }
        text((on ? '▶ ' : '　') + c[0], bx + 16, yy + 2, 14, on ? '#ffe9a8' : '#d8d0c3');
      });
      return;
    }
    const [who, ex, v] = w.lines[w.i] || ['語り', '', ''];
    const s = TG.story.text(S, v), n = Math.min(s.length, shown(w));
    const bx = 16, by = VH - 100, bw = VW - 32, bh = 88;
    box(bx, by, bw, bh);
    let tx = bx + 14;
    if (who !== '語り' && drawFace(who, ex, bx + 8, by + 8, 72)) tx = bx + 92;
    if (who !== '語り') {
      g.font = 'bold 12px sans-serif';
      const nw = g.measureText(who).width + 20;
      g.fillStyle = 'rgba(14,30,40,0.96)'; g.fillRect(tx - 4, by - 12, nw, 20);
      g.strokeStyle = TG.NAME_COLOR[who] || '#e8d9a8'; g.lineWidth = 1.5; g.strokeRect(tx - 3.5, by - 11.5, nw - 1, 19);
      text(who, tx + 6, by - 8, 12, TG.NAME_COLOR[who] || '#e8d9a8');
    }
    wrap(s.slice(0, n), tx, by + 16, bx + bw - tx - 16, 21, 15, who === '語り' ? '#d6dde2' : '#fffaf0');
    if (n >= s.length && (performance.now() / 400 | 0) % 2) text('▼', bx + bw - 24, by + bh - 22, 12, '#e8d9a8');
  }
  function drawList(w) {
    const n = w.rows.length, vis = Math.min(ROWS, n);
    w.x = w.x ?? 40; w.w = w.w ?? 300; w.y = w.y ?? 40;
    const h = 38 + vis * 22;
    // 連携・潮術や道具が増えても、最下段と説明欄を重ねない。タップ判定も同じ位置を使う。
    if (w.descY != null) w.y = Math.min(w.y, w.descY - h - 4);
    box(w.x, w.y, w.w, h);
    text(w.title || '', w.x + 12, w.y + 8, 12, '#e8d9a8');
    if (w.info) text(w.info(), w.x + w.w - 12, w.y + 8, 12, '#fffaf0', 'right');
    for (let k = 0; k < vis; k++) {
      const i = w.top + k, r = w.rows[i], yy = w.y + 30 + k * 22, on = i === w.sel;
      if (on) { g.fillStyle = 'rgba(232,217,168,0.22)'; g.fillRect(w.x + 6, yy - 2, w.w - 12, 21); }
      const col = r.off ? '#7d8a90' : on ? '#ffe9a8' : '#e6e0d4';
      text((on ? '▶ ' : '　') + r.label, w.x + 12, yy + 1, 13, col);
      if (r.right) text(typeof r.right === 'function' ? r.right() : r.right, w.x + w.w - 14, yy + 1, 13, col, 'right');
    }
    if (n > ROWS) text(`${w.top + 1}-${w.top + vis} / ${n}`, w.x + w.w - 12, w.y + h - 2, 10, '#9fb3bb', 'right');
    const r = w.rows[w.sel];
    if (r && r.desc) { const dy = w.descY ?? VH - 64; /* descY：戦闘では体力の表示を隠さない高さに */ box(16, dy, VW - 32, 52); wrap(r.desc, 30, dy + 10, VW - 60, 18, 13, '#fffaf0'); }
  }
  UI.draw = function (gg) {
    g = gg;
    for (const w of UI.stack) {
      if (w.descY != null && UI.top()?.descY != null && w !== UI.top()) continue;
      if (UI.top()?.detail && w === UI.stack[UI.stack.length-2]) continue;
      if (w.type === 'talk') drawTalk(w); else drawList(w); }
  };
})();
