// The same date in Japan yields the same initial deal and CPU random choices.
function dayInJapan(){return new Date(Date.now()+9*3600000).toISOString().slice(0,10)}
function dailySeed(day,offset,fn){
 let state=(Number(day.replaceAll('-',''))^Math.imul(offset+1,2654435761))>>>0
 const previous=Math.random
 try{
  Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  return fn()
 }finally{Math.random=previous}
}
function dailyPairs(day){
 return dailySeed(day,0,()=>{
  const left=flags.map((_,i)=>i),take=()=>left.splice(Math.floor(Math.random()*left.length),1)[0]
  return [[take(),take()],[take(),take()]]
 })
}
const dailyScores={}
function bestOfDay(day){
 if(day in dailyScores)return dailyScores[day]
 try{
  const raw=localStorage.getItem('tides.daily.v1.'+day),n=Number(raw)
  if(raw!==null&&Number.isInteger(n)&&Math.abs(n)<=90)return n
 }catch{}
 return null
}
function bestText(day){const best=bestOfDay(day);return best==null?'未挑戦':'最高の灯差　'+signed(best)}
function dailyMenu(){
 const day=dayInJapan(),pairs=dailyPairs(day)
 pop(`<div class="dayPage"><small>${day}　日本時間 0時更新</small><h2>日替わり航路</h2>
 <div class="duet">${pairs.map(([f,g],a)=>'<article>'+art(captains[f])+'<small>'+(a?'CPU':'あなた')+'</small><b>'+flags[f]+' ＋ '+flags[g]+'</b><p>'+cards[captains[f]].name+'　／　'+vows[f]+'で味方使い＋1</p></article>').join('')}</div>
 <p>今日は全員が同じ旗、同じ山札で挑戦します。両者とも既定配分で、難易度は「ふつう」。13灯先取、最長10節です。</p>
 <p>自分の灯から相手の灯を引いた差を競います。何度でも再挑戦できます。</p>
 <center><h3>${bestText(day)}</h3>${btn('今日の一戦へ',"startDaily('"+day+"')",'gold')}</center></div>`)
}
function startDaily(day){
 if(day!==dayInJapan()){dailyMenu();return}
 dialog.close();music.theme(2)
 s=dailySeed(day,1,()=>start(0,dailyPairs(day)))
 s.daily=day;s.level='normal';s.frames=[];logs=[]
 specialNext()
}
function duelMenu(){
 const select=(a,i)=>'<select aria-label="'+(a+1)+'P '+(i?'副旗':'主旗')+'" onchange="checkDuel()">'+flags.map((f,k)=>'<option value="'+k+'" '+(k===a*2+i?'selected':'')+'>'+f+'</option>').join('')+'</select>'
 pop(`<small>同じ端末で交代</small><h2>2人対戦</h2>
 <div class="duet">${[0,1].map(a=>'<article><b>'+(a+1)+'P</b><label>主旗'+select(a,0)+'</label><label>副旗'+select(a,1)+'</label><small></small></article>').join('')}</div>
 <p>各自、異なる2旗を選びます。両者とも既定配分の24枚。先に13灯を集めるか、第10節終了時に多い方の勝ちです。</p>
 <p>1Pが札を伏せてから端末を渡します。2Pも伏せると両者で一斉公開できます。手札選択中は相手が画面を見ないようにしてください。</p>
 <center>${btn('対戦を始める','startDuel()','gold duelStart')}</center>
 <div class="marketLink">自分で山札を組むなら　${pairDraftButton()}</div>`)
 checkDuel()
}
function checkDuel(){
 const pairs=Array.from(dialog.querySelectorAll('.duet article'),el=>{
  const pair=Array.from(el.querySelectorAll('select'),e=>+e.value)
  el.querySelector('small').textContent=pair[0]===pair[1]?'別の旗を選択してください':vows[pair[0]]+'で味方使い＋1'
  return pair
 })
 dialog.querySelector('.duelStart').disabled=pairs.some(([a,b])=>a===b)
 return pairs
}
function startDuel(pairs=checkDuel(),lists=null){
 dialog.close();music.theme(2)
 s=start(0,pairs,lists?.[0])
 if(lists){dfDeal(s.players[1],lists[1]);s.duelLists=lists.map(list=>list.slice())}
 s.duel=true;s.frames=[];logs=[]
 specialNext()
}
function specialNext(){
 sel=sink=x=-1;last=cpu=null
 if(s.duel){s.seat=0;handoff();return}
 cpu=dailySeed(s.daily,s.r+1,()=>levelMove(s))
 draw();music.play('deal')
}
function nextRound(){if(s.duel||s.daily)specialNext();else next()}
function handoff(){
 sel=sink=x=-1
 const ready=s.seat===2
 main.innerHTML=`<section class="handoff"><article><small>第 ${s.r} 節　／　2人対戦</small><h1>${ready?'両者の札が確定':seatName(s.seat)+' の番'}</h1><p>${ready?'一緒に結果を確認してください。':'端末を'+seatName(s.seat)+'に渡し、相手は画面から目を離してください。'}</p>
 ${ready?btn('一斉公開','openDuel()','gold'):btn('手札を見る','draw()','gold')} ${btn('終了','leave()')}</article></section>`
 window.scrollTo(0,0)
}
function sealPlan(m){
 if(s.seat>1)return
 if(!s.seat)s.hiddenPlans=[]
 s.hiddenPlans[s.seat]=m;s.seat++
 handoff()
}
function openDuel(){
 if(s.seat!==2||last)return
 s.seat=0;cpu=s.hiddenPlans[1]
 completeRound(s.hiddenPlans[0])
}
function extraResult(){
 const d=s.players[0].score-s.players[1].score,win=d>0
 let note=s.duelLists?'<p class="dfEnd">潮の市　／　2人ドラフト<br>'+s.duelLists.map((list,a)=>seatName(a)+'　'+deckCode(s.mix[a],list)).join('<br>')+'</p>':''
 if(s.daily){
  if(!s.savedDay){
   const prev=bestOfDay(s.daily)
   dailyScores[s.daily]=prev===null?d:Math.max(prev,d)
   s.savedDay=true
   try{localStorage.setItem('tides.daily.v1.'+s.daily,String(dailyScores[s.daily]))}catch{s.noStorage=true}
  }
  note='<p>'+s.daily+'　今回の灯差 '+signed(d)+'<br>'+bestText(s.daily)+(s.noStorage?'（このページ限り）':'')+'</p>'
 }
 const outcome=d===0?'引き分け':s.duel?(win?'1P':'2P')+'の勝利':win?'勝利':'敗北'
 pop('<center class="finale"><small>'+(s.daily?'日替わり航路':'2人対戦')+'</small><h2>'+outcome+'　'+s.players[0].score+' 対 '+s.players[1].score+'</h2>'+note+btn('全節のふり返り','study()')+btn('再戦',s.duel?'startDuel(s.mix,s.duelLists)':"startDaily('"+s.daily+"')",'gold')+btn('タイトル','dialog.close();home()')+'</center>')
}
