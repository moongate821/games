'use strict';
// 第3章「天秤の落ちる先」とエンディング（作業A16）。戦場は js/data/battles/chapter3.js（'3-1N' など、末尾がルート）
// このファイルは chapter2_*.js より前に読む（CH3_INTRO を第2章の終わりで使う）
//
// エンディングは ルート3種 × 格4段階（バッド・ノーマル・グッド・最上級）。格は 3-3 に勝ったときに
// js/data/battles/chapter3.js の endingFlags が決め、f.end_bad／end_normal／end_good／end_best と生存のフラグを立てる
//   バッド  「沈んだ段」 ：ドルンも宿敵も救えなかった
//   ノーマル：ルートの結末だけ
//   グッド  ：ルートの結末＋後日談（ドルンと宿敵を救った）
//   最上級  「七段の評議会」：さらにシエナと和解し、仲間を一人も失っていない
//   ドルンを救う：中立 f.soko_ready ／混沌 f.c1_spared ／秩序 f.l_release
//   宿敵を救う  ：3-3 で説得（中立は二人とも、混沌はオルセイン、秩序はザーラ）
// 見た結末は f.seen_<ルート>_<格>（例 f.seen_C_good）。おまけ画面（B15）の一覧に使う

// 結末の名前（endingRows が使う。台本より先に定義しておく）
const ENDING_NAME = { N: '境界の番人', C: '段なき街', L: '傾かぬ天秤' };
const TIER_NAME = { bad: 'バッドエンド', normal: 'ノーマルエンド', good: 'グッドエンド', best: 'トゥルーエンド' };
// 結末のあとに出す、次の格へのヒント（ルート別）。結末の記録の画面でも読み返せる（B16）。トゥルーには無い
const ENDING_HINTS = {
  N: { bad: 'ドルンを、そして刃を交えた二人を救う道が、どこかにありました。',
       normal: '救えなかった人がいます。水路で知った真実を底段へ届けること、そしてイリスとロウの言葉が、鍵になるかもしれません。',
       good: '仲間を一人も失わずにたどり着いたとき、もう一つの結末が待っています。' },
  C: { bad: 'ドルンを、そして刃を交えた相手を救う道が、どこかにありました。',
       normal: '救えなかった人がいます。最初の戦いで見逃した者と、大階段で止めた手が、鍵になるかもしれません。',
       good: '仲間を一人も失わずにたどり着いたとき、もう一つの結末が待っています。' },
  L: { bad: 'ドルンを、そして刃を交えた相手を救う道が、どこかにありました。',
       normal: '救えなかった人がいます。坑道で逃がした家族が、鍵になるかもしれません。',
       good: '仲間を一人も失わず、屋根の上の友と和解したとき、もう一つの結末が待っています。' },
};

const CH3_INTRO = {
  N: [
    { narr: '第3章「天秤の落ちる先」' },
    { bg: 'cliff_road', bgm: 'tension' },
    { show: 'sera', pos: 'right' }, { show: 'rou', pos: 'left' },
    { who: 'sera', text: '記録によれば、天秤核で大堰の圧を一気に逃がせる。ただし、核は天水湖の上。崖道を登るしかないわ。' },
    { who: 'sera', text: '執政官は放水を、同盟は大堰の破壊を、それぞれ今夜やるつもりよ。両方を止めたいなら、急ぐことね。' },
    { show: 'bertrand', pos: 'left' },
    { who: 'bertrand', text: '行こう。今夜、この街の天秤がどちらに落ちるか、我々が決める。' },
  ],
  C: [
    { narr: '第3章「天秤の落ちる先」' },
    { bg: 'cliff_road', bgm: 'tension' },
    { show: 'zara', pos: 'right' }, { show: 'rou', pos: 'left' },
    { who: 'zara', text: '天段の放水が始まる前に、天秤核を押さえる。……大堰を壊すかどうかは、着いてから決めるさね。' },
    { who: 'rou', text: '壊させない。テオが言ってた。大堰が割れたら、底段が一番先に流されるって。' },
    { who: 'zara', text: '……分かってるよ。あんたの弟分を信じて、まずは崖道だ。' },
  ],
  L: [
    { narr: '第3章「天秤の落ちる先」' },
    { bg: 'cliff_road', bgm: 'tension' },
    { show: 'iris', pos: 'right' }, { show: 'rou', pos: 'left' },
    { who: 'iris', text: '父は、放水の命令を取り消しました。……私とガルムの前で、署名を破りました。' },
    { who: 'iris', text: 'でも、ザーラが同盟を率いて天秤核へ向かっています。大堰を壊すつもりです。' },
    { who: 'rou', text: '止める。……今度は、誰も沈ませない。' },
  ],
};

