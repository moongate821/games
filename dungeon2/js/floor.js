// 迷宮の決まり（絵なし）：毎回ちがう階を作る・歩く・灯と耳・敵の動き。1歩＝1巡
import {rng,has} from './rules.js'
import {LAYER,FOE,FOOD} from './data.js'
export const DX=[0,1,0,-1],DY=[-1,0,1,0]
// マス： # 壁  . 床  + 戸  / 開いた戸  L 錠前の戸  S 封印の戸  % 音で分かる隠し戸
//  ~ 水路（高いと通れない） r いかだ（低いと通れない） b 鐘の戸  M かげろうの壁  o にせの床  j 蒸気  w 風の道  D 歌う戸  G こだまの門
const idx=(F,x,y)=>y*F.w+x
export const at=(F,x,y)=>x<0||y<0||x>=F.w||y>=F.h?'#':F.c[idx(F,x,y)]
export const put=(F,x,y,v)=>{F.c[idx(F,x,y)]=v}
export const objAt=(F,x,y)=>F.obj.find(o=>o.x===x&&o.y===y&&!o.gone)
export const foeAt=(F,x,y)=>F.foes.find(f=>f.x===x&&f.y===y)
// 風の道の、いまの向き
export const windDir=(F,x,y)=>{const d=F.wd[idx(F,x,y)];return d===undefined?-1:F.flip?(d+2)%4:d}
export const bellOpen=(F,x,y)=>{const g=F.gate[idx(F,x,y)];return !!g&&(g.open||g.until>F.turn)}
export const plateOn=(F,g)=>F.plates.some(p=>p.g===g&&(F.p.x===p.x&&F.p.y===p.y||F.echo?.x===p.x&&F.echo?.y===p.y))
// 通れるか。who：'p' 自分 'f' 敵 's' 音
export function pass(F,x,y,who='p',from){const c=at(F,x,y);if(c==='#'||c==='%')return false;if(c==='.'||c==='/'||c==='o'||c==='j')return who!=='f'||c!=='o';if(c==='M')return who!=='f';if(c==='+')return true;if(c==='L'||c==='S'||c==='D')return false;if(c==='~')return who==='s'||!F.hi;if(c==='r')return who==='s'||F.hi;if(c==='b')return bellOpen(F,x,y);if(c==='G')return !!F.gate[idx(F,x,y)]?.open||plateOn(F,F.gate[idx(F,x,y)]);
 if(c==='w'){if(who==='s'||from===undefined)return true;return windDir(F,x,y)!==(from+2)%4}return true}
// 幅優先。全部のマスへの遠さ
export function dist(F,x,y,who='p',max=999,ok){const d=new Int16Array(F.w*F.h).fill(-1),q=[[x,y]];d[idx(F,x,y)]=0;for(let i=0;i<q.length;i++){const[a,b]=q[i],n=d[idx(F,a,b)];if(n>=max)continue;for(let k=0;k<4;k++){const X=a+DX[k],Y=b+DY[k];if(X<0||Y<0||X>=F.w||Y>=F.h||d[idx(F,X,Y)]>=0)continue;if(ok?!ok(X,Y,k,a,b):!pass(F,X,Y,who,k))continue;d[idx(F,X,Y)]=n+1;q.push([X,Y])}}return d}
export function path(F,x,y,tx,ty,who='f',ok){const d=dist(F,tx,ty,who,999,ok);if(d[idx(F,x,y)]<0)return null;const o=[];while(x!==tx||y!==ty){let b=null;for(let k=0;k<4;k++){const X=x+DX[k],Y=y+DY[k];if(X<0||Y<0||X>=F.w||Y>=F.h)continue;const v=d[idx(F,X,Y)];if(v>=0&&v<d[idx(F,x,y)]){b=[X,Y];break}}if(!b)return null;[x,y]=b;o.push(b)}return o}
// 見通し
export function los(F,x,y,X,Y){const n=Math.max(Math.abs(X-x),Math.abs(Y-y));for(let i=1;i<n;i++){const a=Math.round(x+(X-x)*i/n),b=Math.round(y+(Y-y)*i/n),c=at(F,a,b);if('#%+LSDM'.includes(c)||c==='b'&&!bellOpen(F,a,b)||c==='G'&&!pass(F,a,b))return false}return true}

