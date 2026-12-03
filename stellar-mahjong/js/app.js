(()=>{'use strict';
 const $=s=>document.querySelector(s),C=CHARACTERS,S=Stella,KEY='stellar-mahjong-v1';
 const defaults={music:true,volume:.4,fx:.55,tune:3,drama:2,speed:700,hints:true,nocall:false,waits:true};
 let saved={};try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&typeof d==='object'&&!Array.isArray(d))saved=d;}catch{}
 const cfg={...defaults};for(const k in defaults){const v=saved.settings?.[k];if(typeof v===typeof defaults[k])cfg[k]=v;}
 cfg.volume=Math.max(0,Math.min(1,cfg.volume));cfg.fx=Math.max(0,Math.min(1,cfg.fx));cfg.tune=Number.isInteger(cfg.tune)&&cfg.tune>=0&&cfg.tune<3+LIBRARY_TRACKS.length?cfg.tune:3;cfg.drama=[0,1,2].includes(cfg.drama)?cfg.drama:2;cfg.speed=[350,700,1100].includes(cfg.speed)?cfg.speed:700;
 const nn=k=>Number.isSafeInteger(saved[k])&&saved[k]>=0?saved[k]:0;
 const record={matches:Number.isFinite(saved.matches)&&saved.matches>=0?saved.matches:0,wins:Number.isFinite(saved.wins)&&saved.wins>=0?saved.wins:0,met:Array.isArray(saved.met)?saved.met.filter(id=>C.some(c=>c.id===id)):[],hule:nn('hule'),dealin:nn('dealin'),riichis:nn('riichis'),hands:nn('hands'),best:nn('best'),yakuman:nn('yakuman'),lastPlayed:typeof saved.lastPlayed==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(saved.lastPlayed)?saved.lastPlayed:'',ranks:Array.isArray(saved.ranks)&&saved.ranks.length===4&&saved.ranks.every(x=>Number.isSafeInteger(x)&&x>=0)?saved.ranks.slice():[0,0,0,0],byChar:Object.fromEntries(Object.entries(saved.byChar&&typeof saved.byChar==='object'&&!Array.isArray(saved.byChar)?saved.byChar:{}).filter(([k,v])=>C.some(c=>c.id===k)&&Array.isArray(v)&&v.length===2&&v.every(x=>Number.isSafeInteger(x)&&x>=0)&&v[1]<=v[0]))};
 let mstat={hule:0,dealin:0,riichi:0,calls:0,best:0,hands:0},handLog=[];
 let selected=0,opponents=[],filter='all',game=null,players=[],cast=[],pending=null,selectedTile=null,riichi=false,logs=[],active=false,ended=false,auto=false,session=0,latestDiscard=null,resultLog=null,matchOpts=null,personaOpen=false,fxTimer=0,fxQueue=[],fxBusy=false,fxUntil=0;
 const portrait=(i,cls='')=>`<div class="portrait ${cls}" data-actor="${i}" data-motion="${['breathe','bounce','float'][C[i].group]}" role="img" aria-label="${C[i].name}" style="background-position:${i%5*25}% ${Math.floor(i/5)*50}%;--actor-accent:${C[i].color};--idle-time:${4.4+i%5*.43}s;--idle-delay:${-i*.37}s"><span class="portrait-art"></span><span class="portrait-glint" aria-hidden="true"></span></div>`;
 function persist(){try{localStorage.setItem(KEY,JSON.stringify({...record,settings:cfg}));}catch{}}
 function applySound(){document.body.classList.toggle('motion-off',cfg.drama===0);document.body.classList.toggle('motion-soft',cfg.drama===1);Sound.set({enabled:cfg.music,volume:cfg.volume,fx:cfg.fx,choice:cfg.tune});$('#music-toggle').textContent='♫ 音楽 '+(cfg.music?'ON':'OFF');$('#music-toggle').setAttribute('aria-pressed',String(cfg.music));}
 function shuffled(){return C.map((_,i)=>i).filter(i=>i!==selected).sort(()=>Math.random()-.5).slice(0,3);}
 function roster(){
  $('#roster').innerHTML=C.map((c,i)=>({c,i})).filter(({c})=>filter==='all'||c.group===+filter).map(({c,i})=>`<button class="character ${i===selected?'selected':''}" data-char="${i}" aria-pressed="${i===selected}" aria-label="${c.name}：${c.title}">${portrait(i)}<span class="name">${c.name}</span><span class="title">${c.title}</span><span class="persona-tag">${c.personality.style}</span>${i===selected?'<span class="chosen">✓</span>':''}</button>`).join('');
  $('#selected-profile').innerHTML=`<div class="profile-top">${portrait(selected)}<div><small>${C[selected].title}</small><h2>${C[selected].name}</h2></div></div><p class="profile-bio">${C[selected].bio}</p><details class="fold" id="fold-persona" ${personaOpen?'open':''}><summary>性格と打ち筋 <small>${C[selected].personality.style}</small></summary>${Persona.bars(selected)}</details>`;$('#fold-persona').ontoggle=e=>{personaOpen=e.target.open;};
  $('#opponent-preview').innerHTML=opponents.map(i=>`<div>${portrait(i)}<small>${C[i].name}</small><small class="opponent-trait">${C[i].personality.style}</small></div>`).join('');$('#records').innerHTML=`対局 ${record.matches}回 ／ 1位 ${record.wins}回${record.matches?`（${Math.round(record.wins/record.matches*100)}%）`:''} ／ 出会った仲間 ${new Set(record.met).size}/15${record.hands?`<br><small class="rec-more">${record.hands}局で 和了 ${record.hule}回（${Math.round(record.hule/record.hands*100)}%）・放銃 ${record.dealin}回（${Math.round(record.dealin/record.hands*100)}%）・リーチ ${record.riichis}回（${Math.round(record.riichis/record.hands*100)}%）${record.best?`・最高 ${record.best.toLocaleString()}点`:''}${record.yakuman?`・役満 ${record.yakuman}回`:''}</small>`:''}${record.ranks.some(Boolean)?`<br><small class="rec-more">平均順位 ${(record.ranks.reduce((t,n,i)=>t+n*(i+1),0)/record.ranks.reduce((t,n)=>t+n,0)).toFixed(2)}位（1位 ${record.ranks[0]}・2位 ${record.ranks[1]}・3位 ${record.ranks[2]}・4位 ${record.ranks[3]}）</small>`:''}${record.lastPlayed?`<br><small class="rec-more">最後に遊んだ日 ${record.lastPlayed.replace(/-/g,'/')}</small>`:''}`;Astral.renderLobby();
 }
 function addLog(s){const m=game?.model,r=m&&m.shoupai?.length?`<b class="log-round">${['東','南','西','北'][m.zhuangfeng]}${m.jushu+1}</b>`:'';logs.unshift(r+s);logs=logs.slice(0,60);$('#log').innerHTML=logs.slice(0,12).map(t=>`<li>${t}</li>`).join('')+(logs.length>12?`<li class="log-more"><button type="button" id="log-all" class="text-button">全部見る（${logs.length}件）</button></li>`:'');const b=$('#log-all');if(b)b.onclick=()=>modal(`<h2>卓の記録</h2><ol class="c-loglist">${logs.map(t=>`<li>${t}</li>`).join('')}</ol>`);}
 function modal(html,locked=false){const m=$('#modal');if(m.open&&m.dataset.locked==='true')return false;$('#modal-content').innerHTML=html;m.dataset.locked=String(locked);$('#modal-close').hidden=locked;if(!m.open)m.showModal();return true;}
 function closeModal(){$('#modal').classList.remove('persona-dialog');$('#modal').close();$('#modal').dataset.locked='false';}
 $('#modal-close').onclick=closeModal;$('#modal').addEventListener('cancel',e=>{if($('#modal').dataset.locked==='true')e.preventDefault();});
 function fx(type,index,detail=''){
  Lounge.react(index,['zimo','rong'].includes(type)?'win':type==='lizhi'?'focus':'call',detail||C[index].call);if(!cfg.drama)return;fxQueue.push({type,index,detail});if(!fxBusy)nextFx();
 }
 function nextFx(){
  const data=fxQueue.shift();if(!data){fxBusy=false;delete document.body.dataset.cinematic;$('#cutin').hidden=true;Astral.render();return;}fxBusy=true;const{type,index,detail}=data,c=C[index],box=$('#cutin');
  const label={zimo:'ツモ',rong:'ロン',peng:'ポン',chi:'チー',gang:'カン',lizhi:'リーチ',pingju:'流局'}[type]||type;
  box.className='cutin fx-'+type+(cfg.drama===1?' soft':'');box.dataset.actor=String(index);box.querySelector('.cutin-portrait').dataset.reaction=['zimo','rong'].includes(type)?'win':type==='lizhi'?'focus':'call';box.style.setProperty('--fx-color',c.color);document.body.dataset.cinematic=type;box.querySelector('.cutin-portrait').style.backgroundPosition=`${index%5*25}% ${Math.floor(index/5)*50}%`;
  box.querySelector('small').textContent=c.name+' · '+c.title;box.querySelector('strong').textContent=label;box.querySelector('p').textContent=detail||c.call;placeCall(box,type,index);box.hidden=true;void box.offsetWidth;box.hidden=false;
  const duration=cfg.drama===1?650:['zimo','rong'].includes(type)?1550:type==='lizhi'?1350:950;fxUntil=Date.now()+duration;fxTimer=setTimeout(()=>{box.hidden=true;fxTimer=setTimeout(nextFx,70);},duration);
 }
 // v0.8：鳴き・リーチ・和了の宣言は卓の中に出す。鳴いた人の席の近くに、種類ごとの形（ポン=丸、チー=ふんわり、カン=ひし形、リーチ=星、ツモ・ロン=中央の大きな星）。
 // 対局中でない時（演出のおためし）は画面の中央に同じ形で出す。表示時間と入力の止め方は今までどおり。
 function placeCall(box,type,index){
  const table=$('#table'),inMatch=active&&table&&!$('#play').hidden;
  box.classList.add('cute');box.classList.toggle('in-table',!!inMatch);
  if(inMatch){
   if(box.parentElement!==table)table.append(box);
   let x=50,y=50;
   if(!['zimo','rong','pingju'].includes(type)){const seat=table.querySelector(`.seat [data-actor="${index}"]`)?.closest('.seat');if(seat){const t=table.getBoundingClientRect(),r=seat.getBoundingClientRect();const cx=(r.left+r.width/2-t.left)/t.width*100,cy=(r.top+r.height/2-t.top)/t.height*100;x=cx+(50-cx)*.42;y=cy+(50-cy)*.42;}}
   box.style.setProperty('--cx',x+'%');box.style.setProperty('--cy',y+'%');
  }else if(box.parentElement!==document.body){document.body.append(box);box.style.removeProperty('--cx');box.style.removeProperty('--cy');}
 }
 function stopFx(){clearTimeout(fxTimer);fxQueue=[];fxBusy=false;fxUntil=0;delete document.body.dataset.cinematic;$('#cutin').hidden=true;}
 function idAt(l){return game?.model.player_id[l]??0;}
 function say(type,l){if(!active)return;const i=cast[idAt(l)];if(idAt(l)===0){if(type==='lizhi')mstat.riichi++;else if(['peng','chi','gang'].includes(type))mstat.calls++;}Sound.sfx(type);fx(type,i);addLog(`${C[i].name}：${{zimo:'ツモ',rong:'ロン',peng:'ポン',chi:'チー',gang:'カン',lizhi:'リーチ'}[type]||type}`);$('#partner-card p').textContent=C[i].call;}
 function doraHTML(a){return(a||[]).map(p=>S.tile(p)).join('');}
 function render(){
  if(!game||!active)return;const m=game.model;if(!m.shan||!m.shoupai.length)return;
  const mine=m.player_id.indexOf(0),names=['東','南','西','北'],round=names[m.zhuangfeng]+(m.jushu+1)+'局';document.title=round+' — 星結び麻雀';$('#match-title').textContent=round;$('#round-note').textContent=`${Astral.mode==='battle'?'星術バトル':'クラシック'} · ${['一局戦','東風戦','東南戦'][matchOpts?.length??+($('#match-mode')?.value||0)]||''} · ${m.changbang}本場 · 供託 ${m.lizhibang}本 · ${mstat.hands+1}局目${cfg.nocall?' · 鳴き確認なし':''}`;
  for(let rel=0;rel<4;rel++){
   const l=(mine+rel)%4,id=idAt(l),c=C[cast[id]],hand=m.shoupai[l],seat=$('#seat-'+rel);seat.className=`seat seat-${rel}${m.lunban===l?' turn':''}${hand.lizhi?' riichi':''}${seat.classList.contains('speaking')?' speaking':''}`;seat.style.setProperty('--seat-accent',c.color);
   if(seat.dataset.actor!==String(cast[id])){seat.dataset.actor=String(cast[id]);seat.innerHTML=portrait(cast[id])+'<div class="seat-info"></div>';}seat.querySelector('.seat-info').innerHTML=`<small>${names[l]} ${hand.lizhi?'リーチ':''}</small><strong>${c.name}${id===0?'（あなた）':''}</strong><span class="score">${m.defen[id].toLocaleString()}</span>${rel&&m.defen[id]!==m.defen[0]?`<small class="diff ${m.defen[id]>m.defen[0]?'up':'down'}" title="あなたとの点差">${m.defen[id]>m.defen[0]?'+':''}${(m.defen[id]-m.defen[0]).toLocaleString()}</small>`:''}${m.player_id.indexOf(id)===0?'<small class="dealer" title="親">親</small>':''}<small class="rank-now r${1+[0,1,2,3].filter(j=>m.defen[j]>m.defen[id]).length}" title="いまの順位">${1+[0,1,2,3].filter(j=>m.defen[j]>m.defen[id]).length}位</small>`;seat.classList.toggle('in-riichi',!!hand.lizhi);
   const disc=m.he[l]._pai;seat.querySelector('.seat-info').insertAdjacentHTML('beforeend',`<small class="river-n" title="捨て牌の枚数">捨て${disc.length}</small>`);$('#river-'+rel).innerHTML=disc.map((p,i)=>S.tile(p,`${p.includes('*')?'riichi-tile ':''}${/[+=-]$/.test(p)?'called ':''}${latestDiscard?.l===l&&i===disc.length-1?'last-tile':''}`).replace('<span class="tile',`<span data-p="${norm5(p.slice(0,2))}" class="tile`)).join('');
   $('#melds-'+rel).innerHTML=hand._fulou.map(S.meldHTML).join('');
   if(rel){const n=S.handTiles(hand).length;$('#backs-'+rel).innerHTML=Array.from({length:n},()=>S.tile('_')).join('');}
  }
  $('#center').innerHTML=`<strong>${round}</strong><div class="wall-bar ${m.shan.paishu<=10?'low':''}" aria-hidden="true"><i style="width:${Math.min(100,m.shan.paishu/70*100)}%"></i></div><div class="remaining ${m.shan.paishu<=10?'low':''}">残り ${m.shan.paishu}枚${m.shan.paishu<=10&&m.shan.paishu>0?' ・まもなく流局':''}</div><div class="counts">${m.changbang}本場 ／ ${m.lizhibang}供託</div><div class="compass" aria-label="いまの手番">${[0,1,2,3].map(l=>`<span class="${m.lunban===l?'on':''}">${names[l]}</span>`).join('')}</div><div class="dora-label">ドラ表示牌</div><div class="dora">${doraHTML(m.shan.baopai)}</div>${(()=>{const ds=doraSet(),n=S.handTiles(m.shoupai[mine]).filter(p=>ds.has(norm5(p.slice(0,2)))||p[1]==='0').length;return n?`<div class="my-dora">手牌のドラ ${n}枚</div>`:'';})()}`;
  renderWaits();renderHand();Astral.render();Lounge.thinking(m.lunban>=0?cast[idAt(m.lunban)]:undefined);document.body.classList.toggle('reach-table',m.shoupai.some(s=>s.lizhi));Sound.set({reach:m.shoupai.some(s=>s.lizhi)});
 }
 const NEXT={m:'123456789',p:'123456789',s:'123456789',z:'1234567'};
 function doraSet(){const m=game?.model,out=new Set();for(const ind of m?.shan?.baopai||[]){const t=ind[0],n=ind[1]==='0'?'5':ind[1];let k;if(t==='z')k=+n<=4?(+n%4)+1:((+n-5+1)%3)+5;else k=(+n%9)+1;out.add(t+k);}return out;}
 const norm5=p=>p[0]+(p[1]==='0'?'5':p[1]);
 function renderWaits(){
  let box=$('#wait-badge');if(!box){box=document.createElement('div');box.id='wait-badge';box.className='wait-badge';box.hidden=true;$('#table').append(box);}
  const m=game?.model;if(!cfg.waits||!m||!active||pending?.d.type==='discard'){box.hidden=true;return;}
  const mine=m.player_id.indexOf(0),hand=m.shoupai[mine];if(!hand){box.hidden=true;return;}
  const xt=Majiang.Util.xiangting(hand);if(xt>0&&xt<=3){box.innerHTML=`<small>テンパイまで あと${xt}枚</small>`;box.classList.remove('furiten');box.classList.add('shanten');box.hidden=false;return;}box.classList.remove('shanten');if(xt!==0){box.hidden=true;return;}
  let waits=[];try{waits=Majiang.Util.tingpai(hand)||[];}catch{waits=[];}if(!waits.length){box.hidden=true;return;}
  const river=new Set(m.he[mine]._pai.map(x=>norm5(x.slice(0,2)))),furiten=waits.some(w=>river.has(norm5(w)));
  const rest=waits.map(w=>Math.max(0,4-seenCount(norm5(w)))),sum=rest.reduce((a,b)=>a+b,0);
  box.innerHTML=`<small>${furiten?'フリテン（自分の捨て牌に待ちがあります）':'テンパイ・待ち'}</small><div>${waits.map((w,i)=>`<span class="wt ${rest[i]?'':'gone'}">${S.tile(w)}<i>残${rest[i]}</i></span>`).join('')}</div><small class="wt-sum ${sum?'':'zero'}">${sum?`見えていない待ち 計${sum}枚`:'待ちがすべて見えています（ツモ・ロンできません）'}</small>`;box.classList.toggle('furiten',furiten);box.hidden=false;
 }
 function legalFor(p){if(!pending||pending.d.type!=='discard')return null;const a=riichi?pending.d.riichi:pending.d.tiles;return a.find(k=>k===p)||a.find(k=>k.slice(0,2)===p.slice(0,2));}
 function renderHand(){
  if(!game?.model.shoupai.length)return;const mine=game.model.player_id.indexOf(0),hand=game.model.shoupai[mine];let best='';
  if(pending?.d.type==='discard'&&cfg.hints){const a=riichi?pending.d.riichi:pending.d.tiles;best=S.rankedDiscards(pending.d.player,a)[0]?.p;}
  const dora=doraSet();
  $('#hand').innerHTML=S.handTiles(hand).map((p,i)=>{const legal=legalFor(p),isDora=dora.has(norm5(p.slice(0,2)))||p[1]==='0';return S.tile(p,`${p.endsWith('_')?'drawn ':''}${selectedTile===i?'selected ':''}${legal===best?'recommended ':''}${!legal?'locked ':''}${isDora?'dora':''}`,`data-hand="${i}" data-key="${i<9?i+1:i===9?0:''}" ${!legal?'disabled':''}`);}).join('');
  if(pending?.d.type==='discard'){
   const xt=Majiang.Util.xiangting(hand);$('#hint-status').textContent=cfg.hints?(xt<=0?'テンパイ候補あり':xt+'向聴'):'ヒント OFF';
  }else $('#hint-status').textContent='';
 }
 function actionButton(text,fn,major=false){const b=document.createElement('button');b.textContent=text;b.className=major?'major':'';b.onclick=()=>{if(fxBusy)return;Sound.init();fn();};$('#actions').append(b);}
 function decide(d,reply){
  if(!active)return;pending={d,reply};selectedTile=null;riichi=false;render();$('#actions').innerHTML='';
  if(d.type==='discard'){
   $('#turn-status').textContent='あなたの番です';$('#tile-detail').textContent='手牌を選び、もう一度押すと打牌。左右キー＋Enterでも操作できます。';
   if(d.win)actionButton('ツモ！',()=>respond({hule:'-'}),true);
   if(d.riichi?.length)actionButton('リーチ',()=>{riichi=!riichi;selectedTile=null;$('#turn-status').textContent=riichi?'リーチする牌を選んでください':'あなたの番です';$('#tile-detail').textContent=riichi?'明るい牌から選んで確定。リーチボタンでもう一度取り消せます。':'手牌を選び、もう一度押すと打牌。';renderHand();},true);
   for(const m of d.gang)actionButton('カン '+S.tileName(m[0]+m[1]),()=>respond({gang:m}));
   if(d.abort)actionButton('九種九牌で流局',()=>respond({daopai:'-'}));
   {const tiles=S.handTiles(game.model.shoupai[game.model.player_id.indexOf(0)]),di=tiles.findIndex(t=>t.endsWith('_'));if(di>=0&&!d.riichi?.length)actionButton('ツモ切り',()=>{const lg=legalFor(tiles[di]);if(lg)respond({dapai:lg});});}
   actionButton('おすすめを見る',showHint);actionButton(C[cast[0]].name+'の助言',showPersonaHint);
  }else{
   const any=d.win||d.gang.length||d.pon.length||d.chi.length;
   if(!any||(cfg.nocall&&!d.win))return respond({});
   $('#turn-status').textContent=S.tileName(d.p)+' にどうしますか？';$('#tile-detail').textContent='鳴く形を選ぶか、見送って対局を続けます。';
   if(d.win)actionButton('ロン！',()=>respond({hule:'-'}),true);
   for(const m of d.gang)actionButton('カン',()=>respond({fulou:m}));
   for(const m of d.pon)actionButton('ポン '+meldLabel(m),()=>respond({fulou:m}));
   for(const m of d.chi)actionButton('チー '+meldLabel(m),()=>respond({fulou:m}));
   actionButton('見送る',()=>respond({}));
  }
 }
 function meldLabel(m){return m.slice(1).replace(/[+=-]/g,'').replace(/0/g,'赤5');}
 function respond(reply){if(!pending)return;const fn=pending.reply;pending=null;selectedTile=null;riichi=false;$('#actions').innerHTML='';$('#turn-status').textContent='仲間が考えています…';$('#tile-detail').textContent='';renderHand();Astral.render();fn(reply);}
 function chooseTile(index){
  if(fxBusy||!pending||pending.d.type!=='discard')return;const mine=game.model.player_id.indexOf(0),tiles=S.handTiles(game.model.shoupai[mine]),p=tiles[index],legal=legalFor(p);if(!legal)return;
  if(selectedTile===index){Sound.sfx('tile');respond({dapai:legal+(riichi?'*':'')});return;}
  selectedTile=index;Sound.sfx('select');renderHand();$('#tile-detail').textContent=S.tileName(p)+' を選択。もう一度押すと打牌します。'+(riichi?' リーチを宣言します。':'')+(doraSet().has(norm5(p.slice(0,2)))||p[1]==='0'?' ドラです。':'')+(/^z[567]/.test(p)?' 三元牌（3枚そろうと役）です。':'')+(()=>{const m=game.model,w=[];if(p[0]==='z'&&+p[1]===m.zhuangfeng+1)w.push('場風');if(p[0]==='z'&&+p[1]===m.player_id.indexOf(0)+1)w.push('自風');return w.length?` ${w.join('・')}の牌（3枚そろうと役）です。`:'';})()+afterDiscard(p)+safety(p);markSame(p);
 }
 $('#hand').addEventListener('click',e=>{const t=e.target.closest('[data-hand]');if(t)chooseTile(+t.dataset.hand);});
 // 選んだ牌について、見えている情報だけで分かること（見えている枚数、リーチした人の現物）
 // 選んだ牌を捨てた後の形（テンパイなら待ち、そうでなければあと何枚か）
 function afterDiscard(p){try{const m=game.model,h=m.shoupai[m.player_id.indexOf(0)].clone();h.dapai(p.slice(0,2));const x=Majiang.Util.xiangting(h);if(x===0){const w=(Majiang.Util.tingpai(h)||[]).map(t=>S.tileName(t));return w.length?` 捨てるとテンパイ（待ち：${w.join('・')}）。`:'';}return x>0&&x<=4?` 捨てるとテンパイまであと${x}枚。`:'';}catch{return'';}}
 function seenCount(k){const m=game.model;let seen=0;const add=x=>{if(norm5(x.slice(0,2))===k)seen++;};
   m.he.forEach(h=>h._pai.forEach(add));m.shoupai.forEach(sp=>sp._fulou.forEach(f=>{f.replace(/[+=\-]/g,'').slice(1).split('').forEach(d=>add(f[0]+d));}));(m.shan.baopai||[]).forEach(add);S.handTiles(m.shoupai[m.player_id.indexOf(0)]).forEach(add);return seen;}
 function safety(p){const m=game.model,k=norm5(p.slice(0,2)),seen=seenCount(k);
  const safe=[0,1,2,3].filter(l=>l!==m.player_id.indexOf(0)&&m.shoupai[l].lizhi&&m.he[l]._pai.some(x=>norm5(x.slice(0,2))===k)).map(l=>C[cast[idAt(l)]].name);
  const riichiers=[0,1,2,3].filter(l=>l!==m.player_id.indexOf(0)&&m.shoupai[l].lizhi).length;
  return `（見えている ${Math.min(4,seen)}/4枚${safe.length?`・${safe.join('・')}の現物`:riichiers?'・リーチ者の現物ではありません':''}）`;}
 function markSame(p){const k=p?norm5(p.slice(0,2)):'';document.querySelectorAll('.river .tile').forEach(t=>{const pt=t.dataset.p||'';t.classList.toggle('same',!!k&&pt===k);});}
 function showPersonaHint(){
  if(!pending||pending.d.type!=='discard')return;const c=C[cast[0]],rows=S.rankedDiscards(pending.d.player,riichi?pending.d.riichi:pending.d.tiles,true).slice(0,3);
  modal('<h2>'+c.name+'の助言</h2><p>'+c.personality.description+'</p><p>このキャラクターの性格パラメータで、見えている情報だけから比較しています。最終的な打牌はあなたが選べます。役や安全を保証するものではありません。</p>'+foldRows(rows.map((x,i)=>`<h3>候補${i+1}：${S.tileName(x.p)}を切る</h3><p>${x.xt===0?'テンパイ':x.xt+'向聴'}・有効牌は最大${x.count}枚</p><div class="wait-tiles">${x.effective.map(p=>S.tile(p)).join('')}</div>`)));
 }
 function foldRows(list){return (list[0]||'')+(list.length>1?`<details class="fold"><summary>ほかの候補（${list.length-1}件）</summary>${list.slice(1).join('')}</details>`:'');}
 function showHint(){
  if(!pending||pending.d.type!=='discard'){modal('<h2>手牌の見方</h2><p>同じ種類の牌３枚、または同じ数牌の連続３枚を４組と、同じ牌２枚の頭を１組そろえます。和了には役も必要です。</p><p>「向聴」はテンパイまでに必要な形の改善回数です。テンパイでも役がない・フリテンなどの条件ではロンできません。</p>');return;}
  const rows=S.rankedDiscards(pending.d.player,riichi?pending.d.riichi:pending.d.tiles).slice(0,3);
  modal('<h2>次の一手のヒント</h2><p>手牌と見えている牌だけから、形の進みやすさを比較しています。山や他家の手牌は見ていません。役の完成や安全を保証するものではありません。</p>'+foldRows(rows.map((x,i)=>`<h3>候補${i+1}：${S.tileName(x.p)}を切る</h3><p>${x.xt===0?'テンパイ':x.xt+'向聴'} ／ 形が進む牌は最大${x.count}枚</p><div class="wait-tiles">${x.effective.map(p=>S.tile(p)).join('')}</div>`)));
 }
 function showResult(type,h,done){
  if(!active)return;Astral.handResult(type,h);pending=null;Astral.render();$('#actions').innerHTML='';const token=session;
  mstat.hands++;if(type==='hule'){if(idAt(h.l)===0){mstat.hule++;mstat.best=Math.max(mstat.best,h.defen||0);if(h.damanguan)record.yakuman++;}else if(h.baojia!=null&&idAt(h.baojia)===0)mstat.dealin++;}
  const open=()=>{if(!active||token!==session)return;if($('#modal').open&&$('#modal').dataset.locked==='true'){setTimeout(open,100);return;}const m=game.model,win=type==='hule',winner=win?C[cast[idAt(h.l)]]:null;
   const title=win?winner.name+'の和了':(h.name||'流局');addLog(title);handLog.push(`${['東','南','西','北'][m.zhuangfeng]}${m.jushu+1}局 ${m.changbang}本場：${win?`${winner.name} ${(h.defen||0).toLocaleString()}点${h.baojia!=null?`（${C[cast[idAt(h.baojia)]].name}から）`:'（ツモ）'}`:title}`);
   const scores=(h.fenpei||[]).map((v,l)=>`<li class="${idAt(l)===0?'is-me':''} ${v>0?'plus':v<0?'minus':''}">${portrait(cast[idAt(l)])}<span>${C[cast[idAt(l)]].name}${idAt(l)===0?'（あなた）':''}</span><strong>${v>=0?'+':''}${v.toLocaleString()}</strong></li>`).join('');
   let html=`<h2>${title}</h2>`;
   if(win){const hs=Majiang.Shoupai.fromString(h.shoupai);html+=`<div class="result-hand">${S.handTiles(hs).map(p=>S.tile(p)).join('')}${hs._fulou.map(S.meldHTML).join('')}</div><ul class="yaku-chips">${(h.hupai||[]).map(y=>`<li>${y.name}<b>${typeof y.fanshu==='string'?'役満':y.fanshu+'翻'}</b></li>`).join('')}</ul><p class="result-who">${h.baojia!=null?`${C[cast[idAt(h.baojia)]].name}からロン`:'ツモ和了'}${idAt(h.l)===0?'・あなたの和了！':''}</p><div class="result-dora"><span>ドラ表示牌</span>${doraHTML(m.shan.baopai)}${(h.fubaopai||[]).length?`<span>裏ドラ表示牌</span>${doraHTML(h.fubaopai)}`:''}</div><div class="result-points">${h.defen.toLocaleString()} 点</div><p>${h.damanguan?'役満':(h.fu||0)+'符 '+(h.fanshu||0)+'翻'}</p>`;}
   else html+='<p>和了はありませんでした。テンパイ状況とルールに応じた点数を精算します。</p>';
   html+=`<ul class="score-list">${scores}</ul><div class="buttons"><button id="result-next" class="primary">対局を続ける</button></div>`;
   modal(html,true);$('#result-next').onclick=()=>{closeModal();done();};
  };setTimeout(open,Math.max(80,fxUntil-Date.now()+100));
 }
 function summary(paipu){
  if(ended||!active)return;ended=true;pending=null;resultLog=paipu;record.matches++;if(paipu.rank[0]===1)record.wins++;const prevBest=record.best;if([1,2,3,4].includes(paipu.rank[0]))record.ranks[paipu.rank[0]-1]++;{const k=C[cast[0]].id,v=record.byChar[k]||[0,0];record.byChar[k]=[v[0]+1,v[1]+(paipu.rank[0]===1?1:0)];}record.hule+=mstat.hule;record.dealin+=mstat.dealin;record.riichis+=mstat.riichi;record.hands+=mstat.hands;record.best=Math.max(record.best,mstat.best);const dt=new Date();record.lastPlayed=`${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;for(const i of cast)record.met.push(C[i].id);record.met=[...new Set(record.met)];persist();Sound.set({reach:false});
  const reward=Astral.matchResult(paipu);const order=[0,1,2,3].sort((a,b)=>paipu.rank[a]-paipu.rank[b]);const o=matchOpts,special=!!o?.onComplete;
  const html=`<h2>星夜の対局、おつかれさま。</h2>${special&&o.context.label?`<p class="campaign-result-label">${o.context.label}</p>`:''}<div class="reward-banner">✦ +${reward} pt <small>${Astral.mode==='battle'?'星術バトル':'クラシック'}の対局報酬</small></div><p>${C[cast[order[0]]].win}</p><p class="match-stats">この対局のあなた：${mstat.hands}局・和了 ${mstat.hule}回${mstat.hands?`（${Math.round(mstat.hule/mstat.hands*100)}%）`:''}・放銃 ${mstat.dealin}回・リーチ ${mstat.riichi}回・鳴き ${mstat.calls}回${mstat.best?`・最高 ${mstat.best.toLocaleString()}点`:''}${mstat.best>prevBest?'<b class="best-up">自己ベスト更新！</b>':''}<br><small>通算 ${record.matches}対局・平均順位 ${(record.ranks.reduce((t,n,i)=>t+n*(i+1),0)/Math.max(1,record.ranks.reduce((t,n)=>t+n,0))).toFixed(2)}位</small></p><ul class="score-list">${order.map(id=>`<li>${portrait(cast[id])}<span>${paipu.rank[id]}位 · ${C[cast[id]].name}${id===0?'（あなた）':''}</span><i class="score-bar" style="--w:${Math.max(2,Math.min(100,paipu.defen[id]/Math.max(...paipu.defen)*100))}%"></i><strong>${paipu.defen[id].toLocaleString()}点</strong></li>`).join('')}</ul>${handLog.length?`<details class="fold hand-log"><summary>局の流れ（${handLog.length}局）</summary><ol>${handLog.map(t=>`<li>${t}</li>`).join('')}</ol></details>`:''}<div class="buttons">${special?'<button id="campaign-next" class="primary">次の場面へ</button><button id="save-log">牌譜を保存</button>':'<button id="again" class="primary">同じ仲間ともう一度</button><button id="save-log">牌譜を保存</button><button id="back-lobby">ロビーへ</button>'}</div>`;
  modal(html,true);$('#save-log').onclick=downloadLog;
  {const bx=$('#modal-content .buttons');if(bx&&navigator.clipboard){const cp=document.createElement('button');cp.type='button';cp.id='copy-result';cp.textContent='結果をコピー';bx.append(cp);cp.onclick=()=>{const t=`星結び麻雀 ${['一局戦','東風戦','東南戦'][o?.length]||''}：${order.map(id=>`${paipu.rank[id]}位 ${C[cast[id]].name}${id===0?'（あなた）':''} ${paipu.defen[id].toLocaleString()}点`).join(' / ')}`;navigator.clipboard.writeText(t).then(()=>{cp.textContent='コピーしました';},()=>{cp.textContent='コピーできませんでした';});};}}
  if(special){let fired=false;$('#campaign-next').onclick=()=>{if(fired)return;fired=true;closeModal();goLobby(false);o.onComplete(paipu,o.context);};return;}
  $('#again').onclick=()=>{closeModal();startMatch({...o});};$('#back-lobby').onclick=()=>{closeModal();goLobby();};
 }
 function downloadLog(){if(!resultLog)return;const blob=new Blob([JSON.stringify(resultLog,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='星結び麻雀_牌譜.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
 // Free play is one caller of the shared match entry; tournaments and the story use the same path.
 function start(){startMatch({cast:[selected,...opponents],playStyle:$('#play-style').value,length:+$('#match-mode').value,cpuLevel:$('#cpu-level').value,context:{kind:'free'}});}
 function startMatch(o={}){
  const list=Array.isArray(o.cast)?o.cast.map(Number):[];
  if(list.length!==4||new Set(list).size!==4||list.some(i=>!Number.isInteger(i)||!C[i]))throw new Error('startMatch: cast must be 4 unique character indexes');
  const length=[0,1,2].includes(+o.length)?+o.length:0,style=o.playStyle==='battle'?'battle':'classic',level=o.cpuLevel==='easy'?'easy':'normal';
  matchOpts={cast:list,playStyle:style,length,cpuLevel:level,context:o.context&&typeof o.context==='object'?o.context:{kind:'free'},onComplete:typeof o.onComplete==='function'?o.onComplete:null,onLeave:typeof o.onLeave==='function'?o.onLeave:null};
  const me=list[0];document.body.dataset.matchKind=matchOpts.context.kind||'free';
  game?.dispose();stopFx();Lounge.clear();session++;active=true;ended=false;mstat={hule:0,dealin:0,riichi:0,calls:0,best:0,hands:0};handLog=[];pending=null;resultLog=null;latestDiscard=null;logs=[];cast=list;auto=false;Astral.begin(style);
  Sound.init();applySound();Sound.set({reach:false});document.body.classList.add('playing');$('#lobby').hidden=true;$('#play').hidden=false;$('#log').innerHTML='';$('#actions').innerHTML='';$('#turn-status').textContent='配牌しています…';window.scrollTo(0,0);
  $('#partner-card').innerHTML=portrait(me)+`<h2>${C[me].name}</h2><span class="pill">${C[me].title}</span><p>${C[me].hello}</p>`;
  const token=session,controls={active:()=>active&&token===session,autoplay:()=>auto,level:()=>level,persona:id=>C[cast[id]].personality,decision:decide,result:showResult};
  players=[0,1,2,3].map(i=>new S.Player(i,controls));const mode=length;
  const rule=Majiang.rule({'場数':mode,'延長戦方式':0,'連荘方式':mode===0?0:2,'オーラス止めあり':true});
  game=new S.Game(players,()=>{},rule,'星結び麻雀');game.model.player=cast.map(i=>C[i].name);game.dwell=cfg.speed;
  game.view={kaiju:()=>{},redraw:()=>{latestDiscard=null;Astral.newHand();render();addLog('新しい局が始まりました。');},update:event=>{if(event?.dapai){latestDiscard=event.dapai;Sound.sfx('tile');}if(event?.zimo||event?.gangzimo)latestDiscard=null;render();},say,summary};
  game.kaiju(0);
 }
 function goLobby(showLobby=true){document.title='星結び麻雀 — 十五人と、星の卓へ。';$('#wait-badge')?.setAttribute('hidden','');session++;active=false;pending=null;game?.dispose();game=null;stopFx();Lounge.clear();document.body.classList.remove('reach-table');Astral.finish();document.body.classList.remove('playing');delete document.body.dataset.matchKind;$('#play').hidden=true;$('#lobby').hidden=!showLobby;Sound.set({reach:false});roster();window.scrollTo(0,0);}
 function leave(){if(!active){window.scrollTo(0,0);return;}const o=matchOpts,special=!!o?.onLeave;if(ended){if(special)return;closeModal();goLobby();return;}if(!modal(`<h2>対局を終了しますか？</h2><p>${special?'この対局は保存されません。次に再開すると、この対局の開始前からやり直しになります。大会・物語のそれまでの進行は残ります。':'この対局の途中経過は保存されません。設定と、終了した対局の記録は残ります。'}</p><div class="buttons"><button id="leave-yes">${special?'終了して戻る':'終了してロビーへ'}</button><button id="leave-no" class="primary">対局に戻る</button></div>`,true))return;game.stop();$('#leave-yes').onclick=()=>{closeModal();goLobby(!special);if(special)o.onLeave(o.context);};$('#leave-no').onclick=()=>{closeModal();game.start();};}
 $('#leave').onclick=leave;$('#brand').onclick=e=>{e.preventDefault();leave();};
 $('#roster').onclick=e=>{const b=e.target.closest('[data-char]');if(!b)return;selected=+b.dataset.char;if(opponents.includes(selected))opponents=shuffled();roster();Sound.sfx('select');};
 document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(t=>t.classList.toggle('active',t===b));roster();});
 $('#shuffle-opponents').onclick=()=>{opponents=shuffled();roster();Sound.sfx('select');};$('#start').onclick=start;$('#help-hand').onclick=showHint;
 $('#view-personas').onclick=()=>{if(!active)return;const html='<h2>この卓の性格と性能</h2><p>パラメータはCPUの打ち方に反映されます。自分の手動操作とクラシックの配牌・点数には補正を掛けません。</p><div class="persona-list">'+cast.map((i,id)=>'<section><div class="mini-heading">'+portrait(i)+'<h3>'+C[i].name+(id===0?'（あなた）':'')+'</h3></div>'+Persona.bars(i,true)+Persona.skill(i)+'</section>').join('')+'</div>';if(modal(html))$('#modal').classList.add('persona-dialog');};
 function rules(){modal(`<h2>星の卓へ、ようこそ。</h2><details class="fold rule-fold" open><summary>まずは一局戦がおすすめ</summary><p>あなた１人とCPU３人で打つ四人打ちリーチ麻雀です。まず同じ牌３枚か連続する数牌３枚を４組、同じ牌２枚を１組にします。七対子・国士無双の形もあります。</p><div class="tutorial-tiles">${['m2','m3','m4','z7','z7','z7','p5','p5'].map(p=>S.tile(p)).join('')}</div></details><details class="fold rule-fold"><summary>操作</summary><p>手牌を１回押して選択し、もう一度押して打牌します。左右キーで選び、Enterで確定できます。鳴き・リーチ・和了は、できる場面でボタンが現れます。鳴きを見送るときは「見送る」かEscape。</p></details><details class="fold rule-fold"><summary>役とフリテン</summary><p>役がないと和了できません。門前でテンパイすればリーチできます（1000点が必要）。自分の捨て牌に待ちがある・和了を見送ったなどの場合、フリテンでロンできないことがあります。ツモは別に判定します。</p></details><details class="fold rule-fold"><summary>この卓のルール</summary><p>25000点持ち、赤各１枚、喰いタンあり、喰い替えなし、ダブロンあり。東風・東南戦はテンパイ連荘、延長戦なし。一局戦は連荘なしで１局終了。クラシックでは能力を使わず、通常の牌と配牌で遊びます。星術バトルでは固有スキルと道具を使えます。引き直しはリーチ前・通常ツモ直後だけで、役や点数は通常の判定です。</p></details><details class="fold rule-fold"><summary>ドラ表示牌</summary><p>中央にあるのはドラそのものではなく表示牌です。数牌は次の数（９の次は１）、風牌は東→南→西→北→東、三元牌は白→發→中→白がドラになります。</p><p>※「おすすめ」は形の進みやすさの補助です。役や安全を保証しません。途中保存はなく、完了した対局の回数と設定だけを端末に記録します。</p></details><details class="fold rule-fold"><summary>よく出る役の早見表</summary><ul class="yaku-quick"><li><b>1翻</b>リーチ／門前ツモ／タンヤオ（2〜8だけ）／ピンフ／役牌（三元牌・場風・自風の3枚）／一盃口</li><li><b>2翻</b>七対子／トイトイ／三色同順／一気通貫（鳴くと1翻）／チャンタ（鳴くと1翻）／三暗刻</li><li><b>3翻</b>ホンイツ（鳴くと2翻）／ジュンチャン（鳴くと2翻）／二盃口</li><li><b>6翻</b>チンイツ（鳴くと5翻）</li><li><b>役満</b>国士無双／四暗刻／大三元 など</li></ul><p class="fine">役が1つもないと和了できません。鳴くとリーチ・ピンフ・門前ツモ・一盃口はつきません。</p></details><details class="fold rule-fold"><summary>点数のめやす（子・ロン）</summary><ul class="yaku-quick"><li><b>1翻</b>1000点前後</li><li><b>2翻</b>2000点前後</li><li><b>3翻</b>3900点前後</li><li><b>4翻</b>7700〜8000点（満貫に近い）</li><li><b>満貫</b>8000点（親は12000点）</li><li><b>跳満</b>12000点</li><li><b>倍満</b>16000点</li><li><b>役満</b>32000点（親は48000点）</li></ul><p class="fine">符によって少し変わります。結果の画面に、正確な符・翻・点数が出ます。</p></details><details class="fold rule-fold"><summary>ことばの意味</summary><ul class="yaku-quick"><li><b>テンパイ</b>あと1枚で和了できる形</li><li><b>向聴（シャンテン）</b>テンパイまであと何枚か</li><li><b>フリテン</b>自分の捨て牌に待ちがあり、ロンできない状態（ツモは可）</li><li><b>現物</b>リーチした人がすでに捨てた牌。その人には当たりません</li><li><b>ツモ切り</b>引いた牌をそのまま捨てること</li><li><b>ドラ</b>持っているだけで1翻増える牌。表示牌の次の牌</li></ul></details><p class="fine">キー操作は <kbd>?</kbd> キーかフッターの「キー操作」で一覧できます。</p>`);}
 $('#rules-open').onclick=rules;
 document.addEventListener('keydown',e=>{if(e.key.toLowerCase()!=='l'||e.ctrlKey||e.metaKey||e.altKey||e.repeat||!active||$('#modal').open||document.body.classList.contains('campaign-open'))return;const t=(e.target.tagName||'').toLowerCase();if(['input','select','textarea'].includes(t))return;e.preventDefault();modal(`<h2>卓の記録</h2>${logs.length?`<ol class="c-loglist">${logs.map(x=>`<li>${x}</li>`).join('')}</ol>`:'<p>まだ記録はありません。</p>'}`);});
 function settings(){if(!modal(`<h2>ラウンジの設定</h2><details class="fold settings-fold" open><summary>サウンド</summary><label class="setting-row">音楽<input id="set-music" type="checkbox" ${cfg.music?'checked':''}></label><label class="setting-row">BGM音量<input id="set-volume" type="range" min="0" max="1" step=".05" value="${cfg.volume}"></label><label class="setting-row">効果音音量<input id="set-fx" type="range" min="0" max="1" step=".05" value="${cfg.fx}"></label><label class="setting-row">対局曲<select id="set-tune"><option value="0">星降るラウンジ（インスト）</option><option value="1">月うさぎの散歩（インスト）</option><option value="2">異世界のお茶会（インスト）</option>${LIBRARY_TRACKS.map((t,i)=>`<option value="${i+3}">${t.title}（歌入り）</option>`).join('')}</select></label><p class="fine">誰かがリーチすると、専用曲「星の一閃」に切り替わります。</p></details><details class="fold settings-fold" open><summary>演出と操作</summary><label class="setting-row">演出<select id="set-drama"><option value="2">大げさに！</option><option value="1">ひかえめ</option><option value="0">なし</option></select></label><label class="setting-row">対局のテンポ<select id="set-speed"><option value="350">はやい</option><option value="700">ふつう</option><option value="1100">ゆっくり</option></select></label><label class="setting-row">手牌ヒント<input id="set-hints" type="checkbox" ${cfg.hints?'checked':''}></label><label class="setting-row">テンパイの待ちを卓に出す<input id="set-waits" type="checkbox" ${cfg.waits?'checked':''}></label><label class="setting-row">チー・ポンの確認を省く（ロンは聞きます）<input id="set-nocall" type="checkbox" ${cfg.nocall?'checked':''}></label></details>`))return;
  for(const k of ['tune','drama','speed'])$('#set-'+k).value=cfg[k];
  for(const k of Object.keys(cfg)){const b=$('#set-'+k);if(b)b.oninput=()=>{cfg[k]=b.type==='checkbox'?b.checked:+b.value;persist();applySound();if(game)game.dwell=cfg.speed;if(k==='drama'&&!cfg.drama)stopFx();renderHand();renderWaits();};}
 }
 $('#settings-open').onclick=settings;$('#music-toggle').onclick=()=>{Sound.init();cfg.music=!cfg.music;persist();applySound();};document.addEventListener('audio-blocked',()=>{$('#music-toggle').textContent='♫ 押して音楽を再生';});
 function demo(){if(!modal('<h2>演出のおためし</h2><p>選んだキャラクターで、カットインと効果音を確認できます。実際の対局や点数には影響しません。</p><div class="demo-buttons">'+[['zimo','ツモ'],['rong','ロン'],['peng','ポン'],['chi','チー'],['gang','カン'],['lizhi','リーチ']].map(([k,v])=>`<button data-fx="${k}">${v}</button>`).join('')+'</div>'))return;document.querySelectorAll('[data-fx]').forEach(b=>b.onclick=()=>{closeModal();Sound.sfx(b.dataset.fx);fx(b.dataset.fx,selected);});}
 $('#practice').onclick=demo;
 $('#credits').onclick=()=>modal('<h2>制作とライセンス</h2><p>星結び麻雀 / v0.9.1<br>キャラクター15人とUIコンセプト：本作向けの生成画像。音楽４曲・効果音・牌の描画：本作のオリジナル制作。音楽フォルダのGemini制作曲４曲も採用（小さなカフェのワルツ／午前二時のカフェテラス／異世界の片隅で／満月ワルツと機械仕掛けの猫）。</p><p>麻雀エンジン：<a href="https://github.com/kobalab/majiang-core" target="_blank" rel="noopener">@kobalab/majiang-core 1.4.1</a> / Copyright 2021 Satoshi Kobayashi / MIT License。CPUと画面は本作用に制作。</p><p><a href="vendor/majiang-core.LICENSE.txt" target="_blank">ライセンス全文</a></p>');
 document.addEventListener('keydown',e=>{if(document.body.classList.contains('campaign-open')||$('#modal').open||fxBusy||!active||!pending||e.repeat)return;if(e.key==='Escape'){if(pending.d.type==='call')respond({});else{selectedTile=null;riichi=false;renderHand();}return;}const k=e.key.toLowerCase(),act=re=>{const b=[...$('#actions').querySelectorAll('button')].find(x=>re.test(x.textContent));if(b){e.preventDefault();b.click();return true;}return false;};
  if(k==='t'&&act(/^(ツモ|ロン)/))return;if(k==='k'&&act(/^カン/))return;if(k==='h'&&pending.d.type==='discard'&&act(/^おすすめ/))return;
  if(pending.d.type==='call'){if(k==='n'&&act(/^ポン/))return;if(k==='c'&&act(/^チー/))return;if((k==='p'||k===' ')&&act(/^見送る/))return;return;}
  if(k==='r'&&act(/^リーチ/))return;if(k==='z'&&act(/^ツモ切り/))return;
  if(/^[0-9]$/.test(k)){const b=$(`#hand [data-key="${k}"]`);if(b&&!b.disabled){e.preventDefault();chooseTile(+b.dataset.hand);}return;}
  if(pending.d.type!=='discard')return;const buttons=[...$('#hand').querySelectorAll('button:not(:disabled)')];if(!buttons.length)return;let i=buttons.findIndex(b=>+b.dataset.hand===selectedTile);if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();i=i<0?0:(i+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;selectedTile=+buttons[i].dataset.hand;renderHand();}else if(e.key==='Enter'&&selectedTile!==null){e.preventDefault();chooseTile(selectedTile);}});
 Astral.connect({state:()=>({game,pending,selected:active&&cast.length?cast[0]:selected,cast,active,ended,fxBusy,cfg}),modal,closeModal,fx,recompute:()=>{const pl=players[0];if(pending?.d.type==='discard'){pending=null;pl.action_zimo({l:pl._menfeng},false);}render();}});
 $('#star-shop').onclick=()=>Astral.shop();$('#play-style').onchange=()=>Astral.renderLobby();
 opponents=shuffled();roster();applySound();
 // Narrow bridge for js/campaigns.js (tournament and story).
 window.StellaMatch={startMatch,portrait,modal,closeModal,goLobby,get active(){return active;},get ended(){return ended;},get selected(){return selected;},get cfg(){return cfg;}};
 // Isolated QA entry: not used by the normal game UI.
 if(new URLSearchParams(location.search).has('test'))window.__stella={get game(){return game;},get pending(){return pending;},get cast(){return cast;},get players(){return players;},get cfg(){return cfg;},get record(){return record;},get matchOpts(){return matchOpts;},start,startMatch,goLobby,respond,chooseTile,fx,stopFx,render,settings,get fxBusy(){return fxBusy;},setAuto(v){auto=v;if(v&&pending)respond(pending.d.player.auto(pending.d));},setSpeed(v){if(game)game.dwell=v;},get active(){return active;}};
})();
