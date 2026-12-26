// 戦いの決まり（絵なし）。出来事の列を返す。乱数は種つき
import {HERO,SKILL,FOE,BOSS,SOLO,CHORD,CHARM,DIFF,CARD,xpNeed} from './data.js'
export const rng=s=>{s|=0;const f=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};f.int=n=>Math.floor(f()*n);f.pick=a=>a[f.int(a.length)];return f}
const cl=(x,a,b)=>x<a?a:x>b?b:x
// ---- 仲間の数字。m={id,lv,xp,wl,al,charm,hp,mp}　run={cards,food,down}
export function stats(m,run={}){const h=HERO[m.id],L=m.lv-1,g=k=>h[k][0]+h[k][1]*L,c=CHARM[m.charm]||{},f=run.food;
 return{max:Math.round(g('hp')*(f==='hp'?1.15:1)),mpMax:Math.round(g('mp')*(1+(c.mp||0))),atk:(g('atk')+2+m.wl*2.3)*(1+(c.atk||0))*(f==='atk'?1.1:1)*(run.morn?1.08:1),def:(g('def')+1.5+m.al*1.75)*(1+(c.def||0))*(f==='def'?1.15:1)*(run.morn?1.08:1),mag:g('mag')+1+m.wl*1.9,spd:g('spd')+(c.spd||0)+(has(run,'a4')?2*(run.down||0):0)}}
export const newHero=(id,lv=1)=>{const m={id,lv,xp:0,wl:0,al:0,charm:null,hp:1,mp:1};full(m);return m}
export const full=(m,run)=>{const s=stats(m,run);m.hp=s.max;m.mp=s.mpMax}
export const skillsOf=m=>HERO[m.id].skills.filter(([,l])=>m.lv>=l).map(([k])=>k)
export function gainXp(m,x){const up=[];m.xp+=x;while(m.lv<40&&m.xp>=xpNeed(m.lv)){m.xp-=xpNeed(m.lv);const a=skillsOf(m),b0=stats(m);m.lv++;const b1=stats(m);m.hp=Math.min(b1.max,m.hp>0?m.hp+b1.max-b0.max+Math.round(b1.max*.25):0);m.mp=Math.min(b1.mpMax,m.mp+b1.mpMax-b0.mpMax+4);up.push({lv:m.lv,skill:skillsOf(m).filter(k=>!a.includes(k))})}return up}
// ---- 札
export const has=(run,k)=>!!run?.cards?.includes(k)
export const trio=(run,s)=>(run?.cards||[]).filter(k=>CARD[k].s===s).length>=3
// ---- 敵の数字
export function foeUnit(id,lv,dif=1,i=0,scale=1){const F=FOE[id]||BOSS[id],L=(lv??F.lv),x=F.x,b={hp:20+8.6*L,atk:9.5+2.75*L,def:6+1.75*L,mag:9+2.55*L,spd:10+.48*L},k=DIFF[dif].foe*scale;
 return{side:1,id,n:F.n,lv:L,max:Math.round(b.hp*x[0]*k),hp:Math.round(b.hp*x[0]*k),atk:b.atk*x[1]*(1+(scale-1)*.55),def:b.def*x[2],mag:b.mag*x[3]*(1+(scale-1)*.55),spd:b.spd*x[4],pmax:F.poise,poise:F.poise,brk:0,st:{},t:0,i,boss:!!F.boss,ph:0,F}}
