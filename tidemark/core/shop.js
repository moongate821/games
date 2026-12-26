// 店の決まり（画面を知らない）。
// 考え方の元：3.ゲーム\新作RPG_灰の灯火と約束の旅\ゲーム\src\shops.js（canTradeAtCounter・shopBuy・shopSell。2026-12-22）
//   ・店員と台をはさんで正面で向き合った時だけ開く（横・裏・無人の側からは開かない）
//   ・大切な物（key）は売れない。売値は値段の半分
// Tidemark で足したこと：売った物は、その区画を出るまで「売った値段と同じ値」で買い戻せる（planning\01_overview.md）。
(function () {
  const TG = window.TG = window.TG || {};
  const Sh = TG.shop = {};
  Sh.sellPrice = (id) => Math.floor((TG.ITEMS[id].price || 0) * TG.SELL_RATE);

  // 台の正面か：プレイヤーは台の1マス下で上を向き、店員は台の1マス上にいる
  Sh.canTrade = function (S, shopId) {
    const d = TG.SHOPS[shopId]; if (!d) return { ok: false, why: 'none' };
    const p = S.player, map = TG.MAPS[S.map];
    if (p.dir !== 'up') return { ok: false, why: 'front' };
    const cx = p.x, cy = p.y - 1;
    if (TG.field.tileAt(map, cx, cy) !== 'counter') return { ok: false, why: 'front' };
    const k = TG.field.personAt(S, cx, cy - 1);
    if (!k || k.id !== d.keeper) return { ok: false, why: 'nobody' };
    if (d.closedAt && d.closedAt.includes(S.tide)) return { ok: false, why: 'closed' };
    return { ok: true };
  };

  Sh.buy = function (S, shopId, id) {
    const d = TG.SHOPS[shopId], it = TG.ITEMS[id];
    if (!d || !it || !d.items.includes(id)) return [{ t: 'shopNo', why: 'nothing' }];
    if (S.gold < it.price) return [{ t: 'shopNo', why: 'money' }];
    if ((S.items[id] || 0) >= TG.MAX_ITEM) return [{ t: 'shopNo', why: 'full' }];
    S.gold -= it.price; S.items[id] = (S.items[id] || 0) + 1;
    return [{ t: 'bought', id, price: it.price }];
  };
  Sh.sellable = (S) => Object.keys(S.items).filter(id => S.items[id] > 0 && TG.ITEMS[id] && !TG.ITEMS[id].key);
  Sh.sell = function (S, id) {
    const it = TG.ITEMS[id];
    if (!it || it.key) return [{ t: 'shopNo', why: 'key' }];
    if (!(S.items[id] > 0)) return [{ t: 'shopNo', why: 'nothing' }];
    const price = Sh.sellPrice(id);
    S.items[id]--; if (!S.items[id]) delete S.items[id];
    S.gold = Math.min(999999, S.gold + price);
    const b = S.buyback.find(e => e.id === id && e.price === price);
    if (b) b.n++; else S.buyback.push({ id, price, n: 1 });
    return [{ t: 'sold', id, price }];
  };
  Sh.buyBack = function (S, id) {
    const b = S.buyback.find(e => e.id === id && e.n > 0);
    if (!b) return [{ t: 'shopNo', why: 'nothing' }];
    if (S.gold < b.price) return [{ t: 'shopNo', why: 'money' }];
    if ((S.items[id] || 0) >= TG.MAX_ITEM) return [{ t: 'shopNo', why: 'full' }];
    S.gold -= b.price; b.n--; S.items[id] = (S.items[id] || 0) + 1;
    S.buyback = S.buyback.filter(e => e.n > 0);
    return [{ t: 'boughtBack', id, price: b.price }];
  };
  // 区画を出たら、買い戻しの記録は消える（同じ区画の家の中へ入るだけなら消えない）
  Sh.changeArea = function (S, area) {
    if (S.area !== area) { S.buyback = []; S.area = area; }
  };
})();
