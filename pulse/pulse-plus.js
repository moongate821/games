'use strict';
/* PULSE PLUS — 300 improvements layered on top of game.js.
   Charts, judgment windows, scoring and the record key (pulse-records-v3) are not changed.
   New data lives under pulse-plus-* keys. */
(()=>{
const CATALOG=[];
const reg=(cat,title)=>{CATALOG.push({id:'P'+String(CATALOG.length+1).padStart(3,'0'),cat,title});};
const KEY={prefs:'pulse-plus-settings-v1',favs:'pulse-plus-favorites-v1',hist:'pulse-plus-history-v1',ui:'pulse-plus-ui-v1',keys:'pulse-plus-keys-v1',slots:'pulse-plus-slots-v1',seen:'pulse-plus-tutorial-v1'};
const read=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??f;}catch{return f;}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{warnStorage();return false;}};
let storageWarned=false;function warnStorage(){if(storageWarned)return;storageWarned=true;toast('この端末に保存できませんでした。プライベートモードや容量を確認してください。');}
const h=(tag,attrs={},...kids)=>{const e=document.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(k==='class')e.className=v;else if(k==='text')e.textContent=v;else if(k==='html')e.innerHTML=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(v!==false&&v!=null)e.setAttribute(k,v===true?'':v);}for(const kid of kids.flat())if(kid!=null)e.append(kid);return e;};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pct=v=>Number.isFinite(v)?v.toFixed(2)+'%':'—';

/* ---------- plus settings ---------- */
const PD={sort:'number',sortDir:1,filter:'all',genre:'all',dense:false,hud:true,hudSide:'left',hudOpacity:85,sudden:0,hidden:0,hitType:'triangle',assist:false,assistVolume:50,previewLength:18,previewFade:true,vibrate:false,vibrateStrength:15,palette:'standard',text:'standard',reduce:false,focusRing:true,announce:false,wakeLock:true,rotatePause:true,leaveGuard:true,lowPower:false,fps:false,prefetch:true,lyricStrip:true,lyricSize:'standard',lyricNext:true,autoNext:false,breakReminder:true,challenge:'off',challengeAccuracy:90,autoRetry:false,targetScore:0,judgeSize:'standard',telop:true,lastNotes:true,shake:false,hueShift:true,paceGlow:true,clearFx:true,padKeys:true,padNumbers:true,padHeight:'standard',clock:false,elapsed:true,countdownSec:3,countdownTick:true};
const P={...PD,...read(KEY.prefs,{})};
const saveP=()=>write(KEY.prefs,P);
const favs=new Set(read(KEY.favs,[]));
let history=read(KEY.hist,[]);if(!Array.isArray(history))history=[];
const ui=read(KEY.ui,{});

/* ---------- helpers on top of game state ---------- */
const chartFor=(t,d,l)=>Core.buildChart(t,d,false,l);
const chartCache=new Map();
function chartInfo(t,d=app.difficulty,l=app.lanes){const k=t.id+'|'+d+'|'+l;if(chartCache.has(k))return chartCache.get(k);const n=chartFor(t,d,l);const holds=n.filter(x=>x.end>x.time+.01).length;const times=new Map();for(const x of n){const key=Math.round(x.time*1000);times.set(key,(times.get(key)||0)+1);}const chords=[...times.values()].filter(c=>c>1).length;let peak=0,j=0;for(let i=0;i<n.length;i++){while(n[i].time-n[j].time>2)j++;peak=Math.max(peak,i-j+1);}const nps=n.length/Math.max(1,t.duration);const info={count:n.length,holds,chords,peak:peak/2,nps,level:clamp(Math.round(1+nps*2.4),1,20)};chartCache.set(k,info);return info;}
const histFor=(id,l,d)=>history.filter(r=>r.id===id&&(l==null||r.lanes===l)&&(d==null||r.difficulty===d));
const rankOf=a=>a>=99.5?'S+':a>=97?'S':a>=90?'A':a>=75?'B':a>=55?'C':'D';
const nextRank=a=>a<55?[55,'C']:a<75?[75,'B']:a<90?[90,'A']:a<97?[97,'S']:a<99.5?[99.5,'S+']:null;
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));
const recFor=t=>records[PulseAdventureCore.chartKey(t,app.lanes,app.difficulty,preferences.mirror)];

/* =====================================================================
   1. 選曲・ライブラリ
   ===================================================================== */
const SORTS={number:'番号順',title:'曲名順',bpmUp:'BPMが遅い順',bpmDown:'BPMが速い順',lenUp:'短い順',lenDown:'長い順',notes:'ノーツが多い順',best:'自己ベスト順',acc:'精度順',recent:'最近遊んだ順',plays:'よく遊ぶ順',fav:'お気に入り優先'};
for(const v of Object.values(SORTS))reg('選曲','並べ替え: '+v);
reg('選曲','並べ替えの種類を記憶');
const FILTERS={all:'すべて',unplayed:'未プレイ',cleared:'クリア済み',uncleared:'未クリア',fc:'フルコンボ',fav:'お気に入り'};
for(const v of Object.values(FILTERS))reg('選曲','絞り込み: '+v);
reg('選曲','ジャンルで絞り込み');reg('選曲','絞り込みを記憶');
reg('選曲','お気に入り: 一覧の☆ボタン');reg('選曲','お気に入り: 詳細の☆ボタン');reg('選曲','お気に入り: Fキーで切替');reg('選曲','お気に入り数の表示');
reg('検索','ひらがな・カタカナを同一視');reg('検索','全角・半角を同一視');reg('検索','#番号で曲を検索');reg('検索','bpm>180 のようなBPM条件検索');reg('検索','検索語を消す×ボタン');reg('検索','該当件数を表示');reg('検索','Escで検索語を消す');reg('検索','/キーで検索欄へ移動');
reg('選曲','ランダム選曲ボタン');reg('選曲','未クリアからおまかせ');reg('選曲','前の曲ボタン');reg('選曲','次の曲ボタン');
['↑で前の曲','↓で次の曲','Enterで開始','Shift+EnterでAUTO観賞','1でEASY','2でNORMAL','3でEXPERT','4で4レーン','6で6レーン','8で8レーン','Pで試聴','Lで歌詞','カンマで設定','?で操作一覧','Homeで先頭の曲','Endで末尾の曲'].forEach(t=>reg('キーボード選曲',t));
reg('一覧','各行に現在の条件の精度・メダル');reg('一覧','各行にお気に入り印');reg('一覧','各行に最近遊んだ印');reg('一覧','選んだ曲を一覧内に自動スクロール');reg('一覧','各行にプレイ回数');
reg('選曲','最後に選んだ曲を記憶');reg('選曲','最後に選んだ難易度を記憶');
reg('詳細','EASYのノーツ数を難易度ボタンに表示');reg('詳細','NORMALのノーツ数を難易度ボタンに表示');reg('詳細','EXPERTのノーツ数を難易度ボタンに表示');
reg('詳細','ノーツ密度(1秒あたり)');reg('詳細','長押しの数');reg('詳細','同時押しの数');reg('詳細','最も密な2秒間の密度');reg('詳細','自己ベストのランク');reg('詳細','次のランクまでの目標精度');reg('詳細','前回のプレイ日時');reg('詳細','この譜面のプレイ回数');reg('詳細','この曲の合計プレイ時間');

const collection=document.querySelector('.collection'),searchBox=document.querySelector('.search-box'),search=$('search');
const tools=h('div',{class:'plus-library-tools'});
const sortSel=h('select',{id:'plusSort','aria-label':'並べ替え'},...Object.entries(SORTS).map(([v,t])=>h('option',{value:v,text:t})));
const dirBtn=h('button',{id:'plusSortDir',class:'plus-chip',type:'button',title:'昇順・降順を切り替え','aria-label':'昇順・降順を切り替え'});
const filterSel=h('select',{id:'plusFilter','aria-label':'絞り込み'},...Object.entries(FILTERS).map(([v,t])=>h('option',{value:v,text:t})));
const genres=[...new Set(tracks.map(t=>t.genre))];
const genreSel=h('select',{id:'plusGenre','aria-label':'ジャンルで絞り込み'},h('option',{value:'all',text:'全ジャンル'}),...genres.map(g=>h('option',{value:g,text:g})));
const randomBtn=h('button',{id:'plusRandom',class:'plus-chip',type:'button',text:'⚄ ランダム'});
const unclearedBtn=h('button',{id:'plusOmakase',class:'plus-chip',type:'button',text:'✧ 未クリアからおまかせ'});
const densityBtn=h('button',{id:'plusDensity',class:'plus-chip',type:'button',text:'≡ 表示密度'});
tools.append(h('label',{class:'plus-field'},'並べ替え',sortSel),dirBtn,h('label',{class:'plus-field'},'絞り込み',filterSel),h('label',{class:'plus-field'},'ジャンル',genreSel),randomBtn,unclearedBtn,densityBtn);
searchBox.after(tools);
const clearSearch=h('button',{id:'plusClearSearch',class:'plus-clear',type:'button','aria-label':'検索語を消す',text:'×',hidden:true});searchBox.append(clearSearch);
const countLine=h('p',{id:'plusCount',class:'plus-count','aria-live':'polite'});tools.after(countLine);
reg('検索','最後の検索語を記憶');reg('一覧','並べ替えの昇順・降順を切り替え');reg('一覧','一覧の表示密度(コンパクト/標準)');