export const WIN=[.085,.19]   // 受けの判定（ぴったり、だいたい）。秒
// ---- 戦いを始める。adv＝'me'（先に気づいた）/'foe'（後ろを取られた）/null、dark＝灯を消して始めた
export function newBattle(party,foes,o={}){const run=o.run||{},r=o.rng||rng(1),dif=o.dif??1,us=party.map((m,i)=>{const s=stats(m,run);return{side:0,id:m.id,n:HERO[m.id].n,m,i,lv:m.lv,...s,hp:Math.min(m.hp,s.max),mp:Math.min(m.mp,s.mpMax),st:{},brk:0,poise:9,pmax:9,t:0,c:CHARM[m.charm]||{},cut:run.food==='mp'?.8:1}});
 const fs=foes.map((f,i)=>f.hp?{...f,i}:foeUnit(f.id||f,f.lv,dif,i,f.k||1));const B={us,fs,r,dif,run,dark:!!o.dark,res:has(run,'u3')?(run.res||0):o.res||0,turn:0,acts:0,ev0:[],over:null,plan:new Map(),adv:o.adv||null,xp:0,gold:0,drops:[],king:fs[0]?.F.king?{n:0}:null,stat:{par:0,good:0,miss:0,took:0},log:[]};
 for(const u of[...us,...fs])u.t=100/u.spd*(.55+.45*r())*(u.side?1:.92);
 const back=(L,k)=>{for(const u of L)u.t+=k};
 if(o.adv==='me'){back(fs,9);if(has(run,'y4'))for(const f of fs)if(!f.boss)brk(B,f,B.ev0);else hurtPoise(B,f,4,B.ev0)}else if(o.adv==='foe'&&!has(run,'a1'))back(us,7);
 if(has(run,'a1'))back(fs,8);if(has(run,'m3'))for(const f of fs)f.st.wet=4;if(B.dark&&has(run,'y3'))for(const f of fs)f.st.blind=f.boss?1:2;
 if(trio(run,'hi'))for(const f of fs)f.st.burn=99;if(B.dark&&trio(run,'yoru'))for(const f of fs)f.miss1=1;
 if(trio(run,'mizu')){const L=Math.max(...us.map(u=>u.lv));for(const f of fs){hit(B,null,f,Math.round((14+L*7)*(f.boss?.9:1)*(.95+.1*r())),{el:'mizu',ev:B.ev0,wave:1});f.st.wet=4;f.t+=5}}
 for(const f of fs)B.plan.set(f,plan(B,f));return B}
export const alive=L=>L.filter(u=>u.hp>0)
const spd=u=>u.spd*(u.st.haste?1.35:1)*(u.st.slow?.68:1)
// 次に動く人
export function next(B){if(B.over)return null;const L=[...alive(B.us),...alive(B.fs)];if(!alive(B.us).length){B.over='lose';return null}if(!alive(B.fs).length){B.over='win';return null}const u=L.reduce((a,b)=>b.t<a.t?b:a),d=u.t;for(const x of L)x.t-=d;B.turn++;return u}
export function order(B,n=8){const L=[...alive(B.us),...alive(B.fs)].map(u=>({u,t:u.t,s:100/spd(u)})),o=[];for(let i=0;i<n&&L.length;i++){const a=L.reduce((x,y)=>y.t<x.t?y:x);o.push(a.u);a.t+=a.s}return o}
// 番のはじめ：燃える・毒・ねむり・くずれ。skip＝この番は動けない
export function begin(B,u){const ev=[];let skip=null;const dot=(k,p,w)=>{if(!u.st[k])return;const v=Math.max(1,Math.round(u.max*p*(u.boss?.3:1)));u.hp=Math.max(u.side?0:1,u.hp-v);if(B.king&&u.side)u.hp=Math.max(1,u.hp);ev.push({t:'dot',to:u,n:v,k});if(u.hp<=0)dead(B,u,ev)};
 dot('burn',.045*(u.side&&has(B.run,'h2')?2.2:1));dot('poison',.05);if(u.hp<=0){check(B);return{ev,skip:B.over?'over':'dead'}}
 if(u.miss1){u.miss1=0;skip='yoru'}else if(u.brk>0){u.brk=0;u.poise=u.pmax;skip='brk'}else if(u.st.sleep)skip='sleep';
 if(!u.side&&trio(B.run,'kane')&&!skip)for(const f of alive(B.fs))hit(B,u,f,Math.max(1,Math.round(u.atk*.35)),{el:'kane',ev,bell:1});
 if(!u.side&&u.c.regen)heal(B,u,Math.round(u.max*.03),ev);
 if(!u.side&&u.echo&&!skip&&alive(B.fs).length){const e=u.echo;u.echo=null;ev.push({t:'rin',u});cast(B,u,e.def,e.tg,[1,1,1],ev,.5)}
 check(B);if(B.over)return{ev,skip:'over'};if(skip)tickEnd(B,u,ev);return{ev,skip}}
