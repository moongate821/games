'use strict';
/* ASTRA PLUS — 300 improvements layered on top of app.js through ASTRA_API and astra:* events.
   Charts, judgment windows, scoring and the record key (astra-records-v1, "id:mode") are not changed.
   New data lives under astra-plus-* keys. */
(()=>{
const API=globalThis.ASTRA_API;if(!API)return;
const C=globalThis.AstraCore,tracks=API.tracks,$=id=>document.getElementById(id);
const VERSION='ASTRA PLUS 1.0 (2026-11-29)';
const CATALOG=[];const reg=(cat,title)=>{if(CATALOG.some(c=>c.title===title))return;CATALOG.push({id:'A'+String(CATALOG.length+1).padStart(3,'0'),cat,title});};
const KEY={prefs:'astra-plus-settings-v1',favs:'astra-plus-favorites-v1',hist:'astra-plus-history-v1',ui:'astra-plus-ui-v1',slots:'astra-plus-slots-v1',seen:'astra-plus-tutorial-v1'};
const read=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??f;}catch{return f;}};
let storageWarned=false;
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{if(!storageWarned){storageWarned=true;toast('この端末に保存できませんでした。プライベートモードや空き容量を確認してください。');}return false;}};
const h=(tag,attrs={},...kids)=>{const e=document.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(k==='class')e.className=v;else if(k==='text')e.textContent=v;else if(k==='html')e.innerHTML=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(v!==false&&v!=null)e.setAttribute(k,v===true?'':v);}for(const kid of kids.flat())if(kid!=null)e.append(kid);return e;};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fill=(el,...kids)=>el.replaceChildren(...kids.flat().filter(k=>k!=null&&k!==false));
const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
const fmtLong=s=>{s=Math.round(s);const hh=Math.floor(s/3600),mm=Math.floor(s%3600/60);return hh?`${hh}時間${mm}分`:`${mm}分${s%60}秒`;};
const MODE_NAMES={easy:'EASY',normal:'NORMAL',hard:'EXPERT'},MODES=['easy','normal','hard'];
const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));
const vibrate=ms=>{if(P.vibrate&&navigator.vibrate)try{navigator.vibrate(ms);}catch{}};

/* ---------- settings ---------- */
const PD={sort:'number',sortDir:1,filter:'all',hud:true,hudSide:'left',hudOpacity:85,hitSound:'off',hitVolume:40,musicVolume:100,vibrate:false,countdown:3,countdownTick:true,
 palette:'standard',text:'standard',judgeSize:'standard',lyricSize:'standard',hideLyrics:false,hideHint:false,hideNext:false,reduce:false,announce:false,
 wakeLock:true,rotatePause:true,leaveGuard:true,breakReminder:true,prefetch:true,mediaSession:true,previewLength:15,previewFade:true,
 autoNext:false,autoRetry:false,challenge:'off',challengeAccuracy:90,targetScore:0,milestones:true,lastTen:true,clock:false,missWarn:true,titleUpdate:true};
const P={...PD,...read(KEY.prefs,{})};
const saveP=()=>write(KEY.prefs,P);
const favs=new Set(read(KEY.favs,[]).filter(id=>tracks.some(t=>t.id===id)));
let history=read(KEY.hist,[]);if(!Array.isArray(history))history=[];
const ui=read(KEY.ui,{});const saveUi=()=>write(KEY.ui,ui);

/* ---------- chart helpers (read only) ---------- */
const infoCache=new Map();
function chartInfo(t,mode){const k=t.id+'|'+mode;if(infoCache.has(k))return infoCache.get(k);const n=C.chart(t,mode);const traces=n.filter(x=>x.type==='trace').length;let peak=0,j=0;for(let i=0;i<n.length;i++){while(n[i].time-n[j].time>4)j++;peak=Math.max(peak,i-j+1);}const nps=n.length/Math.max(1,t.duration);const info={count:n.length,traces,taps:n.length-traces,peak:peak/4,nps,level:clamp(Math.round(nps*4.2+(mode==='hard'?3:mode==='normal'?1:0)),1,15)};infoCache.set(k,info);return info;}
const recOf=(id,mode)=>API.records[id+':'+mode];
const histFor=(id,mode)=>history.filter(r=>r.id===id&&(mode==null||r.mode===mode));
const rankOf=a=>a>=99?'S+':a>=95?'S':a>=90?'A':a>=80?'B':a>=65?'C':'D';
const nextRank=a=>a<65?[65,'C']:a<80?[80,'B']:a<90?[90,'A']:a<95?[95,'S']:a<99?[99,'S+']:null;
const timing=mode=>{const m=C.MODES[mode];return{perfect:m.perfect,great:m.window*.78,good:m.window};};

/* ---------- toast queue (own element, separate from the game's toast) ---------- */
const toastEl=h('div',{id:'plusToast',class:'plus-toast',role:'status','aria-live':'polite',hidden:true});document.body.append(toastEl);
const queue=[];let showing=false,toastTimer=null;
function toast(text,action){queue.push({text,action});if(queue.length>4)queue.splice(0,queue.length-4);if(!showing)nextToast();}
function nextToast(){const m=queue.shift();if(!m){showing=false;toastEl.hidden=true;return;}showing=true;fill(toastEl,h('span',{text:m.text}),m.action?h('button',{type:'button',class:'plus-chip',text:m.action[0],onclick:()=>{m.action[1]();closeToast();}}):null,h('button',{type:'button',class:'plus-x','aria-label':'閉じる',text:'×',onclick:closeToast}));toastEl.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(closeToast,m.action?9000:4200);}
function closeToast(){clearTimeout(toastTimer);toastEl.hidden=true;setTimeout(nextToast,160);}
['通知を順番に表示(重ならない)','通知に閉じるボタン','通知から再試行などの操作'].forEach(t=>reg('通知',t));

/* =====================================================================
   1. 選曲・ライブラリ
   ===================================================================== */
