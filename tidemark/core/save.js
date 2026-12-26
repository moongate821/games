// 保存。localStorage に「保存枠3つ＋自動保存1つ」（planning\01_overview.md）。版(version)を持ち、読み込み時に変換する。
// 写した元：3.ゲーム\新作ダンジョン_四重迷宮\実装\core\save.js（2026-12-22）。キーは tidemark_ で始め、旧作と混ぜない。
// 自動保存：はじめからの直後と、会話で答えを決めた時（答えは決めた時に保存し、再開しても変わらない）。
(function () {
  const TG = window.TG = window.TG || {};
  const KEY = (slot) => slot === 'auto' ? 'tidemark_auto_v1' : 'tidemark_slot' + slot + '_v1';
  const OLD = 'tidemark_save_v1'; // v0.1 の1枠。初めて読む時に枠1へ移す
  TG.save = {
    SLOTS: [1, 2, 3],
    serialize(S) { return JSON.stringify(Object.assign({}, S, { people: undefined, savedAt: Date.now() })); },
    deserialize(txt) {
      const S = JSON.parse(txt);
      if (!S || !S.version) throw new Error('セーブの形が違う');
      // v1（v0.1）→ v2：持ち物・お金・会話の記録を足す
      if (S.version < 2) {
        S.flags = S.flags || { tuner: true };
        S.flags.story = S.flags.story || {};
        S.answers = S.answers || {}; S.gold = S.gold ?? TG.START.gold; S.items = S.items || Object.assign({}, TG.START.items);
        S.buyback = []; S.version = 2;
      }
      S.members = S.members || (S.flags.canalBoss ? ['toono', 'shiki'] : ['toono']);
      S.party = S.party || TG.fullParty();
      S.boat = S.boat || { map: 'ashihara', x: 0, y: 16 };
      if (!TG.MAPS[S.map]) S.map = 'ashihara';
      S.area = S.area || TG.MAPS[S.map].area;
      if (typeof S.tide !== 'number') S.tide = 1;
      TG.field.placePeople(S);
      const fix = TG.field.safePosition(S); // 地図や水位の決まりが変わっても、水の中や壁の中に立たせない
      if (fix) S._fixed = fix;
      return S;
    },
    write(S, slot) {
      try { localStorage.setItem(KEY(slot), TG.save.serialize(S)); TG.save.failed = false; return true; }
      catch (e) { TG.save.failed = true; return false; }
    },
    read(slot) {
      try {
        if (slot === 1 && !localStorage.getItem(KEY(1)) && localStorage.getItem(OLD)) localStorage.setItem(KEY(1), localStorage.getItem(OLD));
        const t = localStorage.getItem(KEY(slot)); return t ? TG.save.deserialize(t) : null;
      } catch (e) { return null; }
    },
    // 枠の見出し（場所・水位・所持金・日時）。読めない枠は null
    summary(slot) {
      const S = TG.save.read(slot); if (!S) return null;
      const d = new Date(S.savedAt || 0);
      return { place: TG.MAPS[S.map].name, tide: TG.TIDE_NAMES[S.tide], gold: S.gold, when: S.savedAt ? `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}` : '' };
    },
    any() { return ['auto', 1, 2, 3].some(s => { try { return !!localStorage.getItem(KEY(s)) || (s === 1 && !!localStorage.getItem(OLD)); } catch (e) { return false; } }); },
    // 記録の控え（2026-12-23）。自動1枠＋3枠を1つのファイルにまとめて持ち出し、別の端末で読み込む。保存されている文字列をそのまま使う
    // 読めない枠は控えに入れず skipped で知らせる。消音は端末ごとの好みなので含めない
    exportText() {
      const slots = {}, skipped = [];
      for (const s of ['auto', 1, 2, 3]) {
        const t = localStorage.getItem(KEY(s)) || (s === 1 ? localStorage.getItem(OLD) : null); if (!t) continue;
        if (TG.save.valid(t)) slots[s] = t; else skipped.push(s);
      }
      return { text: JSON.stringify({ format: 'tidemark-backup', v: 1, exportedAt: new Date().toISOString(), slots }), count: Object.keys(slots).length, skipped };
    },
    // 読むだけの検査。deserialize は写しを直すだけで、保存には触らない
    valid(t) {
      if (typeof t !== 'string') return false;
      try {
        const R = JSON.parse(t); if (!TG.MAPS[R.map] || !R.player || !Number.isInteger(R.player.x) || !Number.isInteger(R.player.y)) return false;
        if (R.version > 2) return false; // この版より新しい記録
        TG.save.deserialize(t); return true;
      } catch (e) { return false; }
    },
    parseBackup(txt) { // 1枠でも壊れていれば例外（何も書かせない）
      let b; try { b = JSON.parse(String(txt).replace(/^\uFEFF/, '')); } catch (e) { throw new Error('控えのファイルではない'); }
      if (!b || b.format !== 'tidemark-backup' || !b.slots || typeof b.slots !== 'object') throw new Error('潮位記の控えではない');
      if (b.v !== 1) throw new Error('この版では読めない控え');
      const items = Object.entries(b.slots); if (!items.length) throw new Error('控えの中身が空');
      for (const [s, t] of items) if (!['auto', '1', '2', '3'].includes(s) || !TG.save.valid(t)) throw new Error('控えの中身が壊れている');
      return items;
    },
    // 控えにある枠だけを置き換え、空の枠は今の記録を残す。途中で書けなければ元へ戻して例外
    applyBackup(items) {
      const before = items.map(([s]) => [KEY(s), localStorage.getItem(KEY(s))]);
      try { for (const [s, t] of items) localStorage.setItem(KEY(s), t); }
      catch (e) {
        for (const [k] of before) localStorage.removeItem(k);
        for (const [k, t] of before) if (t !== null) localStorage.setItem(k, t);
        throw new Error('この端末に保存できない');
      }
    },
    clear(slot) { try { localStorage.removeItem(KEY(slot)); } catch (e) { } },
  };
})();
