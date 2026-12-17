// v0.4.1 上級CPUの海読み。Claude Code担当。
// 物語戦で予告された次節の海の変化（route.js の seaChange）を、strategist の次節評価に反映する。
// mode　off：従来どおり　sea：潮と灯の変化を盤面に反映　light：さらに島の灯の数で評価を重み付け　deep：次節評価を2倍
const foresight={mode:'sea'}
function seaAhead(s,a,lanes){
 if(!s.route||foresight.mode==='off'||s.r>=10)return
 const c=chapters[s.route.k]
 seaChange({r:s.r+1,lanes},c) // lanesは評価用の写しなので本物の盤面は変わらない
 if(foresight.mode==='light')return lanes.map(l=>l.light/2)
 if(foresight.mode==='deep')return lanes.map(()=>2) // 比較用：次節評価を2倍
}
if(typeof module!=='undefined'){
 const {strategist}=require('./engine.js'),{chapters,seaChange}=require('./route.js')
 Object.assign(globalThis,{chapters,seaChange})
 strategist.sea=seaAhead
 module.exports={foresight,seaAhead}
}else strategist.sea=seaAhead
