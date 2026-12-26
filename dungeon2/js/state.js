// 進みと持ち物（絵なし）。保存・潜る・宝・出来事・街・奈落の底・きょうの井戸
import {VOW,SK,LAYER,ITEM,FOOD,CHARM,CARD,EVENT,OMOSI,OTO,FOE,DIFF} from './data.js'
import {rng,newHero,full,stats,gainXp,has,trio} from './rules.js'
import * as F_ from './floor.js'
export const KEY='dx2_hozon',VER=1
export const newGame=(name='リト',dif=1)=>({v:VER,name,dif,party:[newHero('rito'),newHero('luna')],gold:60,bag:{yaku:3,hari:2,ishi:5,abura:1},food:{},charms:[],snd:[],top:1,back:0,scene:{},omoi:[],nikki:[],oto:[],foe:{},card:{},ev:{},end:0,omosi:0,omosiMax:0,best:{},day:{},num:{step:0,war:0,par:0,down:0,floor:0,time:0,die:0,clear:0},run:null,opt:null})
export const save=(S,k=KEY)=>{try{const f=S.run?.F;const c=JSON.stringify({...S,run:S.run?{...S.run,F:undefined}:null});localStorage.setItem(k,c);if(f)S.run.F=f;return true}catch{return false}}
export const load=(k=KEY)=>{try{const s=JSON.parse(localStorage.getItem(k));return s&&s.v===VER?s:null}catch{return null}}
export const wipe=(k=KEY)=>localStorage.removeItem(k)
// ---- 持ち物
export const give=(S,k,n=1)=>{S.bag[k]=Math.min(99,(S.bag[k]||0)+n)}
export const take=(S,k,n=1)=>{if((S.bag[k]||0)<n)return false;S.bag[k]-=n;return true}
export const giveFood=(S,k,n=1)=>{S.food[k]=Math.min(9,(S.food[k]||0)+n)}
export const perk=(S,n)=>S.back>=n
export const om=S=>S.run?.om||0
export const healK=S=>om(S)>=4?.7:1
export const party=S=>S.run?.party||S.party
export const upCost=l=>Math.round(40+l*l*34+l*46)
export const upMax=S=>Math.min(12,2+S.back+(perk(S,3)?2:0)+(S.end?2:0))
export const goods=S=>Object.keys(ITEM).filter(k=>(ITEM[k].from||0)<=S.top)
// ---- 潜る。mode：'story'（層へ）/'abyss'（奈落の底）/'daily'（きょうの井戸）
export const today=()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()}
const hash=n=>{let x=n|0;x=Math.imul(x^x>>>16,0x45d9f3b);x=Math.imul(x^x>>>16,0x45d9f3b);return(x^x>>>16)>>>0}
export function startRun(S,mode,layer=1,seed){const sd=seed??(mode==='daily'?hash(today()):hash(Date.now()&0x7fffffff));S.run={mode,layer,n:0,seed:sd,cards:[],food:null,down:0,res:0,oil:200,vow:(S.vowSel||[]).slice(),trail:mode==='daily'?[]:undefined,om:mode==='abyss'?S.omosi:0,morn:S.morn&&mode==='story'?1:0,score:0,kill:0,par:0,turn:0};S.morn=0;
 if(mode==='daily'){const L=['rito','luna','gald','seri'].map(k=>{const m=newHero(k,14);m.wl=m.al=5;full(m);return m});S.run.party=L;S.run.snd=SK.slice();S.run.bag={yaku:4,yaku2:3,ame:2,ki:2,hari:3,ishi:6,abura:1};S.run.gold=0}
 return S.run}
export const snds=S=>S.run?.snd||S.snd
export const bagOf=S=>S.run?.bag||S.bag
export const DAILY=5
// いまの階の形。n は 0 から
export function plan(S){const R=S.run;if(R.mode==='story')return{layer:R.layer,deep:R.n?'B':'A',lv:LAYER[R.layer].lv+(R.n?1:0),story:1};
 if(R.mode==='daily'){const r=rng(R.seed),L=[1,2,3,4,5,6].sort((a,b)=>r()-.5);return{layer:L[R.n%6],deep:R.n===DAILY-1?'B':'A',lv:15+Math.round(R.n*3.2)}}
 const r=rng(R.seed+Math.floor(R.n/6)*97),L=[1,2,3,4,5,6];for(let i=5;i>0;i--){const j=r.int(i+1);[L[i],L[j]]=[L[j],L[i]]}return{layer:L[R.n%6],deep:R.n%3===2?'B':'A',lv:20+R.n*2}}
