/* VITRAIL — 硝子の輪舞。音の時刻だけを基準に、針・判定・硝子の絵を動かす。 */
(()=>{
'use strict';
const $=id=>document.getElementById(id),C=VitrailCore,G=VitrailGlass,Y=VitrailStyle,tracks=VITRAIL_LIBRARY,MODES=['easy','normal','hard'];
const emit=(n,d)=>{try{document.dispatchEvent(new CustomEvent('vt:'+n,{detail:d}));}catch(e){console.warn(n,e);}};
const hooks={sort:{},filter:{},query:null,resumeGate:null};
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f;}catch{return f;}};let warned=false;
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{if(!warned){warned=true;toast('この端末では記録を保存できません。');}}};
const h=(tag,a={},...kids)=>{const e=document.createElement(tag);for(const[k,v]of Object.entries(a)){if(k==='text')e.textContent=v;else if(k==='html')e.innerHTML=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(v!==false&&v!=null)e.setAttribute(k,v===true?(k.startsWith('aria-')?'true':''):v);}e.append(...kids.flat(9).filter(x=>x!=null&&x!==false));return e;};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),fmt=s=>`${Math.floor(Math.max(0,s)/60)}:${String(Math.floor(Math.max(0,s)%60)).padStart(2,'0')}`;
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));
const DEF={offset:0,visual:0,music:100,chime:45,chimeOn:true,laps:8,reveal:85,noteSize:100,reverse:true,fx:true,shake:false,hands:true,lyric:true,hint:true,hud:true,swap:false,countdown:3,text:'normal',contrast:false,vibrate:false,judgeMs:false,frame:'lead',needle:'gold',burst:'shard',timbre:'glass',back:'song',palette:'sapphire',lead:'classic',shape:'basic',words:'en',trail:100,approach:true,labels:false,connect:false,arc:true,beatFlash:true,beatNum:false,barLine:true,ringScale:100,picture:'full',judgePos:'out',split:'lr',mouse2:false,ripple:true,tint:false,missTint:true,eq:'flat',echo:false,pan:false,metro:false,metroVol:40,comboChime:false,lowPower:false,handSize:'m',lyricSize:'m',lyricPos:'below',lyricNext:true,center:'none',highNeedle:false,u_judge:'float',u_plate:'soft',u_beatfx:'ring',u_ringline:'line',u_halo:'soft',keys:{in:['KeyS','KeyD','KeyF','ArrowLeft'],out:['KeyJ','KeyK','KeyL','ArrowRight']}};
const P={...DEF,...read('vitrail-settings-v1',{})},saveP=()=>write('vitrail-settings-v1',P);
let records=read('vitrail-records-v1',{});if(!records||typeof records!=='object'||Array.isArray(records))records={};
let history=read('vitrail-history-v1',[]);if(!Array.isArray(history))history=[];
const favs=new Set(read('vitrail-favorites-v1',[])),ui=read('vitrail-ui-v1',{});
const reducedOS=matchMedia('(prefers-reduced-motion: reduce)'),fx=()=>P.fx&&!reducedOS.matches;
let mods=[],lesson=null,keep=null;const modOpt=k=>mods.map(m=>m.opt[k]).find(v=>v!==undefined);const songCfg=read('vitrail-song-v1',{});
let chosen=tracks.find(t=>t.id===ui.track)||tracks[0],mode=MODES.includes(ui.mode)?ui.mode:'easy',state='home';
const shardsOf=new Map(),shards=t=>{if(!shardsOf.has(t.id))shardsOf.set(t.id,G.build(C.PIECES,t.no));return shardsOf.get(t.id);};
const imgs=new Map(),image=t=>{if(!imgs.has(t.id))imgs.set(t.id,new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=t.art;}));return imgs.get(t.id);};
const rec=(t,m=mode)=>records[t.id+':'+m];
const bestRec=t=>MODES.map(m=>rec(t,m)).filter(Boolean).sort((a,b)=>b.accuracy-a.accuracy)[0];
let toastTimer;function toast(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4200);}

/* ---------- 画廊 ---------- */
const levelOf=(t,m)=>{const n=C.chart(t,m).length/t.duration;return clamp(Math.round(n*3.1+(m==='hard'?1:0)),1,15);};
const MODE_NOTE={easy:'輪は1つ。左右どこを押してもOK。針は同じ向きに巡ります。',normal:'内と外の輪を左右で叩き分け。両手・さざ波・静寂・針の反転が加わります。',hard:'音が細かくなり、針の反転も増えます。'};
function shown(){
 const q=$('search').value.trim().split(/\s+/).filter(Boolean),f=$('filter').value,s=$('sort').value;
 let l=tracks.filter(t=>{for(const w of q){let m;const ext=hooks.query?.(t,w);if(ext!==undefined){if(!ext)return false;continue;}if(m=w.match(/^#(\d+)$/)){if(t.no!==+m[1])return false;}else if(m=w.match(/^bpm(<=|>=|<|>|=)(\d+)$/i)){const b=t.bpm,v=+m[2];if(!({'<':b<v,'>':b>v,'<=':b<=v,'>=':b>=v,'=':Math.round(b)===v})[m[1]])return false;}else if(!norm(t.title+t.genre+t.mood).includes(norm(w)))return false;}
  const r=rec(t);if(hooks.filter.genre&&!hooks.filter.genre(t))return false;if(hooks.filter[f])return hooks.filter[f](t);return f==='fav'?favs.has(t.id):f==='new'?!bestRec(t):f==='open'?!r?.full:f==='full'?MODES.some(m=>rec(t,m)?.full):true;});
 const last=id=>{for(let i=history.length-1;i>=0;i--)if(history[i].id===id)return history[i].date;return 0;};
 const key={no:t=>t.no,title:t=>t.title,bpm:t=>-t.bpm,notes:t=>-t.charts[mode].length,done:t=>-(rec(t)?.accuracy||0),recent:t=>-last(t.id),...hooks.sort}[s]||(t=>t.no);const dir=ui.sortDir===-1?-1:1;
 return l.sort((a,b)=>{const x=key(a),y=key(b);return ((typeof x==='string'?x.localeCompare(y,'ja'):x-y)||a.no-b.no)*dir;});
}
async function drawWindow(cv,t,levels){const im=await image(t);if(cv.dataset.track&&cv.dataset.track!==t.id)return;G.draw(cv,shards(t),im,levels,t.hue);}
function refreshGrid(){
 const l=shown();$('count').textContent=`${l.length} / ${tracks.length} 曲`;
 $('grid').replaceChildren(...l.map(t=>{const r=bestRec(t),cv=h('canvas',{width:260,height:260,'aria-hidden':'true'});cv.dataset.track=t.id;drawWindow(cv,t,G.unpack(r?.levels));
  return h('button',{class:'card','data-track':t.id,'aria-current':t===chosen?'true':'false','aria-label':`${t.title}、${r?'最高の完成度'+r.accuracy.toFixed(1)+'パーセント':'未プレイ'}`,onclick:()=>{select(t);if(innerWidth<=820)document.querySelector('.pick').scrollIntoView({behavior:fx()?'smooth':'auto'});}},cv,h('b',{text:(favs.has(t.id)?'★ ':'')+t.title}),h('small',{text:r?`${r.accuracy.toFixed(1)}%${MODES.some(m=>rec(t,m)?.full)?' ・完成':''}`:'未プレイ'}));}));
 if(!l.length)$('grid').append(h('p',{class:'empty',text:'該当する曲がありません。検索や絞り込みを変えてください。'}));
 const done=tracks.filter(t=>bestRec(t)?.accuracy>=C.CLEAR).length,full=tracks.filter(t=>MODES.some(m=>rec(t,m)?.full)).length;
 $('museum').textContent=history.length?`画廊の窓 ${done} / 20 枚・無傷の窓 ${full} 枚`:'20枚の窓が、あなたの音を待っています。';emit('grid',{list:l});
}
function refreshPick(){
 const t=chosen,r=rec(t),cv=$('bigWindow');cv.dataset.track=t.id;drawWindow(cv,t,G.unpack((r||bestRec(t))?.levels));document.documentElement.style.setProperty('--hue',t.hue);$('play').style.background=hooks.noback?.()?'none':Y.get('back',P.back).css(t.hue);
 $('no').textContent=`第${t.no}の窓 ・ ${t.genre}`;$('title').textContent=t.title;$('mood').textContent=t.mood+'。'+(t.color?t.color+'。':'');
 const i=C.chart(t,mode),c=k=>i.filter(n=>n.type===k).length,runs=history.filter(x=>x.id===t.id&&x.mode===mode);
 $('facts').replaceChildren(...[['BPM',Math.round(t.bpm)],['長さ',fmt(t.duration)],['音',i.length],['長押し',c('hold')],...(mode==='easy'?[]:[['両手',c('both')],['さざ波',c('roll')],['静寂',c('quiet')],['反転',t.rev[mode].length]]),['プレイ',runs.length+'回']].map(([a,b])=>h('div',{},h('dt',{text:a}),h('dd',{text:String(b)}))));
 document.querySelectorAll('[data-mode]').forEach(b=>{const m=b.dataset.mode,x=rec(t,m);b.setAttribute('aria-pressed',m===mode);b.replaceChildren(h('b',{text:C.MODES[m].label}),h('small',{text:`Lv${levelOf(t,m)}${x?' ・'+x.accuracy.toFixed(0)+'%':''}`}));});
 $('modeNote').textContent=MODE_NOTE[mode];const n=r&&C.nextRank(r.accuracy);$('best').textContent=r?`ベスト ${r.score.toLocaleString()}点 ・完成度 ${r.accuracy.toFixed(2)}% ・${C.rank(r.accuracy)}${n?`（${n[1]}まで ${(n[0]-r.accuracy).toFixed(2)}%）`:''}`:'この窓はまだ白いままです。';
 $('fav').textContent=favs.has(t.id)?'★ お気に入り':'☆ お気に入り';$('fav').setAttribute('aria-pressed',favs.has(t.id));
 document.querySelectorAll('.card').forEach(b=>b.setAttribute('aria-current',b.dataset.track===t.id));
 if(!lesson){ui.track=t.id;ui.mode=mode;write('vitrail-ui-v1',ui);}emit('pick',{track:t,mode});
}
function select(t){if(!t||state!=='home')return;stopPreview();chosen=t;refreshPick();}
function step(d){const l=shown();if(!l.length)return;const i=l.indexOf(chosen);select(l[(i<0?0:i+d+l.length)%l.length]);}
function setMode(m){if(state!=='home')return;mode=m;refreshPick();if($('sort').value!=='no'||$('filter').value!=='all')refreshGrid();}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);document.querySelector('.modes').onclick=e=>{const b=e.target.closest('[data-mode]');if(b)setMode(b.dataset.mode);};
for(const id of['search','sort','filter']){$(id).addEventListener('input',()=>{ui[id]=$(id).value;write('vitrail-ui-v1',ui);refreshGrid();});}
$('fav').onclick=()=>{favs.has(chosen.id)?favs.delete(chosen.id):favs.add(chosen.id);write('vitrail-favorites-v1',[...favs]);refreshPick();refreshGrid();};
let pre=null,preT;function stopPreview(){clearTimeout(preT);if(pre){pre.pause();pre.removeAttribute('src');pre=null;}$('preview').textContent='試聴';$('preview').setAttribute('aria-pressed','false');}
$('preview').onclick=async()=>{if(pre){stopPreview();return;}const a=pre=new Audio(chosen.src);a.volume=P.music/100;$('preview').textContent='止める';$('preview').setAttribute('aria-pressed','true');a.onloadedmetadata=()=>{a.currentTime=chosen.duration*.36;};try{await a.play();preT=setTimeout(stopPreview,18000);}catch{if(pre===a){stopPreview();toast('試聴を再生できませんでした。');}}};

/* ---------- 音 ---------- */
let ac=null,master,musicGain,chimeGain,source=null,buffers=new Map(),startAt=0,rate=1,songFrom=0,est=0,estAt=0;
function audio(){if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});master=ac.createGain();master.connect(ac.destination);musicGain=ac.createGain();chimeGain=ac.createGain();
 if(ac.createBiquadFilter&&ac.createDynamicsCompressor){low=ac.createBiquadFilter();low.type='lowshelf';low.frequency.value=160;high=ac.createBiquadFilter();high.type='highshelf';high.frequency.value=4200;const lim=ac.createDynamicsCompressor();lim.threshold.value=-3;lim.ratio.value=12;lim.attack.value=.002;lim.release.value=.12;musicGain.connect(low);low.connect(high);high.connect(master);master.disconnect();master.connect(lim);lim.connect(ac.destination);
  echoGain=ac.createGain();const dl=ac.createDelay(1);dl.delayTime.value=.21;const fb=ac.createGain();fb.gain.value=.34;chimeGain.connect(echoGain);echoGain.connect(dl);dl.connect(fb);fb.connect(dl);dl.connect(master);}
 else musicGain.connect(master);
 chimeGain.connect(master);volumes();}return ac;}
