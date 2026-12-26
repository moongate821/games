// 数字と名前は全部ここ。絵も音も出さない（試験でそのまま読む）
export const SOUND={mizu:{n:'水',c:'#6fd0ff'},kane:{n:'鐘',c:'#ffe08a'},hi:{n:'火',c:'#ff9a4a'},kaze:{n:'風',c:'#a8f0c0'},uta:{n:'歌',c:'#ffb0d8'},yoru:{n:'夜',c:'#b79cff'}}
export const SK=Object.keys(SOUND)
export const EL={...SOUND,butsu:{n:'打',c:'#e8e0d0'}}
// 巻貝を1つで鳴らす（調律師）
export const SOLO={
 mizu:{n:'しずくの巻貝',mp:3,el:'mizu',pow:.7,all:1,st:['wet',1],d:'全員をぬらす。ぬれた敵には鐘がよく効く'},
 kane:{n:'鐘の巻貝',mp:4,el:'kane',pow:1.25,poise:1,d:'一体に強い鐘。構えもけずる'},
 hi:{n:'火の巻貝',mp:4,el:'hi',pow:1,st:['burn',.6],d:'一体を焼く。火がのこりやすい'},
 kaze:{n:'風の巻貝',mp:5,el:'kaze',pow:.75,all:1,poise:1,d:'全員の構えをけずる'},
 uta:{n:'歌の巻貝',mp:7,heal:.55,all:1,d:'味方みんなの傷を いやす'},
 yoru:{n:'夜の巻貝',mp:6,el:'yoru',pow:.5,st:['sleep',.7],d:'一体を ねむらせる'}}
// 和音：2つ重ねる（セリア）。並びは SK の順
export const CHORD={
 'mizu+kane':{n:'雷鳴',mp:8,el:'kane',pow:1.15,all:1,wetx:1,fx:'bolt',d:'全員に雷。ぬれた敵には 倍近く効く'},
 'mizu+hi':{n:'湯気',mp:6,el:'hi',pow:.55,all:1,st:['blind',.85],fx:'steam',d:'全員の目を くらます'},
 'mizu+kaze':{n:'氷雨',mp:9,el:'mizu',pow:1.2,all:1,st:['slow',.5],fx:'ice',d:'全員に氷。動きが にぶる'},
 'mizu+uta':{n:'慈雨',mp:11,heal:1.05,all:1,cure:1,fx:'rain',d:'味方みんなを いやし、わるい物を流す'},
 'mizu+yoru':{n:'黒い沼',mp:8,el:'yoru',pow:.7,all:1,st:['slow',.9],poise:1,fx:'mire',d:'全員の足を とる'},
 'kane+hi':{n:'爆ぜる鐘',mp:10,el:'hi',pow:2.3,poise:2,fx:'boom',d:'一体に とても強い火。構えを大きくけずる'},
 'kane+kaze':{n:'風の刃',mp:9,el:'kaze',pow:.68,hits:3,poise:1,fx:'blade',d:'一体を3回切る。1回ごとに構えをけずる'},
 'kane+uta':{n:'祈りの鐘',mp:16,heal:.8,all:1,wake:.5,fx:'holy',d:'倒れた仲間を起こし、みんなを いやす'},
 'kane+yoru':{n:'しじま',mp:9,el:'yoru',pow:.9,st:['hush',1],poise:3,fx:'hush',d:'一体の技を封じ、構えを大きくけずる'},
 'hi+kaze':{n:'炎の嵐',mp:12,el:'hi',pow:1.6,all:1,st:['burn',.5],fx:'storm',d:'全員を焼く 大きな火'},
 'hi+uta':{n:'熱',mp:9,buff:['atk',4],all:1,fx:'heat',d:'味方みんなの力が 4回ぶん上がる'},
 'hi+yoru':{n:'狐火',mp:8,el:'hi',pow:1.5,st:['burn',1],fx:'fox',d:'一体に ついて離れない火'},
 'kaze+uta':{n:'追い風',mp:9,buff:['haste',4],all:1,fx:'tail',d:'味方みんなが 速くなる'},
 'kaze+yoru':{n:'夜風',mp:9,el:'kaze',pow:.6,all:1,st:['sleep',.5],fx:'night',d:'全員を ねむりにさそう'},
 'uta+yoru':{n:'子守歌',mp:8,el:'uta',pow:.4,st:['sleep',1],heal:.35,all2:1,fx:'lull',d:'一体を深くねむらせ、味方を少し いやす'}}
