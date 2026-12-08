'use strict';
/* 画面の補助機能（Claude Code 2026-12-06）：表示テーマの切り替え、上へ戻るボタン、「/」キーで検索欄へ移動。app.js には依存しない。 */
(function(){
  const KEY='library-theme', root=document.documentElement, link=document.getElementById('theme-game'), meta=document.querySelector('meta[name=theme-color]');
  const store={get(){try{return localStorage.getItem(KEY)}catch(e){return null}},set(v){try{localStorage.setItem(KEY,v)}catch(e){}}};
  const header=document.querySelector('.site-header');
  const toggle=document.createElement('button');
  toggle.type='button';toggle.className='theme-toggle';
  function apply(mode){
    const light=mode==='light';
    if(link)link.media=light?'not all':'all';
    root.dataset.theme=light?'light':'game';
    if(meta)meta.content=light?'#f6f5f1':'#101721';
    toggle.setAttribute('aria-pressed',String(light));
    toggle.setAttribute('aria-label',light?'ダークテーマに切り替える':'ライトテーマに切り替える');
    toggle.title=light?'ダークテーマに切り替える':'ライトテーマに切り替える';
    toggle.innerHTML=light?'<span aria-hidden="true">◐</span> ダーク':'<span aria-hidden="true">☼</span> ライト';
  }
  toggle.addEventListener('click',()=>{const next=root.dataset.theme==='light'?'game':'light';store.set(next);apply(next);});
  apply(store.get()==='light'?'light':'game');
  if(header)header.appendChild(toggle);

  const top=document.createElement('button');
  top.type='button';top.className='to-top';top.hidden=true;
  top.setAttribute('aria-label','ページの先頭へ戻る');
  top.innerHTML='<span aria-hidden="true">▲</span> 上へ';
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  top.addEventListener('click',()=>{window.scrollTo({top:0,behavior:reduce.matches?'auto':'smooth'});const m=document.getElementById('main');if(m)m.focus({preventScroll:true});});
  document.body.appendChild(top);
  let ticking=false;
  function check(){ticking=false;top.hidden=window.scrollY<600;}
  window.addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(check);}},{passive:true});
  window.addEventListener('hashchange',()=>setTimeout(check,0));
  check();

  document.addEventListener('keydown',e=>{
    if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
    const box=document.querySelector('#global-search input, .toolbar input[type=search], .toolbar input[type=text], .toolbar input:not([type])');
    if(box){e.preventDefault();box.focus();box.select&&box.select();}
  });
})();
