// モード②（調律）の画面：報酬3択と、拠点「天秤の間」のデッキ編集。ルールは core\rewards.js。
// 操作（Gemini相談 2026-12-19）：コントローラは「デッキ⇔手持ち」を左右で行き来し、決定で入れ替え。タッチは叩くだけ（ドラッグ無し）
(function () {
  const EG = window.EG = window.EG || {};
  const { LW, LH } = EG.VIEW;
  const FONT = EG.FONT;
  const M2 = EG.M2 = {};
  const inR = (b, x, y) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;
  const ROLE_NAME = { attack: '攻め', position: '位置取り', deck: '山札', control: '妨害', defense: '守り', combo: '連鎖' };

  function wrap(ctx, text, x, y, w, lh, maxLines) {
    let line = '', yy = y, n = 0;
    for (const ch of text) {
      if (ctx.measureText(line + ch).width > w) { ctx.fillText(line, x, yy); line = ch; yy += lh; if (++n >= (maxLines || 9)) return; }
      else line += ch;
    }
    ctx.fillText(line, x, yy);
  }

  // 札を1枚描く（大きい札：報酬3択用）
  function drawCardBig(ctx, id, x, y, w, h, sel, time) {
    const c = EG.CARDS[id];
    const col = c.el ? EG.ELEM[c.el].color : '#a89070';
    ctx.fillStyle = sel ? '#2c2418' : '#16121a'; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = col; ctx.lineWidth = sel ? 2 : 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    if (sel) { ctx.strokeStyle = 'rgba(255,220,120,' + (0.4 + 0.3 * Math.sin(time / 200)) + ')'; ctx.strokeRect(x - 2.5, y - 2.5, w + 4, h + 4); }
    // 絵の場所（Codex の札の絵 48×64 が入るまで、属性の色の紋）
    ctx.fillStyle = '#0c0a0e'; ctx.fillRect(x + 8, y + 22, w - 16, 52);
    const cc = EG.SPR && EG.SPR.cardCell(id);
    if (cc && EG.SPR.drawPart(ctx, cc[0], cc[1], 0, 6, 48, 52, x + w / 2 - 24, y + 22, 48, 52)) { // Codex の札の絵（48×64 の中ほど52段）
      ctx.strokeStyle = col; ctx.globalAlpha = 0.6; ctx.strokeRect(x + w / 2 - 24.5, y + 21.5, 49, 53); ctx.globalAlpha = 1;
    } else {
    ctx.fillStyle = col; ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.arc(x + w / 2, y + 48, 14, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#0c0a0e'; ctx.fillRect(x + w / 2 - 1, y + 36, 2, 24);
    }
    ctx.textAlign = 'left';
    ctx.font = 'bold 12px ' + FONT; ctx.fillStyle = c.el ? col : '#eadcc0'; ctx.fillText(c.name, x + 8, y + 16);
    ctx.font = '8px ' + FONT; ctx.fillStyle = '#8a7a60';
    ctx.fillText((c.el ? EG.ELEM[c.el].name + '・' : '') + (ROLE_NAME[c.role] || '') + '・格' + c.rarity, x + 8, y + 86);
    ctx.font = '9px ' + FONT; ctx.fillStyle = '#c8bca8';
    wrap(ctx, c.desc, x + 8, y + 100, w - 16, 11, 4);
  }

  // ---------- 報酬3択 ----------
  M2.openReward = function (V) {
    V.ui.mode = 'reward'; V.ui.rewardT = performance.now(); /* 開いた直後の決定の連打で選ばないように（Gemini 案029） */
    const S=V.S;
    S.rewardSnapshot ||= { legacy:S.legacyCard, plate:V.plate, offers:EG.makeOffers(S) };
    V.plate=null;
    V.ui.offers=S.rewardSnapshot.offers;
    EG.save.write(S);
    V.ui.ri = 0; V.ui.tapOffer=null;
  };
  function rewardRects() {
    const w = 120, h = 150, gap = 14, x0 = (LW - (w * 3 + gap * 2)) / 2, y = 40;
    return [0, 1, 2].map(i => ({ x: x0 + i * (w + gap), y, w, h }));
  }
  const SKIP = { x: 170, y: 200, w: 140, h: 18 };
  M2.offerRect=i=>i===3?SKIP:rewardRects()[i];
  function choose(V, idx) {
    const r = EG.takeReward(V.S, V.ui.offers, idx);
    if (r.invalid) return;
    delete V.S.rewardSnapshot;
    (V.S.rewardLog ||= []).push({ch:V.S.chapter, floor:V.S.floorNo, id:r.id, skipped:r.skipped, options:V.ui.offers.slice()});
    EG.save.write(V.S);
    const say = (t, c) => { V.log.push({ text: t, color: c, t: 0 }); if (V.log.length > 4) V.log.shift(); };
    if (r.skipped) say('札を選ばず、残響を' + r.echo + '得た。', '#9fd0ff');
    else say(EG.CARDS[r.id].name + 'を手に入れた' + (r.toDeck ? '（デッキに入った）' : '（デッキが満杯：手持ちへ）'), '#e8c878');
    V.ui.mode = 'play';
    if (V.S.pendingReward > 0) M2.openReward(V);
  }
  M2.rewardCommand = function (V, cmd) {
    const ui = V.ui;
    if (cmd.c !== 'dir' && ui.rewardT && performance.now() - ui.rewardT < 400) return; // 開いて0.4秒は決定を受けない
    if (cmd.c!=='tap') ui.tapOffer=null;
    if (cmd.c === 'dir') { if (cmd.dx) ui.ri = (ui.ri + cmd.dx + 4) % 4; if (cmd.dy > 0) ui.ri = 3; if (cmd.dy < 0 && ui.ri === 3) ui.ri = 1; return; }
    if (cmd.c === 'card') { if (cmd.n >= 0 && cmd.n < ui.offers.length) return choose(V, cmd.n); return; } // 4・5キー（対面戦用）では何もしない（2026-12-20 試遊の改善）
    if (cmd.c === 'ok') return choose(V, ui.ri === 3 ? -1 : ui.ri);
    if (cmd.c === 'cancel') { ui.ri = 3; return; }
    if (cmd.c === 'tap') {
      const rs = rewardRects();
      if(EG.prefs?.confirm){
        const i=inR(SKIP,cmd.x,cmd.y)?3:rs.findIndex(r=>inR(r,cmd.x,cmd.y));
        if(i<0){ui.tapOffer=null;return;}
        if(ui.tapOffer===i)return choose(V,i===3?-1:i);
        ui.tapOffer=ui.ri=i;return;
      }
      for (let i = 0; i < 3; i++) if (inR(rs[i], cmd.x, cmd.y)) { if (ui.ri === i || EG.input.device === 'touch') return choose(V, i); ui.ri = i; return; }
      if (inR(SKIP, cmd.x, cmd.y)) return choose(V, -1);
    }
  };
  M2.drawReward = function (ctx, V, time) {
    const ui = V.ui;
    ctx.fillStyle = 'rgba(4,3,6,0.93)'; ctx.fillRect(0, 0, LW, LH);
    ctx.textAlign = 'center'; ctx.font = 'bold 13px ' + FONT; ctx.fillStyle = '#e8d0a0';
    const rec=V.S.rewardSnapshot||{};
    ctx.fillText(rec.plate?'兄の刻板を発見　'+V.S.celia.n+' / 3　｜　報酬を選ぶ':'刻板を1枚選ぶ', LW / 2, 24);
    const rs = rewardRects();
    ui.offers.forEach((id, i) => drawCardBig(ctx, id, rs[i].x, rs[i].y, rs[i].w, rs[i].h, ui.ri === i, time));
    ctx.textAlign = 'center';
    ctx.font = 'bold 9px ' + FONT; ctx.fillStyle = '#6a5a4a';
    rs.forEach((r, i) => ctx.fillText(EG.input.device === 'pad' ? '' : EG.input.device === 'touch' ? '' : String(i + 1), r.x + r.w - 8, r.y + 12));
    rs.forEach((r,i)=>{
      const id=ui.offers[i], p=V.S.player, n=p.owned.filter(x=>x===id).length;
      ctx.fillStyle=rec.legacy===id?'#ffdf80':'#a3cbd5';
      ctx.fillText((rec.legacy===id?'前周の記憶　':n?'所持'+n+'枚　':'初入手　')+'灯'+EG.duelCost(EG.CARDS[id]),r.x+r.w/2,r.y+r.h-5);
    });
    ctx.fillStyle = ui.ri === 3 ? '#2c2418' : '#16121a'; ctx.fillRect(SKIP.x, SKIP.y, SKIP.w, SKIP.h);
    ctx.strokeStyle = ui.ri === 3 ? '#ffd24a' : '#4a4038'; ctx.lineWidth = 1; ctx.strokeRect(SKIP.x + 0.5, SKIP.y + 0.5, SKIP.w - 1, SKIP.h - 1);
    ctx.font = '10px ' + FONT; ctx.fillStyle = '#9fd0ff'; ctx.fillText('選ばない（残響+' + EG.CONST.REWARD_SKIP_ECHO + '）', LW / 2, SKIP.y + 13);
    const p = V.S.player;
    ctx.font = '9px ' + FONT; ctx.fillStyle = '#8a7a60';
    const mates=(EG.CARD_PARTNER[ui.offers[ui.ri]]||[]).filter(id=>p.deckList.includes(id));
    ctx.fillStyle='#dccbad';
    ctx.fillText(ui.ri===3?'見送り後　残響 '+(V.S.inv.echo+EG.CONST.REWARD_SKIP_ECHO):'デッキ '+p.deckList.length+'枚　'+(p.deckList.length>=EG.CONST.DECK_MAX?'満杯のため手持ちへ':'次の再調律で山に入る')+(mates.length?'　相方 '+mates.map(id=>EG.CARDS[id].name).join('・'):''),240,236,450);
    ctx.fillText(EG.prefs?.confirm ? (ui.tapOffer==null?'一度押して選ぶ':'もう一度同じところを押して確定') : EG.input.device === 'touch' ? '札を叩いて選ぶ' : EG.input.device === 'pad' ? '左右で選んで A で決定' : '1〜3 で選ぶ／矢印で選んで Z', LW / 2, 252);
    ctx.textAlign = 'left';
  };

  // ---------- 拠点：天秤の間（デッキ編集） ----------
  const LIST = { deck: { x: 12, y: 54, w: 214, rows: 10 }, side: { x: 254, y: 54, w: 214, rows: 10 } };
  const ROW = 14;
  const GO = { x: 330, y: 238, w: 138, h: 22 };
  // 出発の行き先（2026-12-20 試遊の改善：実際の行き先から文言を作る。EG.M1.depart と同じ判定）
  M2.unfinishedEnding = S => S.chapter===5 && S.bossDone?.[5] && !S.flags?.sum5 && !S.atEnding;
  M2.departInfo = function (S) {
    if(M2.unfinishedEnding(S))return {label:'結末へ進む',note:'最終戦の踏破記録を開く'};
    const F = EG.CONST.FLOORS_PER_CHAPTER, next = S.retry ? S.floorNo : S.floorNo + 1;
    if (next > F) {
      if (EG.BOSS_OF && EG.BOSS_OF[S.chapter] && !(S.bossDone || {})[S.chapter]) {
        if(S.chapter===5 && !S.finale && EG.M4 && !EG.M1.noFinale)
          return {label:'総力戦へ',note:'封護 → 突破 → 決闘',boss:true};
        return {label:S.retry?'章の主に再挑戦':'章の主に挑む',note:S.retry&&S.finale?'決闘から再開・体力全回復':'体力全回復・手札5枚・灯3',boss:true};
      }
      return { label: S.chapter >= 5 ? '最上天蓋をもう一度' : '第' + (S.chapter + 1) + '章へ' };
    }
    return { label: '第' + next + '層' + (S.retry ? 'に挑み直す' : 'へ') };
  };
  const FAC = { x: 330, y: 212, w: 138, h: 22 }; // 施設（案100 #71〜80）
  const HUB_LAMPS = [[23, 157], [64, 148], [105, 141], [146, 136], [333, 136], [374, 141], [415, 148], [456, 157]]; // 拠点の背景の灯火台（炎の下端中央）
  const DEF = { x: 330, y: 186, w: 138, h: 22 }; // ④封護（2章から。1層に1回）
  const defOpen = (S) => S.chapter >= 2 || S.floorNo >= 2 || (EG.hashQuery && EG.hashQuery.m4); // 1章は第2層を踏破した後から（段6）
  const defReady = (S) => defOpen(S) && S.defDoneLayer !== S.layer;
  const PANEL = { x: 40, y: 30, w: 400, h: 214 }, PROW = 21;
  M2.openHub = function (V) {
    const S = V.S, p = S.player;
    V.ui.mode = 'hub';
    V.ui.hub = { focus: 'deck', i: 0, scroll: { deck: 0, side: 0 }, msg: '', panel: false, fi: 0, target: lists(V).deck[0]?.id || null, blockEditUntil:performance.now()+280 };
    // 灯火増し（#75）：踏破した層で灯した灯火台の数だけ芯に火が点り、1つにつき残響+5
    const lit = (S.floor && S.floor.lights || []).filter(l => l.lit).length;
    V.hubFx = []; hubFx(V, 'lamps', 1600, { n: Math.min(8, lit) }); V.hubLamps = Math.min(8, lit);
    if (lit > 0 && !S.floor.lampPaid) { S.floor.lampPaid = true; S.inv.echo += lit * 5; V.ui.hub.msg = '灯火増し：灯した灯火 ' + lit + ' つ → 残響+' + lit * 5; }
    // 精算（設計02の1章）：天秤の予告を確定する。体力は周の始めに戻す
    S.balance.value = Math.max(-100, Math.min(100, S.balance.value + S.balance.pending));
    S.balance.pending = 0;
    p.hp = p.hpMax;
    // 通常初周のみ、空の薬袋を補充。拠点を開き直しても増えない。
    if(S.difficulty==='normal' && (S.cycle||1)===1 && !S.inv.items.i01)S.inv.items.i01=1;
    S.flags = S.flags || {};
    if (V.hubNote) { V.ui.hub.msg = V.hubNote; V.hubNote = null; }
    else if (defOpen(S) && !S.flags.defIntro) { S.flags.defIntro = true; S.flags.hubIntro = true; V.ui.hub.msg = '④封護が開いた：右の「封護」で守る → 右下の「出発」で①へ'; }
    else if (!S.flags.hubIntro && !V.ui.hub.msg) { S.flags.hubIntro = true; V.ui.hub.msg = '③視察の扉で先の部屋を下見 → ここで札を組む → 右下で出発'; } /* 改善提案4：初回の拠点で次の手順を一度だけ（2026-12-21） */
    S.where = 'hub'; // 続きからは拠点で
    if (EG.TALK) EG.TALK.check(V, 'hub'); // 拠点の会話（data/story.js）
    EG.save.write(S);
  };
  // 道のり（段6）：この章の層と章の主。拠点の左上に出す
  M2.route = function (S) {
    const n = EG.CONST.FLOORS_PER_CHAPTER, done = (S.bossDone || {})[S.chapter];
    const cleared=S.floorNo-(S.retry?1:0);
    let t = '道のり ';
    for (let i = 1; i <= n; i++) t += i <= cleared ? '■' : '□';
    t += done ? ' ■章の主' : ' □章の主';
    return t;
  };
  function lists(V) { const p = V.S.player; return { deck: EG.deckGroups(p).sort(sortCard), side: EG.sideboard(p).sort(sortCard) }; }
  function sortCard(a, b) {
    const A = EG.CARDS[a.id], B = EG.CARDS[b.id];
    const ea = A.el || '', eb = B.el || '';
    return ea === eb ? (A.rarity - B.rarity || a.id.localeCompare(b.id)) : ea.localeCompare(eb);
  }
  function moveSel(V) {
    const h = V.ui.hub, L = lists(V), p = V.S.player;
    const list = L[h.focus]; const e = list[h.i];
    if (!e) return;
    const before={list:p.deckList.slice(),rebound:V.S.rebound};
    if (h.focus === 'deck') {
      if (!EG.deckRemove(p, e.id)) { h.msg = 'デッキは' + EG.CONST.DECK_MIN + '枚より減らせない'; return; }
      h.msg = EG.CARDS[e.id].name + 'を手持ちへ';
    } else {
      if (!EG.deckAdd(p, e.id)) { h.msg = 'デッキは' + EG.CONST.DECK_MAX + '枚まで'; return; }
      h.msg = EG.CARDS[e.id].name + 'をデッキへ';
    }
    const n = lists(V)[h.focus].length; if (h.i >= n) h.i = Math.max(0, n - 1);
    hubFx(V, 'bind', 700, { to: h.focus === 'deck' ? 'side' : 'deck' }); // 譜面の綴じ直し（#77）：組み替えて出発すると、次の層の最初の再調律が手番を使わない
    (h.undo ||= []).push(before);
    V.S.rebound = true;
    EG.save.write(V.S);
  }
  // 拠点の演出（画面の座標。drawHub の時刻で進む）
  function hubFx(V, kind, life, o) { (V.hubFx = V.hubFx || []).push(Object.assign({ kind, life, t0: null }, o || {})); }
  function useFac(V) {
    const h = V.ui.hub, f = EG.FACILITIES[h.fi];
    const r = EG.useFacility(V.S, f.key, h.target);
    h.msg = h.facResult = r.msg;
    if (r.ok) { h.undo=[]; hubFx(V, f.key, 1400, {}); EG.save.write(V.S); }
  }
  M2.hubCommand = function (V, cmd) {
    const h = V.ui.hub, L = lists(V);
    if (!h.check && !h.panel && cmd.c==='wait') {
      const prev=h.undo?.pop();
      if(!prev) {h.msg='この拠点で戻せる編集はない';return;}
      V.S.player.deckList=prev.list; V.S.rebound=prev.rebound;
      h.focus='deck';h.i=0;h.scroll={deck:0,side:0};h.target=lists(V).deck[0]?.id||null;
      h.msg='札の移動を一手戻した'; EG.save.write(V.S);return;
    }
    if (h.check) { if (cmd.c === 'check' || cmd.c === 'ok') M2.testDraw(V); else h.check = null; return; } // 点検中：T・決定で引き直し、ほかで閉じる
    if (cmd.c === 'check') { M2.testDraw(V); return; }
    if (h.panel) { // 施設の一覧
      const cycleTarget=delta=>{
        const ids=[...new Set([...L.deck,...L.side].map(e=>e.id))];
        if(ids.length)h.target=ids[(ids.indexOf(h.target)+delta+ids.length)%ids.length];
        h.facResult='';
      };
      if(cmd.c==='dir'&&cmd.dx){cycleTarget(cmd.dx);return;}
      if(cmd.c==='tap'&&inR(PANEL,cmd.x,cmd.y)&&cmd.y<PANEL.y+38){cycleTarget(cmd.x<PANEL.x+100?-1:1);return;}
      const n = EG.FACILITIES.length;
      if (cmd.c === 'dir' && cmd.dy) {h.fi = (h.fi + cmd.dy + n) % n;h.facResult='';}
      if (cmd.c === 'ok') useFac(V);
      if (cmd.c === 'cancel') h.panel = false;
      if (cmd.c === 'tap') {
        if (!inR(PANEL, cmd.x, cmd.y)) { h.panel = false; return; }
        const i = Math.floor((cmd.y - PANEL.y - 38) / PROW);
        if (i >= 0 && i < n) { if (h.fi === i || EG.input.device === 'touch') { h.fi = i; useFac(V); } else h.fi = i; }
      }
      return;
    }
    if (cmd.c === 'dir') {
      if (cmd.dx < 0) { h.focus = 'deck'; h.i = Math.min(h.i, Math.max(0, L.deck.length-1)); }
      if (cmd.dx > 0) { h.focus = (h.focus === 'go' || h.focus === 'fac' || h.focus === 'def') ? h.focus : 'side'; h.i = Math.min(h.i, Math.max(0, L.side.length - 1)); }
      if (cmd.dy) {
        if (h.focus === 'go') { if (cmd.dy < 0) h.focus = 'fac'; return; }
        if (h.focus === 'fac') { if (cmd.dy < 0) { if (defOpen(V.S)) h.focus = 'def'; else { h.focus = 'deck'; h.i = Math.max(0, L.deck.length - 1); } } else h.focus = 'go'; return; }
        if (h.focus === 'def') { if (cmd.dy < 0) { h.focus = 'deck'; h.i = Math.max(0, L.deck.length - 1); } else h.focus = 'fac'; return; }
        const n = L[h.focus].length;
        h.i += cmd.dy;
        if (h.i >= n) { h.focus = defOpen(V.S) ? 'def' : 'fac'; h.i = 0; }
        if (h.i < 0) h.i = 0;
      }
      const lst = LIST[h.focus];
      const cur = L[h.focus] && L[h.focus][h.i]; if (cur) h.target = cur.id;
      if (lst) { const s = h.scroll; if (h.i < s[h.focus]) s[h.focus] = h.i; if (h.i >= s[h.focus] + lst.rows) s[h.focus] = h.i - lst.rows + 1; }
      return;
    }
    if (cmd.c === 'ok') { if (h.focus === 'go') return EG.M1.depart(); if (h.focus === 'fac') { h.panel = true; return; } if (h.focus === 'def') { if (defReady(V.S)) EG.M4.open(V); else h.msg = defOpen(V.S) ? 'この層の封護は終えた' : '封護の部屋は2章から'; return; } return moveSel(V); }
    if (cmd.c === 'cancel') { h.focus = 'go'; return; }
    if (cmd.c === 'tap') {
      if (inR(GO, cmd.x, cmd.y)) return EG.M1.depart();
      if (inR(FAC, cmd.x, cmd.y)) { h.focus = 'fac'; h.panel = true; return; }
      if (defOpen(V.S) && inR(DEF, cmd.x, cmd.y)) { h.focus = 'def'; return EG.M2.hubCommand(V, { c: 'ok' }); }
      for (const k of ['deck', 'side']) {
        const lst = LIST[k];
        if (cmd.x >= lst.x && cmd.x < lst.x + lst.w && cmd.y >= lst.y && cmd.y < lst.y + lst.rows * ROW) {
          const i = h.scroll[k] + Math.floor((cmd.y - lst.y) / ROW);
          if (i < L[k].length) { h.target = L[k][i].id; if (h.focus === k && h.i === i || EG.input.device === 'touch') { h.focus = k; h.i = i; moveSel(V); } else { h.focus = k; h.i = i; } }
          return;
        }
      }
      // 一覧の上下の矢印（スクロール）
      for (const k of ['deck', 'side']) {
        const lst = LIST[k];
        if (cmd.x >= lst.x && cmd.x < lst.x + lst.w) {
          if (cmd.y >= lst.y - 14 && cmd.y < lst.y) h.scroll[k] = Math.max(0, h.scroll[k] - 3);
          if (cmd.y >= lst.y + lst.rows * ROW && cmd.y < lst.y + lst.rows * ROW + 12) h.scroll[k] = Math.min(Math.max(0, L[k].length - lst.rows), h.scroll[k] + 3);
        }
      }
    }
  };

  M2.drawHub = function (ctx, V, time) {
    const S = V.S, p = S.player, h = V.ui.hub, L = lists(V);
    ctx.fillStyle = '#050407'; ctx.fillRect(0, 0, LW, LH);
    if (EG.SPR && EG.SPR.draw(ctx, 'hub_bg', '天秤の間', 0, 0)) { // Codex の第3便。灯火台の炎は灯した数だけ（下端中央の座標は納品メモ）
      ctx.fillStyle = 'rgba(4,16,24,0.55)'; ctx.fillRect(0, 0, LW, 224);
      const n = V.hubLamps || 0;
      HUB_LAMPS.forEach(([x, y], i) => { if (i >= n) return; const f = Math.floor(time / 110 + i) % 3; ctx.fillStyle = '#ff6a1a'; ctx.fillRect(x - 2, y - 6 - f, 4, 6 + f); ctx.fillStyle = '#ffd24a'; ctx.fillRect(x - 1, y - 4 - f, 2, 4); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,150,60,0.18)'; ctx.beginPath(); ctx.arc(x, y - 4, 10, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; });
    } else {
    const g = ctx.createRadialGradient(LW / 2, 20, 10, LW / 2, 20, 300);
    g.addColorStop(0, 'rgba(110,70,30,0.30)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, LW, LH);
    }
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px ' + FONT; ctx.fillStyle = '#e8d0a0'; ctx.fillText('天秤の間　／　刻板の調律', 12, 18);
    ctx.font = 'bold 9px ' + FONT; ctx.fillStyle='#98d8ca';ctx.fillText('◆ '+(S.cycle||1)+'周目　　刻印 '+Object.keys(S.seals||{}).length+'/10',205,18);
    // 天秤（左＝侵食、右＝保存）
    const bv = S.balance.value, tilt = Math.max(-1, Math.min(1, bv / 60)) * 5;
    const bx = 400, by = 16;
    ctx.strokeStyle = '#8a7040'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(bx, by - 8); ctx.lineTo(bx, by + 10); ctx.moveTo(bx - 26, by + tilt); ctx.lineTo(bx + 26, by - tilt); ctx.stroke();
    ctx.fillStyle = '#5a2a30'; ctx.fillRect(bx - 32, by + tilt + 1, 12, 3);
    ctx.fillStyle = '#c8a040'; ctx.fillRect(bx + 20, by - tilt + 1, 12, 3);
    { const ends = ['erode', 'even', 'free'].filter(k => (S.endings || {})[k]), col = { erode: '#c04050', even: '#e8e0d0', free: '#ffd24a' }; // 見た結末の印を天秤の頂へ（Gemini 案933）
      ends.forEach((k, i) => { const ex = bx - (ends.length - 1) * 3 + i * 6; ctx.fillStyle = col[k]; ctx.beginPath(); ctx.moveTo(ex, by - 14); ctx.lineTo(ex + 2.5, by - 11); ctx.lineTo(ex, by - 8); ctx.lineTo(ex - 2.5, by - 11); ctx.closePath(); ctx.fill(); }); }
    ctx.font = '8px ' + FONT; ctx.fillStyle = '#9a8a70'; ctx.textAlign = 'center';
    ctx.fillText((bv > 0 ? '侵食へ ' : bv < 0 ? '保存へ ' : '均衡 ') + Math.abs(bv).toFixed(1), bx + 50, by + 3);
    ctx.textAlign = 'left';
    // 一覧2つ
    const thin = p.deckList.length <= EG.CONST.THIN_DECK;
    drawList(ctx, 'deck', 'デッキ ' + p.deckList.length + '枚（' + EG.CONST.DECK_MIN + '〜' + EG.CONST.DECK_MAX + '）', L.deck, h, time, thin ? '#ffb04a' : '#c8b890');
    drawList(ctx, 'side', '手持ち（デッキの外） ' + L.side.reduce((a, e) => a + e.n, 0) + '枚', L.side, h, time, '#c8b890');
    // 選んでいる札の説明
    const sel = L[h.focus] && L[h.focus][h.i];
    ctx.fillStyle = 'rgba(11,24,32,0.94)'; ctx.fillRect(12, 200, 310, 62);
    if (sel) {
      const c = EG.CARDS[sel.id];
      const cell=EG.SPR?.cardCell(sel.id);
      if(cell)EG.SPR.drawPart(ctx,cell[0],cell[1],0,0,48,64,282,202,36,48);
      ctx.font = 'bold 10px ' + FONT; ctx.fillStyle = c.el ? EG.ELEM[c.el].color : '#eadcc0'; ctx.fillText(c.name, 18, 214,80);
      ctx.font = '8px ' + FONT; ctx.fillStyle = '#8a7a60'; ctx.fillText((c.el ? EG.ELEM[c.el].name + '・' : '') + (ROLE_NAME[c.role] || '') + '・格' + c.rarity + '・行動' + c.ap, 100, 214,172);
      ctx.font = '9px ' + FONT; ctx.fillStyle = '#c8bca8'; wrap(ctx, c.desc, 18, 227, 230, 10, 2);
      if (EG.drawShapeIcon) EG.drawShapeIcon(ctx, c, 263, 229, 3); /* 範囲の図 */
    }
    ctx.font = '8px ' + FONT; ctx.fillStyle = thin ? '#ffb04a' : '#afbdc4';
    ctx.fillText(h.undo?.length?'待つで札の移動を一手戻す　残り'+h.undo.length+'手':thin ? '13枚以下：よく回るが、再調律で3手番止まる' : '14枚以上：再調律は2手番。厚いほど、狙う札が来にくい', 18, 258);
    // 出発
    const goSel = h.focus === 'go';
    ctx.fillStyle = goSel ? '#ffdf9d' : '#d3b277'; ctx.fillRect(GO.x, GO.y, GO.w, GO.h);
    ctx.strokeStyle = goSel ? '#ffd24a' : '#6a5030'; ctx.strokeRect(GO.x + 0.5, GO.y + 0.5, GO.w - 1, GO.h - 1);
    ctx.textAlign = 'center'; ctx.font = 'bold 11px ' + FONT; ctx.fillStyle = '#e8d0a0';
    const di = M2.departInfo(S);
    ctx.fillStyle = di.boss ? '#522723' : '#14202a'; ctx.fillText('出発：' + di.label, GO.x + GO.w / 2, di.note ? GO.y + 10 : GO.y + 15);
    if (di.note) { ctx.font = '7px ' + FONT; ctx.fillStyle = '#253235'; ctx.fillText(di.note, GO.x + GO.w / 2, GO.y + 19); } // ボタンの中に2行で（上は施設のボタンに隠れる）
    ctx.textAlign = 'left'; ctx.font = (h.msg ? 'bold 9px ' : '8px ') + FONT; ctx.fillStyle = h.msg ? '#ffd88a' : '#8a7a60'; // 施設のボタンに隠れていたので、左下へ（段6）
    ctx.fillText(h.msg || (S.retry && S.finale?'決闘から再開　主の体力'+(S.finale.def?'−10%':'+10%')+(S.finale.breach?'　むき出し'+EG.breachRounds(S)+'R':'　むき出しなし'):'') || (EG.input.device === 'touch' ? '札を叩くと、もう一方へ移る' : EG.input.device === 'pad' ? '左右で一覧を切替・Aで移す・Bで出発へ・セレクトで点検' : '←→で一覧・↑↓で選ぶ・Zで移す・Xで出発へ・Tで点検'), 18, 247, 258);
    ctx.textAlign = 'left';
    const stage=M2.unfinishedEnding(S)?'最終戦':S.floorNo>EG.CONST.FLOORS_PER_CHAPTER?'章の主':'第'+S.floorNo+'層';
    const result=M2.unfinishedEnding(S)?'勝利':S.retry?'に再挑戦':S.floorNo>EG.CONST.FLOORS_PER_CHAPTER?'を撃破':'を踏破';
    ctx.fillStyle = '#9fd0ff'; ctx.font = '9px ' + FONT;
    ctx.fillText('残響 ' + S.inv.echo + '　体力 ' + p.hp + '/' + p.hpMax + '　薬 '+(S.inv.items.i01||0)+'　第' + S.chapter + '章 ' + stage + result + '　' + M2.route(S), 12, 33, 354);
    // 施設のボタン
    const facSel = h.focus === 'fac';
    ctx.fillStyle = facSel ? '#2d5059' : '#10202a'; ctx.fillRect(FAC.x, FAC.y, FAC.w, FAC.h);
    ctx.strokeStyle = facSel ? '#9fd0ff' : '#3a4050'; ctx.strokeRect(FAC.x + 0.5, FAC.y + 0.5, FAC.w - 1, FAC.h - 1);
    ctx.textAlign = 'center'; ctx.font = 'bold 10px ' + FONT; ctx.fillStyle = '#c8d8f0'; ctx.fillText('施設（残響を使う）', FAC.x + FAC.w / 2, FAC.y + 15); ctx.textAlign = 'left';
    if (defOpen(S)) { // ④封護のボタン
      const dSel = h.focus === 'def', ready = defReady(S);
      ctx.fillStyle = dSel ? '#603533' : '#241d22'; ctx.fillRect(DEF.x, DEF.y, DEF.w, DEF.h);
      ctx.strokeStyle = dSel ? '#ff8a6a' : '#5a3030'; ctx.strokeRect(DEF.x + 0.5, DEF.y + 0.5, DEF.w - 1, DEF.h - 1);
      ctx.textAlign = 'center'; ctx.font = 'bold 10px ' + FONT; ctx.fillStyle = ready ? '#ffc0a8' : '#6a5050'; ctx.fillText(ready ? '封護（冒険者を迎え撃つ）' : '封護（この層は済み）', DEF.x + DEF.w / 2, DEF.y + 15); ctx.textAlign = 'left';
    }
    if (h.panel) drawPanel(ctx, V, time);
    drawHubFx(ctx, V, time);
    if (h.check) drawCheck(ctx, V, time);
  };

  // デッキの点検（Gemini 改良案 640 試し引き・632 枚数の目安・715 やり残し）。見た目だけで、本番の山札は動かさない
  M2.testDraw = function (V) {
    const h = V.ui.hub, list = V.S.player.deckList.slice();
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } // 見本なので本番の乱数は使わない
    h.check = { hand: list.slice(0, 5), n: (h.check ? h.check.n : 0) + 1 };
  };
  function drawCheck(ctx, V, time) {
    const S = V.S, p = S.player, h = V.ui.hub, x0 = 30, y0 = 40, w = 420, hh = 176;
    ctx.fillStyle = 'rgba(6,5,9,0.95)'; ctx.fillRect(x0, y0, w, hh); ctx.strokeStyle = '#7a6a50'; ctx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, hh - 1);
    ctx.textAlign = 'left'; ctx.font = 'bold 11px ' + FONT; ctx.fillStyle = '#e8d0a0'; ctx.fillText('デッキの点検 ── 試し引き ' + h.check.n + '回目', x0 + 10, y0 + 15);
    // 試し引き5枚
    h.check.hand.forEach((id, i) => { const c = EG.CARDS[id]; if (!c) return; const bx = x0 + 10 + i * 81, by = y0 + 22;
      ctx.fillStyle = '#1a1518'; ctx.fillRect(bx, by, 77, 34); ctx.strokeStyle = c.el ? EG.ELEM[c.el].color : '#6a5a4a'; ctx.strokeRect(bx + 0.5, by + 0.5, 76, 33);
      ctx.font = 'bold 9px ' + FONT; ctx.fillStyle = c.el ? EG.ELEM[c.el].color : '#e8dcc8'; ctx.fillText(c.name, bx + 4, by + 12, 70);
      ctx.font = '7px ' + FONT; ctx.fillStyle = '#9a8e80'; ctx.fillText((ROLE_NAME[c.role] || (c.power ? '攻め' : '補助')) + (c.el ? '・' + EG.ELEM[c.el].name : ''), bx + 4, by + 24);
      if (EG.drawShapeIcon) EG.drawShapeIcon(ctx, c, bx + 66, by + 24, 3);
    });
    // 枚数の目安（案632）
    const n = p.deckList.length, mn = EG.CONST.DECK_MIN, mx = EG.CONST.DECK_MAX, gx = x0 + 10, gy = y0 + 72, gw = 200;
    ctx.font = '9px ' + FONT; ctx.fillStyle = '#c8b890'; ctx.fillText('枚数 ' + n + '（' + mn + '〜' + mx + '）', gx, gy - 3);
    ctx.fillStyle = '#2a2228'; ctx.fillRect(gx, gy, gw, 6);
    const px = (v) => gx + gw * (v - mn) / (mx - mn);
    ctx.fillStyle = 'rgba(255,176,74,0.35)'; ctx.fillRect(gx, gy, px(EG.CONST.THIN_DECK + 0.5) - gx, 6); // 薄い（よく回るが再調律が長い）
    ctx.fillStyle = 'rgba(120,200,120,0.35)'; ctx.fillRect(px(14), gy, px(17) - px(14), 6); // ちょうど良い目安
    ctx.fillStyle = '#ffd24a'; ctx.fillRect(Math.round(px(Math.max(mn, Math.min(mx, n)))) - 1, gy - 2, 3, 10);
    ctx.font = '7px ' + FONT; ctx.fillStyle = '#8a7a60'; ctx.fillText('橙＝薄い（よく回る・再調律3手番）　緑＝目安14〜17', gx, gy + 15);
    // 内訳：属性と役割
    const cnt = (f) => { const m = {}; for (const id of p.deckList) { const c = EG.CARDS[id]; if (!c) continue; const k = f(c); m[k] = (m[k] || 0) + 1; } return m; };
    const els = cnt(c => c.el || '無'), roles = cnt(c => ROLE_NAME[c.role] || (c.power ? '攻め' : '補助'));
    ctx.font = '9px ' + FONT; let yy = y0 + 104;
    ctx.fillStyle = '#c8b890'; ctx.fillText('属性', gx, yy); let xx = gx + 30;
    for (const k in els) { const nm = k === '無' ? '無' : EG.ELEM[k].name; ctx.fillStyle = k === '無' ? '#c8bca8' : EG.ELEM[k].color; const s = nm + els[k]; ctx.fillText(s, xx, yy); xx += ctx.measureText(s).width + 8; }
    yy += 14; ctx.fillStyle = '#c8b890'; ctx.fillText('役割', gx, yy); xx = gx + 30;
    for (const k in roles) { ctx.fillStyle = '#d8c8a8'; const s = k + roles[k]; ctx.fillText(s, xx, yy); xx += ctx.measureText(s).width + 8; }
    const def = (roles['守り'] || 0), fire = els.fire || 0, oil = p.deckList.filter(id => /油/.test((EG.CARDS[id] || {}).name || '')).length;
    const tips = [];
    if (def === 0) tips.push('守りの札が無い：章の主の部屋全体の技を半分にできない');
    if (oil && !fire) tips.push('油はあるが炎が無い：連鎖が起こせない');
    if (n <= EG.CONST.THIN_DECK) tips.push('薄いデッキ：山札が尽きると3手番動けない');
    // やり残し（案715）
    if (defReady(S)) tips.push('やり残し：この層の封護（冒険者を迎え撃つ）がまだ');
    const cheap = EG.FACILITIES.filter(f => f.cost && S.inv.echo >= f.cost).length; if (cheap) tips.push('残響 ' + S.inv.echo + '：使える施設が' + cheap + 'つある');
    yy += 16; ctx.font = '8px ' + FONT;
    (tips.length ? tips : ['気になる点は無い']).slice(0, 4).forEach((t, i) => { ctx.fillStyle = tips.length ? '#ffc890' : '#8ac88a'; ctx.fillText('・' + t, gx, yy + i * 11); });
    ctx.fillStyle = '#8a7a60'; ctx.font = '8px ' + FONT; ctx.fillText('T・決定で引き直す　ほかのキーで閉じる（本番の山札は動かない）', x0 + 10, y0 + hh - 6);
  }

  // 施設の一覧
  function drawPanel(ctx, V, time) {
    const S = V.S, h = V.ui.hub, P = PANEL;
    ctx.fillStyle = 'rgba(6,5,9,0.96)'; ctx.fillRect(P.x, P.y, P.w, P.h);
    ctx.strokeStyle = '#4a5068'; ctx.strokeRect(P.x + 0.5, P.y + 0.5, P.w - 1, P.h - 1);
    ctx.font = 'bold 11px ' + FONT; ctx.fillStyle = '#c8d8f0'; ctx.fillText('施設 ── 残響 ' + S.inv.echo, P.x + 10, P.y + 16);
    if(h.facResult){ctx.font='bold 9px '+FONT;ctx.fillStyle='#ffce83';ctx.fillText(h.facResult,P.x+142,P.y+16,246);}
    ctx.font = '9px ' + FONT; ctx.fillStyle = '#a9e3dd'; ctx.fillText('← 対象札 →  ' + (h.target ? EG.CARDS[h.target].name : '（一覧で選んだ札）') + '　' + (EG.input.device === 'touch' ? 'ここで札を変更・外で閉じる' : '左右で札変更　上下で施設　決定で使用　取消で閉じる'), P.x + 10, P.y + 30);
    EG.FACILITIES.forEach((f, i) => {
      const y = P.y + 38 + i * PROW, sel = h.fi === i, can = S.inv.echo >= f.cost;
      if (sel) { ctx.fillStyle = 'rgba(160,200,255,' + (0.14 + 0.06 * Math.sin(time / 200)) + ')'; ctx.fillRect(P.x + 4, y, P.w - 8, PROW - 1); }
      const icon = EG.SPR && EG.SPR.drawPart(ctx, 'facilities', f.name, 0, 0, 24, 24, P.x + 8, y, 20, 20); // 施設の印（第3便）
      ctx.font = 'bold 10px ' + FONT; ctx.fillStyle = can ? '#e8dcc8' : '#5a5048'; ctx.fillText(f.name, P.x + (icon ? 32 : 12), y + 13);
      ctx.font = '9px ' + FONT; ctx.fillStyle = can ? '#9fd0ff' : '#4a5060'; ctx.fillText(f.cost ? '残響 ' + f.cost : '無料', P.x + 112, y + 13);
      ctx.font = '8px ' + FONT; ctx.fillStyle = can ? '#a89c88' : '#4a4440'; ctx.fillText(f.desc + (f.key === 'brand' && h.target && (S.player.engraved || {})[h.target] ? '（いま' + S.player.engraved[h.target] + '段）' : ''), P.x + 158, y + 13);
    });
  }

  // 拠点の演出（案100 #71〜80）。中央に小さな舞台を出して、施設ごとの動きを見せる
  function drawHubFx(ctx, V, time) {
    const L = V.hubFx || []; if (!L.length) return;
    for (const f of L) if (f.t0 == null) f.t0 = time;
    V.hubFx = L.filter(f => time - f.t0 < f.life);
    for (const f of V.hubFx) {
      const age = time - f.t0, k = age / f.life, fade = k < 0.85 ? 1 : (1 - k) / 0.15, cx = 240, cy = 120;
      const R = (s) => { const x = Math.sin(s * 127.1 + f.t0) * 43758.5453; return x - Math.floor(x); };
      if (f.kind === 'lamps' && EG.SPR && EG.SPR.ready.hub_bg) { for (let i = 0; i < Math.min(f.n, 8); i++) { if (age < i * 140 || age > i * 140 + 400) continue; const [x, y] = HUB_LAMPS[i]; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,220,140,' + (1 - (age - i * 140) / 400).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(x, y - 4, 14, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; } continue; } // 背景の灯火台に順に火が点る瞬間の光
      if (f.kind === 'lamps') { // 灯火増し：上の芯に順に火が点る
        for (let i = 0; i < 8; i++) { const x = 70 + i * 48, lit = i < f.n && age > i * 140; ctx.fillStyle = '#3a3028'; ctx.fillRect(x, 40, 3, 7); if (lit) { const fl = Math.floor(time / 90 + i) % 2; ctx.fillStyle = 'rgba(255,154,42,' + (0.9 * fade) + ')'; ctx.fillRect(x - 1, 35 + fl, 5, 5); ctx.fillStyle = 'rgba(255,224,138,' + fade + ')'; ctx.fillRect(x, 37 + fl, 3, 2); const g = ctx.createRadialGradient(x + 1, 38, 1, x + 1, 38, 18); g.addColorStop(0, 'rgba(255,170,60,' + 0.35 * fade + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - 18, 20, 38, 38); } }
        continue;
      }
      if (f.kind === 'bind') { // 譜面の綴じ直し：札が束ねられ、糸が走る
        for (let i = 0; i < 3; i++) { const x = cx - 30 + i * 30 * (1 - Math.min(1, k * 2)), y = cy + 60; ctx.fillStyle = 'rgba(40,32,24,' + fade + ')'; ctx.fillRect(x - 8, y - 11, 16, 22); ctx.strokeStyle = 'rgba(200,180,140,' + fade + ')'; ctx.strokeRect(x - 7.5, y - 10.5, 15, 21); }
        if (k > 0.4) { ctx.fillStyle = 'rgba(255,240,200,' + fade + ')'; ctx.fillRect(cx - 9, cy + 60 - 10 + (k - 0.4) * 30, 18, 1); }
        continue;
      }
      ctx.fillStyle = 'rgba(0,0,0,' + 0.55 * fade + ')'; ctx.fillRect(cx - 70, cy - 50, 140, 100);
      ctx.strokeStyle = 'rgba(120,110,90,' + 0.6 * fade + ')'; ctx.strokeRect(cx - 69.5, cy - 49.5, 139, 99);
      const A = (a) => Math.max(0, Math.min(1, a)) * fade;
      switch (f.kind) {
        case 'plate': { // 皿鳴り：皿が交互に沈み、青白い残響がこぼれる
          const tilt = Math.sin(age / 130) * 10 * (1 - k);
          ctx.strokeStyle = 'rgba(200,160,64,' + A(1) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy - 30); ctx.lineTo(cx, cy + 20); ctx.moveTo(cx - 40, cy - 20 + tilt); ctx.lineTo(cx + 40, cy - 20 - tilt); ctx.stroke(); ctx.lineWidth = 1;
          ctx.fillStyle = 'rgba(200,160,64,' + A(1) + ')'; ctx.fillRect(cx - 50, cy - 12 + tilt, 20, 3); ctx.fillRect(cx + 30, cy - 12 - tilt, 20, 3);
          for (let i = 0; i < 18; i++) { const t = (age / 700 + R(i)) % 1, side = i % 2 ? 1 : -1; ctx.fillStyle = 'rgba(159,230,255,' + A(1 - t) + ')'; ctx.fillRect(cx + side * 40 + (R(i + 9) - 0.5) * 14, cy - 8 + t * 40, 2, 2); }
          break;
        }
        case 'brand': { // 刻板の焼印：白い札に橙の針が落ち、文字が浮かぶ
          ctx.fillStyle = 'rgba(232,224,200,' + A(1) + ')'; ctx.fillRect(cx - 20, cy - 28, 40, 56);
          const ny = cy - 50 + Math.min(1, k * 3) * 30; ctx.fillStyle = 'rgba(255,106,26,' + A(1) + ')'; ctx.fillRect(cx - 1, ny - 20, 3, 20);
          if (k > 0.33) { for (let i = 0; i < 5; i++) { ctx.fillStyle = 'rgba(255,140,40,' + A((k - 0.33) * 3 - i * 0.15) + ')'; ctx.fillRect(cx - 12 + (i % 2) * 4, cy - 16 + i * 7, 20 - (i % 3) * 4, 2); } const g = ctx.createRadialGradient(cx, cy - 8, 1, cx, cy - 8, 26); g.addColorStop(0, 'rgba(255,170,60,' + A(0.5) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(cx - 30, cy - 40, 60, 60); }
          break;
        }
        case 'wash': { // 鎖の洗浄：錆びた輪が水に浸かり、銀に澄む
          ctx.fillStyle = 'rgba(42,90,160,' + A(0.8) + ')'; ctx.fillRect(cx - 50, cy + 5, 100, 30);
          const dip = Math.min(1, k * 2.5) * 22, silver = Math.max(0, (k - 0.45) * 2);
          for (let i = 0; i < 4; i++) { const r = Math.round(140 + 60 * silver), g = Math.round(80 + 120 * silver), b = Math.round(40 + 170 * silver); ctx.strokeStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + A(1) + ')'; ctx.lineWidth = 2; ctx.strokeRect(cx - 28 + i * 14, cy - 20 + dip + (i % 2) * 3, 10, 7); }
          ctx.lineWidth = 1; for (let i = 0; i < 8; i++) { const t = (age / 500 + R(i)) % 1; ctx.fillStyle = 'rgba(159,216,255,' + A(1 - t) + ')'; ctx.fillRect(cx - 30 + R(i + 3) * 60, cy + 5 - t * 14, 1, 2); }
          break;
        }
        case 'weigh': { // 記憶の秤量：針が振れ、止まった側が光る
          const a = Math.sin(age / 90) * (1 - Math.min(1, k * 1.6)) * 1.2 + 0.5;
          ctx.strokeStyle = 'rgba(200,160,64,' + A(1) + ')'; ctx.beginPath(); ctx.arc(cx, cy + 20, 40, Math.PI, 0); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,240,200,' + A(1) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy + 20); ctx.lineTo(cx + Math.sin(a) * 36, cy + 20 - Math.cos(a) * 36); ctx.stroke(); ctx.lineWidth = 1;
          if (k > 0.6) { const g = ctx.createRadialGradient(cx + 30, cy - 4, 1, cx + 30, cy - 4, 22); g.addColorStop(0, 'rgba(255,210,74,' + A(0.6) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(cx, cy - 30, 60, 50); }
          break;
        }
        case 'crystal': { // 残響の結晶：青白い粒が集まり、小さな菱形になる
          for (let i = 0; i < 24; i++) { const a = R(i) * 6.28, d = 50 * (1 - Math.min(1, k * 1.5)); ctx.fillStyle = 'rgba(159,230,255,' + A(1) + ')'; ctx.fillRect(cx + Math.cos(a) * d * (0.5 + R(i + 5)), cy + Math.sin(a) * d * (0.5 + R(i + 7)), 2, 2); }
          if (k > 0.6) { const s = Math.min(1, (k - 0.6) * 4) * 10; ctx.fillStyle = 'rgba(74,163,255,' + A(1) + ')'; ctx.beginPath(); ctx.moveTo(cx, cy - s * 1.4); ctx.lineTo(cx + s, cy); ctx.lineTo(cx, cy + s * 1.4); ctx.lineTo(cx - s, cy); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(232,246,255,' + A(1) + ')'; ctx.fillRect(cx - 1, cy - s * 0.8, 2, s * 0.6); }
          break;
        }
        case 'tube': { // 硝子管の抽出：管に青白い光が満ち、泡が昇る
          ctx.strokeStyle = 'rgba(200,220,240,' + A(0.9) + ')'; ctx.strokeRect(cx - 9.5, cy - 40.5, 19, 76);
          const lv = Math.min(1, k * 1.5) * 72; ctx.fillStyle = 'rgba(74,163,255,' + A(0.7) + ')'; ctx.fillRect(cx - 8, cy + 34 - lv, 16, lv);
          for (let i = 0; i < 10; i++) { const t = (age / 600 + R(i)) % 1; ctx.fillStyle = 'rgba(232,246,255,' + A(1 - t) + ')'; ctx.fillRect(cx - 6 + R(i + 2) * 12, cy + 32 - t * lv, 2, 2); }
          if (k > 0.7) { ctx.fillStyle = 'rgba(232,224,200,' + A((k - 0.7) * 4) + ')'; ctx.fillRect(cx + 20, cy - 14, 16, 22); }
          break;
        }
        case 'coin': { // 古銭の打刻：真鍮の硬貨に槌が落ち、波紋が広がる
          ctx.fillStyle = 'rgba(200,160,64,' + A(1) + ')'; ctx.beginPath(); ctx.ellipse(cx, cy + 14, 18, 7, 0, 0, 6.28); ctx.fill();
          const hy = k < 0.3 ? cy - 40 + k / 0.3 * 40 : cy - 2; ctx.fillStyle = 'rgba(90,80,70,' + A(1) + ')'; ctx.fillRect(cx - 8, hy - 6, 16, 8); ctx.fillRect(cx - 1, hy - 26, 3, 20);
          if (k > 0.3) for (let i = 0; i < 3; i++) { const r = (k - 0.3) * 80 - i * 10; if (r > 0) { ctx.strokeStyle = 'rgba(255,210,74,' + A(1 - r / 60) + ')'; ctx.beginPath(); ctx.ellipse(cx, cy + 14, 18 + r, 7 + r * 0.4, 0, 0, 6.28); ctx.stroke(); } }
          break;
        }
        case 'silence': { // 静寂の儀：天秤が水平に止まり、残響が縮んで消える
          const tilt = Math.sin(age / 120) * 12 * Math.max(0, 1 - k * 2);
          ctx.strokeStyle = 'rgba(200,160,64,' + A(1) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy - 30); ctx.lineTo(cx, cy + 20); ctx.moveTo(cx - 40, cy - 20 + tilt); ctx.lineTo(cx + 40, cy - 20 - tilt); ctx.stroke(); ctx.lineWidth = 1;
          for (let i = 0; i < 20; i++) { const a = R(i) * 6.28, d = 10 + 40 * Math.max(0, 1 - k * 1.3); ctx.fillStyle = 'rgba(159,230,255,' + A(1 - k) + ')'; ctx.fillRect(cx + Math.cos(a) * d, cy - 10 + Math.sin(a) * d * 0.6, 2, 2); }
          break;
        }
      }
    }
  }

  function drawList(ctx, k, title, list, h, time, titleColor) {
    const lst = LIST[k], s = h.scroll[k];
    ctx.font = 'bold 10px ' + FONT; ctx.fillStyle = h.focus===k?'#ffe4b0':titleColor; ctx.fillText(title, lst.x, lst.y - 6);
    ctx.fillStyle=h.focus===k?'#ebc585':'#455258';ctx.fillRect(lst.x,lst.y-2,lst.w,1);
    ctx.fillStyle = EG.SPR && EG.SPR.ready.hub_bg ? 'rgba(8,18,27,0.86)' : '#0e0b10'; ctx.fillRect(lst.x, lst.y, lst.w, lst.rows * ROW); // 背景の灯火台が透けて見えるように
    ctx.save(); ctx.beginPath(); ctx.rect(lst.x, lst.y, lst.w, lst.rows * ROW); ctx.clip();
    for (let r = 0; r < lst.rows; r++) {
      const i = s + r, e = list[i]; if (!e) break;
      const c = EG.CARDS[e.id], y = lst.y + r * ROW;
      const sel = h.focus === k && h.i === i;
      if(sel||r%2){ctx.fillStyle=sel?'#33494b':'#ffffff08';ctx.fillRect(lst.x,y,lst.w,ROW);}
        const cell=EG.SPR?.cardCell(e.id);
        if(cell)EG.SPR.drawPart(ctx,cell[0],cell[1],4,12,40,40,lst.x+9,y+1,12,12);
      ctx.fillStyle = c.el ? EG.ELEM[c.el].color : '#6a5a4a'; ctx.fillRect(lst.x + 3, y + 3, 3, ROW - 6);
      ctx.font = '10px ' + FONT; ctx.fillStyle = sel ? '#fff0c8' : '#d8ccb8'; ctx.fillText(c.name, lst.x + 25, y + 11,85);
      ctx.font = '8px ' + FONT; ctx.fillStyle = '#b6cbce'; ctx.fillText(ROLE_NAME[c.role] || '', lst.x + 114, y + 11);
        ctx.fillStyle='#eac483';ctx.fillText('灯 '+EG.duelCost(c),lst.x+160,y+11);
      ctx.font = 'bold 9px ' + FONT; ctx.fillStyle = '#c8b890'; ctx.textAlign = 'right'; ctx.fillText('×' + e.n, lst.x + lst.w - 6, y + 11); ctx.textAlign = 'left';
    }
    ctx.restore();
    if (!list.length) { ctx.font = '9px ' + FONT; ctx.fillStyle = '#b2c5c5'; ctx.fillText('まだ控えの札はありません', lst.x + 49, lst.y + 56);
      ctx.fillStyle='#8fa7b0';ctx.fillText('デッキから外した札はここに並びます',lst.x+23,lst.y+73); }
    // スクロールの印
    ctx.fillStyle = '#6a5a4a'; ctx.font = '8px ' + FONT;
    if (s > 0) ctx.fillText('▲', lst.x + lst.w - 12, lst.y - 4);
    if (s + lst.rows < list.length) ctx.fillText('▼', lst.x + lst.w - 12, lst.y + lst.rows * ROW + 9);
  }
})();
