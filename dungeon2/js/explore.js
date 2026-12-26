// 迷宮を歩く画面：灯と耳・動き・調べる・仕掛け。決まりは floor.js
import {G,wait,until,tween,ease,onTick,cl} from './core.js'
import * as I from './input.js'
import * as A from './sound.js'
import * as g from './gfx.js'
import * as w from './world.js'
import * as fx from './fx.js'
import * as fo from './foe.js'
import * as F_ from './floor.js'
import * as T from './state.js'
import * as D from './data.js'
import * as ST from './story.js'
import * as H from './hand.js'
import {stats,has,full} from './rules.js'
import {war} from './battle.js'
import {el,$,choose,talk,tale,say,hush,ok,ptBar,drawMap,pickCards,cardHTML,icon,num,proj,nameOf,fade,fmt} from './ui.js'
import {fieldMenu,mapView,eatMenu} from './menu.js'
const C=w.C,{DX,DY,at,put,objAt,foeAt}=F_,rr=(a,b)=>a+(b-a)*Math.random()
export let X=null
const snd=(k,x,y,o={})=>{const dx=x*C-X.x,dz=y*C-X.z,d=Math.hypot(dx,dz),r=dx*Math.cos(X.yaw)-dz*Math.sin(X.yaw);A.play(k,{pan:cl(r/(d+.6)*.95,-1,1),d,...o})}
const wave=(x,y,l,c,o={})=>g.sound(x*C,o.y??.15,y*C,l*C*(G.S.run?.food==='ear'?1.4:1),c,o)
const COL={step:0x9fd8ff,door:0xffc890,knock:0xe0e0ff,stone:0xd0f0ff,tap:0xffe08a,valve:0x70c0ff,vane:0xa8f0c0,bell:0xffd060,fight:0xff8070}
// ---- 部屋の外枠：カメラ・灯・敵・水音
const near=e=>cl((1.55-Math.hypot(e.x-X.x,e.z-X.z))/.6,0,1)*.98   // 近すぎる人影は、とけて見えなくなる（顔が画面いっぱいにならない）
function frame(dt){g.U.uNear.value=G.scene==='floor'&&X?1:0;if(G.scene!=='floor'||!X)return;const F=X.F,t=G.t,b=Math.sin(X.ph*Math.PI)*.045,s=X.shake*X.shake*.08;X.shake=Math.max(0,X.shake-dt*2.6);const c=g.cam,sy=Math.sin(X.yaw),cy=Math.cos(X.yaw);X.vx=X.x+Math.sin(t*43)*s;c.position.set(X.x+sy*X.back+Math.sin(t*43)*s,X.h+b+Math.sin(t*1.1)*.008+Math.sin(t*51)*s,X.z+cy*X.back);c.rotation.set(X.pitch-.035,X.yaw,Math.sin(X.ph*Math.PI*.5)*.004,'YXZ');const fv=g.fov(70);if(Math.abs(c.fov-fv)>.05){c.fov=fv;c.updateProjectionMatrix()}
 const f=[-sy,-cy],r=[cy,-sy];g.lamp.position.set(X.x+r[0]*.42+f[0]*.1,X.h-.1+b*.6,X.z+r[1]*.42+f[1]*.1);g.lamp.target.position.set(X.x+f[0]*6,1,X.z+f[1]*6);g.near.position.set(X.x+f[0]*.5,1.5,X.z+f[1]*.5);
 const ear=X.ear;{const q=F_.front(F),b=c=>'#%+LSDM'.includes(c)||c==='G'&&!F_.pass(F,q.x,q.y),n=b(at(F,q.x,q.y))?17:b(at(F,q.x+DX[F.p.d],q.y+DY[F.p.d]))?26:34;X.lampI+=(n-X.lampI)*Math.min(1,dt*5)}g.lamp.intensity=X.lampI*(has(G.S.run,'h1')?.72:1)*(1-ear*.5);g.U.uHeat.value=F.layer===3?.5:0;
 for(const e of X.foes.values()){const k=Math.min(1,dt*9);e.x+=(e.f.x*C-e.x)*k;e.z+=(e.f.y*C-e.z)*k;e.sp.forEach((q,i)=>{const o=i?[(i%2?1:-1)*.62,-.45]:[0,0];q.at(e.x+o[0]*cy+o[1]*-sy,0,e.z+o[0]*-sy+o[1]*-cy);q.sleep=e.f.stun>0?1:0});e.vo-=dt;if(e.vo<=0){e.vo=rr(2.2,4.2)*(e.f.s==='hunt'?.55:1);const d=Math.abs(e.f.x-F.p.x)+Math.abs(e.f.y-F.p.y);if(d<10&&e.f.stun<=0){const L=F_.lead(e.f);snd(L.voi,e.f.x,e.f.y,{v:.42});if(ear>.3){wave(e.f.x,e.f.y,2.1,0xff6050,{y:.8,p:1.2});if(d<9)e.f.vis=G.t+2.4}}}}
 for(const m of X.masks){const k=Math.min(1,dt*14);const p=m.g.position,dx=m.m.x-F.p.x,dy=m.m.y-F.p.y;m.s.at(p.x+(m.m.x*C-p.x)*k,0,p.z+(m.m.y*C-p.z)*k);m.s.still+=((F.lit&&Math.abs(dx)+Math.abs(dy)<=6&&dx*DX[F.p.d]+dy*DY[F.p.d]>0?1:0)-m.s.still)*k}
 if(X.echo){const e=X.echo,k=Math.min(1,dt*9);if(F.echo){const dx=F.echo.x*C-e.x,dz=F.echo.y*C-e.z;if(dx*dx+dz*dz>.04)e.s.face(dx,dz);e.x+=dx*k;e.z+=dz*k;e.s.at(e.x,0,e.z);e.a+=(near(e)-e.a)*Math.min(1,dt*9);e.s.dis.value=e.a}else{e.s.dis.value+=dt*1.6;if(e.s.dis.value>1){e.s.free();X.echo=null}}}
 if(X.gh){const e=X.gh,L=e.p.length,i=Math.min(F.turn,L-1),v=e.p.charCodeAt(i)-40,gx=v%F.w,gy=v/F.w|0,k=Math.min(1,dt*8),off=F.turn>L+2||gx===F.p.x&&gy===F.p.y;const dx=gx*C-e.x,dz=gy*C-e.z;if(dx*dx+dz*dz>.04)e.s.face(dx,dz);e.x+=dx*k;e.z+=dz*k;e.gx=gx;e.gy=gy;e.on=F.turn<=L+2;e.s.at(e.x,0,e.z);e.a=(e.a??1)+((off?1:0)-(e.a??1))*k;e.s.dis.value=Math.max(e.a,near(e));e.s.g.visible=e.s.dis.value<.97}
 if(w.cur?.jets&&F_.steam(F))for(const[jx,jz,ry]of w.cur.jets)if(Math.hypot(jx-X.x,jz-X.z)<14&&Math.random()<dt*22){const s2=Math.random()<.5?-1:1;fx.p({x:jx+Math.cos(ry)*s2*1.1,y:.5,z:jz-Math.sin(ry)*s2*1.1,vx:-Math.cos(ry)*s2*2.6,vz:Math.sin(ry)*s2*2.6,vy:rr(.4,1.1),s:.3,s2:1.3,l:.9,c:0xd8dce0,k:5,a:.5,p:.5})}
 const o=objAt(F,...(X.campAt||[-1,-1]));if(o&&Math.random()<dt*16){fx.p({x:o.x*C+rr(-.15,.15),y:.3,z:o.y*C+rr(-.15,.15),vy:rr(.8,1.8),s:rr(.12,.26),s2:.03,l:rr(.4,.8),c:0xffc060,c2:0xff2a08,k:5,p:2,a:.1})}
 if(X.mapT!==F.turn||X.mapY!==X.yaw){X.mapT=F.turn;X.mapY=X.yaw;drawMap(X.map,F,{yaw:X.yaw,gh:X.gh?.on&&X.gh})}}