let low=null,high=null,echoGain=null;const EQ={flat:[0,0],bass:[5,0],clear:[-2,4],soft:[2,-5],night:[-6,-3]};
function volumes(){if(!ac)return;const sv=songCfg[chosen.id]?.volume??100;musicGain.gain.value=muted?0:P.music/100*.9*sv/100;if(low){[low.gain.value,high.gain.value]=EQ[P.eq]||EQ.flat;echoGain.gain.value=P.echo?.4:0;}chimeGain.gain.value=P.chimeOn?P.chime/100:0;}
async function load(t,signal){if(t.make)return t.make(ac);if(buffers.has(t.id))return buffers.get(t.id);const r=await fetch(t.src,{signal});if(!r.ok)throw Error('HTTP '+r.status);let raw;const size=+r.headers.get('content-length');if(r.body&&size){const rd=r.body.getReader(),parts=[];let got=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;emit('load',{ratio:got/size});}raw=new Uint8Array(got);let o=0;for(const p of parts){raw.set(p,o);o+=p.length;}raw=raw.buffer;}else raw=await r.arrayBuffer();const b=await new Promise((ok,ng)=>{const p=ac.decodeAudioData(raw,ok,ng);if(p)p.then(ok,ng);});while(buffers.size>1)buffers.delete(buffers.keys().next().value);buffers.set(t.id,b);return b;}
function play(buf,from,r,at){stopSource();source=ac.createBufferSource();source.buffer=buf;source.playbackRate.value=r;source.connect(musicGain);rate=r;songFrom=from;startAt=at;source.start(at,Math.max(0,from));est=NaN;}
function stopSource(){if(source){try{source.stop();}catch{}source.disconnect();source=null;}}
const rawTime=()=>songFrom+(ac.currentTime-startAt)*rate;
/* 音の時計は階段状に進む端末があるので、画面時計で滑らかにつなぐ */
function tickClock(now){const raw=rawTime();if(!Number.isFinite(est)||ac.state!=='running'||Math.abs(raw-(est+(now-estAt)/1000*rate))>.05){est=raw;}else{const p=est+(now-estAt)/1000*rate;est=p+(raw-p)*.08;}estAt=now;return est;}
const timeAt=stamp=>Number.isFinite(est)?est+(stamp-estAt)/1000*rate:rawTime();
let muted=false;const judgeTime=t=>t-(P.offset+(songCfg[chosen.id]?.offset||0))/1000;
function bell(semi,gain=1,len=.7,when=0,pan=0){if(!P.chimeOn||!ac||P.chime<=0)return;const t=ac.currentTime+when,f=440*2**((semi-9)/12),B=Y.get('timbre',P.timbre);let dest=chimeGain;if(P.pan&&pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;p.connect(chimeGain);dest=p;}for(const[m,g,d]of B.parts){const o=ac.createOscillator(),a=ac.createGain(),L=Math.max(.03,len*d);o.type=B.wave;o.frequency.value=f*m;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g*gain,t+B.attack);a.gain.exponentialRampToValueAtTime(.0001,t+B.attack+L);o.connect(a).connect(dest);o.start(t);o.stop(t+B.attack+L+.03);}}
function tickSound(at,strong){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=strong?1500:1000;g.gain.setValueAtTime(P.metroVol/100*.3,at);g.gain.exponentialRampToValueAtTime(.0001,at+.05);o.connect(g).connect(master);o.start(at);o.stop(at+.06);}
const SCALE={true:[0,3,5,7,10],false:[0,2,4,7,9]};
function chime(side,i,value){const t=chosen,s=SCALE[t.minor],k=side===2?3:(i*2+i%3)%5,oct=(side===0?0:12)+(P.comboChime&&S?Math.min(2,Math.floor(S.combo/100))*2:0);bell(t.keyRoot+s[k]+oct,value==='PERFECT'?1:.7,.7,0,side===0?-.5:side===1?.5:0);if(side===2)bell(t.keyRoot+s[0]+12,.8);}

