'use strict';
// 第3章「天秤の落ちる先」の戦場（作業A16。形式は js/data/battles/index.js）
// 3戦場 × 3ルート。地形は共通で、敵と会話だけルートで変える。ID は '3-1N'（中立）・'3-1C'（混沌）・'3-1L'（秩序）

const CH3_MAPS = {
  // 3-1 天水湖への崖道：左は岩壁（岩山）、右は奈落（穴）。岩壁の際に針葉樹の茂み（森）。押し出しの読み合い。頂上の段に着けば抜けられる
  '3-1': {
    name: '第3章　天水湖への崖道', goal: '崖道を登りきれ（最上段のどこか）',
    victory: { type: 'reach', tiles: [[3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [8, 0]] },
    heights: ['555555555555', '555555555555', '444444444444', '444444444444', '333333333333', '333333333333',
      '222222222222', '222222222222', '111111111111', '111111111111', '000000000000', '000000000000'],
    terrain: ['rrrssssssxxx', 'rrrfssssxxxx', 'rrrssssxxxxx', 'rrrrsssxxxxx', 'rrrffsssxxxx', 'rrrssssxxxxx',
      'rrrrssssxxxx', 'rrrfssssxxxx', 'rrrssssxxxxx', 'rrrrssssxxxx', 'rrrffsssxxxx', 'rrrsssssxxxx'],
    deploy: [[3, 11], [4, 11], [5, 11], [6, 11], [7, 11], [4, 10], [5, 10], [6, 10]],
    props: [[3, 1, 'pine'], [3, 4, 'pine'], [4, 4, 'pine'], [3, 7, 'pine'], [3, 10, 'pine'], [4, 10, 'pine']],
  },
  // 3-2 大堰の上：左は天水湖（水）、右は断崖。足場が毎ラウンド手前の列から崩れていく。奥の制御室へ
  '3-2': {
    name: '第3章　大堰の上', goal: '制御室（最奥の段）にたどり着け。足場は後ろから崩れる',
    victory: { type: 'reach', tiles: [[3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [8, 0]] },
    heights: Array(12).fill('222444444000'),
    terrain: Array(12).fill('wwwssssssxxx'),
    deploy: [[3, 11], [4, 11], [5, 11], [6, 11], [7, 11], [8, 11], [4, 10], [7, 10]],
    crumble: { tiles: [11, 10, 9, 8, 7, 6, 5, 4, 3].flatMap((y) => [3, 4, 5, 6, 7, 8].map((x) => [x, y])), perRound: 9 },
  },
  // 3-3 天秤核の間：左右の巨大な皿（乗っている人数の差で高さが変わる）と中央の支柱。奥の壇に首魁
  '3-3': {
    name: '第3章　天秤核の間', goal: '敵を全滅させよ',
    victory: { type: 'annihilate' },
    heights: ['444444444444', '444444444444', '333333333333', ...Array(6).fill('022223322220'), '111111111111', '000000000000', '000000000000'],
    terrain: ['ssssssssssss', 'ssssssssssss', 'ssssssssssss', ...Array(6).fill('dssssssssssd'), 'ssssssssssss', 'dddddddddddd', 'dddddddddddd'],
    deploy: [[3, 11], [4, 11], [5, 11], [6, 11], [7, 11], [8, 11], [4, 10], [7, 10]],
    scale: { left: [3, 4, 5, 6, 7, 8].flatMap((y) => [1, 2, 3, 4].map((x) => [x, y])),
             right: [3, 4, 5, 6, 7, 8].flatMap((y) => [7, 8, 9, 10].map((x) => [x, y])), base: 2, max: 2,
             sealMin: 2 },  // 黒竜の封印に要る、片方の皿の最少人数（味方だけを数える）
  },
};
// 高さ0のマス（3-3 でオルセインの放水が水没させる）
const CH3_FLOOD = [[0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [0, 8], [11, 3], [11, 4], [11, 5], [11, 6], [11, 7], [11, 8],
  ...[10, 11].flatMap((y) => Array.from({ length: 12 }, (_, x) => [x, y]))].map(([x, y]) => [x, y, 0, 'w']);

// 敵の組み合わせ
const CH3_GUARDS = (lv) => [
  { type: 'heavy_guard', lv, x: 4, y: 2, dir: 1 }, { type: 'heavy_guard', lv, x: 7, y: 2, dir: 1 },
  { type: 'guard_archer', lv, x: 1, y: 1, dir: 1 }, { type: 'guard_archer', lv, x: 10, y: 1, dir: 1 },
  { type: 'temple_priest', lv, x: 5, y: 1, dir: 1 }];
const CH3_LEAGUE = (lv) => [
  { type: 'miner', lv, x: 4, y: 2, dir: 1 }, { type: 'miner', lv, x: 7, y: 2, dir: 1 },
  { type: 'league_archer', lv, x: 1, y: 1, dir: 1 }, { type: 'league_archer', lv, x: 10, y: 1, dir: 1 },
  { type: 'mercenary', lv, x: 5, y: 1, dir: 1 }];

// 3-3 共通：黒竜の予告が出たら、皿を釣り合わせれば封じられると知らせる（提案6。判定は gimmicks.js trySeal）
const CH3_SEAL_EVENTS = [
  { id: 'seal_hint', when: { flag: 'eclipse_warn' }, talk: [
    { who: 'ヨハン', text: '黒い竜じゃと……！ 待て、あの鎖は天秤の皿に繋がっとる。わしらが左右の皿に二人以上ずつ、同じ人数で乗って釣り合わせるんじゃ！' },
    { who: 'テオ', text: '敵が乗っても数には入らないみたいだ。僕らが右と左に同じ数で手番を終えれば、鎖が竜を引き止めるかもしれない。' }] },
  { id: 'seal_done', when: { flag: 'eclipse_sealed' }, talk: [
    { who: 'ロウ', text: '止まった……天秤が水平になった途端、竜が鎖に呑まれていきやがった。' },
    { who: 'ヨハン', text: 'この街の天秤は、本来こう使うもんじゃ。傾けるためでなく、釣り合わせるためにな。' }] },
];

function ch3(map, route, extra) {
  const m = CH3_MAPS[map];
  if (map === '3-3') extra = { ...extra, events: [...(extra.events || []), ...CH3_SEAL_EVENTS] };
  BATTLES[map + route] = { name: m.name, goal: m.goal, victory: m.victory, heights: m.heights, terrain: m.terrain,
    rot: 2, deploy: m.deploy, deployDir: 3, crumble: m.crumble, scale: m.scale, props: m.props, ...extra };
}

// ---------- 3-1 崖道 ----------
const CLIFF_ASSASSINS = [
  { type: 'fen', lv: 13, x: 5, y: 1, dir: 1, tag: 'fen', boss: true },
  { type: 'assassin', lv: 9, x: 4, y: 4, dir: 1 }, { type: 'assassin', lv: 9, x: 6, y: 6, dir: 1 }, { type: 'assassin', lv: 9, x: 5, y: 8, dir: 1 },
  { type: 'guard_archer', lv: 9, x: 3, y: 2, dir: 1 }, { type: 'guard_archer', lv: 9, x: 6, y: 3, dir: 1 }, { type: 'court_mage', lv: 9, x: 4, y: 1, dir: 1 }];
ch3('3-1', 'C', { bgm: 'tension', enemies: CLIFF_ASSASSINS, events: [
  { id: 'teo', when: { start: true }, join: ['teo'], joinAt: [5, 10], talk: [
    { who: 'テオ', text: '……待たせたね、ロウ。大堰を止める方法、見つけてきた。天秤核で、圧を逃がしきるんだ。' },
    { who: 'ザーラ', text: '学者さん！ ……ったく、心配かけるんじゃないよ。' },
    { who: 'フェン', text: '……通さない。' }] }] });
ch3('3-1', 'N', { bgm: 'tension', enemies: CLIFF_ASSASSINS, events: [
  { id: 'start', when: { start: true }, talk: [
    { who: 'セラ', text: '天秤核へ行くには、この崖道しかないわ。執政官の影が待っているでしょうね。' },
    { who: 'ベルトラン', text: '右は奈落だ。押されるな。押すなら、押せ。' },
    { who: 'フェン', text: '……通さない。' }] }] });
ch3('3-1', 'L', { bgm: 'tension', enemies: [
  { type: 'miner', lv: 9, x: 5, y: 1, dir: 1, ai: 'hold' }, { type: 'miner', lv: 9, x: 4, y: 4, dir: 1 }, { type: 'miner', lv: 9, x: 5, y: 8, dir: 1 },
  { type: 'league_archer', lv: 9, x: 3, y: 2, dir: 1 }, { type: 'league_archer', lv: 9, x: 6, y: 6, dir: 1 },
  { type: 'mercenary', lv: 11, x: 6, y: 3, dir: 1 }, { type: 'mercenary', lv: 11, x: 4, y: 7, dir: 1 }], events: [
  { id: 'start', when: { start: true }, talk: [
    { who: 'イリス', text: '同盟の本隊は、もう天秤核へ向かっています。ザーラを止めなければ、大堰が……。' },
    { who: '同盟の坑夫', text: '天段の犬め！ 姐さんの邪魔はさせねえ！' }] },
  // シエナの帰還：L-1 の後に探しに行った／街で屋根の上の話を聞いた
  { id: 'siena1', when: { gameFlag: 'f.siena_seen' }, join: ['siena'], joinAt: [5, 10], flag: 'siena_back', talk: [
    { who: 'シエナ', text: '……ロウ！ 崖の上は、あたしの方がよく見える。今だけ、手を貸す。今だけだからね。' },
    { who: 'ロウ', text: 'シエナ……！ ああ、頼む。' }] },
  { id: 'siena2', when: { gameFlag: 'f.info_siena_roof' }, join: ['siena'], joinAt: [5, 10], flag: 'siena_back', talk: [
    { who: 'シエナ', text: '屋根の上から、ずっと見てた。……あんた、誰も殺さなかったね。今だけ、手を貸す。' }] }] });

// ---------- 3-2 大堰 ----------
const DAM_TALK = [
  { who: 'ヨハン', text: '大堰が鳴っとる！ 足元が後ろから崩れていくぞ、止まるな、走れ！' },
  { who: 'ロウ', text: '後ろの列から崩れる。毎ラウンド一列半ずつだ。前へ出ろ！' }];
ch3('3-2', 'C', { bgm: 'final', enemies: [
  { type: 'heavy_guard', lv: 13, x: 5, y: 6, dir: 1 }, { type: 'guard', lv: 13, x: 7, y: 4, dir: 1 },
  { type: 'guard_archer', lv: 12, x: 3, y: 2, dir: 1 }, { type: 'court_mage', lv: 12, x: 8, y: 1, dir: 1 }, { type: 'guard', lv: 13, x: 6, y: 8, dir: 1 },
  // 制御室の前の門番（動かない）
  { type: 'heavy_guard', lv: 12, x: 4, y: 1, dir: 1, ai: 'hold' }, { type: 'guard', lv: 12, x: 7, y: 1, dir: 1, ai: 'hold' }],
  events: [{ id: 'start', when: { start: true }, talk: DAM_TALK }] });
ch3('3-2', 'N', { bgm: 'final', enemies: [
  { type: 'heavy_guard', lv: 14, x: 5, y: 6, dir: 1 }, { type: 'miner', lv: 14, x: 7, y: 4, dir: 1 },
  { type: 'guard_archer', lv: 13, x: 3, y: 2, dir: 1 }, { type: 'league_archer', lv: 13, x: 8, y: 1, dir: 1 }, { type: 'miner', lv: 14, x: 6, y: 8, dir: 1 },
  // 制御室の前の門番（動かない）
  { type: 'heavy_guard', lv: 13, x: 4, y: 1, dir: 1, ai: 'hold' }, { type: 'miner', lv: 13, x: 7, y: 1, dir: 1, ai: 'hold' }],
  events: [{ id: 'start', when: { start: true }, talk: [...DAM_TALK,
    { who: 'ベルトラン', text: '衛兵も同盟も、ここで鉢合わせか。……どちらも止める。それが我々の道だ。' }] }] });
ch3('3-2', 'L', { bgm: 'final', enemies: [
  { type: 'miner', lv: 15, x: 5, y: 6, dir: 1 }, { type: 'miner', lv: 15, x: 7, y: 4, dir: 1 },
  { type: 'league_archer', lv: 14, x: 3, y: 2, dir: 1 }, { type: 'mercenary', lv: 14, x: 8, y: 1, dir: 1 }, { type: 'miner', lv: 15, x: 6, y: 8, dir: 1 },
  // 制御室の前の門番（動かない）
  { type: 'miner', lv: 14, x: 4, y: 1, dir: 1, ai: 'hold' }, { type: 'miner', lv: 14, x: 7, y: 1, dir: 1, ai: 'hold' }],
  events: [{ id: 'start', when: { start: true }, talk: DAM_TALK }] });

// ---------- 3-3 天秤核 ----------
const SCALE_TALK = { who: 'テオ', text: '皿に乗っている人数で、左右の高さが変わる！ 多い方が下がるんだ。高さを取り合って！' };
ch3('3-3', 'C', { bgm: 'final', enemies: [
  { type: 'orsein', lv: 15, x: 6, y: 0, dir: 1, tag: 'orsein', boss: true }, ...CH3_GUARDS(12), { type: 'heavy_guard', lv: 12, x: 6, y: 2, dir: 1 }],
  persuade: [{ by: 'rou', target: 'orsein', if: 'f.c_mercy', flag: 'p_orsein', talk: [
    { who: 'ロウ', text: '大階段で、俺たちは略奪を止めた。底段は、天段を皆殺しにしに来たんじゃない！' },
    { who: 'ロウ', text: '放水をやめろ。大堰はテオが止める。沈める以外の道が、まだある！' },
    { who: 'オルセイン', text: '……底段の鍛冶屋に、諭されるとはな。妻を洪水で失った日から、私は数でしか街を見られなくなっていた。' },
    { who: 'オルセイン', text: '……放水を止めよう。その代わり、失敗したら、すべての恨みは私が負う。' }] }],
  events: [
    { id: 'start', when: { start: true }, talk: [
      { who: 'オルセイン', text: '来たか、同盟の旗手。大堰はもう持たない。七つの段のうち、二つを沈めて五つを救う。それが私の答えだ。' },
      { who: 'ザーラ', text: 'その二つに、あたいらの家族がいるんだよ！' }, SCALE_TALK] },
    { id: 'flood', when: { every: 3, alive: 'orsein' }, repeat: true, tiles: CH3_FLOOD, talk: [
      { who: 'オルセイン', text: '放水を始めよ。……低い所から沈む。それが水の理だ。' }] }] });
ch3('3-3', 'L', { bgm: 'final', enemies: [
  { type: 'zara', lv: 16, x: 6, y: 0, dir: 1, tag: 'zara', boss: true }, ...CH3_LEAGUE(14)],
  persuade: [{ by: 'rou', target: 'zara', if: 'f.l_release', flag: 'p_zara', talk: [
    { who: 'ロウ', text: '坑道の隠れ家で、あんたの仲間の家族を逃がしたのは俺だ。……もう、誰も沈めたくないんだ。' },
    { who: 'ロウ', text: '大堰を壊したら、底段が一番先に流される。あんたが守りたい人たちが！' },
    { who: 'ザーラ', text: '……知ってたさ。知ってて、止まれなかった。仲間の墓の前で、何もしないわけにいかなかったんだよ。' },
    { who: 'ザーラ', text: '……つるはしを置くよ。あんたの目を信じる、旗手じゃない、鍛冶屋の倅。' }] }],
  events: [
    { id: 'start', when: { start: true }, talk: [
      { who: 'ザーラ', text: '天段の犬になったか、ロウ。大堰を割って、天段の水を全部底に落としてやる。どきな！' },
      { who: 'イリス', text: '父は放水を止めました。私が止めさせました。あなたも、止まってください！' }, SCALE_TALK] }] });
ch3('3-3', 'N', { bgm: 'final', enemies: [
  { type: 'orsein', lv: 15, x: 4, y: 0, dir: 1, tag: 'orsein', boss: true },
  { type: 'zara', lv: 15, x: 7, y: 0, dir: 1, tag: 'zara', boss: true },
  { type: 'heavy_guard', lv: 12, x: 3, y: 2, dir: 1 }, { type: 'miner', lv: 12, x: 8, y: 2, dir: 1 },
  { type: 'guard_archer', lv: 13, x: 1, y: 1, dir: 1 }, { type: 'league_archer', lv: 13, x: 10, y: 1, dir: 1 },
  { type: 'temple_priest', lv: 13, x: 5, y: 1, dir: 1 }],
  persuade: [
    { by: 'iris', target: 'orsein', flag: 'p_orsein', talk: [
      { who: 'イリス', text: '父上。母上を沈めた水を、今度は底段の子どもたちに向けるのですか。' },
      { who: 'オルセイン', text: '……イリス。お前の母は、最後まで、下の段の者を上へ逃がしていた。……私は、それを忘れていたのか。' },
      { who: 'オルセイン', text: '放水の命は取り消す。……娘に、止められるとはな。' }] },
    { by: 'rou', target: 'zara', flag: 'p_zara', talk: [
      { who: 'ロウ', text: 'ザーラ！ 大堰が割れたら、真っ先に沈むのは底段だ。あんたの仲間の子どもたちだ！' },
      { who: 'ザーラ', text: '……分かってるさ。だが、天段が放水するのを黙って見てろってのかい！' },
      { who: 'ロウ', text: 'オルセインはイリスが止める。天秤はテオとセラが止める。あんたは、底段の人を高い段へ上げてくれ！' },
      { who: 'ザーラ', text: '……ちっ。あんたら、本当に両方を止める気なんだね。……乗った。' }] }],
  events: [
    { id: 'start', when: { start: true }, talk: [
      { who: 'オルセイン', text: '守備隊長。同盟の首領と私の両方に剣を向けるとは。どちらにも付かぬ者に、何が救える。' },
      { who: 'ザーラ', text: '天段も、中途半端な守備隊も、まとめて天秤から落としてやるさね！' },
      { who: 'ベルトラン', text: 'イリスが執政官を、ロウがザーラを。……説得できれば、二人とも生きて街を変えられる。' }, SCALE_TALK] },
    { id: 'flood', when: { every: 3, alive: 'orsein' }, repeat: true, tiles: CH3_FLOOD, talk: [
      { who: 'オルセイン', text: '放水を始めよ。……低い所から沈む。それが水の理だ。' }] },
    // 両方を説得できたときだけ、暴走した守護機構が目覚める（真の決戦）
    { id: 'core', when: { flags: ['p_orsein', 'p_zara'] }, flag: 'core_awake',
      spawn: [{ type: 'core', lv: 16, x: 6, y: 1, dir: 1, tag: 'core', machine: true }], talk: [
      { who: 'セラ', text: '天秤核が……勝手に動いてる！ 圧が限界なのよ。守護機構が、皿ごと全部を押し潰す気だわ！' },
      { who: 'オルセイン', text: '……あれを止めねば、大堰が割れる。執政官として命じる……いや、頼む。止めてくれ。' },
      { who: 'ザーラ', text: 'あたいも手を貸すよ。天段と底段が並んで戦うなんて、百年ぶりさね！' }] }] });

// ---------- 結末の格（3-3 に勝ったときに決める。台本 js/script/chapter3.js の endingRows が読む） ----------
// 救えたか：ドルン（底段の避難）・宿敵（3-3 で説得した首魁）・シエナ（和解）・仲間（一人も失っていない）
//   バッド  ：ドルンも宿敵も救えなかった（中立は首魁のどちらも説得できなかった）
//   最上級  ：ドルン・宿敵（中立は二人とも）・シエナ・仲間をすべて救った → 七段の評議会
//   グッド  ：ドルンと宿敵（中立は二人とも）を救った
//   ノーマル：それ以外
const ENDING_RIVALS = { N: ['p_orsein', 'p_zara'], C: ['p_orsein'], L: ['p_zara'] };
const ENDING_DORN = { N: 'soko_ready', C: 'c1_spared', L: 'l_release' };
function endingFlags(route, f) {
  const rivals = ENDING_RIVALS[route].map((k) => !!f[k]);
  const dorn = !!f[ENDING_DORN[route]];
  const siena = route !== 'L' || !!f.siena_back;
  const all = rivals.every(Boolean), any = rivals.some(Boolean);
  const tier = !dorn && !any ? 'bad' : dorn && all && siena && !f.lost_any ? 'best' : dorn && all ? 'good' : 'normal';
  return { dorn_alive: dorn, siena_ok: siena, orsein_alive: route === 'L' || !!f.p_orsein, zara_alive: route === 'C' || !!f.p_zara,
    end_bad: tier === 'bad', end_normal: tier === 'normal', end_good: tier === 'good', end_best: tier === 'best', end_tier: tier };
}
for (const r of ['N', 'C', 'L']) {
  BATTLES['3-3' + r].onWin = (result) => {
    const story = typeof Game !== 'undefined' && Game.state ? Game.state.flags : {};
    Object.assign(result.flags, endingFlags(r, { ...story, ...result.flags }));
  };
}

// 第3章の敵の底上げ（2026-12-16）。tools/campaign.html の通しの自動検証で、店の鋼装備と鍛冶・道中のぶん
// 第3章が初回で 89%（道中なしでも 73%）勝てたため、上の各戦場の敵（増援・守護機構を含む）を一律にこれだけ上げる
const CH3_LV_UP = 1;
{
  const done = new Set(); // 戦場どうしで同じ敵の行を使い回していても二度上げない
  const up = (e) => { if (e && e.lv && !e.member && (e.team || 'enemy') === 'enemy' && !done.has(e)) { e.lv += CH3_LV_UP; done.add(e); } };
  for (const id of Object.keys(BATTLES).filter((k) => k.startsWith('3-'))) {
    const def = BATTLES[id];
    (def.enemies || []).forEach(up);
    for (const ev of def.events || []) [].concat(ev.spawn || []).forEach(up);
  }
}