export const chordKey=(a,b)=>{const[i,j]=[SK.indexOf(a),SK.indexOf(b)].sort((x,y)=>x-y);return SK[i]+'+'+SK[j]}
export const STAT={wet:'ぬれ',burn:'火',poison:'毒',sleep:'ねむり',blind:'目つぶし',slow:'にぶい',haste:'はやい',atk:'力↑',def:'守り↑',hush:'声封じ'}
// 仲間。g＝[はじめ, 1段ごと]
export const HERO={
 rito:{n:'リト',job:'調律師',hp:[44,8.6],mp:[16,2.4],atk:[8.5,2.2],def:[6,1.55],mag:[8,1.9],spd:[11,.5],w:'音叉の槌',skills:[['kiku',1],['ton',1],['kai',1],['shizume',4],['okosu',7],['dai',10],['nanashi',14]]},
 luna:{n:'ルナ',job:'盗賊',hp:[38,7.8],mp:[13,2],atk:[9.5,2.35],def:[5,1.35],mag:[6,1.4],spd:[14.5,.65],w:'短剣',skills:[['futatsu',1],['nusumu',2],['metsubushi',4],['kagenui',6],['kyusho',9],['samidare',13]]},
 gald:{n:'ガルド',job:'僧侶',hp:[56,10.8],mp:[15,2.2],atk:[10,2.2],def:[8,1.95],mag:[8.5,2.05],spd:[8,.36],w:'鉄の棍',skills:[['teate',1],['kuzushi',4],['mamori',6],['inori',8],['yobi',10],['tettsui',13]]},
 seri:{n:'セリア',job:'魔法使い',hp:[32,6.4],mp:[24,3.3],atk:[5.5,1.35],def:[4,1.2],mag:[12,2.75],spd:[10,.48],w:'譜の杖',skills:[['waon',1]]}}
export const SKILL={
 kiku:{n:'聞く',mp:0,k:'listen',d:'弱点と、次の技が分かる。共鳴が少したまる'},
 ton:{n:'トン、トトン',mp:4,pow:[.55,.4,.62],el:'kane',beats:[.55,1.0,1.2],d:'3回打つ。拍に合わせると とても強い'},
 kai:{n:'巻貝',mp:0,k:'solo',d:'録った音を1つ 鳴らす'},
 shizume:{n:'静めの音叉',mp:6,pow:[.8],el:'uta',st:['hush',1],poise:2,d:'技を封じて、構えをけずる'},
 okosu:{n:'呼び起こし',mp:8,k:'ally',buff:['haste',4],cure:1,d:'仲間1人を速くして、わるい物を取る'},
 dai:{n:'大音叉',mp:12,pow:[1.25],el:'kane',all:1,poise:1,d:'敵みんなに 鐘の一打ち'},
 nanashi:{n:'名のない歌',mp:18,k:'ally',all:1,heal:1.1,buff:['def',3],d:'味方みんなを いやし、守りを上げる'},
 futatsu:{n:'二つ刺し',mp:4,pow:[.68,.68],crit:.2,beats:[.42,.72],d:'すばやく2回'},
 nusumu:{n:'かすめ取る',mp:2,pow:[.6],steal:1,d:'切りつけて、金か食べ物を取る'},
 metsubushi:{n:'目つぶし',mp:5,pow:[.5],st:['blind',.9],d:'一体の攻撃が はずれやすくなる'},
 kagenui:{n:'影ぬい',mp:7,pow:[.7],poise:3,st:['slow',.8],d:'構えを大きくけずり、にぶくする'},
 kyusho:{n:'急所',mp:11,pow:[2],brk:1.7,d:'一撃。くずれた敵には さらに強い'},
 samidare:{n:'五月雨',mp:16,pow:[.62,.62,.62,.62,.7],rand:1,beats:[.4,.62,.84,1.06,1.4],d:'5回。相手は その時しだい'},
 teate:{n:'手当て',mp:5,k:'ally',heal:1.25,d:'1人の傷を いやす'},
 mamori:{n:'守りの構え',mp:6,k:'ally',all:1,buff:['def',4],d:'味方みんなの守りが上がる'},
 kuzushi:{n:'打ちくずし',mp:7,pow:[1.25],poise:3,d:'構えを大きく けずる'},
 inori:{n:'祈り',mp:12,k:'ally',all:1,heal:.95,d:'味方みんなの傷を いやす'},
 yobi:{n:'呼びもどす',mp:14,k:'ally',wake:.5,d:'倒れた仲間を 起こす'},
 tettsui:{n:'鉄槌',mp:15,pow:[2.4],poise:2,el:'butsu',d:'重い一撃'},
 waon:{n:'和音',mp:0,k:'chord',d:'音を2つ重ねて、大きな魔法にする'}}