// ---- 階を作る。o={layer 1〜6, deep 'A'|'B'（B＝仕掛け3つと主）, seed, lv, menu（献立の効き目）, story}
export function make(o){for(let k=0;k<60;k++){const F=tryMake({...o,seed:(o.seed|0)+k*7919});if(F)return F}throw Error('階が作れない '+JSON.stringify(o))}
function tryMake(o){const r=rng(o.seed),Ly=LAYER[o.layer],B=o.deep==='B',mu=o.menu||{},W=Ly.cell[0]+(B?6:4),H=Ly.cell[1]+(B?4:4),c=Array(W*H).fill('#');
 const F={w:W,h:H,c,layer:o.layer,deep:o.deep,seed:o.seed,obj:[],foes:[],rooms:[],gate:{},wd:{},plates:[],masks:[],p:{x:0,y:0,d:0},lit:true,hi:true,flip:false,turn:0,seen:new Uint8Array(W*H),echo:null,rec:null,lv:o.lv??Ly.lv,nid:1,spawn:0};
 // 部屋
 const R=F.rooms,want=B?9:8+r.int(2);for(let t=0;t<400&&R.length<want;t++){const w=[3,3,5,5,3][r.int(5)],h=[3,3,5,3,5][r.int(5)],x=1+2*r.int((W-w-1)/2|0),y=1+2*r.int((H-h-1)/2|0);if(R.some(q=>x<q.x+q.w+(t<200?3:1)&&q.x<x+w+(t<200?3:1)&&y<q.y+q.h+(t<200?3:1)&&q.y<y+h+(t<200?3:1)))continue;R.push({x,y,w,h,cx:x+(w>>1)-((w>>1)&1),cy:y+(h>>1)-((h>>1)&1)})}if(R.length<5)return null;
 R.forEach((q,i)=>{q.i=i;for(let y=q.y;y<q.y+q.h;y++)for(let x=q.x;x<q.x+q.w;x++)c[y*W+x]='.'});const roomAt=(x,y)=>R.find(q=>x>=q.x&&y>=q.y&&x<q.x+q.w&&y<q.y+q.h);F.roomAt=roomAt;
 // 廊下：近い部屋から順につなぐ
 const dig=(a,b)=>{const D={},K=(x,y)=>y*W+x,q=[[0,a.cx,a.cy]],pr={};D[K(a.cx,a.cy)]=0;while(q.length){q.sort((m,n)=>m[0]-n[0]);const[dd,x,y]=q.shift();if(x===b.cx&&y===b.cy)break;if(dd>D[K(x,y)])continue;for(let k=0;k<4;k++){const X=x+DX[k]*2,Y=y+DY[k]*2;if(X<1||Y<1||X>W-2||Y>H-2)continue;const m=roomAt(X,Y),in2=m&&m!==a&&m!==b,z=dd+(in2?9:c[K(X,Y)]==='.'?.7:1)+(pr[K(x,y)]&&pr[K(x,y)][2]!==k?.35:0)+r()*.3;if(D[K(X,Y)]===undefined||z<D[K(X,Y)]){D[K(X,Y)]=z;pr[K(X,Y)]=[x,y,k];q.push([z,X,Y])}}}
  let x=b.cx,y=b.cy;for(let g=0;g<400&&(x!==a.cx||y!==a.cy);g++){const p=pr[K(x,y)];if(!p)return;c[K(x,y)]='.';c[K((x+p[0])/2,(y+p[1])/2)]='.';[x,y]=p}};
 const inn=[R[0]],out=R.slice(1);while(out.length){let b=null;for(const a of inn)for(const z of out){const d=Math.abs(a.cx-z.cx)+Math.abs(a.cy-z.cy)+r()*3;if(!b||d<b[0])b=[d,a,z]}dig(b[1],b[2]);inn.push(b[2]);out.splice(out.indexOf(b[2]),1)}
 if(!B)for(let i=0;i<2;i++){const a=r.pick(R),z=r.pick(R);if(a!==z)dig(a,z)}
 // はじまりと おわり：いちばん遠い2部屋
 let best=null;for(const a of R){const d=dist(F,a.cx,a.cy);for(const z of R)if(z!==a){const v=d[z.cy*W+z.cx];if(v>0&&(!best||v>best[0]))best=[v,a,z]}}if(!best||best[0]<(B?26:18))return null;const[,S,E]=best;F.start=S;F.end=E;F.p={x:S.cx,y:S.cy,d:0};for(let k=0;k<4;k++)if(at(F,S.cx+DX[k],S.cy+DY[k])!=='#'){F.p.d=k;break}
 const main=path(F,S.cx,S.cy,E.cx,E.cy,'p');if(!main)return null;const corr=(x,y)=>at(F,x,y)==='.'&&!roomAt(x,y),onMain=new Set(main.map(([x,y])=>y*W+x)),straight=(x,y)=>{const h=at(F,x-1,y)!=='#'&&at(F,x+1,y)!=='#'&&at(F,x,y-1)==='#'&&at(F,x,y+1)==='#',v=at(F,x,y-1)!=='#'&&at(F,x,y+1)!=='#'&&at(F,x-1,y)==='#'&&at(F,x+1,y)==='#';return h||v};
 // そこをふさぐと行けなくなる所だけを、門の候補にする
 const cuts=main.map(([x,y],i)=>({x,y,i})).filter(({x,y})=>{if(!corr(x,y)||!straight(x,y))return false;const k=y*W+x,s=c[k];c[k]='#';const d=dist(F,S.cx,S.cy);c[k]=s;return d[E.cy*W+E.cx]<0});
 const free=(lim,far=0,ok=()=>true)=>{const d=dist(F,S.cx,S.cy,'p',999,(X,Y)=>at(F,X,Y)!=='#'&&!lim(X,Y)),L=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(d[y*W+x]>far&&at(F,x,y)==='.'&&!objAt(F,x,y)&&!(x===F.p.x&&y===F.p.y)&&ok(x,y,d[y*W+x]))L.push([x,y]);return L};
 const wallSide=(x,y)=>[0,1,2,3].some(k=>at(F,x+DX[k],y+DY[k])==='#'),nook=(x,y)=>!!roomAt(x,y)&&wallSide(x,y)&&![0,1,2,3].some(k=>{const q=at(F,x+DX[k],y+DY[k]);return q!=='#'&&!roomAt(x+DX[k],y+DY[k])});
 const add=(k,L,x={})=>{const G=L.filter(([a,b])=>nook(a,b)),q=(G.length?G:L);if(!q.length)return null;const[a,b]=q[r.int(q.length)],ob={k,x:a,y:b,...x};F.obj.push(ob);return ob};
 // 門を置く
 const need=B?3:1;if(cuts.length<need*2)return B?null:tryMakeSoft();function tryMakeSoft(){return null}
 const gates=[];{const seg=cuts.length/need;for(let g=0;g<need;g++){const a=cuts.slice(Math.floor(seg*g+(g?1:0)),Math.floor(seg*(g+1)));if(!a.length)return null;const q=a[Math.min(a.length-1,(a.length*.35+r()*a.length*.5)|0)];if(gates.length&&q.i-gates[gates.length-1].i<4)return null;gates.push(q)}}
 const dirAt=i=>{const[a,b]=main[i],[x,y]=i?main[i-1]:[S.cx,S.cy];return[0,1,2,3].find(k=>x+DX[k]===a&&y+DY[k]===b)};
 // ひとつながりの廊下を n マスまで
 const run=(g,n)=>{const L=[g];for(let k=1;k<n;k++){const q=main[g.i+k];if(q&&corr(...q)&&straight(...q)&&dirAt(g.i+k)===dirAt(g.i))L.push({x:q[0],y:q[1],i:g.i+k});else break}return L};
 const before=g=>(x,y)=>x===g.x&&y===g.y;let prev=()=>false;
 for(let gi=0;gi<gates.length;gi++){const g=gates[gi],after=gi?gates[gi-1]:null,k0=g.y*W+g.x,zone=(far=0,ok)=>{const L=free(before(g),far);if(!after)return ok?L.filter(q=>ok(...q)):L;const d=dist(F,S.cx,S.cy,'p',999,(X,Y)=>at(F,X,Y)!=='#'&&!before(after)(X,Y));const M=L.filter(([x,y])=>d[y*W+x]<0);return ok?M.filter(q=>ok(...q)):M};
  if(o.layer===1){const t=gi%2?'r':'~';for(const q of run(g,3))put(F,q.x,q.y,t);if(!add('valve',zone(1),{g:gi}))return null}
  else if(o.layer===2){const d=dist(F,g.x,g.y,'p',999,(X,Y)=>at(F,X,Y)!=='#'),L=zone(1).filter(([x,y])=>d[y*W+x]>=4&&d[y*W+x]<=17);const b=add('bell',L.length?L:zone(1),{g:gi});if(!b)return null;put(F,g.x,g.y,'b');F.gate[k0]={open:0,until:-1,n:d[b.y*W+b.x]+7,g:gi}}
  else if(o.layer===3){put(F,g.x,g.y,'M')}
  else if(o.layer===4){const d=dirAt(g.i);for(const q of run(g,3)){put(F,q.x,q.y,'w');F.wd[q.y*W+q.x]=gi%2?d:(d+2)%4}if(!add('vane',zone(1),{g:gi}))return null}
  else if(o.layer===5){put(F,g.x,g.y,'D');F.gate[k0]={g:gi,n:4+Math.min(3,gi+(B?1:0))}}
  else if(o.layer===6){const d=dist(F,g.x,g.y,'p',999,(X,Y)=>at(F,X,Y)!=='#'),L=zone(1).filter(([x,y])=>d[y*W+x]>=6&&d[y*W+x]<=14);if(!L.length)return null;const G=L.filter(([x,y])=>roomAt(x,y)),[x,y]=r.pick(G.length?G:L);put(F,g.x,g.y,'G');F.gate[k0]={g:gi,open:0};F.plates.push({x,y,g:F.gate[k0],d:d[y*W+x]});F.obj.push({k:'plate',x,y,g:gi})}}
 // 3層：にせの床と蒸気
 const allok=()=>{const d=dist(F,S.cx,S.cy,'p',999,(X,Y)=>!'#%o'.includes(at(F,X,Y)));return R.every(q=>d[q.cy*W+q.cx]>=0)};
 if(o.layer===3){for(let t=0,n=0;t<90&&n<(B?9:5);t++){const q=r.pick(R);if(q===S||q===E)continue;const x=q.x+r.int(q.w),y=q.y+r.int(q.h);if(at(F,x,y)!=='.'||objAt(F,x,y)||x===q.cx&&y===q.cy)continue;put(F,x,y,'o');if(allok())n++;else put(F,x,y,'.')}
  for(let t=0,n=0;t<60&&n<(B?5:3);t++){const[x,y]=r.pick(main);if(corr(x,y)&&straight(x,y)&&at(F,x,y)==='.'){put(F,x,y,'j');n++}}}
 // 部屋の入口に戸。行き止まりの部屋は、宝の部屋にする
 const leaf=R.filter(q=>q!==S&&q!==E&&![...onMain].some(k=>roomAt(k%W,k/W|0)===q)),doors=q=>{const L=[];for(let x=q.x;x<q.x+q.w;x++)for(const y of[q.y-1,q.y+q.h])if(corr(x,y))L.push([x,y]);for(let y=q.y;y<q.y+q.h;y++)for(const x of[q.x-1,q.x+q.w])if(corr(x,y))L.push([x,y]);return L};
 let lk=0;const kinds=r()<.5?['L','%','S']:['%','L','S'];for(const q of leaf){const L=doors(q);if(L.length===1&&at(F,...L[0])==='.'&&!objAt(F,...L[0])&&!F.obj.some(b=>['valve','vane','bell','plate'].includes(b.k)&&roomAt(b.x,b.y)===q)){const z=kinds[lk%3];lk++;put(F,...L[0],z);q.tre=z}}
 for(const q of R)if(!q.tre)for(const[x,y]of doors(q))if(at(F,x,y)==='.'&&straight(x,y)&&r()<.42)put(F,x,y,'+');
 // おわり
 F.obj.push({k:B?'boss':'stairs',x:E.cx,y:E.cy});const none=()=>false,any=(far=3,ok)=>free(none,far,ok).filter(([x,y])=>!(roomAt(x,y)===E)&&!(roomAt(x,y)===S&&far>2)&&![0,1,2,3].some(k=>'+LS%bDG'.includes(at(F,x+DX[k],y+DY[k]))));
 for(const q of leaf)if(q.tre){const L=[];for(let y=q.y;y<q.y+q.h;y++)for(let x=q.x;x<q.x+q.w;x++)if(at(F,x,y)==='.'&&!objAt(F,x,y)&&!doors(q).some(([a,b])=>Math.abs(a-x)+Math.abs(b-y)<=1))L.push([x,y]);add('chest',L,{rich:1,lock:0});if(r()<.5)add('chest',L.filter(([x,y])=>!objAt(F,x,y)),{lock:0})}
 const nc=2+r.int(2)+(mu.chest||0);for(let i=0;i<nc;i++)add('chest',any(4),{lock:r()<.55?1:0,trap:r()<.4?1:0});
 if(B)add('camp',any(6,(x,y)=>dist(F,E.cx,E.cy,'p',999,(X,Y)=>at(F,X,Y)!=='#')[y*W+x]<16)||any(6));else if(r()<.7)add('fount',any(5));
 for(let i=0;i<2+r.int(2);i++)add('food',any(3),{f:r.pick(Object.keys(FOOD))});add('oil',any(4));add('stone',any(2),{n:3+r.int(3)});if(r()<.6)add('coin',any(4),{n:Math.round((12+F.lv*4)*(.7+r()*.6))});
 add('ev',any(5),{e:r.int(12)});if(o.story){add('omoi',any(6),{l:o.layer});add('kakera',any(7),{n:(o.layer-1)*2+(B?1:0)})}add('oto',any(5),{s:o.layer});
 // 敵
 const nf=Math.round((B?5:5+r.int(2))+(o.layer>3?1:0)+(mu.foe||0)),FL=free(none,7).filter(([x,y])=>roomAt(x,y)!==E&&at(F,x,y)==='.');for(let i=0;i<nf&&FL.length;i++){const[x,y]=FL.splice(r.int(FL.length),1)[0];if(F.foes.some(f=>Math.abs(f.x-x)+Math.abs(f.y-y)<3))continue;addFoe(F,x,y,r,mu)}
 if(o.layer===5)for(let i=0;i<(B?3:2);i++){const L=any(8);if(L.length){const[x,y]=r.pick(L);F.masks.push({x,y,id:i})}}
 F.main=main;F.gates=gates.length;F.r=r;return F}