const SORTS={number:'収録順',title:'曲名順',bpmUp:'BPMが遅い順',bpmDown:'BPMが速い順',lenUp:'短い順',lenDown:'長い順',stars:'星が多い順',best:'自己ベスト順',recent:'最近遊んだ順',plays:'よく遊ぶ順',fav:'お気に入り優先'};
for(const v of Object.values(SORTS))reg('選曲','並べ替え: '+v);
const FILTERS={all:'すべて',fav:'お気に入り',unplayed:'未プレイ',uncleared:'80%未満',cleared:'80%以上',full:'星座完成済み',notfull:'星座未完成',short:'2分30秒以内',long:'2分30秒より長い',fast:'BPM160以上'};
for(const v of Object.values(FILTERS).slice(1))reg('選曲','絞り込み: '+v);
['並べ替えの昇順・降順の切り替え','並べ替えと絞り込みを記憶','曲名のひらがな・カタカナを区別せず検索','全角・半角を区別せず検索','ジャンル・作者名でも検索','「#5」で番号指定の検索','「bpm>160」など速さ条件の検索','検索の消去ボタン','Escで検索を消去','表示中の曲数を表示','前回の検索語を記憶','該当なしのときの案内'].forEach(t=>reg('選曲',t));
const foldContent=$('libraryFold').querySelector('.fold-content');
const search=$('songSearch');search.placeholder='曲名・ジャンル・#番号・bpm>160';search.setAttribute('aria-label','曲を探す(曲名・ジャンル・番号・BPM)');search.autocomplete='off';
const clearSearch=h('button',{type:'button',id:'plusClearSearch',class:'plus-chip plus-clear',text:'×','aria-label':'検索を消す',hidden:true});
const sortSel=h('select',{id:'plusSort','aria-label':'並べ替え'},Object.entries(SORTS).map(([v,l])=>h('option',{value:v,text:l})));
const dirBtn=h('button',{type:'button',id:'plusSortDir',class:'plus-chip','aria-label':'並び順を反転'});
const filterSel=h('select',{id:'plusFilter','aria-label':'絞り込み'},Object.entries(FILTERS).map(([v,l])=>h('option',{value:v,text:l})));
const countLine=h('p',{id:'plusCount',class:'plus-count','aria-live':'polite'});
const emptyHint=h('p',{id:'plusEmpty',class:'plus-empty',hidden:true,text:'該当する曲がありません。検索語や絞り込みを変えてみてください。'});
const searchRow=h('div',{class:'plus-search-row'});search.before(searchRow);searchRow.append(search,clearSearch);foldContent.prepend(searchRow,h('div',{class:'plus-tools'},sortSel,dirBtn,filterSel),countLine);
foldContent.append(emptyHint);
search.value=ui.libraryOpen?(ui.search||''):'';sortSel.value=SORTS[P.sort]?P.sort:'number';filterSel.value=FILTERS[P.filter]?P.filter:'all';
function parseQuery(q){const out={text:[],num:null,bpm:null};for(const p of q.trim().split(/\s+/).filter(Boolean)){let m;if((m=p.match(/^#(\d+)$/)))out.num=Number(m[1]);else if((m=p.match(/^bpm(<=|>=|<|>|=)(\d+)$/i)))out.bpm=[m[1],Number(m[2])];else out.text.push(norm(p));}return out;}
const bpmOk=(b,[op,v])=>op==='>'?b>v:op==='>='?b>=v:op==='<'?b<v:op==='<='?b<=v:b===v;
function lastPlay(id){for(let i=history.length-1;i>=0;i--)if(history[i].id===id)return history[i].date;return 0;}
function view(list){
 const q=parseQuery(search.value),mode=API.mode;
 let out=tracks.filter(t=>{const i=tracks.indexOf(t)+1;if(q.num!=null&&i!==q.num)return false;if(q.bpm&&!bpmOk(t.bpm||0,q.bpm))return false;const hay=norm(t.title+' '+t.genre+' '+t.artist+' '+t.category);if(!q.text.every(w=>hay.includes(w)))return false;
  const r=recOf(t.id,mode);switch(P.filter){case'fav':return favs.has(t.id);case'unplayed':return!r;case'uncleared':return!r||r.accuracy<80;case'cleared':return r&&r.accuracy>=80;case'full':return r?.full;case'notfull':return!r?.full;case'short':return t.duration<=150;case'long':return t.duration>150;case'fast':return(t.bpm||0)>=160;}return true;});
 if(API.filter!=='all')out=out.filter(t=>t.category===API.filter);
 const key={number:t=>tracks.indexOf(t),title:t=>t.title,bpmUp:t=>t.bpm||0,bpmDown:t=>-(t.bpm||0),lenUp:t=>t.duration,lenDown:t=>-t.duration,stars:t=>-chartInfo(t,mode).count,best:t=>-(recOf(t.id,mode)?.score||0),recent:t=>-lastPlay(t.id),plays:t=>-histFor(t.id).length,fav:t=>favs.has(t.id)?0:1}[P.sort]||(t=>tracks.indexOf(t));
 out.sort((a,b)=>{const x=key(a),y=key(b);const c=typeof x==='string'?x.localeCompare(y,'ja'):x-y;return(c||tracks.indexOf(a)-tracks.indexOf(b))*P.sortDir;});
 countLine.textContent=`${out.length} / ${tracks.length} 曲を表示`;emptyHint.hidden=!!out.length;clearSearch.hidden=!search.value;
 return out;
}
API.hooks.view=view;
const visible=()=>[...$('songSelect').options].map(o=>o.value);
function renderDir(){dirBtn.textContent=P.sortDir>0?'↑ 昇順':'↓ 降順';}
renderDir();
search.addEventListener('input',()=>{ui.search=search.value;saveUi();});
search.addEventListener('keydown',e=>{if(e.key==='Escape'&&search.value){e.preventDefault();e.stopPropagation();clearSearch.click();}});
clearSearch.addEventListener('click',()=>{search.value='';ui.search='';saveUi();API.refresh();search.focus();});
sortSel.addEventListener('change',()=>{P.sort=sortSel.value;saveP();API.refresh();});
dirBtn.addEventListener('click',()=>{P.sortDir*=-1;saveP();renderDir();API.refresh();});
filterSel.addEventListener('change',()=>{P.filter=filterSel.value;saveP();API.refresh();});
$('libraryFold').addEventListener('toggle',()=>{ui.libraryOpen=$('libraryFold').open;saveUi();});
reg('選曲','曲一覧の開閉状態を記憶');
if(ui.libraryOpen)$('libraryFold').open=true;

/* favorites / random / prev-next */
['お気に入り登録(☆ボタン・Fキー)','一覧にお気に入りの★印','ランダムに1曲選ぶ','未クリア曲からおまかせ','前の曲・次の曲ボタン','最後に選んだ曲を記憶','最後に選んだ難易度を記憶','難易度のワンタップ切り替えボタン','難易度ボタンに星の数','一覧に各曲のプレイ回数','一覧にランク表示'].forEach(t=>reg('選曲',t));
const artBox=document.querySelector('.selected-art');
const favBtn=h('button',{type:'button',id:'plusFav',class:'plus-chip','aria-pressed':'false'});
const randBtn=h('button',{type:'button',id:'plusRandom',class:'plus-chip',text:'⚄ ランダム'});
const omakase=h('button',{type:'button',id:'plusOmakase',class:'plus-chip',text:'✧ 未クリアからおまかせ'});
const prevBtn=h('button',{type:'button',id:'plusPrev',class:'plus-chip',text:'‹ 前の曲','aria-label':'前の曲'});
const nextBtn=h('button',{type:'button',id:'plusNext',class:'plus-chip',text:'次の曲 ›','aria-label':'次の曲'});
const previewBtn=h('button',{type:'button',id:'plusPreview',class:'plus-chip',text:'▶ 試聴','aria-pressed':'false'});
const modeRow=h('div',{class:'plus-modes',role:'group','aria-label':'難易度'},MODES.map(m=>h('button',{type:'button',class:'plus-mode','data-mode':m},h('b',{text:MODE_NAMES[m]}),h('small'))));
document.querySelector('.aux-actions').after(h('div',{class:'plus-pick'},prevBtn,nextBtn,randBtn,omakase,favBtn,previewBtn),modeRow);
function select(id){if(!id||API.state!=='home')return;stopPreview();API.select(id);}
function step(d){const l=visible();if(!l.length)return;const i=l.indexOf(API.track.id);select(l[(i<0?0:(i+d+l.length)%l.length)]);}
function toggleFav(id=API.track.id){if(favs.has(id))favs.delete(id);else favs.add(id);write(KEY.favs,[...favs]);API.refresh();const t=tracks.find(x=>x.id===id);toast(favs.has(id)?`お気に入りに追加: ${t.title}`:`お気に入りから外しました: ${t.title}`);}
favBtn.addEventListener('click',()=>toggleFav());
randBtn.addEventListener('click',()=>{const l=visible().filter(id=>id!==API.track.id);if(l.length)select(l[Math.floor(Math.random()*l.length)]);});
omakase.addEventListener('click',()=>{const l=tracks.filter(t=>{const r=recOf(t.id,API.mode);return!r||r.accuracy<80;});if(!l.length){toast('この難易度はすべて80%以上です。次の難易度に挑戦してみましょう。');return;}const t=l[Math.floor(Math.random()*l.length)];if(!visible().includes(t.id)){search.value='';P.filter='all';filterSel.value='all';saveP();}select(t.id);toast('おまかせ: '+t.title);});
prevBtn.addEventListener('click',()=>step(-1));nextBtn.addEventListener('click',()=>step(1));
modeRow.addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(b)API.setMode(b.dataset.mode);});
{const t=tracks.find(x=>x.id===ui.track);if(t)API.select(t.id);if(MODES.includes(ui.mode))API.setMode(ui.mode);}

/* detail facts */
['詳細: BPM','詳細: ジャンル','詳細: 作者','詳細: タップとTRACEの数','詳細: 1秒あたりの星の数','詳細: 最も忙しい4秒の密度','詳細: 推定レベル','詳細: 3難易度のベスト','詳細: ベストのランク','詳細: 次のランクまで','詳細: プレイ回数','詳細: 合計プレイ時間','詳細: 前回のプレイ日時','詳細: 歌詞の照合行数','曲情報をコピー','この譜面の最近5回の記録','この譜面の初クリア日','この譜面のベストを消す(確認つき)'].forEach(t=>reg('曲の詳細',t));
const facts=h('div',{id:'plusFacts',class:'plus-facts'});
const recent=h('div',{id:'plusRecent',class:'plus-recent'});
const detailActions=h('div',{class:'plus-pick'},h('button',{type:'button',id:'plusCopyInfo',class:'plus-chip',text:'⎘ 曲情報をコピー',onclick:copyInfo}),h('button',{type:'button',id:'plusDeleteBest',class:'plus-chip plus-danger',text:'この譜面のベストを消す',onclick:deleteBest}));
const detailFold=h('details',{id:'plusDetailFold',class:'fold plus-detail'},h('summary',{text:'曲の詳細・記録'}),h('div',{class:'fold-content'},facts,recent,detailActions));
modeRow.after(detailFold);if(ui.detailOpen)detailFold.open=true;detailFold.addEventListener('toggle',()=>{ui.detailOpen=detailFold.open;saveUi();});
const fact=(l,v)=>h('div',{},h('small',{text:l}),h('strong',{text:String(v)}));
function renderDetail(){
 const t=API.track,mode=API.mode,i=chartInfo(t,mode),r=recOf(t.id,mode),runs=histFor(t.id),last=runs.at(-1),time=runs.reduce((s,x)=>s+(x.seconds||0),0),nr=r?nextRank(r.accuracy):null,sync=t.lyricSyncSummary;
 facts.replaceChildren(fact('BPM',t.bpm||'—'),fact('ジャンル',t.genre||t.category),fact('作者',t.artist||'—'),fact('タップ / TRACE',`${i.taps} / ${i.traces}`),fact('密度',i.nps.toFixed(2)+' /秒'),fact('最大密度',i.peak.toFixed(2)+' /秒'),fact('推定レベル','Lv'+i.level),
  ...MODES.map(m=>{const x=recOf(t.id,m);return fact(MODE_NAMES[m]+' ベスト',x?`${x.accuracy.toFixed(1)}%${x.full?' ✧':''}`:'—');}),
  fact('ランク',r?rankOf(r.accuracy):'—'),fact('次のランク',nr?`${nr[1]}まで ${(nr[0]-r.accuracy).toFixed(1)}%`:r?'最高ランク':'—'),fact('プレイ回数',runs.length+'回'),fact('合計時間',fmtLong(time)),
  fact('前回',last?new Date(last.date).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'—'),fact('歌詞の照合',sync?`${sync.alignedLines} / ${sync.authoredLines}行`:'—'));
 const mine=histFor(t.id,mode),first=mine.find(x=>x.accuracy>=80);
 fill(recent,h('h4',{text:`最近の記録 (${MODE_NAMES[mode]})`}),mine.length?h('ol',{},mine.slice(-5).reverse().map(x=>h('li',{text:`${new Date(x.date).toLocaleDateString('ja-JP')} · ${x.score.toLocaleString()}点 · ${x.accuracy.toFixed(1)}% · ${x.maxCombo}コンボ${x.full?' · ✧':''}`}))):h('p',{class:'plus-muted',text:'まだ記録がありません。'}),first?h('p',{class:'plus-muted',text:'初クリア: '+new Date(first.date).toLocaleDateString('ja-JP')}):null);
 favBtn.textContent=favs.has(t.id)?'★ お気に入り':'☆ お気に入り';favBtn.setAttribute('aria-pressed',favs.has(t.id)?'true':'false');
 modeRow.querySelectorAll('[data-mode]').forEach(b=>{const m=b.dataset.mode,x=chartInfo(t,m);b.classList.toggle('active',m===mode);b.setAttribute('aria-pressed',m===mode?'true':'false');b.querySelector('small').textContent=`${x.count}星 · Lv${x.level}`;});
 $('plusDeleteBest').disabled=!r;
}
function decorateList(){for(const b of $('songList').querySelectorAll('.song')){const id=b.dataset.track;if(!id)continue;const r=recOf(id,API.mode),n=histFor(id).length;const meta=b.querySelector('small');if(meta&&!meta.dataset.plus){meta.dataset.plus='1';meta.append(h('span',{class:'plus-row-extra',text:`${n?` · ${n}回`:''}${r?` · ${rankOf(r.accuracy)}`:''}`}));}if(favs.has(id)&&!b.querySelector('.plus-star'))b.querySelector('strong')?.prepend(h('span',{class:'plus-star','aria-label':'お気に入り',text:'★ '}));}}
function copyInfo(){const t=API.track,i=chartInfo(t,API.mode);copy(`ASTRA / ${t.title}\n${t.genre} · BPM ${t.bpm||'—'} · ${fmt(t.duration)}\n${MODE_NAMES[API.mode]}: ${i.count}星 (TRACE ${i.traces}) · Lv${i.level}`,'曲情報をコピーしました。');}
function deleteBest(){const k=API.track.id+':'+API.mode;if(!API.records[k])return;if(!confirm(`「${API.track.title}」${MODE_NAMES[API.mode]} の自己ベストを消します。元に戻せません。よろしいですか？`))return;API.deleteRecord(k);toast('この譜面のベストを消しました。');}
async function copy(text,done){try{await navigator.clipboard.writeText(text);toast(done);}catch{const ta=h('textarea',{class:'plus-offscreen'});ta.value=text;document.body.append(ta);ta.select();try{document.execCommand('copy');toast(done);}catch{toast('コピーできませんでした。');}ta.remove();}}
document.addEventListener('astra:refresh',e=>{ui.track=API.track.id;ui.mode=API.mode;saveUi();renderDetail();decorateList();prefetchNext();if(e.detail.track!==previewFor)stopPreview();});

/* preview */
['曲の試聴(サビ付近から)','試聴の長さを選べる','試聴のフェードイン・アウト','曲を変えると試聴を止める'].forEach(t=>reg('試聴',t));
let previewAudio=null,previewFor=null,previewTimer=null;
// 曲は最大0.8倍。音源が 0 dBFS まで使っているので、判定音（1音 最大0.18）と重なっても上限を超えない余裕を取る（2026-12-23）
function musicLevel(){return clamp(P.musicVolume,0,100)/100*.8;}
function fadeTo(a,to,ms,done){const from=a.volume,t0=performance.now();const f=()=>{const k=clamp((performance.now()-t0)/ms,0,1);try{a.volume=from+(to-from)*k;}catch{}if(k<1)requestAnimationFrame(f);else done?.();};f();}
function stopPreview(){clearTimeout(previewTimer);if(previewAudio){const a=previewAudio;previewAudio=null;if(P.previewFade&&!a.paused)fadeTo(a,0,300,()=>{a.pause();a.removeAttribute('src');});else{a.pause();a.removeAttribute('src');}}previewFor=null;previewBtn.textContent='▶ 試聴';previewBtn.setAttribute('aria-pressed','false');}
previewBtn.addEventListener('click',async()=>{if(previewAudio){stopPreview();return;}const t=API.track;const a=new Audio(t.src);previewAudio=a;previewFor=t.id;a.volume=P.previewFade?0:musicLevel();previewBtn.textContent='■ 停止';previewBtn.setAttribute('aria-pressed','true');
 a.addEventListener('loadedmetadata',()=>{try{a.currentTime=Math.max(0,(a.duration||t.duration)*.35);}catch{}},{once:true});
 try{await a.play();if(previewAudio!==a)return;if(P.previewFade)fadeTo(a,musicLevel(),600);previewTimer=setTimeout(stopPreview,P.previewLength*1000);}catch{if(previewAudio===a){stopPreview();toast('試聴を再生できませんでした。');}}});

/* keyboard on the home screen */
['選曲画面のキー操作: ↑↓で曲を移動','Home/Endで最初・最後の曲','Enterで演奏開始','Shift+EnterでAUTO観賞','1・2・3で難易度','Fでお気に入り','Rでランダム','Pで試聴','Lで歌詞','/で検索欄へ','?でキー操作一覧'].forEach(t=>reg('キー操作',t));
document.addEventListener('keydown',e=>{
 if(API.state!=='home'||document.querySelector('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey)return;
 const tag=e.target.tagName;if(['INPUT','TEXTAREA','SELECT'].includes(tag))return;
 const k=e.key;let done=true;
 if(k==='ArrowDown')step(1);else if(k==='ArrowUp')step(-1);else if(k==='Home')select(visible()[0]);else if(k==='End')select(visible().at(-1));
 else if(k==='Enter'&&tag!=='BUTTON'&&tag!=='SUMMARY'&&tag!=='A'){stopPreview();API.start(e.shiftKey);}
 else if(k==='1'||k==='2'||k==='3')API.setMode(MODES[Number(k)-1]);
 else if(k==='f'||k==='F')toggleFav();else if(k==='r'||k==='R')randBtn.click();else if(k==='p'||k==='P')previewBtn.click();else if(k==='l'||k==='L')$('lyricsOpen').click();
 else if(k==='/'){$('libraryFold').open=true;search.focus();}else if(k==='?')openShortcuts();else done=false;
 if(done)e.preventDefault();
});

/* =====================================================================
   2. 演奏中の表示(HUD)
   ===================================================================== */
['HUD: FAST/SLOWの数','HUD: 平均のズレ(ms)','HUD: PERFECT率','HUD: 残りの星の数','HUD: 到達できる最高スコア','HUD: 自己ベストとの差','HUD: TRACE成功率','HUD: 現在のランク','HUDの表示・非表示','HUDの左右位置','HUDの透明度','直近10回の判定の色帯','コンボの節目表示(25/50/100…)','連続ミスの警告','ノーミス継続の表示','目標スコアの表示','経過時間の時計','ミュート(Mキー)','音量の上げ下げ(＋/−キー)'].forEach(t=>reg('演奏中',t));
const arena=$('arena');
const hud=h('div',{id:'plusHud',class:'plus-hud','aria-hidden':'true'});
const hudRows={};for(const[k,l]of [['fast','FAST'],['slow','SLOW'],['mean','MEAN'],['perfect','PERF%'],['left','LEFT'],['max','MAX'],['pace','BEST±'],['trace','TRACE'],['rank','RANK']]){const v=h('b');hudRows[k]=v;hud.append(h('div',{class:'plus-hud-row','data-k':k},h('small',{text:l}),v));}
const lastTen=h('div',{id:'plusLastTen',class:'plus-last','aria-hidden':'true'});
const milestone=h('div',{id:'plusMilestone',class:'plus-milestone','aria-hidden':'true'});
const statusChip=h('div',{id:'plusStatus',class:'plus-status','aria-hidden':'true'});
const targetLine=h('div',{id:'plusTarget',class:'plus-target','aria-hidden':'true'});
const clockBox=h('div',{id:'plusClock',class:'plus-clock','aria-hidden':'true'});
arena.append(hud,lastTen,milestone,statusChip,targetLine,clockBox);
const live={deltas:[],fast:0,slow:0,missRun:0,maxMissRun:0,perfectRun:0,maxPerfectRun:0,traceOk:0,traceAll:0,last:[],startedAt:0,playedMs:0,resumedAt:0,lastMilestone:0};
function resetLive(){Object.assign(live,{deltas:[],fast:0,slow:0,missRun:0,maxMissRun:0,perfectRun:0,maxPerfectRun:0,traceOk:0,traceAll:0,last:[],startedAt:Date.now(),playedMs:0,resumedAt:performance.now(),lastMilestone:0});lastTen.replaceChildren();statusChip.textContent='';}
function showMilestone(text){if(!P.milestones||P.reduce)return;milestone.textContent=text;milestone.classList.remove('on');void milestone.offsetWidth;milestone.classList.add('on');}
document.addEventListener('astra:judge',e=>{
 const d=e.detail,s=API.session;if(!s)return;
 if(d.delta!=null&&!d.auto){live.deltas.push(d.delta*1000);if(d.value!=='PERFECT'){if(d.delta<0)live.fast++;else live.slow++;}}
 if(d.type==='trace'){live.traceAll++;if(d.value!=='MISS')live.traceOk++;}
 if(d.value==='MISS'){live.missRun++;live.maxMissRun=Math.max(live.maxMissRun,live.missRun);live.perfectRun=0;if(P.missWarn&&live.missRun>=3&&!d.auto)toast(`${live.missRun}回連続ミス。輪が星に重なる瞬間を待って。`);}else{live.missRun=0;}
 if(d.value==='PERFECT'){live.perfectRun++;live.maxPerfectRun=Math.max(live.maxPerfectRun,live.perfectRun);}else live.perfectRun=0;
 live.last.push(d.value);if(live.last.length>10)live.last.shift();
 if(P.lastTen){lastTen.replaceChildren(...live.last.map(v=>h('i',{class:'g-'+v.toLowerCase(),title:v})));}
 const c=s.combo;if([25,50,100,150,200,300,400,500].includes(c)&&c>live.lastMilestone){live.lastMilestone=c;showMilestone(c+' COMBO');}
 if(d.value!=='MISS')vibrate(d.value==='PERFECT'?12:8);
 playHit(d.value);
 challengeCheck();
});
let hudAt=0;function hudTick(){
 requestAnimationFrame(hudTick);const nowT=performance.now();if(nowT-hudAt<100)return;hudAt=nowT;
 const s=API.session;if(!s||!['playing','paused'].includes(API.state))return;
 const total=s.notes.length,best=recOf(API.track.id,API.mode),dl=live.deltas,mean=dl.length?dl.reduce((a,b)=>a+b,0)/dl.length:0;
 hudRows.fast.textContent=live.fast;hudRows.slow.textContent=live.slow;hudRows.mean.textContent=(mean>0?'+':'')+mean.toFixed(0)+'ms';
 hudRows.perfect.textContent=s.judged?(100*s.counts.PERFECT/s.judged).toFixed(1):'—';hudRows.left.textContent=total-s.judged;
 hudRows.max.textContent=Math.round(1e6*(s.points+(total-s.judged))/Math.max(1,total)).toLocaleString();
 if(best&&s.judged){const diff=s.score-Math.round(best.score*s.judged/total);hudRows.pace.textContent=(diff>=0?'+':'')+diff.toLocaleString();hudRows.pace.className=diff>=0?'up':'down';}else{hudRows.pace.textContent='—';hudRows.pace.className='';}
 hudRows.trace.textContent=live.traceAll?Math.round(100*live.traceOk/live.traceAll)+'%':'—';hudRows.rank.textContent=s.judged?rankOf(s.accuracy):'—';
 statusChip.textContent=s.auto?'AUTO':s.counts.MISS===0&&s.judged?'NO MISS':live.missRun>=3?`MISS ×${live.missRun}`:'';statusChip.className='plus-status'+(s.counts.MISS===0&&s.judged?' good':live.missRun>=3?' bad':'');
 if(P.clock){const el=(live.playedMs+(API.state==='playing'?performance.now()-live.resumedAt:0))/1000;clockBox.textContent=`経過 ${fmt(el)} · ${new Date().toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'})}`;}
}
requestAnimationFrame(hudTick);
function renderTarget(){targetLine.textContent=P.challenge==='accuracy'?`目標精度 ${P.challengeAccuracy}%`:P.challenge==='nomiss'?'ノーミス挑戦中':P.targetScore?`目標 ${Number(P.targetScore).toLocaleString()}点`:'';targetLine.hidden=!targetLine.textContent;}

/* hit sound and volume */
['判定音(クリック・ベル・やわらか)','判定音の音量','楽曲の音量','手応えの振動(対応端末)'].forEach(t=>reg('音',t));
let ac=null;
function audioCtx(){if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)();}catch{ac=null;}}if(ac?.state==='suspended')ac.resume().catch(()=>{});return ac;}
function playHit(value){if(P.hitSound==='off'||value==='MISS'||API.session?.auto)return;const c=audioCtx();if(!c)return;const t=c.currentTime,o=c.createOscillator(),g=c.createGain();const f={click:[1800,.03],bell:[1320,.18],soft:[660,.09]}[P.hitSound]||[1800,.03];o.type=P.hitSound==='soft'?'sine':P.hitSound==='bell'?'triangle':'square';o.frequency.value=value==='PERFECT'?f[0]:f[0]*.8;g.gain.setValueAtTime(P.hitVolume/100*.18,t);g.gain.exponentialRampToValueAtTime(.0001,t+f[1]);o.connect(g).connect(c.destination);o.start(t);o.stop(t+f[1]+.02);}
function applyVolume(){try{API.audio.volume=muted?0:musicLevel();}catch{}}
let muted=false;
document.addEventListener('keydown',e=>{
 if(!['playing','paused'].includes(API.state)||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;
 if(e.code==='KeyM'){e.preventDefault();muted=!muted;applyVolume();toast(muted?'楽曲をミュートしました(Mで戻す)':'ミュートを解除しました');}
 else if(e.code==='Equal'||e.code==='NumpadAdd'||e.code==='Minus'||e.code==='NumpadSubtract'){e.preventDefault();P.musicVolume=clamp(P.musicVolume+(e.code==='Equal'||e.code==='NumpadAdd'?10:-10),0,100);saveP();applyVolume();toast(`楽曲の音量 ${P.musicVolume}%`);}
 else if(API.state==='paused'&&e.code==='KeyR'&&!counting){e.preventDefault();$('retry').click();}
 else if(API.state==='paused'&&e.code==='KeyQ'&&!counting){e.preventDefault();$('leave').click();}
});

/* =====================================================================
   3. 一時停止・再開
   ===================================================================== */
['一時停止画面に現在のスコア','一時停止画面に精度・コンボ','一時停止画面に曲の進行','一時停止中にRで最初から','一時停止中にQで選曲へ','再開前のカウントダウン(秒数を選べる)','カウントダウンのティック音','カウント中は操作ボタンを無効化'].forEach(t=>reg('一時停止',t));
const pauseInfo=h('div',{id:'plusPauseInfo',class:'plus-pause-info'});const countBox=h('div',{id:'plusCountdown',class:'plus-countdown','aria-live':'assertive',hidden:true});
$('pauseDialog').querySelector('h2').after(pauseInfo,countBox);$('leave').after(h('p',{class:'plus-key-hint',text:'Space 再開 · R 最初から · Q 選曲へ'}));
document.addEventListener('astra:pause',()=>{const s=API.session;live.playedMs+=performance.now()-live.resumedAt;if(!s)return;const t=API.audio.currentTime||0;pauseInfo.innerHTML=`<span>SCORE <b>${String(s.score).padStart(7,'0')}</b></span><span>精度 <b>${s.accuracy.toFixed(2)}%</b></span><span>コンボ <b>${s.combo}</b> / 最大 ${s.maxCombo}</span><span>進行 <b>${fmt(t)} / ${fmt(API.track.duration)}</b> · ${s.judged} / ${s.notes.length} 星</span>`;});
let counting=false;
function beep(freq){if(!P.countdownTick)return;const c=audioCtx();if(!c)return;const t=c.currentTime,o=c.createOscillator(),g=c.createGain();o.frequency.value=freq;g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.0001,t+.12);o.connect(g).connect(c.destination);o.start(t);o.stop(t+.14);}
API.hooks.resumeGate=()=>new Promise(resolve=>{
 const n=clamp(Number(P.countdown)||0,0,5);if(!n)return resolve(true);if(counting)return resolve(false);
 counting=true;const btns=[...$('pauseDialog').querySelectorAll('button')];btns.forEach(b=>b.disabled=true);countBox.hidden=false;let left=n;
 const tickOnce=()=>{if(API.state!=='paused'){finish(false);return;}if(left<=0){finish(true);return;}countBox.textContent=left;beep(left===1?880:660);left--;setTimeout(tickOnce,1000);};
 const finish=ok=>{counting=false;countBox.hidden=true;btns.forEach(b=>b.disabled=false);resolve(ok);};tickOnce();
});
document.addEventListener('astra:resume',()=>{live.resumedAt=performance.now();});

/* =====================================================================
   4. 開始・終了・挑戦
   ===================================================================== */
['ノーミス挑戦(ミスで終了・記録しない)','精度挑戦(目標を下回ると終了)','目標スコアを設定','挑戦失敗の理由を表示','失敗時はベスト記録に保存しない'].forEach(t=>reg('挑戦',t));
document.addEventListener('astra:start',()=>{stopPreview();resetLive();applyVolume();renderTarget();updateWake();setTitle();mediaSession();arena.classList.toggle('plus-hud-right',P.hudSide==='right');
 if(P.breakReminder){const today=history.filter(r=>Date.now()-r.date<3600e3).reduce((s,r)=>s+(r.seconds||0),0);if(today>45*60)toast('1時間に45分以上遊んでいます。少し目と指を休めましょう。');}});
document.addEventListener('astra:home',()=>{updateWake();setTitle();stopAutoNext();});
let challengeFailed=false;
function challengeCheck(){const s=API.session;if(!s||s.auto||API.state!=='playing'||challengeFailed)return;
 if(P.challenge==='nomiss'&&s.counts.MISS>0)failChallenge('ノーミス挑戦: ミスが出たため終了しました。');
 else if(P.challenge==='accuracy'&&s.judged>=20&&s.accuracy<P.challengeAccuracy)failChallenge(`精度挑戦: ${s.accuracy.toFixed(1)}% が目標 ${P.challengeAccuracy}% を下回りました。`);}
function failChallenge(msg){challengeFailed=true;setTimeout(()=>{API.home();challengeFailed=false;toast(msg+' 記録には保存していません。',['もう一度',()=>API.start(false)]);announce(msg);},250);}
document.addEventListener('astra:loadfail',e=>{toast('音楽を読み込めませんでした。',['再試行',()=>API.start(e.detail.auto)]);});
reg('安定性','読み込み失敗時の再試行ボタン');

/* =====================================================================
   5. 結果画面
   ===================================================================== */
['結果: 判定のズレのグラフ','結果: FAST/SLOWと平均のズレ','結果: 判定調整のおすすめ値','結果: おすすめ値をワンタップで反映','結果: 序盤・中盤・終盤の精度','結果: タップとTRACEの成功率','結果: 最長PERFECT連続','結果: 最長連続ミス','結果: 前回との比較','結果: 自己ベストとの比較','結果: 次のランクまで','結果: ランク(S+〜D)','結果: 目標スコアの達成','結果をテキストでコピー','結果を画像で保存','結果を共有(対応端末)','次の曲へボタン','難易度を上げて再挑戦','結果画面のキー操作(R・Enter・N・Esc)','次の曲への自動移動(取り消し可)','目標未達で自動リトライ','プレイ履歴を保存'].forEach(t=>reg('結果',t));
const resultBox=h('div',{id:'plusResult',class:'plus-result'});
const resultActions=h('div',{class:'plus-result-actions'});
const autoBox=h('div',{id:'plusAutoNext',class:'plus-auto',hidden:true});
$('recordNote').after(resultBox,resultActions,autoBox);
$('back').after(h('p',{class:'plus-key-hint',text:'R / Enter もう一度 · N 次の曲 · Esc 選曲へ'}));
let lastResult=null;
document.addEventListener('astra:finish',e=>{
 const d=e.detail,t=tracks.find(x=>x.id===d.track),dl=live.deltas,mean=dl.length?dl.reduce((a,b)=>a+b,0)/dl.length:0;
 const q=[0,0,0,0].map(()=>({n:0,p:0}));const W={PERFECT:1,GREAT:.8,GOOD:.5,MISS:0};for(const n of d.notes){const i=clamp(Math.floor(n.time/t.duration*4),0,3);q[i].n++;q[i].p+=W[n.grade]??0;}
 const tap=d.notes.filter(n=>n.type==='tap'),tr=d.notes.filter(n=>n.type==='trace');
 const seconds=(live.playedMs+(performance.now()-live.resumedAt))/1000;
 lastResult={...d,date:Date.now(),mean,fast:live.fast,slow:live.slow,deltas:dl.slice(),quarters:q.map(x=>x.n?100*x.p/x.n:null),tapRate:tap.length?100*tap.filter(n=>n.grade!=='MISS').length/tap.length:null,traceRate:tr.length?100*tr.filter(n=>n.grade!=='MISS').length/tr.length:null,maxPerfectRun:live.maxPerfectRun,maxMissRun:live.maxMissRun,seconds};
 if(!d.auto){const prev=histFor(d.track,d.mode).at(-1);lastResult.prevRun=prev||null;history.push({date:lastResult.date,id:d.track,mode:d.mode,score:d.score,accuracy:d.accuracy,maxCombo:d.maxCombo,full:d.full,counts:d.counts,mean:Math.round(mean),seconds:Math.round(seconds)});history=history.slice(-500);write(KEY.hist,history);}
 renderResult(lastResult);updateWake();setTitle();
 if(!d.auto&&P.autoRetry&&P.targetScore&&d.score<P.targetScore){toast(`目標 ${Number(P.targetScore).toLocaleString()}点に届きませんでした。3秒後にもう一度。`);autoTimer=setTimeout(()=>API.start(false),3000);}
 else if(P.autoNext)startAutoNext();
 if(P.announce)announce(`結果 ${d.rank}、スコア${d.score}点、精度${d.accuracy.toFixed(1)}パーセント`);
});
const bar=(label,v,cls='')=>`<div class="plus-bar ${cls}"><span>${esc(label)}</span><i><b style="width:${v==null?0:clamp(v,0,100)}%"></b></i><em>${v==null?'—':v.toFixed(1)+'%'}</em></div>`;
function renderResult(r){
 const best=r.previous,tm=timing(r.mode),suggest=Math.abs(r.mean)>=12&&r.deltas.length>=10?Math.round(-r.mean/5)*5:0,nr=nextRank(r.accuracy);
 const cmp=(a,b,f=x=>x)=>b==null?'—':(a-b>=0?'+':'')+f(a-b);
 resultBox.innerHTML=`<div class="plus-card"><h4>判定のズレ</h4><div id="plusHist" class="plus-svg" role="img" aria-label="判定のズレの分布"></div><p>FAST ${r.fast} · SLOW ${r.slow} · 平均 ${(r.mean>0?'+':'')+r.mean.toFixed(1)}ms</p><p id="plusSuggest">${r.auto?'AUTOのため分析しません。':suggest?`いつも ${Math.abs(r.mean).toFixed(0)}ms ${r.mean<0?'早め':'遅め'}です。判定調整を ${suggest>0?'+':''}${suggest}ms 動かすと合いやすくなります。`:'ズレは小さく、今の判定調整で問題ありません。'}</p></div>
 <div class="plus-card"><h4>区間別の精度</h4>${['序盤','中盤前','中盤後','終盤'].map((l,i)=>bar(l,r.quarters[i])).join('')}</div>
 <div class="plus-card"><h4>操作別</h4>${bar('タップ',r.tapRate)}${bar('TRACE',r.traceRate,'aqua')}<p>最長PERFECT連続 ${r.maxPerfectRun} · 最長連続ミス ${r.maxMissRun}</p></div>
 <div class="plus-card"><h4>比較</h4><p>ランク <b class="plus-rank">${rankOf(r.accuracy)}</b>${nr?` · ${nr[1]}まで あと${(nr[0]-r.accuracy).toFixed(2)}%`:' · 最高ランク'}</p><p>前回比 ${r.prevRun?cmp(r.score,r.prevRun.score,x=>x.toLocaleString())+'点 / '+cmp(r.accuracy,r.prevRun.accuracy,x=>x.toFixed(2))+'%':'—(初回)'}</p><p>ベスト比 ${best?cmp(r.score,best.score,x=>x.toLocaleString())+'点':'—(初記録)'}</p>${P.targetScore?`<p>目標 ${Number(P.targetScore).toLocaleString()}点: ${r.score>=P.targetScore?'達成 ✓':'未達'}</p>`:''}</div>`;
 drawHist($('plusHist'),r.deltas,tm);
 fill(resultActions,
  suggest&&!r.auto?h('button',{type:'button',id:'plusApplyOffset',class:'plus-chip',text:`判定調整を ${suggest>0?'+':''}${suggest}ms 反映`,onclick:e=>{const v=API.setOffsetMs(Number($('offset').value)+suggest);e.target.disabled=true;e.target.textContent=`判定調整を ${v}ms にしました`;}}):null,
  h('button',{type:'button',id:'plusNextSong',class:'plus-chip',text:'次の曲へ ›',onclick:goNext}),
  r.mode!=='hard'?h('button',{type:'button',id:'plusHarder',class:'plus-chip',text:'難易度を上げて再挑戦',onclick:()=>{stopAutoNext();$('result').close();API.home();API.setMode(MODES[MODES.indexOf(r.mode)+1]);API.start(false);}}):null,
  h('button',{type:'button',id:'plusCopyResult',class:'plus-chip',text:'⎘ 結果をコピー',onclick:()=>copy(resultText(r),'結果をコピーしました。')}),
  h('button',{type:'button',id:'plusSavePng',class:'plus-chip',text:'⤓ 画像で保存',onclick:()=>savePng(r)}),
  navigator.share?h('button',{type:'button',id:'plusShare',class:'plus-chip',text:'↗ 共有',onclick:()=>navigator.share({title:'ASTRA',text:resultText(r)}).catch(()=>{})}):null);
}
function lineSvg(v,w,hh,lo,color,dots){const pts=v.map((a,i)=>[6+i*(w-12)/Math.max(1,v.length-1),hh-4-(a-lo)/Math.max(1,100-lo)*(hh-8)]);return `<svg viewBox="0 0 ${w} ${hh}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.map(q=>q.map(n=>n.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/>${dots?pts.map(q=>`<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="3" fill="#99e6df"/>`).join(''):''}</svg>`;}
function drawHist(c,deltas,tm){if(!c)return;const w=300,hh=70,range=tm.good*1000,pw=tm.perfect*1000/range*w/2,bins=new Array(30).fill(0);for(const d of deltas)bins[clamp(Math.floor((d+range)/(2*range)*30),0,29)]++;const m=Math.max(1,...bins);let s=`<svg viewBox="0 0 ${w} ${hh}" aria-hidden="true"><rect width="${w}" height="${hh}" fill="#ffffff10"/><rect x="${w/2-pw}" width="${pw*2}" height="${hh}" fill="#e9c78b22"/>`;bins.forEach((v,i)=>{const bh=v/m*(hh-14);s+=`<rect x="${i*w/30+1}" y="${hh-12-bh}" width="${w/30-2}" height="${bh}" fill="${i<15?'#99e6df':'#efc48a'}"/>`;});s+=`<rect x="${w/2}" width="1" height="${hh-12}" fill="#ffffff80"/><text x="2" y="${hh-2}" font-size="9" fill="#a4b5ca">FAST -${range.toFixed(0)}ms</text><text x="${w-2}" y="${hh-2}" font-size="9" fill="#a4b5ca" text-anchor="end">+${range.toFixed(0)}ms SLOW</text></svg>`;c.innerHTML=s;}
function resultText(r){return `ASTRA / ${tracks.find(t=>t.id===r.track)?.title}\n${MODE_NAMES[r.mode]} — ${r.rank} / ${r.score.toLocaleString()}点 / 精度${r.accuracy.toFixed(2)}% / 最大${r.maxCombo}コンボ\nPERFECT ${r.counts.PERFECT} · GREAT ${r.counts.GREAT} · GOOD ${r.counts.GOOD} · MISS ${r.counts.MISS}`;}
function savePng(r){const c=document.createElement('canvas');c.width=900;c.height=500;const p=c.getContext('2d');const g=p.createLinearGradient(0,0,900,500);g.addColorStop(0,'#17253b');g.addColorStop(1,'#080e19');p.fillStyle=g;p.fillRect(0,0,900,500);p.fillStyle='#e9c78b';p.font='bold 26px sans-serif';p.fillText('✧ ASTRA — 星を結ぶリズム',40,60);p.fillStyle='#f3eddf';p.font='bold 40px sans-serif';p.fillText(tracks.find(t=>t.id===r.track)?.title||'',40,130);p.font='22px sans-serif';p.fillStyle='#99e6df';p.fillText(`${MODE_NAMES[r.mode]} · ${r.rank}`,40,175);p.fillStyle='#f3eddf';p.font='bold 72px Georgia';p.fillText(String(r.score).padStart(7,'0'),40,275);p.font='22px sans-serif';p.fillText(`精度 ${r.accuracy.toFixed(2)}% · 最大コンボ ${r.maxCombo}`,40,325);p.fillText(`PERFECT ${r.counts.PERFECT} · GREAT ${r.counts.GREAT} · GOOD ${r.counts.GOOD} · MISS ${r.counts.MISS}`,40,365);p.fillStyle='#a4b5ca';p.font='16px sans-serif';p.fillText(new Date(r.date).toLocaleString('ja-JP'),40,455);
 c.toBlob(b=>{if(!b){toast('画像を作れませんでした。');return;}const a=h('a',{href:URL.createObjectURL(b),download:`astra-${r.track}-${r.mode}.png`});document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);toast('結果の画像を保存しました。');});}
function nextTrackId(){const l=visible();const i=l.indexOf(API.track.id);return l.length?l[(i+1)%l.length]:tracks[(tracks.indexOf(API.track)+1)%tracks.length].id;}
function goNext(){stopAutoNext();$('result').close();API.home();select(nextTrackId());API.start(false);}
let autoTimer=null;
function startAutoNext(){stopAutoNext();let left=10;autoBox.hidden=false;const btn=h('button',{type:'button',class:'plus-chip',text:'取り消す',onclick:stopAutoNext});const label=h('span');autoBox.replaceChildren(label,btn);const f=()=>{label.textContent=`${left}秒後に次の曲へ `;if(left--<=0){stopAutoNext();goNext();}};f();autoTimer=setInterval(f,1000);}
function stopAutoNext(){clearInterval(autoTimer);clearTimeout(autoTimer);autoTimer=null;autoBox.hidden=true;}
$('result').addEventListener('close',stopAutoNext);
$('result').addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(e.key==='r'||e.key==='R'||(e.key==='Enter'&&e.target.tagName!=='BUTTON')){e.preventDefault();stopAutoNext();$('again').click();}else if(e.key==='n'||e.key==='N'){e.preventDefault();goNext();}});

