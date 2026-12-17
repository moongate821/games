const rarityInfo={
 C:['●','コモン'],UC:['◆','アンコモン'],R:['✦','レア'],SR:['✧','スーパーレア'],LR:['♛','レジェンドレア']
}
const legends={
 78:'雨音が三拍やんだら、空を見上げてごらん。あの子が息を吸っている。',
 94:'竜の眠る場所を探すなら、冬にも枯れない木をたどるといい。',
 110:'地上の地図から消えた街が、今日も雲の上を旅している。',
 126:'この城には入口が千もある。帰り道を映す鏡は一つだけだ。',
 142:'最後の奏者が海に沈んだ後も、風が毎晩、続きを弾く。',
 158:'祭りが終わると、迷子を一人ずつ家まで照らして帰る。',
 174:'船長が氷に刻んだ航路は、春が来ると海に戻った。',
 190:'千年に一度、桃の種から空いっぱいの花びらがこぼれる。',
 206:'夜半の大象は、客席で眠った子どもたちの夢を背に乗せて歩く。',
 222:'刻を止めた日のことだけは、塔の鐘も覚えていない。',
 238:'朱雀の尾羽が海に触れると、朝が一日早くやってくる。',
 254:'王座に座る影が、自分の名を思い出す前に灯を消せ。',
 270:'翼を広げるたび、海の向こうで草原の匂いがする。',
 286:'鯨の背で生まれた珊瑚は、島になるまで故郷を知らない。',
 302:'夜明けの龍が最初に照らすのは、まだ誰も目覚めていない小さな漁村だ。',
 5:'老王は一度も冠を脱がなかった。内側に、沈んだ国の民の名が刻んである。',
 13:'「どの灯にも帰る家がある。水の底にだってね」',
 38:'一度目の羽ばたきで森は灰になり、二度目で春が来る。',
 46:'朝が来なかった晩、竜は一人の子どもが目を覚ますのを待っていた。'
}
function seal(c){
 const [icon,name]=rarityInfo[c.rarity]
 return `<span class="seal ${c.rarity}" title="${name}" aria-label="${name}">${icon} ${c.rarity}</span>`
}
function ranks(){
 return '<div class="ranks" role="group" aria-label="レアリティで絞り込み">'+['',...Object.keys(rarityInfo)].map(r=>{
 const count=cards.filter(c=>!r||c.rarity===r).length
 return `<button data-rank="${r}" class="${r}" aria-pressed="${!r}" onclick="rankFilter(this)">${r?rarityInfo[r][0]+' '+r:'すべて'} <b>${count}</b></button>`
 }).join('')+'</div><small id="matches" aria-live="polite"></small>'
}
function rankFilter(el){
 for(const b of dialog.querySelectorAll('[data-rank]'))b.setAttribute('aria-pressed',String(b===el))
 filterCards()
}
function inspectCard(id){
 callCard(cards[id])
 const c=cards[id],d=document.querySelector('#detail')
 const ids=[...dialog.querySelectorAll('.inspect')].map(b=>+b.dataset.id)
 const k=ids.indexOf(id)
 const captain=captains.includes(id)?'<p>主旗の加護　'+vows[id>>3]+'で味方使い＋1</p>':''
 d.innerHTML='<div class="close">'+btn('図鑑へ戻る','this.parentNode.parentNode.close()')+'</div><h3>'+flags[id>>3]+'</h3>'+card(id)+'<p>'+rarityInfo[c.rarity][1]+'　／　上級戦の既定配分 '+(id%8<4?2:1)+'枚（編集時は0〜3枚）</p>'+captain+(legends[id]?'<blockquote>'+legends[id]+'</blockquote>':'')+(ids.length>1?'<center>'+btn('〈 前へ','inspectCard('+ids[(k+ids.length-1)%ids.length]+')')+'　'+(k+1)+' / '+ids.length+'　'+btn('次へ 〉','inspectCard('+ids[(k+1)%ids.length]+')')+'</center>':'')
 if(!d.open)d.showModal()
 d.scrollTop=0
}