export function addFoe(F,x,y,r=F.r,mu={}){const Ly=LAYER[mu.mix&&r()<.45?mu.mix:F.layer],n=Ly.foes.length,g=Ly.foes[Math.min(n-1,Math.floor(r()*(F.deep==='B'?n:n-1.2)))].slice();const f={id:F.nid++,x,y,d:r.int(4),g,s:'idle',t:0,hx:x,hy:y,wait:r.int(3),stun:0};F.foes.push(f);return f}
const slow=f=>['bone','eater','beetle'].includes(f.g[0]);export const lead=f=>FOE[f.g[0]]
export const senses=f=>({eye:Math.max(...f.g.map(k=>FOE[k].eye)),ear:Math.max(...f.g.map(k=>FOE[k].ear))})

// ---- 歩く。返すのは出来事の列
const FRONT=(d,dx,dy)=>d===0?dy<0:d===1?dx>0:d===2?dy>0:dx<0
// 音を立てる。l＝大きさ（とどくマス）。耳のある敵が来る
export function noise(F,x,y,l,ev,kind='step',run){if(F.layer===4)l+=0;ev.push({t:'noise',x,y,l,kind});if(l<=0)return;const d=dist(F,x,y,'s',l+8),h=!F.lit&&has(run,'y1')?.5:1;for(const f of F.foes){const e=senses(f).ear;if(!e&&l<20||f.stun>0)continue;const v=d[f.y*F.w+f.x];if(v>=0&&v<=l+(e-1+(F.ear||0))*h){if(f.s!=='hunt')ev.push({t:'heard',f});f.s=kind==='step'||kind==='fight'?'hunt':'look';f.tx=x;f.ty=y;f.t=8}}}
export function reveal(F,run){const{x,y,d}=F.p,W=F.w;const R=F.lit?(has(run,'h1')?4:6):2;for(let Y=y-R;Y<=y+R;Y++)for(let X=x-R;X<=x+R;X++){if(X<0||Y<0||X>=W||Y>=F.h)continue;const dx=X-x,dy=Y-y;if(dx*dx+dy*dy>R*R+1)continue;if(los(F,x,y,X,Y)&&(F.lit?FRONT(d,dx,dy)||Math.abs(dx)+Math.abs(dy)<=1:Math.abs(dx)+Math.abs(dy)<=2))F.seen[Y*W+X]=1}}
// 音で分かった所を地図に足す
export function hearMap(F,x,y,l){const d=dist(F,x,y,'s',l);for(let i=0;i<d.length;i++)if(d[i]>=0){F.seen[i]=Math.max(F.seen[i],1);const X=i%F.w,Y=i/F.w|0;for(let k=0;k<4;k++){const a=X+DX[k],b=Y+DY[k];if(a>=0&&b>=0&&a<F.w&&b<F.h)F.seen[b*F.w+a]=Math.max(F.seen[b*F.w+a],1)}}}
export const STEP=2
// a={k:'move',d}|{k:'wait'}|{k:'toss'}|{k:'use'}|{k:'solo',s}　S＝{oil,stones,run}
export function step(F,a,S){const ev=[],p=F.p,run=S.run||{},W=F.w;let used=true;
 if(a.k==='move'){const x=p.x+DX[a.d],y=p.y+DY[a.d],c=at(F,x,y),f=foeAt(F,x,y);
  if(f){ev.push({t:'battle',f,adv:f.s==='hunt'||f.stun<=0&&f.s==='look'&&F.lit?null:'me'});return ev}
  if('LSD'.includes(c)&&c!=='#'){ev.push({t:'hand',c,x,y});return ev}
  if(!pass(F,x,y,'p',a.d)){ev.push({t:'bump',c,x,y,why:c==='~'?'deep':c==='r'?'low':c==='w'?'wind':c==='b'?'bell':c==='G'?'gate':c==='%'?'hollow':'wall'});if(c==='%'||c==='#'){noise(F,p.x,p.y,2,ev,'knock',run);tick(F,S,ev)}return ev}
  if(c==='+'){put(F,x,y,'/');ev.push({t:'door',x,y});noise(F,x,y,3,ev,'door',run)}
  p.x=x;p.y=y;p.moved=1;ev.push({t:'move',x,y});if(c==='b'){F.gate[idx(F,x,y)].open=1}if(c==='G')F.gate[idx(F,x,y)].open=1;
  if(F.rec)F.rec.push([x,y]);
  const quiet=F.layer===6||a.quiet||!F.lit&&has(run,'m2');noise(F,x,y,quiet?0:a.soft?0:at(F,x,y)==='~'?4:STEP,ev,'step',run);
  if(c==='o'){ev.push({t:'fall'});p.x=x-DX[a.d];p.y=y-DY[a.d]}
  if(c==='w'&&F.lit&&!has(run,'h1')){F.lit=false;ev.push({t:'blown'})}
  if(a.soft)tick(F,S,ev)}
 else if(a.k==='wait'){ev.push({t:'wait'})}
 else if(a.k==='toss'){let x=p.x,y=p.y;for(let i=0;i<5;i++){const X=x+DX[p.d],Y=y+DY[p.d];if(!pass(F,X,Y,'s'))break;x=X;y=Y;if(foeAt(F,X,Y))break}S.stones--;ev.push({t:'toss',x,y});noise(F,x,y,7,ev,'stone',run)}
 else if(a.k==='tap'){noise(F,p.x,p.y,8,ev,'tap',run)}
 else if(a.k==='solo'){noise(F,p.x,p.y,a.s==='yoru'?0:10,ev,'shell_'+a.s,run);if(a.s==='yoru')for(const f of F.foes){const q=Math.abs(f.x-p.x)+Math.abs(f.y-p.y);if(q<=6){f.stun=Math.max(f.stun,8);f.s='idle';ev.push({t:'sleep',f})}}if(a.s==='mizu'&&F.lit===false){}}
 else used=false;
 if(!used||ev.some(e=>e.t==='battle'))return ev;tick(F,S,ev);reveal(F,run);return ev}
