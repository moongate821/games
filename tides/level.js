// v0.5 難易度選択。Claude Code担当。CPUの手は app.js の next() が levelMove() を呼ぶ。画面の追記は app.js の views に登録する。
// やさしい：標準CPU　ふつう：v0.4までの上級CPU（従来のバランス）　厳しい：上級CPU＋海読み＋沈める札の選択
// 基本戦は難易度の対象外。物語戦の章の解放と従来の最高記録（tides.route.v1）はどの難易度でも更新される。
const LEVEL_KEY='tides.level.v1',levels=[['easy','やさしい','標準CPU'],['normal','ふつう','上級CPU（従来）'],['hard','厳しい','上級CPU＋海読み＋沈め方強化']]
const levelData=typeof module!=='undefined'?null:(()=>{
 let d=null
 try{d=JSON.parse(localStorage.getItem(LEVEL_KEY)||'null')}catch{}
 const ok=d&&d.v===1&&levels.some(l=>l[0]===d.level)
 const stars={};for(const [k] of levels)stars[k]=chapters.map((_,i)=>{const n=ok?d.stars?.[k]?.[i]:0;return Number.isInteger(n)&&n>=0&&n<=3?n:0})
 return {v:1,level:ok?d.level:'normal',stars}
})()
function levelSave(){try{localStorage.setItem(LEVEL_KEY,JSON.stringify(levelData));return true}catch{return false}}
function levelName(k=levelData.level){return levels.find(l=>l[0]===k)[1]}
function setLevel(k){levelData.level=k;levelSave();music.play('pick');document.querySelectorAll('.levelPick').forEach(el=>el.outerHTML=levelPicker());levelNote()}
// 章画面の「序盤の相手は標準CPUです／相手は上級CPUです」（route.jsの固定文）を難易度に合わせて書き換える
function levelCpuText(k,lv=levelData.level){
 if(lv==='easy')return '相手は標準CPUです（やさしい）。'
 if(lv==='hard')return '相手は上級CPU（海読み・沈め方強化）です（厳しい）。'
 return k<2?'序盤の相手は標準CPUです（ふつう）。':'相手は上級CPUです（ふつう）。'
}
function levelNote(){
 const k=+(dialog.querySelector('.ports .here')?.textContent.match(/^\d+/)?.[0]||0)-1
 if(k<0)return
 for(const el of dialog.querySelectorAll('.journey div')){
  if(el.children.length>2)continue
  const t=el.innerHTML,m=t.match(/(序盤の相手は標準CPUです。|相手は上級CPUです。|相手は標準CPUです（やさしい）。|相手は上級CPU（海読み・沈め方強化）です（厳しい）。|序盤の相手は標準CPUです（ふつう）。|相手は上級CPUです（ふつう）。)$/)
  if(m){el.innerHTML=t.slice(0,-m[1].length)+levelCpuText(k);return}
 }
}
function levelPicker(){
 return '<div class="levelPick" role="group" aria-label="難易度">'+levels.map(([k,n,d])=>btn(n+'<small>'+d+'</small>',"setLevel('"+k+"')",levelData.level===k?'chosen':'')).join('')+'</div>'
}
// CPUの選び方。sは対戦中の状態。basic（!s.mix）は従来どおり。
function levelMove(s){
 const k=s.level
 const opts=cpuOpts(k==='hard'?'sea':'off',k==='hard'?'weak':'rand')
 if(!s.mix||k==='easy')return think(s,1)
 if(k==='hard')return strategist(s,1,opts)
 return s.route?.k<2?think(s,1):strategist(s,1,opts)
}
if(typeof module==='undefined'){
 views.fleet.push(()=>dialog.querySelector('.fleetTools')?.insertAdjacentHTML('beforeend',levelPicker()))
 views.chart.push(k=>{
  const box=dialog.querySelector('.sailing');if(!box)return
  box.insertAdjacentHTML('afterbegin',levelPicker()+'<small class="levelStars">難易度別の最高　'+levels.map(([key,n])=>n+' '+stars(levelData.stars[key][k])).join('　')+'</small>')
  levelNote()
 })
 views.conclusion.push(()=>{
  const r=s.route,lv=s.level||'normal'
  if(r&&r.earned>levelData.stars[lv][r.k]){levelData.stars[lv][r.k]=r.earned;levelSave()}
  dialog.querySelector('.finale h3')?.insertAdjacentHTML('beforebegin','<small>難易度　'+levelName(lv)+'</small>')
 })
 views.finish.push(()=>{if(s.mix&&!s.route)dialog.querySelector('h2')?.insertAdjacentHTML('afterend','<small>難易度　'+levelName(s.level)+'</small>')})
}else{
 const {think,strategist}=require('./engine.js'),{cpuOpts}=require('./ai.js')
 Object.assign(globalThis,{think,strategist,cpuOpts})
 module.exports={levels,levelMove}
}
