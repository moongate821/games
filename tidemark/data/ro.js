// 6章 炉（ろ）区画の地図データ。500年前（潮位暦200年）に沈んだ、塩熱の採掘夫・機関士の区画。湯気の立つ海底の工場、配管が血管のように這う。
// 元：design\01_world_story_plot.md の区画の表（干潮：蒸気が満ち、熱の技が強まる。満潮：冷えて配管の上を歩ける）・
//     6章の行（塩熱の暴走源へ・暴走熱機関カマド・干潮で火力が上がり満潮で冷える・ゲンバが「500年前に水門を閉めたのは自分だ」と告白・
//     蒸気管で焼き芋・閉めた水門を開けて弔う／溶接して永久に閉じる）。2026-12-22 Claude。
// 【作業の分担】屋外の地図の見た目と配置は Codex（AGENTS.md）。これは物語・しかけを通すための最初の地図。作り直す時に残す物は planning\15_field_keep_ro.md。
// 道すじ：水位を「交互に」切り替えて南の炉心へ。満潮＝冷えた配管を渡って中の台へ → 干潮＝下の通風路を抜けて下の台へ → 平潮か満潮＝蒸気の通路を抜けて炉心の広間へ。
//   どの台の上でも水位は変えられる（配管の上・通風路・蒸気の通路の中では変えられない）。
(function () {
  const TG = window.TG = window.TG || {};
  const W = 40, H = 24;
  const t = [...Array(H)].map(() => Array(W).fill('rhot'));
  const P = (x0, y0, x1, y1, k) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t[y][x] = k; };
  P(0, 0, 39, 0, 'rrock'); P(0, 23, 39, 23, 'rrock'); P(0, 0, 0, 23, 'rrock'); P(39, 0, 39, 23, 'rrock');
  P(1, 1, 38, 2, 'rrock'); t[2][38] = 'rstair';                              // 大昇降路（7章で汐垣・上層へ）
  P(5, 1, 11, 1, 'rroof'); P(5, 2, 11, 2, 'rwall'); t[2][8] = 'rdoor';       // 釜場（戸口 8,2）：焼き芋
  P(27, 1, 33, 1, 'rroof'); P(27, 2, 33, 2, 'rwall'); t[2][30] = 'rdoor';    // 機関士の詰所（戸口 30,2）
  t[1][1] = 'rstair'; t[2][1] = 'rfloor';                                     // 碑区画へ上る石段
  P(1, 3, 38, 4, 'rfloor');                                                   // 北の通り
  for (const x of [14, 26, 35]) t[4][x] = 'rpipeV';                           // 通りに立つ太い配管（通れない）
  P(2, 5, 9, 10, 'rfloor'); P(3, 11, 7, 11, 'rgate'); t[8][2] = 'rgauge';     // 西の台：ゲンバの閉めた大水門（3〜7,11）・古い圧力計
  P(20, 5, 20, 8, 'rpipe');                                                   // 冷えた配管（満潮だけ歩ける・1本道）
  P(15, 9, 25, 11, 'rfloor');                                                 // 中の台
  P(20, 12, 20, 14, 'rduct');                                                 // 下の通風路（干潮だけ水が引く）
  P(15, 15, 25, 16, 'rfloor');                                                // 下の台
  P(20, 17, 20, 18, 'rsteam');                                                // 蒸気の通路（干潮は蒸気が満ちて通れない）
  P(12, 19, 28, 21, 'rfloor');                                                // 炉心の広間
  P(17, 22, 23, 22, 'rboiler');                                               // カマドの釜（通れない）
  t[10][24] = 'rvalve';                                                       // 中の台の安全弁（調べる）
  const PROPS = { '4,6': '工具の箱', '17,10': '塩熱炭の山', '24,15': '工具の箱', '13,20': '塩熱炭の山', '37,3': '配管の継ぎ手' };
  const base = t.map(r => r.slice()), props = {};
  for (const k in PROPS) { const [x, y] = k.split(',').map(Number); t[y][x] = 'prop'; props[k] = PROPS[k]; }
  const DECO = [[10, 3, '煤'], [22, 4, '煤'], [6, 9, '煤'], [18, 15, '煤'], [26, 20, '煤']];

  TG.MAPS = TG.MAPS || {};
  TG.MAPS.ro = {
    id: 'ro', name: '炉区画', area: 'ro', w: W, h: H, tiles: t, base, props, deco: DECO, bgm: 'bgm_ro',
    tideNo: { shallow: '足もとが熱くなりすぎる。ここでは水位を下げられない。', deep: '足もとが水に沈んでしまう。台の上に上がってから変えよう。' },
    spots: {
      '2,8': { name: '古い圧力計', text: ['針は、500年前のまま振り切れて止まっている。', '目盛りの横に、小さく「水門守　ゲン」と刻んである。'] },
      '5,11': { name: '大水門', scene: 'spot:ro_gate' }, '3,11': { ref: '5,11' }, '4,11': { ref: '5,11' }, '6,11': { ref: '5,11' }, '7,11': { ref: '5,11' },
      '24,10': { name: '安全弁', text: ['錆びた安全弁。「干潮は蒸気が満ちる。下の通風路は干潮にしか通れず、蒸気の通路は干潮には通れぬ」', '「台の上で水を替えて進むべし」と、機関士の落書き。'] },
      '4,6': { name: '工具の箱', text: ['機関士の工具の箱。溶接の道具が、まだ使えそうだ。'] }, '24,15': { ref: '4,6' },
      '17,10': { name: '塩熱炭の山', text: ['赤黒い塩熱炭が積んである。まだ、かすかに温かい。'] }, '13,20': { ref: '17,10' },
      '37,3': { name: '配管の継ぎ手', text: ['配管の継ぎ手から、細い湯気が漏れている。'] },
      '1,1': { name: '石段', text: ['碑区画へ上る石段。'] },
    },
    people: [
      // 配管蛇（ふつうの敵）：冷えた配管の上をふさぐ（満潮にしないと会えない）
      { id: 'haikan', name: '配管蛇', mini: 'snake', x: 20, y: 6, dir: 'up', if: (S) => !S.flags.ro_haikan,
        battle: { if: () => true, ev: { enemy: 'haikan', scene: 'event:haikan0' } } },
      // 暴走熱機関カマド：ゲンバの打ち明け話の後に戦える（前は熱くて近づけない）
      { id: 'kamado', name: 'カマド', mini: 'boiler', x: 20, y: 21, dir: 'up', if: (S) => !S.flags.kamadoBoss,
        battle: { if: (S) => !!S.flags.ro_genba, ev: { enemy: 'kamado', scene: 'event:kamado0' } } },
    ],
    portals: {},
    doors: {
      '8,2': { to: 'kamaba', x: 4, y: 6, dir: 'up' },
      '30,2': { to: 'kikan', x: 4, y: 6, dir: 'up' },
    },
    exits: { '1,1': { to: 'hi', x: 38, y: 3, dir: 'down' },
      '38,2': { to: 'shio', x: 2, y: 3, dir: 'down', if: (S) => !!S.flags.ch7, no: ['大昇降路。カマドの火が落ちるまで、動きそうにない。'] } }, // 7章 汐垣・上層へ
    start: { x: 1, y: 3, dir: 'down', lv: 1 },
    triggers: [],
    // 初めて干潮（蒸気が満ちる）・初めて満潮（配管が冷える）
    tideEvents: [{ to: 0, if: (S) => !S.flags.ro_steam, scene: 'event:ro_steam' }, { to: 2, if: (S) => !S.flags.ro_cool, scene: 'event:ro_cool' }],
    // 残像：大水門の前で、満潮→干潮。500年前、水門を閉める24歳のゲンバ
    zanzo: { x: 5, y: 9, r: 3, scene: 'event:ro_zanzo', gx: 5.5, gy: 10.4, kind: 'gatekeeper', if: (S) => !S.flags.ro_zanzo },
    // 平潮に戻せば必ず行ける所（テストで確かめる）
    keyPlaces: { stair: [1, 2], kamaba: [8, 3], kikan: [30, 3], west: [5, 10], road: [37, 4] },
  };

  // ---- 炉区画の家の中（鉄の床と壁）----
  const KIND = { '#': 'iwall', '.': 'floor', _: 'exit', S: 'gearshelf', F: 'kfurn', A: 'anvil', D: 'desk', T: 'table', C: 'chest', H: 'shaft' };
  function room(id, name, rows, extra) {
    const r = rows.map(s => [...s].map(ch => KIND[ch] || 'floor'));
    return Object.assign({ id, name, area: 'ro', indoor: true, style: 'iron', bgm: 'bgm_ro', w: r[0].length, h: r.length, tiles: r, spots: {}, people: [], doors: {} }, extra);
  }
  // 釜場：蒸気管で焼き芋（息抜き。トオノ・ヨミ・ゲンバ）→ 残像行進
  TG.MAPS.kamaba = room('kamaba', '釜場', [
    '##########',
    '##########',
    '#HH.FF.SS#',
    '#........#',
    '#..T.....#',
    '#........#',
    '#........#',
    '####_#####',
  ], {
    start: { x: 4, y: 6, dir: 'up', lv: 1 },
    spots: {
      '4,2': { name: '蒸気管の釜', scene: 'spot:ro_imo' }, '5,2': { ref: '4,2' },
      '3,4': { name: '休みの卓', text: ['傷だらけの木の卓。端に、焼き芋の皮のような焦げ跡がいくつもある。'] },
      '1,2': { name: '太い蒸気管', text: ['まだ温かい蒸気管。手をかざすと、ほんのり熱い。'] }, '2,2': { ref: '1,2' },
      '7,2': { name: '道具の棚', text: ['火ばさみと、鉄の網。何かを焼くための道具だ。'] }, '8,2': { ref: '7,2' },
    },
    exits: { '4,7': { to: 'ro', x: 8, y: 3, dir: 'down' } },
  });
  // 機関士の詰所：水門の記録（ゲンバの名前）
  TG.MAPS.kikan = room('kikan', '機関士の詰所', [
    '##########',
    '##########',
    '#SS....SS#',
    '#........#',
    '#.D....C.#',
    '#........#',
    '#........#',
    '####_#####',
  ], {
    start: { x: 4, y: 6, dir: 'up', lv: 1 },
    spots: {
      '2,4': { name: '当番の帳面', scene: 'spot:ro_log' },
      '7,4': { name: '鉄の箱', text: ['空の鉄の箱。内側に「炉の火は、人の手で落とせ。水で殺すな」と刻んである。'] },
      '1,2': { name: '部品の棚', text: ['弁と歯車が並んでいる。どれも塩の結晶で白くなっている。'] }, '2,2': { ref: '1,2' }, '7,2': { ref: '1,2' }, '8,2': { ref: '1,2' },
    },
    exits: { '4,7': { to: 'ro', x: 30, y: 3, dir: 'down' } },
  });
})();
