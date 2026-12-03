/* v0.9 改良500：見やすさの設定・データの書き出しと読み込み・キー操作の一覧・ロビーの小さな便利機能。
   ゲームの規則とAIには触れない。保存キー stellar-mahjong-a11y-v1（見やすさの設定だけ）。 */
(()=>{'use strict';
 const $=s=>document.querySelector(s),KEY='stellar-mahjong-a11y-v1',M=()=>window.StellaMatch;
 const DEF={text:'normal',contrast:false,marks:false,bigtouch:false,vibrate:false,quiet:true};
 let a={...DEF};try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(d&&typeof d==='object'){if(['normal','large','xlarge'].includes(d.text))a.text=d.text;for(const k of ['contrast','marks','bigtouch','vibrate','quiet'])if(typeof d[k]==='boolean')a[k]=d[k];}}catch{}
 let storageOK=true;try{localStorage.setItem('stellar-mahjong-probe','1');localStorage.removeItem('stellar-mahjong-probe');}catch{storageOK=false;}
 function apply(){const b=document.body;b.dataset.text=a.text;b.classList.toggle('hi-contrast',a.contrast);b.classList.toggle('suit-marks',a.marks);b.classList.toggle('big-touch',a.bigtouch);}
 function save(){try{localStorage.setItem(KEY,JSON.stringify(a));}catch{}apply();}
 apply();
 window.V09={get vibrate(){return a.vibrate&&'vibrate' in navigator;},get prefs(){return{...a};},set(k,v){if(k in DEF){a[k]=v;save();}}};

 /* ---------- 設定画面：見やすさとデータ ---------- */
 const row=(id,label,input)=>`<label class="setting-row" for="${id}">${label}${input}</label>`;
 const chk=(id,on)=>`<input id="${id}" type="checkbox" ${on?'checked':''}>`;
 function a11yHTML(){return`<details class="fold settings-fold" id="fold-a11y"><summary>見やすさ</summary>
  ${row('a11y-text','文字の大きさ',`<select id="a11y-text"><option value="normal">ふつう</option><option value="large">大きめ</option><option value="xlarge">とても大きい</option></select>`)}
  ${row('a11y-contrast','くっきり表示（コントラストを強く）',chk('a11y-contrast',a.contrast))}
  ${row('a11y-marks','牌に種類の字を添える（萬・筒・索）',chk('a11y-marks',a.marks))}
  ${row('a11y-bigtouch','ボタンを大きく（指で押しやすく）',chk('a11y-bigtouch',a.bigtouch))}
  ${'vibrate' in navigator?row('a11y-vibrate','自分の番で軽くふるえる（対応端末）',chk('a11y-vibrate',a.vibrate)):''}
  ${row('a11y-quiet','画面を離れたら音楽を止める',chk('a11y-quiet',a.quiet))}
  <p class="fine">キー操作の一覧は <button type="button" class="text-button" id="open-keys">こちら</button>（? キーでも開きます）。</p></details>
  <details class="fold settings-fold" id="fold-data"><summary>データ</summary>
  <p class="fine">この端末に保存している記録と設定を、ファイルに書き出したり、別の端末で読み込んだりできます。読み込むと、ファイルに含まれる記録と設定が上書きされます。</p>
  <div class="buttons"><button type="button" id="data-export">書き出す</button><button type="button" id="data-import">読み込む</button><input type="file" id="data-file" accept="application/json,.json" hidden></div>
  <p class="fine" id="data-note" role="status">${storageOK?`いま保存している量：約 ${size()}${(()=>{try{const x=localStorage.getItem('stellar-mahjong-exported');return /^\d{4}-\d{2}-\d{2}$/.test(x||'')?`・最後に書き出した日 ${x.replace(/-/g,'/')}`:'';}catch{return'';}})()}`:'この端末では保存ができない状態です（プライベートブラウズなど）。'}</p></details>`;}
 function size(){let n=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('stellar-mahjong'))n+=k.length+(localStorage.getItem(k)||'').length;}}catch{}return n<1024?`${n}文字`:`${(n/1024).toFixed(1)}K文字`;}
 function keys(){const out={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('stellar-mahjong')&&k!=='stellar-mahjong-probe')out[k]=localStorage.getItem(k);}}catch{}return out;}
 function exportData(){const d=new Date(),stamp=`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;const blob=new Blob([JSON.stringify({app:'stellar-mahjong',version:1,saved:d.toISOString(),data:keys()},null,1)],{type:'application/json'});const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=`星結び麻雀_記録_${stamp}.json`;l.click();setTimeout(()=>URL.revokeObjectURL(u),1000);try{localStorage.setItem('stellar-mahjong-exported',d.toISOString().slice(0,10));}catch{}note(`${Object.keys(keys()).length}件の記録と設定を書き出しました。`);}
 function note(t){const n=$('#data-note');if(n)n.textContent=t;}
 const importKeys = new Set([
  'stellar-mahjong-v1', 'stellar-mahjong-astral-v1', 'stellar-mahjong-campaigns-v1',
  'stellar-mahjong-cards-v1', 'stellar-mahjong-touch-v1', 'stellar-mahjong-table-v1',
  'stellar-mahjong-a11y-v1', 'stellar-mahjong-lobby-v1'
 ]);
 function importData(file){
  if(!file)return;
  if(file.size>2e6){note('ファイルが大きすぎます（2MBまで）。');return;}
  const reader=new FileReader();
  reader.onerror=()=>note('ファイルを開けませんでした。');
  reader.onload=()=>{
   let entries;
   try{
    const backup=JSON.parse(reader.result);
    if(backup?.app!=='stellar-mahjong'||backup.version!==1||!backup.data||typeof backup.data!=='object'||Array.isArray(backup.data))throw Error();
    entries=Object.entries(backup.data).filter(([key])=>importKeys.has(key));
    if(!entries.length)throw Error();
    for(const [key,raw] of entries){
     if(typeof raw!=='string')throw Error();
     if(key==='stellar-mahjong-table-v1'){
      if(!['emerald','night','sakura','violet','amber'].includes(raw))throw Error();
      continue;
     }
     const value=JSON.parse(raw);
     if(!value||typeof value!=='object'||Array.isArray(value))throw Error();
    }
   }catch{note('星結び麻雀のバックアップ形式を確認してください。');return;}
   const written=[];
   try{
    const original=new Map(entries.map(([key])=>[key,localStorage.getItem(key)]));
    try{
     for(const [key,value] of entries){
      localStorage.setItem(key,value);
      written.push(key);
     }
    }catch{
     // Release space before restoring values, including when storage was full.
     for(const key of written)localStorage.removeItem(key);
     for(const key of written){
      if(original.get(key)!==null)localStorage.setItem(key,original.get(key));
     }
     note('保存できなかったため、読み込み前の記録に戻しました。');
     return;
    }
   }catch{
    note(written.length?'保存に失敗し、一部の記録が復元できなかった可能性があります。':'この端末の記録にアクセスできませんでした。');
    return;
   }
   note(`${entries.length}件を読み込みました。画面を読み込み直します…`);
   setTimeout(()=>location.reload(),900);
  };
  reader.readAsText(file);
 }
 function mount(where){
  if(!where||where.querySelector('#fold-a11y'))return;where.insertAdjacentHTML('beforeend',a11yHTML());
  const t=$('#a11y-text');t.value=a.text;t.onchange=()=>{a.text=t.value;save();};
  for(const k of ['contrast','marks','bigtouch','vibrate','quiet']){const b=$('#a11y-'+k);if(b)b.onchange=()=>{a[k]=b.checked;save();};}
  $('#open-keys').onclick=()=>keyHelp();$('#data-export').onclick=exportData;$('#data-import').onclick=()=>$('#data-file').click();$('#data-file').onchange=e=>importData(e.target.files[0]);
 }
 const content=$('#modal-content');
 if(content)new MutationObserver(()=>{if(content.querySelector('#set-drama'))mount(content);}).observe(content,{childList:true});

 /* ---------- キー操作の一覧 ---------- */
 function keyHelp(){M()?.modal(`<h2>キー操作</h2>
  <details class="fold" open><summary>麻雀の対局</summary><ul class="key-list">
  <li><kbd>1</kbd>〜<kbd>9</kbd> <kbd>0</kbd> 左から何枚目の牌を選ぶ（同じ数字をもう一度で打牌）</li><li><kbd>←</kbd><kbd>→</kbd> 牌を選ぶ　<kbd>Enter</kbd> 打牌</li>
  <li><kbd>R</kbd> リーチ　<kbd>T</kbd> ツモ・ロン　<kbd>K</kbd> カン　<kbd>H</kbd> おすすめ</li><li><kbd>N</kbd> ポン　<kbd>C</kbd> チー　<kbd>P</kbd>・<kbd>Space</kbd>・<kbd>Esc</kbd> 見送る</li><li><kbd>Z</kbd> ツモ切り　<kbd>L</kbd> 卓の記録をすべて見る</li></ul></details>
  <details class="fold"><summary>遊戯室</summary><ul class="key-list">
  <li><kbd>1</kbd>〜<kbd>8</kbd> ゲームを選んで始める　<kbd>0</kbd> おまかせで選ぶ（選択画面）</li><li><kbd>Enter</kbd> いちばん目立つボタン　<kbd>1</kbd>〜<kbd>9</kbd> 手札を選ぶ</li>
  <li><kbd>P</kbd> パス・降りる・スタンド　<kbd>H</kbd> おすすめ　<kbd>A</kbd> おまかせ　<kbd>S</kbd> 速さ　<kbd>L</kbd> 記録　<kbd>R</kbd> 遊び方</li>
  <li><kbd>N</kbd> 次のハンド・次の回　<kbd>M</kbd> 手札を混ぜる（ババ抜き）　<kbd>U</kbd> 待った（盤）</li><li><kbd>←</kbd><kbd>↑</kbd><kbd>→</kbd><kbd>↓</kbd> 盤の上を動く　<kbd>Enter</kbd> 置く　<kbd>Esc</kbd> やめる</li></ul></details>
  <details class="fold"><summary>物語・そのほか</summary><ul class="key-list"><li><kbd>Enter</kbd>・<kbd>Space</kbd>・<kbd>→</kbd> 会話を進める　<kbd>←</kbd> ひとつ戻る</li><li><kbd>A</kbd> オート　<kbd>L</kbd> 読み返し　<kbd>H</kbd> 文字の欄を隠す　<kbd>S</kbd> 既読スキップ</li><li><kbd>?</kbd> この一覧</li><li><kbd>Esc</kbd> 開いている画面を閉じる</li></ul></details>`);}
 document.addEventListener('keydown',e=>{if(e.key!=='?'||e.ctrlKey||e.metaKey||e.altKey)return;const t=(e.target.tagName||'').toLowerCase();if(['input','select','textarea'].includes(t)||$('#modal').open)return;e.preventDefault();keyHelp();});

 /* ---------- 画面を離れたら音楽を止める ---------- */
 let paused=false;
 document.addEventListener('visibilitychange',()=>{const cfg=M()?.cfg;if(!cfg||!window.Sound||!a.quiet)return;if(document.hidden){if(Sound.enabled){paused=true;Sound.set({enabled:false});}}else if(paused){paused=false;if(cfg.music)Sound.set({enabled:true});}});

 /* ---------- ロビー：おまかせで選ぶ・あいさつ・ページ上部へ・本文へ ---------- */
 const filters=$('.filters');
 if(filters&&!$('#random-char')){const b=document.createElement('button');b.id='random-char';b.type='button';b.textContent='おまかせ';b.title='キャラクターをおまかせで選ぶ';filters.append(b);
  b.onclick=()=>{const cards=[...document.querySelectorAll('#roster [data-char]')].filter(x=>!x.classList.contains('selected'));const c=cards[Math.floor(Math.random()*cards.length)];if(c){c.click();c.scrollIntoView({block:'nearest',behavior:'smooth'});c.focus({preventScroll:true});}};}
 const prof=$('#selected-profile');
 function greet(){if(!prof||prof.querySelector('.greet'))return;const h=new Date().getHours(),w=h<5?'夜ふかしですね':h<11?'おはようございます':h<17?'こんにちは':'こんばんは';const top=prof.querySelector('.profile-top h2');if(!top)return;const p=document.createElement('p');p.className='greet';p.textContent=`${w}。今日も一局いかがですか？`;prof.querySelector('.profile-top').after(p);}
 if(prof){new MutationObserver(greet).observe(prof,{childList:true});greet();}
 // 名簿：矢印キーで移動
 $('#roster')?.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;const list=[...document.querySelectorAll('#roster [data-char]')];const i=list.indexOf(document.activeElement);if(i<0)return;e.preventDefault();const cols=getComputedStyle($('#roster')).gridTemplateColumns.split(' ').length||5;
  const j=e.key==='Home'?0:e.key==='End'?list.length-1:e.key==='ArrowLeft'?i-1:e.key==='ArrowRight'?i+1:e.key==='ArrowUp'?i-cols:i+cols;list[Math.max(0,Math.min(list.length-1,j))].focus();});
 const top=document.createElement('button');top.id='to-top';top.type='button';top.textContent='↑ 上へ';top.setAttribute('aria-label','ページの上へ');top.hidden=true;document.body.append(top);top.onclick=()=>window.scrollTo({top:0,behavior:'smooth'});
 addEventListener('scroll',()=>{top.hidden=window.scrollY<700||document.body.classList.contains('playing');},{passive:true});
 const skip=document.createElement('a');skip.href='#roster';skip.className='skip-link';skip.textContent='キャラクター選びへ移動';document.body.prepend(skip);
 skip.onclick=e=>{e.preventDefault();const t=document.body.classList.contains('playing')?$('#hand'):$('#roster [data-char]');t?.focus();};
 // フッター：キー操作
 const foot=document.querySelector('footer');if(foot&&!$('#foot-keys')){const b=document.createElement('button');b.id='foot-keys';b.type='button';b.className='text-button';b.textContent='キー操作';b.onclick=keyHelp;foot.append(' · ',b);}
 // 保存できない時のお知らせ
 if(!storageOK){const n=document.createElement('p');n.className='storage-warn';n.setAttribute('role','status');n.textContent='この端末では記録を保存できない状態です（プライベートブラウズなど）。遊ぶことはできますが、閉じると記録は残りません。';$('#lobby')?.prepend(n);}
 window.KeyHelp=keyHelp;
})();

/* ---------- ロビー：前回の選択を覚える・お気に入り・まだ対局していない仲間 ---------- */
(()=>{'use strict';
 const $=s=>document.querySelector(s),KEY='stellar-mahjong-lobby-v1',M=()=>window.StellaMatch,C=window.CHARACTERS||[];
 let L={char:null,mode:null,style:null,level:null,fav:[],favOnly:false};
 try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(d&&typeof d==='object'){if(Number.isInteger(d.char)&&C[d.char])L.char=d.char;for(const k of ['mode','style','level'])if(typeof d[k]==='string'&&d[k].length<20)L[k]=d[k];if(Array.isArray(d.fav))L.fav=d.fav.filter(i=>Number.isInteger(i)&&C[i]).slice(0,15);L.favOnly=d.favOnly===true;}}catch{}
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(L));}catch{}};
 const sel={mode:'#match-mode',style:'#play-style',level:'#cpu-level'};
 // 前回の設定を戻す（選択肢にある値だけ）
 for(const [k,q] of Object.entries(sel)){const s=$(q);if(!s)continue;if(L[k]&&[...s.options].some(o=>o.value===L[k])){s.value=L[k];s.dispatchEvent(new Event('change'));}s.addEventListener('change',()=>{L[k]=s.value;save();});}
 if(L.char!==null&&M()&&M().selected!==L.char){const b=$(`#roster [data-char="${L.char}"]`);if(b)b.click();}
 const met=()=>{try{const d=JSON.parse(localStorage.getItem('stellar-mahjong-v1')||'{}');return new Set(Array.isArray(d.met)?d.met:[]);}catch{return new Set();}};
 function decorate(){
  const m=met();document.querySelectorAll('#roster [data-char]').forEach(b=>{const i=+b.dataset.char;b.classList.toggle('fav',L.fav.includes(i));b.classList.toggle('unmet',!m.has(C[i]?.id));});
  const roster=$('#roster');if(roster)roster.classList.toggle('fav-only',L.favOnly&&L.fav.length>0);
  const prof=$('#selected-profile'),i=M()?.selected;if(prof&&Number.isInteger(i)&&!prof.querySelector('#fav-toggle')){const on=L.fav.includes(i);const b=document.createElement('button');b.id='fav-toggle';b.type='button';b.className='text-button';b.setAttribute('aria-pressed',String(on));b.textContent=on?'★ お気に入り':'☆ お気に入りに入れる';b.onclick=()=>{L.fav=on?L.fav.filter(x=>x!==i):[...L.fav,i];save();b.remove();decorate();};prof.querySelector('.profile-top div')?.append(b);}
  if(Number.isInteger(i)&&L.char!==i){L.char=i;save();}
  const fb=$('#fav-filter');if(fb){fb.hidden=!L.fav.length;fb.classList.toggle('active',L.favOnly&&L.fav.length>0);fb.setAttribute('aria-pressed',String(L.favOnly));}
 }
 const filters=$('.filters');if(filters&&!$('#fav-filter')){const b=document.createElement('button');b.id='fav-filter';b.type='button';b.textContent='★';b.title='お気に入りだけ表示';b.onclick=()=>{L.favOnly=!L.favOnly;save();decorate();};filters.insertBefore(b,$('#random-char'));}
 const roster=$('#roster');if(roster)new MutationObserver(decorate).observe(roster,{childList:true});
 const prof=$('#selected-profile');if(prof)new MutationObserver(()=>{if(!prof.querySelector('#fav-toggle'))decorate();}).observe(prof,{childList:true});
 decorate();
})();

