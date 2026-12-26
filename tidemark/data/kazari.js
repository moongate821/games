// 2章 錺（かざり）区画の地図データ。100年前（潮位暦600年）に沈んだ、鋳物師・ガラス職人・からくり職人の区画。
// 元：design\01_world_story_plot.md の2章（区画の表・4章の2章の行）。2026-12-22 Claude。
// 1文字＝1マス（横40×縦24）。マスの種類と水位ごとの通れる高さは core\field.js の TG.TILE。
// 絵は第4便（art_requests\request_05_batch4.md）。届くまでは view\draw.js が同じ名前の【仮】をコードで描く。
// 流れ：入口の石段 → 工房街（親方の工房で取り返せない選択・からくり鳥の工房）→ 干潮で動力室へ（心歯車・父の跡）
//       → 計器台で残像（満潮→干潮）→ 大水車の下のからくり鼠（満潮で水車を暴れさせて流す／戦う）→ 軸受けに心歯車 → ハグルマ → 大昇降機
(function () {
  const TG = window.TG = window.TG || {};

  const ROWS = [
    '###################EE###################', // y0  入口の石段（葦原の塩田の古い水門跡へ上る）
    '#======================================#',
    '#======================================#',
    '#=rrrrrrrrrrrr====~~~~====qqqqqqqqqqqq=#', // y3  工房の屋根／水路／動力室の上の管
    '#=wwdwgwwgwdww====~~~~====pppppPpppppp=#', // y4  工房の戸口 4,4（親方）・11,4（からくり鳥）／動力室の扉 31,4
    '#=================~~~~====...,,,,,....=#', // y5  動力室の前は低い（, は干潮だけ歩ける）
    '#================/~~~~====...,,,,,....=#',
    '#=================~~~~=================#',
    '#=================~~~~=================#',
    '#=================bbbb=================#', // y9  石橋
    '#=================bbbb=================#',
    '#=================~~~~====....HHH.....=#', // y11 大水車（3×3）
    '#=..............==~~~~====....HHH.....=#',
    '#=..............o=~~~~====....HHH.....=#', // y13 計器台 16,13（残像。高い通りに置く＝満潮で浮いて見えないように）
    '#=..............==~~~~/===............=#',
    '#=..............==~~~~====............=#',
    '#=..............==~~~~qqqqq...qqqqqqqqq#', // y16 機械室の壁。すきま 27〜29 に、からくり鼠
    '#=================~~~~qffffffffofffffff#', // y17 軸受け 31,17
    '#================/~x~~qffffffffffffffff#', // y18 沈んだ道具箱 19,18（干潮に水路の底から）
    '#=================~~~~qffffffffffffffff#',
    '#=================~~~~qffffffffffffLLff#', // y20 大昇降機（2×2）35〜36
    '#=================~~~~qffffffffffffLLff#',
    '#=================~~~~qffffffffffffffff#',
    '########################################',
  ];
  const K = { '#': 'krock', E: 'kentry', '=': 'kstone', '.': 'klow', ',': 'kdeep', '~': 'kchan', '/': 'ksteps', b: 'kbridge',
    r: 'kroof', w: 'kwall', g: 'kglass', d: 'kdoor', q: 'kpipe', p: 'pwall', P: 'pdoor', H: 'wheel', L: 'klift', f: 'kgear', x: 'kbox', o: 'prop' };
  // 置き物（理由のある所だけ）。名前は objects_kazari のマスの名前。関数なら状態で変わる
  const PROPS = {
    '16,13': '計器台',
    '31,17': (S) => S && S.flags.kz_axle ? '軸受け_はまった' : '軸受け_空',
  };
  const EXTRA = [[3, 6, '歯車の山'], [13, 6, '錆びた樽'], [24, 2, '錆びた看板'], [4, 15, '炉の残骸'], [36, 18, '鎖の山'], [24, 8, '鉄の管']];
  // 見た目だけの飾り（通る・通らないは変えない）
  const DECO = [[6, 8, '青く光る藻'], [9, 2, '青く光る藻'], [28, 8, '青く光る藻'], [35, 12, '青く光る藻'], [7, 13, '割れたガラス'], [25, 20, '青く光る藻']];

  const tiles = ROWS.map(r => [...r].map(c => K[c] || 'kstone'));
  const base = tiles.map(r => r.map(k => (k === 'prop' ? 'kstone' : k)));
  base[13][16] = 'kstone'; base[17][31] = 'kgear';
  const props = Object.assign({}, PROPS);
  for (const [x, y, n] of EXTRA) { base[y][x] = tiles[y][x]; tiles[y][x] = 'prop'; props[x + ',' + y] = n; }

  const ch2 = (S) => !!S.flags.ch2;
  TG.MAPS = TG.MAPS || {};
  TG.MAPS.kazari = {
    id: 'kazari', name: '錺区画', area: 'kazari', w: 40, h: 24, tiles, base, props, deco: DECO, bgm: 'bgm_kazari',
    spots: {
      '19,0': { name: '入口の石段', text: ['葦原の塩田へ上る、古い石段。'] }, '20,0': { ref: '19,0' },
      '16,13': { name: '計器台', scene: 'spot:kz_gauge' },
      '31,17': { name: '軸受け', scene: 'spot:kz_axle',
        battle: { if: (S) => S.flags.kz_gear && S.flags.kz_rats && !S.flags.hagurumaBoss, ev: { enemy: 'haguruma', scene: 'event:haguruma0' } } },
      '19,18': { name: '沈んだ道具箱', scene: 'spot:kz_box' },
      '35,20': { name: '大昇降機', scene: 'spot:kz_lift' }, '36,20': { ref: '35,20' }, '35,21': { ref: '35,20' }, '36,21': { ref: '35,20' },
      '31,4': { name: '動力室の扉', text: ['鉄の扉。下半分に、何本も水の跡の線がある。', 'トオノ「干潮まで下げれば、扉の前の水が引く」'] },
      '30,12': { name: '大水車', scene: 'spot:kz_wheel' }, '31,12': { ref: '30,12' }, '32,12': { ref: '30,12' },
      '30,13': { ref: '30,12' }, '31,13': { ref: '30,12' }, '32,13': { ref: '30,12' }, '30,11': { ref: '30,12' }, '31,11': { ref: '30,12' }, '32,11': { ref: '30,12' },
      '6,4': { name: 'ステンドグラス', text: ['色ガラスの窓。藻の青い光が、赤や黄の影を床に落としている。'] }, '9,4': { ref: '6,4' },
      '3,6': { name: '歯車の山', text: ['錆びた歯車が積んである。どれも、歯が欠けている。'] },
      '13,6': { name: '錆びた樽', text: ['「焼き入れ油」と書いてある。中は空っぽだ。'] },
      '24,2': { name: '錆びた看板', text: ['「錺区画　鋳物・玻璃・からくり　――　水車の音が聞こえるうちは、街は生きている」'] },
      '4,15': { name: '炉の残骸', text: ['崩れた炉。灰の中に、溶けたガラスの粒が光っている。'] },
      '36,18': { name: '鎖の山', text: ['昇降機の古い鎖。輪のひとつひとつに、職人の刻印がある。'] },
      '24,8': { name: '鉄の管', text: ['水車の力を街じゅうへ送っていた管。耳を当てると、遠くで水の音がする。'] },
    },
    // 人物。からくり鼠の群れ：大水車の下の流れのすきまをふさぐ（満潮で流す／話しかけて戦う）
    people: [
      { id: 'rats1', name: 'からくり鼠の群れ', mini: 'rats', x: 27, y: 16, dir: 'up', if: (S) => !S.flags.kz_rats,
        battle: { if: () => true, ev: { enemy: 'rats', scene: 'talk:rats', ask: 'からくり鼠の群れと戦う？（満潮で大水車を暴れさせれば、流せるかもしれない）' } } },
      { id: 'rats2', name: 'からくり鼠の群れ', mini: 'rats', x: 28, y: 16, dir: 'up', if: (S) => !S.flags.kz_rats, talk: 'talk:rats2' },
      { id: 'rats3', name: 'からくり鼠の群れ', mini: 'rats', x: 29, y: 16, dir: 'up', if: (S) => !S.flags.kz_rats, talk: 'talk:rats2' },
      // 大昇降機の前のキリキリ（ハグルマを倒した後）
      { id: 'kiriki2', name: 'キリキリ', sheet: 'walk_kiriki', look: { body: '#c89a40', hair: '#7a5a2a', apron: '#e8d090' }, x: 33, y: 21, dir: 'down', if: (S) => !!S.flags.hagurumaBoss, talk: 'talk:kiriki2' },
    ],
    doors: {
      '4,4': { to: 'kobo', x: 4, y: 6, dir: 'up' },
      '11,4': { to: 'kiriki', x: 4, y: 6, dir: 'up' },
      '31,4': { to: 'doryoku', x: 5, y: 6, dir: 'up', if: (S) => S.tide === 0 },
    },
    // 大昇降機：3章からは穀倉区画へ降りる（籠の前 35,22 から上を向いて調べる）。3章の前は前の場面のまま（断りの言葉が無いので素通り）
    portals: {
      '35,21': { name: '大昇降機', need: 1, if: (S) => !!S.flags.ch3, to: 'kokuso', x: 1, y: 3, dir: 'down', say: ['大昇降機の籠に乗った。錺の青い光を抜けて、穀倉区画へ降りていく。'] }, '36,21': { ref: '35,21' },
    },
    exits: {
      '19,0': { to: 'ashihara', x: 20, y: 27, dir: 'up' }, '20,0': { to: 'ashihara', x: 20, y: 27, dir: 'up' },
    },
    start: { x: 19, y: 1, dir: 'down', lv: 1 },
    // 踏むと起きること：からくり鼠を初めて見る（大水車の下の流れに入った時）
    triggers: [{ x0: 18, x1: 21, y0: 1, y1: 2, if: (S) => !S.flags.kz1, ev: { t: 'talk', on: 'event:kz1' } },
      { x0: 26, x1: 30, y0: 14, y1: 15, if: (S) => !S.flags.kz_ratsSeen && !S.flags.kz_rats, ev: { t: 'talk', on: 'event:kz_rats0' } }],
    // 水位を変えた時に起きること：満潮で大水車が暴れ、鼠の群れを押し流す（鼠を見た後）
    tideEvents: [{ to: 2, if: (S) => S.flags.kz_ratsSeen && !S.flags.kz_rats, scene: 'event:kz_flush' }],
    // 残像：満潮→平潮→干潮と一気に下げた時、計器台の近く（3マス以内）で。父ハセが計器を狂わせた夜
    zanzo: { x: 14, y: 13, r: 3, scene: 'event:kz_zanzo', gx: 16.5, gy: 14, kind: 'gauge', if: (S) => S.flags.kz_hase && !S.flags.kz_zanzo },
    // 平潮に戻せば必ず行ける所（テストで確かめる）
    keyPlaces: { entry: [19, 1], kobo: [4, 5], kiriki: [11, 5], gauge: [14, 13], bridge: [19, 9] },
  };

  // ---- 錺区画の家の中（錆びた鉄の床と壁。家具は第4便 tiles_interior の名前） ----
  const KIND = { '#': 'iwall', '.': 'floor', _: 'exit', G: 'gearshelf', O: 'kfurn', N: 'anvil', X: 'shaft', R: 'chest', S: 'shelf', T: 'table' };
  function room(id, name, rows, extra) {
    const t = rows.map(r => [...r].map(ch => KIND[ch] || 'floor'));
    return Object.assign({ id, name, area: 'kazari', indoor: true, style: 'iron', bgm: 'bgm_kazari', w: t[0].length, h: t.length, tiles: t, spots: {}, people: [], doors: {} }, extra);
  }
  // 親方の工房：取り返せない選択（古い職人の記録／すぐ使える強化部品）
  TG.MAPS.kobo = room('kobo', '親方の工房', [
    '##########',
    '##########',
    '#GG.O..GG#',
    '#........#',
    '#.N...R..#',
    '#........#',
    '#........#',
    '####_#####',
  ], {
    start: { x: 4, y: 6, dir: 'up', lv: 1 },
    spots: {
      '6,4': { name: '親方の箱', scene: 'spot:kz_master' },
      '4,2': { name: '工房の炉', text: ['大きな炉。100年前の灰が、まだ形を保っている。'] },
      '2,4': { name: '金床', text: ['使いこまれた金床。真ん中が、手のひらの形にへこんでいる。'] },
      '1,2': { name: '歯車の棚', text: ['大小の歯車が、大きさの順に並べてある。几帳面な人だったらしい。'] }, '2,2': { ref: '1,2' }, '7,2': { ref: '1,2' }, '8,2': { ref: '1,2' },
    },
    exits: { '4,7': { to: 'kazari', x: 4, y: 5, dir: 'down' } },
  });
  // からくり職人の工房：からくり鳥キリキリ（息抜きの場面）
  TG.MAPS.kiriki = room('kiriki', 'からくり職人の工房', [
    '##########',
    '##########',
    '#GG...SGG#',
    '#........#',
    '#.TT.....#',
    '#........#',
    '#.N......#',
    '####_#####',
  ], {
    start: { x: 4, y: 6, dir: 'up', lv: 1 },
    people: [{ id: 'kiriki', name: 'キリキリ', sheet: 'walk_kiriki', look: { body: '#c89a40', hair: '#7a5a2a', apron: '#e8d090' }, x: 5, y: 3, dir: 'down', if: (S) => !S.flags.hagurumaBoss }],
    spots: {
      '2,4': { name: '作業台', text: ['小さなばねと歯車が、並べたまま止まっている。作りかけの、からくり鳥の羽根。'] }, '3,4': { ref: '2,4' },
      '6,2': { name: '棚', text: ['「鳴き声　調子外れのまま　直さぬこと」と書いた札が貼ってある。'] },
    },
    exits: { '4,7': { to: 'kazari', x: 11, y: 5, dir: 'down' } },
  });
  // 動力室（干潮だけ入れる）：心歯車と、父ハセの最後の作業跡（鏡文字の刻み）
  TG.MAPS.doryoku = room('doryoku', '動力室', [
    '############',
    '############',
    '#GG..XX..GG#',
    '#..........#',
    '#.O......R.#',
    '#..........#',
    '#.N........#',
    '#####_######',
  ], {
    start: { x: 5, y: 6, dir: 'up', lv: 1 },
    spots: {
      '5,2': { name: '動力の軸', scene: 'spot:kz_hase' }, '6,2': { ref: '5,2' },
      '9,4': { name: '部品箱', scene: 'spot:kz_gearbox' },
      '2,4': { name: '工房の炉', text: ['動力室の炉。水車が止まった後、ここで湯を沸かしていたらしい。'] },
    },
    exits: { '5,7': { to: 'kazari', x: 31, y: 5, dir: 'down' } },
  });
})();