/* ---------- 演奏 ---------- */
const cv=$('stage'),x=cv.getContext('2d');let W=1,H=1,D=1,cx=0,cy=0,R=1,Ri=1,Rw=1,nr=14,E=1;
let S=null,dial=null,map=[],levels=[],sum=[],cnt=[],img=null,glassCv=document.createElement('canvas'),auto=false,practice=null,token=0,sparks=[],pops=[],rings=[],flash=[],lastLyric='',lastScore=-1,abort=null,wake=null,quietOn=false,endAt=0,playStart=0;
function resize(){
 const r=$('play').getBoundingClientRect();if(!r.width)return;W=r.width;H=r.height;D=P.lowPower?1:Math.min(devicePixelRatio||1,2);cv.width=W*D;cv.height=H*D;x.setTransform(D,0,0,D,0,0);
 const land=W>H*1.15,short=H<480;
 /* 盤は画面いっぱいに。横長で左右に余裕があれば歌詞を左へ移し、縦の全部を盤に使う */
 const big=P.u_compact!==false,side=land&&!short&&big&&W/2-H*.44*1.12>=185,wide=short||side;
 if(land){cx=W/2;cy=H*(wide?.5:big?.462:.468);R=big?Math.min(H*(wide?.438:.408),W*(wide?.36:.34)):Math.min(H*(short?.425:.39),W*.3);}
 else{cx=W/2;R=Math.min(W*(big?.46:.455),H*(big?.35:.31));cy=Math.max(H*.44,R+(big?112:118));}
 R*=P.ringScale/100;if(big)R=Math.min(R,land?H*(wide?.443:.42):W*.463);Ri=R*.83;Rw=R*.695;nr=clamp(R*.078,12,big?26:21)*P.noteSize/100*(modOpt('size')||1);
 /* 縦長: 横幅で頭打ちになる分を縦へ伸ばす（針も音も同じ角度なので判定は同じ） */
 E=1;if(!land&&big&&P.u_oval!==false){const room=H-112-190,full=2*(R+nr*1.5);E=clamp(room/full,1,1.28);if(room>=full)cy=112+room/2;}
 const set=(id,o)=>Object.assign($(id).style,{top:'auto',bottom:'auto',left:'',right:'',width:'',textAlign:'',transform:''},o);
 if(wide&&land){const rx=cx+R*1.1+6+'px';set('lyric',{left:'14px',width:Math.max(120,cx-R*1.12-28)+'px',top:H*(P.lyricPos==='above'&&!short?.3:.44)+'px',transform:'none',textAlign:'left'});set('combo',{left:rx,right:'0',top:H*.5+'px'});set('hint',{left:rx,right:'8px',bottom:'98px'});set('banner',{top:cy-14+'px',left:'0',right:'0'});}
 else{const base=cy+R*E+(land?10:nr+26);set('combo',{top:base+'px',left:'0',right:'0'});set('lyric',{top:Math.min(H-96,base+(land?52:62))+'px'});set('hint',{bottom:land?'14px':'104px',left:'0',right:'0'});set('banner',{top:(E>1?cy-R*E*.5:cy-R-46)+'px',left:'0',right:'0'});if(land){set('combo',{left:cx+R+20+'px',right:'0',top:cy-20+'px'});set('lyric',{top:Math.min(H-74,cy+R+nr+16)+'px'});}
  if(P.lyricPos==='above')set('lyric',{top:land?'58px':Math.max(86,cy-R*E-112)+'px'});}
 emit('layout',{cx,cy,R,Ri,Rw,nr,E,W,H,land,short});
 const px=Math.round(Rw*2*D);if(glassCv.width!==px){glassCv.width=glassCv.height=Math.max(2,px);redrawGlass();}
}
new ResizeObserver(resize).observe($('play'));
function paintShard(i){G.night=night;const g=glassCv.getContext('2d'),c=glassCv.width/2;G.shard(g,shards(chosen)[i],P.picture==='none'||modOpt('blind')?null:img,c,c,c*.985,levels[i],chosen.hue);G.night=false;}
function redrawGlass(){if(!S||!levels.length)return;const g=glassCv.getContext('2d');g.clearRect(0,0,glassCv.width,glassCv.height);for(let i=0;i<C.PIECES;i++)paintShard(i);}
async function start(opt={}){
 if(!(window.AudioContext||window.webkitAudioContext)){toast('このブラウザーは音の再生方式に対応していません。Safari・Chrome・Edgeの新しい版でお試しください。');return;}
 const my=++token;stopPreview();document.querySelectorAll('dialog[open]').forEach(d=>d.close());auto=!!opt.auto;practice=opt.practice||null;mods=opt.mods||[];last=null;audio();ac.resume();state='loading';
 $('home').hidden=true;$('play').hidden=false;$('loading').hidden=false;emit('loading',{track:chosen});$('loadText').textContent=`「${chosen.title}」を準備しています…`;
 abort=new AbortController();
 try{const[b,im]=await Promise.all([load(chosen,abort.signal),image(chosen)]);if(my!==token)return;img=im;
  if(ac.state!=='running')await Promise.race([ac.resume(),new Promise(r=>setTimeout(r,1500))]);
  begin(b);}
 catch(e){if(my!==token)return;console.warn('load',e.name);const o={auto,practice,mods};goHome();toast('曲を読み込めませんでした。通信を確認して、もう一度お試しください。');emit('loadfail',o);}
}
function begin(buf){
 hooks.beforeBegin?.();apply();
 const from=practice?chosen.duration*practice.from:0;let notes=C.chart(chosen,mode);if(practice){notes=notes.filter(n=>n.time>=from+1.5);if(practice.to)notes=notes.filter(n=>n.end<=practice.to);if(practice.pick)notes=practice.pick(notes,chosen,mode);}
 if(modOpt('half'))notes=notes.filter((n,i)=>i%2===0||n.type!=='tap');if(modOpt('mirror'))for(const n of notes)if(n.side<2)n.side=1-n.side;
 if(!notes.length){goHome();toast('この曲には、えらんだ音がありません。');return;}notes.forEach((n,i)=>n.id=i);
 dial=new C.Dial(chosen,mode,{lapBeats:clamp(Math.round(P.laps*(modOpt('lap')||1)),2,32),reverse:P.reverse});if(modOpt('flip')){const end=dial.beatAt(chosen.duration);dial.rev=[];for(let b=16;b<end;b+=8)dial.rev.push(b);dial.revTimes=dial.rev.map(v=>dial.timeAt(v));}
 S=new C.Session(notes,mode,auto);if(modOpt('strict')){const k=modOpt('strict');S.cfg={...S.cfg,perfect:S.cfg.perfect*k,great:S.cfg.great*k,good:S.cfg.good*k};}if(modOpt('any'))S.cfg={...S.cfg,any:true};
 map=C.assign(notes.length>=C.PIECES?notes:notes,new C.Dial(chosen,mode),shards(chosen));levels=new Array(C.PIECES).fill(-1);sum=new Array(C.PIECES).fill(0);cnt=new Array(C.PIECES).fill(0);
 const need=new Array(C.PIECES).fill(0);map.forEach(l=>l.forEach(i=>need[i]++));S.need=need;
 sparks=[];pops=[];rings=[];flash=[];lastLyric=null;lastScore=-1;quietOn=false;playStart=Date.now();endAt=Math.min(chosen.duration+.2,practice&&(practice.to||practice.pick)?notes[notes.length-1].end+2:1e9);nextBeat=null;lastHitAt=performance.now();spin=0;
 $('pTitle').textContent=chosen.title;$('pMode').textContent=`${C.MODES[mode].label}${auto?' ・AUTO観賞':lesson?' ・稽古':practice?` ・練習 ${practice.rate}倍`:''}${mods.length?' ・変奏「'+mods.map(m=>m.name).join('・')+'」':''}`;document.title=`▶ ${chosen.title} — VITRAIL`;
 $('handL').hidden=$('handR').hidden=S.cfg.any;$('handL').firstChild.textContent=P.swap?'外':'内';$('handR').firstChild.textContent=P.swap?'内':'外';$('handL').className='hand l';$('handR').className='hand r';
 $('handL').style.color=P.swap?'var(--out)':'';$('handR').style.color=P.swap?'var(--in)':'';
 $('hint').textContent=lesson?lesson.text:auto?'AUTO ・ 記録には残りません':mode==='easy'?'針が音に重なったら、画面のどこでもタップ':'青は左手、紅は右手';setTimeout(()=>{if(state==='playing'&&!lesson)$('hint').textContent='';},7000);
 resize();redrawGlass();volumes();$('loading').hidden=true;state='playing';play(buf,from,practice?practice.rate:1,ac.currentTime+(from?.6:.12));updateWake();emit('start',{track:chosen,mode,auto,practice,mods,lesson});
 if('mediaSession'in navigator)try{navigator.mediaSession.metadata=new MediaMetadata({title:chosen.title,artist:'VITRAIL 硝子の輪舞'});navigator.mediaSession.setActionHandler('pause',pause);navigator.mediaSession.setActionHandler('play',resume);}catch{}
}
function goHome(){++token;abort?.abort();stopSource();state='home';S=null;pointers.clear();$('loading').hidden=true;$('play').hidden=true;$('home').hidden=false;document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.title='VITRAIL — 硝子の輪舞';mods=[];if(lesson){chosen=keep.track;mode=keep.mode;lesson=null;}refreshPick();refreshGrid();updateWake();emit('home',{});}
function pause(){if(state!=='playing')return;state='paused';ac.suspend();pointers.clear();S.down=[false,false];hands();$('pauseInfo').textContent=`${chosen.title} ・ ${fmt(rawTime())} / ${fmt(chosen.duration)} ・ 完成度 ${S.completion.toFixed(1)}% ・ コンボ ${S.combo}`;$('pauseVol').value=P.music;$('count3').textContent='';$('pauseBox').showModal();$('resume').focus();updateWake();emit('pause',{});}
let counting=false;async function resume(){if(state!=='paused'||counting)return;counting=true;const my=token;$('resume').disabled=true;for(let n=P.countdown;n>0;n--){$('count3').textContent=n;await new Promise(r=>setTimeout(r,800));if(state!=='paused'||my!==token)break;}counting=false;$('resume').disabled=false;$('count3').textContent='';if(state!=='paused'||my!==token)return;await ac.resume();est=NaN;$('pauseBox').close();state='playing';lastHitAt=performance.now();updateWake();emit('resume',{});}
$('pauseBox').addEventListener('cancel',e=>{e.preventDefault();resume();});$('pause').onclick=pause;$('resume').onclick=resume;$('retry').onclick=()=>restart();$('quit').onclick=async()=>{goHome();};$('pauseVol').oninput=()=>{P.music=+$('pauseVol').value;saveP();volumes();};
function restart(){stopSource();start({auto,practice,mods});}
async function updateWake(){try{if(['playing','loading'].includes(state)&&!document.hidden){wake=wake||await navigator.wakeLock?.request('screen');wake?.addEventListener('release',()=>{wake=null;});}else if(wake){await wake.release();wake=null;}}catch{wake=null;}}

/* 入力: 画面の左右。キーは S D F / J K L */
const pointers=new Map();
const sideOf=(px,py=0)=>(P.split==='ud'?(py<cy?1:0):P.split==='diag'?(px/W-py/H>0?1:0):px<W/2?0:1)^(P.swap?1:0);
function press(id,side,stamp,xy){if(state!=='playing'||auto)return;pointers.set(id,side);lastHitAt=performance.now();const t=judgeTime(timeAt(stamp));const hit=S.press(side,t);hands();if(fx()&&P.ripple&&xy)rings.push({...xy,life:.7,c:COL[S.cfg.any?2:side],r:8});emit('press',{side,hit:!!hit});drain();}
function release(id,stamp){if(!pointers.has(id))return;const side=pointers.get(id);pointers.delete(id);if(S&&state==='playing'&&![...pointers.values()].includes(side)){S.release(side,judgeTime(timeAt(stamp)));drain();}hands();}
function hands(){const v=[...pointers.values()],l=P.swap?1:0;$('handL').classList.toggle('on',v.includes(l));$('handR').classList.toggle('on',v.includes(1-l));}
const stampOf=e=>e.timeStamp>0&&e.timeStamp<=performance.now()+5&&performance.now()-e.timeStamp<300?e.timeStamp:performance.now();
$('play').addEventListener('pointerdown',e=>{if(e.target.closest('button')||state!=='playing')return;e.preventDefault();const r=$('play').getBoundingClientRect();const px=e.clientX-r.left,py=e.clientY-r.top;press('p'+e.pointerId,P.mouse2&&e.pointerType==='mouse'?(e.button===2?1:0):sideOf(px,py),stampOf(e),{x:px,y:py});});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>release('p'+e.pointerId,stampOf(e)));
for(const n of['touchstart','touchmove','dblclick','contextmenu'])$('play').addEventListener(n,e=>{if(!e.target.closest('button'))e.preventDefault();},{passive:false});
let KEYS={};function bindKeys(){KEYS={};for(const k of P.keys?.in||DEF.keys.in)KEYS[k]=0;for(const k of P.keys?.out||DEF.keys.out)KEYS[k]=1;}bindKeys();
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;
 if(state==='playing'){if(e.code in KEYS){e.preventDefault();if(!e.repeat)press('k'+e.code,KEYS[e.code],stampOf(e));}else if(e.code==='Space'||e.code==='Escape'){e.preventDefault();pause();}else emit('playkey',{code:e.code,event:e});return;}
 if(state==='paused'){if(e.code==='Space'){e.preventDefault();resume();}else if(e.code==='KeyR')restart();else if(e.code==='KeyQ')goHome();return;}
 if(state==='result'){if(e.code==='KeyR')$('again').click();else if(e.code==='KeyN')$('rNext').click();return;}
 if(state==='home'&&!document.querySelector('dialog[open]')&&!e.target.closest('#grid')){const k=e.code;if(k==='ArrowRight'||k==='ArrowDown'){e.preventDefault();step(1);}else if(k==='ArrowLeft'||k==='ArrowUp'){e.preventDefault();step(-1);}else if(/^Digit[123]$/.test(k))setMode(MODES[+k[5]-1]);else if(k==='KeyF')$('fav').click();else if(k==='KeyP')$('preview').click();else if(k==='Slash'){e.preventDefault();$('search').focus();}else if(k==='Enter'&&(e.target===document.body||e.target.tagName==='MAIN'))start({auto:e.shiftKey});}
});
addEventListener('keyup',e=>release('k'+e.code,stampOf(e)));
addEventListener('blur',()=>{for(const id of[...pointers.keys()])release(id,performance.now());});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else updateWake();});addEventListener('pagehide',pause);
addEventListener('beforeunload',e=>{if(['playing','paused'].includes(state)&&!auto&&!practice){e.preventDefault();e.returnValue='';}});