function tickEnd(B,u,ev,cost=1){for(const k in u.st){if(u.st[k]<90&&--u.st[k]<=0){delete u.st[k];ev.push({t:'stoff',to:u,k})}}u.t=100/spd(u)*cost;u.guard=0}
export const canUse=(u,k)=>{const s=SKILL[k];return u.mp>=cost(u,s.mp)&&!(u.st.hush&&k!=='kiku')}
export const cost=(u,mp)=>Math.ceil(mp*(u.cut||1))
// ---- 傷・構え・効き目
const pw=(o,d)=>o*o/(o+d)
function calc(B,a,d,pow,{ty='p',el='butsu',q=1,crit=0}={}){const o=(ty==='m'?a.mag:a.atk)*(a.st.atk?1.3:1)*(!a.side&&has(B.run,'y2')&&a.hp<a.max*.3?1.9:1)*(a.side&&a.ph?1.08:1),df=(ty==='m'?(d.def+d.mag)/2:d.def)*(d.st.def?1.45:1);let v=pow*pw(o,df)*(.95+.1*B.r()),weak=0;
 if(d.side){const F=d.F;if(F.weak?.includes(el)){v*=1.5;weak=1}else if(F.res?.includes(el)){v*=.55;weak=-1}if(d.brk)v*=has(B.run,'h4')?2.1:1.5;if(d.st.sleep)v*=has(B.run,'u4')?3:1.3;v*=q===2?1.32:q===1?1.1:.92}else{if(d.c.half===el)v*=.5;v*=DIFF[B.dif].dmg;if(d.guard)v*=.55}
 if(d.st.wet){if(el==='kane')v*=1.5;if(el==='hi')v*=.75}let c=0;if(!a.side&&B.r()<.05+(a.c.crit||0)+crit+(q===2?.08:0)){v*=1.5;c=1}return{v:Math.max(1,Math.round(v)),weak,crit:c}}
function hit(B,a,d,v,{el='butsu',ev,weak=0,crit=0,q,...x}){if(d.hp<=0)return;d.hp-=v;if(B.king&&d.side)d.hp=Math.max(1,d.hp);if(!d.side)B.stat.took+=v;ev.push({t:'dmg',from:a,to:d,n:v,el,weak,crit,q,...x});if(d.st.sleep&&v>0){delete d.st.sleep;ev.push({t:'stoff',to:d,k:'sleep'})}if(d.hp<=0){d.hp=0;dead(B,d,ev)}else if(d.boss&&!d.ph&&d.hp<d.max*.5){d.ph=1;d.poise=d.pmax;ev.push({t:'phase',to:d});B.plan.set(d,plan(B,d))}}
function dead(B,d,ev){ev.push({t:'die',to:d});d.st={};if(d.side){const F=d.F,L=d.lv;B.xp+=Math.round((8+L*5.2)*(d.boss?7:(F.x[0]+F.x[1])/2));B.gold+=Math.round((6+L*3.2)*(d.boss?8:.8+.5*B.r()));if(F.drop&&B.r()<.3)B.drops.push(F.drop);for(const u of alive(B.us))if(u.c.kmp)u.mp=Math.min(u.mpMax,u.mp+u.c.kmp);
  if(has(B.run,'h3')&&!d.pop){d.pop=1;const L2=alive(B.fs);if(L2.length){ev.push({t:'pop',to:d});for(const f of L2)hit(B,null,f,Math.round(Math.min(d.max*.28,f.max*.25)),{el:'hi',ev})}}}
 else if(d.m.up1){d.m.up1=0;d.hp=Math.round(d.max*.35);ev.push({t:'nanori',to:d})}}
