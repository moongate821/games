// v0.3 上級戦の自由編集と保存。Claude Code担当。
// 構成は「主旗>副旗」の順序別に版付きで保存する。保存できない環境ではメモリで続行する。
const DECK_KEY='tides.deck.v1',DECK_VER=1
function deckKey(pair){return pair[0]+'>'+pair[1]}
function deckTypes(pair){return pair.flatMap(f=>Array.from({length:8},(_,j)=>8*f+j))}
function deckCount(list){const n={};for(const id of list)n[id]=(n[id]||0)+1;return n}
function deckList(pair,n){return deckTypes(pair).flatMap(id=>Array(n[id]||0).fill(id))}

function makeDeckStore(storage){
 const memory={}
 let notice=''
 const box=()=>{let st;try{st=storage()}catch(e){throw new Error('storage '+e.message)}if(!st)throw new Error('storage unavailable');return st}
 function read(){
  let raw
  try{raw=box().getItem(DECK_KEY)}catch(e){throw new Error('storage '+e.message)}
  if(raw==null)return {}
  let d
  try{d=JSON.parse(raw)}catch(e){throw new Error('broken')}
  if(!d||typeof d!=='object'||!d.decks||typeof d.decks!=='object'||Array.isArray(d.decks))throw new Error('broken')
  if(d.v!==DECK_VER)throw new Error('version '+d.v)
  return d.decks
 }
 return {
  // 有効な保存構成の写し。なければnull。異常値はnullにしてnoticeを残す。
  load(pair){
   const k=deckKey(pair)
   if(memory[k])return memory[k].slice()
   let decks
   try{decks=read()}catch(e){
    notice=String(e.message).startsWith('storage')?'':'保存データを読めないため既定構成を使います。'
    return null
   }
   if(!(k in decks))return null
   if(fits(pair,decks[k]))return decks[k].slice()
   notice='保存構成に異常値があったため既定構成を使います。'
   return null
  },
  // 'saved'、'memory'（保存不可でこのページ限り有効）、'invalid'のいずれか。
  save(pair,list){
   if(!fits(pair,list))return 'invalid'
   const k=deckKey(pair),sorted=list.slice().sort((a,b)=>a-b)
   memory[k]=sorted
   try{
    let decks={}
    // 壊れたデータだけは上書きする。読めない環境や新しい版のデータは残す。
    try{decks=read()}catch(e){if(e.message!=='broken')throw e}
    decks[k]=sorted
    box().setItem(DECK_KEY,JSON.stringify({v:DECK_VER,decks}))
    return 'saved'
   }catch(e){return 'memory'}
  },
  saved(pair){return !!this.load(pair)},
  notice(){const t=notice;notice='';return t}
 }
}

// 構成コード。TD1-主旗-副旗-16桁（旗の8種ごとの枚数）。手入力しやすい形で別のブラウザへ持ち運べる。
function deckCode(pair,list){const n=deckCount(list);return 'TD1-'+pair[0]+'-'+pair[1]+'-'+deckTypes(pair).map(id=>n[id]||0).join('')}
function readCode(text){
 const m=String(text||'').trim().toUpperCase().match(/^TD1-(\d{1,2})-(\d{1,2})-([0-3]{16})$/)
 if(!m)return null
 const pair=[+m[1],+m[2]],n={}
 deckTypes(pair).forEach((id,j)=>n[id]=+m[3][j])
 const list=deckList(pair,n)
 return fits(pair,list)?{pair,list}:null
}
// 試運転。同じ相手・同じ乱数で、編集構成と既定配分をCPU同士の速い思考で比べる。目安であり人間の勝率ではない。
function deckTrial(pair,list,games=300,seed=1215){
 const keep=Math.random,run=custom=>{
  let r=seed>>>0,win=0,draw=0,diff=0,rounds=0
  Math.random=()=>((r=Math.imul(1664525,r)+1013904223>>>0)/4294967296)
  for(let g=0;g<games;g++){
   const a=Math.floor(Math.random()*flags.length);let b=Math.floor(Math.random()*(flags.length-1));if(b>=a)b++
   const s=start(0,[pair,[a,b]],custom)
   while(!s.done)resolve(s,[think(s,0),think(s,1)])
   const [p,q]=s.players
   win+=+(p.score>q.score);draw+=+(p.score===q.score);diff+=p.score-q.score;rounds+=s.r
  }
  return {win:win/games,draw:draw/games,diff:diff/games,rounds:rounds/games}
 }
 try{return {games,mine:run(list),base:run(null)}}finally{Math.random=keep}
}

