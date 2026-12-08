'use strict';
(()=>{
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=x=>String(x??'').normalize('NFKC').toLowerCase().replace(/[\s・:：\-ー〜~!！?？'"『』「」（）()]/g,'');
const humanDate=d=>String(d).replace(/^(\d{4})-(\d{2})-(\d{2})$/,(_,y,m,dd)=>`${y}年${Number(m)}月${Number(dd)}日`).replace(/^(\d{4})-(\d{2})$/,(_,y,m)=>`${y}年${Number(m)}月`).replace(/^(\d{4})$/,'$1年');
const PAGE=400;
let rows=null,studied=null;
function data(){
  if(rows)return rows;
  const A=window.ALMANAC||{items:[],platforms:[],sources:[]};
  studied=new Map();
  const variants=name=>{const base=String(name).replace(/[（(][^）)]*[）)]\s*$/,'').trim();const v=[name,base];const m=base.match(/^(.*\s)(\S{1,2})・(\S{1,2})$/);if(m)v.push(m[1]+m[2],m[1]+m[3]);return [...new Set(v.map(norm))];};
  const byYear=new Map();
  for(const g of window.GAMES||[]){g._nv=variants(g.name);for(const v of g._nv){const k=v+'|'+g.year;if(!studied.has(k))studied.set(k,[]);studied.get(k).push(g);}if(!byYear.has(g.year))byYear.set(g.year,[]);byYear.get(g.year).push(g);}
  const pick=(t,y,p)=>{const nt=norm(t);let c=studied.get(nt+'|'+y);if(!c)c=(byYear.get(y)||[]).filter(g=>g._nv.some(v=>nt.startsWith(v)&&(v.length>=4||/^[a-z]/.test(nt.slice(v.length)))));if(!c.length)return;const n=norm(p);const g=c.find(g=>g.platforms.some(q=>norm(q).includes(n)||n.includes(norm(q))));return g&&g.id;};
  rows=A.items.map(([date,title,p,pub,s,wiki])=>{const year=Number(date.slice(0,4));return{date,title,year,platform:A.platforms[p],pub,src:A.sources[s],wiki,key:norm(title+' '+pub+' '+A.platforms[p]),game:pick(title,year,A.platforms[p])};});
  return rows;
}
function counts(list,f){const m=new Map();for(const r of list)m.set(f(r),(m.get(f(r))||0)+1);return m;}
let loading=null;
function ensure(){if(window.ALMANAC)return Promise.resolve();return loading||(loading=new Promise((ok,ng)=>{const sc=document.createElement('script');sc.src='almanac.js';sc.onload=ok;sc.onerror=ng;document.head.appendChild(sc);}));}
window.AlmanacPages={ensure,
render(params){
  if(!window.ALMANAC){ensure().then(()=>{if(location.hash.startsWith('#almanac'))window.dispatchEvent(new HashChangeEvent('hashchange'));});return `<div class="wrap"><div class="breadcrumb"><a href="#home">ホーム</a><span>ゲーム年鑑</span></div><div class="page-title"><p class="eyebrow">GAME ALMANAC</p><h1>ゲーム年鑑</h1><p>年鑑データ（約5MB）を読み込んでいます…</p></div></div>`;}
  const all=data(),A=window.ALMANAC||{platforms:[],sources:[]};
  const years=[...counts(all,r=>r.year)].sort((a,b)=>a[0]-b[0]);
  const y=params.get('y')||(params.get('q')?'':String(years.find(([yy])=>yy===1983)?.[0]||years[0]?.[0]||''));
  const decades=[...new Set(years.map(([yy])=>Math.floor(yy/10)*10))];
  return `<div class="wrap"><div class="breadcrumb"><a href="#home">ホーム</a><span>ゲーム年鑑</span></div>
<div class="page-title"><p class="eyebrow">GAME ALMANAC</p><h1>ゲーム年鑑</h1><p>日本で発売された家庭用・携帯ゲーム機のソフトと、アーケード作品を、発売日の順に収録しています（全${all.length.toLocaleString('ja-JP')}件・${A.platforms.length}機種）。年を選ぶか、作品名・機種名・発売元で全期間を検索できます。</p></div>
<div class="notice"><strong>この年鑑の資料</strong><p>発売日・タイトル・発売元は、Wikipedia日本語版の機種別「ゲームタイトル一覧」（二次資料、各ページの版番号を記録）から機械的に取り出しました。日本語版に一覧がないX68000・FM TOWNS・バーチャルボーイは英語版の一覧から取り、日本語版に記事がない作品はローマ字表記のままです。日本での発売日が載っている行だけを収録し、海外のみの発売や発売中止の作品は除いています。廉価版・同梱版などが別の行になっている場合があります。神話との関係や開発秘話を調べた作品には「研究ページ」の印を付けています。</p></div>
<div class="year-nav almanac-years" aria-label="年代と年">${decades.map(d=>`<div class="almanac-decade"><strong>${d}年代</strong>${years.filter(([yy])=>Math.floor(yy/10)*10===d).map(([yy,n])=>`<a href="#almanac?y=${yy}"${String(yy)===y?' aria-current="page"':''}>${yy}<small>${n.toLocaleString('ja-JP')}</small></a>`).join('')}</div>`).join('')}</div>
<form class="toolbar almanac-toolbar" id="almanac-filter"><label>作品名・発売元で探す<input name="q" type="search" value="${esc(params.get('q')||'')}" placeholder="ドラゴンクエスト、カプコン…"></label><label>発売年<select name="y"><option value="">全期間</option>${years.map(([yy,n])=>`<option value="${yy}"${String(yy)===y?' selected':''}>${yy}年（${n}件）</option>`).join('')}</select></label><label>機種<select name="p"><option value="">すべての機種</option>${A.platforms.map(p=>`<option${p===params.get('p')?' selected':''}>${esc(p)}</option>`).join('')}</select></label></form>
<p class="result-count" id="almanac-count" aria-live="polite"></p>
<div class="table-scroll"><table class="release-table almanac-table"><thead><tr><th scope="col">日本での発売日</th><th scope="col">タイトル</th><th scope="col">機種</th><th scope="col">発売元</th><th scope="col">出典</th></tr></thead><tbody id="almanac-body"></tbody></table></div>
<div class="button-row"><button type="button" class="btn secondary" id="almanac-more" hidden>さらに表示</button></div>
<section class="source-page-section"><h2>出典にした一覧ページ</h2><ul class="source-list">${A.sources.map(s=>`<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a><small>${esc(s.platform)} · ${s.lang==='en'?'Wikipedia英語版':'Wikipedia日本語版'}（二次資料）· 版番号 ${esc(s.revid)} · ${esc(s.count)}件を収録</small></li>`).join('')}</ul></section></div>`;
},
bind(main){
  const f=main.querySelector('#almanac-filter');if(!f||!window.ALMANAC)return;
  const body=main.querySelector('#almanac-body'),more=main.querySelector('#almanac-more'),count=main.querySelector('#almanac-count');
  let hit=[],shown=0;
  const row=r=>`<tr><td class="release-date">${esc(humanDate(r.date))}</td><th scope="row">${r.game?`<a href="#game/${esc(r.game)}">${esc(r.title)}</a> <span class="label">研究ページ</span>`:esc(r.title)}</th><td>${esc(r.platform)}</td><td>${esc(r.pub)}</td><td>${r.wiki?`<a href="https://ja.wikipedia.org/wiki/${encodeURIComponent(r.wiki)}" target="_blank" rel="noopener noreferrer">記事</a> · `:''}<a href="${esc(r.src.url)}" target="_blank" rel="noopener noreferrer">一覧</a></td></tr>`;
  const page=()=>{body.insertAdjacentHTML('beforeend',hit.slice(shown,shown+PAGE).map(row).join(''));shown=Math.min(hit.length,shown+PAGE);more.hidden=shown>=hit.length;more.textContent=`さらに表示（残り${(hit.length-shown).toLocaleString('ja-JP')}件）`;};
  const update=()=>{
    const q=norm(f.elements.q.value),y=f.elements.y.value,p=f.elements.p.value;
    hit=data().filter(r=>(!y||String(r.year)===y)&&(!p||r.platform===p)&&(!q||r.key.includes(q)));
    body.innerHTML='';shown=0;page();
    count.textContent=`${hit.length.toLocaleString('ja-JP')}件${y?`（${y}年）`:'（全期間）'}${p?`・${p}`:''}`;
    if(!hit.length)body.innerHTML='<tr><td colspan="5">該当する作品はありません。条件を変えてください。</td></tr>';
    const qs=new URLSearchParams();if(y)qs.set('y',y);if(p)qs.set('p',p);if(f.elements.q.value)qs.set('q',f.elements.q.value);
    const h='#almanac'+(qs.toString()?'?'+qs:'');if(location.hash!==h){history.replaceState(null,'',h);main.dataset.route=h.slice(1);}
  };
  f.addEventListener('submit',e=>e.preventDefault());
  f.elements.q.addEventListener('input',()=>{if(f.elements.q.value&&f.elements.y.value&&!f.dataset.touchedYear)f.elements.y.value='';update();});
  f.elements.y.addEventListener('change',()=>{f.dataset.touchedYear='1';update();});
  f.elements.p.addEventListener('change',update);
  more.addEventListener('click',page);
  update();
}};
})();