sortSel.value=SORTS[P.sort]?P.sort:'number';filterSel.value=FILTERS[P.filter]?P.filter:'all';genreSel.value=genres.includes(P.genre)?P.genre:'all';
if(typeof ui.search==='string')search.value=ui.search;
document.body.classList.toggle('plus-dense',!!P.dense);
function parseQuery(q){const out={text:'',num:null,bpm:null};const parts=q.trim().split(/\s+/).filter(Boolean),rest=[];for(const p of parts){let m;if((m=p.match(/^#(\d{1,3})$/)))out.num=Number(m[1]);else if((m=p.match(/^bpm([<>]=?|=)(\d{2,3})$/i)))out.bpm=[m[1],Number(m[2])];else rest.push(p);}out.text=norm(rest.join(' '));return out;}
function bpmOk(b,[op,v]){return op==='>'?b>v:op==='>='?b>=v:op==='<'?b<v:op==='<='?b<=v:b===v;}
function visibleTracks(){
  const q=parseQuery(search.value);
  let list=tracks.map((t,i)=>({t,i}));
  list=list.filter(({t,i})=>{
    if(q.num!=null&&i+1!==q.num)return false;
    if(q.bpm&&!bpmOk(Number(t.bpm)||0,q.bpm))return false;
    if(q.text&&!norm(`${t.title} ${t.genre} ${t.artist||''}`).includes(q.text))return false;
    if(genreSel.value!=='all'&&t.genre!==genreSel.value)return false;
    const r=recFor(t);
    switch(filterSel.value){case'unplayed':return!r;case'cleared':return!!r?.cleared;case'uncleared':return!r?.cleared;case'fc':return!!r?.fullCombo;case'fav':return favs.has(t.id);}
    return true;});
  const last=id=>{for(let k=history.length-1;k>=0;k--)if(history[k].id===id)return history[k].date;return 0;};
  const plays=id=>history.filter(r=>r.id===id).length;
  const key={number:x=>x.i,title:x=>x.t.title,bpmUp:x=>Number(x.t.bpm)||0,bpmDown:x=>-(Number(x.t.bpm)||0),lenUp:x=>x.t.duration,lenDown:x=>-x.t.duration,notes:x=>-chartInfo(x.t).count,best:x=>-(recFor(x.t)?.score||0),acc:x=>-(recFor(x.t)?.accuracy||0),recent:x=>-last(x.t.id),plays:x=>-plays(x.t.id),fav:x=>(favs.has(x.t.id)?0:1)*1000+x.i}[sortSel.value]||(x=>x.i);
  const dir=P.sortDir===-1?-1:1;
  list.sort((a,b)=>{const ka=key(a),kb=key(b);const c=typeof ka==='string'?ka.localeCompare(kb,'ja'):ka-kb;return (c||a.i-b.i)*dir;});
  return list;
}
const baseRenderList=window.renderList;
window.renderList=function(){
  const list=visibleTracks();$('trackList').replaceChildren();
  for(const{t,i}of list){
    const r=recFor(t),fav=favs.has(t.id),plays=histFor(t.id).length,recent=history.length&&history[history.length-1].id===t.id;
    const row=h('button',{class:'track-row'+(app.track.id===t.id?' selected':''),'aria-pressed':app.track.id===t.id?'true':'false','data-track':t.id,
      'aria-label':`${String(i+1).padStart(2,'0')} ${t.title} ${t.genre}${r?` 自己ベスト ${r.score}点 精度${r.accuracy.toFixed(1)}%`:' 未プレイ'}${fav?' お気に入り':''}`});
    const thumb=h('span',{class:'track-thumb'+(t.cover?' has-cover':'')});if(t.cover)thumb.style.backgroundImage=`url("${t.cover}")`;
    const badge=r?.fullCombo?'FC':r?.cleared?'CLEAR':r?'PLAY':'';
    row.append(h('span',{class:'row-index',text:String(i+1).padStart(2,'0')}),thumb,
      h('span',{class:'track-meta'},h('strong',{text:t.title}),h('small',{text:`${t.genre} / 約${t.bpm} BPM / ${fmt(t.duration)}`}),
        h('span',{class:'plus-row-stats'},r?h('b',{class:'plus-medal '+(r.fullCombo?'fc':r.cleared?'clear':''),text:`${badge} ${r.accuracy.toFixed(1)}%`}):h('b',{class:'plus-medal',text:'未プレイ'}),plays?h('i',{text:`${plays}回`}):null,recent?h('i',{class:'plus-recent',text:'● 直前'}):null)),
      h('span',{class:'plus-fav'+(fav?' on':''),role:'button',tabindex:'-1','aria-label':fav?'お気に入りから外す':'お気に入りに追加',text:fav?'★':'☆','data-fav':t.id}),
      h('span',{class:'row-arrow',text:'↗'}));
    row.addEventListener('click',e=>{if(e.target.closest('[data-fav]')){e.stopPropagation();toggleFav(t.id);return;}stopPreview();app.track=t;app.lyricIndex=-1;renderSelection();});
    $('trackList').append(row);
  }
  $('noTracks').hidden=list.length>0;
  countLine.textContent=`${list.length} / ${tracks.length} 曲を表示${favs.size?` · お気に入り ${favs.size}曲`:''}`;
  clearSearch.hidden=!search.value;
  dirBtn.textContent=P.sortDir===-1?'↓ 降順':'↑ 昇順';
  const sel=$('trackList').querySelector('.selected'),box=$('trackList');if(sel&&box.scrollHeight>box.clientHeight+4){const b=box.getBoundingClientRect(),r=sel.getBoundingClientRect();if(r.top<b.top||r.bottom>b.bottom)box.scrollTop+=r.top-b.top-b.height/2+r.height/2;}
};
search.removeEventListener('input',baseRenderList);search.addEventListener('input',()=>{ui.search=search.value;write(KEY.ui,ui);renderList();});
clearSearch.addEventListener('click',()=>{search.value='';ui.search='';write(KEY.ui,ui);renderList();search.focus();});
search.addEventListener('keydown',e=>{if(e.key==='Escape'&&search.value){e.preventDefault();e.stopPropagation();clearSearch.click();}});
sortSel.addEventListener('change',()=>{P.sort=sortSel.value;saveP();renderList();});
dirBtn.addEventListener('click',()=>{P.sortDir=P.sortDir===-1?1:-1;saveP();renderList();});
filterSel.addEventListener('change',()=>{P.filter=filterSel.value;saveP();renderList();});
genreSel.addEventListener('change',()=>{P.genre=genreSel.value;saveP();renderList();});
densityBtn.addEventListener('click',()=>{P.dense=!P.dense;saveP();document.body.classList.toggle('plus-dense',P.dense);});
function selectTrack(t){if(!t)return;stopPreview();app.track=t;app.lyricIndex=-1;renderSelection();}
randomBtn.addEventListener('click',()=>{const l=visibleTracks();if(!l.length)return;let pick=l[Math.floor(Math.random()*l.length)].t;if(l.length>1&&pick.id===app.track.id)pick=l[(l.findIndex(x=>x.t.id===pick.id)+1)%l.length].t;selectTrack(pick);toast(`ランダム選曲: ${pick.title}`);});
unclearedBtn.addEventListener('click',()=>{const l=tracks.filter(t=>!recFor(t)?.cleared);if(!l.length){toast('この条件の曲はすべてクリア済みです。');return;}const pick=l[Math.floor(Math.random()*l.length)];selectTrack(pick);toast(`未クリアからおまかせ: ${pick.title}`);});
function step(d){const l=visibleTracks();if(!l.length)return;const i=l.findIndex(x=>x.t.id===app.track.id);selectTrack(l[(i<0?0:(i+d+l.length)%l.length)].t);}
function toggleFav(id){if(favs.has(id))favs.delete(id);else favs.add(id);write(KEY.favs,[...favs]);renderSelection();const t=tracks.find(x=>x.id===id);toast(favs.has(id)?`☆ お気に入りに追加: ${t?.title}`:`お気に入りから外しました: ${t?.title}`);}

/* detail panel additions */
const detail=document.querySelector('.track-detail'),navRow=h('div',{class:'plus-nav-row'});
const prevBtn=h('button',{id:'plusPrev',class:'plus-chip',type:'button',text:'‹ 前の曲','aria-label':'前の曲'}),nextBtn=h('button',{id:'plusNext',class:'plus-chip',type:'button',text:'次の曲 ›','aria-label':'次の曲'}),favBtn=h('button',{id:'plusFavDetail',class:'plus-chip',type:'button'});
navRow.append(prevBtn,favBtn,nextBtn);document.querySelector('.detail-title').after(navRow);
prevBtn.addEventListener('click',()=>step(-1));nextBtn.addEventListener('click',()=>step(1));favBtn.addEventListener('click',()=>toggleFav(app.track.id));
const facts=h('div',{id:'plusFacts',class:'plus-facts'});document.querySelector('.track-specs').after(facts);
const settingsSummary=h('p',{id:'plusSummary',class:'plus-summary'});$('timingHint').after(settingsSummary);
reg('詳細','現在のプレイ設定の要約(速度・判定調整・MIRROR)');
const speedRow=h('div',{class:'plus-speed-row',role:'group','aria-label':'ノーツ速度のプリセット'},h('span',{text:'ノーツ速度'}),...[.8,1,1.4,2].map(v=>h('button',{class:'plus-chip','data-speed':v,type:'button',text:v.toFixed(1)+'×'})));
settingsSummary.after(speedRow);[.8,1,1.4,2].forEach(v=>reg('詳細',`ノーツ速度プリセット ${v.toFixed(1)}×`));
speedRow.addEventListener('click',e=>{const b=e.target.closest('[data-speed]');if(!b)return;preferences.speed=Number(b.dataset.speed);save('pulse-settings-v2',preferences);renderSettings();renderSelection();toast(`ノーツ速度 ${preferences.speed.toFixed(2)}×`);});
const jacketZoom=h('button',{id:'plusJacketZoom',class:'plus-chip plus-jacket-zoom',type:'button',text:'⤢ ジャケットを大きく','aria-label':'ジャケットを拡大表示'});$('jacket').after(jacketZoom);reg('詳細','ジャケットの拡大表示');
const copyInfo=h('button',{id:'plusCopyInfo',class:'plus-chip',type:'button',text:'⎘ 曲情報をコピー'});document.querySelector('.detail-actions').append(copyInfo);reg('詳細','曲情報をコピー');
document.querySelectorAll('[data-difficulty]').forEach(b=>{const t=Core.TIMING[b.dataset.difficulty];b.title=`判定幅 PERFECT ±${Math.round(t.perfect*1000)} / GREAT ±${Math.round(t.great*1000)} / GOOD ±${Math.round(t.good*1000)} ms`;b.append(h('i',{class:'plus-diff-notes'}));});
reg('詳細','難易度ボタンに判定幅のヒント');
['EASY','NORMAL','EXPERT'].forEach(d=>reg('詳細',`${d}の推定Lv(ノーツ密度から算出)`));
jacketZoom.addEventListener('click',()=>{const d=modal('plusJacketDialog','ジャケット',h('div',{class:'plus-big-jacket',style:app.track.cover?`background-image:url("${app.track.cover}")`:''},app.track.cover?null:h('strong',{text:app.track.title})),h('p',{class:'muted',text:`${app.track.title} / ${app.track.genre}`}));d.showModal();});
copyInfo.addEventListener('click',()=>{const i=chartInfo(app.track);copyText(`${app.track.title} / ${app.track.genre} / 約${app.track.bpm}BPM / ${fmt(app.track.duration)} / ${difficultyNames[app.difficulty]} ${app.lanes}KEY ${i.count}ノーツ`,'曲情報をコピーしました。');});

function renderPlusDetail(){
  const t=app.track,info=chartInfo(t),r=recFor(t),plays=histFor(t.id,app.lanes,app.difficulty),all=histFor(t.id);
  favBtn.textContent=favs.has(t.id)?'★ お気に入り':'☆ お気に入り';favBtn.setAttribute('aria-pressed',favs.has(t.id)?'true':'false');
  const last=plays[plays.length-1],time=all.reduce((s,x)=>s+(x.seconds||0),0),nr=r?nextRank(r.accuracy):null;
  facts.replaceChildren(
    fact('密度',info.nps.toFixed(2)+' /秒'),fact('長押し',info.holds),fact('同時押し',info.chords),fact('最大密度',info.peak.toFixed(1)+' /秒'),
    fact('ベストランク',r?rankOf(r.accuracy):'—'),fact('次のランク',nr?`${nr[1]} まで ${nr[0]}%`:r?'最高ランク':'—'),
    fact('前回',last?new Date(last.date).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'—'),fact('プレイ回数',plays.length+'回'),fact('合計時間',fmtLong(time)));
  document.querySelectorAll('[data-difficulty]').forEach(b=>{const i=chartInfo(t,b.dataset.difficulty);b.querySelector('.plus-diff-notes').textContent=`${i.count}ノーツ · 推定Lv${i.level}`;});
  settingsSummary.textContent=`速度 ${Number(preferences.speed).toFixed(2)}× · 判定 ${preferences.offset>0?'+':''}${preferences.offset}ms · 表示 ${preferences.visualOffset>0?'+':''}${preferences.visualOffset}ms${preferences.mirror?' · MIRROR':''}${P.sudden?` · SUDDEN ${P.sudden}%`:''}${P.hidden?` · HIDDEN ${P.hidden}%`:''}${P.challenge!=='off'?' · '+CHALLENGES[P.challenge]:''}`;
  speedRow.querySelectorAll('[data-speed]').forEach(b=>b.classList.toggle('active',Math.abs(Number(b.dataset.speed)-preferences.speed)<.001));
  ui.track=t.id;ui.difficulty=app.difficulty;write(KEY.ui,ui);
}
function fact(label,value){return h('div',{},h('small',{text:label}),h('strong',{text:String(value)}));}
function fmtLong(s){s=Math.round(s);const hh=Math.floor(s/3600),mm=Math.floor(s%3600/60);return hh?`${hh}時間${mm}分`:`${mm}分${s%60}秒`;}
window.addEventListener('pulse:selection',renderPlusDetail);

/* restore last selection */
{const t=tracks.find(x=>x.id===ui.track);if(t)app.track=t;if(['easy','normal','hard'].includes(ui.difficulty))app.difficulty=ui.difficulty;}

/* keyboard on the select screen */
function selectKeys(e){
  if(app.screen!=='select'||document.querySelector('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey)return;
  const typing=['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName);
  if(e.key==='/'&&!typing){e.preventDefault();search.focus();search.select();return;}
  if(typing)return;
  const onButton=e.target.tagName==='BUTTON'&&!e.target.classList.contains('track-row');
  const map={ArrowUp:()=>step(-1),ArrowDown:()=>step(1),Home:()=>{const l=visibleTracks();if(l.length)selectTrack(l[0].t);},End:()=>{const l=visibleTracks();if(l.length)selectTrack(l[l.length-1].t);},
    '1':()=>setDiff('easy'),'2':()=>setDiff('normal'),'3':()=>setDiff('hard'),'4':()=>setLanes(4),'6':()=>setLanes(6),'8':()=>setLanes(8),
    p:()=>$('previewButton').click(),P:()=>$('previewButton').click(),l:()=>$('lyricsButton').click(),L:()=>$('lyricsButton').click(),f:()=>toggleFav(app.track.id),F:()=>toggleFav(app.track.id),
    ',':()=>$('settingsDialog').showModal(),'?':()=>openShortcuts()};
  if(e.key==='Enter'&&!onButton&&!e.target.classList.contains('track-row')){e.preventDefault();if(e.shiftKey)$('demoButton').click();else $('startButton').click();return;}
  if(map[e.key]){e.preventDefault();map[e.key]();}
}
document.addEventListener('keydown',selectKeys);
function setDiff(d){app.difficulty=d;renderSelection();}
function setLanes(n){if(app.state==='loading')return;document.querySelector(`[data-lanes="${n}"]`)?.click();}

/* =====================================================================
   2. プレイ中のHUD
   ===================================================================== */
['ライブ FAST 数','ライブ SLOW 数','現在のランク予測','残りノーツ数','進行率(%)','自己ベストとのペース差','このまま全PERFECTの到達スコア','現在のコンボを大きく表示'].forEach(t=>reg('HUD',t));
[25,50,100,250,500].forEach(n=>reg('HUD',`${n}コンボの節目表示`));
['MISS直後の赤い縁の点滅','連続MISSの警告','ノーミス継続中の表示','CLEAR LINE(70%)到達の表示','PERFECT率の表示','平均ズレ(ms)のリアルタイム表示','ズレのミニ分布','HUDの表示ON/OFF','HUDの位置(左/右)','HUDの不透明度'].forEach(t=>reg('HUD',t));
const field=$('field');
const hud=h('div',{id:'plusHud',class:'plus-hud','aria-hidden':'true'});
const hudRows={};for(const[k,label]of [['fast','FAST'],['slow','SLOW'],['rank','RANK'],['left','LEFT'],['progress','PROG'],['pace','PACE'],['max','MAX'],['perfect','PERF%'],['mean','MEAN']]){const v=h('b');hudRows[k]=v;hud.append(h('div',{class:'plus-hud-row','data-k':k},h('small',{text:label}),v));}
const mini=h('canvas',{id:'plusMiniHist',class:'plus-mini',width:120,height:28});hud.append(mini);
const comboBig=h('div',{id:'plusCombo',class:'plus-combo','aria-hidden':'true'});
const milestone=h('div',{id:'plusMilestone',class:'plus-milestone','aria-hidden':'true'});
const missFlash=h('div',{id:'plusMissFlash',class:'plus-miss-flash','aria-hidden':'true'});
const status=h('div',{id:'plusStatus',class:'plus-status','aria-hidden':'true'});
const telop=h('div',{id:'plusTelop',class:'plus-telop','aria-hidden':'true'});
const lastNotes=h('div',{id:'plusLastNotes',class:'plus-last','aria-hidden':'true'});
const sudden=h('div',{id:'plusSudden',class:'plus-cover top','aria-hidden':'true'}),hiddenCover=h('div',{id:'plusHidden',class:'plus-cover bottom','aria-hidden':'true'});
const fpsBox=h('div',{id:'plusFps',class:'plus-fps','aria-hidden':'true'});
const clockBox=h('div',{id:'plusClock',class:'plus-clock','aria-hidden':'true'});
const kpsBox=h('div',{id:'plusKps',class:'plus-kps','aria-hidden':'true'});
field.append(sudden,hiddenCover,hud,comboBig,milestone,missFlash,status,telop,lastNotes,fpsBox,clockBox,kpsBox);
reg('HUD','現在時刻の表示');reg('HUD','経過時間の表示');reg('HUD','判定内訳のミニバー');
reg('演出','曲の冒頭に曲名テロップ');reg('演出','最後の10ノーツ表示');reg('演出','自己ベスト更新ペースで発光');reg('演出','CLEAR LINE越えの演出');reg('演出','曲ごとに背景の色相を変える');
reg('入力','総打鍵数の表示');reg('入力','打鍵数/秒(KPS)の表示');reg('入力','最大KPSの表示');
const judgeBar=h('div',{id:'plusJudgeBar',class:'plus-judgebar','aria-hidden':'true'},h('i',{class:'p'}),h('i',{class:'g'}),h('i',{class:'o'}),h('i',{class:'m'}));hud.append(judgeBar);
const live={deltas:new Map(),missRun:0,maxMissRun:0,perfectRun:0,maxPerfectRun:0,cleared:false,lastCombo:0,keys:0,keyTimes:[],maxKps:0,started:0,announced:0};
function resetLive(){live.deltas=new Map();live.missRun=0;live.maxMissRun=0;live.perfectRun=0;live.maxPerfectRun=0;live.cleared=false;live.lastCombo=0;live.keys=0;live.keyTimes=[];live.maxKps=0;live.started=performance.now();live.paceGlow=false;}
const baseFeedback=window.feedback;
window.feedback=function(e,head=false){
  if(!head&&e?.note){live.deltas.set(e.note.id,{grade:e.grade,delta:e.delta,lane:e.note.lane,time:e.note.time,hold:e.note.end>e.note.time+.01});
    if(e.grade==='miss'){live.missRun++;live.maxMissRun=Math.max(live.maxMissRun,live.missRun);live.perfectRun=0;flashMiss();}else{live.missRun=0;if(e.grade==='perfect'){live.perfectRun++;live.maxPerfectRun=Math.max(live.maxPerfectRun,live.perfectRun);}else live.perfectRun=0;}
    const c=e.combo||0;for(const m of [25,50,100,250,500])if(c===m)showMilestone(`${m} COMBO`);
    if(P.announce&&!app.auto&&performance.now()-live.announced>600){live.announced=performance.now();announce(e.grade==='miss'?'ミス':e.grade==='perfect'?'パーフェクト':e.grade==='great'?'グレート':'グッド');}
    if(P.vibrate&&!app.auto&&e.grade!=='miss'&&navigator.vibrate)try{navigator.vibrate(clamp(Number(P.vibrateStrength)||15,5,60));}catch{}
  }
  return baseFeedback(e,head);
};
function flashMiss(){missFlash.classList.remove('on');void missFlash.offsetWidth;missFlash.classList.add('on');}
function showMilestone(text){if(P.reduce)return;milestone.textContent=text;milestone.classList.remove('on');void milestone.offsetWidth;milestone.classList.add('on');}
function drawMini(g){const c=mini.getContext('2d'),w=c.canvas.width,hh=c.canvas.height;c.clearRect(0,0,w,hh);const e=g.errors.slice(-120);if(!e.length)return;const range=(g.timing.good||.11)*1000,bins=new Array(24).fill(0);for(const v of e)bins[clamp(Math.floor((v+range)/(2*range)*24),0,23)]++;const m=Math.max(...bins);bins.forEach((b,i)=>{const bh=b/m*(hh-4);c.fillStyle=Math.abs(i-11.5)<3?'#d6fa70':'#ad9aff';c.fillRect(i*5,hh-bh,4,bh);});c.fillStyle='#fff8';c.fillRect(w/2,0,1,hh);}
let lastHud=0,frames=0,fpsAt=performance.now();
function hudTick(){
  requestAnimationFrame(hudTick);
  const now=performance.now();frames++;if(now-fpsAt>=500){fpsBox.textContent=`${Math.round(frames*1000/(now-fpsAt))} FPS`;frames=0;fpsAt=now;}
  if(app.screen!=='play'||!app.game)return;
  const g=app.game,t=clock();
  fieldLayout();
  if(now-lastHud<90)return;lastHud=now;
  const fast=g.errors.filter(v=>v<-15).length,slow=g.errors.filter(v=>v>15).length,left=g.notes.length-g.judged;
  hudRows.fast.textContent=fast;hudRows.slow.textContent=slow;hudRows.rank.textContent=g.judged?rankOf(g.accuracy):'—';hudRows.left.textContent=left;
  const total=(app.run?.end||app.track.duration)-(app.run?.start||0),prog=clamp((t-(app.readyUntil||Core.LEAD))/Math.max(1,total)*100,0,100);hudRows.progress.textContent=prog.toFixed(0)+'%';
  const best=app.run?.mode==='normal'?(records[recordKey()]?.score||0):0,expect=g.notes.length?Math.round(g.earned/Math.max(1,g.judged)*1e6*(g.judged/g.notes.length)):0;
  const bestPace=best*(g.judged/Math.max(1,g.notes.length));hudRows.pace.textContent=best?((g.score-bestPace>=0?'+':'')+Math.round(g.score-bestPace).toLocaleString()):'—';
  hudRows.max.textContent=Math.round((g.earned+left)/Math.max(1,g.notes.length)*1e6).toLocaleString();
  hudRows.perfect.textContent=g.judged?(g.counts.perfect/g.judged*100).toFixed(1):'—';
  hudRows.mean.textContent=g.errors.length?(g.errors.reduce((a,b)=>a+b,0)/g.errors.length).toFixed(1):'—';
  const n=Math.max(1,g.judged),seg=judgeBar.children;seg[0].style.flex=g.counts.perfect/n;seg[1].style.flex=g.counts.great/n;seg[2].style.flex=g.counts.good/n;seg[3].style.flex=g.counts.miss/n;
  drawMini(g);
  comboBig.textContent=g.combo>=10?g.combo:'';comboBig.classList.toggle('hot',g.combo>=100);
  let s='';if(live.missRun>=3)s=`⚠ MISS ${live.missRun}連続 — 落ち着いて`;else if(g.counts.miss===0&&g.judged>20)s='NO MISS 継続中';
  if(!live.cleared&&g.groove>=70&&g.judged>10&&app.run?.mode==='normal'){live.cleared=true;if(P.clearFx){showMilestone('CLEAR LINE 到達');}}
  status.textContent=s;status.classList.toggle('warn',live.missRun>=3);
  lastNotes.textContent=P.lastNotes&&left>0&&left<=10?`LAST ${left}`:'';
  const pace=best&&g.judged>30&&g.score>=bestPace*1.0005;if(pace!==live.paceGlow){live.paceGlow=pace;field.classList.toggle('plus-pace',!!pace&&P.paceGlow&&!P.reduce);}
  const elapsed=Math.max(0,t-(app.readyUntil||Core.LEAD))/(app.rate||1);
  clockBox.textContent=[P.clock?new Date().toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'}):null,P.elapsed?'経過 '+fmt(elapsed):null].filter(Boolean).join(' · ');
  const cut=now-1000;live.keyTimes=live.keyTimes.filter(x=>x>cut);live.maxKps=Math.max(live.maxKps,live.keyTimes.length);kpsBox.textContent=`打鍵 ${live.keys} · ${live.keyTimes.length} KPS · 最大 ${live.maxKps}`;
  challengeTick(g);
}
requestAnimationFrame(hudTick);
function fieldLayout(){const pads=$('pads').clientHeight,fh=field.clientHeight,lane=Math.max(0,fh-pads-17);sudden.style.height=(lane*P.sudden/100)+'px';hiddenCover.style.bottom=(pads+17)+'px';hiddenCover.style.height=(lane*P.hidden/100)+'px';}
function countKey(){if(app.screen!=='play'||app.state!=='playing'||app.auto)return;live.keys++;live.keyTimes.push(performance.now());}
document.addEventListener('keydown',e=>{if(!e.repeat&&keyCodes.includes(e.code))countKey();},true);
$('pads').addEventListener('pointerdown',e=>{countKey();if(P.reduce)return;const pad=e.target.closest('button');if(!pad)return;const rip=h('span',{class:'plus-ripple'});const r=pad.getBoundingClientRect();rip.style.left=(e.clientX-r.left)+'px';rip.style.top=(e.clientY-r.top)+'px';pad.append(rip);setTimeout(()=>rip.remove(),450);},true);
reg('入力','パッドを押した位置に波紋');

/* lane cover and in-play adjustments */
reg('レーン','SUDDEN(奥側を隠すカバー)');reg('レーン','HIDDEN(手前側を隠すカバー)');reg('レーン','SUDDENの量を保存');reg('レーン','HIDDENの量を保存');reg('レーン','プレイ中に [ ] でカバー調整');reg('プレイ中','+キーでノーツを速く');reg('プレイ中','−キーでノーツを遅く');reg('プレイ中','速度変更を画面に通知');
document.addEventListener('keydown',e=>{
  if(app.screen!=='play'||document.querySelector('dialog[open]')||keyCodes.includes(e.code))return;
  if(e.code==='Equal'||e.code==='NumpadAdd'||e.code==='Minus'||e.code==='NumpadSubtract'){e.preventDefault();const up=e.code==='Equal'||e.code==='NumpadAdd';preferences.speed=clamp(Math.round((preferences.speed+(up?.05:-.05))*100)/100,.6,2.4);save('pulse-settings-v2',preferences);renderSettings();toast(`ノーツ速度 ${preferences.speed.toFixed(2)}×`);}
  else if(e.code==='BracketRight'||e.code==='BracketLeft'){e.preventDefault();P.sudden=clamp(P.sudden+(e.code==='BracketRight'?5:-5),0,60);saveP();toast(`SUDDEN ${P.sudden}%`);}
  else if(e.code==='KeyM'){e.preventDefault();toggleMute();}
  else if(app.state==='paused'&&e.code==='KeyR'){e.preventDefault();$('restartButton').click();}
  else if(app.state==='paused'&&e.code==='KeyQ'){e.preventDefault();$('quitButton').click();}
});
reg('音','Mキーで楽曲をミュート');
let muted=false;function toggleMute(){if(!app.musicGain)return;muted=!muted;app.musicGain.gain.value=muted?0:preferences.musicVolume/100*.85;toast(muted?'楽曲をミュートしました(Mで戻す)':'ミュートを解除しました');}

/* =====================================================================
   3. 一時停止・カウントダウン
   ===================================================================== */
['一時停止画面に現在の成績','一時停止画面に曲の進行位置','再開前のカウント秒数を選べる','一時停止中にRで最初から','一時停止中にQで選曲へ','再開カウントのティック音'].forEach(t=>reg('一時停止',t));
const pauseInfo=h('div',{id:'plusPauseInfo',class:'plus-pause-info'});$('pauseOverlay').querySelector('p').after(pauseInfo);
const pauseHint=h('p',{class:'plus-key-hint',text:'Space 再開 · R 最初から · Q 選曲へ'});$('quitButton').after(pauseHint);
const basePause=window.pause;
window.pause=async function(){await basePause();if(app.state==='paused'&&app.game){const g=app.game,t=clock();const total=(app.run?.end||app.track.duration)-(app.run?.start||0);pauseInfo.innerHTML=`<span>SCORE <b>${String(g.score).padStart(7,'0')}</b></span><span>精度 <b>${g.accuracy.toFixed(2)}%</b></span><span>COMBO <b>${g.combo}</b></span><span>進行 <b>${clamp((t-(app.readyUntil||Core.LEAD))/Math.max(1,total)*100,0,100).toFixed(0)}%</b> (${fmt(Math.max(0,t-(app.readyUntil||Core.LEAD))/(app.rate||1))})</span>`;}};
const baseResume=window.resume;
window.resume=async function(){
  if(app.state!=='paused')return;
  const sec=clamp(Number(P.countdownSec)||3,1,5);if(sec===1)return baseResume();
  const token=app.token;app.state='resuming';$('pauseOverlay').hidden=true;$('countdown').hidden=false;$('countdown').querySelector('small').textContent='BACK TO THE ORBIT';
  for(let i=sec;i>=1;i--){if(token!==app.token||app.state!=='resuming')return;$('countdownNumber').textContent=i;tick(i===1?880:660);await new Promise(r=>setTimeout(r,600));}
  if(token!==app.token||app.state!=='resuming')return;try{await app.context.resume();if(token!==app.token||app.state!=='resuming')return;app.state='playing';$('countdown').hidden=true;}catch{app.state='paused';$('pauseOverlay').hidden=false;}
};
$('resumeButton').removeEventListener('click',baseResume);$('resumeButton').addEventListener('click',()=>window.resume());
function tick(freq){if(!P.countdownTick)return;try{const ac=new (window.AudioContext||window.webkitAudioContext)(),o=ac.createOscillator(),g=ac.createGain();o.frequency.value=freq;g.gain.setValueAtTime(.12,ac.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+.12);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+.13);setTimeout(()=>ac.close(),300);}catch{}}

/* =====================================================================
   4. 入力(キー割り当て・ゲームパッド・振動)
   ===================================================================== */
reg('入力','4レーンのキー割り当て変更');reg('入力','6レーンのキー割り当て変更');reg('入力','8レーンのキー割り当て変更');reg('入力','キー割り当てプリセット: 標準');reg('入力','キー割り当てプリセット: 矢印キー(4レーン)/ホームポジション');reg('入力','キー割り当てを初期値へ');reg('入力','同じキーの重複を検出して警告');
reg('入力','ゲームパッドの接続を検出');reg('入力','ゲームパッドのボタンでレーン入力');reg('入力','ゲームパッドの十字キー・肩ボタン対応');reg('入力','ゲームパッドのSTARTで一時停止');reg('入力','ヒット時の振動(対応端末)');reg('入力','振動の強さ');reg('入力','ダブルタップによる拡大を防止');
const defaultLayouts={4:[...keyLayouts[4]],6:[...keyLayouts[6]],8:[...keyLayouts[8]]};
const PRESETS={standard:defaultLayouts,arrows:{4:['ArrowLeft','ArrowDown','ArrowUp','ArrowRight'],6:['KeyS','KeyD','KeyF','KeyJ','KeyK','KeyL'],8:['KeyA','KeyS','KeyD','KeyF','KeyJ','KeyK','KeyL','Semicolon']}};
const keyLabel=c=>({Semicolon:';',Comma:',',Period:'.',Slash:'/',Space:'␣',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Quote:"'",BracketLeft:'[',BracketRight:']',Backslash:'\\',Minus:'-',Equal:'='}[c]||c.replace(/^Key|^Digit|^Numpad/,''));
function applyKeys(){const saved=read(KEY.keys,{});for(const n of [4,6,8]){const s=saved[n];keyLayouts[n]=Array.isArray(s)&&s.length===n&&new Set(s).size===n?[...s]:[...defaultLayouts[n]];}}
applyKeys();
const baseRenderPads=window.renderPads;
window.renderPads=function(){baseRenderPads();keyLabels=keyCodes.map(keyLabel);padNodes.forEach((p,i)=>{p.innerHTML=`<span class="plus-pad-key">${esc(keyLabels[i])}</span><small>${i+1}</small>`;p.setAttribute('aria-label',`レーン${i+1} ${keyLabels[i]}`);});applyPalette();document.querySelector('.device-note').textContent=`PC / ${keyLabels.join(' ')} · iPhone・iPad / ${app.lanes}パッドをタッチ · ゲームパッド対応`;};
function keyEditor(){
  const box=h('div',{class:'plus-keys'});
  const render=()=>{box.replaceChildren();const saved=read(KEY.keys,{});for(const n of [4,6,8]){const row=h('div',{class:'plus-key-row'},h('b',{text:n+'レーン'}));keyLayouts[n].forEach((code,i)=>{const b=h('button',{type:'button',class:'plus-keycap','data-n':n,'data-i':i,text:keyLabel(code),'aria-label':`${n}レーンのレーン${i+1}: ${keyLabel(code)}。押してから新しいキーを入力`});b.addEventListener('click',()=>{b.textContent='…';b.classList.add('wait');const on=e=>{e.preventDefault();e.stopPropagation();document.removeEventListener('keydown',on,true);if(e.code==='Escape'){render();return;}const s=read(KEY.keys,{});const arr=[...keyLayouts[n]];const dup=arr.indexOf(e.code);if(dup>=0&&dup!==i){arr[dup]=arr[i];toast(`${keyLabel(e.code)} はレーン${dup+1}と入れ替えました。`);}arr[i]=e.code;s[n]=arr;write(KEY.keys,s);applyKeys();renderPads();render();};document.addEventListener('keydown',on,true);});row.append(b);});box.append(row);}
    box.append(h('div',{class:'plus-row'},h('button',{type:'button',class:'plus-chip',text:'プリセット: 標準',onclick:()=>{write(KEY.keys,{});applyKeys();renderPads();render();toast('キー割り当てを標準に戻しました。');}}),h('button',{type:'button',class:'plus-chip',text:'プリセット: 矢印キー',onclick:()=>{write(KEY.keys,{4:PRESETS.arrows[4]});applyKeys();renderPads();render();toast('4レーンを ← ↓ ↑ → に設定しました。');}})));};
  render();return box;}
/* gamepad */
const padState={connected:false,prev:[]};
const PAD_BUTTONS={4:[14,13,12,15],6:[14,13,12,2,0,1],8:[14,13,12,15,2,0,1,3],extra:[4,5,6,7]};
window.addEventListener('gamepadconnected',e=>{padState.connected=true;toast(`ゲームパッドを検出: ${e.gamepad.id.slice(0,40)}`);});
window.addEventListener('gamepaddisconnected',()=>{padState.connected=false;toast('ゲームパッドが外れました。');for(let l=0;l<8;l++)if(app.inputs[l].has('gamepad'))inputUp(l,'gamepad');});
function pollPad(){requestAnimationFrame(pollPad);if(!padState.connected||!navigator.getGamepads)return;const gp=[...navigator.getGamepads()].find(Boolean);if(!gp)return;const pressed=gp.buttons.map(b=>b.pressed||b.value>.5);
  if(app.screen==='play'){const map=PAD_BUTTONS[app.lanes]||PAD_BUTTONS[8];map.forEach((btn,lane)=>{if(pressed[btn]&&!padState.prev[btn])inputDown(lane,'gamepad');if(!pressed[btn]&&padState.prev[btn])inputUp(lane,'gamepad');});
    PAD_BUTTONS.extra.forEach((btn,k)=>{const lane=app.lanes===4?[0,3,0,3][k]:[0,app.lanes-1,1,app.lanes-2][k];if(pressed[btn]&&!padState.prev[btn])inputDown(lane,'gpx'+btn);if(!pressed[btn]&&padState.prev[btn])inputUp(lane,'gpx'+btn);});
    if(pressed[9]&&!padState.prev[9])(app.state==='paused'?resume():pause());}
  else if(app.screen==='select'){if(pressed[13]&&!padState.prev[13])step(1);if(pressed[12]&&!padState.prev[12])step(-1);if(pressed[0]&&!padState.prev[0])$('startButton').click();}
  else if(app.screen==='result'){if(pressed[0]&&!padState.prev[0])$('retryButton').click();if(pressed[1]&&!padState.prev[1])$('resultHomeButton').click();}
  padState.prev=pressed;}
requestAnimationFrame(pollPad);
reg('入力','ゲームパッドで選曲(十字キー・A)');reg('入力','ゲームパッドで結果画面を操作');
document.addEventListener('dblclick',e=>{if(e.target.closest('#pads,#field'))e.preventDefault();},{passive:false});

/* =====================================================================
   5. タイミング調整
   ===================================================================== */
reg('タイミング','タップで計る判定調整ウィザード');reg('タイミング','ウィザードの結果を判定調整に適用');reg('タイミング','直前のプレイの平均ズレから推奨値を提案');reg('タイミング','推奨値をワンタップで適用');
const SLIDERS=['fxIntensity','speed','musicVolume','hitVolume','dim','offset','visualOffset'];
const SLIDER_NAMES={fxIntensity:'光の演出の強さ',speed:'ノーツ速度',musicVolume:'楽曲の音量',hitVolume:'成功音の音量',dim:'背景の暗さ',offset:'判定タイミング',visualOffset:'表示タイミング'};
const ORIGINAL_DEFAULTS={speed:1,musicVolume:65,hitVolume:40,dim:70,offset:0,visualOffset:0,fxIntensity:85};
for(const name of SLIDERS){reg('設定',`${SLIDER_NAMES[name]}の−/＋微調整ボタン`);}
for(const name of SLIDERS){reg('設定',`${SLIDER_NAMES[name]}を個別に初期値へ`);}
for(const name of SLIDERS){const input=$(name),label=input.closest('label');const stepv=Number(input.step)||1;const mk=(txt,d)=>h('button',{type:'button',class:'plus-step',text:txt,'aria-label':`${SLIDER_NAMES[name]}を${d>0?'上げる':'下げる'}`,onclick:e=>{e.preventDefault();input.value=clamp(Number(input.value)+d*stepv,Number(input.min),Number(input.max));input.dispatchEvent(new Event('input',{bubbles:true}));}});
  const reset=h('button',{type:'button',class:'plus-step reset',text:'↺','aria-label':`${SLIDER_NAMES[name]}を初期値へ`,title:'初期値へ',onclick:e=>{e.preventDefault();input.value=ORIGINAL_DEFAULTS[name];input.dispatchEvent(new Event('input',{bubbles:true}));}});
  input.after(h('span',{class:'plus-steps'},mk('−',-1),mk('＋',1),reset));}
reg('設定','成功音の試聴ボタン');
$('hitVolume').closest('label').append(h('button',{type:'button',class:'plus-chip',text:'♪ 成功音を試聴',onclick:e=>{e.preventDefault();previewHit();}}));
function previewHit(){try{const ac=new (window.AudioContext||window.webkitAudioContext)(),g=ac.createGain();g.gain.value=preferences.hitVolume/100*.35;g.connect(ac.destination);playHit(ac,g,ac.currentTime+.02,0,'perfect',false);setTimeout(()=>ac.close(),400);}catch{}}
function calibrate(){
  const bpm=100,beat=60/bpm,count=12;let ac=null,start=0,taps=[];
  const info=h('p',{class:'plus-calib-text',text:'「開始」を押すと一定の間隔で音が鳴ります。音に合わせて下のボタン(またはSpace)を12回押してください。'});
  const tapBtn=h('button',{type:'button',class:'primary plus-tap',text:'TAP',disabled:true});
  const result=h('p',{class:'plus-calib-result'});
  const apply=h('button',{type:'button',class:'secondary',text:'この値を判定調整に適用',hidden:true});
  const begin=h('button',{type:'button',class:'secondary',text:'開始'});
  const d=modal('plusCalibDialog','判定調整ウィザード',info,begin,tapBtn,result,apply);
  let suggested=0;
  const tap=()=>{if(!ac)return;const t=ac.currentTime-start;taps.push(t);tapBtn.textContent=`TAP ${taps.length}/${count}`;if(taps.length>=count)done();};
  const key=e=>{if(e.code==='Space'&&d.open){e.preventDefault();tap();}};
  begin.addEventListener('click',()=>{try{ac=new (window.AudioContext||window.webkitAudioContext)();}catch{toast('音を鳴らせませんでした。');return;}taps=[];start=ac.currentTime+.6;for(let i=0;i<count+4;i++){const o=ac.createOscillator(),g=ac.createGain(),at=start+i*beat;o.frequency.value=i%4?880:1320;g.gain.setValueAtTime(.2,at);g.gain.exponentialRampToValueAtTime(.0001,at+.06);o.connect(g);g.connect(ac.destination);o.start(at);o.stop(at+.07);}tapBtn.disabled=false;tapBtn.textContent='TAP 0/'+count;begin.disabled=true;result.textContent='';});
  tapBtn.addEventListener('pointerdown',e=>{e.preventDefault();tap();});document.addEventListener('keydown',key);
  function done(){const errs=taps.map(t=>{const k=Math.round(t/beat);return(t-k*beat)*1000;}).sort((a,b)=>a-b);const mid=errs.slice(2,-2);const avg=mid.reduce((a,b)=>a+b,0)/mid.length;suggested=clamp(Math.round(avg/5)*5,-250,250);result.textContent=`平均のズレ ${avg>0?'+':''}${avg.toFixed(1)}ms。推奨の判定タイミング: ${suggested>0?'+':''}${suggested}ms`;apply.hidden=false;tapBtn.disabled=true;begin.disabled=false;begin.textContent='もう一度';try{ac.close();}catch{}ac=null;}
  apply.addEventListener('click',()=>{$('offset').value=suggested;$('offset').dispatchEvent(new Event('input',{bubbles:true}));toast(`判定タイミングを ${suggested}ms にしました。`);d.close();});
  d.addEventListener('close',()=>{document.removeEventListener('keydown',key);try{ac?.close();}catch{}},{once:true});d.showModal();
}

/* =====================================================================
   6. 音(成功音の種類・アシスト音・試聴)
   ===================================================================== */
const HIT_TYPES={triangle:'三角波(標準)',sine:'やわらかいサイン',click:'クリック',wood:'木の音',off:'鳴らさない'};
for(const v of Object.values(HIT_TYPES).slice(1))reg('音',`成功音の種類: ${v}`);
reg('音','アシスト音(ノーツの位置で鳴るガイド)');reg('音','アシスト音の音量');reg('音','試聴の長さを選べる');reg('音','試聴のフェードイン');reg('音','試聴のフェードアウト');
function playHit(ac,dest,at,lane,grade,hold){const type=P.hitType;if(type==='off')return;const g=ac.createGain();g.connect(dest);
  if(type==='click'){const buf=ac.createBuffer(1,Math.round(ac.sampleRate*.02),ac.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,4);const s=ac.createBufferSource();s.buffer=buf;g.gain.value=.6;s.connect(g);s.start(at);return;}
  const osc=ac.createOscillator();osc.type=type==='wood'?'square':type==='sine'||hold?'sine':'triangle';const base=type==='wood'?520:(grade==='perfect'?1046.5:783.99);osc.frequency.setValueAtTime(base*Math.pow(2,(lane%4)/12),at);osc.frequency.exponentialRampToValueAtTime(type==='wood'?180:350,at+(type==='wood'?.04:.07));g.gain.setValueAtTime(type==='wood'?.25:.45,at);g.gain.exponentialRampToValueAtTime(.0001,at+(type==='wood'?.05:.08));osc.connect(g);osc.start(at);osc.stop(at+.09);}
window.hitSound=function(lane,grade,hold=false){if(!app.context||app.context.state!=='running'||preferences.hitVolume===0)return;playHit(app.context,app.hitGain,app.context.currentTime,lane,grade,hold);};
let assistQueue=new Set(),assistGain=null,assistCtx=null;
function assistTick(){requestAnimationFrame(assistTick);if(!P.assist||app.screen!=='play'||app.state!=='playing'||!app.context||!app.game)return;const ac=app.context;if(assistCtx!==ac){assistCtx=ac;assistQueue=new Set();assistGain=ac.createGain();assistGain.connect(ac.destination);}assistGain.gain.value=clamp(Number(P.assistVolume)||50,0,100)/100*.25;const t=clock(),rate=app.rate||1;for(const n of app.game.notes){if(n.time<t)continue;if(n.time>t+.25*rate)break;if(assistQueue.has(n.id))continue;assistQueue.add(n.id);const at=app.origin+(n.time+preferences.offset/1000*rate)/rate;if(at<ac.currentTime)continue;const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=1760;g.gain.setValueAtTime(.5,at);g.gain.exponentialRampToValueAtTime(.0001,at+.03);o.connect(g);g.connect(assistGain);o.start(at);o.stop(at+.04);}}
requestAnimationFrame(assistTick);
const basePreview=window.preview;
window.preview=async function(){if(previewAudio){stopPreview();return;}await basePreview();const a=previewAudio;if(!a)return;clearTimeout(previewTimer);const len=clamp(Number(P.previewLength)||18,8,40)*1000,vol=preferences.musicVolume/100;if(P.previewFade){a.volume=0;fade(a,0,vol,700);previewTimer=setTimeout(()=>{if(previewAudio===a)fade(a,a.volume,0,900,()=>{if(previewAudio===a)stopPreview();});},len-900);}else previewTimer=setTimeout(stopPreview,len);};
$('previewButton').removeEventListener('click',basePreview);$('previewButton').addEventListener('click',()=>window.preview());
function fade(a,from,to,ms,done){const t0=performance.now();const f=()=>{const k=clamp((performance.now()-t0)/ms,0,1);try{a.volume=from+(to-from)*k;}catch{}if(k<1)requestAnimationFrame(f);else done?.();};f();}

/* =====================================================================
   7. 結果画面
   ===================================================================== */
['判定ズレのヒストグラム','レーン別の精度','区間別(4分割)の精度','早押し・遅押しの割合バー','長押しの成功率','同時押しの成功率','最大ミス連続数','最長PERFECT連続数','スコアの内訳表','前回のプレイとの比較','自己ベストとの比較バー','次のランクまでの精度','結果をテキストでコピー','結果を画像(PNG)で保存','端末の共有機能で送る','次の曲へボタン','難易度を上げて再挑戦','R/Enterで再挑戦','Escで選曲へ','Nで次の曲'].forEach(t=>reg('結果',t));
const resultScreen=$('resultScreen'),plusResult=h('section',{id:'plusResult',class:'plus-result','aria-label':'詳しい分析'});document.querySelector('.result-actions').before(plusResult);
const resultActions=document.querySelector('.result-actions');
const nextSongBtn=h('button',{id:'plusNextSong',class:'secondary',type:'button',text:'次の曲へ ›'}),harderBtn=h('button',{id:'plusHarder',class:'secondary',type:'button',text:'難易度を上げて再挑戦'}),copyBtn=h('button',{id:'plusCopyResult',class:'secondary',type:'button',text:'⎘ 結果をコピー'}),pngBtn=h('button',{id:'plusSavePng',class:'secondary',type:'button',text:'⤓ 画像で保存'}),shareBtn=h('button',{id:'plusShare',class:'secondary',type:'button',text:'↗ 共有'});
resultActions.append(nextSongBtn,harderBtn,copyBtn,pngBtn,shareBtn);
const autoNextBox=h('p',{id:'plusAutoNext',class:'plus-autonext',hidden:true});resultActions.after(autoNextBox);
let lastResult=null;
window.addEventListener('pulse:finish',e=>{
  const g=app.game;if(!g)return;const run=app.run||{mode:'normal'},d=e.detail;
  const notes=g.notes.map(n=>({...n,...(live.deltas.get(n.id)||{grade:n.grade,delta:0})}));
  const laneStats=Array.from({length:app.lanes},()=>({n:0,earned:0}));const W={perfect:1,great:.75,good:.4,miss:0};
  for(const n of notes){const s=laneStats[n.lane];if(!s)continue;s.n++;s.earned+=W[n.grade]||0;}
  const first=notes[0]?.time||0,last=notes[notes.length-1]?.time||1,quarters=[0,1,2,3].map(()=>({n:0,earned:0}));for(const n of notes){const q=clamp(Math.floor((n.time-first)/Math.max(.001,last-first)*4),0,3);quarters[q].n++;quarters[q].earned+=W[n.grade]||0;}
  const holds=notes.filter(n=>n.end>n.time+.01),holdOk=holds.filter(n=>n.grade!=='miss').length;
  const groups=new Map();for(const n of notes){const k=Math.round(n.time*1000);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(n);}const chords=[...groups.values()].filter(x=>x.length>1),chordOk=chords.filter(x=>x.every(n=>n.grade!=='miss')).length;
  const fast=g.errors.filter(v=>v<-15).length,slow=g.errors.filter(v=>v>15).length,just=g.errors.length-fast-slow;
  const mean=g.errors.length?g.errors.reduce((a,b)=>a+b,0)/g.errors.length:0;
  const prevRuns=histFor(app.track.id,app.lanes,app.difficulty).filter(r=>r.mode==='normal'&&!r.auto),prev=prevRuns[prevRuns.length-1];
  const best=records[recordKey()];
  lastResult={title:app.track.title,trackId:app.track.id,lanes:app.lanes,difficulty:app.difficulty,score:g.score,accuracy:g.accuracy,rank:rankOf(g.accuracy),maxCombo:g.maxCombo,counts:{...g.counts},fast,slow,just,mean,laneStats,quarters,holds:holds.length,holdOk,chords:chords.length,chordOk,maxMissRun:live.maxMissRun,maxPerfectRun:live.maxPerfectRun,errors:[...g.errors],mode:run.mode,auto:app.auto,prev,best,timing:g.timing,kps:live.maxKps,keys:live.keys};
  if(run.mode==='normal'&&!app.auto){history.push({id:app.track.id,title:app.track.title,lanes:app.lanes,difficulty:app.difficulty,score:g.score,accuracy:+g.accuracy.toFixed(3),rank:rankOf(g.accuracy),maxCombo:g.maxCombo,miss:g.counts.miss,perfect:g.counts.perfect,notes:g.notes.length,cleared:g.groove>=70,fc:g.finished&&g.counts.miss===0,date:Date.now(),seconds:Math.round(app.track.duration),mode:'normal',auto:false,mean:+mean.toFixed(1)});if(history.length>400)history=history.slice(-400);write(KEY.hist,history);}
  renderResult(lastResult);setTimeout(()=>{nextSongBtn.focus({preventScroll:true});},50);
  harderBtn.hidden=app.difficulty==='hard';
  if(P.autoNext&&run.mode==='normal')startAutoNext();
  if(P.autoRetry&&run.mode==='normal'&&!app.auto&&g.groove<70)setTimeout(()=>{if(app.screen==='result')$('retryButton').click();},2500);
  if(P.announce)announce(`結果 ${rankOf(g.accuracy)}ランク スコア ${g.score}点 精度 ${g.accuracy.toFixed(1)}パーセント`);
  if(P.targetScore>0&&run.mode==='normal')toast(g.score>=P.targetScore?`目標スコア ${P.targetScore.toLocaleString()} 達成！`:`目標スコアまであと ${(P.targetScore-g.score).toLocaleString()} 点`);
});
function bar(label,value,max,cls=''){const w=max?clamp(value/max*100,0,100):0;return `<div class="plus-bar ${cls}"><span>${esc(label)}</span><i><b style="width:${w}%"></b></i><strong>${typeof value==='number'&&!Number.isInteger(value)?value.toFixed(1):value}${max===100?'%':''}</strong></div>`;}
function renderResult(r){
  const lanes=r.laneStats.map((s,i)=>bar(`L${i+1}`,s.n?s.earned/s.n*100:0,100)).join('');
  const quarters=r.quarters.map((s,i)=>bar(['序盤','中盤前','中盤後','終盤'][i],s.n?s.earned/s.n*100:0,100)).join('');
  const total=Math.max(1,r.fast+r.slow+r.just);
  const W={perfect:1,great:.75,good:.4,miss:0},nNotes=Object.values(r.counts).reduce((a,b)=>a+b,0)||1;
  const breakdown=Object.entries(r.counts).map(([k,v])=>`<tr><th>${k.toUpperCase()}</th><td>${v}</td><td>×${W[k]}</td><td>${Math.round(v*W[k]/nNotes*1e6).toLocaleString()}</td></tr>`).join('');
  const nr=nextRank(r.accuracy);
  plusResult.innerHTML=`<div class="plus-result-grid">
   <div class="plus-card"><h3>判定のズレ</h3><canvas id="plusHist" width="520" height="120" aria-label="判定ズレの分布"></canvas><div class="plus-ratio"><i class="f" style="flex:${r.fast/total}"></i><i class="j" style="flex:${r.just/total}"></i><i class="s" style="flex:${r.slow/total}"></i></div><p class="plus-mini-text">FAST ${r.fast} · JUST ${r.just} · SLOW ${r.slow} · 平均 ${r.mean>0?'+':''}${r.mean.toFixed(1)}ms</p><p id="plusSuggest" class="plus-suggest"></p></div>
   <div class="plus-card"><h3>レーン別の精度</h3>${lanes}</div>
   <div class="plus-card"><h3>区間別の精度</h3>${quarters}</div>
   <div class="plus-card"><h3>技術</h3>${bar('長押し成功',r.holds?r.holdOk/r.holds*100:0,100)}${bar('同時押し成功',r.chords?r.chordOk/r.chords*100:0,100)}<p class="plus-mini-text">長押し ${r.holdOk}/${r.holds} · 同時押し ${r.chordOk}/${r.chords}<br>最大ミス連続 ${r.maxMissRun} · 最長PERFECT連続 ${r.maxPerfectRun}<br>総打鍵 ${r.keys} · 最大 ${r.kps} KPS</p></div>
   <div class="plus-card"><h3>スコアの内訳</h3><table class="plus-table"><tr><th>判定</th><th>数</th><th>重み</th><th>点</th></tr>${breakdown}</table></div>
   <div class="plus-card"><h3>比較</h3>${r.prev?`<p class="plus-mini-text">前回 ${r.prev.score.toLocaleString()}点 / ${r.prev.accuracy.toFixed(2)}% → 今回 ${r.score.toLocaleString()}点 (${r.score-r.prev.score>=0?'+':''}${(r.score-r.prev.score).toLocaleString()})</p>`:'<p class="plus-mini-text">この譜面の前回記録はありません。</p>'}${bar('自己ベスト比',r.best?.score?Math.min(100,r.score/r.best.score*100):100,100)}<p class="plus-mini-text">${nr?`次のランク ${nr[1]} まで: 精度 ${nr[0]}% (あと ${(nr[0]-r.accuracy).toFixed(2)}%)`:'最高ランク S+ です。'}</p></div>
  </div>`;
  drawHist($('plusHist'),r.errors,r.timing);
  const sug=$('plusSuggest');if(r.errors.length>=20&&Math.abs(r.mean)>=8&&!r.auto){const v=clamp(Math.round((preferences.offset+r.mean)/5)*5,-250,250);sug.innerHTML='';sug.append(`入力が平均 ${Math.abs(r.mean).toFixed(1)}ms ${r.mean>0?'遅め':'早め'}でした。判定タイミング ${v>0?'+':''}${v}ms がおすすめです。 `,h('button',{type:'button',class:'plus-chip',text:'適用する',onclick:()=>{$('offset').value=v;$('offset').dispatchEvent(new Event('input',{bubbles:true}));toast(`判定タイミングを ${v}ms にしました。`);}}));}else sug.textContent=r.errors.length>=20?'ズレは小さく、今の判定調整で問題ありません。':'';
}
function drawHist(c,errors,timing){if(!c)return;const p=c.getContext('2d'),w=c.width,hh=c.height;p.clearRect(0,0,w,hh);const range=(timing?.good||.11)*1000,n=52,bins=new Array(n).fill(0);for(const v of errors)bins[clamp(Math.floor((v+range)/(2*range)*n),0,n-1)]++;const m=Math.max(1,...bins);const zone=(lim,col)=>{const x0=(1-lim*1000/range)/2*w,x1=(1+lim*1000/range)/2*w;p.fillStyle=col;p.fillRect(x0,0,x1-x0,hh);};zone(timing?.great||.065,'#ad9aff14');zone(timing?.perfect||.03,'#d6fa7018');bins.forEach((b,i)=>{const bh=b/m*(hh-14);p.fillStyle='#d6fa70';p.fillRect(i*w/n+1,hh-12-bh,w/n-2,bh);});p.fillStyle='#ffffff99';p.fillRect(w/2,0,1,hh-12);p.font='10px sans-serif';p.fillStyle='#9aa3b7';p.fillText(`−${Math.round(range)}ms FAST`,2,hh-2);p.textAlign='right';p.fillText(`SLOW +${Math.round(range)}ms`,w-2,hh-2);}
function resultText(r){return `PULSE / ${r.title}\n${difficultyNames[r.difficulty]} ${r.lanes}KEY — ${r.rank} / ${r.score.toLocaleString()}点 / 精度${r.accuracy.toFixed(2)}% / 最大${r.maxCombo}コンボ\nPERFECT ${r.counts.perfect} · GREAT ${r.counts.great} · GOOD ${r.counts.good} · MISS ${r.counts.miss}${r.auto?' (AUTO)':''}`;}
copyBtn.addEventListener('click',()=>{if(lastResult)copyText(resultText(lastResult),'結果をコピーしました。');});
shareBtn.addEventListener('click',async()=>{if(!lastResult)return;const text=resultText(lastResult);if(navigator.share){try{await navigator.share({title:'PULSE',text});}catch{}}else copyText(text,'共有に対応していないため、結果をコピーしました。');});
pngBtn.addEventListener('click',()=>{if(!lastResult)return;const r=lastResult,c=document.createElement('canvas');c.width=1080;c.height=1080;const p=c.getContext('2d');const g=p.createLinearGradient(0,0,1080,1080);g.addColorStop(0,'#0b0d16');g.addColorStop(1,'#1b1640');p.fillStyle=g;p.fillRect(0,0,1080,1080);p.fillStyle='#d6fa70';p.font='bold 60px sans-serif';p.fillText('PULSE',70,130);p.fillStyle='#f1f3f8';p.font='bold 54px sans-serif';p.fillText(r.title.slice(0,18),70,250);p.font='34px sans-serif';p.fillStyle='#9aa3b7';p.fillText(`${difficultyNames[r.difficulty]} / ${r.lanes} KEY`,70,310);p.fillStyle='#d6fa70';p.font='bold 220px sans-serif';p.fillText(r.rank,70,560);p.fillStyle='#f1f3f8';p.font='bold 90px sans-serif';p.fillText(String(r.score).padStart(7,'0'),70,690);p.font='40px sans-serif';p.fillText(`精度 ${r.accuracy.toFixed(2)}%   最大コンボ ${r.maxCombo}`,70,770);p.fillStyle='#9aa3b7';p.fillText(`PERFECT ${r.counts.perfect}  GREAT ${r.counts.great}  GOOD ${r.counts.good}  MISS ${r.counts.miss}`,70,840);const gr=$('resultGraph');try{p.drawImage(gr,70,880,940,132);}catch{}p.font='26px sans-serif';p.fillText(new Date().toLocaleString('ja-JP'),70,1050);c.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`PULSE_${r.title}_${r.score}.png`;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);},'image/png');});
function nextTrack(){const l=visibleTracks();const i=l.findIndex(x=>x.t.id===app.track.id);return l.length?l[(i+1)%l.length].t:tracks[(tracks.indexOf(app.track)+1)%tracks.length];}
nextSongBtn.addEventListener('click',async()=>{stopAutoNext();const t=nextTrack();await goHome();app.track=t;renderSelection();timedLyrics=activeLyrics();start(false);});
harderBtn.addEventListener('click',async()=>{stopAutoNext();const order=['easy','normal','hard'];const i=order.indexOf(app.difficulty);if(i>=2)return;await goHome();app.difficulty=order[i+1];renderSelection();start(false);});
document.addEventListener('keydown',e=>{if(app.screen!=='result'||document.querySelector('dialog[open]')||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;if(e.key==='r'||e.key==='R'||(e.key==='Enter'&&e.target.tagName!=='BUTTON')){e.preventDefault();stopAutoNext();$('retryButton').click();}else if(e.key==='Escape'){e.preventDefault();stopAutoNext();$('resultHomeButton').click();}else if(e.key==='n'||e.key==='N'){e.preventDefault();nextSongBtn.click();}});

/* continuous play */
reg('連続プレイ','結果のあと自動で次の曲へ(10秒・取り消し可)');reg('連続プレイ','連続プレイ数のカウント');
let autoTimer=null,streakCount=Number(sessionStorage.getItem('pulse-plus-streak')||0);
function startAutoNext(){stopAutoNext();let left=10;autoNextBox.hidden=false;const btn=h('button',{type:'button',class:'plus-chip',text:'取り消す',onclick:stopAutoNext});const upd=()=>{autoNextBox.replaceChildren(`${left}秒後に次の曲へ (連続 ${streakCount}曲目) `,btn);};upd();autoTimer=setInterval(()=>{left--;if(left<=0){stopAutoNext();streakCount++;try{sessionStorage.setItem('pulse-plus-streak',streakCount);}catch{}nextSongBtn.click();}else upd();},1000);}
function stopAutoNext(){clearInterval(autoTimer);autoTimer=null;autoNextBox.hidden=true;}
window.addEventListener('pulse:selection',()=>{if(app.screen==='select')stopAutoNext();});

/* =====================================================================
   8. 記録・統計・バックアップ
   ===================================================================== */
['総プレイ回数','総プレイ時間','総ノーツ数','PERFECT総数','EASYのクリア数','NORMALのクリア数','EXPERTのクリア数','4レーンのクリア数','6レーンのクリア数','8レーンのクリア数','フルコンボ数','ランク分布','最近のプレイ履歴(50件)','直近7日のプレイ数グラフ','連続プレイ日数','よく遊ぶ曲トップ5'].forEach(t=>reg('統計',t));
['記録の書き出し(JSON)','記録の読み込み(形式を検証)','読み込み時は高い記録を残して統合','設定の書き出し','設定の読み込み','全データの初期化(二重確認)','保存容量の表示'].forEach(t=>reg('バックアップ',t));
reg('記録','新しいプレイに日時を記録');reg('記録','詳細パネルに直近5回の履歴');reg('記録','この譜面の自己ベストを個別に消去');reg('記録','初クリア日を表示');
reg('統計','未プレイ曲の数');reg('統計','全譜面のクリア率');reg('統計','達成メダルの収集率');reg('統計','今日のおすすめ曲(日替わり)');reg('統計','最後のプレイからの経過');
function openStats(){
  const recs=Object.entries(records),normal=history.filter(r=>r.mode==='normal'&&!r.auto);
  const totalTime=normal.reduce((s,r)=>s+(r.seconds||0),0),totalNotes=normal.reduce((s,r)=>s+(r.notes||0),0),totalPerfect=normal.reduce((s,r)=>s+(r.perfect||0),0);
  const clears=(pred)=>recs.filter(([k,v])=>v.cleared&&pred(k)).length;
  const byDiff=d=>clears(k=>k.split('/')[2]===d);
  const byLanes=n=>clears(k=>k.split('/')[1]===n+'key');
  const fcs=recs.filter(([,v])=>v.fullCombo).length;
  const ranks={};for(const[,v]of recs){const r=rankOf(v.accuracy);ranks[r]=(ranks[r]||0)+1;}
  const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-6+i);return d;});const perDay=days.map(d=>normal.filter(r=>r.date>=d.getTime()&&r.date<d.getTime()+864e5).length);
  let streak=0;{const d=new Date();d.setHours(0,0,0,0);for(;;){const s=d.getTime();if(normal.some(r=>r.date>=s&&r.date<s+864e5)){streak++;d.setDate(d.getDate()-1);}else break;}}
  const counts={};for(const r of normal)counts[r.id]=(counts[r.id]||0)+1;const top=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const unplayed=tracks.filter(t=>!history.some(r=>r.id===t.id)&&!recs.some(([k])=>k.split('/')[0]===t.id)).length;
  const totalCharts=tracks.length*9,clearRate=recs.filter(([,v])=>v.cleared).length/totalCharts*100,medalRate=(recs.filter(([,v])=>v.cleared).length+recs.filter(([,v])=>v.accuracy>=90).length+fcs)/(totalCharts*3)*100;
  const last=normal[normal.length-1];const ago=last?Math.round((Date.now()-last.date)/36e5):null;
  const seed=new Date().toISOString().slice(0,10).split('-').join('')%tracks.length,pick=tracks[seed];
  const max=Math.max(1,...perDay);
  const body=h('div',{class:'plus-stats'});
  body.innerHTML=`<div class="plus-stat-grid">${[['総プレイ回数',normal.length+'回'],['総プレイ時間',fmtLong(totalTime)],['総ノーツ数',totalNotes.toLocaleString()],['PERFECT総数',totalPerfect.toLocaleString()],['フルコンボ',fcs+'譜面'],['連続プレイ日数',streak+'日'],['未プレイ曲',unplayed+'曲'],['クリア率',clearRate.toFixed(1)+'%'],['メダル収集率',medalRate.toFixed(1)+'%'],['最後のプレイ',ago==null?'—':ago<1?'1時間以内':ago<48?ago+'時間前':Math.round(ago/24)+'日前']].map(([a,b])=>`<div><small>${a}</small><strong>${b}</strong></div>`).join('')}</div>
  <h3>難易度・レーン別のクリア数</h3><div class="plus-stat-grid small">${[['EASY',byDiff('easy')],['NORMAL',byDiff('normal')],['EXPERT',byDiff('hard')],['4レーン',byLanes(4)],['6レーン',byLanes(6)],['8レーン',byLanes(8)]].map(([a,b])=>`<div><small>${a}</small><strong>${b}</strong></div>`).join('')}</div>
  <h3>ランク分布</h3><div class="plus-ranks">${['S+','S','A','B','C','D'].map(r=>`<span><b>${r}</b>${ranks[r]||0}</span>`).join('')}</div>
  <h3>直近7日のプレイ数</h3><div class="plus-days">${perDay.map((v,i)=>`<div><i style="height:${v/max*100}%"></i><small>${days[i].getMonth()+1}/${days[i].getDate()}</small><b>${v}</b></div>`).join('')}</div>
  <h3>よく遊ぶ曲</h3><ol class="plus-top">${top.map(([id,c])=>`<li>${esc(tracks.find(t=>t.id===id)?.title||id)} <b>${c}回</b></li>`).join('')||'<li>まだ記録がありません</li>'}</ol>
  <h3>今日のおすすめ</h3><p class="plus-pick">${esc(pick.title)} <button type="button" class="plus-chip" data-pick="${esc(pick.id)}">この曲を選ぶ</button></p>
  <h3>最近のプレイ</h3><ol class="plus-history">${normal.slice(-50).reverse().map(r=>`<li><b>${esc(r.rank)}</b> ${esc(r.title)} <small>${difficultyNames[r.difficulty]} ${r.lanes}K · ${r.score.toLocaleString()} · ${Number(r.accuracy).toFixed(2)}% · ${new Date(r.date).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}</small></li>`).join('')||'<li>この改良版で遊んだ記録がここに並びます。</li>'}</ol>
  <p class="muted small">履歴・プレイ回数・時間は、この改良版を入れてから遊んだ分を数えます。クリア数とランクは保存済みの自己ベストから集計します。</p>`;
  body.querySelector('[data-pick]')?.addEventListener('click',e=>{selectTrack(tracks.find(t=>t.id===e.target.dataset.pick));d.close();});
  const d=modal('plusStatsDialog','記録と統計',body,backupBox());d.showModal();
}
function backupBox(){
  const box=h('div',{class:'plus-backup'});
  const usage=h('p',{class:'muted small'});try{let n=0;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);n+=(k.length+(localStorage.getItem(k)||'').length)*2;}usage.textContent=`この端末の保存データ: 約${(n/1024).toFixed(1)}KB`;}catch{usage.textContent='保存データの量を確認できません。';}
  const file=h('input',{type:'file',accept:'.json,application/json',hidden:true});
  const exportBtn=h('button',{type:'button',class:'secondary',text:'⤓ 記録を書き出す',onclick:()=>download('pulse-records.json',{format:'pulse-backup',version:1,date:new Date().toISOString(),records,history,favorites:[...favs]})});
  const importBtn=h('button',{type:'button',class:'secondary',text:'⤒ 記録を読み込む',onclick:()=>{file.dataset.kind='records';file.click();}});
  const exportSet=h('button',{type:'button',class:'secondary',text:'⤓ 設定を書き出す',onclick:()=>download('pulse-settings.json',{format:'pulse-settings',version:1,preferences,plus:P,keys:read(KEY.keys,{})})});
  const importSet=h('button',{type:'button',class:'secondary',text:'⤒ 設定を読み込む',onclick:()=>{file.dataset.kind='settings';file.click();}});
  const wipe=h('button',{type:'button',class:'text-button plus-danger',text:'すべての記録と設定を消す…',onclick:()=>{if(!confirm('PULSEの記録・設定・お気に入り・履歴をこの端末から消します。元に戻せません。続けますか？'))return;if(!confirm('本当に消しますか？(書き出しで控えを取ってからがおすすめです)'))return;for(const k of Object.keys(localStorage))if(k.startsWith('pulse-'))localStorage.removeItem(k);location.reload();}});
  file.addEventListener('change',async()=>{const f=file.files[0];file.value='';if(!f)return;if(f.size>2e6){toast('ファイルが大きすぎます(2MBまで)。');return;}try{const data=JSON.parse(await f.text());if(file.dataset.kind==='records'){if(data.format!=='pulse-backup'||typeof data.records!=='object')throw Error('format');let merged=0;for(const[k,v]of Object.entries(data.records)){if(!v||typeof v.score!=='number')continue;const o=records[k];records[k]={score:Math.max(o?.score||0,v.score),accuracy:Math.max(o?.accuracy||0,Number(v.accuracy)||0),maxCombo:Math.max(o?.maxCombo||0,Number(v.maxCombo)||0),cleared:!!(o?.cleared||v.cleared),fullCombo:!!(o?.fullCombo||v.fullCombo)};merged++;}save('pulse-records-v3',records);if(Array.isArray(data.history)){const seen=new Set(history.map(r=>r.date+r.id));for(const r of data.history)if(r&&r.id&&!seen.has(r.date+r.id))history.push(r);history.sort((a,b)=>a.date-b.date);history=history.slice(-400);write(KEY.hist,history);}if(Array.isArray(data.favorites)){data.favorites.forEach(x=>favs.add(x));write(KEY.favs,[...favs]);}toast(`${merged}件の記録を統合しました(高い方を残します)。`);renderSelection();}else{if(data.format!=='pulse-settings')throw Error('format');Object.assign(preferences,data.preferences||{});save('pulse-settings-v2',preferences);Object.assign(P,data.plus||{});saveP();if(data.keys)write(KEY.keys,data.keys);applyKeys();renderPads();renderSettings();applyAll();renderSelection();toast('設定を読み込みました。');}}catch{toast('このファイルは読み込めません。PULSEで書き出したJSONを選んでください。');}});
  box.append(h('h3',{text:'バックアップ'}),usage,h('div',{class:'plus-row'},exportBtn,importBtn,exportSet,importSet),file,wipe);return box;}
function download(name,data){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,1)],{type:'application/json'}));a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);}
/* detail: recent history + per-chart reset + first clear date */
const recentBox=h('div',{id:'plusRecent',class:'plus-recent-box'});document.querySelector('.personal-best').after(recentBox);
function renderRecent(){const runs=histFor(app.track.id,app.lanes,app.difficulty).slice(-5).reverse();const firstClear=histFor(app.track.id,app.lanes,app.difficulty).find(r=>r.cleared);recentBox.replaceChildren(h('small',{text:'直近のプレイ'+(firstClear?` · 初クリア ${new Date(firstClear.date).toLocaleDateString('ja-JP')}`:'')}),runs.length?h('ol',{},...runs.map(r=>h('li',{text:`${r.rank} ${r.score.toLocaleString()} (${Number(r.accuracy).toFixed(1)}%) ${new Date(r.date).toLocaleDateString('ja-JP',{month:'numeric',day:'numeric'})}`}))):h('p',{class:'muted small',text:'まだありません'}),records[recordKey()]?h('button',{type:'button',class:'text-button plus-danger',text:'この譜面の自己ベストを消す',onclick:()=>{if(!confirm('この譜面(現在のレーン数・難易度・MIRROR)の自己ベストを消しますか？'))return;delete records[recordKey()];save('pulse-records-v3',records);renderSelection();toast('この譜面の自己ベストを消しました。');}}):null);}
window.addEventListener('pulse:selection',renderRecent);

