// v0.5 物語戦の敵の専用デッキ。Claude Code担当。構成コード（deck.js の TD1 形式）で章ごとに持つ。
// 2026-12-17 tools/foes.cjs と tunefoe.cjs で調整。ふつうで既定配分よりやや難しい程度（第5章は易しすぎたので強め）。
// 主旗・副旗の順は route.js の chapters[k].enemy と同じ。数字は旗の8種ごとの枚数（各旗12枚）。
const foeDecks=[
 {code:'TD1-2-0-3212111132111220',idea:'両端と干潮を突く風の商船。朝凪の帆と灯渡りを厚く'},
 {code:'TD1-3-21-3222102031230120',idea:'満潮と疲労の氷海。霜尾の狐と極光の歌で疲れた使いを狙う'},
 {code:'TD1-35-9-3122111122221111',idea:'満ちた揺り籠を守る竜の落とし子。敵のいない満潮で伸びる'},
 {code:'TD1-7-23-2213111112131112',idea:'歌と術で五線譜を奏でる幽霊船。歌を各3枚'},
 {code:'TD1-29-27-2222013022220130',idea:'南天の朱雀と時鐘巨神を3枚ずつ。門の灯を大物で奪い返す'},
 {code:'TD1-12-13-2222111121310221',idea:'白翼馬と天空要塞で、移る満潮を追う白雲の騎兵'},
 {code:'TD1-1-37-3221121022221111',idea:'星海月と女王ネリ。満ちては引く終章の潮を歌う月の楽団'}
]
function foeList(k){
 const f=foeDecks[k],got=f&&readCode(f.code)
 return got&&got.pair.join()===chapters[k].enemy.join()?got.list:null
}
// 物語戦の開始直後に、相手（players[1]）の山札・手札・残り札を専用構成で作り直す
function applyFoe(s,k){
 const list=foeList(k)
 if(!list||!s.players[1])return false
 const p=s.players[1],deck=list.slice()
 for(let i=deck.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 p.pool=list.slice();p.deck=deck;p.hand=deck.splice(0,5);p.foe=true
 return true
}
if(typeof module!=='undefined'){
 const {chapters}=require('./route.js'),{readCode}=require('./deck.js')
 Object.assign(globalThis,{chapters,readCode})
 module.exports={foeDecks,foeList,applyFoe}
}else{
 const baseSetup=setupRoute
 setupRoute=function(s,k){baseSetup(s,k);if(foeOn)applyFoe(s,k)}
}
var foeOn=true // 比較・不具合時の切り替え用
