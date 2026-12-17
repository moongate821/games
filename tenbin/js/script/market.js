'use strict';
// 店（市場・ルートの店・行商人）と鍛冶（強化）。docs/設定_道中.md 3・4章。数値は js/data/items.js と js/data/road.js
// 売買と鍛冶で、所持素材と選択中の品を同じ位置に表示する。
function wares(header){
  const mats=Object.entries(Game.state.bag).filter(([id,n])=>n>0&&ITEMS[id]?.kind==='mat')
    .map(([id,n])=>'<span>'+ITEMS[id].name+' ×'+n+'</span>').join('');
  return '<section class="sheet wares"><header>'+header+
    '<div class="mats">所持素材　'+(mats||'なし')+'</div></header>'+
    '<div class="goods"></div><div class="detail" aria-live="polite">品物を選ぶと、ここに詳細が表示されます。</div></section>';
}
function selectWare(goods,button){
  for(const other of goods.children)other.setAttribute('aria-pressed',String(other===button));
}

const Market = {
  // 店で売る品（基本の品）。tiers の武器・防具・装飾品と、uses なら道具
  stockFor(shop) {
    return Object.entries(ITEMS).filter(([, it]) => it.price > 0 &&
      ((it.kind === 'use' && shop.uses) || (['weapon', 'armor', 'acc'].includes(it.kind) && shop.tiers.includes(it.tier)))).map(([id]) => id);
  },
  sellPrice(id, matRate = 0.5) {
    const it = ITEMS[id]; if (!it || !it.price) return 0;
    return Math.floor(it.price * (it.kind === 'mat' ? matRate : 0.5));
  },
  // opt：{ title, place, greet, stock: [id], buyRate, matRate, back, limited: {id: 残り数} }
  open(opt, sell = false) {
    const s = Game.state;
    Game.page('shop', opt.place, opt.title + '　' + s.gold + ' 銀', wares('<p>' + (opt.greet || '') + '</p><div class="tabs"></div>'));
    const tabs = scene.querySelector('.tabs'), goods = scene.querySelector('.goods'), detail = scene.querySelector('.detail');
    action('買う', () => this.open(opt, false), tabs).disabled = !sell;
    action('売る', () => this.open(opt, true), tabs).disabled = sell;
    const rate = opt.buyRate || 1;
    const list = sell ? Object.keys(s.bag).filter((id) => this.sellPrice(id, opt.matRate) > 0) : opt.stock.filter((id) => !opt.limited || opt.limited[id] > 0);
    if (!list.length) goods.textContent = sell ? '売れる物がありません。' : '売り切れです。';
    for (const id of list) {
      const it = ITEMS[id];
      const price = sell ? this.sellPrice(id, opt.matRate) : Math.round(it.price * rate);
      const label = it.name + (sell ? '　×' + s.bag[id] : opt.limited ? '　残り' + opt.limited[id] : '') + '　' + price + ' 銀';
      action(label, (event) => {
        selectWare(goods,event.currentTarget);
        detail.innerHTML = '';
        detail.append(it.name + '　' + this.describe(it) + '　');
        const b = action(price + ' 銀で' + (sell ? '売る' : '買う'), () => {
          if (sell ? !s.bag[id] : s.gold < price) return;
          stock(id, sell ? -1 : 1); s.gold += sell ? price : -price;
          if (!sell && opt.limited) opt.limited[id]--;
          this.open(opt, sell); notice(it.name + (sell ? 'を売りました。' : 'を買いました。'));
        }, detail);
        if (!sell && s.gold < price) { b.disabled = true; detail.append('　銀貨が足りません。'); }
      }, goods);
    }
    action('装備を変える', () => Camp.open(joined()[0], () => this.open(opt, sell)));
    action(opt.backLabel || '戻る', opt.back);
  },
  describe(it) {
    const kind = { weapon: '武器', armor: '防具', acc: '装飾品', use: '道具', mat: '素材' }[it.kind] || '';
    const text = typeof itemText === 'function' ? itemText(it) : '';
    return '［' + kind + '］' + (text || it.note || '');
  },

  // ---------- 鍛冶 ----------
  forgeCost(id) {
    const it = ITEMS[id], p = splitItemId(id);
    if (!it || !p || !['weapon', 'armor'].includes(it.kind) || p.lv >= FORGE.max) return null;
    const c = FORGE.cost[p.lv + 1], base = ITEMS[p.base].price || FORGE.zeroPrice;
    return { next: joinItemId(p.base, p.affix, p.lv + 1), gold: Math.max(c.min, Math.round(base * c.rate)), beast: c.beast, core: c.core };
  },
  // 素材を安い順に選ぶ。足りなければ null
  pickMats(cost) {
    const bag = Game.state.bag, take = {};
    for (const kind of ['beast', 'core']) {
      let need = cost[kind];
      const ids = Object.keys(bag).filter((id) => ITEMS[id]?.kind === 'mat' && ITEMS[id].mat === kind).sort((a, b) => ITEMS[a].price - ITEMS[b].price);
      for (const id of ids) { const n = Math.min(need, bag[id]); if (n > 0) { take[id] = n; need -= n; } }
      if (need > 0) return null;
    }
    return take;
  },
  // 鍛えられる品：道具袋の武器・防具と、加入している仲間の装備
  forgeables() {
    const out = [];
    for (const [id, n] of Object.entries(Game.state.bag)) if (['weapon', 'armor'].includes(ITEMS[id]?.kind)) out.push({ id, n, where: '道具袋' });
    for (const m of joined()) for (const slot of ['weapon', 'armor']) { const id = m.equip?.[slot]; if (id && ITEMS[id]) out.push({ id, member: m, slot, where: m.name + 'が装備' }); }
    return out;
  },
  forge(back) {
    const s = Game.state;
    Game.page('forge', '底段　／　鍛冶通り', '鍛冶屋で鍛える　' + s.gold + ' 銀',
      wares('<p>「いい鉄は、いい火と、いい獲物の骨で鍛えるもんだ」</p>'));
    const goods = scene.querySelector('.goods'), detail = scene.querySelector('.detail');
    const list = this.forgeables();
    if (!list.length) goods.textContent = '鍛えられる武器・防具がありません。';
    for (const f of list) {
      const it = ITEMS[f.id], cost = this.forgeCost(f.id);
      action(it.name + '　（' + f.where + '）' + (cost ? '' : '　これ以上は鍛えられない'), (event) => {
        selectWare(goods,event.currentTarget);
        detail.innerHTML = '';
        if (!cost) { detail.textContent = it.name + 'は、もう鍛えきっている。'; return; }
        const next = ITEMS[cost.next], take = this.pickMats(cost);
        detail.append(it.name + ' → ' + next.name + '　' + this.describe(next) + '　必要：' + cost.gold + ' 銀、生き物・機械の素材' + cost.beast + '個' + (cost.core ? '、精霊の核' + cost.core + '個' : '') + '　');
        if(take){
          const used=document.createElement('p');
          used.textContent='使う素材　'+Object.entries(take).map(([id,n])=>ITEMS[id].name+' ×'+n).join('、');
          detail.append(used);
        }
        const b = action('鍛える', () => {
          const t = this.pickMats(cost);
          if (!t || s.gold < cost.gold) return;
          for (const [id, n] of Object.entries(t)) stock(id, -n);
          s.gold -= cost.gold;
          if (f.member) f.member.equip[f.slot] = cost.next; else { stock(f.id, -1); stock(cost.next, 1); }
          if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('hit');
          this.forge(back); notice(next.name + 'に鍛え上げた！');
        }, detail);
        if (!take || s.gold < cost.gold) { b.disabled = true; detail.append(!take ? '　素材が足りません。' : '　銀貨が足りません。'); }
      }, goods);
    }
    action('戻る', back);
  },

  // 街の店（開いているものだけ）
  townShops(id) {
    const route = id[0] === '3' ? id.slice(-1) : id[0];
    return Object.entries(SHOPS).filter(([k, sh]) => (k === 'market' || k === 'route_' + route) && sh.open(id)).map(([k, sh]) => ({ key: k, ...sh, tiers: sh.tiers[Math.floor(Road.chapter(id))] || [] }));
  },
  openTown(sh) {
    this.open({ title: sh.name, place: sh.place, greet: sh.greet, stock: this.stockFor(sh), back: () => Game.backToCity(), backLabel: '街に戻る' });
  },
};

// 街の画面に、市場・ルートの店・鍛冶を足す（game.js の city() の後ろに付け足す。Codex の画面には手を入れない）
(function hookCity() {
  const city = Game.city;
  Game.city = function (...args) {
    city.apply(this, args);
    if (this.debug || this.screen !== 'city') return;
    const nav = scene.querySelector('nav'), before = [...nav.children].find((b) => b.textContent === 'セーブ' || b.textContent === 'タイトルへ');
    const add = (label, fn) => { const b = action(label, fn); if (before) nav.insertBefore(b, before); return b; };
    for (const sh of Market.townShops(this.mission.id)) add(sh.name, () => Market.openTown(sh));
    add('鍛冶屋で鍛える', () => Market.forge(() => Game.backToCity()));
  };
})();