/* =====================================================================
   9. 拡張設定ダイアログ
   ===================================================================== */
const CHALLENGES={off:'なし',sudden:'ノーミス・チャレンジ(ミスで終了)',accuracy:'精度チャレンジ(下回ると終了)'};
reg('チャレンジ','ノーミス・チャレンジ(ミスで即終了)');reg('チャレンジ','精度チャレンジ(指定精度を下回ると終了)');reg('チャレンジ','失敗したら自動でリトライ');reg('チャレンジ','目標スコアを決めて達成を表示');reg('チャレンジ','目標精度ラインをHUDに表示');
function challengeTick(g){if(app.run?.mode!=='normal'||app.auto||app.state!=='playing')return;if(P.challenge==='sudden'&&g.counts.miss>0)failChallenge('ノーミス・チャレンジ失敗: MISSが出ました。');else if(P.challenge==='accuracy'&&g.judged>=20&&g.accuracy<P.challengeAccuracy)failChallenge(`精度チャレンジ失敗: ${g.accuracy.toFixed(2)}% が目標 ${P.challengeAccuracy}% を下回りました。`);}
let failing=false;async function failChallenge(msg){if(failing)return;failing=true;const retry=P.autoRetry;await goHome();toast(msg+(retry?' 自動でリトライします。':' 記録は保存していません。'));failing=false;if(retry)setTimeout(()=>{if(app.screen==='select')$('startButton').click();},1600);}
const targetLine=h('div',{id:'plusTarget',class:'plus-target','aria-hidden':'true'});field.append(targetLine);
function renderTarget(){targetLine.textContent=P.challenge==='accuracy'?`目標精度 ${P.challengeAccuracy}%`:P.targetScore?`目標 ${Number(P.targetScore).toLocaleString()}点`:'';}
const PALETTES={standard:['#d6fa70','#ad9aff'],blueorange:['#ffb347','#5ab4ff'],contrast:['#ffffff','#ffd400']};
reg('見やすさ','配色: 色覚サポート(青・橙)');reg('見やすさ','配色: 高コントラスト');reg('見やすさ','文字サイズ: 小');reg('見やすさ','文字サイズ: 大');reg('見やすさ','画面の動きを減らす(独自設定)');reg('見やすさ','キーボード操作のフォーカス枠を強調');
function applyPalette(){const p=PALETTES[P.palette]||PALETTES.standard;for(let i=0;i<app.lanes;i++)colors[i]=Math.min(i,app.lanes-1-i)%2?p[1]:p[0];document.documentElement.style.setProperty('--lime',p[0]);document.documentElement.style.setProperty('--violet',p[1]);padNodes.forEach((n,i)=>n.style.setProperty('--plus-pad',colors[i]));}
const PAD_H={low:'plus-pads-low',standard:'',high:'plus-pads-high'};
reg('パッド','パッドのキー表示ON/OFF');reg('パッド','パッドの番号表示ON/OFF');reg('パッド','パッドの高さ: 低い');reg('パッド','パッドの高さ: 高い');
reg('歌詞','歌詞帯の表示ON/OFF');reg('歌詞','歌詞帯の文字サイズ');reg('歌詞','次の歌詞行のプレビュー');
reg('演出','判定文字の大きさ');reg('演出','コンボ節目の画面の揺れ(既定OFF)');
reg('安定性','プレイ中は画面を消灯しない(Wake Lock)');reg('安定性','端末の向きが変わったら一時停止');reg('安定性','プレイ中に閉じる・戻る前に確認');reg('安定性','通信が切れたら通知');reg('安定性','通信が戻ったら通知');reg('安定性','音源の読み込みに失敗したら再試行ボタン');reg('安定性','省電力モード(演出を軽く)');reg('安定性','FPS表示');reg('安定性','保存失敗の警告を1回にまとめる');reg('安定性','保存が使えない環境を起動時に通知');reg('安定性','選択中の曲の音源を先読み');
reg('休憩','60分ごとの休憩の案内');reg('休憩','休憩の案内ON/OFF');
reg('読み上げ','判定の読み上げ(スクリーンリーダー、既定OFF)');reg('読み上げ','結果の要約を読み上げ');
function applyAll(){
  const b=document.body.classList;
  b.toggle('plus-text-small',P.text==='small');b.toggle('plus-text-large',P.text==='large');b.toggle('plus-reduce',!!P.reduce);b.toggle('plus-focus',!!P.focusRing);
  b.toggle('plus-no-hud',!P.hud);b.toggle('plus-hud-right',P.hudSide==='right');document.documentElement.style.setProperty('--plus-hud-opacity',clamp(P.hudOpacity,20,100)/100);
  b.toggle('plus-no-padkeys',!P.padKeys);b.toggle('plus-no-padnums',!P.padNumbers);b.remove('plus-pads-low','plus-pads-high');if(PAD_H[P.padHeight])b.add(PAD_H[P.padHeight]);
  b.toggle('plus-no-lyricstrip',!P.lyricStrip);b.toggle('plus-lyric-large',P.lyricSize==='large');b.toggle('plus-lyric-small',P.lyricSize==='small');
  b.toggle('plus-judge-large',P.judgeSize==='large');b.toggle('plus-judge-small',P.judgeSize==='small');b.toggle('plus-shake',!!P.shake&&!P.reduce);b.toggle('plus-fps-on',!!P.fps);b.toggle('plus-dense',!!P.dense);
  b.toggle('plus-clock-on',!!(P.clock||P.elapsed));
  applyPalette();renderTarget();
}
const SCHEMA=[
 ['表示とHUD',[['hud','toggle','HUDを表示する'],['hudSide','select','HUDの位置',{left:'左',right:'右'}],['hudOpacity','range','HUDの不透明度',[20,100,5,'%']],['clock','toggle','現在時刻を表示'],['elapsed','toggle','経過時間を表示'],['lastNotes','toggle','最後の10ノーツを表示'],['telop','toggle','曲の冒頭に曲名テロップ'],['judgeSize','select','判定文字の大きさ',{small:'小',standard:'標準',large:'大'}],['paceGlow','toggle','自己ベスト更新ペースで発光'],['clearFx','toggle','CLEAR LINE越えの演出'],['hueShift','toggle','曲ごとに背景の色相を変える'],['shake','toggle','コンボ節目で画面を揺らす'],['fps','toggle','FPSを表示']]],
 ['レーンとパッド',[['sudden','range','SUDDEN(奥を隠す)',[0,60,5,'%']],['hidden','range','HIDDEN(手前を隠す)',[0,60,5,'%']],['padKeys','toggle','パッドにキーを表示'],['padNumbers','toggle','パッドに番号を表示'],['padHeight','select','パッドの高さ',{low:'低い',standard:'標準',high:'高い'}]]],
 ['音',[['hitType','select','成功音の種類',HIT_TYPES],['assist','toggle','アシスト音(ノーツの位置で鳴る)'],['assistVolume','range','アシスト音の音量',[0,100,5,'%']],['previewLength','range','試聴の長さ',[8,40,1,'秒']],['previewFade','toggle','試聴をフェードイン/アウト'],['countdownSec','range','再開前のカウント',[1,5,1,'秒']],['countdownTick','toggle','カウントのティック音']]],
 ['入力と振動',[['vibrate','toggle','ヒット時に振動(対応端末)'],['vibrateStrength','range','振動の強さ',[5,60,5,'ms']]]],
 ['チャレンジ',[['challenge','select','チャレンジ',CHALLENGES],['challengeAccuracy','range','精度チャレンジの目標',[50,100,1,'%']],['autoRetry','toggle','失敗したら自動でリトライ'],['targetScore','number','目標スコア(0で無効)',[0,1000000,1000]],['autoNext','toggle','結果のあと自動で次の曲へ']]],
 ['歌詞',[['lyricStrip','toggle','歌詞帯を表示'],['lyricSize','select','歌詞帯の文字サイズ',{small:'小',standard:'標準',large:'大'}],['lyricNext','toggle','次の行をプレビュー']]],
 ['見やすさ',[['palette','select','配色',{standard:'標準',blueorange:'色覚サポート(青・橙)',contrast:'高コントラスト'}],['text','select','文字サイズ',{small:'小',standard:'標準',large:'大'}],['reduce','toggle','画面の動きを減らす'],['focusRing','toggle','フォーカス枠を強調'],['announce','toggle','判定と結果を読み上げ(スクリーンリーダー)']]],
 ['安定性と省電力',[['wakeLock','toggle','プレイ中は画面を消灯しない'],['rotatePause','toggle','向きが変わったら一時停止'],['leaveGuard','toggle','プレイ中に閉じる前に確認'],['lowPower','toggle','省電力モード(演出を軽く)'],['prefetch','toggle','選択中の曲の音源を先読み'],['breakReminder','toggle','60分ごとに休憩の案内']]]];