/* =====================================================================
   6. 記録・統計・バックアップ
   ===================================================================== */
['記録画面: 総プレイ回数','記録画面: 総プレイ時間','記録画面: 難易度ごとのクリア数','記録画面: 星座完成の数','記録画面: 平均精度','記録画面: 最近20回の履歴','記録画面: よく遊ぶ曲','記録を書き出す(JSON)','記録を読み込む(高い方を残して統合)','設定を書き出す','設定を読み込む','すべての記録と設定を消す(二重確認)','保存容量の目安を表示','保存できない環境の警告'].forEach(t=>reg('記録',t));
function openStats(){
 const recs=API.records,n=history.length,time=history.reduce((s,r)=>s+(r.seconds||0),0),avg=n?history.reduce((s,r)=>s+r.accuracy,0)/n:0;
 const perMode=MODES.map(m=>{const ids=tracks.filter(t=>recs[t.id+':'+m]);return{m,played:ids.length,cleared:ids.filter(t=>recs[t.id+':'+m].accuracy>=80).length,full:ids.filter(t=>recs[t.id+':'+m].full).length};});
 const counts={};for(const r of history)counts[r.id]=(counts[r.id]||0)+1;const top=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,5);
 let used=0;try{for(const k of Object.keys(localStorage))if(k.startsWith('astra'))used+=(localStorage.getItem(k)||'').length*2;}catch{}
 const body=h('div',{class:'plus-stats'},
  h('div',{class:'plus-facts'},fact('総プレイ回数',n+'回'),fact('総プレイ時間',fmtLong(time)),fact('平均精度',n?avg.toFixed(1)+'%':'—'),...perMode.map(x=>fact(MODE_NAMES[x.m],`${x.cleared}/${tracks.length}曲クリア · ✧${x.full}`))),
  h('h4',{text:'よく遊ぶ曲'}),top.length?h('ol',{},top.map(([id,c])=>h('li',{text:`${tracks.find(t=>t.id===id)?.title||id} — ${c}回`}))):h('p',{class:'plus-muted',text:'まだ履歴がありません。'}),
  h('h4',{text:'最近20回'}),h('div',{class:'plus-history'},history.slice(-20).reverse().map(r=>h('div',{},h('span',{text:new Date(r.date).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}),h('span',{text:tracks.find(t=>t.id===r.id)?.title||r.id}),h('span',{text:MODE_NAMES[r.mode]}),h('b',{text:r.accuracy.toFixed(1)+'%'})))),
  backupBox(),h('p',{class:'plus-muted',text:`この端末の保存量: 約${(used/1024).toFixed(1)}KB${storageOk?'':' · 保存できない環境です'}`}));
 modal('plusStatsDialog','記録と統計',body).showModal();
}
function backupBox(){
 const file=h('input',{type:'file',accept:'application/json,.json',hidden:true});
 const box=h('div',{class:'plus-pick plus-backup'},
  h('button',{type:'button',class:'plus-chip',text:'⤓ 記録を書き出す',onclick:()=>download('astra-records.json',{format:'astra-backup',version:1,date:new Date().toISOString(),records:API.records,history,favorites:[...favs]})}),
  h('button',{type:'button',class:'plus-chip',text:'⤒ 記録を読み込む',onclick:()=>{file.dataset.kind='records';file.click();}}),
  h('button',{type:'button',class:'plus-chip',text:'⤓ 設定を書き出す',onclick:()=>download('astra-settings.json',{format:'astra-settings',version:1,plus:P,offset:Number($('offset').value),motion:$('motionSelect').value,fx:$('fx').checked})}),
  h('button',{type:'button',class:'plus-chip',text:'⤒ 設定を読み込む',onclick:()=>{file.dataset.kind='settings';file.click();}}),
  h('button',{type:'button',class:'plus-chip plus-danger',text:'すべての記録と設定を消す…',onclick:wipe}),file);
 file.addEventListener('change',async()=>{const f=file.files[0];file.value='';if(!f)return;if(f.size>3e6){toast('ファイルが大きすぎます(3MBまで)。');return;}
  try{const data=JSON.parse(await f.text());
   if(file.dataset.kind==='records'){if(data.format!=='astra-backup'||typeof data.records!=='object')throw Error('format');const merged=API.mergeRecords(data.records);if(Array.isArray(data.history)){const seen=new Set(history.map(r=>r.date+r.id));for(const r of data.history)if(r&&r.id&&typeof r.accuracy==='number'&&!seen.has(r.date+r.id))history.push(r);history.sort((a,b)=>a.date-b.date);history=history.slice(-500);write(KEY.hist,history);}if(Array.isArray(data.favorites)){data.favorites.filter(id=>tracks.some(t=>t.id===id)).forEach(id=>favs.add(id));write(KEY.favs,[...favs]);}API.refresh();toast(`${merged}件の記録を統合しました(高い方を残します)。`);}
   else{if(data.format!=='astra-settings')throw Error('format');Object.assign(P,data.plus||{});saveP();if(Number.isFinite(data.offset))API.setOffsetMs(data.offset);if(data.motion&&[...$('motionSelect').options].some(o=>o.value===data.motion)){$('motionSelect').value=data.motion;$('motionSelect').onchange();}if(typeof data.fx==='boolean'){$('fx').checked=data.fx;$('fx').onchange();}applyAll();API.refresh();toast('設定を読み込みました。');}
  }catch{toast('読み込めませんでした。ASTRAで書き出したファイルを選んでください。');}});
 return box;
}
function wipe(){if(!confirm('ASTRAの記録・設定・お気に入り・履歴をこの端末から消します。元に戻せません。続けますか？'))return;if(!confirm('本当に消しますか？(先に「記録を書き出す」で控えを取るのがおすすめです)'))return;try{for(const k of Object.keys(localStorage))if(k.startsWith('astra-'))localStorage.removeItem(k);}catch{}location.reload();}
function download(name,data){const a=h('a',{href:URL.createObjectURL(new Blob([JSON.stringify(data,null,1)],{type:'application/json'})),download:name});document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);toast(name+' を保存しました。');}
let storageOk=true;try{localStorage.setItem('astra-plus-probe','1');localStorage.removeItem('astra-plus-probe');}catch{storageOk=false;setTimeout(()=>toast('この端末では記録を保存できません。プライベートモードを解除すると保存できます。'),800);}