/* ---------- 判定の知らせ ---------- */
let COL=Y.get('palette',P.palette).col,TXT={},nextBeat=null,lastHitAt=0,spin=0;
const rad=n=>n.side===0?Ri:R,ang=t=>dial.turns(t-P.visual/1000)*Math.PI*2-Math.PI/2+spin;
const at=(a,r)=>({x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r*E});
let bannerT;function banner(text,ms=900){const b=$('banner');b.textContent=text;b.classList.add('on');clearTimeout(bannerT);bannerT=setTimeout(()=>b.classList.remove('on'),ms);}
function drain(){for(const e of S.drain()){const n=e.note;
 if(e.kind==='judge'){const a=ang(n.type==='hold'||n.type==='roll'||n.type==='quiet'?n.end:n.time),spots=n.side===2&&n.type==='both'?[Ri,R]:[n.type==='both'?R:rad(n)];
  const w=C.WEIGHT[e.value];for(const i of map[n.id]){sum[i]+=w;cnt[i]++;levels[i]=sum[i]/cnt[i];paintShard(i);if(w>0&&fx())flash.push({i,life:1});}
  const o=P.judgePos==='center'?{x:cx,y:cy}:P.judgePos==='low'?{x:cx,y:cy+Rw*.72*E}:at(a,R+nr*2.1);if(P.judgePos!=='off')pops.push({x:clamp(o.x,46,W-46),y:clamp(o.y,64,H-20),text:Y.get('words',P.words).map[e.value],v:e.value,sub:e.delta!=null&&e.value!=='PERFECT'&&e.value!=='MISS'?(e.delta<0?'FAST':'SLOW')+(P.judgeMs?` ${Math.round(e.delta*1000)}`:''):'',life:1});if(pops.length>8)pops.shift();
  if(e.value!=='MISS'){for(const r of spots){const p=at(a,r);burst(p,n.side,e.value);}if(n.type==='tap'||n.type==='both')chime(n.side,n.id,e.value);if(n.type==='roll')bell(chosen.keyRoot+24,.9,1.2);if(n.type==='quiet'){bell(chosen.keyRoot+12,.6,1.6);banner('静寂、守れた');}if(P.vibrate&&navigator.vibrate&&!auto)navigator.vibrate(8);}
  if(S.combo&&S.combo%100===0&&e.value!=='MISS')banner(`${S.combo} 音つづいた`);emit('judge',{note:n,value:e.value,delta:e.delta,time:n.time});if(modOpt('nomiss')&&e.value==='MISS'&&state==='playing'&&!auto){setTimeout(()=>{if(state==='playing'){goHome();toast('一枚板が割れました。記録には残しません。');}},300);}}
 else if(e.kind==='head'){const p=at(ang(n.time),rad(n));burst(p,n.side,e.value);chime(n.side,n.id,e.value);}
 else if(e.kind==='half'){burst(at(ang(n.time),e.side===0?Ri:R),e.side,'GOOD');}
 else if(e.kind==='roll'){const a=ang(clamp(timeAt(performance.now()),n.time,n.end));burst(at(a,e.count%2?Ri:R),e.count%2?0:1,'GREAT');bell(chosen.keyRoot+SCALE[chosen.minor][e.count%5]+12+12*Math.floor(e.count/5),.5,.4);}
 else if(e.kind==='broken')banner('静寂が割れた');
 else if(e.kind==='dropped')banner('はなすのが早い');
}}
function burst(p,side,value){if(!fx()||P.lowPower)return;const c=COL[side],B=Y.get('burst',P.burst),n=Math.round(B.n*(value==='PERFECT'?1:.5));rings.push({...p,life:1,c,r:nr});for(let i=0;i<n;i++){const a=Math.random()*6.28,v=(40+Math.random()*120)*B.v;sparks.push({x:p.x,y:p.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:B.g,k:B.kind,life:.5+Math.random()*.4,c,s:(2+Math.random()*4)*B.s,q:Math.random()*6});}if(sparks.length>320)sparks.splice(0,sparks.length-320);}

/* ---------- 描画 ---------- */
function arc(r,a,b,color,w,cap='butt'){x.beginPath();x.arc(cx,cy,r,Math.min(a,b),Math.max(a,b));x.strokeStyle=color;x.lineWidth=w;x.lineCap=cap;x.stroke();}
function gem(p,r,side,fill,alpha,type){const c=COL[side];x.save();x.globalAlpha=alpha;x.translate(p.x,p.y);x.beginPath();x.arc(0,0,r,0,6.2832);x.fillStyle='#fff';x.fill();x.lineWidth=Math.max(2,r*.2);x.strokeStyle=`rgb(${c})`;x.stroke();
 x.beginPath();Y.get('shape',P.shape).draw[side](x,r*(P.shape==='solid'?1:fill));
 x.fillStyle=`rgb(${c})`;x.fill();x.restore();}
/* 時間の弧: 反転をまたいでも針の道筋どおりに描く */
function path(t0,t1,r,color,w,dash){const n=Math.max(4,Math.ceil((t1-t0)/.05));x.beginPath();for(let i=0;i<=n;i++){const p=at(ang(t0+(t1-t0)*i/n),r);i?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y);}x.strokeStyle=color;x.lineWidth=w;x.lineCap=w>nr*2.2?'butt':'round';x.lineJoin='round';x.setLineDash(dash||[]);x.stroke();x.setLineDash([]);}
const TAU=Math.PI*2;
function plate(t){const k=P.u_plate,r=R+nr*1.5;if(k==='clear')return;x.beginPath();x.arc(cx,cy,r,0,TAU);const g=(a,b)=>{const q=x.createRadialGradient(cx,cy,Rw,cx,cy,r);q.addColorStop(0,a);q.addColorStop(1,b);return q;};
 x.fillStyle=k==='soft'?(night?'rgba(8,11,30,.52)':'rgba(255,255,255,.64)'):k==='frost'?(night?g('rgba(40,52,92,.75)','rgba(16,20,44,.45)'):g('rgba(255,255,255,.88)','rgba(235,242,250,.5)')):k==='dark'?'rgba(5,6,16,.82)':k==='water'?g(night?'rgba(20,70,110,.65)':'rgba(190,232,244,.8)',night?'rgba(8,30,60,.5)':'rgba(140,205,228,.55)'):k==='wood'?g(night?'rgba(70,44,26,.8)':'rgba(226,190,140,.85)',night?'rgba(40,24,14,.75)':'rgba(196,150,98,.8)'):k==='star'?'rgba(10,12,38,.8)':(night?'rgba(8,11,30,.5)':'rgba(255,255,255,.66)');x.fill();
 if(k==='water')for(let i=0;i<3;i++){const u=((t*.25+i/3)%1+1)%1;x.beginPath();x.arc(cx,cy,Rw+(r-Rw)*u,0,TAU);x.strokeStyle=`rgba(255,255,255,${(1-u)*.5})`;x.lineWidth=1.5;x.stroke();}
 if(k==='wood')for(let i=0;i<7;i++){x.beginPath();x.arc(cx,cy,Rw+(r-Rw)*(i/7),0,TAU);x.strokeStyle='rgba(90,50,20,.16)';x.lineWidth=2;x.stroke();}
 if(k==='star')for(let i=0;i<60;i++){const a=i*2.4,q=Rw+(r-Rw)*((i*.618)%1);x.fillStyle=`rgba(255,244,210,${.3+.5*Math.abs(Math.sin(t+i))})`;x.fillRect(cx+Math.cos(a)*q,cy+Math.sin(a)*q,2,2);}
 if(k==='gold'){x.strokeStyle='#d9b45a';x.lineWidth=5;x.stroke();x.beginPath();x.arc(cx,cy,r-8,0,TAU);x.strokeStyle='rgba(217,180,90,.6)';x.lineWidth=1.5;x.stroke();}}
function beatFx(p,beat){const k=P.u_beatfx,r=R+nr*1.5,st=Math.floor(beat)%4===0,c=`rgba(${COL[2]},${p*(st?.85:.4)})`;if(k==='none')return;x.strokeStyle=x.fillStyle=c;x.lineWidth=2+p*4;const ringAt=q=>{x.beginPath();x.arc(cx,cy,q,0,TAU);x.stroke();};
 if(k==='ring')ringAt(r);else if(k==='inner')ringAt(Rw*1.1+(1-p)*nr);else if(k==='double'){ringAt(r);ringAt(r+8+(1-p)*12);}
 else if(k==='lamps'){for(let i=0;i<4;i++){const a=i*TAU/4-TAU/4,on=((Math.floor(beat)%4)+4)%4===i;x.beginPath();x.arc(cx+Math.cos(a)*r,cy+Math.sin(a)*r,on?5+p*7:4,0,TAU);x.fillStyle=on?c:`rgba(${COL[2]},.25)`;x.fill();}}
 else if(k==='petal'){for(let i=0;i<8;i++){const a=i*TAU/8;x.beginPath();x.ellipse(cx+Math.cos(a)*r,cy+Math.sin(a)*r,nr*(.4+p*.6),nr*.28,a,0,TAU);x.fill();}}
 else if(k==='square'){x.save();x.translate(cx,cy);x.rotate(Math.PI/4);const q=r*(1+.02*p);x.strokeRect(-q*.72,-q*.72,q*1.44,q*1.44);x.restore();}
 else{for(let i=0;i<4;i++){const a=i*TAU/4;x.beginPath();x.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);x.lineTo(cx+Math.cos(a)*(r+10+p*26),cy+Math.sin(a)*(r+10+p*26));x.stroke();}}}
function ringLine(r,c,a){const k=P.u_ringline,col=`rgba(${c},${a})`;x.beginPath();x.arc(cx,cy,r,0,TAU);x.strokeStyle=col;x.lineWidth=k==='thick'?6:k==='hair'?1:2;if(k==='dash')x.setLineDash([10,8]);if(k==='bead'){x.setLineDash([.1,9]);x.lineCap='round';x.lineWidth=5;}if(k==='tick'){x.setLineDash([2,5]);x.lineWidth=6;}if(k==='grad'&&x.createConicGradient){const g=x.createConicGradient(0,cx,cy);for(let i=0;i<=8;i++)g.addColorStop(i/8,`rgba(${c},${i%2?a:.12})`);x.strokeStyle=g;x.lineWidth=4;}x.stroke();x.setLineDash([]);x.lineCap='butt';if(k==='double'){x.beginPath();x.arc(cx,cy,r+5,0,TAU);x.lineWidth=1;x.stroke();}}
function halo(gr,p,t){const k=P.u_halo;if(k==='none')return;const b=`${chosen.hue}`;if(k==='drop'){x.beginPath();x.ellipse(cx+6,cy+12,gr*1.04,gr*1.04,0,0,TAU);x.fillStyle='rgba(0,0,0,.28)';x.fill();return;}
 x.save();x.globalCompositeOperation=night?'lighter':'source-over';
 if(k==='soft'||k==='double'){for(const q of k==='double'?[1.32,1.16]:[1.28]){const g=x.createRadialGradient(cx,cy,gr*.9,cx,cy,gr*(q+p*.05));g.addColorStop(0,`hsla(${b},80%,${night?62:70}%,${.5+p*.2})`);g.addColorStop(1,`hsla(${b},80%,70%,0)`);x.fillStyle=g;x.beginPath();x.arc(cx,cy,gr*(q+.06),0,TAU);x.fill();}}
 else if(k==='ray'||k==='prism'||k==='flame'){const n=k==='ray'?32:24;for(let i=0;i<n;i++){const a=i/n*TAU+(k==='flame'?0:t*.1),l=gr*(k==='flame'?1.1+.1*Math.abs(Math.sin(t*5+i*2)):1.18+.06*p+(i%2)*.06);x.beginPath();x.moveTo(cx+Math.cos(a-.05)*gr,cy+Math.sin(a-.05)*gr);x.lineTo(cx+Math.cos(a)*l,cy+Math.sin(a)*l);x.lineTo(cx+Math.cos(a+.05)*gr,cy+Math.sin(a+.05)*gr);x.fillStyle=k==='prism'?`hsla(${i/n*360},85%,62%,.7)`:k==='flame'?`hsla(${20+i%4*10},95%,60%,.7)`:`hsla(${b},85%,75%,.5)`;x.fill();}}
 else for(let i=0;i<12;i++){const a=i/12*TAU+t*.05;x.beginPath();x.ellipse(cx+Math.cos(a)*gr*1.06,cy+Math.sin(a)*gr*1.06,gr*.12,gr*.06,a,0,TAU);x.fillStyle=`hsla(${b},75%,70%,.6)`;x.fill();}
 x.restore();}
