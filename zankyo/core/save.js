// セーブ（設計\02の5章）。localStorage に1枠＋中断1枠。版(version)を持ち、読み込み時に変換する。
(function () {
  const EG = window.EG = window.EG || {};
  const KEY = 'zankyo_tenbin_save_v1', KEY_SUSPEND = 'zankyo_tenbin_suspend_v1';
  // 塔をまたいで残るもの（残響の結晶）。セーブとは別の枠
  EG.meta = {
    load() { try { return JSON.parse(localStorage.getItem('zankyo_meta_v1')) || { crystals: 0 }; } catch (e) { return { crystals: 0 }; } },
    save(m) { try { localStorage.setItem('zankyo_meta_v1', JSON.stringify(m)); } catch (e) { } },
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
  };
})();