/* =====================================================================
   7. 拡張設定
   ===================================================================== */
const PALETTES={standard:'標準',contrast:'高コントラスト',warm:'暖色',cool:'寒色',mono:'モノクロ'};
const SCHEMA=[
 ['表示','hud','check','HUD(細かい数値)を表示'],['表示','hudSide','select','HUDの位置',{left:'左',right:'右'}],['表示','hudOpacity','range','HUDの濃さ',[30,100,5,'%']],['表示','lastTen','check','直近10回の判定の色帯'],['表示','milestones','check','コンボの節目を表示'],['表示','missWarn','check','連続ミスの警告'],['表示','clock','check','経過時間と時計'],
 ['表示','judgeSize','select','判定文字の大きさ',{small:'小',standard:'標準',large:'大'}],['表示','lyricSize','select','歌詞の大きさ',{small:'小',standard:'標準',large:'大'}],['表示','hideLyrics','check','演奏中の歌詞を隠す'],['表示','hideHint','check','操作のヒント文を隠す'],['表示','hideNext','check','NEXT案内を隠す'],
 ['見やすさ','palette','select','配色',PALETTES],['見やすさ','text','select','文字の大きさ',{small:'小さめ',standard:'標準',large:'大きめ',xlarge:'特大'}],['見やすさ','reduce','check','追加の動きを控えめにする'],['見やすさ','announce','check','読み上げ用に結果を通知'],
 ['音','musicVolume','range','楽曲の音量',[0,100,5,'%']],['音','hitSound','select','判定音',{off:'なし',click:'クリック',bell:'ベル',soft:'やわらか'}],['音','hitVolume','range','判定音の音量',[0,100,5,'%']],['音','vibrate','check','手応えの振動(対応端末)'],['音','previewLength','range','試聴の長さ',[5,30,5,'秒']],['音','previewFade','check','試聴のフェード'],
 ['演奏','countdown','range','再開前のカウント',[0,5,1,'秒']],['演奏','countdownTick','check','カウントのティック音'],['演奏','challenge','select','挑戦モード',{off:'なし',nomiss:'ノーミス挑戦',accuracy:'精度挑戦'}],['演奏','challengeAccuracy','range','精度挑戦の目標',[70,100,1,'%']],['演奏','targetScore','range','目標スコア',[0,1000000,50000,'点']],['演奏','autoRetry','check','目標未達なら自動でもう一度'],['演奏','autoNext','check','結果のあと次の曲へ自動で進む'],
 ['端末','wakeLock','check','演奏中は画面を暗くしない'],['端末','rotatePause','check','画面の向きが変わったら一時停止'],['端末','leaveGuard','check','演奏中にページを閉じる前に確認'],['端末','breakReminder','check','長時間プレイの休憩案内'],['端末','prefetch','check','次の曲を先読み'],['端末','mediaSession','check','ロック画面・イヤホンの再生ボタンに対応'],['端末','titleUpdate','check','タブ名に曲名を表示']];
