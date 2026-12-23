// Seven fixed encounters. Changes happen before either player chooses a card.
const chapters=[
 {name:'岬に残る声',enemy:[2,0],ally:[0,4],tide:'001',lights:'211',story:'母が消えて七年。ミナは、廃灯台の壁に自分の身長を刻んだ七本目の線を見つけた。まだ新しい。沖へ出た帆長サラなら、誰が彫ったか知っている。',after:'「背が伸びたら、海の向こうまで見えるってさ」サラが渡した海図には、母の字で七つの寄港地が記されていた。',goal:'夕鐘楼で3回勝つ',test:r=>r.wins[0]>=3},
 {name:'凍らない航路',enemy:[3,21],ally:[9,1],tide:'111',lights:'121',event:'第3節に全島が干潮',when:[3],change:'dry',story:'海図の最初の文字が凍りつく。氷舞ユキは小舟を止め、満ちた海が一息に引く瞬間を待てと言った。',after:'氷の下に、沈んだ街へ続く石畳が現れる。道標には一語だけ。「忘れるな」。',goal:'満潮の島で3回勝つ',test:r=>r.high>=3},
 {name:'珊瑚の揺り籠',enemy:[35,9],ally:[2,10],tide:'010',lights:'212',event:'偶数節の初めに両端の灯＋1',when:[2,4,6,8,10],change:'edge',story:'石畳の先で、珊瑚礁鯨が眠っていた。左右のひれからこぼれた灯に触れると、小さなころの子守歌が聞こえた。',after:'ひれの下には何百もの名前があった。歌の続きを知るのは、忘れられた人々を運ぶ幽霊船の船長だ。',goal:'3灯の島で2回勝つ',test:r=>r.rich>=2},
 {name:'名を失った船',enemy:[7,23],ally:[6,11],tide:'101',lights:'222',event:'第4・7節に三島の潮が反転',when:[4,7],change:'flip',story:'船長は自分の名すら忘れていた。甲板に残った五線譜だけが、潮の向きが変わるたびに一小節ずつ読めるようになる。',after:'「灯を七つ集めれば、街は浮かぶ。けれど、ひとつ浮かぶごとに、ひとつの記憶が消える」。歌はそこで途切れた。',goal:'術か歌を使った島で2回勝つ',test:r=>r.spell>=2},
 {name:'太陽の通り道',enemy:[29,27],ally:[5,22],tide:'000',lights:'131',event:'奇数節の初めに暁門の灯が3に戻る',when:[3,5,7,9],change:'gate',story:'夜の海底を、沈んだ太陽が通り過ぎる。門の光に母の背中が映った。ミナが駆け寄ると、その影は両腕を広げて道をふさいだ。',after:'母が守っていたのは門の裏に刻まれた人々の暮らしだった。ミナの名も、幼い日の身長とともに残っている。',goal:'暁門で3回勝つ',test:r=>r.wins[1]>=3},
 {name:'逆風の天路',enemy:[12,13],ally:[4,6],tide:'100',lights:'112',event:'毎節、満潮は左から右へ1島ずつ移る',when:[2,3,4,5,6,7,8,9,10],change:'move',story:'空に浮かぶ要塞から、細い鐘の音が届く。七つの灯をひとつの島に集めなければ、どの記憶も消えずに済むかもしれない。',after:'空から見ると、三島は巨大な鐘の縁に並んでいた。鳴らすべき場所は、海の底にも空の上にもある。',goal:'三島すべてで2回以上勝つ',test:r=>r.wins.every(w=>w>=2)},
 {name:'二度目の夜明け',enemy:[1,37],ally:[0,19],tide:'011',lights:'213',event:'第3・6・9節に全島の潮が反転し、灯＋1',when:[3,6,9],change:'final',story:'女王ネリは最後の灯を差し出した。「お母さんの顔を忘れても、会いたい？」ミナは首を振り、三つの島に合図を送った。',after:'三島の鐘が重なり、海面に街の明かりだけが浮かんだ。母は向こう岸から手を振った。翌朝、灯台には八本目の線があった。今度はミナが、自分の手で刻んだ。',goal:'同じ節に三島を制する',test:r=>r.sweep}
]
function seaChange(s,c){
 if(!c.when?.includes(s.r))return
 s.lanes.forEach((l,x)=>{
  if(c.change==='dry')l.high=false
  if(c.change==='move')l.high=x===(s.r-1)%3
  if(['flip','final'].includes(c.change))l.high=!l.high
  if(c.change==='gate'&&x===1)l.light=3
  if(c.change==='final'||(c.change==='edge'&&x!==1))l.light=Math.min(3,l.light+1)
 })
}
function setupRoute(state,k){
 const c=chapters[k]
 state.lanes.forEach((l,x)=>{l.high=c.tide[x]==='1';l.light=Number(c.lights[x])})
 state.route={k,wins:[0,0,0],spell:0,high:0,rich:0,sweep:false}
 if(typeof applyFoe==='function'&&foeOn)applyFoe(state,k) // 画面では foes.js の章の専用デッキを使う（比較の道具は自分で applyFoe を呼ぶ）
}
function routeCount(r,b){
 b.forEach((l,x)=>{
  if(l.w!==0)return
  r.wins[x]++
  if(l.high)r.high++
  if(l.light===3)r.rich++
  if(l.spell[0]!=null)r.spell++
 })
 if(b.every(l=>l.w===0))r.sweep=true
}
if(typeof module!=='undefined')module.exports={chapters,setupRoute,seaChange,routeCount}
const routeKey='tides.route.v1'
let voyageMemory=false
const marks=(()=>{
 let data=[]
 try{data=JSON.parse(localStorage.getItem(routeKey)||'[]')}catch{voyageMemory=true}
 return chapters.map((_,i)=>Number.isInteger(data?.[i])&&data[i]>0&&data[i]<=3?data[i]:0)
})()
const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n)
function frontier(){const i=marks.indexOf(0);return i<0?6:i}
function chart(k=frontier(),pair=chapters[k].ally){
 if(k>frontier())return
 const c=chapters[k],op=c.enemy[0],won=marks[k]>0
 const select=(a)=>'<select aria-label="'+(a?'副旗':'主旗')+'" onchange="routePair()">'+flags.map((name,i)=>'<option value="'+i+'" '+(pair[a]===i?'selected':'')+'>'+name+'</option>').join('')+'</select>'
 const tides=[...c.tide].map((d,i)=>'<span>'+islands[i]+'<br>'+(+d?'満':'干')+'潮　✦'+c.lights[i]+'</span>').join('')
 pop(`<div class="journey"><small>物語戦　／　★ ${marks.reduce((a,b)=>a+b,0)} / 21</small><h2>七灯航路</h2>
 <div class="ports">${chapters.map((v,i)=>btn((i>frontier()?'◇':i+1)+'<small>'+(marks[i]?stars(marks[i]):i>frontier()?'未開放':'出航')+'</small>','chart('+i+')',k===i?'here':'',i>frontier())).join('')}</div>
 <div class="chapter">${art(captains[op])}<div><small>第${k+1}章　♪ ${tracks[k]}</small><h3>${c.name}</h3>${c.story}</div></div>
 <div>対戦相手　${flagName(op)} ＋ ${flags[c.enemy[1]]}</div>
 ${enemyMap(k)}<div class="tideMap">${tides}</div>
 <b>${c.event||'潮の変化は通常通り'}</b>
 <div>勝利で章を突破。追加の星は3灯差以上と「${c.goal}」で各1つ。<br>上級戦と同じ13灯先取・最長10節。${k<2?'序盤の相手は標準CPUです。':'相手は上級CPUです。'}</div>
 ${won?'<details><summary>結末を読み返す　'+stars(marks[k])+'</summary>'+c.after+'</details>':''}
 <div class="sailing"><div class="crew">主旗 ${select(0)} 副旗 ${select(1)}</div>
 <small id="manifest"></small>
 ${btn('おすすめに戻す','chart('+k+')')} ${btn('出航する','sail('+k+')','gold')}</div></div>`)
 routePair()
 shown('chart',k)
}
function readPair(){return [...dialog.querySelectorAll('.crew select')].map(el=>+el.value)}
function routePair(){
 const pair=readPair(),bad=pair[0]===pair[1]
 dialog.querySelector('.sailing .gold').disabled=bad
 document.getElementById('manifest').textContent=(bad?'異なる旗を選んでください':(decks.saved(pair)?'保存済み配分':'既定配分')+'　／　'+vows[pair[0]]+'で味方使い＋1')+(voyageMemory?'　進捗はこの画面限り':'')
}
function sail(k){
 const pair=readPair()
 if(pair.length!==2||pair[0]===pair[1]||k>frontier())return
 dialog.close();begin(0,[pair,chapters[k].enemy],k)
}
function objective(r){
 const count=[r.wins[0],r.high,r.rich,r.spell,r.wins[1],r.wins.join('・'),null][r.k]
 return chapters[r.k].goal+(count===null?'':'（'+count+'回）')
}
function routeBar(){
 const r=s.route,c=chapters[r.k],next=c.when?.find(n=>n>s.r-(last&&!s.done?1:0))
 return `<div class="forecast"><b>第${r.k+1}章　${c.name}</b>　${c.test(r)?'✓':'☆'}  ${objective(r)}　${s.done?'航海終了':next?'第'+next+'節　'+['','全島が干潮','両端の灯＋1','全島の潮が反転','暁門が3灯',islands[(next-1)%3]+'だけ満潮','全島の潮が反転、灯＋1'][r.k]:'以後は通常の潮'}</div>`
}
function conclusion(d){
 const r=s.route,c=chapters[r.k],k=r.k,win=d>0
 if(!r.finished){
  r.finished=true
  r.earned=win?1+Number(d>=3)+Number(c.test(r)):0
  if(win){
   marks[k]=Math.max(marks[k],r.earned)
   try{localStorage.setItem(routeKey,JSON.stringify(marks));voyageMemory=false}catch{voyageMemory=true}
   if(k===6)music.theme(0,7)
  }
 }
 pop(`<center class="finale"><small>第${k+1}章　${c.name}</small><h2>${win?'突破':d?'敗北':'引き分け'}　${s.players[0].score} 対 ${s.players[1].score}</h2>
 <h3>${stars(r.earned)}　最高 ${stars(marks[k])}</h3>
 <p>${win?c.after:'三島の獲得回数は左から '+r.wins.join('、')+' 回。「全節のふり返り」で各節の選択を比較できます。'}</p>
 <p>${d>=3?'✓':'◇'} 3灯差以上　${c.test(r)?'✓':'◇'} ${c.goal}</p>
 ${win&&k===6?'<h3>七灯航路　完</h3>':''}
 <small>${voyageMemory?'進捗を保存できないため、このページ内でのみ有効です。':win?'章の最高記録を保存しました。':'勝利で星を獲得できます。'}</small>
 ${win&&k<6?btn('次の章へ','returnMap('+(k+1)+')','gold'):''}
 ${btn('再戦','dialog.close();begin(side,s.mix,'+k+')')} ${btn('航路へ','returnMap('+k+')')} ${btn('全節のふり返り','study()')} ${btn('タイトル','dialog.close();home()')}</center>`)
 shown('conclusion',d)
}
function returnMap(k){dialog.close();home();chart(k)}