function brk(B,d,ev){if(d.brk||d.hp<=0)return;d.brk=1;d.poise=0;d.t+=100/spd(d)*.35;ev.push({t:'brk',to:d});addRes(B,10);if(d.side&&has(B.run,'k4'))for(const f of alive(B.fs))if(f!==d)f.t+=100/spd(f)*.5;if(d.side)B.plan.set(d,plan(B,d))}
function hurtPoise(B,d,n,ev){if(!d.side||d.brk||d.hp<=0||n<=0)return;d.poise-=n;ev.push({t:'poise',to:d,n:Math.max(0,d.poise)});if(d.poise<=0)brk(B,d,ev)}
export function addRes(B,n){B.res=cl(B.res+n*(1+Math.max(0,...B.us.map(u=>u.c.res||0)))*(has(B.run,'u3')?2:1),0,100)}
export const resMax=B=>trio(B.run,'uta')?50:100
function heal(B,u,n,ev){if(u.hp<=0||n<=0)return;const a=Math.min(u.max-u.hp,Math.round(n));u.hp+=a;ev.push({t:'heal',to:u,n:a})}
const NG=['burn','poison','sleep','blind','slow','hush']
function stat(B,a,d,[k,p],ev,scale=1){if(d.hp<=0)return;let q=p*scale;if(d.boss){if(k==='sleep')return;q*=.6}if(d.side&&d.im?.[k])q*=.4;if(B.r()>q)return;const n={wet:4,burn:3,poison:4,sleep:2,blind:3,slow:3,hush:3}[k]??3;if(k==='wet'&&d.st.burn&&d.st.burn<90)delete d.st.burn;d.st[k]=Math.max(d.st[k]||0,d.boss&&k!=='wet'?Math.min(n,2):n);if(d.side){d.im=d.im||{};d.im[k]=1}ev.push({t:'st',to:d,k});if(d.side&&(k==='hush'||k==='sleep'))B.plan.set(d,plan(B,d))}
const buff=(d,[k,n],ev)=>{if(d.hp<=0)return;d.st[k]=n+1;ev.push({t:'st',to:d,k,good:1})}
// 魔法・巻貝・和音の中身。tg＝敵1体（全員の時は使わない）
function cast(B,u,c,tg,Q,ev,k=1){const T=c.all&&c.pow?alive(B.fs):[tg&&tg.hp>0?tg:alive(B.fs)[0]].filter(Boolean),n=(c.hits||1)*(trio(B.run,'hi')&&c.el==='hi'?2:1);
 if(c.pow)for(let h=0;h<n;h++)for(const d of T){if(d.hp<=0)continue;const q=Q[Math.min(h,Q.length-1)]??1,x=calc(B,u,d,c.pow*k*(c.wetx&&d.st.wet?1.2:1),{ty:'m',el:c.el,q});hit(B,u,d,x.v,{el:c.el,ev,h,q,weak:x.weak,crit:x.crit,fx:c.fx});if(k===1||h===0)hurtPoise(B,d,(c.poise||0)+(x.weak>0?1:0)+(q===2?1:0),ev);if(c.st&&h===0)stat(B,u,d,c.st,ev,k)}
 const A=c.all||c.all2?B.us:[u];if(c.wake)for(const a of B.us)if(a.hp<=0){a.hp=Math.round(a.max*c.wake*k);a.t=100/spd(a);ev.push({t:'wake',to:a})}
 if(c.heal)for(const a of A)heal(B,a,pw(u.mag*1.55,u.mag*.35)*c.heal*k,ev);if(c.cure)for(const a of A)for(const s of NG)if(a.st[s]){delete a.st[s];ev.push({t:'stoff',to:a,k:s})}if(c.buff)for(const a of A)buff(a,c.buff,ev)}
