/* VITRAIL — コンパクト表示。選ぶものは折りたたみ、押すと開く。設定「画面をコンパクトに」で元の並びに戻る。 */
(()=>{
'use strict';
const A=VITRAIL_API,{$,h,P,DEF,ui}=A,on=(n,f)=>document.addEventListener('vt:'+n,e=>f(e.detail||{}));
DEF.u_compact=true;if(P.u_compact===undefined)P.u_compact=true;DEF.u_oval=true;if(P.u_oval===undefined)P.u_oval=true;
ui.folds=ui.folds||{};
const q=s=>document.querySelector(s),pick=q('.pick'),lead=q('.lead'),tip=$('tip'),gal=q('.gallery'),quests=q('.quests'),info=q('.info');
const mk=(id,name,...kids)=>{const note=h('span',{class:'fnote'}),s=h('summary',{},h('b',{text:name}),note),d=h('details',{id,class:'fold1'},s,h('div',{class:'fbody'},...kids));d.note=t=>note.textContent=t;s.addEventListener('click',e=>{if(!P.u_compact){e.preventDefault();return;}ui.folds[id]=!d.open;A.saveUi();});return d;};
/* 選曲: 画廊・依頼・はじめに */
const folds=h('div',{class:'folds'});pick.after(folds);
const fGal=mk('foldGal','曲をえらぶ',gal),fQ=mk('foldQuests','今日の依頼',quests),fLead=mk('foldLead','進み具合とこつ');
folds.append(fGal,fQ,fLead);
const fTools=mk('foldTools','さがす・並べ替え・おまかせ',q('.gallery .tools'),q('.gallery .picks'));gal.prepend(fTools);
/* 曲の札: 試聴の場所・歌詞・説明・練習 */
const fOps=mk('foldOps','くわしく・歌詞・練習');
const opsRow=h('div',{class:'row'},$('prePos'),q('.info [data-open=lyrics]'));
fOps.lastChild.append($('caption'),$('modeNote'),opsRow,$('more'),$('practice'));info.append(fOps);
const all=[fGal,fQ,fLead,fTools,fOps];
/* 上の道しるべ: よく使うものだけ残す */
const nav=q('.top nav'),menu=h('button',{type:'button',id:'navMenu','aria-expanded':'false',text:'☰ ほか'});nav.append(menu);
const keepNav=b=>b===menu||b.id==='navDecor'||b.dataset.open==='settings'||/全画面/.test(b.textContent);
for(const b of nav.children)b.classList.toggle('extra',!keepNav(b));
menu.onclick=()=>{const o=nav.classList.toggle('openall');menu.setAttribute('aria-expanded',o);menu.textContent=o?'× 閉じる':'☰ ほか';};
const open=(...l)=>{if(!P.u_compact)return;for(const d of l){d.open=true;ui.folds[d.id]=true;}A.saveUi();};
$('botnav').addEventListener('click',e=>{const s=e.target.closest('button')?.dataset.s;if(s==='.gallery')open(fGal);if(s==='.quests')open(fQ);},true);
addEventListener('keydown',e=>{if(e.code==='Slash'&&!e.target.closest?.('input,textarea,select,dialog')&&A.state==='home'&&!q('dialog[open]'))open(fGal,fTools);},true);
function notes(){const n=A.tracks.filter(t=>A.bestRec(t)?.accuracy>=A.C.CLEAR).length,d=quests.querySelectorAll('.q.done').length,f=$('search').value||$('filter').value!=='all';fGal.note(`${A.tracks.length}曲 ・ 完成 ${n}`);fQ.note(`${d} / ${quests.querySelectorAll('.q').length}`);fLead.note(quests.querySelector('.lvbox b')?.textContent||'');fTools.note(f?'絞り込み中':'');}
new MutationObserver(notes).observe(quests,{childList:true,subtree:true});for(const n of['pick','grid'])on(n,notes);
let was=null;function apply(){const c=!!P.u_compact;document.body.classList.toggle('compact',c);A.resize();if(c===was)return;was=c;for(const d of all)d.open=c?!!ui.folds[d.id]:true;
 if(c)fLead.lastChild.append(lead,tip);else{pick.before(lead);folds.before(tip);}notes();for(const[b]of boxes())b?.foldShow?.();}
on('apply',apply);
/* 画面（模様替え・設定・工房）: 見出しを押すと開く。ひとつ開くと前は閉じる */
const last={};
const groups=box=>{const g=[];let cur=null;for(const e of box.children){if(e.tagName==='H3'){cur={head:e,body:[]};g.push(cur);}else if(cur)cur.body.push(e);}return g;};
function foldHeads(box,key){
 const gs=groups(box);if(gs.length<2)return;
 const now=g=>g.body.flatMap(e=>[...e.querySelectorAll('[aria-pressed=true]')]).map(b=>b.textContent.trim())[0]||'';
 const show=()=>{for(const g of gs){const o=!P.u_compact||last[key]===g.head.dataset.name;g.head.setAttribute('aria-expanded',o);g.head.dataset.now=o?'':now(g);for(const e of g.body)e.classList.toggle('fhide',!o);}};
 for(const g of gs){const x=g.head;if(x.dataset.name)continue;x.dataset.name=x.textContent;x.classList.add('fhead');x.tabIndex=0;x.setAttribute('role','button');const t=()=>{if(!P.u_compact)return;last[key]=last[key]===x.dataset.name?null:x.dataset.name;box.foldShow();if(last[key])x.scrollIntoView({block:'nearest'});};x.addEventListener('click',t);x.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();t();}});}
 box.foldShow=show;show();
}
function boxes(){return[[$('settingsBody'),'set'],[q('#decorD .decor > div:last-child'),'dec'],...[...document.querySelectorAll('#atelierD > div, #atelierD > * > div')].filter(e=>e.querySelector(':scope > h3')).map(e=>[e,'at'])];}
let wait=false;const scan=()=>{wait=false;for(const[b,k]of boxes())if(b)foldHeads(b,k);};
new MutationObserver(l=>{if(wait||!l.some(m=>m.target.closest?.('dialog')||[...m.addedNodes].some(n=>n.tagName==='DIALOG')))return;wait=true;queueMicrotask(scan);}).observe(document.body,{childList:true,subtree:true});
/* 設定の中の検索と目次 */
const sBody=$('settingsBody');
sBody.addEventListener('input',e=>{if(e.target.parentElement===sBody&&e.target.type==='search')sBody.classList.toggle('searching',!!e.target.value);});
$('settings').addEventListener('close',()=>sBody.classList.remove('searching'));
sBody.addEventListener('click',e=>{const b=e.target.closest('#settingsBody > .chips button');if(!b||!P.u_compact)return;const x=[...sBody.children].find(c=>c.tagName==='H3'&&c.dataset.name===b.textContent);if(x&&x.getAttribute('aria-expanded')!=='true')x.click();x?.scrollIntoView({block:'start'});});
A.SCHEMA.find(g=>g[0]==='背景とUI')[1].unshift(['u_compact','画面をコンパクトに（折りたたみ）'],['u_oval','縦長の画面では盤を縦にのばす']);
/* 公開サイトの共通ボタン(戻る・全画面)は、題名の左に置き、演奏中は隠す */
const shelled=()=>document.documentElement.classList.toggle('shelled',!!$('shl-home'));shelled();addEventListener('load',shelled);on('loading',()=>document.documentElement.classList.add('inplay'));on('home',()=>document.documentElement.classList.remove('inplay'));
A.apply();apply();A.refreshPick();
globalThis.VITRAIL_FOLD={all,open,apply};
})();
