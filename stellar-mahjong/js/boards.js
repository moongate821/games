/* 盤のゲーム：リバーシ（8×8）と五目並べ（15×15）。2人対戦。席 0=あなた、1=相手。色 1=黒（先手）、2=白。
   画面に依存しない。Node でも読める（tools/test_boards.cjs）。 */
(function(root){'use strict';
 const other=c=>3-c;

 /* ================= リバーシ ================= */
 const RV={N:8};
 const DIRS=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
 // 角は強く、角のとなりは弱く（定番の位置の重み）。
 const W=[100,-20,10,5,5,10,-20,100,-20,-50,-2,-2,-2,-2,-50,-20,10,-2,1,1,1,1,-2,10,5,-2,1,0,0,1,-2,5,5,-2,1,0,0,1,-2,5,10,-2,1,1,1,1,-2,10,-20,-50,-2,-2,-2,-2,-50,-20,100,-20,10,5,5,10,-20,100];
 RV.flips=(b,pos,c)=>{
  if(b[pos])return[];const r=Math.floor(pos/8),k=pos%8,out=[];
  for(const [dr,dk] of DIRS){const line=[];let y=r+dr,x=k+dk;while(y>=0&&y<8&&x>=0&&x<8&&b[y*8+x]===other(c)){line.push(y*8+x);y+=dr;x+=dk;}if(line.length&&y>=0&&y<8&&x>=0&&x<8&&b[y*8+x]===c)out.push(...line);}
  return out;
 };
 RV.moves=(b,c)=>{const m=[];for(let i=0;i<64;i++)if(!b[i]&&RV.flips(b,i,c).length)m.push(i);return m;};
 RV.count=b=>[0,b.filter(x=>x===1).length,b.filter(x=>x===2).length];
 RV.create=(o={})=>{
  const b=Array(64).fill(0);b[27]=b[36]=2;b[28]=b[35]=1;
  const first=o.first??0,color=[first===0?1:2,first===0?2:1];
  return{game:'reversi',R:o.rng||Math.random,board:b,color,turn:first,phase:'play',level:o.level||'normal',style:o.style||'balanced',last:null,events:[]};
 };
 const seatOf=(st,c)=>st.color[0]===c?0:1;
 RV.play=(st,p,pos)=>{
  if(st.phase!=='play'||st.turn!==p)return false;const c=st.color[p],f=RV.flips(st.board,pos,c);if(!f.length)return false;
  st.board[pos]=c;f.forEach(i=>st.board[i]=c);st.last={pos,flips:f};st.events.push({type:'place',p,pos,flips:f.length});
  const q=1-p;
  if(RV.moves(st.board,st.color[q]).length)st.turn=q;
  else if(RV.moves(st.board,c).length){st.events.push({type:'pass',p:q});st.turn=p;}
  else rvEnd(st);
  return true;
 };
 function rvEnd(st){const n=RV.count(st.board);st.phase='gameEnd';st.turn=-1;st.score=[n[st.color[0]],n[st.color[1]]];st.winner=st.score[0]===st.score[1]?-1:st.score[0]>st.score[1]?0:1;st.events.push({type:'gameEnd',score:st.score,winner:st.winner});}
 function rvEval(b,c,style){
  const empties=b.filter(x=>!x).length;let s=0;
  if(empties<=10){const n=RV.count(b);return(n[c]-n[other(c)])*10;}
  for(let i=0;i<64;i++){if(b[i]===c)s+=W[i];else if(b[i])s-=W[i];}
  const mob=RV.moves(b,c).length-RV.moves(b,other(c)).length;
  return s+mob*({defense:4,balanced:3,attack:2,fast:2}[style]??3);
 }
 function rvSearch(b,c,me,depth,alpha,beta,style){
  const ms=RV.moves(b,c);
  if(depth===0||(!ms.length&&!RV.moves(b,other(c)).length))return rvEval(b,me,style);
  if(!ms.length)return rvSearch(b,other(c),me,depth-1,alpha,beta,style);
  const maxing=c===me;let best=maxing?-1e9:1e9;
  for(const m of ms){const nb=b.slice();nb[m]=c;RV.flips(b,m,c).forEach(i=>nb[i]=c);const v=rvSearch(nb,other(c),me,depth-1,alpha,beta,style);
   if(maxing){best=Math.max(best,v);alpha=Math.max(alpha,v);}else{best=Math.min(best,v);beta=Math.min(beta,v);}if(beta<=alpha)break;}
  return best;
 }
 RV.DEPTH={easy:1,normal:3,strong:4};
 RV.ai=(st,p)=>{
  const c=st.color[p],ms=RV.moves(st.board,c);if(!ms.length)return null;
  const depth=RV.DEPTH[st.level]??3,noise={easy:40,normal:4,strong:0}[st.level]??4;
  let best=null,bv=-1e9;
  for(const m of ms){const nb=st.board.slice();nb[m]=c;RV.flips(st.board,m,c).forEach(i=>nb[i]=c);
   let v=rvSearch(nb,other(c),c,depth-1,-1e9,1e9,st.style)+st.R()*noise;
   if(st.style==='attack')v+=RV.flips(st.board,m,c).length*1.5;
   if(v>bv){bv=v;best=m;}}
  return{type:'place',pos:best};
 };

 /* ================= 五目並べ ================= */
 // 縦・横・斜めに5つ以上並べたら勝ち。禁じ手（三三・四四・長連）はなし。
 const GM={N:15};
 GM.create=(o={})=>{const first=o.first??0;return{game:'gomoku',R:o.rng||Math.random,board:Array(225).fill(0),color:[first===0?1:2,first===0?2:1],turn:first,phase:'play',level:o.level||'normal',style:o.style||'balanced',last:null,line:null,moves:0,events:[]};};
 const LINES=[[0,1],[1,0],[1,1],[1,-1]];
 GM.lineAt=(b,pos,c)=>{
  const r=Math.floor(pos/15),k=pos%15;
  for(const [dr,dk] of LINES){const cells=[pos];
   for(const s of [1,-1]){let y=r+dr*s,x=k+dk*s;while(y>=0&&y<15&&x>=0&&x<15&&b[y*15+x]===c){cells.push(y*15+x);y+=dr*s;x+=dk*s;}}
   if(cells.length>=5)return cells;}
  return null;
 };
 GM.play=(st,p,pos)=>{
  if(st.phase!=='play'||st.turn!==p||!Number.isInteger(pos)||pos<0||pos>=225||st.board[pos])return false;
  const c=st.color[p];st.board[pos]=c;st.last=pos;st.moves++;st.events.push({type:'place',p,pos});
  const line=GM.lineAt(st.board,pos,c);
  if(line){st.phase='gameEnd';st.turn=-1;st.winner=p;st.line=line;st.events.push({type:'gameEnd',winner:p});}
  else if(st.moves>=225){st.phase='gameEnd';st.turn=-1;st.winner=-1;st.events.push({type:'gameEnd',winner:-1});}
  else st.turn=1-p;
  return true;
 };
 // 1方向について、pos を含む「5マスの窓」のうち相手の石がないものを数え、窓の中の自分の石の数で点をつける。
 // 飛び石（●●・●●など）の四や三も拾える。両端が空いた形は窓が増えるので自然に高くなる。
 const WT=[0,1,10,120,2500,1e6];
 function shape(b,pos,c,dr,dk){
  const r=Math.floor(pos/15),k=pos%15;let v=0;
  for(let s=-4;s<=0;s++){let n=0,okw=true;
   for(let t=0;t<5;t++){const y=r+dr*(s+t),x=k+dk*(s+t);if(y<0||y>14||x<0||x>14){okw=false;break;}const q=y*15+x,cell=q===pos?c:b[q];if(cell===3-c){okw=false;break;}if(cell===c)n++;}
   if(okw){if(n===5)return 1e6;v+=WT[n];}}
  return v;
 }
 // 2方向以上で同時に脅威（三・四）を作る手は、相手が一度で止められないので大きく加点する。
 GM.score=(b,pos,c)=>{const v=LINES.map(([dr,dk])=>shape(b,pos,c,dr,dk));if(v.some(x=>x>=1e6))return 1e6;const sum=v.reduce((a,x)=>a+x,0),threats=v.filter(x=>x>=240).length,fours=v.filter(x=>x>=2500).length;
  return sum+(fours>=2?2e5:threats>=2?(fours?6e4:1.2e4):0);};
 GM.ai=(st,p)=>{
  const c=st.color[p],o=other(c),b=st.board;
  if(!st.moves)return{type:'place',pos:112};
  const near=[];for(let i=0;i<225;i++){if(b[i])continue;const r=Math.floor(i/15),k=i%15;let ok=false;for(let dy=-2;dy<=2&&!ok;dy++)for(let dx=-2;dx<=2&&!ok;dx++){const y=r+dy,x=k+dx;if(y>=0&&y<15&&x>=0&&x<15&&b[y*15+x])ok=true;}if(ok)near.push(i);}
  const atk={attack:1.15,fast:1.1,balanced:1,defense:.9}[st.style]??1,def={attack:.85,fast:.9,balanced:1,defense:1.15}[st.style]??1;
  const lvl={easy:{def:.45,noise:.6},normal:{def:.9,noise:.08},strong:{def:1.05,noise:0}}[st.level]||{def:.9,noise:.08};
  let best=near[0],bv=-1;
  for(const i of near){
   b[i]=c;const mine=GM.score(b,i,c);b[i]=0;b[i]=o;const theirs=GM.score(b,i,o);b[i]=0;
   if(mine>=1e6)return{type:'place',pos:i};
   let v=mine*atk+theirs*def*lvl.def;if(theirs>=1e6&&st.level!=='easy')v+=5e5;
   v*=1+(st.R()-.5)*lvl.noise;
   if(v>bv){bv=v;best=i;}
  }
  return{type:'place',pos:best};
 };

 const api={reversi:RV,gomoku:GM};root.BoardGames=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