function settingsBody(){
  const wrap=h('div',{class:'plus-settings'});
  for(const[group,items]of SCHEMA){const fs=h('fieldset',{class:'plus-group'},h('legend',{text:group}));
    for(const[k,type,label,opt]of items){let control;
      if(type==='toggle'){control=h('input',{type:'checkbox',id:'plus-'+k});control.checked=!!P[k];control.addEventListener('change',()=>{P[k]=control.checked;afterChange(k);});fs.append(h('label',{class:'plus-toggle'},control,' '+label));continue;}
      if(type==='select'){control=h('select',{id:'plus-'+k},...Object.entries(opt).map(([v,t])=>h('option',{value:v,text:t})));control.value=P[k];control.addEventListener('change',()=>{P[k]=control.value;afterChange(k);});}
      else if(type==='range'){const[min,max,stepv,unit]=opt;const out=h('output',{text:P[k]+unit});control=h('input',{type:'range',id:'plus-'+k,min,max,step:stepv,value:P[k]});control.addEventListener('input',()=>{P[k]=Number(control.value);out.textContent=P[k]+unit;afterChange(k);});fs.append(h('label',{class:'plus-range'},label+' ',out,control));continue;}
      else if(type==='number'){const[min,max,stepv]=opt;control=h('input',{type:'number',id:'plus-'+k,min,max,step:stepv,value:P[k],inputmode:'numeric'});control.addEventListener('change',()=>{P[k]=clamp(Math.round(Number(control.value)||0),min,max);control.value=P[k];afterChange(k);});}
      fs.append(h('label',{class:'plus-select'},label,control));}
    wrap.append(fs);}
  wrap.append(h('fieldset',{class:'plus-group'},h('legend',{text:'キー割り当て'}),keyEditor()));
  wrap.append(h('fieldset',{class:'plus-group'},h('legend',{text:'判定タイミング'}),h('p',{class:'muted small',text:'音に合わせてタップし、あなたに合う判定タイミングを計ります。'}),h('button',{type:'button',class:'secondary',text:'判定調整ウィザードを開く',onclick:calibrate})));
  wrap.append(slotBox());
  return wrap;}