// ---------- 3-1 → 3-2 ----------
const CH3_AFTER_CLIFF = [
  { bg: 'dam_top', bgm: 'final' },
  { narr: '崖道を登りきると、目の前に大堰が横たわっていた。湖の水が、堰の上を薄く越えている。' },
  { narr: '足元で、石が軋む音がした。ひびが、こちらへ走ってくる。' },
  { show: 'johann', pos: 'right' }, { show: 'rou', pos: 'left' },
  { who: 'johann', text: '大堰の上を渡って、奥の制御室じゃ！ 制御室から天秤核へ降りられる！' },
  { who: 'johann', text: '足場は後ろから崩れるぞ。立ち止まったら、湖か奈落の底じゃ！' },
];
SCRIPTS['3-1N_after'] = [...CH3_AFTER_CLIFF, { battle: '3-2N', win: '3-2N_after', lose: 'gameover' }];
SCRIPTS['3-1C_after'] = [...CH3_AFTER_CLIFF,
  { show: 'teo', pos: 'left' },
  { who: 'teo', text: '天秤核の皿を釣り合わせて、圧を逃がしきる。それで大堰は持つ。……ザーラさん、だから壊さないで。' },
  { show: 'zara', pos: 'left' },
  { who: 'zara', text: '……あんたが命がけで持ってきた答えだ。信じるよ、学者さん。' },
  { set: { 'f.zara_trusts': true } },
  { battle: '3-2C', win: '3-2C_after', lose: 'gameover' }];
SCRIPTS['3-1L_after'] = [...CH3_AFTER_CLIFF,
  { if: 'f.siena_back', show: 'siena', pos: 'left' },
  { if: 'f.siena_back', who: 'siena', text: '……さっき、今だけって言ったけど。最後まで付き合う。あんたが天段の犬じゃないって、もう分かったから。' },
  { if: 'f.siena_back', who: 'rou', face: 'smile', text: 'ああ。……おかえり、シエナ。' },
  { battle: '3-2L', win: '3-2L_after', lose: 'gameover' }];

// ---------- 3-2 → 3-3 ----------
const CH3_AFTER_DAM = [
  // eventArt: '' で、画面側の自動の一枚絵（ev_final）を止める。絵は下のルート別の行で出す
  { bg: 'balance_core', bgm: 'final', eventArt: '' },
  { narr: '制御室の床が開き、螺旋の階段が地の底へ続いていた。その先に、巨大な天秤の皿が二つ、ゆっくりと揺れている。' },
  { narr: '天秤核。この街が造られた理由そのもの。' },
];
// 一枚絵：オルセインが皿に立つ ev_final は中立・混沌、ザーラがつるはしを振るう ev_final_l は秩序
SCRIPTS['3-2N_after'] = [...CH3_AFTER_DAM,
  { eventArt: 'ev_final' }, { narr: '奥の高い皿の上で、白い長衣が杖を掲げた。足元から、水があふれ落ちていく。' }, { eventArt: '' },
  { show: 'sera', pos: 'right' },
  { who: 'sera', text: '……先客がいるわね。執政官と、同盟の首領。二人とも、自分の答えでこの天秤を傾けに来たのよ。' },
  { battle: '3-3N', win: '3-3N_after', lose: 'gameover' }];
