// 葦原の寄り道「三つの帰り灯」。既存の柱の文と本編の進行を残す。
(()=>{
  const T=window.TG, map=T.MAPS.ashihara
  const posts=[
    {x:11,y:20,name:'船着き場の杭',hint:'太鼓橋を南へ渡り、運河の南岸を西へ。板道の白い線が目印。',letter:'「母さんへ。今度は焦がさずに、干物を焼けたよ」',color:'#ffc46c'},
    {x:27,y:12,name:'市場の柱',hint:'宿から南へ。太鼓橋の手前で東へ曲がり、市場と荷揚げ場の境へ。',letter:'「弟へ。片方だけの下駄、まだ店で預かってるぞ」',color:'#ff8290'},
    {x:14,y:7,name:'北の広場の柱',hint:'宿から北東へ。北へ延びる細い運河の西岸、長屋の角。',letter:'「父さんへ。帰りが遅い日は、橋の灯りを数えてね」',color:'#80ffef'}
  ]
  posts.forEach((p,i)=>{p.tide=i;p.key='returnLight'+i})
  const count=S=>posts.filter(p=>S.flags[p.key]).length
  const talk=(text,face='ふつう')=>['コヨリ',face,text],note=text=>['語り','',text]
  const npc={id:'koyori',name:'コヨリ',x:10,y:10,dir:'down',sheet:'walk_koyori'}
  map.people.push(npc)
  T.NAME_COLOR['コヨリ']='#ffbd77'
  const on='talk:koyori'
  const started=S=>!!S.flags.lanternStart,done=S=>!!S.flags.lanternColor
  const lines=[talk('おかえり。……あ、ごめん。つい、言っちゃうんだ。','笑う'),
    talk('私はコヨリ。帰りの遅い舟に、橋の上から灯りを出すの。'),
    talk('今年は三人分の手紙を、町の潮位柱に結んだよ。水が印に届けば、紙の花が開くんだ。'),
    ['トオノ','ふつう','だったら、潮は僕に任せて。どの柱から行こう？'],
    talk('好きな順でいいよ。船着き場は干潮、市場は平潮、北の広場は満潮。三つ開いたら、ここへ戻ってね。'),
    note('【三つの帰り灯】メニューの「灯し帳」で場所と水位を確認できる。')]
  const scenes=[{id:'lanternMeet',on,if:S=>!started(S),lines,effect:S=>{S.flags.lanternStart=true}}]
  for(const p of posts){
    scenes.push({id:p.key,on:'spot:'+p.key,if:S=>started(S)&&!S.flags[p.key]&&S.tide===p.tide,
      effect:S=>{S.flags[p.key]=true},
      lines:[note('刻み目に水が重なる。折りたたまれた紙の花が、ゆっくり開いた。'),note(p.letter),
        note(S=>count(S)===3?'三つの花が開いた。宿の前のコヨリに知らせよう。':'帰り灯　'+count(S)+'／3　残りの場所はメニューの「灯し帳」にある。')]})
    const spot=map.spots[p.x+','+p.y]
    spot.lantern=p
  }
  for(let n=0;n<3;n++){
    const hint=[talk(['花は水がちょうど刻みに届いたときに開くよ。灯し帳を見てね。','一つ開いたね。あの子、字が上手になったでしょう。','あと一つ。私、火を入れる支度をしておくね。'][n])]
    scenes.push({id:'lanternHint'+n,on,if:S=>started(S)&&count(S)===n,lines:hint,again:hint})
  }
  const finish=(label,color,words)=>[label,S=>{
    if(done(S))return
    S.flags.lanternColor=color
    S.items.ame=(S.items.ame||0)+3
  },[talk(words,'笑う'),['トオノ','笑う','さっきの、もう一回言ってくれる？'],talk('……おかえり、トオノ。','笑う'),
    note('潮見の飴を3つ受け取った。葦原の橋に灯りがともる。平潮と満潮には、運河に花灯籠が浮かぶ。')]]
  scenes.push({id:'lanternSend',on,if:S=>started(S)&&count(S)===3&&!done(S),
    lines:[talk('三つとも開いた！　最後の手紙だけ、私が書いたんだ。'),
      talk('父は暗い海からでも、橋の灯りでうちがわかるって。今夜の灯り、何色にしよう？')],
    choice:[finish('夕焼けの朱にしよう','sunset','うん。台所の火に似てる。お腹をすかせて帰ってくるね。'),
      finish('月明かりの青にしよう','moon','波に映ると、星がもう一つずつ増えるね。')]})
  const after=[talk('あの晩ね、沖から一つだけ、灯りが返ってきたの。','笑う'),talk('今度は私が数える番だね。')]
  scenes.push({id:'lanternHome',on,if:done,lines:after,again:after})
  T.STORY.push(...scenes)
  T.lanterns={posts,npc,count,started,done,
    interact(S,spot){
      const p=spot.lantern
      if(S.flags[p.key])return [{t:'say',name:spot.name,lines:[...spot.text.map(note),note(p.letter)]}]
      if(S.tide!==p.tide)return [{t:'say',name:spot.name,lines:[...spot.text.map(note),note('結び目に小さな札がある。「'+T.TIDE_NAMES[p.tide]+'のときに、もう一度」')]}]
      return [{t:'talk',name:spot.name,on:'spot:'+p.key}]
    },
    journal(S){
      const rows=posts.map(p=>({label:p.name,right:S.flags[p.key]?'開花':T.TIDE_NAMES[p.tide],
        desc:S.flags[p.key]?p.letter:p.hint}))
      rows.push({label:'かもめ亭の前のコヨリ',right:done(S)?'完了':count(S)===3?'報告':'依頼人',
        desc:done(S)?'橋の帰り灯は'+(S.flags.lanternColor==='moon'?'月明かりの青。':'夕焼けの朱。'):'花が三つ開いたら、宿の戸口の東にいるコヨリのところへ。'})
      T.ui.list({title:'三つの帰り灯',info:()=>count(S)+'／3',x:252,y:62,w:366,rows,onPick:(i,w)=>T.ui.pop(w)})
    }}
})()
