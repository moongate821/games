/* トランプの規則とCPU（画面に依存しない）。大貧民・七並べ・ババ抜き・神経衰弱。席は 0=あなた、1〜3=CPU、手番は 0→1→2→3。
   Node でも読めるように module.exports にも出す（tools/test_cards.cjs）。 */
(function(root){'use strict';
 const SUIT='♠♥♦♣',RANK=['','A','2','3','4','5','6','7','8','9','10','J','Q','K'],N=4,SEATS=[0,1,2,3];
 function makeRng(seed){if(seed==null)return Math.random;let s=(seed>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
 function newDeck(joker,maxRank=13){const d=[];for(let s=0;s<4;s++)for(let r=1;r<=maxRank;r++)d.push({s,r,id:'SHDC'[s]+r});if(joker)d.push({s:4,r:0,id:'JK',joker:true});return d;}
 function shuffle(a,R){for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 function deal(d){const h=SEATS.map(()=>[]);d.forEach((c,i)=>h[i%N].push(c));return h;}
 const label=c=>c.joker?'JOKER':SUIT[c.s]+RANK[c.r];
 const isRed=c=>c.s===1||c.s===2;
 const pick=(a,R)=>a[Math.floor(R()*a.length)];
 const nextSeat=(p,ok)=>{for(let i=1;i<=N;i++){const q=(p+i)%N;if(ok(q))return q;}return -1;};

 /* ================= 大貧民 ================= */
 const DF={};
 // 3が最弱、2が最強、ジョーカーはさらに上。革命中は逆転（ジョーカー単体は常に最強）。
 DF.strength=c=>c.joker?14:(c.r<=2?c.r+11:c.r-2);
 const rs=r=>r<=2?r+11:r-2;
 DF.sortHand=h=>h.sort((a,b)=>DF.strength(a)-DF.strength(b)||a.s-b.s);
 DF.describe=cards=>{
  if(!cards.length||cards.length>4)return null;
  const jk=cards.filter(c=>c.joker),n=cards.filter(c=>!c.joker);
  if(jk.length>1)return null;
  if(!n.length)return{rank:0,count:1,jokerOnly:true,cards};
  if(n.some(c=>c.r!==n[0].r))return null;
  return{rank:n[0].r,count:cards.length,jokerOnly:false,cards,spade3:cards.length===1&&n[0].r===3&&n[0].s===0};
 };
 DF.value=(play,rev)=>play.jokerOnly?100:(rev?14-rs(play.rank):rs(play.rank));
 DF.beats=(play,field,rev)=>{
  if(!field)return true;
  if(play.count!==field.count)return false;
  if(field.jokerOnly)return!!play.spade3;
  if(play.jokerOnly)return true;
  return DF.value(play,rev)>DF.value(field,rev);
 };
 DF.TITLES=['大富豪','富豪','貧民','大貧民'];
 DF.create=(o={})=>{const st={game:'daifugo',R:o.rng||Math.random,rounds:o.rounds||3,round:0,scores:[0,0,0,0],history:[],events:[]};DF.startRound(st);return st;};
 const strongest=(h,n)=>[...h].sort((a,b)=>DF.strength(b)-DF.strength(a)).slice(0,n);
 const weakest=(h,n)=>[...h].sort((a,b)=>DF.strength(a)-DF.strength(b)).slice(0,n);
 function move(st,from,to,cards){const ids=cards.map(c=>c.id);st.hands[from]=st.hands[from].filter(c=>!ids.includes(c.id));st.hands[to].push(...cards);DF.sortHand(st.hands[to]);st.events.push({type:'exchange',from,to,cards:[...cards]});}
 DF.startRound=st=>{
  st.round++;st.hands=deal(shuffle(newDeck(true),st.R));st.hands.forEach(DF.sortHand);
  st.field=null;st.lastBy=null;st.passed=[false,false,false,false];st.finished=[];st.revolution=false;st.phase='play';st.exchange=null;st.queue=[];
  st.events.push({type:'round',round:st.round});
  const prev=st.history[st.history.length-1];
  if(prev){
   const [rich,fugo,hin,poor]=prev;
   move(st,poor,rich,strongest(st.hands[poor],2));move(st,hin,fugo,strongest(st.hands[hin],1));
   st.queue=[{from:rich,to:poor,n:2},{from:fugo,to:hin,n:1}];
   st.turn=poor;DF.runQueue(st);
  }else st.turn=st.hands.findIndex(h=>h.some(c=>c.s===2&&c.r===3));
 };
 // 上位の人が渡す番。CPUは弱いカードを自動で渡し、あなたの番なら phase='exchange' で待つ。
 DF.runQueue=st=>{
  while(st.queue.length){
   const q=st.queue[0];
   if(q.from===0){st.phase='exchange';st.exchange=q;return;}
   move(st,q.from,q.to,weakest(st.hands[q.from],q.n));st.queue.shift();
  }
  st.phase='play';st.exchange=null;
 };
 DF.give=(st,p,ids)=>{
  if(st.phase!=='exchange'||st.exchange.from!==p||ids.length!==st.exchange.n||new Set(ids).size!==ids.length)return false;
  const cards=ids.map(id=>st.hands[p].find(c=>c.id===id));if(cards.some(c=>!c))return false;
  move(st,p,st.exchange.to,cards);st.queue.shift();DF.runQueue(st);return true;
 };
 const dfActive=st=>SEATS.filter(p=>!st.finished.includes(p));
 const dfNext=(st,p)=>nextSeat(p,q=>!st.finished.includes(q)&&!st.passed[q]);
 function dfClear(st,leader){st.field=null;st.passed=[false,false,false,false];st.events.push({type:'clear'});st.turn=st.finished.includes(leader)?dfNext(st,leader):leader;}
 function dfAdvance(st,p){
  const others=dfActive(st).filter(q=>q!==st.lastBy&&!st.passed[q]);
  if(st.field&&!others.length){dfClear(st,st.lastBy);return;}
  st.turn=dfNext(st,p);
 }
 function dfCheckEnd(st){
  const act=dfActive(st);if(act.length>1)return;
  st.finished.push(...act);const order=[...st.finished];
  order.forEach((p,i)=>st.scores[p]+=[3,2,1,0][i]);st.history.push(order);
  st.phase=st.round<st.rounds?'roundEnd':'gameEnd';st.turn=-1;st.events.push({type:'roundEnd',order});
 }
 DF.options=(st,p)=>{
  const hand=st.hands[p],jk=hand.find(c=>c.joker),by={},out=[];
  hand.filter(c=>!c.joker).forEach(c=>(by[c.r]=by[c.r]||[]).push(c));
  for(const r in by){const cs=by[r].sort((a,b)=>a.s-b.s);for(let c=1;c<=cs.length;c++){out.push(DF.describe(cs.slice(0,c)));if(jk&&c<4)out.push(DF.describe([...cs.slice(0,c),jk]));}}
  if(jk)out.push(DF.describe([jk]));
  return out.filter(o=>o&&DF.beats(o,st.field,st.revolution));
 };
 DF.play=(st,p,ids)=>{
  if(st.phase!=='play'||st.turn!==p||!ids.length||new Set(ids).size!==ids.length)return false;
  const cards=ids.map(id=>st.hands[p].find(c=>c.id===id));if(cards.some(c=>!c))return false;
  const play=DF.describe(cards);if(!play||!DF.beats(play,st.field,st.revolution))return false;
  st.hands[p]=st.hands[p].filter(c=>!ids.includes(c.id));
  const ev={type:'play',p,cards,count:play.count};let clear=false;
  if(play.count===4){st.revolution=!st.revolution;ev.revolution=st.revolution?'on':'off';}
  if(!play.jokerOnly&&play.rank===8){clear=true;ev.eight=true;}
  if(st.field&&st.field.jokerOnly&&play.spade3){clear=true;ev.spade3=true;}
  st.field={...play,by:p};st.lastBy=p;
  if(!st.hands[p].length){st.finished.push(p);ev.out=st.finished.length;}
  st.events.push(ev);
  if(clear)dfClear(st,p);else dfAdvance(st,p);
  dfCheckEnd(st);return true;
 };
 DF.pass=(st,p)=>{if(st.phase!=='play'||st.turn!==p||!st.field)return false;st.passed[p]=true;st.events.push({type:'pass',p});dfAdvance(st,p);return true;};
 DF.nextRound=st=>{if(st.phase!=='roundEnd')return false;DF.startRound(st);return true;};
 DF.ranking=st=>SEATS.slice().sort((a,b)=>st.scores[b]-st.scores[a]||st.history.at(-1).indexOf(a)-st.history.at(-1).indexOf(b));
 // CPU：弱い組から出す。組を崩す・ジョーカーや2を早く使うのは避ける。上がれるなら上がる。守り型は強い場で温存しがち。
 DF.ai=(st,p,style='balanced')=>{
  if(st.phase==='exchange')return{type:'give',ids:weakest(st.hands[p],st.exchange.n).map(c=>c.id)};
  const opts=DF.options(st,p),hand=st.hands[p];
  if(!opts.length)return{type:'pass'};
  const win=opts.find(o=>o.count===hand.length);if(win)return{type:'play',ids:win.cards.map(c=>c.id)};
  const size=r=>hand.filter(c=>!c.joker&&c.r===r).length,lead=!st.field;
  const avg=hand.filter(c=>!c.joker).reduce((a,c)=>a+rs(c.r),0)/Math.max(1,hand.filter(c=>!c.joker).length);
  const score=o=>{
   let v=DF.value(o,st.revolution);
   if(o.jokerOnly)v+=hand.length>3?30:0;
   else if(o.cards.some(c=>c.joker))v+=hand.length>4?10:2;
   if(!o.jokerOnly&&size(o.rank)>o.count)v+=5;
   if(lead)v-=o.count*1.6;
   if(o.count===4&&!st.revolution&&avg<7)v-=40;
   if(!o.jokerOnly&&o.rank===8&&hand.length<=5)v-=6;
   return v+st.R()*.5;
  };
  const best=opts.reduce((a,b)=>score(a)<=score(b)?a:b);
  if(!lead&&hand.length>4){
   const strong=DF.value(best,st.revolution)>=11||best.jokerOnly||best.cards.some(c=>c.joker);
   const keep={defense:.75,balanced:.5,fast:.3,attack:.15}[style]??.5;
   if(strong&&st.R()<keep)return{type:'pass'};
  }
  return{type:'play',ids:best.cards.map(c=>c.id)};
 };

 /* ================= 七並べ ================= */
 const SV={MAX_PASS:3};
 SV.create=(o={})=>{
  const R=o.rng||Math.random,hands=deal(shuffle(newDeck(false),R));
  const placed=[0,1,2,3].map(()=>Array(14).fill(false)),st={game:'sevens',R,hands,placed,passes:[0,0,0,0],finished:[],busted:[],phase:'play',events:[]};
  const starter=hands.findIndex(h=>h.some(c=>c.s===2&&c.r===7));
  hands.forEach((h,p)=>{h.filter(c=>c.r===7).forEach(c=>placed[c.s][7]=true);hands[p]=h.filter(c=>c.r!==7).sort((a,b)=>a.s-b.s||a.r-b.r);});
  st.events.push({type:'sevens'});st.turn=starter;
  if(!hands[starter].length)svDone(st,starter);
  return st;
 };
 SV.playable=(st,c)=>{const row=st.placed[c.s];if(row[c.r])return false;if(c.r<7){for(let k=c.r+1;k<=7;k++)if(!row[k])return false;return true;}for(let k=7;k<c.r;k++)if(!row[k])return false;return true;};
 SV.options=(st,p)=>st.hands[p].filter(c=>SV.playable(st,c));
 const svActive=st=>SEATS.filter(p=>!st.finished.includes(p)&&!st.busted.includes(p));
 function svDone(st,p){if(!st.hands[p].length&&!st.finished.includes(p)){st.finished.push(p);st.events.push({type:'out',p,place:st.finished.length});}}
 function svNext(st,p){
  const act=svActive(st);
  if(act.length<=1){st.finished.push(...act);st.phase='gameEnd';st.turn=-1;st.events.push({type:'gameEnd',order:SV.ranking(st)});return;}
  st.turn=nextSeat(p,q=>act.includes(q));
 }
 SV.play=(st,p,id)=>{
  if(st.phase!=='play'||st.turn!==p)return false;const c=st.hands[p].find(x=>x.id===id);if(!c||!SV.playable(st,c))return false;
  st.placed[c.s][c.r]=true;st.hands[p]=st.hands[p].filter(x=>x!==c);st.events.push({type:'play',p,card:c});svDone(st,p);svNext(st,p);return true;
 };
 SV.pass=(st,p)=>{
  if(st.phase!=='play'||st.turn!==p)return false;
  st.passes[p]++;
  if(st.passes[p]>SV.MAX_PASS){const cards=st.hands[p];cards.forEach(c=>st.placed[c.s][c.r]=true);st.hands[p]=[];st.busted.push(p);st.events.push({type:'bust',p,cards});}
  else st.events.push({type:'pass',p,left:SV.MAX_PASS-st.passes[p]});
  svNext(st,p);return true;
 };
 SV.ranking=st=>[...st.finished,...[...st.busted].reverse()];
 // CPU：自分の先の札につながる札を優先。守り型・攻め型は、他人の道を開くだけの札しかない時にパスで止めることがある。
 SV.ai=(st,p,style='balanced')=>{
  const opts=SV.options(st,p),hand=st.hands[p];
  if(!opts.length)return{type:'pass'};
  const gain=c=>hand.filter(x=>x.s===c.s&&(c.r<7?x.r<c.r:x.r>c.r)).length;
  const scored=opts.map(c=>({c,v:gain(c)*2+(c.r===1||c.r===13?1:0)+st.R()*.5}));
  const best=scored.reduce((a,b)=>a.v>=b.v?a:b);
  const block={defense:.3,attack:.2,balanced:.12,fast:.05}[style]??.12;
  if(best.v<1&&st.passes[p]<SV.MAX_PASS-1&&hand.length>2&&st.R()<block)return{type:'pass'};
  return{type:'play',id:best.c.id};
 };

 /* ================= ババ抜き ================= */
 const OM={};
 function omPairs(h){const by={},keep=[],gone=[];h.forEach(c=>{if(c.joker){keep.push(c);return;}(by[c.r]=by[c.r]||[]).push(c);});for(const r in by){const cs=by[r];while(cs.length>=2)gone.push(cs.shift(),cs.shift());keep.push(...cs);}return{keep,gone};}
 OM.sortHand=h=>h.sort((a,b)=>(a.joker?99:a.r)-(b.joker?99:b.r)||a.s-b.s);
 OM.create=(o={})=>{
  const R=o.rng||Math.random,st={game:'oldmaid',R,hands:deal(shuffle(newDeck(true),R)),finished:[],phase:'play',events:[]};
  st.hands=st.hands.map((h,p)=>{const {keep,gone}=omPairs(h);st.events.push({type:'discard',p,cards:gone});return p===0?OM.sortHand(keep):shuffle(keep,R);});
  st.hands.forEach((h,p)=>{if(!h.length)st.finished.push(p);});
  st.turn=Math.floor(R()*N);if(st.finished.includes(st.turn))st.turn=nextSeat(st.turn,q=>!st.finished.includes(q));
  omEnd(st);return st;
 };
 const omActive=st=>SEATS.filter(p=>!st.finished.includes(p));
 OM.target=(st,p)=>nextSeat(p,q=>!st.finished.includes(q));
 function omEnd(st){const act=omActive(st);if(act.length<=1){st.finished.push(...act);st.phase='gameEnd';st.turn=-1;st.loser=act[0]??-1;st.events.push({type:'gameEnd',order:[...st.finished]});return true;}return false;}
 OM.draw=(st,p,index)=>{
  if(st.phase!=='play'||st.turn!==p)return false;const q=OM.target(st,p),from=st.hands[q];
  if(q<0||!Number.isInteger(index)||index<0||index>=from.length)return false;
  const [card]=from.splice(index,1),mine=st.hands[p],twin=card.joker?null:mine.find(c=>!c.joker&&c.r===card.r);
  const ev={type:'draw',p,q,card,pair:!!twin};
  if(twin){st.hands[p]=mine.filter(c=>c!==twin);ev.discard=[card,twin];}else mine.push(card);
  if(p===0)OM.sortHand(st.hands[0]);else shuffle(st.hands[p],st.R);
  if(q!==0)shuffle(st.hands[q],st.R);
  st.events.push(ev);
  for(const x of [q,p])if(!st.hands[x].length&&!st.finished.includes(x)){st.finished.push(x);st.events.push({type:'out',p:x,place:st.finished.length});}
  if(!omEnd(st))st.turn=nextSeat(p,x=>!st.finished.includes(x));
  return true;
 };
 OM.ranking=st=>[...st.finished];
 OM.ai=(st,p)=>({type:'draw',index:Math.floor(st.R()*st.hands[OM.target(st,p)].length)});

 /* ================= 神経衰弱 ================= */
 // 36枚（A〜9の4スート）。同じ数字の2枚をそろえたら取って続けて引く。CPUは性格ごとの記憶力で見た札を覚える。
 const CN={MEMORY:{defense:.85,balanced:.7,attack:.55,fast:.5}};
 CN.create=(o={})=>{
  const R=o.rng||Math.random,cards=shuffle(newDeck(false,9),R),mem=o.memory||[0,.7,.7,.7];
  return{game:'memory',R,cards,taken:cards.map(()=>-1),pairs:[0,0,0,0],flipped:[],settle:null,turn:Math.floor(R()*N),phase:'play',mem,known:SEATS.map(()=>({})),events:[]};
 };
 const cnOpen=st=>st.cards.map((_,i)=>i).filter(i=>st.taken[i]<0);
 CN.flip=(st,p,pos)=>{
  if(st.phase!=='play'||st.turn!==p||st.settle||st.taken[pos]!==-1||st.flipped.includes(pos)||!st.cards[pos])return false;
  st.flipped.push(pos);const c=st.cards[pos];
  SEATS.forEach(q=>{if(q!==0&&(q===p||st.R()<st.mem[q]))st.known[q][pos]=c.r;});
  st.events.push({type:'flip',p,pos,card:c});
  if(st.flipped.length===2){const [a,b]=st.flipped;st.settle={match:st.cards[a].r===st.cards[b].r,positions:[a,b]};}
  return true;
 };
 CN.resolve=st=>{
  if(!st.settle)return false;const {match,positions}=st.settle,p=st.turn;
  if(match){positions.forEach(i=>{st.taken[i]=p;SEATS.forEach(q=>delete st.known[q][i]);});st.pairs[p]++;st.events.push({type:'match',p,positions});}
  else{st.events.push({type:'miss',p,positions});st.turn=(p+1)%N;}
  st.flipped=[];st.settle=null;
  if(!cnOpen(st).length){st.phase='gameEnd';st.turn=-1;st.events.push({type:'gameEnd',order:CN.ranking(st)});}
  return true;
 };
 CN.ranking=st=>SEATS.slice().sort((a,b)=>st.pairs[b]-st.pairs[a]||a-b);
 CN.ai=(st,p)=>{
  const open=cnOpen(st).filter(i=>!st.flipped.includes(i)),k=st.known[p],seen=open.filter(i=>k[i]!==undefined),unseen=open.filter(i=>k[i]===undefined);
  if(!st.flipped.length){
   for(const a of seen)for(const b of seen)if(a<b&&k[a]===k[b])return{type:'flip',pos:a};
   return{type:'flip',pos:pick(unseen.length?unseen:open,st.R)};
  }
  const r=st.cards[st.flipped[0]].r,mate=seen.find(i=>k[i]===r);
  if(mate!==undefined)return{type:'flip',pos:mate};
  return{type:'flip',pos:pick(unseen.length?unseen:open,st.R)};
 };

 const api={SUIT,RANK,label,isRed,makeRng,newDeck,shuffle,daifugo:DF,sevens:SV,oldmaid:OM,memory:CN};
 root.CardGames=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
