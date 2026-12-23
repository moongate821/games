// セーブ（設計\02の5章）。localStorage に1枠＋中断1枠。版(version)を持ち、読み込み時に変換する。
(function () {
  const EG = window.EG = window.EG || {};
  const KEY = 'zankyo_tenbin_save_v1', KEY_SUSPEND = 'zankyo_tenbin_suspend_v1';
  // 塔をまたいで残るもの（残響の結晶）。セーブとは別の枠
  EG.meta = {
    load() { try { return JSON.parse(localStorage.getItem('zankyo_meta_v1')) || { crystals: 0 }; } catch (e) { return { crystals: 0 }; } },
    save(m) { try { localStorage.setItem('zankyo_meta_v1', JSON.stringify(m)); EG.meta.failed = false; return true; } catch (e) { EG.meta.failed = true; return false; } },
  };
  EG.save = {
    serialize(S) {
      return JSON.stringify(S, (k, v) => (k === 'vis' || k === 'begun') ? undefined : v);
    },
    deserialize(txt) {
      const S = JSON.parse(txt);
      if (!S || !S.version) throw new Error('セーブの形が違う');
      // version が上がったらここで変換する
      // 主人公は S.player とフロアの units の両方から指される同じ物。JSON では2つに分かれるので、つなぎ直す
      // 段2より前のセーブ：デッキの一覧が無ければ、山・手札・捨て札から作る
      if (S.player && !S.player.deckList) { const all = [].concat(S.player.deck, S.player.hand, S.player.discard); S.player.deckList = all.slice(); S.player.owned = all.slice(); }
      if (S.floor) {
        const i = S.floor.units.findIndex(u => u.id === 'p');
        if (i >= 0) S.floor.units[i] = S.player;
        EG.computeVisible(S);
      }
      return S;
    },
    write(S, suspend) { try { const snapshot=EG.save.serialize(S);
      localStorage.setItem(suspend ? KEY_SUSPEND : KEY, snapshot);
      EG.save.failed=false; EG.save.last=Date.now(); return true;
    } catch (e) { EG.save.failed=true; return false; } },
    read(suspend) { try { const t = localStorage.getItem(suspend ? KEY_SUSPEND : KEY); return t ? EG.save.deserialize(t) : null; } catch (e) { return null; } },
    clearSuspend() { try { localStorage.removeItem(KEY_SUSPEND); } catch (e) { } },
    /* 控えの書き出し・読み込み（2026-12-23）。保存されている文字列をそのまま持ち出し、同じ形で戻す */
    exportText() {
      return JSON.stringify({ format: 'zankyo-backup', v: 1, save: localStorage.getItem(KEY), suspend: localStorage.getItem(KEY_SUSPEND), meta: localStorage.getItem('zankyo_meta_v1') });
    },
    importText(txt) { /* 壊れた控えは何も書かずに例外。途中で書けなければ元に戻して例外 */
      const b = JSON.parse(txt);
      if (!b || b.format !== 'zankyo-backup' || b.v !== 1) throw new Error('控えの形が違う');
      const items = [[KEY, b.save], [KEY_SUSPEND, b.suspend], ['zankyo_meta_v1', b.meta]];
      if (items.every(([, v]) => v == null)) throw new Error('控えの中身が空');
      for (const [k, v] of items) {
        if (v == null) continue;
        if (typeof v !== 'string') throw new Error('控えの中身が壊れている');
        if (k === 'zankyo_meta_v1') { const m = JSON.parse(v); if (!m || typeof m.crystals !== 'number') throw new Error('結晶の記録が壊れている'); }
        else EG.save.deserialize(v);
      }
      const before = items.map(([k]) => [k, localStorage.getItem(k)]);
      const put = list => { for (const [k, v] of list) { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } };
      try { put(items); } catch (e) { put(before.map(([k]) => [k, null])); put(before); throw e; }
    },
  };
})();