['設定を3つまで保存・呼び出し','設定画面の項目ごとの説明'].forEach(t=>reg('設定',t));
function settingsBody(){
 const body=h('div',{class:'plus-settings'});const groups={};
 for(const[cat,k,type,label,opt]of SCHEMA){const g=groups[cat]||(groups[cat]=body.appendChild(h('fieldset',{class:'plus-group'},h('legend',{text:cat}))));const id='plus-'+k;let input,out=null;
  if(type==='check'){input=h('input',{type:'checkbox',id});input.checked=!!P[k];input.addEventListener('change',()=>{P[k]=input.checked;afterChange(k);});g.append(h('label',{class:'plus-check',for:id},input,h('span',{text:label})));continue;}
  if(type==='select'){input=h('select',{id},Object.entries(opt).map(([v,l])=>h('option',{value:v,text:l})));input.value=P[k];input.addEventListener('change',()=>{P[k]=input.value;afterChange(k);});}
  else{const[min,max,st,unit]=opt;input=h('input',{type:'range',id,min,max,step:st});input.value=P[k];out=h('output',{for:id,text:Number(P[k]).toLocaleString()+unit});input.addEventListener('input',()=>{P[k]=Number(input.value);out.textContent=P[k].toLocaleString()+unit;afterChange(k);});}
  g.append(h('label',{class:'plus-field',for:id},h('span',{text:label}),input,out));}
 body.append(slotBox());return body;
}
function afterChange(k){saveP();applyAll();if(['challenge','targetScore','challengeAccuracy'].includes(k))renderTarget();if(k==='musicVolume')applyVolume();if(k==='hitSound'||k==='hitVolume')playHit('PERFECT');}
function slotBox(){const box=h('fieldset',{class:'plus-group'},h('legend',{text:'設定のプリセット'}));const render=()=>{const slots=read(KEY.slots,[null,null,null]);box.querySelectorAll('.plus-slot').forEach(x=>x.remove());slots.forEach((s,i)=>box.append(h('div',{class:'plus-slot'},h('span',{text:`${i+1}: ${s?new Date(s.date).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'空き'}`}),h('button',{type:'button',class:'plus-chip',text:'今の設定を保存',onclick:()=>{slots[i]={date:Date.now(),plus:{...P},offset:Number($('offset').value)};write(KEY.slots,slots);render();toast(`プリセット${i+1}に保存しました。`);}}),h('button',{type:'button',class:'plus-chip',text:'呼び出す',disabled:!s,onclick:()=>{Object.assign(P,s.plus);saveP();API.setOffsetMs(s.offset);applyAll();$('plusSettingsDialog')?.close();openPlusSettings();toast(`プリセット${i+1}を呼び出しました。`);}}))));};render();return box;}
let openPlusSettings=function(){modal('plusSettingsDialog','拡張設定',h('p',{class:'plus-muted',text:'譜面・判定の幅・採点・記録は変わりません。表示と操作の補助だけを調整します。'}),settingsBody()).showModal();};
function applyAll(){
 const b=document.body;for(const c of [...b.classList])if(c.startsWith('plus-'))b.classList.remove(c);
 b.classList.add('plus-pal-'+P.palette,'plus-text-'+P.text,'plus-judge-'+P.judgeSize,'plus-lyric-'+P.lyricSize);
 b.classList.toggle('plus-no-hud',!P.hud);b.classList.toggle('plus-hide-lyrics',P.hideLyrics);b.classList.toggle('plus-hide-hint',P.hideHint);b.classList.toggle('plus-hide-next',P.hideNext);b.classList.toggle('plus-reduce',P.reduce);b.classList.toggle('plus-no-last',!P.lastTen);b.classList.toggle('plus-clock-on',P.clock);b.classList.toggle('plus-dim',!!P.dim);b.classList.toggle('plus-fps-on',!!P.fps);
 document.documentElement.style.setProperty('--plus-hud-opacity',P.hudOpacity/100);arena.classList.toggle('plus-hud-right',P.hudSide==='right');renderTarget();
}

/* =====================================================================
   8. 判定調整
   ===================================================================== */
['判定調整の −10 / +10 ボタン','判定調整を0に戻すボタン','判定調整ウィザード(拍に合わせてタップ)','ウィザードの結果をワンタップで反映','判定調整の今の値を表示'].forEach(t=>reg('判定調整',t));
const offsetLabel=document.querySelector('.offset');
const offStep=v=>h('button',{type:'button',class:'plus-step',text:v>0?'+'+v:v===0?'0':String(v),'aria-label':v===0?'判定調整を0に戻す':`判定調整を${v}ms`,onclick:()=>{const nv=v===0?0:Number($('offset').value)+v;API.setOffsetMs(nv);toast(`判定調整 ${$('offset').value}ms`);}});
offsetLabel.after(h('span',{class:'plus-offset-steps'},offStep(-10),offStep(0),offStep(10),h('button',{type:'button',id:'plusCalibrate',class:'plus-chip',text:'調整ウィザード',onclick:calibrate})));
function calibrate(){
 const info=h('p',{class:'plus-muted',text:'「開始」を押すと、0.6秒ごとに音が鳴ります。音に合わせて下のボタン(またはSpace)を16回押してください。'}),beginB=h('button',{type:'button',class:'primary',text:'開始'}),tapB=h('button',{type:'button',class:'plus-tap',text:'ここをタップ',disabled:true}),res=h('p',{class:'plus-calib-result','aria-live':'polite'}),apply=h('button',{type:'button',class:'plus-chip',text:'この値を反映',hidden:true});
 const d=modal('plusCalibDialog','判定調整ウィザード',info,beginB,tapB,res,apply);let c=null,t0=0,taps=[],timer=null;const N=16,gap=.6;
 const stop=()=>{clearInterval(timer);document.removeEventListener('keydown',key,true);};
 const tap=()=>{if(!c||!t0)return;const now=c.currentTime-t0;const k=Math.round(now/gap);if(k<0||k>=N+2)return;taps.push(now-k*gap);res.textContent=`${taps.length} / ${N}`;if(taps.length>=N){stop();const s=taps.slice(3).sort((a,b)=>a-b),med=s[Math.floor(s.length/2)]*1000,v=clamp(Math.round(med/10)*10,-300,300);res.textContent=`あなたのタップは平均 ${med>0?'+':''}${med.toFixed(0)}ms。おすすめの判定調整: ${v}ms`;apply.hidden=false;apply.onclick=()=>{API.setOffsetMs(v);toast(`判定調整を ${v}ms にしました。`);d.close();};}};
 const key=e=>{if(e.code==='Space'){e.preventDefault();e.stopPropagation();tap();}};
 tapB.addEventListener('pointerdown',e=>{e.preventDefault();tap();});
 beginB.addEventListener('click',()=>{c=audioCtx();if(!c){res.textContent='この端末では音を鳴らせませんでした。';return;}taps=[];t0=c.currentTime+.5;for(let i=0;i<N+2;i++){const o=c.createOscillator(),g=c.createGain(),at=t0+i*gap;o.frequency.value=i%4?880:1320;g.gain.setValueAtTime(.12,at);g.gain.exponentialRampToValueAtTime(.0001,at+.08);o.connect(g).connect(c.destination);o.start(at);o.stop(at+.1);}tapB.disabled=false;tapB.focus();res.textContent=`0 / ${N}`;document.addEventListener('keydown',key,true);timer=setInterval(()=>{if(c.currentTime>t0+(N+3)*gap){stop();if(taps.length<N)res.textContent=`押せた回数が足りませんでした(${taps.length}回)。もう一度どうぞ。`;}},300);});
 d.addEventListener('close',stop);d.showModal();
}

/* =====================================================================
   9. ヘルプ・案内
   ===================================================================== */
['判定の幅の図解(難易度別)','用語集','キー操作の一覧','改良一覧の画面','はじめての方への案内(画面をふさがない)','案内は一度閉じたら出さない','演奏前のひとことヒント','バージョン表示'].forEach(t=>reg('ヘルプ',t));
const TIPS=['結果画面の「判定のズレ」で、早押し・遅押しのクセが分かります。','流星(TRACE)は、押したまま光を追いかけ続けるのがコツです。','↑↓キーで曲を選び、Enterで演奏をはじめられます。','「調整ウィザード」で、あなたに合う判定調整を測れます。','★お気に入りは、絞り込みでまとめて表示できます。','AUTOで譜面の流れを見てから挑戦すると、星の位置を覚えやすくなります。'];
const tip=h('p',{id:'plusTip',class:'plus-tip'});document.querySelector('.footnote')?.before(tip);let tipIndex=Math.floor(Math.random()*TIPS.length);const showTip=()=>{tip.textContent='ヒント: '+TIPS[tipIndex++%TIPS.length];};showTip();setInterval(()=>{if(API.state==='home')showTip();},12000);
const helpExtra=h('div',{class:'plus-help'},h('h3',{text:'判定の幅'}),diagram(),h('h3',{text:'用語'}),h('dl',{class:'plus-glossary',html:'<dt>PERFECT</dt><dd>いちばん正確なタイミング。連続すると夜空が輝きます。</dd><dt>TRACE</dt><dd>押したまま動く光を追う星。追えた割合で判定します。</dd><dt>FAST / SLOW</dt><dd>PERFECT以外の判定が早すぎた・遅すぎた回数。</dd><dt>判定調整</dt><dd>音と判定のズレを補正するミリ秒。早く感じたらプラスへ。</dd><dt>FULL CONSTELLATION</dt><dd>ミスなしで全部の星をつなぐこと。</dd>'}),h('div',{class:'plus-pick'},h('button',{type:'button',class:'plus-chip',text:'キー操作の一覧',onclick:()=>{$('help').close();openShortcuts();}}),h('button',{type:'button',class:'plus-chip',text:'はじめての案内をもう一度',onclick:()=>{$('help').close();tutorial(true);}})));
$('help').querySelector('.footnote').after(helpExtra);
function diagram(){const box=h('div',{class:'plus-diagram'});const max=C.MODES.easy.window*1000;for(const m of MODES){const t=timing(m);box.append(h('div',{class:'plus-dg-row'},h('b',{text:MODE_NAMES[m]}),h('div',{class:'plus-dg-bar'},h('i',{class:'good',style:`width:${t.good*1000/max*100}%`}),h('i',{class:'great',style:`width:${t.great*1000/max*100}%`}),h('i',{class:'perfect',style:`width:${t.perfect*1000/max*100}%`})),h('small',{text:`±${Math.round(t.perfect*1000)} / ${Math.round(t.great*1000)} / ${Math.round(t.good*1000)}ms`})));}return box;}
function openShortcuts(){modal('plusKeysDialog','キー操作',h('div',{class:'plus-keys-help',html:'<h3>選曲</h3><p>↑↓ 曲を移動 · Home/End 最初・最後 · Enter 演奏 · Shift+Enter AUTO · 1/2/3 難易度 · F お気に入り · R ランダム · P 試聴 · L 歌詞 · / 検索 · ? この一覧</p><h3>演奏中</h3><p>Space/Esc 一時停止・再開 · M ミュート · ＋/− 楽曲の音量</p><h3>一時停止中</h3><p>R 最初から · Q 選曲へ</p><h3>結果</h3><p>R/Enter もう一度 · N 次の曲 · Esc 選曲へ</p>'})).showModal();}
function openCatalog(){const cats=[...new Set(CATALOG.map(c=>c.cat))];modal('plusCatalogDialog',`改良一覧 (${CATALOG.length}項目)`,h('p',{class:'plus-muted',text:VERSION+' · 譜面・判定・採点・記録キーは変更していません。'}),h('div',{class:'plus-catalog'},cats.map(c=>h('section',{},h('h3',{text:`${c} (${CATALOG.filter(x=>x.cat===c).length})`}),h('ol',{},CATALOG.filter(x=>x.cat===c).map(x=>h('li',{value:Number(x.id.slice(1)),text:x.title}))))))).showModal();}
function tutorial(force=false){if(!force&&read(KEY.seen,false))return;document.getElementById('plusTutorialCard')?.remove();const steps=[['ようこそ ASTRA へ','外側の輪が星に重なる瞬間にタップ。番号の順に星をつないでいきます。'],['流星(TRACE)','「TRACE」の星は押したまま、動く光を最後まで追いかけます。'],['上達のために','結果画面のズレ分析や「調整ウィザード」で、あなたに合うタイミングに合わせましょう。']];let i=0;const title=h('h3'),text=h('p'),count=h('small',{class:'plus-muted'}),next=h('button',{type:'button',class:'plus-chip plus-primary-chip',text:'次へ'}),close=h('button',{type:'button',class:'plus-x','aria-label':'案内を閉じる',text:'×'});const card=h('section',{id:'plusTutorialCard',class:'plus-coach','aria-label':'はじめての方へ'},close,count,title,text,next);const show=()=>{count.textContent=`${i+1} / ${steps.length}`;title.textContent=steps[i][0];text.textContent=steps[i][1];next.textContent=i===steps.length-1?'はじめる':'次へ';};const done=()=>{card.remove();write(KEY.seen,true);};next.addEventListener('click',()=>{if(++i>=steps.length)done();else show();});close.addEventListener('click',done);show();document.querySelector('.aux-actions').after(card);if(force)next.focus();}

/* header buttons */
reg('画面','見出しに「拡張」「記録」「改良一覧」ボタン');
const helpBtn=$('helpOpen');helpBtn.after(h('div',{class:'plus-navs'},h('button',{type:'button',id:'plusSettingsButton',class:'quiet plus-nav',text:'拡張 ✚',onclick:openPlusSettings}),h('button',{type:'button',id:'plusStatsButton',class:'quiet plus-nav',text:'記録',onclick:openStats}),h('button',{type:'button',id:'plusCatalogButton',class:'quiet plus-nav',text:'改良一覧',onclick:openCatalog})));

