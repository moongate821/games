/* v0.6 UI仕上げ：スマホのメニュー集約、小さな画面での卓の記録の折りたたみ。ゲームの状態には触れない。 */
(()=>{
 const actions=document.querySelector('.top-actions');if(!actions)return;
 const panel=document.createElement('div');panel.className='menu-panel';panel.id='menu-panel';
 ['star-shop','rules-open','settings-open'].forEach(id=>{const b=document.getElementById(id);if(b)panel.appendChild(b);});
 const toggle=document.createElement('button');toggle.id='menu-toggle';toggle.type='button';toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','menu-panel');toggle.innerHTML='<i aria-hidden="true"></i>メニュー';
 actions.append(toggle,panel);
 const set=open=>{document.body.classList.toggle('menu-open',open);toggle.setAttribute('aria-expanded',String(open));};
 toggle.addEventListener('click',e=>{e.stopPropagation();set(!document.body.classList.contains('menu-open'));});
 panel.addEventListener('click',e=>{if(e.target.closest('button'))set(false);});
 document.addEventListener('click',e=>{if(!e.target.closest('.top-actions'))set(false);});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('menu-open')){set(false);toggle.focus();}});
 const small=matchMedia('(max-width:1050px),(max-height:520px)');
 const log=document.getElementById('log-fold');
 const fit=()=>{set(false);if(log&&small.matches)log.open=false;};
 fit();small.addEventListener?.('change',fit);
})();

/* v0.8：星の卓の色（5色）。保存キー stellar-mahjong-table-v1。ロビーの「こまかい設定」と設定画面から選べる。 */
(()=>{
 const THEMES=[['emerald','翠'],['night','夜空'],['sakura','桜'],['violet','菫'],['amber','琥珀']],KEY='stellar-mahjong-table-v1';
 const ok=t=>THEMES.some(x=>x[0]===t);
 function set(t,store=true){if(!ok(t))t='emerald';document.body.dataset.table=t;if(store)try{localStorage.setItem(KEY,t);}catch{}document.querySelectorAll('[data-table-pick]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tablePick===t)));}
 const html=()=>`<span class="table-pick-label">星の卓の色</span><div class="table-picker" role="group" aria-label="星の卓の色">${THEMES.map(([k,n])=>`<button type="button" class="sw-${k}" data-table-pick="${k}" aria-pressed="false" title="${n}の卓"><i></i><span>${n}</span></button>`).join('')}</div>`;
 function mount(where){if(!where||where.querySelector('.table-picker'))return;where.insertAdjacentHTML('beforeend',html());where.querySelectorAll('[data-table-pick]').forEach(b=>b.onclick=()=>set(b.dataset.tablePick));set(document.body.dataset.table,false);}
 let saved='emerald';try{saved=localStorage.getItem(KEY)||'emerald';}catch{}
 set(saved,false);
 mount(document.querySelector('#fold-advanced'));
 const content=document.querySelector('#modal-content');
 if(content)new MutationObserver(()=>{const d=content.querySelector('#set-drama');if(d)mount(d.closest('details')||content);}).observe(content,{childList:true});
 window.TableTheme={set,get:()=>document.body.dataset.table,themes:THEMES.map(x=>x[0])};
})();

/* v0.8：鳴き・リーチ・ツモ・ロン・カンなど大事な選択のときは、ボタンを卓の中（自分の手牌のすぐ上）に出す。
   「おすすめ」「助言」だけのふだんの番は、これまでどおり卓の下。ボタンそのもの（#actions）は同じ要素を移すだけ。 */
(()=>{
 const table=document.getElementById('table'),acts=document.getElementById('actions'),status=document.getElementById('turn-status');if(!table||!acts)return;
 const home=acts.parentElement,anchor=acts.nextSibling;
 const box=document.createElement('div');box.id='table-actions';box.className='table-actions';box.hidden=true;
 const q=document.createElement('div');q.className='act-q';box.append(q);table.appendChild(box);
 const key=b=>b.classList.contains('major')||/^(カン|九種)/.test(b.textContent);
 const sync=()=>{const t=status?.textContent||'',calling=/どうしますか/.test(t),big=calling||[...acts.children].some(key);
  if(big){if(acts.parentElement!==box)box.appendChild(acts);q.textContent=t;q.hidden=!t;box.classList.toggle('calling',calling);box.hidden=false;}
  else{if(acts.parentElement!==home)home.insertBefore(acts,anchor);box.hidden=true;}};
 new MutationObserver(sync).observe(acts,{childList:true});if(status)new MutationObserver(sync).observe(status,{childList:true,characterData:true,subtree:true});sync();
 window.TableActions={sync};
})();