SCRIPTS['3-2C_after'] = [...CH3_AFTER_DAM,
  { eventArt: 'ev_final' }, { narr: '奥の高い皿の上で、白い長衣が杖を掲げた。足元から、水があふれ落ちていく。' }, { eventArt: '' },
  { show: 'teo', pos: 'right' },
  { who: 'teo', text: '奥の壇に、執政官がいる。放水の命令を出すつもりだ。……ロウ、話が通じる相手なら、話して。' },
  { battle: '3-3C', win: '3-3C_after', lose: 'gameover' }];
SCRIPTS['3-2L_after'] = [...CH3_AFTER_DAM,
  { eventArt: 'ev_final_l' }, { narr: '奥の高い皿の上で、つるはしが岩壁に振り下ろされた。ひびから、水がにじみ出す。' }, { eventArt: '' },
  { show: 'iris', pos: 'right' },
  { who: 'iris', text: 'ザーラが、奥の壇に。……ロウ、あなたなら、彼女に届く言葉があるはずです。' },
  { battle: '3-3L', win: '3-3L_after', lose: 'gameover' }];

// ---------- 3-3 の後：生存と和解を確かめてエンディングへ ----------
SCRIPTS['3-3N_after'] = [
  { bg: 'balance_core', bgm: 'sorrow' },
  { if: 'f.core_awake', narr: '守護機構が崩れ落ちると、二つの皿はゆっくりと水平に戻った。大堰の唸りが、遠のいていく。' },
  { if: 'f.core_awake', goto: 'calm' },
  { narr: '執政官と首領が倒れ、天秤核はしばらく軋み続けた。セラとテオが皿を釣り合わせ、ようやく大堰の唸りが遠のいた。' },
  { label: 'calm' },
  { goto: 'ending' }, { label: 'ending' },
  ...endingRows('N'),
];
SCRIPTS['3-3C_after'] = [
  { bg: 'balance_core', bgm: 'sorrow' },
  { if: 'f.p_orsein', narr: '執政官は放水の命を取り消し、自ら同盟の縄についた。テオとセラの記録をもとに、天秤の皿が釣り合わされていく。' },
  { if: 'f.p_orsein', goto: 'calm' },
  { narr: '執政官は倒れた。最後に「放水を止めよ」とだけ言い残して。テオが皿を釣り合わせ、大堰の唸りは遠のいていった。' },
  { label: 'calm' },
  ...endingRows('C'),
];
SCRIPTS['3-3L_after'] = [
  { bg: 'balance_core', bgm: 'sorrow' },
  { if: 'f.p_zara', narr: 'ザーラはつるはしを置き、同盟の者たちに引き上げを命じた。テオの手で、天秤の皿が釣り合わされていく。' },
  { if: 'f.p_zara', goto: 'calm' },
  { narr: 'ザーラは倒れた。「仲間を……高い段へ」と言い残して。テオが皿を釣り合わせ、大堰の唸りは遠のいていった。' },
  { label: 'calm' },
  ...endingRows('L'),
];