// ---- 味方の番。cmd={k:'atk'|'skill'|'solo'|'chord'|'item'|'guard'|'gasso'|'flee', id, tg, snd}　Q＝打つ間の出来（0〜2）
export const beatsOf=(u,cmd)=>cmd.k==='atk'?[u.id==='luna'?.42:u.id==='gald'?.62:.52]:cmd.k==='skill'?(SKILL[cmd.id].beats||(SKILL[cmd.id].pow?SKILL[cmd.id].pow.map((_,i)=>.55+i*.3):[])):cmd.k==='solo'||cmd.k==='chord'?[.8]:cmd.k==='gasso'?[.6,1.2,1.44,2.04,2.64,2.88]:[]
export function act(B,u,cmd,Q=[]){const ev=[],E=alive(B.fs),tg=cmd.tg&&cmd.tg.hp>0?cmd.tg:E[0];let co=1;u.guard=0;const strike=(d,pow,o,q,h)=>{if(!d||d.hp<=0)return;const x=calc(B,u,d,pow*(d.brk&&o.brk?o.brk:1),{el:o.el||'butsu',q,crit:o.crit||0});if(u.st.blind&&B.r()<.4){ev.push({t:'miss',from:u,to:d,h});return}hit(B,u,d,x.v,{el:o.el||'butsu',ev,h,q,weak:x.weak,crit:x.crit});hurtPoise(B,d,(h===0?o.poise||0:0)+(q===2?1:0)+(x.weak>0?1:0)+(o.base??0),ev);if(q===2){addRes(B,2);if(has(B.run,'k2')&&d.hp>0)hit(B,u,d,Math.max(1,Math.round(x.v*.5)),{el:'kane',ev,h,yoin:1})}if(o.st&&h===0)stat(B,u,d,o.st,ev)};
 if(cmd.k==='atk')strike(tg,1,{base:1},Q[0]??1,0);
 else if(cmd.k==='guard'){u.guard=1;u.mp=Math.min(u.mpMax,u.mp+2+Math.round(u.mpMax*.05));ev.push({t:'guard',to:u});co=.7}
 else if(cmd.k==='gasso'){B.res=0;const q=Q.length?Q.reduce((a,b)=>a+b,0)/12:.5,L=alive(B.us);ev.push({t:'gasso',q});for(let h=0;h<L.length;h++)for(const d of alive(B.fs)){const x=calc(B,L[h],d,.62+.75*q,{ty:L[h].mag>L[h].atk?'m':'p',q:1});hit(B,L[h],d,x.v,{ev,h,el:'butsu',gas:1});if(h===0)hurtPoise(B,d,2+Math.round(4*q),ev)}for(const a of L)heal(B,a,a.max*.12*(1+q),ev)}
 else if(cmd.k==='solo'||cmd.k==='chord'){const c=cmd.k==='solo'?SOLO[cmd.id]:CHORD[cmd.id];u.mp-=cost(u,c.mp);cast(B,u,c,tg,Q.length?Q:[1],ev);if(has(B.run,'u2'))u.echo={def:c,tg}}
 else if(cmd.k==='item'){useItem(B,u,cmd.item,cmd.tg||u,ev);co=.75}
 else if(cmd.k==='flee'){const ok=cmd.sure||u.c.flee||B.us.some(a=>a.c.flee)||has(B.run,'a3')||(!E.some(f=>f.boss)&&B.r()<.55);if(ok&&!E.some(f=>f.boss)){B.over='flee';ev.push({t:'flee',ok:1})}else ev.push({t:'flee',ok:0})}
 else{const s=SKILL[cmd.id];u.mp-=cost(u,s.mp);
  if(s.k==='listen'){const d=tg;d.known=1;addRes(B,12);hurtPoise(B,d,1,ev);ev.push({t:'listen',to:d});co=.6}
  else if(s.k==='ally'){const T=s.all?B.us:[cmd.tg&&!cmd.tg.side?cmd.tg:u];for(const a of T){if(s.wake&&a.hp<=0){a.hp=Math.round(a.max*s.wake);a.t=100/spd(a);ev.push({t:'wake',to:a})}else if(s.heal)heal(B,a,pw(u.mag*1.55,u.mag*.35)*s.heal,ev);if(s.cure)for(const k of NG)if(a.st[k]){delete a.st[k];ev.push({t:'stoff',to:a,k})}if(s.buff)buff(a,s.buff,ev)}}
  else s.pow.forEach((p,h)=>{const q=Q[h]??1;for(const d of s.all?alive(B.fs):[s.rand?B.r.pick(alive(B.fs).length?alive(B.fs):[tg]):tg.hp>0?tg:alive(B.fs)[0]])strike(d,p,s,q,h);if(s.steal&&h===0){B.gold+=Math.round(4+u.lv*2.5);if(B.r()<.5&&tg.F.drop)B.drops.push(tg.F.drop);ev.push({t:'steal',to:tg})}})}
 B.acts++;tickEnd(B,u,ev,co);if(trio(B.run,'kaze')&&B.acts%3===0&&!B.over){u.t=0;ev.push({t:'again',to:u})}check(B);return ev}