// ---- 画面の部品
function hud(){const S=G.S,R=S.run,F=X.F;X.hud?.remove();const h=X.hud=el('div','#hud');X.pl=el('div','#pl','',h);X.map=el('canvas','#map',undefined,h);X.map.classList.add('nt');X.map.onclick=()=>I.fire('map');X.cards=el('div','#cards','',h);X.tip=el('div','#tip','',h);X.hint=el('div','#hint','',h);
 const act=el('div','#act','',h),B=(t,a,s,hold)=>{const b=el('button','nt',`<span>${t}<small>${s||''}</small></span>`,act);I.bind(b,a,hold);return b};X.bt={kai:B('巻貝','kai',I.nm('kai')),toss:B('石','toss'),tap:B('音叉','tap',I.nm('tap')),echo:B('こだま','echo',I.nm('echo')),lamp:B('灯','lamp',I.nm('lamp')),ok:B('調べる','ok','')};X.bt.echo.style.display=F.plates.length?'':'none';X.bt.kai.style.display=T.snds(S).length?'':'none';
 const pad=el('div','#pad','',h);for(const[t,a,ho]of[['↰','left'],['▲','up',1],['↱','right'],['◀','ql',1],['▼','down',1],['▶','qr',1],['足','soft'],['≡','back'],['待','wait']]){const b=el('button','nt',t,pad);if(a==='soft')b.addEventListener('pointerdown',e=>{e.stopPropagation();X.soft=!X.soft;b.classList.toggle('on',X.soft);b.style.color=X.soft?'var(--ac)':''});else I.bind(b,a,ho)}
 X.bar=ptBar(T.party(S));upHud()}
