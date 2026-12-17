// v0.6 ドラフト戦「潮の市」。Claude Code担当。app.js・fleet.js・replay.js・challenge.js は書き換えず、ここから包む。
// 決まり：旗を3つから1つ選ぶ（主旗→副旗）。続いて自分の2旗の札を3枚ずつ見せられ、1枚選ぶのを24回。
// 見せる札は「その旗がまだ12枚未満」「同じ札が3枚未満」のものだけなので、24枚選べば必ず上級戦の構成（fits）になる。
// CPUも同じ手順で、自分用に見せられた札から選ぶ（draftValue の見積もり）。対戦は上級戦の決まり・難易度（level.js）のまま。
// 注意：fleet.js に同名の draft（旗選択の配列）があるので、ここでは df〜 の名前を使う。
// 2026-12-17 tools/draft.cjs で調整。沈める札（潮力3以上）の減点は弱くなるだけだったので0。
const dfTune={copy:.55,heavy:0,heavyFree:7,spells:.5,spellFree:7,noise:.35}
// 難易度ごとのCPUの選び方のゆらぎ。同じ旗の既定配分との勝率（200戦）：やさしい約57%（でたらめ並み）、ふつう約72%、厳しい約85%
const dfNoise={easy:30,normal:2,hard:.35}

// 見積もり用の場面。乱数の種を固定して、毎回同じ場面で比べる
function dfRand(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
function dfScenes(n=120,seed=1217){
 const rnd=dfRand(seed),units=cards.filter(c=>c.p).map(c=>c.id),pickUnit=()=>({id:units[Math.floor(rnd()*units.length)],f:rnd()<.3?1:0})
 return Array.from({length:n},()=>{
  const lanes=[0,1,2].map(x=>({high:rnd()<.5,light:1+Math.floor(rnd()*rnd()*3),u:[rnd()<.5?pickUnit():null,rnd()<.6?pickUnit():null]}))
  const r=1+Math.floor(rnd()*9),me=Math.floor(rnd()*10),op=Math.floor(rnd()*10)
  return {r,lanes,score:[me,op],foe:Math.floor(rnd()*flags.length)}
 })
}
let dfSceneCache=null
const dfValueCache={}
// 札1枚の強さ：場面ごとに、いちばん良い島に出したときの三島の形勢（戦力差をtanhでならし、島の灯で重みづけ）の伸びの平均
// 主旗の船長の加護（effect）が入るので、主旗ごとに見積もる
function draftValue(id,main){
 const key=id+'@'+main
 if(key in dfValueCache)return dfValueCache[key]
 dfSceneCache??=dfScenes()
 const c=cards[id],edge=b=>b.reduce((t,l)=>t+Math.tanh((l.power[0]-l.power[1])/3)*l.light,0)
 let total=0
 for(const sc of dfSceneCache){
  const s={mix:true,r:sc.r,lanes:sc.lanes,players:[{pair:[main,main===0?1:0],hand:[id],score:sc.score[0]},{pair:[sc.foe,(sc.foe+1)%flags.length],hand:[],score:sc.score[1]}]}
  const before=edge(board(s,[null,null]))
  let best=-Infinity
  for(let x=0;x<3;x++)best=Math.max(best,edge(board(s,[{i:0,x,sink:c.c>2?1:-1},null]))-before)
  total+=best
 }
 return dfValueCache[key]=total/dfSceneCache.length
}
// 今の構成に足すときの点：見積もり − 同じ札を重ねる分 − 術・歌が多すぎる分（＋ゆらぎ）
function draftScore(id,main,list,rnd=Math.random,noise=dfTune.noise){
 const c=cards[id],same=list.filter(v=>v===id).length
 const heavy=list.filter(v=>cards[v].c>2&&!cards[v].song).length,spells=list.filter(v=>!cards[v].p).length
 let v=draftValue(id,main)-dfTune.copy*same*.3
 if(c.c>2&&!c.song)v-=dfTune.heavy*Math.max(0,heavy+1-dfTune.heavyFree)*.3
 if(!c.p)v-=dfTune.spells*Math.max(0,spells+1-dfTune.spellFree)*.3
 return v+noise*(rnd()-.5)
}
function dfBest(offer,main,list,rnd,noise){
 let best=offer[0],top=-Infinity
 for(const id of offer){const v=draftScore(id,main,list,rnd,noise);if(v>top){top=v;best=id}}
 return best
}
// 旗の強さ：その旗の8種のうち上位4種の見積もりの平均（主旗の加護込み）
function flagValue(f,main=f){
 return Array.from({length:8},(_,j)=>draftValue(8*f+j,main)).sort((a,b)=>b-a).slice(0,4).reduce((t,v)=>t+v,0)/4
}
// 見せる札：選べる札（旗が12枚未満・同じ札3枚未満）から、違う種類を最大3枚
function draftOffer(pair,list,rnd=Math.random){
 const n={};for(const id of list)n[id]=(n[id]||0)+1
 const per=pair.map(f=>list.filter(id=>id>>3===f).length)
 const open=pair.flatMap((f,k)=>per[k]<12?Array.from({length:8},(_,j)=>8*f+j):[]).filter(id=>(n[id]||0)<3)
 const out=[]
 while(out.length<3&&open.length)out.push(open.splice(Math.floor(rnd()*open.length),1)[0])
 return out
}
// 見せる旗：まだ選んでいない旗から3つ
function flagOffer(taken,rnd=Math.random){
 const open=flags.map((_,i)=>i).filter(i=>!taken.includes(i)),out=[]
 while(out.length<3)out.push(open.splice(Math.floor(rnd()*open.length),1)[0])
 return out
}
// CPUのドラフト一式。pick=false は見せられた最初のものを取る（比較用の「でたらめ」）
function draftAuto(rnd=Math.random,taken=[],pick=true,noise=dfTune.noise){
 const pair=[]
 for(let k=0;k<2;k++){
  const offer=flagOffer([...taken,...pair],rnd),main=f=>k?pair[0]:f
  pair.push(pick?offer.reduce((b,f)=>flagValue(f,main(f))>flagValue(b,main(b))?f:b):offer[0])
 }
 const list=[]
 while(list.length<24){
  const offer=draftOffer(pair,list,rnd)
  list.push(pick?dfBest(offer,pair[0],list,rnd,noise):offer[0])
 }
 return {pair,list}
}
// 残りをおまかせで選ぶ（プレイヤー用。見せる札は通常と同じ3枚ずつ）
function draftFill(pair,list,rnd=Math.random){
 const out=list.slice()
 while(out.length<24)out.push(dfBest(draftOffer(pair,out,rnd),pair[0],out,rnd,dfTune.noise))
 return out
}

if(typeof module!=='undefined'){
 const {board,cards,flags}=require('./engine.js')
 Object.assign(globalThis,{board,cards,flags})
 module.exports={dfTune,dfNoise,draftValue,draftScore,flagValue,draftOffer,flagOffer,draftAuto,draftFill,dfScenes}
}
// ここから画面。記録は localStorage の tides.draft.v1 {v:1,rec:{easy:[勝,戦],normal:[..],hard:[..]}}
const DRAFT_KEY='tides.draft.v1'
var dfRoom=null
const dfRec=typeof module!=='undefined'?null:(()=>{
 let d=null;try{d=JSON.parse(localStorage.getItem(DRAFT_KEY)||'null')}catch{}
 const rec={}
 for(const k of ['easy','normal','hard']){const r=d?.v===1&&d.rec?.[k];rec[k]=Array.isArray(r)&&r.length===2&&r.every(n=>Number.isInteger(n)&&n>=0)&&r[0]<=r[1]?r:[0,0]}
 return {v:1,rec}
})()
function dfRecText(){return levels.map(([k,n])=>n+' '+dfRec.rec[k][0]+'勝／'+dfRec.rec[k][1]+'戦').join('　')}
function draftMenu(){
 pop(`<div id="draftRoom"><small>3つの候補から選ぶ、あなただけの24枚</small><h2>ドラフト戦　潮の市</h2>
 <p>① 3つの旗から主旗を選び、次の3つから副旗を選びます。主旗の船長の加護が効きます。</p>
 <p>② 自分の2旗の札が3枚ずつ並びます。1枚選ぶのを24回くり返して、各旗12枚の山札を作ります。同じ札は3枚まで。</p>
 <p>③ CPUも同じ方法で組みます。難易度が上がるほど、CPUの選び方と打ち筋が良くなります。上級戦と同じく13灯先取です。</p>
 ${levelPicker()}
 <p class="deckMsg">これまでの戦績　${dfRecText()}</p>
 <center>${dfRoom&&dfRoom.pair.length?btn('続きから選ぶ','draftView()'):''}${btn(dfRoom&&dfRoom.pair.length?'新しく始める':'ドラフト開始','draftBegin()','gold')}</center><div class="marketLink">同じ端末で遊ぶ　${pairDraftButton()}</div></div>`)
}
function draftBegin(){
 dfRoom={pair:[],list:[],offer:flagOffer([])}
 music.play('deal');draftView()
}
function dfSum(pair,list){
 const per=pair.map(f=>list.filter(id=>id>>3===f).length),cost=[1,2,3,4].map(c=>list.filter(id=>cards[id].c===c).length),max=Math.max(1,...cost)
 const kinds=[list.filter(id=>cards[id].p).length,list.filter(id=>!cards[id].p&&!cards[id].song).length,list.filter(id=>cards[id].song).length]
 return `<div class="deckSum">${pair.map((f,k)=>`<span>${k?'副旗':'主旗'} ${flags[f]}　${per[k]} / 12</span>`).join('')}<span>合計 ${list.length} / 24　｜　使い ${kinds[0]} ・ 術 ${kinds[1]} ・ 歌 ${kinds[2]}　｜　平均潮力 ${list.length?(list.reduce((t,id)=>t+cards[id].c,0)/list.length).toFixed(2):'—'}</span></div>
 <div class="curve" aria-label="潮力分布">${cost.map((v,i)=>`<div><b style="height:${v/max*56}px"></b><span>${v}</span><small>潮力${i+1}</small></div>`).join('')}</div>`
}
function dfPicked(list){
 const n={};for(const id of list)n[id]=(n[id]||0)+1
 return '<div class="dfPicked">'+(Object.keys(n).sort((a,b)=>a-b).map(id=>`<button onclick="dfCard(${id})">${cards[id].name}<b>×${n[id]}</b></button>`).join('')||'<span>まだありません</span>')+'</div>'
}
function dfCard(id){const box=dialog.querySelector('#draftRoom .dfZoom');if(box)box.innerHTML='<div class="dfZoomCard">'+card(id)+'</div>'}
function draftView(){
 const dfRoom=currentDraft()
 if(!dfRoom)return
 const box=dialog.open&&dialog.querySelector('#draftRoom')
 if(!box)pop('<div id="draftRoom"></div>')
 const room=dialog.querySelector('#draftRoom'),{pair,list,offer}=dfRoom
 const top=dfRoom.local?'<strong class="pairLabel">'+(dfRoom.seat+1)+'P の山札</strong>':''
 if(pair.length<2){
  room.innerHTML=`${top}<small>ドラフト戦　潮の市　｜　旗 ${pair.length+1} / 2</small><h2>${pair.length?'副旗':'主旗'}を選ぶ</h2>
  <p>${pair.length?'主旗　'+flagName(pair[0])+'（'+vows[pair[0]]+'の味方使いに＋1）。副旗の船長の加護は効きませんが、札は12枚入ります。':'主旗の船長が、条件に合う味方使いを＋1します。'}</p>
  <div class="dfFlags">${offer.map(f=>btn(art(captains[f])+`<div><small>第${f+1}旗</small><b>${flags[f]}</b><span>船長 ${cards[captains[f]].name}</span><span>加護 ${vows[f]}</span><em>${Array.from({length:8},(_,j)=>cards[8*f+j].name).join('・')}</em></div>`,'dfFlag('+f+')')).join('')}</div>`
 }else if(list.length<24){
  room.innerHTML=`${top}<small>ドラフト戦　潮の市　｜　${flagName(pair[0])} ＋ ${flags[pair[1]]}</small><h2>札を選ぶ　${list.length+1} / 24</h2>
  <progress class="draftGauge" aria-label="選択済み" max="24" value="${list.length}"></progress>
  ${dfSum(pair,list)}
  <div class="grid deckGrid dfOffer">${offer.map(id=>`<div><small class="dfOrigin">${id>>3===pair[0]?'主':'副'} ・ ${flags[id>>3]}</small>${card(id)}<div class="count"><small>手持ち ${list.filter(v=>v===id).length}枚</small>${btn('選ぶ','dfPick('+id+')','gold')}</div></div>`).join('')}</div>
  <div class="deckTools">${btn('残りをおまかせで選ぶ','dfFillRest()')}</div>
  <h3>選んだ札</h3>${dfPicked(list)}<div class="dfZoom"></div>`
 }else{
  room.innerHTML=`${top}<small>ドラフト戦　潮の市　｜　完成</small><h2>${flagName(pair[0])} ＋ ${flags[pair[1]]}</h2>
  <p class="vow">船長の加護　${vows[pair[0]]}の味方使いに＋1</p>
  ${dfSum(pair,list)}<h3>山札　24枚</h3>${dfPicked(list)}<div class="dfZoom"></div>
  ${dfRoom.local?'<center>'+btn(dfRoom.seat?'2人の山札を確定':'1Pの山札を確定','lockPairDeck()','gold')+'</center>':`<p>構成コード　<code>${deckCode(pair,list)}</code><br><small>上級戦の「デッキ編集」→「構成コード」で読み込めます。</small></p>
  <p>相手のCPUは、出航のときに同じ方法で組みます（あなたの2旗は選びません）。</p>
  ${levelPicker()}
  <center>${btn('出航する','draftPlay()','gold')}</center>`}`
 }
 dialog.scrollTop=0
}
function dfFlag(f){
 const dfRoom=currentDraft()
 if(!dfRoom||dfRoom.pair.length>1||!dfRoom.offer.includes(f))return
 dfRoom.pair.push(f);music.play('pick')
 dfRoom.offer=dfRoom.pair.length<2?flagOffer([...(dfRoom.excluded||[]),...dfRoom.pair]):draftOffer(dfRoom.pair,dfRoom.list)
 draftView()
}
function dfPick(id){
 const dfRoom=currentDraft()
 if(!dfRoom||dfRoom.list.length>=24||!dfRoom.offer.includes(id))return
 dfRoom.list.push(id);if(dfRoom.list.length===24)music.play('win');else if(dfRoom.local)music.play('pick');else callCard(cards[id])
 dfRoom.offer=dfRoom.list.length<24?draftOffer(dfRoom.pair,dfRoom.list):[]
 draftView()
}
function dfFillRest(){
 const dfRoom=currentDraft()
 if(!dfRoom||dfRoom.pair.length<2)return
 if(dfRoom.list.length>=24)return
 const pick=dfBest(dfRoom.offer,dfRoom.pair[0],dfRoom.list,Math.random,dfTune.noise)
 dfRoom.list=draftFill(dfRoom.pair,[...dfRoom.list,pick]);dfRoom.offer=[];music.play('win')
 draftView()
}
function dfDeal(p,list){
 const deck=list.slice()
 for(let i=deck.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 p.pool=list.slice();p.deck=deck;p.hand=deck.splice(0,5)
}
function draftPlay(again=false){
 if(!dfRoom||!fits(dfRoom.pair,dfRoom.list))return
 if(!again||!dfRoom.cpu)dfRoom.cpu=draftAuto(Math.random,dfRoom.pair,true,dfNoise[levelData.level]??dfTune.noise)
 dialog.close();music.theme(2);side=0
 s=start(0,[dfRoom.pair.slice(),dfRoom.cpu.pair.slice()],dfRoom.list)
 dfDeal(s.players[1],dfRoom.cpu.list)
 s.draft=true;s.dfLists=[dfRoom.list.slice(),dfRoom.cpu.list.slice()];s.frames=[];logs=[]
 next()
}
if(typeof module==='undefined'){
// 決着画面：level.js が包んだ finish をそのまま出し、再戦を「同じ構成で再戦」に替えて、ドラフトの記録と構成を足す
const dfFinish=finish
finish=function(){
 dfFinish()
 if(!s?.draft)return
 const d=s.players[0].score-s.players[1].score,lv=s.level||levelData.level
 if(!s.dfSaved&&dfRec.rec[lv]){s.dfSaved=true;dfRec.rec[lv][1]++;if(d>0)dfRec.rec[lv][0]++;try{localStorage.setItem(DRAFT_KEY,JSON.stringify(dfRec))}catch{}}
 for(const b of dialog.querySelectorAll('button'))if(b.textContent.trim()==='再戦'){b.textContent='同じ構成で再戦';b.setAttribute('onclick','dialog.close();draftPlay(true)')}
 dialog.querySelector('center')?.insertAdjacentHTML('beforeend',`<p class="dfEnd">ドラフト戦　${dfRecText()}<br>相手　${flagName(s.players[1].pair[0])} ＋ ${flags[s.players[1].pair[1]]}<br><small>あなた ${deckCode(s.players[0].pair,s.dfLists[0])}<br>CPU ${deckCode(s.players[1].pair,s.dfLists[1])}</small></p>${btn('新しくドラフト','draftMenu()','gold')}`)
}
// タイトルの「日替わり航路・2人対戦」の下にボタンを足す
const dfHome=home
function dfEntry(){
 // challenge.py は .moreModes の最初と最後のボタンを押すので、同じ並びには入れず、すぐ下に別の行で置く
 const box=document.querySelector('.home .moreModes')
 if(box&&!document.querySelector('.home .dfEntry'))box.insertAdjacentHTML('afterend','<div class="dfModes">'+btn('⚓　ドラフト戦　潮の市','draftMenu()','dfEntry')+'</div>')
}
home=function(){dfHome();dfEntry()}
dfEntry()
}

// 2人用の選択状態は、CPU戦の途中データと分ける。
let pairMarket=null
function currentDraft(){
 return dialog.open&&dialog.querySelector('#draftRoom[data-pair]')?pairMarket?.room:dfRoom
}
function pairDraftButton(){
 return btn(pairMarket?'2人ドラフトを再開':'2人ドラフト','pairMarketGate()','pairButton')
}
function pairMarketGate(reset=false){
 if(reset||!pairMarket)pairMarket={locked:[],room:null}
 const seat=pairMarket.locked.length
 const ready=seat===2
 pop(`<div class="marketGate"><small>潮の市　／　2人ドラフト</small>
 <h2>${ready?'2人の山札が完成':(seat+1)+'P に端末を渡してください'}</h2>
 <p>${ready?'1Pから対戦を始めます。試合後に両者の構成コードを表示します。':'相手は画面を見ずに待ってください。各自、主旗と副旗を選び、各12枚の山札を組みます。2Pには1Pが選んだ旗は出ません。対戦中は「残り札」で両者の配分を確認できます。'}</p>
 ${btn(ready?'1Pから対戦開始':(seat+1)+'P が選ぶ',ready?'sailPairMarket()':'choosePairDeck()','gold')}
 ${seat||pairMarket.room?btn('最初から組み直す','resetPairMarket()'):''}</div>`)
}
function resetPairMarket(){
 pop('<h2>2人分の選択を破棄しますか？</h2>'+btn('戻る','pairMarketGate()')+' '+btn('破棄してやり直す','pairMarketGate(true)'))
}
function choosePairDeck(){
 const seat=pairMarket.locked.length
 if(seat>1)return
 const excluded=pairMarket.locked.flatMap(d=>d.pair)
 pairMarket.room??={seat,local:true,excluded,pair:[],list:[],offer:flagOffer(excluded)}
 pop('<div id="draftRoom" data-pair></div>')
 music.play('deal')
 draftView()
}
function lockPairDeck(){
 const room=pairMarket?.room
 if(!room||!fits(room.pair,room.list))return
 pairMarket.locked.push({pair:room.pair.slice(),list:room.list.slice()})
 pairMarket.room=null
 pairMarketGate()
}
function sailPairMarket(){
 if(pairMarket?.locked.length!==2)return
 const built=pairMarket.locked
 pairMarket=null
 startDuel(built.map(d=>d.pair),built.map(d=>d.list))
}