let night=false;function draw(t,dt){
 if(modOpt('spin'))spin=t*.18;
 x.clearRect(0,0,W,H);const beat=dial.beatAt(t),pulse=fx()?Math.max(0,1-(beat-Math.floor(beat))*2.2):0,lap=dial.lap,vis=t;
 // 輪
 const tall=()=>{x.save();x.translate(0,cy*(1-E));x.scale(1,E);};
 x.globalAlpha=1;tall();plate(t);if(pulse>0&&P.beatFlash)beatFx(pulse,beat);
 const ra=night?.75:.42;if(mode!=='easy')ringLine(Ri,COL[0],ra);ringLine(R,COL[mode==='easy'?2:1],ra+.1);x.restore();
 const LB=dial.lapBeats;for(let i=0;i<LB;i++){const a=i/LB*6.2832-Math.PI/2+spin,m=P.barLine&&i%4===0,p=at(a,R+nr*1.5),q=at(a,R+nr*1.5-(m?9:5));x.beginPath();x.moveTo(p.x,p.y);x.lineTo(q.x,q.y);x.strokeStyle=night?'rgba(220,228,255,'+(m?.8:.4)+')':'rgba(58,68,104,'+(m?.6:.28)+')';x.lineWidth=m?2:1;x.stroke();}
 // 丸窓
 const gr=Rw*(1+pulse*.008);tall();halo(gr,pulse,t);if(P.picture==='dim')x.globalAlpha=.45;x.drawImage(glassCv,cx-gr,cy-gr,gr*2,gr*2);x.globalAlpha=1;
 for(const f of flash){f.life-=dt*2.4;if(f.life>0){G.path(x,shards(chosen)[f.i].poly,cx,cy,gr*.985);x.fillStyle=`rgba(255,255,255,${f.life*.85})`;x.fill();}}flash=flash.filter(f=>f.life>0);
 x.save();G.frame(x,cx,cy,gr);x.restore();if(P.arc){arc(Rw*1.055,-Math.PI/2,-Math.PI/2+6.2832*clamp(S.points/S.notes.length,0,1),`rgb(${COL[2]})`,Math.max(3,R*.016));arc(Rw*1.055,-Math.PI/2+6.2832*.695,-Math.PI/2+6.2832*.705,night?'#fff':'#3a4468',Math.max(6,R*.03));}x.restore();if(P.beatNum||P.center==='beat'){x.globalAlpha=.75;x.font=`700 ${R*.2}px 'Yu Mincho',serif`;x.textAlign='center';x.textBaseline='middle';x.lineWidth=6;x.strokeStyle='#fff';x.fillStyle='#232b47';const bn=((Math.floor(beat)%4)+4)%4+1;x.strokeText(bn,cx,cy);x.fillText(bn,cx,cy);x.globalAlpha=1;}else if(P.center==='combo'&&S.combo>=3){x.font=`700 ${R*.22}px sans-serif`;x.textAlign='center';x.textBaseline='middle';x.lineWidth=6;x.strokeStyle='rgba(255,255,255,.9)';x.fillStyle='#232b47';x.strokeText(S.combo,cx,cy);x.fillText(S.combo,cx,cy);}
 // 次の反転
 const rv=dial.revTimes.find(r=>r>t);if(rv&&rv-t<lap*.75){const a=ang(rv),p=at(a,R+nr*1.5),k=clamp((rv-t)/(lap*.75),0,1);x.save();x.globalAlpha=1-k*.6;const b=at(a,Rw*1.02);x.beginPath();x.moveTo(b.x,b.y);x.lineTo(p.x,p.y);x.strokeStyle=night?'#c9b4ff':'#6a4fb0';x.lineWidth=3;x.setLineDash([5,5]);x.stroke();x.setLineDash([]);const q=at(a,R+nr*1.5+13);x.fillStyle=night?'#d8c8ff':'#6a4fb0';x.font=`700 ${Math.max(13,nr)}px sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText('⇄',q.x,q.y);x.restore();}
 // 音
 const seen=lap*(modOpt('reveal')||P.reveal)/100,list=[];for(let i=S.first;i<S.notes.length;i++){const n=S.notes[i];if(n.time-t>seen)break;if(!n.done)list.push(n);}
 if(P.connect){let pv=null;x.lineWidth=1.5;for(const n of list){if(n.type==='roll'||n.type==='quiet'){pv=null;continue;}const p=at(ang(n.time),rad(n));if(pv&&n.time-pv.t<dial.beat*1.1&&n.time-t<seen*.6){x.beginPath();x.moveTo(pv.p.x,pv.p.y);x.lineTo(p.x,p.y);x.strokeStyle=night?'rgba(255,255,255,.3)':'rgba(58,68,104,.25)';x.stroke();}pv={p,t:n.time};}}
 for(const n of list.reverse()){const d=n.time-t,u=clamp(d/seen,0,1),afterRev=rv&&n.time>=rv,al=(modOpt('fade')?clamp(d/(lap*.16)-.15,0,1):1)*(afterRev?.5:1)*clamp((1-u)*3.2,0,1)*(.38+.62*clamp(1.5-u*2,0,1)),grow=.62+.38*clamp(1.6-u*2.2,0,1),r=nr*grow,c=COL[n.side];
  x.globalAlpha=al;
  if(n.type==='hold'){const a=Math.max(n.time,n.started?t:n.time),b=Math.min(n.end,t+seen);if(b>a){path(a,b,rad(n),`rgba(${c},.22)`,r*1.5);path(a,b,rad(n),n.started?`rgba(${c},.95)`:`rgba(${c},.6)`,r*.5);if(n.end<=t+seen){const e=at(ang(n.end),rad(n));x.beginPath();x.arc(e.x,e.y,r*.52,0,6.2832);x.fillStyle='#fff';x.fill();x.lineWidth=2.5;x.strokeStyle=`rgb(${c})`;x.stroke();}}
   if(!n.started){const p=at(ang(n.time),rad(n));gem(p,r,n.side,clamp(1.3-u*1.6,.35,1),al);}}
  else if(n.type==='roll'){const b=Math.min(n.end,t+seen),a=Math.max(n.time,Math.min(t,n.end));if(b>a){path(a,b,(R+Ri)/2,night?'rgba(120,230,235,.22)':'rgba(26,132,140,.2)',R-Ri+r*1.2);const k=Math.ceil((b-a)/.06);x.beginPath();for(let i=0;i<=k;i++){const tt=a+(b-a)*i/k,p=at(ang(tt),(R+Ri)/2+(i%2?1:-1)*(R-Ri)*.42);i?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y);}x.strokeStyle=night?'#8ff0f0':'#12747c';x.lineWidth=3;x.stroke();}
   const p=at(ang(Math.max(n.time,Math.min(t,n.end))),R+nr*2.4);x.globalAlpha=1;x.fillStyle=night?'#a8f5f2':'#0f656c';x.font=`700 ${Math.max(13,nr*.95)}px sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(`連打 ${Math.max(0,n.need-(n.count||0))}`,clamp(p.x,40,W-40),p.y);}
  else if(n.type==='quiet'){const a=Math.max(n.time,Math.min(t,n.end)),b=Math.min(n.end,t+seen);if(b>a){path(a,b,(R+Ri)/2,night?'rgba(190,200,255,.18)':'rgba(90,100,150,.16)',R-Ri+nr*1.6);path(a,b,(R+Ri)/2,night?'rgba(210,218,255,.85)':'rgba(90,100,150,.7)',2,[2,8]);}
   const p=at(ang(Math.max(n.time,Math.min(t,n.end))),R+nr*2.4);x.globalAlpha=al;x.fillStyle=night?'#dfe5ff':'#4a537c';x.font=`600 ${Math.max(13,nr*.95)}px 'Yu Mincho',serif`;x.textAlign='center';x.textBaseline='middle';x.fillText('静寂',clamp(p.x,36,W-36),p.y);}
  else if(n.type==='both'&&mode!=='easy'){const a=ang(n.time),p=at(a,R),q=at(a,Ri);x.beginPath();x.moveTo(p.x,p.y);x.lineTo(q.x,q.y);x.strokeStyle=`rgb(${c})`;x.lineWidth=r*.5;x.stroke();gem(q,r,2,clamp(1.3-u*1.6,.35,1),n.sides?.[0]!==undefined?al*.3:al);gem(p,r,2,clamp(1.3-u*1.6,.35,1),n.sides?.[1]!==undefined?al*.3:al);}
  else{const p=at(ang(n.time),rad(n));gem(p,r,n.side,clamp(1.3-u*1.6,.35,1),al);}
  if(P.labels&&n.type!=='quiet'&&n.type!=='roll'&&d<seen*.5){const p=at(ang(n.time),rad(n)-nr*1.75);x.globalAlpha=al;x.font='700 11px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle=night?'#fff':`rgb(${c})`;x.fillText({tap:n.side?'外':'内',hold:'長',both:'両'}[n.type],p.x,p.y);}
  if(P.approach&&d>0&&d<.55&&(n.type==='tap'||n.type==='both'||n.type==='hold')&&!n.started){const k=d/.55;x.globalAlpha=(1-k)*.8;for(const rr of n.type==='both'?[R,Ri]:[rad(n)]){const p=at(ang(n.time),rr);x.beginPath();x.arc(p.x,p.y,r+k*nr*1.6,0,6.2832);x.strokeStyle=`rgb(${c})`;x.lineWidth=1.6;x.stroke();}}
 }
 x.globalAlpha=1;
 // 針
 const a=ang(vis),dir=dial.dir(t),tip=at(a,R+nr*1.35),root_=at(a,Rw*1.01);
 if(fx()&&P.trail>0){const lo=Rw*1.02,hi=R+nr*1.3;for(let i=0;i<14;i++){const ts=.026*P.trail/100,p0=ang(t-ts*i),p1=ang(t-ts*(i+1)),A=at(p0,lo),B=at(p0,hi),E=at(p1,hi),F=at(p1,lo);x.beginPath();x.moveTo(A.x,A.y);x.lineTo(B.x,B.y);x.lineTo(E.x,E.y);x.lineTo(F.x,F.y);x.closePath();x.fillStyle=`rgba(205,158,72,${.34*(1-i/14)**1.6})`;x.fill();}}
 if(P.highNeedle){x.beginPath();x.moveTo(root_.x,root_.y);x.lineTo(tip.x,tip.y);x.strokeStyle='#000';x.lineWidth=15;x.lineCap='round';x.stroke();x.strokeStyle='#ffd400';x.lineWidth=8;x.stroke();}else Y.get('needle',P.needle).draw(x,root_,tip,nr);
 {const p=at(a+dir*.085,R+nr*1.35),q=at(a+dir*.05,R+nr*1.6),w=at(a+dir*.05,R+nr*1.1);x.beginPath();x.moveTo(p.x,p.y);x.lineTo(q.x,q.y);x.lineTo(w.x,w.y);x.closePath();x.fillStyle=night?'#ffe3a0':'#a87a24';x.fill();}
 for(const[r,s]of mode==='easy'?[[R,2]]:[[Ri,0],[R,1]]){const p=at(a,r);x.beginPath();x.arc(p.x,p.y,nr*.34+pulse*2,0,6.2832);x.fillStyle='#fff';x.fill();x.strokeStyle=`rgb(${COL[s]})`;x.lineWidth=2;x.stroke();}
 // 粒・波紋・判定
 for(const r of rings){r.life-=dt*2.6;if(r.life>0){x.globalAlpha=r.life;x.beginPath();x.arc(r.x,r.y,r.r+(1-r.life)*nr*2.4,0,6.2832);x.strokeStyle=`rgb(${r.c})`;x.lineWidth=2.4*r.life+.4;x.stroke();}}rings=rings.filter(r=>r.life>0);
 for(const s of sparks){s.life-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vx*=.94;s.vy=s.vy*.94+s.g*dt;if(s.life>0){x.globalAlpha=clamp(s.life*2,0,1);x.save();x.translate(s.x,s.y);Y.bit(x,s.k,s.s,s.q+s.life*4,s.c);x.restore();}}sparks=sparks.filter(s=>s.life>0);
 x.textAlign='center';x.textBaseline='middle';for(const p of pops){p.life-=dt*1.9;if(p.life>0){const k=P.u_judge,u=1-p.life,fs=Math.max(14,nr*1.02);x.save();x.globalAlpha=clamp(p.life*2,0,1)*(k==='flick'?(Math.floor(u*14)%2?.35:1):1);let px=p.x,py=p.y;
 if(k==='float'||k==='echo'||k==='rainbow')py-=u*14;else if(k==='drop')py+=u*u*70;else if(k==='out'){const a=Math.atan2(p.y-cy,p.x-cx);px+=Math.cos(a)*u*46;py+=Math.sin(a)*u*46;}else if(k==='shake')px+=Math.sin(u*50)*6*(1-u);else if(k==='wave')py+=Math.sin(u*14)*8;
 const sx=Math.max(46,fs*2.5);x.translate(clamp(px,sx,W-sx),clamp(py,24,H-18));if(k==='grow')x.scale(.7+u*.8,.7+u*.8);else if(k==='shrink')x.scale(1.5-u*.8,1.5-u*.8);else if(k==='spin')x.rotate((1-Math.min(1,u*3))*-2.4);else if(k==='stamp'){const z=u<.16?2.2-u*7.5:1;x.scale(z,z);x.rotate(-.14);}
 x.font=`800 ${fs}px 'Yu Gothic UI','Hiragino Sans',sans-serif`;x.lineWidth=4;x.strokeStyle=night?'rgba(10,14,34,.9)':'rgba(255,255,255,.95)';if(k==='echo'){x.save();x.globalAlpha*=.4;x.scale(1+u,1+u);x.fillStyle=TXT[p.v];x.fillText(p.text,0,0);x.restore();}x.strokeText(p.text,0,0);x.fillStyle=k==='rainbow'&&p.v!=='MISS'?`hsl(${(u*360+p.x)%360},75%,${night?72:38}%)`:TXT[p.v];x.fillText(p.text,0,0);if(p.sub){x.font='700 12px sans-serif';x.strokeText(p.sub,0,17);x.fillStyle=p.sub.startsWith('F')?(night?'#8fd0ff':'#1b66b0'):(night?'#ffbe8f':'#b0521b');x.fillText(p.sub,0,17);}x.restore();}}pops=pops.filter(p=>p.life>0);x.globalAlpha=1;
}
let hudAt=0;function hud(now,t){if(now-hudAt<60)return;hudAt=now;
 if(S.score!==lastScore){lastScore=S.score;$('score').textContent=String(S.score).padStart(7,'0');$('done').textContent=`完成度 ${S.completion.toFixed(1)}%`;}
 $('progress').firstChild.style.width=clamp(t/chosen.duration*100,0,100)+'%';const c=$('combo');c.firstChild.textContent=S.combo>=3?S.combo:'';c.lastChild.textContent=S.combo>=3?'コンボ':'';
 if(P.hud){const b=rec(chosen),pace=b&&!practice?S.score-Math.round(b.score*S.judged/S.notes.length):null;$('meter').innerHTML=`FAST ${S.fast} ・ SLOW ${S.slow}<br>PERFECT ${S.counts.PERFECT} ・ MISS ${S.counts.MISS}${pace==null||auto?'':`<br>ベスト比 ${pace>=0?'+':''}${pace.toLocaleString()}`}`;}
 const L=chosen.lyricTiming||[];let line='',next='';for(const l of L){if(l.time<=t&&t<l.end)line=l.text;if(l.time>t){if(l.time-t<3.5)next=l.text;break;}}const k=line+'|'+next;if(k!==lastLyric){lastLyric=k;$('lyric').replaceChildren(document.createTextNode(line||''),...(next&&!line&&P.lyricNext?[h('small',{text:next})]:[]));}
 const q=S.notes.slice(S.first,S.first+2).some(n=>n.type==='quiet'&&!n.done&&t>n.time-.5&&t<n.end);if(q!==quietOn){quietOn=q;if(q)banner('触れずに待つ',2200);}emit('hud',{t});
}
let odd=false;function beatTick(t){if(!P.metro&&!lesson||!ac)return;if(nextBeat==null)nextBeat=Math.ceil(dial.beatAt(t));const bt=dial.timeAt(nextBeat);if(bt-t<.12){const at=startAt+(bt-songFrom)/rate;if(at>ac.currentTime-.01&&P.metro)tickSound(Math.max(at,ac.currentTime),nextBeat%4===0);nextBeat++;}}
let lastF=performance.now();function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-lastF)/1000);lastF=now;if(!S||!['playing','paused','result'].includes(state))return;
 if(state==='playing'){const t=tickClock(now),j=judgeTime(t);S.update(j);drain();hud(now,t);beatTick(t);if(!P.lowPower||(odd=!odd))draw(t,P.lowPower?dt*2:dt);if(t>endAt)finish();}
 else if(state==='paused')draw(Number.isFinite(est)?est:rawTime(),0);}
