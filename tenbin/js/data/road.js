'use strict';
// 道中・遭遇戦・店の数値と文章（docs/設定_道中.md）。進行と画面は js/script/road.js、js/script/market.js

const ROAD_RULES = {
  steps: 3,                 // 節の数
  skip: ['P-1', 'P-2', '3-2N', '3-3N', '3-2C', '3-3C', '3-2L', '3-3L'], // 道中を通らない戦場
  weights: { battle: 35, merchant: 15, treasure: 15, camp: 15, event: 20 },
  lvOffset: 0,              // 遭遇戦の敵Lv＝（行き先の戦場の敵の平均Lv＋出撃する仲間の平均Lv）÷2 ＋これ
  party: 4,                 // 遭遇戦に出る仲間の数（道中は先遣の少人数）
  strongLv: 0,              // 手強い群れ・宝の番人のLv上乗せ（数が1体増えるだけで十分きつい）
  mercLv: 0,                // 傭兵（人4人）のLv上乗せ（＋1 にすると自動戦闘で 1〜4割まで落ちる）
  count: { base: 4, ch2: 0, random: 1, strong: 1, max: 6 }, // 魔物の数：4＋第2章から ch2＋（ふつうは半々で1／手強ければ必ず1）。第2章からは魔物そのものが強い
  expRate: 0.5,             // 道中の戦いの経験値（0.7 だと通しの自動検証で第2・3章がほぼ初回で勝てた。2026-12-16）
  loseGold: 0.1,            // 負けたら銀貨の1割を落とす
  goldPerLv: 6,             // 遭遇戦の銀貨＝敵のLv合計 × これ（10 だと道中1回で本編1戦ぶん稼げた。2026-12-16）
  guardChance: 0.25,        // 宝に番人がいる確率
  campExp: 20,              // 野営で全員が得る経験値（30→20、同上）
  coreChance: 0.15,         // 生き物を倒したとき、精霊の核も落とす確率（第2章から）
  merchant: { count: 5, buyRate: 1.2, matRate: 0.6 }, // 行商人：品数、値段の倍率、素材の買取（値段×0.6＝店の2割増し）
};

// 節の見た目（Codex が地図の絵を作るときの手がかり）
const ROAD_NODES = {
  battle:   { mark: '⚔', name: '遭遇戦' },
  merchant: { mark: '⚖', name: '行商人' },
  treasure: { mark: '◆', name: '宝' },
  camp:     { mark: '☾', name: '野営' },
  event:    { mark: '？', name: '出来事' },
};