// 時が1つ進む
function tick(F,S,ev){const p=F.p,run=S.run||{},W=F.w;F.turn++;
 if(F.lit&&!has(run,'h1')){S.oil=Math.max(0,S.oil-(S.oilK||1));if(S.oil<=0){F.lit=false;ev.push({t:'oilout'})}else if(S.oil<=25&&S.oil>25-(S.oilK||1))ev.push({t:'oillow'})}
 if(at(F,p.x,p.y)==='j'&&steam(F))ev.push({t:'steam'});
 if(F.echo){const e=F.echo;if(e.i<e.path.length){[e.x,e.y]=e.path[e.i++];ev.push({t:'echo',x:e.x,y:e.y})}else if(--e.hold<=0){F.echo=null;ev.push({t:'echoEnd'})}}
 for(const f of F.foes.slice()){if(ev.some(e=>e.t==='battle'))break;if(f.stun>0){f.stun--;continue}const s=senses(f),dx=p.x-f.x,dy=p.y-f.y,D=Math.abs(dx)+Math.abs(dy),h=!F.lit&&has(run,'y1')?.5:1,e=s.eye?(F.lit?s.eye:1.5)*h:0;
  const see=D<=e&&(D<=1||FRONT(f.d,dx,dy)||f.s==='hunt')&&los(F,f.x,f.y,p.x,p.y);if(see){if(f.s!=='hunt')ev.push({t:'spot',f});f.s='hunt';f.tx=p.x;f.ty=p.y;f.t=7}
  if(slow(f)&&F.turn%2)continue;let to=null;
  if(f.s==='hunt'||f.s==='look'){if(f.x===f.tx&&f.y===f.ty){f.s='look';if(--f.t<=0){f.s='idle'}}const q=path(F,f.x,f.y,f.tx,f.ty,'f');if(q&&q.length)to=q[0];else if(--f.t<=0)f.s='idle';if(f.s==='hunt'&&!see&&--f.t<=0)f.s='look'}
  else if(--f.wait<=0){f.wait=2+F.r.int(4);const k=F.r.int(4),X=f.x+DX[k],Y=f.y+DY[k];if(at(F,X,Y)==='.'&&Math.abs(X-f.hx)+Math.abs(Y-f.hy)<=3)to=[X,Y];else f.d=k}
  if(to){const[X,Y]=to;if(X===p.x&&Y===p.y){const k=[0,1,2,3].find(i=>f.x+DX[i]===X&&f.y+DY[i]===Y);f.d=k;const back=!FRONT(p.d,f.x-p.x,f.y-p.y);ev.push({t:'battle',f,adv:back?'foe':null});break}
   if(!foeAt(F,X,Y)&&pass(F,X,Y,'f')&&!(objAt(F,X,Y)&&['stairs','boss','camp'].includes(objAt(F,X,Y).k))){const k=[0,1,2,3].find(i=>f.x+DX[i]===X&&f.y+DY[i]===Y);if(at(F,X,Y)==='+'){put(F,X,Y,'/');ev.push({t:'door',x:X,y:Y,foe:1})}f.d=k;const a=f.x,b=f.y;f.x=X;f.y=Y;ev.push({t:'foe',f,x:a,y:b})}}}
 // 仮面の客：灯で照らして見ている間だけ、動かない
 for(const m of F.masks){const dx=m.x-p.x,dy=m.y-p.y,D=Math.abs(dx)+Math.abs(dy);if(F.lit&&D<=6&&FRONT(p.d,dx,dy)&&los(F,p.x,p.y,m.x,m.y)||D>11)continue;const q=path(F,m.x,m.y,p.x,p.y,'f');if(q&&q.length){const[X,Y]=q[0];if(X===p.x&&Y===p.y){ev.push({t:'mask',m});const L=F.rooms.filter(q=>q!==F.end&&Math.abs(q.cx-p.x)+Math.abs(q.cy-p.y)>8);if(L.length){const z=F.r.pick(L);m.x=z.cx;m.y=z.cy}}else if(!F.masks.some(z=>z!==m&&z.x===X&&z.y===Y)&&!foeAt(F,X,Y)){m.px=m.x;m.py=m.y;m.x=X;m.y=Y;ev.push({t:'maskMove',m})}}}
 // 長居をすると、敵が増える
 if(F.turn-F.spawn>130&&F.foes.length<5){F.spawn=F.turn;const d=dist(F,p.x,p.y,'s'),L=[];for(let i=0;i<d.length;i++)if(d[i]>9&&F.c[i]==='.'&&!foeAt(F,i%W,i/W|0))L.push([i%W,i/W|0]);if(L.length)addFoe(F,...F.r.pick(L))}}