requestAnimationFrame(frame);

/* ---------- 結果 ---------- */
let last=null;
function finish(){
 if(state!=='playing')return;S.finishAll();drain();state='result';stopSource();updateWake();pointers.clear();const s=S,acc=s.completion,t=chosen,old=rec(t)?{...rec(t)}:null,date=Date.now(),saveIt=!auto&&!practice&&!mods.length&&!lesson;let note=auto?'AUTO観賞は記録に残りません':lesson?'稽古、おつかれさまでした':practice?'練習は記録に残りません':mods.length?'変奏の記録は別に残ります':'';
 const runs=history.filter(r=>r.id===t.id&&r.mode===mode),prev=runs.at(-1);
 if(saveIt){const best=!old||s.score>old.score;records[t.id+':'+mode]={score:best?s.score:old.score,accuracy:best?acc:old.accuracy,maxCombo:Math.max(s.maxCombo,old?.maxCombo||0),full:s.full||!!old?.full,levels:best?G.pack(levels):old.levels,plays:(old?.plays||0)+1,date};write('vitrail-records-v1',records);
  const mean=s.deltas.length?s.deltas.reduce((a,b)=>a+b,0)/s.deltas.length:0;history.push({id:t.id,mode,score:s.score,accuracy:acc,maxCombo:s.maxCombo,full:s.full,mean:Math.round(mean),date,sec:Math.round((date-playStart)/1000)});history=history.slice(-500);write('vitrail-history-v1',history);
  note=best?(old?`新しい窓になりました（+${(s.score-old.score).toLocaleString()}点）`:'はじめての窓が画廊に飾られました'):`ベストまで ${(old.score-s.score).toLocaleString()}点`;}
 const mean=s.deltas.length?s.deltas.reduce((a,b)=>a+b,0)/s.deltas.length:0,fix=Math.abs(mean)>=10&&s.deltas.length>=20?Math.round(mean/5)*5:0;
 const sec=[0,1,2,3].map(i=>{const l=s.notes.filter(n=>Math.min(3,Math.floor(n.time/t.duration*4))===i);return l.length?100*l.reduce((a,n)=>a+C.WEIGHT[n.grade],0)/l.length:null;});
 const by=f=>{const l=s.notes.filter(f);return l.length?100*l.reduce((a,n)=>a+C.WEIGHT[n.grade],0)/l.length:null;};
 last={t,mode,acc,s,mean,fix,sec,levels:levels.slice(),auto,practice,mods,lesson,old,prev,saved:saveIt,date,seconds:Math.round((date-playStart)/1000)};
 $('rMode').textContent=`${C.MODES[mode].label}${auto?' ・AUTO':practice?' ・練習':''}`;$('rTitle').textContent=t.title;$('rRank').textContent=s.full?`${C.rank(acc)} ・ 無傷の窓`:`${C.rank(acc)} ・ ${acc>=C.CLEAR?'窓が完成しました':acc>=55?'もう少しで完成':'窓はまだ途中です'}`;$('rScore').textContent=s.score.toLocaleString();$('rNote').textContent=note;
 $('rCounts').replaceChildren(...Object.entries(s.counts).map(([k,v])=>h('div',{},h('small',{text:k}),h('b',{text:v}))));
 const bar=(l,v)=>v==null?'':`<div class="bar"><span>${l}</span><i><b style="width:${v}%"></b></i><em>${v.toFixed(1)}%</em></div>`;
 $('rDetail').innerHTML=`<p>完成度 ${acc.toFixed(2)}% ・ 最大コンボ ${s.maxCombo}${prev?` ・ 前回比 ${acc-prev.accuracy>=0?'+':''}${(acc-prev.accuracy).toFixed(2)}%`:''}</p>${hist(s.deltas,C.MODES[mode].good*1000)}<p>FAST ${s.fast} ・ SLOW ${s.slow} ・ 平均 ${mean>=0?'+':''}${mean.toFixed(1)}ms</p>${['序盤','中盤前','中盤後','終盤'].map((l,i)=>bar(l,sec[i])).join('')}${mode==='easy'?'':bar('内の輪',by(n=>n.side===0))+bar('外の輪',by(n=>n.side===1))+bar('両手',by(n=>n.type==='both'))}${bar('長押し',by(n=>n.type==='hold'))}${bar('さざ波',by(n=>n.type==='roll'))}${bar('静寂',by(n=>n.type==='quiet'))}`;
 if(fix&&!auto)$('rDetail').append(h('div',{class:'row'},h('button',{id:'rFix',text:`判定調整を ${fix>0?'+':''}${fix}ms する`,onclick:e=>{P.offset=clamp(P.offset+fix,-300,300);saveP();e.target.disabled=true;e.target.textContent=`判定調整 ${P.offset}ms`;}})));
 $('rHarder').hidden=mode==='hard'||!!lesson;$('resWindow').dataset.track=t.id;drawWindow($('resWindow'),t,levels);$('result').showModal();$('result').scrollTop=0;if(acc>=C.CLEAR)[0,4,7,12].forEach((k,i)=>bell(t.keyRoot+k-(t.minor&&k===4?1:0)+12,.8,2,i*.12));emit('finish',last);
}
function hist(d,range){if(!d.length)return'';const b=new Array(31).fill(0);for(const v of d)b[clamp(Math.floor((v+range)/(2*range)*31),0,30)]++;const m=Math.max(...b);return`<svg viewBox="0 0 310 64" role="img" aria-label="早い・遅いの分布"><rect width="310" height="52" fill="#eef2f9"/>${b.map((v,i)=>`<rect x="${i*10+1}" y="${52-v/m*48}" width="8" height="${v/m*48}" fill="${i<15?'#4f86d9':i>15?'#d98a4f':'#b98a35'}"/>`).join('')}<path d="M155 0V52" stroke="#3a4468" stroke-dasharray="3 3"/><text x="2" y="63" font-size="10" fill="#5b6786">早い −${range.toFixed(0)}ms</text><text x="308" y="63" font-size="10" text-anchor="end" fill="#5b6786">+${range.toFixed(0)}ms 遅い</text></svg>`;}
const closeResult=()=>{$('result').close();};
$('again').onclick=()=>{closeResult();restart();};$('rBack').onclick=()=>goHome();$('result').addEventListener('cancel',e=>{e.preventDefault();goHome();});
$('rNext').onclick=()=>{closeResult();if(hooks.next&&hooks.next())return;goHome();step(1);start();};$('rHarder').onclick=()=>{closeResult();goHome();setMode(MODES[MODES.indexOf(mode)+1]);start();};
async function copy(text,msg){try{await navigator.clipboard.writeText(text);toast(msg);}catch{toast('コピーできませんでした。');}}
$('rCopy').onclick=()=>{const l=last,s=l.s;copy(`VITRAIL / ${l.t.title}（${C.MODES[l.mode].label}）\n${C.rank(l.acc)} ${s.score.toLocaleString()}点 完成度${l.acc.toFixed(2)}% 最大${s.maxCombo}コンボ\nPERFECT ${s.counts.PERFECT} GREAT ${s.counts.GREAT} GOOD ${s.counts.GOOD} MISS ${s.counts.MISS}`,'結果をコピーしました。');};
$('rPng').onclick=async()=>{const l=last,c=document.createElement('canvas');c.width=1000;c.height=1180;const g=c.getContext('2d');g.fillStyle='#f4f7fc';g.fillRect(0,0,1000,1180);const w=document.createElement('canvas');w.width=w.height=920;G.draw(w,shards(l.t),await image(l.t),l.levels,l.t.hue);g.drawImage(w,40,30);g.fillStyle='#232b47';g.textAlign='center';g.font="600 46px 'Yu Mincho',serif";g.fillText(l.t.title,500,1015);g.font='30px sans-serif';g.fillText(`${C.MODES[l.mode].label}  ${C.rank(l.acc)}  完成度 ${l.acc.toFixed(2)}%  ${l.s.score.toLocaleString()}点`,500,1075);g.fillStyle='#9a6f1d';g.font='24px serif';g.fillText('VITRAIL — 硝子の輪舞',500,1130);c.toBlob(b=>{save(b,`vitrail-${l.t.no}-${l.mode}.png`);});};
function save(blob,name){const a=h('a',{href:URL.createObjectURL(blob),download:name});document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);toast(name+' を保存しました。');}