// 時期ごとに出る魔物（後の時期は前の時期の魔物も出る）
const ROAD_MONSTERS = {
  1: ['sand_lizard', 'cliff_bat', 'terrace_boar', 'cave_beetle'],
  1.5: ['gear_hound'],                       // 1-3 から
  2: ['ember_wisp', 'mire_golem', 'gale_weasel'],
  3: ['eclipse_shade'],
};
// 戦場ごとの好み（この魔物が出やすい）
const ROAD_MAPS = {
  cliff: {
    name: '崖の道', like: ['cliff_bat', 'terrace_boar', 'gale_weasel'],
    heights: ['4443322100', '4443322100', '4433222100', '4433222100', '4432221100', '4432221100', '4433222100', '4443322100', '4443322100', '4443322100'],
    terrain: ['rgggsssdww', 'rgggssddww', 'ggfgssddww', 'gggsssddww', 'gggssdddww', 'ggfssdddww', 'gggsssddww', 'rggsssddww', 'gggsssdddw', 'gggsssddww'],
    enemyAt: [[4, 0], [5, 1], [2, 1], [6, 2], [3, 2], [1, 0]],
  },
  canal: {
    name: '涸れ水路', like: ['sand_lizard', 'gear_hound', 'mire_golem'],
    heights: ['2221001222', '2221001222', '2321001232', '2221001222', '2221001222', '2221001222', '2221001222', '2231001322', '2221001222', '2221001222'],
    terrain: ['ggsddddsgg', 'gfsddddsfg', 'ggsddddsgg', 'ggsdmmdsgg', 'grsddddsrg', 'ggsddddsgg', 'ggsdmddsgg', 'gfsddddsfg', 'ggsddddsgg', 'ggsddddsgg'],
    enemyAt: [[4, 1], [5, 0], [1, 1], [8, 1], [4, 3], [6, 2]],
  },
  terrace: {
    name: '段々畑', like: ['terrace_boar', 'sand_lizard', 'ember_wisp'],
    heights: ['4444444444', '4444444444', '3333333333', '3333333333', '2222222222', '2222222222', '1111111111', '1111111111', '0000000000', '0000000000'],
    terrain: ['gfggggggfg', 'gggglggggg', 'ggfgggggfg', 'gggggglggg', 'fgggggggfg', 'ggglgggggg', 'gfggggggfg', 'ggggglgggg', 'dddddddddd', 'dddddddddd'],
    enemyAt: [[2, 0], [5, 0], [8, 0], [3, 1], [6, 1], [1, 2]],
  },
  mine: {
    name: '坑道の入口', like: ['cave_beetle', 'gear_hound', 'eclipse_shade'],
    heights: ['3333222333', '3332222333', '3322112233', '2221111222', '2211001122', '2211001122', '2221111222', '2222112222', '2222222222', '2222222222'],
    terrain: ['rrssmmssrr', 'rsssmmsssr', 'sssmddmsss', 'ssmddddmss', 'smddddddms', 'smddddddms', 'ssmddddmss', 'csssddsssc', 'ssssssssss', 'ssssssssss'],
    enemyAt: [[4, 0], [5, 1], [3, 1], [6, 0], [4, 4], [5, 5]],
  },
  forest: {
    name: '森の小道', like: ['cliff_bat', 'gale_weasel', 'sand_lizard'],
    heights: ['2222112222', '2221111222', '2211111122', '1111111111', '1111111111', '1111111111', '1111111111', '2211111122', '2221111222', '2222112222'],
    terrain: ['ffffggffff', 'fffggggfff', 'ffgggggfff', 'fggggggggf', 'gggrgggggg', 'ggggggrggg', 'fggggggggf', 'fffgggggff', 'fffggggfff', 'ffffggffff'],
    enemyAt: [[4, 0], [5, 0], [3, 1], [6, 1], [2, 2], [7, 2]],
  },
  bridge: {
    name: '水路の橋', like: ['mire_golem', 'gale_weasel', 'cliff_bat'],
    heights: ['2222222222', '2222222222', '2222222222', '1111111111', '0000110000', '0000110000', '1111111111', '2222222222', '2222222222', '2222222222'],
    terrain: ['gsggssggsg', 'ggfgssgfgg', 'ggggssgggg', 'ddddssdddd', 'wwwwkkwwww', 'wwwwkkwwww', 'ddddssdddd', 'ggggssgggg', 'ggfgssgfgg', 'gsggssggsg'],
    enemyAt: [[4, 1], [5, 1], [2, 0], [7, 0], [4, 3], [5, 2]],
  },
};
const ROAD_DEPLOY = [[4, 9], [5, 9], [3, 9], [6, 9], [4, 8], [5, 8]];

// 宝の中身（時期ごとの装備の段階）
const ROAD_TREASURE = {
  tierByChapter: { 1: ['T1', 'T2'], 2: ['T2', 'T3'], 3: ['T3'] },
  table: [ // [種類, 重み]
    ['mat', 40], ['gear', 30], ['use', 25], ['rare', 5],  // rare：天水の雫
  ],
  affixChance: 0.3,
  uses: ['potion', 'hi_potion', 'ether', 'panacea', 'smelling_salts', 'powder_bomb'],
};

