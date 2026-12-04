/* v0.9 タッチ対応と擬似コントローラー（iPhone・iPad・Androidのタッチ画面向け。設定でPCでも使える）。
   ボタンは既存のキー操作（矢印・Enter・Esc・H・P）をそのまま送るだけなので、ゲームの規則や判定には触れない。
   キー操作が割り当てられていない画面では、十字キーで押せる部品の間を移動し、○で押す。
   保存キー stellar-mahjong-touch-v1：pad（auto＝タッチ端末で出す／on／off）、open（開いているか）、left（左右入れ替え）。 */
(()=>{'use strict';
 const $=s=>document.querySelector(s),KEY='stellar-mahjong-touch-v1';
 const touchDevice=(navigator.maxTouchPoints||0)>0||matchMedia('(pointer:coarse)').matches;
 let T={pad:'auto',open:false,left:false};
 try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(d&&typeof d==='object'){if(['auto','on','off'].includes(d.pad))T.pad=d.pad;if(typeof d.open==='boolean')T.open=d.open;if(typeof d.left==='boolean')T.left=d.left;}}catch{}
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(T));}catch{}};
 const enabled=()=>T.pad==='on'||(T.pad==='auto'&&touchDevice);
 document.documentElement.classList.toggle('touch',touchDevice);

 /* ---------- 擬似コントローラー ---------- */
 const pad=document.createElement('div');pad.id='vpad';pad.setAttribute('role','group');pad.setAttribute('aria-label','操作パッド');
 pad.innerHTML=`<button type="button" class="vpad-toggle" data-pad="toggle" aria-expanded="false" title="操作パッドを開く・閉じる"><span aria-hidden="true">✚</span><b>パッド</b></button>
 <div class="vpad-body">
  <div class="vpad-dpad"><button type="button" data-pad="ArrowUp" aria-label="上" class="up">▲</button><button type="button" data-pad="ArrowLeft" aria-label="左" class="left">◀</button><button type="button" data-pad="swap" aria-label="パッドを左右入れ替え" class="mid" title="左右入れ替え">⇄</button><button type="button" data-pad="ArrowRight" aria-label="右" class="right">▶</button><button type="button" data-pad="ArrowDown" aria-label="下" class="down">▼</button></div>
  <div class="vpad-face"><button type="button" data-pad="p" class="fx" aria-label="パス・見送る（P）">□<small>パス</small></button><button type="button" data-pad="h" class="fy" aria-label="おすすめ（H）">△<small>ヒント</small></button><button type="button" data-pad="Escape" class="fb" aria-label="戻る・閉じる（Esc）">×<small>戻る</small></button><button type="button" data-pad="ok" class="fa" aria-label="決定（Enter）">○<small>決定</small></button></div>
 </div>`;
 pad.querySelectorAll('button').forEach(b=>b.tabIndex=-1);
 document.body.append(pad);
 function sync(){const on=enabled();pad.hidden=!on;pad.classList.toggle('open',on&&T.open);pad.classList.toggle('left',T.left);pad.querySelector('[data-pad="toggle"]').setAttribute('aria-expanded',String(on&&T.open));document.body.classList.toggle('pad-open',on&&T.open);document.body.classList.toggle('pad-shown',on);}
 sync();

 const FOCUSABLE='button,a[href],select,summary,input:not([type=hidden]),textarea,[tabindex]:not([tabindex="-1"])';
 const visible=e=>{if(e.closest('#vpad,[hidden],[inert]'))return false;if(e.disabled)return false;const s=getComputedStyle(e);if(s.visibility==='hidden'||s.display==='none')return false;const r=e.getBoundingClientRect();return r.width>2&&r.height>2;};
 // いま操作できる範囲（開いている画面の中だけ）
 function scope(){const m=$('#modal');if(m?.open)return m;const vn=$('#vn');if(vn&&!vn.hidden)return vn;return document;}
 const active=()=>{const a=document.activeElement;return a&&a!==document.body&&!a.closest('#vpad')&&scope().contains(a)?a:null;};
 function mark(el){document.querySelectorAll('.pad-focus').forEach(x=>x.classList.remove('pad-focus'));if(el){el.classList.add('pad-focus');el.addEventListener('blur',()=>el.classList.remove('pad-focus'),{once:true});}}
 function focusEl(el){if(!el)return;el.focus({preventScroll:true});el.scrollIntoView({block:'nearest',inline:'nearest'});mark(el);}
 // 十字キーの向きにいちばん近い部品へ
 function move(dir){
  const list=[...scope().querySelectorAll(FOCUSABLE)].filter(visible);if(!list.length)return;
  const cur=active();
  if(!cur){const vh=innerHeight;const inView=list.filter(e=>{const r=e.getBoundingClientRect();return r.bottom>0&&r.top<vh;});focusEl((inView.length?inView:list)[0]);return;}
  const c=cur.getBoundingClientRect(),cx=c.left+c.width/2,cy=c.top+c.height/2;let best=null,score=Infinity;
  for(const e of list){if(e===cur)continue;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,dx=x-cx,dy=y-cy;
   const main={ArrowLeft:-dx,ArrowRight:dx,ArrowUp:-dy,ArrowDown:dy}[dir],side=dir==='ArrowLeft'||dir==='ArrowRight'?Math.abs(dy):Math.abs(dx);
   if(main<=2)continue;const s=main+side*2.2;if(s<score){score=s;best=e;}}
  if(best)focusEl(best);
 }
 // キーを送る。どこかが受け取って preventDefault したら true
 function send(key){const t=active()||document.body;const ev=new KeyboardEvent('keydown',{key,code:key.length===1?'Key'+key.toUpperCase():key,bubbles:true,cancelable:true});return !t.dispatchEvent(ev)?true:false;}
 function press(k){
  if(k==='toggle'){T.open=!T.open;save();sync();return;}
  if(k==='swap'){T.left=!T.left;save();sync();return;}
  if(k==='ok'){const a=active();
   if(a&&a.matches('button,a[href],summary,[data-place],[data-hand],[role=button]')){a.click();mark(a.isConnected?a:null);return;}
   if(a&&a.matches('select')){try{a.showPicker?.();}catch{}return;}
   if(send('Enter'))return;move('ArrowDown');return;}
  if(k==='Escape'){if(send('Escape'))return;const m=$('#modal');if(m?.open){$('#modal-close')?.click();return;}document.activeElement?.blur?.();mark(null);return;}
  if(k.startsWith('Arrow')){if(send(k)){setTimeout(()=>mark(active()),0);return;}move(k);return;}
  send(k);
 }
 // 押した瞬間に反応（タッチの遅れなし）。矢印は押しっぱなしで繰り返す
 let rep=0,repT=0;
 pad.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-pad]');if(!b)return;e.preventDefault();b.classList.add('is-down');const k=b.dataset.pad;press(k);
  if(k.startsWith('Arrow')){clearTimeout(repT);clearInterval(rep);repT=setTimeout(()=>{rep=setInterval(()=>press(k),110);},420);}});
 const up=e=>{clearTimeout(repT);clearInterval(rep);pad.querySelectorAll('.is-down').forEach(x=>x.classList.remove('is-down'));};
 ['pointerup','pointercancel','pointerleave'].forEach(t=>pad.addEventListener(t,up));
 pad.addEventListener('click',e=>{if(e.target.closest('[data-pad]'))e.preventDefault();});
 pad.addEventListener('contextmenu',e=>e.preventDefault());
 // 会話画面や設定画面（モーダル）の上でも押せるよう、開いている画面の中へ移す
 const modal=$('#modal');
 const home=()=>{const m=$('#modal');const want=m?.open?m:document.body;if(pad.parentElement!==want)want.append(pad);};
 if(modal)new MutationObserver(home).observe(modal,{attributes:true,attributeFilter:['open']});

 /* ---------- 設定：擬似コントローラー ---------- */
 const content=$('#modal-content');
 if(content)new MutationObserver(()=>{const f=content.querySelector('#fold-a11y');if(!f||f.querySelector('#pad-mode'))return;
  const row=document.createElement('label');row.className='setting-row';row.setAttribute('for','pad-mode');row.innerHTML=`操作パッド（画面のコントローラー）<select id="pad-mode"><option value="auto">タッチ画面で出す</option><option value="on">いつも出す</option><option value="off">出さない</option></select>`;
  const row2=document.createElement('label');row2.className='setting-row';row2.setAttribute('for','pad-left');row2.innerHTML=`操作パッドの十字キーを右側に<input id="pad-left" type="checkbox" ${T.left?'checked':''}>`;
  const first=f.querySelector('.setting-row');(first||f.querySelector('summary')).after(row,row2);
  const s=$('#pad-mode');s.value=T.pad;s.onchange=()=>{T.pad=s.value;T.open=true;save();sync();};
  $('#pad-left').onchange=e=>{T.left=e.target.checked;save();sync();};
 }).observe(content,{childList:true,subtree:true});

 /* ---------- タッチの操作 ---------- */
 // 長押し：大貧民の札は同じ数字をまとめて選ぶ。title のある部品は説明を出す（マウスを重ねる代わり）
 let lp=0,lpStart=null,lpFired=false,lpUntil=0;
 const tip=document.createElement('div');tip.className='touch-tip';tip.hidden=true;tip.setAttribute('role','status');document.body.append(tip);
 function showTip(text,x,y){tip.textContent=text;tip.hidden=false;const w=Math.min(innerWidth-16,260);tip.style.maxWidth=w+'px';tip.style.left=Math.max(8,Math.min(innerWidth-w-8,x-w/2))+'px';tip.style.top=Math.max(8,y-64)+'px';clearTimeout(showTip.t);showTip.t=setTimeout(()=>{tip.hidden=true;},1800);}
 document.addEventListener('touchstart',e=>{if(e.touches.length!==1||e.target.closest('#vpad'))return;const t=e.touches[0];lpStart={x:t.clientX,y:t.clientY,el:e.target,time:Date.now()};lpFired=false;clearTimeout(lp);
  lp=setTimeout(()=>{if(!lpStart)return;const el=lpStart.el,card=el.closest('#cards .ct-hand .pc');
   if(card&&window.CardsUI?.state&&document.querySelector('#cards .df-field,#cards .df-center')){lpFired=true;card.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));navigator.vibrate?.(15);return;}
   const host=el.closest('[title],[aria-label][data-hand],[data-flips]');const text=host?.getAttribute('title')||host?.getAttribute('aria-label');if(text){lpFired=true;showTip(text,lpStart.x,lpStart.y);}},480);},{passive:true});
 document.addEventListener('touchmove',e=>{if(!lpStart)return;const t=e.touches[0];if(Math.hypot(t.clientX-lpStart.x,t.clientY-lpStart.y)>12)clearTimeout(lp);},{passive:true});
 document.addEventListener('touchend',e=>{clearTimeout(lp);const s=lpStart;lpStart=null;if(!s)return;const t=e.changedTouches[0],dx=t.clientX-s.x,dy=t.clientY-s.y;
  if(lpFired){lpFired=false;lpUntil=Date.now()+500;e.preventDefault();return;}
  // 麻雀：手牌を上へはらうと、その牌を打牌
  const tile=s.el.closest?.('#hand button[data-hand]');
  if(tile&&dy<-38&&Math.abs(dx)<40&&Date.now()-s.time<700&&!tile.disabled){e.preventDefault();const i=tile.dataset.hand;if(!tile.classList.contains('selected'))tile.click();setTimeout(()=>{const again=document.querySelector(`#hand button[data-hand="${i}"]`);if(again&&again.classList.contains('selected'))again.click();},30);return;}
  // 物語の会話：左へはらうと次、右へはらうと一つ前
  const vn=document.getElementById('vn');
  if(vn&&!vn.hidden&&s.el.closest?.('#vn')&&!s.el.closest('.vn-controls')&&Math.abs(dx)>50&&Math.abs(dy)<45&&Date.now()-s.time<700){e.preventDefault();send(dx<0?'ArrowRight':'ArrowLeft');}
 },{passive:false});
 // 長押しの後のクリックは無視
 document.addEventListener('click',e=>{if(Date.now()<lpUntil){lpUntil=0;e.preventDefault();e.stopPropagation();}},true);

 // 縦向きの麻雀：自分の番に手牌と行動ボタンがパッドに隠れないよう、パッドの上まで画面を動かす（卓の上端は越えない）
 function keepHand(){if(!document.body.classList.contains('pad-open')||!document.body.classList.contains('playing')||matchMedia('(orientation:landscape) and (max-height:520px)').matches)return;
  const btns=[...pad.querySelectorAll('button')].filter(b=>b!==pad.querySelector('.vpad-toggle')&&b.getBoundingClientRect().height);if(!btns.length)return;
  const top=Math.min(...btns.map(b=>b.getBoundingClientRect().top))-8;
  const parts=['#hand','#table-actions:not([hidden])','#actions'].map(q=>$(q)).filter(e=>e&&e.getBoundingClientRect().height&&e.offsetParent);
  if(!parts.length)return;const bottom=Math.max(...parts.map(e=>e.getBoundingClientRect().bottom));const table=$('#table');
  let dy=bottom-top;if(dy<=0)return;if(table)dy=Math.min(dy,Math.max(0,table.getBoundingClientRect().top+40));if(dy>0)window.scrollBy({top:dy,behavior:'instant'});}
 let khT=0;const kh=()=>{cancelAnimationFrame(khT);khT=requestAnimationFrame(keepHand);};
 ['#hand','#actions'].forEach(q=>{const el=$(q);if(el)new MutationObserver(kh).observe(el,{childList:true});});
 window.TouchPad={press,sync,get prefs(){return{...T};},touchDevice};
})();