export function upHud(){if(!X?.pl)return;const S=G.S,R=S.run,F=X.F,n=R.mode==='story'?(R.n?'奥':'手前'):R.mode==='daily'?`きょうの井戸 ${R.n+1} / ${T.DAILY}`:`奈落の底　地下 ${R.n+1} 階`;X.pl.innerHTML=`<b class="min">${D.LAYER[F.layer].n}</b><span>${n}　${F.lit?'灯':'耳'}${X.quiet>0?'　足音なし '+X.quiet:''}</span><div id="oil"><i style="width:${cl(R.oil/200,0,1)*100}%"></i></div>${F.rec?`<div style="color:var(--ac);margin-top:4px">● 録っている ${F.rec.length-1} / ${F_.REC}</div>`:F.echo?'<div style="color:var(--ac);margin-top:4px">こだまが 歩いている</div>':''}`;{const u=Math.max(0,...Object.values(F.gate).map(q=>(q.until||0)-F.turn));if(u>0)X.pl.insertAdjacentHTML('beforeend',`<div style="color:var(--ac);margin-top:4px">鐘が 鳴っている　あと ${u}歩</div>`);if(R.vow?.length)X.pl.insertAdjacentHTML('beforeend',`<div class="vw">約束　${R.vow.map(v=>D.VOW[v].n).join('・')}</div>`)}X.cards.innerHTML=R.cards.map(k=>`<i style="border-color:${D.SOUND[D.CARD[k].s].c};color:${D.SOUND[D.CARD[k].s].c}" title="${D.CARD[k].n}">${D.SOUND[D.CARD[k].s].n}</i>`).join('');X.bar.up(T.party(S));X.bt.toss.innerHTML=`<span>石<small>×${T.bagOf(S).ishi||0}</small></span>`;X.bt.lamp.classList.toggle('on',F.lit);X.bt.kai.style.display=T.snds(S).length?'':'none';X.mapT=-1}
export const tip=t=>{if(X?.tip)X.tip.innerHTML=t||''}
// ---- 調べられる物
const LB={chest:'開ける',camp:'火にあたる',stairs:'下りる',boss:'奥へ進む',fount:'水を飲む',ev:'近づく',omoi:'よく見る',kakera:'紙切れを読む',oto:'音を録る',valve:'水門を回す',vane:'風見を回す',bell:'鐘を鳴らす'}
function target(){const F=X.F,p=F.p,o=objAt(F,p.x,p.y);if(o&&LB[o.k])return o;const q=F_.front(F),c=at(F,q.x,q.y);if('LSD'.includes(c)&&c!=='#')return{k:'gate',c,...q};const z=objAt(F,q.x,q.y);if(z&&LB[z.k]&&c!=='#')return z;return null}
function upHint(){const o=X.tg=target(),k=I.nm('ok');X.hint.innerHTML=o?`${k?`<kbd>${k}</kbd> `:''}${o.k==='gate'?{L:'錠前を さぐる',S:'封印に ふれる',D:'石の顔に 耳を寄せる'}[o.c]:o.k==='chest'&&o.lock?'錠前を さぐる':LB[o.k]}`:'';X.bt.ok.classList.toggle('on',!!o)}
// ---- 階に入る
export async function open(F){const S=G.S;G.F=F;close();X={F,x:F.p.x*C,z:F.p.y*C,yaw:-F.p.d*Math.PI/2,h:1.5,ph:0,back:0,pitch:0,shake:0,ear:F.lit?0:1,lampI:34,foes:new Map,masks:[],q:null,quiet:0,chat:18+Math.random()*20|0,steps:0,knock:null};G.X=X;if(T.vowed(S,'yami')){F.lit=false;X.ear=1}if(S.run.mode==='daily'&&S.day.d===T.today()&&S.day.tr?.[S.run.n]){const q=await fo.rito(1.6,1);q.g.visible=false;X.gh={s:q,p:S.day.tr[S.run.n],x:X.x,z:X.z}}await fo.ready([...new Set([...F.foes.flatMap(f=>f.g.slice(0,2)),...D.LAYER[F.layer].foes.flat()])]);fx.wipe();g.clearSound();w.build(F);w.cur.plate=z=>F_.plateOn(F,z);w.cur.onDrip=p=>{if(G.scene!=='floor')return;const x=p.x/C,y=p.z/C;if(Math.hypot(p.x-X.x,p.z-X.z)>17)return;for(let i=0;i<4;i++)fx.p({x:p.x,y:p.y-i*.1,z:p.z,vy:-1-i*.3,g:9,s:.05,l:.55,c:0xa0e0ff,k:8,p:1.4});wait(.42).then(()=>{if(!X||G.scene!=='floor')return;snd('drip',x,y,{v:.5});wave(x,y,2.3,0x6fc0ff,{p:.9});fx.ring(p.x,.09,p.z,.8,.6,0x80c8e0,{fl:1,p:.7})})};
 for(const f of F.foes)await addF(f);for(const m of F.masks){const q=await fo.mask(m.id);q.at(m.x*C,0,m.y*C);X.masks.push({m,s:q,g:q.g})}const cp=F.obj.find(o=>o.k==='camp');if(cp)X.campAt=[cp.x,cp.y];
 g.U.uEar.value=X.ear;g.post.sat=1;g.post.dark=0;A.room(F.layer);A.ambient(F.layer);A.bgm('l'+F.layer,{fade:1.4});A.duck(F.lit?1:.4,.1);G.scene='floor';hud();upHint();if(X.gh&&!G.flags.gh){G.flags.gh=1;wait(4).then(()=>say('さっきの自分が、同じ井戸を 歩いている',{q:1,s:4.5}))}}