/* ---------- 記録・設定・遊び方・歌詞 ---------- */
function openStats(){
 const b=$('statsBody'),time=history.reduce((s,r)=>s+(r.sec||0),0);
 const file=h('input',{type:'file',accept:'.json,application/json',hidden:true});file.onchange=async()=>{const f=file.files[0];file.value='';if(!f||f.size>3e6)return;try{const d=JSON.parse(await f.text());if(d.format!=='vitrail-backup')throw 0;let n=0;for(const[k,v]of Object.entries(d.records||{})){const[id,m]=k.split(':');if(!tracks.some(t=>t.id===id)||!MODES.includes(m)||typeof v?.score!=='number')continue;const o=records[k];if(!o||v.score>o.score)records[k]={...v,full:!!(v.full||o?.full),maxCombo:Math.max(v.maxCombo||0,o?.maxCombo||0)};else{o.full=o.full||!!v.full;}n++;}const seen=new Set(history.map(r=>r.date+r.id));for(const r of d.history||[])if(r?.id&&typeof r.accuracy==='number'&&!seen.has(r.date+r.id))history.push(r);history.sort((p,q)=>p.date-q.date);history=history.slice(-500);for(const id of d.favorites||[])if(tracks.some(t=>t.id===id))favs.add(id);write('vitrail-records-v1',records);write('vitrail-history-v1',history);write('vitrail-favorites-v1',[...favs]);refreshGrid();refreshPick();openStats();toast(`${n}件の記録を統合しました（高い方を残します）。`);}catch{toast('読み込めませんでした。VITRAILで書き出したファイルを選んでください。');}};
 b.replaceChildren(h('p',{text:`プレイ ${history.length}回 ・ ${Math.floor(time/60)}分 ・ 完成 ${MODES.map(m=>`${C.MODES[m].label} ${tracks.filter(t=>rec(t,m)?.accuracy>=C.CLEAR).length}`).join(' / ')} ・ 無傷 ${Object.values(records).filter(r=>r.full).length}`}),
  h('h3',{text:'窓ごとの完成度'}),h('table',{},h('tr',{},h('th',{text:'曲'}),...MODES.map(m=>h('th',{text:C.MODES[m].label}))),tracks.map(t=>h('tr',{},h('td',{text:t.title}),...MODES.map(m=>{const r=rec(t,m);return h('td',{text:r?`${r.accuracy.toFixed(1)}${r.full?' ✧':''}`:'—'});})))),
  h('h3',{text:'最近の演奏'}),history.length?h('table',{},history.slice(-12).reverse().map(r=>h('tr',{},h('td',{text:tracks.find(t=>t.id===r.id)?.title||r.id}),h('td',{text:C.MODES[r.mode]?.label||''}),h('td',{text:r.accuracy.toFixed(1)+'%'}),h('td',{text:new Date(r.date).toLocaleDateString('ja-JP')})))):h('p',{class:'sub',text:'まだ記録がありません。'}),
  h('div',{class:'row'},h('button',{text:'記録を書き出す',onclick:()=>save(new Blob([JSON.stringify({format:'vitrail-backup',version:1,records,history,favorites:[...favs]})],{type:'application/json'}),'vitrail-records.json')}),h('button',{text:'記録を読み込む',onclick:()=>file.click()}),h('button',{text:'すべて消す',onclick:()=>{if(confirm('VITRAILの記録・お気に入り・設定をこの端末から消します。元に戻せません。')&&confirm('本当に消しますか？')){for(const k of Object.keys(localStorage))if(k.startsWith('vitrail-'))localStorage.removeItem(k);location.reload();}}}),file));emit('stats',{body:b});
}
const SCHEMA=[['音',[['music','楽曲の音量',0,100,5,'%'],['chimeOn','叩くと硝子の音が鳴る'],['chime','硝子の音の大きさ',0,100,5,'%']]],
 ['タイミング',[['offset','判定調整(遅れて感じたら＋)',-300,300,5,'ms'],['visual','針の表示調整',-150,150,5,'ms'],['countdown','再開前のカウント',0,5,1,'秒']]],
 ['盤面',[['laps','針が一周する拍数',{4:'4拍(速い)',8:'8拍',12:'12拍',16:'16拍(ゆっくり)'}],['reveal','音が見え始める早さ',40,90,5,'%'],['noteSize','音の大きさ',70,150,5,'%'],['reverse','針の反転あり'],['swap','内と外の手を入れ替える']]],
 ['表示',[['fx','光と硝子のかけら'],['hud','細かい数字を表示'],['judgeMs','ズレをミリ秒で表示'],['lyric','歌詞を表示'],['hands','左右の手の印を表示'],['hint','操作のヒントを表示'],['text','文字の大きさ',{normal:'標準',large:'大きめ',xl:'特大'}],['contrast','はっきりした色'],['vibrate','叩いたとき振動(対応端末)']]]];