// エンディングの台本。バッドへの分岐 → ルートの結末 → ドルンの消息 → グッド以上は後日談 → 最上級は評議会
function endingRows(route) {
  const end = {
    N: [
      { bg: 'border_gate', bgm: 'ending' },
      { narr: '大堰は持ちこたえた。天段は放水をやめ、同盟は水門を壊さなかった。だが、どちらも勝たなかった。' },
      { narr: '天段の者は「守備隊が反乱者をかばった」と言い、底段の者は「守備隊が天段を逃がした」と言った。' },
      { show: 'bertrand', pos: 'right' }, { show: 'rou', pos: 'left' },
      { who: 'bertrand', text: '英雄とは呼ばれんな。……それでいい。誰も沈まなかった。それが我々の答えだ。' },
      { who: 'rou', text: '俺たちは、街を出る。ここにいたら、どっちかの旗にされちまう。' },
      { eventArt: 'ev_end_n' },
      { narr: 'ロウたちは、夜明けの関所を下りていった。背中で、大天秤が穏やかに鳴っていた。' },
    ],
    C: [
      { bg: 'grand_stairs', bgm: 'ending' },
      { narr: '段位制は崩れた。大階段の門は打ち壊され、水は誰のものでもなくなった。' },
      { narr: '代償は大きかった。天段の館の多くが焼け、秩序なき日々がしばらく続いた。' },
      { show: 'zara', pos: 'right' }, { show: 'rou', pos: 'left' },
      { who: 'zara', text: '百年かかって積んだ段を、一晩で崩しちまった。……ここからが、本当の仕事さね。' },
      { who: 'rou', text: '壊したなら、造り直す。親父の槌で、今度は皆で上がれる階段をな。' },
      { eventArt: 'ev_end_c' },
      { narr: '底段の水路に、細い水が流れ続けている。子どもたちが、その水で顔を洗っていた。' },
    ],
    L: [
      { bg: 'archive', bgm: 'ending' },
      { narr: '大堰は守られた。執政官オルセインは職を退き、イリスが新しい執政官となった。' },
      { narr: '水門は少しずつ開かれ、底段への配水が始まった。だが、鍛冶通りの戸口の目は、まだ冷たい。' },
      { show: 'iris', pos: 'right' }, { show: 'rou', pos: 'left' },
      { who: 'iris', text: '内側から変えるのは、遅いですね。……それでも、壊さずに変えると決めましたから。' },
      { who: 'rou', text: '遅くていい。俺が通りに戻って、一軒ずつ頭を下げて回る。' },
      { eventArt: 'ev_end_l' },
      { narr: '天秤は傾かなかった。だが、傷と恨みは、底段の石畳にしばらく残った。' },
    ],
  }[route];
  // バッド「沈んだ段」：救えなかった者の重さで、ルートの結末そのものが崩れる
  const bad = {
    N: { who: 'bertrand', text: '……両方を止めると言って、どちらも止められなかった。守備隊長の名も、今日で返上だ。' },
    C: { who: 'zara', text: '段を崩した。天段を倒した。……なのに、何で底段の通りが、水の底にあるんだい。' },
    L: { who: 'iris', text: '秩序は守られました。……守られたのは、天段の秩序だけでしたね。' },
  }[route];
  const badSpeaker = { N: 'bertrand', C: 'zara', L: 'iris' }[route];
  const afterGood = {
    N: [{ show: 'sera', pos: 'right' }, { who: 'sera', text: '記録係の仕事は終わり。……次の街でも、あなたたちの話を書かせてもらうわよ。' }, { hide: 'sera' }],
    C: [{ show: 'teo', pos: 'right' }, { who: 'teo', text: '天秤核の記録、全部書き写したよ。次は、誰も上から水を止められない仕組みを作るんだ。' }, { hide: 'teo' }],
    L: [{ show: 'iris', pos: 'right' }, { who: 'iris', text: '最初の配水の日、ザーラが列に並んでいました。……文句を言いながら、笑っていました。' }, { hide: 'iris' }],
  }[route];
  return [
    { if: 'f.end_bad', goto: 'bad' },
    { narr: `エンディング「${ENDING_NAME[route]}」` },
    ...end,
    { eventArt: '' },
    { hide: 'bertrand' }, { hide: 'zara' }, { hide: 'iris' },
    // ドルンの消息
    { if: 'f.dorn_alive', goto: 'dorn_ok' },
    { show: 'rou', pos: 'left' },
    { narr: 'あの夜、大堰からあふれた水は、底段の低い通りを一度だけ洗った。逃げ遅れた者を、ドルンは最後まで高い段へ押し上げていたという。' },
    { narr: '鍛冶場には、親方の槌だけが残された。' },
    { goto: 'fin_normal' },
    { label: 'dorn_ok' },
    { show: 'dorn', pos: 'right' }, { show: 'rou', pos: 'left' },
    { who: 'dorn', text: '……帰ったか。炉に火を入れとけ。水が戻ったら、まずは鍬を打つぞ。畑を作るんだ。' },
    { hide: 'dorn' },
    { if: 'f.end_good', goto: 'good' }, { if: 'f.end_best', goto: 'good' }, { goto: 'fin_normal' },
    // グッド以上：後日談
    { label: 'good' },
    { narr: '半年後。' },
    ...afterGood,
    { if: 'f.end_best', goto: 'council' }, { goto: 'fin_good' },
    // 最上級「七段の評議会」
    { label: 'council' },
    { set: { 'f.council': true } },
    { narr: '「七段の評議会」' },
    { bg: 'council', bgm: 'title' },
    { eventArt: 'ev_council' },
    { narr: '一年後。大天秤の広場に、七つの段から一人ずつ、代表が集まった。' },
    { eventArt: '' },
    { show: 'orsein', pos: 'right' }, { show: 'zara', pos: 'left' },
    { who: 'orsein', text: '……水の配分を、段の高さではなく、人の数で決める。天段の者として、反対はしない。' },
    { who: 'zara', text: '言ったね、元執政官。底段の代表として、その言葉、石に刻ませてもらうさね。' },
    { hide: 'orsein' }, { hide: 'zara' },
    { show: 'siena', pos: 'right' }, { show: 'rou', pos: 'left' },
    { who: 'siena', face: 'smile', text: 'ロウ。底段の代表、あんたが座りなよ。あたしは弟たちと、傍聴席で見てるから。' },
    { who: 'rou', text: '……俺は鍛冶屋だ。座るのは親父の方が似合う。' },
    { show: 'dorn', pos: 'left' },
    { who: 'dorn', text: '馬鹿野郎。打ちかけの鉄を他人に渡す職人がいるか。……行け、ロウ。' },
    { narr: 'ロウは、七つ目の席に座った。天秤は、誰の重さにも傾かなかった。' },
    { hide: 'siena' }, { hide: 'dorn' }, { hide: 'rou' },
    { set: { [`f.seen_${route}_best`]: true } },
    { narr: `${TIER_NAME.best}「七段の評議会」` },
    { goto: 'fin' },
    // バッド「沈んだ段」
    { label: 'bad' },
    { narr: 'エンディング「沈んだ段」' },
    { bg: 'soko_forge', bgm: 'sorrow' },
    { narr: '天秤核は止まった。だが、それまでにあふれた水は、底段の通りをまるごと呑みこんでいた。' },
    { eventArt: 'ev_end_bad' },
    { narr: '鍛冶場も、酒場も、子どもたちが笛を吹いた路地も、泥の下に沈んだ。ドルンの姿は、どこにもなかった。' },
    { eventArt: '' },
    { show: badSpeaker, pos: 'right' }, { show: 'rou', pos: 'left' },
    bad,
    { who: 'rou', text: '……誰かを倒すたびに、何かを守れた気になってた。違ったんだな。' },
    { hide: badSpeaker },
    { narr: 'ロウは、泥の中から親父の槌を掘り出した。柄は折れ、頭だけが残っていた。' },
    { hide: 'rou' },
    { set: { [`f.seen_${route}_bad`]: true } },
    { narr: `${TIER_NAME.bad}「沈んだ段」` },
    { narr: ENDING_HINTS[route].bad },
    { goto: 'fin' },
    { label: 'fin_good' },
    { hide: 'rou' },
    { set: { [`f.seen_${route}_good`]: true } },
    { narr: `${TIER_NAME.good}「${ENDING_NAME[route]}」` },
    { narr: ENDING_HINTS[route].good },
    { goto: 'fin' },
    { label: 'fin_normal' },
    { hide: 'rou' },
    { set: { [`f.seen_${route}_normal`]: true } },
    { narr: `${TIER_NAME.normal}「${ENDING_NAME[route]}」` },
    { narr: ENDING_HINTS[route].normal },
    { label: 'fin' },
    { set: { 'f.game_clear': true, ['f.clear_' + route]: true } },
    { narr: '『段丘都市の天秤』　おわり' },
    { end: true },
  ];
}