if(typeof module!=='undefined'){
 // ブラウザではengine.jsの宣言を共有するため、Nodeでは同名を大域に置く
 const {fits,pack,flags,cards,vows,start,resolve,think}=require('./engine.js');Object.assign(globalThis,{fits,pack,flags,cards,vows,start,resolve,think})
 module.exports={DECK_KEY,DECK_VER,deckKey,deckTypes,deckCount,deckList,makeDeckStore,deckCode,readCode,deckTrial}
}else{
 var decks=makeDeckStore(()=>window.localStorage)
}

// ---- 編集画面（ブラウザのみ）
let editing=null
function editDeck(){
 const pair=draft.slice()
 const saved=decks.load(pair)
 editing={pair,n:deckCount(saved||pair.flatMap(pack)),saved:!!saved,dirty:false,msg:decks.notice(),trial:null}
 pop('<div id="deckEdit"></div>')
 drawDeck()
}
function deckState(){
 const {pair,n}=editing,per=pair.map(f=>deckTypes([f]).reduce((t,id)=>t+(n[id]||0),0))
 const list=deckList(pair,n),cost=[1,2,3,4].map(c=>list.filter(id=>cards[id].c===c).length)
 return {per,list,cost,ok:fits(pair,list)}
}
function drawDeck(){
 const box=dialog.querySelector('#deckEdit'),top=dialog.scrollTop
 if(!box)return
 const {pair,n,msg}=editing,{per,list,cost,ok}=deckState(),max=Math.max(1,...cost)
 const kinds=[list.filter(id=>cards[id].p).length,list.filter(id=>!cards[id].p&&!cards[id].song).length,list.filter(id=>cards[id].song).length]
 box.innerHTML=`<h2>デッキ編集　｜　${flags[pair[0]]} ＋ ${flags[pair[1]]}</h2>
 <p>各旗ちょうど12枚、同じ札は0〜3枚。保存せずに閉じると変更は破棄されます。CPUは既定配分のままです。</p>
 <p class="vow">船長の加護　${cards[captains[pair[0]]].name}　／　${vows[pair[0]]}の味方使いに＋1</p>
 <div class="deckSum">${pair.map((f,k)=>`<span class="${per[k]===12?'':'warn'}">${k?'副旗':'主旗'} ${flags[f]}　${per[k]} / 12${per[k]<12?'　あと'+(12-per[k])+'枚':per[k]>12?'　'+(per[k]-12)+'枚超過':''}</span>`).join('')}<span>合計 ${list.length} / 24　｜　使い ${kinds[0]} ・ 術 ${kinds[1]} ・ 歌 ${kinds[2]}　｜　平均潮力 ${list.length?(list.reduce((t,id)=>t+cards[id].c,0)/list.length).toFixed(2):'—'}</span></div>
 <div class="curve" aria-label="潮力分布">${cost.map((v,i)=>`<div><b style="height:${v/max*56}px"></b><span>${v}</span><small>潮力${i+1}</small></div>`).join('')}</div>
 <div class="deckTools">${btn('試運転 300戦','deckTry()','',!ok)}${btn('構成コード','deckCodeBox()')}</div>
 ${trialView(ok)}
 <p class="deckMsg" role="status">${msg||(editing.dirty?'未保存の変更があります。':editing.saved?'保存済みの構成です。':'既定配分です。')}</p>
 ${pair.map((f,k)=>`<h3>${k?'副旗':'主旗'}　${flags[f]}　／　${per[k]}枚</h3><div class="grid deckGrid">${deckTypes([f]).map(id=>`<div class="${n[id]?'':'none'}">${card(id)}<div class="count">${btn('−','deckAdd('+id+',-1)','',!n[id])}<b>${n[id]||0}</b>${btn('＋','deckAdd('+id+',1)','',(n[id]||0)>=3||per[k]>=12)}</div></div>`).join('')}</div>`).join('')}
 <div class="deckBar"><span class="${ok?'':'warn'}">主旗 ${per[0]}/12 ・ 副旗 ${per[1]}/12</span>${btn('既定に戻す','deckReset()')}${btn('旗選択へ戻る','deckBack()')}${btn('保存','deckSave(false)','',!ok)}${btn('保存して開始','deckSave(true)','gold',!ok)}</div>`
 dialog.scrollTop=top
}
function pct(v){return Math.round(v*1000)/10+'%'}
function trialView(ok){
 const t=editing.trial
 if(!t)return ''
 if(t==='run')return '<div class="trial">試運転中…</div>'
 const d=t.mine.win-t.base.win,stale=t.code!==deckCode(editing.pair,deckState().list)
 return `<div class="trial${stale?' stale':''}"><table><tr><th></th><th>勝率</th><th>引分</th><th>灯差</th><th>平均節</th></tr>${[['この構成',t.mine],['既定配分',t.base]].map(([n,v])=>`<tr><td>${n}</td><td>${pct(v.win)}</td><td>${pct(v.draw)}</td><td>${(v.diff>0?'＋':'')+v.diff.toFixed(2)}</td><td>${v.rounds.toFixed(2)}</td></tr>`).join('')}</table>
 <small>${stale?'構成を変更したため結果は古い内容です。':'既定配分より'+(Math.abs(d)<.03?'ほぼ同等':d>0?pct(d)+'高い':pct(-d)+'低い')+'。'}CPU同士${t.games}戦（相手の旗はランダム、両構成で同じ相手と乱数）。人間の勝率ではなく目安です。</small></div>`
}
function deckTry(){
 const {list,ok}=deckState()
 if(!ok)return
 editing.trial='run';drawDeck()
 const ed=editing
 setTimeout(()=>{
  if(editing!==ed)return
  const r=deckTrial(ed.pair,list,300)
  ed.trial={...r,code:deckCode(ed.pair,list)}
  music.play('pick');drawDeck()
 },30)
}
function deckCodeBox(){
 const code=deckCode(editing.pair,deckState().list)
 editing.msg=''
 const box=dialog.querySelector('.deckTools')
 box.innerHTML=`<input id="deckCode" value="${code}" aria-label="構成コード" spellcheck="false">${btn('コピー','deckCopy()')}${btn('読み込む','deckImport()')}${btn('閉じる','drawDeck()')}`
 box.querySelector('input').select()
}
function deckCopy(){
 const el=dialog.querySelector('#deckCode');el.select()
 const done=()=>{dialog.querySelector('.deckMsg').textContent='構成コードをコピーしました。'}
 const fail=()=>{dialog.querySelector('.deckMsg').textContent='コピーできませんでした。選択中のコードを手動でコピーしてください。'}
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(el.value).then(done,()=>{try{document.execCommand('copy')?done():fail()}catch(e){fail()}})
 else{try{document.execCommand('copy')?done():fail()}catch(e){fail()}}
}
function deckImport(){
 const got=readCode(dialog.querySelector('#deckCode').value)
 if(!got){dialog.querySelector('.deckMsg').textContent='構成コードが正しくありません。例　TD1-3-17-2222111122221111';return}
 const changed=got.pair.join()!==editing.pair.join()
 if(changed){draft=got.pair.slice();editing.pair=got.pair;editing.saved=!!decks.load(got.pair);decks.notice()}
 editing.n=deckCount(got.list);editing.dirty=true;editing.trial=null
 editing.msg='構成コードを読み込みました'+(changed?'（旗を '+flags[got.pair[0]]+' ＋ '+flags[got.pair[1]]+' に変更）':'')+'。保存すると反映されます。'
 music.play('pick');drawDeck()
}
function deckAdd(id,d){
 const n=editing.n,next=(n[id]||0)+d
 if(next<0||next>3)return
 const k=editing.pair.indexOf(id>>3)
 if(d>0&&deckState().per[k]>=12)return
 n[id]=next;editing.dirty=true;editing.msg=''
 music.play(d>0?'pick':'cancel');drawDeck()
}
function deckReset(){editing.n=deckCount(editing.pair.flatMap(pack));editing.dirty=true;editing.msg='既定配分に戻しました。保存すると反映されます。';drawDeck()}
function deckBack(){editing=null;fleet()}
function deckSave(go){
 const {list,ok}=deckState()
 if(!ok)return
 const r=decks.save(editing.pair,list)
 editing.dirty=false;editing.saved=true
 editing.msg=r==='saved'?'保存しました。':'この環境では保存できません。このページを閉じるまで、この構成を使います。'
 music.play('pick')
 if(go){
  editing=null;launch()
  if(r==='memory')pop('<h2>構成を保存できませんでした</h2><p>この環境ではブラウザに保存できません。このページを閉じるまで、編集した構成で遊べます。</p>')
  return
 }
 drawDeck()
}

