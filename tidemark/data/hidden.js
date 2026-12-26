// 隠し要素：隠しキャラ（キリキリ）・隠し武器4・隠し魔法「潮術」4・隠し道具・隠しボス（潮守の残響）。2026-12-22 Claude。
// 作者「隠しキャラやアイテム武器など追加してください　隠し魔法とかも」。design 5章「干潮：水底の階段・隠し宝箱…が出る」を形にした。
// 地図のファイル（屋外は Codex の分担）は書き換えない。ここから「調べる場所」と人を差しこむ。置き場所は planning\17_hidden_keep.md。
// 置き場所の選び方：その水位でだけ立てるマス（ほかの水位では立てない）の隣にある、行き止まりの壁や水の縁（地図ごとに機械で探した）。
// 数値は data\battle_data.js（TG.WEAPONS・TG.HIDDEN_SKILLS・TG.PET・TG.ENEMIES.zankyo）、決まりは core\battle.js。
(function () {
  const TG = window.TG = window.TG || {};
  const give = (S, id, n) => { S.items[id] = (S.items[id] || 0) + (n || 1); };
  const L = (s) => ['語り', '', s];

  // id：見つけた印の旗。at：調べるマス。tide：見つかる水位。from：立って調べるマス（テストと残す物の表のため）
  TG.HIDDEN = [
    { id: 'hd_michi1', map: 'ashihara', at: '19,15', from: '19,16', tide: 0, name: '桟橋の下', kind: 'item', get: { michishio: 1, ame: 1 },
      lines: [L('干潮で現れた桟橋の下に、蝋で封をした小さな壺が引っかかっている。'), ['シキ', '驚く', '密輸の隠し場所だな。……持ち主はもう、とっくに上だろ。'], L('【満ち潮の小瓶】と【潮見の飴】を手に入れた。')] },
    // 2章 錺：キリキリの鳥かごの鍵（ハグルマを倒す前に、工房のキリキリに渡すと仲間になる）・ハセの測鉛
    { id: 'hd_kago', map: 'kazari', at: '18,23', from: '18,22', tide: 0, name: '泥の中の鳥かご', kind: 'pet', get: { torikago: 1 },
      lines: [L('水が引いた泥の中に、真鍮の小さな鳥かごが埋まっていた。扉は開いたまま。'), L('かごの底に、鍵が糸で結んである。札に「キリキリの籠　外へ出す時に」。'), ['ヨミ', 'ふつう', 'キリキリ……工房の、あの鳥の名前です。'], L('【鳥かごの鍵】を手に入れた。')] },
    { id: 'hd_omori', map: 'kazari', at: '22,20', from: '21,20', tide: 0, name: '配管の継ぎ目', kind: 'weapon', get: { omori: 1 },
      lines: [L('干上がった配管の継ぎ目に、真鍮の重りが紐ごと挟まっている。'), ['トオノ', '驚く', '……測鉛だ。底に「ハセ」って刻んである。父さんが水深を測っていた重り。'], ['シキ', '笑う', '振り回せば立派な得物だ。親父さんの水の勘ごと、持っていきな。'], L('【ハセの測鉛】を手に入れた。トオノの攻撃+5。調律するたびに、敵へ水の力で35。')] },
    // 3章 穀倉：満潮で浮く溜め池の奥
    { id: 'hd_sengoku', map: 'kokuso', at: '31,9', from: '30,9', tide: 2, name: '浮いた木箱', kind: 'weapon', get: { sengoku: 1 },
      lines: [L('満潮で浮かび上がった木箱に、錆びた小錨が縛りつけてある。'), ['シキ', '驚く', '千石船の小錨じゃないか！　200年前に、こんな地下まで船が来てたのか。'], ['ゲンバ', 'ふつう', '芯の鉄は生きている。炉で叩き直せば、槌の頭になる。'], ['シキ', '笑う', 'よし、打ち直しだ。……これなら錨を振っても、腕がもたつかない。'], L('【千石錨】を手に入れた。シキの攻撃+9。錨打ちの後も ATB が遅れない。')] },
    { id: 'hd_hane1', map: 'kokuso', at: '28,12', from: '28,11', tide: 2, name: '水草の束', kind: 'feather', get: { hane: 1 },
      lines: [L('浮いた水草の束に、きらきら光る物が絡まっている。真鍮の、小さな羽根だ。'), L((S) => S.flags.pet ? 'キリキリが「キリッ！」と鳴いて、羽根をくわえた。羽根の継ぎ目が、ぴたりとはまる。' : 'からくり鳥の羽根だろうか。どこかの鳥に、付けてやれそうだ。'), L('【真鍮の羽根】を手に入れた。')] },
    // 4章 織：干潮の藍の溝・満潮の紅の幕の裏
    { id: 'hd_suzuri', map: 'ori', at: '31,7', from: '30,7', tide: 0, name: '藍の溝の底', kind: 'weapon', get: { suzuri: 1 },
      lines: [L('干上がった藍の溝の底に、黒い石の硯が沈んでいた。'), ['ヨミ', '驚く', '……潮見の硯。潮が満ちると墨が濃く、引くと薄くなる。祖母の帳面に、絵だけ載っていました。'], ['ヨミ', '笑う', 'この墨なら、傷を綴じる糸が太くなります。'], L('【潮見の硯】を手に入れた。ヨミの攻撃+4。綴じ直しの回復+25。')] },
    { id: 'hd_tojishio', map: 'ori', at: '12,8', from: '12,9', tide: 2, name: '紅の幕の裏', kind: 'skill', flag: 'h_tojishio',
      lines: [L('満潮で浮いた紅の幕の裏に、細い字が縫いこまれている。潮守の刻文だ。'), ['ヨミ', '真剣', '「潮の文字は、傷を綴じる。一人でなく、皆を」……初代の潮守の術です。'], L('ヨミが指で字をなぞると、糸のような光が、仲間全員の手首に巻きついた。'), L('【ヨミは潮術「綴じ潮」を覚えた】全員の体力を32回復し、湿りを払う。')] },
    // 5章 碑：干潮の書庫の深み・満潮の東の水盤
    { id: 'hd_chihiro', map: 'hi', at: '25,19', from: '24,19', tide: 0, name: '深い穴の縁', kind: 'skill', flag: 'h_chihiro',
      lines: [L('干潮で口を開けた深い穴の縁に、錨の形の刻文がある。'), ['シキ', '真剣', '「錨は落とすもの。振るものではない。千尋の底へ、重さごと」……か。'], L('シキが錨槌を穴の上で離し、つかみ直した。腕が、落ちる重さを覚えた。'), L('【シキは潮術「千尋落とし」を覚えた】1体に2.7倍。次にたまるのが大きく遅れる。')] },
    { id: 'hd_hane2', map: 'hi', at: '35,11', from: '35,10', tide: 2, name: '水盤の縁', kind: 'feather', get: { hane: 1 },
      lines: [L('満潮の水盤の縁に、真鍮の羽根が一枚、引っかかっている。'), L((S) => S.flags.pet ? 'キリキリが羽根を鳴らして飛びつき、自分の翼にはめこんだ。「ポッポー！」' : 'からくり鳥の羽根だ。持っておこう。'), L('【真鍮の羽根】を手に入れた。')] },
    { id: 'hd_shiranami', map: 'hi', at: '38,8', from: '37,8', tide: 2, name: '沈んだ書見台', kind: 'item', get: { shiranami: 2 },
      lines: [L('満潮で頭を出した書見台に、白い羽根が2本、栞のように挟まっている。'), ['ヨミ', 'ふつう', '白波の羽根。倒れた人の胸に置くと、息が戻ると言われています。'], L('【白波の羽根】を2つ手に入れた。')] },
    // 6章 炉：満潮で冷えた配管の奥
    { id: 'hd_kurogane', map: 'ro', at: '26,9', from: '25,9', tide: 2, name: '冷えた配管の奥', kind: 'weapon', get: { kurogane: 1 },
      lines: [L('満潮で冷えた配管の奥に、紅い鉄の機具が立てかけてある。'), ['ゲンバ', '驚く', '……わしの若い頃の機具だ。500年、ここで待っておったか。'], ['ゲンバ', '笑う', '受けた熱は、返すように作ってある。圧力壁の後ろから、お見舞いしてやろう。'], L('【紅鉄の機具】を手に入れた。ゲンバの攻撃+7。圧力壁で受けたら、熱で60を返す。')] },
    { id: 'hd_funsha', map: 'ro', at: '23,12', from: '23,11', tide: 2, name: '安全弁の刻文', kind: 'skill', flag: 'h_funsha',
      lines: [L('冷えた配管の安全弁に、手で刻んだ字がある。「全部開ければ、全部焼ける。己も少し」。'), ['ゲンバ', '真剣', '水門守の、奥の手だ。……思い出したわ。'], L('【ゲンバは潮術「蒸気噴射」を覚えた】敵全体に熱の1.25倍。ゲンバの体力が20減る。')] },
    // 7章 汐垣：満潮の島の濠
    { id: 'hd_ooshio', map: 'shio', at: '33,15', from: '32,15', tide: 2, name: '濠の石垣', kind: 'skill', flag: 'h_ooshio',
      lines: [L('満潮の濠に面した石垣に、古い潮位線が二本、上と下に刻まれている。間に字がある。'), ['トオノ', '真剣', '「上と下は、隣どうし。真ん中を飛び越えて、鳴らせ」'], L('トオノが響針盤を強く鳴らすと、濠の水が一瞬、引いてまた満ちた。'), L('【トオノは潮術「大潮返し」を覚えた】干潮と満潮を一気に入れ替える。')] },
    { id: 'hd_hane3', map: 'shio', at: '30,18', from: '30,17', tide: 2, name: '濠に浮いた巣', kind: 'feather', get: { hane: 1 },
      lines: [L('濠に浮いた鳥の巣に、真鍮の羽根が編みこまれている。'), L((S) => S.flags.pet ? 'キリキリが巣に降りて、羽根を引き抜いた。……3枚目。翼が、そろった。「ブフォッ！」' : 'からくり鳥の羽根だ。誰かの巣の飾りになっていたらしい。'), L('【真鍮の羽根】を手に入れた。')] },
    // 8章 礎：干潮の東の回廊の行き止まり
    { id: 'hd_michi2', map: 'ishi', at: '39,19', from: '38,19', tide: 0, name: '回廊の行き止まり', kind: 'item', get: { michishio: 2, ame: 2 },
      lines: [L('干潮の回廊の行き止まりに、古い潮守の背負い箱が置いてある。'), ['ゲンバ', 'ふつう', '700年前の、見回りの弁当箱だな。……中身は、腐らん物ばかりだ。'], L('【満ち潮の小瓶】と【潮見の飴】を2つずつ手に入れた。')] },
  ];
  const TIDE_HINT = ['水が引けば、届きそうだ。', '', '水が満ちれば、届きそうだ。'];

  // 調べる場所を地図に差しこむ（地図のファイルは変えない）
  for (const h of TG.HIDDEN) {
    const map = TG.MAPS[h.map]; if (!map) continue;
    if (map.spots[h.at]) console.warn('hidden: spot already exists', h.map, h.at);
    else map.spots[h.at] = { name: h.name, scene: 'spot:' + h.id };
  }

  const scenes = [];
  for (const h of TG.HIDDEN) {
    scenes.push(
      { id: h.id, on: 'spot:' + h.id, if: (S) => S.tide === h.tide && !S.flags[h.id],
        effect: (S) => { S.flags[h.id] = true; for (const k in h.get || {}) give(S, k, h.get[k]); if (h.flag) S.flags[h.flag] = true; }, lines: h.lines },
      { id: h.id + '_done', on: 'spot:' + h.id, if: (S) => !!S.flags[h.id], lines: [L(h.name + '。もう何も無い。')], again: [L(h.name + '。もう何も無い。')] },
      { id: h.id + '_far', on: 'spot:' + h.id, if: (S) => !S.flags[h.id] && S.tide !== h.tide,
        lines: [L(h.name + '。奥で、何かがきらりと光った気がする。'), L(TIDE_HINT[h.tide])], again: [L(h.name + '。何かが光っている。' + TIDE_HINT[h.tide])] },
    );
  }

  // ---- 隠しキャラ：キリキリ（2章の工房のからくり鳥）。鳥かごの鍵を渡すと、お供になってついてくる ----
  const kp = TG.MAPS.kiriki && (TG.MAPS.kiriki.people || []).find(p => p.id === 'kiriki');
  if (kp) { const was = kp.if; kp.if = (S) => (!was || was(S)) && !S.flags.pet; }
  scenes.push(
    { id: 'petJoin', on: 'talk:kiriki', if: (S) => !!S.flags.kiriki && S.items.torikago > 0 && !S.flags.pet,
      effect: (S) => { S.flags.pet = true; delete S.items.torikago; if (S.people) S.people = S.people.filter(p => p.id !== 'kiriki'); }, lines: [ // 作業台の上から、トオノの肩へ
        L('鳥かごの鍵を見せると、キリキリが首をかしげ、作業台から飛び下りた。'),
        ['キリキリ', '', 'キリ……キリキリ……ポッポー？'],
        ['ヨミ', 'ふつう', '「外へ出す時に」……親方は、いつかこの子を外へ出してあげたかったんですね。'],
        ['シキ', '笑う', 'いっしょに来るか？　戦いになったら、勝手につついてくれよ。'],
        ['キリキリ', '', 'ブフォッ！'],
        ['トオノ', '笑う', '……返事、だと思う。'],
        L('【キリキリが仲間になった】戦いでは命令なしで、つつく・ブフォッ（敵を遅らせる）・さえずり（回復）をくり返す。'),
        L('沈んだ区画のどこかにある【真鍮の羽根】を集めると、強くなる。'),
      ] },
  );

  // ---- 隠しボス：潮守の残響（結末の後の外輪壁。心臓のいた所に立つ）----
  const gw = TG.MAPS.gaiwa;
  if (gw) gw.people.push({ id: 'zankyo', name: '潮守の残響', sheet: 'walk_hase', ghost: true, look: { body: '#9ab8d0', hair: '#e8f0f8', apron: '#cfe3f0' }, x: 16, y: 6, dir: 'down',
    if: (S) => !!S.flags.cleared && !S.flags.zankyoBoss,
    battle: { if: () => true, ev: { enemy: 'zankyo', scene: 'event:zankyo0', ask: '潮守の残響に挑む？（とても強い）' } } });
  if (gw) gw.people.push({ id: 'zankyo2', name: '潮守の残響', sheet: 'walk_hase', ghost: true, look: { body: '#9ab8d0', hair: '#e8f0f8', apron: '#cfe3f0' }, x: 16, y: 6, dir: 'down',
    if: (S) => !!S.flags.zankyoBoss });
  scenes.push(
    { id: 'zankyo0', on: 'event:zankyo0', effect: (S) => { S.party = TG.fullParty(); }, lines: [
      L('静まった大水門の前に、青白い人影が立っていた。手に、古い測り竿。'),
      ['潮守の残響', '', '新しい線を引いた者たちか。……では、700年分の水を、もう一度だけ測らせてくれ。'],
      ['潮守の残響', '', '錠、巡り、押し上げ。お前たちが越えてきた試練を、順に出す。'],
      ['トオノ', '真剣', '……初代の、潮守。'],
      L('残響が測り竿を鳴らすと、仲間全員の傷が消えた。「万全で来い」ということらしい。'),
    ], again: [['潮守の残響', '', 'もう一度、測ろうか。']] },
    { id: 'zankyoWin', on: 'event:zankyoWin', effect: (S) => { give(S, 'shakuzao'); }, lines: [
      ['潮守の残響', '', '……見事だ。水は、お前たちの方を向いている。'],
      ['潮守の残響', '', 'この竿を持っていけ。もう、わしが測るものは何も無い。'],
      L('人影は測り竿を置き、波の音にまぎれて薄くなった。'),
      L('【初代の潮位尺】を手に入れた。仲間全員の攻撃+4。'),
    ] },
    { id: 'zankyoTalk', on: 'talk:zankyo2', lines: [['潮守の残響', '', '線は引かれた。あとは、お前たちが暮らすだけだ。']], again: [['潮守の残響', '', '……いい潮だ。']] },
  );

  TG.STORY.push(...scenes);
  if (TG.NAME_COLOR) Object.assign(TG.NAME_COLOR, { 'キリキリ': TG.NAME_COLOR['キリキリ'] || '#e8c060', '潮守の残響': '#b8d8f0' });

  // 見つけた数（ふり返り画面・仲間の画面）
  TG.hiddenCount = (S) => ({ found: TG.HIDDEN.filter(h => S.flags[h.id]).length, all: TG.HIDDEN.length });
})();