export const steam=F=>F.turn%5>=3
// 仕掛けを使う
export function use(F,o,S){const ev=[],run=S.run||{};if(o.k==='valve'){F.hi=!F.hi;ev.push({t:'water',hi:F.hi});noise(F,o.x,o.y,4,ev,'valve',run)}else if(o.k==='vane'){F.flip=!F.flip;ev.push({t:'windflip'});noise(F,o.x,o.y,3,ev,'vane',run)}else if(o.k==='bell'){for(const k in F.gate)if(F.gate[k].g===o.g)F.gate[k].until=F.turn+F.gate[k].n;ev.push({t:'bell',o});noise(F,o.x,o.y,99,ev,'bell',run);hearMap(F,o.x,o.y,60)}tick(F,S,ev);return ev}
// こだま：録りはじめ → 歩く → 止める。止めると、もう一人の自分が同じ道を歩いて、そこに立つ
export const REC=12,HOLD=7
export function record(F){if(F.rec){const q=F.rec;F.rec=null;if(q.length>1){F.echo={path:q.slice(1),i:0,x:q[0][0],y:q[0][1],hold:HOLD};return'play'}F.echo={path:[],i:0,x:q[0][0],y:q[0][1],hold:HOLD};return'play'}F.echo=null;F.rec=[[F.p.x,F.p.y]];return'rec'}
export const front=F=>({x:F.p.x+DX[F.p.d],y:F.p.y+DY[F.p.d]})
export function stunAll(F,n=10){for(const f of F.foes){f.stun=Math.max(f.stun,n);f.s='idle'}}
// 階を文字にする（試験・見る用）
export const text=F=>{const L=[];for(let y=0;y<F.h;y++){let s='';for(let x=0;x<F.w;x++){const o=objAt(F,x,y);s+=F.p.x===x&&F.p.y===y?'@':foeAt(F,x,y)?'e':o?({chest:'C',stairs:'>',boss:'X',camp:'K',valve:'V',vane:'A',bell:'B',plate:'P',fount:'f',ev:'?',omoi:'!',kakera:'*',oto:'&'}[o.k]||','):at(F,x,y)==='#'?'█':at(F,x,y)}L.push(s)}return L.join('\n')}
