const cards=[
['灯渡り',1,2,'干潮なら＋2'],['灯守ミナ',2,3,'隣の味方使いに＋1'],['鐘宿し',2,3,'疲労を無視する'],['金殻潜り',3,5,'満潮なら＋1'],
['陽翼エイ',3,3,'隣の空き自陣ごとに＋2'],['老王オル',4,6,'干潮なら＋2'],['日輪の波',2,0,'＋3。干潮なら代わりに＋5'],['朝映し',1,0,'＋1。味方使いがいればさらに＋3'],
['星海月',1,2,'満潮なら＋2'],['弦奏リラ',2,3,'隣の敵使いに−1'],['夢喰い鯨',3,3,'この島の灯ごとに＋1'],['礁の番人',2,3,'敵使いがいれば＋1'],
['泡沫竜',3,4,'満潮なら＋2'],['女王ネリ',4,5,'敵使いがいれば＋2'],['忘却の渦',2,0,'＋2。敵使いに−2'],['逆さ砂時計',1,0,'＋1。味方使いがいれば疲労を消し、さらに＋2']
].map(([name,c,p,text],id)=>({name,c,p,text,id}))
const islands=['夕鐘楼','暁門','月の聖堂'], teams=['暁の灯守','月の楽団']
const flags=['暁の灯守','月の楽団','風帆商会','氷冠の民','紅樹の庭','夢渡り','真鍮工房','幽霊船団']
const captains=[1,13,17,25,33,41,49,57]
const vows=['干潮の左島','満潮の右島','両端の無人の敵陣に対して','疲労した敵の正面','中央の島','灯が3の島','疲労2以上の味方','灯が2の島']
const bonus=[
 z=>!z.h&&z.x===0,z=>z.h&&z.x===2,z=>z.x!==1&&!z.v,z=>z.v?.f>0,z=>z.x===1,z=>z.l===3,z=>z.f>=2,z=>z.l===2]
