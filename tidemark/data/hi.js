// 5章 碑（いしぶみ）区画の地図データ。400年前（潮位暦300年）に沈んだ、学者・書記官・法律家の区画。石の図書館と裁判所。
// 元：design\01_world_story_plot.md の区画の表（干潮：石の書庫が開き潮位帳の欠けたページが読める。満潮：上の回廊へ泳いで渡れる）・
//     5章の行（水没図書館で潮位帳の欠けたページを探し、外輪壁を開く計画を知る・石板ゴーレム群・3部屋の水位をそろえて石の扉を開く・
//     シキが密約を打ち明けて謝る・書庫の怪談・欠けたページを正本に書き戻す／写して隠し持つ）。2026-12-22 Claude。
// 【作業の分担】屋外の地図の見た目と配置は Codex（AGENTS.md の分担表）。これは物語・しかけを通すための最初の地図。作り直す時に残す物は planning\14_field_keep_hi.md。
// 秤のしかけ：法廷の扉は、3つの秤（西・東の回廊・沈んだ書庫）の水門を同じ水位で閉じると開く。合わせる水位は「最も沈みし者」＝干潮（判決の碑）。
//   西の秤はいつでも行ける。沈みの秤は干潮だけ開く書庫の奥（干潮でしか閉じられない）。東の秤は満潮に泳いで渡る回廊の上
//   → 回廊の上で干潮に下げてから閉じる（回廊は石の高台なので水位を変えられる。戻るにはまた満潮にして泳ぐ）。
(function () {
  const TG = window.TG = window.TG || {};
  const W = 40, H = 24;
  const t = [...Array(H)].map(() => Array(W).fill('hdeep'));
  const P = (x0, y0, x1, y1, k) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t[y][x] = k; };
  P(0, 0, 39, 0, 'hrock'); P(0, 23, 39, 23, 'hrock'); P(0, 0, 0, 23, 'hrock'); P(39, 0, 39, 23, 'hrock');
  P(1, 1, 38, 2, 'hrock');
  P(4, 1, 9, 1, 'hroof'); P(4, 2, 9, 2, 'hwall'); t[2][6] = 'hdoor';        // 閲覧室（戸口 6,2）
  P(14, 1, 25, 1, 'hroof'); P(14, 2, 25, 2, 'hwall'); t[2][20] = 'hgate';    // 法廷（石の扉 20,2。3つの秤で開く）
  P(30, 1, 35, 1, 'hroof'); P(30, 2, 35, 2, 'hwall'); t[2][33] = 'hdoor';    // 書記の詰所（戸口 33,2）
  t[1][1] = 'hstair'; t[2][1] = 'hfloor';                                     // 織区画へ上る石段
  t[2][38] = 'hstair';                                                        // 炉区画へ下りる石段（6章から）
  P(1, 3, 38, 4, 'hfloor');                                                   // 北の通り（いつも歩ける）
  t[4][12] = 'hstele';                                                        // 判決の碑
  P(2, 5, 9, 9, 'hfloor'); P(2, 10, 4, 10, 'hbasin'); t[10][6] = 'hsluice';   // 西の台：西の秤（6,10）
  P(33, 5, 34, 7, 'hswim');                                                   // 東の水路：満潮だけ泳いで渡れる
  P(30, 8, 37, 10, 'hgallery'); P(35, 11, 37, 11, 'hbasin'); t[11][33] = 'hsluice'; // 東の回廊（石の高台）：東の秤（33,11）
  P(19, 5, 20, 12, 'hfloor');                                                 // 真ん中の通路
  for (let x = 10; x <= 29; x++) if (x !== 19 && x !== 20) t[12][x] = 'hbook'; // 書架の列
  P(10, 13, 29, 15, 'hfloor');                                                // 南の広間
  t[14][25] = 'hstele';                                                       // 沈んだ書庫の案内
  P(15, 16, 15, 17, 'hpool');                                                 // 書庫へ下りる石段（干潮だけ水が引く）
  P(9, 18, 24, 21, 'hpool');                                                  // 沈んだ書庫（干潮だけ歩ける）
  P(5, 19, 7, 20, 'hbasin'); t[19][8] = 'hsluice';                            // 沈みの秤（8,19）
  t[19][22] = 'hcase';                                                        // 石の頁箱（欠けた頁）
  const PROPS = { '8,6': '書物の山', '27,14': '書物の山', '12,14': '書物の山', '36,9': '書見台', '3,6': '書見台' };
  const base = t.map(r => r.slice()), props = {};
  for (const k in PROPS) { const [x, y] = k.split(',').map(Number); t[y][x] = 'prop'; props[k] = PROPS[k]; }
  const DECO = [[14, 3, '紙くず'], [26, 4, '紙くず'], [22, 13, '紙くず'], [6, 8, '紙くず'], [31, 9, '紙くず']];

  TG.MAPS = TG.MAPS || {};
  TG.MAPS.hi = {
    id: 'hi', name: '碑区画', area: 'hi', w: W, h: H, tiles: t, base, props, deco: DECO, bgm: 'bgm_hi',
    tideNo: { shallow: '足もとの石が水から出てしまう。ここでは水位を下げられない。', deep: '泳いでいる間は水位を変えられない。石の上に上がってから変えよう。' },
    spots: {
      '12,4': { name: '判決の碑', text: ['「三つの秤は　最も沈みし者に合わせて量るべし」', '碑の下に、小さく「沈みし者の声を、上の者の声と等しく」と刻んである。'] },
      '25,14': { name: '案内の碑', text: ['「書庫　潮の引く時のみ開く」', '下の書庫へ続く石段は、今は水の底に沈んでいる。'] },
      '20,2': { name: '法廷の石の扉', scene: 'spot:hi_gate' },
      '6,10': { name: '西の秤の水門', scene: 'spot:hi_slB' },
      '33,11': { name: '東の秤の水門', scene: 'spot:hi_slA' },
      '8,19': { name: '沈みの秤の水門', scene: 'spot:hi_slC' },
      '22,19': { name: '石の頁箱', scene: 'spot:hi_page' },
      '8,6': { name: '書物の山', text: ['石の板に刻んだ本が、積み重なっている。どれも、裁きの記録だ。'] }, '27,14': { ref: '8,6' }, '12,14': { ref: '8,6' },
      '36,9': { name: '書見台', text: ['回廊の書見台。「東の秤は、回廊の上にて量る。水を下げても、回廊は沈まず」'] },
      '3,6': { name: '書見台', text: ['開いたままの石の本。「秤は、水門を閉じた時の水を抱いて止まる」'] },
      '1,1': { name: '石段', text: ['織区画へ上る石段。'] },
      '38,2': { name: '石段', text: ['下から熱い風が吹き上げてくる石段。'] },
    },
    people: [
      // 迷い石板（ふつうの敵）：書庫へ下りる石段の下をふさぐ（干潮にしないと会えない）
      { id: 'sekiban', name: '迷い石板', mini: 'slab', x: 15, y: 18, dir: 'up', if: (S) => !S.flags.hi_sekiban,
        battle: { if: () => true, ev: { enemy: 'sekiban', scene: 'event:sekiban0' } } },
    ],
    portals: {},
    doors: {
      '6,2': { to: 'etsuran', x: 4, y: 6, dir: 'up' },
      '20,2': { to: 'hotei', x: 6, y: 8, dir: 'up', if: (S) => !!S.flags.hi_open },
      '33,2': { to: 'shoki', x: 4, y: 6, dir: 'up' },
    },
    exits: { '1,1': { to: 'ori', x: 34, y: 21, dir: 'up' },
      '38,2': { to: 'ro', x: 1, y: 2, dir: 'down', if: (S) => !!S.flags.ch6, no: ['石段の先は、熱い蒸気でふさがれている。まだ通れない。'] } }, // 6章 炉区画へ
    start: { x: 1, y: 3, dir: 'down', lv: 1 },
    triggers: [],
    // 初めて満潮（東の水路を泳げる）・初めて干潮（書庫の石段が現れる）
    tideEvents: [{ to: 2, if: (S) => !S.flags.hi_swim, scene: 'event:hi_swim' }, { to: 0, if: (S) => !S.flags.hi_dry, scene: 'event:hi_dry' }],
    // 残像：書庫へ下りる石段の上で、満潮→干潮。400年前、潮位帳の頁を破って石の箱に隠す書記官
    zanzo: { x: 15, y: 15, r: 3, scene: 'event:hi_zanzo', gx: 15.5, gy: 15.4, kind: 'scribe', if: (S) => !S.flags.hi_zanzo },
    // 平潮に戻せば必ず行ける所（テストで確かめる）
    keyPlaces: { stair: [1, 2], etsuran: [6, 3], gate: [20, 3], shoki: [33, 3], west: [6, 9], hall: [20, 14] },
  };

  // ---- 碑区画の家の中（どれも石造り） ----
  const KIND = { '#': 'iwall', '.': 'floor', _: 'exit', S: 'shelf', D: 'desk', T: 'table', J: 'bench2', V: 'witness', L: 'lectern', C: 'chest' };
  function room(id, name, rows, extra) {
    const r = rows.map(s => [...s].map(ch => KIND[ch] || 'floor'));
    return Object.assign({ id, name, area: 'hi', indoor: true, style: 'stone', bgm: 'bgm_hi', w: r[0].length, h: r.length, tiles: r, spots: {}, people: [], doors: {} }, extra);
  }
  // 閲覧室：書庫の怪談（息抜き）
  TG.MAPS.etsuran = room('etsuran', '閲覧室', [
    '##########',
    '##########',
    '#SS.SS.SS#',
    '#........#',
    '#..T..L..#',
    '#........#',
    '#........#',
    '####_#####',
  ], {
    start: { x: 4, y: 6, dir: 'up', lv: 1 },
    spots: {
      '3,4': { name: '閲覧の卓', scene: 'spot:hi_kaidan' },
      '6,4': { name: '書見台', text: ['開いたままの石の本。最後の頁に、手形のような黒いしみがある。'] },
      '1,2': { name: '書架', text: ['石の板の本が、隙間なく並んでいる。一冊だけ、逆さまに差してある。'] }, '2,2': { ref: '1,2' }, '4,2': { ref: '1,2' }, '5,2': { ref: '1,2' }, '7,2': { ref: '1,2' }, '8,2': { ref: '1,2' },
    },
    exits: { '4,7': { to: 'hi', x: 6, y: 3, dir: 'down' } },
  });
  // 書記の詰所：秤の決まりの手がかり
  TG.MAPS.shoki = room('shoki', '書記の詰所', [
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
      '2,4': { name: '書記の机', scene: 'spot:hi_shoki' },
      '7,4': { name: '石の箱', text: ['空の石の箱。内側に「正本は法廷の奥　頁は沈みし所に」と刻んである。'] },
      '1,2': { name: '書架', text: ['裁きの手続きの本。「秤の水門は、閉じた時の水を抱いて止まる」'] }, '2,2': { ref: '1,2' }, '7,2': { ref: '1,2' }, '8,2': { ref: '1,2' },
    },
    exits: { '4,7': { to: 'hi', x: 33, y: 3, dir: 'down' } },
  });
  // 法廷：証言台（シキの打ち明け話）、裁きの台の前に石板ゴーレム群（碑守）、奥に潮位帳の正本
  TG.MAPS.hotei = room('hotei', '法廷', [
    '#############',
    '#############',
    '#SS..JJJ..SS#',
    '#...........#',
    '#...........#',
    '#.V.........#',
    '#...........#',
    '#...........#',
    '#...........#',
    '######_######',
  ], {
    start: { x: 6, y: 8, dir: 'up', lv: 1 },
    spots: {
      '5,2': { name: '潮位帳の正本', scene: 'spot:hi_shohon' }, '6,2': { ref: '5,2' }, '7,2': { ref: '5,2' },
      '2,5': { name: '証言台', scene: 'spot:hi_witness' },
      '1,2': { name: '書架', text: ['判決の記録。どの判決にも、最後に「沈区の儀、やむなし」と刻んである。'] }, '2,2': { ref: '1,2' }, '10,2': { ref: '1,2' }, '11,2': { ref: '1,2' },
    },
    people: [
      // 石板ゴーレム群・碑守：シキの打ち明け話の後に戦える（前は道をふさぐだけ）
      { id: 'himori', name: '碑守', mini: 'slab3', x: 6, y: 3, dir: 'down', if: (S) => !S.flags.himoriBoss,
        battle: { if: (S) => !!S.flags.hi_shiki, ev: { enemy: 'himori', scene: 'event:himori0' } } },
    ],
    exits: { '6,9': { to: 'hi', x: 20, y: 3, dir: 'down' } },
  });
})();