/* ---------- v0.9 第4弾：ロビーの要約・今日のおすすめ・設定の小物 ---------- */
(()=>{'use strict';
 const $=s=>document.querySelector(s),M=()=>window.StellaMatch,C=window.CHARACTERS||[];
 // 対局を始める前に、いまの設定をひと目で
 const start=$('#start');
 if(start&&!$('#start-summary')){const p=document.createElement('p');p.id='start-summary';p.className='start-summary';p.setAttribute('aria-live','polite');start.before(p);
  const txt=id=>{const s=$(id);return s?s.options[s.selectedIndex]?.text.split(/[ —（]/)[0]:'';};
  const upd=()=>{p.textContent=`${txt('#match-mode')}・${txt('#play-style')}・CPU ${txt('#cpu-level')}`;};
  ['#match-mode','#play-style','#cpu-level'].forEach(id=>$(id)?.addEventListener('change',upd));upd();}
 // 今日のおすすめ（日付で決まる。毎日1人）
 const d=new Date(),seed=d.getFullYear()*372+d.getMonth()*31+d.getDate(),today=C.length?seed%C.length:-1;
 function mark(){document.querySelectorAll('#roster [data-char]').forEach(b=>b.classList.toggle('today',+b.dataset.char===today));}
 const roster=$('#roster');if(roster){new MutationObserver(mark).observe(roster,{childList:true});mark();}
 // 設定：見やすさを元に戻す・効果音を試す
 const content=$('#modal-content');
 if(content)new MutationObserver(()=>{const f=content.querySelector('#fold-a11y');if(!f||f.querySelector('#a11y-reset'))return;
  const row=document.createElement('div');row.className='buttons a11y-tools';row.innerHTML='<button type="button" id="sfx-test">効果音を試す</button><button type="button" id="a11y-reset" class="quiet">見やすさを元に戻す</button>';f.append(row);
  $('#sfx-test').onclick=()=>{try{Sound.init?.();Sound.sfx?.('select');setTimeout(()=>Sound.sfx?.('peng'),260);}catch{}};
  $('#a11y-reset').onclick=()=>{for(const [k,v] of Object.entries({text:'normal',contrast:false,marks:false,bigtouch:false,vibrate:false,quiet:true}))window.V09.set(k,v);
   const t=$('#a11y-text');if(t)t.value='normal';['contrast','marks','bigtouch','vibrate'].forEach(k=>{const b=$('#a11y-'+k);if(b)b.checked=false;});const q=$('#a11y-quiet');if(q)q.checked=true;};
 }).observe(content,{childList:true,subtree:true});
 window.V09.today=today;
})();

