// 戦闘の数値（ここ1か所）。元：design\01_world_story_plot.md 3章（人物の戦い方・連携技）・5章（戦闘の水位）、planning\02_scene_ashihara.md（運河の主）。
// 数値は単体テストの「自動戦闘」で確かめて決めた（tests.html）。直したらテストを回す。
(function () {
  const TG = window.TG = window.TG || {};

  // ATB：1秒にたまる量＝ spd × ATB_RATE × 水位の速さ。100 で満タン
  TG.ATB_RATE = 3.2;
  // 水位ごとの速さ：満潮は軽い者が速く、干潮は重い者が速い
  TG.TIDE_SPEED = { light: [0.85, 1, 1.25], heavy: [1.25, 1, 0.85], boss: [1, 1, 1] };
  // 水位ごとの属性の倍率（干潮は炎と熱＋30％・水−20％、満潮は水と雷＋30％・炎−20％）
  TG.TIDE_ELEM = {
    fire: [1.3, 1, 0.8], heat: [1.3, 1, 0.8], water: [0.8, 1, 1.3], thunder: [1, 1, 1.3], phys: [1, 1, 1],
  };
  TG.WET_THUNDER = 1.5; // 湿りの者は雷を1.5倍受ける

  // 仲間。light/heavy は水位の速さの型
  TG.FIGHTERS = {
    toono: { name: 'トオノ', sheet: 'walk_toono', face: 'face_toono', hp: 120, atk: 18, def: 8, spd: 10, type: 'light',
      cmds: ['attack', 'tune', 'item'] },
    shiki: { name: 'シキ', sheet: 'walk_shiki', face: 'face_shiki', hp: 160, atk: 26, def: 12, spd: 8, type: 'heavy',
      cmds: ['attack', 'anchor', 'item'] },
    yomi: { name: 'ヨミ', sheet: 'walk_yomi', face: 'face_yomi', hp: 110, atk: 15, def: 7, spd: 11, type: 'light',
      cmds: ['attack', 'mend', 'item'] },
    // 3章で加わる。盾役・火と雷（design 3章：蒸気を吹く重機具。味方をかばう「圧力壁」）
    genba: { name: 'ゲンバ', sheet: 'walk_genba', face: 'face_genba', hp: 210, atk: 24, def: 16, spd: 7, type: 'heavy',
      cmds: ['attack', 'wall', 'item'] },
  };
  // 技（仲間）
  TG.SKILLS = {
    attack: { name: 'たたかう', power: 100, el: 'phys', target: 'enemy' },
    anchor: { name: '錨打ち', power: 180, el: 'phys', target: 'enemy', after: -40, desc: '錨の槌を振りかぶる。1.8倍の一撃。次にたまるのが遅れる。' },
    tune: { name: '調律', desc: '響針盤を鳴らして、戦場の水位を1段動かす。' },
    mend: { name: '綴じ直し', heal: 45, desc: 'インクの糸で傷を綴じる。仲間1人の体力を45回復し、湿りを払う。' },
    wall: { name: '圧力壁', single: 0.6, wide: 0.9, desc: '蒸気の壁を立てる。次の敵の行動を、ゲンバが1人でまとめて受ける（1人への技は0.6倍、全体の技は0.9倍）。毒ガスは防げない。' },
    item: { name: '道具' },
  };
  // 連携技。participants が全員満タンの時だけ選べる
  TG.COMBOS = {
    rakucho: { name: '落潮の杭打ち', participants: ['toono', 'shiki'], power: 260, el: 'phys', target: 'all', tide: -1, delay: 40,
      desc: '水位を1段下げ、落ちる水ごと錨槌を打ちこむ。敵全体に大ダメージ＋行動を遅らせる。' },
    // 1章（ヨミ加入）。design\01_world_story_plot.md 3章の連携技から
    mio: { name: '共振・澪標', participants: ['toono', 'yomi'], support: true, gaugeAll: 50, cure: true,
      desc: '水面に航路標の光が並ぶ。味方全員のATBを半分までためて、湿りを払う。' },
    ikari: { name: '錨綱の満ち潮', participants: ['shiki', 'yomi'], power: 200, el: 'water', target: 'all', tide: +1, healAll: 20,
      desc: 'ヨミが大波を呼び、シキが錨を投げて波に乗る。水位を1段上げ、敵全体に水の大ダメージ＋味方全体を20回復。' },
    sandan: { name: '三段潮汐', participants: ['toono', 'shiki', 'yomi'], power: 140, hits: 3, el: 'water', target: 'all', setTide: 1,
      desc: '干潮→満潮→平潮を一瞬で切り替え、3つの大波が別々の向きから襲う。敵全体に3回の大ダメージ。最後は平潮に戻る。' },
    // 2章（錺区画）で覚える2つ目の連携。learn：覚えたしるしの旗（物語の場面の効き目で立つ）
    uzumaki: { name: '渦巻き大槌', participants: ['toono', 'shiki'], power: 95, hits: 3, el: 'water', target: 'all', learn: 'c_uzumaki',
      desc: 'トオノが響針盤で大渦を巻き、シキが渦ごと槌で叩き上げて落とす。敵全体を水の力で3回打つ（満潮で強まる）。' },
    mizukagami: { name: '水鏡写し', participants: ['toono', 'yomi'], support: true, reflect: true, learn: 'c_mizukagami',
      desc: '戦場の水面が鏡になり、敵の姿が逆さに映る。敵の次の行動を1回まるごと跳ね返す（水位も動かさせない）。' },
    senbon: { name: '舟歌・千本釘', participants: ['shiki', 'yomi'], power: 26, hits: 10, el: 'phys', target: 'one', learn: 'c_senbon',
      desc: 'ヨミが舟歌を歌い、シキが波の上を滑りながら釘を打ち続ける。1体に10回連続の打撃（守りが崩れた時に強い）。' },
    // 3章（ゲンバ加入）。ゲンバと組む3つは加わった時から使える（1つ目の連携）。墨の雷雲は晩酌の後
    futten: { name: '沸点調律', participants: ['toono', 'genba'], power: 150, el: 'heat', target: 'all', preTide: 0, pierce: true,
      desc: '水位を干潮まで一気に下げ、底の塩熱を放つ。敵全体に守りを無視する熱の大ダメージ（干潮のガスに火がつく）。' },
    hatei: { name: '破堤の連撃', participants: ['shiki', 'genba'], power: 280, el: 'phys', target: 'one', armorBreak: true,
      desc: 'ゲンバの蒸気で鎧を緩め、シキの錨槌で吹き飛ばす。1体に特大＋守りを半分にする（戦いの終わりまで）。' },
    hai: { name: '灰とインクの誓い', participants: ['yomi', 'genba'], support: true, barrier: true, strip: true,
      desc: '灰と墨が文字になって味方を包む。味方全員に「一度だけ倒れずに踏みとどまる」守り。敵の強まり（ぜんまいなど）をはがす。' },
    raiun: { name: '墨の雷雲', participants: ['yomi', 'genba'], power: 120, el: 'thunder', target: 'all', wetFoe: true, learn: 'c_raiun',
      desc: 'ヨミが空に墨をまき、ゲンバの蒸気で黒い雷雲に。敵全体を湿らせてから雷を落とす（湿った敵は雷を1.5倍受ける）。' },
    // 4章（織区画）。トオノ×ゲンバの2つ目は染め屋の大釜を直した後、シキ×ゲンバの2つ目は袖を藍に染め直した後（紅の手ぬぐい）
    kanketsu: { name: '間欠泉ポンプ', participants: ['toono', 'genba'], power: 62, hits: 5, el: 'heat', target: 'one', learn: 'c_kanketsu',
      desc: 'ゲンバが機具を地面に突き立て、トオノが水圧を合わせる。熱湯の柱が5本噴き上がる。1体に熱の5連打（干潮で強まる）。' },
    koma: { name: '蒸気独楽', participants: ['shiki', 'genba'], power: 85, hits: 3, el: 'phys', target: 'all', learn: 'c_koma',
      desc: 'ゲンバの蒸気でシキが槌ごと独楽のように回る。敵全体を3回なぎ払う（全体の技なので、鏡の影もまとめて割れる）。' },
    // 3人連携（design 3章の表どおり）。5章（碑区画）で2つ：大水門落とし＝閲覧室の怪談（トオノ・シキ・ゲンバの絆）の後、進水祭り＝証言台でシキが打ち明けた後
    oomon: { name: '大水門落とし', participants: ['toono', 'shiki', 'genba'], power: 330, el: 'phys', target: 'one', delay: 60, topple: true, learn: 'c_oomon',
      desc: '空から巨大な水門の幻が落ち、シキとゲンバが蒸気と槌で押しこむ。1体に超特大＋気絶（次の行動が遅れる）。積み上がった石板も押しつぶして崩す。' },
    shinsui: { name: '進水祭り', participants: ['shiki', 'yomi', 'genba'], power: 120, el: 'water', target: 'all', atkUp: 1.2, learn: 'c_shinsui',
      desc: '3人で一隻の舟を組み上げ、祭り囃子とともに進水させて敵へ突っこむ。敵全体に大ダメージ＋味方全員の攻撃が1.2倍（戦いの終わりまで・1回だけ）。' },
    // 6章（炉区画）。釜場の焼き芋（トオノ・ヨミ・ゲンバの絆）の後
    zanko: { name: '残像行進', participants: ['toono', 'yomi', 'genba'], power: 125, hits: 2, el: 'water', target: 'all', strip: true, learn: 'c_zanko',
      desc: '戦場の水が引き、その区画で暮らした人々の残像が一斉に敵へ歩み出る。敵全体に2回の大ダメージ＋敵の強まり（熱・ぜんまい）を消す。' },
    // 4人連携（design 3章）。8章の持ち寄り鍋の後。戦闘ごとに1回
    shiosen: { name: '新しい潮位線', participants: ['toono', 'shiki', 'yomi', 'genba'], power: 230, el: 'water', target: 'all', pierce: true, strip: true, once: true, learn: 'c_shiosen',
      desc: '7つの区画の水位計が一斉に鳴り、4人が戦場に1本の光る潮位線を引く。線より上の敵の力を消し（強まりを消す・守りを無視）、敵全体に最大のダメージ。戦闘ごとに1回。' },
  };

  // 敵。submerged：その水位で水に潜っている（物理はほとんど届かない）
  TG.ENEMIES = {
    canal: {
      startTide: 1, // 序章の練習：いつも平潮から始める（町の水位に関係なく）
      name: '運河の主', hp: 1000, atk: 20, def: 10, spd: 7.5, type: 'boss',
      submerged: [false, true, true], dmgInWater: 0.2, // 平潮・満潮は潜っている
      strandedTaken: 1.5, strandedDef: 0,               // 干潮で打ち上がると、守りがはがれ1.5倍受ける
      // 行動の順（潜っている時／打ち上がった時）。予告はこの順から出る
      pattern: { water: ['spout', 'lash', 'thrash'], stranded: ['flop', 'breath', 'thrash'] },
      reward: { gold: 80, items: { koyaku: 1 } },
      bgm: 'bgm_boss', stage: 'canal', winFlag: 'canalBoss', winScene: 'event:canalWin',
      text: { guard: '主は水の中：たたかうは ほとんど届かない（0.2倍）', broken: '主は打ち上がっている：守りがはがれ、受けるダメージ1.5倍',
        tide: ['干潮：熱は1.3倍。大あばれで水が戻る前に叩こう', '干潮にすると：足場が出て主が打ち上がる。ただし熱が強まる', '干潮にすると：足場が出て主が打ち上がる。ただし熱が強まる'],
        noteGuard: '（水の中で届かない）', noteBroken: '（打ち上がって効く！）', brokenMsg: '主が打ち上がった！ 足場が出た', guardMsg: '主が水に潜った', win: '運河の主を しずめた！',
        attack: '槌や拳で打つ。主が水の中だとほとんど届かない。', tune: ['干潮で主が打ち上がる。', '満潮で水の技が強まり、トオノが速くなる。'] },
    },
    // 1章のボス。重装の盾は乾いた石畳では崩れない。満潮で鎧が水を吸って転ぶ（design 4章「満潮で屋根づたい」「重装歩兵」）
    kuzuha: {
      name: '封鎖隊長クズハ', hp: 1500, atk: 38, def: 16, spd: 8, type: 'heavy', // 自動戦闘で決めた：正面 8回中7勝・残り少し／忍びこみ 8勝・余裕あり／たたかうだけ 0勝
      submerged: [true, true, false], dmgInWater: 0.35, // 干潮・平潮は盾を構えている（たたかう・火は0.35倍。水の技は盾を回りこむ）
      strandedTaken: 1.5, strandedDef: 0,               // 満潮で転ぶと、守りがはがれ1.5倍受ける
      pattern: { water: ['bash', 'shock', 'drain'], stranded: ['flail', 'shock', 'rise'] },
      reward: { gold: 150, items: { koyaku: 2 } },
      frontTide: 0, // 正面から挑むと、詰所の前は排水されて乾いている（干潮から始まる）。忍びこむとその時の水位のまま
      bgm: 'bgm_boss', stage: 'guard', winFlag: 'kuzuhaBoss', winScene: 'event:kuzuhaWin', afterScene: 'event:yatai',
      text: { guard: '盾を構えている：たたかうは盾に止められる（0.35倍）。水の技は回りこむ', broken: '鎧が水を吸って転んだ：守りがはがれ、受けるダメージ1.5倍',
        tide: ['満潮にすると：重い鎧が水に取られて転ぶ。干潮のクズハは速い', '満潮にすると：重い鎧が水に取られて転ぶ', '満潮：仲間は湿る。雷杖は湿りに1.5倍。湿りは綴じ直しで払う'],
        noteGuard: '（盾に止められた）', noteBroken: '（転んで効く！）', brokenMsg: 'クズハが水に足をとられて転んだ！', guardMsg: 'クズハが立ち上がり、盾を構え直した', win: 'クズハを 退けた！',
        attack: '槌や拳で打つ。盾を構えている間は、ほとんど止められる。', tune: ['干潮は重いクズハが速くなる。', '満潮で重い鎧が水を吸い、クズハが転ぶ。'] },
    },
  };
  // 2章 錺区画のふつうの敵。大水車の下の流れのすきまをふさいでいる（満潮で流せば戦わずに済む）
  TG.ENEMIES.rats = {
    name: 'からくり鼠の群れ', hp: 640, atk: 18, def: 8, spd: 11, type: 'heavy', // たたかうだけでも勝てるが、3人で体力の半分近く減る // 重い型：干潮で速い・満潮で鈍る
    submerged: [false, false, false], dmgInWater: 1, strandedTaken: 1, strandedDef: 8, // いつも守りなし（たたかうがそのまま効く）
    pattern: { water: ['gnaw', 'swarm', 'gnaw', 'screw'], stranded: ['gnaw', 'swarm', 'gnaw', 'screw'] },
    reward: { gold: 60, items: { himono: 2 } }, stage: 'kazari', winFlag: 'kz_rats', winScene: 'event:ratsWin',
    text: { guard: '', broken: 'からくり鼠：小さいので守りは薄い。たたかうがよく効く',
      tide: ['干潮：鼠がちょこまか速い。満潮にすると流れに足を取られて鈍る', '満潮にすると：鼠の足が鈍る。水の技も強まる', '満潮：鼠が鈍っている。仲間は湿るので雷のねじに注意'],
      noteGuard: '', noteBroken: '', brokenMsg: '', guardMsg: '', win: 'からくり鼠を 追い払った！',
      attack: '槌や拳で打つ。小さな鼠にはよく効く。', tune: ['干潮は鼠が速くなる。', '満潮で鼠の足が鈍る。'] },
  };
  // 2章のボス。錆びた機巧番ハグルマ：歯車が回っている間は木槌と歯車の盾で弾く。満潮で胸の歯車に水が入って止まる。
  // ぜんまいを巻くたびに攻撃が強まる（止まるとほどける）＝早めに満潮へ。排水弁で水位を下げてくる（design 4章「ボス戦中に満潮にして動きを止める」）
  TG.ENEMIES.haguruma = {
    name: '機巧番ハグルマ', hp: 2100, atk: 40, def: 18, spd: 8.5, type: 'boss', // 自動戦闘（12回）で決めた：連携3つ覚えて10勝・残り少し／2章の連携なし7勝／強化部品11勝・早い／たたかうだけ0勝
    surgeAtHigh: 13, // 満潮では暴れる大水車の流れが、敵が動くたびに仲間全員に13（止められるが、ただではない）
    submerged: [true, true, false], dmgInWater: 0.3, strandedTaken: 1.6, strandedDef: 0,
    pattern: { water: ['mallet', 'wind', 'vent', 'gearstorm'], stranded: ['steam', 'creak', 'steam', 'restart'] },
    windMax: 2.0, // ぜんまいの上限（攻撃×2.0）
    reward: { gold: 200, items: { koyaku: 2, chazuke: 2 } }, startTide: 1,
    bgm: 'bgm_boss', stage: 'kazari', winFlag: 'hagurumaBoss', winScene: 'event:hagurumaWin',
    text: { guard: '歯車が回っている：たたかうは歯車に弾かれる（0.3倍）。水の技は回りこむ', broken: '胸の歯車に水が入って止まった：守りがはがれ、受けるダメージ1.6倍',
      tide: ['干潮：ハグルマは止まらない。満潮まで上げよう', '満潮にすると：歯車が止まる。ただし大水車の流れが毎回打つ', '満潮：大水車の流れが仲間を打つ。止まっている間に叩こう'],
      noteGuard: '（歯車に弾かれた）', noteBroken: '（止まって効く！）', brokenMsg: 'ハグルマの歯車に水が入って止まった！ ぜんまいがほどけた', guardMsg: 'ハグルマが水をかき出して動き出した',
      win: 'ハグルマを しずめた！',
      attack: '槌や拳で打つ。歯車が回っている間は、ほとんど弾かれる。', tune: ['干潮は熱の技が強まる。', '満潮でハグルマの歯車に水が入り、止まる。'] },
  };
  // 3章のボス。胞子に寄生された巨大サイロ守：胞子の殻が、たたかうと火をほとんど止める（干潮・平潮）。
  // 干潮：底に溜まった腐れのガスが、敵が動くたびに仲間を打ち、胞子が育って体力が戻る。ただし熱と火でガスに火がつく（殻ごと焼ける・ガスが消える）。
  // 満潮：仲間は上の層（浮いたサイロの蓋）に上がり、胞子の傘が目の前に来る＝守りがはがれる。根で水を飲んで水位を下げてくる（design 4章「ガスは低く溜まる → 満潮で上の層を戦場に」）
  TG.ENEMIES.muro = {
    name: '胞子守オオムロ', hp: 3000, atk: 50, def: 20, spd: 8, type: 'boss', // 自動戦闘（12回）で決めた：考えて戦えば12勝・4人の残り約300／種籾を運ぶと11勝・遅い／たたかうだけ0勝
    submerged: [true, true, false], dmgInWater: 0.35, strandedTaken: 1.5, strandedDef: 0,
    gasAtLow: 14, regenAtLow: 70, igniteMul: 1.5, igniteBack: 8, // 干潮：ガス14・胞子で70戻る。熱と火は殻を無視して1.5倍、火がつくと仲間にも8
    pattern: { water: ['slam', 'sporecloud', 'rootpull', 'slam'], stranded: ['lash2', 'sporeburst', 'drink'] },
    reward: { gold: 260, items: { koyaku: 2, hoshii: 2 } }, startTide: 1,
    bgm: 'bgm_boss', stage: 'kokuso', winFlag: 'muroBoss', winScene: 'event:muroWin',
    text: { guard: '胞子の殻：たたかうも火も殻に止められる（0.35倍）。干潮なら熱と火で殻ごと焼ける', broken: '胞子の傘が目の前：守りがはがれ、受けるダメージ1.5倍',
      tide: ['干潮：ガスが仲間を打ち、胞子で体力が戻る。熱か火でガスに火をつけよう', '満潮にすると：上の層から胞子の傘を叩ける。干潮にすると：ガスに火がつけられる', '満潮：傘を叩こう。根で水を飲み、水位を下げてくる'],
      noteGuard: '（殻に止められた）', noteBroken: '（傘に効く！）', brokenMsg: '浮いたサイロの蓋に上がった！ 胞子の傘が目の前だ', guardMsg: '水が引き、胞子の殻の高さに戻った',
      win: 'オオムロを しずめた！',
      attack: '槌や拳で打つ。胞子の殻の上からだと、ほとんど止められる。', tune: ['干潮はガスが出るが、熱と火で火がつく。', '満潮で上の層に上がり、胞子の傘を叩ける。'] },
  };
  // 4章のふつうの敵。染料を吸った布が、人の形にふくらんで漂う。水が引くと布がしぼんで床に落ちる（干潮で打ち上がる）
  TG.ENEMIES.nunokage = {
    name: '染め布の影', hp: 600, atk: 28, def: 10, spd: 8, type: 'boss', // 自動戦闘（8回）：干潮に下げれば約18秒・ほぼ無傷、たたかうだけだと長引いて負ける
    submerged: [false, true, true], dmgInWater: 0.35, strandedTaken: 1.5, strandedDef: 0,
    pattern: { water: ['wrap', 'dyesplash'], stranded: ['flutter', 'wrap'] },
    reward: { gold: 70, items: { koyaku: 1 } }, startTide: 1,
    bgm: 'bgm_battle', stage: 'ori', winFlag: 'or_kage', winScene: 'event:kageWin',
    text: { guard: '水を吸ってふくらんだ布：たたかうはほとんど吸われる', broken: '布がしぼんで床に落ちた：受けるダメージ1.5倍',
      tide: ['干潮：布がしぼんで落ちている。今のうちに叩こう', '干潮にすると：布がしぼんで床に落ちる', '満潮：布が大きくふくらむ'],
      noteGuard: '（布に吸われた）', noteBroken: '（しぼんだ布に効く！）', brokenMsg: '水が引いて、布がしぼんで床に落ちた！', guardMsg: '布が水を吸って、またふくらんだ',
      win: '染め布の影を ほどいた！',
      attack: '槌や拳で打つ。水を吸った布の上からだと、ほとんど吸われる。', tune: ['干潮で布がしぼんで落ちる。', '満潮では布がふくらむ。'] },
  };
  // 4章のボス。測水寮の影アヤメ（幻術使い）。布の幕の向こうに隠れ、水位で「本体が映る場所」が変わる（design 4章）。
  // 平潮：幕が水面でそろい、本体が映る＝打てる（1.4倍）。ただし幕を上げ下げして、すぐに平潮から外してくる。
  // 満潮：紅の幕が浮いて本体を隠す＝次の行動の予告が見えない。干潮：藍の幕が伏して水面が鏡になり、鏡の影を2つ作る＝1体への攻撃は影が受ける（全体の技で割れる）
  TG.ENEMIES.ayame = {
    name: '測水寮の影アヤメ', hp: 2300, atk: 39, def: 18, spd: 9, type: 'boss', // 自動戦闘（8回）で決めた：考えて戦えば7勝・4人の残り約250・約84秒／たたかうだけ0勝
    submerged: [true, false, true], dmgInWater: 0.3, strandedTaken: 1.4, strandedDef: 0,
    decoyAtLow: 2, hideAtHigh: true,
    pattern: { water: ['needle', 'threadrain', 'needle', 'dyefog'], stranded: ['stab', 'needle', 'veilup', 'threadrain', 'needle', 'veildown'] }, // 映ってから2回は幕を動かさない（その間が攻めどき）
    reward: { gold: 300, items: { koyaku: 2, chazuke: 2 } }, startTide: 1,
    bgm: 'bgm_boss', stage: 'ori', winFlag: 'ayameBoss', winScene: 'event:ayameWin',
    text: { guard: '布の幕の向こうの影：たたかうも火も幕に吸われる（0.3倍）', broken: '幕がそろい、本体が映った：守りがはがれ、受けるダメージ1.4倍',
      tide: ['干潮：水面が鏡になり、鏡の影が1体への攻撃を受ける。全体の技で割ろう', '平潮：本体が映っている！ 今のうちに叩こう（すぐに幕を動かしてくる）', '満潮：紅の幕が本体を隠す。次の行動が見えない'],
      noteGuard: '（幕に吸われた）', noteBroken: '（本体に効く！）', brokenMsg: '幕が水面でそろった！ アヤメの本体が映った', guardMsg: '幕が動き、アヤメの姿が布の向こうに消えた',
      win: 'アヤメを 退けた！',
      attack: '槌や拳で打つ。布の幕の向こうの影には、ほとんど届かない。', tune: ['干潮は鏡の影が出る。', '平潮で本体が映る。満潮は予告が隠れる。'] },
  };
  // 5章のふつうの敵。迷い石板（書庫の石段の下をふさぐ）。乾いた石は固く、水を吸うと刻んだ溝から割れやすくなる
  TG.ENEMIES.sekiban = {
    name: '迷い石板', hp: 700, atk: 30, def: 12, spd: 8, type: 'boss',
    submerged: [true, false, false], dmgInWater: 0.35, strandedTaken: 1.5, strandedDef: 0, // submerged＝守っている（ここでは乾いて固い干潮）
    pattern: { water: ['slabfall', 'chip'], stranded: ['slabfall', 'chip', 'slabfall'] },
    reward: { gold: 80, items: { koyaku: 1 } }, startTide: 0,
    bgm: 'bgm_battle', stage: 'hi', winFlag: 'hi_sekiban', winScene: 'event:sekibanWin',
    text: { guard: '乾いた石板：たたかうはほとんど弾かれる（0.35倍）', broken: '水を吸って、刻んだ溝から割れやすい：受けるダメージ1.5倍',
      tide: ['干潮：乾いた石は固い。水位を上げて濡らそう', '平潮：石板が水を吸って割れやすい！', '満潮：石板が水を吸って割れやすい！'],
      noteGuard: '（乾いた石に弾かれた）', noteBroken: '（濡れた溝に効く！）', brokenMsg: '水を吸って、石板の溝が黒くなった！', guardMsg: '水が引いて、石板が乾いた',
      win: '迷い石板を 砕いた！',
      attack: '槌や拳で打つ。乾いた石板には、ほとんど弾かれる。', tune: ['干潮では石が乾いて固い。', '平潮・満潮で水を吸って割れやすくなる。'] },
  };
  // 5章のボス。石板ゴーレム群・碑守（ひもり）。判決を刻んだ石板が3枚、人の形に組み上がって法廷を守る。
  // 干潮・平潮：石板が並んで石垣になる＝固い（0.35倍）。干潮では判決を刻んで強まり、平潮では水を抜いて干潮へ沈めてくる。
  // 満潮：石板が水に浮いて離れる＝打てる（1.3倍）。ただし動くたびに積み上がり、3段で「大碑崩し」（全体の大技）。
  // 満潮から水位を下げると、積み上がった石板が崩れて自分に当たる（1段につき 110）。大水門落としでも崩せる。
  TG.ENEMIES.himori = {
    name: '碑守（石板ゴーレム群）', hp: 2600, atk: 40, def: 20, spd: 9, type: 'boss',
    submerged: [true, true, false], dmgInWater: 0.35, strandedTaken: 1.3, strandedDef: 0,
    stackAtHigh: 3, toppleDmg: 110, stackAct: 'avalanche',
    pattern: { water: ['verdict', 'carve', 'sink', 'verdict'], stranded: ['float', 'verdict', 'float'] },
    reward: { gold: 340, items: { koyaku: 2, chazuke: 2 } }, startTide: 1,
    bgm: 'bgm_boss', stage: 'hi', winFlag: 'himoriBoss', winScene: 'event:himoriWin',
    text: { guard: '石板が並んで石垣：たたかうも火も弾かれる（0.35倍）', broken: '石板が浮いて離れた：受けるダメージ1.3倍',
      tide: ['干潮：石板が床に並んで固い。判決を刻んで強まってくる', '平潮：石板が石垣になって固い。水を抜いて沈めてくる', '満潮：石板が浮いて打てる！ ただし積み上がっていく（下げると崩れる）'],
      noteGuard: '（石垣に弾かれた）', noteBroken: '（浮いた石板に効く！）', brokenMsg: '水が満ちて、石板が浮き上がって離れた！', guardMsg: '石板が沈んで、また石垣に並んだ',
      win: '碑守を 崩した！',
      attack: '槌や拳で打つ。並んだ石板には、ほとんど弾かれる。', tune: ['干潮・平潮は石垣で固い。', '満潮で石板が浮く。積み上がったら下げて崩せ。'] },
  };

  // 6章のふつうの敵。配管蛇（熱い配管に巻きついた機械の蛇）。満潮で冷えると動きが鈍る
  TG.ENEMIES.haikan = {
    name: '配管蛇', hp: 760, atk: 32, def: 12, spd: 9, type: 'boss',
    submerged: [true, true, false], dmgInWater: 0.35, strandedTaken: 1.5, strandedDef: 0, // submerged＝守っている（熱い間）
    pattern: { water: ['scald', 'coil'], stranded: ['coil', 'scald', 'coil'] },
    reward: { gold: 90, items: { koyaku: 1 } }, startTide: 2,
    bgm: 'bgm_battle', stage: 'ro', winFlag: 'ro_haikan', winScene: 'event:haikanWin',
    text: { guard: '熱い配管の鱗：たたかうは弾かれる（0.35倍）', broken: '冷えて鱗が縮んだ：受けるダメージ1.5倍',
      tide: ['干潮：配管が焼けて、蛇は熱い', '平潮：まだ熱い。水位を上げて冷やそう', '満潮：冷えて動きが鈍い！'],
      noteGuard: '（熱い鱗に弾かれた）', noteBroken: '（冷えた鱗に効く！）', brokenMsg: '水をかぶって、配管蛇の鱗が縮んだ！', guardMsg: '配管がまた焼けて、蛇が熱を帯びた',
      win: '配管蛇を 外した！',
      attack: '槌や拳で打つ。熱い鱗には弾かれる。', tune: ['干潮・平潮は熱くて固い。', '満潮で冷えて鱗が縮む。'] },
  };
  // 6章のボス。暴走熱機関カマド（巨大ボイラー）。design 6章「干潮で火力が上がり、満潮で冷える。交互に切り替えて戦う」。
  // 干潮：動くたびに熱がたまる（最大3）。熱1つにつき攻撃が0.2倍ずつ強まる。どの水位でも鉄の釜は固い（0.3倍）。
  // 熱がたまった時に満潮にすると、急に冷えて釜にひびが入る（熱shockDmg×熱の数）。ひびは「熱の数＋1」回の行動の間だけ開いていて、打てる（1.5倍）。
  // 熱がたまらないまま満潮にしても何も起きない＝一度干潮で熱をためさせてから冷やす、の繰り返し。
  TG.ENEMIES.kamado = {
    name: '暴走熱機関カマド', hp: 2900, atk: 34, def: 22, spd: 9, type: 'boss', // 自動戦闘（8回）で決めた：考えて戦えば8勝・4人の残り約290・約104秒／たたかうだけ0勝
    submerged: [true, true, true], dmgInWater: 0.3, strandedTaken: 1.5, strandedDef: 0,
    crackOnCool: true, heatMax: 3, heatStep: 0.2, shockDmg: 150,
    pattern: { water: ['blast', 'steamall', 'vent', 'blast'], stranded: ['sputter', 'sputter', 'blast', 'reheat'] },
    reward: { gold: 380, items: { koyaku: 2, chazuke: 2 } }, startTide: 1,
    bgm: 'bgm_boss', stage: 'ro', winFlag: 'kamadoBoss', winScene: 'event:kamadoWin',
    text: { guard: '分厚い鉄の釜：たたかうも火も弾かれる（0.3倍）', broken: '急に冷えて釜にひびが入った：受けるダメージ1.5倍',
      tide: ['干潮：釜に熱がたまっていく（攻撃が強まる）。ためさせてから冷やせ', '平潮：釜は固い。干潮で熱をためさせてから、満潮で冷やそう', '満潮：冷えている。熱がたまっていれば、ひびが入る'],
      noteGuard: '（鉄の釜に弾かれた）', noteBroken: '（ひびに効く！）', brokenMsg: '熱い釜が急に冷えて、ひびが入った！', guardMsg: '釜のひびが、塩で埋まってふさがった',
      win: 'カマドの火を 落とした！',
      attack: '槌や拳で打つ。鉄の釜には、ほとんど弾かれる。', tune: ['干潮で熱がたまる（強まる）。', '熱がたまった時に満潮で冷やすと、ひびが入る。'] },
  };

  // 7章のふつうの敵。測水寮の水兵（浮き盾）。満潮では浮き盾が水に乗って固く、水が引くと盾が重くて隙ができる
  TG.ENEMIES.keibi = {
    name: '測水寮の水兵', hp: 820, atk: 33, def: 14, spd: 9, type: 'boss',
    submerged: [false, false, true], dmgInWater: 0.35, strandedTaken: 1.4, strandedDef: 0,
    pattern: { water: ['spear', 'tidecall'], stranded: ['spear', 'shieldbash', 'spear'] },
    reward: { gold: 100, items: { chazuke: 1 } }, startTide: 2,
    bgm: 'bgm_battle', stage: 'shio', winFlag: 'sh_keibi', winScene: 'event:keibiWin',
    text: { guard: '浮き盾が水に乗って固い（0.35倍）', broken: '水が引いて、浮き盾が重くなった：受けるダメージ1.4倍',
      tide: ['干潮：盾が重くて隙だらけ！', '平潮：盾が重くて隙がある！', '満潮：浮き盾が水に乗って固い。水位を下げよう'],
      noteGuard: '（浮き盾に弾かれた）', noteBroken: '（盾の隙に効く！）', brokenMsg: '水が引いて、浮き盾が重く下がった！', guardMsg: '水が満ちて、浮き盾がまた浮いた',
      win: '水兵を 退けた！', attack: '槌や拳で打つ。満潮の浮き盾には弾かれる。', tune: ['満潮では浮き盾が固い。', '水位を下げると盾が重くなって隙ができる。'] },
  };
  // 7章のボス。測水寮の寮長アザミ（1戦目）。design 7章「寮長が水位を最大に押し上げ続けるのを押し返す」。
  // 動くたびに水位を1段押し上げる（満潮まで）。干潮の時だけ、押し上げの計算が追いつかず本体に届く（1.5倍）。平潮・満潮は水の壁で固い（0.3倍）。
  TG.ENEMIES.azami = {
    name: '寮長アザミ', hp: 2900, atk: 36, def: 22, spd: 8, type: 'boss',
    submerged: [false, true, true], dmgInWater: 0.3, strandedTaken: 1.5, strandedDef: 0, pushUp: true,
    pattern: { water: ['ledger', 'highwater', 'ledger', 'calc'], stranded: ['ledger', 'rebuttal', 'highwater'] },
    reward: { gold: 400, items: { koyaku: 2, chazuke: 3 } }, startTide: 1,
    bgm: 'bgm_boss', stage: 'shio', winFlag: 'azamiBoss', winScene: 'event:azamiWin',
    text: { guard: '水の壁で固い（0.3倍）。動くたびに水位を押し上げてくる', broken: '干潮：計算が追いつかない！ 受けるダメージ1.5倍',
      tide: ['干潮：押し上げが追いつかない。今のうちに叩こう', '平潮：水の壁で固い。干潮まで押し返そう', '満潮：水の壁で固い。満潮の重みがのしかかる'],
      noteGuard: '（水の壁に弾かれた）', noteBroken: '（本体に届いた！）', brokenMsg: '水位を押し返した！ アザミの計算がずれた', guardMsg: 'アザミが水位を押し上げ、水の壁が立った',
      win: 'アザミを 退けた！', attack: '槌や拳で打つ。水の壁には、ほとんど届かない。', tune: ['アザミは動くたびに水位を押し上げる。', '干潮まで押し返すと本体に届く。'] },
  };
  // 8章のボス。古の調律機（礎区画の防御機構）。design 8章「全7区画の水位を連動させ、水圧差で錠を壊す」。
  // 3回動くたびに錠を今の水位に合わせ直す。錠とずれた水位の間だけ打てる（1.3倍）。ずれが2段（干潮↔満潮）ならさらに1.5倍。
  // 釣り合い（2026-12-22 ページ内で試算）：仕組みどおり8/8・約89秒・残り約285／たたかうだけ0/8
  TG.ENEMIES.choritsu = {
    name: '古の調律機', hp: 2800, atk: 31, def: 20, spd: 9, type: 'boss',
    submerged: [true, true, true], dmgInWater: 0.3, strandedTaken: 1.3, strandedDef: 0, lockDiff: true, diff2Mul: 1.5, relockEvery: 3,
    pattern: { water: ['pulse', 'resonance', 'pulse', 'gridlock'], stranded: ['pulse', 'resonance', 'pulse', 'gridlock'] },
    reward: { gold: 450, items: { koyaku: 2, chazuke: 3 } }, startTide: 1,
    bgm: 'bgm_boss', stage: 'ishi', winFlag: 'choritsuBoss', winScene: 'event:choritsuWin',
    text: { guard: '錠が今の水位に合っていて固い（0.3倍）', broken: '錠と水位がずれた！ 受けるダメージ1.3倍（2段ずれなら、さらに1.5倍）',
      tide: ['干潮：錠とずれていれば効く', '平潮：錠とずれていれば効く', '満潮：錠とずれていれば効く'],
      noteGuard: '（錠に合っていて弾かれた）', noteBroken: '（水圧差で効く！）', brokenMsg: '水位が錠とずれた！ 水圧差がかかる', guardMsg: '調律機が錠を合わせ直した',
      win: '古の調律機を 止めた！', attack: '槌や拳で打つ。錠が合っている間は弾かれる。', tune: ['調律機は3回動くたびに錠を今の水位に合わせる。', '動いた後に水位を変えると、水圧差で効く。2段ずらすとさらに効く。'] },
  };
  // 終章のボス。塩熱の心臓。design 終章「戦闘中に水位を自在に操る集大成」。弱い水位が3回動くたびに 干潮→満潮→平潮 と巡る。
  // 釣り合い（2026-12-22 ページ内で試算）：仕組みどおり8/8・約140秒・残り約290・調律17〜20回／たたかうだけ0/8
  // tuneLimit：調律が多すぎると結末Dの条件の1つ（design 6章の結末の表「終章の戦闘で調律をくり返しすぎる」）
  TG.ENEMIES.shinzo = {
    name: '塩熱の心臓', hp: 3600, atk: 30, def: 18, spd: 9, type: 'boss',
    submerged: [true, true, true], dmgInWater: 0.3, strandedTaken: 1.5, strandedDef: 0, weakCycle: [0, 2, 1], weakEvery: 3, tuneLimit: 26,
    pattern: { water: ['heartbeat', 'saltstorm', 'heartbeat', 'echo'], stranded: ['heartbeat', 'saltstorm', 'echo'] },
    reward: { gold: 0, items: {} }, startTide: 1,
    bgm: 'bgm_last', stage: 'gaiwa', winFlag: 'shinzoBoss', winScene: 'event:shinzoWin',
    text: { guard: '塩の殻が厚い（0.3倍）。弱い水位の時だけ届く', broken: '弱い水位！ 心臓の脈に届く：受けるダメージ1.5倍',
      tide: ['干潮：弱い水位と合っていれば、脈に届く', '平潮：弱い水位と合っていれば、脈に届く', '満潮：弱い水位と合っていれば、脈に届く'],
      noteGuard: '（塩の殻に弾かれた）', noteBroken: '（脈に届いた！）', brokenMsg: '弱い水位に合った！ 心臓の脈がむき出しになった', guardMsg: '弱い水位がずれて、塩の殻が閉じた',
      win: '塩熱の心臓が 静まった！', attack: '槌や拳で打つ。塩の殻には、ほとんど届かない。', tune: ['弱い水位は、3回動くたびに 干潮→満潮→平潮 と巡る。', '調律をくり返しすぎると、響針盤が持たない。'] },
  };

  TG.ENEMY_ACTS = {
    spout: { name: '水鉄砲', power: 120, el: 'water', target: 'one', wideAt: [2], desc: '水の一撃。満潮では全体に広がる。' },
    lash: { name: 'ひげ打ち', power: 70, el: 'phys', target: 'all', desc: '長いひげで薙ぎ払う。' },
    thrash: { name: '大あばれ', power: 60, el: 'phys', target: 'one', tide: +1, desc: '大暴れして水をかき上げる。水位が1段上がる。' },
    flop: { name: 'のたうち', power: 85, el: 'phys', target: 'all', desc: '泥の上でのたうつ。' },
    breath: { name: '塩熱の息', power: 100, el: 'heat', target: 'all', desc: '塩熱の息を吐く。干潮で強まる。' },
    bash: { name: '盾打ち', power: 130, el: 'phys', target: 'one', desc: '大盾ごと体当たりする。' },
    shock: { name: '雷杖', power: 75, el: 'thunder', target: 'all', desc: '雷の杖を床に突く。満潮で強まり、湿った者には1.5倍。' },
    drain: { name: '排水号令', power: 40, el: 'phys', target: 'all', tide: -1, desc: '部下に排水門を開けさせる。水位が1段下がる。' },
    flail: { name: 'もがき', power: 60, el: 'phys', target: 'one', desc: '転んだまま大盾を振り回す。' },
    gnaw: { name: 'かじる', power: 90, el: 'phys', target: 'one', desc: '真鍮の歯でかじる。' },
    swarm: { name: '群がる', power: 55, el: 'phys', target: 'all', desc: '群れで足元を走り回る。' },
    screw: { name: 'ねじ飛ばし', power: 60, el: 'thunder', target: 'all', desc: '静電気を帯びたねじを飛ばす。湿った者には1.5倍。' },
    mallet: { name: '大木槌', power: 140, el: 'phys', target: 'one', desc: '大きな木槌を振り下ろす。' },
    wind: { name: 'ぜんまい巻き', power: 0, el: 'phys', target: 'none', buff: 0.3, desc: '背中のぜんまいを巻く。攻撃が強まる（止まるとほどける）。' },
    vent: { name: '排水弁', power: 45, el: 'water', target: 'all', tide: -1, desc: '排水弁を開いて水を吐き出す。水位が1段下がる。' },
    gearstorm: { name: '歯車嵐', power: 80, el: 'phys', target: 'all', desc: '胸の扉を開き、歯車をばらまく。' },
    steam: { name: '湯気噴き', power: 70, el: 'heat', target: 'all', desc: '止まった歯車から熱い湯気を噴く。' },
    creak: { name: 'きしみ', power: 0, el: 'phys', target: 'none', desc: '歯車がきしむだけ。何も起きない。' },
    restart: { name: '水かき出し', power: 30, el: 'phys', target: 'one', tide: -1, desc: '胸の水をかき出す。水位が1段下がる。' },
    rise: { name: '鎧の立て直し', power: 30, el: 'phys', target: 'one', tide: -1, desc: '水をかき出して立ち上がる。水位が1段下がる。' },
    slam: { name: 'サイロ打ち', power: 130, el: 'phys', target: 'one', desc: '珊瑚に覆われた体を叩きつける。' },
    sporecloud: { name: '胞子の雲', power: 65, el: 'phys', target: 'all', desc: '白い胞子を吹き出す。' },
    rootpull: { name: '根っこ引き', power: 40, el: 'phys', target: 'all', tide: -1, desc: '根で溜め池の水を吸う。水位が1段下がる。' },
    lash2: { name: 'もがく根', power: 75, el: 'phys', target: 'all', desc: '根を振り回して蓋を揺らす。' },
    sporeburst: { name: '傘はじけ', power: 120, el: 'phys', target: 'one', desc: '胞子の傘をはじけさせる。' },
    wrap: { name: '巻きつき', power: 95, el: 'phys', target: 'one', desc: '濡れた布で巻きつく。' },
    dyesplash: { name: '染料しぶき', power: 55, el: 'water', target: 'all', desc: '紅と藍の染料をまき散らす。' },
    flutter: { name: 'ばたつき', power: 50, el: 'phys', target: 'all', desc: 'しぼんだ布がばたばたと暴れる。' },
    needle: { name: '影縫い針', power: 115, el: 'phys', target: 'one', desc: '幕の向こうから、細い針を投げる。' },
    threadrain: { name: '糸の雨', power: 60, el: 'thunder', target: 'all', desc: '静電気を帯びた絹糸を降らせる。湿った者には1.5倍。' },
    dyefog: { name: '染めの霧', power: 45, el: 'water', target: 'all', desc: '紅い霧で目をくらませる。' },
    stab: { name: '裏打ち', power: 150, el: 'phys', target: 'one', desc: '映った本体が、短刀で踏みこむ。' },
    veilup: { name: '幕上げ', power: 45, el: 'water', target: 'all', tide: +1, desc: '紅の幕を水で押し上げて身を隠す。水位が1段上がる。' },
    veildown: { name: '幕下ろし', power: 45, el: 'phys', target: 'all', tide: -1, desc: '藍の幕を引き下ろして身を隠す。水位が1段下がる。' },
    slabfall: { name: '石板落とし', power: 105, el: 'phys', target: 'one', desc: '石板が倒れかかってくる。' },
    chip: { name: '石くず', power: 50, el: 'phys', target: 'all', desc: '刻んだ溝から石くずを飛ばす。' },
    verdict: { name: '判決の一撃', power: 140, el: 'phys', target: 'one', desc: '判決を刻んだ石板を叩きつける。' },
    carve: { name: '罪状の刻み', power: 0, el: 'phys', target: 'none', buff: 0.25, desc: '石板に新しい罪状を刻む。攻撃が強まる。' },
    sink: { name: '沈黙の重み', power: 50, el: 'phys', target: 'all', tide: -1, desc: '石板の重みで水を押し出す。水位が1段下がる。' },
    float: { name: '浮き石', power: 60, el: 'water', target: 'all', desc: '浮いた石板が水をかき回す。' },
    avalanche: { name: '大碑崩し', power: 200, el: 'phys', target: 'all', desc: '3段に積み上がった石板が、一気に崩れ落ちる。' },
    scald: { name: '熱湯噛み', power: 110, el: 'heat', target: 'one', desc: '熱い牙で噛みつく。' },
    coil: { name: '配管しめ', power: 60, el: 'phys', target: 'all', desc: '長い体で配管ごと締めつける。' },
    blast: { name: '火の吐息', power: 110, el: 'fire', target: 'one', desc: '焚き口から炎を吐く。熱がたまるほど強い。' },
    steamall: { name: '蒸気噴出', power: 55, el: 'heat', target: 'all', desc: '安全弁から熱い蒸気を吹き出す。' },
    vent: { name: '排水', power: 40, el: 'phys', target: 'all', tide: -1, desc: '釜の熱で水を吹き飛ばす。水位が1段下がる。' },
    sputter: { name: 'くすぶり', power: 45, el: 'fire', target: 'all', desc: 'ひびから煙と火の粉が漏れる。' },
    reheat: { name: '焚き直し', power: 50, el: 'heat', target: 'all', tide: -1, desc: '火を焚き直して水を蒸発させる。水位が1段下がる。' },
    spear: { name: '水兵の突き', power: 105, el: 'phys', target: 'one', desc: '長い槍で突く。' },
    tidecall: { name: '号令', power: 40, el: 'water', target: 'all', tide: +1, desc: '笛を吹いて水門を開けさせる。水位が1段上がる。' },
    shieldbash: { name: '盾打ち', power: 70, el: 'phys', target: 'all', desc: '重い盾を振り回す。' },
    ledger: { name: '帳簿の刃', power: 125, el: 'phys', target: 'one', desc: '薄い手袋の指先で、帳簿の頁を刃のように飛ばす。' },
    highwater: { name: '最大水位', power: 70, el: 'water', target: 'all', desc: '押し上げた水の重みを、全員にかける。' },
    calc: { name: '冷たい計算', power: 0, el: 'phys', target: 'none', buff: 0.2, desc: '「9割を生かす計算」を唱える。攻撃が強まる。' },
    rebuttal: { name: '反論の封じ', power: 95, el: 'thunder', target: 'all', desc: '反論を許さない雷を落とす。湿った者には1.5倍。' },
    pulse: { name: '調律の脈', power: 95, el: 'phys', target: 'one', desc: '石の腕から、調律の脈を打ちこむ。' },
    resonance: { name: '共鳴', power: 50, el: 'thunder', target: 'all', desc: '7つの区画の水位計を共鳴させる。湿った者には1.5倍。' },
    gridlock: { name: '錠締め', power: 0, el: 'phys', target: 'none', buff: 0.15, desc: '錠をきつく締め直す。攻撃が強まる。' },
    heartbeat: { name: '心臓の鼓動', power: 110, el: 'heat', target: 'one', desc: '塩熱の鼓動が、熱い波になって打ちつける。' },
    saltstorm: { name: '塩の嵐', power: 55, el: 'phys', target: 'all', desc: '塩の結晶を嵐のように吹きつける。' },
    echo: { name: '700年の残響', power: 65, el: 'water', target: 'all', desc: '沈んだ区画の残像が、一斉に叫ぶ。' },
    drink: { name: '水飲み', power: 30, el: 'phys', target: 'one', tide: -1, desc: '根で水を飲み干す。水位が1段下がる。' },
  };
  // ---- 隠し要素（data\hidden.js で置き場所と場面。2026-12-22 作者「隠しキャラやアイテム武器など追加してください　隠し魔法とかも」）----
  // 隠し武器：1人1つ。見つけたら持っているだけで効く（装備の画面は作らない）。atk：攻撃に足す。trait：決まりは core\battle.js
  TG.WEAPONS = {
    omori:    { who: 'toono', atk: 5, trait: 'tuneHit', tuneHit: 35, desc: '調律するたびに、敵に水の力で35。' },
    sengoku:  { who: 'shiki', atk: 9, trait: 'anchorFast', desc: '錨打ちの後も、ATB が遅れない。' },
    suzuri:   { who: 'yomi', atk: 4, trait: 'mendPlus', mendPlus: 25, desc: '綴じ直しの回復が25増える。' },
    kurogane: { who: 'genba', atk: 7, trait: 'wallCounter', counter: 60, desc: '圧力壁で受けたら、熱の力で60を返す。' },
  };
  // 隠し魔法「潮術」：沈んだ区画に刻まれた、初代の潮守たちの術。flag を立てると、その人の命令に増える
  TG.HIDDEN_SKILLS = {
    ooshio:   { who: 'toono', flag: 'h_ooshio', name: '大潮返し', desc: '響針盤を強く鳴らし、干潮と満潮を一気に入れ替える（2段）。平潮では使えない。調律1回に数える。' },
    chihiro:  { who: 'shiki', flag: 'h_chihiro', name: '千尋落とし', power: 270, el: 'phys', after: -70, desc: '錨ごと深みへ落ちるように叩きつける。1体に2.7倍。次にたまるのが大きく遅れる。' },
    tojishio: { who: 'yomi', flag: 'h_tojishio', name: '綴じ潮', healAll: 32, desc: '潮の文字で全員の傷を綴じる。全員の体力を32回復し、湿りを払う。' },
    funsha:   { who: 'genba', flag: 'h_funsha', name: '蒸気噴射', power: 125, el: 'heat', cost: 20, desc: '機関の安全弁を全部開ける。敵全体に熱の1.25倍。ゲンバの体力が20減る。' },
  };
  // 隠しキャラ「キリキリ」（2章のからくり鳥）：お供。命令はいらず、自分の時間で動く。lv＝1＋真鍮の羽根の数（最大4）
  TG.PET = { name: 'キリキリ', rate: (lv) => 9 + lv * 1.5,   // 1秒にたまる量（lv1 で約9.5秒に1回）
    peck: (lv) => 14 + lv * 8, bufo: (lv) => 20 + lv * 5, chirp: (lv) => 10 + lv * 6 };

  // 隠しボス：潮守の残響（結末の後、外輪壁の大水門の前に現れる。data\hidden.js）。
  // これまでの水の試練を順に出す：体力が3分の2より上＝錠（礎の調律機と同じ・2回ごとに合わせ直す）、
  // 3分の1より上＝弱い水位の巡り（満潮→干潮→平潮・2回ごと）、それより下＝動くたびに水位を押し上げ、干潮でだけ届く（寮長と同じ）
  // 釣り合い（2026-12-22 ページ内で試算）：隠し物を全部持って仕組みどおり 6/8・約108秒／隠し物なし 0/8／たたかうだけ 0/8。
  // 【分かったこと】攻撃を上げても回復（満ち潮の小瓶・綴じ潮・硯・キリキリ）で埋まって勝率が動かず、速さ（9.5→13.5）で効いた
  TG.ENEMIES.zankyo = {
    name: '潮守の残響', hp: 5200, atk: 38, def: 20, spd: 13.5, type: 'boss',
    submerged: [true, true, true], dmgInWater: 0.3, strandedTaken: 1.5, strandedDef: 0, diff2Mul: 1.4,
    phases: ['lock', 'weak', 'push'], relockEvery: 2, weakCycle: [2, 0, 1], weakEvery: 2,
    pattern: { water: ['tidecut', 'echo', 'tidecut', 'oldline'], stranded: ['tidecut', 'echo', 'oldline'] },
    reward: { gold: 0, items: {} }, startTide: 1,
    bgm: 'bgm_last', stage: 'gaiwa', winFlag: 'zankyoBoss', winScene: 'event:zankyoWin',
    text: { guard: '700年分の水の重さに守られている（0.3倍）', broken: '試練の水位に合った！ 受けるダメージ1.5倍',
      tide: ['干潮：いまの試練に合っていれば届く', '平潮：いまの試練に合っていれば届く', '満潮：いまの試練に合っていれば届く'],
      noteGuard: '（水の重さに弾かれた）', noteBroken: '（試練に届いた！）', brokenMsg: '試練の水位に合った！', guardMsg: '試練の水位がずれた',
      win: '潮守の残響が 静かに笑った', attack: '槌や拳で打つ。試練に合わない水位では、ほとんど届かない。',
      tune: ['残響は、これまでの試練を順に出す（錠→弱い水位の巡り→押し上げ）。', '予告の欄の（ ）に、いまの試練が出る。'] },
  };
  Object.assign(TG.ENEMY_ACTS, {
    tidecut: { name: '潮切り', power: 115, el: 'water', target: 'one', desc: '古い測り竿で、水ごと切りつける。' },
    oldline: { name: '古い潮位線', power: 0, el: 'phys', target: 'none', buff: 0.15, desc: '700年前の潮位線を引き直す。攻撃が強まる。' },
  });

  // 戦闘で使える道具（items.js の効き目を使う）。満ち潮の小瓶・潮見の飴・白波の羽根は隠し道具
  TG.BATTLE_ITEMS = ['chazuke', 'himono', 'koyaku', 'aburagami', 'hoshii', 'michishio', 'ame', 'shiranami'];
})();