// 敵の強さ：物語では元の段、奈落の底では深さで上がる
export const foeLv=(S,k)=>{const R=S.run,p=plan(S);return R.mode==='story'?FOE[k]?FOE[k].lv+(R.n?1:0):undefined:p.lv+((FOE[k]?.lv||p.lv)%3-1)}
export const foeK=S=>(om(S)>=1?1.1:1)*(S.run?.mode==='abyss'?1+S.run.n*.1:1)
export function enter(S,seed){const R=S.run,p=plan(S);const menu={foe:(om(S)>=5?1:0),chest:om(S)>=2?-1:0,mix:R.mode!=='story'?1+rng(R.seed+R.n)().toString().length%6:0};if(S.back>=1&&R.mode==='story'&&R.layer<S.top)menu.chest+=1;
 const F=F_.make({...p,seed:seed??hash(R.seed+R.n*101),menu});F.ear=om(S)>=3?1:0;if(om(S)>=10)for(const f of F.foes){f.s='look';f.tx=F.p.x;f.ty=F.p.y;f.t=99}R.F=F;R.oilK=om(S)>=7?1.5:1;F_.reveal(F,R);return F}
// 階を下りる。傷が少しなおる
export function descend(S){const R=S.run;R.n++;R.down++;S.num.floor++;if(om(S)<9)for(const m of party(S)){const s=stats(m,R);if(m.hp>0)m.hp=Math.min(s.max,Math.round(m.hp+s.max*.25));m.mp=Math.min(s.mpMax,Math.round(m.mp+s.mpMax*.3))}R.oil=Math.min(300,R.oil+60)}
export const lastFloor=S=>S.run.mode==='story'?S.run.n>=1:S.run.mode==='daily'?S.run.n>=DAILY-1:false
export function toTown(S){const R=S.run;S.run=null;for(const m of S.party)full(m);S.num.down++;if(perk(S,1))S.bag.yaku=Math.max(S.bag.yaku||0,3);return R}
// ---- 札。持っている音と同じ札が、少し出やすい
export function draw3(S,r,n=3){const R=S.run,L=Object.keys(CARD).filter(k=>!R.cards.includes(k)),w=k=>1+R.cards.filter(c=>CARD[c].s===CARD[k].s).length*1.1,o=[];while(o.length<n&&L.length){let x=L.reduce((a,k)=>a+w(k),0)*r(),i=0;while(i<L.length-1&&(x-=w(L[i]))>0)i++;o.push(L.splice(i,1)[0])}return o}
// 札は8枚まで。いっぱいの時は、drop の札を手放す
export const CARDMAX=8
export function addCard(S,k,drop){const R=S.run;if(!k)return null;if(R.cards.length>=CARDMAX){const i=R.cards.indexOf(drop);if(i<0)return null;R.cards.splice(i,1)}const a=trio(R,CARD[k].s);R.cards.push(k);S.card[k]=1;return!a&&trio(R,CARD[k].s)?CARD[k].s:null}
// ---- 宝。返すのは [{k,n,t}]
export function chest(S,F,o,r,best){const R=S.run,L=[],lv=F.lv,b=bagOf(S),add=(k,n=1)=>{b[k]=Math.min(99,(b[k]||0)+n);L.push({k:'item',id:k,n})},gold=x=>{const n=Math.round((14+lv*6)*x*(.8+r()*.4));if(R.gold!==undefined)R.gold+=n;else S.gold+=n;L.push({k:'gold',n})};
 const q=r(),free=Object.keys(CHARM).filter(k=>!S.charms.includes(k));
 if(o.rich){gold(1.6);if(free.length&&R.mode!=='daily'){const k=r.pick(free);S.charms.push(k);L.push({k:'charm',id:k})}else L.push({k:'card'})}
 else if(q<.34)gold(1.2);else if(q<.62)add(lv>8&&r()<.6?'yaku2':'yaku',1+r.int(2));else if(q<.74)add(r()<.5?'ame':'ki');else if(q<.86)add(r.pick(['abura','hari','kemuri','ishi']),1+r.int(2));else if(free.length&&R.mode!=='daily'&&r()<.5){const k=r.pick(free);S.charms.push(k);L.push({k:'charm',id:k})}else gold(1.8);
 if(best)add(r.pick(['abura','yaku','hari']));o.gone=1;return L}
