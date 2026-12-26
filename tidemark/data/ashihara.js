// 葦原区画の町（代表場面）の地図データ。元：planning\02_scene_ashihara.md の区域図（1文字＝2×2マス、横40×縦30マス）。
// 区域の文字から、決まった規則でマスの種類を作る（手で40×30を書かない。区域図を直せば地図も変わる）。
// マスの種類の意味と、水位ごとの通れる高さは core\field.js の TG.TILE にある。
(function () {
  const TG = window.TG = window.TG || {};

  const ZONES = [
    'NNNNNNNPPPLPPKKKKKKK', // y0
    'NHNNNNNPPPPPPKKKKKKK', // y2
    'NNNNNNNPP~PPPKKKKKKK', // y4
    'NNNNNNN..~...KKKKKKK', // y6
    'NNNIII...~...KKKKKKK', // y8
    'NNNIIIMMM~MMMMAAAAAA', // y10
    'FFFFFFMMM~MMMMAAAAAA', // y12
    'FCCFFFM======MAAAAAA', // y14
    '~~~~~~~~B~~~~~~~~~~~', // y16
    'FFFFFFMYM~OMMMAAAAAd', // y18
    'FFFFFF...~....AAAAAA', // y20
    '##SSSSSSS~SSSSSSSS##', // y22
    '##SSSSSSS~SSSSSSSS##', // y24
    '##SSSSSSS~SSDSSSSS##', // y26
    '##SSSSSSSWSSSSSSSS##', // y28
  ];
  const W = 40, H = 30;

  // 区域の文字 → マスの種類（x,y はマスの座標）
  function tileOf(z, x, y) {
    switch (z) {
      case 'N': { // 長屋街：壁(戸口)→通り→軒の3段のくり返し。5マスごとに縦の路地
        if (x % 5 === 0) return 'dirt';
        const r = y % 3;
        if (r === 0) return (x % 5 === 2) ? 'door' : 'wall';
        if (r === 1) return 'dirt';
        return 'roof';
      }
      case 'H': return y === 2 ? 'roof' : (x === 2 ? 'door' : 'wall'); // トオノの家（戸口 2,3）
      case 'I': // 湯気宿かもめ亭（6×4）。上2段が建物、下2段が前庭
        if (y === 8) return 'roof';
        if (y === 9) return x === 8 ? 'door' : 'wall';
        return 'stone';
      case 'P': case '.': case 'W': return 'stone';
      case 'L': return 'lift';
      case 'K': // 測水寮の詰所（石造り）。上6段が建物、戸口は 32,6
        if (y <= 5) return 'guard';
        if (y === 6) return (x === 32 || x === 33) ? 'gdoor' : 'guard';
        return 'stone';
      case 'M': return 'mboard'; // 水没市場の板の道（満潮で沈む）
      case '=': return (x === 18 || x === 19) ? 'pier' : 'board'; // 運河の上だけ浮き桟橋（平潮だけ）。両脇は高い板の道
      case 'F': return 'board';  // 船着き場
      case 'C': return 'board';  // シキの小屋の区画（建物は下の OVERRIDE で置く）
      case 'Y': case 'O': return y % 2 === 0 ? 'behind' : 'counter'; // 台の奥（店員が立つ所。歩けない）と台
      case 'A': return 'stone';  // 荷揚げ場
      case 'S': return (x % 4 === 0 || y % 4 === 0) ? 'ridge' : 'salt'; // 塩田：畦（いつでも通れる）と塩の池
      case '#': return 'stonewall';
      case '~': return 'canal';
      case 'B': return 'bridge';
      case 'D': case 'd': return 'stone';
    }
    return 'stone';
  }

  // 区域図の規則に乗らない、決まった物（[x, y, 種類]）
  const OVERRIDE = [
    // シキの舟大工小屋：軒 y13、壁と戸口 y14、前の板 y15
    [2, 13, 'roof'], [3, 13, 'roof'], [4, 13, 'roof'], [5, 13, 'roof'],
    [2, 14, 'wall'], [3, 14, 'door'], [4, 14, 'wall'], [5, 14, 'wall'],
    // 運河へ降りる石段（干潮だけ、ここから運河の底へ降りられる）
    [17, 9, 'steps'], [20, 20, 'steps'], [10, 15, 'steps'], [30, 18, 'steps'], [20, 5, 'steps'],
    // 排水溝（干潮だけ入れる。入ると d に出る）
    [24, 26, 'drain'], [38, 18, 'grate'],
    // 柱の潮位線（3か所）
    [14, 7, 'post'], [27, 12, 'post'], [11, 20, 'post'],
    // 樽（店・宿・荷揚げ場の裏。理由のある所だけ）
    [12, 9, 'barrel'], [16, 19, 'barrel'], [34, 11, 'barrel'], [35, 11, 'barrel'], [37, 20, 'barrel'],
    // 1章：北の運河の東岸の古い排水口（干潮に運河の底から入ると、詰所の床下へ）
    [20, 7, 'outlet'],
    // 古い水門跡（残像の出る所）
    [18, 28, 'sluice'], [19, 28, 'sluice'],
    // 葦の茂み（石垣の際）
    [2, 21, 'reeds'], [3, 21, 'reeds'], [37, 21, 'reeds'],
  ];
  // 置き物（第2便 objects_ashihara の名前）。置いたマスは通れない（prop）。生活感のため、理由のある所だけ
  const PROPS = [
    [31, 13, '網干し'], [33, 13, '網干し'],   // 荷揚げ場の網干し場
    [36, 11, '木箱'], [36, 15, '荷車'],       // 荷揚げ場の荷
    [13, 9, '水がめ'],                         // 宿の前の水がめ
    [25, 8, '露店'],                           // 北の広場の露店（市場は満潮で沈むので、高い所に出している）
    [6, 26, '塩の山'], [30, 23, '塩の山'],     // 塩田の塩の山
  ];
  // 見た目だけの飾り（通る・通らないは変えない）。屋根の上など
  const DECO = [[7, 2, '屋根の猫']];

  function build() {
    const t = [];
    for (let y = 0; y < H; y++) {
      const row = [];
      for (let x = 0; x < W; x++) row.push(tileOf(ZONES[y >> 1][x >> 1], x, y));
      t.push(row);
    }
    const base = t.map(r => r.slice()); // 置き物の下の地面（描く時に使う）
    for (const [x, y, k] of OVERRIDE) t[y][x] = k;
    for (const [x, y, n] of PROPS) { t[y][x] = 'prop'; PROPNAME[x + ',' + y] = n; }
    return { t, base };
  }
  const PROPNAME = {};

  // 調べる物・人（キーは "x,y"）。text は配列で、1つが1つの箱
  const SPOTS = {
    '32,6': { name: '測水寮の詰所', text: ['測水寮の詰所。石造りなのはここだけだ。', '重い扉に閂がかかっている。'] },
    '20,7': { name: '古い排水口', text: ['岸の石垣に、格子のはまった古い排水口がある。', '干潮の日に運河の底から見れば、中へ入れそうだ。'] },
    '33,6': { ref: '32,6' },
    '20,0': { name: '昇降機', scene: 'spot:lift' },
    '21,0': { ref: '20,0' }, '20,1': { ref: '20,0' }, '21,1': { ref: '20,0' },
    '14,7': { name: '柱の潮位線', text: ['柱に、古い潮位線が刻んである。', 'トオノ「……これは682年の線だ」'] },
    '27,12': { name: '柱の潮位線', text: ['市場の柱の潮位線。新しい刻みほど高い。', 'トオノ「毎年、少しずつ上がっている」'] },
    '11,20': { name: '柱の潮位線', text: ['船着き場の杭。満潮の線が白く残っている。'] },
    '18,28': { name: '古い水門跡', text: ['崩れた古い水門の跡。石に、手でこすったような跡がある。', 'トオノ「……満潮から干潮へ、一気に下げたら。何か残っているかもしれない」'] },
    '19,28': { ref: '18,28' },
    '31,13': { name: '網干し', text: ['漁の網が干してある。潮と魚のにおい。'] }, '33,13': { ref: '31,13' },
    '36,11': { name: '木箱', text: ['干物の木箱。「上層行き」の札が貼ってある。'] },
    '36,15': { name: '荷車', text: ['荷車。沈区の布告のあと、荷を上へ運ぶ人が増えた。'] },
    '13,9': { name: '水がめ', text: ['真水の水がめ。宿の主人が毎朝くみ足している。'] },
    '25,8': { name: '露店', text: ['揚げ菓子の露店。市場が沈む日でも濡れないよう、広場に出している。', 'いまは店番がいない。'] },
    '6,26': { name: '塩の山', text: ['集めた塩の山。干潮の日に、みんなでかき集める。'] }, '30,23': { ref: '6,26' },
  };

  // 人物。sheet が無い人は、絵が届くまで view\draw.js がコードで描く【仮】（look の色を使う）
  const block = (S) => !!S.flags.ch1 && !S.flags.kuzuhaBoss; // 1章の封鎖（クズハを退けると解ける）
  const guardLook = { body: '#2f3a5a', hair: '#1d1d22', apron: '#e8e6df' }; // 測水寮の制服（濃紺と白）
  const PEOPLE = [
    { id: 'shiki', name: 'シキ', sheet: 'walk_shiki', x: 4, y: 15, dir: 'right', if: (S) => !S.flags.canalBoss }, // 運河の主の後は仲間
    { id: 'fumi', name: 'フミ', sheet: 'walk_fumi', look: { body: '#b5523b', hair: '#2e2622', apron: '#f0e6c8' }, x: 14, y: 18, dir: 'down', role: 'shop', shop: 'ukiya' },
    // 1章：北の広場の封鎖（昇降機のまわりを荷と見張りでふさぐ）と、詰所の前の封鎖隊長
    { id: 'guard1', name: '測水寮の見張り', sheet: 'walk_guard', look: guardLook, x: 20, y: 2, dir: 'down', if: block, talk: 'talk:guard' },
    { id: 'guard2', name: '測水寮の見張り', sheet: 'walk_guard', look: guardLook, x: 21, y: 2, dir: 'down', if: block, talk: 'talk:guard' },
    { id: 'bar1', name: '封鎖の荷', prop: '荷車', x: 19, y: 1, dir: 'down', if: block, talk: 'talk:barricade' },
    { id: 'bar2', name: '封鎖の荷', prop: '木箱', x: 19, y: 2, dir: 'down', if: block, talk: 'talk:barricade' },
    { id: 'bar3', name: '封鎖の荷', prop: '木箱', x: 22, y: 2, dir: 'down', if: block, talk: 'talk:barricade' },
    { id: 'bar4', name: '封鎖の荷', prop: '荷車', x: 22, y: 1, dir: 'down', if: block, talk: 'talk:barricade' },
    // 封鎖隊長クズハ：ヨミが仲間になった後に話すと、正面から挑むか聞く
    { id: 'kuzuha', name: 'クズハ', sheet: 'walk_kuzuha', look: { body: '#4a5570', hair: '#3b2e28', apron: '#b8bcc8' }, x: 34, y: 7, dir: 'down', if: block,
      battle: { if: (S) => S.flags.yomi, ev: { enemy: 'kuzuha', scene: 'talk:kuzuha', ask: 'クズハに正面から挑む？（忍びこめば不意を突ける）', mode: 'front' } } },
    // ヨミ：北の広場の揚げ菓子の露店の前で、濡れた帳簿に話しかけている（1章、仲間になるまで）
    { id: 'yomi', name: 'ヨミ', sheet: 'walk_yomi', x: 24, y: 8, dir: 'down', if: (S) => S.flags.ch1 && !S.flags.yomi },
    { id: 'shiori', name: 'しおり堂の店主', sheet: 'walk_shiori', look: { body: '#5b6b4a', hair: '#8a8580', apron: '#d8cfb0' }, x: 20, y: 18, dir: 'down' },
  ];
  // 扉：歩いて上に入る（または調べる）と中へ
  const DOORS = {
    '2,3': { to: 'house', x: 4, y: 6, dir: 'up' },
    '8,9': { to: 'inn', x: 6, y: 6, dir: 'up' },
    '32,6': { to: 'guard', x: 6, y: 6, dir: 'up', if: (S) => S.flags.kuzuhaBoss }, '33,6': { to: 'guard', x: 7, y: 6, dir: 'up', if: (S) => S.flags.kuzuhaBoss },
    '3,14': { to: 'hut', x: 4, y: 6, dir: 'up' },
  };

  const B = build();
  TG.MAPS = TG.MAPS || {};
  TG.MAPS.ashihara = {
    id: 'ashihara', name: '葦原区画', w: W, h: H, zones: ZONES,
    tiles: B.t, base: B.base, props: PROPNAME, deco: DECO, spots: SPOTS, people: PEOPLE, doors: DOORS, area: 'ashihara',
    // 1章：満潮に舟で北の運河の行き止まりまで上ると、屋根の水路へ
    exits: {
      '18,4': { to: 'roofway', x: 1, y: 3, dir: 'right', lv: 2, if: (S) => S.player.lv === 2 && S.flags.yomi && !S.flags.kuzuhaBoss },
      '19,4': { to: 'roofway', x: 1, y: 3, dir: 'right', lv: 2, if: (S) => S.player.lv === 2 && S.flags.yomi && !S.flags.kuzuhaBoss },
    },
    // 1章：干潮に運河の底から古い排水口へ → 詰所の床下
    portals: {
      '20,7': { to: 'guard', x: 2, y: 6, dir: 'right', lv: 1, need: 0, name: '古い排水口', if: (S) => S.flags.yomi && !S.flags.kuzuhaBoss,
        no: (S) => S.flags.kuzuhaBoss ? ['排水口の格子は、もう閉めておいた。'] : ['古い排水口。奥は暗くて、どこへ続くのか分からない。'],
        say: ['格子を外して、腰をかがめて排水口へ入った。', 'ヨミ「この先は……詰所の床下ですね。石の積み方が同じです」'] },
      // 2章：古い水門跡を干潮で調べると、錺区画への石段が開く
      '18,28': { to: 'kazari', x: 19, y: 1, dir: 'down', lv: 1, need: 1, name: '古い水門跡', if: (S) => S.flags.ch2 && S.tide === 0,
        no: (S) => S.flags.ch2 ? ['古い水門跡。石の隙間の奥に、下へ続く暗い石段が見える。', 'トオノ「水が満ちていて降りられない。干潮まで下げれば……」']
          : ['崩れた古い水門の跡。石に、手でこすったような跡がある。', 'トオノ「……満潮から干潮へ、一気に下げたら。何か残っているかもしれない」'],
        say: ['響針盤が低く鳴ると、水門の石がずれて、下へ続く石段が現れた。', 'シキ「……行くよ。100年前の街だ」'] },
      '19,28': { ref: '18,28' },
    },
    start: { x: 2, y: 4, dir: 'down', lv: 1 },
    // 踏むと起きること。運河の主：荷揚げ場の運河ぎわ（響針盤を持っていて、まだ倒していない時）
    triggers: [{ x0: 30, x1: 37, y0: 15, y1: 15, if: (S) => S.flags.tuner && !S.flags.canalBoss, ev: { t: 'battle', enemy: 'canal', scene: 'event:canal' } }],
    // 舟の乗り場（舟からはここでだけ降りられる。杭を描く）：船着き場の北と南、荷揚げ場の東
    landings: ['0,15', '1,15', '2,18', '3,18', '38,15', '39,15'],
    // 流れ着いた物（満潮だけ、運河の南の行き止まりに浮く。舟でしか届かない）
    floats: [{ x: 19, y: 25, name: '流れ着いた木箱', prop: '木箱', scene: 'event:float1', if: (S) => S.tide === 2 && !S.flags.float1 }],
    // 残像：満潮→平潮→干潮と一気に下げた時、古い水門跡の近く（3マス以内）で（運河の主の後）
    zanzo: { x: 18, y: 27, r: 3, scene: 'event:zanzo', if: (S) => S.flags.canalBoss && !S.flags.zanzo1 },
    // 水の下にひそむ物の影（見た目だけ）
    lurk: { x: 34, y: 16, if: (S) => S.flags.tuner && !S.flags.canalBoss },
    // 平潮に戻せば必ず行ける所（テストで確かめる）。扉や台の正面のマス
    keyPlaces: { home: [2, 4], inn: [8, 10], shop: [14, 20], shiki: [3, 15], guard: [32, 7], lift: [20, 2] },
  };
})();
