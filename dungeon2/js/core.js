// 土台：時計・設定・いまの状態。全部の場面が、この時計で動く（試験から時間を進められる）
export const OPTKEY='dx2_settei'
export const optDef={bgm:7,se:9,q:1,lag:0,uke:1,ate:1,shake:1,vib:1,speed:1,ring:1}
export const G={S:null,F:null,t:0,dt:0,scene:'boot',opt:{...optDef},ev:null,quit:false,flags:{}}
try{Object.assign(G.opt,JSON.parse(localStorage.getItem(OPTKEY))||{})}catch{}
export const saveOpt=()=>{try{localStorage.setItem(OPTKEY,JSON.stringify(G.opt))}catch{}}
const W=[]
export const wait=s=>new Promise(r=>W.push({t:G.t+s,r}))
export const until=f=>new Promise(r=>W.push({f,r}))
export const ease={o:k=>1-(1-k)*(1-k),i:k=>k*k,io:k=>k<.5?2*k*k:1-2*(1-k)*(1-k),l:k=>k,back:k=>1+2.7*(k-1)**3+1.7*(k-1)**2}
export const tween=(d,f,e=ease.io)=>new Promise(r=>{const t0=G.t;W.push({f:()=>{const k=d<=0?1:Math.min(1,(G.t-t0)/d);f(e(k),k);return k>=1},r})})
const ups=new Set;export const onTick=f=>{ups.add(f);return()=>ups.delete(f)}
export function clock(dt){G.dt=dt;G.t+=dt;for(const w of W.slice())if(w.t!==undefined?G.t>=w.t:w.f()){const i=W.indexOf(w);if(i>=0)W.splice(i,1);w.r()}for(const f of ups)f(dt)}
// 入力のあった時刻を、ゲームの時計に直す（描く間隔に左右されない）
let real=0;export const stamp=()=>{real=performance.now()};export const nowT=()=>G.t+(G.still?0:Math.min(.05,Math.max(0,(performance.now()-real)/1000)))
export const cl=(x,a,b)=>x<a?a:x>b?b:x
