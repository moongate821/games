// 会話の箱（作成中・2026-12-21）。data/story.js の場面を、条件が合った時に一度だけ出す。
// 決定・叩く＝次の行、取消＝場面をとばす。選択肢は上下で選んで決定。立ち絵は第5便が届けば左に出る（無ければ名札だけ）。
(function () {
  const EG = window.EG = window.EG || {};
  const LW = 480; let FONT = 'sans-serif';
  const T = EG.TALK = {};
  const txt = (S, v) => typeof v === 'function' ? v(S) : v;
  const NAME_COL = { ミオ: '#ffc890', ガルド: '#c8b080', セリア: '#ffb0b0', ノクス: '#b0c8a0', 語り: '#a8a0b8' };

  // where に合う場面を1つ出す。出したら true
  T.check = function (V, where) {
    const S = V.S; if (!S || !EG.STORY || V.talk || V.noTalk) return false;
    S.flags = S.flags || {}; S.flags.story = S.flags.story || {};
    const sc = EG.STORY.find(s => s.when === where && !S.flags.story[s.id] && (!s.if || s.if(S)));
    if (!sc) return false;
    if (sc.choice) S.pendingScene = where;
    else S.flags.story[sc.id] = true;
    (S.scriptText ||= {})[sc.id]=sc.lines.map(l=>txt(S,l[2]));
    V.talk = { sc, lines: sc.lines.slice(), i: 0, sel: 0, t0: performance.now(), inChoice: false };
    if (EG.SFX) EG.SFX.play('open');
    return true;
  };
  T.command = function (V, cmd) {
    const tk = V.talk; if (!tk) return;
    if (tk.inChoice) {
      const ch = tk.sc.choice;
      if (cmd.c === 'dir' && cmd.dy) { tk.sel = (tk.sel + cmd.dy + ch.length) % ch.length; return; }
      if (cmd.c === 'tap') { const i = Math.floor((cmd.y - 96) / 20); if (i >= 0 && i < ch.length && cmd.x > 120 && cmd.x < 360) tk.sel = i; else return; }
      if (cmd.c !== 'ok' && cmd.c !== 'tap') return;
      const c = ch[tk.sel];
      if (tk.sc.id === 'nox' && !tk.sel && V.S.inv.echo < 30) { tk.short = true; return; }
      c[1](V.S);
      V.S.flags.story[tk.sc.id] = true;
      V.S.scriptText[tk.sc.id].push(c[0],...(c[2]||[]).map(l=>txt(V.S,l[2])));
      (V.S.answers ||= {})[tk.sc.id] = tk.sel;
      delete V.S.pendingScene;
      if(V===EG.M1) EG.save.write(V.S); tk.lines = c[2] || []; tk.i = 0; tk.inChoice = false; tk.chose = c[0];
      if (!tk.lines.length) V.talk = null;
      return;
    }
    if (performance.now() - tk.t0 < 250) return; // 開いた直前の押しっぱなしで飛ばさない
    if (cmd.c === 'cancel' && !tk.sc.choice) { V.talk = null; return; } // とばす（選択肢のある場面はとばせない）
    if (cmd.c !== 'ok' && cmd.c !== 'tap' && cmd.c !== 'cancel') return;
    if (!EG.prefs?.instant && tk.i===0 && cmd.c !== 'cancel' && performance.now()-tk.t0 < 18*txt(V.S,tk.lines[0][2]).length) { tk.t0=-1e5; return; }
    tk.i++;
    if (tk.i >= tk.lines.length) { if (tk.sc.choice && !tk.chose) { tk.inChoice = true; tk.sel = 0; } else V.talk = null; }
  };
  function wrap(ctx, s, x, y, w, lh) {
    let line = '', n = 0;
    for (const ch of s) { if (ctx.measureText(line + ch).width > w) { ctx.fillText(line, x, y + n * lh); line = ch; n++; } else line += ch; }
    ctx.fillText(line, x, y + n * lh);
  }
  T.draw = function (ctx, V, time) {
    const tk = V.talk; if (!tk) return; const S = V.S; FONT = EG.FONT || FONT;
    ctx.save(); ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, LW, 270);
    if (tk.inChoice) {
      ctx.fillStyle = 'rgba(8,6,10,0.95)'; ctx.fillRect(110, 70, 260, 26 + tk.sc.choice.length * 20); ctx.strokeStyle = '#8a7a5a'; ctx.strokeRect(110.5, 70.5, 259, 25 + tk.sc.choice.length * 20);
      ctx.font = 'bold 10px ' + FONT; ctx.fillStyle = '#c8d8f0'; ctx.fillText('レンは──', 120, 86);
      tk.sc.choice.forEach((c, i) => { const y = 96 + i * 20, on = i === tk.sel; ctx.fillStyle = on ? 'rgba(160,200,255,0.18)' : 'rgba(0,0,0,0)'; ctx.fillRect(116, y, 248, 18); ctx.fillStyle = on ? '#ffe8b0' : '#b8ac98'; ctx.font = (on ? 'bold ' : '') + '10px ' + FONT; ctx.fillText((on ? '▶ ' : '　') + c[0], 122, y + 13); });
      if (tk.sc.id==='nox') { ctx.fillStyle=tk.short?'#ff9780':'#ffdc99'; ctx.fillText('残響 '+S.inv.echo+(S.inv.echo<30?'　あと'+(30-S.inv.echo)+'必要。今回は見送れる':'　支払後 '+(S.inv.echo-30)),120,154); }
      ctx.restore(); return;
    }
    const [who, ex, v] = tk.lines[tk.i] || ['語り', '', ''];
    const bx = 8, by = 168, bw = LW - 16, bh = 52;
    // 立ち絵（第5便）。無ければ名札の枠だけ
    let pw = 0;
    if (who !== '語り') {
      if (EG.SPR && EG.SPR.drawPart(ctx, 'portraits', who + '_' + (ex || '普通'), 0, 0, 96, 144, bx + 2, by - 92, 64, 96)) pw = 70;
    }
    ctx.fillStyle = 'rgba(10,8,12,0.94)'; ctx.fillRect(bx, by, bw, bh); ctx.strokeStyle = '#6a5a40'; ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
    if (who !== '語り') { ctx.font = 'bold 10px ' + FONT; const nw = ctx.measureText(who).width + 14; ctx.fillStyle = '#1a1418'; ctx.fillRect(bx + 6, by - 9, nw, 14); ctx.strokeStyle = NAME_COL[who] || '#c8b890'; ctx.strokeRect(bx + 6.5, by - 8.5, nw - 1, 13); ctx.fillStyle = NAME_COL[who] || '#e8d8b0'; ctx.fillText(who, bx + 13, by + 1); }
    const s = txt(S, v), shown = EG.prefs?.instant?s.length:Math.min(s.length, Math.floor((performance.now() - tk.t0) / 18 + (tk.i ? 999 : 0))); // 1行目だけ文字送り
    ctx.font = (who === '語り' ? '' : '') + '10px ' + FONT; ctx.fillStyle = who === '語り' ? '#c8c0d8' : '#eadcc4';
    wrap(ctx, s.slice(0, shown), bx + 10, by + 18, bw - 20, 14);
    ctx.font = '8px ' + FONT; ctx.fillStyle = '#7a6e5a'; ctx.textAlign = 'right';
    ctx.fillText((tk.i + 1) + '／' + tk.lines.length + '　' + (EG.input && EG.input.device === 'touch' ? '叩いて次へ' : '決定で次へ' + (tk.sc.choice ? '' : '・取消でとばす')), bx + bw - 6, by + bh - 5);
    if (shown===s.length && Math.floor(time / 400) % 2) { ctx.fillStyle = '#c8a050'; ctx.fillText('▼', bx + bw - 6, by + bh - 16); }
    ctx.restore();
  };
})();