// 敵。x＝[体力,攻,守,魔,速] の倍率。eye/ear＝見える・聞こえる広さ。mv＝技（b＝打つ秒。前ぶれから数える）
const mv=(n,pow,b,o={})=>({n,pow,b,ty:'p',tg:1,cue:'swing',an:'lunge',...o})
export const FOE={
 gob:{n:'ゴブリンの盗人',lv:2,x:[.8,.95,.9,.6,1.15],h:1.35,eye:6,ear:1,weak:['hi'],poise:2,voi:'chatter',mv:[mv('切りつけ',1,[.8]),mv('二度切り',.62,[.7,1.05],{w:.6})],drop:'niku'},
 gobar:{n:'ゴブリンの射手',lv:2,x:[.7,1.05,.75,.7,1.05],h:1.4,eye:8,ear:0,weak:['kaze'],poise:2,voi:'chatter',mv:[mv('ねらい矢',1.1,[1.15],{cue:'bow',an:'shoot'}),mv('早矢',.6,[.6,.95],{cue:'bow',an:'shoot',w:.5})],drop:'kinoko'},
 ant:{n:'酸吐きアリ',lv:3,x:[.95,.9,1.25,.7,.9],h:1.15,eye:0,ear:4,weak:['hi','kane'],res:['mizu'],poise:3,voi:'click',mv:[mv('かみつき',1,[.75],{cue:'click'}),mv('酸',.8,[1.1],{ty:'m',an:'shoot',cue:'spit',st:['poison',.4],w:.7})],drop:'kai'},
 water:{n:'水の精',lv:4,x:[.85,.8,.8,1.2,1.05],h:1.55,eye:3,ear:3,weak:['kane'],res:['mizu','hi'],poise:3,voi:'drip',fly:1,mv:[mv('しぶき',.75,[.9],{ty:'m',el:'mizu',tg:9,an:'cast',cue:'splash',st:['wet',.5]}),mv('水の腕',1,[.7,1.2],{ty:'m',el:'mizu',pm:.6,cue:'splash',w:.7})],drop:'kai'},
 skel:{n:'骨の槍兵',lv:6,x:[.95,1,1,.6,1],h:1.65,eye:3,ear:3,weak:['kane','hi'],res:['yoru'],poise:3,voi:'bone',mv:[mv('長い突き',1.1,[1]),mv('骨ぶるい',.7,[.7,1,1.45],{pm:.6,cue:'bone',w:.6})],drop:'hone'},
 skelar:{n:'骨の弓兵',lv:6,x:[.8,1.05,.8,.7,1.1],h:1.65,eye:9,ear:0,weak:['kane'],res:['yoru'],poise:2,voi:'bone',mv:[mv('遠矢',1.1,[1.25],{cue:'bow',an:'shoot'}),mv('矢ぶすま',.55,[.8,1.05,1.3],{cue:'bow',an:'shoot',tg:9,w:.4})],drop:'hone'},
 scream:{n:'叫ぶ屍',lv:7,x:[1.1,.9,.8,1,.8],h:1.6,eye:5,ear:2,weak:['hi','uta'],res:['yoru'],poise:3,voi:'groan',mv:[mv('つかみかかり',1,[1.1],{cue:'groan'}),mv('叫び',.6,[1.3],{ty:'m',tg:9,an:'cast',cue:'scream',st:['slow',.4],w:.7})],drop:'kinoko'},
 bone:{n:'骨の騎士',lv:8,x:[1.25,1.1,1.35,.6,.8],h:1.75,eye:4,ear:3,weak:['kane'],res:['yoru','kaze'],poise:5,voi:'armor',mv:[mv('大上段',1.4,[1.45],{cue:'heavy'}),mv('盾打ち',.9,[.7],{cue:'armor',st:['slow',.3]})],drop:'hone'},
 orc:{n:'オークの斧かつぎ',lv:10,x:[1.35,1.15,1,.5,.75],h:1.8,eye:5,ear:2,weak:['kaze','yoru'],poise:4,voi:'grunt',mv:[mv('斧の大振り',1.5,[1.35],{cue:'heavy'}),mv('肩からぶつかる',.9,[.65],{cue:'grunt'})],drop:'niku'},
 orcsh:{n:'オークの祈祷師',lv:10,x:[.95,.7,.85,1.25,.95],h:1.7,eye:5,ear:2,weak:['kaze'],res:['yoru'],poise:3,voi:'grunt',mv:[mv('火の玉',1.1,[1.15],{ty:'m',el:'hi',an:'cast',cue:'fire',st:['burn',.3]}),mv('力の太鼓',0,[],{self:['atk',3],ally:1,an:'cast',cue:'drum',w:.5})],drop:'kouso'},
 fire:{n:'火の精',lv:11,x:[.85,.8,.8,1.3,1.2],h:1.6,eye:6,ear:1,weak:['mizu'],res:['hi','kaze'],poise:3,voi:'crackle',fly:1,mv:[mv('火の粉',.72,[.7,1.1],{ty:'m',el:'hi',tg:9,pm:.55,an:'cast',cue:'fire'}),mv('抱きつく',1.2,[.9],{ty:'m',el:'hi',cue:'fire',st:['burn',.6]})],drop:'kouso'},
 bear:{n:'洞穴熊',lv:12,x:[1.6,1.25,.9,.4,.85],h:1.9,eye:2,ear:4,weak:['hi','uta'],poise:5,voi:'growl',mv:[mv('爪',1.1,[.85],{cue:'growl'}),mv('左右の爪',.8,[.8,1.25],{cue:'growl'}),mv('のしかかり',1.7,[1.7],{cue:'heavy',w:.4})],drop:'niku'},
 mantis:{n:'血鎌',lv:14,x:[1,1.25,.85,.6,1.35],h:1.75,eye:7,ear:1,weak:['hi'],res:['kaze'],poise:3,voi:'click',mv:[mv('鎌',1.05,[.55],{cue:'blade'}),mv('四つ鎌',.5,[.6,.85,1.1,1.6],{pm:.5,cue:'blade'})],drop:'kinoko'},
 wolf:{n:'影狼',lv:14,x:[.9,1.1,.85,.8,1.45],h:1.35,eye:3,ear:6,weak:['uta','hi'],res:['yoru'],poise:3,voi:'growl',mv:[mv('とびかかり',1.1,[.95],{cue:'growl'}),mv('影から',1,[.5],{cue:'hush',w:.6})],drop:'niku'},
 wind:{n:'風の精',lv:15,x:[.8,.7,.8,1.3,1.4],h:1.6,eye:4,ear:4,weak:['hi','yoru'],res:['kaze','mizu'],poise:3,voi:'whoosh',fly:1,mv:[mv('つむじ',.72,[.8,1.15,1.5],{ty:'m',el:'kaze',tg:9,pm:.42,an:'cast',cue:'whoosh'}),mv('真空',1.15,[1.05],{ty:'m',el:'kaze',cue:'whoosh'})],drop:'kouso'},
 beetle:{n:'夜の甲虫',lv:16,x:[1.3,1,1.75,.5,.7],h:1.25,eye:0,ear:5,weak:['hi','kane'],res:['butsu'],poise:6,voi:'click',mv:[mv('角',1.25,[1.2],{cue:'heavy'}),mv('羽音',.55,[.8,1.2],{ty:'m',tg:9,an:'cast',cue:'buzz',st:['blind',.3]})],drop:'kai'},
 imp:{n:'小悪魔',lv:18,x:[.75,1,.8,1.15,1.45],h:1.4,eye:7,ear:3,weak:['kane','uta'],res:['yoru','hi'],poise:2,voi:'chatter',fly:1,mv:[mv('三つまた',.95,[.5],{}),mv('からかう',.8,[.6,1.35],{pm:.7,cue:'chatter',st:['hush',.3]})],drop:'kouso'},
 priest:{n:'死の司祭',lv:18,x:[1,.7,.9,1.35,.95],h:1.75,eye:5,ear:3,weak:['uta','kane'],res:['yoru'],poise:4,voi:'chant',mv:[mv('黒い手',1.1,[1.25],{ty:'m',el:'yoru',an:'cast',cue:'chant'}),mv('ねむりの経',.35,[1.5],{ty:'m',el:'yoru',tg:9,an:'cast',cue:'chant',st:['sleep',.45]}),mv('呼びもどし',0,[],{healAlly:.35,an:'cast',cue:'chant',w:.5})],drop:'hone'},
 incu:{n:'夢売り',lv:19,x:[1,.9,.85,1.3,1.2],h:1.75,eye:6,ear:3,weak:['kane'],res:['yoru','uta'],poise:3,voi:'chant',fly:1,mv:[mv('夢の針',.65,[.7,1.15,1.35],{ty:'m',el:'yoru',pm:.55,cue:'blade'}),mv('あまい煙',.6,[1.2],{ty:'m',tg:9,an:'cast',cue:'hush',st:['blind',.4]})],drop:'kouso'},
 hell:{n:'黒い騎士',lv:20,x:[1.35,1.25,1.3,.8,.9],h:1.8,eye:5,ear:3,weak:['mizu','uta'],res:['hi'],poise:5,voi:'armor',mv:[mv('火の太刀',1.35,[1.25],{el:'hi',cue:'heavy',st:['burn',.4]}),mv('踏みこみ三段',.65,[.7,1.1,1.6],{pm:.65,cue:'armor'})],drop:'hone'},
 abyss:{n:'深淵の騎士',lv:23,x:[1.3,1.3,1.25,.9,1.05],h:1.85,eye:6,ear:0,weak:['uta','kane'],res:['yoru'],poise:5,voi:'armor',mv:[mv('夜の太刀',1.35,[1.5],{el:'yoru',cue:'hush'}),mv('音のない突き',1.1,[.6],{cue:'hush'})],drop:'hone'},
 apost:{n:'奈落の使徒',lv:23,x:[1.05,.8,1,1.4,1],h:1.85,eye:7,ear:0,weak:['uta','hi'],res:['yoru','kaze'],poise:4,voi:'chant',mv:[mv('二つの闇',.8,[.9,1.5],{ty:'m',el:'yoru',tg:9,pm:.6,an:'cast',cue:'chant'}),mv('名を食う',1.1,[1.25],{ty:'m',cue:'hush',st:['hush',.7]})],drop:'kouso'},
 eater:{n:'死を食う者',lv:24,x:[1.7,1.2,.95,.7,.8],h:2,eye:3,ear:5,weak:['hi','kane'],poise:6,voi:'groan',mv:[mv('大口',1.6,[1.6],{cue:'groan',drain:.4}),mv('腕の雨',.6,[.7,1,1.3,1.75],{pm:.55,cue:'groan'})],drop:'niku'},
 sdragon:{n:'影の竜',lv:26,x:[2.2,1.25,1.2,1.2,.9],h:2.4,eye:6,ear:4,weak:['uta','kane'],res:['yoru'],poise:7,voi:'roar',mv:[mv('影の息',1,[1.7],{ty:'m',el:'yoru',tg:9,an:'breath',cue:'inhale'}),mv('尾',1.3,[1.05],{cue:'heavy'})],drop:'niku'}}