/* =====================================================================
   10. 歌詞
   ===================================================================== */
['歌詞の検索(一致箇所を強調)','歌詞をコピー','歌詞をテキストで保存','歌詞の文字の大きさ切り替え'].forEach(t=>reg('歌詞',t));
const lyricTools=h('div',{class:'plus-pick plus-lyric-tools'});const lyricSearch=h('input',{type:'search',id:'plusLyricSearch',class:'song-search',placeholder:'歌詞の中を探す','aria-label':'歌詞の中を探す'});
lyricTools.append(lyricSearch,h('button',{type:'button',class:'plus-chip',text:'⎘ コピー',onclick:()=>copy(API.track.lyrics||'','歌詞をコピーしました。')}),h('button',{type:'button',class:'plus-chip',text:'⤓ 保存',onclick:()=>{const a=h('a',{href:URL.createObjectURL(new Blob([API.track.lyrics||''],{type:'text/plain'})),download:API.track.title+'.txt'});document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);}}),h('button',{type:'button',class:'plus-chip',text:'文字 大/小',onclick:()=>$('fullLyrics').classList.toggle('plus-big')}));
$('syncSummary').after(lyricTools);
lyricSearch.addEventListener('input',()=>{const q=lyricSearch.value.trim(),text=API.track.lyrics||'';if(!q){$('fullLyrics').textContent=text;return;}const parts=text.split(q);$('fullLyrics').innerHTML=parts.map(esc).join(`<mark>${esc(q)}</mark>`);$('fullLyrics').querySelector('mark')?.scrollIntoView({block:'center'});});
$('lyricsDialog').addEventListener('close',()=>{lyricSearch.value='';});

/* =====================================================================
   11. 端末・安定性
   ===================================================================== */
['演奏中は画面を暗くしない(Wake Lock)','画面の向きが変わったら自動で一時停止','演奏中にページを閉じる前に確認','オフライン・オンラインの通知','次の曲の音源を先読み','ロック画面の曲名表示(Media Session)','イヤホンの再生・一時停止ボタンに対応','タブ名に演奏中の曲名','長押しメニューで演奏が止まらない','演奏画面の文字選択を防ぐ','予期しないエラーを一度だけ通知','長時間プレイの休憩案内'].forEach(t=>reg('端末',t));
let wake=null;async function updateWake(){const want=P.wakeLock&&['playing','loading'].includes(API.state)&&!document.hidden;try{if(want&&!wake&&navigator.wakeLock){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null;});}else if(!want&&wake){await wake.release();wake=null;}}catch{wake=null;}}
document.addEventListener('visibilitychange',updateWake);document.addEventListener('astra:resume',updateWake);document.addEventListener('astra:pause',updateWake);
matchMedia('(orientation: portrait)').addEventListener('change',()=>{if(P.rotatePause&&API.state==='playing'){API.pause();toast('画面の向きが変わったため一時停止しました。');}});
window.addEventListener('beforeunload',e=>{if(P.leaveGuard&&['playing','paused'].includes(API.state)&&!API.session?.auto){e.preventDefault();e.returnValue='';}});
window.addEventListener('offline',()=>toast('オフラインになりました。読み込み済みの曲以外は再生できない場合があります。'));window.addEventListener('online',()=>toast('オンラインに戻りました。'));
const prefetched=new Set();function prefetchNext(){if(!P.prefetch||navigator.connection?.saveData)return;const id=nextTrackId(),t=tracks.find(x=>x.id===id);if(!t||prefetched.has(t.src))return;prefetched.add(t.src);document.head.append(h('link',{rel:'prefetch',href:t.src,as:'audio'}));}
function setTitle(){if(!P.titleUpdate){document.title='ASTRA — 星を結ぶリズム';return;}document.title=['playing','paused','loading'].includes(API.state)?`▶ ${API.track.title} — ASTRA`:API.state==='result'?`結果: ${API.track.title} — ASTRA`:'ASTRA — 星を結ぶリズム';}
function mediaSession(){if(!P.mediaSession||!('mediaSession' in navigator))return;try{navigator.mediaSession.metadata=new MediaMetadata({title:API.track.title,artist:'ASTRA — '+(API.track.artist||''),album:'ASTRA / 星を結ぶリズム'});navigator.mediaSession.setActionHandler('pause',()=>API.pause());navigator.mediaSession.setActionHandler('play',()=>{if(API.state==='paused')API.resume();});}catch{}}
$('sky').addEventListener('contextmenu',e=>e.preventDefault());
let errorShown=false;window.addEventListener('error',e=>{if(errorShown||!String(e.filename||'').includes('astra'))return;errorShown=true;toast('表示の一部でエラーが起きました。再読み込みで直る場合があります。');});

/* =====================================================================
   12. アクセシビリティ
   ===================================================================== */
['本文へ移動するスキップリンク','結果を読み上げ用に通知(設定)','難易度の切り替えを読み上げ','ダイアログを閉じたら元のボタンへフォーカスを戻す','キーボード操作のフォーカス枠を見やすく','色だけに頼らない判定表示(色帯に文字の題)','高コントラスト配色','文字サイズ4段階','追加の動きを控えめにする設定','OSの「動きを減らす」設定を尊重'].forEach(t=>reg('アクセシビリティ',t));
const skip=h('a',{href:'#start',class:'plus-skip',text:'演奏ボタンへ移動',onclick:e=>{e.preventDefault();$('start').focus();}});document.body.prepend(skip);
const live_=h('div',{class:'plus-offscreen','aria-live':'polite',role:'status'});document.body.append(live_);
function announce(t){live_.textContent='';setTimeout(()=>{live_.textContent=t;},30);}
let lastMode=API.mode;document.addEventListener('astra:refresh',()=>{if(API.mode!==lastMode){lastMode=API.mode;if(P.announce)announce('難易度 '+MODE_NAMES[API.mode]);}});
let opener=null;document.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.closest('dialog'))opener=b;},true);
new MutationObserver(ms=>{for(const m of ms)for(const n of m.removedNodes)if(n.nodeName==='DIALOG'&&opener&&document.contains(opener)&&API.state==='home')opener.focus();}).observe(document.body,{childList:true});
if(matchMedia('(prefers-reduced-motion: reduce)').matches&&read(KEY.prefs,null)==null){P.reduce=true;}

/* =====================================================================
   13. 画面・その他
   ===================================================================== */
['ページ上部へ戻るボタン','演奏中の歌詞にスマホ向けの余白','スマホではHUDを小さく2列表示','スマホで選曲ボタンを押しやすい大きさ(44px以上)'].forEach(t=>reg('画面',t));
const topBtn=h('button',{type:'button',id:'plusTop',class:'plus-top','aria-label':'ページの上へ',text:'↑',hidden:true,onclick:()=>scrollTo({top:0,behavior:P.reduce?'auto':'smooth'})});document.body.append(topBtn);
addEventListener('scroll',()=>{topBtn.hidden=scrollY<500||API.state!=='home';},{passive:true});

function modal(id,title,...content){document.getElementById(id)?.remove();const d=h('dialog',{id,class:'plus-dialog'},h('button',{type:'button',class:'dialog-close','aria-label':'閉じる',text:'×',onclick:()=>d.close()}),h('div',{class:'eyebrow',text:'ASTRA PLUS'}),h('h2',{text:title}),...content);d.addEventListener('close',()=>setTimeout(()=>d.remove(),0));document.body.append(d);return d;}

/* =====================================================================
   14. 追加の改良(演奏・結果・記録・実績・選曲の補助)
   ===================================================================== */
Object.assign(PD,{judgeDetail:true,judgeMs:false,lyricNext:true,songTelop:true,blurPause:false,fps:false,dim:false});for(const k of ['judgeDetail','judgeMs','lyricNext','songTelop','blurPause','fps','dim'])if(!(k in P))P[k]=PD[k];
SCHEMA.push(['表示','judgeDetail','check','判定にFAST/SLOWを添える'],['表示','judgeMs','check','判定にズレのミリ秒を添える'],['表示','lyricNext','check','次の歌詞を小さく表示'],['表示','songTelop','check','演奏開始時に曲名を表示'],['表示','fps','check','描画のなめらかさ(FPS)を表示'],['見やすさ','dim','check','全体を暗めに表示(夜用)'],['端末','blurPause','check','ほかのウィンドウを選んだら一時停止']);

/* more HUD rows */
['HUD: 判定ごとの数','HUD: コンボと最大コンボ','HUD: 今の星の密度','HUD: ミュート中の表示'].forEach(t=>reg('演奏中',t));
for(const[k,l]of [['counts','P/G/G/M'],['combo','COMBO'],['nps','NOW'],['mute','SOUND']]){const v=h('b');hudRows[k]=v;hud.append(h('div',{class:'plus-hud-row','data-k':k},h('small',{text:l}),v));}
const judgeDetail=h('div',{id:'plusJudgeDetail',class:'plus-judge-detail','aria-hidden':'true'});const telop=h('div',{id:'plusTelop',class:'plus-telop','aria-hidden':'true'});const fpsBox=h('div',{id:'plusFps',class:'plus-fps','aria-hidden':'true'});
arena.append(judgeDetail,telop,fpsBox);
const nextLyric=h('small',{id:'plusNextLyric',class:'plus-next-lyric'});$('lyricLabel').after(nextLyric);
const ticks=h('span',{class:'plus-ticks','aria-hidden':'true'},h('i',{style:'left:33%'}),h('i',{style:'left:66%'}),h('i',{style:'left:90%'}));document.querySelector('.progress').append(ticks);
['進行バーに章の区切り線','次の歌詞を小さく先出し','判定のFAST/SLOW表示','判定のミリ秒表示(設定)','演奏開始時の曲名テロップ','描画のなめらかさ(FPS)表示','ほかのウィンドウを選ぶと一時停止(設定)','夜用の暗め表示'].forEach(t=>reg('演奏中',t));
let fpsFrames=0,fpsT=performance.now();
let extraAt=0;(function extraTick(){requestAnimationFrame(extraTick);const s=API.session;
 if(P.fps){fpsFrames++;const now=performance.now();if(now-fpsT>=500){fpsBox.textContent=Math.round(fpsFrames*1000/(now-fpsT))+' FPS';fpsFrames=0;fpsT=now;}}
 {const nowT=performance.now();if(nowT-extraAt<100)return;extraAt=nowT;}
 if(!s||!['playing','paused'].includes(API.state))return;
 const c=s.counts,t=API.audio.currentTime||0;hudRows.counts.textContent=`${c.PERFECT}/${c.GREAT}/${c.GOOD}/${c.MISS}`;hudRows.combo.textContent=`${s.combo} / ${s.maxCombo}`;hudRows.nps.textContent=(s.notes.filter(n=>n.time>t-2&&n.time<=t+2).length/4).toFixed(1)+'/s';hudRows.mute.textContent=muted?'MUTE':P.musicVolume+'%';
 if(P.lyricNext){const lines=API.track.lyricTiming||[];const nx=lines.find(l=>l.time>t+.05);const txt=nx&&nx.time-t<12?'次: '+nx.text:'';if(nextLyric.textContent!==txt)nextLyric.textContent=txt;}else if(nextLyric.textContent)nextLyric.textContent='';
})();
document.addEventListener('astra:judge',e=>{const d=e.detail;if(d.auto||d.delta==null||d.value==='PERFECT'||!P.judgeDetail){return;}const ms=Math.round(d.delta*1000);judgeDetail.textContent=(d.delta<0?'FAST':'SLOW')+(P.judgeMs?` ${ms>0?'+':''}${ms}ms`:'');judgeDetail.className='plus-judge-detail on '+(d.delta<0?'fast':'slow');clearTimeout(judgeDetail._t);judgeDetail._t=setTimeout(()=>judgeDetail.classList.remove('on'),420);});
document.addEventListener('astra:start',()=>{judgeDetail.className='plus-judge-detail';if(P.songTelop&&!P.reduce){const t=API.track;telop.replaceChildren(h('strong',{text:t.title}),h('span',{text:`${t.genre||t.category} · BPM ${t.bpm||'—'} · ${MODE_NAMES[API.mode]}`}));telop.classList.remove('on');void telop.offsetWidth;telop.classList.add('on');}});
addEventListener('blur',()=>{if(P.blurPause&&API.state==='playing'){API.pause();toast('ほかのウィンドウに切り替えたため一時停止しました。');}});

/* pause: quick controls and chapter */
['一時停止中に楽曲の音量を変更','一時停止中に判定音を切り替え','一時停止中に今の章を表示'].forEach(t=>reg('一時停止',t));
const pvol=h('input',{type:'range',min:0,max:100,step:5,id:'plusPauseVolume','aria-label':'楽曲の音量'});const psound=h('select',{id:'plusPauseSound','aria-label':'判定音'},Object.entries({off:'判定音なし',click:'クリック',bell:'ベル',soft:'やわらか'}).map(([v,l])=>h('option',{value:v,text:l})));
const pchapter=h('p',{id:'plusPauseChapter',class:'plus-muted'});
pvol.addEventListener('input',()=>{P.musicVolume=Number(pvol.value);saveP();applyVolume();});psound.addEventListener('change',()=>{P.hitSound=psound.value;saveP();playHit('PERFECT');});
pauseInfo.after(pchapter);$('pauseDialog').append(h('div',{class:'plus-pause-quick'},h('label',{},h('span',{text:'音量'}),pvol),psound));$('resume').setAttribute('autofocus','');
document.addEventListener('astra:pause',()=>{pvol.value=P.musicVolume;psound.value=P.hitSound;pchapter.textContent=$('journeyStage').textContent;});

/* loading */
['読み込み中に曲名を表示','読み込みの進み具合(%)','読み込みが遅いときの案内'].forEach(t=>reg('安定性',t));
const loadInfo=h('p',{id:'plusLoadInfo',class:'plus-muted'});$('loading').querySelector('p').after(loadInfo);let loadTimer=null;
new MutationObserver(()=>{clearInterval(loadTimer);if($('loading').hidden)return;const t0=performance.now();const f=()=>{const a=API.audio;let pc=0;try{if(a.buffered.length&&a.duration)pc=Math.min(100,a.buffered.end(a.buffered.length-1)/a.duration*100);}catch{}const slow=performance.now()-t0>8000;loadInfo.textContent=`${API.track.title} · ${pc.toFixed(0)}%${slow?' · 通信に時間がかかっています。Wi-Fiを確認するか、「選曲に戻る」でやり直せます。':''}`;};f();loadTimer=setInterval(f,400);}).observe($('loading'),{attributes:true,attributeFilter:['hidden']});