/* ---------- 予期しない問題が起きた時のお知らせ（同じ内容は一度だけ） ---------- */
(()=>{const seen=new Set();function toast(msg){if(/NotAllowed|AbortError|play\(\)|interrupted|ResizeObserver|Script error/i.test(msg))return;if(seen.has(msg)||seen.size>5)return;seen.add(msg);const t=document.createElement('div');t.className='err-toast';t.setAttribute('role','alert');t.innerHTML='問題が起きました。動かない時は画面を読み込み直してください。記録は区切りごとに保存されています。<button type="button">閉じる</button>';t.querySelector('button').onclick=()=>t.remove();document.body.append(t);setTimeout(()=>t.remove(),12000);}
 addEventListener('error',e=>{if(e.target&&e.target!==window)return;toast(String(e.message||''));});
 addEventListener('unhandledrejection',e=>toast(String(e.reason?.message||e.reason||'')));
 window.V09.toast=toast;})();

/* ---------- v0.9 第7弾：キャラクターごとの戦績・名簿の数・音量の表示 ---------- */
(()=>{'use strict';
 const $=s=>document.querySelector(s),M=()=>window.StellaMatch,C=window.CHARACTERS||[];
 const rec=()=>{try{return JSON.parse(localStorage.getItem('stellar-mahjong-v1')||'{}')||{};}catch{return{};}};
 function charLine(){const prof=$('#selected-profile'),i=M()?.selected;if(!prof||!Number.isInteger(i)||prof.querySelector('.char-rec'))return;
  const v=(rec().byChar||{})[C[i]?.id];const p=document.createElement('p');p.className='char-rec';p.textContent=Array.isArray(v)&&v[0]?`${C[i].name}で ${v[0]}回対局・1位 ${v[1]}回（${Math.round(v[1]/v[0]*100)}%）`:`${C[i].name}ではまだ対局していません`;
  (prof.querySelector('.profile-bio')||prof).after(p);
  if(i===window.V09.today){const t=document.createElement('p');t.className='today-pick';t.textContent='✿ 今日のおすすめの仲間です';p.after(t);}}
 function rosterInfo(){const r=rec(),by=r.byChar||{},met=new Set(Array.isArray(r.met)?r.met:[]);
  document.querySelectorAll('#roster [data-char]').forEach(b=>{const c=C[+b.dataset.char];if(!c)return;const v=by[c.id];const t=Array.isArray(v)&&v[0]?`${c.name}：${v[0]}回対局・1位 ${v[1]}回`:c.name;if(b.title!==t)b.title=t;});
  const h=[...document.querySelectorAll('#lobby h2')].find(x=>/あなたのキャラクター/.test(x.textContent));if(h){let s=h.querySelector('.unmet-n');if(!s){s=document.createElement('small');s.className='unmet-n';h.append(s);}const n=C.filter(c=>!met.has(c.id)).length;s.textContent=n?`まだ同じ卓を囲んでいない仲間 ${n}人`:'15人全員と対局しました';}
  const fb=$('#fav-filter');if(fb){const n=document.querySelectorAll('#roster .character.fav').length;fb.textContent=n?`★ ${n}`:'★';}}
 const prof=$('#selected-profile');if(prof)new MutationObserver(charLine).observe(prof,{childList:true});charLine();
 const roster=$('#roster');if(roster)new MutationObserver(()=>setTimeout(rosterInfo)).observe(roster,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});rosterInfo();
 // 設定：音量のつまみに今の値を表示
 const content=$('#modal-content');
 if(content)new MutationObserver(()=>{for(const id of ['set-volume','set-fx']){const r=content.querySelector('#'+id);if(!r||r.nextElementSibling?.classList.contains('vol-out'))continue;const o=document.createElement('output');o.className='vol-out';o.htmlFor=id;const u=()=>{o.textContent=Math.round(r.value*100)+'%';};u();r.addEventListener('input',u);r.after(o);}}).observe(content,{childList:true,subtree:true});
})();

/* ---------- 対局を始めたら卓が見える位置へ（ロビーを下まで見てから始めると卓が画面外になっていた） ---------- */
(()=>{let was=document.body.classList.contains('playing');new MutationObserver(()=>{const now=document.body.classList.contains('playing');if(now&&!was)window.scrollTo({top:0,behavior:'instant'});was=now;}).observe(document.body,{attributes:true,attributeFilter:['class']});})();
