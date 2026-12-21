// モード① 見下ろしローグライク（測量）の画面と操作。ルールは core に任せる。
(function () {
  const EG = window.EG = window.EG || {};
  const { TS, VW, VH, LW, LH, HUD_Y } = EG.VIEW;
  const FONT = EG.FONT;

  const V = EG.M1 = {
    S: null, ui: { mode: 'title', slot: 0, dir: 4 }, fx: [], log: [], cam: { x: 0, y: 0 }, anim: {}, reveal: false,
    runDir: null, busy: false, lastTap: null,
  };

  function say(text, color) { V.log.push({ text, color: color || '#d8cfc0', t: 0 }); if (V.log.length > 4) V.log.shift(); (V.hist = V.hist || []).push((V.S ? '[' + V.S.chapter + '-' + V.S.floorNo + ' 手' + V.S.turn + '] ' : '') + text); if (V.hist.length > 30) V.hist.shift(); }
  function fxText(x, y, text, color, delay, size) { V.fx.push({ kind: 'text', x, y, text, color, t: -(delay || 0), life: size > 9 ? 900 : 700, size }); } // delay＝演出が当たるまで待つ
  function fxFlash(tiles, color) { V.fx.push({ kind: 'flash', tiles, color, t: 0, life: 350 }); }
  const nameOf = (id) => { if (id === 'p') return 'レン'; const u = EG.getUnit(V.S, id); return u ? u.name : '何か'; };

  EG.startRun = function (seed, chapter, opts) {
    V.hurt = []; V.hist = []; V.talk = null; V.runDir = null; V.trans = null; V.expKey = null; V.plate = null;
    V.stairWarning=null; V.sealNotice=null;
    V.S = EG.newGame(seed, chapter, opts && opts.difficulty);
    V.ui = { mode: 'play', slot: 0, dir: 4 };
    V.fx = []; V.log = []; V.anim = {}; if (EG.VFX) EG.VFX.clear();
    const p = EG.player(V.S); V.cam = { x: p.x, y: p.y };
    say('第' + V.S.chapter + '章 ' + (EG.CHAPTER_NAME[V.S.chapter] || '') + '　第' + V.S.floorNo + '層に降りた。', '#e8c878');
    say(hintText(), '#9a9080'); V.hintDev = EG.input.device;
    if (EG.TALK) EG.TALK.check(V, 'start');
  };
  // 操作の案内は、いま使っている機器に合わせる（2026-12-20 試遊の改善：タッチでもキーの案内が残っていた）
  function hintText() {
    const d = EG.input.device;
    if (EG.phonePad?.on) return '下の十字で歩く　札を選んで攻撃　中央の待で待機　手帳に地図と操作案内';
    if (d === 'touch') return '右下の十字かマスを叩いて歩く　下の札を叩いて使う　待つ・調べるは右のボタン';
    if (d === 'pad') return '十字キーで歩く　X・Y・RBで札　LBで調べる　右スティック押しこみで待つ';
    return '階段を探す　矢印で移動・敵にぶつかると攻撃　1〜3で札　Iで薬　緑の＋で回復　Hで早見表';
  }

  // 続きから（段6）：セーブを読み、拠点か層の始めから
  let saveCache = null, saveAt = -1e9;
  function titleSave() {
    const now = performance.now(); if (now - saveAt > 1000) { saveAt = now; saveCache = EG.save.read(); if (saveCache && saveCache.over) saveCache = null; }
    return saveCache;
  }
  V.titleSave=titleSave;
  function continueRun(S) {
    V.hurt = []; V.hist = []; V.runDir = null; V.talk = null; V.expKey = null;
    V.S = S; V.ui = { mode: 'play', slot: 0, dir: 4 };
    V.fx = []; V.log = []; V.anim = {}; V.trans = null; if (EG.VFX) EG.VFX.clear();
    const p = EG.player(S); V.cam = { x: p.x, y: p.y }; saveAt = -1e9;
    V.stairWarning=null; V.sealNotice=null;
    if (S.atEnding) { V.ui.mode='ending'; V.ui.endSel=1; V.ui.endT=performance.now(); return; }
    if(S.chapter===3 && S.floorNo===1 && !S.celia && S.flags?.story?.ch3){
      delete S.flags.story.ch3;
      S.pendingScene='chapter';
    }
    if (S.where === 'hub') { if(S.pendingScene==='chapter')EG.TALK.check(V,'chapter'); EG.M2.openHub(V); V.ui.hub.msg = '続きから──天秤の間'; return; }
    EG.secureExit(S);
    if (S.pendingScene || (S.chapter === 3 && S.floorNo === 1 && !S.celia)) EG.TALK.check(V, S.pendingScene || 'chapter');
    if (S.pendingReward > 0) EG.M2.openReward(V);
    say('続きから──第' + S.chapter + '章 ' + (S.duel?'章の主':'第'+S.floorNo+'層') + '。', '#e8c878');
  }

  // 出来事 → 文字と効果
  function show(ev) {
    // 反応は種類ごとに1つにまとめる（連鎖で同じ文字が重ならないように）
    const reacted = {};
    for (const e of ev) if (e.t === 'reaction') {
      if (reacted[e.kind]) { reacted[e.kind].n++; e.quiet = true; } else reacted[e.kind] = { n: 1, e };
    }
    for (const k in reacted) reacted[k].e.count = reacted[k].n;
    if (EG.VFX) EG.VFX.spawn(ev, V.S, V.prevTerrain && V.prevTerrain.fl === V.S.floor ? V.prevTerrain.t : null); // 攻撃と魔法の演出（e._d に遅れが入る）
    V.prevTerrain = null;
    V.bossAct = null;
    for (const e of ev) {
      if (e.t === 'bossAct') V.bossAct = e; // 倒れた原因に技の名と範囲を残す
      if (e.t === 'card' && EG.SFX) EG.SFX.play('card');
      switch (e.t) {
        case 'damage': {
          if (e.id === 'p' && e.amount > 0) { V.hurt = (V.hurt || []).concat([{ n: e.amount, from: e.fromName || '', el: e.el, dot: e.poison ? 'poison' : e.bleed ? 'bleed' : e.dot ? (e.el === 'fire' ? 'burn' : 'dot') : '', boss: !!(V.S.duel && V.S.duel.intent), act: V.bossAct ? { key: V.bossAct.key, name: V.bossAct.name, all: V.bossAct.all, n: (V.bossAct.tiles || []).length } : null }]).slice(-4); } /* 倒れた原因の診断用 */
          const col = e.el ? EG.ELEM[e.el].color : (e.id === 'p' ? '#ff6a5a' : '#ffffff');
          if (e.guarded && e.id === 'p') { fxText(e.at[0], e.at[1] - 0.6, '構えた！', '#c8e0ff', e._d); if (EG.VFX && EG.VFX.ring) EG.VFX.ring(e.at, e._d || 0); } /* Gemini 案764：構えの手応え */
          if (e.weak) fxText(e.at[0], e.at[1], e.amount + '！', '#ffe14a', e._d, 13); /* Gemini 案065：弱点は大きく黄色、耐性は小さく灰色 */
          else if (e.resist) fxText(e.at[0], e.at[1], String(e.amount), '#9a9a9a', e._d, 7);
          else fxText(e.at[0], e.at[1], String(e.amount), col, e._d, e.amount >= 40 ? 11 : 9);
          if (EG.SFX) EG.SFX.play(e.guarded ? 'guard' : e.id === 'p' ? 'hurt' : e.weak ? 'weak' : 'hit', e._d);
          if (!e.dot) say(e.fromName ? (e.fromName + '→' + (e.name || nameOf(e.id)) + ' ' + e.amount + (e.side > 1.3 ? '（背後！）' : e.side > 1.1 ? '（側面）' : '') + (e.weak ? '（弱点）' : e.resist ? '（効きにくい）' : '')) : ((e.name || nameOf(e.id)) + 'に ' + e.amount), e.id === 'p' ? '#ff8a7a' : '#d8cfc0');
          break;
        }
        case 'heal': fxText(e.at[0], e.at[1], '+' + e.amount, '#8ae08a', e._d); if (EG.SFX) EG.SFX.play('heal', e._d); break;
        case 'died': say(e.name + 'は崩れ落ちた。', '#c8a878'); if (EG.SFX) EG.SFX.play('die', e._d); break;
        case 'reaction': {
          const names = { heatfog: '熱の霧', phosphor: '緑の燐火！', explosion: '爆炎！', steam: '蒸気', melt: '融解', freeze: '凍結！', electrocute: '感電！', extinguish: '消火', toxic: '毒煙', flood: '水が広がる', spread: '延焼', sparkrun: '走る火花！', toxicburst: '毒が弾けた！', rain: 'しずく', shatter: '砕氷！', mud: 'ぬかるみ', whisper: 'ささやき', brittle: 'もろい霜' };
          if (names[e.kind] && !e.quiet) {
            const label = e.count > 1 ? names[e.kind].replace('！', '') + ' ×' + e.count + '連鎖！' : names[e.kind];
            say(label, '#ffb04a'); fxText(e.at[0], e.at[1] - 0.6, label, '#ffb04a', e._d, e.count > 1 ? 11 : 9);
            if (EG.SFX) EG.SFX.chain(e.count || 1, e._d); /* Gemini 案776：連鎖の段数で和音が上がる */
          }
          if (!EG.VFX) { if (e.kind === 'explosion') fxFlash(EG.area(e.at[0], e.at[1], 1), 'rgba(255,140,40,A)'); if (e.kind === 'electrocute') fxFlash(e.cells, 'rgba(255,240,90,A)'); }
          break;
        }
        case 'status': if (EG.STATUS_NAME[e.add] && e.add !== 'guard') { const u = EG.getUnit(V.S, e.id); if (u) fxText(u.x, u.y + 0.5, EG.STATUS_NAME[e.add], EG.statusColor(e.add), e._d); } break;
        case 'broken': fxText(e.at[0], e.at[1] - 0.5, '崩れ！', '#ffffff', e._d); break;
        case 'trap': say(e.name + 'を踏んだ！', '#ff8a7a'); if (EG.SFX) EG.SFX.play('trap', e._d); break;
        case 'gain':
          if (e.what === 'echo') fxText(e.at[0], e.at[1] - 0.3, '残響+' + e.n, '#9fd0ff', e._d);
          if (e.what === 'mat') say((EG.MATERIALS[e.id] || e.id) + 'を' + e.n + 'つ拾った。', '#c8c0a0');
          if (e.what === 'item') say((EG.ITEMS[e.id] || {}).name + 'を拾った。', '#a0e0a0');
          break;
        case 'chest': {
          say('宝箱を開けた。', '#e8c878');
          const S = V.S, c = S.celia; // セリアの兄の刻板：3〜5章、2層目からの最初の宝箱に1枚
          if (c && c.accepted && S.chapter >= 3 && S.floorNo >= 2 && !S.duel && !(c.got || {})[S.chapter]) { c.got = c.got || {}; V.plate = S.chapter; c.got[S.chapter] = true; c.n = (c.n || 0) + 1; say('宝箱の底に、知らない名の刻まれた刻板──セリアの兄のものだ（' + c.n + '／' + EG.CELIA_NEED + '）。', '#ffb0b0'); if (EG.SFX) { EG.SFX.play('tablet'); if(c.n===3) EG.SFX.play('open',330); } }
          break;
        }
        case 'light': say((e.relit ? '消えた灯火を灯し直した。火が強い──体力が' : '灯火をともした。体力が') + e.heal + '戻り、天秤が保存へ傾く。', '#ffcf6a'); if (V.S.chapter === 5 && EG.TALK) EG.TALK.check(V, 'lamp'); break; // 5章の最初の灯火は「最後の灯」の場面（案915）
        case 'lightOut': say('揺れで灯火が消えた。灯し直せば、火はもっと強くなる。', '#c8a060'); break;
        case 'steady': say('重りの札で塔を押さえた。次の軋みは止まる。', '#c8b080'); break;
        case 'creakHeld': say('塔が軋んだ──が、重りが効いて傾かなかった。', '#c8b080'); break;
        case 'reshuffle': say(e.rebound ? '山札が尽きた──綴じ直した譜面のおかげで、再調律は一瞬で済んだ。' : e.thin ? '山札が尽きた──薄いデッキの再調律で3手番動けない。' : '山札が尽きた──再調律で2手番動けない。', '#b48cff'); break;
        case 'cycle': say('札を1枚、山の底へ戻した。', '#9a9080'); break;
        case 'search': say(e.found ? ('罠を' + e.found + 'つ見つけた。') : '何も見つからない。', '#9a9080'); break;
        case 'notice': fxText(e.at[0], e.at[1] - 0.5, '！', '#ff3b2a'); break;
        case 'telegraph': {
          const TG = { mud: '泥をこね上げた（茶の枠に泥）', stomp: '足を振り上げた（まわり2マスが揺れる）', shred: '書を開いた（青白い一列を裁断）', oil: '油壺を構えた（赤い枠に油）', spark: '火口を構えた（赤い枠に火）', spit: '喉を鳴らした（緑の枠に毒）', volley: '弓を引いた（白い枠の列に矢）', chain: '鎖を振り上げた（紫の枠の列で引かれる）', rite: '黒い札を並べた（赤い枠に柱が落ちる）', brand: '' };
          if (e.kind === 'brand') say('床に烙印を刻んだ──次の手番の始めに爆ぜる。', '#ffb04a'); else if (e.kind === 'pendulum') say('振り子の刃が大きく揺れた──次の手番で一列を斬る。', '#c0c8d0'); else say(nameOf(e.id) + 'が' + (TG[e.kind] || '技を構えた'), '#ff9a6a');
          break;
        }
        case 'skill': if (e.name && e.kind) say(nameOf(e.id) + 'の' + e.name + '！', '#ff7a5a'); break;
        case 'brand': say('烙印が爆ぜた！', '#ffb04a'); break;
        case 'wall': say(e.sub === 'decoy' ? '写し身が立った。近くの敵はそちらを狙う。' : '岩柱が突き上がった。', e.sub === 'decoy' ? '#b8c8ff' : '#c8b090'); break;
        case 'crumble': say((e.name || '置き物') + 'が崩れた。', '#9a9080'); break;
        case 'potBreak': say('聖油の壺が割れた──油が広がる。', '#c8a060'); break;
        case 'wisp': fxText(e.at[0], e.at[1] - 0.6, '鬼火', '#9fe6c8', e._d); break;
        case 'strip': fxText(e.at[0], e.at[1] - 0.6, '構え崩し', '#c0d8ff', e._d); break;
        case 'cancel': fxText(e.at[0], e.at[1] - 0.6, '技を封じた', '#ffd24a', e._d); say('予告していた技を封じた。', '#ffd24a'); break;
        case 'slam': fxText(e.at[0], e.at[1] - 0.6, '激突', '#ffffff', e._d); break;
        case 'quick': say('勢いに乗った──次の手番が早く来る。', '#ffd24a'); break;
        case 'burnCard': say('呪符が燃え、手札の「' + ((EG.CARDS[e.card] || {}).name || '札') + '」が灰になった。', '#ff7a5a'); break;
        case 'trip': say('床が崩れて転んだ！', '#c8b090'); break;
        case 'mud': if (e.id === 'p') fxText(e.at[0], e.at[1] - 0.5, '泥', '#b08450', e._d); break;
        case 'mist': say('霧吹き口から霧が噴き出した。', '#c8c8d0'); break;
        case 'magnet': say('磁石の柱が鳴った──敵が引き寄せられる！', '#9fd0ff'); break;
        case 'hourglass': say('時の砂時計が落ちた──敵の動きが早まる！', '#e0c090'); break;
        case 'chestSeal': say('封印の鎖が弾けた──珍しい刻板の気配。', '#ffd24a'); break;
        case 'seeker': if (e.born) say('紫電が床を這い始めた。', '#c8a0ff'); else if (e.zap) fxText(e.at[0], e.at[1] - 0.6, '球電', '#c8a0ff', e._d); break;
        case 'shade': say('レンの影が敵の背後に立った。', '#b48cff'); break;
        case 'shadeStrike': fxText(e.at[0], e.at[1] - 0.6, '影', '#b48cff', e._d); break;
        case 'stock': fxText(e.at[0], e.at[1] - 0.8, '蓄え ' + e.n + '/5', '#d8c8ff', e._d); break;
        case 'stockFire': say('蓄えた残響を解き放った──威力2倍！', '#d8c8ff'); break;
        case 'chillBreak': fxText(e.at[0], e.at[1] - 0.6, '刻印砕け×2', '#9fe6ff', e._d); break;
        case 'fall': fxText(e.at[0], e.at[1] - 0.6, '落下', '#c8b090', e._d); break;
        case 'spike': say('針が突き出た！', '#e8e8f0'); break;
        case 'pendulum': if (e.seen) say('振り子の刃が振り抜けた！', '#c0c8d0'); break;
        case 'conduitCharge': fxText(e.at[0], e.at[1] - 0.6, '導線 ' + e.n + '/2', '#9fd0ff', e._d); break;
        case 'conduit': say('溜まる導線が弾けた！', '#9fd0ff'); break;
        case 'gaze': say(nameOf(e.id) + 'に見られた──呪いで回復が半分になる。', '#c090e0'); break;
        case 'roar': say('秤の番犬が吠えた──まわりの魔物が猛る！', '#ff5a4a'); break;
        case 'curio': {
          const nm = EG.CURIO_NAME[e.id] || '置き物';
          if (e.id === 'altar') say(nm + 'に「' + ((EG.CARDS[e.card] || {}).name || '札') + '」を捧げた──体力が' + e.heal + '戻り、まわりが清められた。', '#f0e8d0');
          if (e.id === 'pool') say(nm + 'に映ったのは、傷の反対側のレン──体力 ' + e.before + ' → ' + e.after + '、手札も入れ替わった。', '#9fd8ff');
          if (e.id === 'gear') say(nm + 'の歯車が一回転した──この層の地図と罠が分かった。', '#ffd24a');
          if (e.id === 'portrait') say(nm + 'が出口と宝箱をささやいた。代わりに「' + ((EG.CARDS[e.card] || {}).name || '札') + '」が風化した（威力0.7倍）。', '#ff8a7a');
          if (e.id === 'kaleido') say(nm + 'の色が止まった──この層で' + ((EG.ELEM[e.el] || {}).name || e.el) + 'の札が強まる（40手番）。', '#e0c8ff');
          if (e.id === 'steps') say(nm + 'が青白く浮かんだ──奥への道が見える。', '#9fd8ff');
          if (e.id === 'rune') say(nm + 'の赤い線が魔物の弱みを示した（' + e.n + '体、受ける打撃+20%）。', '#ff5a4a');
          if (e.id === 'statue') say(nm + 'が目を開けた──倒せば珍しい札が確実に出る。', '#ff5a4a');
          break;
        }
        case 'coin': say('古銭の加護──残響が1.5倍。', '#e8c878'); break;
        case 'bossIntent': {
          { const D0 = V.S.duel, pp = EG.player(V.S); if (D0 && D0.intent && D0.intent.key === 'storm' && pp && EG.F.terrain(V.S.floor, pp.x, pp.y) === 'water') say('足元は水──雷雨は水の上だと倍。水から離れてから構えよう。', '#ff7a6a'); /* 倍になるのは雷雨だけ（Codex デバッグ第1回） */ } /* 試遊レビュー第2回 */ say('予告：' + e.name, '#ff8a6a'); if (EG.SFX) { const D = V.S.duel, all = D && D.intent && D.intent.all; EG.SFX.play(all ? 'bell' : e.tiles && e.tiles.length ? 'warn' : 'open'); if (/猛り/.test(e.name) && !(D && D.rageSaid)) { if (D) D.rageSaid = true; EG.SFX.play('rage', 300); say('章の主が猛り始めた──この先、技は手番ごとに強くなる。', '#ff5a3a'); } } const b = V.S.duel && EG.getUnit(V.S, V.S.duel.boss); if (b) b.prepT = performance.now(); break; }
        case 'bossAct': { const b = V.S.duel && EG.getUnit(V.S, V.S.duel.boss); if (b) b.atkT = performance.now() + (e._d || 0); } say(((EG.BOSSES[e.boss] || {}).name || 'ボス') + '──' + e.name.replace(/（.*）/, '') + '！', '#ff6a4a'); break;
        case 'bossPhase': say(e.name + 'の様子が変わった（段階' + e.phase + '）。今の予告は変わらない。', '#ffb04a'); if (EG.SFX) EG.SFX.play('phase'); break;
        case 'bossStunned': say('ボスは崩れて動けない──予告の行動が止まった！', '#9fe6ff'); break;
        case 'bossCopy': say('写しが現れた。写しがいる間は本体への攻撃が1割減る。写しを打つと半分が本体にも届き、倒すと本体がむき出しになる。', '#b0c0d0'); break;
        case 'bossSwap': say('左右が入れ替わった！', '#b0c0d0'); break;
        case 'bossExposed': say(e.stake ? '杭が砕け、傾きがまた動き出す──本体に隙（弱み：被ダメージ×1.2）' : '写しが崩れ、本体に隙ができた（弱み：被ダメージ×1.2）', '#ffd08a'); if (EG.SFX) { EG.SFX.play('exposed'); if (e.stake) EG.SFX.play('guard'); } if (e.stake) fxText(e.at[0], e.at[1] - 0.8, '守り解除', '#ffd08a'); break; /* 改善提案8：杭を壊した瞬間に金属音と文字（2026-12-21） */
        case 'bossPitClose': say('穴がふさがった。', '#a89070'); break;
        case 'shardReflect': say('構えで天蓋の破片を弾き返した──主に' + e.amount + '！', '#ffe0a0'); if (EG.SFX) EG.SFX.play('guard'); break; /* 案917 */
        case 'bossTilt': say('天秤が' + (e.tilt > 0 ? '右' : '左') + 'へ傾いた。分銅と揺れは' + (e.tilt > 0 ? '右' : '左') + 'へずれる。', '#d8c090'); break;
        case 'bossStake': say('固定の杭が打たれた──傾きが止まり、本体が硬くなる（杭を壊せば隙ができる）。', '#c8a878'); if (EG.SFX) EG.SFX.play('trap'); break;
        case 'creakWarn': say(e.hold ? '塔が軋んでいる──が、重りの札が押さえている。' : '塔が軋んでいる──次の手番で' + (e.dir > 0 ? '右（東）' : '左（西）') + 'へ傾く。' + (e.even ? '（天秤が均衡：ぶつかっても傷は半分）' : ''), '#ffb04a'); if (EG.SFX) EG.SFX.play('warn'); break;
        case 'creak': say('塔が傾いた！ 全員が' + (e.dir > 0 ? '右' : '左') + 'へ滑る。', '#ffb04a'); if (EG.SFX) EG.SFX.play('rage'); V.shake = 6; break;
        case 'creakBoard': say('軋み板が鳴り、分銅が落ちた！ 天秤が' + (e.side > 0 ? '侵食' : '保存') + 'へ揺れる。', '#d8c090'); fxText(e.at[0], e.at[1] - 0.6, '分銅！', '#e8d0a0', e._d, 11); if (EG.SFX) EG.SFX.play('hit'); break;
        case 'skyShift': if (e.toLight) say('鏡片が光を集めた──光の帯が足元へ寄る。', '#ffe8a0'); break;
        case 'shellBreak': say(e.name + 'の殻が割れた──守りは半分、だが素早くなる！', '#c0d8ff'); fxText(e.at[0], e.at[1] - 0.6, '殻割れ', '#c0d8ff', e._d, 11); if (EG.SFX) EG.SFX.play('exposed', e._d); break;
        case 'duelEnd': break;
        case 'bossDown': say(e.name + 'を倒した！ 残響+' + e.echo + '。中央の階段へ。', '#ffd24a'); if (EG.SFX) EG.SFX.play('win'); break;
        case 'statueReward': say('番人が崩れた──珍しい刻板が現れる。', '#ffd24a'); break;
        case 'chestTrap': say('鍵穴の青い火──毒の煙が噴き出した！（残響は多め）', '#8ac83a'); break;
        case 'skip': if (e.id === 'p') say('動けない……', '#9fe6ff'); break;
        case 'chainCap': break;
        case 'linger': say(e.stage === 1 ? '残響が揺らぐ──出口の方角が光った（小地図）。' : '重い足音……秤の番犬が放たれた！', e.stage === 1 ? '#e8c878' : '#ff5a4a'); break;
        case 'pulled': fxText(e.at[0], e.at[1] - 0.5, '引き寄せ', '#c8c0ff', e._d); break;
        case 'reflect': say('鏡盾がはね返した！', '#a0c0ff'); break;
        case 'recall': say(e.card ? (EG.CARDS[e.card].name + 'を山札の上へ戻した。') : '戻す札が無い。', '#b48cff'); break;
        case 'icewall': say('氷柱が立ち上がった。', '#9fe6ff'); break;
        case 'gameover': say('レンは倒れた。', '#ff5a4a'); break;
      }
    }
  }

  // 決闘でもルール用の時計は継続する。記録には入室後の差分だけ使う。
  V.stageTurns = s => Math.max(0,s.turn-(s.duel?.entryTurn || 0));
  function afterAct(ev) {
    show(ev);
    const S = V.S;
    EG.seals?.record(S,ev);
    for (const e of ev) { if (e.t === 'died' && e.kind !== 'player' && e.id !== 'p') EG.stat(S, 'kills');  }
    if(S.over || ev.some(e=>e.t==='stairs')) EG.stat(S,'turns',V.stageTurns(S));
    if (S.over) S.lastFall = {ch:S.chapter,floor:S.floorNo,turn:V.stageTurns(S),loss:Math.floor(S.inv.echo/2), events:V.hist.slice(-5)};
    if (S.over) { V.runDir = null; if (EG.SFX) EG.SFX.play('lose', 500); waitThen(900, () => { V.ui.mode = 'dead'; EG.M1.sceneFx('wax'); }); return; } // 倒れる演出を見せてから
    if (ev.some(e=>e.t==='stairs')) (S.routeLog ||= []).push({ch:S.chapter,floor:S.floorNo,turn:V.stageTurns(S),hp:S.player.hp,max:S.player.hpMax,delta:S.balance.pending,echo:S.inv.echo});
    if (ev.some(e => e.t === 'stairs')) { V.runDir = null; if (EG.VFX) waitThen(650, () => { V.ui.mode = 'clear'; EG.M1.sceneFx('bars'); }); else V.ui.mode = 'clear'; return; } // 階段の光の柱を見せてから
    if (S.pendingReward > 0 && ev.some(e => e.t === 'bossDown')) { V.runDir = null; waitThen(1400, () => EG.M2.openReward(V)); return; }
    if (S.pendingReward > 0) { V.runDir = null; if (ev.some(e => e.t === 'chest')) waitThen(600, () => EG.M2.openReward(V)); else EG.M2.openReward(V); return; } // 宝箱の金の光を見せてから
    // 走るのを止める条件（設計04の4章）
    if (V.runDir) {
      const p = EG.player(S);
      const seeEnemy = S.floor.units.some(u => u.kind !== 'player' && EG.isVisible(S, u.x, u.y));
      const stop = seeEnemy || ev.some(e => e.t === 'rejected' || e.t === 'damage' || e.t === 'gain' || e.t === 'trap') ||
        S.floor.items.some(it => EG.F.cheb(it, p) <= 1) || countExits(S, p) > 2;
      if (stop) V.runDir = null;
    }
  }
  // 演出を見せる間だけ操作を止め、終わったら次の画面へ
  function waitThen(ms, fn) { V.ui.mode = 'vfxwait'; V.waitMs = ms; V.waitFn = fn; }
  function countExits(S, p) { let n = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (EG.F.walkable(S.floor, p.x + dx, p.y + dy)) n++; return n; }

  function act(action) {
    if (!V.S || V.S.over) return;
    const s=V.S, p=s.player, target=s.floor.stairs;
    if(!s.duel&&action.type==='move'){
      const pool=s.floor.curios?.find(c=>c.id==='pool'&&!c.used&&c.x===p.x+action.dx&&c.y===p.y+action.dy);
      const after=EG.poolHealth(p);
      if(pool&&after<p.hp){
        const key=['pool',s.layer,p.x,p.y,pool.x,pool.y,p.hp].join(',');
        if(V.stairWarning!==key||performance.now()<V.poolReady){
          if(V.stairWarning!==key)say('鏡像の泉　体力 '+p.hp+' → '+after+'、手札を交換。使うなら少し待って同じ方向へ。','#ffb897');
          V.runDir=null;V.stairWarning=key;V.poolReady=performance.now()+300;return;
        }
      }
    }
    if(!s.duel && s.floorNo===EG.CONST.FLOORS_PER_CHAPTER && s.celia?.accepted && !s.celia.got?.[s.chapter] &&
       action.type==='move' && target && p.x+action.dx===target.x && p.y+action.dy===target.y && s.floor.chests.some(t=>!t.opened)){
      const key=[s.layer,p.x,p.y].join(',');
      if(V.stairWarning!==key){ V.runDir=null; V.stairWarning=key; say('兄の刻板がまだない。先に進むならもう一度、階段へ。','#ffb897'); return; }
    }
    V.stairWarning=null; V.sealNotice=null;
    const fl0 = V.S.floor; V.prevTerrain = { fl: fl0, t: fl0.terrain.slice() }; // 演出が届くまで前の地形を見せる
    V.expKey=null;
    const ev = V.S.duel ? EG.duelAct(V.S, action) : EG.playerAct(V.S, action);
    if(!s.duel && action.type==='move') V.stopUntil=performance.now()+210;
    afterAct(ev);
  }

  // 場面の切り替わりの演出（案100 #92 帰還の錨・#95 塔頂の鐘・#96 鉄格子の落下・#98 記憶の閃き・#100 幕引きの蝋）
  const TRANS_LIFE = { anchor: 1100, bell: 2000, bars: 900, flash: 900, wax: 2600 };
  EG.M1.sceneFx = function (kind, o) { V.trans = Object.assign({ kind, t0: null, life: TRANS_LIFE[kind] || 1000 }, o || {}); };
  function drawTrans(ctx, time) {
    const T = V.trans; if (!T) return;
    if(EG.prefs?.calm && ['flash','bars','bell','anchor'].includes(T.kind)){V.trans=null;return;}
    if (T.t0 == null) T.t0 = time;
    const age = time - T.t0, k = age / T.life; if (k >= 1 && T.kind !== 'wax') { V.trans = null; return; }
    const fade = k < 0.8 ? 1 : Math.max(0, (1 - k) / 0.2);
    const R = (s) => { const x = Math.sin(s * 91.7 + 3.1) * 43758.5453; return x - Math.floor(x); };
    ctx.save();
    switch (T.kind) {
      case 'anchor': { // 帰還の錨：鎖つきの錨が上から落ち、床に刺さって青い輪が広がる
        const hit = 0.35, y = k < hit ? -40 + (k / hit) * 170 : 130, cx = 240;
        ctx.strokeStyle = 'rgba(120,110,96,' + fade + ')'; ctx.lineWidth = 2; ctx.setLineDash([3, 2]); ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, y - 14); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(90,96,110,' + fade + ')'; ctx.fillRect(cx - 2, y - 16, 4, 22); ctx.fillRect(cx - 9, y - 12, 18, 3);
        ctx.strokeStyle = 'rgba(90,96,110,' + fade + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, y - 2, 11, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        if (k >= hit) { const r = (k - hit) / (1 - hit); for (let i = 0; i < 3; i++) { const rr = r * 160 - i * 22; if (rr <= 0) continue; ctx.strokeStyle = 'rgba(122,215,255,' + (fade * (1 - rr / 160)) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, 136, rr, rr * 0.35, 0, 0, 6.28); ctx.stroke(); } for (let i = 0; i < 14; i++) { const a = R(i) * Math.PI, d = r * 70 * (0.5 + R(i + 4)); ctx.fillStyle = 'rgba(200,190,170,' + fade * (1 - r) + ')'; ctx.fillRect(cx + Math.cos(a) * d * (i % 2 ? 1 : -1), 136 - Math.sin(a) * d * 0.5, 2, 2); } }
        break;
      }
      case 'bell': { // 塔頂の鐘：鐘が揺れて鳴り、金の音の輪と章の名
        const sw = Math.sin(age / 160) * 0.5 * (1 - k), cx = 240, cy = 70;
        ctx.fillStyle = 'rgba(0,0,0,' + 0.6 * fade + ')'; ctx.fillRect(0, 0, 480, 224);
        ctx.translate(cx, cy - 30); ctx.rotate(sw); ctx.fillStyle = 'rgba(176,136,56,' + fade + ')';
        ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.lineTo(16, 34); ctx.lineTo(20, 40); ctx.lineTo(-20, 40); ctx.lineTo(-16, 34); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,224,138,' + fade + ')'; ctx.fillRect(-14, 34, 28, 2); ctx.fillStyle = 'rgba(60,40,20,' + fade + ')'; ctx.fillRect(-2 + Math.sin(age / 160 + 1) * 6, 40, 4, 5);
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.restore(); ctx.save();
        for (let i = 0; i < 4; i++) { const t = ((age / 700) - i * 0.25); if (t < 0 || t > 1) continue; ctx.strokeStyle = 'rgba(255,210,74,' + (fade * (1 - t)) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 20 + t * 140, 0, 6.28); ctx.stroke(); }
        ctx.textAlign = 'center'; ctx.font = 'bold 16px ' + FONT; ctx.fillStyle = 'rgba(232,200,120,' + fade * Math.min(1, age / 500) + ')';
        ctx.fillText('第' + T.ch + '章　' + (EG.CHAPTER_NAME[T.ch] || ''), cx, 150); ctx.textAlign = 'left';
        break;
      }
      case 'bars': { // 鉄格子の落下：背後に格子が落ちて跳ね、土埃
        const fall = Math.min(1, k / 0.35), bounce = k > 0.35 && k < 0.5 ? Math.sin((k - 0.35) / 0.15 * Math.PI) * 6 : 0, by = -224 + fall * 224 - bounce;
        ctx.fillStyle = 'rgba(40,36,34,' + 0.9 * fade + ')';
        for (let x = 16; x < 480; x += 32) ctx.fillRect(x, by, 5, 224);
        ctx.fillRect(0, by + 40, 480, 4); ctx.fillRect(0, by + 180, 480, 4);
        ctx.fillStyle = 'rgba(120,110,100,' + 0.6 * fade + ')'; for (let x = 17; x < 480; x += 32) ctx.fillRect(x, by, 1, 224);
        if (k > 0.35) for (let i = 0; i < 30; i++) { const r = (k - 0.35) / 0.65; ctx.fillStyle = 'rgba(160,140,110,' + fade * (1 - r) + ')'; ctx.fillRect(R(i) * 480, 220 - r * 30 * R(i + 9), 2, 2); }
        break;
      }
      case 'flash': { // 記憶の閃き：白い閃光の合間に、札の影が一瞬ずつ浮かぶ
        const n = Math.floor(k * 6), on = Math.floor(age / 75) % 2 === 0;
        if (on) { ctx.fillStyle = 'rgba(255,250,235,' + 0.35 * (1 - k) + ')'; ctx.fillRect(0, 0, 480, 270); }
        for (let i = 0; i <= n && i < 6; i++) { const x = 60 + R(i) * 340, y = 40 + R(i + 7) * 140, a = (1 - k) * (i === n ? 1 : 0.35); ctx.strokeStyle = 'rgba(232,224,200,' + a + ')'; ctx.strokeRect(x + 0.5, y + 0.5, 26, 38); ctx.fillStyle = 'rgba(232,224,200,' + a * 0.25 + ')'; ctx.fillRect(x, y, 27, 39); }
        break;
      }
      case 'wax': { // 幕引きの蝋：上から暗い赤の蝋が垂れ、幕を下ろす（倒れた画面の後ろに残る）
        const kk = Math.min(1, k);
        ctx.fillStyle = 'rgba(70,10,12,0.92)';
        for (let x = 0; x < 480; x += 8) { const sp = 0.6 + R(x) * 0.8, len = Math.min(290, kk * 300 * sp); ctx.fillRect(x, 0, 8, len); ctx.beginPath(); ctx.arc(x + 4, len, 4, 0, 6.28); ctx.fill(); }
        ctx.fillStyle = 'rgba(150,40,36,0.5)'; for (let x = 2; x < 480; x += 16) { const len = Math.min(290, kk * 300 * (0.6 + R(x) * 0.8)); ctx.fillRect(x, 0, 1, len - 4); }
        break;
      }
    }
    ctx.restore();
  }

  // 踏破 → 拠点（天秤の間）→ 出発で次の層（設計02の1章：1章は「拠点→①→精算」）
  function nextFloor() { EG.M2.openHub(V); }
  // 倒れたとき（設計02の4章）：残響と素材の半分を失い、天秤は左へ+5、拠点へ。同じ層（章の主）に挑み直す
  function fallBack() {
    V.hurt = [];
    const S = V.S, lost = Math.floor(S.inv.echo / 2);
    if(S.difficulty==='normal'&&(S.cycle||1)===1)
      S.stageFalls=Math.min(2,(S.stageFalls||0)+1);
    S.inv.echo -= lost;
    for (const k in S.inv.materials) S.inv.materials[k] = Math.ceil(S.inv.materials[k] / 2);
    S.balance.pending += 5; S.over = false; S.retry = true; S.retries = (S.retries || 0) + 1;
    EG.stat(S, 'deaths');
    if (S.floor) S.floor.lampPaid = true; // 倒れた層の灯火は数えない
    V.trans = null; V.fx = []; V.anim = {}; if (EG.VFX) EG.VFX.clear();
    V.hubNote = '倒れて戻った──残響−' + lost + '・素材は半分・天秤 侵食+5。同じ' + (S.duel && !S.duel.done ? '章の主' : '層') + 'に挑み直せる';
    EG.M2.openHub(V);
  }
  EG.M1.depart = function () {
    const S = V.S;
    // 旧版で最終勝利後に倒れ、結末を見られないまま拠点へ戻った記録を救済。
    if (EG.M2.unfinishedEnding(S)) {
      S.flags ||= {}; S.flags.sum5=true; S.retry=false;
      V.ui.mode='summary'; return;
    }
    if (S.retry) S.retry = false; // 倒れて戻ったときは、同じ層（作りは変える）へ
    else { S.floorNo++; S.layer++; S.stageFalls=0; }
    S.where = 'floor';
    V.chestGuide=false; V.stopUntil=0; V.log=[]; V.hurt=[]; V.bossAct=null; V.stairWarning=null;
    EG.M1.sceneFx('anchor');
    if (S.floorNo > EG.CONST.FLOORS_PER_CHAPTER && EG.BOSS_OF && EG.BOSS_OF[S.chapter] && !(S.bossDone || {})[S.chapter] && !V.noBoss) {
      if (S.chapter === 5 && !S.finale && EG.M4 && !V.noFinale) return startFinale(); // 5章は総力戦：④封護→③突破→②対面戦
      startBossDuel();
      return;
    }
    nextChapterOrFloor();
  };
  // 2周目（設計01の5章・08の m24）。デッキと素材は持ち越さず、見た結末・周の数・（侵食なら）前の周のレンを持ち越す
  function newCycle() {
    const old = V.S, k = EG.endingOf(old), cycle = (old.cycle || 1) + 1, endings = Object.assign({}, old.endings || {}, { [k]: true });
    const prevRen = k === 'erode' ? { deck: EG.player(old).deck.slice(), hpMax: EG.player(old).hpMax } : null;
    EG.startRun(((Date.now() & 0xffff) ^ (cycle * 7919)) >>> 0, 1);
    Object.assign(V.S, { cycle, endings, prevRen, seals:old.seals||{}, legacyCard: EG.ENDING_CARD[k] });
    EG.enterFloor(V.S, (V.S.seed + V.S.layer * 101) >>> 0); { const p = EG.player(V.S); V.cam = { x: p.x, y: p.y }; V.anim = {}; } // 周の強さで最初の層を作り直す
    EG.save.write(V.S);
    say(cycle + '周目──塔はまた1章から。敵が少し強い。最初の報酬に前の結末の札が並ぶ。' + (prevRen ? '最上天蓋には、前の周のレンがいる。' : ''), '#ffd24a');
    EG.M1.sceneFx('flash');
  }
  // 総力戦（設計01の4章「4モード連動の総力戦（④防衛→③突破→②対面戦で決着）」。作成中・2026-12-21）
  EG.FINALE_GIFT = 120;
  function startFinale() {
    const S = V.S; V.finale = { def: null };
    S.inv.echo += EG.FINALE_GIFT;
    EG.M4.open(V, { finale: true }); V.ui.hubSaved = null;
    say('総力戦──セリアの討伐隊が最上天蓋に迫る。天秤が残響を' + EG.FINALE_GIFT + '預けた。罠で3波を退け、そのあと天秤の芯へ。', '#ffd24a');
    if (EG.SFX) EG.SFX.play('rage');
  }
  EG.M1.finaleNext = function (step, res, D) {
    const S = V.S;
    if (step === 'def') {
      V.finale.def = !!(res && res.win);
      if (EG.M3 && EG.M3.ready() && D) { EG.M3.openBreach(V, D, (r) => EG.M1.finaleNext('breach', r)); return; }
      return EG.M1.finaleNext('breach', { reached: false, skipped: true });
    }
    if(res.reached && S.breachRecord?.traps===0) EG.seals?.grant(S,'core');
    if (!V.finale.def) S.balance.pending = (S.balance.pending || 0) + 2;
    S.finale = { def: V.finale.def, breach: !!res.reached }; V.finale = null;
    startBossDuel();
  };
  function startBossDuel() {
    const S = V.S;
    {
      // 章末ボス（札の対面戦・段5）
      EG.duelStart(S);
      S.duel.entryTurn=S.turn;
      // 周回補正は makeEnemy で適用済み。
      if (S.finale && S.chapter === 5) { // 総力戦の結果が対面戦に響く
        const b = EG.getUnit(S, S.duel.boss);
        if (b) {
          if (S.finale.def) { b.hp = Math.round(b.hp * 0.9); say('封護で討伐隊を退けた──天秤の主は消耗している（体力−10%）。', '#9fe0a0'); }
          else { b.hpMax = Math.round(b.hpMax * 1.1); b.hp = b.hpMax; say('核を奪われた──天秤が侵食へ傾き、主が力を増した（体力+10%）。', '#ff8a6a'); }
          if (S.finale.breach) { const rounds=EG.breachRounds(S); EG.addStatus(S,b,'exposed',rounds,[]); say('芯に到達。最初の'+rounds+'ラウンド、主に与えるダメージ×1.2。', '#9fe0a0'); }
        }
      }
      const p = EG.player(S); V.anim = {}; V.cam = { x: p.x, y: p.y }; p.hp = p.hpMax;
      EG.save.write(S);
      V.ui.mode = 'play';
      EG.M1.sceneFx('bell', { ch: S.chapter, boss: EG.BOSSES[EG.BOSS_OF[S.chapter]].name });
      if (EG.TALK) EG.TALK.check(V, 'boss');
      say('章の主──' + EG.BOSSES[EG.BOSS_OF[S.chapter]].name + '。札の対面戦：灯3・手札5枚。赤い予告のマスをよけ、待つ（Q）でラウンドを終える。', '#ff8a6a');
    }
  }
  function nextChapterOrFloor() {
    const S = V.S;
    S.duel = null;
    if (S.floorNo > EG.CONST.FLOORS_PER_CHAPTER) {
      if (S.chapter >= 5) say('塔の頂を越えた。最上天蓋をもう一度歩く。', '#e8c878');
      S.chapter = Math.min(5, S.chapter + 1); S.floorNo = 1;
      if (S.chapter === 4 && !(S.flags || {}).ch4said) { S.flags = S.flags || {}; S.flags.ch4said = true; say('4章 天秤の軋み──12手番ごとに塔が傾き、全員が1マス滑る。軋み板を踏むと、まわりの敵に分銅が落ちる。', '#ffd08a'); }
      if (S.chapter === 5 && !(S.flags || {}).ch5said) { S.flags = S.flags || {}; S.flags.ch5said = true; say('5章 最上天蓋──天窓から光の帯が差す。光の中の霊は弱る。帯はゆっくり動く。', '#ffd08a'); }
      EG.M1.sceneFx('bell', { ch: S.chapter });
    }
    EG.enterFloor(S, (S.seed + S.layer * 101 + (S.retries || 0) * 7919) >>> 0);
    const p = EG.player(S); V.anim = {}; V.cam = { x: p.x, y: p.y };
    if (EG.TALK && S.floorNo === 1) EG.TALK.check(V, 'chapter'); // 章に入った時の場面
    // 1章は「拠点→①→精算」が1周（設計02の1章）。拠点ができるまでは、層に入るたびに周の始めとして体力を戻す
    p.hp = p.hpMax;
    EG.save.write(S); // 自動セーブ
    V.ui.mode = 'play';
    if(S.stageFalls)say('再挑戦の加護　この層の魔物の攻撃・魔力 −'+(S.stageFalls*10)+'%','#9ae4d8');
    say('第' + S.chapter + '章 ' + (EG.CHAPTER_NAME[S.chapter] || '') + '　第' + S.floorNo + '層。'+(S.chapter===1?'敵に向かって歩くと攻撃。薬は I キー。':''), '#e8c878');
  }

  // ---------- 入力 ----------
  EG.M1.onCommand = function (cmd) {
    const ui = V.ui;
    if (cmd.c==='cancel' && V.stairWarning) {V.stairWarning=null;return;}
    if (cmd.repeat && (V.stairWarning || V.talk || !['play','aim','hub','defPlace','inspect'].includes(ui.mode))) return;
    if (V.talk && EG.TALK) {
      EG.TALK.command(V, cmd);
      if(!V.talk){
        for(const line of V.log)line.t=0;
        if(ui.mode==='hub')ui.hub.blockEditUntil=performance.now()+280;
      }
      return;
    } // 会話の箱（data/story.js）
    if (ui.help) { if (cmd.c !== 'dir') ui.help = false; return; } // 早見表は何か押すと閉じる
    if(cmd.c==='guidePath'){
      if(ui.mode==='play'&&!V.S.duel){
        const f=V.S.floor;
        const known=f.chests.some(c=>!c.opened&&f.seen[c.y*f.w+c.x]);
        V.chestGuide=!!(V.guiding&&!V.chestGuide&&known);
        V.guiding=V.chestGuide||!V.guiding;
        if(V.guiding)say(V.chestGuide?'発見済みの宝箱へ。最後の一歩で開く。':'数字は入力回数。「滑」は氷で2マス進む。宝箱発見後は再度押すと宝箱へ。','#9ae4d8');
      }
      return;
    }
    if (cmd.c === 'help') { V.runDir=null; if (ui.mode === 'play' || ui.mode === 'aim') ui.help = true; else if (ui.mode === 'hub') EG.M2.hubCommand(V, { c: 'check' }); return; }
    if (cmd.c === 'copylog') { // 案1017：直近30行の記録を写す（作者が押した時だけ。不具合の報告用）
      const S = V.S, txt = ['残響の天秤迷宮（作成中）の記録 ' + new Date().toLocaleString(), S ? ('第' + S.chapter + '章 第' + S.floorNo + '層 手番' + S.turn + ' 体力' + (S.player ? S.player.hp + '/' + S.player.hpMax : '') + ' 種' + S.seed) : ''].concat(V.hist || []).join('\n');
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => say('直近の記録' + (V.hist || []).length + '行を写した（貼り付けて送れる）。', '#9fd0ff'), () => { try { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); say(ok ? '直近の記録を写した（貼り付けて送れる）。' : '写せなかった（ブラウザが許していない）。', ok ? '#9fd0ff' : '#ff8a7a'); } catch (er) { say('写せなかった。', '#ff8a7a'); } });
      return;
    }
    if (cmd.c === 'padlost') { if (/^def/.test(ui.mode)) ui.paused = true; say('コントローラが外れた。' + (/^def/.test(ui.mode) ? '一時停止した。' : 'つなぎ直すか、キーボードで続けられる。'), '#ffb04a'); return; } // 案943
    if (ui.mode === 'vfxwait') return;
    if (ui.mode === 'title') {
      const sv = titleSave();
      // 2026-12-20 試遊の改善：選択の初期値は「続きから」(1)にそろえる。押せるのはボタンの中だけ。はじめからは確認してから
      if (sv) {
        if (ui.tsel == null) ui.tsel = 1;
        if (cmd.c === 'dir' && cmd.dy) { ui.tsel = ui.tsel ? 0 : 1; ui.tconfirm = false; return; }
        if (cmd.c === 'cancel') { ui.tconfirm = false; return; }
        if (cmd.c === 'tap') {
          const inBtn = cmd.x >= 160 && cmd.x <= 320;
          const hit = inBtn && cmd.y >= 137 && cmd.y <= 155 ? 0 : inBtn && cmd.y >= 159 && cmd.y <= 177 ? 1 : -1;
          if (hit < 0) return; // 余白は何もしない
          if (hit !== ui.tsel) { ui.tsel = hit; ui.tconfirm = false; if (hit === 0) return; }
        }
        if (cmd.c !== 'ok' && cmd.c !== 'tap') return;
        if (ui.tsel === 1) return continueRun(sv);
        if (!ui.tconfirm) { ui.tconfirm = true; return; } // 1回目は確認だけ
        ui.tconfirm = false;
      }
      if (cmd.c === 'ok' || cmd.c === 'tap') {
        EG.startRun((Date.now() & 0xffff) >>> 0, 1); EG.M1.sceneFx('flash');
        const m = EG.meta.load(); if (m.crystals > 0) { V.S.inv.echo += m.crystals * 20; say('前の塔の残響の結晶が溶けた──残響+' + m.crystals * 20 + '。', '#9fd0ff'); m.crystals = 0; EG.meta.save(m); }
        EG.save.write(V.S);
      }
      return;
    }
    if (ui.mode === 'reward') return EG.M2.rewardCommand(V, cmd);
    if (ui.mode === 'hub') {
      // 会話や踏破画面を閉じた直後、決定の連打で先頭の札が外れないようにする。
      const h=ui.hub;
      if((cmd.c==='ok'||cmd.c==='tap') && performance.now()<h.blockEditUntil && h.focus==='deck' && !h.panel)return;
      if(cmd.c==='dir'||cmd.c==='cancel')h.blockEditUntil=0;
      return EG.M2.hubCommand(V, cmd);
    }
    if (/^def/.test(ui.mode)) return EG.M4.onCommand(cmd); // ④防衛
    if (ui.mode === 'inspect') return EG.M3.onCommand(cmd); // ③視察
    if (ui.mode === 'summary') { if (cmd.c === 'ok' || cmd.c === 'tap') { if (V.S.chapter >= 5 && (V.S.duel?.done || V.S.bossDone?.[5])) { ui.mode = 'ending'; ui.endT = performance.now(); ui.endSel = 0; V.S.atEnding = true; V.S.endings = V.S.endings || {}; V.S.endings[EG.endingOf(V.S)] = true; if(EG.endingOf(V.S)==='free')EG.seals?.grant(V.S,'scales'); EG.save.write(V.S); } else nextFloor(); } return; }
    if (ui.mode === 'ending') { // 結末（案914）：2周目を始めるか、天秤の間へ戻るか
      if (cmd.c === 'cancel') { ui.confirmCycle = 0; ui.endSel = 1; return; }
      if (cmd.c === 'dir' && (cmd.dx || cmd.dy)) { ui.confirmCycle = 0; ui.endSel ^= 1; return; }
      if (performance.now() - ui.endT < 1500) return;
      if (cmd.c === 'tap') {
        const hit = [150,330].findIndex(x => Math.abs(cmd.x-x)<80 && cmd.y>=212 && cmd.y<230);
        if (hit < 0) return;
        ui.endSel = hit;
      }
      if (cmd.c === 'ok' || cmd.c === 'tap') {
        if (ui.endSel) { delete V.S.atEnding; nextFloor(); }
        else if (!ui.confirmCycle) ui.confirmCycle = performance.now();
        else if (performance.now()-ui.confirmCycle > 450) newCycle();
      }
      return;
    }
    if (ui.mode === 'dead' || ui.mode === 'clear') {
      if (cmd.c === 'ok' || cmd.c === 'tap') {
        if (ui.mode === 'dead') fallBack();
        else if (V.S.duel && V.S.duel.done && !(V.S.flags && V.S.flags['sum' + V.S.chapter])) { V.S.flags = V.S.flags || {}; V.S.flags['sum' + V.S.chapter] = true; ui.mode = 'summary'; if (V.S.chapter >= 5 && V.S.balance) { V.S.balance.value = Math.max(-100, Math.min(100, V.S.balance.value + (V.S.balance.pending || 0))); V.S.balance.pending = 0; } } /* 5章：最終戦の分も結末の前に精算する（Codex デバッグ第1回） */
        else nextFloor();
      }
      return;
    }
    const S = V.S, p = EG.player(S);
    if (cmd.c === 'tap') return onTap(cmd.x, cmd.y);
    if (ui.mode === 'aim') {
      if (cmd.c === 'dir') { const d = EG.dirIndex(cmd.dx, cmd.dy); if (d >= 0) ui.dir = d; return; }
      if (cmd.c === 'ok' || (cmd.c === 'card' && cmd.n === ui.slot)) { ui.mode = 'play'; act({ type: 'card', slot: ui.slot, dir: ui.dir }); return; }
      if (cmd.c === 'cancel') { ui.mode = 'play'; return; }
      if (cmd.c === 'card') { if (p.hand[cmd.n]) ui.slot = cmd.n; return; }
      if (cmd.c === 'wait') { ui.mode = 'play'; act({ type: 'wait', cycle: ui.slot }); return; } // 狙い中に待つ＝その札を底へ
      return;
    }
    if (cmd.c === 'dir') {
      // 通路で方向を連打していても接敵後に背を向けて歩き続けない。
      if(!S.duel && (cmd.repeat || performance.now()<V.stopUntil) && EG.F.walkable(S.floor,p.x+cmd.dx,p.y+cmd.dy)
        && !EG.F.unitAt(S.floor,p.x+cmd.dx,p.y+cmd.dy)
        && S.floor.units.some(u=>u.kind==='monster'&&u.hp>0&&EG.isVisible(S,u.x,u.y)&&EG.F.cheb(u,p)<=2)){
          if(!V.stopNotice||performance.now()>V.stopNotice){
            say('接敵で停止。敵の方向で攻撃、移動は一度離して再入力。','#ffcc86');
            V.stopNotice=performance.now()+1800;
          }
          V.runDir=null;return;
      }
      if (EG.M3 && !(S.duel) && EG.M3.tryEnter(V, cmd.dx, cmd.dy)) { V.runDir = null; return; } // 視察の扉に体当たり → ③
      if (cmd.run) V.runDir = [cmd.dx, cmd.dy];
      act({ type: 'move', dx: cmd.dx, dy: cmd.dy });
    }
    else if (cmd.c === 'card') { if (p.hand[cmd.n]) { const card = EG.CARDS[p.hand[cmd.n]]; ui.slot = cmd.n; ui.dir = p.facing; if (card.shape === 'self' || card.shape === 'sight' || card.shape === 'around') act({ type: 'card', slot: cmd.n, dir: p.facing }); else ui.mode = 'aim'; } }
    else if (cmd.c === 'wait') act({ type: 'wait' });
    else if (cmd.c === 'search') { if (S.duel && !S.duel.done) { if (p.hand[3]) EG.M1.onCommand({ c: 'card', n: 3 }); } else act({ type: 'search' }); }
    else if (cmd.c === 'item') { if (S.inv.items.i01 > 0) act({ type: 'item', item: 'i01' }); else say('苔の薬が無い。', '#9a9080'); }
  };

  // タッチのボタン配置
  const BTN = {
    pad: { cx: 46, cy: 176, r: 13 },
    wait: { x: 436, y: 160, w: 40, h: 20, label: '待つ' },
    search: { x: 436, y: 184, w: 40, h: 20, label: '調べる' },
    item: { x: 436, y: 136, w: 40, h: 20, label: '薬' },
    ok: { x: 392, y: 184, w: 40, h: 20, label: '決定' },
    cancel: { x: 392, y: 160, w: 40, h: 20, label: '取消' },
  };
  const inR = (b, x, y) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;
  const inDuel = () => !!(V.S && V.S.duel && !V.S.duel.done);
  const nCards = () => inDuel() ? 5 : 3;
  function cardRect(i) { return inDuel() ? { x: 128 + i * 61, y: HUD_Y + 4, w: 59, h: 38 } : { x: 128 + i * 100, y: HUD_Y + 4, w: 96, h: 38 }; }

  function onTap(x, y) {
    const S = V.S, p = EG.player(S), ui = V.ui;
    const guideY=S.chapter===4||S.floor.light?21:3;
    if(!S.duel&&ui.mode==='play'&&x>=206&&x<364&&y>=guideY&&y<guideY+16)return V.onCommand({c:'guidePath'});
    if (EG.input.device === 'touch' && V.hintDev !== 'touch') { V.hintDev = 'touch'; say(hintText(), '#9a9080'); }
    for (let i = 0; i < nCards(); i++) if (inR(cardRect(i), x, y)) return EG.M1.onCommand({ c: 'card', n: i });
    const touch = EG.input.device === 'touch';
    if (touch && !EG.phonePad?.on) {
      if (inR(BTN.wait, x, y)) return EG.M1.onCommand({ c: 'wait' });
      if (inR(BTN.search, x, y)) return EG.M1.onCommand({ c: 'search' });
      if (inR(BTN.item, x, y)) return EG.M1.onCommand({ c: 'item' });
      if (ui.mode === 'aim' && inR(BTN.ok, x, y)) return EG.M1.onCommand({ c: 'ok' });
      if (ui.mode === 'aim' && inR(BTN.cancel, x, y)) return EG.M1.onCommand({ c: 'cancel' });
      // 仮想十字（3×3のボタン）
      const { cx, cy, r } = BTN.pad;
      const gx = Math.floor((x - (cx - r * 1.5)) / r), gy = Math.floor((y - (cy - r * 1.5)) / r);
      if (gx >= 0 && gx < 3 && gy >= 0 && gy < 3) { const dx = gx - 1, dy = gy - 1; if (dx || dy) return EG.M1.onCommand({ c: 'dir', dx, dy }); return EG.M1.onCommand({ c: 'wait' }); }
    }
    if (y >= HUD_Y) return;
    // マスを叩く：その方向へ1歩（狙い中は向きを決める）
    const camX = V.cam.x - VW / 2 + 0.5, camY = V.cam.y - VH / 2 + 0.5;
    const tx = Math.floor(camX + x / TS), ty = Math.floor(camY + y / TS);
    const dx = Math.sign(tx - p.x), dy = Math.sign(ty - p.y);
    if (!dx && !dy) return EG.M1.onCommand({ c: ui.mode === 'aim' ? 'ok' : 'wait' });
    EG.M1.onCommand({ c: 'dir', dx, dy });
  }

  // ---------- 毎フレーム ----------
  EG.M1.update = function (dt) {
    if (V.S && V.ui.mode !== 'title' && V.ui.mode !== 'summary') V.S.playMs = (V.S.playMs || 0) + Math.min(dt, 250); // 遊んだ時間（止まっている画面の長居は 250ms で頭打ち）
    for (const f of V.fx) f.t += dt;
    V.fx = V.fx.filter(f => f.t < f.life);
    if (EG.VFX) EG.VFX.update(dt, V);
    if (EG.BGM) EG.BGM.update(V, dt); // 曲（場面で切り替え・Mで消音）
    if (V.ui.mode === 'vfxwait') { V.waitMs -= dt; if (V.waitMs <= 0) { const fn = V.waitFn; V.waitFn = null; V.ui.mode = 'play'; fn && fn(); } }
    for (const l of V.log) l.t += dt;
    if (/^def/.test(V.ui.mode)) { EG.M4.update(dt); return; } // ④防衛
    if (V.ui.mode === 'inspect') { EG.M3.update(dt); return; } // ③視察
    if (!V.S || !V.S.floor) return;
    // 体の見た目の位置を、本当の位置へなめらかに寄せる
    const k = Math.min(1, dt / 70);
    const alive = new Set();
    for (const u of V.S.floor.units) {
      alive.add(u.id);
      const a = V.anim[u.id] || (V.anim[u.id] = { x: u.x, y: u.y });
      a.x += (u.x - a.x) * k; a.y += (u.y - a.y) * k;
      if (Math.abs(u.x - a.x) > 6 || Math.abs(u.y - a.y) > 6) { a.x = u.x; a.y = u.y; }
    }
    for (const id in V.anim) if (!alive.has(id)) delete V.anim[id];
    const p = EG.player(V.S);
    // 決闘では手前に移動しても奥の危険マスを比較欄の下に隠さない。
    if(inDuel() && EG.skin){V.cam.x=(V.S.floor.w-1)/2;V.cam.y=(V.S.floor.h-1)/2-.5;}
    else if (p) { const kc = Math.min(1, dt / 110); V.cam.x += (p.x - V.cam.x) * kc; V.cam.y += (p.y - V.cam.y) * kc; }
    if (V.shake) V.shake = Math.max(0, V.shake - dt / 40);
    // 走る：1手番ずつ（0.06秒ごと）
    if (V.runDir && !V.talk && !V.ui.help && V.ui.mode === 'play') {
      V.runT = (V.runT || 0) + dt;
      if (V.runT > 60) { V.runT = 0; act({ type: 'move', dx: V.runDir[0], dy: V.runDir[1] }); }
    }
  };

  // ---------- 画面の上に重ねるもの ----------
  EG.M1.draw = function (ctx, time) { drawMain(ctx, time); if (!EG.skin && V.talk && EG.TALK) EG.TALK.draw(ctx, V, time); }; // 会話の箱はいちばん上に
  function drawMain(ctx, time) {
    const ui = V.ui;
    if (ui.mode === 'title') return EG.skin ? undefined : drawTitle(ctx, time);
    if (ui.mode === 'hub') { EG.M2.drawHub(ctx, V, time); return drawTrans(ctx, time); }
    if (/^def/.test(ui.mode)) { EG.M4.draw(ctx, time); return drawTrans(ctx, time); } // ④防衛
    if (ui.mode === 'inspect') { EG.M3.draw(ctx, time); return drawTrans(ctx, time); } // ③視察
    ctx.save();
    if (V.shake && !EG.prefs?.steady) ctx.translate(Math.round((Math.random() - 0.5) * V.shake), Math.round((Math.random() - 0.5) * V.shake));
    EG.render2d(ctx, V, time);
    if(ui.mode==='play' && !V.S.duel){
      const s=V.S, p=s.player, f=s.floor;
      const px=x=>Math.round((x-V.cam.x)*TS+LW/2), py=y=>Math.round((y-V.cam.y)*TS+HUD_Y/2);
      if(s.chapter===4 && s.turn%12===11){
        const dx=Math.floor(s.turn/12)%2?1:-1, x=p.x+dx;
        const blocked=!EG.F.walkable(f,x,p.y);
        ctx.strokeStyle=blocked?'#e59570':'#ffdc81';ctx.lineWidth=1;
        ctx.strokeRect(px(blocked?p.x:x)-7.5,py(p.y)-7.5,15,15);
        ctx.fillStyle=ctx.strokeStyle;ctx.font='bold 10px '+FONT;
        ctx.fillText(blocked?'壁':dx>0?'→':'←',px(p.x)-5,py(p.y)-12);
      }
      if(f.light && s.turn%8===7){
        ctx.fillStyle='#ffdf92';
        for(let dx=-8;dx<=8;dx++){
          const x=p.x+dx;
          if(EG.isVisible(s,x,p.y)&&EG.isLit({light:{...f.light,shift:f.light.shift+1}},x))
            ctx.fillRect(px(x)-6,py(p.y)+6,12,2);
        }
      }
    }
    if (EG.M3) EG.M3.drawDoor(ctx, V, time); // 視察の扉
    ctx.restore();
    drawHud(ctx, time);
    drawTrans(ctx, time);
    if (ui.mode === 'dead') overlay(ctx, 'レンは倒れた', '第' + V.S.chapter + '章 ' + (V.S.duel?'章の主':'第'+V.S.floorNo+'層') + '　残響 ' + V.S.inv.echo + ' → ' + Math.ceil(V.S.inv.echo / 2), '決定で天秤の間へ　残響・素材半減／侵食+5');
    if (ui.mode === 'dead') { const c = deathCause(); if (c) { ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.fillRect(0, 172, LW, 30); ctx.textAlign = 'center'; ctx.font = '10px ' + FONT; ctx.fillStyle = '#ff9a7a'; ctx.fillText(c[0], 240, 184, 454); ctx.fillStyle = '#f2dbab'; ctx.fillText(c[1], 240, 197, 454); ctx.textAlign = 'left'; } }
    if (ui.mode === 'summary') drawSummary(ctx, time);
    if (ui.mode === 'ending') drawEnding(ctx, time);
    if (ui.mode === 'reward' && !EG.skin) EG.M2.drawReward(ctx, V, time);
    if (ui.help) drawHelp(ctx);
    if (ui.mode === 'clear') overlay(ctx, V.S.duel ? '章の主を倒した' : '第' + V.S.floorNo + '層 踏破', '手番 ' + V.stageTurns(V.S) + '　残響 ' + V.S.inv.echo + '　天秤の予告 ' + fmtBal(V.S.balance.pending), V.S.duel && V.S.duel.done ? '決定で踏破の記録へ' : '決定で天秤の間（拠点）へ'); // 章の主の後は記録→（5章は結末）→拠点の順（Codex デバッグ第1回）
  };
  const fmtBal = (v) => (v > 0 ? '侵食+' : v < 0 ? '保存' : '±') + Math.abs(v).toFixed(1);

  function drawTitle(ctx, time) {
    if (EG.SPR && EG.SPR.draw(ctx, 'title_bg', '塔の下', 0, 0)) { // Codex の第3便
      ctx.textAlign = 'center';
      ctx.font = 'bold 24px ' + FONT; ctx.fillStyle = '#000'; ctx.fillText('残響の天秤迷宮', 241, 61); ctx.fillStyle = '#e0c890'; ctx.fillText('残響の天秤迷宮', 240, 60);
      ctx.font = '10px ' + FONT; ctx.fillStyle = '#a89070'; ctx.fillText('（仮題）', 240, 78);
      const sv = titleSave();
      if (sv) {
        const sel = V.ui.tsel == null ? 1 : V.ui.tsel;
        if (V.ui.tconfirm && sel === 0) { ctx.font = 'bold 10px ' + FONT; ctx.fillStyle = '#000'; ctx.fillRect(110, 186, 260, 30); ctx.fillStyle = '#ffb08a'; ctx.fillText('いまの記録（続きから）は消えて、第1章からになる。', 240, 198); ctx.fillStyle = '#e8dcc0'; ctx.font = '10px ' + FONT; ctx.fillText(EG.input.device === 'touch' ? 'もう一度「はじめから」を押すと始まる' : 'もう一度 決定で始める／戻る でやめる', 240, 211); }
        const opt = (i, t, y) => { const on = sel === i; ctx.fillStyle = on ? 'rgba(40,30,20,0.85)' : 'rgba(10,8,8,0.6)'; ctx.fillRect(160, y - 12, 160, 17); ctx.strokeStyle = on ? '#e0c890' : '#4a3a28'; ctx.strokeRect(160.5, y - 11.5, 159, 16); ctx.font = (on ? 'bold ' : '') + '11px ' + FONT; ctx.fillStyle = on ? '#f0e0b8' : '#9a8a70'; ctx.fillText(t, 240, y); };
        opt(0, 'はじめから', 150); opt(1, sv.atEnding?'続きから（結末）':sv.rewardSnapshot?'続きから（報酬の選択）':'続きから（第' + sv.chapter + '章 ' + (sv.floorNo > EG.CONST.FLOORS_PER_CHAPTER ? ((sv.bossDone || {})[sv.chapter] ? '踏破' : '章の主') : '第' + sv.floorNo + '層') + (sv.where === 'hub' ? '・拠点' : '') + '）', 172);
      } else
      if (Math.floor(time / 600) % 2 === 0) { ctx.font = '11px ' + FONT; ctx.fillStyle = '#e8dcc0'; ctx.fillText(EG.input.device === 'touch' ? '画面をタップ' : EG.input.device === 'pad' ? 'Aボタンで始める' : 'Z / Enter で始める', 240, 232); }
      ctx.textAlign = 'left'; ctx.font = 'bold 10px ' + FONT; ctx.fillStyle = '#ff7a5a'; ctx.fillText('塔の刻印　全10種', 8, 16);
      ctx.font = '9px ' + FONT; ctx.fillStyle = '#8a7a68'; ctx.fillText('全5章　測量・調律・視察・封護　　J 手帳 ／ M 消音', 8, 262);
      const mute = EG.BGM && EG.BGM.muted; EG.SPR.draw(ctx, 'icons3', mute ? '曲_消音' : '曲_鳴る', 458, 248);
      return;
    }
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, LW, LH);
    const g = ctx.createRadialGradient(240, 150, 10, 240, 150, 220);
    g.addColorStop(0, 'rgba(120,70,30,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, LW, LH);
    // 天秤の影
    const sw = Math.sin(time / 1400) * 4;
    ctx.strokeStyle = '#5a4a30'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(240, 70); ctx.lineTo(240, 150); ctx.moveTo(190, 92 + sw); ctx.lineTo(290, 92 - sw); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(190, 92 + sw); ctx.lineTo(180, 120 + sw); ctx.lineTo(200, 120 + sw); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(290, 92 - sw); ctx.lineTo(280, 120 - sw); ctx.lineTo(300, 120 - sw); ctx.closePath(); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px ' + FONT; ctx.fillStyle = '#d8c090'; ctx.fillText('残響の天秤迷宮', 240, 185);
    ctx.font = '10px ' + FONT; ctx.fillStyle = '#8a7a60'; ctx.fillText('（仮題）', 240, 200);
    if (Math.floor(time / 600) % 2 === 0) { ctx.font = '11px ' + FONT; ctx.fillStyle = '#c8b890'; ctx.fillText(EG.input.device === 'touch' ? '画面をタップ' : EG.input.device === 'pad' ? 'Aボタンで始める' : 'Zキーで始める', 240, 232); }
    ctx.textAlign = 'left'; ctx.font = 'bold 10px ' + FONT; ctx.fillStyle = '#ff7a5a'; ctx.fillText('塔の刻印　全10種', 8, 16);
    ctx.font = '9px ' + FONT; ctx.fillStyle = '#5a5048'; ctx.fillText('全5章　測量・調律・視察・封護　　J 手帳 ／ M 消音', 8, 262);
  }

  // 章の踏破のまとめ（段6）
  // 結末（設計01の5章・Gemini 案914・919・920）。5章に入った時の天秤ではなく、今の天秤で決める（セリアの依頼はまだ作っていない）
  // EG.endingOf は data/story.js へ移した（テストからも呼べるように）
  const ENDINGS = {
    even: { name: '均衡『静かな測定』', col: '#e8d8b0', sky: ['#1a1a24', '#3a3a4a'], lines: ['天秤の針は、まっすぐ上を指して止まった。', '塔は崩れず、静かに量り続ける観測所として残る。', 'レンは記憶の半分を秤に預け、町へ下りていく。', '鐘は鳴らない。それが、この塔の答えだった。'] },
    erode: { name: '侵食『刻板の王』', col: '#ff8a6a', sky: ['#2a0808', '#6a1a10'], lines: ['針は侵食へ振り切れ、空が裂けた。', '刻板の声がレンの名を呼ぶ。塔の主はもういない──今は、レンがそれだ。', '次に塔へ来る者は、かつてのレンと戦うことになる。', '裂けた空の下で、天秤だけが笑っていた。'] },
    free: { name: '解放『重りのない空』', col: '#9fd0ff', sky: ['#0a1428', '#4a6a8a'], lines: ['針は保存へ傾き、重りが外れる音がした。', 'ガルドの残響が、ほどけて夜明けの光に溶けていく。', '塔は崩れはじめるが、刻まれた記録は町へ運ばれる。', '静かな鐘楼の向こうで、空が白んだ。'] },
  };
  function drawEnding(ctx, time) {
    const k = EG.endingOf(V.S), E = ENDINGS[k], a = Math.min(1, (performance.now() - (V.ui.endT || 0)) / 1500);
    const g = ctx.createLinearGradient(0, 0, 0, LH); g.addColorStop(0, E.sky[0]); g.addColorStop(1, E.sky[1]);
    ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(0, 0, LW, LH);
    if (k === 'erode') { ctx.strokeStyle = 'rgba(255,120,80,0.6)'; ctx.beginPath(); ctx.moveTo(300, 0); ctx.lineTo(280, 40); ctx.lineTo(310, 70); ctx.lineTo(290, 110); ctx.stroke(); }
    if (k === 'free') { ctx.fillStyle = 'rgba(255,240,200,0.12)'; ctx.beginPath(); ctx.arc(240, LH + 30, 50 + 4 * Math.sin(time / 600), 0, Math.PI * 2); ctx.fill(); }
    ctx.textAlign = 'center'; ctx.font = 'bold 9px ' + FONT; ctx.fillStyle = '#dfc491'; ctx.fillText('◆　結　末　◆', 240, 40);
    ctx.fillRect(120,36,73,0.5);ctx.fillRect(287,36,73,0.5);
    ctx.font = 'bold 18px ' + FONT; ctx.fillStyle = E.col; ctx.fillText(E.name, 240, 66);
    ctx.font = '10px ' + FONT; ctx.fillStyle = '#e0d4bc';
    E.lines.forEach((l, i) => { ctx.globalAlpha = Math.max(0, Math.min(1, (performance.now() - (V.ui.endT || 0)) / 900 - i * 0.6)); ctx.fillText(l, 240, 100 + i * 22); });
    ctx.globalAlpha = a; ctx.font = '8px ' + FONT; ctx.fillStyle = '#d9c8b4';
    ctx.fillText('天秤 ' + fmtBal(V.S.balance.value) + '　兄の刻板 ' + ((V.S.celia && V.S.celia.n) || 0) + '／' + (EG.CELIA_NEED || 3) + '　（侵食+16以上／保存−16以下と兄の刻板3枚／それ以外）', 240, 206);
    { const opts = [V.ui.confirmCycle ? '保存を更新して始める？' : ((V.S.cycle || 1) + 1) + '周目を始める', '天秤の間へ戻る']; opts.forEach((o, i) => { const on = (V.ui.endSel || 0) === i, x = 150 + i * 180; ctx.fillStyle = on ? '#ead09a' : '#0b1824'; ctx.fillRect(x - 80, 212, 160, 18); ctx.fillStyle = on ? '#11202a' : '#cfdbdb'; ctx.font = (on ? 'bold ' : '') + '9px ' + FONT; ctx.fillText((on ? '▶ ' : '') + o, x, 224); }); }
    ctx.font = '8px ' + FONT; ctx.fillStyle = '#dfc99f'; ctx.fillText('次周の初報酬に「' + EG.CARDS[EG.ENDING_CARD[k]].name + '」が必ず並ぶ' + (k === 'erode' ? '。前の周のレンが現れる' : ''), 240, 245);
    ctx.fillStyle='#e8d3ae';ctx.fillText('結末の記録　'+Object.keys(V.S.endings||{}).length+' / 3　　次周の敵の体力 ×'+(1+0.15*(V.S.cycle||1)).toFixed(2),240,260);
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
  }
  function drawSummary(ctx, time) {
    const S = V.S, st = S.stats || {}, p = EG.player(S);
    ctx.fillStyle = '#060e16f2'; ctx.fillRect(0, 0, LW, LH);
    ctx.strokeStyle = '#6a5030'; ctx.strokeRect(90.5, 28.5, 299, 212);
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px ' + FONT; ctx.fillStyle = '#e8d0a0'; ctx.fillText('第' + S.chapter + '章 ' + (EG.CHAPTER_NAME[S.chapter] || '') + '　踏破', 240, 56);
    const m = Math.floor((S.playMs || 0) / 60000), s = Math.floor((S.playMs || 0) / 1000) % 60;
    const rows = [
      ['遊んだ時間', m + '分' + String(s).padStart(2, '0') + '秒'],
      ['累計手番（敗北を含む）', String(st.turns || 0)],
      ['倒した魔物', String(st.kills || 0)],
      ['倒れた回数', String(st.deaths || 0)],
      ['③視察／開いた残像の壁', (st.inspects || 0) + '回／' + (st.walls || 0) + '枚'],
      ['④封護（守りきった／挑んだ）', (st.defWins || 0) + '／' + (st.defRuns || 0)],
      ['デッキ', p.deckList.length + '枚'],
      ['残響・最大体力', S.inv.echo + '・' + p.hpMax],
      ['天秤', fmtBal(S.balance.value)],
    ];
    ctx.font = '10px ' + FONT;
    rows.forEach(([a, b], i) => { const y = 82 + i * 16; ctx.textAlign = 'left'; ctx.fillStyle = '#a89878'; ctx.fillText(a, 110, y); ctx.textAlign = 'right'; ctx.fillStyle = '#e8dcc0'; ctx.fillText(b, 370, y); });
    ctx.textAlign = 'center'; ctx.font = '9px ' + FONT; ctx.fillStyle = '#8a7a60';
    ctx.fillText(S.chapter >= 5 ? '決定で結末へ' : '決定で天秤の間へ──そのまま次の章へ進める', 240, 232);
    ctx.textAlign = 'left';
  }

  // 連鎖の早見表（H キー。Gemini の改良案 第1回 096。2026-12-21）
  const HELP_ROWS = [
    ['炎 × 油', '油を中心に周りの9マスが燃える。隣の油にも次々に引火（連鎖）', '#ff8a3d'],
    ['炎 × 水', '湯気（霧）になる。霧の中は炎が弱まる', '#ff8a3d'],
    ['炎 × 氷', '溶けて霧に。氷の上の敵は解ける', '#ff8a3d'],
    ['水 × 炎の床', '火が消えて灰になる（燃える床を消せる）', '#4aa3ff'],
    ['雷 × 水', 'つながった水に雷が走る。自分も水の上なら感電する', '#ffe066'],
    ['雷 × 油', '油の上を雷が走る（燃えはしない）', '#ffe066'],
    ['氷 × 水', '水が凍って氷の床に。滑る', '#9fe6ff'],
    ['土 × 水', '泥になる。泥に入ると行動が遅れる', '#c09060'],
    ['毒 × 炎', '緑の燐火：燃えて腐蝕（回復しない）', '#8ac83a'],
  ];
  function drawHelp(ctx) {
    const x0 = 40, y0 = 30, w = 400, h = 22 + HELP_ROWS.length * 15 + 26;
    ctx.fillStyle = 'rgba(6,5,8,0.92)'; ctx.fillRect(x0, y0, w, h); ctx.strokeStyle = '#7a6a50'; ctx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
    ctx.font = 'bold 11px ' + FONT; ctx.fillStyle = '#e8d0a0'; ctx.fillText('属性と地形の反応（早見表）', x0 + 10, y0 + 15);
    ctx.font = '9px ' + FONT;
    HELP_ROWS.forEach((r, i) => { const y = y0 + 32 + i * 15; ctx.fillStyle = r[2]; ctx.fillText(r[0], x0 + 12, y); ctx.fillStyle = '#d8c8a8'; ctx.fillText(r[1], x0 + 90, y); });
    ctx.fillStyle = '#9a8a70'; ctx.fillText('橙の点線＝直撃の外で地形が変わるマス。左下に予想ダメージ。　何か押すと閉じる', x0 + 12, y0 + h - 9);
  }
  // 倒れた直接の原因を1行で（Gemini の改良案 第1回 118。2026-12-21）
  function deathCause() {
    const h = V.hurt; if (!h || !h.length) return null;
    const last = h[h.length - 1], sum = h.reduce((a, b) => a + b.n, 0);
    const what = last.dot === 'burn' ? '炎上' : last.dot === 'poison' ? '毒' : last.dot === 'bleed' ? '出血' : last.dot ? '床の害' : (last.from || '何か') + 'の' + (last.el ? (EG.ELEM[last.el] ? EG.ELEM[last.el].name || '' : '') + '攻撃' : '打撃');
    if (last.act) { // 章の主の技で倒れた：技の名と、その範囲に合ったよけ方（試遊レビュー第2回）
      const a = last.act, nm = String(a.name || '').replace(/（[^）]*）/g, '').replace(/・猛り×[0-9.]+/, ''), k = a.key;
      const tip = k === 'dawn' ? '光の帯の境目の列だけ当たらない。予告の切れ目へ移ろう' : a.all ? '部屋全体に届くのでよけられない。札「構え」で半分に' + (k === 'storm' ? '。雷雨は水の上だと倍なので離れておく' : '') : (k === 'press' || k === 'weight') ? '赤い枠は3×3。外へ出るには2歩（一歩目は無料、2歩目に灯を1残そう）' : k === 'barrage' ? '3×3が2つ重なった赤い帯。帯の外へ、上下に2歩動けるか確かめよう' : k === 'swing' ? '傾いた側の3列。反対側へ寄ろう' : '赤い予告のマスから一歩外へ。待つ前に足元を確かめる';
      return ['倒れた原因：' + nm + 'で ' + last.n + ' 受けた' + (h.length > 1 ? '（最後の' + h.length + '回で ' + sum + '）' : ''), 'こつ：' + tip];
    }
    const tip = last.dot === 'burn' ? '燃える床に立たない。水の札か水たまりで火は消える' : last.dot === 'bleed' ? '出血は歩くたびに体力を削る。薬（I）で止血できる' : last.dot === 'poison' ? '毒の沼を避け、薬（I）で治す' : last.boss ? '赤い予告は一歩でよけ、紫（部屋全体）は札「構え」で半分にできる' : last.el === 'thunder' ? '水の上で雷を受けると広がる。水から出ておく' : '敵の予告（赤い枠）の外へ。背後を取られると1.5倍';
    return ['倒れた原因：' + what + ' ' + last.n + (h.length > 1 ? '（最後の' + h.length + '回で ' + sum + '）' : ''), 'こつ：' + tip];
  }
  function overlay(ctx, title, sub, hint) {
    ctx.fillStyle = '#040a0ea8'; ctx.fillRect(0,0,LW,LH);
    if(EG.hud){EG.hud.panel(ctx,44,68,392,99,'#0b171ff5');EG.hud.label(ctx,title.includes('倒れた')?'D E F E A T':'C L E A R',240,83,7,title.includes('倒れた')?'#fd937d':'#9adecc',160,'center');}
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px ' + FONT; ctx.fillStyle = '#e8d0a0'; ctx.fillText(title, 240, 108);
    ctx.font = '11px ' + FONT; ctx.fillStyle = '#c8b890'; ctx.fillText(sub, 240, 132);
    ctx.font = '10px ' + FONT; ctx.fillStyle = '#b7cdcd'; ctx.fillText(hint, 240, 155,375);
    ctx.textAlign = 'left';
  }

  function drawHud(ctx, time) {
    const S = V.S, p = EG.player(S) || S.player;
    if(EG.hud){
      if(!inDuel()){EG.hud.top(ctx,V);drawMinimap(ctx);}
      EG.hud.log(ctx,V);
    }else{
    // 上：場所と天秤
    ctx.font = 'bold 10px ' + FONT; ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, 200, 15);
    ctx.fillStyle = '#d8c090'; ctx.fillText(S.duel ? '第' + S.chapter + '章　章の主' : '第' + S.chapter + '章 第' + S.floorNo + '層　手番 ' + S.turn, 5, 11);
    ctx.fillStyle = '#ff7a5a'; ctx.fillStyle='#dac69b';ctx.fillText('◇ '+Object.keys(S.seals||{}).length, 160, 11);
    if (S.chapter === 4 && !S.duel) { const n = 12 - (S.turn % 12); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(200, 0, 92, 15); ctx.fillStyle = n <= 2 ? '#ffb04a' : '#c8b890'; ctx.fillText('塔の軋みまで ' + n, 205, 11); } // 案924
    if (S.duel && S.duel.bossData === 'b4' && !S.duel.done) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(200, 0, 92, 15); ctx.fillStyle = '#e8c878'; ctx.fillText('傾き：' + (S.duel.tilt > 0 ? '右 ▶' : '◀ 左') + (S.duel.copy ? '（杭）' : ''), 205, 11); }
    if (S.floor && S.floor.light) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(200, 0, 92, 15); ctx.fillStyle = EG.isLit(S.floor, p.x) ? '#ffe8a0' : '#9a8ab8'; ctx.fillText((EG.isLit(S.floor,p.x)?'光 −0.1':'影 +0.1')+'　移動 '+(8-S.turn%8),205,11,84); }
    // 記録（直近4行）
    // 対面戦では右のボスの欄（x=218〜）に重ならないよう、幅を切って折り返す（Codex デバッグ第1回）
    const logDuel = !!(S.duel && !S.duel.done), maxW = logDuel ? 206 : 9999;
    ctx.font = (logDuel ? '9px ' : '10px ') + FONT;
    let row = 0;
    V.log.forEach((l) => {
      const a = Math.max(0, 1 - Math.max(0, l.t - 5000) / 1500);
      if (a <= 0) return;
      const rows = []; let cur = '';
      for (const ch of l.text) { if (ctx.measureText(cur + ch).width > maxW) { rows.push(cur); cur = ch; } else cur += ch; }
      rows.push(cur);
      ctx.globalAlpha = a;
      for (const t of rows) { if (row >= (logDuel ? 9 : 6)) break; ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 17 + row * 12, ctx.measureText(t).width + 10, 12); ctx.fillStyle = l.color; ctx.fillText(t, 5, 26 + row * 12); row++; }
      ctx.globalAlpha = 1;
    });
    drawMinimap(ctx);
    }
    if (p.hp > 0 && p.hp / p.hpMax < 0.3 && (V.ui.mode === 'play' || V.ui.mode === 'aim')) { // 案059：体力が3割を切ったら画面の縁が赤く脈打つ
      const a = (0.18 + 0.14 * Math.sin(time / 260)) * (p.hp / p.hpMax < 0.15 ? 1.5 : 1);
      const g = ctx.createRadialGradient(LW / 2, HUD_Y / 2, HUD_Y * 0.45, LW / 2, HUD_Y / 2, LW * 0.62);
      g.addColorStop(0, 'rgba(160,0,0,0)'); g.addColorStop(1, 'rgba(170,10,10,' + a.toFixed(3) + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, LW, HUD_Y);
    }
    if(EG.skin && ['play','aim'].includes(V.ui.mode) && !V.ui.help){
      if(inDuel()) EG.hud.duel(ctx,V);
      if(V.ui.mode==='aim'){
        EG.hud.panel(ctx,121,199,238,16);
        EG.hud.label(ctx,'方向を選んで決定　／　取消で戻る　／　待つで山の底へ',240,210,9,'#ffe1ac',230,'center');
      }
      if(EG.input.device==='touch'&&!EG.phonePad.on)drawTouch(ctx);
      return;
    }
    // 下：手札など
    ctx.fillStyle = '#0c0a0c'; ctx.fillRect(0, HUD_Y, LW, LH - HUD_Y);
    ctx.fillStyle = '#2a2228'; ctx.fillRect(0, HUD_Y, LW, 1);
    // 体力
    ctx.fillStyle = '#c8b890'; ctx.font = 'bold 10px ' + FONT; ctx.fillText('体力', 6, HUD_Y + 15);
    ctx.fillStyle = '#2a1010'; ctx.fillRect(34, HUD_Y + 7, 86, 9);
    ctx.fillStyle = p.hp / p.hpMax < 0.3 ? '#e0402a' : '#a83228'; ctx.fillRect(34, HUD_Y + 7, Math.max(0, Math.round(86 * p.hp / p.hpMax)), 9);
    ctx.fillStyle = '#fff'; ctx.font = '9px ' + FONT; ctx.fillText(Math.max(0, p.hp) + '/' + p.hpMax, 38, HUD_Y + 15);
    ctx.font = '10px ' + FONT; ctx.fillStyle = '#9fd0ff'; ctx.fillText('残響 ' + S.inv.echo, 6, HUD_Y + 30);
    ctx.fillStyle = '#a0e0a0'; ctx.fillText('薬 ' + (S.inv.items.i01 || 0), 70, HUD_Y + 30);
    let st = ''; for (const s of p.status) st += (EG.STATUS_NAME[s.id] || s.id) + ' ';
    ctx.fillStyle = '#ffb04a'; ctx.font = '9px ' + FONT; ctx.fillText(st, 6, HUD_Y + 42);
    // 手札（①は3枚、対面戦は5枚）
    for (let i = 0; i < nCards(); i++) {
      const r = cardRect(i), cid = p.hand[i], card = cid && EG.CARDS[cid];
      const sel = V.ui.mode === 'aim' && V.ui.slot === i;
      ctx.fillStyle = sel ? '#3a3020' : '#1a1518'; ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = card && card.el ? EG.ELEM[card.el].color : '#6a5a4a'; ctx.lineWidth = sel ? 2 : 1;
      ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
      if (!card) { ctx.fillStyle = '#4a4040'; ctx.font = '10px ' + FONT; ctx.fillText('（なし）', r.x + 8, r.y + 22); continue; }
      ctx.fillStyle = '#8a7a6a'; ctx.font = 'bold 9px ' + FONT; ctx.fillText(keyLabel(i), r.x + 4, r.y + 11);
      const cc = EG.SPR && EG.SPR.cardCell(cid); let artW = 0;
      if (cc && !inDuel() && EG.SPR.drawPart(ctx, cc[0], cc[1], 9, 14, 30, 30, r.x + r.w - 34, r.y + 4, 30, 30)) artW = 34; // 札の絵の小窓
      else if (cc && inDuel()) { ctx.globalAlpha = 0.35; EG.SPR.drawPart(ctx, cc[0], cc[1], 6, 10, 36, 36, r.x + r.w - 38, r.y + 1, 36, 36); ctx.globalAlpha = 1; }
      if (inDuel()) { // 対面戦：名前（2行）と灯
        const cost = EG.duelCost(card), can = V.S.duel.energy >= cost;
        ctx.fillStyle = can ? (card.el ? EG.ELEM[card.el].color : '#e8dcc8') : '#5a5048'; ctx.font = 'bold 9px ' + FONT;
        wrap(ctx, card.name, r.x + 4, r.y + 22, r.w - 8, 10);
        ctx.fillStyle = can ? '#ffd24a' : '#6a5a3a'; ctx.font = 'bold 9px ' + FONT; ctx.fillText('灯' + cost, r.x + r.w - 20, r.y + 11);
      } else {
      ctx.fillStyle = card.el ? EG.ELEM[card.el].color : '#e8dcc8'; ctx.font = 'bold 11px ' + FONT; ctx.fillText(card.name, r.x + 18, r.y + 13, r.w - 20 - artW); // 絵の小窓に重ねない
      ctx.fillStyle = '#9a8e80'; ctx.font = '8px ' + FONT;
      wrap(ctx, card.desc, r.x + 4, r.y + 24, r.w - 8 - (artW || 20), 9);
      if (EG.drawShapeIcon) EG.drawShapeIcon(ctx, card, r.x + r.w - 11, r.y + r.h - 11, 3); /* 範囲の図（案198） */
      }
      if(V.ui.mode==='aim' && !sel && (EG.CARD_PARTNER[p.hand[V.ui.slot]]||[]).includes(cid)){
        const lead=EG.CARDS[p.hand[V.ui.slot]];
        ctx.fillStyle=inDuel()&&EG.duelCost(lead)+EG.duelCost(card)>V.S.duel.energy?'#977f71':'#9ce9ee';
        ctx.fillRect(r.x+2,r.y+r.h-3,r.w-4,2);
      }
      if ((p.weathered || []).includes(cid)) { // 刻板の風化：端から灰になり、枠だけ残る
        for (let k = 0; k < 14; k++) { const t = (time / 900 + k * 0.37) % 1, ex = k % 2 ? r.x + 2 + ((k * 13) % (r.w - 4)) : r.x + (k % 4 < 2 ? 2 : r.w - 4), ey = r.y + 2 + ((k * 7) % (r.h - 4)) - t * 6; ctx.fillStyle = 'rgba(90,84,78,' + (0.8 - t * 0.7).toFixed(2) + ')'; ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2); }
        ctx.fillStyle = '#8a8078'; ctx.font = 'bold 8px ' + FONT; ctx.fillText('風化', r.x + r.w - 22, r.y + 11);
      }
    }
    if (inDuel()) drawDuelHud(ctx, time); else {
    ctx.fillStyle = '#7a6e60'; ctx.font = '9px ' + FONT;
    ctx.fillText('山 ' + p.deck.length, 434, HUD_Y + 16);
    ctx.fillText('捨 ' + p.discard.length, 434, HUD_Y + 30);
    }
    if (V.ui.mode === 'aim') {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(120, HUD_Y - 16, 260, 14);
      ctx.fillStyle = '#ffd24a'; ctx.font = '10px ' + FONT; ctx.textAlign = 'center';
      ctx.fillText('向きを選んで決定（取消で戻る／待つで札を山の底へ）', 250, HUD_Y - 5); ctx.textAlign = 'left';
    }
    if (EG.input.device === 'touch' && !(EG.phonePad && EG.phonePad.on)) drawTouch(ctx); // 縦持ちの大きな操作部がある時は画面の上の十字を出さない
  }
  // 対面戦の表示：ボスの体力（上）・予告の名前・灯・ラウンド
  function drawDuelHud(ctx, time) {
    const S = V.S, D = S.duel, b = EG.getUnit(S, D.boss), p = EG.player(S);
    if (EG.SPR && EG.SPR.ready.icons3) { for (let i = 0; i < 3; i++) EG.SPR.draw(ctx, 'icons3', i < D.energy ? '灯_満' : '灯_空', 433 + i * 15, HUD_Y + 1); }
    else {
    ctx.fillStyle = '#ffd24a'; ctx.font = 'bold 10px ' + FONT; ctx.fillText('灯', 436, HUD_Y + 13);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = i < D.energy ? '#ffd24a' : '#3a3020'; ctx.fillRect(450 + i * 9, HUD_Y + 6, 7, 7); }
    }
    ctx.fillStyle = D.freeStep ? '#9fd0ff' : '#4a5060'; ctx.font = '8px ' + FONT; ctx.fillText(D.freeStep ? '一歩 無料' : '一歩 灯1', 436, HUD_Y + 26);
    ctx.fillStyle = '#8a7a60'; ctx.fillText('第' + D.round + 'R', 436, HUD_Y + 38);
    if (!b) return;
    const W = 250, x0 = 222, y0 = 20; // 左上の言葉の欄と重ならない右寄り
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x0 - 4, y0 - 2, W + 8, 26);
    const ic = EG.SPR && EG.SPR.draw(ctx, 'icons3', '章の主', x0 - 18, y0 - 4);
    ctx.fillStyle = '#e8c878'; ctx.font = 'bold 10px ' + FONT; ctx.fillText(b.name + '　段階' + (D.phase + 1), x0, y0 + 8);
    ctx.fillStyle = '#2a1010'; ctx.fillRect(x0, y0 + 11, W, 5);
    ctx.fillStyle = '#c0402a'; ctx.fillRect(x0, y0 + 11, Math.max(0, Math.round(W * b.hp / b.hpMax)), 5);
    ctx.fillStyle = '#5a4a3a'; for (const k of [0.33, 0.66]) ctx.fillRect(x0 + Math.round(W * k), y0 + 10, 1, 7);
    if (D.intent) { const iy = EG.SPR && EG.SPR.draw(ctx, 'icons3', 'ボスの予告', x0 - 18, y0 + 13); ctx.fillStyle = Math.floor(time / 300) % 2 ? '#ff8a6a' : '#ffb08a'; ctx.font = '9px ' + FONT; { let nm = '次：' + D.intent.name; if (ctx.measureText(nm).width > W) nm = nm.replace(/（[^）]*）/g, ''); if (ctx.measureText(nm).width > W) nm = nm.replace('・猛り×', '・猛×'); ctx.fillText(nm, x0, y0 + 25, W); } /* 長い技名は説明を省いて幅に収める（Codex デバッグ第1回） */ }
    { let st = ''; for (const s of b.status) st += (s.id === 'ward' && b.data === 'b4' ? '杭で防御' : (EG.STATUS_NAME[s.id] || s.id)) + ' '; ctx.font = 'bold 10px ' + FONT; const nw = ctx.measureText(b.name + '　段階' + (D.phase + 1)).width; ctx.font = '8px ' + FONT; ctx.fillStyle = '#ffb04a'; ctx.fillText(st, x0 + nw + 8, y0 + 8); } // 盾などの状態はボス名の隣（猛りの倍率と重ならないように）
    { // 今の場所で待つと受ける見込み（盤面が変わった時だけ計算し直す）
      const key = D.round + ':' + p.x + ',' + p.y + ':' + p.hp + ':' + (D.intent ? D.intent.key : '') + ':' + JSON.stringify([p.status,EG.F.terrain(S.floor,p.x,p.y),D.intent?.tiles,D.intent?.power]) + ':' + S.turn;
      if (V.expKey !== key) { V.expKey = key; V.expVal = EG.duelExpect ? EG.duelExpect(S) : null; }
      if (V.expVal != null && D.intent && D.intent.tiles && D.intent.tiles.length) {
        const n = V.expVal, guard = EG.hasStatus(p, 'guard'), t = n > 0 ? 'ここで待つと ' + n + ' 受ける見込み' + (n >= p.hp ? '（倒れる！）' : '') : 'ここなら当たらない';
        ctx.font = '8px ' + FONT; ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x0 - 4, y0 + 40, ctx.measureText(t).width + 8, 11); ctx.fillStyle = n >= p.hp ? '#ff5a4a' : n > 0 ? '#ffb08a' : '#9fe0a0'; ctx.fillText(t, x0, y0 + 48, LW-x0-3);
      }
    }
    { const d = EG.input.device, wk = d === 'pad' ? 'R3' : d === 'touch' ? '待つ' : '.／Q'; /* 2026-12-21：「待つ＝ボスが動く」を常に出す */
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x0 - 4, y0 + 28, W + 8, 11); ctx.fillStyle = '#b8a890'; ctx.font = '8px ' + FONT;
      const left = EG.rageLeft ? EG.rageLeft(V.S) : 99; /* 判定は core\duel.js と共有（試遊レビュー第2回：技名は猛りなのに「猛りまで 1」と出ていた） */
      ctx.fillText('灯 ' + D.energy + '／3　一歩目は無料　［' + wk + '］で終える＝ボスが動く' + (left <= 0 ? '　猛り中' : left === 1 ? '　次の手から猛り' : left < 99 ? '　猛りまで ' + left : ''), x0, y0 + 36); }
  }
  function keyLabel(i) { const d = EG.input.device; if (d === 'pad') return ['X', 'Y', 'RB', 'LB', '-'][i]; if (d === 'touch') return '●'; return String(i + 1); }
  function wrap(ctx, text, x, y, w, lh) {
    let line = '', yy = y;
    for (const ch of text) { if (ctx.measureText(line + ch).width > w) { ctx.fillText(line, x, yy); line = ch; yy += lh; if (yy > y + lh) return; } else line += ch; }
    ctx.fillText(line, x, yy);
  }
  function drawTouch(ctx) {
    const { cx, cy, r } = BTN.pad;
    ctx.globalAlpha = 0.35;
    for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++) {
      ctx.fillStyle = (gx === 1 && gy === 1) ? '#333' : '#555';
      ctx.fillRect(cx - r * 1.5 + gx * r + 1, cy - r * 1.5 + gy * r + 1, r - 2, r - 2);
    }
    const btns = [BTN.wait, BTN.search, BTN.item].concat(V.ui.mode === 'aim' ? [BTN.ok, BTN.cancel] : []);
    for (const b of btns) { ctx.fillStyle = '#555'; ctx.fillRect(b.x, b.y, b.w, b.h); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ddd'; ctx.font = '9px ' + FONT; ctx.textAlign = 'center';
    for (const b of btns) ctx.fillText(b.label, b.x + b.w / 2, b.y + 13);
    ctx.textAlign = 'left';
  }
  function drawMinimap(ctx) {
    const fl = V.S.floor, s = 2, mx = LW - fl.w * s - 4, my = 4;
    ctx.fillStyle = '#09131cda'; ctx.fillRect(mx - 2, my - 2, fl.w * s + 4, fl.h * s + 4);
    ctx.save();ctx.strokeStyle='#d6bc825a';ctx.lineWidth=.6;ctx.strokeRect(mx-2,my-2,fl.w*s+4,fl.h*s+4);ctx.restore();
    for (let y = 0; y < fl.h; y++) for (let x = 0; x < fl.w; x++) {
      const i = y * fl.w + x;
      if (!fl.seen[i] || fl.tiles[i] === EG.T.WALL) continue;
      ctx.fillStyle = fl.tiles[i] === EG.T.STAIRS ? '#e8c878' : (fl.room[i] >= 0 ? '#485c62' : '#344550');
      ctx.fillRect(mx + x * s, my + y * s, s, s);
    }
    for(const c of fl.chests||[])if(!c.opened && fl.seen[c.y*fl.w+c.x]){ctx.fillStyle='#ffd979';ctx.fillRect(mx+c.x*s,my+c.y*s,2,2);}
    for (const u of fl.units) {
      if (u.kind !== 'player' && !EG.isVisible(V.S, u.x, u.y)) continue;
      ctx.fillStyle = u.kind === 'player' ? '#97fff0' : '#ff826a';
      ctx.fillRect(mx + u.x * s, my + u.y * s, s, s);
    }
  }
})();