// 物をひろう。o.k＝food/oil/stone/coin/fount/oto/omoi/kakera
export function pick(S,F,o){const R=S.run,b=bagOf(S);if(o.k==='food'){giveFood(S,o.f);o.gone=1;return{t:FOOD[o.f].n+'を ひろった',k:'food',id:o.f}}if(o.k==='oil'){R.oil=Math.min(300,R.oil+80);o.gone=1;return{t:'灯の油を 足した',k:'oil'}}if(o.k==='stone'){b.ishi=(b.ishi||0)+o.n;o.gone=1;return{t:'小石を '+o.n+'つ ひろった',k:'stone'}}if(o.k==='coin'){if(R.gold!==undefined)R.gold+=o.n;else S.gold+=o.n;o.gone=1;return{t:o.n+'枚の 銅貨',k:'coin'}}
 if(o.k==='fount'){for(const m of party(S)){const s=stats(m,R);if(m.hp<=0)m.hp=1;m.hp=Math.min(s.max,Math.round(m.hp+s.max*.4*healK(S)));m.mp=Math.min(s.mpMax,Math.round(m.mp+s.mpMax*.4))}o.gone=1;return{t:'わき水を飲んだ。傷と息が もどった',k:'fount'}}
 if(o.k==='oto'){const L=OTO.map((q,i)=>i).filter(i=>OTO[i][2]===o.s&&!S.oto.includes(i));o.gone=1;if(!L.length)return{t:'もう 録った音だ',k:'oto'};const i=L[(F.seed>>>3)%L.length];S.oto.push(i);return{t:'「'+OTO[i][1]+'」を 録った',k:'oto',id:i,fresh:1}}return null}
// ---- 出来事
export function eventDo(S,F,e,side,r){const R=S.run,E=EVENT[e],x=E[side][1],T=[],b=bagOf(S),st=m=>stats(m,R),g=n=>{const v=Math.round((14+F.lv*6)*n);if(R.gold!==undefined)R.gold+=v;else S.gold+=v;T.push('銅貨 '+v+'枚')};let out={T};S.ev[e]=(S.ev[e]||0)|(side==='a'?1:2);
 if(x.gold)g(x.gold);if(x.hp)for(const m of party(S))if(m.hp>0||x.hp>.3){const s=st(m);m.hp=Math.max(1,Math.min(s.max,Math.round(m.hp+s.max*x.hp)))}if(x.hp)T.push(x.hp>0?'傷が なおった':'手が しびれた');if(x.mp){for(const m of party(S)){const s=st(m);m.mp=Math.max(0,Math.min(s.mpMax,Math.round(m.mp+s.mpMax*x.mp)))}T.push(x.mp>0?'息が もどった':'息が 切れた')}
 if(x.item){const n=x.n||1;b[x.item]=Math.max(0,(b[x.item]||0)+n);T.push(ITEM[x.item].n+(n>0?'を '+n+'つ':'を 1つ 置いた'))}if(x.food){const L=Object.keys(FOOD);if(x.food>0){const k=r.pick(L);giveFood(S,k);T.push(FOOD[k].n)}else{const k=L.find(k=>S.food[k]>0);if(k)S.food[k]--;else{const v=Math.min(S.gold,20);S.gold-=v}}}
 if(x.oil){R.oil=Math.max(0,Math.min(300,R.oil+x.oil));T.push(x.oil>0?'油が ふえた':'油が こぼれた')}if(x.res){R.res=Math.min(100,(R.res||0)+x.res);T.push('共鳴が たまった')}if(x.xp){const v=Math.round((12+F.lv*F.lv*.55+F.lv*4)*x.xp);out.up=party(S).map(m=>[m.id,gainXp(m,v)]).filter(q=>q[1].length);T.push('何かが 分かった気がする')}
 if(x.charm){const L=Object.keys(CHARM).filter(k=>!S.charms.includes(k));if(L.length&&R.mode!=='daily'){const k=r.pick(L);S.charms.push(k);T.push(CHARM[k].n)}else g(1.5)}if(x.card)out.card=1;if(x.noise)out.noise=1;if(x.foe)out.foe=1;if(x.trap)out.trap=1;if(x.reveal){F.seen.fill(1);T.push('この階の形が 分かった')}if(x.turn){F.turn+=x.turn;F.spawn-=x.turn}return out}
