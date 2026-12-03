/* ポーカー（5枚ドロー・簡易ベット）とブラックジャック。cards.js の後に読み込み、CardGames に足す。チップはゲーム内だけ。 */
(function(root){'use strict';
 const G=root.CardGames;const {newDeck,shuffle}=G;
 const take=(st,n)=>st.deck.splice(0,n);

 /* ================= ポーカー ================= */
 // 参加料（アンティ）→ 1回目の判断（参加10枚／降りる）→ 交換（0〜5枚）→ 2回目の判断（勝負20枚／降りる）→ 役の比べ合い。
 // 賭け金の上乗せ（レイズ）はなし。チップが足りない時は持っている分だけ出して最後まで参加（オールイン）。
 const PK={ANTE:10,BET1:10,BET2:20,HANDS:6,START:200};
 PK.NAMES=['ハイカード','ワンペア','ツーペア','スリーカード','ストレート','フラッシュ','フルハウス','フォーカード','ストレートフラッシュ'];
 const pv=c=>c.r===1?14:c.r;
 PK.evaluate=cards=>{
  const vs=cards.map(pv).sort((a,b)=>b-a),cnt={};vs.forEach(v=>cnt[v]=(cnt[v]||0)+1);
  const groups=Object.entries(cnt).map(([v,n])=>[+v,n]).sort((a,b)=>b[1]-a[1]||b[0]-a[0]);
  const flush=cards.length===5&&cards.every(c=>c.s===cards[0].s);
  const uniq=[...new Set(vs)];let straight=0;
  if(uniq.length===5){if(uniq[0]-uniq[4]===4)straight=uniq[0];else if(uniq.join()==='14,5,4,3,2')straight=5;}
  let cat,key;
  if(straight&&flush){cat=8;key=[straight];}
  else if(groups[0][1]===4){cat=7;key=groups.map(g=>g[0]);}
  else if(groups[0][1]===3&&groups[1]?.[1]===2){cat=6;key=groups.map(g=>g[0]);}
  else if(flush){cat=5;key=vs;}
  else if(straight){cat=4;key=[straight];}
  else if(groups[0][1]===3){cat=3;key=groups.map(g=>g[0]);}
  else if(groups[0][1]===2&&groups[1]?.[1]===2){cat=2;key=groups.map(g=>g[0]);}
  else if(groups[0][1]===2){cat=1;key=groups.map(g=>g[0]);}
  else{cat=0;key=vs;}
  return{cat,key:[cat,...key],name:cat===8&&straight===14?'ロイヤルストレートフラッシュ':PK.NAMES[cat]};
 };
 PK.compare=(a,b)=>{for(let i=0;i<Math.max(a.key.length,b.key.length);i++){const d=(a.key[i]??0)-(b.key[i]??0);if(d)return d;}return 0;};
 PK.create=(o={})=>{const st={game:'poker',R:o.rng||Math.random,hands:[[],[],[],[]],chips:[0,1,2,3].map(()=>PK.START),hand:0,maxHands:o.hands||PK.HANDS,button:3,events:[]};PK.deal(st);return st;};
 const pkLive=st=>[0,1,2,3].filter(p=>st.inHand[p]&&!st.folded[p]);
 function pay(st,p,n){const x=Math.min(n,st.chips[p]);st.chips[p]-=x;st.pot+=x;st.paid[p]+=x;return x;}
 PK.deal=st=>{
  st.hand++;st.button=(st.button+1)%4;st.deck=shuffle(newDeck(false),st.R);st.pot=0;st.paid=[0,0,0,0];st.folded=[false,false,false,false];st.drew=[0,0,0,0];st.result=null;
  st.inHand=st.chips.map(c=>c>0);
  st.hands=[0,1,2,3].map(p=>st.inHand[p]?take(st,5):[]);
  [0,1,2,3].forEach(p=>{if(st.inHand[p])pay(st,p,PK.ANTE);});
  st.events.push({type:'deal',hand:st.hand});
  st.order=[1,2,3,4].map(i=>(st.button+i)%4).filter(p=>st.inHand[p]);
  st.phase='bet1';st.idx=-1;pkAdvance(st);
 };
 function pkAdvance(st){
  if(pkLive(st).length<=1){pkShowdown(st);return;}
  for(;;){
   st.idx++;
   if(st.idx>=st.order.length){
    if(st.phase==='bet1'){st.phase='draw';st.idx=-1;continue;}
    if(st.phase==='draw'){st.phase='bet2';st.idx=-1;continue;}
    pkShowdown(st);return;
   }
   const p=st.order[st.idx];
   if(st.folded[p])continue;
   if(st.chips[p]===0&&st.phase!=='draw'){st.events.push({type:'allin',p});continue;}
   st.turn=p;return;
  }
 }
 function pkShowdown(st){
  const live=pkLive(st);let winners;const shown={};
  if(live.length===1)winners=live;
  else{live.forEach(p=>shown[p]=PK.evaluate(st.hands[p]));let best=null;live.forEach(p=>{if(!best||PK.compare(shown[p],shown[best[0]])>0)best=[p];else if(PK.compare(shown[p],shown[best[0]])===0)best.push(p);});winners=best;}
  const share=Math.floor(st.pot/winners.length);let rest=st.pot-share*winners.length;
  const gain=[0,0,0,0];winners.forEach(p=>{gain[p]=share+(rest-->0?1:0);st.chips[p]+=gain[p];});
  st.result={winners,shown,pot:st.pot,gain,live};st.pot=0;st.turn=-1;
  st.events.push({type:'showdown',winners,shown,gain});
  const alive=[0,1,2,3].filter(p=>st.chips[p]>0);
  st.phase=st.hand>=st.maxHands||st.chips[0]===0||alive.length<=1?'gameEnd':'handEnd';
  if(st.phase==='gameEnd')st.events.push({type:'gameEnd',order:PK.ranking(st)});
 }
 PK.need=(st,p)=>st.phase==='bet1'?PK.BET1:st.phase==='bet2'?PK.BET2:0;
 PK.act=(st,p,m)=>{
  if(st.turn!==p||!['bet1','draw','bet2'].includes(st.phase))return false;
  if(st.phase==='draw'){
   if(m.type!=='draw'||!Array.isArray(m.ids)||new Set(m.ids).size!==m.ids.length||m.ids.length>5)return false;
   const h=st.hands[p];if(m.ids.some(id=>!h.find(c=>c.id===id)))return false;
   st.hands[p]=h.filter(c=>!m.ids.includes(c.id)).concat(take(st,m.ids.length));st.drew[p]=m.ids.length;st.events.push({type:'draw',p,n:m.ids.length});
  }else if(m.type==='fold'){st.folded[p]=true;st.events.push({type:'fold',p,phase:st.phase});}
  else if(m.type==='bet'){const x=pay(st,p,PK.need(st,p));st.events.push({type:'bet',p,amount:x,phase:st.phase,allin:st.chips[p]===0});}
  else return false;
  pkAdvance(st);return true;
 };
 PK.next=st=>{if(st.phase!=='handEnd')return false;PK.deal(st);return true;};
 PK.ranking=st=>[0,1,2,3].sort((a,b)=>st.chips[b]-st.chips[a]||a-b);
 // 交換するカード：役になっている札は残す。4枚フラッシュ・4枚ストレートは1枚だけ替える。何もなければ高い札を1〜2枚残す。
 PK.discardPlan=h=>{
  const e=PK.evaluate(h);
  if(e.cat>=4&&e.cat!==7)return[];
  const cnt={};h.forEach(c=>cnt[pv(c)]=(cnt[pv(c)]||0)+1);
  if(e.cat>=1)return h.filter(c=>cnt[pv(c)]===1).map(c=>c.id);
  for(let s=0;s<4;s++){const fs=h.filter(c=>c.s===s);if(fs.length===4)return h.filter(c=>c.s!==s).map(c=>c.id);}
  const vs=[...new Set(h.map(pv))].sort((a,b)=>a-b);
  for(const drop of h){const rest=h.filter(c=>c!==drop).map(pv).sort((a,b)=>a-b);if(new Set(rest).size===4&&rest[3]-rest[0]===3)return[drop.id];}
  const keep=[...h].sort((a,b)=>pv(b)-pv(a)).filter(c=>pv(c)>=11).slice(0,2);
  return h.filter(c=>!keep.includes(c)).map(c=>c.id);
 };
 PK.ai=(st,p,style='balanced')=>{
  const h=st.hands[p],e=PK.evaluate(h),hi=Math.max(...h.map(pv)),R=st.R();
  const loose={attack:.35,fast:.25,balanced:.15,defense:.05}[style]??.15;
  if(st.phase==='draw')return{type:'draw',ids:PK.discardPlan(h)};
  if(st.phase==='bet1'){
   const plan=PK.discardPlan(h).length;const draw4=e.cat===0&&plan===1;
   return e.cat>=1||draw4||hi>=13||R<loose+.25?{type:'bet'}:{type:'fold'};
  }
  const pairV=e.cat===1?e.key[1]:0;
  const strong=e.cat>=2||pairV>={defense:11,balanced:9,fast:8,attack:6}[style];
  return strong||R<loose?{type:'bet'}:{type:'fold'};
 };

 /* ================= ブラックジャック ================= */
 // あなたと仲間2人がプレイヤー、もう1人がディーラー。ヒット・スタンド・ダブル（最初の2枚の時だけ）。スプリット・保険はなし。
 // ディーラーは17以上で止まる（ソフト17でも止まる）。ブラックジャックは1.5倍（端数切り捨て）。毎回52枚を切り直す。
 const BJ={HANDS:8,START:100,BETS:[10,20,50],PLAYERS:[0,1,2],DEALER:3};
 BJ.total=cards=>{let t=0,a=0;cards.forEach(c=>{if(c.r===1){a++;t+=1;}else t+=Math.min(10,c.r);});let soft=false;if(a&&t+10<=21){t+=10;soft=true;}return{total:t,soft,bj:cards.length===2&&t===21};};
 BJ.create=(o={})=>{const st={game:'blackjack',R:o.rng||Math.random,chips:[BJ.START,BJ.START,BJ.START,0],hand:0,maxHands:o.hands||BJ.HANDS,cards:[[],[],[],[]],styles:o.styles||[],events:[]};BJ.begin(st);return st;};
 BJ.cpuBet=(st,p,style)=>{const c=st.chips[p];const want={attack:50,fast:20,balanced:20,defense:10}[style]??20;return BJ.BETS.filter(b=>b<=c&&b<=want).pop()||Math.min(c,10);};
 BJ.begin=st=>{
  st.hand++;st.bets=[0,0,0,0];st.done=[false,false,false,true];st.outcome=[null,null,null,null];st.cards=[[],[],[],[]];st.revealed=false;st.result=null;
  st.sitting=BJ.PLAYERS.map(p=>st.chips[p]>0);st.events.push({type:'hand',hand:st.hand});
  st.phase='bet';st.turn=st.sitting[0]?0:-1;
  if(st.turn<0)bjDeal(st);
 };
 BJ.bet=(st,p,amount)=>{
  if(st.phase!=='bet'||p!==0||!BJ.BETS.includes(amount)&&amount!==st.chips[0])return false;
  if(amount>st.chips[0]||amount<=0)return false;
  st.bets[0]=amount;bjDeal(st);return true;
 };
 function bjDeal(st){
  [1,2].forEach(p=>{if(st.sitting[p])st.bets[p]=BJ.cpuBet(st,p,st.styles[p]);});
  st.deck=shuffle(newDeck(false),st.R);
  for(let k=0;k<2;k++)[0,1,2,3].forEach(p=>{if(p===3||st.sitting[p])st.cards[p].push(take(st,1)[0]);});
  BJ.PLAYERS.forEach(p=>{if(!st.sitting[p])st.done[p]=true;});
  st.events.push({type:'deal',bets:[...st.bets]});
  const dealerBJ=BJ.total(st.cards[3]).bj;
  BJ.PLAYERS.forEach(p=>{if(st.sitting[p]&&BJ.total(st.cards[p]).bj){st.done[p]=true;st.events.push({type:'blackjack',p});}});
  if(dealerBJ){st.events.push({type:'dealerBJ'});bjSettle(st);return;}
  st.phase='play';bjNext(st,-1);
 }
 function bjNext(st,from){for(let p=from+1;p<=2;p++){if(!st.done[p]){st.turn=p;return;}}bjDealer(st);}
 function bjDealer(st){
  st.turn=-1;st.revealed=true;
  const alive=BJ.PLAYERS.some(p=>st.sitting[p]&&BJ.total(st.cards[p]).total<=21&&!BJ.total(st.cards[p]).bj);
  if(alive)while(BJ.total(st.cards[3]).total<17){const c=take(st,1)[0];st.cards[3].push(c);st.events.push({type:'dealerHit',card:c});}
  bjSettle(st);
 }
 function bjSettle(st){
  st.revealed=true;const d=BJ.total(st.cards[3]),delta=[0,0,0,0];
  BJ.PLAYERS.forEach(p=>{
   if(!st.sitting[p])return;const t=BJ.total(st.cards[p]),b=st.bets[p];let o;
   if(t.total>21)o='bust';else if(t.bj&&!d.bj)o='blackjack';else if(d.bj&&!t.bj)o='lose';else if(d.total>21)o='win';else if(t.total>d.total)o='win';else if(t.total<d.total)o='lose';else o='push';
   delta[p]={bust:-b,lose:-b,win:b,blackjack:Math.floor(b*1.5),push:0}[o];st.chips[p]+=delta[p];st.outcome[p]=o;
  });
  st.result={delta,dealer:d.total};st.turn=-1;st.events.push({type:'settle',delta,outcome:[...st.outcome],dealer:d.total});
  st.phase=st.hand>=st.maxHands||st.chips[0]<=0||BJ.PLAYERS.every(p=>st.chips[p]<=0)?'gameEnd':'handEnd';
  if(st.phase==='gameEnd')st.events.push({type:'gameEnd',order:BJ.ranking(st)});
 }
 BJ.canDouble=(st,p)=>st.phase==='play'&&st.turn===p&&st.cards[p].length===2&&st.chips[p]>=st.bets[p]*2;
 BJ.act=(st,p,m)=>{
  if(st.phase!=='play'||st.turn!==p)return false;
  if(m.type==='hit'){const c=take(st,1)[0];st.cards[p].push(c);st.events.push({type:'hit',p,card:c});const t=BJ.total(st.cards[p]).total;if(t>21){st.done[p]=true;st.events.push({type:'bust',p});bjNext(st,p);}else if(t===21){st.done[p]=true;bjNext(st,p);}}
  else if(m.type==='stand'){st.done[p]=true;st.events.push({type:'stand',p,total:BJ.total(st.cards[p]).total});bjNext(st,p);}
  else if(m.type==='double'){if(!BJ.canDouble(st,p))return false;st.bets[p]*=2;const c=take(st,1)[0];st.cards[p].push(c);st.done[p]=true;st.events.push({type:'double',p,card:c});if(BJ.total(st.cards[p]).total>21)st.events.push({type:'bust',p});bjNext(st,p);}
  else return false;
  return true;
 };
 BJ.next=st=>{if(st.phase!=='handEnd')return false;BJ.begin(st);return true;};
 BJ.ranking=st=>BJ.PLAYERS.slice().sort((a,b)=>st.chips[b]-st.chips[a]||a-b);
 // CPU：基本戦略を簡単にしたもの。攻め型はダブルが多め、守り型は12以上で止まりやすい。
 BJ.ai=(st,p,style='balanced')=>{
  const t=BJ.total(st.cards[p]),r0=st.cards[3][0].r,upv=r0===1?11:Math.min(10,r0);
  if(BJ.canDouble(st,p)&&(t.total===11||(t.total===10&&upv<10)||(style==='attack'&&t.total===9&&upv>=3&&upv<=6)))return{type:'double'};
  if(t.soft)return t.total<=17||(t.total===18&&upv>=9)?{type:'hit'}:{type:'stand'};
  if(t.total<=11)return{type:'hit'};
  if(t.total>=17)return{type:'stand'};
  if(style==='defense'&&t.total>=13)return{type:'stand'};
  return upv>=7?{type:'hit'}:(t.total===12&&upv<=3?{type:'hit'}:{type:'stand'});
 };

 G.poker=PK;G.blackjack=BJ;
 if(typeof module!=='undefined')module.exports=G;
})(typeof window!=='undefined'?window:globalThis);
