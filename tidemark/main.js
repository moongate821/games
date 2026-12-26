(function () {
  const TG = window.TG = window.TG || {};
  const F = TG.field, D = TG.draw, IN = TG.input, UI = TG.ui, SH = TG.shop;
  const VERSION = 'v0.16（作成中）';
  const WALK_SEC = 0.22, RUN_SEC = 0.13;
  const M = TG.MONEY;

  const cv = document.getElementById('game'), g = cv.getContext('2d');
  let S = null;
  const V = { mode: 'title', cam: { x: 0, y: 0 }, pl: { x: 0, y: 0, frame: 1 }, tween: null, toast: null, help: false, wave: 0, waveUp: false, tideShown: 1, stepCount: 0, fade: 0 };
  const LOG = [];
  const log = (s) => { LOG.push(new Date().toLocaleTimeString('ja-JP') + ' ' + s); if (LOG.length > 80) LOG.shift(); };

  // ---------- 画面の大きさ ----------
  function fit() {
    const k = Math.min(window.innerWidth / D.VW, window.innerHeight / D.VH);
    const s = k >= 1 ? Math.floor(k) : k; // 1倍以上なら整数倍
    cv.style.width = D.VW * s + 'px'; cv.style.height = D.VH * s + 'px';
  }
  window.addEventListener('resize', fit);
  IN.toLogical = (cx, cy) => { const r = cv.getBoundingClientRect(); return { x: (cx - r.left) * D.VW / r.width, y: (cy - r.top) * D.VH / r.height }; };
  IN.attachCanvas(cv);

  const say = (name, text, done) => UI.say((Array.isArray(text) ? text : [text]).map(t => [name, '', t]), done);
  const narr = (text, done) => say('語り', text, done);

  // ---------- 出来事を画面に映す ----------
  const WHY = {
    deep: 'ここでは水が多すぎる。足元が沈んでしまう。',
    shallow: 'ここでは水が足りない。',
    limit: 'これ以上は動かせない。',
    locked: '響針盤がまだ無い。',
    indoor: '家の中では、水位は動かせない。',
    boat: '舟の上では水位を変えられない。乗り場で降りてから。',
  };
  function apply(ev) {
    for (const e of ev) {
      switch (e.t) {
        case 'moved':
          V.tween = { fx: e.fx, fy: e.fy, x: e.x, y: e.y, t: 0, dur: V.run ? RUN_SEC : WALK_SEC };
          V.stepCount++;
          break;
        case 'warp':
          V.tween = null; V.pl.x = e.x; V.pl.y = e.y; sfx('splash');
          toast(e.why === 'drain' ? '排水溝をくぐって、荷揚げ場の裏に出た。' : '');
          log('warp ' + e.x + ',' + e.y);
          break;
        case 'mapChanged':
          V.tween = null; V.pl.x = e.x; V.pl.y = e.y; V.fade = 1; sfx('door');
          V.tideShown = S.tide;
          toast(TG.MAPS[e.to].name);
          log('map ' + e.from + '->' + e.to);
          break;
        case 'tide':
          V.wave = 1; V.waveUp = e.to > e.from; V.tideShown = e.to; sfx(V.waveUp ? 'tideUp' : 'tideDown');
          toast('響針盤が鳴った。' + TG.TIDE_NAMES[e.from] + ' → ' + TG.TIDE_NAMES[e.to]);
          log('tide ' + e.from + '->' + e.to);
          break;
        case 'tideRefused':
          { const tn = TG.MAPS[S.map].tideNo, under = TG.field.tileAt(TG.MAPS[S.map], S.player.x, S.player.y);
            const sink = e.why === 'deep' && S.player.lv === 1 && (under === 'mboard' ? '満潮で沈む板の上だ。乾いた板か石畳に戻ろう。' : (under === 'salt' || under === 'drain') ? '満潮で沈む塩田だ。畦の板の道に戻ろう。' : null); // 足場に合う案内（Codex の実歩行調査）
            toast(sink || (tn && tn[e.why]) || WHY[e.why] || 'いまは動かせない。'); } log('tideRefused ' + e.why); sfx('no'); // 穀倉：毒ガス・沈む畑の言葉
          break;
        case 'say':
          UI.say(e.lines);
          break;
        case 'talk':
          if (!UI.scene(S, e.on, showCard)) say(e.name, '……。');
          log('talk ' + e.on);
          break;
        case 'shop': openShopFor(e); break;
        case 'battle': startBattle(e); break;
        case 'board': case 'land':
          V.tween = { fx: e.fx, fy: e.fy, x: e.x, y: e.y, t: 0, dur: 0.3 }; sfx('splash');
          toast(e.t === 'board' ? '舟に乗った。（降りるのは杭のある乗り場で）' : '舟を降りた。');
          log(e.t + ' ' + e.x + ',' + e.y);
          break;
        case 'zanzo':
          V.ghost = 1; V.ghostHold = true; V.ghostT = 0; sfx('zanzo');
          V.ghostWait = () => UI.scene(S, e.on, () => { V.ghostHold = false; }); // 先に影を1.6秒見せてから会話
          log('zanzo');
          break;
        case 'inn':
          if (!e.front) { say(e.name, '泊まるなら、台の正面から声をかけてくれ。'); break; }
          if (!UI.scene(S, 'talk:kamome', openInn)) openInn();
          break;
      }
    }
  }
  function toast(text) { if (text) V.toast = { text, t: 2.4 }; }
  const sfx = (n, d) => TG.sfx && TG.sfx.play(n, d);
  // 今の場面の曲（planning\04_music.csv の曲ID）。地図に bgm があればそれ、戦いは敵の bgm
  function wantBgm() {
    if (V.mode === 'title' || V.mode === 'fin' || !S) return 'bgm_title';
    if (V.mode === 'battle') { const E = V.battle && TG.ENEMIES[V.battle.enemy]; return (E && E.bgm) || 'bgm_battle'; }
    const map = TG.MAPS[S.map];
    return (map && map.bgm) || 'bgm_ashihara';
  }

  // ---------- 店 ----------
  const SHOPNO = { money: M + 'が足りない。', full: 'これ以上は持てない。', key: '大切な物は売れない。', nothing: 'いまは無い。' };
  function openShopFor(e) {
    if (!e.ok) {
      if (e.why === 'closed') say(e.name, '今日は水が入るから休みだよ！　潮が引いたらおいで！');
      else say(e.name, '台の正面に回っておくれ。横からじゃ帳面がつけられないよ！');
      return;
    }
    const greet = () => openShop(e.shop);
    if (!UI.scene(S, 'talk:' + e.id, greet)) greet();
  }
  function openShop(shopId) {
    const d = TG.SHOPS[shopId];
    const main = UI.list({
      title: d.name, info: () => S.gold + ' ' + M, x: 40, y: 62, w: 220,
      rows: [{ label: '買う' }, { label: '売る' }, { label: '買い戻す', desc: '売った物は、この区画を出るまで売った値段で買い戻せる。' }, { label: 'やめる' }],
      onPick: (i, w) => {
        if (i === 0) buyList(shopId); else if (i === 1) sellList(); else if (i === 2) backList();
        else { UI.pop(w); say(TG.MAPS[S.map].people.find(p => p.shop === shopId).name, 'またおいで！　沈区なんかに負けるんじゃないよ！'); }
      },
      onCancel: (w) => { UI.pop(w); },
    });
    log('shop open ' + shopId);
    return main;
  }
  function confirm(title, onYes) {
    UI.list({ title, x: 300, y: 150, w: 280, rows: [{ label: 'はい' }, { label: 'やめる' }], onPick: (i, w) => { UI.pop(w); if (i === 0) onYes(); } });
  }
  function result(ev) {
    const e = ev[0], it = TG.ITEMS[e.id];
    if (e.t === 'shopNo') toast(SHOPNO[e.why]);
    else toast(`${it.name}を${e.t === 'bought' ? '買った' : e.t === 'sold' ? '売った' : '買い戻した'}。（${e.price} ${M}）`);
    log(e.t + ' ' + (e.id || e.why));
  }
  const held = (id) => S.items[id] || 0;
  function buyList(shopId) {
    const rows = () => TG.SHOPS[shopId].items.map(id => ({ id, label: TG.ITEMS[id].name, right: TG.ITEMS[id].price + ' ' + M, desc: TG.ITEMS[id].desc + `（持っている数 ${held(id)}）`, off: S.gold < TG.ITEMS[id].price }));
    const w = UI.list({ title: '買う', info: () => S.gold + ' ' + M, x: 280, y: 62, w: 320, rows: rows(),
      onPick: (i) => { const r = w.rows[i]; confirm(`${r.label}を ${TG.ITEMS[r.id].price} ${M}で買う？`, () => { result(SH.buy(S, shopId, r.id)); w.rows = rows(); }); } });
  }
  function sellList() {
    const rows = () => SH.sellable(S).map(id => ({ id, label: TG.ITEMS[id].name + ' ×' + held(id), right: SH.sellPrice(id) + ' ' + M, desc: TG.ITEMS[id].desc }));
    if (!rows().length) { toast('売れる物を持っていない。'); return; }
    const w = UI.list({ title: '売る', info: () => S.gold + ' ' + M, x: 280, y: 62, w: 320, rows: rows(),
      onPick: (i) => { const r = w.rows[i]; confirm(`${TG.ITEMS[r.id].name}を ${SH.sellPrice(r.id)} ${M}で売る？`, () => { result(SH.sell(S, r.id)); w.rows = rows(); if (!w.rows.length) UI.pop(w); else w.sel = Math.min(w.sel, w.rows.length - 1); }); } });
  }
  function backList() {
    const rows = () => S.buyback.map(b => ({ id: b.id, label: TG.ITEMS[b.id].name + ' ×' + b.n, right: b.price + ' ' + M, desc: '売った値段のまま買い戻せる（この区画を出ると消える）。', off: S.gold < b.price }));
    if (!rows().length) { toast('買い戻せる物は無い。'); return; }
    const w = UI.list({ title: '買い戻す', info: () => S.gold + ' ' + M, x: 280, y: 62, w: 320, rows: rows(),
      onPick: (i) => { const r = w.rows[i]; result(SH.buyBack(S, r.id)); w.rows = rows(); if (!w.rows.length) UI.pop(w); else w.sel = Math.min(w.sel, w.rows.length - 1); } });
  }

  // ---------- 宿・保存枠 ----------
  function openInn() {
    UI.list({ title: '湯気宿かもめ亭', x: 40, y: 62, w: 240,
      rows: [{ label: '泊まる（記録する）', desc: '一晩休んで、体力を戻す。旅の記録を3つの枠のどれかに残す。' }, { label: 'やめる' }],
      onPick: (i, w) => { UI.pop(w); if (i === 0) { S.party = TG.fullParty(); stayNight(); } else say('かもめ亭の主人', 'いつでも寄ってきな。') } });
  }
  function slotRows(withAuto) {
    const list = (withAuto ? ['auto'] : []).concat(TG.save.SLOTS);
    return list.map(s => {
      const m = TG.save.summary(s), name = s === 'auto' ? '自動' : '記録' + s;
      return { slot: s, label: name + '　' + (m ? `${m.place}・${m.tide}` : '― 空き ―'), right: m ? m.when : '', desc: m ? `${m.place}　${m.tide}　${m.gold} ${M}` : 'まだ何も記録していない。', off: !withAuto ? false : !m };
    });
  }
  function slotList(kind, after) {
    const w = UI.list({ title: kind === 'save' ? 'どこに記録する？' : 'どの記録から？', x: 120, y: 70, w: 400, rows: slotRows(kind !== 'save'),
      onPick: (i) => {
        const r = w.rows[i];
        if (kind === 'save') {
          const doIt = () => {
            const ok = TG.save.write(S, r.slot); UI.pop(w);
            if (ok) narr(['ぐっすり眠った。', `記録${r.slot}に記録した。`]); else narr('記録できなかった。（ブラウザの保存が使えない）');
            log('save slot' + r.slot + ' ' + ok);
          };
          if (TG.save.summary(r.slot)) confirm(`記録${r.slot}に上書きする？`, doIt); else doIt();
        } else {
          const L = TG.save.read(r.slot); if (!L) { toast('この記録は読めない。'); return; }
          UI.clear(); start(L); log('load ' + r.slot);
          if (after) after();
        }
      } });
  }

  // ---------- メニュー ----------
  function openMenu() {
    const useBook=TG.ripples.byMap[S.map] || TG.ripples.quests.some(q=>TG.ripples.state(S,q));
    const map = TG.MAPS[S.map];
    UI.list({ title: 'メニュー', info: () => S.gold + ' ' + M, x: 24, y: 62, w: 220,
      rows: [{ label: '持ち物' }, { label: '仲間' }, { label: '記録を読む' }, { label: '操作の説明' }, { label: 'タイトルへ戻る', desc: '記録していないところは消える。' },
        { label: '音', right: () => (TG.sound && TG.sound.muted ? '切' : '入'), desc: '効果音と曲を鳴らす・消す（N キーでも）。' },
        ...(useBook ? [{label:'寄り道帳',right:TG.ripples.count(S)+'/8',desc:'水辺の住人と手がかりの場所、必要な水位を確認する。'}] : TG.lanterns.started(S) ? [{label:'灯し帳',right:TG.lanterns.done(S)?'完了':TG.lanterns.count(S)+'/3',desc:'葦原の寄り道「三つの帰り灯」。柱の場所と手紙を確認する。'}] : []), { label: '閉じる' }],
      onPick: (i, w) => {
        if (i === 0) itemList();
        else if (i === 1) partyList();
        else if (i === 2) slotList('load');
        else if (i === 3) { UI.pop(w); V.help = true; }
        else if (i === 4) confirm('タイトルへ戻る？（記録していないところは消える）', () => { UI.clear(); toTitle(); });
        else if (i === 5) { if (TG.sound) TG.sound.toggle(); toast(TG.sound && TG.sound.muted ? '音を消した' : '音を鳴らす'); }
        else if (i === 6 && useBook) TG.ripples.journal(S);
        else if (i === 6 && TG.lanterns.started(S)) TG.lanterns.journal(S);
        else UI.pop(w);
      } });
    log('menu ' + map.id);
  }
  function itemList() {
    const ids = Object.keys(S.items).filter(id => S.items[id] > 0 && TG.ITEMS[id]);
    ids.sort((a, b) => (TG.ITEMS[b].key ? 1 : 0) - (TG.ITEMS[a].key ? 1 : 0));
    if (!ids.length) { toast('何も持っていない。'); return; }
    UI.list({ title: '持ち物', info: () => S.gold + ' ' + M, x: 260, y: 62, w: 340,
      rows: ids.map(id => ({ label: (TG.ITEMS[id].key ? '★ ' : '') + TG.ITEMS[id].name, right: TG.ITEMS[id].key ? '' : '×' + S.items[id], desc: TG.ITEMS[id].desc })),
      onPick: () => { } });
  }

  // 宿に泊まる。運河の主の後の最初の夜は、序章のおわり→1章（次の朝、北の広場が封鎖される）
  function stayNight() {
    V.fade = 1;
    if (S.flags.canalBoss && !S.flags.ch1 && UI.scene(S, 'event:ch1', () => { F.placePeople(S); V.card = { text: '第1章　水没市場', sub: '封鎖を破り、町の記録を上へ', t: 3.2 }; sfx('card'); slotList('save'); })) return;
    slotList('save');
  }
  function partyList() {
    const rows = S.members.map(id => {
      const f = TG.FIGHTERS[id], w = Object.keys(TG.WEAPONS || {}).find(k => TG.WEAPONS[k].who === id && S.items[k] > 0), plus = (w ? TG.WEAPONS[w].atk : 0) + (S.items.shakuzao > 0 ? 4 : 0);
      const sk = Object.values(TG.HIDDEN_SKILLS || {}).filter(h => h.who === id && S.flags[h.flag]).map(h => h.name);
      return { label: f.name, right: `体力 ${S.party[id].hp}/${f.hp}`,
        desc: `攻撃 ${f.atk + ((S.bonus && S.bonus.atk) || 0) + plus}　守り ${f.def}　速さ ${f.spd}（${f.type === 'light' ? '軽い：満潮で速い' : '重い：干潮で速い'}）。体力は宿で戻る。` + (w ? `　得物：${TG.ITEMS[w].name}（${TG.WEAPONS[w].desc}）` : '') + (sk.length ? `　潮術：${sk.join('・')}` : '') };
    });
    if (S.flags.pet) { const lv = Math.min(4, 1 + (S.items.hane || 0)); rows.push({ label: 'キリキリ', right: '強さ ' + lv + '/4', desc: '工房のからくり鳥（お供）。戦いでは命令なしで、つつく・ブフォッ（敵を遅らせる）・さえずり（回復）をくり返す。真鍮の羽根を集めると強くなる。' }); }
    const c = TG.hiddenCount ? TG.hiddenCount(S) : null;
    UI.list({ title: '仲間', info: () => c ? `隠し物 ${c.found}/${c.all}` : '', x: 260, y: 62, w: 300, rows, onPick: () => { } });
  }


  // ---------- 戦闘 ----------
  // 負けたら「直前からやり直す」か「宿の前に戻る（お金半分・持ち物そのまま・体力は戻る）」（planning\01_overview.md）
  let before = null;
  // 場面の後に出す札（章のおわりなど）。会話の効き目が S.cardQueue に置く
  function showCard() {
    if (!S || !S.cardQueue) return;
    V.card = Object.assign({ t: 3.2 }, S.cardQueue); delete S.cardQueue; sfx('card');
    TG.save.write(S, 'auto'); log('card ' + V.card.text);
  }
  // e.ask：場面の後に「挑む？」と聞く。e.mode：'front'（正面）・'ambush'（不意打ち）
  function startBattle(e) {
    const go = () => {
      before = TG.save.serialize(S);
      if (e.enemy === 'canal' && !S.members.includes('shiki')) S.members = S.members.concat('shiki'); // 運河の主はシキと2人で戦う
      V.mode = 'battle'; V.battle = e; V.tween = null; sfx('encounter');
      TG.bview.start(S, e.enemy, (win, B) => endBattle(e, win, B), { mode: e.mode });
      log('battle start ' + e.enemy + (e.mode ? ' ' + e.mode : ''));
    };
    const ready = () => (e.ask && !e.retry ? confirm(e.ask, go) : go());
    if (e.scene && !e.retry && UI.scene(S, e.scene, ready)) return;
    ready();
  }
  function endBattle(e, win, B) {
    log('battle end ' + e.enemy + ' win=' + win + ' time=' + Math.round(B.time) + ' tunes=' + B.tunes);
    if (win) {
      TG.battle.applyResult(S, B);
      const E = TG.ENEMIES[e.enemy], R = E.reward || {};
      S.gold += R.gold || 0; for (const k in R.items || {}) S.items[k] = (S.items[k] || 0) + R.items[k];
      if (E.winFlag) S.flags[E.winFlag] = true;
      if (E.tuneLimit) S.flags.overTune = B.tunes > E.tuneLimit; // 終章：調律をくり返しすぎた（結末Dの条件の1つ）
      V.mode = 'field'; F.placePeople(S); V.fade = 1;
      const tail = () => { if (!R.gold && !Object.keys(R.items || {}).length) { TG.save.write(S, 'auto'); return; } sfx('item'); narr(`${R.gold || 0} ${M}と【${Object.keys(R.items || {}).map(k => TG.ITEMS[k].name).join('・')}】を手に入れた。`, () => { TG.save.write(S, 'auto'); toast('自動で記録した'); }); };
      const after = () => { if (!(E.afterScene && UI.scene(S, E.afterScene, tail))) tail(); };
      if (!(E.winScene && UI.scene(S, E.winScene, after))) after();
      return;
    }
    UI.list({ title: '負けてしまった', x: 200, y: 140, w: 240, rows: [
      { label: '直前からやり直す', desc: '戦いの始まる前に戻って、もう一度戦う。' },
      { label: '宿の前に戻る', desc: '持ち物はそのまま、お金は半分になる。体力は戻る。' }],
      onPick: (i) => {
        UI.clear();
        const P = TG.save.deserialize(before);
        if (i === 0) { S = P; startBattle(Object.assign({}, e, { retry: true })); return; }
        P.gold = Math.floor(P.gold / 2); P.party = TG.fullParty();
        P.map = 'ashihara'; P.player = { x: 8, y: 10, dir: 'down', lv: 1 }; P.tide = 1;
        start(P); narr(['……気がつくと、かもめ亭の前に寝かされていた。', `お金が半分になった。（${P.gold} ${M}）`]);
      }, onCancel: () => { } });
  }

  // ---------- 結末の後：ふり返り → タイトル ----------
  // 見た結末は保存枠と別に localStorage 'tidemark_endings' に残す（タイトルに印を出す）
  const ENDKEY = 'tidemark_endings';
  function endingsSeen() { try { const a = JSON.parse(localStorage.getItem(ENDKEY) || '[]'); return Array.isArray(a) ? a.filter(x => 'ABCD'.includes(x)) : []; } catch (e) { return []; } }
  function showFin() {
    const e = S.flags.ending;
    S.flags.finSeen = true; TG.save.write(S, 'auto');
    const seen = endingsSeen(); if (!seen.includes(e)) { seen.push(e); seen.sort(); try { localStorage.setItem(ENDKEY, JSON.stringify(seen)); } catch (x) { } }
    V.mode = 'fin'; V.fin = { t: 0, e }; UI.clear(); log('fin ' + e);
  }
  const FIN_FULL = 3.6; // ふり返りの行が出そろうまでの秒
  function finCommand(c) {
    if (c.c !== 'ok' && c.c !== 'tap') return;
    if (V.fin.t < FIN_FULL) { V.fin.t = FIN_FULL; return; } // 1回目は全部出す、2回目でタイトルへ
    V.fin = null; sfx('ok'); toTitle();
  }
  const FIN_LOOK = {
    A: { top: '#2a2620', bot: '#5a5040', line: '帳簿は正しく閉じられ、沈んだ名前は数字のまま残った。' },
    B: { top: '#0f2a40', bot: '#2f6d8a', line: '水はひとまず引いた。次の満潮が来るまでは。' },
    C: { top: '#123a48', bot: '#c9a35a', line: '七つの区画に、新しい潮位線が引かれた。' },
    D: { top: '#0a1420', bot: '#9ab8c8', line: '響針盤は鳴りやまず、潮位は凍りついたまま。' },
  };
  function drawFin() {
    const F = V.fin, S0 = S, L = FIN_LOOK[F.e] || FIN_LOOK.B, t = F.t;
    const grd = g.createLinearGradient(0, 0, 0, D.VH); grd.addColorStop(0, L.top); grd.addColorStop(1, L.bot);
    g.fillStyle = grd; g.fillRect(0, 0, D.VW, D.VH);
    const now = performance.now() / 1000; // 潮位線（タイトルと同じ揺れ）
    for (let i = 0; i < 2; i++) { g.strokeStyle = `rgba(255,255,255,${0.08 + i * 0.05})`; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= D.VW; x += 8) g.lineTo(x, 318 + i * 14 + Math.sin(x / 50 + now * (1 + i * 0.4)) * 4); g.stroke(); }
    const fade = (from) => Math.max(0, Math.min(1, (t - from) * 3));
    g.globalAlpha = fade(0);
    text((TG.ENDING_TITLE || {})[F.e] || ('結末' + F.e), D.VW / 2, 18, 26, '#fff4d6', 'center');
    g.fillStyle = '#c0392b'; g.fillRect(160, 54, 320, 2);
    text(L.line, D.VW / 2, 62, 13, '#e8d9a8', 'center');
    g.globalAlpha = fade(0.4); text('選んだもの', 40, 92, 13, '#e8d9a8');
    (TG.CHOICE_LOG || []).forEach(([k, ch, yes, no], i) => {
      g.globalAlpha = fade(0.6 + i * 0.25);
      const ok = S0.flags[k] === true, y = 112 + i * 21;
      g.fillStyle = ok ? '#7fd6c8' : '#e08a6a'; g.beginPath(); g.arc(46, y + 8, 5, 0, Math.PI * 2); ok ? g.fill() : (g.lineWidth = 2, g.strokeStyle = g.fillStyle, g.stroke());
      text(ch, 58, y + 1, 12, '#cfe3e8'); text(ok ? yes : no, 96, y + 1, 12, ok ? '#fffaf0' : '#d9c8c0');
    });
    const R = TG.ENDING_RULE || { PAGES: [] }, pages = R.PAGES.filter(k => S0.flags[k]).length;
    g.globalAlpha = fade(2.8);
    box(392, 92, 220, 92);
    text('潮位帳の欠けた頁　' + pages + ' / ' + R.PAGES.length, 404, 102, 12, '#fffaf0');
    text('響針盤　' + (S0.flags.overTune ? '調律をくり返しすぎた' : S0.flags.ch8all === true ? '壊れるまで使った' : '最後まで守った'), 404, 124, 12, '#fffaf0');
    text('最後の選択　' + (S0.flags.finalChoice === 'flow' ? '外海へ流した' : '沈め続けた'), 404, 146, 12, '#fffaf0');
    g.globalAlpha = fade(3.2);
    text('見た結末', 404, 196, 12, '#e8d9a8');
    const seen = endingsSeen();
    'ABCD'.split('').forEach((e, i) => {
      const on = seen.includes(e), x = 404 + i * 52, y = 216;
      g.fillStyle = e === F.e ? 'rgba(255,230,160,0.9)' : on ? 'rgba(200,230,240,0.75)' : 'rgba(255,255,255,0.12)'; g.fillRect(x, y, 44, 30);
      text(on ? e : '？', x + 22, y + 6, 16, on ? '#10202a' : '#9fb3bb', 'center');
    });
    if (seen.length < 4) text('ほかの結末は、別の選び方の先に。', 404, 256, 11, '#cfe3e8');
    const hc = TG.hiddenCount && TG.hiddenCount(S0);
    if (hc) text(`隠し物 ${hc.found}/${hc.all}` + (S0.flags.pet ? '　キリキリ ○' : '') + (S0.flags.zankyoBoss ? '　残響 ○' : ''), 404, 272, 11, '#e8d9a8');
    g.globalAlpha = 1;
    if (t >= FIN_FULL) {
      text('― Tidemark ―　遊んでくれて、ありがとう', D.VW / 2, 290, 12, '#fff4d6', 'center');
      if (!S0.flags.zankyoBoss) text('……記録を読みこむと、外輪壁に まだ誰かが待っている。', D.VW / 2, 308, 11, '#b8d8f0', 'center');
      if (Math.floor(now * 2) % 2 === 0) text('Z：タイトルへ', D.VW - 14, D.VH - 22, 12, '#fffaf0', 'right');
    }
  }

  // ---------- タイトル ----------
  function toTitle() {
    V.mode = 'title'; S = null; V.fin = null; V.card = null;
    const any = TG.save.any();
    const w = UI.list({ title: '', x: 220, y: 200, w: 200,
      rows: [{ label: 'つづきから', off: !any }, { label: 'はじめから' }, { label: '操作の説明' }, { label: '記録の控え' }],
      onPick: (i) => {
        if (i === 0) slotList('load');
        else if (i === 1) newGame();
        else if (i === 2) V.help = true;
        else backupList();
      }, onCancel: () => { } });
    w.sel = any ? 0 : 1;
  }
  // 記録の控え（タイトルだけ。遊んでいる途中に読み込むと、今の状態と食い違うため）
  function backupList() {
    UI.list({ title: '記録の控え', x: 120, y: 110, w: 400,
      rows: [{ label: 'ファイルに書き出す', desc: '自動と3つの枠を、1つのファイルにまとめて残す。' }, { label: '控えを読み込む', desc: '控えにある枠だけを置き換える。空の枠は今の記録が残る。' }, { label: 'やめる' }],
      onPick: (i, w) => { if (i === 0) backupSave(); else if (i === 1) backupLoad(); else UI.pop(w); } });
  }
  function backupSave() {
    try {
      const out = TG.save.exportText();
      if (!out.count) { toast(out.skipped.length ? '記録を読めないため、書き出せなかった。' : 'まだ書き出す記録が無い。'); return; }
      const d = new Date(), p = (n) => String(n).padStart(2, '0');
      const url = URL.createObjectURL(new Blob([out.text], { type: 'application/json' })), a = document.createElement('a');
      a.href = url; a.download = `tidemark_backup_${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
      toast(`${out.count}枠を書き出した。` + (out.skipped.length ? `（読めない${out.skipped.length}枠は除いた）` : '')); log('backup export ' + out.count);
    } catch (e) { toast('書き出せなかった。（ブラウザの保存が使えない）'); }
  }
  function backupLoad() {
    // ファイル選びは、キー・クリック・タップの直後しか開けない（ブラウザの決まり）。コントローラーだけでは開かない
    if (navigator.userActivation && !navigator.userActivation.isActive) { toast('ファイル選びは、キーボードかタップで決定する。'); return; }
    const input = document.createElement('input'); input.type = 'file'; input.accept = '.json,application/json';
    input.onchange = async () => {
      const f = input.files[0]; if (!f) return;
      try {
        if (f.size > 4e6) throw new Error('ファイルが大きすぎる');
        const items = TG.save.parseBackup(await f.text());
        if (V.mode !== 'title') return; // 選んでいる間に遊び始めた
        const names = items.map(([s]) => s === 'auto' ? '自動' : '記録' + s).join('・');
        confirm(`${names} を控えで置き換える？`, () => {
          try { TG.save.applyBackup(items); UI.clear(); toTitle(); toast('控えを読み込んだ。'); log('backup import ' + names); }
          catch (e) { toast(`読み込めなかった。記録はそのまま。（${e.message}）`); }
        });
      } catch (e) { toast(`読み込めなかった。記録はそのまま。（${e.message}）`); }
    };
    input.click();
  }
  function newGame() {
    UI.clear();
    start(TG.newGame());
    UI.scene(S, 'newgame', () => { TG.save.write(S, 'auto'); toast('C:水位　Z:調べる　Tab:メニュー'); });
    log('newgame');
  }
  // 状態を受け取って歩ける画面にする。選ぶ前に閉じた場面があれば、もう一度出す
  function start(newS) {
    S = newS; V.mode = 'field'; V.tween = null; V.help = false;
    F.safePosition(S);
    V.pl.x = S.player.x; V.pl.y = S.player.y; V.tideShown = S.tide; V.fade = 1;
    if (S.pendingScene) { const sc = TG.story.byId(S.pendingScene); if (sc) UI.playScene(S, sc); }
    log('start ' + S.map + ' ' + S.player.x + ',' + S.player.y + ' tide=' + S.tide);
  }
  UI.onChoice = () => { const ok = TG.save.write(S, 'auto'); log('autosave choice ' + ok); };
  UI.onPending = () => { const ok = TG.save.write(S, 'auto'); log('autosave pending ' + ok); };

  // ---------- 命令 ----------
  IN.onCommand = function (c) {
    if (c.c === 'copylog') { const t = LOG.slice(-40).join('\n'); if (navigator.clipboard) navigator.clipboard.writeText(t); toast('直近の記録を写した（F8）'); return; }
    if (c.c === 'help' && !UI.open()) { V.help = !V.help; return; }
    if (V.help) { if (c.c === 'ok' || c.c === 'cancel' || c.c === 'tap' || c.c === 'help') V.help = false; return; }
    if (V.mode === 'battle' && TG.bview.command(c)) return;
    if (V.mode === 'fin' && V.fin) { finCommand(c); return; }
    if (UI.command(c)) return;
    if (!S || V.mode === 'battle') return;
    if (V.tween) { if (c.c === 'tide') V.pendTide = c.d; return; } // 歩いている途中の調律は、着いてから
    if (c.c === 'ok') apply(F.interact(S));
    else if (c.c === 'tide') tideBy(c.d);
    else if (c.c === 'menu' || c.c === 'cancel') openMenu();
  };

  // 水位を1段動かす。1.5秒以内に続けて動かした時は、その前の水位を渡す（満潮から一気に干潮＝残像）
  function tideBy(d) {
    const now = performance.now(), L = V.lastTide;
    const prev = L && now - L.at < 1500 ? L.from : null, from = S.tide;
    const ev = F.setTide(S, S.tide + d, { prev });
    if (ev[0].t === 'tide') V.lastTide = { from, at: now };
    apply(ev);
  }

  // ---------- 毎フレーム ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); draw();
    requestAnimationFrame(frame);
  }
  function update(dt) {
    if (V.toast) { V.toast.t -= dt; if (V.toast.t <= 0) V.toast = null; }
    if (V.wave > 0) V.wave = Math.max(0, V.wave - dt * 1.6);
    if (V.fade > 0) V.fade = Math.max(0, V.fade - dt * 3);
    if (V.card && !UI.open()) { V.card.t -= dt; if (V.card.t <= 0) V.card = null; }
    if (V.ghost > 0 && !V.ghostHold) V.ghost = Math.max(0, V.ghost - dt * 0.8);
    if (V.ghostWait) { V.ghostT += dt; if (V.ghostT > 1.6) { const f = V.ghostWait; V.ghostWait = null; f(); } }
    if (TG.bgm) TG.bgm.update(wantBgm());
    if (!S) return;
    if (V.mode === 'battle') { TG.bview.update(dt); return; }
    if (V.mode === 'fin') { V.fin.t += dt; return; }
    // 2章の始まり：1章のおわりの札が消えたら（または、その間で保存して再開した時）
    if (V.mode === 'field' && S.flags.ch1done && !S.flags.ch2 && !V.card && !UI.open() && !V.tween)
      UI.scene(S, 'event:ch2', () => { V.card = { text: '第2章　錺区画', sub: '沈んだ職人の街と、止まった大水車', t: 3.2 }; sfx('card'); TG.save.write(S, 'auto'); log('ch2 start'); });
    // 3章の始まり：2章のおわりの札が消えたら、大昇降機が穀倉区画へ降りる
    if (V.mode === 'field' && S.flags.ch2done && !S.flags.ch3 && !V.card && !UI.open() && !V.tween)
      UI.scene(S, 'event:ch3', () => { apply(F.goTo(S, 'kokuso', 1, 3, 'down')); V.card = { text: '第3章　穀倉区画', sub: '腐れのガスと、浮かぶサイロの蓋', t: 3.2 }; sfx('card'); TG.save.write(S, 'auto'); log('ch3 start'); });
    if (V.mode === 'field' && S.flags.ch3done && !S.flags.ch4 && !V.card && !UI.open() && !V.tween)
      UI.scene(S, 'event:ch4', () => { apply(F.goTo(S, 'ori', 1, 3, 'down')); V.card = { text: '第4章　織区画', sub: '紅は満ちて浮き、藍は引いて伏す', t: 3.2 }; sfx('card'); TG.save.write(S, 'auto'); log('ch4 start'); });
    if (V.mode === 'field' && S.flags.ch5done && !S.flags.ch6 && !V.card && !UI.open() && !V.tween)
      UI.scene(S, 'event:ch6', () => { apply(F.goTo(S, 'ro', 1, 3, 'down')); V.card = { text: '第6章　炉区画', sub: '熱い鉄は、急に冷やすと割れる', t: 3.2 }; sfx('card'); TG.save.write(S, 'auto'); log('ch6 start'); });
    if (V.mode === 'field' && S.flags.ch6done && !S.flags.ch7 && !V.card && !UI.open() && !V.tween)
      UI.scene(S, 'event:ch7', () => { apply(F.goTo(S, 'shio', 2, 3, 'down')); V.card = { text: '第7章　汐垣・上層', sub: '計算の正しさに、顔をつける', t: 3.2 }; sfx('card'); TG.save.write(S, 'auto'); log('ch7 start'); });
    if (V.mode === 'field' && S.flags.ch7done && !S.flags.ch8 && !V.card && !UI.open() && !V.tween)
      UI.scene(S, 'event:ch8', () => { apply(F.goTo(S, 'ishi', 2, 3, 'down')); V.card = { text: '第8章　礎区画', sub: '七つの水を、一度に解け', t: 3.2 }; sfx('card'); TG.save.write(S, 'auto'); log('ch8 start'); });
    if (V.mode === 'field' && S.flags.ch8done && !S.flags.ch9 && !V.card && !UI.open() && !V.tween)
      UI.scene(S, 'event:ch9', () => { apply(F.goTo(S, 'gaiwa', 2, 16, 'right')); V.card = { text: '終章　外輪壁・大水門', sub: 'どの水位で生きるかを、決める', t: 3.2 }; sfx('card'); TG.save.write(S, 'auto'); log('ch9 start'); });
    if (V.mode === 'field' && S.flags.finalChoice && !S.flags.ending && !V.card && !UI.open() && !V.tween)
      UI.scene(S, 'event:ending', () => { log('ending ' + S.flags.ending); showCard(); }); // 結末の札（題）→ 札が消えたらふり返りへ
    // 結末の札が消えたら、ふり返りの画面→タイトルへ（一度見たら、記録を読みこんでも出さない＝結末の後の外輪壁を歩ける）
    if (V.mode === 'field' && S.flags.ending && !S.flags.finSeen && !V.card && !UI.open() && !V.tween) showFin();
    if (V.mode === 'field' && S.flags.ch4done && !S.flags.ch5 && !V.card && !UI.open() && !V.tween)
      UI.scene(S, 'event:ch5', () => { apply(F.goTo(S, 'hi', 1, 3, 'down')); V.card = { text: '第5章　碑区画', sub: '三つの秤は、最も沈みし者に合わせて', t: 3.2 }; sfx('card'); TG.save.write(S, 'auto'); log('ch5 start'); });
    if (V.tween) {
      const w = V.tween; w.t += dt;
      const k = Math.min(1, w.t / w.dur);
      V.pl.x = w.fx + (w.x - w.fx) * k; V.pl.y = w.fy + (w.y - w.fy) * k;
      V.pl.frame = k < 0.5 ? (V.stepCount % 2 ? 0 : 2) : 1;
      if (k >= 1) {
        V.tween = null; V.pl.x = w.x; V.pl.y = w.y; V.pl.frame = 1;
        if (V.pendTide) { const d = V.pendTide; V.pendTide = 0; tideBy(d); }
      }
    }
    if (!V.tween && !UI.open() && !V.help && !V.ghostWait) {
      const h = IN.fake || IN.held();
      if (h) { V.run = !!h.run; apply(F.move(S, h.dx, h.dy)); }
    }
    // カメラ：トオノを追い、地図の端で止める。地図が画面より小さければ真ん中に置く
    const map = TG.MAPS[S.map], MW = map.w * D.T, MH = map.h * D.T;
    const tx = V.pl.x * D.T + 16 - D.VW / 2, ty = V.pl.y * D.T + 16 - D.VH / 2;
    V.cam.x = MW <= D.VW ? (MW - D.VW) / 2 : Math.max(0, Math.min(MW - D.VW, tx));
    V.cam.y = MH <= D.VH ? (MH - D.VH) / 2 - 10 : Math.max(0, Math.min(MH - D.VH, ty));
  }

  // ---------- 描く ----------
  const text = (...a) => UI.text(g, ...a), box = (...a) => UI.box(g, ...a);
  function drawToast(y) {
    if (V.toast) { g.font = 'bold 13px sans-serif'; const w = Math.min(600, g.measureText(V.toast.text).width + 40); box((D.VW - w) / 2, y, w, 28); text(V.toast.text, D.VW / 2, y + 7, 13, '#fffaf0', 'center'); }
  }
  function drawTitle() {
    TG.harborSky(g,performance.now()/1000);
    text('Tidemark', D.VW / 2, 54, 44, '#fff4d6', 'center');
    text('潮 位 記', D.VW / 2, 120, 18, '#e8d9a8', 'center');
    text('絵と音楽の一部に生成AIを使用', 9, D.VH - 18, 10, '#cfe3e8');
    text(VERSION, D.VW - 8, D.VH - 18, 10, '#cfe3e8', 'right');
    const seen = endingsSeen(); // 見た結末の印（1つでも見たら）
    if (seen.length) text('見た結末　' + 'ABCD'.split('').map(e => seen.includes(e) ? e : '？').join('　'), D.VW / 2, D.VH - 40, 12, '#e8d9a8', 'center');
  }
  function draw() {
    document.body.classList.toggle('playing',!!S);
    if (!S) { drawTitle(); UI.draw(g); drawToast(16); drawHelp(); return; }
    if (V.mode === 'battle') { TG.bview.draw(g); UI.draw(g); drawHelp(); return; }
    if (V.mode === 'fin' && V.fin) { drawFin(); return; }
    D.render(g, S, V);
    const map = TG.MAPS[S.map];
    drawHiddenGlints(map); // 隠し物のきらめき（その水位の時だけ）・お供のキリキリ
    // 左上の水位欄が主人公に重なる時（画面の端でカメラが止まる所）は、左下へよける（Codex の実歩行調査 2026-12-22。8px 離れるまで戻さない＝ちらつかない）
    const ppx = V.pl.x * 32 - V.cam.x, ppy = V.pl.y * 32 - V.cam.y - 14, hudH = map.indoor ? 26 : (S.player.lv === 0 ? 62 : 44), hudW = map.indoor ? 160 : 150;
    const over = (m) => ppx + 26 > 8 - m && ppx + 6 < 8 + hudW + m && ppy + 4 < 8 + hudH + m && ppy + 46 > 8 - m;
    if (over(0)) V.hudLow = true; else if (!over(8)) V.hudLow = false;
    const hy = V.hudLow ? D.VH - 8 - hudH : 8;
    if (map.indoor) { box(8, hy, 160, 26); text(map.name, 18, hy + 6, 12, '#e8d9a8'); }
    else {
      box(8, hy, 150, 44);
      text('水位', 16, hy + 5, 11, '#e8d9a8');
      const cols = ['#d9c28a', '#7cc6d6', '#3f86d8'];
      for (let i = 0; i < 3; i++) {
        const on = S.tide === i;
        g.fillStyle = on ? cols[i] : 'rgba(255,255,255,0.12)'; g.fillRect(16 + i * 46, hy + 20, 42, 16);
        text(TG.TIDE_NAMES[i], 37 + i * 46, hy + 21, 12, on ? '#10202a' : '#9fb3bb', 'center');
      }
      if (!S.flags.tuner) { g.fillStyle = 'rgba(13,27,36,0.6)'; g.fillRect(10, hy + 18, 146, 24); }
      if (S.player.lv === 0) text('運河の底', 16, hy + 48, 11, '#d9c28a');
    }
    // 右上：版と操作。明るい床でも読めるよう濃紺の縁。歩いている間は「H:操作」だけに縮める
    if (V.tween) V.lastMove = performance.now();
    const idle = !V.lastMove || performance.now() - V.lastMove > 2500;
    const help = idle ? (map.indoor || !S.flags.tuner ? '' : 'C:下げる  V:上げる  ') + 'Z:調べる  Tab:メニュー  H:操作' : 'H:操作';
    const edged = (s, x, y, size, col) => { g.font = `bold ${size}px "BIZ UDPGothic","Yu Gothic UI","Meiryo",sans-serif`; g.textAlign = 'right'; g.textBaseline = 'top'; g.fillStyle = '#0d1b24'; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) g.fillText(s, x + dx, y + dy); g.fillStyle = col; g.fillText(s, x, y); };
    // 右上の小地図（外の地図だけ。今の水位で歩ける所が明るい）。版は右下へ、操作は小地図の下へ
    const mm = TG.atmos && TG.atmos.minimap(g, S, V, D.VW - 120, 10, 110, 82);
    if (mm) { edged(help, D.VW - 8, 98, 10, '#cfe3e8'); edged(VERSION, D.VW - 8, D.VH - 18, 10, '#e8d9a8'); }
    else { edged(VERSION, D.VW - 8, 8, 11, '#e8d9a8'); edged(help, D.VW - 8, 22, 10, '#cfe3e8'); }
    if (V.ghost > 0) drawGhost();
    if (V.fade > 0) { g.fillStyle = `rgba(0,0,0,${V.fade})`; g.fillRect(0, 0, D.VW, D.VH); }
    if (V.card && !UI.open()) { // 章の始まりの札
      const a = Math.min(1, V.card.t, 3.2 - V.card.t + 0.3);
      g.fillStyle = `rgba(8,18,26,${0.75 * a})`; g.fillRect(0, 130, D.VW, 96);
      g.globalAlpha = a; g.fillStyle = '#c0392b'; g.fillRect(170, 182, 300, 2);
      text(V.card.text, D.VW / 2, 142, 30, '#fff4d6', 'center'); text(V.card.sub, D.VW / 2, 192, 13, '#e8d9a8', 'center'); g.globalAlpha = 1;
    }
    drawToast(64);
    UI.draw(g);
    drawHelp();
  }
  // 隠し物：見つかる水位の時だけ、調べるマスが小さくきらめく。キリキリはトオノの肩の上を飛ぶ
  function drawHiddenGlints(map) {
    const t = performance.now() / 1000;
    for (const h of TG.HIDDEN || []) {
      if (h.map !== map.id || S.tide !== h.tide || S.flags[h.id]) continue;
      const [x, y] = h.at.split(',').map(Number), px = x * D.T - V.cam.x + 16, py = y * D.T - V.cam.y + 16, k = (Math.sin(t * 3 + x) + 1) / 2;
      if (px < -20 || py < -20 || px > D.VW + 20 || py > D.VH + 20) continue;
      g.save(); g.globalAlpha = 0.35 + 0.6 * k; g.fillStyle = '#fff8d0';
      g.beginPath(); g.moveTo(px, py - 7 - k * 3); g.lineTo(px + 2, py - 2); g.lineTo(px + 7 + k * 3, py); g.lineTo(px + 2, py + 2); g.lineTo(px, py + 7 + k * 3); g.lineTo(px - 2, py + 2); g.lineTo(px - 7 - k * 3, py); g.lineTo(px - 2, py - 2); g.fill();
      g.restore();
    }
    if (S.flags.pet) {
      const px = V.pl.x * D.T - V.cam.x + 26 + Math.cos(t * 1.7) * 6, py = V.pl.y * D.T - V.cam.y - 22 + Math.sin(t * 3.1) * 4, fl = Math.sin(t * 16);
      g.fillStyle = '#c89a40'; g.beginPath(); g.ellipse(px, py, 6, 4, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(px - 5, py - 3, 3.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#7a5a2a'; g.fillRect(px - 10, py - 3, 3, 2); g.fillStyle = '#e8d090'; g.beginPath(); g.moveTo(px, py - 2); g.lineTo(px + 5, py - 9 - fl * 3); g.lineTo(px + 7, py - 2); g.fill();
    }
  }
  // 残像：青白い光と、水門の前の人影（コードで描いた【仮】の影絵）
  function drawGhost() {
    const a = V.ghost, map = TG.MAPS[S.map], z = map.zanzo; if (!z) return;
    g.fillStyle = `rgba(150,200,255,${0.28 * a})`; g.fillRect(0, 0, D.VW, D.VH);
    const t = performance.now() / 1000, bx = (z.gx ?? 18.5) * D.T - V.cam.x, by = (z.gy ?? 28) * D.T - V.cam.y;
    const fig = (x, y, s) => { g.beginPath(); g.arc(x, y - 30 * s, 7 * s, 0, Math.PI * 2); g.fill(); g.fillRect(x - 7 * s, y - 22 * s, 14 * s, 22 * s); };
    if (z.kind === 'haul') { // 穀倉：200年前、米俵を担いで土手へ走る運び屋たち。先頭の大男は腕が塩で白い（ゲンバの絵が届いていれば、それを青白く）
      for (let i = 0; i < 4; i++) { const k = (t * 0.2 + i / 4) % 1; g.fillStyle = `rgba(235,245,255,${0.55 * a})`; fig(bx - 60 + k * 120, by + 4 - i * 6, 0.8); g.fillStyle = `rgba(220,200,150,${0.55 * a})`; g.fillRect(bx - 66 + k * 120, by - 30 - i * 6, 14, 8); }
      const gw = D.walk && D.walk.walk_genba;
      if (gw) { g.save(); g.globalAlpha = 0.75 * a; g.drawImage(gw[7], bx + 8, by - 46 + 6); g.restore(); } else { g.fillStyle = `rgba(235,245,255,${0.8 * a})`; fig(bx + 24, by + 6, 1.3); }
      g.fillStyle = `rgba(255,255,255,${0.9 * a})`; for (let i = 0; i < 6; i++) g.fillRect(bx + 14 + (i * 5) % 20, by - 24 + (i * 7) % 16, 2, 2); // 塩の粒
      g.fillStyle = `rgba(220,200,150,${0.7 * a})`; g.fillRect(bx + 10, by - 48, 28, 10); g.fillRect(bx + 12, by - 58, 24, 10); // 二俵まとめて
      return;
    }
    if (z.kind === 'dyer') { // 織：300年前、沈む区画で、住人の名前を布に織りこむ娘。機の糸が光る
      g.fillStyle = `rgba(235,245,255,${0.8 * a})`; fig(bx, by + 6, 1.1);
      g.fillStyle = `rgba(200,170,120,${0.6 * a})`; g.fillRect(bx + 14, by - 30, 4, 36); g.fillRect(bx + 50, by - 30, 4, 36); g.fillRect(bx + 14, by - 30, 40, 4);
      for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? `rgba(120,150,255,${0.7 * a})` : `rgba(255,120,140,${0.7 * a})`; g.fillRect(bx + 18 + i * 6, by - 24, 3, 28); }
      const k = (t * 0.6) % 1; g.fillStyle = `rgba(255,250,200,${0.9 * a})`; g.fillRect(bx + 16 + k * 36, by - 10, 6, 3); // 杼が行き来する
      g.fillStyle = `rgba(255,255,255,${0.7 * a})`; for (let i = 0; i < 5; i++) g.fillRect(bx + 20 + i * 7, by - 40 - ((t * 20 + i * 9) % 30), 2, 2); // 名前の文字が水に上っていく
      return;
    }
    if (z.kind === 'gatekeeper') { // 炉：500年前、泣きながら大水門の輪を回す24歳の水門守（若いゲンバ）。最後に塩の霧
      const gw = D.walk && D.walk.walk_genba, k = (t * 0.5) % 1;
      if (gw) { g.save(); g.globalAlpha = 0.75 * a; g.drawImage(gw[10], bx - 16, by - 46 + 6); g.restore(); } else { g.fillStyle = `rgba(235,245,255,${0.8 * a})`; fig(bx, by + 6, 1.1); }
      g.strokeStyle = `rgba(220,230,255,${0.7 * a})`; g.lineWidth = 3; g.beginPath(); g.arc(bx, by - 52, 14, k * Math.PI * 2, k * Math.PI * 2 + Math.PI * 1.5); g.stroke(); // 回る輪
      g.fillStyle = `rgba(255,255,255,${0.5 * a})`; for (let i = 0; i < 8; i++) g.fillRect(bx - 40 + i * 11, by + 10 - ((t * 30 + i * 13) % 50), 3, 3); // 塩の霧
      return;
    }
    if (z.kind === 'founder') { // 礎：600年前、七つの針を一本ずつ合わせ、最後の一本で手を止めて首を振る初代潮守
      g.fillStyle = `rgba(235,245,255,${0.8 * a})`; fig(bx, by + 6, 1.1);
      g.fillStyle = `rgba(250,250,250,${0.8 * a})`; g.fillRect(bx - 8, by - 46, 16, 5); // 白い髪
      const n = Math.floor((t * 0.8) % 8); for (let i = 0; i < 7; i++) { g.fillStyle = i < n ? `rgba(120,220,255,${0.9 * a})` : `rgba(255,170,90,${0.5 * a})`; g.fillRect(bx - 30 + i * 9, by - 70, 5, 12); } // 七つの針
      return;
    }
    if (z.kind === 'scribe') { // 碑：400年前、潮位帳の頁を胸に抱えて書庫の石段を駆け下りる書記官。頁が光る
      const k = Math.min(1, (t * 0.35) % 1.4); g.fillStyle = `rgba(235,245,255,${0.8 * a})`; fig(bx, by - 20 + k * 60, 1.1);
      g.fillStyle = `rgba(255,245,200,${0.9 * a})`; g.fillRect(bx - 5, by - 36 + k * 60, 10, 8); // 胸の頁
      g.fillStyle = `rgba(235,245,255,${0.5 * a})`; g.fillRect(bx - 9, by - 52 + k * 60, 18, 4); // 書記の冠
      g.fillStyle = `rgba(255,255,255,${0.6 * a})`; for (let i = 0; i < 5; i++) g.fillRect(bx - 20 + i * 10, by - 60 - ((t * 25 + i * 11) % 40), 2, 2);
      return;
    }
    const hase = D.walk && D.walk.walk_hase; // 第4便のハセの絵が届けば、それを青白く
    if (hase) { g.save(); g.globalAlpha = 0.75 * a; g.drawImage(hase[z.kind === 'gauge' ? 10 : 1], bx - 16, by - 46 + 6); g.restore(); }
    else { g.fillStyle = `rgba(235,245,255,${0.8 * a})`; fig(bx, by + 6, 1.15); g.fillStyle = `rgba(255,230,150,${0.8 * a})`; g.fillRect(bx - 3, by - 18, 6, 6); } // 胸の計器
    g.fillStyle = `rgba(235,245,255,${0.6 * a})`;
    if (z.kind === 'gauge') { g.fillStyle = `rgba(255,220,240,${0.55 * a})`; fig(bx - 34, by + 4, 0.95); g.fillRect(bx - 40, by - 18, 12, 8); } // 帳面を抱えた若い助手
    else for (let i = 0; i < 5; i++) { const k = (t * 0.25 + i / 5) % 1; fig(bx - 40 + i * 18, by - 10 - k * 120, 0.85); } // 上へ逃げる人の列
  }
  function drawHelp() {
    if (!V.help) return;
    box(110, 40, 420, 270);
    const L = ['操作', '矢印キー / WASD … 歩く（Shift で走る）', 'Z / Enter / Space … 調べる・話す・次へ・決める', 'X / Esc … 戻る・閉じる（歩いている時はメニュー）',
      'Tab / M … メニュー（持ち物・記録を読む・タイトルへ）', 'C … 水位を1段下げる　V … 1段上げる（響針盤）', 'H / F1 … この説明　N … 音を消す・鳴らす　F8 … 直近の記録を写す',
      'コントローラ：A 決定　B 戻る　LB/RB 水位　X 走る　Y メニュー', '', '店は、台の正面で奥の人に話しかける。', '記録は宿で（3枠）。会話で答えを決めた時は自動で記録。', '足元が沈む・浮く場所では水位を変えられない。', '舟（運河の主の後）：満潮で舟の前で Z。降りるのは杭のある乗り場。'];
    L.forEach((s, i) => text(s, 126, 52 + i * 21, i ? 12 : 14, i ? '#fffaf0' : '#e8d9a8'));
  }

  // ---------- 起動 ----------
  async function boot() {
    fit();
    await Promise.all([D.load(), TG.bview.load()]);
    toTitle();
    TG.game = { get S() { return S; }, V, cmd: (c) => IN.onCommand(c), log: LOG };
    requestAnimationFrame(frame);
  }
  boot();
})();