// ---- 戦いの後
export function afterWar(S,B,F){const R=S.run,P=party(S),k=DIFF[S.dif],vk=vowK(R),g=Math.round(B.gold*(om(S)?1+om(S)*.08:1)*vk);if(R.gold!==undefined)R.gold+=g;else S.gold+=g;const L=P.filter(m=>m.hp>0),x=Math.round(B.xp/Math.max(1,P.length)*1.15*vk);const up=L.map(m=>[m.id,gainXp(m,x)]).filter(q=>q[1].length);for(const m of P)if(m.hp<=0)m.hp=1;for(const f of B.fs)S.foe[f.id]=(S.foe[f.id]||0)+1;for(const d of B.drops)giveFood(S,d);S.num.war++;S.num.par+=B.stat.par;R.par+=B.stat.par;R.kill+=B.fs.length;R.turn+=B.turn;return{xp:x,gold:g,up,drops:B.drops}}
// 罠：いたむ・毒の霧・大きな音
export function trap(S,r){const R=S.run,k=r.int(3);if(k<2)for(const m of party(S)){const s=stats(m,R);if(m.hp>0)m.hp=Math.max(1,Math.round(m.hp-s.max*(k?.12:.2)))}return['針が とび出した','熱い湯気を あびた','けたたましい鈴が 鳴った'][k]+(k===2?'。敵が 来る':'')}
// 主を倒した。戻る音・仲間・次の層
export function bossDown(S,l){const first=S.back<l&&l<=6;S.run.kept=keep(S,l-1);if(first){S.back=l;S.top=Math.min(7,l+1);if(!S.snd.includes(SK[l-1]))S.snd.push(SK[l-1])}return first}
export function join(S,id){if(S.party.some(m=>m.id===id))return;const lv=Math.max(1,Math.round(S.party.reduce((a,m)=>a+m.lv,0)/S.party.length));S.party.push(newHero(id,lv))}
// 点（奈落の底と きょうの井戸）
export const vowK=R=>1+(R?.vow||[]).reduce((a,v)=>a+VOW[v].k-1,0)
export const vowed=(S,v)=>!!S.run?.vow?.includes(v)
const keep=(S,bit)=>{const V=S.vow=S.vow||{},L=[];for(const v of S.run.vow||[]){if(!(V[v]>>bit&1))L.push(v);V[v]=(V[v]||0)|1<<bit}return L}
// きょうの井戸：前の自分より 少ない歩数で 階を終えたか
export function race(S,F){const R=S.run,t=R.mode==='daily'&&S.day.d===today()&&S.day.tr?.[R.n];if(!t||t.length<2)return 0;const d=t.length-1-F.turn;if(d>0)R.over=(R.over||0)+1;return d}
export const score=R=>Math.round((R.n*1000+(R.over||0)*300+R.kill*60+R.par*25+R.cards.length*40-Math.min(900,R.turn))*vowK(R))
export function endRun(S,win){const R=S.run,o={mode:R.mode,n:R.n+(win?1:0),score:score(R)+(win?3000:0),fresh:0};if(R.mode==='abyss'){const b=S.best[R.om]||0;if(o.n>b){S.best[R.om]=o.n;o.fresh=1}o.old=b;if(o.n>=9&&S.omosiMax<=R.om&&R.om<10){S.omosiMax=R.om+1;o.open=S.omosiMax}}else if(R.mode==='daily'){const d=today(),b=S.day.d===d?S.day.s:0,old=S.day.d===d?S.day.tr:undefined;o.old=b;S.day={d,s:Math.max(b,o.score),c:(S.day.d===d?S.day.c:0)+1,t:(S.day.d===d?S.day.t:(S.day.t||0)+1)||1};if(o.score>b){o.fresh=1;S.day.tr=(R.trail||[]).map(a=>String.fromCharCode(...a.map(v=>v+40)))}else S.day.tr=old;if(win)o.kept=keep(S,6)}if(R.mode==='abyss'&&o.n>=9)o.kept=keep(S,7);return o}
// 棚の うまり具合
export function shelf(S){const n=[[S.oto.length,OTO.length],[Object.keys(S.foe).length,Object.keys(FOE).length+7],[Object.keys(S.card).length,Object.keys(CARD).length],[Object.values(S.ev).reduce((a,v)=>a+(v&1)+(v>>1&1),0),EVENT.length*2],[S.charms.length,Object.keys(CHARM).length],[S.nikki.length,12],[Object.values(S.vow||{}).reduce((a,v)=>{while(v){a+=v&1;v>>=1}return a},0),Object.keys(VOW).length*8]];return{n,p:Math.floor(n.reduce((a,[x,y])=>a+Math.min(1,x/y),0)/n.length*100)}}
export {has,trio}