function apply(){document.body.className=[P.text!=='normal'&&(P.text==='xl'?'t-xl':'t-large'),P.contrast&&'contrast',!P.hands&&'nohand',!P.hud&&'nohud',!P.lyric&&'nolyric',!P.hint&&'nohint','ly-'+P.lyricSize,'hd-'+P.handSize].filter(Boolean).join(' ');const bk=Y.get('back',P.back);night=hooks.night?hooks.night(bk.night):bk.night;$('play').style.background=hooks.noback?.()?'none':bk.css(chosen.hue);$('play').classList.toggle('night',night);COL=Y.get('palette',P.palette).col;if(night)COL=Object.fromEntries(Object.entries(COL).map(([k,v])=>[k,v.split(',').map(c=>Math.round(+c+(255-c)*.34)).join(',')]));document.body.style.setProperty('--cin',COL[0]);document.body.style.setProperty('--cout',COL[1]);TXT=night?{PERFECT:'#ffe2a0',GREAT:'#9ff0e4',GOOD:'#c3cff5',MISS:'#b7bccd'}:{PERFECT:'#8a5f10',GREAT:'#1f6f74',GOOD:'#51618e',MISS:'#6f7488'};G.lead=Y.get('lead',P.lead);G.frameStyle=Y.get('frame',P.frame);bindKeys();volumes();emit('apply',{});}
function openSettings(){
 const b=$('settingsBody');b.replaceChildren(h('p',{class:'sub',text:'譜面・判定の幅・採点は変わりません。'}));
 for(const[g,items]of SCHEMA){b.append(h('h3',{text:g}));for(const it of items){const[k,label]=it,id='s-'+k,up=()=>{saveP();apply();};
  if(it.length===2){const i=h('input',{type:'checkbox',id});i.checked=P[k];i.onchange=()=>{P[k]=i.checked;up();};b.append(h('label',{class:'check',for:id},i,h('span',{text:label})));}
  else if(typeof it[2]==='object'){const s=h('select',{id},Object.entries(it[2]).map(([v,l])=>h('option',{value:v,text:l})));s.value=P[k];s.onchange=()=>{P[k]=typeof DEF[k]==='number'?+s.value:s.value;up();};b.append(h('label',{class:'field',for:id},h('span',{text:label}),s,h('span')));}
  else{const o=h('output',{text:P[k]+it[5]}),r=h('input',{type:'range',id,min:it[2],max:it[3],step:it[4]});r.value=P[k];r.oninput=()=>{P[k]=+r.value;o.textContent=P[k]+it[5];up();};r.onchange=()=>{if(k==='chime'){audio().resume();bell(12);}};b.append(h('label',{class:'field',for:id},h('span',{text:label}),r,o));}}}
 b.append(h('div',{class:'row'},h('button',{text:'判定調整をはかる',onclick:()=>{$('settings').close();openCalib();}}),h('button',{text:'初期値に戻す',onclick:()=>{Object.assign(P,DEF);saveP();apply();openSettings();}})));emit('settings',{body:b});
}
function openCalib(){
 const b=$('calibBody'),res=h('p',{'aria-live':'polite'}),zone=h('button',{class:'tapzone',text:'ここをタップ（または Space）',disabled:true}),go=h('button',{class:'main',text:'音を鳴らす'}),ok=h('button',{text:'この値にする',hidden:true});let t0=0,taps=[],N=16,gap=.6,done=false;
 const tap=e=>{if(!t0||done)return;const now=ac.currentTime-Math.max(0,(performance.now()-stampOf(e))/1000)-t0,k=Math.round(now/gap);if(k<0)return;taps.push(now-k*gap);res.textContent=`${taps.length} / ${N}`;if(taps.length>=N){done=true;const s=taps.slice(3).sort((p,q)=>p-q),v=clamp(Math.round(s[s.length>>1]*200)*5,-300,300);res.textContent=`あなたに合う判定調整は ${v}ms です。`;ok.hidden=false;ok.onclick=()=>{P.offset=v;saveP();$('calib').close();toast(`判定調整を ${v}ms にしました。`);};}};
 const key=e=>{if(e.code==='Space'){e.preventDefault();if(!e.repeat)tap(e);}};zone.addEventListener('pointerdown',e=>{e.preventDefault();tap(e);});
 go.onclick=async()=>{audio();await ac.resume();taps=[];done=false;ok.hidden=true;t0=ac.currentTime+.6;for(let i=0;i<N+3;i++){const o=ac.createOscillator(),g=ac.createGain(),at=t0+i*gap;o.frequency.value=i%4?880:1320;g.gain.setValueAtTime(.25,at);g.gain.exponentialRampToValueAtTime(.0001,at+.09);o.connect(g).connect(master);o.start(at);o.stop(at+.1);}zone.disabled=false;zone.focus();res.textContent=`0 / ${N}`;};
 b.replaceChildren(h('p',{text:'0.6秒ごとに鳴る音に合わせて16回押してください。'}),go,zone,res,ok);document.addEventListener('keydown',key);$('calib').addEventListener('close',()=>{document.removeEventListener('keydown',key);t0=0;},{once:true});$('calib').showModal();
}
function openHelp(){
 const ic=(inner)=>`<svg viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="30" fill="none" stroke="#cfd8e8" stroke-width="2"/>${inner}</svg>`,row=(i,t,d)=>`${ic(i)}<p><b>${t}</b><br>${d}</p>`;
 const gemIn='<circle cx="42" cy="12" r="10" fill="#fff" stroke="#2456c7" stroke-width="3"/><circle cx="42" cy="12" r="5" fill="#2456c7"/>',gemOut='<circle cx="72" cy="42" r="10" fill="#fff" stroke="#cf3a62" stroke-width="3"/><path d="M72 35l7 7-7 7-7-7z" fill="#cf3a62"/>';
 $('helpBody').innerHTML=`<div class="how">${row('<path d="M42 42V8" stroke="#a87a24" stroke-width="5" stroke-linecap="round"/><path d="M50 9a34 34 0 0 1 22 20" fill="none" stroke="#a87a24" stroke-width="2" stroke-dasharray="4 4"/>','針が巡る','音は輪の上で待っています。光の針が音に重なった瞬間に押します。')}${row(gemIn+gemOut,'内の輪と外の輪','青い丸（内）は画面の左側、紅いひし形（外）は右側。EASYはどこでもOK。')}${row('<path d="M42 12a30 30 0 0 1 30 30" fill="none" stroke="#cf3a62" stroke-width="9" stroke-linecap="round" opacity=".55"/>'+'<circle cx="42" cy="12" r="10" fill="#fff" stroke="#cf3a62" stroke-width="3"/>','長押し','弧の終わりまで押し続けます。')}${row('<path d="M42 12V30" stroke="#b98a35" stroke-width="7"/><circle cx="42" cy="12" r="9" fill="#fff" stroke="#b98a35" stroke-width="3"/><circle cx="42" cy="32" r="9" fill="#fff" stroke="#b98a35" stroke-width="3"/>','両手','内と外を同時に。')}${row('<path d="M18 24l8-10 4 12 8-12 5 12 8-11 6 13 8-6" fill="none" stroke="#12747c" stroke-width="3"/>','さざ波','針が通るあいだ連打。残り回数が出ます。')}${row('<path d="M20 22a30 30 0 0 1 44 0" fill="none" stroke="#5a6496" stroke-width="12" opacity=".25"/><path d="M20 22a30 30 0 0 1 44 0" fill="none" stroke="#5a6496" stroke-width="2" stroke-dasharray="2 6"/>','静寂','触れずに待ちます。押すと静寂が割れます。')}${row('<text x="42" y="50" text-anchor="middle" font-size="26" fill="#6a4fb0">⇄</text>','反転','紫の線で針の向きが逆になります。線の先の音は薄く見えます。設定でなくせます。')}</div><h3>窓を完成させる</h3><p>叩くたびに硝子が1片ずつはまり、正確なほど絵が鮮やかになります。完成度${C.CLEAR}%で窓が完成し、画廊に飾られます。ミスした片にはひびが残ります。</p><h3>判定の幅</h3><p>${MODES.map(m=>`${C.MODES[m].label} ±${C.MODES[m].perfect*1000|0} / ${C.MODES[m].great*1000|0} / ${C.MODES[m].good*1000|0}ms`).join('<br>')}</p><h3>キーボード</h3><p>内 S D F ・ 外 J K L（矢印の左右でも可） ・ Space 一時停止<br>画廊: 矢印 曲えらび ・ 1 2 3 難易度 ・ Enter 演奏 ・ Shift+Enter AUTO ・ F お気に入り ・ P 試聴 ・ / 検索</p><p class="sub">歌詞の時刻は音声から推定したもので、照合できた行だけを表示します。</p>`;emit('help',{body:$('helpBody')});
}
function openLyrics(){const t=chosen,s=t.lyricSyncSummary;$('lyTitle').textContent=t.title;$('lySync').textContent=s?`演奏中は ${s.alignedLines} / ${s.authoredLines} 行を表示します（時刻は自動推定）。`:'この曲は演奏中の歌詞表示に対応していません。';$('lyText').textContent=t.lyrics.split('\n').slice(/^ジャンル/.test(t.lyrics.split('\n')[1]||'')?2:0).join('\n').trim();$('lyCopy').onclick=()=>copy($('lyText').textContent,'歌詞をコピーしました。');$('lyText').classList.remove('big');emit('lyrics',{body:$('lyText')});}
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{const id=b.dataset.open;({help:openHelp,stats:openStats,settings:openSettings,lyrics:openLyrics})[id]();$(id).showModal();$(id).scrollTop=0;});
document.querySelectorAll('dialog .x').forEach(b=>b.onclick=()=>b.closest('dialog').close());
for(const id of['help','stats','settings','lyrics','calib'])$(id).addEventListener('click',e=>{if(e.target!==$(id))return;const r=$(id).getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$(id).close();});
$('start').onclick=()=>start();$('demo').onclick=()=>start({auto:true});$('pGo').onclick=()=>start({practice:{from:+$('pStart').value,rate:+$('pRate').value}});$('loadCancel').onclick=goHome;
if(!read('vitrail-seen-v1',false)){const c=h('div',{class:'coach',id:'coach'},h('p',{text:'はじめてなら、まず「AUTOで観る」で針の巡りを見てから、EASYへどうぞ。'}),h('button',{text:'わかった',onclick:()=>{c.remove();write('vitrail-seen-v1',true);}}));document.querySelector('.pick').before(c);}
function openDialog(id){const b=document.querySelector(`[data-open=${id}]`);b?b.click():$(id).showModal();}
function startLesson(L){if(state!=='home')return;keep={track:chosen,mode};const bt=60/100,total=Math.max(...L.notes.map(n=>n[0]+n[3]))+6,beats=Array.from({length:total+4},(_,i)=>1.2+i*bt),tm=b=>1.2+b*bt;
 const make=ctx=>{const len=tm(total),sr=44100,buf=ctx.createBuffer(1,Math.ceil(len*sr),sr);if(buf.getChannelData){const d=buf.getChannelData(0),put=(t,f,g,dec)=>{const a=Math.floor(t*sr);for(let i=0;i<sr*dec*5&&a+i<d.length;i++)d[a+i]+=Math.sin(2*Math.PI*f*i/sr)*g*Math.exp(-i/sr/dec);};const chord=[[220,277,330],[196,247,294],[175,220,262],[196,247,294]];for(let b=0;b<total;b++){put(tm(b),b%4?1050:1500,.16,.02);put(tm(b),b%2?70:58,.32,.09);if(b%4===0)for(const f of chord[(b/4)%4])put(tm(b),f,.07,.7);}}return buf;};
 lesson=L;mode=L.mode;const ch=L.notes.map(n=>[n[1],n[2],tm(n[0]),tm(n[0]+n[3]),...(n[4]?[n[4]]:[])]);
 chosen={id:'lesson-'+L.id,no:keep.track.no,title:L.name,genre:'稽古',mood:'',color:'',art:keep.track.art,hue:keep.track.hue,duration:tm(total),bpm:100,keyRoot:9,minor:false,beats,phase:0,energy:[],rev:{easy:L.rev,normal:L.rev,hard:L.rev},charts:{easy:ch,normal:ch,hard:ch},lyrics:'',lyricTiming:[],make};start();}
const saveSong=()=>write('vitrail-song-v1',songCfg);
globalThis.VITRAIL_API={$,C,G,Y,P,DEF,SCHEMA,ui,favs,tracks,MODES,hooks,h,fmt,norm,clamp,read,write,saveP,toast,copy,save,apply,image,shards,rec,bestRec,drawWindow,select,step,setMode,start,startLesson,goHome,restart,pause,resume,refreshGrid,refreshPick,shown,stopPreview,openCalib,openSettings,openStats,openDialog,bell,audio,volumes,levelOf,songCfg,saveSong,resize,redrawGlass,
 get state(){return state;},get chosen(){return chosen;},get mode(){return mode;},get S(){return S;},get dial(){return dial;},get levels(){return levels;},get last(){return last;},get records(){return records;},get history(){return history;},set history(v){history=v;write('vitrail-history-v1',v);},get geom(){return{cx,cy,R,Ri,Rw,nr,W,H};},get auto(){return auto;},get practice(){return practice;},get mods(){return mods;},get lesson(){return lesson;},get time(){return ac&&S?timeAt(performance.now()):0;},get muted(){return muted;},set muted(v){muted=v;volumes();},get lastHitAt(){return lastHitAt;},get night(){return night;},get COL(){return COL;},ang,at,saveRecords:()=>write('vitrail-records-v1',records),saveUi:()=>write('vitrail-ui-v1',ui)};
apply();refreshPick();refreshGrid();
/* 検査用の読み取り口(自動入力は含まない) */
Object.defineProperty(globalThis,'VITRAIL_DEBUG',{get:()=>({state,S,track:chosen,mode,dial,levels,time:ac&&S?timeAt(performance.now()):0,judge:ac&&S?judgeTime(timeAt(performance.now())):0,geom:{cx,cy,R,Ri,Rw,nr,W,H},settings:P,records,history,ctx:ac,ang,at,finish,start})});
})();