async function addF(f){const e={f,x:f.x*C,z:f.y*C,sp:[],vo:rr(.5,4)};X.foes.set(f,e);for(const id of f.g.slice(0,2)){const s=fo.make(id);if(e.sp.length)s.sc=.9;await s.load();s.at(e.x,0,e.z);if(G.scene==='war')s.g.visible=false;e.sp.push(s)}}
const rmF=f=>{const e=X.foes.get(f);if(!e)return;e.sp.forEach(s=>s.free());X.foes.delete(f);const i=X.F.foes.indexOf(f);if(i>=0)X.F.foes.splice(i,1)}
export function close(){if(!X)return;for(const e of X.foes.values())e.sp.forEach(s=>s.free());for(const m of X.masks)m.s.free();X.echo?.s.free();X.gh?.s.free();X.hud?.remove();$('#pt')?.remove();hush();$('#say')?.remove();w.clear();X=G.X=null}
onTick(frame)
// 迷宮の決まりへわたす、油と石
const sr=()=>{const S=G.S,R=S.run,b=T.bagOf(S);return{get oil(){return R.oil},set oil(v){R.oil=v},oilK:R.oilK||1,get stones(){return b.ishi||0},set stones(v){b.ishi=v},run:R}}
// ---- 歩く輪。終わりは 'stairs' 'boss' 'lose' 'town' 'quit'
export async function walk(){X.out=null;const pop=I.push((a,e)=>{if(a==='swipe'){X.q=[{left:'left',right:'right',up:'up',down:'down'}[e.d],e];return}if(a==='click'){X.q=['ok',e];return}if(a==='press'||a==='drag'||a==='soft'||a==='enter')return;if(e.rep&&a!=='wait')return;X.q=[a,e]});
 while(!X.out){let a=null;X.idle=1;await until(()=>{if(X.q){a=X.q[0];X.q=null;return 1}for(const k of['up','down','ql','qr'])if(I.held.has(k)){a=k;return 1}return X.out});if(X.out)break;X.idle=0;await act(a);if(X&&!X.out){upHint();upHud()}}pop();return X.out}
const MV={up:0,qr:1,down:2,ql:3}
async function act(a){const F=X.F,S=G.S,R=S.run;if(a in MV)return move((F.p.d+MV[a])%4);if(a==='left'||a==='right'){const k=a==='left'?3:1;F.p.d=(F.p.d+k)%4;A.play('turn',{v:.5});const y0=X.yaw,y1=y0+(a==='left'?1:-1)*Math.PI/2;F_.reveal(F,R);await tween(.17,k=>X.yaw=y0+(y1-y0)*k);X.yaw=-F.p.d*Math.PI/2;w.cur.memo();return}
 if(a==='ok')return use();if(a==='lamp')return lamp(!F.lit);if(a==='tap'){A.play('tap');I.rumble(.2,.7,160);wave(F.p.x,F.p.y,8,COL.tap,{y:1.2,p:1.25});F_.hearMap(F,F.p.x,F.p.y,7);G.flags.tap=1;await run(F_.step(F,{k:'tap'},sr()));await wait(.16);return}
 if(a==='toss'){if(!(T.bagOf(S).ishi>0)){say('小石が 無い');A.play('no',{v:.6});return}return run(F_.step(F,{k:'toss'},sr()))}
 if(a==='wait'){await run(F_.step(F,{k:'wait'},sr()));return wait(.14)}if(a==='kai')return shell();if(a==='map')return mapView(F,X.yaw);
 if(a==='echo'){if(!F.plates.length)return;const r=F_.record(F);if(r==='rec'){A.play('rec',{v:.8});say('歩くと、足どりが録れる。もう一度押すと、もう一人の自分が 同じ道を歩く',{q:1,s:4})}else echoGo();return}
 if(a==='back'||a==='menu'){const r=await fieldMenu(X);if(r==='town')X.out='town';else if(r==='quit')X.out='quit';return}}
async function echoGo(){const F=X.F;A.play('listen');X.echo?.s.free();const q=await fo.rito(1.62,.5);if(!X||X.F!==F||!F.echo){q.free();return}X.echo={s:q,x:F.echo.x*C,z:F.echo.y*C,a:.9};q.dis.value=.9;q.at(X.echo.x,0,X.echo.z);q.hit(0xffd060,1.2)}
async function lamp(on,quiet){const F=X.F,R=G.S.run;if(on&&T.vowed(G.S,'yami')){say('約束：灯を つけない',{q:1});A.play('no',{v:.6});return}if(on&&R.oil<=0){say('油が 無い');A.play('no',{v:.6});return}F.lit=on;A.play(on?'lampon':'lampoff');A.duck(on?1:.4,.4);if(!on){wave(F.p.x,F.p.y,3.4,COL.step,{y:.6});G.flags.dark=1}F_.reveal(F,R);w.cur.memo();const e0=X.ear,e1=on?0:1;await tween(.38,k=>{X.ear=e0+(e1-e0)*k;g.U.uEar.value=X.ear})}
async function move(d){const F=X.F,R=G.S.run,soft=I.held.has('soft')||X.soft,fw=d===F.p.d;const ev=F_.step(F,{k:'move',d,soft,quiet:X.quiet>0},sr());const mv=ev.find(e=>e.t==='move'),bt=ev.find(e=>e.t==='battle');
 if(mv){X.steps++;G.S.num.step++;if(X.quiet>0)X.quiet--;const fall=ev.some(e=>e.t==='fall'),x0=X.x,z0=X.z,x1=mv.x*C,z1=mv.y*C;if(!soft&&!X.quiet)A.play('step'+F.layer,{v:.5+Math.random()*.12,pan:X.steps%2?.12:-.12});const du=soft?.34:.205;const p=tween(du,k=>{X.x=x0+(x1-x0)*k;X.z=z0+(z1-z0)*k},k=>k);const h0=X.ph;tween(du,k=>X.ph=h0+k,k=>k);await run(ev,p);if(fall)return;w.cur.memo();if(!X.out)await arrive()}
 else{const bp=ev.find(e=>e.t==='bump');if(bp){const dx=DX[d]*.34,dz=DY[d]*.34,x0=X.x,z0=X.z;tween(.16,k=>{const s=Math.sin(k*3.14);X.x=x0+dx*s;X.z=z0+dz*s})}await run(ev);if(!bt)await wait(.1)}}
