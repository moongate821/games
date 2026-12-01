/* VITRAIL core: 針の位置と判定だけを扱う(画面なし・Nodeでも動く)。 */
(function(root){
 'use strict';
 const MODES={
  easy:{label:'EASY',jp:'やさしい',perfect:.055,great:.105,good:.155,any:true},
  normal:{label:'NORMAL',jp:'ふつう',perfect:.042,great:.082,good:.122,any:false},
  hard:{label:'EXPERT',jp:'むずかしい',perfect:.030,great:.060,good:.092,any:false}};
 const TYPES=['tap','hold','both','roll','quiet'],WEIGHT={PERFECT:1,GREAT:.8,GOOD:.5,MISS:0};
 const PIECES=150,CLEAR=70;
 function chart(track,mode){return track.charts[mode].map((n,id)=>({id,type:TYPES[n[0]],side:n[1],time:n[2],end:n[3],need:n[4]||0}));}
 /* 針: 拍の時刻から回転角を求める。角度は12時から時計回りの回転数(1=一周)。 */
 class Dial{
  constructor(track,mode,{lapBeats=8,reverse=true}={}){
   this.b=track.beats;this.phase=track.phase;this.lapBeats=lapBeats;
   this.rev=reverse?track.rev[mode].map(l=>l*8):[];this.revTimes=this.rev.map(x=>this.timeAt(x));
   this.beat=(this.b[this.b.length-1]-this.b[0])/(this.b.length-1);
  }
  beatAt(t){const b=this.b,n=b.length;if(t<=b[0])return (t-b[0])/(b[1]-b[0])-this.phase;if(t>=b[n-1])return n-1+(t-b[n-1])/(b[n-1]-b[n-2])-this.phase;let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(b[m]<=t)lo=m;else hi=m;}return lo+(t-b[lo])/(b[hi]-b[lo])-this.phase;}
  timeAt(x){const b=this.b,n=b.length,i=x+this.phase,k=Math.max(0,Math.min(n-2,Math.floor(i)));return b[k]+(b[k+1]-b[k])*(i-k);}
  turns(t){const x=this.beatAt(t);let a=0,d=1,from=0;for(const r of this.rev){if(x<=r)break;a+=d*(r-from);from=r;d=-d;}return (a+d*(x-from))/this.lapBeats;}
  dir(t){const x=this.beatAt(t);let d=1;for(const r of this.rev)if(x>=r)d=-d;return d;}
  get lap(){return this.beat*this.lapBeats;}
 }
 function grade(delta,mode){const m=typeof mode==='string'?MODES[mode]:mode,d=Math.abs(delta);return d<=m.perfect?'PERFECT':d<=m.great?'GREAT':d<=m.good?'GOOD':'MISS';}
 class Session{
  constructor(notes,mode,auto=false){
   this.notes=notes;this.mode=mode;this.auto=auto;this.cfg=MODES[mode];this.combo=0;this.maxCombo=0;this.streak=0;this.points=0;this.judged=0;
   this.counts={PERFECT:0,GREAT:0,GOOD:0,MISS:0};this.events=[];this.down=[false,false];this.first=0;this.fast=0;this.slow=0;this.deltas=[];this.autoDown=[];
  }
  settle(n,value,delta=null){
   if(n.done)return;n.done=true;n.grade=value;n.delta=delta;this.counts[value]++;this.judged++;this.points+=WEIGHT[value];
   this.combo=value==='MISS'?0:this.combo+1;this.maxCombo=Math.max(this.maxCombo,this.combo);this.streak=value==='PERFECT'?this.streak+1:0;
   this.events.push({kind:'judge',note:n,value,delta});
  }
  mark(n,delta){if(this.auto)return;this.deltas.push(delta*1000);if(Math.abs(delta)>this.cfg.perfect){if(delta<0)this.fast++;else this.slow++;}}
  fits(n,side){return this.cfg.any||n.side===2||n.side===side;}
  press(side,t){
   this.down[side]=true;let best=null;
   for(let i=this.first;i<this.notes.length;i++){const n=this.notes[i];if(n.time-t>this.cfg.good)break;
    if(n.done||n.started||n.type==='roll'||n.type==='quiet'||!this.fits(n,side))continue;
    if(n.type==='both'&&!this.cfg.any&&n.sides?.[side]!==undefined)continue;
    if(Math.abs(n.time-t)<=this.cfg.good&&(!best||Math.abs(n.time-t)<Math.abs(best.time-t)-.004))best=n;}
   if(best){const n=best,d=t-n.time,g=grade(d,this.cfg);
    if(n.type==='both'&&!this.cfg.any){n.sides=n.sides||{};n.sides[side]=d;this.events.push({kind:'half',note:n,side});
     if(n.sides[0]!==undefined&&n.sides[1]!==undefined){const w=Math.abs(n.sides[0])>Math.abs(n.sides[1])?n.sides[0]:n.sides[1];this.mark(n,w);this.settle(n,grade(w,this.cfg),w);}
     return n;}
    this.mark(n,d);
    if(n.type==='hold'){n.started=true;n.head=g;n.holder=side;n.headDelta=d;this.events.push({kind:'head',note:n,value:g,delta:d});}
    else this.settle(n,g,d);
    return n;}
   for(let i=this.first;i<this.notes.length;i++){const n=this.notes[i];if(n.time-t>.15)break;if(n.done)continue;
    if(n.type==='roll'&&t>=n.time-.1&&t<=n.end+.06){n.count=(n.count||0)+1;this.events.push({kind:'roll',note:n,count:n.count});return n;}
    if(n.type==='quiet'&&t>=n.time+.05&&t<=n.end-.05){this.settle(n,'MISS');this.events.push({kind:'broken',note:n});return n;}}
   return null;
  }
  release(side,t){
   this.down[side]=false;
   for(let i=this.first;i<this.notes.length;i++){const n=this.notes[i];if(n.time-t>.2)break;
    if(n.type!=='hold'||n.done||!n.started||n.holder!==side)continue;
    if(t>=n.end-.14)this.settle(n,n.head,n.headDelta);
    else{const r=(t-n.time)/(n.end-n.time);this.settle(n,r>=.7?'GOOD':'MISS',n.headDelta);this.events.push({kind:'dropped',note:n});}}
  }
  update(t){
   if(this.auto)this.play(t);
   while(this.first<this.notes.length&&this.notes[this.first].done)this.first++;
   for(let i=this.first;i<this.notes.length;i++){const n=this.notes[i];if(n.time>t+.2)break;if(n.done)continue;
    if(n.type==='hold'&&n.started){if(t>=n.end)this.settle(n,n.head,n.headDelta);}
    else if(n.type==='roll'){if(t>n.end+.07){const r=(n.count||0)/n.need;this.settle(n,r>=1?'PERFECT':r>=.7?'GREAT':r>=.4?'GOOD':'MISS');}}
    else if(n.type==='quiet'){if(t>n.end)this.settle(n,'PERFECT');}
    else if(t>n.time+this.cfg.good)this.settle(n,'MISS');}
  }
  play(t){for(let i=this.first;i<this.notes.length;i++){const n=this.notes[i];if(n.time>t+.02)break;if(n.done)continue;
    if(n.type==='tap'||n.type==='both'){if(t>=n.time)this.settle(n,'PERFECT',0);}
    else if(n.type==='hold'){if(!n.started&&t>=n.time){n.started=true;n.head='PERFECT';n.headDelta=0;n.holder=n.side;this.events.push({kind:'head',note:n,value:'PERFECT',delta:0});}}
    else if(n.type==='roll'){const k=Math.min(n.need,Math.floor(Math.max(0,(t-n.time)/(n.end-n.time))*n.need)+1);while((n.count||0)<k&&t>=n.time){n.count=(n.count||0)+1;this.events.push({kind:'roll',note:n,count:n.count});}}}}
  drain(){const e=this.events;this.events=[];return e;}
  finishAll(){for(const n of this.notes)if(!n.done){if(n.type==='hold'&&n.started)this.settle(n,n.head,n.headDelta);else if(n.type==='quiet')this.settle(n,'PERFECT');else this.settle(n,'MISS');}}
  get accuracy(){return this.judged?100*this.points/this.judged:100;}
  get completion(){return 100*this.points/Math.max(1,this.notes.length);}
  get score(){return Math.round(1e6*this.points/Math.max(1,this.notes.length));}
  get full(){return this.counts.MISS===0&&this.judged===this.notes.length;}
 }
 const rank=a=>a>=99.5?'S+':a>=96?'S':a>=90?'A':a>=80?'B':a>=CLEAR?'C':'D';
 const nextRank=a=>a<CLEAR?[CLEAR,'C']:a<80?[80,'B']:a<90?[90,'A']:a<96?[96,'S']:a<99.5?[99.5,'S+']:null;
 /* 硝子片: 音を150片に割り当てる。先に鳴った音の角度に近い片から順に使う。 */
 function assign(notes,dial,shards){
  const N=shards.length,used=new Array(N).fill(false),map=[];let g=-1,cur=0;
  notes.forEach((n,i)=>{const k=Math.floor(i*N/notes.length),last=Math.max(k,Math.floor((i+1)*N/notes.length)-1);
   if(k!==g){const a=((dial.turns(n.time)%1)+1)%1;map[i]=[];for(let q=Math.max(k,g+1);q<=last;q++){let best=-1,bd=9;for(let s=0;s<N;s++)if(!used[s]){let d=Math.abs(shards[s].turn-a);d=Math.min(d,1-d)+shards[s].r*.06;if(d<bd){bd=d;best=s;}}used[best]=true;map[i].push(best);}g=last;cur=map[i];}
   else map[i]=cur;});
  return map;
 }
 const api={MODES,TYPES,WEIGHT,PIECES,CLEAR,chart,Dial,Session,grade,rank,nextRank,assign};root.VitrailCore=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
