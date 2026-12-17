'use strict';
// 台本：序章「底段の火」（作業A7）。形式は docs/分担表.md 4章「台本形式」
// 口調は docs/設定_人物.md。伏線は scenario_v0.2.md 1章「伏線」
// 背景ID：soko_forge 鍛冶通り / soko_gate 下層門の坂 / dry_canal 涸れ水路 / quarry 採掘場 / lift_dock 昇降機の発着場 / market 境界段の市場

// 背景の表示名（会話画面の見出し用）
const BG_NAMES = {
  soko_forge: '底段　鍛冶通り', soko_gate: '底段　下層門の坂', dry_canal: '底段　涸れ水路',
  quarry: '底段　採掘場', lift_dock: '境界段　昇降機の発着場', market: '境界段　市場',
};

SCRIPTS['P-1_before'] = [
  { bg: 'soko_forge', bgm: 'daily' },
  { narr: '干ばつ三年目。底段の井戸が、また一つ涸れた。' },
  { narr: '天段の水門は閉じたまま。七つの段の、いちばん下の街には、乾いた風だけが下りてくる。' },
  { show: 'rou', pos: 'left' },
  { who: 'rou', text: '……炉を冷やす水も、もう桶に半分しかねえ。父さん、まだ戻らないのか。' },
  { show: 'hanna', pos: 'right' },
  { who: 'hanna', text: '親方なら、嘆願書を持って上へ行ったわ。夜明け前にね。' },
  { who: 'rou', face: 'angry', text: '嘆願で水が戻るかよ。天段の連中が、水門を開けたことがあったか？' },
  { narr: 'ロウが苛立って床の敷板を蹴ると、板がずれ、下から錆びた鉄の格子がのぞいた。' },
  { hide: 'hanna' }, { show: 'teo', pos: 'right' },
  { who: 'teo', text: '排水路の格子だね。この太さ……昔はこの通りの下を、ずいぶんな量の水が流れていたんじゃないかな。' },
  { who: 'teo', text: '底段に、こんな大きな水路が要るほどの水が。おかしいと思わないかい。上から下りてくる水なんて、今はひと筋も無いのに。' },
  { who: 'rou', text: 'テオ、講釈はあとにしてくれ。' },
  { hide: 'teo' }, { show: 'siena', pos: 'right' },
  { who: 'siena', text: 'ロウ！ 衛兵が鍛冶通りに入ってきた。嘆願書に名前を書いた家を、片っ端から調べてるって！' },
  { who: 'rou', face: 'angry', text: '父さんの名前は、いちばん上に書いてある。' },
  { choice: [
    { text: '通りから追い払う', align: { chaos: 1 }, goto: 'fight' },
    { text: 'まずは様子を見る', align: { neutral: 1 }, goto: 'watch' } ] },
  { label: 'watch' },
  { who: 'siena', text: '見てる暇はなさそう。もうこっちに気づいたみたい。' },
  { goto: 'go' },
  { label: 'fight' },
  { who: 'rou', face: 'angry', text: 'ここは俺たちの通りだ。好きにはさせねえ。' },
  { label: 'go' },
  { who: 'siena', text: '路地の奴、横を向いてる。回り込めば背中を取れるわ。' },
  { battle: 'P-1', win: 'P-1_after', lose: 'gameover' },
];

SCRIPTS['P-2_before'] = [
  { bg: 'soko_gate', bgm: 'tension' },
  { narr: '夜。下層門へ続く坂の上に、篝火が三つ揺れていた。' },
  { show: 'rou', pos: 'left' }, { show: 'siena', pos: 'right' },
  { who: 'rou', text: 'あの門の詰所に、父さんがいる。' },
  { who: 'siena', text: '待って、ロウ。上の段に弓手がいる。まっすぐ坂を登ったら、いい的でしょ。' },
  { hide: 'siena' }, { show: 'teo', pos: 'right' },
  { who: 'teo', text: '高いところから撃つ矢は遠くまで届くし、よく効く。逆に、下から上へは届きにくい。段差の両脇に小高い足場があるね。' },
  { choice: [
    { text: 'シエナに高台を頼む', set: { 'f.high': true }, align: { neutral: 1 }, goto: 'high' },
    { text: '俺が先に行く', set: { 'f.high': false }, align: { chaos: 1 }, goto: 'front' } ] },
  { label: 'front' },
  { who: 'rou', face: 'angry', text: '俺が引きつける。ハンナ、後ろを頼む！' },
  { goto: 'go' },
  { label: 'high' },
  { hide: 'teo' }, { show: 'siena', pos: 'right' },
  { who: 'siena', face: 'smile', text: '任せて。あの段まで登れば、あたしの弓も届く。' },
  { label: 'go' },
  { battle: 'P-2', win: 'P-2_after', lose: 'gameover' },
];

SCRIPTS['P-1_after'] = [
  { bg: 'soko_forge' },
  { narr: '逃げていく衛兵の一人が、坂の上を指して叫んだ。' },
  { who: '衛兵', text: '嘆願書の首謀者は、下層門の詰所だ！ 明日の朝には天段へ送られる！' },
  // 一枚絵（cg）：assets/event/<id>.jpg。出ている間は立ち絵を隠す。{ eventArt: '' } か次の bg で消える
  { eventArt: 'ev_prologue' },
  { narr: '篝火の列の先、坂の上の門へ、縄をかけられた大きな背中が引かれていく。――父さんだ。' },
  { narr: '飛び出しかけたロウの腕を、シエナとハンナが両側からつかんだ。' },
  { eventArt: '' },
  { show: 'rou', pos: 'left' },
  { who: 'rou', face: 'angry', text: 'なら、今夜だ。下層門へ行く。' },
  { show: 'hanna', pos: 'right' },
  { who: 'hanna', text: '待ちなさい。……と言っても、止まらないのよね。' },
  { who: 'hanna', text: 'なら私も行く。誰も死なせないために。いいわね、ロウ。' },
  { who: 'rou', text: '……ああ。' },
  ...SCRIPTS['P-2_before'],
];

SCRIPTS['P-2_after'] = [
  { bg: 'soko_gate' },
  { set: { 'f.rescued_father': true } },
  { narr: '詰所の格子が開いた。親方ドルンは、縄を解かれるより先に息子の頭を小突いた。' },
  { show: 'dorn', pos: 'right' }, { show: 'rou', pos: 'left' },
  { who: 'dorn', text: '馬鹿野郎。門を破ってどうする。これで底段は、まるごと反乱者だぞ。' },
  { who: 'rou', face: 'angry', text: '父さんを置いて帰れって言うのかよ。' },
  { who: 'dorn', text: '……嘆願書は、受け取られもしなかった。執政院の窓口は、最初から閉まっていた。' },
  { narr: '親方の手には、雨も降らないのにひどく湿った嘆願書が握られていた。' },
  { hide: 'dorn' }, { show: 'garm', pos: 'right' },
  { who: 'garm', text: '門を破ったのは貴様らか。鍛冶屋の小僧が、よくもやった。' },
  { who: 'rou', face: 'angry', text: 'お前が、父さんを捕まえさせたのか。' },
  { who: 'garm', text: '衛兵長ガルムだ。覚えておけ。夜が明ければ、底段に討伐隊が下りる。' },
  { hide: 'garm' },
  { narr: '序章「底段の火」　終' },
  { narr: '──第1章「渇きの段」' },
  { hide: 'rou' },
  // 第1章の冒頭へ続く（chapter1.js が SCRIPTS['1-1_before'] を後ろにつなぐ）
];