// 着いた所：足もとの小物は、そのままひろう
async function arrive(){const F=X.F,S=G.S,o=objAt(F,F.p.x,F.p.y);if(o&&['food','oil','stone','coin'].includes(o.k)){const r=T.pick(S,F,o);A.play({food:'item',oil:'drink',stone:'stone1',coin:'coin'}[o.k]||'item',{v:.8});if(o.k==='stone')A.play('hollow',{v:.4});say(r.t,{q:1});w.rmObj(o)}
 if(--X.chat<=0){X.chat=34+Math.random()*26|0;const L=(ST.CHAT[F.layer]||[]).filter(q=>T.party(S).some(m=>m.id===q[0]));if(L.length&&S.run.mode!=='daily'){const i=(S.num.chat=(S.num.chat||0)+1)%L.length;say(L[i][1],{w:L[i][0]})}}
 if(F.p.x===F.end?.cx&&F.p.y===F.end?.cy&&!X.sawEnd){X.sawEnd=1}G.onStep?.(X)}
const hurt=(p,min=1)=>{const S=G.S;for(const m of T.party(S))if(m.hp>0){const s=stats(m,S.run);m.hp=Math.max(min,Math.round(m.hp-s.max*p))}X.shake=.8;A.play('hitme');I.rumble(.9,.5,200);g.flash(.3,.03,.02,.3);upHud()}
// ---- 決まりから返った出来事を、見せる
async function run(ev,walkP){const F=X.F,S=G.S,R=S.run;if(R.trail){const a=R.trail[R.n]=R.trail[R.n]||[],v=F.p.y*F.w+F.p.x;while(a.length<F.turn)a.push(a[a.length-1]??v);a[F.turn]=v;if(X.gh&&F.turn===X.gh.p.length)say('前の自分が、先に この階を ぬけていった',{q:1,s:3})}for(const e of ev){
  if(e.t==='noise'){const k=e.kind.split('_')[0];if(e.l>0&&k!=='tap')wave(e.x,e.y,Math.max(1.6,e.l+.9),e.kind.startsWith('shell')?new g.T.Color(D.SOUND[e.kind.slice(6)].c).getHex():COL[k]||0x9fd8ff,{p:e.l>4?1.15:1});else if(k==='step')wave(e.x,e.y,.9,0x506080,{p:.6})}
  else if(e.t==='toss'){const x1=e.x*C,z1=e.y*C,x0=X.x,z0=X.z;A.play('toss',{d:Math.hypot(x1-x0,z1-z0)*.6});for(let i=0;i<8;i++)fx.p({x:x0+(x1-x0)*i/8,y:1.2+Math.sin(i/8*3.14)*.7-i*.13,z:z0+(z1-z0)*i/8,s:.09,l:.12,c:0xffffff,k:4,p:1.4,w:i*.04});await wait(.32)}
  else if(e.t==='door'){snd('door',e.x,e.y,{v:e.foe?.8:.7})}else if(e.t==='foe'){const d=Math.abs(e.f.x-F.p.x)+Math.abs(e.f.y-F.p.y);if(d<9){snd('step'+(F.layer===6?2:F.layer),e.f.x,e.f.y,{v:.34});if(X.ear>.3){wave(e.f.x,e.f.y,1.9,0xff7060,{p:1.1});e.f.vis=G.t+1.8}else if(d<7&&F_.los(F,F.p.x,F.p.y,e.f.x,e.f.y))e.f.vis=G.t+1.8}}
  else if(e.t==='spot'||e.t==='heard'){const q=X.foes.get(e.f);if(q){const[x,y,v]=proj(q.sp[0].top());if(v&&F_.los(F,F.p.x,F.p.y,e.f.x,e.f.y))num(x,y,e.t==='spot'?'！':'？',e.t==='spot'?'cr wk':'pr');if(e.t==='spot'){snd(F_.lead(e.f).voi,e.f.x,e.f.y,{v:1});I.rumble(.3,.6,120);G.flags.spot=1}}}
  else if(e.t==='bump'){A.play(e.why==='hollow'?'hollow':'bump',{v:.8});I.rumble(.5,.2,70);if(e.why==='hollow'){const k=e.x+','+e.y;if(X.knock===k){put(F,e.x,e.y,'.');A.play('stone');X.shake=.5;say('壁が くずれて、部屋が 現れた',{q:1});X.knock=null;w.cur.memo()}else{X.knock=k;say('音が かるい。向こうが 空いている。もう一度 叩けば くずれそうだ',{q:1,s:4})}}else{X.knock=null;const m={deep:'水が 深い。水門を回して 水位を下げれば 渡れそうだ',low:'いかだが 低い所で ゆれている。水位を上げれば 乗れそうだ',wind:'向かい風が 強くて 進めない。風見が どこかにある',bell:'鐘が鳴っている間だけ 開く戸だ',gate:F.rec?'':'だれかが 床の板を 踏んでいれば 開きそうだ。自分の「こだま」を 使えないか'}[e.why];if(m)say(m,{q:1,s:4})}}
  else if(e.t==='fall'){await walkP;A.play('scream',{v:0});await tween(.3,k=>{X.h=1.5-k*1.1;X.pitch=-.5*k},ease.i);hurt(.1);say('床が 無い。耳で見れば 分かったはずだ',{q:1});X.x=F.p.x*C;X.z=F.p.y*C;await tween(.35,k=>{X.h=.4+k*1.1;X.pitch=-.5*(1-k)},ease.o)}
  else if(e.t==='steam'){A.play('steam');hurt(.1);say('蒸気を あびた。止まっている間に 通り抜ける',{q:1})}
  else if(e.t==='blown'){A.play('wind');say('風で 灯が 消えた',{q:1});F.lit=true;await lamp(false)}
  else if(e.t==='oilout'){say('油が 切れた',{q:1});F.lit=true;await lamp(false)}else if(e.t==='oillow'){say('灯が 小さくなってきた',{q:1});A.play('lampon',{v:.4})}
  else if(e.t==='water'){A.play('water');X.shake=.4;say(e.hi?'水位が 上がっていく':'水が 引いていく',{q:1})}else if(e.t==='windflip'){A.play('wind');say('風の向きが 変わった',{q:1})}
  else if(e.t==='bell'){A.play('bell');X.shake=.5;I.rumble(.8,.4,600);if(e.o.g3)e.o.g3.sw=.9;wave(e.o.x,e.o.y,22,COL.bell,{y:1.4,p:1.4});say('鳴っている間に、戸を くぐる',{q:1})}
  else if(e.t==='echo'){snd('step7',e.x,e.y,{v:.5});wave(e.x,e.y,1.8,0xffd060)}else if(e.t==='echoEnd'){A.play('hush',{v:.5})}
  else if(e.t==='sleep'){const q=X.foes.get(e.f);if(q){const[x,y,v]=proj(q.sp[0].top());if(v)num(x,y,'ねむった','sm')}A.play('sleep',{v:.6})}
  else if(e.t==='maskMove'){snd('hush',e.m.x,e.m.y,{v:.5});if(X.ear>.3)wave(e.m.x,e.m.y,1.4,0xffb0d8)}
  else if(e.t==='mask'){A.play('chatter',{v:1.2});X.shake=.6;R.oil=Math.max(0,R.oil-50);for(const m of T.party(S))m.mp=Math.max(0,m.mp-3);say('仮面の客が、灯の中を のぞきこんで いった。油が へっている',{q:1,s:4})}
  else if(e.t==='hand'){await walkP;await gate(e.c,e.x,e.y)}
  else if(e.t==='battle'){await walkP;await fight(e.f,e.adv);if(X.out)return}}
 await walkP;if(F.rec&&F.rec.length>F_.REC){F_.record(F);await echoGo()}for(const f of F.foes)if(!X.foes.has(f))await addF(f);
 if(F.lit)for(const f of F.foes)if(Math.abs(f.x-F.p.x)+Math.abs(f.y-F.p.y)<8&&F_.los(F,F.p.x,F.p.y,f.x,f.y))f.vis=G.t+1.6}