function useItem(B,u,it,tg,ev){if(it.wake&&tg.hp<=0){tg.hp=Math.round(tg.max*it.wake);tg.t=100/spd(tg);ev.push({t:'wake',to:tg})}if(it.heal)heal(B,tg,it.heal,ev);if(it.mp&&tg.hp>0){const a=Math.min(it.mp,tg.mpMax-tg.mp);tg.mp+=a;ev.push({t:'mp',to:tg,n:a})}}
const check=B=>{if(!B.over){if(!alive(B.fs).length)B.over='win';else if(!alive(B.us).length)B.over='lose'}}
// ---- 敵の番。はじめから次の技を決めておく（「聞く」と水かがみで見える）
export function plan(B,f){const L=f.F.mv.filter(m=>!(m.ph&&!f.ph)&&!(f.st.hush&&m.ty==='m')&&!(m.healAlly&&!alive(B.fs).some(x=>x.hp<x.max*.6))&&!(m.self&&f.st.atk)),P=L.length?L:[f.F.mv.find(m=>m.b.length&&m.ty==='p')||{n:'体当たり',pow:.7,b:[.8],ty:'p',tg:1,cue:'swing',an:'lunge'}];let w=P.reduce((s,m)=>s+(m.w??1),0)*B.r();for(const m of P)if((w-=m.w??1)<=0)return m;return P[P.length-1]}
export function target(B,f,m){const L=alive(B.us);if(m.tg===9)return L;const w=L.map(u=>u.guard?1.7:u.id==='gald'?1.35:u.id==='seri'?.8:1);let x=w.reduce((a,b)=>a+b,0)*B.r();for(let i=0;i<L.length;i++)if((x-=w[i])<=0)return[L[i]];return[L[0]]}
// Q＝受けの出来（打つ秒ごとに 0〜2）
export function foeAct(B,f,m,T,Q=[]){const ev=[];
 if(!m.b.length){if(m.self)for(const x of m.ally?alive(B.fs):[f])buff(x,m.self,ev);if(m.healAlly){const x=alive(B.fs).reduce((a,b)=>b.hp/b.max<a.hp/a.max?b:a);heal(B,x,x.max*m.healAlly*(x.boss?.2:1),ev)}}
 else m.b.forEach((_,h)=>{const q=Q[h]??0;for(const d of T){if(d.hp<=0)continue;if(f.st.blind&&B.r()<.5){ev.push({t:'miss',from:f,to:d,h});continue}const pow=(m.pm&&h>0?m.pm:m.pow),x=calc(B,f,d,pow,{ty:m.ty,el:m.el||'butsu'});let v=q===2?0:q===1?x.v*.42:x.v*(has(B.run,'m1')?.7:1);v=Math.round(v);
   if(q===2){ev.push({t:'par',from:f,to:d,h});if(has(B.run,'k1'))hit(B,d,f,Math.max(1,Math.round(Math.min(x.v*.9,d.atk*1.6))),{el:'kane',ev,h,back:1});if(has(B.run,'u1'))for(const a of alive(B.us))heal(B,a,a.max*.04,ev);if(has(B.run,'a2'))d.t=Math.min(d.t,.01)}
   else{hit(B,f,d,Math.max(1,v),{el:m.el||'butsu',ev,h,q});if(m.drain&&q<1)heal(B,f,v*m.drain,ev);if(m.st&&h===m.b.length-1)stat(B,f,d,m.st,ev,q===1?.35:1)}}
  if(q===2){B.stat.par++;addRes(B,8);hurtPoise(B,f,m.ty==='p'?1:.5,ev)}else if(q===1){B.stat.good++;addRes(B,3)}else{B.stat.miss++;addRes(B,1)}
  if(B.king&&q>=1&&B.king.n<6&&h===m.b.length-1){B.king.n++;ev.push({t:'kaesu',n:B.king.n})}});
 tickEnd(B,f,ev);B.plan.set(f,plan(B,f));check(B);if(B.king&&(B.king.n>=6||B.fs[0].hp<=1)&&!B.over)B.over='king';return ev}
// 終わりの後始末：体力と息を本人へもどす
export function settle(B){for(const u of B.us){u.m.hp=u.hp;u.m.mp=u.mp}if(B.run&&has(B.run,'u3'))B.run.res=B.res;return{xp:B.xp,gold:B.gold,drops:B.drops}}
