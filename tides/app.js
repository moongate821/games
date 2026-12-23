const main=document.querySelector('main'),dialog=document.querySelector('dialog')
let s,side,sel,sink,x,cpu,last,logs
// 画面を描いた後の追記。level.js・draft.js がここに登録する
const views={home:[],fleet:[],chart:[],conclusion:[],finish:[]}
const shown=(name,...args)=>views[name].forEach(f=>f(...args))
const art=id=>id>=64?voyageArt(id):'<i style="background-image:url(assets/cards'+(id>>4||'')+'.png);background-position:'+id%4*100/3+'% '+Math.floor(id%16/4)*100/3+'%"></i>'
const btn=(label,fn,cls='',disabled=false)=>`<button class="${cls}" onclick="${fn}" ${disabled?'disabled':''}>${label}</button>`
const nav=()=>btn("♫ 音","music.panel()")+btn('遊び方','help()')+btn('カード図鑑','library()')+btn('控え','backupMenu()')
function home(){
 s=null;music.theme(0)
 main.innerHTML=`<section class="home"><nav>${nav()}</nav><div class="title"><small>✦　 G A R D E N　 O F　 T I D E S　 ✦</small><h1>潮葬の庭</h1><p>七つの灯が、沈んだ街を呼び戻す。</p></div>
 <footer><div class="moreModes">${btn("☀　日替わり航路","dailyMenu()")}${btn("◇　2人対戦","duelMenu()")}</div><div class="storyEntry">${btn("✦　七灯航路　／　物語戦","chart()","storyBtn")}</div>${btn("遠海の盟約　｜　上級戦　〉","fleet()","gold")}<div>──　基本戦 ・ 陣営を選択　──</div><div class="row">${teams.map((t,a)=>btn(art(a?13:1)+'<span><b>'+t+'</b>'+(a?'満潮と妨害で逆転する':'干潮と連携で攻める')+'</span> 〉','begin('+a+')','team t'+a)).join('')}</div></footer></section>`
 shown('home')
}
function pop(html){
 dialog.innerHTML='<div class="close">'+btn('閉じる ×','dialog.close()')+'</div>'+html
 dialog.showModal();dialog.scrollTop=0
}
function help(){pop(`<h2>基本戦 7灯　／　上級戦 13灯</h2>
<p>沈んだ街エルナが浮かぶのは、暁門が開く一夜だけ。灯守ミナは母との再会を願い、女王ネリは浮上で失われる海の記憶を守る。</p>
<h3>ドラフト戦「潮の市」</h3><p>3つの候補から主旗を選び、次の3つから副旗を選びます。続いて、並んだ3枚から1枚ずつ選び、各旗12枚、合計24枚の山札を作ります。同じ札は3枚まで。迷ったら「残りをおまかせで選ぶ」を使えます。CPUも同じ手順で組み、難易度によって札の選び方と打ち方が変わります。完成した構成コードは上級戦の「デッキ編集」で読み込めます。</p>
 <p>「2人ドラフト」では1P、2Pの順に山札を作ります。交代画面で端末を渡してください。対戦開始後は両者の配分を「残り札」で確認できます。選択途中の内容はページを再読み込みすると消えます。</p>
 <h3>新しい遊び方</h3><p>日替わり航路は日本時間の午前0時に更新。配分も山札の順番も固定で、最大の灯差を目指します。2人対戦は同じ端末で1Pから交代。札を伏せたら渡し、2人が選び終えたら公開します。</p>
 <p>結果の「全節のふり返り」で各節の盤面を選び、相手の手を固定して別の手を試せます。2人対戦は試合後のみ。再戦やタイトルに戻ると盤面記録は消えます。</p>
 <h3>難易度と相手の航海図</h3><p>物語戦と上級戦で選べます。「やさしい」は標準CPU。「ふつう」は上級CPUで、物語戦の最初の2章は標準CPUです。「厳しい」は全章で上級CPUが沈める札を選び、物語戦では次節の海も予測します。章ごとに相手の配分が異なります。出航前に「相手の航海図」を開くと、狙いと主な札が分かります。</p>
 <h3>物語戦「七灯航路」</h3><p>全7章。主旗と副旗を選ぶと、上級戦で保存した配分も使えます。相手と同じ旗でも出航できます。章ごとに初期の灯と潮が異なり、予告した節の開始時には両者の選択前に海が変化します。勝てば先へ進み、最高の星数が残ります。途中で離れるとその章の最初からです。「♫ 音」の自動設定で章ごとの楽曲が流れます。</p><h3>上級戦「遠海の盟約」</h3><p>38の旗から選んだ2旗のうち主旗の船長だけが場外から味方使いを強化します。2旗を選んで「デッキ編集」を開くと、各旗12枚、同じ札は0〜3枚の範囲で配分を変えられます。先に「−」で枠を空け、「＋」で入れ替えてください。保存した構成は主旗と副旗の順番ごとに呼び出されます。「残り札」で両者の未使用枚数を確認できます。歌は術の一種。1枚沈めるか、沈めずに味方使いのいる島に置くと、その使いが疲労2を引き受けて合唱します。劣勢とは節の開始時に灯が相手より少ない状態。敵とは同じ島の敵使いです。歌も術として扱います。C・UC・R・SR・LRはレアリティで、戦力の加算はありません。決着後「別の一手」で比較できます。</p><h3>一節に一枚、三つの島のどこへ？</h3>
<p>① 手札を選び、置きたい島を押します。左上の数字は必要な潮力。毎節2から始まり、別の手札の「沈める」を押すとその節だけ4になります。沈めた札は戻りません。確定までは変更自由です。</p>
<p>② 表示は相手の新しい一手を含まない予測です。「一斉公開」でCPUと同時に札を出します。使いは自分の前任と交代し、術はその節だけ加勢。術だけでも勝てます。隣への能力は交代後に適用します。</p>
<p>③ 各島で戦力が高い側が灯をすべて獲得。勝った使いは疲労で戦力が毎回1ずつ下がり、島の干満が反転します。負けた使いは退場。戦力の下限は0です。</p>
<p>④ 同点なら双方退場し、潮は変わりません。無人を含む同点の島は灯が1増え、最大3。勝敗がついた島は1に戻ります。手札は5枚まで補充されます。</p>
<h3>勝利条件</h3><p>基本戦7灯、上級戦13灯以上で相手より多ければ勝利。同数なら続行。第10節は灯の多い側が勝ち、同数は引き分けです。</p>
<p>最初の一手には干潮の「灯渡り」や満潮の「星海月」がおすすめ。勝った次の節は潮が変わるので、ほかの島の灯にも注目しましょう。</p>`)}
function card(id){
 let c=cards[id]
 return `<div class="card ${c.rarity} t${(id>>3)%2}">${art(id)}<em>${c.c}</em>${seal(c)}<strong>${c.name}</strong><small>${c.p?'使い　戦力 '+c.p:c.song?'歌　合唱可':'術　瞬間'}</small><div>${c.text}</div><span class="serial">${c.serial}</span></div>`
}
function begin(a,mix=null,chapter=-1){music.theme(mix?2:1,chapter);side=a;s=start(a,mix,mix?decks.load(mix[0]):null);if(chapter>=0)setupRoute(s,chapter);s.frames=[];logs=[];next()}
function next(){sel=sink=x=-1;last=null;if(s.level==null)s.level=s.mix?levelData.level:'normal';if(s.route)seaChange(s,chapters[s.route.k]);cpu=levelMove(s);draw();document.querySelector(".hand").classList.add("deal");music.play("deal")}
function choose(i){sel=sel===i?-1:i;if(sink===i)sink=-1;draw();if(s.duel)return;if(sel>=0)callCard(cards[s.players[0].hand[i]]);else music.play("cancel")}
function sub(i){sink=sink===i?-1:i;if(sel===i)sel=-1;draw();if(s.duel)return;music.play(sink>=0?"sink":"cancel")}
function target(i){if(!s.duel)music.play("target");x=x===i?-1:i;draw()}
function unit(l,a){
 let u=l.u[a],t=l.spell[a],c=cards[u?.id]
 return `<div class="unit ${a?'enemy':''}">${u?art(u.id):t!=null?art(t):'<span class="empty">◇</span>'}<div>${c?c.name+(u.f&&u.id!==2?' 疲労'+u.f:''):t!=null?'術':'空席'}<small>${t!=null?cards[t].name:c?.text||''}</small></div><b>${l.power[a]}</b></div>`
}
function act(m,a){let p=s.players[a];return m?cards[p.hand[m.i]].name+' → '+islands[m.x]+(m.sink>=0?'（'+cards[p.hand[m.sink]].name+'を沈めた）':cards[p.hand[m.i]].song?'（合唱）':''):'見送り'}
function result(l){return l.w<0?'同点 ・ 持ち越し':seatName(l.w)+' ＋'+l.light+'灯'}
function reveal(pass=false){
 if(last)return
 let m=pass?null:{i:sel,x,sink}
 if(s.duel)return sealPlan(m)
 completeRound(m)
}
function completeRound(m){
 const frame=takeFrame([m,cpu])
 const desc='第'+s.r+'節　'+frame.desc
 const played=[m,cpu].map((v,a)=>v&&({x:v.x,c:cards[s.players[a].hand[v.i]]}))
 last=resolve(s,[m,cpu])
 frame.score=s.players.map(p=>p.score);s.frames.push(frame)
 if(s.route)routeCount(s.route,last)
 logs.unshift(desc+'<br>'+last.map((l,i)=>islands[i]+' '+l.power.join(' 対 ')+'　'+result(l)).join('　｜　'))
 draw();resolveFX(played)
}
function finish(){
 let [p,q]=s.players,d=p.score-q.score
 if(s.route)return conclusion(d)
 pop(`<center><small>✦　終　章　✦</small><h2>${d>0?'勝利':d<0?'敗北':'引き分け'}　${p.score} 対 ${q.score}</h2><p>${!d?'暁門は閉じたまま。二つの歌だけが水面に残った。':s.mix?flags[(d>0?p:q).pair[0]]+'の旗が暁門に翻り、沈んだ街に再び朝が訪れた。':(d>0?p:q).team?'女王は灯の名を歌い、街の記憶を珊瑚に刻んだ。':'鐘が鳴り、街が浮かぶ。ミナの名前を呼ぶ懐かしい声がした。'}</p>${btn('全節のふり返り','study()')} ${btn('再戦' ,'dialog.close();begin(side,s.mix)','gold')} ${btn('陣営選択','dialog.close();home()')}</center>`)
 shown('finish')
}
function leave(){if(s.route)return pop('<h2>航路に戻りますか？</h2>この対戦は終了します。突破済みの章の記録は残ります。 '+btn('航路へ','returnMap('+s.route.k+')'));pop('<h2>対戦を終了しますか？</h2>進行中の対戦は失われます。 '+btn('終了する','dialog.close();home()'))}
function historyLog(){pop('<h2>航海記録</h2>戦力は'+seatName(0)+' 対 '+seatName(1)+(s.frames.length&&(!s.duel||s.done)?'　'+btn('全節のふり返り','study()'):'')+(logs.map(l=>'<p>'+l+'</p>').join('')||'<p>まだ決着した節はありません。</p>'))}
function draw(){
 const offset=document.querySelector('.hand')?.scrollLeft||0
 const a=s.seat||0
 let p=s.players[a],q=s.players[1-a],c=cards[p.hand[sel]],mana=sink<0?2:4,ok=c&&(mana>=c.c||canSing(s,a,c.id,x))&&x>=0,m=ok?{i:sel,x,sink}:null
 let b=last||board(s,a?[null,m]:[m,null])
 let hint=last?logs[0].split('<br>')[0]:!c?'手札を1枚選んでください。':mana<c.c&&c.song&&!ok?'味方使いの島で合唱（疲労＋2）か、別の札を沈めます。':mana<c.c&&!ok?'ほかの手札を1枚沈めて、潮力を増やしましょう。':x<0?'使う島を選んでください。':act(m,a)+(mana<c.c?'　合唱 ・ 疲労＋2':'　｜　相手の一手はまだ見えません。')
 main.innerHTML=`<section class="game"><header><b>潮葬の庭</b><nav>${btn('記録','historyLog()')+nav()+btn('戻る','leave()')}</nav></header>
 <div class="scores"><div>${seatName(a)} ・ ${s.mix?flags[p.pair[0]]:teams[p.team]} <b>${p.score}</b> 灯</div><center>第 ${s.r-(last&&!s.done?1:0)} 節 <small>${s.mix?13:7}灯で勝利</small></center><div><b>${q.score}</b> 灯　${s.mix?flags[q.pair[0]]:teams[q.team]} ・ ${seatName(1-a)}</div></div>
 
 ${s.mix?'<div class="capt"><span>'+vows[p.pair[0]]+' ＋1</span>'+btn('残り札','fleetInfo()')+'<span>'+vows[q.pair[0]]+' ＋1</span></div>':''}
 ${s.route?routeBar():s.daily?'<div class="forecast">日替わり航路　'+s.daily+'　／　'+bestText(s.daily)+'</div>':s.duel?'<div class="forecast">'+(last?'公開結果　下段は1P':seatName(a)+' の手札　／　自分の使いは下段')+'</div>':""}
 <div class="board">${b.map((l,i)=>btn(`<div class="place">${islands[i]} <span>✦ ${l.light}灯</span></div>${unit(l,1-a)}<div class="tide ${l.high?'blue':''}">${l.high?' ≋ 満潮 ':' ☼ 干潮 '}　${last?result(l):x===i?'選択中':'◇'}</div>${unit(l,a)}`,'target('+i+')','lane '+(x===i&&!last?'chosen':''),!!last)).join('')}</div>
 <div class="bar"><span>${hint}</span><div>${last?btn(s.done?'結果を見る':'次の節へ　〉',s.done?'showResult()':'nextRound()','gold'):btn('見送り','reveal(true)')+btn(s.duel?'札を伏せる':'一斉公開','reveal()','gold',!ok)}</div></div>
 ${last?'<center class="report"><h3>三島の決着　'+(s.duel&&!s.done?"":btn("別の一手","study()"))+'</h3>'+last.map((l,i)=>islands[i]+'　'+l.power.join(' 対 ')+'　'+result(l)).join('<br>')+'</center>':`<div class="meta">手札　${p.hand.length}<span class="swipe"> ↔</span>　／　山札　${p.deck.length}　　 潮力　${mana}　${sink>=0?'（＋2）':'・ 1枚沈めると＋2'}</div><div class="hand">${p.hand.map((id,i)=>'<div>'+btn(card(id),'choose('+i+')','pick '+(sel===i?'chosen':sink===i?'dim':''))+btn(sink===i?'沈めるのを取消':'沈める','sub('+i+')','sink')+'</div>').join('')}</div>`}
 </section>`
 if(!last)document.querySelector('.hand').scrollLeft=offset
 if(last&&s.done)showResult()
}
home()