// 主。ph＝体力がこの割合を切ると、次の段へ
export const BOSS={
 b_water:{n:'水を抱く者',lv:5,x:[6.1,.95,1,1.15,1.05],h:2.7,weak:['kane'],res:['mizu','hi'],poise:8,voi:'drip',fly:1,boss:1,mv:[
  mv('大つぶ',1.05,[1],{ty:'m',el:'mizu',cue:'splash',an:'cast'}),mv('さざ波',.55,[.8,1.3,1.8],{ty:'m',el:'mizu',tg:9,pm:.42,cue:'splash',an:'cast',st:['wet',.6]}),mv('抱きよせる',1.6,[1.9],{ty:'m',el:'mizu',cue:'inhale',ph:1,w:.8})]},
 b_dull:{n:'首なしの鐘つき',lv:9,x:[6.6,1.12,1.2,.9,.9],h:2.6,weak:['uta','hi'],res:['yoru'],poise:9,voi:'armor',boss:1,mv:[
  mv('鐘つきの太刀',1.35,[1.4],{cue:'bell'}),mv('二つ鳴り',.8,[.8,1.6],{pm:.7,cue:'bell'}),mv('三つ鳴り',.55,[.9,1.35,2.1],{tg:9,ty:'m',el:'kane',pm:.5,cue:'bell',an:'cast',ph:1})]},
 b_dragon:{n:'炉の竜',lv:13,x:[7.2,1.15,1.15,1.15,.9],h:3.3,weak:['mizu'],res:['hi'],poise:10,voi:'roar',boss:1,mv:[
  mv('かみくだき',1.35,[1.1],{cue:'growl'}),mv('尾の一なぎ',.85,[1.35],{tg:9,cue:'heavy'}),mv('火の息',.5,[1.6,2,2.4],{ty:'m',el:'hi',tg:9,pm:.5,an:'breath',cue:'inhale',st:['burn',.35]}),mv('炉心の火',1.35,[2.3],{ty:'m',el:'hi',tg:9,an:'breath',cue:'inhale',ph:1,w:.6})]},
 b_wyvern:{n:'風切りの翼竜',lv:17,x:[6.9,1.2,1,1.15,1.3],h:3.2,weak:['kane','hi'],res:['kaze'],poise:9,voi:'screech',fly:1,boss:1,mv:[
  mv('急降下',1.45,[1.75],{cue:'screech'}),mv('羽ばたき',.5,[.7,1.05,1.4,1.75],{ty:'m',el:'kaze',tg:9,pm:.4,an:'cast',cue:'whoosh'}),mv('爪の二連',.85,[.55,.95],{pm:.8,cue:'blade'}),mv('嵐の輪',.62,[.9,1.2,1.9,2.2],{ty:'m',el:'kaze',tg:9,pm:.48,an:'cast',cue:'whoosh',ph:1})]},
 b_lich:{n:'指揮をする骸',lv:21,x:[7.1,.9,1.05,1.35,1.05],h:2.8,weak:['uta','kane'],res:['yoru'],poise:9,voi:'chant',boss:1,mv:[
  mv('四分の拍',.6,[.7,1.2,1.7,2.2],{ty:'m',el:'yoru',pm:.5,cue:'baton',an:'cast'}),mv('休符のある拍',.62,[.7,1.2,2.2],{ty:'m',el:'yoru',tg:9,pm:.5,cue:'baton',an:'cast'}),mv('ねむりの楽章',.3,[1.6],{ty:'m',tg:9,cue:'chant',an:'cast',st:['sleep',.5],w:.6}),mv('三連符',.62,[.8,1,1.2,1.8,2,2.2],{ty:'m',el:'yoru',tg:9,pm:.32,cue:'baton',an:'cast',ph:1})]},
 b_void:{n:'虚ろな守り',lv:25,x:[7.4,1.3,1.35,1.1,1.05],h:2.8,weak:['uta'],res:['yoru','butsu'],poise:11,voi:'armor',boss:1,mv:[
  mv('音のない太刀',1.35,[1.15],{cue:'hush'}),mv('ずらした二太刀',.85,[.8,1.75],{pm:.8,cue:'hush'}),mv('何も無い',.95,[2],{ty:'m',el:'yoru',tg:9,an:'cast',cue:'hush'}),mv('五つの太刀',.5,[.7,.95,1.4,1.65,2.3],{pm:.5,cue:'hush',ph:1})]},
 // 全部「トン、トトン」
 king:{n:'名もなき王',lv:27,x:[7.6,1.2,1.15,1.2,1],h:3.1,weak:['uta'],res:['yoru'],poise:12,voi:'hush',boss:1,king:1,mv:[
  mv('王の杖',.62,[.9,1.62,1.86],{pm:.62,cue:'staff'}),mv('玉座の影',.45,[1,1.8,2.07],{ty:'m',el:'yoru',tg:9,pm:.42,cue:'staff',an:'cast'}),mv('十年',.6,[1.2,2.16,2.48],{ty:'m',tg:9,pm:.5,cue:'staff',an:'cast',ph:1})]}}