// ---- 戦いへ
export async function fight(f,adv,foes){$('.lname')?.remove();const S=G.S,g0=foes||f.g;A.play('drum');X.shake=.5;I.rumble(.8,.8,200);g.flash(.3,.3,.34,.4);if(f&&!adv){}await tween(.22,k=>{X.back=-.7*k});await fade(1,.16);X.back=0;X.hud.style.display='none';hush();const out=await war({foes:g0,adv,hide:X.masks.map(m=>m.g)});
 if(out.over==='lose'){X.out='lose';return out}X.hud.style.display='';X.bar=ptBar(T.party(S));A.bgm('l'+X.F.layer,{fade:1});A.room(X.F.layer);if(!X.F.lit)A.duck(.4,.2);
 if(out.over==='flee'){if(f){f.stun=9;f.s='idle';const e=X.foes.get(f)}if(has(S.run,'a3')){const L=T.chest(S,X.F,{},X.F.r);say('逃げぎわに、ふところから 抜き取った',{q:1});loot(L)}else say('逃げきった',{q:1})}else if(f)rmF(f);
 F_.noise(X.F,X.F.p.x,X.F.p.y,3,[],'fight',S.run);w.cur.memo();upHud();upHint();await fade(0,.3);return out}
const LN={item:q=>D.ITEM[q.id].n+(q.n>1?' ×'+q.n:''),gold:q=>'銅貨 '+q.n+'枚',charm:q=>'かざり「'+D.CHARM[q.id].n+'」',card:()=>'旋律の札'}
const loot=L=>{for(const q of L)say(LN[q.k](q)+'を 手に入れた',{q:1,s:3.4});A.play(L.some(q=>q.k==='charm'||q.k==='card')?'rare':'item')}
// 札を3枚から選ぶ。8枚になったら、1枚を手放す
export async function cardPick(t,r=Math.random){const S=G.S,R=S.run,f=()=>r();f.int=n=>Math.floor(r()*n);const L=T.draw3(S,f);if(!L.length)return;const k=await pickCards(L,{title:t});if(!k)return;let d;if(R.cards.length>=T.CARDMAX){const i=await choose({title:'手放す札を えらぶ',desc:'札は 8枚まで 持てる',two:1,items:R.cards.map(c=>({t:D.CARD[c].n,c:D.SOUND[D.CARD[c].s].c,h:D.CARD[c].d,v:c}))});if(i===-1)return;d=i}const set=T.addCard(S,k,d);if(set)await setShow(set);if(X)upHud()}
async function setShow(s){const m=el('div','modal'),b=el('div','cd sel',`<small>${D.SOUND[s].n}の札が 3枚 そろった</small>${icon(s)}<b class="min" style="font-size:1.4em">${D.SET[s].n}</b><p>${D.SET[s].d}</p>`,m);b.style.setProperty('--c',D.SOUND[s].c);A.play('rare');A.play(s,{w:.3,v:.6});I.rumble(.6,.8,300);await ok({min:.6});m.remove()}
// ---- 調べる
const handWin=()=>{const S=G.S;if(has(S.run,'k3')){F_.stunAll(X.F,10);say('破れ鐘：この階の敵が みんな 目を回した',{q:1});A.play('bell0')}}
const useHari=()=>{const b=T.bagOf(G.S);b.hari=Math.max(0,(b.hari||0)-1);return b.hari>0}
const loud=(l=9)=>{const ev=[];F_.noise(X.F,X.F.p.x,X.F.p.y,l,ev,'fight',G.S.run);wave(X.F.p.x,X.F.p.y,l,COL.fight)}
async function gate(c,x,y){const F=X.F,b=T.bagOf(G.S);let r=false;if(c==='L'){if(!(b.hari>0)){say('錠前の針が 無い。道具屋で 買える',{q:1});A.play('no',{v:.6});return}r=await H.lock(2+Math.ceil(F.layer/3),useHari)}else if(c==='S')r=await H.seal(F.layer,()=>loud(10));else{const G2=F.gate[y*F.w+x],q=await H.song(G2.n,()=>loud(6),G2.mel);G2.mel=q.mel;r=q.ok}if(!r)return;put(F,x,y,'.');A.play(c==='L'?'bar':'stone');X.shake=.3;handWin();await wait(.8);w.cur.memo()}
async function use(){const S=G.S,R=S.run,F=X.F,o=X.tg||target();if(!o){// 何も無い所：壁を叩く
  const q=F_.front(F),c=at(F,q.x,q.y);if(c==='#'||c==='%')return move(F.p.d);return}
 if(o.k==='gate')return gate(o.c,o.x,o.y);const b=T.bagOf(S);
 if(o.k==='chest'){if(o.lock){if(!(b.hari>0)){say('錠前の針が 無い',{q:1});A.play('no',{v:.6});return}const r=await H.lock(2+Math.floor(F.layer/3),useHari);if(!r)return;o.lock=0;handWin()}if(o.trap){const r=await H.trap(F.layer);if(r===null)return;o.trap=0;if(!r){const t=T.trap(S,F.r);if(t.includes('鈴')){A.play('bell0');loud(14)}else hurt(0);say(t,{q:1,s:3.6});upHud()}else handWin()}A.play('chest');tween(.55,k=>o.g3?.open(k),ease.o);await wait(.42);const L=T.chest(S,F,o,F.r,o.rich);for(let i=0;i<14;i++)fx.p({x:o.g3.position.x+rr(-.3,.3),y:.5,z:o.g3.position.z+rr(-.3,.3),vy:rr(.6,1.8),s:.05,l:rr(.6,1.1),c:0xffd070,p:3});loot(L);if(L.some(q=>q.k==='card'))await cardPick('宝箱の中に 札が入っていた',F.r);return}
 if(o.k==='fount'||o.k==='oto'){if(o.k==='oto')A.play('rec');const r=T.pick(S,F,o);if(o.k==='fount')A.play('drink');say(r.t,{q:1,s:3.4});if(o.k==='oto'){w.rmObj(o);if(r.fresh)wait(.9).then(()=>A.play('cardget',{v:.6}))}else{const l=o.g3?.lt;if(l)l.i=.3;A.play('heal',{w:.3})}return}
 if(o.k==='ev'){A.stopB(.4);const e=D.EVENT[o.e];A.play('listen',{v:.6});const i=await choose({title:e.n,desc:e.t,must:0,items:[{t:e.a[0],h:known(S,o.e,1)},{t:e.b[0],h:known(S,o.e,2)}],close:'はなれる'});A.bgm('l'+F.layer);if(i===-1)return;o.gone=1;const r=T.eventDo(S,F,o.e,i?'b':'a',F.r);w.rmObj(o);for(const t of r.T)say(t,{q:1,s:3.6});A.play(r.foe||r.trap?'bad':'item');upHud();if(r.up)for(const[id,u]of r.up)say(nameOf(id)+'が '+u[u.length-1].lv+'段に 上がった',{q:1});if(r.noise)loud(16);if(r.trap){say(T.trap(S,F.r),{q:1});hurt(0)}if(r.foe){await wait(.6);await fight(null,null,F.r.pick(D.LAYER[F.layer].foes));if(X.out)return}if(r.card)await cardPick('札が 一枚 まぎれていた',F.r);return}
 if(o.k==='omoi'){const q=ST.OMOI[o.l];if(!S.omoi.includes(o.l)){S.omoi.push(o.l);A.duck(.25,.4);await tale(q.t);await talk(q.s);A.duck(F.lit?1:.4,.6);say('棚の「思い出」に 書きとめた',{q:1})}else await tale(q.t);return}
 if(o.k==='kakera'){A.play('page');if(!S.nikki.includes(o.n))S.nikki.push(o.n);o.gone=1;await paper(o.n);w.rmObj(o);return}
 if(o.k==='valve'||o.k==='vane'||o.k==='bell'){if(o.k==='valve')A.play('valve');G.flags[o.k]=1;await run(F_.use(F,o,sr()));w.cur.memo();return wait(.25)}
 if(o.k==='camp'){A.play('fire');await G.camp?.(X);X&&upHud();return}
 if(o.k==='stairs'){if(await choose({title:'階段',desc:T.lastFloor(S)?'':'下の階へ 下りる',items:[{t:'下りる'},{t:'まだ 調べる'}]})===0)X.out='stairs';return}
 if(o.k==='boss'){if(await choose({title:D.LAYER[F.layer].n+'の 奥',desc:'この先に、主が いる。',items:[{t:'進む'},{t:'まだ 調べる'}]})===0)X.out='boss';return}}
