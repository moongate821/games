// 道具と店の品ぞろえ（数値はここ1か所）。元：notes\gemini_03_ashihara_town.md の「よろず浮き屋」の品。
// key:true は物語の大切な物（売れない・捨てられない）。効き目（hp など）は戦闘の版で使う。
(function () {
  const TG = window.TG = window.TG || {};
  TG.MONEY = '銭';
  TG.ITEMS = {
    chazuke:  { name: '潮茶漬け',     price: 30, hp: 60, desc: '焼きおにぎりに熱い出汁。体力を60回復。トオノは冷ましてから食べる。' },
    himono:   { name: '塩漬け干物',   price: 20, hp: 30, desc: '塩辛い干物。体力を30回復。ゲンバの好物。' },
    koyaku:   { name: '葦の膏薬',     price: 40, cure: ['poison', 'wet'], desc: '毒と「湿り」を治す塗り薬。' },
    aburagami:{ name: '油紙の包み',   price: 60, throwFire: 40, desc: '火をつけて投げる。敵1体に火の力で40。' },
    nawa:     { name: '乾いた縄',     price: 15, desc: '舟を舫ったり、荷を縛ったり。シキがよく使う。' },
    byo:      { name: '真鍮の鋲',     price: 10, desc: '舟板を留める鋲。シキに渡すと喜ぶ。' },
    // 物語の大切な物
    kyoshin:  { name: '響針盤',       key: true, desc: '父ハセの形見の計器。鳴ると、まわりの水位を1段動かせる。' },
    hase_memo:{ name: '父のメモ',     key: true, desc: '「潮は嘘をつかない。嘘をつくのは帳簿だ」と書いてある。' },
    choiicho: { name: '潮位帳の原本', key: true, desc: '葦原区画の潮位帳の原本。写しと数字が合わない所に、ヨミが付箋を貼った。' },
    kiroku:   { name: '葦原の記録',   key: true, desc: '詰所から取り返した町の記録。住民の名前と、沈められる日付。' },
    // 2章 錺区画
    shingear: { name: '心歯車',       key: true, desc: '大水車の力を昇降機へ伝える、真鍮の大きな歯車。動力室の部品箱にあった。' },
    shokunin: { name: '職人の記録',   key: true, desc: '錺区画の親方の記録。100年前の沈区の夜、測水寮の若い計測員が何をしたかが書いてある。' },
    buhin:    { name: '強化部品',     key: true, desc: '親方が残した真鍮の補強具。仲間全員の攻撃が3上がっている。' },
    // 3章 穀倉区画
    hoshii:   { name: '乾飯',         price: 0, hp: 45, desc: '発酵蔵の棚にあった、干した飯。200年もつ保存食。体力を45回復。' },
    enkaitan: { name: '塩熱炭',       key: true, desc: '保存部屋にあった赤黒い炭。炉区画の刻印がある。葦原の人が上へ逃げる時の燃料になる。' },
    shussei: { name: 'ヨミの出生記録', key: true, desc: '織区画の文書蔵にあった、ヨミの出生記録。寮が子どもを育て、帳面を書き直させていた証拠。' },
    peji5: { name: '潮位帳の欠けた頁（碑）', key: true, desc: '碑区画の沈んだ書庫にあった、潮位帳の欠けた頁。初代潮守の「外輪壁を開いて外海へ水を逃がす計画」の一部が書いてある。' },
    utsushi: { name: '欠けた頁の写し', key: true, desc: '潮位帳の欠けた頁を写したもの。正本には戻さず、隠し持っている。' },
    suiatsu: { name: 'ゲンバの水圧の記録', key: true, desc: '炉区画の大水門を開けた時、ゲンバが思い出した500年前の水圧の数字。外輪壁の継ぎ目にかかる力を計算できる。' },
    // 7章 汐垣・上層／8章 礎区画
    peji7: { name: '潮位帳の欠けた頁（汐垣）', key: true, desc: '測水寮の地下文庫の金庫にあった、欠けた頁。「七つの区画の水位を一度に動かせ」と書いてある。' },
    hase_last: { name: '父の最後の伝言', key: true, desc: '「アザミへ」と書かれた、封のされたままの紙。父ハセの字。' },
    ishikagi: { name: '礎の鍵', key: true, desc: 'アザミが自分の手で託した、礎区画の原始の水門の鍵。' },
    peji8: { name: '潮位帳の欠けた頁（礎）', key: true, desc: '礎区画の最古の計測小屋にあった、最後の欠けた頁。初代潮守の署名がある。' },
    // 隠し要素（data\hidden.js）。隠し武器は持っているだけで効く（weapon：TG.WEAPONS の id）
    omori:    { name: 'ハセの測鉛',   key: true, weapon: 'omori', desc: '父ハセが水深を測った、真鍮の重り。トオノの攻撃+5。調律するたびに、敵に水の力で35。' },
    sengoku:  { name: '千石錨',       key: true, weapon: 'sengoku', desc: '千石船の小錨を打ち直した槌。シキの攻撃+9。錨打ちの後も ATB が遅れない。' },
    suzuri:   { name: '潮見の硯',     key: true, weapon: 'suzuri', desc: '潮の満ち引きで墨の濃さが変わる硯。ヨミの攻撃+4。綴じ直しの回復+25。' },
    kurogane: { name: '紅鉄の機具',   key: true, weapon: 'kurogane', desc: '炉区画の紅い鉄で組んだ機具。ゲンバの攻撃+7。圧力壁で受けたら熱で60を返す。' },
    michishio:{ name: '満ち潮の小瓶', price: 0, hpAll: 80, desc: '満月の夜の潮を封じた小瓶。仲間全員の体力を80回復。' },
    ame:      { name: '潮見の飴',     price: 0, gauge: 100, desc: '舐めると時間が早く流れる、塩辛い飴。仲間1人の ATB をすぐ満タンにする（使う本人には効かない）。' },
    shiranami:{ name: '白波の羽根',   price: 0, revive: 0.5, desc: '白い海鳥の羽根。倒れた仲間1人を、体力半分で起こす。' },
    torikago: { name: '鳥かごの鍵',   key: true, desc: '真鍮の小さな鍵。札に「キリキリの籠　外へ出す時に」。' },
    hane:     { name: '真鍮の羽根',   key: true, desc: 'からくり鳥の羽根。キリキリに付けると、少し強くなる。' },
    shakuzao: { name: '初代の潮位尺', key: true, desc: '初代の潮守が使った測り竿。仲間全員の攻撃+4。' },
    tanemomi: { name: '種籾',         key: true, desc: '大サイロの奥で眠っていた種籾。重い。仲間全員の速さが少し落ちている。' },
  };
  // 店：id → 品（並び順に表示）。closedAt：閉まる水位
  TG.SHOPS = {
    ukiya: { name: 'よろず浮き屋', keeper: 'fumi', items: ['chazuke', 'himono', 'koyaku', 'aburagami', 'nawa', 'byo'], closedAt: [2] },
  };
  TG.SELL_RATE = 0.5;     // 売値＝値段の半分（灰の灯火と同じ）
  TG.MAX_ITEM = 99;
  TG.START = { gold: 120, items: { chazuke: 1 } };
})();
