// 天秤の手帳。盤面は読むだけ。経路は既知のマス、試し引きは別の乱数を使う。
(() => {
  const E=window.EG, V=E.M1;
  const q=s=>document.querySelector(s), dialog=q('#folio'), main=q('#folio main'), nav=q('#folio nav');
  const prefs=E.prefs={steady:matchMedia('(prefers-reduced-motion: reduce)').matches,calm:matchMedia('(prefers-reduced-motion: reduce)').matches};
  try{Object.assign(prefs,JSON.parse(localStorage.getItem('tenbin_book_1')||'{}'));}catch{}
  function persist(){
    try{localStorage.setItem('tenbin_book_1',JSON.stringify(prefs));}
    catch{note(main,'この端末では設定を保存できません。');}
  }
  function el(parent,tag,text,cls){
    const a=document.createElement(tag);
    if(text!=null)a.textContent=text;
    if(cls)a.className=cls;
    parent.append(a);return a;
  }
  function btn(parent,label,fn,pressed){
    const b=el(parent,'button',label);b.onclick=fn;
    if(pressed!=null)b.setAttribute('aria-pressed',String(pressed));
    return b;
  }
  const heading=t=>el(main,'h2',t), note=(a,t)=>el(a,'p',t), stat=(a,t)=>el(a,'div',t,'stat');
  const grid=()=>el(main,'div',null,'grid'), tools=(p=main)=>el(p,'div',null,'tools');
  function box(g,name){const a=el(g,'article');el(a,'h3',name);return a;}
  function meter(a,n,max){const m=el(a,'meter');m.max=max||1;m.value=n;m.setAttribute('aria-label',n+' / '+max);}
  const names=ids=>ids.map(i=>E.CARDS[i]?.name||i).join('・')||'なし';
  const count=(ids,id)=>ids.filter(i=>i===id).length;
  const mates=id=>E.CARD_PARTNER[id]||[];
  const signed=n=>n===0?'均衡':(n<0?'保存 ':'侵食 ')+Math.abs(n).toFixed(1);
  const pathName=r=>'第'+r.ch+'章 '+(r.floor>3?'章の主':r.floor+'層');
  const statuses=u=>u.status.map(t=>(E.STATUS_NAME[t.id]||t.id)+(t.turns>0?' 残'+t.turns:'')).join('・')||'異常なし';
  const direction=(x,y)=>['北','北東','東','南東','南','南西','西','北西'][E.dirIndex(Math.sign(x),Math.sign(y))]||'足元';
  const order=(a,b)=>a-b;
  let S,P,F,tab=0,target=null,trial=[],trialSize=3,word='',scope='所持',sort='名前',picked=[],current,enemyOnly=false;
  const floorKey=()=>[S.cycle,S.seed,S.layer,S.chapter,S.floorNo].join('/');
  function known(t){return t && F.seen[t.y*F.w+t.x];}
  function around(){return F.units.filter(u=>u.id!=='p'&&u.hp>0&&E.isVisible(S,u.x,u.y)).sort((a,b)=>E.F.cheb(a,P)-E.F.cheb(b,P));}
  function chapterAdvice(){
    return ['','灯火台に触れて帰ると、灯した数に応じて残響が増える。','水に雷を重ねる時は自分の足元も確かめよう。','セリアの依頼は章ごとに一枚。2層目以降の宝箱を探そう。','塔は12手ごとに傾く。隣の空きと壁を確認しよう。','光の帯は8手ごとに移る。光の中では霊が弱る。'][S.chapter];
  }
  function situation(){
    heading(E.CHAPTER_NAME[S.chapter]+'　'+(S.cycle||1)+'周目');
    const g=grid(), a=box(g,'レン　体力 '+P.hp+' / '+P.hpMax);
    meter(a,P.hp,P.hpMax);
    stat(a,'薬 '+(S.inv.items?.i01||0)+'　残響 '+S.inv.echo);
    note(a,'攻撃 '+P.atk+'　防御 '+P.def+'　魔力 '+P.mag+'　耐性 '+P.res);
    note(a,statuses(P));
    const b=box(g,'次の一手');
    if(V.ui.mode==='hub'){
      stat(b,E.M2.departInfo(S).label);
      if(E.M2.unfinishedEnding(S))note(b,'最終戦は勝利済み。出発で踏破記録から結末へ進める。');
      else if(E.M2.departInfo(S).boss && !S.finale)note(b,S.chapter===5?'封護、突破、決闘の順。封護で置いた罠は突破時に自分も踏む。':'体力全回復で決闘へ。手札は5枚。灯は通常3つ。凍結・崩れの時は1つ。');
      else note(b,S.retry&&S.finale?'決闘から。主の体力'+(S.finale.def?'−10%':'+10%')+(S.finale.breach?'、むき出し'+E.breachRounds(S)+'ラウンド。':'。'):'②で札を整え、④で部屋を守る。出発後は扉から③の下見ができる。');
    }else if(V.def && /^def/.test(V.ui.mode)){
      stat(b,'設置済み '+V.def.spent+'　残り '+S.inv.echo);
      note(b,V.def.finale?'突破は同じ部屋。罠を踏むと灯りがさらに6減る。':'調査で配置を下見。波の間に罠は巻き直る。');
    }else if(S.duel&&!S.duel.done){
      const d=S.duel,u=E.getUnit(S,d.boss), n=E.duelExpect(S);
      stat(b,u.name+'　'+u.hp+' / '+u.hpMax);
      meter(b,u.hp,u.hpMax);
      note(b,statuses(u)+'　灯 '+d.energy);
      if(n!=null) el(b,'p','待機後の体力見込 '+Math.max(0,P.hp-n)+(n>=P.hp?'　致命傷':''),n>=P.hp?'warn':'stat');
      if(d.intent?.key==='storm'&&E.F.terrain(F,P.x,P.y)==='water'){
        const t=E.save.deserialize(E.save.serialize(S));E.F.setTerrain(t.floor,P.x,P.y,null);
        note(b,'雷雨の比較　水上 '+n+' ／ 同じ位置が陸なら '+E.duelExpect(t));
      }
    }else if(S.duel?.done){
      stat(b,'章の主を撃破');
      note(b,'中央の階段に乗ると踏破記録が開く。');
    }else{
      stat(b,'第'+S.floorNo+'層　'+S.turn+'手');
      note(b,chapterAdvice());
      if(S.chapter===4)note(b,'次の軋みまで '+(12-S.turn%12)+'手　'+(Math.floor(S.turn/12)%2?'右':'左')+'へ');
      if(F.light)note(b,(E.isLit(F,P.x)?'光・保存':'影・侵食')+'へ0.1　移動まで '+(8-S.turn%8)+'手');
    }
    const c=box(g,'天秤の精算見込み');
    stat(c,signed(S.balance.value)+' → '+signed(Math.max(-100,Math.min(100,S.balance.value+S.balance.pending))));
    note(c,'未精算 '+signed(S.balance.pending)+'　倒れると侵食+5、失う残響 '+Math.floor(S.inv.echo/2));
    if(S.celia?.accepted)note(c,'兄の刻板 '+[3,4,5].map(n=>n+'章'+(S.celia.got?.[n]?' ✓':' ◇')).join('　'));
    heading('手札と連鎖');
    const hand=grid();
    P.hand.forEach((id,i)=>{
      const f=E.CARDS[id];if(!f)return;
      const a=box(hand,(i+1)+'　'+f.name);
      note(a,f.desc);
      const partners=P.hand.filter(k=>mates(id).includes(k));
      stat(a,'決闘の灯 '+E.duelCost(f)+'　'+(partners.length?'相方 '+names(partners):''));
      if(S.duel&&!S.duel.done) partners.forEach(k=>{
        const need=E.duelCost(f)+E.duelCost(E.CARDS[k]);
        note(a,E.CARDS[k].name+'と合計 '+need+'灯　'+(need>S.duel.energy?'灯不足':'灯は足りる'));
      });
    });
    heading('視界内の相手');
    const enemies=grid();
    for(const u of around()){
      const a=box(enemies,u.name+'　'+direction(u.x-P.x,u.y-P.y)+' '+E.F.cheb(u,P)+'マス');
      stat(a,'体力 '+u.hp+' / '+u.hpMax);
      meter(a,u.hp,u.hpMax);note(a,'攻撃 '+u.atk+'　防御 '+u.def+'　速さ '+u.spd);
      note(a,statuses(u));
    }
    if(!enemies.childElementCount)note(main,'視界内に相手はいない。');
  }
  // 上下左右のみ。未踏の暗がり・未発見の罠を経路判定で漏らさない。
  function route(goal){
    if(!goal||!known(goal))return [];
    const start=P.y*F.w+P.x,end=goal.y*F.w+goal.x,prev=new Map([[start,-1]]),todo=[start];
    const block=new Set(F.traps.filter(t=>t.known&&!t.gone&&prefs.avoid).map(t=>t.y*F.w+t.x));
    for(const c of F.chests)if(!c.opened)block.add(c.y*F.w+c.x);
    for(let i=0;i<todo.length;i++){
      let k=todo[i];
      if(k===end){const path=[];while(k!==-1){path.push(k);k=prev.get(k);}return path.reverse();}
      for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){
        const x=k%F.w+dx,y=Math.floor(k/F.w)+dy,j=y*F.w+x;
        if(!prev.has(j)&&F.seen[j]&&E.F.walkable(F,x,y)&&(j===end||(!block.has(j)&&F.tiles[j]!==E.T.STAIRS))){prev.set(j,k);todo.push(j);}
      }
    }
    return [];
  }
  function atlas(){
    heading('測量図　'+(S.duel?'章の主':S.floorNo+'層'));
    if(V.ui.mode==='inspect'||/^def/.test(V.ui.mode)){note(main,'視察・封護では画面内の地図を使おう。');return;}
    const chests=F.chests.filter(t=>!t.opened&&known(t)), lights=F.lights.filter(t=>!t.lit&&known(t));
    const traps=F.traps.filter(t=>t.known&&!t.gone&&known(t));
    const row=tools();
    function mark(t){target=t?{x:t.x,y:t.y,key:floorKey()}:null;render();}
    if(known(F.stairs))btn(row,'階段へ',()=>mark(F.stairs));
    for(const [name,ls] of [['宝箱',chests],['灯火台',lights]]){
      const reachable=ls.map(t=>[route(t).length,t]).filter(a=>a[0]).sort((a,b)=>a[0]-b[0]);
      if(reachable.length)btn(row,'近い'+name,()=>mark(reachable[0][1]));
    }
    btn(row,'既知の罠を避ける',()=>{prefs.avoid=!prefs.avoid;persist();render();},!!prefs.avoid);
    if(target)btn(row,'目印を消す',()=>mark(null));
    stat(main,'未開封 '+chests.length+'　未点灯 '+lights.length+'　発見済みの罠 '+traps.length);
    const scale=12,cv=el(main,'canvas',null,'plot');cv.width=F.w*scale;cv.height=F.h*scale;
    const ctx=cv.getContext('2d');
    function tile(k,color,size=12){
      const m=(scale-size)/2;ctx.fillStyle=color;ctx.fillRect(k%F.w*scale+m,Math.floor(k/F.w)*scale+m,size,size);
    }
    const idx=t=>t.y*F.w+t.x;
    F.seen.forEach((seen,i)=>{if(seen)tile(i,!F.tiles[i]?'#37333c':F.vis[i]?'#90806e':'#60574f');});
    const path=route(target);path.forEach(i=>tile(i,'#fce4af',4));
    for(const [ls,color,s] of [[traps,'#f56850',8],[lights,'#94db88',7],[chests,'#f8c051',9],[around(),'#ff92b3',6]])for(const t of ls)tile(idx(t),color,s);
    if(known(F.stairs))tile(idx(F.stairs),'#95cfff',10);
    tile(idx(P),'white',10);
    if(target){ctx.strokeStyle='#ffe29a';ctx.lineWidth=2;ctx.strokeRect(target.x*12-1,target.y*12-1,14,14);}
    cv.onclick=e=>{
      const r=cv.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*F.w/r.width),y=Math.floor((e.clientY-r.top)*F.h/r.height);
      if(known({x,y})&&E.F.walkable(F,x,y))mark({x,y});
    };
    stat(main,target?(path.length?'目印まで '+(path.length-1)+'歩　'+direction(target.x-P.x,target.y-P.y):'既知の道だけでは到達できない'):'判明した床を押して目印を置ける。');
    note(main,'白 レン　青 階段　金 宝箱　緑 灯火台　赤 罠　桃 相手');
    note(main,'上下左右での目安。敵や仕掛けは移動し、道が変わることがある。');
  }
  const roles={attack:'攻め',defense:'守り',combo:'連鎖',deck:'山札',position:'位置取り',control:'妨害'};
  const role=c=>roles[c.role]||'その他';
  function art(a,id){
    const cell=E.SPR.cardCell(id);if(!cell)return;
    const cv=el(a,'canvas',null,'art');cv.width=72;cv.height=96;
    const ctx=cv.getContext('2d');ctx.imageSmoothingEnabled=false;
    if(!E.SPR.drawPart(ctx,...cell,0,0,48,64,0,0,72,96))cv.remove();
  }
  function describe(a,id){
    const c=E.CARDS[id];art(a,id);
    stat(a,(E.ELEM[c.el]?.name||'無属性')+'　'+role(c)+'　格'+c.rarity);
    note(a,c.desc);
    note(a,'灯 '+E.duelCost(c)+'　行動 '+c.ap+(c.range?'　射程 '+c.range:'')+(c.poise?'　崩し '+c.poise:''));
    if(mates(id).length)el(a,'small','相方候補　'+names(mates(id)));
  }
  function album(){
    heading('刻板目録　'+new Set(P.owned).size+'種');
    const bar=tools(), inp=el(bar,'input');inp.type='search';inp.placeholder='名前・効果・属性・役割';inp.value=word;
    inp.setAttribute('aria-label',inp.placeholder);
    function select(label,opts,val,change){
      const f=el(bar,'select');f.setAttribute('aria-label',label);
      opts.forEach(k=>el(f,'option',k));f.value=val;f.onchange=()=>{change(f.value);show();};
    }
    select('対象',['所持','デッキ','手持ち','手札','報酬','お気に入り','連鎖あり'],scope,v=>scope=v);
    select('順番',['名前','格の高い順','灯の軽い順','所持の多い順'],sort,v=>sort=v);
    btn(bar,'条件を戻す',()=>{scope='所持';word='';sort='名前';render();});
    const compare=el(main,'section'), result=el(main,'section');
    function show(){
      result.replaceChildren();compare.replaceChildren();
      if(picked.length){
        const g=el(compare,'div',null,'grid');
        for(const id of picked){
          const a=box(g,'比較　'+E.CARDS[id].name);describe(a,id);
          btn(a,'比較を外す',()=>{picked=picked.filter(i=>i!==id);show();});
        }
        if(picked.length===2){
          const [a,b]=picked;stat(compare,'合計 '+(E.duelCost(E.CARDS[a])+E.duelCost(E.CARDS[b]))+'灯　'+(mates(a).includes(b)||mates(b).includes(a)?'連鎖の相方':'組み合わせ指定なし'));
        }
      }
      const fav=prefs.fav||[];
      const list={'デッキ':P.deckList,'手札':P.hand,'手持ち':E.sideboard(P).map(e=>e.id),'報酬':V.ui.mode==='reward'?V.ui.offers:[],'お気に入り':P.owned.filter(id=>fav.includes(id)),'連鎖あり':P.owned.filter(id=>mates(id).some(k=>P.deckList.includes(k)))}[scope]||P.owned;
      const ids=[...new Set(list)].filter(id=>{
        const c=E.CARDS[id];return c&&[c.name,c.desc,E.ELEM[c.el]?.name||'無属性',role(c)].join(' ').includes(word.trim());
      });
      ids.sort((i,j)=>{
        const a=E.CARDS[i],b=E.CARDS[j];
        return (sort==='格の高い順'?b.rarity-a.rarity:sort==='灯の軽い順'?E.duelCost(a)-E.duelCost(b):sort==='所持の多い順'?count(P.owned,j)-count(P.owned,i):0)||a.name.localeCompare(b.name,'ja');
      });
      stat(result,ids.length?ids.length+'種　比較は2枚まで':'条件に合う札はない');
      const g=el(result,'div',null,'grid');
      for(const id of ids){
        const a=box(g,E.CARDS[id].name+'　×'+count(P.owned,id));describe(a,id);
        note(a,'デッキ '+count(P.deckList,id)+'　山 '+count(P.deck,id)+'　捨て札 '+count(P.discard,id));
        const t=tools(a);
        btn(t,fav.includes(id)?'★ 登録済':'☆ 登録',()=>{prefs.fav=fav.includes(id)?fav.filter(k=>k!==id):fav.concat(id);persist();show();},fav.includes(id));
        btn(t,picked.includes(id)?'外す':'比較',()=>{picked=picked.includes(id)?picked.filter(x=>x!==id):picked.concat(id).slice(-2);show();main.scrollTop=0;},picked.includes(id));
      }
    }
    inp.oninput=()=>{word=inp.value;show();};show();
  }
  function lab(){
    heading('調律の稽古');
    const ids=P.deckList;
    const r=tools();
    function deal(n){
      trialSize=n;const pile=ids.slice();trial=[];
      while(pile.length&&trial.length<n)trial.push(pile.splice(Math.floor(Math.random()*pile.length),1)[0]);
      render();
    }
    btn(r,'探索の3枚を引く',()=>deal(3));btn(r,'決闘の5枚を引く',()=>deal(5));
    if(trial.length){
      stat(main,names(trial));
      const combos=[];
      trial.forEach((id,i)=>trial.slice(i+1).forEach(k=>{
        if(mates(id).includes(k)||mates(k).includes(id))combos.push(names([id,k])+'　'+(E.duelCost(E.CARDS[id])+E.duelCost(E.CARDS[k]))+'灯');
      }));
      note(main,combos.length?'相方　'+[...new Set(combos)].join(' ／ '):'この手には指定の相方がいない');
      if(trialSize===5)note(main,'初期の灯3で単独使用できる札 '+trial.filter(i=>E.duelCost(E.CARDS[i])<=3).length+'枚 ／ 全て使う費用 '+trial.reduce((v,i)=>v+E.duelCost(E.CARDS[i]),0));
      const g=grid();trial.forEach(id=>describe(box(g,E.CARDS[id].name),id));
    }
    note(main,'デッキから均等に試し引き。実戦の山札や乱数は変わらない。');
    const g=grid(), a=box(g,'役割の配分'),b=box(g,'灯の配分');
    for(const name of new Set(ids.map(i=>role(E.CARDS[i])))){
      const n=ids.filter(i=>role(E.CARDS[i])===name).length;stat(a,name+'　'+n+'枚');meter(a,n,ids.length);
    }
    const costs=ids.map(i=>E.duelCost(E.CARDS[i]));
    for(const v of [...new Set(costs)].sort(order)){
      stat(b,v+'灯　'+count(costs,v)+'枚');meter(b,count(costs,v),ids.length);
    }
    const out=E.sideboard(P).map(o=>o.id);
    const pairs=[...new Set(ids)].flatMap(id=>mates(id).filter(k=>out.includes(k)&&!ids.includes(k)).map(k=>names([id,k])));
    if(pairs.length)note(main,'控えにいる相方　'+pairs.join(' ／ '));
    heading('初手に1枚以上ある確率');
    note(main,'先頭を固定せず、全ての札を均等に混ぜた場合。');
    for(const id of new Set(ids)){
      function odds(n){let miss=1;for(let i=0;i<n;i++)miss*=Math.max(0,1-count(ids,id)/(ids.length-i));return ((1-miss)*100).toFixed(1)+'%';}
      el(main,'div',E.CARDS[id].name+' ×'+count(ids,id)+'　探索 '+odds(3)+'　決闘 '+odds(5),'row');
    }
  }
  function story(){
    heading('塔の刻印　'+Object.keys(S.seals||{}).length+' / 10');
    const seals=grid();
    for(let n=1;n<=5;n++){
      const a=box(seals,'第'+n+'章　'+E.CHAPTER_NAME[n]);
      for(const [id,[ch,title,desc]] of Object.entries(E.seals.goals)){
        if(ch!==n)continue;
        const rec=S.seals?.[id];
        stat(a,(rec?'◆ ':'◇ ')+title);
        if(rec)note(a,rec.cycle+'周目・'+rec.floor+'層で達成');
        if(rec||n<=S.chapter||S.cycle>1)el(a,'small',desc);
        else el(a,'small','この章に着くと条件が開く。');
      }
    }
    heading('約束と結末');
    const g=grid(),a=box(g,'セリアの兄');
    if(!S.celia?.accepted)note(a,S.celia?'依頼を断った。':'まだ約束を交わしていない。');
    else for(const n of [3,4,5]){
      const found=S.celia.got?.[n];
      stat(a,'第'+n+'章　'+(found?'回収済み':n<S.chapter||n===S.chapter&&S.floorNo>3?'通過':'第2・3層の宝箱'));
    }
    const b=box(g,'結末の記録');
    for(const k of ['erode','free','even'])note(b,S.endings?.[k]?({erode:'侵食',free:'解放',even:'均衡'})[k]+'　'+E.CARDS[E.ENDING_CARD[k]].name:'未到達　◇');
    const hint=el(main,'details');el(hint,'summary','結末の条件と今の見込みを開く（ネタバレ）');
    const value=Math.max(-100,Math.min(100,S.balance.value+S.balance.pending));
    stat(hint,'今精算した場合　'+({erode:'侵食',free:'解放',even:'均衡'})[E.endingOf({...S,balance:{value}})]);
    note(hint,'侵食16まで '+Math.max(0,16-value).toFixed(1)+'　保存16まで '+Math.max(0,value+16).toFixed(1)+'　解放には受諾と刻板3枚も必要。それ以外は均衡。');
    heading('読み返す');
    const titles={intro:'塔の入口',hub1:'天秤の間',boss1:'最初の主',ch2:'封護の記録',gard1:'前の管理人',ch3:'セリアの依頼',nox:'ノクスの取引',name:'名前',ch4:'告白',boss4:'分銅の重さ',gard2:'別れ',ch5:'最上天蓋',boss5:'最後の秤'};
    let n=0;
    for(const sc of E.STORY){
      if(!S.flags?.story?.[sc.id]||V.talk?.sc===sc)continue;
      n++;
      const d=el(main,'details');el(d,'summary',titles[sc.id]||sc.id);
      const choice=sc.choice?.[S.answers?.[sc.id]];
      let lineNo=0;
      for(const [who,,t] of sc.lines.concat(choice?[['レン','',choice[0]],...choice[2]]:[])){
        note(d,who+'　'+(S.scriptText?.[sc.id]?.[lineNo++]??(typeof t==='function'?'（その時の状況に応じた台詞）':t)));
      }
    }
    if(!n)note(main,'会話を終えると、ここに記録が残る。');
  }
  function log(){
    heading('踏破の記録');
    const s=S.stats||{};
    stat(main,'撃破 '+(s.kills||0)+'　死亡 '+(s.deaths||0)+'　視察 '+(s.inspects||0)+'　隠し壁 '+(s.walls||0));
    const falls=S.lastFall;
    if(falls){
      const a=el(main,'details');el(a,'summary','直近の敗北　'+pathName(falls)+'　'+falls.turn+'手　残響−'+falls.loss);
      note(a,falls.events.join('\n')).className='transcript';
    }
    for(const r of (S.routeLog||[]).slice().reverse())el(main,'div',pathName(r)+'　'+r.turn+'手　体力 '+r.hp+'/'+r.max+'　残響 '+r.echo+'　'+signed(r.delta),'row');
    if(!S.routeLog?.length)note(main,'階段を降りると、この周の記録が増える。');
    if(S.breachRecord){
      const r=S.breachRecord;
      heading(r.reached?'芯に到達':'突破できず');
      note(main,'歩数 '+r.steps+'　罠 '+r.traps+'回　残り灯り '+r.left+'歩');
    }
    heading('封護の収支');
    for(const r of (S.defLog||[]).slice().reverse()){
      const a=el(main,'details');el(a,'summary',pathName(r)+(r.win?'　防衛成功':'　核を奪われた')+'　差引 '+(r.echo-r.spent));
      note(a,'設置 '+r.spent+'　回収込み報酬 '+r.echo+'　撤退 '+r.retreats+'人 ／ 撃破 '+r.kills+'人');
      r.waves.forEach((w,i)=>note(a,(i+1)+'波　罠 '+w.hits+'回　'+w.party.map(k=>E.ADVENTURERS[k].name).join('・')));
    }
    if(!S.defLog?.length)note(main,'封護の戦評を閉じると収支を記録する。');
    heading('報酬の選択');
    for(const r of (S.rewardLog||[]).slice().reverse()){
      const a=el(main,'details');el(a,'summary',pathName(r)+'　'+(r.skipped?'見送り　残響+'+E.CONST.REWARD_SKIP_ECHO:E.CARDS[r.id].name));
      note(a,'候補　'+names(r.options));
    }
    if(!S.rewardLog?.length)note(main,'報酬を選ぶと、見送った札も読み返せる。');
    heading('直近の出来事');
    const r=tools();
    btn(r,'戦闘のみ',()=>{enemyOnly=!enemyOnly;render();},enemyOnly);
    const lines=(V.hist||[]).filter(t=>!enemyOnly||/受け|倒|与え|傷|攻撃|打撃|体力|札|雷|火|毒|反応/.test(t));
    el(main,'p',lines.slice().reverse().join('\n')||'該当する記録なし','transcript');
  }
  function guide(){
    heading('塔で迷ったら');
    const g=grid();
    for(const [t,body] of [
      ['① 測量','矢印で歩く。敵のいる方向に進むと攻撃。緑の＋は回復できる灯火台。Rで周囲を調べる。'],
      ['② 調律','決定で札を移す。待つで編集を戻す。取消で出発へ。施設では左右で強化する札を変更できる。'],
      ['③ 視察','扉に向かって進む。左右で旋回、前後で歩く。札1で白と赤を切り替え、赤で配線を探す。残った灯りは残響に戻る。'],
      ['④ 封護','第1章の第2層を踏破すると拠点で選べる。配置中は調査で下見。待つで開始、決定で一時停止。波が変わると罠が戻る。'],
      ['階段への道','上の道しるべかGで階段→発見済みの未開封宝箱（ある時）→非表示。数字は入力回数。「滑」は氷で2マス移動。敵・罠・塔の傾きには注意。'],
      ['薬と再挑戦','薬は体力を回復し、毒と出血を治す。通常の初周は拠点で最低1個に補充。決闘中は灯1で1回まで。'],
      ['札を温存する','方向を選ぶ札は狙い中に取消で撤回、待つで山の底へ。自分や周囲が対象の札はすぐ発動する。'],
      ['章の主','赤い予告を避け、待つでラウンド終了。毎回1歩無料。紫の全体攻撃には構えを残す。待機の予測には追撃も含む。'],
      ['天秤の間','灯火台は一つにつき帰還時に残響+5。倒れると残響と素材が減り、侵食+5。'],
      ['再挑戦の加護','通常の初周では同じ場所で倒れるたびに魔物の攻撃と魔力が10%下がる。決闘では代わりに猛りが2ラウンド遅れる。どちらも2回分まで。'],
      ['操作','キーボードはZで決定、Xで取消、数字で札、Iで薬、Hで早見、Jで手帳。スマホでは上の手帳を押す。パッドではスタートで開閉、左右でページ、上下でスクロール。']
    ])note(box(g,t),body);
    heading('今の保存状態');
    const save=E.save.read();
    stat(main,save?(save.cycle||1)+'周目　第'+save.chapter+'章　'+(save.atEnding?'結末':save.where==='hub'?'天秤の間':save.rewardSnapshot?'報酬':save.floorNo>E.CONST.FLOORS_PER_CHAPTER?'章の主':save.floorNo+'層'):'読み込める保存なし');
    note(main,'自動保存は層の開始・拠点・選択の確定時など。手帳を開くだけでは進行を保存しない。');
    if(E.save.failed||E.meta.failed)el(main,'p','保存に失敗した。空き容量とブラウザの保存設定を確認してほしい。','warn');
  }
  function settings(){
    heading('遊び方の設定');
    const g=grid();
    for(const [key,label,desc] of [
      ['steady','画面の揺れを抑える','打撃時も盤面を静止させる。'],
      ['calm','場面転換を簡略化','白い閃光や扉の演出を省く。'],
      ['single','一押し一歩','スマホの方向ボタンを押し続けても連続移動しない。'],
      ['quiet','効果音を止める','BGMはそのままにする。'],
      ['large','手帳の大きな文字','本文と札の説明を拡大する。'],
      ['instant','台詞を一度に表示','会話の文字送りを省略する。'],
      ['confirm','報酬のタップ確認','札や見送りを一度押して選び、再度押して確定する。'],
      ['contrast','盤面の明暗を強める','暗い床と人物の輪郭を見やすくする。'],
      ['slow','封護を低速で開始','迎撃の基本速度を半分にする。'],
      ['left','左手で札を選ぶ','縦持ちの操作部で十字と札を左右交換する。']
    ]){
      const a=box(g,label);note(a,desc);
      btn(a,prefs[key]?'有効':'無効',e=>{
        prefs[key]=!prefs[key];persist();apply();
        e.target.textContent=prefs[key]?'有効':'無効';e.target.setAttribute('aria-pressed',String(prefs[key]));
      },!!prefs[key]);
    }
    const a=box(g,'全体の音');note(a,'音楽と効果音をまとめて消音。Mキーでも切り替えられる。');
    btn(a,E.BGM.muted?'消音中':'音あり',e=>{E.BGM.toggle();e.target.textContent=E.BGM.muted?'消音中':'音あり';});
    const c=box(g,'セーブの控え');note(c,'進行・中断・残響の結晶をファイルに書き出す。読み込むと今の保存を置き換える。');
    const msg=el(c,'p','','warn');
    btn(c,'書き出す',()=>{
      try{const url=URL.createObjectURL(new Blob([E.save.exportText()],{type:'application/json'}));
        const link=document.createElement('a');link.href=url;link.download='zankyo_save.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
        msg.textContent='書き出した。';}
      catch{msg.textContent='書き出せなかった。';}
    });
    const file=el(c,'input');file.type='file';file.accept='.json,application/json';file.hidden=true;
    btn(c,'読み込む',()=>file.click());
    file.onchange=async()=>{
      const f=file.files[0];file.value='';if(!f)return;
      if(!confirm('今の保存を、この控えで置き換えます。'))return;
      try{E.save.importText(await f.text());location.reload();}
      catch(e){msg.textContent='読み込めなかった。今の保存は変えていない。（'+e.message+'）';}
    };
  }
  const pages=[['状況',situation],['地図',atlas],['目録',album],['稽古',lab],['物語',story],['記録',log],['手引',guide],['設定',settings]];
  function apply(){
    dialog.classList.toggle('large',!!prefs.large);
    q('#game').style.filter=prefs.contrast?'brightness(1.2) contrast(1.08)':'';
    document.body.classList.toggle('leftPad',!!prefs.left);
  }
  function render(){
    const old=main.scrollTop;
    main.replaceChildren();
    [...nav.children].forEach((b,i)=>{b.hidden=!S&&i<6;b.setAttribute('aria-pressed',String(i===tab));});
    pages[tab][1]();main.scrollTop=old;
  }
  pages.forEach(([label],i)=>btn(nav,label,()=>{tab=i;main.scrollTop=0;render();}));
  function open(page){
    S=V.S;P=S?.player;F=S?.floor;
    if(S!==current){trial=[];picked=[];target=null;scope='所持';word='';current=S;}
    if(!S)tab=6;else if(V.ui.mode==='reward'){scope='報酬';word='';tab=2;}else tab=0;
    if(Number.isInteger(page))tab=page;
    if(target&&(!S||target.key!==floorKey()))target=null;
    // マウスで開いたボタンに決定キーが残り、手帳を開き直すのを防ぐ。
    const origin=document.activeElement;
    if(origin?.tagName==='BUTTON'&&!origin.matches(':focus-visible'))origin.blur();
    V.runDir=null;E.phonePad.release();dialog.showModal();main.scrollTop=0;render();
  }
  dialog.addEventListener('close',()=>q('#rail button').blur());
  q('#rail button').onclick=open;
  q('#folio header button').onclick=()=>dialog.close();
  window.addEventListener('keydown',e=>{
    if(dialog.open){
      e.stopImmediatePropagation();
      if(e.code==='Escape'||(e.code==='KeyX'&&e.target.tagName!=='INPUT')||(e.code==='KeyJ'&&e.target.tagName!=='INPUT')){e.preventDefault();dialog.close();}
    }else if(e.code==='KeyJ'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();open();}
  },true);
  window.addEventListener('blur',()=>{
    V.runDir=null; if(V.ui.mode==='defWave')V.ui.paused=true;
  });
  const line=q('#rail span');
  E.book={open,active:()=>dialog.open,
    command(cmd){
      if(cmd.c==='book'){if(dialog.open)dialog.close();else open();return;}
      if(cmd.c==='cancel'){dialog.close();return;}
      if(cmd.c==='dir' && cmd.dx){
        const first=S?0:6,len=pages.length-first;
        tab=first+(tab-first+cmd.dx+len)%len;main.scrollTop=0;render();
      }else if(cmd.c==='dir')main.scrollBy(0,cmd.dy*90);
    },
    tick(){
    const s=V.S,p=s?.player,mode=V.ui.mode;
    let t='残響の天秤迷宮';
    if(s){
      t=(s.cycle||1)+'周　第'+s.chapter+'章　';
      if(V.talk?.inChoice)t+='選択肢　上下で選ぶ';
      else if(V.talk)t+='会話　'+(V.talk.i+1)+' / '+V.talk.lines.length;
      else if(mode==='defWave')t+=V.ui.paused?'停止中　決定で再開':'迎撃中　第'+V.def.wave+'波';
      else if(mode==='ending')t+='結末の記録';
      else if(mode==='inspect')t+=V.finale?'突破中':'視察中';
      else if(mode==='hub')t+='天秤の間　'+signed(s.balance.value);
      else if(s.duel&&!s.duel.done)t+='決闘　灯 '+s.duel.energy+'　体力 '+p.hp;
      else {
        t+='体力 '+p.hp+'　薬 '+(s.inv.items?.i01||0);
        if(target&&S===s&&target.key===floorKey())t+='　◇ '+direction(target.x-p.x,target.y-p.y);
        else if(s.celia?.accepted)t+='　刻板 '+s.celia.n+'/3';
      }
    }
    if(V.sealNotice?.until>performance.now())t='◆ 刻印を獲得　'+E.seals.goals[V.sealNotice.id][1];
    if(V.stairWarning)t='刻板が未回収　再入力で降りる';
    if(E.save.failed||E.meta.failed)t='保存失敗　手帳の手引を確認';
    else if(Date.now()-E.save.last<1300)t+='　✓ 保存';
    if(line.textContent!==t)line.textContent=t;
  }};
  apply();
})();
