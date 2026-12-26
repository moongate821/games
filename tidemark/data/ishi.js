// 8章 礎（いしずえ）区画と、終章 外輪壁・大水門の地図データ。2026-12-22 Claude。
// 元：design\01_world_story_plot.md 2章の表（礎：100年＝600年前に沈んだ・最初の移民と最古の計測員・石柱と原始の水門だけの、光の届かない最深部・
//     ふだんは水位を動かせない。全区画の水位を連動させて初めて外海への排水扉が現れる）と、4章の表の 8章・終章の行。
// 【作業の分担】屋外の地図の見た目と配置は Codex（AGENTS.md）。これは物語・しかけを通すための最初の地図。残す物は planning\16_field_keep_late.md。
// 礎の道すじ：起動盤を動かす（礎の鍵／響針盤でこじ開ける）まで水位は動かない → 7つの区画の水位計に、それぞれの区画の水位を合わせて連動させる
//   （東の回廊は干潮だけ・南の回廊は満潮だけ通れる）→ 7つそろうと排水扉が現れる → 持ち寄り鍋 → 古の調律機
(function () {
  const TG = window.TG = window.TG || {};
  function grid(W, H, k) { const t = [...Array(H)].map(() => Array(W).fill(k)); return [t, (x0, y0, x1, y1, kk) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t[y][x] = kk; }]; }
  function withProps(t, PROPS) { const base = t.map(r => r.slice()), props = {}; for (const k in PROPS) { const [x, y] = k.split(',').map(Number); t[y][x] = 'prop'; props[k] = PROPS[k]; } return [base, props]; }

  // ---- 礎区画 ----
  {
    const [t, P] = grid(40, 24, 'zrock');
    P(1, 3, 38, 4, 'zstone');                         // 北の回廊
    t[2][2] = 'zlift'; t[2][5] = 'zconsole';          // 昇降路と起動盤
    P(1, 5, 10, 7, 'zstone');                         // 入口の広間
    P(16, 7, 33, 16, 'zdeep');                        // 真ん中の深い淵（光が届かない）
    P(36, 5, 38, 21, 'zstone'); P(36, 9, 38, 12, 'zlow'); // 東の回廊（真ん中は干潮だけ）
    P(31, 15, 35, 17, 'zlow'); t[14][32] = 'zcase';   // 最古の計測小屋の跡（干潮だけ）
    P(3, 19, 35, 21, 'zstone'); P(22, 19, 26, 21, 'zhigh'); // 南の回廊（真ん中は満潮だけ泳いで渡る）
    P(3, 15, 14, 18, 'zstone'); t[14][8] = 'zdrain';  // 奥の間と排水扉
    for (const [x, y] of [[10, 2], [20, 2], [30, 2], [35, 6], [35, 14], [30, 22], [18, 22]]) t[y][x] = 'zgauge';
    for (const [x, y] of [[1, 7], [10, 7], [3, 15], [14, 15]]) t[y][x] = 'zpillar';
    const [base, props] = withProps(t, { '4,17': '焚き火', '12,17': '最初の移民の碑' });
    // 7つの水位計：区画の名前・合わせる水位（その区画で鍵になった水位）・言葉
    const G = TG.GAUGES = [
      { id: 'zg1', at: '10,2', name: '葦原', tide: 0, why: '水を引いて足場を出した、最初の区画' },
      { id: 'zg2', at: '20,2', name: '錺', tide: 0, why: '水を引いて動力室を開けた、職人の区画' },
      { id: 'zg3', at: '30,2', name: '穀倉', tide: 2, why: '水を満たしてガスの上へ逃げた、蔵の区画' },
      { id: 'zg4', at: '35,6', name: '織', tide: 1, why: '平潮で色の暗号がそろった、布の区画' },
      { id: 'zg5', at: '35,14', name: '碑', tide: 0, why: '三つの秤を干潮にそろえた、法の区画' },
      { id: 'zg6', at: '30,22', name: '炉', tide: 2, why: '満潮で冷やして割った、熱の区画' },
      { id: 'zg7', at: '18,22', name: '汐垣', tide: 0, why: '干潮まで押し返した、上の層' },
    ];
    const spots = {
      '5,2': { name: '起動盤', scene: 'spot:is_console' },
      '32,14': { name: '最古の計測小屋の跡', scene: 'spot:is_page' },
      '8,14': { name: '排水扉', scene: 'spot:is_drain' },
      '4,17': { name: '焚き火', scene: 'spot:is_nabe' },
      '12,17': { name: '最初の移民の碑', text: ['「七つの氏族、ここに最初の礎を置く。水は敵にあらず、隣人なり」', '600年前の文字。苔の下で、まだ読める。'] },
      '2,2': { name: '昇降路', text: ['汐垣・上層へ戻る昇降路。'] },
    };
    for (const g of G) spots[g.at] = { name: g.name + 'の水位計', scene: 'spot:is_gauge_' + g.id };
    TG.MAPS = TG.MAPS || {};
    TG.MAPS.ishi = {
      id: 'ishi', name: '礎区画', area: 'ishi', w: 40, h: 24, tiles: t, base, props, deco: [], bgm: 'bgm_ishi',
      tideLock: (S) => !S.flags.is_open,   // 起動盤を動かすまで、この区画の水位は動かない
      tideNo: { mapLock: '響針盤が、まったく反応しない。この区画の水は、何かに固定されている。', shallow: '足もとが水から出てしまう。ここでは水位を下げられない。', deep: '足もとが沈んでしまう。石の上で変えよう。' },
      spots,
      people: [
        { id: 'choritsu', name: '古の調律機', mini: 'choritsu', x: 8, y: 16, dir: 'down', if: (S) => !S.flags.choritsuBoss,
          battle: { if: (S) => !!S.flags.is_nabe, ev: { enemy: 'choritsu', scene: 'event:choritsu0' } } },
      ],
      portals: {}, doors: {},
      exits: { '2,2': { to: 'shio', x: 37, y: 3, dir: 'down' } },
      start: { x: 2, y: 3, dir: 'down', lv: 1 },
      triggers: [],
      tideEvents: [],
      zanzo: { x: 8, y: 18, r: 3, scene: 'event:is_zanzo', gx: 8, gy: 15, kind: 'founder', if: (S) => !!S.flags.is_open && !S.flags.is_zanzo },
      keyPlaces: { lift: [2, 3], console: [5, 3], hall: [5, 6], east: [37, 6], eastLow: [37, 13], pocket: [33, 16], south: [30, 20], sanctum: [8, 17] },
    };
  }

  // ---- 終章 外輪壁・大水門 ----
  {
    const [t, P] = grid(32, 20, 'wrock');
    P(1, 15, 30, 17, 'wpath');                         // 外輪壁の根もとの道
    P(14, 6, 18, 14, 'wpath');                         // 大水門へ上る石段の道
    P(20, 1, 30, 13, 'wsea');                          // 外輪壁の割れ目から見える外海（東）
    P(1, 1, 12, 13, 'wcliff');                         // 外輪壁の岩肌（西）
    P(13, 2, 19, 3, 'wgate');                          // 大水門
    P(14, 4, 18, 5, 'wheart');                         // 塩熱の心臓（大水門の内側に埋まった、赤い結晶）
    t[16][1] = 'wstair';                               // 礎区画へ戻る石段
    const [base, props] = withProps(t, { '6,14': '葦原の荷車', '24,14': '寮の旗', '12,14': '苗の鉢' });
    TG.MAPS.gaiwa = {
      id: 'gaiwa', name: '外輪壁・大水門', area: 'gaiwa', w: 32, h: 20, tiles: t, base, props, deco: [], bgm: 'bgm_gaiwa',
      tideNo: { shallow: '足もとが水から出てしまう。', deep: '足もとが沈んでしまう。' },
      spots: {
        '6,14': { name: '葦原の荷車', scene: 'spot:gw_carts' },
        '24,14': { name: '寮の旗', scene: 'spot:gw_staff' },
        '12,14': { name: '苗の鉢', scene: 'spot:gw_seed' },
        '16,3': { name: '大水門', text: ['外輪壁に埋めこまれた、700年前の大水門。向こう側は、外海だ。'] },
      },
      people: [
        { id: 'shinzo', name: '塩熱の心臓', mini: 'heart', x: 16, y: 6, dir: 'down', if: (S) => !S.flags.shinzoBoss,
          battle: { if: () => true, ev: { enemy: 'shinzo', scene: 'event:shinzo0' } } },
        { id: 'azami3', name: 'アザミ', sheet: 'walk_azami', look: { body: '#2a2a3a', hair: '#8a8a90', apron: '#e8e8e8' }, x: 19, y: 15, dir: 'left', if: (S) => S.flags.ch7give === true },
        { id: 'jumin', name: '葦原の人たち', sheet: 'walk_fumi', look: { body: '#c8b890', hair: '#4a3a2a', apron: '#6a8a5a' }, x: 7, y: 15, dir: 'right', if: (S) => S.flags.cartsAll === true },
      ],
      portals: {}, doors: {},
      exits: { '1,16': { to: 'ishi', x: 8, y: 15, dir: 'down' } },
      start: { x: 2, y: 16, dir: 'right', lv: 1 },
      triggers: [], tideEvents: [],
      keyPlaces: { start: [2, 16], carts: [6, 15], seed: [12, 15], staff: [24, 15], below: [16, 7] },
    };
  }
})();