const known=(S,e,b)=>S.ev[e]&b?'前に 選んだことがある':'まだ 選んだことが ない'
export async function paper(n){const m=el('div','modal'),b=el('div','menu',`<div class="min" style="white-space:pre-wrap;line-height:2.1;font-size:1.1em">${ST.NIKKI[n]}</div><div style="text-align:right;opacity:.6;margin-top:10px">紙切れ ${n+1} / 12</div>`,m);b.style.cssText='background:#e6dcc0;color:#2c241a;border-radius:2px;padding:26px 28px;box-shadow:0 18px 60px #000;transform:rotate(-1.2deg);max-width:min(86vw,520px)';G.line=ST.NIKKI[n];await ok({min:.4});m.remove();G.line=null}
// 巻貝を、歩きながら鳴らす
const FIELD={mizu:['20歩のあいだ 足音を消す',3],kane:['大きく鳴らして、まわりの形を 知る',4],hi:['灯の油を 40 足す',5],kaze:['6マス先で 音を立てて、敵をさそう',3],uta:['みんなの傷を 三割 なおす',8],yoru:['近くの敵を ねむらせる',6]}
async function shell(){const S=G.S,F=X.F,R=S.run,L=T.snds(S);if(!L.length)return;const m=T.party(S)[0];const k=await choose({title:'巻貝を鳴らす',desc:nameOf(m.id)+'の息　'+m.mp,items:L.map(k=>({t:D.SOUND[k].n+'の巻貝',c:D.SOUND[k].c,s:'息 '+FIELD[k][1],h:FIELD[k][0],v:k,ng:m.mp<FIELD[k][1],why:'息が 足りない'})),snd:'reso'});if(k===-1)return;m.mp-=FIELD[k][1];const x=F.p.x,y=F.p.y,c=new g.T.Color(D.SOUND[k].c).getHex();A.play(k==='kaze'?'wind':k==='hi'?'fire':k,{v:.7});
 if(k==='mizu'){X.quiet=20;wave(x,y,4,c);return run(F_.step(F,{k:'wait'},sr()))}if(k==='hi'){R.oil=Math.min(300,R.oil+40);wave(x,y,3,c);return run(F_.step(F,{k:'wait'},sr()))}
 if(k==='uta'){for(const q of T.party(S))if(q.hp>0){const s=stats(q,R);q.hp=Math.min(s.max,Math.round(q.hp+s.max*.3*T.healK(S)))}A.play('heal');wave(x,y,6,c);loud(4);return run(F_.step(F,{k:'wait'},sr()))}
 if(k==='kaze'){let a=x,b=y;for(let i=0;i<6;i++){const X2=a+DX[F.p.d],Y2=b+DY[F.p.d];if(!F_.pass(F,X2,Y2,'s'))break;a=X2;b=Y2}const ev=[];F_.noise(F,a,b,10,ev,'stone',R);wave(a,b,10,c);return run(ev)}
 if(k==='kane'){F_.hearMap(F,x,y,13);w.cur.memo();wave(x,y,15,c,{y:1.2,p:1.4})}return run(F_.step(F,{k:'solo',s:k},sr()))}
