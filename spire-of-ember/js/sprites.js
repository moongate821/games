// 絵の管理。基準は 資料/コンセプトアート(Gemini作)。文字絵は Codex の PNG が届くまでの仮の絵。
// assets/manifest.js の use を true にした PNG に差し替わる(コマ並びは仮の絵と同じ)。
window.Sprites = (() => {
  const PAL = { k: '#0c0c14', n: '#202840', b: '#2f5a94', c: '#58a0c8', w: '#f8f0d8', g: '#888c90', d: '#505458', r: '#b83030', R: '#f04838', o: '#e87820', y: '#f8c850', f: '#f0b888', m: '#704028', M: '#985838', t: '#385838', l: '#70b048', p: '#784890', v: '#b878c8', s: '#34343c', S: '#4c4c50', q: '#a86040', Q: '#d89468', u: '#c8a050', U: '#806028', h: '#b8bcb8' };
  const sheets = {};
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function art(ctx, rows, ox, oy, flip, map) {
    const W = rows[0].length;
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { let ch = r[x]; if (ch === '.' || ch === ' ') continue; if (map && map[ch]) ch = map[ch]; ctx.fillStyle = PAL[ch] || '#f0f'; ctx.fillRect(ox + (flip ? W - 1 - x : x), oy + y, 1, 1); } });
  }
  const A = {
    down: ['................', '.....kkkkkk.....', '....kmMMmmmk....', '...kmMMmmmmmk...', '...kmMmmmmmmk...', '...kmmfffmmmk...', '...kmfkffkfmk...', '...kkfkffkfkk...', '....kffffffk....', '.....kffffk.....', '...kkbbccbbkk...', '..khkbbbbbbkyk..', '.khggkbbbbbkfk..', '.kgwgkbbbbkfk...', '.kgggknmmnkyk...', '.kgggkbbbbkok...', '..kgkbbbbbbk....', '...kkbbbbbbk....', '....knnkknnk....', '....kmmkkmmk....', '....kMmkkmMk....', '....kkk..kkk....'],
    up: ['................', '.....kkkkkk.....', '....kmMMmmmk....', '...kmMMmmmmmk...', '...kmMmmmmmmk...', '...kmmmmmmmmk...', '...kmmmmmmmmk...', '...kmmmmmmmmk...', '....kmmmmmmk....', '.....kmmmmk.....', '...kkbbbbbbkk...', '..kykbbbbbbkhk..', '..kfkbbbbbkghk..', '...kfkbbbbkgwgk.', '...kyknmmnkgggk.', '...kokbbbbkgggk.', '....kbbbbbbkgk..', '....kbbbbbbkk...', '....knnkknnk....', '....kmmkkmmk....', '....kMmkkmMk....', '....kkk..kkk....'],
    side: ['................', '....kkkkkk......', '...kmMMmmmk.....', '..kmMMmmmmmk....', '..kmMmmmmmmk....', '..kmmmmfffk.....', '..kmmmffkfk.....', '..kmmmffkfk.....', '...kmmffffk.....', '....kkfffk......', '...kbbbbbkkk....', '..kbbbbbkhggk...', '..kbbbbbkgwgk...', '..kybbbbkgggk...', '..kyonmnkgggk...', '..kkobbbkgggk...', '...kbbbbbkgk....', '...kbbbbbbk.....', '...knnkknnk.....', '...kmmkkmmk.....', '...kMmmkMmmk....', '...kkkkkkkkk....'],
    slime1: ['................', '................', '................', '................', '................', '................', '................', '......kkkkk.....', '....kkSSSsskk...', '...kSSSsssssdk..', '..kSSssssssssk..', '..kSsoosoosssk..', '.kSssoysoysssk..', '.ksssssssssssdk.', '.kdssdsssdsssdk.', '..kkkkkkkkkkkk..'],
    slime2: ['................', '................', '................', '................', '.....kkkkkk.....', '....kSSssssk....', '...kSSsssssdk...', '...kSssuusssk...', '...kssuyyussk...', '...kssoosoosk...', '..kSssoysoyssk..', '..kssssssssssk..', '..kssssssssssk..', '..kdssdssdsssk..', '..kssssssssssk..', '...kkkkkkkkkk...'],
    bat1: ['................', '................', '.kk..........kk.', 'kmqk........kqmk', 'kmqqk.kkkk.kqqmk', 'kmmqukmmmmkuqmmk', '.kmmqkmmmmkqmmk.', '.kmmmkywwykmmmk.', '..kmmkykykkmmk..', '..kmmmmmmmmmmk..', '...kkkmwwmkkk...', '......kmmk......', '.......kk.......', '................', '................', '................'],
    bat2: ['................', '................', '................', '......kkkk......', '.....kmmmmk.....', '.....kmmmmk.....', '.kkkkkywwykkkkk.', 'kmmmukykykkummmk', 'kmmmmmmmmmmmmmmk', 'kmqqmmmwwmmmqqmk', 'kmqqqkmmkkmkqqmk', '.kmqk..kk..kqmk.', '.kqk........kqk.', '..k..........k..', '................', '................'],
    han1: ['................', '.....kkkkkk.....', '....kQQqqqqk....', '....kQkqqkqk....', '....kqkqqkqk....', '....kqqqqqqk....', '....kqqkkqqk....', '...kkkqqqqkkk...', '..kQkqqkkqqkqk..', '..kQqqqkykqqqk..', '..kkkqqkykqkkk..', '....kqqkkqqk....', '....kqqqqqqk....', '....kmmmmmmk....', '....kmmkkmmk....', '....kkk..kkk....'],
    han2: ['.....kkkkkk.....', '....kQQqqqqk....', '....kQkqqkqk....', '....kqkqqkqk....', '....kqqqqqqk....', '..kkkqqkkqqkkk..', '.kQkkkqqqqkkkqk.', '.kQqqqqkkqqqqqk.', '..kkkqqkykqkkk..', '....kqqkykqk....', '....kqqkkqqk....', '....kqqqqqqk....', '....kqqqqqqk....', '....kmmmmmmk....', '....kmk..kmk....', '....kk....kk....'],
    hid1: ['.......kk.......', '......kssk......', '......kSsk......', '.....kSSssk.....', '.....kSsssk.....', '....kSSssssk....', '...kSSssssssk...', '..kkkkkkkkkkkk..', '...kuoyyyyouk...', '...kuoywwyouk...', '....kuoyyouk....', '...kkkuuuukkk...', '..kssSssssssk...', '..ksssssssssk...', '...kssksskssk...', '....kk.kk.kk....'],
    hid2: ['................', '.......kk.......', '......kssk......', '......kSsk......', '.....kSSssk.....', '....kSSssssk....', '...kSSssssssk...', '..kkkkkkkkkkkk..', '...kuyywwyyuk...', '...kuywwwwyuk...', '....kuywwyuk....', '...kkkuuuukkk...', '..kssSssssssk...', '..ksssssssssk...', '..ksskssskssk...', '...kk.kkk.kk....'],
    muk1: ['................', '................', '................', '................', '..kkk..kkk..kkk.', '.kdgdkkdgdkkdgdk', '.kgwgdugwgdugwgk', 'kkdgdkudgdkudgdk', 'krkkdkkdddkkdddk', 'krrkdk.kkk..kkk.', '.kkkk.k.k..k.k..', '..k..k...kk...k.', '................', '................', '................', '................'],
    muk2: ['................', '................', '................', '..kkk..kkk..kkk.', '.kdgdkkdgdkkdgdk', '.kgwgdugwgdugwgk', 'kkdgdkudgdkudgdk', 'krkkdkkdddkkdddk', 'krrkdk.kkk..kkk.', '.kkkk..k.kk.k.k.', '.k...k.k...k...k', '................', '................', '................', '................', '................'],
    key: ['................', '................', '......kkkk......', '.....kyyyyk.....', '....kyykkyyk....', '....kyk..kyk....', '....kyykkyyk....', '.....kyyyyk.....', '......kyyk......', '......kyyk......', '......kyykkk....', '......kyyyyk....', '......kyykkk....', '......kyyyk.....', '.......kkk......', '................'],
    oil: ['................', '......kkkk......', '......kmmk......', '......kmmk......', '.....kkggkk.....', '.....kg..gk.....', '....kg....gk....', '....kgoyyogk....', '...kgoyyyyogk...', '...kgooyyoogk...', '...kgoooooogk...', '...kgoooooogk...', '....kgoooogk....', '.....kggggk.....', '......kkkk......', '................'],
    drop: ['................', '................', '................', '................', '................', '.......kk.......', '......kyyk......', '......kyyk......', '.....kyooyk.....', '.....kooook.....', '.....kooook.....', '......kook......', '.......kk.......', '................', '................', '................'],
    chest0: ['................', '................', '...kkkkkkkkkk...', '..kmmmmmmmmmmk..', '.kmuummmmmmuumk.', '.kmuummmmmmuumk.', '.kmuummyymmuumk.', '.kkkkkkyykkkkkk.', '.kuuuuyykyuuuuk.', '.kmuummkkmmuumk.', '.kmuummmmmmuumk.', '.kmuummmmmmuumk.', '.kmuummmmmmuumk.', '.kmuummmmmmuumk.', '..kkkkkkkkkkkk..', '................'],
    chest1: ['...kkkkkkkkkk...', '..kmmmmmmmmmmk..', '.kmuummmmmmuumk.', '.kmuummyymmuumk.', '.kkkkkkyykkkkkk.', '.knnnnnnnnnnnnk.', '.knnnnnnnnnnnnk.', '.kkkkkkkkkkkkkk.', '.kuuuuuuuuuuuuk.', '.kmuummmmmmuumk.', '.kmuummmmmmuumk.', '.kmuummmmmmuumk.', '.kmuummmmmmuumk.', '.kmuummmmmmuumk.', '..kkkkkkkkkkkk..', '................'],
    pick: ['................', '....kkkkkkk.....', '...kgwwwwwgkk...', '..kgkkkmmkkggk..', '..kk..kmmk.kgk..', '......kmmk..kk..', '......kmmk......', '......kmmk......', '......kmmk......', '......kmmk......', '......kmmk......', '......kmmk......', '......kmmk......', '......kmmk......', '.......kk.......', '................'],
    boots: ['................', '................', '....kkkkk.......', '....klllk.......', '....klllk..kk...', '....ktttk.kwk...', '....klllkkwwk...', '....klllkwwk....', '....klllkkk.....', '....klllllkk....', '....klllllllk...', '....kttttttttk..', '....kmmmmmmmmk..', '....kkkkkkkkkk..', '................', '................'],
    lantern: ['......kkkk......', '.....kuuuuk.....', '....ku....uk....', '....ku....uk....', '...kkkkkkkkkk...', '...kuuuuuuuuk...', '....kyyyyyyk....', '....kyowwoyk....', '....kyowwoyk....', '....kyyooyyk....', '....kyyyyyyk....', '...kuuuuuuuuk...', '...kUUUUUUUUk...', '....kkkkkkkk....', '................', '................'],
    cloak: ['................', '.....kkkkkk.....', '....krryyrrk....', '...krrrkkrrrk...', '...krrk..krrk...', '..krrrk..krrrk..', '..krRrrkkrrRrk..', '..krRrrrrrrRrk..', '..krRrrrrrrRrk..', '..krRrrrrrrRrk..', '.krrRrrrrrrRrrk.', '.krrRrrrrrrRrrk.', '.krrrrrrrrrrrrk.', '.kookookkookook.', '..kk.kk..kk.kk..', '................'],
    stone: ['................', '................', '................', '................', '.....kkkkkkkk...', '....kggggggdk...', '...kgwggggddk...', '..kgwggggddsk...', '..kggggggdsk....', '.kgggggddssk....', '.kkkkkkkkssk....', '.kddddddssk.....', '.kssssssskk.....', '..kkkkkkkk......', '................', '................'],
    record: ['................', '................', '..kkkkkkkkkkkk..', '.kuuuuuuuuuuuuk.', '.kuyyyyyyyyyyuk.', '.kuyUyUyUyUyyuk.', '.kuyUyUyUyUyyuk.', '.kuyUyUyUyUyyuk.', '.kuyyyyyyyyyyuk.', '.kuyUUUUUUUUyuk.', '.kuyyyyyyyyyyuk.', '.kUUUUUUUUUUUUk.', '..kkkkkkkkkkkk..', '................', '................', '................'],
    box: ['................', '................', '..kkkkkkkkkkkk..', '.kddddddddddddk.', '.kgggggggggggdk.', '.kggggrrrrgggdk.', '.kggggrwwrgggdk.', '.kggrrrwwrrrgdk.', '.kggrwwwwwwrgdk.', '.kggrrrwwrrrgdk.', '.kggggrwwrgggdk.', '.kggggrrrrgggdk.', '.kgggggggggggdk.', '.kddddddddddddk.', '..kkkkkkkkkkkk..', '................'],
    amen1: ['................', '................', '................', 'k..............k', '.k....kkkk....k.', '..k..kccbbk..k..', '...kkccbbbbkk...', '....kcyybyyk....', '...kkbkybkybkk..', '..k.kbbbbbbk.k..', '.k...kkbbkk...k.', 'k......kk......k', 'u..............u', '................', '................', '................'],
    amen2: ['................', '................', '................', '................', '......kkkk......', 'k....kccbbk....k', '.kkkkccbbbbkkkk.', '....kcyybyyk....', '..kkkbkybkybkkk.', '.k..kbbbbbbk..k.', 'k....kkbbkk....k', 'u......kk......u', '................', '................', '................', '................'],
    dor1: ['................', '................', '................', '.....kkkkkk.....', '...kktttllkk....', '..kttlltttllk...', '.kttltlttlttlk..', '.ktttlltttlttk..', 'kttlttttlttttkk.', 'kttttlltttltkyyk', 'kkttttttttttkkyk', '.kkkkkkkkkkkqqqk', '..kqqk..kqqkkkk.', '..kqqk..kqqk....', '...kk....kk.....', '................'],
    dor2: ['................', '................', '................', '................', '.....kkkkkk.....', '...kktttllkk....', '..kttlltttllk...', '.kttltlttlttlk..', '.ktttluultlttk..', 'kttlttuulttttk..', 'kttttlltttlttk..', 'kkttttttttttkk..', '.kkkkkkkkkkkk...', '................', '................', '................'],
    plank: ['................', '................', '..kkkkkkkkkkkk..', '.kMmmMmmMmmMmmk.', '.kMmmMmmMmmMmmk.', '.kkkkkkkkkkkkkk.', '.kMmmMmmMmmMmmk.', '.kMmmMmmMmmMmmk.', '.kkkkkkkkkkkkkk.', '.kMmmMmmMmmMmmk.', '.kMmmMmmMmmMmmk.', '.kuuuuuuuuuuuuk.', '..kkkkkkkkkkkk..', '................', '................', '................'],
    bell: ['................', '.......kk.......', '......kuuk......', '.......kk.......', '.....kkyykk.....', '....kyyuuuuk....', '....kywuuuUk....', '...kyywuuuUUk...', '...kyyuuuuUUk...', '...kyyuuuuUUk...', '..kyyyuuuuUUUk..', '..kkkkkkkkkkkk..', '......kuuk......', '.......kk.......', '................', '................'],
    vine: ['..l....t...l....', '.lt..l.tl..tl...', '..t.lt..t..t..l.', 'l.tl.t.lt.lt.lt.', 'tl.t.tlt..t..t..', '.t.tlt.t.lt.lt..', '.tlt.t.tlt..t.l.', 'l.t..tlt.t.lt.t.', 't.tl.t.t.tlt.lt.', '.lt.lt.tl.t..t..', '..t.t.lt..tl.t.l', '.lt.tl.t.lt..tlt', '..tlt..tlt.l.t..', '.l.t.l.t.t.tlt..', '..lt..lt.t..t...', '...t...t........'],
    gate0: ['................', '.kkkkkkkkkkkkkk.', '.kggggggggggggk.', '.kgkkkkkkkkkkgk.', '.kgkccbccbcckgk.', '.kgkbccbccbckgk.', '.kgkccbccbcckgk.', '.kgkkkkkkkkkkgk.', '.kggkuuuuuukggk.', '.kggkuyUUyukggk.', '.kgkuyUkkUyukgk.', '.kgkuUkrrkUukgk.', '.kgkuyUkkUyukgk.', '.kggkuyUUyukggk.', '.kggkkuuuukkggk.', '.kkkkkkkkkkkkkk.'],
    gate1: ['................', '.kkkkkkkkkkkkkk.', '.kggggggggggggk.', '.kgkkkkkkkkkkgk.', '.kgkddddddddkgk.', '.kgkdkdkdkdkkgk.', '.kgkddddddddkgk.', '.kgkkkkkkkkkkgk.', '.kggkuuuuuukggk.', '.kggkuyUUyukggk.', '.kgkuyUkkUyukgk.', '.kgkuUkllkUukgk.', '.kgkuyUkkUyukgk.', '.kggkuyUUyukggk.', '.kggkkuuuukkggk.', '.kkkkkkkkkkkkkk.'],
    sword: ['.......kk.......', '......kwhk......', '......kwhk......', '......kwgk......', '......kwgk......', '......kwgk......', '......kwgk......', '......kwgk......', '......kwgk......', '......kwgk......', '....kkkwgkkk....', '....kuuuuuuk....', '....kkkmmkkk....', '......kmmk......', '......kuuk......', '.......kk.......'],
    shield: ['................', '...kkkkkkkkkk...', '..khhgggggggdk..', '..khwwggggddgk..', '..khwgguuggdgk..', '..khgguuuuggdk..', '..kgggyoouggdk..', '..kggguooyggdk..', '..kgggyuuyggdk..', '..kgdgguuggddk..', '...kgdggggddk...', '...kggddddggk...', '....kgggdggk....', '.....kkddkk.....', '.......kk.......', '................'],
    flame: ['................', '.......k........', '......kok.......', '......kook......', '.....kooyk......', '.....koyyok.....', '....kooyyok.....', '....koyywyok....', '....koywwyok....', '....kooywyok....', '.....koyyok.....', '......kkkk......', '....kkmmmmkk....', '....kyyyyyyk....', '.....kkkkkk.....', '................'],
    heart: ['................', '................', '...kkk....kkk...', '..krrrk..krrrk..', '.krwwrrkkrrrrrk.', '.krwrrrrrrrrrrk.', '.krrrrrrrrrrrrk.', '.krrrrrrrrrrrrk.', '..krrrrrrrrrrk..', '...krrrrrrrrk...', '....krrrrrrk....', '.....krrrrk.....', '......krrk......', '.......kk.......', '................', '................'],
    stele: ['.....kkkkkk.....', '...kkhhggggkk...', '..khhhhggggddk..', '..khhggggggddk..', '..khggkkkkgddk..', '..khgkgggggkdk..', '..khgkgkkgkgdk..', '..khggkkkkgddk..', '..khgggggggddk..', '..khgkkgkkgddk..', '..khgggggggddk..', '..khgkgkkkgddk..', '..khggggggdddk..', '.kkkkkkkkkkkkkk.', 'khhhggggggggdddk', 'kggggggggdddddsk'],
    candle1: ['.......kk.......', '......koyk......', '......kywk......', '.....koywyk.....', '.....koywyk.....', '......kyyk......', '......kwwk......', '......kwwk......', '......kwgk......', '......kwgk......', '......kwgk......', '.....kkuukk.....', '....kuuuuuuk....', '.....kUuuUk.....', '....kUUUUUUk....', '....kkkkkkkk....'],
    candle0: ['................', '................', '................', '.......k........', '........k.......', '.......k........', '......kwwk......', '......kwwk......', '......kwgk......', '......kwgk......', '......kwgk......', '.....kkuukk.....', '....kuuuuuuk....', '.....kUuuUk.....', '....kUUUUUUk....', '....kkkkkkkk....']
  };
  const strip = (name, keys, w, h) => { const c = mk((w || 16) * keys.length, h || 16), x = c.getContext('2d'); keys.forEach((k, i) => art(x, A[k], i * (w || 16), 0)); sheets[name] = { img: c, fw: w || 16, fh: h || 16 }; };
  (() => { // 主人公 24x24: 列=歩き1,歩き2,攻撃,被弾 行=下,上,左,右
    const c = mk(96, 96), x = c.getContext('2d');
    [['down', 0], ['up', 0], ['side', 1], ['side', 0]].forEach(([k, fl], row) => {
      for (let f = 0; f < 4; f++) {
        const rows = A[k].slice();
        if (f === 1) { rows[19] = k === 'side' ? '....kmmkkmk.....' : '....kmmk.kkk....'; rows[20] = k === 'side' ? '.....kMMmk......' : '....kMmk........'; rows[21] = k === 'side' ? '.....kkkkk......' : '....kkk.........'; }
        art(x, rows, f * 24 + 4, row * 24 + (f === 1 ? 2 : 1), !!fl, f === 3 ? { b: 'r', f: 'w' } : null);
      }
    });
    sheets.player = { img: c, fw: 24, fh: 24 };
  })();
  strip('slime', ['slime1', 'slime2']); strip('bat', ['bat1', 'bat2']); strip('haniwa', ['han1', 'han2']); strip('hidama', ['hid1', 'hid2']); strip('mukade', ['muk1', 'muk2']);
  strip('chest', ['chest0', 'chest1']); strip('items', ['key', 'oil', 'drop', 'pick', 'boots']); strip('icons', ['heart', 'flame', 'sword', 'shield', 'key', 'pick', 'boots']);
  strip('goods', ['pick', 'boots', 'lantern', 'cloak', 'stone', 'record', 'oil', 'plank', 'bell']); strip('amenbo', ['amen1', 'amen2']); strip('dorogame', ['dor1', 'dor2']); strip('gate', ['gate0', 'gate1']); strip('vine', ['vine']);
  (() => { // 潮汲みヌメリ 48x48: 待機,膨張,津波,干からび,停止
    const c = mk(240, 48), x = c.getContext('2d');
    for (let f = 0; f < 5; f++) {
      const o = f * 48, r = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(o + a, b, w, h); }, C = f === 4 ? ['#3c4048', '#545860', '#6c7078'] : f === 3 ? ['#604830', '#8a7050', '#b09870'] : ['#1c4450', '#2c6e7e', '#58a0c8'], ry = f === 1 ? 23 : f === 3 ? 14 : 19, rx = f === 1 ? 23 : f === 3 ? 17 : 21, cy = 46 - ry;
      for (let y = cy - ry; y < cy + ry; y++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - Math.pow((y - cy) / ry, 2))) * rx); if (w < 2) continue; r('#0c0c14', 24 - w - 1, y, w * 2 + 2, 1); r(C[0], 24 - w, y, w * 2, 1); r(C[1], 24 - w + 2, y, Math.max(0, w * 2 - 8), 1); if (y < cy - 2) r(C[2], 24 - w + 4, y, Math.max(0, w - 6), 1); if ((y - cy + 42) % 7 === 0) r(C[0], 24 - w + 2, y, w * 2 - 4, 1); }
      for (const s of [4, 38]) { r('#0c0c14', s, cy + 2, 7, 8); r('#c8a050', s + 1, cy + 3, 5, 6); r('#806028', s + 1, cy + 7, 5, 2); }
      r('#0c0c14', 15, cy - 4, 18, 12); r(f === 3 ? '#f04838' : f === 4 ? '#20242c' : '#0c1c24', 16, cy - 3, 16, 10); for (let k = 0; k < 4; k++) { r('#f8f0d8', 17 + k * 4, cy - 3, 2, 3); r('#f8f0d8', 17 + k * 4, cy + 4, 2, 3); } if (f === 3) r('#f8c850', 21, cy, 6, 4); if (f === 2) r('#58a0c8', 18, cy - 1, 12, 6);
    }
    sheets.boss20 = { img: c, fw: 48, fh: 48 };
  })(); strip('blade', ['sword']); strip('stele', ['stele']); strip('props', ['candle1', 'candle0', 'box', 'stele']);
  (() => { // 岩柱 16x32: 立つ, 崩れた
    const c = mk(32, 32), x = c.getContext('2d'), r = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    r('#0c0c14', 1, 0, 14, 32); r('#6c7068', 2, 1, 12, 4); r('#8a8e84', 2, 1, 12, 1); r('#5c6058', 4, 5, 8, 20); r('#787c72', 4, 5, 2, 20); r('#40443f', 10, 5, 2, 20); r('#33362f', 7, 5, 1, 20); r('#6c7068', 2, 25, 12, 6); r('#8a8e84', 2, 25, 12, 1); r('#40443f', 2, 30, 12, 1);
    r('#0c0c14', 18, 20, 12, 12); r('#6c7068', 19, 21, 10, 5); r('#5c6058', 18, 26, 13, 5); r('#40443f', 21, 24, 3, 2); [[16, 28], [28, 24], [24, 18], [30, 29], [17, 24]].forEach(([a, b]) => { r('#0c0c14', a, b, 4, 4); r('#787c72', a + 1, b + 1, 2, 2); });
    sheets.pillar = { img: c, fw: 16, fh: 32 };
  })();
  (() => { // 油槽番ドロガマ 48x48: 列=待機,熱風,油弾,弁が開く,停止(正面向き。弁は描画側で背に置く)
    const c = mk(240, 48), x = c.getContext('2d');
    for (let f = 0; f < 5; f++) {
      const o = f * 48, r = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(o + a, b, w, h); }, C = f === 4 ? ['#3c4048', '#545860', '#6c7078'] : f === 1 ? ['#7a3420', '#b85830', '#e88848'] : ['#5c3424', '#8a5030', '#b87848'];
      for (let y = 4; y < 46; y++) { const w = Math.round(Math.sqrt(1 - Math.pow((y - 26) / 22, 2)) * 22); r('#0c0c14', 24 - w - 1, y, w * 2 + 2, 1); r(C[0], 24 - w, y, w * 2, 1); r(C[1], 24 - w + 2, y, Math.max(0, w * 2 - 10), 1); if (y < 22) r(C[2], 24 - w + 4, y, Math.max(0, w - 4), 1); }
      r('#0c0c14', 12, 0, 24, 7); r('#c8a050', 13, 1, 22, 4); r('#806028', 13, 4, 22, 2); for (let k = 0; k < 6; k++) r('#f8c850', 6 + k * 7, 24, 2, 2);
      r('#0c0c14', 14, 28, 20, 10); r(f === 4 ? '#20242c' : f === 0 ? '#b83030' : '#f8c850', 15, 29, 18, 8); for (let k = 0; k < 4; k++) r('#0c0c14', 18 + k * 4, 29, 1, 8);
      r('#0c0c14', 15, 14, 7, 7); r('#0c0c14', 27, 14, 7, 7); r(f === 4 ? '#545860' : '#f8f0d8', 16, 15, 5, 5); r(f === 4 ? '#545860' : '#f8f0d8', 28, 15, 5, 5); r('#b83030', 18, 17, 2, 2); r('#b83030', 30, 17, 2, 2);
    }
    sheets.boss10 = { img: c, fw: 48, fh: 48 };
  })();
  // ---- 塔の壁と床: 光の段(0=闇に近い 〜 4=灯のそば)ごとに描き分ける(コンセプトアートの色) ----
  // 章ごとの色(1章=紺と橙、2章=青緑の水路)
  const PALS = [null, { F: [['#10262c', '#07151a', '#183138'], ['#2c3a30', '#17201c', '#384638'], ['#5c5030', '#352e1e', '#6a5c38'], ['#a87c38', '#70542a', '#b88a44'], ['#e8b050', '#b88838', '#f0bc5c']], W: [['#34504c', '#12201f', '#446460', '#4c6c66'], ['#465a50', '#1c2824', '#566c60', '#5c7266'], ['#62664e', '#2a2c22', '#747a5e', '#7a8066'], ['#867450', '#383022', '#9c885e', '#a0906a'], ['#b09058', '#4a3a24', '#c8a868', '#c4ac78']] }];
  // 3章から先は、1章の色を章の色へ寄せて作る(灯のそばは暖かい色を残す)
  const TINT = [null, null, '#7a5a28', '#386838', '#8a2418', '#5c60a0', '#4c94c8', '#8a6848', '#7c90a8', '#24488c'], MIX = [.5, .46, .36, .26, .16];
  const hex = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)), mixc = (a, b, k) => { const A = hex(a), B = hex(b), y = (A[0] * .3 + A[1] * .59 + A[2] * .11) / 110; return '#' + A.map((v, i) => Math.max(0, Math.min(255, Math.round(v * (1 - k) + B[i] * y * k))).toString(16).padStart(2, '0')).join(''); };
  function setChapter(c) { if (TINT[c]) { F0.forEach((v, i) => { FLOOR[i] = v.map(q => mixc(q, TINT[c], MIX[i])); }); W0.forEach((v, i) => { WALL[i] = v.map(q => mixc(q, TINT[c], MIX[i])); }); return; } const p = PALS[c]; (p ? p.F : F0).forEach((v, i) => { FLOOR[i] = v; }); (p ? p.W : W0).forEach((v, i) => { WALL[i] = v; }); }
  const FLOOR = [['#161b2e', '#0a0e1c', '#1d2338'], ['#452e2a', '#241a22', '#503630'], ['#7c452a', '#4a2c22', '#88502f'], ['#c07434', '#8c5028', '#cc8040'], ['#f0a848', '#c88038', '#f8b858']];
  const WALL = [['#44474a', '#1c1e24', '#54595c', '#5c6462'], ['#54504c', '#221e20', '#68625c', '#6e6c64'], ['#6c5c4c', '#2c2420', '#80705c', '#867a68'], ['#8c7050', '#3a2c22', '#a48660', '#a89070'], ['#b48c58', '#4c3824', '#cca468', '#c8ac78']];
  const F0 = FLOOR.slice(), W0 = WALL.slice();
  const tileCv = [];
  const IX = { floor: 0, chip: 1, face: 3, crack: 4, door: 5, open: 6, stairs: 7 };
  function R(x, c, a, b, w, h) { x.fillStyle = c; x.fillRect(a, b, w, h); }
  function drawFloor(x, l, ox, oy, v) {
    const [a, b, c] = FLOOR[l]; R(x, a, ox, oy, 16, 16); R(x, b, ox, oy + 15, 16, 1); R(x, b, ox + 15, oy, 1, 16); R(x, c, ox, oy, 15, 1);
    if (v === 1) { R(x, b, ox + 4, oy + 6, 3, 1); R(x, b, ox + 7, oy + 7, 1, 2); R(x, c, ox + 5, oy + 7, 2, 1); } if (v === 2) { R(x, b, ox + 10, oy + 10, 1, 3); R(x, b, ox + 11, oy + 12, 2, 1); }
  }
  function drawFace(x, l, ox, oy, v) { // 正面のれんが。上5pxは縁石
    const [a, b, c, e] = WALL[l]; R(x, b, ox, oy, 16, 16);
    for (let i = 0; i < 2; i++) { R(x, e, ox + i * 8, oy, 7, 4); R(x, c, ox + i * 8, oy + 3, 7, 1); }
    for (let r = 0; r < 4; r++) for (let i = -1; i < 3; i++) { const bx = ox + i * 6 + (r % 2 ? 3 : 0) + (v % 2), w = 5, x0 = Math.max(ox, bx), x1 = Math.min(ox + 16, bx + w); if (x1 > x0) { R(x, (i * 3 + r + v) % 4 ? a : c, x0, oy + 5 + r * 3 - (r > 0 ? 0 : 0), x1 - x0, 2); } }
    if (v % 11 === 3) { R(x, '#0c0c14', ox + 6, oy + 4, 4, 12); R(x, '#806028', ox + 7, oy + 4, 2, 12); R(x, '#c8a050', ox + 7, oy + 4, 1, 12); R(x, '#c8a050', ox + 5, oy + 9, 6, 2); }
    if (v % 11 === 7) { R(x, '#0c0c14', ox, oy + 8, 16, 4); R(x, '#806028', ox, oy + 9, 16, 2); R(x, '#c8a050', ox, oy + 9, 16, 1); R(x, '#0c0c14', ox + 5, oy + 6, 6, 8); R(x, '#c8a050', ox + 6, oy + 7, 4, 6); R(x, '#806028', ox + 7, oy + 8, 2, 4); }
  }
  function drawCrack(x, l, ox, oy) { drawFace(x, l, ox, oy, 0); [[7, 3, 1, 4], [5, 6, 3, 1], [4, 7, 1, 3], [8, 7, 3, 1], [10, 8, 1, 4], [7, 9, 1, 6], [3, 10, 2, 1], [11, 12, 2, 1], [8, 12, 2, 1], [5, 12, 2, 1], [12, 4, 1, 3]].forEach(r => { R(x, '#0c0c14', ox + r[0] - 1, oy + r[1], r[2] + 1, r[3]); R(x, '#e05028', ox + r[0], oy + r[1], r[2], r[3]); }); }
  function wallCell(x, l, ox, oy, n, v) { // n: 隣が開いているか
    R(x, '#050508', ox, oy, 16, 16); const [, b, c, e] = WALL[l];
    if (n.down) { drawFace(x, l, ox, oy, v); }
    const rim = (ax, ay, w, h) => { R(x, b, ox + ax, oy + ay, w, h); R(x, e, ox + ax, oy + ay, w - 1, h - 1); R(x, c, ox + ax, oy + ay + h - 2, w - 1, 1); };
    const y0 = n.up ? 5 : 0, y1 = n.down ? 0 : 16;
    if (n.up) { rim(0, 0, 8, 5); rim(8, 0, 8, 5); }
    if (y1 > y0) { for (let y = y0; y < y1; y += 6) { const h = Math.min(6, y1 - y); if (n.left) rim(0, y, 5, h); if (n.right) rim(11, y, 5, h); } }
    if (!n.down) { if (n.dl && !n.left) rim(0, 11, 5, 5); if (n.dr && !n.right) rim(11, 11, 5, 5); }
    if (!n.up) { if (n.ul && !n.left) rim(0, 0, 5, 5); if (n.ur && !n.right) rim(11, 0, 5, 5); }
  }
  function drawDoor(x, l, ox, oy, open) { if (open) { drawFloor(x, l, ox, oy, 0); R(x, '#0c0c14', ox, oy, 3, 16); R(x, '#0c0c14', ox + 13, oy, 3, 16); R(x, PAL.m, ox, oy, 2, 16); R(x, PAL.m, ox + 14, oy, 2, 16); return; } R(x, '#0c0c14', ox, oy, 16, 16); R(x, PAL.m, ox + 1, oy + 1, 14, 15); R(x, PAL.M, ox + 1, oy + 1, 14, 1); R(x, '#0c0c14', ox + 7, oy + 1, 2, 15); R(x, PAL.u, ox + 2, oy + 4, 12, 1); R(x, PAL.u, ox + 2, oy + 11, 12, 1); R(x, PAL.y, ox + 5, oy + 7, 2, 3); R(x, PAL.y, ox + 9, oy + 7, 2, 3); }
  function drawStairs(x, l, ox, oy) { drawFloor(x, l, ox, oy, 0); const e = WALL[Math.max(1, l)]; for (let s = 0; s < 5; s++) { R(x, e[2], ox + 1 + s, oy + 13 - s * 3, 14 - s * 2, 2); R(x, '#0c0c14', ox + 1 + s, oy + 15 - s * 3, 14 - s * 2, 1); } }
  const tiles = { drawFloor, drawFace, drawCrack, wallCell, drawDoor, drawStairs, IX, FLOOR, WALL, setChapter }; void tileCv;
  // ---- 採用済みPNG(file:// でも動くように <img>。失敗したら仮の絵のまま) ----
  (window.ART_MANIFEST || []).forEach(m => { if (!m.use) return; const im = new Image(); im.onload = () => { if (im.width === m.w && im.height === m.h) { sheets[m.name] = { img: im, fw: m.fw, fh: m.fh, png: true, bounds: m.bounds }; if (window.__mapDirty) window.__mapDirty(); } else console.warn('寸法違い', m.file, im.width, im.height); }; im.src = 'assets/' + m.file; });
  const tmp = mk(64, 64), tx = tmp.getContext('2d');
  function draw(g, name, col, row, x, y, white, flip) {
    const s = sheets[name]; if (!s) return; x = Math.round(x); y = Math.round(y); let img = s.img, sx = col * s.fw, sy = row * s.fh;
    if (white) { tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, 64, 64); tx.drawImage(img, sx, sy, s.fw, s.fh, 0, 0, s.fw, s.fh); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = white === true ? '#fff' : white; tx.fillRect(0, 0, s.fw, s.fh); img = tmp; sx = sy = 0; }
    if (flip) { g.save(); g.translate(x + s.fw, y); g.scale(-1, 1); g.drawImage(img, sx, sy, s.fw, s.fh, 0, 0, s.fw, s.fh); g.restore(); } else g.drawImage(img, sx, sy, s.fw, s.fh, x, y, s.fw, s.fh);
  }
  // 全コマで同じ切り出し範囲を使い、透明な余白による中心ずれと大きさの差を防ぐ。
  function drawFit(g, name, col, row, cx, cy, size, white, flip) {
    const s = sheets[name];
    if (!s) { const z = Math.max(12, size * .7); g.fillStyle = '#362819'; g.fillRect(Math.round(cx - z / 2), Math.round(cy - z / 2), z, z); g.fillStyle = '#c8a050'; g.fillRect(Math.round(cx - z / 2 + 2), Math.round(cy - z / 2 + 2), z - 4, z - 4); g.fillStyle = '#f8f0d8'; g.fillRect(Math.round(cx - 5), Math.round(cy - 3), 3, 3); g.fillRect(Math.round(cx + 2), Math.round(cy - 3), 3, 3); return; }
    if (!s.bounds) return draw(g, name, col, row, cx - s.fw / 2, cy - s.fh / 2, white, flip);
    const [bx, by, w, h] = s.bounds, scale = Math.min(size / w, size / h), dw = w * scale, dh = h * scale;
    let img = s.img, sx = (col || 0) * s.fw + bx, sy = (row || 0) * s.fh + by;
    if (white) { tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, 64, 64); tx.drawImage(img, sx, sy, w, h, 0, 0, w, h); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = white === true ? '#fff' : white; tx.fillRect(0, 0, w, h); img = tmp; sx = sy = 0; }
    g.save(); g.imageSmoothingEnabled = false; g.translate(Math.round(cx), Math.round(cy)); if (flip) g.scale(-1, 1); g.drawImage(img, sx, sy, w, h, -dw / 2, -dh / 2, dw, dh); g.restore();
  }
  function icon(g, i, x, y, sz) { const s = sheets.icons; g.drawImage(s.img, i * 16, 0, 16, 16, x, y, sz || 12, sz || 12); }
  const cache = new Map(), tc = mk(320, 24), tt = tc.getContext('2d', { willReadFrequently: true });
  const FONT2 = z => '500 ' + z + 'px "Yu Gothic UI","Yu Gothic","Meiryo","Hiragino Kaku Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif'; // 細かい画面の文字(なめらかなゴシック)
  const FONT = 'px "DotGothic16","MS Gothic","Osaka-Mono","Hiragino Kaku Gothic ProN",monospace';
  // 文字: 画面の細かさ(res)に合わせて、その細かさで点を打つ。res は game.js が画面の大きさから決める
  let tc2 = null, tt2 = null;
  function text(g, str, x, y, col, size) {
    size = size || 12; col = col || '#f8f0d8'; const r = (g.canvas && g.canvas.__res) || 1, key = r + '|' + size + col + str; let o = cache.get(key);
    if (!o) {
      let c, w;
      if (r === 1) {
        tt.clearRect(0, 0, 320, 24); tt.font = size + FONT; tt.textBaseline = 'top'; tt.fillStyle = col; tt.fillText(str, 1, 2);
        w = Math.min(320, Math.ceil(tt.measureText(str).width) + 3); const d = tt.getImageData(0, 0, w, Math.min(24, size + 5));
        for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 105 ? 255 : 0;
        c = mk(w, d.height); c.getContext('2d').putImageData(d, 0, 0);
      } else {
        if (!tt2 || tc2.width !== Math.ceil(320 * r)) { tc2 = mk(Math.ceil(320 * r), Math.ceil(24 * r)); tt2 = tc2.getContext('2d', { willReadFrequently: true }); }
        tt2.clearRect(0, 0, tc2.width, tc2.height); tt2.font = FONT2(size * r); tt2.textBaseline = 'top'; tt2.fillStyle = col; tt2.fillText(str, r, 2 * r);
        w = Math.min(320, Math.ceil(tt2.measureText(str).width / r) + 3); const d = tt2.getImageData(0, 0, Math.ceil(w * r), Math.ceil(Math.min(24, size + 5) * r));
        for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0;
        c = mk(d.width, d.height); c.getContext('2d').putImageData(d, 0, 0);
      }
      o = { c, w: w - 3, r }; if (cache.size > 400) cache.clear(); cache.set(key, o);
    }
    if (o.r === 1) g.drawImage(o.c, Math.round(x) - 1, Math.round(y) - 2); else g.drawImage(o.c, Math.round(x) - 1, Math.round(y) - 2, o.c.width / o.r, o.c.height / o.r); return o.w;
  }
  let hi = false; const setHi = v => { hi = v; };
  function width(str, size) { tt.font = hi ? FONT2(size || 12) : (size || 12) + FONT; return tt.measureText(str).width; }
  return { PAL, draw, drawFit, icon, text, width, setHi, sheets, tiles, mk };
})();
