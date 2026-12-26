// 7章 汐垣（しおがき）・上層の地図データ。都市の上の層（地上）、測水寮の本部がある。
// 元：design\01_world_story_plot.md 7章の行（地上に戻り、沈区を止めに乗り込む・寮長アザミ（1戦目）・寮長が水位を最大に押し上げ続けるのを押し返す・
//     全員が過去に決着をつけ、アザミの「計算の正しさ」に反論する・上層の喫茶店。値段を見て固まるトオノ・
//     父の最後の伝言をアザミに渡す／渡さず論破する → 渡すと最後にアザミが自分の手で鍵を託す）。2026-12-22 Claude。
// 【作業の分担】屋外の地図の見た目と配置は Codex（AGENTS.md）。これは物語・しかけを通すための最初の地図。残す物は planning\16_field_keep_late.md。
// 道すじ：本部は堀に囲まれた島。満潮だけ浮き橋が水に乗って渡れる（橋のたもとに水兵）。島の南の地下文庫は干潮だけ水が引く（欠けた頁）。
(function () {
  const TG = window.TG = window.TG || {};
  const W = 40, H = 24;
  const t = [...Array(H)].map(() => Array(W).fill('smoat'));
  const P = (x0, y0, x1, y1, k) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t[y][x] = k; };
  P(0, 0, 39, 0, 'swallo'); P(0, 23, 39, 23, 'swallo'); P(0, 0, 0, 23, 'swallo'); P(39, 0, 39, 23, 'swallo');
  P(1, 1, 38, 2, 'swallo');
  P(7, 1, 13, 1, 'sroof'); P(7, 2, 13, 2, 'swall'); t[2][10] = 'sdoor';      // 喫茶店（戸口 10,2）
  P(28, 1, 34, 1, 'sroof'); P(28, 2, 34, 2, 'swall'); t[2][31] = 'sboard';   // 寮の掲示板（壁に貼り紙）
  t[2][2] = 'slift';                                                          // 大昇降路（沈んだ区画へ）
  t[2][37] = 'slift';                                                         // 最深部行きの昇降路（礎区画へ。8章から）
  P(1, 3, 38, 4, 'sstone');                                                   // 上層の大通り
  P(1, 5, 6, 22, 'sstone'); P(34, 5, 38, 22, 'sstone');                       // 堀の外の石畳（西と東）
  P(18, 5, 18, 7, 'sbridge');                                                 // 浮き橋（満潮だけ渡れる・1本道）
  P(15, 8, 32, 17, 'sisle');                                                  // 本部の島
  P(22, 8, 32, 9, 'sroof2'); P(22, 10, 32, 10, 'swall2'); t[10][27] = 'shq'; // 測水寮の本部（戸口 27,10）
  P(15, 18, 18, 21, 'spool'); P(19, 20, 22, 21, 'spool'); t[20][23] = 'scase'; // 地下文庫（干潮だけ）と金庫
  for (const [x, y] of [[4, 8], [3, 12], [36, 10], [35, 18], [5, 20]]) t[y][x] = 'stree';
  const PROPS = { '12,4': '花壇', '20,3': '花壇', '29,4': '花壇', '16,9': '寮の旗', '30,13': '寮の旗' };
  const base = t.map(r => r.slice()), props = {};
  for (const k in PROPS) { const [x, y] = k.split(',').map(Number); t[y][x] = 'prop'; props[k] = PROPS[k]; }

  TG.MAPS = TG.MAPS || {};
  TG.MAPS.shio = {
    id: 'shio', name: '汐垣・上層', area: 'shio', w: W, h: H, tiles: t, base, props, deco: [], bgm: 'bgm_shio',
    tideNo: { shallow: '足もとが水から出てしまう。ここでは水位を下げられない。', deep: '足もとが沈んでしまう。石畳の上で変えよう。' },
    spots: {
      '31,2': { name: '寮の掲示板', text: ['「第7次沈区　葦原区画　七日後に執行」', 'その下に、新しい貼り紙。「下層より侵入者あり。響針盤を持つ者を見つけ次第、寮へ」'] },
      '2,2': { name: '大昇降路', text: ['沈んだ区画へ下りる大昇降路。'] },
      '37,2': { name: '最深部行きの昇降路', text: ['礎区画まで、まっすぐ下りる古い昇降路。'] },
      '23,20': { name: '文庫の金庫', scene: 'spot:sh_page' },
      '18,4': { name: '浮き橋のたもと', text: ['堀の向こうが測水寮の本部。浮き橋は、水が満ちないと沈んだままだ。'] },
    },
    people: [
      // 測水寮の水兵（ふつうの敵）：浮き橋の島側のたもと
      { id: 'keibi', name: '水兵', sheet: 'walk_guard', look: { body: '#3a5a8a', hair: '#2a2a2a', apron: '#c8c8d0' }, x: 18, y: 8, dir: 'up', if: (S) => !S.flags.sh_keibi,
        battle: { if: () => true, ev: { enemy: 'keibi', scene: 'event:keibi0' } } },
      // 上層の市民（話すだけ）
      { id: 'shimin', name: '上層の市民', sheet: 'walk_fumi', look: { body: '#e8e0d0', hair: '#6a4a3a', apron: '#4a6a9a' }, x: 16, y: 4, dir: 'down' },
    ],
    portals: {},
    doors: {
      '10,2': { to: 'kissa', x: 4, y: 6, dir: 'up' },
      '27,10': { to: 'honbu', x: 6, y: 8, dir: 'up' },
    },
    exits: { '2,2': { to: 'ro', x: 38, y: 3, dir: 'down' },
      '37,2': { to: 'ishi', x: 2, y: 3, dir: 'down', if: (S) => !!S.flags.ch8, no: ['最深部行きの昇降路。礎の錠がかかっていて、動かない。'] } },
    start: { x: 2, y: 3, dir: 'down', lv: 1 },
    triggers: [],
    tideEvents: [{ to: 2, if: (S) => !S.flags.sh_bridge, scene: 'event:sh_bridge' }],
    keyPlaces: { lift: [2, 3], kissa: [10, 3], board: [31, 3], bridge: [18, 4], hq: [27, 11], west: [3, 15], east: [36, 15] },
  };

  // ---- 上層の家の中 ----
  const KIND = { '#': 'iwall', '.': 'floor', _: 'exit', S: 'shelf', D: 'desk', T: 'table', C: 'counter', B: 'bench', K: 'chest' };
  function room(id, name, rows, extra) {
    const r = rows.map(s => [...s].map(ch => KIND[ch] || 'floor'));
    return Object.assign({ id, name, area: 'shio', indoor: true, style: 'stone', bgm: 'bgm_shio', w: r[0].length, h: r.length, tiles: r, spots: {}, people: [], doors: {} }, extra);
  }
  // 喫茶店：値段を見て固まるトオノ（息抜き）
  TG.MAPS.kissa = room('kissa', '喫茶店「白い潮」', [
    '##########',
    '##########',
    '#CCC...SS#',
    '#........#',
    '#.T..T...#',
    '#........#',
    '#........#',
    '####_#####',
  ], {
    start: { x: 4, y: 6, dir: 'up', lv: 1 },
    spots: {
      '2,4': { name: '窓ぎわの卓', scene: 'spot:sh_kissa' }, '5,4': { ref: '2,4' },
      '1,2': { name: '品書き', text: ['「潮騒珈琲　一杯　120銭」', '「白い潮のパフェ　380銭」'] }, '2,2': { ref: '1,2' }, '3,2': { ref: '1,2' },
      '7,2': { name: '棚', text: ['上層の焼き菓子が、ガラスの器に並んでいる。'] }, '8,2': { ref: '7,2' },
    },
    exits: { '4,7': { to: 'shio', x: 10, y: 3, dir: 'down' } },
  });
  // 測水寮の本部：寮長の間。机に父ハセの最後の伝言（寮の封印つき）、奥に寮長アザミ
  TG.MAPS.honbu = room('honbu', '測水寮 本部・寮長の間', [
    '#############',
    '#############',
    '#SS...D...SS#',
    '#...........#',
    '#...........#',
    '#.K.........#',
    '#...........#',
    '#...........#',
    '#...........#',
    '######_######',
  ], {
    start: { x: 6, y: 8, dir: 'up', lv: 1 },
    spots: {
      '2,5': { name: '封印の箱', scene: 'spot:sh_hase' },
      '6,2': { name: '寮長の机', text: ['潮位帳の写しが、几帳面に積まれている。どの頁にも、細い字で計算の跡。'] },
      '1,2': { name: '書架', text: ['歴代寮長の帳簿。背表紙に、沈めた区画の名前が並ぶ。'] }, '2,2': { ref: '1,2' }, '10,2': { ref: '1,2' }, '11,2': { ref: '1,2' },
    },
    people: [
      { id: 'azami', name: 'アザミ', sheet: 'walk_azami', look: { body: '#2a2a3a', hair: '#8a8a90', apron: '#e8e8e8' }, x: 6, y: 3, dir: 'down', if: (S) => !S.flags.azamiBoss,
        battle: { if: (S) => !!S.flags.sh_face, ev: { enemy: 'azami', scene: 'event:azami0' } } },
      { id: 'azami2', name: 'アザミ', sheet: 'walk_azami', look: { body: '#2a2a3a', hair: '#8a8a90', apron: '#e8e8e8' }, x: 6, y: 3, dir: 'down', if: (S) => !!S.flags.azamiBoss },
    ],
    exits: { '6,9': { to: 'shio', x: 27, y: 11, dir: 'down' } },
  });
})();
