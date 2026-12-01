/* テキスト型RPG エンジン
 * 物語は data.js(window.GAME_DATA)に持たせ、ここはルールと画面だけを扱う。
 * 仕様: ../資料/データ仕様.md
 */
(function () {
  'use strict';
  // 言語: 記録した選択 > ブラウザの言語(日本語以外なら英語版があれば英語)。英語の物語は data_en.js(window.GAME_DATA_EN)
  const LANG_KEY = 'textrpg_lang';
  const LANG = (() => {
    let v = null;
    try { v = localStorage.getItem(LANG_KEY); } catch (e) { }
    if (!v) v = /^ja/i.test(navigator.language || 'ja') ? 'ja' : 'en';
    return v === 'en' && window.GAME_DATA_EN ? 'en' : 'ja';
  })();
  const EN = LANG === 'en';
  const D = EN ? window.GAME_DATA_EN : window.GAME_DATA;
  document.documentElement.lang = LANG;
  document.body.classList.toggle('lang-en', EN);
  function switchLang() {
    try { localStorage.setItem(LANG_KEY, EN ? 'ja' : 'en'); } catch (e) { }
    location.reload();
  }
  // エンジンが自分で出す言葉(物語の言葉は data の terms / labels)
  const U = EN ? {
    back: 'Back', cont: 'Continue', contLost: ' (your current run will be lost)', recordsAnd: 'Records & ', howTo: 'How to play', langSwitch: '日本語で遊ぶ',
    deaths: 'Deaths', badEnd: 'BAD ENDS', furthest: 'Furthest', times: '', know: 'Known', playedTimes: 'Runs',
    notCarry: n => `(You can't carry it. You leave ${n} behind.)`, got: n => `You got <${n}>.`, lost: n => `You lost <${n}>.`, maxPfx: 'Max ',
    wpn: 'ATK+', arm: 'DEF', inv: 'Items', madState: '[CONFUSED]', darkState: '[DARK]', starveState: '[STARVING]',
    deepWound: 'The wounds were too deep.', youKnow: (a, b) => `  You know ${a}/${b}.`, unknown: n => `[ ] ${n} things you do not know yet.`,
    readFoes: 'Patterns learned', moves: (n, m) => `${n}/${m} moves`, allMoves: ' (all)',
    emptyQuit: '> Press Enter on an empty line to quit.', notEnough: x => `Not enough ${x}.`, ask: 'QUERY> ', query: '> Query: ', again: 'Query again',
    records: '[ Records ]', endingsLbl: '  Endings:', newest: ' (newest first)', export: 'Export records (copy)', import: 'Import records', wipe: 'Erase all records',
    exportNote: 'Keep this text somewhere safe (also copied to the clipboard):', importAsk: 'Paste the exported text:', imported: 'Imported.', importFail: 'Could not read it.',
    wipeAsk: 'Erase ALL records. Type YES to confirm:', wiped: 'Erased.', notYet: '???  (not known yet)', itemsLbl: 'Items: ', none: 'none', confirmClass: 'Go as this one', rechoose: 'Choose again',
    proceed: 'Go on', bossNear: b => `${b} is near.`, bossLeft: (b, n, r) => `${n} ${r}(s) left until ${b}.`, toEndLeft: (t, n, r) => `${t}: ${n} ${r}(s) left.`, lowJoin: '. ',
    lowFood: 'Food is running out', lowLight: 'Your light is thin', useI: '. Press I to use items.', blindDoor: '...too dark to see anything', starveCause: 'Starved.',
    remainsNone: 'Nothing is left in it', evMissing: id => `(event ${id} not found)`, lacking: ' (something is missing)', madness: '(Someone else\'s voice is crackling in your head.)',
    check: (st, a, b, n, tot, tg, ok) => `Check ${st}: [${a}][${b}] +${n} = ${tot}  target ${tg} ... ${ok ? 'SUCCESS' : 'FAILURE'}`,
    checkTag: (st, tg, p) => ` [${st} ${tg}: ${p}%]`, reroll: (l, k, m) => `Spend ${l} to roll again (${l} ${k} -> ${m})`, accept: 'Accept it',
    roomDeath: 'You gave out in that room.', gaveOut: 'You gave out.', next: 'Move on', menu: g => `[ Wares ]  (${g} on hand)`, price: (p, g) => `${p} ${g}`, leave: 'Leave',
    cantCarry: 'You can\'t carry any more.', invTitle: '[ Items ]', carryNothing: '  You carry nothing.', unusable: ' (cannot use)', noUse: 'It has no use right now.', used: n => `You used <${n}>.`,
    enemyMissing: id => `(enemy ${id} not found)`, appears: n => `> ${n} appears.`, omen: 'Sign: ', next1: 'Record next : ', next2: 'Record after: ',
    fight: ['Attack', 'Guard', 'Item', 'Flee'], noEscape: ' (no escape)', miss: 'You hit nothing but air.', crit: 'Critical hit! ', dmg: (n, d) => `${n} takes ${d} damage.`, blocked: ' (blocked by its guard)',
    brace: 'You brace yourself.', fled: 'You got away.', caught: 'It cuts you off.', killedBy: n => `Killed by ${n}`, enemyAtk: n => `${n} attacks. `, enemyHeavy: n => `${n} strikes with full force. `, parried: ' (deflected)',
    mindHit: 'Your mind frays. ', broke: '  ...something broke.', mindOver: 'Pain floods the empty mind. ', drainHit: 'Your light is devoured. ', steal: 'Your pockets are picked. ', braces: n => `${n} is bracing.`,
    stilled: n => `${n} stops moving.`, challenge: 'Face it', stairs: 'The stairs lead on.', theEnd: '  - THE END -', toTitle: 'Back to title', unknownCause: 'unknown',
    reached: 'Reached', rooms: r => `${r}s passed`, abort: 'Abort  Back to title', fail: 'Fail   See records', speedName: ['Normal', 'Fast', 'Instant'], soundName: ['BGM + SFX', 'SFX only', 'Silent'],
    soundNote: n => `[Sound: ${n}]`, speedNote: n => `[Text speed: ${n}]`, foot: { I: 'I Items', H: 'H Help', S: 'S Speed', M: 'M Sound' }, stairsHint: 'The stairs lead on.',
  } : {
    back: '戻る', cont: '続きから', contLost: '(今の続きは消える)', recordsAnd: '記録と', howTo: '遊び方', langSwitch: 'Play in English',
    deaths: '死亡', badEnd: 'BAD END', furthest: '最も先', times: ' 回', know: '知識', playedTimes: '遊んだ回数',
    notCarry: n => `(持ちきれない。${n}を置いていった)`, got: n => `《${n}》を手に入れた。`, lost: n => `《${n}》を失った。`, maxPfx: '最大',
    wpn: '武器+', arm: '防具', inv: '持ち物', madState: '《錯乱》', darkState: '《暗闇》', starveState: '《飢え》',
    deepWound: '傷が深すぎた', youKnow: (a, b) => `  ${a}/${b} を知っている。`, unknown: n => `□ まだ知らないことが、${n} ある。`,
    readFoes: '読み切った相手', moves: (n, m) => `${n}/${m}手`, allMoves: ' (全部)',
    emptyQuit: '> 空のまま Enter で終了。', notEnough: x => `${x}が足りない。`, ask: '照会> ', query: '> 照会: ', again: 'もう一度照会する',
    records: '■ 記録', endingsLbl: '  結末:', newest: '(新しい順)', export: '記録を書き出す(コピー用)', import: '記録を読み込む', wipe: '記録をすべて消す',
    exportNote: '次の文字列を控えておくこと(クリップボードにも写した):', importAsk: '書き出した文字列を貼り付け:', imported: '読み込んだ。', importFail: '読めなかった。',
    wipeAsk: 'すべての記録を消す。消すなら YES と入力:', wiped: '消去した。', notYet: '？？？(まだ知らない)', itemsLbl: '持ち物: ', none: 'なし', confirmClass: 'この者で潜る', rechoose: '選び直す',
    proceed: '進む', bossNear: b => `この先に、${b}の気配。`, bossLeft: (b, n, r) => `${b}まで、あと${n}${r}。`, toEndLeft: (t, n, r) => `${t}、あと${n}${r}。`, lowJoin: '。',
    lowFood: '食料が尽きかけている', lowLight: '灯りが細い', useI: '。I で持ち物を使える', blindDoor: '……暗くて何も見えない', starveCause: '飢えて動けなくなった',
    remainsNone: '持ち物は、何も残っていない', evMissing: id => '(イベント ' + id + ' が見つからない)', lacking: '(何かが足りない)', madness: '(頭の中で、誰かの声が混線している)',
    check: (st, a, b, n, tot, tg, ok) => `判定 ${st}: [${a}][${b}] +${n} = ${tot}  目標${tg} … ${ok ? '成功' : '失敗'}`,
    checkTag: (st, tg, p) => `〔${st}${tg}・${p}%〕`, reroll: (l, k, m) => `${l}を使って振り直す(${l} ${k}→${m})`, accept: '受け入れる',
    roomDeath: 'その部屋で力尽きた', gaveOut: '力尽きた', next: '先へ進む', menu: g => `■ 品書き  (所持金 ${g})`, price: (p, g) => `${p}${g}`, leave: '立ち去る',
    cantCarry: 'もう持てない。', invTitle: '■ 持ち物', carryNothing: '  何も持っていない。', unusable: '(使えない)', noUse: 'それは今、使い道がない。', used: n => `《${n}》を使った。`,
    enemyMissing: id => '(敵 ' + id + ' が見つからない)', appears: n => `▼ ${n} が現れた。`, omen: '予兆: ', next1: '記録 次　: ', next2: '記録 その次: ',
    fight: ['攻撃', '防御', '道具', '逃走'], noEscape: '(逃げ場はない)', miss: '空を切った。', crit: '会心の一撃。', dmg: (n, d) => `${n}に ${d} の傷。`, blocked: '(守りに阻まれた)',
    brace: '身を固めた。', fled: '逃げ切った。', caught: '回り込まれた。', killedBy: n => `${n}に倒された`, enemyAtk: n => `${n}の攻撃。`, enemyHeavy: n => `${n}の渾身の一撃。`, parried: '(受け流した)',
    mindHit: '意識が削れる。', broke: '  ……何かが壊れた。', mindOver: '空いた心に、痛みが流れこむ。', drainHit: '灯りが喰われる。', steal: '懐を探られた。', braces: n => `${n}は身構えている。`,
    stilled: n => `${n}は動かなくなった。`, challenge: '挑む', stairs: '階段が、下へ続いている。', theEnd: '  ― 完 ―', toTitle: 'タイトルへ', unknownCause: '不明',
    reached: '到達', rooms: r => `通った${r}`, abort: 'Abort  タイトルへ', fail: 'Fail   記録を見る', speedName: ['普通', '速い', '一瞬'], soundName: ['BGM+効果音', '効果音のみ', '音なし'],
    soundNote: n => '[音: ' + n + ']', speedNote: n => '[文字の速さ: ' + n + ']', foot: { I: 'I 持ち物', H: 'H 遊び方', S: 'S 速さ', M: 'M 音' }, stairsHint: '階段が、下へ続いている。',
  };
  // 2026-12 改良300で増えた言葉(前半)
  Object.assign(U, EN ? {
    settings: 'Settings', backlog: 'Log', logTitle: '[ Log ]  (newest at the bottom)', logEmpty: '(Nothing yet.)', on: 'ON', off: 'OFF', speedName4: 'Slow',
    cfgSpeed: 'Text speed', cfgSound: 'Sound', cfgMusic: 'Music volume', cfgSfx: 'Effects volume', cfgTick: 'Typing clicks', cfgSize: 'Text size', cfgLh: 'Line spacing', lhName: ['Normal', 'Wide', 'Wider'],
    cfgTheme: 'Colors', themeName: { dos: 'DOS gray', green: 'Green screen', amber: 'Amber', white: 'Paper white' }, cfgFont: 'Font', fontName: { dot: 'Dot', sys: 'Plain' },
    cfgScan: 'Scan lines', cfgGlow: 'Text glow', cfgFlash: 'Flash and shake on shocking pictures', cfgContrast: 'High contrast', cfgVib: 'Vibrate when hurt (phones)',
    cfgOdds: 'Show success odds', cfgMarks: 'Mark choices and doors you have seen', cfgPreview: 'Show damage you can expect in combat', cfgConfirm: 'Ask before a red check under 50%',
    cfgReset: 'Reset all settings', cfgResetDone: 'Settings were reset.', cfgArt: 'Pictures', cfgEnter: 'Tap anywhere to skip text',
    pickedOk: ' (passed before)', pickedNg: ' (failed before)', pickedY: ' (chosen before)', seenDoor: ' *',
    yourHit: (a, b, c) => `(Your attack: ${a}-${b} damage, critical ${c}; miss and critical 3% each)`, foeHit: (l, a, b) => `(Record: this move costs ${l} -${a}; -${b} if you guard)`,
    turnNo: n => `Turn ${n}`, winSum: (t, d, h) => `  (${t} turns, dealt ${d}, took ${h})`,
    rerollOdds: p => ` [${p}%]`, riskAsk: p => `This check cannot be rerolled. Odds: ${p}%. Really try?`, riskGo: 'Try it', riskBack: 'Think again',
    kindTag: { weapon: '[Weapon] ', armor: '[Armor] ', heal: '[Heal] ', calm: '[Calm] ', light: '[Light] ', food: '[Food] ', key: '[Key] ' }, equipped: ' <in use>', fullWarn: x => `Your ${x} is already full. Use it anyway?`, useAnyway: 'Use it anyway',
    shopShort: ' (not enough)', shopBag: (n, m) => `  Items ${n}/${m}`,
    asked: '(You have asked this word before.)', qLeft: (l, n, c) => `(${l} ${n} left, ${c} per query)`, qWords: '[ Words that answered ]', endingsN: (a, b) => `Endings: ${a}/${b}`,
    contInfo: (c, f, r, h) => `  Saved: ${c} / ${f} / ${r} / ${h}`, version: 'engine 2026.12', tipLbl: 'Tip: ',
    tips: ['Press L to read back the text you have already seen.', 'Press O for settings: colors, sound volume, text speed and more.', 'PageUp/PageDown scroll the screen. Esc goes back.', 'Records can be saved to a file from the Records screen.'],
    soundHint: '(If there is no sound, tap the screen once.)',
    runSum: s => `This run: ${LB.room}s ${s.rooms}, defeated ${s.kills}, dealt ${s.dealt}, took ${s.taken}, checks ${s.checksOk}/${s.checksOk + s.checksNg}, time ${s.time}`,
    newBest: () => `New record: the most ${LB.room}s in one run.`, knowRun: n => `Knowledge gained this run: ${n}`,
    statsTitle: '[ Totals ]', statsLine: s => `  ${LB.room}s ${s.rooms}  Defeated ${s.kills}  Turns ${s.turns}  Dealt ${s.dealt}  Took ${s.taken}`, statsLine2: s => `  Checks ${s.checksOk}/${s.checksOk + s.checksNg}  Items found ${s.items}  Queries ${s.queries}  Most ${LB.room}s ${s.maxRooms}  Fled ${s.flees || 0}  Play time ${s.time}`,
    causesTitle: '[ Most common ends ]', classTitle: '[ By character ]', classLine: (n, r, d, b) => `  ${n}: ${r} runs, ${d} ends, furthest ${b}`, shelfAll: 'Show the whole shelf', shelfMore: n => `(${n} more on the shelf)`,
    exportFile: 'Save records to a file', importFile: 'Load records from a file', importPaste: 'Load records by pasting text', undoImport: 'Undo the last import', undone: 'The import was undone.', fileSaved: n => `Saved as ${n}.`,
    brokenSave: 'The saved run could not be read. It was set aside, and you can start again.', otherTab: '(This game was saved in another tab. Play in one tab only, or one save will overwrite the other.)',
    fsFail: 'Full screen is not available here.', errMsg: m => `!! Internal error: ${m}  (Esc or 0 returns to the title)`,
    foot: { I: 'I Items', H: 'H Help', S: 'S Speed', M: 'M Sound', L: 'L Log', O: 'O Settings' },
  } : {
    settings: '設定', backlog: '履歴', logTitle: '■ 履歴(いちばん下が新しい)', logEmpty: '(まだ何もない)', on: '入', off: '切', speedName4: 'ゆっくり',
    cfgSpeed: '文字の速さ', cfgSound: '音', cfgMusic: 'BGMの大きさ', cfgSfx: '効果音の大きさ', cfgTick: '文字送りのカタカタ音', cfgSize: '文字の大きさ', cfgLh: '行の間', lhName: ['ふつう', '広め', 'もっと広く'],
    cfgTheme: '画面の色', themeName: { dos: 'DOSの灰色', green: '緑の端末', amber: '琥珀色', white: '白い紙' }, cfgFont: '字の形', fontName: { dot: 'ドット', sys: 'ふつうの字' },
    cfgScan: '走査線', cfgGlow: '文字のにじみ', cfgFlash: '驚かせる絵の閃光と揺れ', cfgContrast: 'くっきり(高コントラスト)', cfgVib: '傷を受けたら震わせる(スマホ)',
    cfgOdds: '成功率を見せる', cfgMarks: '前に選んだ選択肢・見た扉に印', cfgPreview: '戦闘で、受ける傷・与える傷の目安を見せる', cfgConfirm: '振り直せない赤い判定(50%未満)は確かめる',
    cfgReset: '設定をすべて元に戻す', cfgResetDone: '設定を元に戻した。', cfgArt: '挿絵', cfgEnter: '画面のどこをタップしても早送り',
    pickedOk: '(前に成功)', pickedNg: '(前に失敗)', pickedY: '(前に選んだ)', seenDoor: ' ＊',
    yourHit: (a, b, c) => `(あなたの攻撃: 傷 ${a}〜${b}、会心 ${c}・空振りと会心は各3%)`, foeHit: (l, a, b) => `(記録: この手を受けると ${l} -${a}、防御すれば -${b})`,
    turnNo: n => `第${n}手`, winSum: (t, d, h) => `  (${t}手・与えた傷 ${d}・受けた傷 ${h})`,
    rerollOdds: p => `〔${p}%〕`, riskAsk: p => `この判定は振り直せない。成功率 ${p}%。本当に試すか。`, riskGo: '試す', riskBack: '考え直す',
    kindTag: { weapon: '[武器]', armor: '[防具]', heal: '[回復]', calm: '[鎮静]', light: '[灯り]', food: '[食料]', key: '[大事]' }, equipped: '《使用中》', fullWarn: x => `${x}は、もう満ちている。それでも使うか。`, useAnyway: 'それでも使う',
    shopShort: '(足りない)', shopBag: (n, m) => `  持ち物 ${n}/${m}`,
    asked: '(前にも照会した言葉だ)', qLeft: (l, n, c) => `(${l} 残り${n}・1回に${c})`, qWords: '■ 答えのあった言葉', endingsN: (a, b) => `結末 ${a}/${b}`,
    contInfo: (c, f, r, h) => `  続き: ${c} / ${f} / ${r} / ${h}`, version: 'engine 2026.12', tipLbl: 'ヒント: ',
    tips: ['L で、これまでに出た文を読み返せる。', 'O で設定。画面の色・音の大きさ・文字の速さなど。', 'PageUp / PageDown で画面を送れる。Esc で戻る。', '記録は「記録と書架」から、ファイルに書き出せる。'],
    soundHint: '(音が鳴らないときは、画面を一度タップ)',
    runSum: s => `今回: ${LB.room} ${s.rooms}・倒した数 ${s.kills}・与えた傷 ${s.dealt}・受けた傷 ${s.taken}・判定 ${s.checksOk}/${s.checksOk + s.checksNg}・時間 ${s.time}`,
    newBest: () => `新記録: 1回でいちばん多くの${LB.room}を通った。`, knowRun: n => `今回ふえた知識: ${n}`,
    statsTitle: '■ 通算', statsLine: s => `  ${LB.room} ${s.rooms}  倒した数 ${s.kills}  手数 ${s.turns}  与えた傷 ${s.dealt}  受けた傷 ${s.taken}`, statsLine2: s => `  判定 ${s.checksOk}/${s.checksOk + s.checksNg}  拾った物 ${s.items}  照会 ${s.queries}  最多の${LB.room} ${s.maxRooms}  逃げた ${s.flees || 0}  遊んだ時間 ${s.time}`,
    causesTitle: '■ 多かった終わり方', classTitle: '■ 何者として潜ったか', classLine: (n, r, d, b) => `  ${n}: ${r}回・倒れた ${d}回・最も先 ${b}`, shelfAll: '書架をぜんぶ見る', shelfMore: n => `(書架には、ほかに ${n} 冊)`,
    exportFile: '記録をファイルに書き出す', importFile: '記録をファイルから読み込む', importPaste: '記録を文字列から読み込む', undoImport: '直前の読み込みを取り消す', undone: '読み込みを取り消した。', fileSaved: n => `${n} として保存した。`,
    brokenSave: '続きの記録が読めなかった。別に取っておいたので、新しく始められる。', otherTab: '(別のタブでもこのゲームが保存された。どちらかの続きが上書きされるので、ひとつのタブで遊ぶこと)',
    fsFail: 'ここでは全画面にできない。', errMsg: m => `!! 内部エラー: ${m}(Esc か 0 でタイトルへ)`,
    foot: { I: 'I 持ち物', H: 'H 遊び方', S: 'S 速さ', M: 'M 音', L: 'L 履歴', O: 'O 設定' },
  });
  // 2026-12 改良300(後半)で増えた言葉
  Object.assign(U, EN ? {
    cfgBlink: 'Blinking cursor', cfgArtQuick: 'Draw pictures instantly', cfgPause: 'Short pause after each sentence', cfgKeepLog: 'Keep old lines in combat', cfgCompact: 'Compact status',
    cfgHideFoot: 'Hide the button bar', cfgWide: 'Wide screen', cfgStick: 'Keep the ending picture on top', cfgFollow: 'Scroll down as text appears', cfgPitch: 'Typing click pitch', pitchName: ['Low', 'Normal', 'High'],
    clearMarks: 'Forget "chosen before" marks', clearQ: 'Forget typed query words', clearStats: 'Reset the totals', cleared: 'Done.',
    themeName2: { blue: 'BBS blue', mono: 'Monochrome' },
    margin: d => (d >= 0 ? `(beat the target by ${d})` : `(${-d} short)`), noLuck: () => `(No ${LB.luck} left to roll again.)`, redNote: '(Red checks cannot be rerolled.)', mine: v => ` (you: ${v})`,
    roomBar: (a, b) => '[' + '#'.repeat(a) + '.'.repeat(Math.max(0, b - a)) + ']', lowHp: () => `Your ${LB.hp} is low`, madNote: () => `(${LB.sp} is at 0: a choice may do something else.)`, toRoom: (n, m) => ` (to ${LB.room} ${n}/${m})`, toBoss: () => ` (to ${LB.boss})`,
    floorOf: (n, m) => `${LB.floor} ${n} of ${m}`, bossKnown: n => `${LB.boss}: ${n} (you have a record of it)`, nextFloor: n => `Next: ${n}`, floorDone: n => `(This ${LB.floor}: ${n} ${LB.room}s)`,
    hpInFight: (l, a, b) => `  / you ${l} ${a}/${b}`, defKnown: n => `(Fully read: its guard is ${n})`, bossHalf: 'It is down to half its strength.',
    invTotals: (w, a) => `  ATK+${w} DEF${a}`, combatUse: '(Using an item spends your turn.)', keyNote: '(Key items do not take a slot.)', drop: 'Throw something away', dropAsk: 'Throw away which? (It will not come back.)', dropped: n => `You threw away <${n}>.`,
    owned: ' (have)', better: ' (stronger)', termHint: () => `(HELP and CLS cost no ${LB.light}. Esc quits.)`, qKnown: n => `(Words that answered so far: ${n})`,
    lastPlay: (d, t) => `  Last played ${d} / total ${t}`, classesOpen: (a, b) => ` / characters ${a}/${b}`, newAsk: 'Your saved run will be lost. Start a new one?', newYes: 'Start a new run',
    sameAgain: n => `Again as ${n}`, keptList: s => `  (Pressed between the pages: ${s})`, copyRes: 'Copy the result', copied: '(Copied.)', endNew: '* A new ending.', endRuns: n => `(Reached on run ${n})`,
    knowBar: (a, b) => '  [' + '#'.repeat(Math.round(a / Math.max(1, b) * 20)) + '.'.repeat(20 - Math.round(a / Math.max(1, b) * 20)) + ']', kills: n => `  defeated ${n}`, unmet: n => `[ ] ${n} foes not met yet.`, endKnown: '[ Endings found ]',
    intent: { attack: 'attack', heavy: 'heavy blow', mind: 'mind', drain: 'eats light', steal: 'steals', guard: 'guards' },
    tip: { hp: () => `${LB.hp}: at 0 it is over.`, sp: () => `${LB.sp}: at 0 you become confused.`, light: () => `${LB.light}: at 0 you cannot see what lies ahead.`, food: () => `${LB.food}: goes down as you move on. At 0 you lose ${LB.hp}.`, luck: () => `${LB.luck}: spend it to reroll a failed check.`, gold: () => `${LB.gold}: spend it at shops.` },
    storeFail: '(Could not save. Storage may be full or blocked.)', autoRestore: 'Go back to the records as they were when you opened the game', restored: 'Restored.',
    floorDeaths: () => `  Ends by ${LB.floor}: `, avgRooms: n => `  ${LB.room}s per run: ${n}`, checkRate: n => `  Checks passed: ${n}%`, verLine: (v, k) => `  ${v} / saved data ${k} KB`,
    impSum: (d, k) => `(Ends ${d}, knowledge ${k})`, wrongGame: 'That is a record of a different game.', wrongLang: 'That record is for the other language version.',
    helpMarks: ['  * on a door: you have seen what lies behind it before.', '  (chosen before) (passed before) (failed before): what you did last time.'], helpStats: s => `  Stats: ${s}`,
    padOn: '[Gamepad connected: D-pad to move, A choose, B back, Start settings, Y log]',
  } : {
    cfgBlink: 'カーソルの点滅', cfgArtQuick: '挿絵を一瞬で描く', cfgPause: '文の区切りで少し間をあける', cfgKeepLog: '戦闘の古い行を消さない', cfgCompact: '状態表示を小さく',
    cfgHideFoot: '下の帯を隠す', cfgWide: '画面を横に広く', cfgStick: '結末の絵を上に残す', cfgFollow: '文字が出たら自動で下へ送る', cfgPitch: 'カタカタ音の高さ', pitchName: ['低い', 'ふつう', '高い'],
    clearMarks: '「前に選んだ」の印を忘れる', clearQ: '打った照会語の履歴を消す', clearStats: '通算の記録をゼロにする', cleared: '消した。',
    themeName2: { blue: 'パソコン通信の青', mono: '白黒' },
    margin: d => (d >= 0 ? `(目標を ${d} 上回った)` : `(あと ${-d} 足りなかった)`), noLuck: () => `(${LB.luck}が尽きていて、振り直せない)`, redNote: '(赤い判定は振り直せない)', mine: v => `(あなた ${v})`,
    roomBar: (a, b) => '［' + '■'.repeat(a) + '□'.repeat(Math.max(0, b - a)) + '］', lowHp: () => `${LB.hp}が少ない`, madNote: () => `(${LB.sp}が0: 選んだものと違う行動をとることがある)`, toRoom: (n, m) => `(${LB.room}${n}/${m}へ)`, toBoss: () => `(${LB.boss}へ)`,
    floorOf: (n, m) => `${LB.floor} ${n}/${m}`, bossKnown: n => `${LB.boss}: ${n}(記録あり)`, nextFloor: n => `この先: ${n}`, floorDone: n => `(ここで通った${LB.room}: ${n})`,
    hpInFight: (l, a, b) => `  / あなた ${l} ${a}/${b}`, defKnown: n => `(読み切った相手: 守り ${n})`, bossHalf: '相手の力が、半分を切った。',
    invTotals: (w, a) => `  攻撃+${w} 防御${a}`, combatUse: '(道具を使うと、相手の番になる)', keyNote: '(大事な物は、持ち物の枠に数えない)', drop: '何かを捨てる', dropAsk: 'どれを捨てるか(捨てた物は戻らない)', dropped: n => `《${n}》を捨てた。`,
    owned: '(持っている)', better: '(今より強い)', termHint: () => `(HELP・CLS は${LB.light}を使わない。Esc で終わる)`, qKnown: n => `(これまでに答えのあった言葉: ${n})`,
    lastPlay: (d, t) => `  最後に遊んだ日 ${d} / 遊んだ時間 ${t}`, classesOpen: (a, b) => ` / 職 ${a}/${b}`, newAsk: '今の続きは消える。新しく潜るか。', newYes: '消して新しく潜る',
    sameAgain: n => `同じ「${n}」でもう一度`, keptList: s => `  (頁に挟んだ物: ${s})`, copyRes: '結果を写す(コピー)', copied: '(写した)', endNew: '■ 新しい結末。', endRuns: n => `(${n} 回目の挑戦で到達)`,
    knowBar: (a, b) => '  ［' + '■'.repeat(Math.round(a / Math.max(1, b) * 20)) + '□'.repeat(20 - Math.round(a / Math.max(1, b) * 20)) + '］', kills: n => `  倒した ${n}`, unmet: n => `□ まだ出会っていない相手が、${n} いる。`, endKnown: '■ 見つけた結末',
    intent: { attack: '攻撃', heavy: '渾身の一撃', mind: '心への攻撃', drain: '灯りを喰う', steal: '懐を探る', guard: '身構え' },
    tip: { hp: () => `${LB.hp}: 0 になると終わり。`, sp: () => `${LB.sp}: 0 で錯乱する。`, light: () => `${LB.light}: 0 だと先が見えない。`, food: () => `${LB.food}: 進むたびに減る。0 だと${LB.hp}が削れる。`, luck: () => `${LB.luck}: 判定に失敗したとき、払って振り直せる。`, gold: () => `${LB.gold}: 店で使う。` },
    storeFail: '(保存できなかった。記録の置き場がいっぱいか、使えない設定かもしれない)', autoRestore: 'ゲームを開いた時の記録に戻す', restored: '戻した。',
    floorDeaths: () => `  ${LB.floor}ごとの倒れた数: `, avgRooms: n => `  1回あたりの${LB.room}: ${n}`, checkRate: n => `  判定の成功率: ${n}%`, verLine: (v, k) => `  ${v} / 保存の大きさ ${k} KB`,
    impSum: (d, k) => `(倒れた数 ${d}・知識 ${k})`, wrongGame: 'ほかの作品の記録だった。', wrongLang: 'もう一方の言語版の記録だった。',
    helpMarks: ['　扉の ＊ は、前に見たことのある先。', '　(前に選んだ)(前に成功)(前に失敗)は、前の周の結果。'], helpStats: s => `　能力値: ${s}`,
    padOn: '[ゲームパッド: 十字キーで選ぶ・A 決める・B 戻る・START 設定・Y 履歴]',
  });
  // 2026-12 改良300(仕上げ)で増えた言葉
  Object.assign(U, EN ? {
    bestFloor: n => `Furthest yet: ${n}.`, allEnds: '* You have found every ending.', allKnow: '* You know everything there is to know.', invFull: '(Your hands are full.)', shopFull: ' (no room)',
    dangerFight: () => `(${LB.hp} is running out.)`, logCount: n => `(${n} lines. PageUp to go back.)`, shelfCount: n => `  Books on the shelf: ${n}`, floorFell: n => `(You have fallen here ${n} time(s).)`,
    causeAgain: n => `(The ${n}th time it ended this way.)`, setHint: '(Choose with a number or letter. Esc to go back.)', helpSave: '  Records are kept in this browser on this device. Use Records to copy them elsewhere.',
    pct: (a, b) => ` (${Math.round(a / Math.max(1, b) * 100)}%)`,
  } : {
    bestFloor: n => `これまででいちばん先まで来た: ${n}`, allEnds: '■ すべての結末を見つけた。', allKnow: '■ 知ることは、すべて知った。', invFull: '(持ち物がいっぱい)', shopFull: '(持ちきれない)',
    dangerFight: () => `(${LB.hp}が危ない)`, logCount: n => `(${n} 行。PageUp で上へ戻れる)`, shelfCount: n => `  書架の本: ${n} 冊`, floorFell: n => `(ここで倒れたのは ${n} 回)`,
    causeAgain: n => `(この終わり方は ${n} 回目)`, setHint: '(数字か字で選ぶ。Esc で戻る)', helpSave: '　記録はこの端末のブラウザに残る。別の端末へは「記録と書架」から写せる。',
    pct: (a, b) => `(${Math.round(a / Math.max(1, b) * 100)}%)`,
  });
  // 設定画面の頁(選択肢が多いので、字のキーが足りるように頁を分ける)
  Object.assign(U, EN ? { setPageNo: (n, m) => `(page ${n}/${m})`, setNext: 'Next page of settings' } : { setPageNo: (n, m) => `(${n}/${m} 頁)`, setNext: '設定の次の頁へ' });
  // 同じサイトに複数の作品を置くので、保存の名前は作品ごとに分ける(沈書庫は saveKey なし=従来の名前)。英語版は別の記録
  const NS = (D.saveKey ? 'textrpg_' + D.saveKey : 'textrpg') + (EN ? '_en' : '');
  const SAVE_KEY = NS + '_save_v1';
  const META_KEY = NS + '_meta_v1';
  const INV_MAX = 8;
  // 鍵の品(kind:key)は持ち物の枠に数えない
  const invCount = () => S.inv.filter(id => { const it = (D.items || []).find(x => x.id === id); return !it || it.kind !== 'key'; }).length;
  // 表示名と言葉(省略時は沈書庫の言葉)
  const LB = Object.assign(EN ? { hp: 'HP', sp: 'Mind', light: 'Light', food: 'Food', luck: 'Luck', gold: 'Gold', floor: 'Floor', room: 'Room', boss: 'the guardian' }
    : { hp: '体力', sp: '精神', light: '灯り', food: '食料', luck: '運', gold: '金', floor: '階層', room: '部屋', boss: '階層の主' }, D.labels || {});
  const HIDE = new Set(D.hide || []);
  const T_EN = {
    deathTitle: '***  YOU HAVE DIED  ***', causeLabel: 'Cause', deathLine: 'You were shelved as printing No. {n}.', itemsKept: 'Your belongings were pressed between the pages.',
    shelf: 'Shelf', shelfLine: 'No. {n}', knowledge: 'Knowledge', knowledgeUnit: 'Known', terminal: 'Terminal', terminalPrompt: 'Enter a query word.', terminalCost: 1, notFound: 'No match.',
    retry: 'Try again', start: 'New run', classPrompt: 'Who are you?', descend: 'Go down', doors: 'Doors stand in a row.', remainsTag: 'Spine', starve: 'Your stomach growls. ',
    lightOut: 'The light goes out.', lastRoom: 'The chapter is nearly over.', toEnd: 'To the end of the chapter', seenNone: '(Nothing recorded about this one.)', newKnow: '[RECORD] New knowledge is etched in.',
  };
  const T = Object.assign(EN ? T_EN : {
    deathTitle: '＊＊＊　あなたは死んだ　＊＊＊', causeLabel: '死因', deathLine: 'あなたは第{n}刷として、書架に並んだ。',
    itemsKept: '持ち物は、本の頁に挟まれた。次のあなたが拾えるかもしれない。',
    shelf: '書架', shelfLine: '第{n}刷', knowledge: '知識の目録', knowledgeUnit: '知識',
    terminal: '照会端末', terminalPrompt: '照会語を入力してください。', terminalCost: 1, notFound: '該当なし。',
    retry: 'もう一度潜る', start: '新しく潜る', classPrompt: '何者として潜るか', descend: '下へ降りる',
    doors: '扉が並んでいる。', remainsTag: '背表紙', starve: '腹が鳴る。', lightOut: '灯りが、ふっと消えた。',
    lastRoom: 'この章も、残りわずか。', toEnd: '章の終わりまで', seenNone: '(記録にない相手だ)',
    newKnow: '【記録】新たな知識が刻まれた。',
  }, D.terms || {});
  const DEATHWORD = () => T.deathWord || (EN ? (T.causeLabel === T_EN.causeLabel ? U.deaths : U.badEnd) : (T.causeLabel === '死因' ? U.deaths : U.badEnd));
  const TICK = D.tick || { food: 1, light: 1 };
  const VARS = D.vars || [];

  const $out = document.getElementById('out');
  const $status = document.getElementById('status');
  let $promptIn = document.getElementById('prompt-in');
  let $promptPath = document.getElementById('prompt-path');
  document.getElementById('bar-title').textContent = D.title + (D.subtitle ? (EN ? ' - ' : ' ― ') + D.subtitle : '');
  document.title = D.title;

  const byId = (list, id) => (list || []).find(x => x.id === id);
  const arr = v => (v == null ? [] : Array.isArray(v) ? v : [v]);
  const stName = k => (D.stats && D.stats[k]) || k;

  // ---------- 保存 ----------
  let storeWarned = false;
  function store(key, val) { try { if (val == null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(val)); } catch (e) { if (!storeWarned) { storeWarned = true; setTimeout(() => { try { note(U.storeFail); } catch (x) { } }, 0); } } }
  function load(key) { try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  let M = load(META_KEY) || {};
  const CFG0 = { theme: 'dos', scan: true, glow: true, flash: true, tick: true, vib: false, odds: true, marks: true, preview: true, confirmRed: false, lh: 0, font: 'dot', contrast: false, music: 10, sfxv: 10, art: true, tapSkip: true, blink: true, artQuick: false, pause: true, keepLog: false, compact: false, hideFoot: false, wide: false, stick: true, follow: true, tickPitch: 1 };
  const STAT0 = { rooms: 0, kills: 0, turns: 0, dealt: 0, taken: 0, checksOk: 0, checksNg: 0, queries: 0, items: 0, maxRooms: 0, sec: 0, know: 0 };
  function normMeta() {
    if (!M || typeof M !== 'object') M = {};
    M.flags = M.flags || {}; M.endings = M.endings || {};
    M.deaths = M.deaths || 0; M.runs = M.runs || 0; M.best = M.best || 0;
    const c = Object.assign({}, CFG0, M.cfg || {});
    Object.keys(CFG0).forEach(k => { if (typeof c[k] !== typeof CFG0[k]) c[k] = CFG0[k]; });   // 型のちがう値(壊れた記録など)は元に戻す
    c.music = Math.max(0, Math.min(10, Math.round(c.music))); c.sfxv = Math.max(0, Math.min(10, Math.round(c.sfxv))); c.lh = Math.max(0, Math.min(2, Math.round(c.lh)));
    if (!['dos', 'green', 'amber', 'white', 'blue', 'mono'].includes(c.theme)) c.theme = 'dos';
    c.tickPitch = Math.max(0, Math.min(2, Math.round(c.tickPitch)));
    if (!['dot', 'sys'].includes(c.font)) c.font = 'dot';
    M.cfg = c;
    M.stats = Object.assign({}, STAT0, M.stats || {});
    M.stats.causes = M.stats.causes || {}; M.stats.byClass = M.stats.byClass || {};
    M.picked = M.picked || {}; M.evSeen = M.evSeen || {}; M.qhist = Array.isArray(M.qhist) ? M.qhist : []; M.qlog = M.qlog || {}; M.kills = M.kills || {};
    M.stats.floorDeaths = M.stats.floorDeaths || {};
    if (![0, 1, 2, 3].includes(M.speed || 0)) M.speed = 0;
  }
  normMeta();
  const saveMeta = () => store(META_KEY, M);
  let S = null;
  const save = () => { if (S && !S.over) store(SAVE_KEY, S); };

  // 周回をまたぐ記録の総数(data から集計)
  const ALL_META = (() => {
    const set = new Set();
    (function walk(o) {
      if (!o || typeof o !== 'object') return;
      if (o.fx && o.fx.meta) arr(o.fx.meta).forEach(m => set.add(m));
      Object.values(o).forEach(walk);
    })(D);
    (D.endings || []).forEach(e => arr(e.meta).forEach(m => set.add(m)));
    (D.enemies || []).forEach(e => arr(e.meta).forEach(m => set.add(m)));
    if (D.deathMeta) set.add(D.deathMeta);
    if (D.deathMetaFloor) D.floors.forEach((f, i) => set.add(D.deathMetaFloor + (i + 1)));
    return set;
  })();

  // ---------- 乱数(セーブに種を持たせ、読み直しで出目が変わらないようにする) ----------
  function rng() {
    if (!S) return Math.random();
    let t = (S.seed = (S.seed + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const d6 = () => 1 + Math.floor(rng() * 6);
  const pick = a => a[Math.floor(rng() * a.length)];
  function chance(stat, target) { // P(2D6+stat >= target)
    let n = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b + stat >= target) n++;
    return Math.round(n / 36 * 100);
  }

  // ---------- 音(sound.js の SND に任せる。無ければ鳴らさない) ----------
  const SNDOK = () => !!window.SND;
  const sfx = new Proxy({}, { get: (_, name) => () => { if (SNDOK()) (name === 'die' ? SND.jingle('death') : SND.sfx(name)); } });
  // 音の設定: 0=BGM+効果音 1=効果音のみ 2=音なし(前の版の「音:切」は2に読み替える)
  if (M.sound == null) M.sound = M.mute ? 2 : 0;
  if (SNDOK()) SND.setLevel(M.sound);
  function applyCfg() {
    const c = M.cfg, b = document.body;
    ['green', 'amber', 'white', 'blue', 'mono'].forEach(t => b.classList.toggle('th-' + t, c.theme === t));
    b.classList.toggle('noscan', !c.scan); b.classList.toggle('noglow', !c.glow);
    // OS の「コントラストを上げる」も、くっきりに
    b.classList.toggle('sysfont', c.font === 'sys'); b.classList.toggle('hc', !!c.contrast || !!(window.matchMedia && matchMedia('(prefers-contrast: more)').matches));
    b.classList.toggle('noblink', !c.blink); b.classList.toggle('compact', !!c.compact); b.classList.toggle('nofoot', !!c.hideFoot); b.classList.toggle('wide', !!c.wide);
    if (SNDOK() && SND.setTick) SND.setTick([-12, 0, 7][c.tickPitch]);
    document.documentElement.style.setProperty('--lh', String([1.55, 1.8, 2.05][c.lh] || 1.55));
    if (SNDOK() && SND.setVol) SND.setVol(c.music / 10, c.sfxv / 10);
  }
  applyCfg();
  function cycleSound() { M.sound = ((M.sound || 0) + 1) % 3; saveMeta(); if (SNDOK()) SND.setLevel(M.sound); }
  const SOUND_NAME = U.soundName;
  // 場面の曲: 候補を順に見て、曲がある最初のものを鳴らす
  const BG = list => { if (SNDOK()) SND.scene(list.filter(Boolean)); };
  const HAS = sc => SNDOK() && SND.has(sc);
  const flKey = () => 'floor' + (S.floor + 1);
  // 探索中の曲: 錯乱 > 体力が少ない > その階層・章の曲
  function bgField() {
    const n = S.floor + 1;
    if (!HIDE.has('sp') && S.sp <= 0 && (HAS('madness' + n) || HAS('madness'))) return BG(['madness' + n, 'madness']);
    if (!HIDE.has('hp') && S.hp <= S.maxhp / 3 && (HAS('danger' + n) || HAS('danger'))) return BG(['danger' + n, 'danger']);
    const vs = SNDOK() && SND.varScene(S.vars || {});
    BG([vs, flKey()]);
  }

  // ---------- 出力(1文字ずつ打つ。キーで早送り) ----------
  const queue = [];
  const LOG = []; let noLog = false;        // 履歴(L)。画面を開きなおしたときの再表示は記録しない
  // 読み上げソフト向け: 1文字ずつではなく、行が出きってから、まとめて伝える
  let srBuf = [], srT = 0;
  function announce(t) {
    if (!t || !String(t).trim()) return;
    srBuf.push(String(t).trim()); clearTimeout(srT);
    srT = setTimeout(() => { const el = document.getElementById('sr'); if (el) el.textContent = srBuf.slice(-12).join(' '); srBuf = []; }, 250);
  }
  let timer = null;
  let keymap = {};
  let current = null; // 持ち物画面から戻る先

  function cls() { flushSilent(); $out.innerHTML = ''; }
  // 英語版: 文の途中で手で切った改行はつなぐ(画面の幅で折り返すので、二重に切れて見えないように)。
  // 罫線・端末の行・字下げの行・空行はそのまま
  const KEEP = /^\s*([>|+\-*#\[(]|KIRI>|\d+[.:)])|^\s{2,}/;
  function joinSoft(text) {
    const out = [];
    String(text).split('\n').forEach(l => {
      const prev = out[out.length - 1];
      const soft = prev != null && prev.trim() && l.trim() && !KEEP.test(l) && !KEEP.test(prev) &&
        !/[.!?:;"'”’)\]…-]\s*$/.test(prev) && /^[a-z(]/.test(l.trim());
      if (soft) out[out.length - 1] = prev.replace(/\s+$/, '') + ' ' + l.trim();
      else out.push(l);
    });
    return out.join('\n');
  }
  function print(text, c) {
    if (EN && text != null) text = joinSoft(text);
    String(text == null ? '' : text).split('\n').forEach(line => {
      const el = document.createElement('div');
      // 枠の行(+---+ | や ┌─┐│└┘)は折り返すと崩れるので、折り返さずに幅へ収める
      const box = /^\s*([+|┌│└├┤┐┘─]|-{3,})/.test(line) && /[|│+┐┘┤]\s*$|-{3,}|─{3,}/.test(line);
      el.className = 'ln ' + (c || '') + (box ? ' box' : '');
      if (!noLog) { LOG.push({ t: line, c: c || '' }); if (LOG.length > 500) LOG.shift(); }
      $out.appendChild(el);
      queue.push({ el, text: line, pos: 0 });
    });
    pump();
  }
  function later(fn) { queue.push({ fn }); pump(); }
  // 挿絵: 走査線で描かれ、白く光って揺れる(動きを減らす設定の人には光と揺れなし)。描かれるまで文字は待つ
  const CALM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  // again: 同じ画面に戻った時(持ち物・遊び方から戻る、続きから)。音も光もなく、一度に出す
  // stick: 結末の絵は、長い文章を読む間も上に残す
  function showArt(id, again, stick, label) {
    if (!window.ART || !ART.has(id) || !M.cfg.art) return;
    // 驚かせる絵は、初めて見る時だけ閃光と揺れ。2回目からは静かに描く(周回で慣れて効かなくなるのを防ぐ)
    M.artSeen = M.artSeen || {};
    const first = !M.artSeen[id];
    const shock = ART.style(id) === 'shock' && first;
    if (!again && first) { M.artSeen[id] = 1; saveMeta(); }
    const rate = shock ? ART.rate(id) : Math.min(ART.rate(id), 3);
    // 絵の枠は、文字の行と並ぶ順番を保つために先に置く(中身は後で描く)
    const c = document.createElement('canvas'); c.className = 'art hide' + (stick ? ' stick' : ''); c.width = ART.W; c.height = ART.H; c.setAttribute('role', 'img'); c.setAttribute('aria-label', (EN ? 'illustration' : '挿絵') + (label ? (EN ? ': ' : ': ') + label : ''));
    $out.appendChild(c);
    later(() => {
      c.classList.remove('hide');
      if (again || M.cfg.artQuick) { ART.reveal(c, id, { quick: true }); if (!again && SNDOK()) SND.sfx('reveal'); $out.scrollTop = $out.scrollHeight; return; }
      if (SNDOK()) SND.sfx(shock ? 'shock' : 'reveal');
      if (shock && !CALM && M.cfg.flash) { document.body.classList.add('flash'); setTimeout(() => document.body.classList.remove('flash'), 110);
        document.getElementById('screen').classList.add('shake'); setTimeout(() => document.getElementById('screen').classList.remove('shake'), 520); }
      ART.reveal(c, id, { rate });
      $out.scrollTop = $out.scrollHeight;
    });
    if (!again && !M.cfg.artQuick) queue.push({ wait: Math.ceil(ART.H / rate) * 16 + 200 });
  }
  function pump() { if (!timer) timer = setInterval(step, 16); }
  let pinned = true, fastHold = false;
  $out.addEventListener('scroll', () => { pinned = $out.scrollHeight - $out.scrollTop - $out.clientHeight < 40; }, { passive: true });
  document.addEventListener('keydown', ev => { if (ev.key === 'Shift') fastHold = true; });
  document.addEventListener('keyup', ev => { if (ev.key === 'Shift') fastHold = false; });
  window.addEventListener('blur', () => { fastHold = false; });
  const SPEEDS = [3, 9, 99999, 1];         // 文字の速さ: 普通 / 速い / 一瞬 / ゆっくり
  const SPEED_NAME = U.speedName.concat([U.speedName4]);
  const nextSpeed = () => [1, 2, 3, 0][M.speed || 0];
  function step() {
    const slow = SPEEDS[M.speed || 0] <= 3 && !fastHold;
    let budget = fastHold ? 99999 : SPEEDS[M.speed || 0];
    while (queue.length && budget > 0) {
      const q = queue[0];
      if (q.fn) { queue.shift(); q.fn(); continue; }
      if (q.wait != null) { q.wait -= 16; if (q.wait <= 0) queue.shift(); break; }
      if (q.hold > 0) { if (!slow) q.hold = 0; else { q.hold--; break; } }
      const n = Math.min(budget, q.text.length - q.pos);
      q.el.textContent += q.text.substr(q.pos, n);
      q.pos += n; budget -= n;
      if (n && SNDOK() && q.text.trim() && M.cfg.tick) SND.tick();
      if (q.pos >= q.text.length) { queue.shift(); announce(q.text); }
      else if (slow && M.cfg.pause && /[。！？!?…]/.test(q.text.substr(q.pos - n, n))) { q.hold = 5; break; }
    }
    if (M.cfg.follow && pinned) $out.scrollTop = $out.scrollHeight;     // 自分で上へ戻して読んでいる間は、追いかけない
    if (!queue.length) { clearInterval(timer); timer = null; }
  }
  function flush() {
    let guard = 0;
    while (queue.length && guard++ < 5000) {
      const q = queue.shift();
      if (q.fn) q.fn(); else if (q.wait == null) { q.el.textContent = q.text; announce(q.text); }
    }
    if (window.ART) ART.finishAll();
    $out.scrollTop = $out.scrollHeight;
  }
  function flushSilent() { if (window.ART) ART.finishAll(); queue.length = 0; if (timer) { clearInterval(timer); timer = null; } }

  // opts: [{label, fn, c, disabled, key}]
  let optEls = [], sel = -1;
  function setSel(i) {
    optEls.forEach(e => e.classList.remove('sel'));
    sel = i;
    if (optEls[i]) { optEls[i].classList.add('sel'); optEls[i].scrollIntoView({ block: 'nearest' }); }
  }
  function menu(opts, extra) {
    later(() => {
      keymap = {}; optEls = []; sel = -1; labels = {}; menuAt = Date.now();
      // 番号は 1〜9、そのあとは命令の字(I K Q H S M L O F R)と重ならない字
      const used = new Set(opts.map(o => o.key).filter(Boolean));
      const AUTO = '123456789ABCDEGJNPTUVWXYZ'.split('').filter(x => !used.has(x));
      let ai = 0;
      print('');
      opts.forEach(o => {
        const k = o.key || AUTO[ai++] || String(ai);
        const el = document.createElement('div');
        el.className = 'ln opt ' + (o.disabled ? 'd' : (o.c || ''));
        el.setAttribute('role', 'button');
        if (o.disabled) el.setAttribute('aria-disabled', 'true'); else el.tabIndex = 0;
        const key = document.createElement('span');
        key.className = 'k';
        key.textContent = k;
        el.appendChild(key);
        el.appendChild(document.createTextNode(' ' + o.label));
        $out.appendChild(el);
        if (!o.disabled && o.fn) {
          keymap[k] = o.fn; labels[k] = o.label;
          const idx = optEls.length;
          optEls.push(el);
          el.onclick = () => choose(k);
          el.onmouseenter = () => setSel(idx);
          el.onfocus = () => setSel(idx);
        }
      });
      Object.assign(keymap, extra || {});
      $promptIn.textContent = '';
      $out.scrollTop = $out.scrollHeight;
      updateStatus();
    });
  }
  let labels = {}, menuAt = 0;
  function choose(k) {
    if (queue.length) { flush(); return; }
    const fn = keymap[k];
    if (!fn) return;
    if (Date.now() - menuAt < 120) return;              // 出た直前のキーの押しすぎで、次の画面を選ばない
    const lb = String(labels[k] || '');
    keymap = {}; optEls = []; sel = -1;
    sfx.key();
    $promptIn.textContent = k;
    print('C:\\> ' + k + (lb ? '  ' + (lb.length > 28 ? lb.slice(0, 27) + '…' : lb) : ''), 'd');
    fn();
  }
  function note(t) { const el = document.createElement('div'); el.className = 'ln d'; el.textContent = t; $out.appendChild(el); $out.scrollTop = $out.scrollHeight; }
  function setFs(d) {
    M.fs = Math.max(0.8, Math.min(1.6, Math.round(((M.fs || 1) + d) * 10) / 10));
    document.documentElement.style.setProperty('--fs', M.fs);
    saveMeta();
  }
  if (M.fs) document.documentElement.style.setProperty('--fs', M.fs);

  // どの画面でも使える命令(I 持ち物 / K 知識 / Q 照会 / H 遊び方)
  const inRun = () => S && !S.over;
  function canCmd() { return Object.keys(keymap).length > 0 && !inputMode && (!inRun() || !!current); }
  function overlay(fn) {
    const back = inRun() && current ? current : title;
    keymap = {}; optEls = [];
    sfx.key();
    cls();
    noLog = true;
    // 照会端末の曲のまま戻らないよう、戻ったら探索の曲にする(戦闘中は戦闘の画面が直す)
    fn(() => { cls(); noLog = true; back(); noLog = false; if (inRun() && !S.combat && SNDOK() && SND.playing === 'terminal') bgField(); });
  }
  const GLOBAL = {
    I: () => { if (!inRun()) return false; if (S.combat) { keymap = {}; return inventory(true); } keymap = {}; inventory(); },
    K: () => overlay(knowledge),
    Q: () => { if (!inRun() || S.combat || !(D.queries || []).length) return false; overlay(terminal); },
    H: () => overlay(help),
    L: () => overlay(backlog),
    O: () => overlay(settingsScreen),
  };
  function toggleFs() {
    const d = document, el = d.documentElement;
    try {
      const p = (d.fullscreenElement || d.webkitFullscreenElement) ? (d.exitFullscreen || d.webkitExitFullscreen).call(d) : (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
      if (p && p.catch) p.catch(() => note(U.fsFail));
    } catch (e) { note(U.fsFail); }
  }
  function handleKey(k) {
    if (inputMode) return false;
    if (k === 'PageUp' || k === 'PageDown') { $out.scrollTop += (k === 'PageUp' ? -1 : 1) * $out.clientHeight * 0.85; return true; }   // 画面を送る(文字が流れていても)
    if (k === 'Home' || k === 'End') { $out.scrollTop = k === 'Home' ? 0 : $out.scrollHeight; return true; }
    if (queue.length) { flush(); return true; }
    if (k === 'Escape' || k === 'Backspace') { if (keymap['0']) { choose('0'); return true; } return false; }   // 戻る
    if (k === ' ') { if (optEls[sel]) { optEls[sel].click(); return true; } return false; }
    if (k === 'ArrowUp' || k === 'ArrowDown') {
      if (optEls.length) setSel(sel < 0 ? (k === 'ArrowUp' ? optEls.length - 1 : 0) : (sel + (k === 'ArrowUp' ? -1 : 1) + optEls.length) % optEls.length);
      return true;
    }
    if (k === 'Enter') { if (optEls[sel]) optEls[sel].click(); else if (optEls.length) setSel(0); return true; }
    if (k.length !== 1) return false;
    k = k.toUpperCase();
    if (keymap[k]) { choose(k); return true; }
    if (k === 'M') { cycleSound(); note(U.soundNote(SOUND_NAME[M.sound])); return true; }
    if (k === 'S') { M.speed = nextSpeed(); saveMeta(); note(U.speedNote(SPEED_NAME[M.speed])); return true; }
    if (k === 'F') { toggleFs(); return true; }
    if (k === '?') k = 'H';
    if (k === '+' || k === ';' || k === '=') { setFs(0.1); return true; }
    if (k === '-') { setFs(-0.1); return true; }
    if (GLOBAL[k] && canCmd()) { if (GLOBAL[k]() !== false) return true; }
    return false;
  }
  document.addEventListener('keydown', ev => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (handleKey(ev.key)) ev.preventDefault();
  });
  $out.addEventListener('click', () => { if (queue.length && M.cfg.tapSkip) flush(); });
  // 状態表示をさわると、持ち物(スマホで I キーの代わり)
  $status.addEventListener('click', () => { if (!queue.length) handleKey('I'); });
  // 帯のボタンの名前も作品に合わせる
  const qb = document.querySelector('#foot [data-k="Q"]'), kb = document.querySelector('#foot [data-k="K"]');
  if (qb) { if (!(D.queries || []).length) qb.style.display = 'none'; else qb.textContent = 'Q ' + (T.terminalShort || (EN ? 'Query' : '照会')); }
  if (EN) { const a = document.querySelector('#foot [data-k="+"]'), b = document.querySelector('#foot [data-k="-"]'); if (a) a.textContent = 'A+'; if (b) b.textContent = 'A-'; }
  Object.entries(U.foot).forEach(([k, v]) => { const b = document.querySelector(`#foot [data-k="${k}"]`); if (b) b.textContent = v; });
  if (kb) kb.textContent = 'K ' + (T.knowledgeShort || T.knowledgeUnit);
  document.querySelectorAll('#foot [data-k]').forEach(b => b.addEventListener('click', ev => { ev.preventDefault(); handleKey(b.dataset.k); }));

  // ---------- 状態表示 ----------
  let inputMode = false;
  function wpn() { return Math.max(0, ...S.inv.map(i => byId(D.items, i)).filter(x => x && x.kind === 'weapon').map(x => x.value)); }
  function arm() { return Math.max(0, ...S.inv.map(i => byId(D.items, i)).filter(x => x && x.kind === 'armor').map(x => x.value)); }
  function knownCount() { return [...ALL_META].filter(m => M.flags[m]).length; }
  // 上の帯の右端の時計など(data の clock: {"text":"03:17","after":{"cleared_true":"03:18"}})
  function updateClock() {
    const el = document.getElementById('bar-right');
    if (!el) return;
    if (!D.clock) { el.textContent = S && !S.over && S.st ? fmtTime(S.st.sec) : ''; return; }   // 時計のない作品は、今回の遊んだ時間
    let t = D.clock.text || '';
    Object.entries(D.clock.after || {}).forEach(([m, v]) => { if (M.flags[m]) t = v; });
    el.textContent = t;
  }
  function updateStatus() {
    updateClock();
    if (!S || S.over) { $status.innerHTML = `<span class="st d">${DEATHWORD()} ${M.deaths}${U.times}</span><span class="st d">${T.knowledgeUnit} ${knownCount()}/${ALL_META.size}</span>`; $promptPath.textContent = 'C:\\>'; document.title = D.title; return; }
    const F = D.floors[S.floor];
    const bar = (n, max, c) => {
      const w = 6, f = Math.max(0, Math.min(w, Math.ceil(n / max * w)));
      return `<span class="bar ${c}">${'■'.repeat(f)}</span><span class="bar d">${'□'.repeat(w - f)}</span>`;
    };
    const num = (n, warn, c) => `<span class="${n <= warn ? 'low' : (c || 'w')}">${n}${n <= warn ? '!' : ''}</span>`;
    const st = Object.keys(D.stats).map(k => stName(k) + '<span class="w">' + S.stats[k] + '</span>').join(' ');
    const hpc = S.hp <= S.maxhp / 3 ? 'r' : 'g';
    const sh = k => !HIDE.has(k);
    const vars = VARS.filter(v => v.show !== false).map(v => `<span class="st">${v.name}${bar(S.vars[v.id] || 0, v.max || 10, v.c || 'm')}${S.vars[v.id] || 0}</span>`).join('');
    const hasW = D.items.some(i => i.kind === 'weapon' || i.kind === 'armor');
    $status.innerHTML =
      `<div><span class="st c">${F ? F.name : ''}</span><span class="st">${LB.room} ${Math.min(S.room, F ? F.rooms : 0)}/${F ? F.rooms : 0}</span><span class="st d">${S.className}</span></div>` +
      `<div>` + (sh('hp') ? `<span class="st">${LB.hp}${bar(S.hp, S.maxhp, hpc)}${num(S.hp, Math.floor(S.maxhp / 3))}/${S.maxhp}</span>` : '') +
      (sh('sp') ? `<span class="st">${LB.sp}${bar(S.sp, S.maxsp, 'm')}${num(S.sp, 3)}/${S.maxsp}</span>` : '') + `</div>` +
      (vars ? `<div>${vars}</div>` : '') +
      `<div>` + (sh('light') ? `<span class="st">${LB.light} ${num(S.light, 3)}</span>` : '') + (sh('food') ? `<span class="st">${LB.food} ${num(S.food, 1)}</span>` : '') +
      (sh('luck') ? `<span class="st">${LB.luck} ${num(S.luck, 0)}</span>` : '') + (sh('gold') ? `<span class="st">${LB.gold} ${num(S.gold, -1, 'y')}</span>` : '') +
      `<span class="st">${st}</span>` + (hasW ? `<span class="st">${U.wpn}${wpn()} ${U.arm}${arm()}</span>` : '') + `<span class="st">${U.inv} ${invCount()}/${INV_MAX}</span>` +
      (sh('sp') && S.sp <= 0 ? `<span class="st m">${T.madState || U.madState}</span>` : '') + (sh('light') && S.light <= 0 ? `<span class="st r">${T.darkState || U.darkState}</span>` : '') +
      (sh('food') && S.food <= 0 ? `<span class="st r">${T.starveState || U.starveState}</span>` : '') + '</div>';
    $promptPath.textContent = 'C:\\B' + (S.floor + 1) + '\\R' + Math.min(S.room, F ? F.rooms : 0) + '>';
    // 体力が減ったら赤く、増えたら緑に光らせる(同じ周の中だけ)
    if (prevSt && prevSt.seed === S.seed) {
      const cls2 = S.hp < prevSt.hp ? 'hurt' : S.hp > prevSt.hp ? 'healed' : '';
      if (cls2) { $status.classList.remove('hurt', 'healed'); void $status.offsetWidth; $status.classList.add(cls2); setTimeout(() => $status.classList.remove(cls2), 600); }
      if (S.hp < prevSt.hp && M.cfg.vib && navigator.vibrate) { try { navigator.vibrate(60); } catch (e) { } }
      if (S.hp < prevSt.hp && !HIDE.has('hp')) announce(`${LB.hp} ${S.hp}/${S.maxhp}`);
    }
    prevSt = { seed: S.seed, hp: S.hp };
    $status.querySelectorAll('.st').forEach(sp => { const t = sp.textContent; const k = ['hp', 'sp', 'light', 'food', 'luck', 'gold'].find(x => LB[x] && t.startsWith(LB[x])); if (k && U.tip[k]) sp.title = U.tip[k](); });
    document.title = (F ? F.name + ' | ' : '') + D.title;
  }
  let prevSt = null;

  // 通算と今回の記録を数える
  function bump(k, n) {
    n = n == null ? 1 : n;
    if (S && !S.over) { S.st = S.st || {}; S.st[k] = (S.st[k] || 0) + n; }
    M.stats[k] = (M.stats[k] || 0) + n;
  }
  const fmtTime = s => { s = Math.floor(s || 0); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${m}:${String(s % 60).padStart(2, '0')}`; };
  // 遊んでいる時間(画面が見えている間だけ数える)
  setInterval(() => { if (!document.hidden && S && !S.over) { S.st = S.st || {}; S.st.sec = (S.st.sec || 0) + 1; M.stats.sec = (M.stats.sec || 0) + 1; } }, 1000);

  // ---------- 条件 ----------
  function meets(r) {
    if (!r) return true;
    if (r.flag && !arr(r.flag).every(f => S.flags[f])) return false;
    if (r.noflag && arr(r.noflag).some(f => S.flags[f])) return false;
    if (r.meta && !arr(r.meta).every(f => M.flags[f])) return false;
    if (r.nometa && arr(r.nometa).some(f => M.flags[f])) return false;
    if (r.item && !arr(r.item).every(i => S.inv.includes(i))) return false;
    if (r.noitem && arr(r.noitem).some(i => S.inv.includes(i))) return false;
    if (r.gold && S.gold < r.gold) return false;
    if (r.var && !Object.entries(r.var).every(([k, n]) => (S.vars[k] || 0) >= n)) return false;
    if (r.varmax && !Object.entries(r.varmax).every(([k, n]) => (S.vars[k] || 0) <= n)) return false;
    return true;
  }

  // ---------- 効果 ----------
  function addItem(id) {
    const it = byId(D.items, id);
    if (!it) return;
    if (it.kind !== 'key' && invCount() >= INV_MAX) { print(U.notCarry(it.name) + ` ${invCount()}/${INV_MAX}`, 'd'); return; }
    S.inv.push(id);
    bump('items');
    print(U.got(it.name), 'c');
    later(sfx.item);
  }
  function loseItem(id) {
    const i = S.inv.indexOf(id);
    if (i < 0) return;
    S.inv.splice(i, 1);
    const it = byId(D.items, id);
    print(U.lost(it ? it.name : id), 'r');
    later(sfx.lose);
  }
  function gainMeta(m) {
    arr(m).forEach(f => {
      if (M.flags[f]) return;
      M.flags[f] = true;
      if (S) { S.st = S.st || {}; S.st.know = (S.st.know || 0) + 1; }
      saveMeta();
      later(sfx.meta);
      print(`${T.newKnow}(${T.knowledgeUnit} ${knownCount()}/${ALL_META.size})`, 'y');
    });
  }
  const LABEL = Object.assign({}, LB, { maxhp: U.maxPfx + LB.hp });
  function applyFx(fx) {
    fx = fx || {};
    const parts = [];
    ['maxhp', 'hp', 'sp', 'light', 'food', 'luck', 'gold'].forEach(k => {
      if (!fx[k]) return;
      S[k] = S[k] + fx[k];
      if (k === 'maxhp') { S.maxhp = Math.max(1, S.maxhp); S.hp = Math.min(S.hp, S.maxhp); }
      if (k === 'hp') S.hp = Math.min(S.hp, S.maxhp);
      if (k === 'sp') S.sp = Math.max(0, Math.min(S.sp, S.maxsp));
      if (['light', 'food', 'luck', 'gold'].includes(k)) S[k] = Math.max(0, S[k]);
      if (!HIDE.has(k)) parts.push(`${LABEL[k]} ${fx[k] > 0 ? '+' : ''}${fx[k]}`);
    });
    // 変数(好感度など)。隠しの変数は増減を見せない
    if (fx.var) Object.entries(fx.var).forEach(([k, n]) => {
      const v = VARS.find(x => x.id === k) || { id: k, name: k, max: 10 };
      S.vars[k] = Math.max(0, Math.min(v.max || 10, (S.vars[k] || 0) + n));
      const mk = v.mark !== undefined ? v.mark : '♥';
      if (v.show !== false && n) { parts.push(`${v.name} ${mk}${n > 0 ? '+' : ''}${n}`); if (mk) later(n > 0 ? sfx.heart : sfx.heartDown); }
    });
    if (fx.stat) Object.entries(fx.stat).forEach(([k, n]) => { S.stats[k] = Math.max(0, (S.stats[k] || 0) + n); parts.push(`${stName(k)} ${n > 0 ? '+' : ''}${n}`); });
    if (parts.length) {
      const bad = ['hp', 'sp', 'light', 'food', 'luck', 'gold', 'maxhp'].some(k => fx[k] < 0) || Object.values(fx.var || {}).some(n => n < 0);
      print('  ' + parts.join('  '), bad ? 'r' : 'g');
      later(bad ? sfx.hit : sfx.ok);
    }
    arr(fx.lose).forEach(loseItem);
    arr(fx.item).forEach(addItem);
    arr(fx.flag).forEach(f => { S.flags[f] = true; });
    if (fx.meta) gainMeta(fx.meta);
    if (fx.skipRooms) {
      const F = D.floors[S.floor];
      const pinned = (F.pool || []).some(id => { const e = byId(D.events, id); return e && e.pin === 'last' && !(e.once && S.used[e.id]) && meets(e.require); });
      S.room = Math.min(F.rooms - (pinned ? 1 : 0), S.room + fx.skipRooms);
    }
  }
  // 効果のあとの行き先
  function after(fx) {
    fx = fx || {};
    if (fx.death) return die(fx.death);
    if (S.hp <= 0) return die(T.hpDeath || S.lastHurt || U.deepWound);
    if (fx.ending) return ending(fx.ending);
    if (fx.fight) return startCombat(fx.fight, { next: fx.next || null });
    if (fx.next) return runEvent(fx.next, true);
    return null;
  }

  // ---------- 画面: タイトル ----------
  function boot() {
    cls();
    print('MEMORY TEST : 640K OK', 'd');
    print('C:\\> ' + (D.exe || 'RPG.EXE'), 'd');
    print('');
    title(true);
  }
  function title(keep) {
    BG(['title']);
    S = load(SAVE_KEY);
    const hasSave = !!S;
    const sv = S;
    if (S) S = null;
    keymap = {};
    if (keep !== true) cls();
    const rule = EN ? '='.repeat(D.title.length + 8) : '＝'.repeat([...D.title].length + 4);
    print(rule, 'c');
    print((EN ? '    ' : '　　') + D.title, 'big');
    print(rule, 'c');
    if (D.subtitle) print('  ' + D.subtitle, 'd');
    print('');
    if (M.deaths || M.runs) print(`  ${DEATHWORD()} ${M.deaths}${U.times} / ${U.furthest} ${D.floors[Math.max(0, M.best - 1)].name} / ${T.knowledgeUnit} ${knownCount()}/${ALL_META.size}` + ((D.endings || []).length ? ' / ' + U.endingsN(Object.keys(M.endings).filter(id => byId(D.endings, id)).length, D.endings.length) : ''), 'd');
    if (M.lastPlay) print(U.lastPlay(M.lastPlay, fmtTime(M.stats.sec)) + U.classesOpen(D.classes.filter(c => !c.unlock || M.flags[c.unlock]).length, D.classes.length), 'd');
    try { if (sv) print(U.contInfo(sv.className, (D.floors[sv.floor] || {}).name || '', `${LB.room} ${sv.room}`, HIDE.has('hp') ? '' : `${LB.hp} ${sv.hp}/${sv.maxhp}`), 'g'); } catch (e) { }
    if ((D.endings || []).length && D.endings.every(e => M.endings[e.id])) print('  ' + U.allEnds, 'y');
    print('  ' + U.tipLbl + U.tips[Math.floor(Math.random() * U.tips.length)], 'd');
    if (SNDOK() && M.sound < 2 && SND.peek().state !== 'running') print('  ' + U.soundHint, 'd');
    menu([
      { label: hasSave ? U.cont : T.start, fn: hasSave ? resume : newGame, c: 'w' },
      hasSave ? { label: T.start + U.contLost, fn: () => { print(''); print(U.newAsk, 'r'); menu([{ label: U.newYes, fn: newGame, c: 'r' }, { label: U.back, fn: title, key: '0' }]); } } : { label: U.cont, disabled: true },
      { label: T.knowledge, fn: () => overlay(knowledge) },
      { label: U.recordsAnd + T.shelf, fn: records },
      { label: U.howTo, fn: () => overlay(help) },
      { label: U.settings, fn: () => overlay(settingsScreen) },
      ...((window.GAME_DATA_EN && window.GAME_DATA) ? [{ label: U.langSwitch, fn: switchLang, c: 'c' }] : []),
    ]);
    current = null;
    updateStatus();
  }

  function help(back) {
    cls();
    print(EN ? '[ How to play ]' : '■ 遊び方', 'w');
    const common = EN ? [
      'Press a number key or tap a line to choose. Arrow keys + Enter also work.',
      'While text is printing, press any key (or tap) to skip ahead.',
      '',
      '[ Commands, anywhere ] (also the buttons at the bottom)',
      `  I Items / K ${T.knowledge}` + ((D.queries || []).length ? ` / Q ${T.terminal}` : ''),
      '  S Text speed / + - Text size',
      '  M Sound (BGM + SFX -> SFX only -> Silent)',
      '  L Log (read the text again) / O Settings / F Full screen',
      '  Esc or Backspace: back  /  PageUp PageDown: scroll  /  ? Help',
      '  Hold Shift to rush the text. Tap the status area for your items.',
      ...U.helpMarks, U.helpStats(Object.keys(D.stats || {}).map(stName).join(' ')), U.helpSave, '  ' + U.version,
      '',
    ] : [
      '数字キーか、行をタップして選ぶ。↑↓とEnterでも選べる。',
      '文字が流れている間は、何かキー(タップ)で早送り。',
      '',
      '【どこでも使える命令】(下の帯のボタンでも可)',
      `　I 持ち物 / K ${T.knowledge}` + ((D.queries || []).length ? ` / Q ${T.terminal}` : ''),
      '　S 文字の速さ / ＋− 文字の大きさ',
      '　M 音(BGM+効果音 → 効果音のみ → 音なし)',
      '　L 履歴(出た文を読み返す) / O 設定 / F 全画面',
      '　Esc・Backspace 戻る / PageUp・PageDown 画面を送る / ? 遊び方',
      '　Shift を押している間は、文字を早送り。状態表示をさわると持ち物。',
      ...U.helpMarks, U.helpStats(Object.keys(D.stats || {}).map(stName).join(' ')), U.helpSave, '　' + U.version,
      '',
    ];
    if (D.help) { print(common.concat(D.help).join('\n')); return menu([{ label: U.back, fn: back, key: '0' }]); }
    if (EN) {
      print(common.concat([
        '- Each room you enter costs 1 Food and 1 Light. With no food your HP',
        '  drains; with no light you cannot see what lies behind the doors.',
        '- Checks: 2D6 + stat must reach the target. The odds are shown on the',
        '  choice. On a failure you may spend Luck to roll again. Red checks',
        '  cannot be rerolled.',
        '- At 0 Mind you are confused: a choice may do something else.',
        '  In combat, mind damage beyond 0 hurts your HP.',
        '- Enemies repeat their moves in a fixed order. Read the signs.',
        '  Moves you have seen are recorded and shown ahead next time.',
        '- The terminal accepts words you have read in the stacks.',
        '  Each query costs 1 Light.',
        '- When you die you lose everything, but what you learned remains.',
        '  Where you died, a book of the previous you will wait.',
      ]).join('\n'));
      return menu([{ label: U.back, fn: back, key: '0' }]);
    }
    print(common.concat([
      '・部屋を進むたび、食料と灯りが1ずつ減る。',
      '　食料が尽きると体力が削れ、灯りが尽きると',
      '　扉の先が見えなくなる。',
      '・判定は 2D6+能力値 が目標以上で成功。',
      '　成功率は選択肢に出る。失敗したら「運」を',
      '　払って振り直せる。赤い判定は振り直せない。',
      '・精神が0になると錯乱し、選んだものと違う',
      '　行動をとることがある。戦闘では体力が削れる。',
      '・敵の行動は決まった順番で繰り返す。予兆を読め。',
      '　一度見た行動は記録され、次から先読みできる。',
      '・照会端末には、書庫で見た言葉を打ちこめる。',
      '　灯りを1使う。何が返ってくるかは、打つまで分からない。',
      '・死ねばすべて失う。だが、知ったことは記録に残る。',
      '　死んだ階層には、前のあなたの本が残る。',
    ]).join('\n'));
    menu([{ label: U.back, fn: back, key: '0' }]);
  }

  // 知識の目録: 周回をまたいで残った記録
  function knowledge(back) {
    print((EN ? '[ ' : '■ ') + T.knowledge + (EN ? ' ]' : ''), 'w');
    print(U.youKnow(knownCount(), ALL_META.size), 'y');
    print(U.knowBar(knownCount(), ALL_META.size) + U.pct(knownCount(), ALL_META.size), 'y');
    if (knownCount() === ALL_META.size) print(U.allKnow, 'y');
    print('');
    const info = D.metaInfo || {};
    [...ALL_META].filter(m => M.flags[m]).forEach(m => print((EN ? '* ' : '■ ') + (info[m] || m), 'c'));
    const unknown = ALL_META.size - knownCount();
    if (unknown) print(U.unknown(unknown), 'd');
    if ((D.endings || []).length) print('  ' + U.endingsN(Object.keys(M.endings).filter(id => byId(D.endings, id)).length, D.endings.length), 'd');
    const qw = Object.keys(M.qlog || {});
    if (qw.length) { print(''); print(U.qWords, 'w'); print('  ' + qw.join(EN ? ', ' : '、'), 'g'); }
    const seen = Object.keys(M.seen || {});
    if (seen.length) {
      print('');
      print((EN ? '[ ' : '■ ') + U.readFoes + (EN ? ' ]' : ''), 'w');
      D.enemies.forEach(e => {
        const s = (M.seen || {})[e.id];
        if (!s) return;
        const n = e.pattern.filter((p, i) => s[i]).length;
        print(`  ${e.name}  ${U.moves(n, e.pattern.length)}${n === e.pattern.length ? U.allMoves : ''}${(M.kills || {})[e.id] ? U.kills(M.kills[e.id]) : ''}`, n === e.pattern.length ? 'g' : '');
        e.pattern.forEach((pt, i) => { if (s[i]) print(`    ${EN ? '-' : '・'}${pt.tell}(${(U.intent || {})[pt.intent] || pt.intent || ''})`, 'd'); });
      });
    }
    if ((D.enemies || []).length) { const un = D.enemies.filter(e => !(M.seen || {})[e.id]).length; if (un) print(U.unmet(un), 'd'); }
    const ek = (D.endings || []).filter(e => M.endings[e.id]);
    if (ek.length) { print(''); print(U.endKnown, 'w'); ek.forEach(e => print('  ' + e.name, 'y')); }
    menu([{ label: U.back, fn: back, key: '0' }]);
  }

  // 照会端末: 言葉を打ちこむ(data の queries)
  // 空白・かぎかっこ・句読点(英語の . , ! も)を除く。「?」だけの入力はヘルプなので残す
  const norm = s => (String(s || '').trim() === '?' ? '?' : String(s || '').normalize('NFKC').replace(/[\s「」『』"'“”、。.,!]/g, ''))
    .replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)).toUpperCase();
  function ask(label, cb, opt) {
    opt = opt || {};
    inputMode = true;
    const $p = document.getElementById('prompt');
    const keep = $p.innerHTML;
    $p.innerHTML = '';
    const lab = document.createElement('span'); lab.textContent = label;
    const inp = document.createElement('input');
    inp.id = 'cmd'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.maxLength = opt.max || 24;
    inp.setAttribute('autocapitalize', 'off'); inp.setAttribute('enterkeyhint', 'go'); inp.setAttribute('aria-label', label);
    const hist = opt.hist || []; let hi = hist.length;
    $p.appendChild(lab); $p.appendChild(inp);
    const done = v => { inputMode = false; $p.innerHTML = keep; rebindPrompt(); cb(v); };
    inp.addEventListener('keydown', ev => {
      ev.stopPropagation();
      if (ev.key === 'Enter') { ev.preventDefault(); done(inp.value); }
      if (ev.key === 'Escape') { ev.preventDefault(); done(null); }
      if ((ev.key === 'ArrowUp' || ev.key === 'ArrowDown') && hist.length) {
        ev.preventDefault(); hi = Math.max(0, Math.min(hist.length, hi + (ev.key === 'ArrowUp' ? -1 : 1))); inp.value = hist[hi] || '';
      }
    });
    setTimeout(() => inp.focus(), 0);
  }
  function rebindPrompt() {
    // ask() が書き換えた行の要素を取り直す
    $promptIn = document.getElementById('prompt-in');
    $promptPath = document.getElementById('prompt-path');
  }
  function terminal(back) {
    sfx.terminal();
    if (HAS('terminal')) BG(['terminal']);
    print('━━━━ ' + T.terminal + ' ━━━━', 'g');
    print('> ' + T.terminalPrompt + (T.terminalCost ? `(${LB.light}${T.terminalCost})` : ''), 'g');
    print(U.emptyQuit, 'd');
    if (T.terminalCost && !HIDE.has('light')) print(U.qLeft(LB.light, S.light, T.terminalCost), 'd');
    print(U.termHint(), 'd');
    if (Object.keys(M.qlog).length) print(U.qKnown(Object.keys(M.qlog).length), 'd');
    later(() => {
      if (T.terminalCost && S.light < T.terminalCost) { print(U.notEnough(LB.light), 'r'); return menu([{ label: U.back, fn: back, key: '0' }]); }
      ask(U.ask, v => {
        const w = norm(v);
        if (!w) return back();
        print(U.query + v.trim(), 'w');
        M.qhist = M.qhist.filter(x => x !== v.trim()).concat([v.trim()]).slice(-20);
        if (M.qlog[w]) print(U.asked, 'd');
        const free = ['HELP', '?', 'へるぷ', 'CLS'];
        if (!free.includes(w)) { S.light = Math.max(0, S.light - (T.terminalCost || 0)); bump('queries'); }
        if (w === 'CLS') { cls(); return terminal(back); }
        const q = (D.queries || []).find(x => arr(x.words).some(t => norm(t) === w));
        const r = q && (q.answers || []).find(a => meets(a.need));
        if (!r) {
          print('> ' + T.notFound, 'g'); later(sfx.ng);
        } else {
          const txt = String(r.text).replace(/\{deaths\}/g, M.deaths).replace(/\{runs\}/g, M.runs).replace(/\{know\}/g, knownCount());
          print(txt, 'g');
          if (!['HELP', '?', 'へるぷ'].includes(w)) M.qlog[w] = 1;
          const key = '__q_' + (arr(q.words)[0]) + '_' + q.answers.indexOf(r);
          if (r.fx && !S.flags[key]) { S.flags[key] = true; applyFx(r.fx); }
          later(sfx.ok);
        }
        save(); saveMeta();
        menu([{ label: U.again, fn: () => { cls(); terminal(back); } }, { label: U.back, fn: back, key: '0' }]);
      }, { hist: M.qhist });
    });
  }

  // 記録と書架(死んだ自分たちの本)
  function records() {
    cls();
    print(U.records, 'w');
    print(`  ${U.playedTimes} ${M.runs}  ${DEATHWORD()} ${M.deaths}  ${U.furthest} ${D.floors[Math.max(0, M.best - 1)].name}`);
    print(`  ${T.knowledgeUnit} ${knownCount()}/${ALL_META.size}`, 'y');
    const ends = (D.endings || []).map(e => (M.endings[e.id] ? (EN ? '* ' : '■ ') + e.name : (EN ? '[ ] ???' : '□ ？？？'))).join('\n  ');
    print(U.endingsLbl + U.pct(Object.keys(M.endings).filter(id => byId(D.endings, id)).length, (D.endings || []).length) + '\n  ' + ends);
    print(U.shelfCount((M.shelf || []).length), 'br');
    const st = Object.assign({}, M.stats, { time: fmtTime(M.stats.sec) });
    print('');
    print(U.statsTitle, 'w');
    print(U.statsLine(st));
    print(U.statsLine2(st));
    print(U.avgRooms((M.stats.rooms / Math.max(1, M.runs)).toFixed(1)) + U.checkRate(Math.round(M.stats.checksOk / Math.max(1, M.stats.checksOk + M.stats.checksNg) * 100)));
    const fd = M.stats.floorDeaths || {};
    if (Object.keys(fd).length) print(U.floorDeaths() + D.floors.map((f, i) => fd[i + 1] ? `${f.name} ${fd[i + 1]}` : '').filter(Boolean).join(EN ? ', ' : '、'), 'r');
    const causes = Object.entries(M.stats.causes || {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (causes.length) { print(''); print(U.causesTitle, 'w'); causes.forEach(([k, n]) => print(`  ${n}${U.times}  ${k}`, 'r')); }
    const bc = M.stats.byClass || {};
    if (Object.keys(bc).length) {
      print(''); print(U.classTitle, 'w');
      D.classes.forEach(c => { const x = bc[c.id]; if (x) print(U.classLine(c.name, x.runs || 0, x.deaths || 0, (D.floors[Math.max(0, (x.best || 1) - 1)] || {}).name || ''), 'c'); });
    }
    const all = (M.shelf || []).slice().reverse(), shelf = showAllShelf ? all : all.slice(0, 10);
    if (shelf.length) {
      print('');
      print((EN ? '[ ' : '■ ') + T.shelf + U.newest + (EN ? ' ]' : ''), 'w');
      shelf.forEach(b => print(`  ${T.shelfLine.replace('{n}', b.n)}  ${b.cls}  ${(D.floors[b.floor - 1] || {}).name || ''}  ${b.cause}`, 'br'));
      if (all.length > shelf.length) print('  ' + U.shelfMore(all.length - shelf.length), 'd');
    }
    const undo = load(NS + '_undo');
    let size = 0; try { size = ((localStorage.getItem(META_KEY) || '').length + (localStorage.getItem(SAVE_KEY) || '').length) / 1024; } catch (e) { }
    print(U.verLine(U.version, size.toFixed(1)), 'd');
    const auto = load(NS + '_auto');
    menu([
      ...(all.length > 10 && !showAllShelf ? [{ label: U.shelfAll, fn: () => { showAllShelf = true; records(); } }] : []),
      { label: U.exportFile, fn: exportFile },
      { label: U.export, fn: exportSave },
      { label: U.importFile, fn: importFile },
      { label: U.importPaste, fn: importSave },
      ...(undo ? [{ label: U.undoImport, fn: undoImport, c: 'y' }] : []),
      ...(auto ? [{ label: U.autoRestore, fn: () => { store(NS + '_undo', { M, S: load(SAVE_KEY) }); M = auto.M || {}; normMeta(); saveMeta(); store(SAVE_KEY, auto.S || null); applyCfg(); print(U.restored, 'g'); menu([{ label: U.back, fn: records, key: '0' }]); } }] : []),
      { label: U.wipe, fn: wipe, c: 'r' },
      { label: U.back, fn: () => { showAllShelf = false; title(); }, key: '0' },
    ]);
  }
  let showAllShelf = false;
  const backupCode = () => btoa(unescape(encodeURIComponent(JSON.stringify({ game: D.saveKey || 'shizumi', lang: LANG, M, S: load(SAVE_KEY) }))));
  // 記録をファイルに書き出す(コピーが使えない端末でも残せる)
  function exportFile() {
    const d = new Date(), stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    const name = `${(D.saveKey || 'shizumi')}_${LANG}_${stamp}.txt`;
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([backupCode()], { type: 'text/plain' })); a.download = name;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      print(U.fileSaved(name), 'g');
    } catch (e) { print(U.importFail, 'r'); }
    menu([{ label: U.back, fn: records, key: '0' }]);
  }
  function importFile() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.txt,text/plain';
    inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { cls(); importCode(String(r.result || '')); }; r.readAsText(f); };
    inp.click();
    menu([{ label: U.back, fn: records, key: '0' }]);
  }
  function undoImport() {
    const u = load(NS + '_undo');
    if (u) { M = u.M || {}; normMeta(); saveMeta(); store(SAVE_KEY, u.S || null); store(NS + '_undo', null); applyCfg(); print(U.undone, 'g'); }
    menu([{ label: U.back, fn: records, key: '0' }]);
  }
  function exportSave() {
    const code = backupCode();
    try { navigator.clipboard && navigator.clipboard.writeText(code); } catch (e) { }
    print(U.exportNote, 'w');
    print(code, 'd');
    menu([{ label: U.back, fn: records, key: '0' }]);
  }
  // 貼り付けは、ブラウザの窓(prompt)ではなく、画面の入力欄で(アプリの中の画面でも使える)
  function importSave() {
    print(U.importAsk, 'w');
    later(() => ask('> ', v => { if (!v || !v.trim()) return records(); importCode(v); }, { max: 2000000 }));
  }
  function importCode(code) {
    try {
      const o = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
      const obj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
      const count = v => Number.isSafeInteger(v) && v >= 0;
      const m = o && o.M, s = o && o.S;
      const shelfOK = b => obj(b) && count(b.n) && typeof b.cls === 'string' && count(b.floor) && b.floor <= D.floors.length && typeof b.cause === 'string';
      const validMeta = obj(m) && obj(m.flags) && obj(m.endings) && count(m.deaths) && count(m.runs) && count(m.best) && m.best <= D.floors.length &&
        (!m.shelf || (Array.isArray(m.shelf) && m.shelf.every(shelfOK))) &&
        (!m.lastDeath || (obj(m.lastDeath) && count(m.lastDeath.floor) && m.lastDeath.floor < D.floors.length &&
          typeof m.lastDeath.cls === 'string' && typeof m.lastDeath.cause === 'string' && Array.isArray(m.lastDeath.items))) &&
        (!m.seen || (obj(m.seen) && Object.values(m.seen).every(Array.isArray))) && (!m.artSeen || obj(m.artSeen));
      const validRun = s == null || (obj(s) && D.classes.some(c => c.id === s.cls && c.name === s.className) && count(s.floor) && s.floor < D.floors.length &&
        count(s.room) && count(s.rooms) && Array.isArray(s.inv) && s.inv.every(id => !!byId(D.items, id)) &&
        obj(s.stats) && Object.values(s.stats).every(Number.isFinite) && obj(s.flags) && obj(s.used) &&
        (s.doors == null || (Array.isArray(s.doors) && s.doors.every(d => obj(d) && ['event', 'fight', 'remains'].includes(d.t) &&
          (d.t === 'event' ? !!byId(D.events, d.id) : d.t === 'fight' ? !!byId(D.enemies, d.id) : true)))) &&
        (s.combat == null || (obj(s.combat) && !!byId(D.enemies, s.combat.id) && Number.isFinite(s.combat.hp) && count(s.combat.idx))) &&
        ['hp', 'maxhp', 'sp', 'maxsp', 'luck', 'light', 'food', 'gold'].every(k => Number.isFinite(s[k])) &&
        (s.vars == null || obj(s.vars)) && !s.over);
      if (o.game !== undefined && o.game !== (D.saveKey || 'shizumi')) throw Object.assign(new Error('game'), { why: U.wrongGame });
      if (o.lang !== undefined && o.lang !== LANG) throw Object.assign(new Error('lang'), { why: U.wrongLang });
      if (!validMeta || !validRun) throw new Error('Invalid backup');
      store(NS + '_undo', { M, S: load(SAVE_KEY) });          // 取り消せるように、前の記録を取っておく
      M = m; normMeta(); saveMeta(); store(SAVE_KEY, s || null); applyCfg();
      print(U.imported + ' ' + U.impSum(M.deaths, knownCount()), 'g');
    } catch (e) { print((e && e.why) || U.importFail, 'r'); }
    menu([{ label: U.back, fn: records, key: '0' }]);
  }
  function wipe() {
    print(U.wipeAsk, 'r');
    later(() => ask('> ', a => {
      if (a && a.trim().toUpperCase() === 'YES') {
        const cfg = M.cfg;                                   // 画面と音の設定は残す
        store(NS + '_undo', { M, S: load(SAVE_KEY) });
        store(META_KEY, null); store(SAVE_KEY, null); M = { flags: {}, endings: {}, deaths: 0, runs: 0, best: 0, cfg }; normMeta(); saveMeta(); print(U.wiped, 'r');
      }
      menu([{ label: U.back, fn: title, key: '0' }]);
    }, { max: 8 }));
  }

  // ---------- 開始 ----------
  function newGame() {
    store(SAVE_KEY, null);
    cls();
    // intro の各行は文字列か {"text":..,"meta":..}(その記録がある時だけ出す)/{"text":..,"nometa":..}(無い時だけ)
    // {n} は今回が何回目か
    const fill = t => String(t).replace(/\{n\}/g, M.runs + 1);
    const lines = (D.intro || []).filter(l => typeof l === 'string' || !((l.meta && !M.flags[l.meta]) || (l.nometa && M.flags[l.nometa])));
    // 英語版は、行をまたいで切れた文をつなぐため、色の無い行はまとめて出す
    if (EN) {
      let buf = [];
      const flushBuf = () => { if (buf.length) print(buf.join('\n')); buf = []; };
      lines.forEach(l => { if (typeof l === 'string' || !l.c) buf.push(fill(typeof l === 'string' ? l : l.text)); else { flushBuf(); print(fill(l.text), l.c); } });
      flushBuf();
    } else lines.forEach(l => typeof l === 'string' ? print(fill(l)) : print(fill(l.text), l.c || ''));
    print('');
    print((EN ? '[ ' : '■ ') + T.classPrompt + (EN ? ' ]' : ''), 'w');
    const opts = D.classes.map(c => {
      const open = !c.unlock || M.flags[c.unlock];
      return open
        ? { label: EN
            ? `${c.name}: ` + Object.keys(D.stats).map(k => `${stName(k)} ${c.stats[k]}`).concat(['hp', 'sp', 'luck'].filter(k => !HIDE.has(k)).map(k => `${LB[k]} ${c[k]}`)).join(', ')
            : `${c.name}  ` + Object.keys(D.stats).map(k => stName(k) + c.stats[k]).join(' ') + ['hp', 'sp', 'luck'].filter(k => !HIDE.has(k)).map(k => ` ${LB[k].slice(0, 1)}${c[k]}`).join(''),
          fn: () => confirmClass(c) }
        : { label: U.notYet, disabled: true };
    });
    opts.push({ label: U.back, fn: title, key: '0' });
    menu(opts);
  }
  function confirmClass(c) {
    print('');
    print(c.desc, 'w');
    const items = c.items.map(i => (byId(D.items, i) || {}).name).filter(Boolean).join(EN ? ', ' : '、');
    print(`${U.itemsLbl}${items || U.none}` + ['light', 'food', 'gold'].filter(k => !HIDE.has(k)).map(k => `  ${LB[k]}${c[k]}`).join(''), 'd');
    menu([{ label: T.confirmClass || U.confirmClass, fn: () => startRun(c) }, { label: U.rechoose, fn: newGame, key: '0' }]);
  }
  function startRun(c) {
    S = {
      seed: (Math.random() * 4294967296) >>> 0,
      cls: c.id, className: c.name,
      hp: c.hp, maxhp: c.hp, sp: c.sp, maxsp: c.sp, luck: c.luck,
      light: c.light, food: c.food, gold: c.gold,
      stats: Object.assign({}, c.stats), inv: c.items.slice(),
      flags: {}, used: {}, vars: Object.fromEntries(VARS.map(v => [v.id, v.start || 0])), floor: 0, room: 0, rooms: 0, doors: null, at: null, combat: null, shop: null,
      st: Object.assign({}, STAT0),
    };
    M.runs++; M.lastPlay = new Date().toISOString().slice(0, 10);
    S.v = 2;
    const bc = M.stats.byClass[c.id] = M.stats.byClass[c.id] || { runs: 0, deaths: 0, best: 0 }; bc.runs++;
    noLog = false; LOG.length = 0;
    saveMeta();
    enterFloor();
  }
  function resume() {
    try { return resume0(); } catch (e) {
      store(NS + '_broken', load(SAVE_KEY)); store(SAVE_KEY, null); S = null;
      cls(); print(U.brokenSave, 'r'); return menu([{ label: U.toTitle, fn: title }]);
    }
  }
  function resume0() {
    S = load(SAVE_KEY);
    if (!S) return title();
    M.lastPlay = new Date().toISOString().slice(0, 10);
    S.vars = S.vars || {};
    S.st = Object.assign({}, STAT0, S.st || {});
    noLog = false;
    const at = S.at || {};
    if (S.combat) { cls(); return combatTurn(); }
    if (at.t === 'event') return runEvent(at.id, false, true);
    if (at.t === 'shop') return shopScreen();
    if (at.t === 'after') return afterRoom();
    if (at.t === 'boss') return bossScreen();
    if (at.t === 'remains') return remains();
    if (at.t === 'floor') return enterFloor();
    return doorScreen();
  }

  // ---------- 階層と扉 ----------
  function enterFloor() {
    const F = D.floors[S.floor];
    S.room = 0; S.doors = null; S.at = { t: 'floor' };
    if (S.floor + 1 > M.best && M.runs > 1 && S.floor > 0) S.newBest = F.name;
    M.best = Math.max(M.best, S.floor + 1); saveMeta();
    save();
    cls();
    print('━━━━ ' + F.name + ' ━━━━', 'c');
    print(U.floorOf(S.floor + 1, D.floors.length), 'd');
    { const fd = (M.stats.floorDeaths || {})[String(S.floor + 1)]; if (fd) print(U.floorFell(fd), 'd'); }
    S.floorRooms0 = S.rooms;
    if (F.art) showArt(F.art, S.floorArtSeen === S.floor, false, F.name);
    S.floorArtSeen = S.floor;
    print('');
    print(F.intro || '');
    if (F.boss && (M.seen || {})[F.boss]) { const bz = byId(D.enemies, F.boss); if (bz) print(U.bossKnown(bz.name), 'd'); }
    if (S.floor > 0) sfx.stairs();
    bgField();
    current = enterFloor;
    menu([{ label: U.proceed, fn: doorScreen }], { I: () => inventory() });
  }

  const KIND = Object.assign(EN ? { fight: 'Presence', shop: 'Light', rest: 'Quiet', treasure: 'Glitter', omen: 'Unease', other: 'Door' } : { fight: '気配', shop: '灯り', rest: '静けさ', treasure: 'きらめき', omen: '不穏', other: '扉' }, T.doorKinds || {});
  const FIGHT_DOORS = EN ? ['Something breathing.', 'Fresh scratches on the floor.', 'A low growl.'] : ['何かの息づかい。', '床に、新しい引っかき傷。', '低い唸り声。'];
  function genDoors() {
    const F = D.floors[S.floor];
    const evs = (F.pool || []).map(id => byId(D.events, id))
      .filter(e => e && !(e.once && S.used[e.id]) && meets(e.require));
    // pin:"last" のイベントは、その層の最後の部屋に必ず単独で出る(それ以外の部屋には出ない)
    const last = S.room === F.rooms - 1;
    const pinned = evs.filter(e => e.pin === 'last');
    if (last && pinned.length) return [{ t: 'event', id: pinned[0].id }];
    const pool = evs.filter(e => e.pin !== 'last')
      .map(e => ({ t: 'event', id: e.id, w: e.weight || 1 }));
    if ((F.enemies || []).length) pool.push({ t: 'fight', id: pick(F.enemies), w: 3, door: pick(F.fightDoors || FIGHT_DOORS) });
    // 前の周に死んだ階層には、前のあなたの本が出る(1周に1回)
    const L = M.lastDeath;
    if (D.remains !== false && L && L.floor === S.floor && !S.flags.__remains) pool.push({ t: 'remains', w: 8 });
    const n = Math.min(pool.length, rng() < 0.5 ? 2 : 3);
    const out = [];
    while (out.length < n && pool.length) {
      const tot = pool.reduce((a, b) => a + b.w, 0);
      let r = rng() * tot, i = 0;
      for (; i < pool.length; i++) { r -= pool[i].w; if (r <= 0) break; }
      out.push(pool.splice(Math.min(i, pool.length - 1), 1)[0]);
    }
    // twin: この扉が出たら、対になるもの(本物)も同じ並びに出す
    out.slice().forEach(d => {
      const e = d.t === 'event' && byId(D.events, d.id);
      if (!e || !e.twin) return;
      if (out.some(x => (e.twin === '__remains' ? x.t === 'remains' : x.id === e.twin))) return;
      let tw = null;
      if (e.twin === '__remains') { if (D.remains !== false && L && L.floor === S.floor && !S.flags.__remains) tw = { t: 'remains' }; }
      else { const t = byId(D.events, e.twin); if (t && !(t.once && S.used[t.id]) && meets(t.require)) tw = { t: 'event', id: t.id }; }
      if (!tw) return;
      const j = out.findIndex(x => x !== d);
      if (j >= 0) out[j] = tw; else out.push(tw);
    });
    return out;
  }
  function doorLabel(d) {
    if (S.light <= 0) return (EN ? '[???] ' : '[？？？] ') + (T.blindDoor || U.blindDoor);
    if (d.t === 'fight') return `[${KIND.fight}] ${d.door}`;
    if (d.t === 'remains') return `[${T.remainsTag}] ${REM().door}`;
    const e = byId(D.events, d.id);
    return `[${KIND[e.kind] || KIND.other}] ${e.door || '……'}` + (M.cfg.marks && M.evSeen[e.id] ? U.seenDoor : '');
  }
  function doorScreen() {
    const F = D.floors[S.floor];
    if (S.room >= F.rooms) return bossScreen();
    if (!S.doors) S.doors = genDoors();
    S.at = { t: 'door' };
    save();
    cls();
    const left = F.rooms - S.room;
    print(U.roomBar(S.room, F.rooms), 'd');
    print((EN ? `- ${LB.room} ${S.room + 1}/${F.rooms} -  ` : `― ${LB.room} ${S.room + 1}/${F.rooms} ―　`) + (F.boss ? (left === 1 ? U.bossNear(LB.boss) : U.bossLeft(LB.boss, left, LB.room)) : (left === 1 ? T.lastRoom : U.toEndLeft(T.toEnd, left, LB.room))), left === 1 ? 'r' : 'd');
    if ((S.food <= 1 && !HIDE.has('food')) || (S.light <= 2 && !HIDE.has('light'))) print(`(${[S.food <= 1 && !HIDE.has('food') ? (T.lowFood || U.lowFood) : '', S.light <= 2 && !HIDE.has('light') ? (T.lowLight || U.lowLight) : ''].filter(Boolean).join(U.lowJoin)}${U.useI})`, 'y');
    if (!HIDE.has('hp') && S.hp <= S.maxhp / 3) print(`(${U.lowHp()}${U.useI})`, 'r');
    if (!HIDE.has('sp') && S.sp <= 0) print(U.madNote(), 'm');
    print(T.doors);
    bgField();
    current = doorScreen;
    menu(S.doors.map(d => ({ label: doorLabel(d), fn: () => openDoor(d) })), { I: () => inventory() });
  }
  function openDoor(d) {
    S.doors = null;
    S.room++; S.rooms++; bump('rooms');
    cls();
    sfx.door();
    // 時が進む
    if (TICK.food) { if (S.food > 0) S.food = Math.max(0, S.food - TICK.food); else { S.hp -= 2; S.lastHurt = T.starveCause || U.starveCause; print(`${T.starve}${LB.hp} -2`, 'r'); } }
    if (TICK.light && S.light > 0) { S.light = Math.max(0, S.light - TICK.light); if (S.light === 0) print(T.lightOut, 'r'); }
    if (S.hp <= 0) return die(T.hpDeath || S.lastHurt);
    if (d.t === 'fight') return startCombat(d.id, {});
    if (d.t === 'remains') return remains();
    runEvent(d.id, true);
  }

  // 前のあなたの本
  const REM = () => Object.assign(EN ? { door: 'A brand-new spine.', text: 'One new book on the shelf.\n"{cls}" on its spine. It is you, from before.\nThe last page reads: "{cause}"', take: 'Your old belongings slip from the pages.', leave: 'You put it back for the next you.' } : {
    door: '真新しい背表紙。',
    text: '棚に、一冊だけ新しい本がある。\n背表紙に「{cls}」の文字。\n頁の端が、まだ湿っている。\n――前のあなただ。\n最後の頁には、こう書いてある。\n「{cause}」',
    take: '頁の間から、前のあなたの持ち物がこぼれ落ちた。',
    leave: 'あなたは、本を棚に戻した。\n次のあなたのために。',
  }, D.remains || {});
  function remains() {
    const L = M.lastDeath, R = REM();
    S.flags.__remains = true;
    S.at = { t: 'remains' };
    save();
    if (!L) return afterRoom();
    BG(['remains' + (S.floor + 1), 'remains', flKey()]);
    print(R.text.replace('{cls}', L.cls).replace('{cause}', L.cause), 'br');
    current = null;
    const goods = (L.items || []).filter(id => byId(D.items, id));
    menu([
      goods.length ? { label: `${T.remainsTake || (EN ? 'Take the belongings' : '持ち物を拾う')}(${goods.slice(0, 2).map(i => byId(D.items, i).name).join(EN ? ', ' : '、')})`, fn: () => {
        print(''); print(R.take, 'w');
        goods.slice(0, 2).forEach(addItem);
        M.lastDeath = null; saveMeta();
        afterRoom();
      } } : { label: U.remainsNone, disabled: true },
      { label: T.remainsLeave || (EN ? 'Put it back' : '棚に戻す'), fn: () => { print(''); print(R.leave, 'w'); applyFx({ luck: 1 }); afterRoom(); } },
    ]);
  }

  // ---------- イベント ----------
  // keep: 画面を消さずに続ける(直前の文を残す)
  function runEvent(id, keep, again) {
    const ev = byId(D.events, id);
    if (!ev) { print(U.evMissing(id), 'r'); return afterRoom(); }
    if (ev.once) S.used[id] = true;
    if (!M.evSeen[id]) { M.evSeen[id] = 1; saveMeta(); }
    S.at = { t: 'event', id };
    save();
    if (keep) print(''); else cls();
    if (ev.art) showArt(ev.art, again, false, ev.door || '');
    print(ev.text || '');
    { const n = S.floor + 1, c = ['ev:' + id, SNDOK() && SND.evScene(id), ev.kind + n, ev.kind].filter(Boolean); if (c.some(HAS)) BG(c); else bgField(); }
    current = () => runEvent(id, false, true);
    const shown = (ev.choices || []).filter(c => meets(c.need) || c.hidden === false);
    if (!shown.length) {
      if (ev.kind === 'shop') return later(() => shopScreen(true));
      return afterRoom();
    }
    let opts = shown.map(c => {
      if (!meets(c.need)) return { label: c.label + U.lacking, disabled: true };
      let label = c.label;
      let col = '';
      let p = 100;
      if (c.check) {
        p = chance(S.stats[c.check.stat] || 0, c.check.target);
        if (M.cfg.odds) label += U.checkTag(stName(c.check.stat), c.check.target, p) + U.mine(S.stats[c.check.stat] || 0);
        col = c.check.red ? 'r' : (p < 40 ? 'y' : 'w');
      }
      const pk = M.cfg.marks && (M.picked[id] || {})[(ev.choices || []).indexOf(c)];
      if (pk) label += pk === 'ok' ? U.pickedOk : pk === 'ng' ? U.pickedNg : U.pickedY;
      const go = () => resolve(ev, c);
      const risky = c.check && c.check.red && p < 50 && M.cfg.confirmRed;
      return { label, c: col, fn: risky ? () => { print(''); print(U.riskAsk(p), 'r'); menu([{ label: U.riskGo, fn: go, c: 'r' }, { label: U.riskBack, fn: () => runEvent(id, false, true), key: '0' }]); } : go };
    });
    // 錯乱: 二つの選択肢の中身が入れ替わる
    const live = opts.map((o, i) => (o.fn ? i : -1)).filter(i => i >= 0);
    if (S.sp <= 0 && live.length >= 2) {
      const a = live.splice(Math.floor(rng() * live.length), 1)[0];
      const b = pick(live);
      const t = opts[a].fn; opts[a].fn = opts[b].fn; opts[b].fn = t;
      print(T.madness || U.madness, 'm');
    }
    menu(opts);
  }

  function resolve(ev, c) {
    const ci = (ev.choices || []).indexOf(c);
    const mark = v => { (M.picked[ev.id] = M.picked[ev.id] || {})[ci] = (M.picked[ev.id][ci] === 'ok' ? 'ok' : v); saveMeta(); };
    if (!c.check) { mark('y'); return outcome(ev, c.ok); }
    const stat = S.stats[c.check.stat] || 0;
    const roll = () => {
      const a = d6(), b = d6(), tot = a + b + stat;
      const ok = tot >= c.check.target;
      bump(ok ? 'checksOk' : 'checksNg'); mark(ok ? 'ok' : 'ng');
      print(U.check(stName(c.check.stat), a, b, stat, tot, c.check.target, ok), ok ? 'g' : 'r');
      print(U.margin(tot - c.check.target), 'd');
      later(ok ? sfx.ok : sfx.ng);
      if (ok) return outcome(ev, c.ok);
      if (c.check.red) print(U.redNote, 'd'); else if (S.luck <= 0) print(U.noLuck(), 'd');
      if (!c.check.red && S.luck > 0) {
        current = null; // 振り直しの最中は、他の画面へ逃げられないようにする
        return menu([
          { label: U.reroll(LB.luck, S.luck, S.luck - 1) + (M.cfg.odds ? U.rerollOdds(chance(stat, c.check.target)) : ''), c: 'y', fn: () => { S.luck--; roll(); } },
          { label: U.accept, fn: () => outcome(ev, c.ng) },
        ]);
      }
      outcome(ev, c.ng);
    };
    roll();
  }
  function outcome(ev, res) {
    res = res || {};
    print('');
    if (res.text) print(res.text, 'w');
    applyFx(res.fx);
    if (res.fx && res.fx.hp < 0) S.lastHurt = ev.deathCause || res.fx.cause || U.roomDeath;
    if (after(res.fx) !== null) return;
    if (ev.kind === 'shop') return later(() => shopScreen(true));
    afterRoom();
  }
  function afterRoom() {
    if (S.hp <= 0) return die(T.hpDeath || S.lastHurt || U.gaveOut);
    S.at = { t: 'after' };
    save();
    current = afterRoom;
    const F = D.floors[S.floor];
    menu([{ label: U.next + (F && S.room < F.rooms ? U.toRoom(S.room + 1, F.rooms) : F && F.boss ? U.toBoss() : ''), fn: doorScreen }], { I: () => inventory() });
  }

  // ---------- 店 ----------
  function shopScreen(fresh) {
    if (fresh || !S.shop) {
      const F = D.floors[S.floor] || {};
      const goods = F.shop ? F.shop.map(id => byId(D.items, id)).filter(Boolean)
        : D.items.filter(i => i.price > 0 && i.kind !== 'key');
      const stock = [];
      while (stock.length < Math.min(4, goods.length)) { const g = pick(goods); if (!stock.includes(g.id)) stock.push(g.id); }
      S.shop = stock;
    }
    S.at = { t: 'shop' };
    save();
    if (HAS('shop' + (S.floor + 1)) || HAS('shop')) BG(['shop' + (S.floor + 1), 'shop']);
    print('');
    print(U.menu(S.gold) + U.shopBag(invCount(), INV_MAX), 'y');
    current = () => { cls(); shopScreen(); };
    menu(S.shop.slice().sort((a, b) => (byId(D.items, a).price || 0) - (byId(D.items, b).price || 0)).map(id => {
      const it = byId(D.items, id);
      const mk = (S.inv.includes(id) ? U.owned : '') + ((it.kind === 'weapon' && it.value > wpn()) || (it.kind === 'armor' && it.value > arm()) ? U.better : '');
      return { label: `${it.name}${mk}  ${U.price(it.price, LB.gold)}${S.gold < it.price ? U.shopShort : ''}${it.kind !== 'key' && invCount() >= INV_MAX ? U.shopFull : ''} ${EN ? '-' : '―'} ${it.desc}`, disabled: S.gold < it.price, fn: () => buy(it) };
    }).concat([{ label: U.leave, key: '0', fn: () => { S.shop = null; afterRoom(); } }]), { I: () => inventory() });
  }
  function buy(it) {
    if (it.kind !== 'key' && invCount() >= INV_MAX) { print(U.cantCarry, 'r'); return shopScreen(); }
    S.gold -= it.price;
    sfx.buy();
    S.shop.splice(S.shop.indexOf(it.id), 1);
    addItem(it.id);
    shopScreen();
  }

  // ---------- 持ち物 ----------
  const USE = { light: 'light', food: 'food', heal: 'hp', calm: 'sp' };
  function inventory(inCombat) {
    const back = current || doorScreen;
    print('');
    print(`${U.invTitle}  ${invCount()}/${INV_MAX}` + (D.items.some(i => i.kind === 'weapon' || i.kind === 'armor') ? U.invTotals(wpn(), arm()) : ''), 'w');
    if (!S.inv.length) print(U.carryNothing, 'd');
    if (inCombat) print(U.combatUse, 'd');
    if (invCount() >= INV_MAX) print(U.invFull, 'r');
    if (S.inv.some(id => (byId(D.items, id) || {}).kind === 'key')) print(U.keyNote, 'd');
    const bestW = wpn(), bestA = arm(); let wDone = false, aDone = false;
    // 種類の順に並べ、同じ物は「×2」とまとめる(使うのは最初の1つ)
    const ORD = ['heal', 'calm', 'food', 'light', 'weapon', 'armor', 'key'];
    const groups = [];
    S.inv.forEach((id, idx) => { const g = groups.find(x => x.id === id); if (g) g.n++; else groups.push({ id, idx, n: 1 }); });
    groups.sort((a, b) => { const ka = ORD.indexOf((byId(D.items, a.id) || {}).kind), kb = ORD.indexOf((byId(D.items, b.id) || {}).kind); return (ka < 0 ? 99 : ka) - (kb < 0 ? 99 : kb); });
    const opts = groups.map(({ id, idx, n }) => {
      const it = byId(D.items, id) || { name: id, desc: '' };
      const usable = !!USE[it.kind];
      const tag = (U.kindTag || {})[it.kind] || '';
      const eff = usable && it.value && !HIDE.has(USE[it.kind]) ? (EN ? ` (+${it.value} ${LABEL[USE[it.kind]]})` : `(${LABEL[USE[it.kind]]}+${it.value})`) : '';
      let inUse = '';
      if (it.kind === 'weapon' && it.value === bestW && !wDone) { wDone = true; inUse = U.equipped; }
      if (it.kind === 'armor' && it.value === bestA && !aDone) { aDone = true; inUse = U.equipped; }
      return { label: `${tag}${it.name}${n > 1 ? '×' + n : ''}${eff}${inUse}${usable ? '' : U.unusable} ${EN ? '-' : '―'} ${it.desc}`, c: usable ? '' : 'd', fn: () => useItem(idx, inCombat, back) };
    });
    if (!inCombat && S.inv.some(id => (byId(D.items, id) || {}).kind !== 'key')) opts.push({ label: U.drop, fn: () => dropMenu(back) });
    opts.push({ label: U.back, key: '0', fn: inCombat ? combatTurn : back });
    menu(opts);
  }
  function useItem(idx, inCombat, back, sure) {
    const it = byId(D.items, S.inv[idx]);
    if (!it || !USE[it.kind]) { print(U.noUse, 'd'); return inventory(inCombat); }
    const full = (it.kind === 'heal' && S.hp >= S.maxhp) || (it.kind === 'calm' && S.sp >= S.maxsp);
    if (full && !sure) { print(U.fullWarn(LABEL[USE[it.kind]]), 'y'); return menu([{ label: U.useAnyway, fn: () => useItem(idx, inCombat, back, true) }, { label: U.back, key: '0', fn: () => inventory(inCombat) }]); }
    S.inv.splice(idx, 1);
    print(U.used(it.name), 'c');
    sfx.heal();
    applyFx({ [USE[it.kind]]: it.value });
    save();
    if (inCombat) return enemyAct(false);
    inventory();                                          // 続けて使えるように、持ち物へ戻る
  }
  // 持ち物を捨てて枠を空ける(大事な物は捨てられない)
  function dropMenu(back) {
    print('');
    print(U.dropAsk, 'y');
    const opts = S.inv.map((id, idx) => ({ id, idx, it: byId(D.items, id) })).filter(x => x.it && x.it.kind !== 'key')
      .map(x => ({ label: x.it.name, fn: () => { S.inv.splice(x.idx, 1); print(U.dropped(x.it.name), 'r'); sfx.lose(); save(); inventory(); } }));
    opts.push({ label: U.back, key: '0', fn: () => inventory() });
    menu(opts);
  }

  // ---------- 戦闘 ----------
  function startCombat(id, opt) {
    const e = byId(D.enemies, id);
    if (!e) { print(U.enemyMissing(id), 'r'); return afterRoom(); }
    S.combat = { id, hp: e.hp, idx: 0, boss: !!opt.boss, next: opt.next || null, turn: 1, dealt: 0, taken: 0 };
    sfx.hurt();
    save();
    print('');
    print(U.appears(e.name), 'r');
    if (e.art) showArt(e.art, false, false, e.name);
    if (e.desc) print(e.desc);
    combatTurn();
  }
  function combatTurn() {
    const C = S.combat, e = byId(D.enemies, C.id);
    const p = e.pattern[C.idx % e.pattern.length];
    save();
    { const n = S.floor + 1;
      if (C.boss) BG(C.hp <= e.hp / 2 ? ['enemy:' + C.id + 'b', 'boss' + n + 'b', 'bossb', 'enemy:' + C.id, 'boss' + n, 'boss'] : ['enemy:' + C.id, 'boss' + n, 'boss']);
      else BG(S.hp <= S.maxhp / 3 ? ['battleDanger', 'enemy:' + C.id, 'battle' + n, 'battle'] : ['enemy:' + C.id, 'battle' + n, 'battle']); }
    current = () => { cls(); if (S.combat) combatTurn(); else afterRoom(); };
    // 戦闘が長引いても画面が流れすぎないよう、古い行を間引く
    if (!M.cfg.keepLog) while ($out.children.length > 16) $out.removeChild($out.firstChild);
    print('');
    const eb = Math.max(0, Math.ceil(Math.max(0, C.hp) / e.hp * 10));
    print(`${U.turnNo(C.turn || 1)}  ${e.name}  ${T.enemyHp ? T.enemyHp + ' ' : ''}${'■'.repeat(eb)}${'□'.repeat(10 - eb)} ${Math.max(0, C.hp)}/${e.hp}` + (HIDE.has('hp') ? '' : U.hpInFight(LB.hp, S.hp, S.maxhp)), 'r');
    print(U.omen + p.tell, 'y');
    // 前の周までに見た行動は、記録から先読みできる
    const seen = (M.seen || {})[e.id] || [];
    const n1 = (C.idx + 1) % e.pattern.length, n2 = (C.idx + 2) % e.pattern.length;
    if (seen[n1]) print(U.next1 + e.pattern[n1].tell, 'c');
    if (seen[n1] && seen[n2] && e.pattern.length > 2) print(U.next2 + e.pattern[n2].tell, 'c');
    if (!seen.length) print(T.seenNone, 'd');
    if (e.def && e.pattern.every((_, i) => seen[i])) print(U.defKnown(e.def), 'd');
    if (!HIDE.has('hp') && S.hp <= S.maxhp / 3) print(U.dangerFight(), 'r');
    // 目安: 自分の攻撃の傷(いつでも)と、記録にある手なら受ける傷
    if (M.cfg.preview) {
      const base = (S.stats[(byId(D.classes, S.cls) || {}).atkStat || 'str'] || 0) + wpn() - 8 - (e.def || 0);
      const g = p.intent === 'guard', half = x => (g ? Math.max(1, Math.floor(x / 2)) : x);
      print(U.yourHit(half(Math.max(1, 3 + base)), half(Math.max(1, 11 + base)), half(2 * Math.max(1, 12 + base))), 'd');
      if (seen[C.idx % e.pattern.length]) { const x = foeHit(p); if (x) print(x, 'd'); }
    }
    const flee = e.flee >= 99 ? null : chance(S.stats.dex || 0, e.flee);
    const FC = T.fightCmds || U.fight;
    menu([
      { label: FC[0], fn: () => act('attack') },
      { label: FC[1], fn: () => act('guard') },
      { label: FC[2], fn: () => inventory(true) },
      flee === null ? { label: `${FC[3]}${U.noEscape}`, disabled: true } : { label: `${FC[3]}${M.cfg.odds ? U.checkTag(stName('dex'), e.flee, flee) : ''}`, fn: () => act('flee') },
    ]);
  }
  // 記録にある敵の手を受けたときの傷(防御したとき・しないとき)
  function foeHit(p) {
    const d = p.dmg || 0, a = arm();
    const L = k => (HIDE.has(k) ? null : LB[k]);
    switch (p.intent) {
      case 'attack': return L('hp') && U.foeHit(L('hp'), Math.max(1, d - a), Math.floor(Math.max(0, d - a) / 2));
      case 'heavy': return L('hp') && U.foeHit(L('hp'), Math.max(0, d - a), Math.floor(Math.max(0, d - a) / 4));
      case 'mind': return L('sp') && U.foeHit(L('sp'), d, Math.floor(d / 2));
      case 'drain': return L('light') && U.foeHit(L('light'), d, Math.floor(d / 2));
      case 'steal': return L('gold') && U.foeHit(L('gold'), Math.min(S.gold, d), Math.min(S.gold, d));
      default: return null;
    }
  }
  function act(kind) {
    const C = S.combat, e = byId(D.enemies, C.id);
    const p = e.pattern[C.idx % e.pattern.length];
    if (kind === 'attack') {
      const a = d6(), b = d6();
      let dmg;
      if (a + b === 2) { dmg = 0; print(`[${a}][${b}] ${U.miss}`, 'r'); }
      else {
        dmg = Math.max(1, a + b + (S.stats[(byId(D.classes, S.cls) || {}).atkStat || 'str'] || 0) + wpn() - 8 - (e.def || 0));
        if (a + b === 12) { dmg *= 2; sfx.crit(); }
        if (p.intent === 'guard') dmg = Math.max(1, Math.floor(dmg / 2));
        print(`[${a}][${b}] ${a + b === 12 ? U.crit : ''}${U.dmg(e.name, dmg)}${p.intent === 'guard' ? U.blocked : ''}`, 'w');
        later(sfx.hit);
      }
      C.hp -= dmg; C.dealt = (C.dealt || 0) + dmg; bump('dealt', dmg);
      if (C.hp <= 0) return win();
      if (C.boss && !C.halfSaid && C.hp <= e.hp / 2) { C.halfSaid = 1; print(U.bossHalf, 'y'); }
      return enemyAct(false);
    }
    if (kind === 'guard') { print(U.brace, 'w'); sfx.guard(); return enemyAct(true); }
    if (kind === 'flee') {
      const a = d6(), b = d6(), tot = a + b + (S.stats.dex || 0);
      if (tot >= e.flee) {
        print(`[${a}][${b}] ${U.fled}`, 'g');
        bump('flees');
        sfx.flee();
        S.combat = null;
        return afterRoom();
      }
      print(`[${a}][${b}] ${U.caught}`, 'r');
      return enemyAct(false);
    }
  }
  function enemyAct(guarding) {
    const C = S.combat, e = byId(D.enemies, C.id);
    const p = e.pattern[C.idx % e.pattern.length];
    M.seen = M.seen || {};
    (M.seen[e.id] = M.seen[e.id] || [])[C.idx % e.pattern.length] = 1;
    saveMeta();
    C.idx = (C.idx + 1) % e.pattern.length;
    C.turn = (C.turn || 1) + 1; bump('turns');
    const hp0 = S.hp;
    let d = p.dmg || 0;
    const cause = T.fightDeath ? T.fightDeath.replace('{enemy}', e.name) : (T.hpDeath || U.killedBy(e.name));
    switch (p.intent) {
      case 'attack':
        d = Math.max(0, d - arm()); if (guarding) d = Math.floor(d / 2); else d = Math.max(1, d);
        S.hp -= d; S.lastHurt = cause;
        print(`${U.enemyAtk(e.name)}${LB.hp} -${d}`, 'r'); later(sfx.hurt); break;
      case 'heavy':
        d = Math.max(0, d - arm()); if (guarding) d = Math.floor(d / 4);
        S.hp -= d; S.lastHurt = cause;
        print(`${U.enemyHeavy(e.name)}${LB.hp} -${d}${guarding ? U.parried : ''}`, 'r'); later(guarding ? sfx.guard : sfx.heavy); break;
      case 'mind': {
        later(sfx.mind);
        // 精神が尽きている分は体力に通る
        if (guarding) d = Math.floor(d / 2);
        const over = Math.max(0, d - S.sp);
        const was = S.sp;
        S.sp = Math.max(0, S.sp - d);
        print(`${T.mindHit || U.mindHit}${LB.sp} -${d - over}${was > 0 && S.sp === 0 ? U.broke : ''}`, 'm');
        if (over) { S.hp -= over; S.lastHurt = cause; print(`${T.mindOver || U.mindOver}${LB.hp} -${over}`, 'r'); later(sfx.hit); }
        break;
      }
      case 'drain':
        if (guarding) d = Math.floor(d / 2);
        S.light = Math.max(0, S.light - d);
        print(`${T.drainHit || U.drainHit}${LB.light} -${d}`, 'r'); break;
      case 'steal':
        d = Math.min(S.gold, d); S.gold -= d;
        print(`${U.steal}${LB.gold} -${d}`, 'r'); break;
      default:
        print(U.braces(e.name), 'd');
    }
    if (S.hp < hp0) { C.taken = (C.taken || 0) + (hp0 - S.hp); bump('taken', hp0 - S.hp); }
    if (S.hp <= 0) return die(cause);
    combatTurn();
  }
  function win() {
    const C = S.combat, e = byId(D.enemies, C.id);
    S.combat = null;
    current = null;
    sfx.win();
    print('');
    print(e.defeat || U.stilled(e.name), 'w');
    print(U.winSum(C.turn || 1, C.dealt || 0, C.taken || 0), 'd');
    bump('kills');
    M.kills[e.id] = (M.kills[e.id] || 0) + 1;
    later(sfx.ok);
    if (e.gold) { S.gold += e.gold; print(`  ${LB.gold} +${e.gold}`, 'y'); }
    arr(e.loot).forEach(addItem);
    if (e.flag) arr(e.flag).forEach(f => { S.flags[f] = true; });
    if (e.meta) gainMeta(e.meta);
    if (C.boss) return afterBoss();
    if (C.next) return runEvent(C.next, true);
    afterRoom();
  }

  // ---------- ボス ----------
  function bossScreen() {
    const F = D.floors[S.floor];
    S.at = { t: 'boss' };
    save();
    cls();
    BG(F.boss ? ['bossIntro' + (S.floor + 1), 'bossIntro', flKey()] : ['chapterEnd' + (S.floor + 1), 'chapterEnd', flKey()]);
    print(F.bossIntro || '', 'w');
    // ボスなしの章: 章の終わりの文を出して、そのまま次の章へ
    if (!F.boss) { current = null; return afterBoss(); }
    current = bossScreen;
    menu([{ label: T.challenge || U.challenge, fn: () => startCombat(F.boss, { boss: true }) }], { I: () => inventory() });
  }
  function afterBoss() {
    const F = D.floors[S.floor];
    if (F.bossOutro) { print(''); print(F.bossOutro); }
    if (S.floorRooms0 != null) print(U.floorDone(S.rooms - S.floorRooms0), 'd');
    S.floor++;
    if (S.floor >= D.floors.length) return endingCheck();
    S.at = { t: 'floor' };
    save();
    const stairs = () => { print(U.nextFloor(D.floors[S.floor].name), 'd'); menu([{ label: T.descend, fn: enterFloor }], { I: () => inventory() }); };
    current = () => { cls(); print(T.stairs || U.stairs); stairs(); };
    stairs();
  }

  // ---------- 結末と死 ----------
  function endingCheck() {
    const e = (D.endings || []).find(x => !x.cond ||
      (arr(x.cond.flags).every(f => S.flags[f]) && arr(x.cond.metas).every(f => M.flags[f]) &&
        Object.entries(x.cond.vars || {}).every(([k, n]) => (S.vars[k] || 0) >= n) &&
        Object.entries(x.cond.varmax || {}).every(([k, n]) => (S.vars[k] || 0) <= n)));
    ending(e ? e.id : null);
  }
  function ending(id) {
    const e = byId(D.endings, id) || { id: 'none', name: EN ? 'The End' : '終わり', text: '...' };
    const fresh = !M.endings[e.id];
    S.over = true;
    store(SAVE_KEY, null);
    M.endings[e.id] = true;
    saveMeta();
    menu([{ label: '……', fn: () => {
      cls();
      BG(['ending:' + e.id, 'ending']);
      print('━━━━ ' + e.name + ' ━━━━', 'y');
      if (e.art) showArt(e.art, false, M.cfg.stick, e.name);
      print('');
      print(e.text);
      print('');
      print(U.theEnd, 'w');
      if (e.meta) gainMeta(e.meta);
      if (fresh) print(U.endNew, 'y');
      if ((D.endings || []).length) print('  ' + U.endingsN(Object.keys(M.endings).filter(x => byId(D.endings, x)).length, D.endings.length) + ' ' + U.endRuns(M.runs), 'd');
      runSummary();
      const em = () => menu([{ label: U.toTitle, fn: title }, { label: U.copyRes, fn: () => { copyText(`${D.title} - ${e.name}`); note(U.copied); em(); } }]);
      em();
    } }]);
  }
  // 今回のまとめ(死・結末のあと)。いちばん多く部屋を通ったら知らせる
  function runSummary() {
    const s = Object.assign({}, STAT0, S.st || {}, { rooms: S.rooms || 0 });
    s.time = fmtTime(s.sec);
    print('');
    print(U.runSum(s), 'd');
    if (s.know) print(U.knowRun(s.know), 'y');
    if (S.newBest) print(U.bestFloor(S.newBest), 'y');
    if ((S.rooms || 0) > (M.stats.maxRooms || 0)) { M.stats.maxRooms = S.rooms; if (M.runs > 1) print(U.newBest(), 'y'); }
    const bc = M.stats.byClass[S.cls] = M.stats.byClass[S.cls] || { runs: 0, deaths: 0, best: 0 };
    bc.best = Math.max(bc.best || 0, Math.min(S.floor + 1, D.floors.length));
    saveMeta();
  }
  function die(cause) {
    S.over = true;
    store(SAVE_KEY, null);
    M.deaths++;
    { const k = String(cause || U.unknownCause).slice(0, 60); M.stats.causes[k] = (M.stats.causes[k] || 0) + 1; }
    { const bc = M.stats.byClass[S.cls] = M.stats.byClass[S.cls] || { runs: 0, deaths: 0, best: 0 }; bc.deaths = (bc.deaths || 0) + 1; }
    { const fk = String(Math.min(S.floor + 1, D.floors.length)); M.stats.floorDeaths[fk] = (M.stats.floorDeaths[fk] || 0) + 1; }
    // 書架に並べ、次の周のために持ち物を本に挟んでおく
    M.shelf = (M.shelf || []).concat([{ n: M.deaths, cls: S.className, floor: Math.min(S.floor + 1, D.floors.length), cause: cause || U.unknownCause }]).slice(-50);
    M.lastDeath = { floor: Math.min(S.floor, D.floors.length - 1), cls: S.className, cause: cause || U.unknownCause,
      items: S.inv.filter(id => { const it = byId(D.items, id); return it && it.kind !== 'key'; }) };
    saveMeta();
    later(() => { sfx.die(); });
    print('');
    print(T.deathTitle, 'r');
    print('');
    // 死んだこと自体を記録に残す(data の deathMeta / deathMetaFloor で指定)
    if (D.deathMeta) gainMeta(D.deathMeta);
    if (D.deathMetaFloor) gainMeta(D.deathMetaFloor + Math.min(S.floor + 1, D.floors.length));
    print(T.causeLabel + ': ' + (cause || U.unknownCause), 'w');
    { const n = M.stats.causes[String(cause || U.unknownCause).slice(0, 60)] || 0; if (n > 1) print(U.causeAgain(n), 'd'); }
    if ((D.deathTexts || []).length) print(pick(D.deathTexts));
    print(`${T.reached || U.reached}: ${D.floors[Math.min(S.floor, D.floors.length - 1)].name}  ${U.rooms(LB.room)} ${S.rooms}`, 'd');
    print('');
    if ((D.hints || []).length) print((EN ? '"' : '「') + D.hints[Math.floor(Math.random() * D.hints.length)] + (EN ? '"' : '」'), 'c');
    print('');
    runSummary();
    print('');
    print(T.deathLine.replace('{n}', M.deaths), 'br');
    if (M.lastDeath.items.length && D.remains !== false) { print(T.itemsKept, 'd'); print(U.keptList(M.lastDeath.items.map(i => (byId(D.items, i) || {}).name).filter(Boolean).join(EN ? ', ' : '、')), 'd'); }
    print(`  ${T.knowledgeUnit} ${knownCount()}/${ALL_META.size}`, 'y');
    print('');
    print('Abort, Retry, Fail?', 'w');
    const dead = S, resTxt = `${D.title} - ${T.causeLabel}: ${cause || U.unknownCause} / ${D.floors[Math.min(S.floor, D.floors.length - 1)].name} / ${LB.room} ${S.rooms}`;
    const cls0 = byId(D.classes, dead.cls);
    const dm = () => menu([
      { label: 'Retry  ' + T.retry, key: 'R', fn: newGame },
      ...(cls0 && (!cls0.unlock || M.flags[cls0.unlock]) ? [{ label: 'Retry  ' + U.sameAgain(cls0.name), key: 'C', fn: () => startRun(cls0) }] : []),
      { label: U.abort, key: 'A', fn: title },
      { label: U.fail, key: 'F', fn: records },
      { label: U.copyRes, fn: () => { copyText(resTxt); note(U.copied); dm(); } },
    ]);
    dm();
    updateStatus();
  }

  // ---------- 2026-12 改良300: 設定・履歴・守り ----------
  function settingsScreen(back) {
    const c = M.cfg, oo = v => (v ? U.on : U.off), bar = n => '■'.repeat(n / 2) + '□'.repeat(5 - n / 2) + ' ' + n;
    const redo = () => { cls(); settingsScreen(back); };
    const tg = k => () => { c[k] = !c[k]; saveMeta(); applyCfg(); redo(); };
    const cyc = (k, list) => () => { c[k] = list[(list.indexOf(c[k]) + 1) % list.length]; saveMeta(); applyCfg(); redo(); };
    print((EN ? '[ ' : '■ ') + U.settings + (EN ? ' ]' : ''), 'w');
    print(U.setHint, 'd');
    const all = [
      { label: `${U.cfgSpeed}: ${SPEED_NAME[M.speed || 0]}`, fn: () => { M.speed = nextSpeed(); saveMeta(); redo(); } },
      { label: `${U.cfgSound}: ${SOUND_NAME[M.sound || 0]}`, fn: () => { cycleSound(); redo(); } },
      { label: `${U.cfgMusic}: ${bar(c.music)}`, fn: () => { c.music = c.music >= 10 ? 0 : c.music + 2; saveMeta(); applyCfg(); redo(); } },
      { label: `${U.cfgSfx}: ${bar(c.sfxv)}`, fn: () => { c.sfxv = c.sfxv >= 10 ? 0 : c.sfxv + 2; saveMeta(); applyCfg(); sfx.ok(); redo(); } },
      { label: `${U.cfgTick}: ${oo(c.tick)}`, fn: tg('tick') },
      { label: `${U.cfgPitch}: ${U.pitchName[c.tickPitch]}`, fn: () => { c.tickPitch = (c.tickPitch + 1) % 3; saveMeta(); applyCfg(); if (SNDOK()) SND.tick(); redo(); } },
      { label: `${U.cfgPause}: ${oo(c.pause)}`, fn: tg('pause') },
      { label: `${U.cfgFollow}: ${oo(c.follow)}`, fn: tg('follow') },
      { label: `${U.cfgSize}: ${(M.fs || 1).toFixed(1)}`, fn: () => { const f = M.fs || 1; setFs(f >= 1.6 ? 0.8 - f : 0.1); redo(); } },
      { label: `${U.cfgLh}: ${U.lhName[c.lh]}`, fn: () => { c.lh = (c.lh + 1) % 3; saveMeta(); applyCfg(); redo(); } },
      { label: `${U.cfgTheme}: ${U.themeName[c.theme] || U.themeName2[c.theme]}`, fn: cyc('theme', ['dos', 'green', 'amber', 'white', 'blue', 'mono']) },
      { label: `${U.cfgFont}: ${U.fontName[c.font]}`, fn: cyc('font', ['dot', 'sys']) },
      { label: `${U.cfgContrast}: ${oo(c.contrast)}`, fn: tg('contrast') },
      { label: `${U.cfgScan}: ${oo(c.scan)}`, fn: tg('scan') },
      { label: `${U.cfgGlow}: ${oo(c.glow)}`, fn: tg('glow') },
      { label: `${U.cfgBlink}: ${oo(c.blink)}`, fn: tg('blink') },
      { label: `${U.cfgCompact}: ${oo(c.compact)}`, fn: tg('compact') },
      { label: `${U.cfgHideFoot}: ${oo(c.hideFoot)}`, fn: tg('hideFoot') },
      { label: `${U.cfgWide}: ${oo(c.wide)}`, fn: tg('wide') },
      { label: `${U.cfgArt}: ${oo(c.art)}`, fn: tg('art') },
      { label: `${U.cfgArtQuick}: ${oo(c.artQuick)}`, fn: tg('artQuick') },
      { label: `${U.cfgStick}: ${oo(c.stick)}`, fn: tg('stick') },
      { label: `${U.cfgKeepLog}: ${oo(c.keepLog)}`, fn: tg('keepLog') },
      { label: `${U.cfgFlash}: ${oo(c.flash)}`, fn: tg('flash') },
      { label: `${U.cfgEnter}: ${oo(c.tapSkip)}`, fn: tg('tapSkip') },
      { label: `${U.cfgVib}: ${oo(c.vib)}`, fn: () => { c.vib = !c.vib; saveMeta(); if (c.vib && navigator.vibrate) { try { navigator.vibrate(40); } catch (e) { } } redo(); } },
      { label: `${U.cfgOdds}: ${oo(c.odds)}`, fn: tg('odds') },
      { label: `${U.cfgMarks}: ${oo(c.marks)}`, fn: tg('marks') },
      { label: `${U.cfgPreview}: ${oo(c.preview)}`, fn: tg('preview') },
      { label: `${U.cfgConfirm}: ${oo(c.confirmRed)}`, fn: tg('confirmRed') },
      ...((window.GAME_DATA_EN && window.GAME_DATA) ? [{ label: U.langSwitch, fn: switchLang, c: 'c' }] : []),
      { label: U.clearMarks, fn: () => { M.picked = {}; M.evSeen = {}; saveMeta(); cls(); note(U.cleared); settingsScreen(back); } },
      { label: U.clearQ, fn: () => { M.qhist = []; saveMeta(); cls(); note(U.cleared); settingsScreen(back); } },
      { label: U.clearStats, c: 'r', fn: () => { M.stats = {}; M.kills = {}; normMeta(); saveMeta(); cls(); note(U.cleared); settingsScreen(back); } },
      { label: U.cfgReset, c: 'r', fn: () => { M.cfg = Object.assign({}, CFG0); M.speed = 0; M.fs = 1; document.documentElement.style.setProperty('--fs', 1); saveMeta(); applyCfg(); cls(); note(U.cfgResetDone); settingsScreen(back); } },
    ];
    const per = 18, pages = Math.ceil(all.length / per);
    if (setPage >= pages) setPage = 0;
    print(U.setPageNo(setPage + 1, pages), 'd');
    menu(all.slice(setPage * per, setPage * per + per).concat([
      { label: U.setNext, key: 'N', fn: () => { setPage = (setPage + 1) % pages; redo(); } },
      { label: U.back, fn: () => { setPage = 0; back(); }, key: '0' },
    ]));
  }
  let setPage = 0;
  // 履歴: これまでに出た文を、色もそのままで読み返す
  function backlog(back) {
    const lines = LOG.slice(-400);
    noLog = true;
    print(U.logTitle, 'w');
    if (!lines.length) print(U.logEmpty, 'd'); else print(U.logCount(lines.length), 'd');
    lines.forEach(l => print(l.t, l.c));
    flush();
    menu([{ label: U.back, fn: back, key: '0' }]);
  }
  // 結果を写す(コピー)。使えない端末では、選んで写せる文字として出す
  function copyText(t) { try { if (navigator.clipboard) navigator.clipboard.writeText(t).catch(() => print(t, 'd')); else print(t, 'd'); } catch (e) { print(t, 'd'); } }
  // ゲームパッド: 十字キー・左スティックで選び、A で決め、B で戻る。START で設定、Y で履歴
  let padOn = false, padPrev = {};
  function padLoop() {
    const gps = navigator.getGamepads ? [...navigator.getGamepads()] : [];
    const g = gps.find(Boolean);
    if (g) {
      const b = i => !!(g.buttons[i] && g.buttons[i].pressed), ay = g.axes[1] || 0;
      const now = { up: b(12) || ay < -0.6, down: b(13) || ay > 0.6, a: b(0), b: b(1), start: b(9), y: b(3) };
      const hit = k => now[k] && !padPrev[k];
      if (hit('up')) handleKey('ArrowUp');
      if (hit('down')) handleKey('ArrowDown');
      if (hit('a')) { if (queue.length) flush(); else if (sel < 0 && optEls.length) setSel(0); else handleKey('Enter'); }
      if (hit('b')) handleKey('Escape');
      if (hit('start')) handleKey('O');
      if (hit('y')) handleKey('L');
      padPrev = now;
    }
    requestAnimationFrame(padLoop);
  }
  window.addEventListener('gamepadconnected', () => { if (!padOn) { padOn = true; note(U.padOn); requestAnimationFrame(padLoop); } });
  // 起動した時の記録を、控えとして取っておく(記録と書架から戻せる)
  try { const m0 = localStorage.getItem(META_KEY); if (m0) store(NS + '_auto', { M: JSON.parse(m0), S: load(SAVE_KEY), t: Date.now() }); } catch (e) { }
  // 画面を消したり、ほかのアプリへ行ったら、音を止めて記録を残す
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { save(); saveMeta(); if (SNDOK() && SND.pause) SND.pause(); }
    else if (SNDOK() && SND.resume) SND.resume();
  });
  window.addEventListener('pagehide', () => { save(); saveMeta(); });
  // 別のタブで同じゲームが保存されたら、知らせる(続きが上書きされるのを防ぐ)
  window.addEventListener('storage', ev => { if (ev.key === SAVE_KEY && inRun()) note(U.otherTab); });
  // 思わぬ不具合で止まったときも、タイトルへ戻れるようにする
  let errN = 0;
  window.addEventListener('error', ev => {
    if (errN++ > 2) return;
    try { M.lastErr = new Date().toISOString().slice(0, 16) + ' ' + String(ev.message || '').slice(0, 160); saveMeta(); note(U.errMsg(String(ev.message || '').slice(0, 120))); if (!keymap['0']) keymap['0'] = () => { S = null; title(); }; } catch (e) { }
  });

  // 公開サイトの共通ボタン(⌂ホーム・⛶全画面。左上に固定)がある時は、上の帯に余白をとる
  [300, 1200, 3000].forEach(ms => setTimeout(() => { if (document.getElementById('shl-home')) document.body.classList.add('shell'); }, ms));

  // 検証用(ブラウザの開発ツールから呼ぶ)
  window.GAME = { get S() { return S; }, get M() { return M; }, chance, openEvent: id => { cls(); runEvent(id); }, showArt: id => { cls(); showArt(id); } };
  boot();
})();