function afterChange(k){saveP();applyAll();if(k==='lowPower')applyLowPower();if(['sudden','hidden','challenge'].includes(k))renderSelection();if(k==='palette')renderPads();if(k==='wakeLock')updateWake();}
reg('設定','設定のプリセットを3枠に保存');reg('設定','保存したプリセットを読み込み');reg('設定','プリセット枠の名前と日時を表示');
function slotBox(){const box=h('fieldset',{class:'plus-group'},h('legend',{text:'設定のプリセット'}));const render=()=>{const slots=read(KEY.slots,[]);box.querySelectorAll('.plus-slot').forEach(x=>x.remove());for(let i=0;i<3;i++){const s=slots[i];box.append(h('div',{class:'plus-slot plus-row'},h('b',{text:`枠${i+1}`}),h('small',{text:s?new Date(s.date).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'空き'}),h('button',{type:'button',class:'plus-chip',text:'今の設定を保存',onclick:()=>{const all=read(KEY.slots,[]);all[i]={date:Date.now(),preferences:{...preferences},plus:{...P}};write(KEY.slots,all);render();toast(`枠${i+1}に保存しました。`);}}),h('button',{type:'button',class:'plus-chip',text:'読み込む',disabled:!s,onclick:()=>{const all=read(KEY.slots,[]);const v=all[i];if(!v)return;Object.assign(preferences,v.preferences);save('pulse-settings-v2',preferences);Object.assign(P,v.plus);saveP();renderSettings();applyAll();renderPads();renderSelection();toast(`枠${i+1}の設定を読み込みました。`);document.getElementById('plusSettingsDialog')?.close();}})));}};render();return box;}
function openPlusSettings(){modal('plusSettingsDialog','拡張設定',settingsBody()).showModal();}
let lowPowerSaved=null;function applyLowPower(){if(P.lowPower){if(!lowPowerSaved)lowPowerSaved={fx:preferences.fxIntensity,effects:preferences.effects};preferences.fxIntensity=Math.min(preferences.fxIntensity,25);preferences.effects=false;}else if(lowPowerSaved){preferences.fxIntensity=lowPowerSaved.fx;preferences.effects=lowPowerSaved.effects;lowPowerSaved=null;}save('pulse-settings-v2',preferences);renderSettings();}

