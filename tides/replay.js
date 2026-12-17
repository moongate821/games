function enemyMap(k){
 if(!foeOn)return ''
 const list=foeList(k)
 if(!list)return ''
 const count=deckCount(list)
 const idea=foeDecks[k].idea
 const weight=id=>count[id]+(idea.includes(cards[id].name)?10:0)
 const featured=[...new Set(list)].sort((a,b)=>weight(b)-weight(a)).slice(0,2)
 return `<details class="scout"><summary>相手の航海図　<span>${featured.map(id=>cards[id].name+' ×'+count[id]).join(' ・ ')}</span></summary>
 <p>${foeDecks[k].idea}</p><div>${featured.map(id=>art(id)+'<span><b>'+cards[id].name+' ×'+count[id]+'</b><br>'+cards[id].text+'</span>').join('')}</div></details>`
}
function seatName(a){return s.duel?['1P','2P'][a]:['あなた','CPU'][a]}
function signed(n){return (n>0?'＋':'')+n}
function takeFrame(plans){
 const before={r:s.r,mix:s.mix,players:s.players.map(p=>({score:p.score,pair:p.pair,hand:p.hand.slice()})),lanes:structuredClone(s.lanes)}
 return {before,plans,desc:plans.map((m,a)=>seatName(a)+' / '+act(m,a)).join('　')}
}
function compareMoves(frame,a){
 const {before,plans}=frame,h=before.players[a].hand
 function calc(m){
  const trial=plans.slice();trial[a]=m
  const lanes=board(before,trial),d=tally(lanes),c=m&&cards[h[m.i]]
  const title=m?c.name+' → '+islands[m.x]+(c.song?(m.sink<0?'（合唱）':'（水没）'):''):'見送り'
  return {d,lanes,title,net:d[a]-d[1-a]}
 }
 const played=calc(plans[a]),choices=new Map()
 function add(m){
  const v=calc(m)
  if(v.title!==played.title)choices.set(v.title,v)
 }
 h.forEach((id,i)=>{
  const sink=cards[id].c>2?(i===0?1:0):-1
  for(let x=0;x<3;x++){
   if(sink<h.length)add({i,x,sink})
   if(canSing(before,a,id,x))add({i,x,sink:-1})
  }
 })
 add(null)
 return [played,...Array.from(choices.values()).sort((a,b)=>b.net-a.net)]
}
function study(i=s.frames.length-1,a=0,choice=0){
 if(!s.frames.length||(s.duel&&!s.done))return
 const f=s.frames[i],vs=compareMoves(f,a),v=vs[choice],swing=v.net-vs[0].net
 const pos=s.frames.map((_,n)=>btn(n+1,'study('+n+','+a+')',n===i?'here':'')).join('')
 const islandsHTML=v.lanes.map((l,x)=>{
  const d=l.power[a]-l.power[1-a]
  return '<div class="lane '+(d>0?'won':d<0?'lost':'even')+'"><div class="place">'+islands[x]+'<span>✦ '+l.light+'</span></div>'+unit(l,1-a)+'<div class="tide">'+(l.high?'満潮':'干潮')+'　'+(d===0?'同点':seatName(d>0?a:1-a)+' ＋'+l.light)+'</div>'+unit(l,a)+'</div>'
 }).join('')
 pop(`<div class="playback"><h2>全節のふり返り</h2>
 <div class="ports">${pos}</div>
 <div class="pager">${btn('〈 前の節','study('+(i-1)+','+a+')','',i===0)}<b>第${i+1}節</b>${btn('次の節 〉','study('+(i+1)+','+a+')','',i===s.frames.length-1)}</div>
 <p>実戦　${f.desc}<br>累計　${f.before.players.map((p,j)=>seatName(j)+' '+p.score+' → '+f.score[j]+'灯').join('　')}</p>
 ${s.duel?btn(seatName(1-a)+'の視点に切替','study('+i+','+(1-a)+')'):''}
 <div class="forecast">${choice?'仮定　'+v.title+'　実戦からの灯差の変化 '+signed(swing):'実戦の盤面'}　／　下段は${seatName(a)}</div>
 <div class="board">${islandsHTML}</div>
 <h3>別の一手</h3>行を押すと相手の手を固定して再計算します。差はこの節だけの獲得灯の差です。次節以降や沈めた札の価値は含みません。
 <table><tr><th>選択</th><th>${seatName(a)}</th><th>${seatName(1-a)}</th><th>差</th></tr>
 ${vs.map((w,j)=>'<tr class="'+(j===choice?'viewing':'')+'" onclick="study('+i+','+a+','+j+')"><td><button>'+(j?'':'★ 実戦　')+w.title+'</button></td><td>'+w.d[a]+'</td><td>'+w.d[1-a]+'</td><td>'+signed(w.net)+'</td></tr>').join('')}</table>
 ${s.done?btn('結果に戻る','showResult()'):''}</div>`)
}
function showResult(){if(s.duel||s.daily)extraResult();else finish()}
