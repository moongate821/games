// 家の中（トオノの家・湯気宿かもめ亭・シキの舟大工小屋）。元：planning\02_scene_ashihara.md と notes\gemini_03_ashihara_town.md。
// 1文字＝1マス。家具は絵が無いので、いまは view\draw.js がコードで描く【仮】（第3便で頼む）。
// 文字：# 壁 / . 床 / _ 出口（下の壁の切れ目。踏むと外へ） / D 机 / S 棚 / H 囲炉裏 / U 階段 / F 布団 / C 台 / T 卓 / W 作業台 / B 作りかけの舟 / K 樽
(function () {
  const TG = window.TG = window.TG || {};
  const KIND = { w: 'window', h: 'hatch', R: 'chest', '#': 'iwall', '.': 'floor', '_': 'exit', D: 'desk', S: 'shelf', H: 'hearth', U: 'stairs', F: 'futon', C: 'counter', T: 'table', W: 'bench', B: 'hull', K: 'barrel', b: 'behind' };
  function grid(rows) { return rows.map(r => [...r].map(ch => KIND[ch] || 'floor')); }
  function room(id, name, rows, extra) {
    const tiles = grid(rows);
    const r = Object.assign({ id, name, area: 'ashihara', indoor: true, w: tiles[0].length, h: tiles.length, tiles, spots: {}, people: [], doors: {} }, extra);
    if (!r.start) { const k = Object.keys(r.exits)[0].split(',').map(Number); r.start = { x: k[0], y: k[1] - 1, dir: 'up', lv: 1 }; } // 出口の1マス上
    return r;
  }

  TG.MAPS = TG.MAPS || {};
  // トオノの家：1階に土間と父ハセの測量机（2階の寝床へは今は上がらない）
  TG.MAPS.house = room('house', 'トオノの家', [
    '##########',
    '##########',
    '#.DD..S.U#',
    '#.......H#',
    '#........#',
    '#.F......#',
    '#........#',
    '####_#####',
  ], {
    start: { x: 4, y: 4, dir: 'left', lv: 1 },
    spots: {
      '2,2': { name: '父の測量机', scene: 'spot:desk_hase' }, '3,2': { ref: '2,2' },
      '6,2': { name: '棚', text: ['測量の道具と、乾いた葦の束。父さんの字の札が貼ってある。'] },
      '8,2': { name: '階段', text: ['2階は寝床だ。（いまは上がらない）'] },
      '8,3': { name: '囲炉裏', text: ['囲炉裏。灰がまだ少し温かい。'] },
      '2,5': { name: '布団', text: ['干しておいた布団。湿気で少し重い。'] },
    },
    exits: { '4,7': { to: 'ashihara', x: 2, y: 4, dir: 'down' } },
  });

  // 湯気宿かもめ亭：台の奥に主人。台の正面（4,4）で話すと泊まれる
  TG.MAPS.inn = room('inn', '湯気宿かもめ亭', [
    '############',
    '############',
    '#S..bb...S.#',
    '#...CC.....#',
    '#..........#',
    '#.T..T..T..#',
    '#..........#',
    '######_#####',
  ], {
    bgm: 'bgm_rest',
    people: [{ id: 'kamome', name: 'かもめ亭の主人', sheet: 'walk_kamome', look: { body: '#6b7f8c', hair: '#3b3330', apron: '#e9e2cf' }, x: 4, y: 2, dir: 'down', role: 'inn' }],
    spots: {
      '1,2': { name: '棚', text: ['湯呑みと、潮茶漬けの出汁の壺が並んでいる。'] }, '9,2': { ref: '1,2' },
      '2,5': { name: '卓', text: ['漁師たちが朝の一杯をやる卓。'] }, '5,5': { ref: '2,5' }, '8,5': { ref: '2,5' },
    },
    exits: { '6,7': { to: 'ashihara', x: 8, y: 10, dir: 'down' } },
  });

  // 1章：測水寮の詰所（記録庫）。入り方は3つ：正面（クズハを退けた後）・窓（屋根の水路から舟で）・床下の口（干潮の古い排水口から）
  TG.MAPS.guard = room('guard', '測水寮の詰所', [
    '##############',
    '##############',
    '#SS.w....SSSR#',
    '#............#',
    '#.TT....TT...#',
    '#............#',
    '#h...........#',
    '######__######',
  ], {
    start: { x: 6, y: 6, dir: 'up', lv: 1 }, bgm: 'bgm_sneak',
    spots: {
      '1,2': { name: '書類棚', text: ['押収された帳面が、乱暴に積まれている。「葦原区画 第七次沈区 対象」の札。'] }, '2,2': { ref: '1,2' },
      '9,2': { name: '記録の棚', text: ['測水寮の記録。町の人の名前と、立ち退きの期日が並んでいる。'] }, '10,2': { ref: '9,2' }, '11,2': { ref: '9,2' },
      '12,2': { name: '記録庫の箱', text: ['空になった記録庫の箱。原本は、もう手の中にある。'],
        battle: { if: (S) => !S.flags.kuzuhaBoss, ev: { enemy: 'kuzuha', scene: 'event:kuzuhaAmbush', mode: 'ambush' } } },
      '2,4': { name: '卓', text: ['見張りの詰め所の卓。冷めた茶が残っている。'] }, '3,4': { ref: '2,4' }, '8,4': { ref: '2,4' }, '9,4': { ref: '2,4' },
    },
    portals: {
      '4,2': { to: 'roofway', toBoat: true, dir: 'right', need: 1, name: '窓', if: (S) => S.boat && S.boat.map === 'roofway', no: ['窓の外は屋根の水路だ。舟が無いと出られない。'] },
      '1,6': { to: 'ashihara', x: 19, y: 7, dir: 'left', lv: 0, need: 1, name: '床下の口', if: (S) => S.tide === 0, no: ['床下の排水路は、水で満ちている。干潮でないと通れない。'] },
    },
    exits: {
      '6,7': { to: 'ashihara', x: 32, y: 7, dir: 'down', if: (S) => S.flags.kuzuhaBoss, no: ['表にはクズハと見張りがいる。ここからは出られない。'] },
      '7,7': { to: 'ashihara', x: 33, y: 7, dir: 'down', if: (S) => S.flags.kuzuhaBoss, no: ['表にはクズハと見張りがいる。ここからは出られない。'] },
    },
  });

  // 1章：屋根の水路（満潮の時だけ、舟で長屋の屋根のあいだを進む。舟から降りる所は詰所の窓だけ）
  {
    const RW = [
      'RRRRRRRRRRRRRRRRRRRRRGGG',
      'R~~~~RRRRR~~~~~~~RRRRGGG',
      'R~RR~RRRRR~RRRRR~RRRRGGG',
      '~~RR~~~~~~~RR~~~~~~~~wGG',
      'RRRR~RRRRRRRR~RRRRRRRGGG',
      'RRRR~~~~~~~~~~RRRRRRRGGG',
      'RRRRRRRRRRRRRRRRRRRRRGGG',
    ];
    const K = { R: 'roof', '~': 'canal', G: 'guard', w: 'gwin' };
    const tiles = RW.map(r => [...r].map(c => K[c]));
    TG.MAPS.roofway = {
      id: 'roofway', name: '屋根の水路', area: 'ashihara', w: RW[0].length, h: RW.length, tiles, base: tiles.map(r => r.slice()), props: {},
      spots: { '21,3': { name: '詰所の窓', text: ['詰所の窓。もう用は無い。'] } }, people: [], doors: {},
      start: { x: 1, y: 3, dir: 'right', lv: 2 }, bgm: 'bgm_sneak',
      exits: { '0,3': { to: 'ashihara', x: 18, y: 5, dir: 'down', lv: 2 } },
      portals: { '21,3': { to: 'guard', x: 4, y: 3, dir: 'down', lv: 1, need: 2, name: '詰所の窓', if: (S) => !S.flags.kuzuhaBoss, no: ['窓は閉まっている。もう用は無い。'],
        say: ['舟を窓の下に寄せ、そっと窓をくぐった。'] } },
      floats: [{ x: 8, y: 5, name: '流れ着いた樽', prop: '樽', scene: 'event:float2', if: (S) => !S.flags.float2 }],
    };
  }

  // シキの舟大工小屋：作りかけの小舟と作業台（シキ本人は外で桟橋を直している）
  TG.MAPS.hut = room('hut', 'シキの舟大工小屋', [
    '##########',
    '##########',
    '#SS..W.KK#',
    '#........#',
    '#.BBB....#',
    '#........#',
    '#.......K#',
    '####_#####',
  ], {
    spots: {
      '1,2': { name: '道具棚', text: ['鉋、鑿、墨壺。どれもよく研いである。'] }, '2,2': { ref: '1,2' },
      '5,2': { name: '作業台', text: ['削りかけの舟板。「釘が甘えんだよ」と板に彫ってある。'] },
      '2,4': { name: '作りかけの舟', text: ['作りかけの小舟。2人なら乗れそうだ。'] }, '3,4': { ref: '2,4' }, '4,4': { ref: '2,4' },
      '7,2': { name: '樽', text: ['松やにの樽。つんとくる匂い。'] }, '8,2': { ref: '7,2' }, '8,6': { ref: '7,2' },
    },
    exits: { '4,7': { to: 'ashihara', x: 3, y: 15, dir: 'down' } },
  });
})();
