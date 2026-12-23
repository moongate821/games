// CPUの海読みと沈め方を、strategist に渡すオプションにまとめる。foresight.js と sinker.js の後に読む。
function cpuOpts(sea=foresight.mode,sink=sinker.mode){
 return {seaForesight:(s,a,lanes)=>seaAhead(s,a,lanes,sea),sinkPolicy:(s,a,m)=>pickSink(s,a,m,sink)}
}
if(typeof module!=='undefined'){
 const {foresight,seaAhead}=require('./foresight.js'),{sinker,pickSink}=require('./sinker.js')
 Object.assign(globalThis,{foresight,seaAhead,sinker,pickSink})
 module.exports={cpuOpts}
}
