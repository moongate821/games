// v0.4.2 上級CPUの「沈める札」の選び方。Claude Code担当。
// 潮力3以上の札を出すとき、残りの手札から1枚沈める。従来はランダム。
// mode　rand：従来どおり　weak：今の盤面でいちばん戦力を上げない札を沈める
//       eff：weakの値を、後で出すのにまた1枚沈める必要がある札（潮力3以上で歌以外）は半分に見て比べる
const sinker={mode:'weak'} // 2026-12-17 比較の結果weakを採用（確認結果/v042）
const sinkCache=new WeakMap()
function cardGain(s,a,hand){
 // 手札ごとに「今出したら、いちばん良い島で自分の戦力がいくつ増えるか」
 if(sinkCache.has(hand))return sinkCache.get(hand)
 const base=board(s,[null,null])
 const gains=hand.map((id,j)=>{
  let best=0
  for(let x=0;x<3;x++){
   const plans=[null,null];plans[a]={i:j,x,sink:0} // 歌も沈めて使う形で測る（合唱の疲労は入れない）
   best=Math.max(best,board(s,plans)[x].power[a]-base[x].power[a])
  }
  return best
 })
 sinkCache.set(hand,gains)
 return gains
}
function pickSink(s,a,m){
 if(sinker.mode==='rand')return m.sink
 const hand=s.players[a].hand,gains=cardGain(s,a,hand)
 let pick=m.sink,low=Infinity
 hand.forEach((id,j)=>{
  if(j===m.i)return
  const c=cards[id],v=sinker.mode==='eff'&&c.c>2&&!c.song?gains[j]/2:gains[j]
  if(v<low){low=v;pick=j}
 })
 return pick
}
if(typeof module!=='undefined'){
 const {strategist,board,cards}=require('./engine.js')
 Object.assign(globalThis,{board,cards})
 strategist.sink=pickSink
 module.exports={sinker,pickSink,cardGain}
}else strategist.sink=pickSink