/* header buttons */
reg('メニュー','ヘッダーに「拡張設定」ボタン');reg('メニュー','ヘッダーに「記録と統計」ボタン');reg('メニュー','ヘッダーに「改良一覧」ボタン');reg('メニュー','プレイ設定から拡張設定へ移動できる');
const nav=document.querySelector('.app-header nav');
nav.append(h('button',{id:'plusSettingsButton',class:'nav-button',type:'button',text:'拡張 ✚',onclick:openPlusSettings}),h('button',{id:'plusStatsButton',class:'nav-button',type:'button',text:'記録',onclick:openStats}),h('button',{id:'plusCatalogButton',class:'nav-button',type:'button',text:'改良一覧',onclick:openCatalog}));
document.querySelector('#settingsDialog #resetSettings').before(h('button',{type:'button',class:'secondary',text:'拡張設定を開く ✚',onclick:()=>{$('settingsDialog').close();openPlusSettings();}}));

/* =====================================================================
   10. ヘルプ・案内
   ===================================================================== */
reg('案内','初回のチュートリアル(3ステップ)');reg('案内','選曲画面のヒントを順に表示');reg('案内','判定幅の図解');reg('案内','用語集');reg('案内','改良一覧(この300項目)を表示');reg('案内','バージョン表示');reg('案内','キーボード操作の一覧');
const VERSION='PULSE PLUS 1.0 (2026-11-29)';
function openShortcuts(){modal('plusKeysDialog','キーボード操作',h('div',{class:'plus-keys-help',html:`<h3>選曲</h3><p>↑↓ 曲を移動 · Home/End 先頭/末尾 · Enter 開始 · Shift+Enter AUTO · 1/2/3 難易度 · 4/6/8 レーン数 · P 試聴 · L 歌詞 · F お気に入り · / 検索 · , 設定 · ? この一覧</p><h3>プレイ中</h3><p>${esc(keyLabels.join(' '))} レーン · Space/Esc 一時停止 · + − ノーツ速度 · [ ] SUDDEN · M ミュート</p><h3>一時停止中</h3><p>Space 再開 · R 最初から · Q 選曲へ</p><h3>結果</h3><p>R/Enter 再挑戦 · N 次の曲 · Esc 選曲へ</p><h3>ゲームパッド</h3><p>十字キー・ABXY・肩ボタンでレーン入力、STARTで一時停止。選曲は十字キーとA。</p>`})).showModal();}
function openCatalog(){const cats=[...new Set(CATALOG.map(c=>c.cat))];const body=h('div',{class:'plus-catalog'},h('p',{class:'muted small',text:`${VERSION} — 全${CATALOG.length}項目`}),...cats.map(c=>h('details',{},h('summary',{text:`${c} (${CATALOG.filter(x=>x.cat===c).length})`}),h('ol',{},...CATALOG.filter(x=>x.cat===c).map(x=>h('li',{text:`${x.id} ${x.title}`}))))));modal('plusCatalogDialog','改良一覧',body).showModal();}
const help=$('helpDialog');
help.append(h('div',{class:'plus-help'},h('h3',{text:'判定幅の図解'}),diagram(),h('h3',{text:'用語集'}),h('dl',{class:'plus-glossary',html:'<dt>GROOVE</dt><dd>演奏の調子。最後に70%以上でクリア。</dd><dt>FAST / SLOW</dt><dd>早すぎ/遅すぎた入力。平均を見て判定タイミングを調整できます。</dd><dt>SUDDEN / HIDDEN</dt><dd>奥・手前のレーンを隠すカバー。見切りの練習に。</dd><dt>KPS</dt><dd>1秒あたりの打鍵数。</dd><dt>MIRROR</dt><dd>譜面の左右反転。</dd>'}),h('p',{class:'plus-row'},h('button',{type:'button',class:'secondary',text:'キーボード操作',onclick:openShortcuts}),h('button',{type:'button',class:'secondary',text:'チュートリアル',onclick:()=>tutorial(true)}),h('button',{type:'button',class:'secondary',text:'改良一覧',onclick:openCatalog})),h('p',{class:'muted small',text:VERSION})));
function diagram(){const box=h('div',{class:'plus-diagram'});for(const d of ['easy','normal','hard']){const t=Core.TIMING[d],max=150;box.append(h('div',{class:'plus-diag-row'},h('b',{text:difficultyNames[d]}),h('span',{class:'plus-diag-bar'},h('i',{class:'good',style:`width:${t.good*1000/max*100}%`}),h('i',{class:'great',style:`width:${t.great*1000/max*100}%`}),h('i',{class:'perfect',style:`width:${t.perfect*1000/max*100}%`})),h('small',{text:`±${Math.round(t.perfect*1000)} / ${Math.round(t.great*1000)} / ${Math.round(t.good*1000)}ms`})));}return box;}
const tips=['ヒント: ↑↓で曲を選び、Enterでそのまま開始できます。','ヒント: 「記録」から過去のプレイや統計を見られます。','ヒント: 結果画面の「判定のズレ」で、早押し・遅押しのクセが分かります。','ヒント: SUDDEN で奥を隠すと、速い譜面が見やすくなることがあります。','ヒント: ☆でお気に入りに入れると、絞り込みで素早く選べます。','ヒント: ゲームパッドでも遊べます。','ヒント: 「拡張 ✚」で配色・文字サイズ・音の種類を変えられます。'];
const tipLine=h('p',{id:'plusTip',class:'plus-tip'});document.querySelector('.library-note').after(tipLine);let tipIndex=Math.floor(Math.random()*tips.length);const rotateTip=()=>{tipLine.textContent=tips[tipIndex++%tips.length];};rotateTip();setInterval(()=>{if(app.screen==='select'&&!P.reduce)rotateTip();},9000);
function tutorial(force=false){if(!force&&read(KEY.seen,false))return;const steps=[['ようこそ PULSE へ','奥から迫るノーツが手前の白いラインに重なったら、キーかパッドを押します。長いノーツは終点まで押し続けます。'],['選曲のコツ','↑↓キーや☆お気に入り、並べ替えで曲を探せます。まずはEASYの4レーンから。'],['上達のために','結果画面のズレ分析や「判定調整ウィザード」で、あなたに合うタイミングに合わせましょう。']];let i=0;const title=h('h3'),text=h('p'),count=h('small',{class:'muted'}),next=h('button',{type:'button',class:'primary',text:'次へ'});const d=modal('plusTutorial','はじめての方へ',count,title,text,next);const show=()=>{count.textContent=`${i+1} / ${steps.length}`;title.textContent=steps[i][0];text.textContent=steps[i][1];next.textContent=i===steps.length-1?'はじめる':'次へ';};next.addEventListener('click',()=>{if(++i>=steps.length){d.close();return;}show();});d.addEventListener('close',()=>write(KEY.seen,true),{once:true});show();if(force)d.showModal();else{const card=h('section',{id:'plusTutorialCard',class:'plus-dialog plus-coach','aria-label':'はじめての方へ'});card.append(...d.childNodes);d.remove();d.close=()=>{card.remove();write(KEY.seen,true);};(document.querySelector('#selectScreen .collection')||document.body).prepend(card);}}