// 層。foes＝出る組。env＝場所の音とひびき
export const LAYER=[null,
 {n:'沈んだ水路',s:'mizu',lv:1,boss:'b_water',cell:[17,17],foes:[['gob'],['gob','gobar'],['ant'],['gob','ant'],['water'],['gobar','gobar'],['water','ant']],line:'とじた まぶたに 水の音',back:'水'},
 {n:'逆さ鐘楼',s:'kane',lv:5,boss:'b_dull',cell:[17,17],foes:[['skel'],['skel','skelar'],['scream'],['skelar','skelar'],['scream','skel'],['bone'],['bone','skelar']],line:'おかの 鐘が ひとつ 鳴る',back:'鐘'},
 {n:'眠らぬ炉',s:'hi',lv:9,boss:'b_dragon',cell:[17,19],foes:[['orc'],['fire','fire'],['orc','orcsh'],['bear'],['fire','orcsh'],['orc','orc'],['bear','fire']],line:'ねむる 炉ばたに 槌の歌',back:'槌と 火'},
 {n:'風の鳥籠',s:'kaze',lv:13,boss:'b_wyvern',cell:[19,19],foes:[['mantis'],['wolf','wolf'],['wind'],['beetle'],['wind','mantis'],['wolf','wolf','wind'],['beetle','mantis']],line:'よあけの 鳥が 窓を たたく',back:'鳥と 風'},
 {n:'無人の歌劇場',s:'uta',lv:17,boss:'b_lich',cell:[19,19],foes:[['imp','imp'],['priest'],['incu','imp'],['hell'],['priest','hell'],['incu','incu'],['hell','imp','imp']],line:'かすかな 歌を ポケットに',back:'歌'},
 {n:'音の無い底',s:'yoru',lv:21,boss:'b_void',cell:[19,21],foes:[['abyss'],['apost'],['eater'],['abyss','apost'],['sdragon'],['abyss','abyss'],['apost','eater']],line:'えがおで 呼ぶよ その名前',back:'声'},
 {n:'名もなき王の間',s:null,lv:25,boss:'king',cell:[9,25],foes:[],line:'れんがの 道を 帰っておいで',back:'名前'}]