const extra=[
['朝凪の帆',1,2,'両端なら＋2',z=>z.edge?2:0],
['帆長サラ',2,3,'隣に味方がいれば＋2',z=>z.friends?2:0],
['天駆け獅子',3,4,'敵不在なら＋2',z=>z.v?0:2],
['風切りの歌',3,0,'＋4。両端なら＋6',z=>z.edge?6:4],
['灯台の梟',1,2,'隣の敵1体ごとに＋1',z=>z.foes],
['星図商人',2,2,'干潮の島ごとに＋1',z=>3-z.sea],
['空渡りの方舟',4,5,'両端なら＋2',z=>z.edge?2:0],
['日向の羅針盤',2,0,'＋2。隣の味方ごとに＋2',z=>2+2*z.friends],
['霜尾の狐',1,2,'敵が疲労中なら＋3',z=>z.v?.f?3:0],
['氷舞ユキ',2,3,'満潮かつ敵ありで＋2',z=>z.h&&z.v?2:0],
['凍海の主',3,4,'敵の疲労分＋（最大3）',z=>Math.min(3,z.v?.f||0)],
['冬至の歌',3,0,'＋4。敵が疲労中なら＋7',z=>z.v?.f?7:4],
['雪見梟',1,2,'満潮の島ごとに＋1',z=>z.sea],
['霜詠み',2,3,'干潮の中央なら＋3',z=>!z.edge&&!z.h?3:0],
['氷城の巨人',4,5,'満潮の島ごとに＋1',z=>z.sea],
['薄氷の鏡',2,0,'＋1。敵の基礎値の半分を切上げ加算',z=>1+Math.ceil(z.enemy/2)],
['木の実拾い',1,2,'中央なら＋2',z=>z.edge?0:2],
['紅葉の巫女',2,3,'隣の味方ごとに＋1',z=>z.friends],
['千年樹の翁',3,3,'中央なら＋3、両端なら＋1',z=>z.edge?1:3],
['花巡りの歌',3,0,'＋3。隣の味方ごとに＋2',z=>3+2*z.friends],
['朱の蜂鳥',1,2,'灯1なら＋2',z=>z.l===1?2:0],
['瑞角の鹿',2,3,'隣に敵がいなければ＋2',z=>z.foes?0:2],
['再生の火鳥',4,5,'疲労1につき＋2（上限4）',z=>Math.min(4,2*z.f)],
['金の種',1,0,'＋1。中央なら＋4',z=>z.edge?1:4],
['宵蝶',1,1,'この島の灯ごとに＋1',z=>z.l],
['夢見ルカ',2,2,'灯2以上なら＋3',z=>z.l>=2?3:0],
['夜空の翼',3,4,'隣に敵がいれば＋2',z=>z.foes?2:0],
['星屑の歌',3,0,'＋2。灯ごとに＋2',z=>2+2*z.l],
['紫紺の烏',1,2,'劣勢なら＋2',z=>z.behind?2:0],
['仮面の舞姫',2,3,'敵の基礎値5以上なら＋3',z=>z.enemy>=5?3:0],
['夜を食む竜',4,4,'灯1なら＋1、他は＋3',z=>z.l===1?1:3],
['夢灯籠',2,0,'＋2。劣勢なら＋5',z=>z.behind?5:2],
['ねじ巻き鼠',1,2,'疲労中なら＋3',z=>z.f?3:0],
['機工士ノア',2,3,'術を受けたら＋2',z=>z.spell?2:0],
['鋳造の巨兵',3,5,'疲労2以上なら＋2',z=>z.f>=2?2:0],
['炉心の歌',3,0,'＋3。味方の疲労分を加算',z=>3+z.f],
['銅翼の鷹',1,2,'敵の基礎値3以下で＋2（敵必須）',z=>z.v&&z.enemy<=3?2:0],
['修繕師パル',2,2,'隣の疲労中の味方ごとに＋2',z=>2*z.tired],
['歯車の獅子',4,5,'疲労ゼロなら＋2',z=>z.f?0:2],
['時戻しの輪',2,0,'＋2。味方が疲労中なら＋5',z=>z.f?5:2],
['翡翠の鸚鵡',1,2,'灯2なら＋3',z=>z.l===2?3:0],
['霧賊エマ',2,3,'敵が術を使うと＋3',z=>z.hostile?3:0],
['海溝の大蛸',3,4,'隣の敵ごとに＋1',z=>z.foes],
['幽霧の歌',3,0,'＋4。敵がいれば＋6',z=>z.v?6:4],
['骨泳ぎ',1,2,'敵不在なら＋2',z=>z.v?0:2],
['亡霊船長',2,3,'敵がいて劣勢なら＋3',z=>z.v&&z.behind?3:0],
['帰らずの船',4,5,'隣の敵が味方より多いと＋3',z=>z.foes>z.friends?3:0],
['潮盗みの箱',2,0,'＋2。灯2なら＋6',z=>z.l===2?6:2]]
extra.forEach(([name,c,p,text,eff])=>cards.push({name,c,p,text,eff,id:cards.length,song:!p&&c===3}))
// G01 八旗の海。カードID順。ゲームの数値と独立した図鑑情報。
const printRanks=[
 'C SR C UC R LR UC C',
 'C SR R C UC LR UC C',
 'C SR UC R C UC R C',
 'C SR UC R C UC R C',
 'C SR UC R C UC LR C',
 'C SR UC R C UC LR C',
 'C SR UC R C UC R C',
 'C SR UC R C UC R C'
].flatMap(row=>row.split(' '))
cards.forEach(c=>{
 c.rarity=printRanks[c.id]
 c.serial='G01-'+String(c.id+1).padStart(3,'0')
})
const voyages=typeof module==='undefined'?addVoyages:require('./expansion.js')
voyages({cards,flags,captains,vows,bonus})
function pack(a){return Array.from({length:12},(_,i)=>8*a+i%8)}
function canSing(s,a,id,x){return cards[id]?.song&&!!s.lanes[x]?.u[a]}
function effect(s,b,l,x,a){
 const u=l.u[a],v=l.u[1-a],near=[b[x-1],b[x+1]].filter(Boolean)
 const z={round:s.r,x,v,h:l.high,edge:x!==1,l:l.light,f:u?.f||0,sea:b.filter(t=>t.high).length,
 friends:near.filter(t=>t.u[a]).length,foes:near.filter(t=>t.u[1-a]).length,tired:near.filter(t=>t.u[a]?.f).length,
 enemy:cards[v?.id]?.p||0,spell:l.spell[a]!=null,hostile:l.spell[1-a]!=null,behind:s.players[a].score<s.players[1-a].score}
 return (cards[u?.id]?.eff?.(z)||0)+(cards[l.spell[a]]?.eff?.(z)||0)+(s.mix&&u&&bonus[s.players[a].pair[0]](z)?1:0)
}