// 店の品ぞろえ。tiers は章ごとの装備の段階（第1章の市場は鍛冶屋と同じ T1 だけ。鋼は第2章のルートの店から。2026-12-16）
const SHOPS = {
  market: { name: '境界段の市場', place: '境界段　／　市場', open: (id) => !['P-1', 'P-2', '1-1', '1-2'].includes(id), tiers: { 1: ['T1'], 2: ['T1'], 3: ['T1', 'T2'] }, uses: true,
    greet: '「いらっしゃい！ 水以外なら、だいたい揃うよ」' },
  route_N: { name: '守備隊の兵站', place: '境界段　／　守備隊の詰所', open: (id) => /^N-|^3-.N$/.test(id), tiers: { 2: ['T2'], 3: ['T2', 'T3'] }, uses: true, greet: '「隊長の許しは出ている。持っていけ」' },
  route_L: { name: '天段の武具店', place: '天段　／　白石通り', open: (id) => /^L-|^3-.L$/.test(id), tiers: { 2: ['T2'], 3: ['T2', 'T3'] }, uses: true, greet: '「執政院の通行証をお持ちで？ では、どうぞ」' },
  route_C: { name: '同盟の倉庫', place: '底段　／　坑道の倉庫', open: (id) => /^C-|^3-.C$/.test(id), tiers: { 2: ['T2'], 3: ['T2', 'T3'] }, uses: true, greet: '「奪った物だが、使い道は正しくな」' },
};

// 野営の会話（加入している仲間から一人。lines は [話す人, 文]。「＊」はその仲間）
const ROAD_CAMP = [
  { who: 'siena', lines: [['シエナ', '火の番、代わるよ。……昔、二人で屋根の上から星を数えたの、覚えてる？'], ['ロウ', '途中で寝たのはシエナだろ。'], ['シエナ', 'あんたが数えるの遅いからでしょ。']] },
  { who: 'teo', lines: [['テオ', '道ばたの石垣、継ぎ目がまっすぐ揃ってる。この段丘、やっぱり人が造ったんだ。'], ['ロウ', '眠れないのか？'], ['テオ', '分からないことがあると、眠れないたちでね。']] },
  { who: 'hanna', lines: [['ハンナ', 'はい、薬湯。苦いけど飲みな。明日も歩くんだから。'], ['ロウ', '……ハンナの薬湯、昔から味が変わらないな。'], ['ハンナ', '変わらないのが取り柄さ。']] },
  { who: 'grad', lines: [['グラド', '……。'], ['ロウ', '剣の手入れか。'], ['グラド', '道具を粗末にする奴は、仲間も粗末にする。それだけだ。']] },
  { who: 'mine', lines: [['ミーネ', 'ねえ、この先の崖、近道があるの知ってる？ 教えてあげてもいいけど、銀貨一枚ね。'], ['ロウ', '仲間から取るのか。'], ['ミーネ', '仲間だから一枚で済むんだよ。']] },
  { who: 'johann', lines: [['ヨハン', '風の音を聞いてみい。大天秤の軋みが、ここまで届いとる。'], ['ロウ', '前より大きいのか？'], ['ヨハン', '……ああ。年々な。']] },
  { who: 'iris', lines: [['イリス', '天段の庭では、夜に火を焚くことなんてなかった。……温かいのね、焚き火って。'], ['ロウ', '底段じゃ、冬はこれがないと凍える。'], ['イリス', '知らなかった。知らないことばかり。']] },
  { who: 'zara', lines: [['ザーラ', '坑夫はね、地面の下の音で天気が分かるんだ。明日は晴れるよ。'], ['ロウ', '本当か？'], ['ザーラ', '外れたら、あたしの酒をやるさ。']] },
  { who: 'bertrand', lines: [['ベルトラン', '若いの、見張りは交代でやれ。全員が眠らずにいる隊は、朝に全員が眠い。'], ['ロウ', '……覚えておきます。']] },
  { who: 'sera', lines: [['セラ', '星の位置が、学士院の古い記録とずれている。……いいえ、ずれているのは、この段丘のほう。'], ['ロウ', '段丘が動いてる？'], ['セラ', '少しずつ、ね。']] },
];