/* =====================================================================
   11. アクセシビリティ
   ===================================================================== */
reg('見やすさ','本文へ移動するスキップリンク');reg('見やすさ','ボタンの説明(title)を補完');reg('見やすさ','曲の行に記録を含む読み上げ名');reg('見やすさ','ダイアログを閉じたらフォーカスを戻す');
const skip=h('a',{href:'#selectScreen',class:'plus-skip',text:'曲の一覧へ移動'});document.body.prepend(skip);
const live_=h('div',{id:'plusLive',class:'plus-sr','aria-live':'polite','aria-atomic':'true'});document.body.append(live_);
function announce(t){live_.textContent='';setTimeout(()=>{live_.textContent=t;},20);}
for(const b of document.querySelectorAll('button'))if(!b.title&&b.getAttribute('aria-label'))b.title=b.getAttribute('aria-label');
let lastFocus=null;document.addEventListener('focusin',e=>{if(!e.target.closest('dialog'))lastFocus=e.target;});
new MutationObserver(ms=>{for(const m of ms)if(m.target.tagName==='DIALOG'&&m.attributeName==='open'&&!m.target.open&&lastFocus&&document.contains(lastFocus))setTimeout(()=>{try{lastFocus.focus({preventScroll:true});}catch{}},0);}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});