/* result extras */
['結果: 判定の流れ(時間軸の色帯)','結果: いちばん苦手な区間','結果: ミスした時刻の一覧','結果: 最初のミスの時刻','結果: この譜面の最近10回の推移','結果: プレイ時間','結果: 日時','結果: 判定ごとの割合','結果: ベスト更新のお祝い表示','結果画面のCキーでコピー'].forEach(t=>reg('結果',t));
const resultMore=h('div',{id:'plusResultMore',class:'plus-result-more'});resultBox.after(resultMore);
document.addEventListener('astra:finish',e=>{const r=lastResult,d=e.detail,t=API.track;if(!r)return;
 const misses=d.notes.filter(n=>n.grade==='MISS').map(n=>n.time),qs=r.quarters.map((v,i)=>[v,i]).filter(x=>x[0]!=null).sort((a,b)=>a[0]-b[0]),names=['序盤','中盤前','中盤後','終盤'],total=d.notes.length||1;
 const trend=histFor(d.track,d.mode).slice(-10);
 fill(resultMore,
  d.best&&!d.auto?h('p',{class:'plus-newbest',text:`✧ 自己ベスト更新${d.previous?` (+${(d.score-d.previous.score).toLocaleString()}点)`:''}`}):null,
  h('div',{class:'plus-card'},h('h4',{text:'判定の流れ'}),h('div',{id:'plusTimeline',class:'plus-svg plus-timeline',role:'img','aria-label':'時間ごとの判定'}),h('p',{text:`PERFECT ${(100*d.counts.PERFECT/total).toFixed(1)}% · GREAT ${(100*d.counts.GREAT/total).toFixed(1)}% · GOOD ${(100*d.counts.GOOD/total).toFixed(1)}% · MISS ${(100*d.counts.MISS/total).toFixed(1)}%`}),
   h('p',{text:qs.length&&qs[0][0]<99.9?`いちばん苦手な区間: ${names[qs[0][1]]} (${qs[0][0].toFixed(1)}%)`:'苦手な区間はありません。'}),
   h('p',{text:misses.length?`ミスの時刻: ${misses.slice(0,8).map(fmt).join(' · ')}${misses.length>8?` ほか${misses.length-8}か所`:''} (最初のミス ${fmt(misses[0])})`:'ミスなし'}),
   h('p',{class:'plus-muted',text:`プレイ時間 ${fmt(r.seconds)} · ${new Date(r.date).toLocaleString('ja-JP')}`})),
  trend.length>=2?h('div',{class:'plus-card'},h('h4',{text:`最近${trend.length}回の精度`}),h('div',{id:'plusTrend',class:'plus-svg plus-trend',role:'img','aria-label':'最近の精度の推移'})):null);
 const tl=$('plusTimeline');if(tl){const col={PERFECT:'#fff1d3',GREAT:'#99e6df',GOOD:'#8aa6d8',MISS:'#c998af'};tl.innerHTML=`<svg viewBox="0 0 600 26" preserveAspectRatio="none" aria-hidden="true"><rect width="600" height="26" fill="#ffffff10"/>${d.notes.map(n=>`<rect x="${(n.time/t.duration*600).toFixed(1)}" y="${n.grade==='MISS'?0:6}" width="2" height="${n.grade==='MISS'?26:14}" fill="${col[n.grade]||'#555'}"/>`).join('')}</svg>`;}
 const tr=$('plusTrend');if(tr){const v=trend.map(x=>x.accuracy);tr.innerHTML=lineSvg(v,600,60,Math.min(...v,80)-2,'#e9c78b',true);}
});
$('result').addEventListener('keydown',e=>{if((e.key==='c'||e.key==='C')&&lastResult){e.preventDefault();copy(resultText(lastResult),'結果をコピーしました。');}});

/* achievements */
const ACH=[['first','はじめての星座','1曲を最後まで演奏',()=>history.length>=1],['clear','光のかけら','どれかの曲で精度80%以上',()=>history.some(r=>r.accuracy>=80)],['aurora','オーロラ','どれかの曲で精度90%以上',()=>history.some(r=>r.accuracy>=90)],['full','星座完成','ノーミスで最後まで',()=>history.some(r=>r.full)],['expert','EXPERTの旅人','EXPERTで精度80%以上',()=>history.some(r=>r.mode==='hard'&&r.accuracy>=80)],['ten','十夜','合計10回プレイ',()=>history.length>=10],['fifty','星の常連','合計50回プレイ',()=>history.length>=50],['all','全天周','全曲をどれかの難易度で演奏',()=>tracks.every(t=>history.some(r=>r.id===t.id))],['combo100','百の光','最大コンボ100以上',()=>history.some(r=>r.maxCombo>=100)],['hour','一時間の夜空','合計プレイ1時間',()=>history.reduce((s,r)=>s+(r.seconds||0),0)>=3600],['three','三つの難易度','同じ曲を3難易度すべてで演奏',()=>tracks.some(t=>MODES.every(m=>history.some(r=>r.id===t.id&&r.mode===m)))],['splus','S+','どれかの曲で精度99%以上',()=>history.some(r=>r.accuracy>=99)]];
for(const a of ACH)reg('実績','実績: '+a[1]+'('+a[2]+')');
reg('実績','新しい実績を通知');
let unlocked=new Set(read('astra-plus-achievements-v1',[]));
function checkAch(){for(const a of ACH){if(!unlocked.has(a[0])&&a[3]()){unlocked.add(a[0]);toast(`実績を獲得: ${a[1]}`);}}write('astra-plus-achievements-v1',[...unlocked]);}
document.addEventListener('astra:finish',e=>{if(!e.detail.auto)setTimeout(checkAch,600);});
function achBox(){return h('div',{class:'plus-ach'},ACH.map(([id,name,desc])=>h('div',{class:'plus-badge'+(unlocked.has(id)?' on':''),title:desc},h('b',{text:unlocked.has(id)?'✧':'·'}),h('strong',{text:name}),h('small',{text:desc}))));}

