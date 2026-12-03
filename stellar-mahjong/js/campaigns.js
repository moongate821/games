/* 大会（８人・準決勝２卓→決勝）と物語（全５章）。対局は app.js の startMatch だけを通す。
   保存キー stellar-mahjong-campaigns-v1。区切り（章の開始・会話の場面・対局終了・準決勝終了）だけを保存し、局の途中は保存しない。 */
window.Campaigns=(()=>{'use strict';
 const KEY='stellar-mahjong-campaigns-v1',VERSION=2,D=window.CAMPAIGN_DATA,C=CHARACTERS,STYLES=['classic','battle'];
 const $=s=>document.querySelector(s),M=()=>window.StellaMatch;
 const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const idx=id=>C.findIndex(c=>c.id===id),T=D.tournament;
 // 物語はメイン（ルナ固定・全５章）と、15人それぞれが主人公の個別ストーリー（各５章）。章IDは全体で一意。
 const STORIES=D.stories,STORY_IDS=STORIES.map(s=>s.id),storyById=id=>STORIES.find(s=>s.id===id);
 const styleName=s=>s==='battle'?'星術バトル':'クラシック',lengthName=n=>['一局戦','東風戦','東南戦'][n]||'一局戦';
 const bgUrl=id=>D.backgrounds[id]||D.backgrounds['bg.lounge.night'];
 const isChar=i=>Number.isInteger(i)&&i>=0&&i<C.length;
 const uniqueChars=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(isChar)&&new Set(a).size===n;
 const isStr=(s,max=160)=>typeof s==='string'&&s.length>0&&s.length<=max;

 /* ---------- 保存 ---------- */
 let repairNote='';
 function blankStory(){return{cleared:[],current:null,ending:false};}
 function blank(){return{version:VERSION,stories:{classic:{},battle:{}},tournaments:{classic:{run:null,history:[]},battle:{run:null,history:[]}},rewardedIds:[],seen:[],prefs:{instant:false}};}
 function cleanResult(r,members){
  if(!r||typeof r!=='object')return null;
  if(!uniqueChars(r.order,4)||!r.order.every(i=>members.includes(i)))return null;
  if(!Array.isArray(r.points)||r.points.length!==4||!r.points.every(Number.isFinite))return null;
  return{order:[...r.order],points:[...r.points]};
 }
 function cleanRun(r,style){
  if(!r||typeof r!=='object'||!isStr(r.runId,60))return null;
  if(!uniqueChars(r.entrants,8)||!Array.isArray(r.tables)||r.tables.length!==2)return null;
  const [a,b]=r.tables;if(!uniqueChars(a,4)||!uniqueChars(b,4))return null;
  if(a[0]!==r.entrants[0]||new Set([...a,...b]).size!==8||![...a,...b].every(i=>r.entrants.includes(i)))return null;
  const run={runId:r.runId,style,length:[0,1].includes(r.length)?r.length:0,cpuLevel:r.cpuLevel==='easy'?'easy':'normal',entrants:[...r.entrants],tables:[[...a],[...b]],semi:{A:cleanResult(r.semi?.A,a),B:cleanResult(r.semi?.B,b)},final:null,stage:'semi',bonus:0};
  if(run.semi.A){
   const advanced=run.semi.A.order.indexOf(a[0])<T.qualifyPerTable;
   run.stage=advanced?'final':'out';
   if(advanced&&run.semi.B){
    const members=finalCast(run);run.final=cleanResult(r.final,members);
    if(run.final){run.stage='done';run.bonus=Number.isSafeInteger(r.bonus)&&r.bonus>=0?r.bonus:0;}
   }else if(advanced&&!run.semi.B)run.stage='semi';
  }
  return run;
 }
 function cleanCurrent(c,st){
  if(!c||typeof c!=='object'||!st.chapters.some(ch=>ch.id===c.chapterId))return null;
  if(!['intro','match','clear','retry','ending'].includes(c.phase))return null;
  return{chapterId:c.chapterId,phase:c.phase,line:Number.isSafeInteger(c.line)&&c.line>=0?c.line:0,rank:[1,2,3,4].includes(c.rank)?c.rank:null};
 }
 function load(){
  let raw=null;const d=blank();
  try{const text=localStorage.getItem(KEY);if(text!==null){raw=JSON.parse(text);if(!raw||typeof raw!=='object'||Array.isArray(raw)){repairNote='大会・物語の記録を読めなかったため、新しく始めます。ほかの記録とポイントはそのままです。';raw=null;}}}
  catch{repairNote='大会・物語の記録が壊れていたため、新しく始めます。ほかの記録とポイントはそのままです。';raw=null;}
  if(!raw)return d;
  if(raw.version!==VERSION&&raw.version!==1)repairNote=`古い形式（version ${esc(raw.version??'なし')}）の記録を、読める項目だけ引き継ぎました。`;
  for(const s of STYLES){
   // version 1 はメイン物語だけを raw.story[style] に持っていた。version 2 は raw.stories[style][storyId]。
   const src={...(raw.stories?.[s]&&typeof raw.stories[s]==='object'&&!Array.isArray(raw.stories[s])?raw.stories[s]:{})};
   if(!src.main&&raw.story?.[s])src.main=raw.story[s];
   for(const id of STORY_IDS){
    const st=src[id],def=storyById(id);if(!st||typeof st!=='object')continue;
    const ids=def.chapters.map(c=>c.id),cleared=[...new Set(Array.isArray(st.cleared)?st.cleared.filter(x=>ids.includes(x)):[])];
    d.stories[s][id]={cleared,current:cleanCurrent(st.current,def),ending:st.ending===true&&cleared.length===ids.length};
   }
   const tr=raw.tournaments?.[s];
   if(tr&&typeof tr==='object'){
    const run=cleanRun(tr.run,s);if(tr.run&&!run)repairNote='途中の大会記録に欠けがあったため、その大会だけ取り消しました。ほかの記録はそのままです。';
    d.tournaments[s].run=run;
    d.tournaments[s].history=Array.isArray(tr.history)?tr.history.filter(h=>h&&isStr(h.runId,60)&&[1,2,3,4,null].includes(h.place??null)).slice(-10).map(h=>({runId:h.runId,place:h.place??null,length:[0,1].includes(h.length)?h.length:0})):[];
   }
  }
  d.rewardedIds=Array.isArray(raw.rewardedIds)?[...new Set(raw.rewardedIds.filter(x=>isStr(x,120)))].slice(-500):[];
  d.seen=Array.isArray(raw.seen)?[...new Set(raw.seen.filter(x=>isStr(x,80)))].slice(-200):[];
  d.prefs.instant=raw.prefs?.instant===true;
  return d;
 }
 let data=load();
 function save(){data.version=VERSION;try{localStorage.setItem(KEY,JSON.stringify(data));}catch{}}
 /* 報酬：Astral側でID記録と加算を一度に保存してから、こちらにも控えを残す。どちらかにIDがあれば二度目は0pt。 */
 function reward(id,points){
  if(data.rewardedIds.includes(id)||Astral.granted(id)){if(!data.rewardedIds.includes(id)){data.rewardedIds.push(id);save();}return 0;}
  const got=Astral.grant(id,points);data.rewardedIds.push(id);save();return got;
 }
 const rewarded=id=>data.rewardedIds.includes(id)||Astral.granted(id);

 /* ---------- 画面の土台 ---------- */
 const root=document.createElement('section');root.id='campaign';root.hidden=true;root.innerHTML='<div class="campaign-bg"></div><div class="campaign-body"></div>';
 $('#play').after(root);
 const entry=document.createElement('section');entry.className='mode-entry';entry.innerHTML=`
  <button id="open-tournament" class="mode-card"><span class="eyebrow">TOURNAMENT</span><strong>流星祭杯</strong><small>８人で準決勝２卓、上位２人ずつが決勝へ。</small></button>
  <button id="open-story" class="mode-card"><span class="eyebrow">STORY</span><strong>物語</strong><small>メイン「${esc(D.story.title)}」と、15人それぞれの個別ストーリー。</small></button>`;
 $('.hero').after(entry);
 let view=null,busy=false;
 function show(kind,bg){
  view=kind;root.hidden=false;$('#lobby').hidden=true;$('#play').hidden=true;document.body.classList.add('campaign-open');document.body.dataset.campaign=kind;
  root.querySelector('.campaign-bg').style.backgroundImage=`url('${bgUrl(bg)}')`;window.scrollTo(0,0);
 }
 function hide(){view=null;root.hidden=true;document.body.classList.remove('campaign-open');delete document.body.dataset.campaign;closeScene();}
 function toLobby(){hide();$('#lobby').hidden=false;window.scrollTo(0,0);}
 const body=()=>root.querySelector('.campaign-body');
 const P=(i,cls='')=>M().portrait(i,cls);
 function styleTabs(current,attr){return`<div class="campaign-tabs" role="group" aria-label="対局モード">${STYLES.map(s=>`<button ${attr}="${s}" class="${s===current?'active':''}" aria-pressed="${s===current}">${styleName(s)}</button>`).join('')}</div>`;}
 function notice(){if(!repairNote)return'';const n=repairNote;repairNote='';return`<p class="campaign-notice">${n}</p>`;}
 function play(opts){if(busy||M().active)return false;busy=true;hide();try{M().startMatch(opts);}finally{busy=false;}return true;}

 /* ---------- CPU卓：同じエンジンと性格AIで最後まで打つ。記録・ポイントには触れない。 ---------- */
 function fromPaipu(list,p){const ids=[0,1,2,3].sort((a,b)=>p.rank[a]-p.rank[b]);return{order:ids.map(i=>list[i]),points:ids.map(i=>p.defen[i])};}
 function simulate(list,length,level){
  let paipu=null;const ctl={active:()=>true,autoplay:()=>true,level:()=>level,persona:id=>C[list[id]].personality,decision:()=>{throw Error('CPU卓に人の操作はありません');},result:(t,h,cb)=>cb()};
  const ps=[0,1,2,3].map(i=>new Stella.Player(i,ctl));
  const rule=Majiang.rule({'場数':length,'延長戦方式':0,'連荘方式':length===0?0:2,'オーラス止めあり':true});
  const g=new Stella.Game(ps,p=>{paipu=p;},rule,'星結び麻雀 CPU卓');g.view={kaiju(){},redraw(){},update(){},say(){},summary(){}};
  g.do_sync();if(!paipu)throw Error('CPU卓が終局しませんでした');
  return fromPaipu(list,paipu);
 }

 /* ---------- 大会 ---------- */
 let tStyle=STYLES.includes($('#play-style')?.value)?$('#play-style').value:'classic',tLength=T.defaultMatchLength||0;
 const tState=()=>data.tournaments[tStyle];
 function finalCast(run){const me=run.tables[0][0],a=run.semi.A.order.slice(0,2),b=run.semi.B.order.slice(0,2);return[me,...a.filter(i=>i!==me),...b];}
 function newRunId(){return't-'+Date.now().toString(36)+'-'+Math.floor(Math.random()*1e6).toString(36);}
 function createRun(me,entrantsFrom){
  let others=entrantsFrom?entrantsFrom.filter(i=>i!==me):C.map((_,i)=>i).filter(i=>i!==me).sort(()=>Math.random()-.5).slice(0,7);
  const entrants=[me,...others];
  return{runId:newRunId(),style:tStyle,length:tLength,cpuLevel:$('#cpu-level')?.value==='easy'?'easy':'normal',entrants,tables:[entrants.slice(0,4),entrants.slice(4,8)],semi:{A:null,B:null},final:null,stage:'semi',bonus:0};
 }
 function ensureOtherTable(run){
  if(!run.semi.A||run.semi.B)return;
  run.semi.B=simulate(run.tables[1],run.length,run.cpuLevel);
  run.stage=run.semi.A.order.indexOf(run.tables[0][0])<T.qualifyPerTable?'final':'out';
  if(run.stage==='out')pushHistory(run,null);
  save();
 }
 function pushHistory(run,place){const h=data.tournaments[run.style].history;if(!h.some(x=>x.runId===run.runId))h.push({runId:run.runId,place,length:run.length});data.tournaments[run.style].history=h.slice(-10);}
 function openTournament(style){
  if(STYLES.includes(style))tStyle=style;const run=tState().run;if(run)tLength=run.length;
  show('tournament','bg.tournament.hall');
  if(run&&run.semi.A&&!run.semi.B){body().innerHTML='<div class="campaign-panel"><h2>もう一方の卓を打っています…</h2></div>';setTimeout(()=>{ensureOtherTable(run);renderTournament();},30);return;}
  renderTournament();
 }
 function resultRows(res,highlight){return res.order.map((c,i)=>`<li class="${c===highlight?'is-me':''}${i<T.qualifyPerTable?' qualified':''}">${P(c)}<span>${i+1}位 · ${esc(C[c].name)}</span><strong>${res.points[i].toLocaleString()}点</strong></li>`).join('');}
 function tableCard(title,members,res,me,note=''){
  return`<section class="bracket-table"><h3>${title}</h3>${res?`<ol class="bracket-result">${resultRows(res,me)}</ol>`:`<ul class="bracket-members">${members.map(c=>`<li class="${c===me?'is-me':''}">${P(c)}<span>${esc(C[c].name)}${c===me?'（あなた）':''}</span></li>`).join('')}</ul>`}${note?`<p class="fine">${note}</p>`:''}</section>`;
 }
 function renderTournament(){
  const st=tState(),run=st.run,me=run?run.tables[0][0]:M().selected;
  let html=`<div class="campaign-head"><div><span class="eyebrow">METEOR FESTIVAL CUP</span><h1>流星祭杯</h1></div><button data-go="lobby" class="quiet">ロビーへ</button></div>${notice()}`;
  if(!run){
   const wins=st.history.filter(h=>h.place===1).length;
   html+=`<div class="campaign-panel tournament-setup">${styleTabs(tStyle,'data-tstyle')}
    <div class="setup-me">${P(me)}<div><small>出場キャラクター（ロビーで選択中）</small><h2>${esc(C[me].name)}</h2><p>${esc(C[me].title)}</p></div></div>
    <label>大会の長さ<select id="t-length"><option value="0">一局戦 — 短い大会</option><option value="1">東風戦 — 標準大会</option></select></label>
    <details class="fold rule-fold"><summary>大会のしくみと報酬</summary><p>15人からあなた以外の７人を重複なしで選び、４人卓２つで準決勝。各卓の上位２人が４人の決勝へ進みます。もう一方の卓のCPU４人も、同じルールと性格AIで最後まで打ちます。</p>
    <p class="fine">大会ボーナス：優勝${T.placementBonus[0]}pt・準優勝${T.placementBonus[1]}pt・決勝３位${T.placementBonus[2]}pt・決勝４位${T.placementBonus[3]}pt。各対局の通常報酬とは別に、大会ごとに一度だけ付与します。準決勝敗退の追加ボーナスはありません。CPU卓の結果はあなたの戦績・ポイントに入りません。</p></details>
    <button id="t-create" class="primary">参加者を決める <span>✧</span></button>
    <p class="fine">これまで：${st.history.length}大会・優勝${wins}回（${styleName(tStyle)}）</p></div>`;
   body().innerHTML=html;$('#t-length').value=String(tLength);bindTournament();return;
  }
  const stageText={semi:'準決勝',final:'決勝',out:'準決勝で敗退',done:'大会終了'}[run.stage];
  html+=`<p class="campaign-sub">${styleName(run.style)} · ${lengthName(run.length)} · ${stageText}</p><!--result--><div class="bracket">
   <div class="bracket-semis">${tableCard('準決勝 Ａ卓',run.tables[0],run.semi.A,me,run.semi.A?'':'あなたが打つ卓')}${tableCard('準決勝 Ｂ卓',run.tables[1],run.semi.B,me,run.semi.B?'CPU４人が同じエンジンで打った結果':'あなたの対局の後に打ちます')}</div>
   <div class="bracket-final">${run.final?tableCard('決勝',null,run.final,me):run.semi.A&&run.semi.B&&run.stage!=='out'?tableCard('決勝',finalCast(run),null,me,'25000点に戻して開始'):`<section class="bracket-table pending"><h3>決勝</h3><p>準決勝の各卓上位２人、計４人</p></section>`}</div></div>`;
  if(run.stage==='semi')html+=`<div class="campaign-actions"><button id="t-play" class="primary">準決勝を打つ</button><button id="t-abandon">この大会をやめる</button></div><p class="fine">対局中に閉じた場合は、その対局の開始前からやり直します（局の途中からは再開しません）。</p>`;
  if(run.stage==='final')html+=`<div class="campaign-actions"><button id="t-play" class="primary">決勝を打つ</button><button id="t-abandon">この大会をやめる</button></div><p class="fine">対局中に閉じた場合は、決勝の開始前からやり直します。準決勝の結果は残ります。</p>`;
  let result='';
  if(run.stage==='out')result=`<div class="campaign-panel result-panel"><h2>準決勝敗退</h2><p>Ａ卓 ${run.semi.A.order.indexOf(me)+1}位。上位２人に入れませんでした。大会ボーナスはありません（各対局の通常報酬は受け取り済みです）。</p><div class="campaign-actions"><button id="t-retry" class="primary">同じ顔ぶれで再挑戦</button><button id="t-new">新しい大会へ</button><button data-go="lobby">ロビーへ</button></div></div>`;
  if(run.stage==='done'){
   const place=run.final.order.indexOf(me)+1,champ=run.final.order[0];
   result=`<div class="campaign-panel result-panel ${place===1?'champion':''}">${place===1?'<div class="star-burst" aria-hidden="true">'+'<i></i>'.repeat(12)+'</div>':''}<div class="podium">${P(champ,'champion-portrait')}<div><span class="eyebrow">CHAMPION</span><h2>${place===1?'優勝！ ':''}${esc(C[champ].name)}</h2><p>${esc(C[champ].win)}</p></div></div>
    <p>あなたは決勝 <strong>${place}位</strong>。</p><div class="reward-banner">✦ 大会ボーナス +${run.bonus} pt <small>対局ごとの通常報酬とは別</small></div>
    <div class="campaign-actions"><button id="t-new" class="primary">新しい大会へ</button><button data-go="lobby">ロビーへ</button></div></div>`;
  }
  body().innerHTML=html.replace('<!--result-->',result);bindTournament();
  if(run.stage==='done'){const champ=run.final.order[0];root.querySelectorAll('.champion-portrait').forEach(n=>{n.dataset.reaction='win';});if(champ===me)Sound.sfx?.('zimo');}
 }
 function bindTournament(){
  root.querySelectorAll('[data-tstyle]').forEach(b=>b.onclick=()=>{tStyle=b.dataset.tstyle;renderTournament();});
  const L=$('#t-length');if(L)L.onchange=()=>{tLength=+L.value;};
  const create=$('#t-create');if(create)create.onclick=()=>{tState().run=createRun(M().selected);save();renderTournament();};
  const go=$('#t-play');if(go)go.onclick=()=>{go.disabled=true;playTournament();};
  const retry=$('#t-retry');if(retry)retry.onclick=()=>{const old=tState().run;tLength=old.length;tState().run=createRun(old.entrants[0],old.entrants);save();renderTournament();};
  const fresh=$('#t-new');if(fresh)fresh.onclick=()=>{tState().run=null;save();renderTournament();};
  const ab=$('#t-abandon');if(ab)ab.onclick=()=>{if(!M().modal('<h2>この大会をやめますか？</h2><p>途中の準決勝・決勝の結果は消えます。これまでの対局で受け取った通常報酬と戦績は残ります。</p><div class="buttons"><button id="t-abandon-yes">やめる</button><button id="t-abandon-no" class="primary">続ける</button></div>'))return;$('#t-abandon-yes').onclick=()=>{M().closeModal();tState().run=null;save();renderTournament();};$('#t-abandon-no').onclick=M().closeModal;};
  root.querySelectorAll('[data-go="lobby"]').forEach(b=>b.onclick=toLobby);
 }
 function playTournament(){
  const run=tState().run;if(!run||busy||M().active)return;
  const stage=run.stage,members=stage==='final'?finalCast(run):run.tables[0];
  if(!['semi','final'].includes(stage)||(stage==='semi'&&run.semi.A))return;
  play({cast:members,playStyle:run.style,length:run.length,cpuLevel:run.cpuLevel,context:{kind:'tournament',runId:run.runId,stage,label:`流星祭杯 ${stage==='final'?'決勝':'準決勝 Ａ卓'}`},onComplete:tournamentDone,onLeave:()=>openTournament(run.style)});
 }
 function tournamentDone(paipu,ctx){
  const s=STYLES.find(x=>data.tournaments[x].run?.runId===ctx.runId),run=s&&data.tournaments[s].run;
  if(!run){openTournament();return;}
  if(ctx.stage==='semi'&&run.stage==='semi'&&!run.semi.A){
   run.semi.A=fromPaipu(run.tables[0],paipu);save();
   show('tournament','bg.tournament.hall');body().innerHTML='<div class="campaign-panel"><h2>もう一方の卓を打っています…</h2><p>Ｂ卓のCPU４人が同じルールで最後まで打ちます。</p></div>';
   setTimeout(()=>{ensureOtherTable(run);openTournament(s);},30);return;
  }
  if(ctx.stage==='final'&&run.stage==='final'&&!run.final){
   run.final=fromPaipu(finalCast(run),paipu);const place=run.final.order.indexOf(run.tables[0][0])+1;
   run.stage='done';run.bonus=reward('tournament:'+run.runId,T.placementBonus[place-1]||0);pushHistory(run,place);save();
  }
  openTournament(s);
 }

 /* ---------- 会話 ---------- */
 let scene=null;
 const vn=document.createElement('div');vn.id='vn';vn.className='vn';vn.hidden=true;vn.setAttribute('role','dialog');vn.setAttribute('aria-modal','true');vn.setAttribute('aria-label','会話');
 vn.innerHTML=`<div class="vn-bg"></div><div class="vn-title"><small></small><strong></strong></div><div class="vn-stage"><div class="vn-actor left"></div><div class="vn-actor right"></div></div>
  <div class="vn-panel"><div class="vn-name"></div><p class="vn-text" aria-live="polite"></p><div class="vn-controls"><button data-vn="log">読み返し</button><button data-vn="instant" aria-pressed="false">全文表示</button><button data-vn="skip">既読スキップ</button><button data-vn="next" class="primary">次へ ▸</button></div></div>`;
 document.body.append(vn);
 const reduce=()=>M().cfg.drama===0||Lounge.reducedMotion;
 function playScene({key,lines,bg,title,subtitle,startLine=0,joy=false,protagonist=0,onLine,onDone}){
  closeScene();const valid=lines.filter(l=>isChar(idx(l.speaker)));
  scene={key,protagonist,lines:valid,i:Math.min(startLine,Math.max(0,valid.length-1)),typing:0,shown:false,done:false,joy,onLine,onDone,read:data.seen.includes(key),left:null,right:null,revealTimer:0};
  vn.hidden=false;document.body.classList.add('campaign-open','vn-open');vn.querySelector('.vn-bg').style.backgroundImage=`url('${bgUrl(bg)}')`;
  vn.querySelector('.vn-title small').textContent=subtitle||'';vn.querySelector('.vn-title strong').textContent=title||'';
  vn.querySelector('[data-vn="skip"]').disabled=!scene.read;syncInstant();
  vn.classList.add('revealing');vn.querySelector('.vn-actor.left').innerHTML='';vn.querySelector('.vn-actor.right').innerHTML='';
  const begin=()=>{if(!scene||!vn.classList.contains('revealing'))return;vn.classList.remove('revealing');showLine();};
  scene.revealTimer=setTimeout(begin,reduce()?250:1100);scene.begin=begin;
  if(!valid.length)finishScene();
 }
 function syncInstant(){const b=vn.querySelector('[data-vn="instant"]');b.setAttribute('aria-pressed',String(data.prefs.instant));b.classList.toggle('active',data.prefs.instant);}
 function setActor(side,c){const slot=vn.querySelector('.vn-actor.'+side);if(scene[side]!==c){scene[side]=c;slot.innerHTML=c==null?'':P(c,'vn-portrait');}}
 function showLine(){
  if(!scene)return;const l=scene.lines[scene.i],c=idx(l.speaker);
  if(c===scene.protagonist)setActor('left',c);else setActor('right',c);
  vn.querySelectorAll('.vn-actor').forEach(slot=>{const p=slot.querySelector('.portrait');const speaking=p&&+p.dataset.actor===c;slot.classList.toggle('speaking',!!speaking);slot.classList.remove('talk');if(p){if(speaking&&scene.joy)p.dataset.reaction='win';else delete p.dataset.reaction;}});
  const slot=[...vn.querySelectorAll('.vn-actor')].find(s=>s.classList.contains('speaking'));if(slot){void slot.offsetWidth;slot.classList.add('talk');}
  vn.querySelector('.vn-name').textContent=C[c].name;vn.querySelector('.vn-name').style.setProperty('--name-color',C[c].color);
  const text=vn.querySelector('.vn-text');clearInterval(scene.typing);
  if(data.prefs.instant||reduce()){text.textContent=l.text;scene.shown=true;}
  else{let n=0;scene.shown=false;text.textContent='';scene.typing=setInterval(()=>{n+=1;text.textContent=l.text.slice(0,n);if(n>=l.text.length){clearInterval(scene.typing);scene.shown=true;}},28);}
  scene.onLine?.(scene.i);
 }
 function next(){
  if(!scene||scene.done)return;
  if(vn.classList.contains('revealing')){clearTimeout(scene.revealTimer);scene.begin();return;}
  if(!scene.shown){clearInterval(scene.typing);vn.querySelector('.vn-text').textContent=scene.lines[scene.i].text;scene.shown=true;return;}
  if(scene.i<scene.lines.length-1){scene.i++;showLine();Sound.sfx?.('select');}else finishScene();
 }
 function finishScene(){
  if(!scene||scene.done)return;scene.done=true;clearInterval(scene.typing);clearTimeout(scene.revealTimer);
  if(!data.seen.includes(scene.key)){data.seen.push(scene.key);data.seen=data.seen.slice(-200);}save();
  const done=scene.onDone;closeScene();done?.();
 }
 function closeScene(){if(scene){clearInterval(scene.typing);clearTimeout(scene.revealTimer);}scene=null;vn.hidden=true;vn.classList.remove('revealing');document.body.classList.remove('vn-open');if(root.hidden)document.body.classList.remove('campaign-open');}
 function backlog(){if(!scene)return;const upto=scene.lines.slice(0,scene.i+1);M().modal('<h2>読み返し</h2><ol class="vn-log">'+upto.map(l=>`<li><strong style="color:${C[idx(l.speaker)].color}">${esc(C[idx(l.speaker)].name)}</strong><p>${esc(l.text)}</p></li>`).join('')+'</ol>');}
 vn.addEventListener('click',e=>{const b=e.target.closest('[data-vn]');if(!b){if(e.target.closest('.vn-panel,.vn-stage,.vn-bg,.vn-title'))next();return;}
  const k=b.dataset.vn;if(k==='next')next();if(k==='log')backlog();if(k==='skip'&&scene?.read)finishScene();if(k==='instant'){data.prefs.instant=!data.prefs.instant;save();syncInstant();if(scene&&!scene.shown&&data.prefs.instant)next();}});
 document.addEventListener('keydown',e=>{if(!scene||vn.hidden||$('#modal').open)return;if(['Enter',' ','ArrowRight'].includes(e.key)){e.preventDefault();e.stopPropagation();if(!e.repeat)next();}},true);

 /* ---------- 物語（メイン＋15人の個別ストーリー） ---------- */
 let sStyle=STYLES.includes($('#play-style')?.value)?$('#play-style').value:'classic',sId=null;
 function storyState(style=sStyle,id=sId){const box=data.stories[style];return box[id]||(box[id]=blankStory());}
 const def=()=>storyById(sId),story=()=>storyState();
 const chapters=()=>def().chapters,chapterIds=()=>chapters().map(c=>c.id);
 const chapterNo=id=>chapterIds().indexOf(id)+1,chapter=id=>chapters().find(c=>c.id===id);
 const unlocked=i=>i===0||story().cleared.includes(chapterIds()[i-1]);
 const hero=()=>idx(def().protagonist);
 const goalText=ch=>ch.maxRank>=4?'最後まで打つ（順位は問いません）':`${ch.maxRank}位以内`;
 const rewardId=ch=>`story:${sStyle}:${ch.id}`;
 const endingKey=()=>sId==='main'?`${sStyle}:ending`:`${sStyle}:${sId}:ending`;
 const storyName=d=>d.kind==='main'?`メイン物語「${d.title}」`:`${C[idx(d.protagonist)].name}の物語「${d.title}」`;
 function openStory(style,id=sId){if(STYLES.includes(style))sStyle=style;sId=STORY_IDS.includes(id)?id:null;show('story','bg.lounge.night');if(sId)renderStory();else renderStoryPicker();}
 function storyCard(d){
  const st=data.stories[sStyle][d.id],n=st?st.cleared.length:0,total=d.chapters.length,p=idx(d.protagonist);
  return`<button class="story-card ${d.kind==='main'?'main':''} ${n===total?'complete':''}" data-story="${d.id}">${P(p)}<span class="story-card-text"><small>${d.kind==='main'?'メイン物語':esc(C[p].name)+'の物語'}</small><strong>${esc(d.title)}</strong><span class="story-progress"><i style="width:${n/total*100}%"></i></span><small>${n}/${total}章${st?.current?' ・続きあり':''}${st?.ending?' ・エンディング済み':''}</small></span></button>`;
 }
 const groupOpen={};
 function renderStoryPicker(){
  const main=STORIES.filter(d=>d.kind==='main'),solo=STORIES.filter(d=>d.kind!=='main');
  const groups=[0,1,2].map(g=>solo.filter(d=>C[idx(d.protagonist)].group===g));
  body().innerHTML=`<div class="campaign-head"><div><span class="eyebrow">STORY</span><h1>物語</h1></div><button data-go="lobby" class="quiet">ロビーへ</button></div>${notice()}
   ${styleTabs(sStyle,'data-sstyle')}<p class="fine">どの物語も最初から遊べます。クラシックと星術バトルの進行は別々に保存し、章の初回クリア報酬はモードごとに一度だけです。</p>
   <h2 class="story-group">メイン物語</h2><div class="story-grid main-grid">${main.map(storyCard).join('')}</div>
   ${groups.map((g,i)=>{const done=g.filter(d=>{const st=data.stories[sStyle][d.id];return st&&st.cleared.length===d.chapters.length;}).length;const open=i in groupOpen?groupOpen[i]:g.some(d=>idx(d.protagonist)===M().selected);return`<details class="fold story-fold" data-group="${i}" ${open?'open':''}><summary><span class="story-group">${['女の子','どうぶつ','異世界の仲間'][i]}の物語</span><small>${done}/${g.length}話 完結</small></summary><div class="story-grid">${g.map(storyCard).join('')}</div></details>`;}).join('')}`;
  root.querySelectorAll('.story-fold').forEach(d=>d.ontoggle=()=>{groupOpen[d.dataset.group]=d.open;});
  root.querySelectorAll('[data-sstyle]').forEach(b=>b.onclick=()=>{sStyle=b.dataset.sstyle;renderStoryPicker();});
  root.querySelectorAll('[data-story]').forEach(b=>b.onclick=()=>{sId=b.dataset.story;renderStory();});
  root.querySelectorAll('[data-go="lobby"]').forEach(b=>b.onclick=toLobby);
 }
 function where(cur){const ch=chapter(cur.chapterId),n=chapterNo(cur.chapterId);
  return{intro:`第${n}章「${ch.title}」の始まりの会話 ${cur.line+1}/${ch.intro.length}から`,match:`第${n}章の対局：開始前から（局の途中からは再開しません）`,clear:`第${n}章の勝利後の会話 ${cur.line+1}/${ch.clear.length}から`,retry:`第${n}章の再挑戦前の会話から`,ending:`エンディング ${cur.line+1}/${def().ending.length}から`}[cur.phase];}
 function renderStory(){
  const d=def(),st=story(),cur=st.current,me=hero();
  show('story','bg.lounge.night');
  let html=`<div class="campaign-head"><div><span class="eyebrow">${d.kind==='main'?'MAIN STORY':'CHARACTER STORY'}</span><h1>${esc(d.title)}</h1></div><div class="campaign-actions head-actions"><button id="s-picker" class="quiet">物語の一覧</button><button data-go="lobby" class="quiet">ロビーへ</button></div></div>${notice()}
   <div class="story-hero">${P(me)}<p class="campaign-sub">主人公：${esc(C[me].name)}（${esc(C[me].title)}）。${d.kind==='main'?'メイン物語の主人公は固定です。':'この物語では'+esc(C[me].name)+'として打ちます。'}フリー対局と大会では好きな15人を選べます。</p></div>${styleTabs(sStyle,'data-sstyle')}
   <p class="fine">クラシックと星術バトルの進行は別々に保存します。章の初回クリア報酬は、モードごとに一度だけです。</p>`;
  if(cur)html+=`<div class="campaign-panel resume"><div><span class="eyebrow">CONTINUE</span><p>${where(cur)}</p></div><button id="s-resume" class="primary">続きから</button></div>`;
  html+='<ol class="chapter-list">'+chapters().map((ch,i)=>{const open=unlocked(i),clear=st.cleared.includes(ch.id),got=rewarded(rewardId(ch));
   return`<li class="chapter ${open?'':'locked'} ${clear?'cleared':''}"><div class="chapter-no">第${i+1}章</div><div class="chapter-main"><h3>${esc(ch.title)}</h3><div class="chapter-cast">${ch.opponents.map(id=>P(idx(id))).join('')}</div><p class="fine">目標：${goalText(ch)} ・ 初回クリア ${ch.firstClearPoints}pt${got?'（受取済み）':''}</p></div><div class="chapter-state">${clear?'<span class="pill">クリア</span>':''}<button data-chapter="${ch.id}" ${open?'':'disabled'}>${open?(clear?'もう一度':'はじめる'):'未解放'}</button></div></li>`;}).join('')+'</ol>';
  if(st.cleared.length===chapters().length)html+=`<div class="campaign-actions"><button id="s-ending">エンディングを見る</button></div>`;
  body().innerHTML=html;
  root.querySelectorAll('[data-sstyle]').forEach(b=>b.onclick=()=>{sStyle=b.dataset.sstyle;renderStory();});
  root.querySelectorAll('[data-chapter]').forEach(b=>b.onclick=()=>{const i=chapterIds().indexOf(b.dataset.chapter);if(unlocked(i))startChapter(chapters()[i]);});
  root.querySelectorAll('[data-go="lobby"]').forEach(b=>b.onclick=toLobby);
  $('#s-picker').onclick=()=>openStory(sStyle,null);
  const r=$('#s-resume');if(r)r.onclick=resume;const e=$('#s-ending');if(e)e.onclick=()=>playEnding(0);
 }
 function setCurrent(c){story().current=c;save();}
 function startChapter(ch){if(busy||M().active||scene)return;setCurrent({chapterId:ch.id,phase:'intro',line:0,rank:null});playIntro(ch,0);}
 function resume(){const cur=story().current;if(!cur||busy||M().active||scene)return;const ch=chapter(cur.chapterId);
  if(cur.phase==='intro')playIntro(ch,cur.line);else if(cur.phase==='match')playChapterMatch(ch);else if(cur.phase==='clear')playClear(ch,cur.line);else if(cur.phase==='retry')playRetry(ch,cur.line);else if(cur.phase==='ending')playEnding(cur.line);}
 const head=ch=>`第${chapterNo(ch.id)}章`;
 const sceneBase=()=>({protagonist:hero()});
 function playIntro(ch,line){playScene({...sceneBase(),key:`${sStyle}:${ch.id}:intro`,lines:ch.intro,bg:ch.background,subtitle:(def().kind==='main'?'':C[hero()].name+'の物語 ')+head(ch),title:ch.title,startLine:line,onLine:i=>setCurrent({chapterId:ch.id,phase:'intro',line:i,rank:null}),onDone:()=>{setCurrent({chapterId:ch.id,phase:'match',line:0,rank:null});playChapterMatch(ch);}});}
 function playChapterMatch(ch){
  if(busy||M().active)return;
  const cast=[hero(),...ch.opponents.map(idx)];if(!uniqueChars(cast,4)){openStory(sStyle);return;}
  const token='s-'+Date.now().toString(36)+'-'+Math.floor(Math.random()*1e6).toString(36);story().current.token=token;save();
  const label=`${def().kind==='main'?'':C[hero()].name+'の物語 '}${head(ch)}「${ch.title}」 目標：${goalText(ch)}`;
  if(!play({cast,playStyle:sStyle,length:ch.matchLengthDefault||0,cpuLevel:$('#cpu-level')?.value,context:{kind:'story',style:sStyle,storyId:sId,chapterId:ch.id,token,label},onComplete:storyDone,onLeave:ctx=>openStory(ctx.style,ctx.storyId)})&&!M().active)openStory(sStyle);
 }
 function storyDone(paipu,ctx){
  const d=storyById(ctx.storyId),st=d&&data.stories[ctx.style]?.[ctx.storyId],cur=st?.current,ch=d?.chapters.find(c=>c.id===ctx.chapterId);
  if(!ch||!cur||cur.phase!=='match'||cur.chapterId!==ctx.chapterId||cur.token!==ctx.token){openStory(ctx.style,ctx.storyId);return;}
  sStyle=ctx.style;sId=ctx.storyId;const rank=paipu.rank[0];
  if(rank<=ch.maxRank){
   if(!st.cleared.includes(ch.id))st.cleared.push(ch.id);const got=reward(rewardId(ch),ch.firstClearPoints);
   st.current={chapterId:ch.id,phase:'clear',line:0,rank,got};save();show('story',ch.background);playClear(ch,0);
  }else{st.current={chapterId:ch.id,phase:'retry',line:0,rank};save();show('story',ch.background);playRetry(ch,0);}
 }
 function playClear(ch,line){const got=story().current?.got;playScene({...sceneBase(),key:`${sStyle}:${ch.id}:clear`,lines:ch.clear,bg:ch.background,subtitle:head(ch)+' クリア',title:ch.title,startLine:line,joy:true,onLine:i=>{const c=story().current;setCurrent({...c,phase:'clear',line:i});},onDone:()=>chapterComplete(ch,got)});}
 function playRetry(ch,line){playScene({...sceneBase(),key:`${sStyle}:${ch.id}:retry`,lines:ch.retry,bg:ch.background,subtitle:head(ch),title:'もう一度、この卓で',startLine:line,onLine:i=>{const c=story().current;setCurrent({...c,phase:'retry',line:i});},onDone:()=>retryMenu(ch)});}
 function chapterComplete(ch,got){
  const i=chapterIds().indexOf(ch.id),last=i===chapters().length-1;
  if(last){setCurrent({chapterId:ch.id,phase:'ending',line:0,rank:null});playEnding(0);return;}
  setCurrent(null);show('story',ch.background);
  body().innerHTML=`<div class="campaign-panel result-panel"><span class="eyebrow">CHAPTER CLEAR</span><h2>${head(ch)}「${esc(ch.title)}」クリア</h2>${got?`<div class="reward-banner">✦ 初回クリア +${got} pt</div>`:'<p class="fine">初回クリア報酬は受け取り済みです。</p>'}<div class="campaign-actions"><button id="s-next" class="primary">第${i+2}章へ</button><button id="s-list">章選択へ</button></div></div>`;
  $('#s-next').onclick=()=>startChapter(chapters()[i+1]);$('#s-list').onclick=()=>openStory(sStyle);
 }
 function retryMenu(ch){
  show('story',ch.background);const r=story().current?.rank;setCurrent(null);
  body().innerHTML=`<div class="campaign-panel result-panel"><h2>${head(ch)}「${esc(ch.title)}」</h2><p>${r?`結果は${r}位。`:''}目標は${goalText(ch)}です。何度でも挑戦できます。</p><div class="campaign-actions"><button id="s-again" class="primary">もう一度対局する</button><button id="s-list">章選択へ</button></div></div>`;
  $('#s-again').onclick=()=>{if(busy||M().active||scene)return;setCurrent({chapterId:ch.id,phase:'match',line:0,rank:null});playChapterMatch(ch);};$('#s-list').onclick=()=>openStory(sStyle);
 }
 function playEnding(line){
  const d=def(),st=story(),fromChapter=st.current?.phase==='ending',lastId=chapterIds()[chapterIds().length-1];
  playScene({...sceneBase(),key:endingKey(),lines:d.ending,bg:d.endingBackground,subtitle:'エンディング',title:d.kind==='main'?'また、同じ星の下で':d.title,startLine:line,joy:true,onLine:i=>{if(fromChapter)setCurrent({chapterId:lastId,phase:'ending',line:i,rank:null});},onDone:()=>{if(fromChapter)st.current=null;st.ending=true;save();endCard();}});
 }
 function endCard(){
  const d=def(),me=hero();show('story',d.endingBackground);
  const cast=d.kind==='main'?C.map((_,i)=>P(i)).join(''):P(me,'champion-portrait ending-hero');
  body().innerHTML=`<div class="campaign-panel result-panel ending-card"><div class="star-burst" aria-hidden="true">${'<i></i>'.repeat(12)}</div><span class="eyebrow">THE END</span><h2>${esc(storyName(d))}</h2><p>${d.kind==='main'?'15人がそろった星の卓は、これからも続きます。':esc(C[me].name)+'の物語は、ここでひと区切り。星の卓は、これからも続きます。'}</p><div class="ending-cast">${cast}</div><div class="campaign-actions"><button id="e-free" class="primary">フリー対局へ</button><button id="e-cup">流星祭杯へ</button><button id="e-list">物語の一覧へ</button></div></div>`;
  root.querySelectorAll('.ending-hero').forEach(n=>n.dataset.reaction='win');
  $('#e-free').onclick=toLobby;$('#e-cup').onclick=()=>openTournament(sStyle);$('#e-list').onclick=()=>openStory(sStyle,null);
 }

 /* ---------- 入口 ---------- */
 $('#open-tournament').onclick=()=>{Sound.init?.();openTournament(STYLES.includes($('#play-style')?.value)?$('#play-style').value:tStyle);};
 $('#open-story').onclick=()=>{Sound.init?.();openStory(STYLES.includes($('#play-style')?.value)?$('#play-style').value:sStyle,null);};
 $('#brand').addEventListener('click',()=>{if(view&&!M().active&&!scene)toLobby();});
 const api={openTournament,openStory,toLobby,simulate,reload(){data=load();return data;},get data(){return data;},get view(){return view;},get scene(){return scene?{key:scene.key,i:scene.i,length:scene.lines.length,read:scene.read}:null;},next,finishScene,KEY};
 return api;
})();