// 潜る前の約束（しばり）：守って主を倒すと、棚に印がのこる
export const VOW={yami:{n:'灯を つけない',k:1.4,d:'はじめから終わりまで、耳だけで歩く'},kusuri:{n:'道具を 使わない',k:1.2,d:'薬も油も けむり玉も 使えない（針と小石は使える）'},pittari:{n:'受けは ぴったりだけ',k:1.4,d:'「よし」が無くなる。外せば そのまま受ける'},gasso:{n:'合奏を しない',k:1.2,d:'共鳴がたまっても 使えない'},yasumi:{n:'野営で 休まない',k:1.3,d:'火のそばで 傷が もどらない'}}
export const ITEM={
 yaku:{n:'薬草',p:20,d:'1人の傷を 60 いやす',heal:60},yaku2:{n:'にがい薬',p:80,d:'1人の傷を 180 いやす',heal:180,from:3},
 ame:{n:'のどあめ',p:60,d:'1人の息を 25 もどす',mp:25,from:2},ki:{n:'気つけ薬',p:90,d:'倒れた仲間を 起こす',wake:.4},
 abura:{n:'灯油',p:25,d:'角灯に 120 足す',oil:120},hari:{n:'錠前の針',p:30,d:'錠前を開ける時に使う'},
 ishi:{n:'小石',p:3,d:'投げて 音を立てる'},kemuri:{n:'けむり玉',p:50,d:'戦いから かならず逃げる'},
 kaeri:{n:'帰りの縄',p:60,d:'街へ もどる'}}