// 出来事（選択肢つき）。need：その仲間が加入していれば選べる選択肢。result の種類は js/script/road.js が解く
//   gold: n, item: id, items: {id:n}, battle: 'strong' | 'normal' | 'mercenary', treasure: true, exp: n, cost: {gold} / {item}
const ROAD_EVENTS = [
  { id: 'cart', title: '立ち往生の荷車', text: '坂の途中で、水樽を積んだ荷車が轍にはまっている。老いた荷運びが、汗だくで押している。',
    choices: [
      { label: '皆で押してやる', result: { exp: 15, gold: 60 }, after: '荷車は坂を越えた。礼にと、荷運びが銀貨を握らせてくれた。' },
      { label: 'グラドに持ち上げてもらう', need: 'grad', result: { exp: 15, items: { hi_potion: 2 } }, after: 'グラドは無言で荷車ごと持ち上げた。荷運びは目を丸くして、上傷薬を二つくれた。' },
      { label: '先を急ぐ', result: {}, after: '振り返ると、荷車はまだ動かずにいた。' }] },
  { id: 'shortcut', title: '怪しい近道', text: '崖沿いに、獣道のような細い近道が伸びている。奥で何かが光った気がする。',
    choices: [
      { label: '近道を行く', result: { gamble: [{ treasure: true }, { battle: 'strong' }] }, after: '' },
      { label: 'ミーネに先を見てもらう', need: 'mine', result: { treasure: true }, after: 'ミーネが屋根伝いならぬ岩伝いに先回りし、危険のない道を見つけてきた。' },
      { label: '本道を行く', result: {}, after: '何事もなく、本道を進んだ。' }] },
  { id: 'stairs', title: '崩れた石段', text: '古い石段が崩れて、上の段に登れない。下からは、錆びた滑車の仕掛けが見える。',
    choices: [
      { label: 'ヨハンに仕掛けを動かしてもらう', need: 'johann', result: { treasure: true, exp: 10 }, after: '「まだ生きとるわい」ヨハンが滑車を回すと、隠し棚が開いた。' },
      { label: '回り道をする', result: {}, after: '遠回りになったが、無事に先へ進んだ。' }] },
  { id: 'wager', title: '賭け試合の傭兵', text: '道ばたで、傭兵崩れが二人、焚き火を囲んでいる。「腕試しをしていかねえか。勝ったら銀貨をやるぜ」',
    choices: [
      { label: '受けて立つ', result: { battle: 'mercenary', gold: 200 }, after: '' },
      { label: '断る', result: {}, after: '「腰抜けが」という声を背に、先へ進んだ。' }] },
  { id: 'spring', title: '淀んだ泉', text: '岩の割れ目から湧く泉が、黒く淀んでいる。近くの草が枯れている。精霊の力が乱れているようだ。',
    from: 2,
    choices: [
      { label: 'ハンナに祈ってもらう', need: 'hanna', result: { items: { ether: 2 }, exp: 10 }, after: 'ハンナが祈ると、淀みがわずかに晴れた。泉の底で、澄んだ水の小瓶が光っていた。' },
      { label: '淀みを掻き出す', result: { battle: 'normal' }, after: '' },
      { label: '近寄らない', result: {}, after: '泉の淀みは、来た時よりも広がって見えた。' }] },
  { id: 'child', title: '水を探す子ども', text: '底段の子どもが、空の水筒を抱えて座り込んでいる。「泉が涸れてて……」',
    choices: [
      { label: '傷薬を一つ分けてやる', cost: { item: 'potion' }, result: { exp: 10, items: { smelling_salts: 1 } }, after: '子どもは何度も頭を下げて走っていった。……少しして、母親らしい女が気付け薬を届けに来た。' },
      { label: '街へ帰る道を教える', result: {}, after: '子どもはうなずいて、来た道を戻っていった。' }] },
  { id: 'spilled_cargo', title: '荒らされた荷', text: '道に荷箱が散らばっている。行商人の荷が、魔物に荒らされたらしい。',
    choices: [
      { label: '拾い集めて先で届ける', result: { gold: 120, exp: 10 }, after: '次の宿場で持ち主が見つかった。礼金を受け取った。' },
      { label: '使えそうな物をもらう', result: { treasure: true }, after: '……誰も見ていない。' }] },
];

// 遭遇戦の傭兵（賭け試合）
const ROAD_MERCENARIES = [{ type: 'mercenary' }, { type: 'league_archer' }, { type: 'mercenary' }, { type: 'assassin' }];
