// 入力：鍵盤・マウス・指・コントローラーを、同じ名前の合図に直す
import {G,nowT} from './core.js'
const KEY={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyQ:'ql',KeyE:'qr',Space:'ok',Enter:'ok',KeyZ:'ok',Escape:'back',Backspace:'back',KeyX:'back',KeyF:'lamp',KeyR:'tap',KeyG:'toss',KeyC:'echo',KeyV:'kai',Tab:'map',KeyM:'map',KeyT:'wait',Period:'wait',ShiftLeft:'soft',ShiftRight:'soft'}
export const held=new Set,stack=[];export let dev='key'
const setDev=d=>{if(dev!==d){dev=d;document.body.classList.toggle('nokey',d!=='touch');for(const f of devs)f(d)}};const devs=new Set;export const onDev=f=>{devs.add(f);return()=>devs.delete(f)}
export function push(f){const h={f};stack.push(h);return()=>{const i=stack.indexOf(h);if(i>=0)stack.splice(i,1)}}
export function fire(a,o={}){const h=stack[stack.length-1];if(h)h.f(a,{t:nowT(),...o})}
const down=(a,o)=>{const r=held.has(a);held.add(a);fire(a,{...o,rep:r})},up=a=>held.delete(a)
let first=null;export const onFirst=f=>{first=f};const touch1=()=>{const f=first;if(f){first=null;f()}}
export function init(){document.body.classList.toggle('nokey',!matchMedia('(pointer:coarse)').matches);if(matchMedia('(pointer:coarse)').matches)dev='touch'
 addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'){if(e.code==='Enter')fire('enter');return}const a=KEY[e.code];if(!a||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();touch1();setDev('key');if(e.repeat){if('up down left right'.includes(a))fire(a,{rep:true});return}down(a,{})})
 addEventListener('keyup',e=>{const a=KEY[e.code];if(a)up(a)});addEventListener('blur',()=>held.clear())
 // 画面の部品以外を押した時。戦いの受けは、画面のどこを押しても良い
 let s=null;addEventListener('pointerdown',e=>{touch1();setDev(e.pointerType==='touch'?'touch':'mouse');if(e.target.closest?.('button,input,.nt'))return;s={x:e.clientX,y:e.clientY,t:performance.now()};fire('press',{x:e.clientX,y:e.clientY})})
 addEventListener('pointermove',e=>{if(s)fire('drag',{x:e.clientX,y:e.clientY,dx:e.clientX-s.x,dy:e.clientY-s.y})})
 addEventListener('pointerup',e=>{if(!s)return;const dx=e.clientX-s.x,dy=e.clientY-s.y,m=Math.min(innerWidth,innerHeight)*.07;const q=s;s=null;if(Math.max(Math.abs(dx),Math.abs(dy))>m&&performance.now()-q.t<900)fire('swipe',{d:Math.abs(dx)>Math.abs(dy)?(dx<0?'right':'left'):dy<0?'up':'down'});else fire('click',{x:e.clientX,y:e.clientY})})
 addEventListener('contextmenu',e=>e.preventDefault())}
// 画面のボタンに合図をつける（押しつづけ・くり返しつき）
export function bind(b,a,hold){b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();touch1();setDev(e.pointerType==='touch'?'touch':'mouse');b.setPointerCapture?.(e.pointerId);if(hold)held.add(a);fire(a,{btn:1})});const f=()=>{if(hold)held.delete(a)};b.addEventListener('pointerup',f);b.addEventListener('pointercancel',f);b.addEventListener('lostpointercapture',f)}
// ---- コントローラー
const PAD=['ok','back','lamp','tap','ql','qr','soft','echo','map','menu','toss','kai','up','down','left','right'],ps={};let rep=0,rk=null;export let pad=false
export function poll(dt){let g=null;try{g=[...(navigator.getGamepads?.()||[])].find(x=>x&&x.connected)}catch{}pad=!!g;if(!g)return;const st={};g.buttons.forEach((b,i)=>{if(PAD[i]&&(b.pressed||b.value>.5))st[PAD[i]]=1});const[x=0,y=0,rx=0]=g.axes;if(y<-.55)st.up=1;if(y>.55)st.down=1;if(x<-.55)st.left=1;if(x>.55)st.right=1;if(rx<-.6)st.ql2=1;if(rx>.6)st.qr2=1;
 for(const a in st)if(!ps[a]){touch1();setDev('pad');ps[a]=1;const n=a==='ql2'?'left':a==='qr2'?'right':a;down(n,{});if('up down left right'.includes(n)){rk=n;rep=.34}}for(const a in ps)if(!st[a]){delete ps[a];const n=a==='ql2'?'left':a==='qr2'?'right':a;up(n);if(rk===n)rk=null}
 if(rk&&(rep-=dt)<=0){rep=.11;fire(rk,{rep:true})}}
export function rumble(s=.5,w=.5,ms=120){if(!G.opt.vib)return;try{const g=[...(navigator.getGamepads?.()||[])].find(x=>x&&x.connected);if(g){const a=g.vibrationActuator;if(a?.playEffect)a.playEffect('dual-rumble',{duration:ms,strongMagnitude:Math.min(1,s),weakMagnitude:Math.min(1,w)}).catch(()=>{});else a?.pulse?.(s,ms)}else if(dev==='touch')navigator.vibrate?.(Math.round(ms*.6))}catch{}}
// ボタンの名前（持っている物に合わせて出す）
const NM={key:{ok:'Space',back:'Esc',lamp:'F',tap:'R',toss:'G',echo:'C',kai:'V',map:'M',soft:'Shift',wait:'T',menu:'Esc'},pad:{ok:'A',back:'B',lamp:'X',tap:'Y',toss:'左スティック押す',echo:'RT',kai:'右スティック押す',map:'View',soft:'LT',wait:'—',menu:'Menu'}};NM.mouse=NM.key
export const nm=a=>dev==='touch'?'':(NM[dev]?.[a]||'')