// v0.3 自由編集の構成。異なる2旗、各旗ちょうど12枚、各種0〜3枚の24枚だけを有効とする。
function fits(pair,list){
 if(!Array.isArray(pair)||pair.length!==2||pair[0]===pair[1]||!Array.isArray(list)||list.length!==24)return false
 if(!pair.every(f=>Number.isInteger(f)&&f>=0&&f<flags.length))return false
 const per=[0,0],each={}
 for(const id of list){
  if(!Number.isInteger(id))return false
  const k=pair.indexOf(id>>3)
  if(k<0||!cards[id])return false
  per[k]++;each[id]=(each[id]||0)+1
  if(each[id]>3)return false
 }
 return per[0]===12&&per[1]===12
}
function start(side,mix=null,custom=null){
 const players=[side,1-side].map((team,a)=>{
 let deck=Array.from({length:24},(_,i)=>i%8+team*8)
 let pair=mix?.[a]
 if(pair)deck=a===0&&fits(pair,custom)?custom.slice():pair.flatMap(pack)
 let pool=deck.slice()
 for(let i=23;i;i--){let j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 return {team,pair,pool,deck,hand:deck.splice(0,5),score:0}
 })
 return {mix,players,r:1,lanes:islands.map((_,i)=>({high:i===2,light:1,u:[null,null]}))}
}
function board(s,plans){
 let b=s.lanes.map(l=>({...l,u:l.u.map(u=>u&&{...u}),spell:[null,null]}))
 plans.forEach((m,a)=>{
 if(!m)return
 let l=b[m.x],id=s.players[a].hand[m.i]
 if(cards[id].p)l.u[a]={id,f:0}
 else {l.spell[a]=id;if(cards[id].song&&m.sink<0)l.u[a].f+=2;if(id===15&&l.u[a])l.u[a].f=0}
 })
 return b.map((l,x)=>({...l,power:[0,1].map(a=>{
 const u=l.u[a],v=l.u[1-a],id=u?.id,h=l.high,t=l.spell[a],near=[b[x-1],b[x+1]].filter(Boolean)
 let n=u?cards[id].p-(id===2?0:u.f):0
 if(id===0||id===5)n+=h?0:2
 if(id===3)n+=+h
 if(id===4)n+=2*near.filter(z=>!z.u[a]).length
 if(id===8||id===12)n+=h?2:0
 if(id===10)n+=l.light
 if(id===11&&v)n++
 if(id===13&&v)n+=2
 if(u){
 for(let z of near)n+=Number(z.u[a]?.id===1)-Number(z.u[1-a]?.id===9)
 if(l.spell[1-a]===14)n-=2
 }
 return Math.max(0,n+(s.mix?effect(s,b,l,x,a):0)+(t===6?(h?3:5):t===7?(u?4:1):t===14?2:t===15?(u?3:1):0))
 })}))
}
function resolve(s,plans){
 const b=board(s,plans)
 b.forEach((l,x)=>{
 let w=l.power[0]===l.power[1]?-1:Number(l.power[1]>l.power[0])
 l.w=w
 if(w>=0)s.players[w].score+=l.light
 s.lanes[x]={light:w<0?Math.min(3,l.light+1):1,high:w<0?l.high:!l.high,u:l.u.map((u,a)=>a===w&&u?{...u,f:u.f+1}:null)}
 })
 s.players.forEach((p,a)=>{
 let m=plans[a]
 if(m)for(let j of [m.i,m.sink])if(j>=0)p.pool.splice(p.pool.indexOf(p.hand[j]),1)
 if(m)p.hand=p.hand.filter((_,i)=>i!==m.i&&i!==m.sink)
 // 潮枯れ（手札の上限 handMax・1節に引く上限 drawPer）はゲーム本体では使わない。比較の道具 tools/lean.cjs 専用
 for(let n=0;p.deck.length&&p.hand.length<(s.handMax||5)&&n<(s.drawPer||99);n++)p.hand.push(p.deck.pop())
 })
 let [a,c]=s.players.map(p=>p.score)
 s.done=s.r===10||(Math.max(a,c)>=(s.mix?13:7)&&a!==c)
 if(!s.done)s.r++
 return b
}
function moves(s,a){
 let h=s.players[a].hand,out=[]
 h.forEach((id,i)=>{
 let sink=-1
 if(cards[id].c>2){
 let choices=h.map((_,j)=>j).filter(j=>j!==i)
 if(!choices.length)return
 sink=choices[Math.floor(Math.random()*choices.length)]
 }
 for(let x=0;x<3;x++)out.push({x,i,sink})
 })
 return out
}
function think(s,a){
 let best=null,max=-Infinity
 for(let m of moves(s,a)){
 let plans=[null,null];plans[a]=m
 let score=Math.random()*1.4
 for(let l of board(s,plans)){
 let d=l.power[a]-l.power[1-a]
 score+=Math.sign(d)*l.light+Math.tanh(d/3)*l.light*.65
 if(d>0&&l.u[a])score+=.28
 }
 if(score>max){best=m;max=score}
 }
 return best
}
function options(s,a){
 const list=moves(s,a)
 s.players[a].hand.forEach((id,i)=>{
 for(let x=0;x<3;x++)if(canSing(s,a,id,x))list.push({i,x,sink:-1})
 })
 return list
}
function tally(b){
 let d=[0,0]
 for(let l of b)if(l.power[0]!==l.power[1])d[+(l.power[1]>l.power[0])]+=l.light
 return d
}
// cpuOpts = {seaForesight(s,a,lanes), sinkPolicy(s,a,move)}。省くと海読みなし・沈める札はランダム（ai.js の cpuOpts() で作る）
function strategist(s,a,{seaForesight=null,sinkPolicy=null}={}){
 const e=1-a,me=s.players[a],opp=s.players[e]
 // Only public, unspent cards are used for the opponent's possible plays.
 const publicState={...s,players:s.players.map((p,i)=>i===e?{...p,hand:[...new Set(p.pool)]}:p)}
 function plans(m,n){return a?[n,m]:[m,n]}
 let replies=options(publicState,e).map(n=>{
 let b=board(publicState,plans(null,n)),d=tally(b)
 return {n,w:Math.exp(.72*(d[e]-d[a]))*opp.pool.filter(id=>id===publicState.players[e].hand[n.i]).length}
 })
 replies.push({n:null,w:.1})
 let best=null,top=-Infinity
 for(let m of [...options(s,a),null]){
 // v0.4.2 沈める札を選び直す方針があれば使う
 if(m&&m.sink>=0&&sinkPolicy)m={...m,sink:sinkPolicy(s,a,m)}
 let total=0,weight=0,worst=Infinity
 for(let {n,w} of replies){
 const b=board(publicState,plans(m,n)),d=tally(b)
 let y=me.score+d[a],z=opp.score+d[e],value=d[a]-d[e]
 if((Math.max(y,z)>=13&&y!==z)||s.r===10)value=18*Math.sign(y-z)
 else{
 const lanes=b.map(l=>{
 let winner=l.power[a]===l.power[e]?-1:l.power[a]>l.power[e]?a:e
 return {high:winner<0?l.high:!l.high,light:winner<0?Math.min(3,l.light+1):1,u:l.u.map((u,i)=>i===winner&&u?{id:u.id,f:u.f+1}:null)}
 })
 // 物語戦では海読みが次節の海の変化を lanes に反映し、島ごとの重みを返す（v0.4.1）
 const weigh=seaForesight?.(s,a,lanes)
 const forecast=board({...publicState,lanes,players:publicState.players.map((p,i)=>({...p,score:p.score+d[i]}))},[])
 forecast.forEach((f,x)=>value+=.65*Math.tanh((f.power[a]-f.power[e])/3)*(weigh?.[x]??1))
 }
 total+=w*value;weight+=w;worst=Math.min(worst,value)
 }
 let rating=total/weight+.12*worst+Math.random()*.03
 if(rating>top){top=rating;best=m}
 }
 return best
}

if(typeof module!=='undefined')module.exports={pack,fits,start,resolve,think,board,cards,moves,options,strategist,flags,captains,vows}