export const FOOD={kinoko:{n:'きのこ',d:'耳がよくなる（音の線が 遠くまで届く）',b:'ear'},niku:{n:'肉',d:'力が 一割上がる',b:'atk'},kai:{n:'貝',d:'体力の上限が 一割五分上がる',b:'hp'},kouso:{n:'香草',d:'息を使う量が 二割へる',b:'mp'},hone:{n:'骨のだし',d:'守りが 一割五分上がる',b:'def'}}
// かざり（1人1つ）
export const CHARM={
 suzu:{n:'小さな鈴',d:'受けの間が 少し長い',par:.03},hane:{n:'白い羽根',d:'速さ +3',spd:3},tetsu:{n:'鉄の腕輪',d:'力 +8%',atk:.08},uroko:{n:'竜の鱗',d:'火の傷が 半分',half:'hi'},
 shizuku:{n:'しずくの石',d:'歩くと 少しずつ傷がなおる',regen:1},himo:{n:'編みひも',d:'共鳴が たまりやすい',res:.4},kagami:{n:'割れた鏡',d:'夜の傷が 半分',half:'yoru'},megane:{n:'片めがね',d:'当てが 出やすい',crit:.12},
 kan:{n:'息の管',d:'息の上限 +20%',mp:.2},tate:{n:'小さな盾',d:'守り +10%',def:.1},kobin:{n:'青い小びん',d:'敵を倒すと 息が 3 もどる',kmp:3},fue:{n:'骨の笛',d:'逃げるのに 失敗しない',flee:1}}
export const PERK=[null,'泉の水：街にもどると 薬草が 3つまで ただで もらえる','鐘の合図：いつでも 街へ帰れる','槌の耳：武器と防具を さらに 強くできる','朝の鳥：宿に泊まると 朝の元気（力と守りが上がる）','みちづれの歌：戦いのはじめから 共鳴が 25','名を呼ぶ声：倒れても 1度だけ 起き上がる']
export const xpNeed=l=>Math.round(12+l*l*1.55+l*9)
export const DIFF=[{n:'やさしい',dmg:.65,win:1.5,foe:.85},{n:'ふつう',dmg:1,win:1,foe:1},{n:'きびしい',dmg:1.55,win:.8,foe:1.28}]
// 旋律の札：階を下りるたび3枚から1枚。街へ帰ると消える。数の足し算でなく、遊び方が変わる物だけ
export const CARD={
 m1:{s:'mizu',n:'しずくの輪',d:'受けの輪が 大きくなる。外しても 傷が 三割へる'},m2:{s:'mizu',n:'底の流れ',d:'灯を消して歩くと、足音が まったくしない'},
 m3:{s:'mizu',n:'ぬれねずみ',d:'敵は はじめから ずぶぬれ'},m4:{s:'mizu',n:'水かがみ',d:'敵の次の技が いつも見える'},
 k1:{s:'kane',n:'撞木返し',d:'ぴったり受けると、受けるはずだった傷を そのまま返す'},k2:{s:'kane',n:'余韻',d:'ぴったり打つと、もう一度 半分の力で鳴る'},
 k3:{s:'kane',n:'破れ鐘',d:'手仕事がうまくいくと、その階の敵が みんな目を回す'},k4:{s:'kane',n:'時の鐘',d:'敵の構えをくずすと、残りの敵の番も 後ろへずれる'},
 h1:{s:'hi',n:'埋み火',d:'灯の油が へらない。灯の明かりは 少しせまい'},h2:{s:'hi',n:'油ぶね',d:'火のついた敵が 倍の速さで燃える'},
 h3:{s:'hi',n:'はぜる音',d:'倒れた敵が はじけて、残りの敵を 焼く'},h4:{s:'hi',n:'炉の息',d:'くずれた敵への傷が 六割ふえる'},
 a1:{s:'kaze',n:'先ぶれ',d:'戦いは いつも こちらの番から'},a2:{s:'kaze',n:'草笛',d:'ぴったり受けた人の番が すぐ回ってくる'},
 a3:{s:'kaze',n:'つむじ',d:'逃げると、敵のふところから 宝を1つ取って逃げる'},a4:{s:'kaze',n:'追い風の靴',d:'階を下りるたび、みんなの速さが +2'},
 u1:{s:'uta',n:'鼻歌',d:'ぴったり受けるたび、みんなの傷が 少しなおる'},u2:{s:'uta',n:'輪唱',d:'和音と巻貝が、次の自分の番に 半分の力でもう一度鳴る'},
 u3:{s:'uta',n:'みちづれ',d:'共鳴が 戦いの後も 残り、二倍たまる'},u4:{s:'uta',n:'子守',d:'ねむった敵への最初の一撃が 三倍'},
 y1:{s:'yoru',n:'黒い布',d:'灯を消している間、敵の目も耳も 半分'},y2:{s:'yoru',n:'名残',d:'体力が三割より少ない人は、力が 倍'},
 y3:{s:'yoru',n:'夜の客',d:'灯を消して始めた戦いは、敵が 目つぶしで始まる'},y4:{s:'yoru',n:'影ふみ',d:'気づかれる前に入ると、敵の構えが いきなりくずれる'}}
