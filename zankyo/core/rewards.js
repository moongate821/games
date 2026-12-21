// 報酬3択とデッキ編集（設計\05の3・4章、Gemini相談 2026-12-19）。描画は知らない。
(function () {
  const EG = window.EG = window.EG || {};
  const C = () => EG.CONST;

  // 格の重み（格1:70 格2:25 格3:5）
  const RW = { 1: 70, 2: 25, 3: 5, 4: 0 };

  const RW_RARE = { 1: 15, 2: 50, 3: 35, 4: 0 }; // 封印の宝箱の後（案100 #82）
  function pickWeighted(S, ids) {
    if (!ids.length) return null;
    const w = S.rareNext ? RW_RARE : RW;
    return EG.rng.weighted(S, ids.map(id => [id, w[EG.CARDS[id].rarity] || 1]));
  }

  // 3枚を作る：1枚目＝デッキに多い属性、2枚目＝連鎖の相方、3枚目＝別の役割（位置・山札・守り・妨害）
  EG.makeOffers = function (S) {
    const p = S.player;
    const pool = (EG.REWARD_POOL[Math.min(S.chapter, 5)] || EG.REWARD_POOL[1]).slice(); // 4〜5章も3章までの札（以前は1章の札だけになっていた）
    for (const k in (S.endings || {})) if (EG.ENDING_CARD && EG.ENDING_CARD[k] && !pool.includes(EG.ENDING_CARD[k])) pool.push(EG.ENDING_CARD[k]); // 見た結末の札
    const recent = new Set([].concat(...(S.recentOffers || [])));
    let cand = pool.filter(id => !recent.has(id));
    if (cand.length < 6) cand = pool.slice(); // 足りなければ制限を外す
    const chosen = [];
    const take = (list) => { const id = pickWeighted(S, list.filter(x => !chosen.includes(x))); if (id) chosen.push(id); return id; };
    // 1枚目
    const elCount = {};
    for (const id of p.deckList) { const el = EG.CARDS[id].el; if (el) elCount[el] = (elCount[el] || 0) + 1; }
    const topEl = Object.keys(elCount).sort((a, b) => elCount[b] - elCount[a])[0];
    if (!take(cand.filter(id => topEl && EG.CARDS[id].el === topEl))) take(cand.filter(id => EG.CARDS[id].role === 'attack'));
    // 2枚目：デッキの札の相方
    const partners = new Set();
    for (const id of p.deckList) for (const q of (EG.CARD_PARTNER[id] || [])) partners.add(q);
    if (!take(cand.filter(id => partners.has(id)))) take(cand);
    // 3枚目：まだ出ていない役割
    const roles = new Set(chosen.map(id => EG.CARDS[id].role));
    if (!take(cand.filter(id => ['position', 'deck', 'control', 'defense'].includes(EG.CARDS[id].role) && !roles.has(EG.CARDS[id].role)))) take(cand);
    while (chosen.length < 3) { if (!take(pool)) break; }
    if (S.legacyCard && EG.CARDS[S.legacyCard]) {
      const i=chosen.indexOf(S.legacyCard);
      if (i>=0) chosen[i]=chosen[2];
      chosen[2]=S.legacyCard;
      delete S.legacyCard;
    }
    S.recentOffers = (S.recentOffers || []).concat([chosen.slice()]).slice(-C().REWARD_COOLDOWN);
    S.rareNext = false;
    return chosen;
  };

  // 選ぶ（idx=0..2）か、選ばない（idx=-1 → 残響+15）
  EG.takeReward = function (S, offers, idx) {
    const p = S.player;
    if (idx !== -1 && !offers[idx]) return { invalid: true }; // 無い候補の番号は見送りにしない（明示の見送りは -1 だけ）
    S.pendingReward = Math.max(0, (S.pendingReward || 0) - 1);
    if (idx === -1) {
      S.inv.echo += C().REWARD_SKIP_ECHO;
      return { skipped: true, echo: C().REWARD_SKIP_ECHO };
    }
    const id = offers[idx];
    p.owned.push(id);
    let toDeck = false;
    if (p.deckList.length < C().DECK_MAX) {
      p.deckList.push(id);
      p.discard.push(id); // この層の途中からも使えるように捨て札へ（次の再調律で山に入る）
      toDeck = true;
    }
    S.stats = S.stats || {}; S.stats.picked = (S.stats.picked || 0) + 1;
    return { id, toDeck };
  };

  // 手持ちのうちデッキに入っていない札（数つき）
  EG.sideboard = function (p) {
    const cnt = {};
    for (const id of p.owned) cnt[id] = (cnt[id] || 0) + 1;
    for (const id of p.deckList) cnt[id] = (cnt[id] || 0) - 1;
    return Object.keys(cnt).filter(id => cnt[id] > 0).map(id => ({ id, n: cnt[id] }));
  };
  EG.deckGroups = function (p) {
    const cnt = {};
    for (const id of p.deckList) cnt[id] = (cnt[id] || 0) + 1;
    return Object.keys(cnt).map(id => ({ id, n: cnt[id] }));
  };
  // デッキから1枚抜く／入れる（枚数の上限・下限を守る）
  EG.deckRemove = function (p, id) {
    if (p.deckList.length <= C().DECK_MIN) return false;
    const i = p.deckList.indexOf(id); if (i < 0) return false;
    p.deckList.splice(i, 1); return true;
  };
  EG.deckAdd = function (p, id) {
    if (p.deckList.length >= C().DECK_MAX) return false;
    if (!EG.sideboard(p).some(e => e.id === id)) return false;
    p.deckList.push(id); return true;
  };
  // 拠点の施設（案100 #71〜80）。残響を払って使う。#75 灯火増し・#77 譜面の綴じ直しは演出だけ（拠点に入る・札を移す）
  EG.FACILITIES = [
    { key: 'plate', no: 71, name: '皿鳴り', cost: 60, desc: '残響を捧げ、体力の上限+4（5回まで）' },
    { key: 'brand', no: 72, name: '刻板の焼印', cost: 80, target: true, desc: '選んだ札の威力+15%（3段まで）' },
    { key: 'wash', no: 73, name: '鎖の洗浄', cost: 30, desc: '風化した札をすべて清める' },
    { key: 'weigh', no: 74, name: '記憶の秤量', cost: 40, desc: '次の層の魔物・罠・地形を先に見る' },
    { key: 'crystal', no: 76, name: '残響の結晶', cost: 50, desc: '結晶にして、次の塔の始めに残響+20で持ち越す' },
    { key: 'tube', no: 78, name: '硝子管の抽出', cost: 100, target: true, desc: '選んだ札を1枚写して手持ちに加える' },
    { key: 'coin', no: 79, name: '古銭の打刻', cost: 70, desc: '次の宝箱2つの残響を1.5倍に' },
    { key: 'silence', no: 80, name: '静寂の儀', cost: 0, desc: '焼印と皿鳴りを戻し、使った残響の8割を返す' },
  ];
  EG.useFacility = function (S, key, target) {
    const f = EG.FACILITIES.find(x => x.key === key), p = S.player;
    if (!f) return { ok: false, msg: '施設が無い' };
    if (S.inv.echo < f.cost) return { ok: false, msg: '残響が足りない（' + f.cost + '）' };
    if(key==='brand' && target && !(EG.CARDS[target]?.power>0))return {ok:false,msg:'威力がある札を左右で選んでください'};
    if (f.target && !target) return { ok: false, msg: '先に一覧で札を選ぶ' };
    let msg = '';
    switch (key) {
      case 'plate': if ((p.plates || 0) >= 5) return { ok: false, msg: '皿はもう鳴らない（5回まで）' }; p.plates = (p.plates || 0) + 1; p.hpMax += 4; p.hp += 4; msg = '皿が鳴った──体力の上限+4（' + p.hpMax + '）'; break;
      case 'brand': { p.engraved = p.engraved || {}; const lv = p.engraved[target] || 0; if (lv >= 3) return { ok: false, msg: 'これ以上は刻めない' }; p.engraved[target] = lv + 1; msg = EG.CARDS[target].name + 'に焼印（威力+' + (lv + 1) * 15 + '%）'; break; }
      case 'wash': if (!(p.weathered || []).length) return { ok: false, msg: '風化した札は無い' }; msg = p.weathered.length + '枚の風化を清めた'; p.weathered = []; break;
      case 'weigh': msg = EG.previewNext(S); break;
      case 'crystal': { const m = EG.meta.load(); m.crystals = (m.crystals || 0) + 1; EG.meta.save(m); msg = '残響の結晶ができた（持ち越し ' + m.crystals + '個）'; break; }
      case 'tube': p.owned.push(target); msg = EG.CARDS[target].name + 'を1枚写した（手持ちへ）'; break;
      case 'coin': if ((S.coinBuff || 0) >= 4) return { ok: false, msg: '古銭はもう打てない（宝箱4つ分まで）' }; S.coinBuff = (S.coinBuff || 0) + 2; msg = '古銭を打った──次の宝箱2つの残響が1.5倍'; break;
      case 'silence': {
        const pl = p.plates || 0, en = Object.values(p.engraved || {}).reduce((a, b) => a + b, 0);
        if (!pl && !en) return { ok: false, msg: '戻す強化が無い' };
        const back = Math.round((pl * 60 + en * 80) * 0.8);
        p.hpMax -= pl * 4; p.hp = Math.min(p.hp, p.hpMax); p.plates = 0; p.engraved = {}; S.inv.echo += back;
        msg = '天秤が水平に止まった──強化を戻し、残響' + back + 'を返した'; break;
      }
    }
    S.inv.echo -= f.cost;
    return { ok: true, msg };
  };
  // 記憶の秤量：次の層を同じ種から作って中身を数える（ゲームの流れは変えない）
  EG.previewNext = function (S) {
    let ch = S.chapter; if (S.floorNo + 1 > C().FLOORS_PER_CHAPTER) ch = Math.min(3, ch + 1);
    const fl = EG.generateFloor((S.seed + (S.layer + 1) * 101) >>> 0, ch);
    const cnt = {}; for (const sp of fl.spawns) cnt[sp.id] = (cnt[sp.id] || 0) + 1;
    const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 3).map(id => EG.ENEMIES[id].name + '×' + cnt[id]).join('・');
    const ter = [...new Set(Array.from(fl.terrain).filter(Boolean))].map(k => EG.TERRAIN_NAME[k] || k).join('・') || 'なし';
    return '次の層：魔物' + fl.spawns.length + '（' + top + '）・罠' + fl.traps.length + '・地形 ' + ter;
  };

  // 層に入るときに山札を組み直す（1周の始め）
  EG.resetPiles = function (S, p) {
    p.deck = EG.rng.shuffle(S, p.deckList.slice());
    p.hand = []; p.discard = [];
    EG.drawCards(S, p, C().HAND_SIZE, [], true);
  };
})();
