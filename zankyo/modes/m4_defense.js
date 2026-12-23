// ④防衛（封護）の画面（最小版・作成中）。ルールは core\defense.js。
// 流れ：置く（defPlace）→ 迎え撃つ（defWave）→ 振り返り（defReview）→ 拠点へ戻る。
(function () {
  const EG = window.EG = window.EG || {};
  const M4 = EG.M4 = {};
  const { LW, LH, HUD_Y, TS, VW, VH } = EG.VIEW;
  const FONT = EG.FONT;
  const inR = (b, x, y) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;
  const BTN = { // 下の帯
    trap: (i) => ({ x: 72 + i * 81, y: HUD_Y + 4, w: 78, h: 38 }),
    go: { x: 398, y: HUD_Y + 4, w: 76, h: 18 },
    back: { x: 398, y: HUD_Y + 24, w: 76, h: 18 },
    fall: { x: 4, y: HUD_Y + 4, w: 64, h: 38 }, /* 5章：天蓋の落盤（案910） */
  };
  let V = null, D = null, Vd = null, acc = 0;

  function say(text, col) { V.log.push({ text, color: col || '#c8b8a0', t: 0 }); if (V.log.length > 4) V.log.shift(); }
  function fxText(x, y, text, color, delay) { Vd.fx.push({ kind: 'text', x, y, text, color, t: -(delay || 0), life: 900 }); }

  M4.open = function (v, opt) {
    V = v; const S = V.S;
    D = V.def = EG.defBuild(S); D.finale = !!(opt && opt.finale);
    Vd = { S: EG.defView(S, D), cam: { x: 7.5, y: 5.5 }, anim: {}, reveal: true, ui: { mode: 'def' }, fx: [] };
    V.ui.hubSaved = V.ui.hub; V.ui.mode = 'defPlace'; V.ui.cur = { x: D.core.x - 1, y: D.core.y }; V.ui.sel = 0; V.ui.speed = 1; V.ui.paused = false; V.ui.hl = null; V.ui.fold = false;
    if (EG.VFX) EG.VFX.clear();
    V.log = [];
    if (S.chapter >= 5 && !(S.flags || {}).fallGuide) { S.flags = S.flags || {}; S.flags.fallGuide = true; say('天蓋の落盤：迎え撃つ間、波ごとに1回、崩せる。', '#ffd24a'); } /* 初回だけ（2026-12-23） */
    say('封護の部屋──第' + S.chapter + '章 第' + S.floorNo + '層の部屋を写した。' + (S.chapter >= 2 ? EG.DEF_PARTY_NAME[EG.defPartyKind(S)] : '冒険者の一団') + '（' + EG.defParty(S).map(j => EG.ADVENTURERS[j].name).join('・') + '）が核を狙ってくる。', '#e8c878');
    say(EG.input.device === 'touch' ? '下で罠と柵を選び、部屋のマスを叩いて置く（もう一度で外す）、右下の上のボタンで迎え撃つ' : EG.input.device === 'pad' ? '十字キーで場所、X・Y・RBで罠と柵、Aで置く／外す、LBで部屋を歩いて見る（3D）' : '矢印で場所、1〜4で罠と柵、Zで置く／外す、Rで部屋を歩いて見る（3D）、. で迎え撃つ', '#9a9080');
  };
  M4.active = () => !!(V && V.ui && /^def/.test(V.ui.mode));

  function ScribeDefense(s,d) {
    if(d.result.win && !d.result.kills)EG.seals?.grant(s,'guard');
    (s.defLog ||= []).push({ch:s.chapter,floor:s.floorNo,spent:d.spent,...d.result,
      waves:Array.from({length:d.wave},(_,i)=>({hits:d.triggers.filter(t=>t[3]===i+1).length,
        party:roster().filter(p=>(p.wave||d.wave)===i+1).map(p=>p.job)}))});
  }
  function back() {
    if (D?.result) {
      ScribeDefense(V.S,D);
    }
    if (D && D.finale) { const r = D.result, d = D; V.def = null; D = null; if (EG.VFX) EG.VFX.clear(); return EG.M1.finaleNext('def', r, d); } // 総力戦：③突破へ
    const S = V.S;
    if(D.result) S.defDoneLayer = S.layer;
    V.def = null; D = null;
    if (V.ui.hubSaved) { V.ui.mode = 'hub'; V.ui.hub = V.ui.hubSaved; } else EG.M2.openHub(V); // テスト入口（#m4）から来たときは拠点を開き直す
    if (EG.VFX) EG.VFX.clear();
    EG.save.write(S);
    if (V.ui.hub) V.ui.hub.msg = S.defDoneLayer===S.layer?'封護を終えた。残響 ' + S.inv.echo:'配置を取りやめた。もう一度入れる。';
  }

  function place() {
    const S = V.S, c = V.ui.cur;
    if (EG.defTrapAt(D, c.x, c.y) || EG.defFenceAt(D, c.x, c.y)) { const r = EG.defRemove(S, D, c.x, c.y); if (r.ok) say(r.msg, '#9fd0ff'); return; }
    const r = EG.defPlace(S, D, EG.DTRAP_KEYS[V.ui.sel], c.x, c.y);
    say(r.msg, r.ok ? '#e8c878' : '#ff8a6a');
  }
  function startWave() {
    if (D.phase !== 'place') return;
    const ev = EG.defStartWave(V.S, D); V.ui.mode = 'defWave'; acc = 0;
    say('一団が入ってきた──Zで一時停止、. で速さ（×1・×2・×4）', '#ff8a6a'); show(ev);
    if (V.S.chapter >= 5) say('5章：天蓋の落盤が波ごとに1回使える（R・左下のボタン・盤面を叩く）。まわり3×3の冒険者に重い傷（守りで減る）。', '#ffd24a'); /* 案910 */
    if (V.S.chapter === 4) say('4章：塔は' + EG.DEF_TILT_EVERY + '刻ごとに右と左へ傾く（右から）。傾いた側の罠は×1.3、反対側は×0.8。', '#ffb04a');
  }

  // 振り返りでは過去の波も残す。入力と描画で同じ名簿を使う。
  function roster() {
    return (D.history || []).concat(D.party).filter(pt => pt.id && D.paths[pt.id]);
  }
  M4.onCommand = function (cmd) {
    const ui = V.ui, S = V.S;
    if (ui.mode === 'defPlace') {
      if (cmd.c === 'dir') { ui.cur.x = Math.max(1, Math.min(14, ui.cur.x + cmd.dx)); ui.cur.y = Math.max(1, Math.min(10, ui.cur.y + cmd.dy)); return; }
      if (cmd.c === 'card') { if (cmd.n < EG.DTRAP_KEYS.length) ui.sel = cmd.n; return; }
      if (cmd.c === 'ok') return place();
      if (cmd.c === 'wait') return startWave();
      if (cmd.c === 'search' && EG.M3) return EG.M3.openRoom(V, D); // R：③の目で部屋を歩いて見る（Gemini 相談 2026-12-20）
      if (cmd.c === 'cancel' && D.finale) { say('総力戦からは退けない──罠を置き、. で迎え撃つ。', '#ff8a6a'); return; }
      if (cmd.c === 'cancel') { // 何も置いていなければ、戦わずに拠点へ戻れる
        if (D.spent === 0) { say('封護をやめた。', '#9a9080'); return back(); }
        say('置いた罠を外してから戻る（Zで外す）か、. で迎え撃つ。', '#ff8a6a'); return;
      }
      if (cmd.c === 'tap') {
        for (let i = 0; i < EG.DTRAP_KEYS.length; i++) if (inR(BTN.trap(i), cmd.x, cmd.y)) { ui.sel = i; return; }
        if (inR(BTN.go, cmd.x, cmd.y)) return startWave();
        if (inR(BTN.back, cmd.x, cmd.y)) return M4.onCommand({ c: D.finale?'search':'cancel' });
        if (cmd.y < HUD_Y) { const t = toTile(cmd.x, cmd.y); if (t) { const same = t.x === ui.cur.x && t.y === ui.cur.y; ui.cur = t; if (same || EG.input.device === 'touch') place(); } }
      }
      return;
    }
    if (ui.mode === 'defWave') {
      if (cmd.c === 'ok' || (cmd.c === 'tap' && inR(BTN.go, cmd.x, cmd.y))) { ui.paused = !ui.paused; return; }
      if (cmd.c === 'wait' || (cmd.c === 'tap' && inR(BTN.back, cmd.x, cmd.y))) { ui.speed = ui.speed === 1 ? 2 : ui.speed === 2 ? 4 : 1; return; }
      /* 5章：天蓋の落盤（案910）。R／左下のボタン＝核を運ぶ者か核にいちばん近い者へ。盤面を叩く＝そのマスへ */
      if (V.S.chapter >= 5) {
        let at = null;
        if (cmd.c === 'search' || (cmd.c === 'tap' && inR(BTN.fall, cmd.x, cmd.y))) at = EG.defFallTarget(D);
        else if (cmd.c === 'tap' && cmd.y < HUD_Y) at = toTile(cmd.x, cmd.y);
        if (at) { if (!EG.defFallReady(V.S, D)) { say('天蓋の落盤は、この波ではもう使った。', '#9a9080'); return; } show(EG.defFall(V.S, D, at.x, at.y)); return; }
      }
      return;
    }
    if (ui.mode === 'defReview') {
      // ←→：一人の線だけを強調／↑・R：戦評を畳む（試遊レビュー第2回）
      const ids = roster().map(pt => pt.id);
      if (cmd.c === 'dir' && cmd.dx && ids.length) { const k = ids.indexOf(ui.hl); ui.hl = k < 0 ? (cmd.dx > 0 ? ids[0] : ids[ids.length - 1]) : (k + cmd.dx < 0 || k + cmd.dx >= ids.length ? null : ids[k + cmd.dx]); return; }
      if ((cmd.c === 'dir' && cmd.dy) || cmd.c === 'search') { ui.fold = !ui.fold; return; }
      if (cmd.c==='tap') {
        if (cmd.y>=HUD_Y) {
          if(cmd.x<76) { back(); return; }
          const i=Math.floor((cmd.x-76)/80)+5*Math.floor((cmd.y-HUD_Y)/23);
          if(cmd.x<476 && ids[i]) ui.hl=ui.hl===ids[i]?null:ids[i];
          return;
        }
        if(cmd.x>=300 && cmd.y>=30 && cmd.y<=170) ui.fold=!ui.fold;
        else ui.hl=null;
        return;
      }
      if (cmd.c === 'cancel' && ui.hl) { ui.hl = null; return; }
      if (cmd.c === 'ok' || (cmd.c === 'cancel' && !D.finale)) back();
    }
  };

  function camOrigin() { const camX = Vd.cam.x - VW / 2 + 0.5, camY = Vd.cam.y - VH / 2 + 0.5; return [camX, camY]; }
  function toTile(px, py) { const [cx, cy] = camOrigin(); const x = Math.floor(cx + px / TS), y = Math.floor(cy + py / TS); return x >= 1 && y >= 1 && x <= 14 && y <= 10 ? { x, y } : null; }
  function toS(x, y) { const [cx, cy] = camOrigin(); const bx = Math.floor(cx), by = Math.floor(cy); const ox = -Math.round((cx - bx) * TS), oy = -Math.round((cy - by) * TS); return [(x - bx) * TS + ox, (y - by) * TS + oy]; }

  // 出来事 → 文字
  function show(ev) {
    if (EG.VFX) EG.VFX.spawn(ev, Vd.S, null);
    for (const e of ev) switch (e.t) {
      case 'damage': fxText(e.at[0], e.at[1], String(e.amount), e.el ? EG.ELEM[e.el].color : '#ffffff', e._d); break;
      case 'defEnter': say(e.name + 'が入ってきた。', '#d8c8b0'); if (e.name === 'セリア' && !(V.S.flags || {}).celiaDef) { V.S.flags = V.S.flags || {}; V.S.flags.celiaDef = true; say('セリアが一団を率いている──仲間の攻撃+20%。倒すより退かせたい。', '#ffc0a8'); } break;
      case 'defNextWave': V.ui.speed=1; say('第' + e.wave + '波／' + e.waves + '──次の一団が来る（' + e.n + '人）。塔が罠を巻き直した（見破られた罠も隠れ直す）。', '#ffb04a'); break;
      case 'defSpot': fxText(e.at[0], e.at[1], '見破った', '#9fd0ff'); break;
      case 'defDisarmTry': say(e.name + 'が罠を外しにかかった……', '#9fd0ff'); break;
      case 'defDisarm': say(e.ok ? e.name + 'に罠を外された。' : e.name + 'は罠の解除にしくじった。', e.ok ? '#ff8a6a' : '#e8c878'); break;
      case 'trap': say(e.name + 'が作動した！', '#ffb04a'); break;
      case 'defFall': say('天蓋の石が落ちた！（まわり3×3の冒険者に重い傷）', '#ffd24a'); fxText(e.at[0], e.at[1] - 0.6, '落盤', '#ffd24a'); if (EG.SFX) EG.SFX.play('rage'); break;
      case 'defHeal': fxText(e.at[0], e.at[1], '+' + e.amount, '#8ad04a', e._d); say(e.name + 'が' + e.target + 'を癒やした。', '#b8e09a'); break;
      case 'defCast': say(e.name + 'が詠唱を始めた──罠が狙われている。', '#c8a0e8'); break;
      case 'defBlast': fxText(e.at[0], e.at[1], '焼き壊した', '#c8a0e8'); say(e.name + 'に罠を焼き壊された。', '#ff8a6a'); break;
      case 'defPlateTry': say(e.name + 'が罠に鉄板をかぶせている……', '#c8b890'); break;
      case 'defPlate': fxText(e.at[0], e.at[1], '鉄板', '#c8b890'); say(e.name + 'に罠を塞がれた。', '#ff8a6a'); break;
      case 'defBreakTry': say(e.name + 'が柵を壊しにかかった……', '#c8b890'); break;
      case 'defBreak': fxText(e.at[0], e.at[1], '柵が壊れた', '#ffb04a'); say(e.name + 'に柵を壊された。', '#ff8a6a'); break;
      case 'defDodge': fxText(e.at[0], e.at[1], '飛びのいた', '#e8e0c8'); say(e.name + 'は罠を飛びのいた。', '#e8c878'); break;
      case 'reaction': if (e.kind === 'explosion' && !e.depth) say('油に火が回った──爆炎！', '#ff6a1a'); break;
      case 'died': say(e.name + 'は倒れた。', '#ffd24a'); break;
      case 'defSurrender': say(e.name + 'が武器を下ろした（降参）。3刻のうちに倒せば天秤は侵食へ、逃がせば保存へ。', '#e8e0c8'); break;
      case 'defFlee': say(e.name + 'は逃げ出した。', '#c8c0b0'); break;
      case 'defRetreat': say(e.name + 'は引き返す（' + ({ leader: '長が倒れた', celia: 'セリアが仲間を退かせた', hurt: '一団が傷ついた', time: '時間切れ', stuck: '道が無い' }[e.why] || '') + '）。', '#c8c0b0'); break;
      case 'defCoreTaken': say(e.name + 'が核を奪った！ 入口へ逃げる前に止めろ。', '#ff3b2a'); break;
      case 'defCoreBack': say('核が台座へ戻った。', '#9fd0ff'); break;
      case 'defEscape': say(e.name + 'が核を持ち去った……', '#ff3b2a'); break;
      case 'defLeft': say(e.name + 'は入口から去った。', '#c8c0b0'); break;
      case 'defEnd': say(e.win ? '封護に成功──核は守られた。' : '核を奪われた。', e.win ? '#ffd24a' : '#ff6a5a'); break;
    }
  }

  M4.update = function (dt) {
    if (!D) return;
    for (const f of Vd.fx) f.t += dt; Vd.fx = Vd.fx.filter(f => f.t < f.life);
    // 体の見た目の位置
    const k = Math.min(1, dt / 90), alive = new Set();
    for (const u of D.fl.units) { alive.add(u.id); const a = Vd.anim[u.id] || (Vd.anim[u.id] = { x: u.x, y: u.y }); a.x += (u.x - a.x) * k; a.y += (u.y - a.y) * k; }
    for (const id in Vd.anim) if (!alive.has(id)) delete Vd.anim[id];
    if (V.ui.mode === 'defWave' && !V.ui.paused) {
      acc += dt * V.ui.speed * (EG.prefs?.slow ? .5 : 1);
      while (acc >= 280 && D.phase === 'wave') { acc -= 280; show(EG.defTick(V.S, D)); }
      if (D.phase === 'done') { V.ui.mode = 'defEnd'; V.ui.endT = 900; }
    }
    if (V.ui.mode === 'defEnd') { V.ui.endT -= dt; if (V.ui.endT <= 0) V.ui.mode = 'defReview'; }
  };

  // ---------- 描く ----------
  M4.draw = function (ctx, time) {
    if (!D) return;
    EG.render2d(ctx, Vd, time);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, LW, HUD_Y); ctx.clip();
    // 入口と核
    const [ex, ey] = toS(D.entrance.x, D.entrance.y), [gx, gy] = toS(D.gate.x, D.gate.y);
    ctx.fillStyle = 'rgba(255,120,80,0.18)'; ctx.fillRect(gx, gy, TS, TS);
    ctx.strokeStyle = '#ff8a6a'; ctx.strokeRect(ex + 0.5, ey + 0.5, TS - 1, TS - 1);
    ctx.font = 'bold 8px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = '#ff8a6a'; ctx.fillText('入口', ex + 8, ey - 2);
    if (!D.core.taken) {
      const [cx, cy] = toS(D.core.x, D.core.y), pulse = 0.5 + 0.5 * Math.sin(time / 260);
      ctx.fillStyle = '#3a3440'; ctx.fillRect(cx + 2, cy + 10, 12, 5); ctx.fillStyle = '#5a5060'; ctx.fillRect(cx + 3, cy + 9, 10, 2);
      if (!(EG.SPR && EG.SPR.draw(ctx, 'icons2', '結晶', cx, cy - 4))) { ctx.fillStyle = '#9fd0ff'; ctx.fillRect(cx + 5, cy + 1, 6, 8); }
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(120,190,255,' + (0.15 + 0.15 * pulse).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(cx + 8, cy + 5, 11, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#9fd0ff'; ctx.fillText('核', cx + 8, cy - 6);
    }
    // 柵：杭と横木
    for (const f of D.fences) { const [sx, sy] = toS(f.x, f.y); drawFence(ctx, sx, sy); }
    // 冒険者の頭上：職と目標の印
    for (const u of D.fl.units) if (u.kind === 'adventurer') {
      const a = Vd.anim[u.id] || u, [sx, sy] = toS(a.x, a.y);
      if (!(EG.SPR && EG.SPR.ready.adv_marks)) { // 第4便の印が無いときだけ、字で出す
      ctx.font = 'bold 7px ' + FONT; ctx.fillStyle = u.surrender ? '#ffffff' : u.carry ? '#9fd0ff' : u.goal === 'out' ? '#a8a090' : '#ff8a6a';
      ctx.fillText(({ sword: '剣', scout: '斥', mage: '魔', priest: '僧', engineer: '工', bounty: '賞', celia: 'セ', ren: 'レ' }[u.job] || '冒') + (u.surrender ? '降' : u.carry ? '核' : u.goal === 'out' ? '退' : '→'), sx + 8, sy - 3);
      }
      ctx.fillStyle = '#000'; ctx.fillRect(Math.round(sx) + 2, Math.round(sy) + 16, 12, 2); ctx.fillStyle = '#e0503a'; ctx.fillRect(Math.round(sx) + 2, Math.round(sy) + 16, Math.max(1, Math.round(12 * u.hp / u.hpMax)), 2);
    }
    // 見破られた罠
    for (const t of D.fl.traps) if (t.known && !t.gone && V.ui.mode !== 'defPlace') { const [sx, sy] = toS(t.x, t.y); ctx.fillStyle = '#9fd0ff'; ctx.fillRect(sx + 12, sy + 1, 3, 3); }
    // 置く：カーソル
    if (V.ui.mode === 'defPlace') {
      const c = V.ui.cur, [sx, sy] = toS(c.x, c.y), blink = Math.floor(time / 250) % 2;
      ctx.strokeStyle = blink ? '#ffd24a' : '#ffffff'; ctx.lineWidth = 1; ctx.strokeRect(sx + 0.5, sy + 0.5, TS - 1, TS - 1);
      // 入口から核へのいちばん短い道（うすく）
      const dist = EG.defDist(D.fl, D.core.x, D.core.y, () => 0); let x = D.entrance.x, y = D.entrance.y;
      ctx.fillStyle = 'rgba(255,140,100,0.22)';
      for (let i = 0; i < 80 && !(x === D.core.x && y === D.core.y); i++) {
        let nb = null, nd = dist[y * 16 + x];
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const d = dist[(y + dy) * 16 + x + dx]; if (EG.F.walkable(D.fl, x + dx, y + dy) && d < nd) { nd = d; nb = [x + dx, y + dy]; } }
        if (!nb) break; x = nb[0]; y = nb[1]; const [px, py] = toS(x, y); ctx.fillRect(px + 6, py + 6, 4, 4);
      }
    }
    // 振り返り：通った道と罠の発動
    if (V.ui.mode === 'defReview' || V.ui.mode === 'defEnd') drawReview(ctx, time);
    ctx.restore();
    // 言葉
    ctx.textAlign = 'left'; ctx.font = '9px ' + FONT;
    V.log.forEach((l, i) => { ctx.fillStyle = '#000'; ctx.fillText(l.text, 6, 24 + i * 11); ctx.fillStyle = l.color; ctx.fillText(l.text, 5, 23 + i * 11); });
    ctx.fillStyle = '#d8c090'; ctx.font = 'bold 10px ' + FONT; ctx.fillText('④ 封護　第' + V.S.chapter + '章', 5, 11);
    ctx.fillStyle='#91ddcb';ctx.font='bold 9px '+FONT;
    ctx.fillText(({defPlace:'配置',defWave:V.ui.paused?'一時停止中':'迎撃中',defReview:'戦評',defEnd:'終幕'})[V.ui.mode]||'',100,11);
    if (V.ui.mode === 'defWave' && EG.defFallReady(V.S, D)) drawFallMark(ctx, time); /* 落盤が使える間の目印（2026-12-23） */
    drawHud(ctx, time);
    if (V.ui.mode === 'defReview') drawResult(ctx);
  };

  const PATH_COL = ['#ff8a6a', '#9fd0ff', '#d8c8ff', '#8ac83a','#ffdb85','#ed9ec2','#7aefda','#ffc6a2','#a8b5ff','#c5eea0'];
  function drawReview(ctx, time) {
    let i = 0;
    for (const id in D.paths) {
      const pts = D.paths[id], hl = V.ui.hl, on = !hl || hl === id; ctx.strokeStyle = PATH_COL[i % PATH_COL.length]; ctx.lineWidth = hl === id ? 2.5 : 1.5; ctx.globalAlpha = on ? 0.9 : 0.15;
      ctx.beginPath(); pts.forEach(([x, y], k) => { const [sx, sy] = toS(x, y); const o = (i % 5 - 2) * 2; k ? ctx.lineTo(sx + 8 + o, sy + 8 + o) : ctx.moveTo(sx + 8 + o, sy + 8 + o); }); ctx.stroke(); ctx.globalAlpha = 1;
      // 核を持ち帰った道は太い線と矢印（試遊レビュー第2回：線が重なると誰が持ち帰ったか分からない）
      const ck = D.carryAt && D.carryAt.id === id && on ? D.carryAt.k : -1;
      if (ck >= 0 && pts.length > ck + 1) {
        const o = (i % 5 - 2) * 2, seg = pts.slice(ck); ctx.strokeStyle = '#9fd0ff'; ctx.lineWidth = 3; ctx.beginPath();
        seg.forEach(([x, y], k) => { const [sx, sy] = toS(x, y); k ? ctx.lineTo(sx + 8 + o, sy + 8 + o) : ctx.moveTo(sx + 8 + o, sy + 8 + o); }); ctx.stroke();
        for (let k = 2; k < seg.length; k += 3) { const [ax, ay] = toS(seg[k - 1][0], seg[k - 1][1]), [bx, by] = toS(seg[k][0], seg[k][1]); if (ax === bx && ay === by) continue; const an = Math.atan2(by - ay, bx - ax), cx = bx + 8 + o, cy = by + 8 + o; ctx.fillStyle = '#d8f0ff'; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * 4, cy + Math.sin(an) * 4); ctx.lineTo(cx + Math.cos(an + 2.5) * 4, cy + Math.sin(an + 2.5) * 4); ctx.lineTo(cx + Math.cos(an - 2.5) * 4, cy + Math.sin(an - 2.5) * 4); ctx.fill(); }
        ctx.lineWidth = 1.5;
      }
      i++;
    }
    for (const [x, y] of D.triggers) { const [sx, sy] = toS(x, y); ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.arc(sx + 8, sy + 8, 3, 0, Math.PI * 2); ctx.fill(); }
    // 罠ごとの作動の回数。一度も作動しなかった罠は「空」（置き場所を見直す手がかり。Gemini 案502・510）
    const cnt = {}; for (const [x, y] of D.triggers) cnt[x + ',' + y] = (cnt[x + ',' + y] || 0) + 1;
    ctx.font = 'bold 8px ' + FONT; ctx.textAlign = 'center';
    for (const t of D.fl.traps) {
      if (!EG.DTRAPS[t.id]) continue; const [sx, sy] = toS(t.x, t.y), n = cnt[t.x + ',' + t.y] || 0;
      const s = n ? '×' + n : '空'; ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(sx + 1, sy - 7, 14, 8); ctx.fillStyle = n ? '#ffd24a' : '#8a8a8a'; ctx.fillText(s, sx + 8, sy);
    }
    ctx.textAlign = 'left';
    { const lg = '線＝通った道　黄の点＝罠の作動　×N＝回数　空＝未作動' + (D.carryAt ? '　太い矢印＝核を持ち帰った道' : '') + '　←→一人の線　↑戦評を畳む'; ctx.font = '8px ' + FONT; ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(2, 212, ctx.measureText(lg).width + 8, 11); ctx.fillStyle = '#c8bca0'; ctx.fillText(lg, 6, 220); } // 凡例
  }
  // 戦評（Gemini 改良案 500）：いちばん働いた罠・不発の罠・次の一手を2行で
  function review(r) {
    const cnt = {}; for (const [x, y, id] of D.triggers) cnt[x + ',' + y] = { n: ((cnt[x + ',' + y] || {}).n || 0) + 1, id };
    let best = null; for (const k in cnt) if (!best || cnt[k].n > best.n) best = cnt[k];
    const traps = D.fl.traps.filter(t => EG.DTRAPS[t.id] && !t.gone), idle = traps.filter(t => !cnt[t.x + ',' + t.y]).length;
    const a = best ? '殊勲：' + EG.DTRAPS[best.id].name + '（' + best.n + '回）' + (idle ? '　不発 ' + idle : '') : '罠は一度も作動しなかった';
    const b = !traps.length ? '次は：罠を置いてから迎え撃とう' : idle >= traps.length / 2 ? '次は：通った線の上に罠を寄せる' : r.escaped ? '次は：入口近くに足止めの罠を' : !r.win ? '次は：核の手前を柵で回り道に' : '次は：この並びで残響を節約できる';
    return [a, b];
  }
  function drawResult(ctx) {
    const r = D.result; if (!r) return;
    if (V.ui.fold) { ctx.fillStyle = 'rgba(8,19,28,0.96)'; ctx.fillRect(372, 30, 100, 16); ctx.strokeStyle = r.win ? '#c8a040' : '#a0302a'; ctx.strokeRect(372.5, 30.5, 99, 15); ctx.font = '9px ' + FONT; ctx.textAlign = 'left'; ctx.fillStyle = r.win ? '#ffd24a' : '#ff6a5a'; ctx.fillText((r.win ? '成功' : '失敗') + '　↑で戦評を開く', 378, 42); return; }
    const x = 300, y = 30, w = 172, h = 140;
    ctx.fillStyle = 'rgba(8,19,28,0.96)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = r.win ? '#c8a040' : '#a0302a'; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.textAlign = 'left'; ctx.font = 'bold 11px ' + FONT; ctx.fillStyle = r.win ? '#ffd24a' : '#ff6a5a'; ctx.fillText(r.win ? '封護 成功' : '核を奪われた', x + 8, y + 16);
    ctx.font = '9px ' + FONT; ctx.fillStyle = '#c8bca8';
    const lines = ['倒した ' + r.kills + '　撤退させた ' + r.retreats + '　逃げられた ' + r.escaped, (() => { const sg = (n) => (n >= 0 ? '+' : '−') + Math.abs(n), sp = D.spent || 0; return '残響　設置 −' + sp + '／' + (r.win ? '守った ' : '敗れた ') + sg(r.echo) + (r.refund ? '（回収 ' + r.refund + ' 込み）' : '') + '／差引 ' + sg(r.echo - sp); })(), /* 2026-12-20 試遊の改善：設置の分も見せる */ '罠の作動 ' + D.triggers.length + '回　' + r.ticks + '刻'].concat(review(r), [D.finale ? (r.win?'主の体力 −10%':'主の体力 +10%　侵食+2') : '黄＝罠の作動、空＝未作動', D.finale?'決定で③突破へ。芯でむき出し'+EG.breachRounds(V.S)+'R':'決定で拠点へ戻る']);
    lines.forEach((l, i) => { ctx.fillText(l, x + 8, y + 34 + i * 14, w - 14); });
  }

  function drawFallMark(ctx, time) {
    const at = EG.defFallTarget(D); if (!at) return;
    const [sx, sy] = toS(at.x - 1, at.y - 1), still = EG.prefs && EG.prefs.steady;
    ctx.save();
    ctx.globalAlpha = still || Math.floor(time / 300) % 2 ? 1 : 0.45;
    ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 2; ctx.strokeRect(sx + 1, sy + 1, TS * 3 - 2, TS * 3 - 2);
    ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(8,19,28,0.85)'; ctx.fillRect(sx + 4, sy - 11, TS * 3 - 8, 11);
    ctx.fillStyle = '#ffd24a'; ctx.font = 'bold 9px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('落盤可', sx + TS * 1.5, sy - 2);
    ctx.restore(); ctx.textAlign = 'left';
  }
  function drawHud(ctx, time) {
    const S = V.S, ui = V.ui;
    ctx.fillStyle = '#0c1821'; ctx.fillRect(0, HUD_Y, LW, LH - HUD_Y); ctx.fillStyle = '#8e754e'; ctx.fillRect(0, HUD_Y, LW, 1);
    ctx.textAlign = 'left'; ctx.font = '9px ' + FONT; ctx.fillStyle = '#9fd0ff'; ctx.fillText('残響 ' + S.inv.echo, 8, HUD_Y + 14);
    ctx.fillStyle = '#c8b890'; ctx.fillText('罠 ' + D.fl.traps.filter(t => !t.gone).length + '/' + D.limit, 8, HUD_Y + 27);
    ctx.fillText('柵 ' + D.fences.length + '/' + D.fenceLimit, 8, HUD_Y + 39);
    if (ui.mode === 'defReview') {
      ctx.fillStyle='#09131c'; ctx.fillRect(0,HUD_Y,LW,LH-HUD_Y);
      btn(ctx,{x:4,y:HUD_Y+4,w:68,h:36},D.finale?'③突破へ':'拠点へ','#ffdb85');
      roster().forEach((pt,i)=>{
        const x=76+i%5*80,y=HUD_Y+Math.floor(i/5)*23;
        ctx.fillStyle=ui.hl===pt.id?'#41574e':'#19272f';ctx.fillRect(x,y,78,21);
        ctx.fillStyle=PATH_COL[i%PATH_COL.length]; ctx.font='9px '+FONT;ctx.textAlign='left';
        ctx.fillText((pt.wave||D.wave)+'波 '+EG.ADVENTURERS[pt.job].name,x+3,y+9,72);
        const path=D.paths[pt.id], near=Math.min(...path.map(([a,b])=>Math.abs(a-D.core.x)+Math.abs(b-D.core.y)));
        ctx.font='8px '+FONT;
        ctx.fillText((pt.dead?'倒れた':D.carryAt?.id===pt.id?'核を取得':'撤退')+'・最短'+near+'マス',x+3,y+19,72);
      });
      return;
    }
    if (ui.mode === 'defPlace') {
      ctx.fillStyle='#161119'; ctx.fillRect(0,HUD_Y-14,480,14);ctx.fillStyle='#f4d793';
      ctx.fillText((D.finale?'この後は自分で歩く。罠で灯り−6　':'調べるで下見　')+'設置費 '+D.spent+'　'+(D.finale?'全3波':'')+'　選択中の費用 '+EG.defCost(S,EG.DTRAP_KEYS[ui.sel]),6,HUD_Y-4,463);
      EG.DTRAP_KEYS.forEach((k, i) => {
        const T = EG.DTRAPS[k], r = BTN.trap(i), sel = ui.sel === i;
        ctx.fillStyle = sel ? '#473b27' : '#182833'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = sel ? '#ffd24a' : '#5a4a3a'; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
        drawTrapIcon(ctx, k, r.x + 3, r.y + 3, time);
        ctx.font = 'bold 9px ' + FONT; ctx.fillStyle = '#e8dcc8'; ctx.fillText((i + 1) + ' ' + T.name, r.x + 21, r.y + 11, r.w - 23);
        ctx.font = '8px ' + FONT; const cst = EG.defCost(S, EG.DTRAP_KEYS[i]); ctx.fillStyle = S.inv.echo >= cst ? '#9fd0ff' : '#6a5a5a'; ctx.fillText('残響 ' + cst, r.x + 21, r.y + 21);
        ctx.fillStyle = '#b5c5cb'; ctx.fillText(T.desc, r.x + 3, r.y + 33, r.w - 6);
      });
      btn(ctx, BTN.go, '迎え撃つ（.）', '#ff8a6a'); btn(ctx, BTN.back, D.finale?'下見（R）':D.spent ? '外してから戻る' : 'やめる（X）', '#9a9080');
    } else {
      // 一団の体力
      let i = 0; for (const pt of D.party) {
        const u = pt.id && D.fl.units.find(o => o.id === pt.id), x = 73 + i * 64;
        if (V.ui.hl && V.ui.hl === pt.id) { ctx.fillStyle = PATH_COL[i % PATH_COL.length]; ctx.fillRect(x, HUD_Y + 16, 60, 1); }
        ctx.font = 'bold 9px ' + FONT; ctx.fillStyle = PATH_COL[i % PATH_COL.length]; ctx.fillText(EG.ADVENTURERS[pt.job].name + (pt.dead ? '（倒れた）' : pt.left ? (u ? '' : '（去った）') : !pt.made ? '（まだ）' : ''), x, HUD_Y + 14,60);
        if (u) { ctx.fillStyle = '#2a1010'; ctx.fillRect(x, HUD_Y + 19, 59, 4); ctx.fillStyle = '#c0402a'; ctx.fillRect(x, HUD_Y + 19, Math.round(59 * u.hp / u.hpMax), 4); }
        i++;
      }
      ctx.font = '9px ' + FONT; ctx.fillStyle = '#b5c5cb'; ctx.fillText('第'+D.wave+' / '+D.waves+'波　'+D.tick + '刻 / ' + EG.DEF_TICK_LIMIT+'　罠 '+D.triggers.filter(t=>t[3]===D.wave).length+'回　'+(EG.defTilt(V.S,D)?'傾き'+(EG.defTilt(V.S,D)>0?'右':'左')+'（その側の罠×1.3）　':'')+(D.core.taken?'核を追え！':'核は無事'), 74, HUD_Y + 38,310);
      if (ui.mode === 'defWave' && S.chapter >= 5) { const rdy = EG.defFallReady(S, D); ctx.fillStyle = '#0c1821'; ctx.fillRect(0, HUD_Y + 1, 70, LH - HUD_Y - 1); btn(ctx, BTN.fall, rdy ? '落盤（R）' : '落盤 済', rdy ? '#ffd24a' : '#5a5048'); ctx.font = '7px ' + FONT; ctx.fillStyle = rdy ? '#e8d8b0' : '#6a6058'; ctx.textAlign = 'left'; ctx.fillText(rdy ? '盤面を叩くとそこへ' : '次の波で戻る', 8, HUD_Y + 38, 58); } /* 案910 */
      if (ui.mode === 'defWave') { btn(ctx, BTN.go, ui.paused ? '再開（Z）' : '一時停止（Z）', '#e8c878'); btn(ctx, BTN.back, '速さ ×' + ui.speed * (EG.prefs?.slow ? .5 : 1) + '（.）', '#9fd0ff'); }
    }
  }
  function btn(ctx, r, label, col) {
    ctx.fillStyle = r===BTN.go?'#493a29':'#11232e'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = col; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.textAlign = 'center'; ctx.font = 'bold 9px ' + FONT; ctx.fillStyle = col; ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 3, r.w - 4); ctx.textAlign = 'left';
  }
  function drawFence(ctx, sx, sy) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(sx + 1, sy + 13, 14, 3);
    ctx.fillStyle = '#4a3420'; for (const px of [2, 7, 12]) ctx.fillRect(sx + px, sy + 2, 3, 12);
    ctx.fillStyle = '#7a5a34'; for (const px of [2, 7, 12]) ctx.fillRect(sx + px, sy + 2, 1, 12);
    ctx.fillStyle = '#5a4028'; ctx.fillRect(sx + 1, sy + 5, 14, 2); ctx.fillRect(sx + 1, sy + 10, 14, 2);
    ctx.fillStyle = '#c8c0b0'; for (const px of [3, 8, 13]) ctx.fillRect(sx + px, sy + 1, 1, 1);
  }
  function drawTrapIcon(ctx, k, x, y, time) { if (k === 'f01') return drawFence(ctx, x, y); EG.drawDefTrap(ctx, { id: k, cd: 0 }, x, y, time); }
})();