export const SET={mizu:{n:'大潮',d:'戦いのはじめに 大波が来て、敵をみんな押し流す'},kane:{n:'時報',d:'味方の番が来るたび 鐘が鳴り、敵みんなを打つ'},hi:{n:'業火',d:'敵は いつも燃えている。火の技は 2回当たる'},
 kaze:{n:'暴風',d:'3回動くごとに、もう1回 動ける'},uta:{n:'合唱',d:'合奏が、半分の共鳴で 打てる'},yoru:{n:'真夜中',d:'灯を消して始めた戦いは、敵の最初の番が 来ない'}}
// 迷宮の出来事。a/b＝選べる2つ。効き目は state.js の eventDo が読む
export const EVENT=[
 {n:'井戸の底の財布',t:'水の無い井戸の底に、古い財布が落ちている。口が、少し動いた。',a:['拾う',{gold:1.6,foe:1}],b:['ふたをして行く',{mp:.3}]},
 {n:'折れた音叉',t:'ふた又の片方が折れた音叉。たたくと、かすれた音がまだ出る。',a:['たたいてみる',{card:1,hp:-.18}],b:['荷物に入れる',{gold:1}]},
 {n:'口をきかない行商人',t:'敷物の上に小びんが3つ。値札は無い。行商人は、こちらの手もとだけを見ている。',a:['食べ物をわたす',{food:-1,item:'yaku2'}],b:['頭を下げて行く',{hp:.12}]},
 {n:'古い鏡の枠',t:'鏡は無く、枠だけが立っている。向こう側に、少し遅れて自分が立った。',a:['手をのばす',{xp:1.2,mp:-.3}],b:['枠をたおす',{noise:1,charm:1}]},
 {n:'雨の降らない天窓',t:'地面の下なのに、天窓がある。ガラスの上に、雨のあとだけが残っている。',a:['下で休む',{hp:.35,turn:40}],b:['油をためる',{oil:90}]},
 {n:'さびた鍵束',t:'鍵が14本。どれも同じ形に見えるが、1本だけ高い音がする。',a:['1本ぬく',{item:'hari',n:2}],b:['束ごとふる',{noise:1,gold:1.4}]},
 {n:'名前の無い墓標',t:'石が1つ。名前の所だけ、ていねいにけずってある。だれかが、花の代わりに小石を3つ置いた。',a:['石を足す',{item:'ishi',n:-1,xp:1}],b:['小石をもらう',{item:'ishi',n:3}]},
 {n:'湯気の出る釜',t:'火の無い釜から、湯気が出ている。中身は、だれかの夕飯のにおいがする。',a:['食べる',{hp:.5,st:1}],b:['においだけ持って行く',{food:1}]},
 {n:'鳴らないオルゴール',t:'ねじは巻いてある。ふたを開けると、歯だけが動く。',a:['歯を1本なおす',{res:50}],b:['ねじを取る',{card:1,oil:-60}]},
 {n:'かたほうの靴',t:'子どもの靴が、かたほうだけ。つま先が、下の階のほうを向いている。',a:['向きに従う',{reveal:1}],b:['そろえて置く',{hp:.15,mp:.15}]},
 {n:'針の無い時計',t:'文字盤だけの時計。耳を当てると、秒は進んでいる。',a:['1分だけ聞く',{turn:60,mp:.6}],b:['裏のふたを開ける',{gold:1.2,trap:1}]},
 {n:'井戸からの返事',t:'のぞきこんで、息をついた。同じ息が、下から返ってきた。',a:['もう一度、息をつく',{foe:1,card:1}],b:['ふたをする',{hp:.1}]}]
// 重しの鐘：段ごとに1つずつ足される決まり
export const OMOSI=[null,'敵が 1割 強くなる','宝が 1つ へる','敵の耳が 1マス 遠くまで届く','薬の効き目が 7割になる','敵が 1組 ふえる','受けの間が 1割 短くなる','灯の油が 1.5倍 へる','主の構えが 3割 かたくなる','階を下りても 傷がなおらない','敵が、はじめから こちらの居場所を知っている']
// 棚に並ぶ「音」。迷宮で録る。f＝synth の名前、l＝出る層
export const OTO=[['shizuku','石に落ちるしずく',1],['sui','水門の息',1],['kawa','遠い水音',1],['hashi','舟のもやい綱',1],['kane_ko','小さな鐘',2],['kane_o','ひび割れた大鐘',2],['hone','骨の鳴る階段',2],['tsuna','鐘の綱',2],['ro','炉の寝息',3],['tsuchi','だれもいない槌',3],['joki','蒸気の笛',3],['zaru','砂の落ちる音',3],['kago','鳥籠の戸',4],['fukin','風切り羽',4],['kazami','風見の軸',4],['mado','窓をたたく枝',4],['maku','幕のすれる音',5],['hyoshi','指揮棒の3拍',5],['isu','空いた席',5],['bin','酒場のびん',5],['kokyu','自分の息',6],['kagi','家の鍵',6],['nabe','夕飯の鍋',6],['ashioto','だれかの足音',6]]
