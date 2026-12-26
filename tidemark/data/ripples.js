// 水辺の八つの寄り道。座標は調べる側のマス。元の地形・物語・隠し物には手を入れない。
(()=>{
 const T=window.TG
 const quests=[
  {id:'kazari',title:'片耳の風鈴',name:'ネジカニ',kind:'crab',color:'#ffb853',at:[10,8,1],where:'工房の東、職人の家から南へ。石畳の右端から岩棚を東向きに調べよう。',
   intro:'片っぽの鋏で風鈴を作ったら、片っぽの音しかせん。橋の両側で、音をひとつずつ拾ってくれんか。',item:'koyaku',
   tasks:[[1,6,0,'工房の西の岩','鋏の先ほどの銅片が、ちりん、と低く鳴った。'],[36,8,2,'動力室の南東の岩棚','硝子の欠片を波が弾いた。細い音がいつまでも残る。']],
   ask:'二つ合わすと、ちゃんと和音になる。どっちを風上に吊ろう？',choices:['銅を先に','硝子を先に'],end:['ちりん、りん。親方が戸を開ける時の音じゃ。','りん、ちりん。こいつは弟子の返事じゃな。'],effect:'橋に二色の風鈴が揺れる。'},
  {id:'kokuso',title:'一粒の田んぼ',name:'ムギネ',kind:'mouse',color:'#ffde83',at:[19,9,0],where:'畑と溜め池の間の土手。浮き蓋の道のすぐ北、東向き。',ordered:true,
   intro:'ぼくの畑、茶碗一杯の広さしかないんだ。種を拾ってから、お水をひとしずく。順番、忘れないでね。',item:'hoshii',
   tasks:[[21,5,1,'池の北西のふち','もみ殻の隙間に、一粒だけ丸々と太った種がある。'],[26,15,2,'池の南岸、大サイロの門の北','葉先にたまった露を、種のくぼみにそっと移した。']],
   ask:'芽が出た！　茶碗は一つ。実ったら何を作ろう？',choices:['ぱりぱりのおこげ','とろとろのおかゆ'],end:['じゃあ、鍋の底はぼくがもらう。','ふうふうして食べよう。二人で交代ね。'],effect:'土手に光る穂と綿毛が舞う。'},
  {id:'ori',title:'水を縫う糸',name:'ハタネコ',kind:'cat',color:'#ff96bc',at:[15,2,1],where:'染め屋と問屋の間。北通りの壁に糸が一本。', 
   intro:'水に映った月が二つに裂けたの。紅い池と藍の池で、ほつれた糸を取ってきて。爪に引っかけないようにね。',item:'ame',
   tasks:[[7,5,0,'染め屋の真南、紅の池','底の石に絡んだ紅い糸。指に巻くとほんのり温かい。'],[31,5,2,'文書蔵の南西、藍の池','波頭から藍の糸を引く。濡れているのに指が染まらない。']],
   ask:'ほら、つながった。縫い目にどんな柄を入れようか。',choices:['紅の金魚','藍の金魚'],end:['尾びれが動いた！　ちょっと、待ちなさいよ。','しっ。追いかけると夜に溶けちゃう。'],effect:'染め池に糸で縫った金魚が泳ぐ。'},
  {id:'hi',title:'栞をなくした夜',name:'シオリフクロウ',kind:'owl',color:'#91f8e2',at:[10,7,2],where:'閲覧室から南の広場。東の水際を右へ向いて調べる。',ordered:true,
   intro:'いいところで居眠りをした。最後に読んだ一行を探しておくれ。まず西の棚、次は東の棚じゃ。',item:'shiranami',
   tasks:[[13,12,0,'南の書棚の西側。棚の下から北へ','石の背に細い文字。「海を知らない鳥は」'],[25,12,1,'南の書棚の東側。棚の下から北へ','「空を泳いで、海を探した」。端に小さな羽根の絵。']],
   ask:'そうそう、そこじゃ。次の頁は真っ白でな。お前さんなら、鳥をどこへ連れていく？',choices:['朝の水平線','星の海'],end:['水平線なら、空も海も同じ枝に止まれる。','それはいい。夜なら、わしもついていける。'],effect:'中央の石橋に紙の鳥が渡る。'},
  {id:'ro',title:'湯気のやかん',name:'ユゲマル',kind:'frog',color:'#ff9564',at:[10,6,1],where:'西の大水門の広場。北東の角から熱い水面へ。',ordered:true,
   intro:'やかんが三日も鳴きっぱなしだ。まず冷やして、それから息を抜くんだぞ。逆だと、おれまで飛ぶ。',item:'chazuke',
   tasks:[[23,5,2,'北通り、中央の配管の東側','水が管の肩まで上がる。金属が小さく縮む音がした。'],[8,11,0,'西の大水門の右端の外側','ふたを少し持ち上げた。白い湯気がくるりと輪を描く。']],
   ask:'静かになったら、ちょっと寂しいな。おれの笛をつけてもいいか？',choices:['低い汽笛に','軽い口笛に'],end:['ぼう。船に乗ってるみたいだろ。','ぴゅい。あれ、おれの声とそっくりだ。'],effect:'西の水門に湯気の輪が昇る。'},
  {id:'shio',title:'配達先は風まかせ',name:'カゼウサギ',kind:'rabbit',color:'#ffc1dc',at:[13,5,2],where:'喫茶店の南東、浮き橋より西の堀のふち。', 
   intro:'お茶の招待状を飛ばしたら、風に宛名を消されちゃった。お堀の両岸から、落とし主の印を探して。',item:'himono',
   tasks:[[7,7,0,'西の石畳から堀を東向きに','小さな足跡の押し花。花びらは三枚、耳は二本。'],[33,10,1,'東の石畳から本部の横の堀へ','切手の裏に「いつも走っているあなたへ」と書いてある。']],
   ask:'えっ、私が招かれたの？　座って飲むお茶なんて久しぶり。何にしよう。',choices:['桜のお茶','薄荷のお茶'],end:['お日さまの匂いがするね。','耳の先まで風が通った！'],effect:'喫茶店の前を花びらが流れる。'},
  {id:'ishi',title:'星を量る石',name:'ホシガメ',kind:'turtle',color:'#80d8ff',at:[8,8,1],where:'入口の広間の南東。水位を変えるには先に起動盤を動かす。', 
   intro:'昔、甲羅の上で星を数えた。二つだけ、石の中に落としてきたんだ。光る筋をなぞってくれるかい。',item:'michishio',
   tasks:[[5,8,0,'入口の広間、起動盤の真南','白い筋の先に小さな星。掌に乗せても重さがない。'],[28,5,2,'北の回廊を東へ。深い淵の東寄りの南壁','石の奥に、もう一つの星がまたたいた。']],
   ask:'二つあれば、線が引ける。何の形に見える？',choices:['舟のへさき','亀の甲羅'],end:['なら、今夜はわしが帆になるよ。','ずいぶん大きく描いてくれたねえ。'],effect:'入口の岩肌に星座が浮かぶ。'},
  {id:'gaiwa',title:'海の向こうの返事',name:'ナミクジラ',kind:'whale',color:'#88efff',at:[22,14,1],where:'大水門へ上る道の東、外海に面した根もとの道。',ordered:true,
   intro:'向こう岸へ声を送ったら、半分しか帰ってこない。西の崖で拾って、東の海へ返してくれる？',item:'shiranami',
   tasks:[[5,14,0,'入口近くの西の崖。道から北へ','岩の割れ目から、長く低い声。「た、だ……」'],[29,14,2,'根もとの道の東の端、外海側','白い波がはじける。「……い、ま」。声がつながった。']],
   ask:'もう一度聞こえたら、いっしょに返事してくれる？',choices:['「おかえり！」','そっと手を振る'],end:['聞こえた。今度は、ぜんぶ。','波も手を振ってる。見える？'],effect:'外海に潮吹きと虹色のしぶきが上がる。'}
 ]
 const note=text=>['語り','',text],key=q=>'ripple_'+q.id
 const state=(S,q)=>S.flags[key(q)]||0
 const done=(S,q)=>state(S,q)>=8
 const found=(S,q,i)=>!!(state(S,q)&(2<<i))
 const ready=(S,q)=>state(S,q)===7
 const count=S=>quests.filter(q=>done(S,q)).length
 const later=(q,S,i)=>i===1&&q.ordered&&!found(S,q,0)
 const on=q=>'talk:'+key(q)
 const byMap=Object.fromEntries(quests.map(q=>[q.id,q]))
 function register(m,x,y,v){
   const k=x+','+y
   if(m.spots[k]||m.doors?.[k]||m.portals?.[k]||m.exits?.[k]||m.people.some(p=>p.x===x&&p.y===y))throw Error('寄り道の重複 '+m.id+' '+k)
   m.spots[k]={name:'水辺の光',ripple:v}
 }
 for(const q of quests){
   const m=T.MAPS[q.id],k=key(q),who=on(q),say=t=>[q.name,'',t]
   T.NAME_COLOR[q.name]=q.color
   register(m,q.at[0],q.at[1],-1)
   T.STORY.push({id:k,on:who,if:S=>!state(S,q),effect:S=>{S.flags[k]=1},lines:[
    note('水面がふるえ、小さな影がこちらを向いた。'),say(q.intro),note('【'+q.title+'】メニューの「寄り道帳」で場所と水位を確認できる。')]})
   q.tasks.forEach(([x,y,t,label,text],i)=>{
    register(m,x,y,i)
    T.STORY.push({id:k+i,on:who+i,if:S=>!!state(S,q)&&!found(S,q,i)&&S.tide===t&&!later(q,S,i),
      effect:S=>{S.flags[k]|=2<<i},lines:[note(text),note(S=>ready(S,q)?q.name+'のところへ戻ろう。':'手がかり　1／2　残りは寄り道帳で確認できる。')]})
   })
   T.STORY.push({id:k+'Finish',on:who,if:S=>ready(S,q),lines:[say(q.ask)],choice:q.choices.map((label,i)=>[label,S=>{
     if(!ready(S,q))return
     S.flags[k]=8+i
     S.items[q.item]=(S.items[q.item]||0)+1
    },[say(q.end[i]),note('【'+q.title+'】'+T.ITEMS[q.item].name+'を受け取った。'+q.effect)]])})
 }
 function interact(S,index){
   const q=byMap[S.map],n=state(S,q)
   const tell=(...lines)=>[{t:'say',name:q.title,lines:lines.map(note)}]
   if(index<0){
    if(!n&&S.tide!==q.at[2])return tell('小さな泡が、文字の形に並んだ。「'+T.TIDE_NAMES[q.at[2]]+'で会おう」')
    if(!n||ready(S,q))return [{t:'talk',name:q.name,on:on(q)}]
    return [{t:'say',name:q.name,lines:[[q.name,'',done(S,q)?q.end[n-8]:q.intro],note(done(S,q)?q.effect:'残りの手がかりは寄り道帳に記してある。')]}]
   }
   const [x,y,t,label,text]=q.tasks[index]
   if(!n)return tell('小さな足跡のような光が、水辺のどこかへ続いている。')
   if(done(S,q)||found(S,q,index))return tell(text)
   if(later(q,S,index))return tell('まだ静かだ。寄り道帳の一つ目を先に調べよう。')
   if(S.tide!==t)return tell('刻まれた印は「'+T.TIDE_NAMES[t]+'」。水位が合えば何かが起きそうだ。')
   return [{t:'talk',name:label,on:on(q)+index}]
 }
 function journal(S){
   const ui=T.ui,all=[T.lanterns.started(S)?{label:'葦原・三つの帰り灯',right:T.lanterns.done(S)?'完了':'灯し帳',desc:'コヨリの手紙と柱の場所を読む。',open:()=>T.lanterns.journal(S)}:null].filter(Boolean)
   for(const q of quests){
    const n=state(S,q),m=T.MAPS[q.id]
    if(!n && S.map!==q.id && S.area!==q.id && !S.flags['ch'+(quests.indexOf(q)+2)])continue
    const where=q.where+'　'+(n?'':'【'+T.TIDE_NAMES[q.at[2]]+'】')
    const status=done(S,q)?'完了':ready(S,q)?'報告':n?((n===1?0:1)+'/2'):'気配'
    const open=()=>{
     const rows=[{label:n?q.name:'水辺の気配',right:status,desc:where}]
     if(n){
      for(const [i,p] of q.tasks.entries())rows.push({label:'手がかり '+(i+1),right:done(S,q)||found(S,q,i)?'発見':T.TIDE_NAMES[p[2]],desc:later(q,S,i)&&!done(S,q)?'先に一つ目を調べよう。':p[3]+'。'+(found(S,q,i)||done(S,q)?p[4]:'光に向かって調べよう。')})
      rows.push({label:done(S,q)?q.choices[n-8]:'依頼の言葉',desc:done(S,q)?q.effect:q.intro})
     }
     ui.list({detail:true,x:252,y:62,w:366,title:q.title,rows,onPick:(_,w)=>ui.pop(w)})
    }
    all.push({label:m.name,right:status,desc:done(S,q)?q.effect:where,open})
   }
   const pos=all.findIndex(a=>a.label===T.MAPS[S.map].name)
   if(pos>0)all.unshift(all.splice(pos,1)[0])
   ui.list({title:'水辺の寄り道',info:()=>count(S)+'／8',x:252,y:62,w:366,rows:all,onPick:i=>all[i].open()})
 }
 T.ripples={quests,byMap,state,done,ready,found,later,interact,journal,count}
})()