/* stats extras */
['記録画面: 全曲のベスト一覧(難易度別)','記録画面: 最近7日のプレイ回数','記録画面: ランクの分布','記録画面: 連続で遊んだ日数','記録画面: つないだ星の合計','記録画面: 最大コンボの記録','記録画面: 実績の一覧','記録画面: 難易度ごとの平均精度','履歴をCSVで書き出す','お気に入りをすべて外す','履歴だけを消す'].forEach(t=>reg('記録',t));
const baseOpenStats=openStats;
function openStatsPlus(){baseOpenStats();const d=$('plusStatsDialog');if(!d)return;const body=d.querySelector('.plus-stats');
 const days=[...Array(7)].map((_,i)=>{const day=new Date();day.setHours(0,0,0,0);day.setDate(day.getDate()-6+i);const n=history.filter(r=>r.date>=day.getTime()&&r.date<day.getTime()+864e5).length;return[day,n];});const maxD=Math.max(1,...days.map(x=>x[1]));
 const dist={};for(const r of history){const k=rankOf(r.accuracy);dist[k]=(dist[k]||0)+1;}
 const daySet=new Set(history.map(r=>new Date(r.date).toDateString()));let streak=0;for(let d0=new Date();daySet.has(d0.toDateString());d0.setDate(d0.getDate()-1))streak++;
 const stars=history.reduce((s,r)=>s+(r.counts?r.counts.PERFECT+r.counts.GREAT+r.counts.GOOD:0),0),bestCombo=history.reduce((m,r)=>Math.max(m,r.maxCombo||0),0);
 const avgBy=MODES.map(m=>{const l=history.filter(r=>r.mode===m);return`${MODE_NAMES[m]} ${l.length?(l.reduce((s,r)=>s+r.accuracy,0)/l.length).toFixed(1)+'%':'—'}`;}).join(' · ');
 const table=h('div',{class:'plus-best-table'},h('div',{class:'head'},h('span',{text:'曲'}),...MODES.map(m=>h('span',{text:MODE_NAMES[m]}))),tracks.map(t=>h('div',{},h('span',{text:t.title}),...MODES.map(m=>{const r=recOf(t.id,m);return h('span',{text:r?r.accuracy.toFixed(1)+(r.full?'✧':''):'—'});}))));
 const extra=h('div',{},h('div',{class:'plus-facts'},fact('連続プレイ日数',streak+'日'),fact('つないだ星',stars.toLocaleString()),fact('最大コンボ',bestCombo),fact('難易度別の平均',avgBy)),
  h('h4',{text:'最近7日'}),h('div',{class:'plus-week'},days.map(([day,n])=>h('div',{},h('i',{style:`height:${n/maxD*100}%`}),h('small',{text:`${day.getMonth()+1}/${day.getDate()}`}),h('b',{text:n})))),
  h('h4',{text:'ランクの分布'}),h('p',{class:'plus-muted',text:['S+','S','A','B','C','D'].map(k=>`${k}: ${dist[k]||0}`).join(' · ')}),
  h('h4',{text:'実績'}),achBox(),h('h4',{text:'全曲のベスト'}),table,
  h('div',{class:'plus-pick'},h('button',{type:'button',class:'plus-chip',text:'⤓ 履歴をCSVで保存',onclick:()=>{const rows=[['日時','曲','難易度','スコア','精度','最大コンボ','ノーミス','秒']].concat(history.map(r=>[new Date(r.date).toLocaleString('ja-JP'),tracks.find(t=>t.id===r.id)?.title||r.id,MODE_NAMES[r.mode],r.score,r.accuracy.toFixed(2),r.maxCombo,r.full?'○':'',r.seconds||0]));const csv='﻿'+rows.map(x=>x.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\r\n');const a=h('a',{href:URL.createObjectURL(new Blob([csv],{type:'text/csv'})),download:'astra-history.csv'});document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);toast('履歴をCSVで保存しました。');}}),
   h('button',{type:'button',class:'plus-chip',text:'お気に入りをすべて外す',onclick:()=>{if(!favs.size||!confirm(`お気に入り${favs.size}曲をすべて外します。よろしいですか？`))return;favs.clear();write(KEY.favs,[]);API.refresh();toast('お気に入りをすべて外しました。');}}),
   h('button',{type:'button',class:'plus-chip plus-danger',text:'履歴だけを消す',onclick:()=>{if(!history.length||!confirm('プレイ履歴を消します(自己ベストは残ります)。元に戻せません。よろしいですか？'))return;history=[];write(KEY.hist,history);d.close();toast('プレイ履歴を消しました。');}})));
 body.insertBefore(extra,body.querySelector('.plus-backup'));}
{const old=$('plusStatsButton'),nb=old.cloneNode(true);old.replaceWith(nb);nb.addEventListener('click',openStatsPlus);}

/* home extras */
['今日の一曲(日替わり)','前回の曲をもう一度','達成状況のまとめ(クリア・完成・未プレイ)','難易度ごとの達成率バー','最近ベストを更新した曲にNEW印','一覧にBPMを表示','一覧の各曲に読み上げ用の説明','検索履歴の候補'].forEach(t=>reg('選曲',t));
const dayPick=h('button',{type:'button',id:'plusDaily',class:'plus-chip',text:'☾ 今日の一曲'});const againLast=h('button',{type:'button',id:'plusAgainLast',class:'plus-chip',text:'↻ 前回の曲'});
document.querySelector('.plus-pick').append(dayPick,againLast);
dayPick.addEventListener('click',()=>{const d=new Date(),seed=d.getFullYear()*372+d.getMonth()*31+d.getDate();const t=tracks[seed%tracks.length];if(!visible().includes(t.id)){search.value='';P.filter='all';filterSel.value='all';saveP();}select(t.id);toast('今日の一曲: '+t.title);});
againLast.addEventListener('click',()=>{const r=history.at(-1);if(!r){toast('まだ履歴がありません。');return;}if(!visible().includes(r.id)){search.value='';P.filter='all';filterSel.value='all';saveP();}API.setMode(r.mode);select(r.id);});
const summary=h('div',{id:'plusSummary',class:'plus-summary'});$('libraryFold').before(summary);
const recentSearches=h('datalist',{id:'plusSearchHistory'});search.setAttribute('list','plusSearchHistory');search.after(recentSearches);
let searchTimer=null;search.addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>{const q=search.value.trim();if(q.length<2)return;ui.searches=[q,...(ui.searches||[]).filter(x=>x!==q)].slice(0,6);saveUi();renderSearches();},1200);});
function renderSearches(){recentSearches.replaceChildren(...(ui.searches||[]).map(v=>h('option',{value:v})));}renderSearches();
function renderSummary(){const bars=MODES.map(m=>{const ids=tracks.filter(t=>recOf(t.id,m));const cl=ids.filter(t=>recOf(t.id,m).accuracy>=80).length;return h('div',{class:'plus-sbar'+(m===API.mode?' active':'')},h('small',{text:MODE_NAMES[m]}),h('i',{},h('b',{style:`width:${cl/tracks.length*100}%`})),h('em',{text:`${cl}/${tracks.length}`}));});const m=API.mode,played=tracks.filter(t=>recOf(t.id,m)),cleared=played.filter(t=>recOf(t.id,m).accuracy>=80).length,full=played.filter(t=>recOf(t.id,m).full).length;summary.replaceChildren(h('p',{text:`${MODE_NAMES[m]}: クリア ${cleared} · 星座完成 ${full} · 未プレイ ${tracks.length-played.length}`}),h('div',{class:'plus-sbars'},bars));}
function decorateMore(){const fresh=new Set(history.filter(r=>r.best&&Date.now()-r.date<864e5).map(r=>r.id+':'+r.mode));for(const b of $('songList').querySelectorAll('.song')){const id=b.dataset.track,t=tracks.find(x=>x.id===id);if(!t)continue;const r=recOf(id,API.mode);b.setAttribute('aria-label',`${t.title}、${t.category}、${fmt(t.duration)}、BPM ${t.bpm||'不明'}、${r?`ベスト${r.accuracy.toFixed(1)}パーセント`:'未プレイ'}${favs.has(id)?'、お気に入り':''}`);const meta=b.querySelector('small');if(meta&&!meta.querySelector('.plus-bpm'))meta.append(h('span',{class:'plus-bpm',text:` · BPM ${t.bpm||'—'}`}));if(fresh.has(id+':'+API.mode)&&!b.querySelector('.plus-new'))b.querySelector('strong')?.append(h('span',{class:'plus-new',text:' NEW'}));}}
document.addEventListener('astra:refresh',()=>{renderSummary();decorateMore();});
document.addEventListener('astra:finish',e=>{if(!e.detail.auto&&history.length){history.at(-1).best=!!e.detail.best;write(KEY.hist,history);}});

/* keys */
['PageUp/PageDownで5曲ずつ移動','Sで記録画面','「,」で拡張設定','Hで遊び方'].forEach(t=>reg('キー操作',t));
document.addEventListener('keydown',e=>{if(API.state!=='home'||document.querySelector('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;const k=e.key;let done=true;if(k==='PageDown')step(5);else if(k==='PageUp')step(-5);else if(k==='s'||k==='S')openStatsPlus();else if(k===',')openPlusSettings();else if(k==='h'||k==='H')$('helpOpen').click();else done=false;if(done)e.preventDefault();});

/* settings extras */
['拡張設定を初期値に戻す','拡張設定から判定調整を変更'].forEach(t=>reg('設定',t));
const baseOpenSettings=openPlusSettings;
openPlusSettings=function(){baseOpenSettings();const d=$('plusSettingsDialog');if(!d)return;const off=h('input',{type:'number',id:'plusOffsetField',min:-300,max:300,step:10,value:$('offset').value,'aria-label':'判定調整ミリ秒'});off.addEventListener('change',()=>{off.value=API.setOffsetMs(off.value);});
 d.querySelector('.plus-settings').prepend(h('fieldset',{class:'plus-group'},h('legend',{text:'判定調整'}),h('label',{class:'plus-field',for:'plusOffsetField'},h('span',{text:'判定調整(ms)'}),off,h('output',{text:'早く感じたら＋'}))));
 d.querySelector('.plus-settings').append(h('button',{type:'button',class:'plus-chip plus-danger',id:'plusResetSettings',text:'拡張設定を初期値に戻す',onclick:()=>{if(!confirm('拡張設定を初期値に戻します(記録と判定調整はそのままです)。よろしいですか？'))return;for(const k of Object.keys(P))delete P[k];Object.assign(P,PD);saveP();applyAll();d.close();openPlusSettings();toast('拡張設定を初期値に戻しました。');}}));};
{const old=$('plusSettingsButton'),nb=old.cloneNode(true);old.replaceWith(nb);nb.addEventListener('click',()=>openPlusSettings());}

/* detail extras */
['詳細: 歌詞の最初の一行','詳細: この譜面の精度の推移'].forEach(t=>reg('曲の詳細',t));
const firstLine=h('p',{id:'plusFirstLine',class:'plus-muted plus-first-line'});const spark=h('div',{id:'plusSpark',class:'plus-svg',role:'img','aria-label':'この譜面の精度の推移'});facts.after(firstLine,spark);
function renderExtraDetail(){const t=API.track;const l=(t.lyrics||'').split('\n').map(x=>x.trim()).find(x=>x&&!/^[\[（(【]/.test(x));firstLine.textContent=l?'♪ '+l:'';const v=histFor(t.id,API.mode).slice(-12).map(r=>r.accuracy);spark.hidden=v.length<2;if(v.length<2){spark.innerHTML='';return;}spark.innerHTML=lineSvg(v,300,36,Math.min(...v)-2,'#99e6df',false);}
document.addEventListener('astra:refresh',renderExtraDetail);

/* lyrics, help, misc */
reg('歌詞','推定時刻つきで歌詞を表示');
const timedBtn=h('button',{type:'button',class:'plus-chip',id:'plusTimedLyrics',text:'時刻つき表示','aria-pressed':'false'});lyricTools.append(timedBtn);
timedBtn.addEventListener('click',()=>{const on=timedBtn.getAttribute('aria-pressed')!=='true';timedBtn.setAttribute('aria-pressed',String(on));lyricSearch.value='';const lines=API.track.lyricTiming||[];$('fullLyrics').textContent=on?(lines.length?lines.map(l=>`[${fmt(l.time)}] ${l.text}`).join('\n'):'時刻を照合できた行がありません。'):(API.track.lyrics||'');});
$('lyricsDialog').addEventListener('close',()=>{timedBtn.setAttribute('aria-pressed','false');});
['よくある質問','この端末に合った操作の案内','タブのアイコン','追加画面の見出しを読み上げに対応'].forEach(t=>reg('ヘルプ',t));
const touch=matchMedia('(pointer: coarse)').matches;
helpExtra.append(h('h3',{text:'この端末では'}),h('p',{class:'plus-muted',text:touch?'指1本でタップ・なぞります。画面を横向きにすると星の間隔が広がります。':'マウスでクリック・ドラッグします。Space/Escで一時停止、キー操作は「?」で一覧できます。'}),h('h3',{text:'よくある質問'}),h('dl',{class:'plus-glossary',html:'<dt>判定が早い・遅いと感じる</dt><dd>「調整ウィザード」か、結果画面のおすすめ値の反映を使ってください。</dd><dt>記録が消えた</dt><dd>記録はこの端末のブラウザーに保存されます。「記録」画面から書き出して控えを取れます。</dd><dt>音が出ない</dt><dd>消音モードや音量、楽曲の音量設定(拡張)を確認してください。</dd>'}));
if(!document.querySelector('link[rel=icon]'))document.head.append(h('link',{rel:'icon',href:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0b1428"/><path d="M16 4l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill="#e9c78b"/></svg>')}));
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeName==='DIALOG'&&n.classList.contains('plus-dialog')){const t=n.querySelector('h2');if(t){t.id=n.id+'-title';n.setAttribute('aria-labelledby',t.id);}}}).observe(document.body,{childList:true});

/* =====================================================================
   15. 操作の幅を広げる改良(ゲームパッド・スワイプ・メモ・セッション)
   ===================================================================== */
['判定文字の大きさ(3段階)','演奏中の歌詞の大きさ(3段階)','演奏中の歌詞を隠す','操作のヒント文を隠す','NEXT案内を隠す','配色: 暖色','配色: 寒色','配色: モノクロ'].forEach(t=>reg('見やすさ',t));

/* gamepad (menus only; gameplay stays touch / mouse) */
['ゲームパッドで曲を選ぶ(十字キー)','ゲームパッドのAで演奏開始','ゲームパッドのSTARTで一時停止・再開','ゲームパッドで結果画面を操作(A もう一度・B 選曲へ)'].forEach(t=>reg('入力',t));
const pad={prev:{},on:false};addEventListener('gamepadconnected',()=>{if(!pad.on)toast('ゲームパッドを認識しました。十字キーで曲を選び、Aで演奏できます。');pad.on=true;});
(function pollPad(){requestAnimationFrame(pollPad);if(!pad.on||!navigator.getGamepads)return;const gp=[...navigator.getGamepads()].find(Boolean);if(!gp)return;const now={};gp.buttons.forEach((b,i)=>now[i]=b.pressed);const hit=i=>now[i]&&!pad.prev[i];pad.prev=now;
 const st=API.state,dlg=document.querySelector('dialog[open]');
 if(st==='home'&&!dlg){if(hit(13))step(1);else if(hit(12))step(-1);else if(hit(14))API.setMode(MODES[Math.max(0,MODES.indexOf(API.mode)-1)]);else if(hit(15))API.setMode(MODES[Math.min(2,MODES.indexOf(API.mode)+1)]);else if(hit(0)){stopPreview();API.start(false);}else if(hit(3))toggleFav();}
 else if((st==='playing'||st==='paused')&&hit(9)){if(st==='playing')API.pause();else API.resume();}
 else if(st==='result'){if(hit(0))$('again').click();else if(hit(1))$('back').click();}
})();

/* wheel and swipe on the selected song */
['曲名の上でマウスホイールを回して曲を切り替え','スマホで曲名を左右にスワイプして曲を切り替え'].forEach(t=>reg('選曲',t));
let wheelAt=0;artBox.addEventListener('wheel',e=>{if(API.state!=='home'||Math.abs(e.deltaY)<8)return;e.preventDefault();const t=performance.now();if(t-wheelAt<220)return;wheelAt=t;step(e.deltaY>0?1:-1);},{passive:false});
let sw=null;artBox.addEventListener('touchstart',e=>{if(e.touches.length===1)sw={x:e.touches[0].clientX,y:e.touches[0].clientY};},{passive:true});
artBox.addEventListener('touchend',e=>{if(!sw)return;const t=e.changedTouches[0],dx=t.clientX-sw.x,dy=t.clientY-sw.y;sw=null;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)step(dx<0?1:-1);},{passive:true});

/* practice memo per song */
reg('曲の詳細','曲ごとの練習メモ(自動保存)');
const memos=read('astra-plus-memos-v1',{});
const memo=h('textarea',{id:'plusMemo',class:'plus-memo',rows:2,maxlength:400,placeholder:'練習メモ(例: 1:20の流星は早めに)','aria-label':'この曲の練習メモ'});
detailActions.before(memo);let memoTimer=null;
memo.addEventListener('input',()=>{clearTimeout(memoTimer);memoTimer=setTimeout(()=>{const id=API.track.id;if(memo.value.trim())memos[id]=memo.value.slice(0,400);else delete memos[id];write('astra-plus-memos-v1',memos);},400);});
document.addEventListener('astra:refresh',()=>{if(document.activeElement!==memo)memo.value=memos[API.track.id]||'';});

/* session, summary and small helpers */
['今回のセッションのプレイ数と時間','今日のプレイ回数を表示','お気に入りの曲数を表示','表示中の曲の合計時間','ランダムは最近遊んだ曲を避ける','曲一覧をテキストでコピー','結果: この難易度の平均精度との比較','結果: この曲のプレイ回数','結果: 同じ譜面の連続挑戦回数','HUD: 目標スコアとの差','一時停止した理由を表示','読み上げON時は章の切り替えも通知','拡張画面は外側を押しても閉じる'].forEach(t=>reg('便利',t));
const session0={start:Date.now(),plays:0,seconds:0,streakKey:'',streak:0};
document.addEventListener('astra:finish',e=>{const d=e.detail;if(d.auto)return;session0.plays++;session0.seconds+=lastResult?.seconds||0;const k=d.track+':'+d.mode;session0.streak=session0.streakKey===k?session0.streak+1:1;session0.streakKey=k;
 const same=history.filter(r=>r.mode===d.mode),avg=same.length?same.reduce((s,r)=>s+r.accuracy,0)/same.length:null,plays=histFor(d.track).length;
 resultMore.append(h('p',{class:'plus-muted plus-session-line',text:`この曲のプレイ ${plays}回 · 連続挑戦 ${session0.streak}回目${avg!=null?` · ${MODE_NAMES[d.mode]}の平均精度 ${avg.toFixed(1)}% (今回 ${d.accuracy>=avg?'+':''}${(d.accuracy-avg).toFixed(1)}%)`:''}`}));});
const sessionLine=h('p',{id:'plusSession',class:'plus-muted'});summary.append(sessionLine);
function renderSession(){const today=new Date();today.setHours(0,0,0,0);const n=history.filter(r=>r.date>=today.getTime()).length;const shown=visible().map(id=>tracks.find(t=>t.id===id)).filter(Boolean);const total=shown.reduce((s,t)=>s+t.duration,0);sessionLine.textContent=`今回 ${session0.plays}曲・${fmt(session0.seconds)} · 今日 ${n}回 · お気に入り ${favs.size}曲 · 表示中の合計 ${fmtLong(total)}`;}
document.addEventListener('astra:refresh',renderSession);
randBtn.replaceWith(randBtn.cloneNode(true));{const rb=$('plusRandom');rb.addEventListener('click',()=>{const recentIds=new Set(history.slice(-5).map(r=>r.id));let l=visible().filter(id=>id!==API.track.id);const fresh=l.filter(id=>!recentIds.has(id));if(fresh.length)l=fresh;if(l.length)select(l[Math.floor(Math.random()*l.length)]);});}
const copyList=h('button',{type:'button',id:'plusCopyList',class:'plus-chip',text:'⎘ 曲一覧をコピー',onclick:()=>copy(visible().map((id,i)=>{const t=tracks.find(x=>x.id===id),r=recOf(id,API.mode);return`${i+1}. ${t.title} (${fmt(t.duration)}${t.bpm?` · BPM ${t.bpm}`:''})${r?` — ${r.accuracy.toFixed(1)}%`:''}`;}).join('\n'),'曲一覧をコピーしました。')});
countLine.after(copyList);
for(const[k,l]of [['target','TARGET']]){const v=h('b');hudRows[k]=v;hud.append(h('div',{class:'plus-hud-row','data-k':k},h('small',{text:l}),v));}
let targetAt=0;(function targetTick(){requestAnimationFrame(targetTick);{const nowT=performance.now();if(nowT-targetAt<150)return;targetAt=nowT;}const s=API.session;if(!s||API.state!=='playing')return;const row=hudRows.target.parentElement;row.hidden=!P.targetScore;if(!P.targetScore)return;const need=Math.round(P.targetScore*s.judged/Math.max(1,s.notes.length));const diff=s.score-need;hudRows.target.textContent=(diff>=0?'+':'')+diff.toLocaleString();hudRows.target.className=diff>=0?'up':'down';})();
let pauseReason='';const reasonLine=h('p',{id:'plusPauseReason',class:'plus-muted'});pchapter.after(reasonLine);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&API.state==='playing')pauseReason='ほかのアプリやタブに切り替えたため一時停止しました。';});
addEventListener('pagehide',()=>{if(API.state==='playing')pauseReason='ページを離れたため一時停止しました。';});
matchMedia('(orientation: portrait)').addEventListener('change',()=>{if(API.state==='playing')pauseReason='画面の向きが変わったため一時停止しました。';});
addEventListener('blur',()=>{if(API.state==='playing'&&P.blurPause)pauseReason='ほかのウィンドウに切り替えたため一時停止しました。';});
document.addEventListener('astra:pause',()=>{reasonLine.textContent=pauseReason;pauseReason='';});
let chapterSeen='',chapterAt=0;(function chapterTick(){requestAnimationFrame(chapterTick);{const nowT=performance.now();if(nowT-chapterAt<250)return;chapterAt=nowT;}if(API.state!=='playing'||!P.announce)return;const c=$('journeyStage').textContent;if(c!==chapterSeen){if(chapterSeen)announce(c);chapterSeen=c;}})();
document.addEventListener('astra:start',()=>{chapterSeen='';});
document.addEventListener('click',e=>{const d=e.target;if(d.nodeName==='DIALOG'&&d.classList.contains('plus-dialog')){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});

/* ---------- finalize ---------- */
applyAll();API.refresh();setTimeout(()=>tutorial(false),500);
globalThis.ASTRA_PLUS={version:VERSION,catalog:CATALOG,settings:P,history:()=>history,favorites:()=>[...favs],lastResult:()=>lastResult,visible,openStats,openPlusSettings,openCatalog,openShortcuts,calibrate};
})();
