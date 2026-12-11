// 「上に戻る」ボタン（Claude Code）。少し下までスクロールすると右下に出る。どのページでも読み込むだけで使える
(function(){
  var css='.to-top{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));z-index:50;'+
    'display:flex;align-items:center;gap:6px;padding:10px 16px;border-radius:999px;border:1px solid var(--gold,#f1cc80);'+
    'background:var(--gold,#f1cc80);color:#18231f;font:inherit;font-weight:700;cursor:pointer;'+
    'box-shadow:0 4px 14px rgba(0,0,0,.45);opacity:0;transform:translateY(12px);pointer-events:none;transition:opacity .2s,transform .2s}'+
    '.to-top.show{opacity:1;transform:none;pointer-events:auto}'+
    '.to-top:hover{filter:brightness(1.08)}'+
    '.to-top:focus-visible{outline:3px solid var(--ink,#fff5dd);outline-offset:3px}'+
    '@media (prefers-reduced-motion:reduce){.to-top{transition:none}}'+
    '@media print{.to-top{display:none}}';
  var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
  var b=document.createElement('button');
  b.type='button'; b.className='to-top'; b.setAttribute('aria-label','ページの上に戻る'); b.tabIndex=-1;
  b.innerHTML='<span aria-hidden="true">▲</span>上へ';
  document.body.appendChild(b);
  var shown=false;
  function update(){
    var s=(window.scrollY||document.documentElement.scrollTop)>500;
    if(s!==shown){shown=s; b.classList.toggle('show',s); b.tabIndex=s?0:-1;}
  }
  b.addEventListener('click',function(){
    var smooth=!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
    var y0=window.scrollY;
    window.scrollTo({top:0,behavior:smooth?'smooth':'auto'});
    // なめらかなスクロールが動かない環境では、少し待ってからそのまま一番上へ
    if(smooth) setTimeout(function(){ if(window.scrollY>=y0) window.scrollTo(0,0); },400);
    var t=document.querySelector('h1')||document.body; if(t!==document.body){t.setAttribute('tabindex','-1'); t.focus({preventScroll:true});}
  });
  window.addEventListener('scroll',update,{passive:true});
  update();
})();