/* =====================================================================
   12. 安定性
   ===================================================================== */
let wake=null;async function updateWake(){try{if(P.wakeLock&&app.screen==='play'&&!document.hidden&&'wakeLock' in navigator){if(!wake){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null;});}}else if(wake){await wake.release();wake=null;}}catch{wake=null;}}
const baseStart=window.start;
window.start=async function(auto=false,options=null){
  resetLive();assistQueue=new Set();failing=false;muted=false;
  await baseStart(auto,options);
  if(app.screen==='play'){updateWake();if(P.telop&&!(options?.repeat)){telop.innerHTML=`<small>${esc(app.track.genre)}</small><strong>${esc(app.track.title)}</strong><span>${esc(app.track.artist||'')}</span>`;telop.classList.remove('on');void telop.offsetWidth;telop.classList.add('on');}
    if(P.hueShift){const hue=(tracks.indexOf(app.track)*37)%360;field.style.setProperty('--plus-hue',hue+'deg');field.classList.add('plus-hue');}else field.classList.remove('plus-hue');}
  else if(app.screen==='select'&&!options?.repeat){const msg=$('toast').textContent||'';if(/読み込めませんでした|通信/.test(msg))showRetry(auto,options);}
};
function showRetry(auto,options){const t=$('toast');t.hidden=false;t.append(' ',h('button',{type:'button',class:'plus-chip',text:'再試行',onclick:()=>{t.hidden=true;window.start(auto,options);}}));}
const baseGoHome=window.goHome;window.goHome=async function(){await baseGoHome();updateWake();field.classList.remove('plus-pace');};
for(const id of ['homeButton','quitButton','resultHomeButton']){$(id).removeEventListener('click',baseGoHome);$(id).addEventListener('click',()=>window.goHome());}
document.addEventListener('visibilitychange',updateWake);
window.addEventListener('beforeunload',e=>{if(P.leaveGuard&&app.screen==='play'&&['playing','paused','resuming'].includes(app.state)){e.preventDefault();e.returnValue='';}});
const orient=()=>{if(P.rotatePause&&app.screen==='play'&&app.state==='playing'){pause();toast('画面の向きが変わったため一時停止しました。');}};
matchMedia('(orientation: portrait)').addEventListener('change',orient);
window.addEventListener('offline',()=>toast('通信が切れました。読み込み済みの曲はそのまま遊べます。'));
window.addEventListener('online',()=>toast('通信が戻りました。'));
try{localStorage.setItem('pulse-plus-probe','1');localStorage.removeItem('pulse-plus-probe');}catch{setTimeout(()=>toast('この環境では記録を保存できません(プライベートモード等)。プレイはそのまま楽しめます。'),800);}
let prefetchTimer=null;const prefetched=new Set();
window.addEventListener('pulse:selection',()=>{clearTimeout(prefetchTimer);if(!P.prefetch||navigator.connection?.saveData)return;const t=app.track;prefetchTimer=setTimeout(()=>{if(prefetched.has(t.src)||app.screen!=='select')return;prefetched.add(t.src);fetch(t.src,{priority:'low'}).then(r=>r.ok&&r.arrayBuffer()).catch(()=>prefetched.delete(t.src));},2500);});
let playSince=0;setInterval(()=>{if(!P.breakReminder)return;if(app.screen==='play'&&app.state==='playing'){playSince+=60;if(playSince>=3600){playSince=0;toast('60分遊びました。目と指を休めましょう。');}}},60000);

/* =====================================================================
   13. 歌詞の追加機能
   ===================================================================== */
reg('歌詞','歌詞ダイアログ内の検索');reg('歌詞','歌詞をコピー');reg('歌詞','推定時刻からLRCを書き出す');reg('歌詞','読み込んだLRCを削除');
const nextLine=h('span',{id:'plusLyricNext',class:'plus-lyric-next'});$('lyricCurrent').after(nextLine);
setInterval(()=>{if(app.screen!=='play'||!P.lyricNext){nextLine.textContent='';return;}const t=clock()-Core.LEAD-(Number(lyricOffsets[app.track.id])||0);const n=timedLyrics.find(l=>l.time>t&&l.text);nextLine.textContent=n?'次: '+n.text:'';},250);
const lyricTools=h('div',{class:'plus-lyric-tools'});const lyricSearch=h('input',{type:'search',id:'plusLyricSearch',placeholder:'歌詞を検索','aria-label':'歌詞を検索'});
lyricTools.append(lyricSearch,h('button',{type:'button',class:'plus-chip',text:'⎘ 歌詞をコピー',onclick:()=>copyText(app.track.lyrics||'', '歌詞をコピーしました。')}),h('button',{type:'button',class:'plus-chip',text:'⤓ LRCを書き出す',onclick:()=>{const lines=activeLyrics().filter(l=>l.text);if(!lines.length){toast('時刻付きの歌詞がありません。');return;}const t=s=>`[${String(Math.floor(s/60)).padStart(2,'0')}:${(s%60).toFixed(2).padStart(5,'0')}]`;const text=lines.map(l=>t(Math.max(0,l.time))+l.text).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}));a.download=`${app.track.title}.lrc`;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);}}),h('button',{type:'button',class:'plus-chip',id:'plusLrcDelete',text:'LRCを削除',onclick:()=>{if(!lrcFiles[app.track.id]){toast('この曲に読み込んだLRCはありません。');return;}if(!confirm('この曲に読み込んだLRCを削除しますか？'))return;delete lrcFiles[app.track.id];save('pulse-lyrics-v2',lrcFiles);$('lyricsDialog').close();openLyrics();toast('LRCを削除しました。');}}));
$('lyricsStatus').after(lyricTools);
lyricSearch.addEventListener('input',()=>{const q=norm(lyricSearch.value.trim());let first=null;document.querySelectorAll('#lyricsText .lyric-line').forEach(el=>{const hit=q&&norm(el.textContent).includes(q);el.classList.toggle('plus-hit',!!hit);if(hit&&!first)first=el;});first?.scrollIntoView({block:'center'});});
$('lyricsDialog').addEventListener('close',()=>{lyricSearch.value='';});

/* =====================================================================
   14. 細かな使い勝手
   ===================================================================== */
reg('使い勝手','選曲画面のトップへ戻るボタン');reg('使い勝手','通知の閉じるボタン');reg('使い勝手','通知を順番に表示(連続しても消えない)');reg('使い勝手','通知の表示時間を文字数で調整');reg('使い勝手','タッチ端末でのホバー誤反応を防止');reg('使い勝手','プレイ中の文字選択を防止');reg('使い勝手','プレイ中のスクロール・ピンチを防止');reg('使い勝手','ホーム画面起動時の安全領域に対応');reg('使い勝手','縦持ち8レーンでは横持ちを案内');
const toTop=h('button',{id:'plusToTop',class:'plus-totop',type:'button','aria-label':'ページの先頭へ',text:'↑'});document.body.append(toTop);toTop.addEventListener('click',()=>window.scrollTo({top:0,behavior:P.reduce?'auto':'smooth'}));window.addEventListener('scroll',()=>{toTop.classList.toggle('on',scrollY>500&&app.screen!=='play');},{passive:true});
const toastEl=$('toast');const queue=[];let showing=false;
window.toast=function(message){queue.push(String(message));if(!showing)nextToast();};
function nextToast(){const m=queue.shift();if(m==null){showing=false;return;}showing=true;toastEl.replaceChildren(h('span',{text:m}),h('button',{type:'button',class:'plus-toast-close','aria-label':'通知を閉じる',text:'×',onclick:()=>{clearTimeout(toastTimer);toastEl.hidden=true;nextToast();}}));toastEl.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{toastEl.hidden=true;setTimeout(nextToast,150);},clamp(2500+m.length*70,3000,9000));}
const orientNote=h('div',{id:'plusRotate',class:'plus-rotate','aria-hidden':'true',text:'8レーンは横持ちがおすすめです'});field.append(orientNote);
setInterval(()=>{orientNote.classList.toggle('on',app.screen==='play'&&app.lanes===8&&innerHeight>innerWidth&&innerWidth<600&&clock()<Core.LEAD+3);},500);

/* =====================================================================
   finalize
   ===================================================================== */
applyKeys();applyAll();if(P.lowPower)applyLowPower();renderPads();renderSelection();
setTimeout(()=>tutorial(false),600);
if(CATALOG.length!==300)console.warn('PULSE PLUS catalog size',CATALOG.length);
function modal(id,title,...content){document.getElementById(id)?.remove();const d=h('dialog',{id,class:'plus-dialog'},h('div',{class:'modal-head'},h('div',{},h('small',{text:'PULSE PLUS'}),h('h2',{text:title})),h('button',{class:'icon-button',type:'button','aria-label':'閉じる',text:'×',onclick:()=>d.close()})),...content);d.addEventListener('close',()=>setTimeout(()=>d.remove(),0));document.body.append(d);return d;}
async function copyText(text,done){try{await navigator.clipboard.writeText(text);toast(done);}catch{const ta=h('textarea',{class:'plus-sr'});ta.value=text;document.body.append(ta);ta.select();try{document.execCommand('copy');toast(done);}catch{toast('コピーできませんでした。');}ta.remove();}}
globalThis.PULSE_PLUS={version:VERSION,catalog:CATALOG,settings:P,history:()=>history,favorites:()=>[...favs],lastResult:()=>lastResult,visibleTracks:()=>visibleTracks().map(x=>x.t.id),openStats,openPlusSettings,openCatalog,openShortcuts,calibrate};
})();
