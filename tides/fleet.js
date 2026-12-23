let draft=[]
function flagName(i){return flags[i]+' ・ '+cards[captains[i]].name}

function fleet(){
 pop('<h2>遠海の盟約　｜　上級戦</h2><p>異なる2旗を選択。主旗の船長だけが条件に合う使いに＋1。各旗12枚ずつで13灯を争います。</p><div class="fleetTools"><input type="search" placeholder="旗・船長・能力で検索" oninput="showFlags(this.value)"><div id="chosenFlags"></div></div><div class="flags"></div>')
 showFlags('')
 shown('fleet')
}
function showFlags(q){
 const box=dialog.querySelector('.flags')
 dialog.querySelector('#chosenFlags').innerHTML=draft.map((i,j)=>btn((j?'副旗 ':'主旗 ')+flags[i]+' ×','pickFlag('+i+')')).join('')+(draft.length===2?'<span class="deckTag">'+(decks.saved(draft)?'編集済み構成':'既定配分')+'</span>':'')+btn('デッキ編集','editDeck()','',draft.length!==2)+btn('上級戦を開始','launch()','gold',draft.length!==2)
 box.innerHTML=flags.map((f,i)=>{
 let name=cards[captains[i]].name
 if(!(name+f+vows[i]).includes(q.trim()))return ''
 return btn(art(captains[i])+'<div><small>'+(draft.includes(i)?draft.indexOf(i)?'副旗':'主旗':'第'+(i+1)+'旗')+'</small><b>'+f+'</b><br>'+name+'<br>'+vows[i]+'</div>','pickFlag('+i+')',draft.includes(i)?'chosen':'')
 }).join('')||'該当する旗はありません。'
}
function pickFlag(i){
 if(draft.includes(i))draft=draft.filter(v=>v!==i)
 else draft=[...draft.slice(0,1),i]
 music.play('pick')
 showFlags(dialog.querySelector('.fleetTools input').value)
}
function launch(){
 let avail=flags.map((_,i)=>i).filter(i=>!draft.includes(i))
 let take=()=>avail.splice(Math.floor(Math.random()*avail.length),1)[0]
 dialog.close();begin(0,[draft.slice(),[take(),take()]])
}
function fleetInfo(){
 pop('<h2>公開情報　｜　残り札</h2>手札と山札を合わせた残り枚数です。'+s.players.map((p,a)=>'<h3>'+seatName(a)+'　'+flagName(p.pair[0])+' ＋ '+flags[p.pair[1]]+'</h3>船長の加護　'+vows[p.pair[0]]+'で味方使い＋1<div class="grid">'+[...new Set(p.pair.flatMap(pack))].map(id=>'<div><small>残り '+p.pool.filter(c=>c===id).length+' 枚</small>'+card(id)+'</div>').join('')+'</div>').join(''))
}
function library(){
 pop('<h2>カード図鑑　全304種</h2><p>G01 八旗の海 ・ G02 遠海の盟約　／　カードを選ぶと拡大できます。<br>レアリティは収録種類数の目安です。全種を最初から使えます。</p><div class="filters"><input id="query" placeholder="名前・能力・番号で検索" oninput="filterCards()"><select id="type" onchange="filterCards()"><option>すべて</option><option>使い</option><option>術</option><option>歌</option></select><select id="flag" onchange="filterCards()"><option>全陣営</option>'+flags.map(f=>'<option>'+f+'</option>').join('')+'</select></div>'+ranks()+'<section id="entries"></section>')
 filterCards()
}
function filterCards(){
 const rank=dialog.querySelector('[data-rank][aria-pressed=true]').dataset.rank
 let total=0
 let q=document.querySelector('#query').value.trim(),t=document.querySelector('#type').selectedIndex,f=document.querySelector('#flag').selectedIndex-1
 document.querySelector('#entries').innerHTML=flags.map((n,i)=>{
 let list=cards.filter(c=>c.id>>3===i&&(f<0||f===i)&&(!rank||c.rarity===rank)&&(c.name+c.text+c.serial+n).toLowerCase().includes(q.toLowerCase())&&(!t||t===(c.p?1:c.song?3:2)))
 total+=list.length
 return list.length?'<h3>'+n+'　／　'+list.length+'種</h3><div class="grid">'+list.map(c=>`<button class="inspect" data-id="${c.id}" onclick="inspectCard(${c.id})">${card(c.id)}</button>`).join('')+'</div>':''
 }).join('')||'該当する札はありません。'
 document.querySelector('#matches').textContent=(rank?rarityInfo[rank][1]+'　':'')+total+'種を表示'
}
