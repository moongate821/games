// 画面だけを担当する。決定と保存、手番の解決は従来のモードへ渡す。
(function(E){
  const V=E.M1, $=s=>document.querySelector(s), gate=$('#gate'), speech=$('#speech'), belt=$('#belt'), loot=$('#loot');
  const glyph={
    scale:'M12 2v19M5 21h14M2 7l10-3 10 3M5 6l-4 9h8L5 6m14 0-4 9h8l-4-9M1 15q4 5 8 0m6 0q4 5 8 0',
    book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    settings:'M10 2h4l1 3 3 1 3-1 2 4-3 2v2l3 2-2 4-3-1-3 1-1 3h-4l-1-3-3-1-3 1-2-4 3-2v-2L1 9l2-4 3 1 3-1z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    sound:'M11 4 5 9H2v6h3l6 5z M15 8q4 4 0 8M18 4q8 8 0 16',
    mute:'M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6',
    sword:'M4 20 19 5l2-2-1 6-10 9M4 13l7 7M3 19l2 2',
    shield:'M12 2 3 6v6q1 6 9 10 8-4 9-10V6zM12 6v12',
    bookmark:'M5 3h14v18l-7-5-7 5zM9 8h6',
    arrow:'M3 12h17m-6-6 6 6-6 6',
    eye:'M1 12q11-16 22 0-11 16-22 0M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    flame:'M13 1q1 6-5 10L6 7Q-2 20 12 22q14-2 6-15l-1 5zM12 14q-5 7 0 8 5-1 0-8',
    drop:'M12 2Q-3 20 12 22 27 20 12 2M8 15q0 3 3 3',
    deck:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
    star:'M12 1Q12 12 1 12q11 0 11 11 0-11 11-11Q12 12 12 1z',
    map:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15',
    history:'M3 5v5h5M3 10a9 9 0 1 1 2 8M12 6v6l4 2',
    close:'M6 6l12 12M6 18 18 6'
  };
  function icon(k){
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');p.setAttribute('d',glyph[k]||glyph.star);svg.append(p);return svg;
  }
  function add(parent,tag,cls,text){
    const a=document.createElement(tag);if(cls)a.className=cls;
    if(text!=null)a.textContent=text;parent.append(a);return a;
  }
  function button(parent,cls,label,fn){
    const b=add(parent,'button',cls,label);b.type='button';b.onclick=fn;return b;
  }
  function command(c){
    if(!E.book.active())E.input.onCommand(c);
  }
  document.querySelectorAll('[data-icon]').forEach(i=>i.append(icon(i.dataset.icon)));
  const sounds=document.querySelectorAll('[data-op=sound]');
  let muted=null;
  function sound(){
    if(muted===E.BGM.muted)return; muted=E.BGM.muted;
    sounds.forEach(b=>{b.replaceChildren(icon(muted?'mute':'sound'));b.title=muted?'音を出す':'消音';b.setAttribute('aria-label',b.title);});
  }
  sounds.forEach(b=>b.onclick=()=>{E.BGM.toggle();sound();b.blur();});
  document.querySelectorAll('[data-op=settings]').forEach(b=>{b.append(icon('settings'));b.onclick=()=>E.book.open(7);});
  $('[data-op=guide]').onclick=()=>E.book.open(6);
  const tabs=['eye','map','deck','sword','bookmark','history','book','settings'];
  document.querySelectorAll('#folio nav button').forEach((b,i)=>b.prepend(icon(tabs[i])));
  const close=$('#folio header button');close.replaceChildren(icon('close'));close.setAttribute('aria-label','手帳を閉じる');
  $('#rail').prepend(icon('scale'));
  // 手帳のキーボード操作はゲーム側の入力より優先する。
  window.addEventListener('keydown',e=>{
    const b=e.target;
    if(b.tagName!=='BUTTON'||E.book.active()||!['Enter','Space'].includes(e.code))return;
    e.stopImmediatePropagation();e.preventDefault();if(!e.repeat)b.click();
  },true);
  window.addEventListener('pointerdown',()=>{if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur();},true);
  window.addEventListener('keydown',e=>{
    if(!E.book.active()&&document.activeElement?.tagName==='BUTTON'&&/^(Arrow|Key[WASD])/.test(e.code))document.activeElement.blur();
  },true);
  for(let i=0;i<32;i++){
    const s=add($('.embers'),'i');s.style.left=(i*37%100)+'%';s.style.animationDelay=-(i*2.41%12)+'s';s.style.animationDuration=7+i%8+'s';
  }
  const start=$('#begin'),resume=$('#resume'),replace=$('#replace');
  start.onclick=()=>{if(V.ui.mode!=='title')return;V.ui.tsel=0;command({c:'ok'});};
  resume.onclick=()=>{if(V.ui.mode!=='title')return;V.ui.tsel=1;command({c:'ok'});};
  $('#replace button').onclick=()=>{V.ui.tsel=1;command({c:'cancel'});};
  let lastTitle='';
  function title(){
    const s=V.titleSave(),confirm=!!V.ui.tconfirm,sel=s?(V.ui.tsel??1):0;
    const state=[s?.seed,s?.floorNo,s?.chapter,sel,confirm].join('/');
    if(state===lastTitle)return;lastTitle=state;
    resume.hidden=!s;replace.hidden=!confirm;
    if(s)$('#resume small').textContent=(s.cycle||1)+'周目　'+(s.atEnding?'結末':s.rewardSnapshot?'報酬の選択':'第'+s.chapter+'章　'+(s.where==='hub'?'天秤の間':s.floorNo>3?'章の主':s.floorNo+'層'));
    $('#begin span').textContent=confirm?'記録を更新して始める':'はじめから';
    start.classList.toggle('chosen',sel===0);resume.classList.toggle('chosen',sel===1);
  }
  const roles={attack:'攻撃',defense:'防御',position:'移動',deck:'調律',control:'妨害',combo:'連鎖'};
  const types={attack:'sword',defense:'shield',position:'arrow',deck:'deck',control:'eye',combo:'star'};
  function value(c){
    if(c.power>0)return '威力 '+Math.round(c.power*(1+0.15*(E.M1.S?.player?.engraved?.[c.id]||0)))+'%';
    if(c.id==='c03')return '軽減 50%';
    if(c.id==='c86')return '軽減 60%';
    if(c.range||c.dist)return '射程 '+(c.range||c.dist);
    return '行動 '+c.ap;
  }
  function image(parent,id){
    const cc=E.SPR.cardCell(id),el=add(parent,'div','print');
    if(cc){
      const [key,n]=cc,r=E.SPR.index[key][n],sheet=E.SHEETS[key];
      el.style.backgroundImage='url("assets/img/'+sheet.file+'?v=1")';
      el.style.backgroundSize=(sheet.cols*100)+'% '+(sheet.rows*100)+'%';
      el.style.backgroundPosition=(100*r.sx/((sheet.cols-1)*r.w))+'% '+(100*r.sy/((sheet.rows-1)*r.h))+'%';
    }else{
      el.classList.add('sigil');el.append(icon(({c85:'sword',c86:'shield',c87:'scale'})[id]||types[E.CARDS[id].role]));
    }
  }
  function card(b,c){
    b.style.setProperty('--element',E.ELEM[c.el]?.color||'#e9c989');
    image(b,c.id);
    const body=add(b,'div','face');
    add(body,'b',null,c.name);
    const number=add(body,'strong','factor',value(c));number.prepend(icon(types[c.role]));
    add(body,'span','role',(E.ELEM[c.el]?.name||'無属性')+' ・ '+(roles[c.role]||'補助'));
    return body;
  }
  let signature='';
  function rewards(s,u){
    const rec=s.rewardSnapshot||{},p=s.player;
    const key=JSON.stringify([u.rewardT,u.offers,E.prefs.confirm,E.input.device]);
    if(key!==signature){
      signature=key;loot.replaceChildren();
      const inner=add(loot,'div','loot-inner');
      add(inner,'div','eyeline',rec.plate?'兄の刻板　'+s.celia.n+' / 3':'REWARD　/　'+String(s.chapter).padStart(2,'0'));
      add(inner,'h2',null,'刻板を選ぶ');
      add(inner,'div','inventory','デッキ '+p.deckList.length+' / '+E.CONST.DECK_MAX+'　　残響 '+s.inv.echo+'　　'+(p.deckList.length>=E.CONST.DECK_MAX?'満杯のため手持ちへ':'次の再調律で山札へ'));
      const group=add(inner,'div','spread');
      function pick(i){
        if(V.ui.mode!=='reward')return;
        if(E.prefs.confirm){const r=E.M2.offerRect(i);command({c:'tap',x:r.x+r.w/2,y:r.y+r.h/2});}
        else {u.ri=i;command({c:'ok'});}
      }
      u.offers.forEach((id,i)=>{
        const c=E.CARDS[id],b=button(group,'prize',null,()=>pick(i));
        const n=p.owned.filter(x=>x===id).length;
        add(b,'span','grade','◆'.repeat(c.rarity||1));
        const face=card(b,c);
        const cost=add(b,'span','cost',E.duelCost(c));cost.prepend(icon('flame'));cost.title='対面戦で使う灯';
        add(face,'p',null,c.desc);
        add(face,'small',null,rec.legacy===id?'前周の記憶':n?'所持 '+n+' 枚':'初入手');
        add(b,'kbd',null,i+1);
        b.onpointerenter=e=>{if(e.pointerType==='mouse'&&u.tapOffer==null)u.ri=i;};
      });
      add(inner,'div','reward-hint');
      button(inner,'pass','見送る　＋'+E.CONST.REWARD_SKIP_ECHO+' 残響',()=>pick(3));
      button(inner,'inspect-card','手帳で比較',()=>E.book.open());
    }
    loot.querySelectorAll('.prize,.pass').forEach((b,i)=>b.classList.toggle('selected',i===u.ri));
    const partners=(E.CARD_PARTNER[u.offers[u.ri]]||[]).filter(k=>p.deckList.includes(k));
    const hint=u.tapOffer!=null?'もう一度押すと確定':u.ri===3?'見送り後の残響　'+(s.inv.echo+E.CONST.REWARD_SKIP_ECHO):partners.length?'連鎖候補　'+partners.map(k=>E.CARDS[k].name).join('・'):'炎の印は対面戦で使う灯';
    if($('.reward-hint').textContent!==hint)$('.reward-hint').textContent=hint;
  }
  let handKey='',portraitKey='',oldTalk=null;
  function hand(s,u){
    const p=s.player,d=s.duel&&!s.duel.done?s.duel:null;
    const key=JSON.stringify([p.hp,p.hpMax,p.engraved,p.deck.length,p.discard.length,p.hand,p.status,s.inv.echo,s.inv.items.i01,d?.energy,d?.round,d?.freeStep,u.mode,u.slot,E.input.device==='pad']);
    if(handKey===key)return; handKey=key;
    belt.replaceChildren();belt.classList.toggle('duel',!!d);
    const stats=add(belt,'div','vitals'), label=add(stats,'div','life');
    label.append(icon('shield'));add(label,'b',null,Math.max(0,p.hp));add(label,'span',null,' / '+p.hpMax);
    const track=add(stats,'div','track'),ratio=Math.max(0,Math.min(1,p.hp/p.hpMax));
    add(track,'i').style.width=100*ratio+'%';stats.classList.toggle('critical',ratio<.3);
    const stock=add(stats,'div','stock');
    stock.append(icon('star'),String(s.inv.echo),icon('drop'),String(s.inv.items.i01||0));
    const effects=p.status.map(t=>(E.STATUS_NAME[t.id]||t.id)+(t.turns>0?' '+t.turns:'')).join('・');
    if(effects)add(stats,'small','buff',effects).title=effects;
    const cards=add(belt,'div','held');
    const labelKeys=E.input.device==='pad'?['X','Y','RB','LB','5']:['1','2','3','4','5'];
    for(let i=0;i<(d?5:3);i++){
      const c=E.CARDS[p.hand[i]],b=button(cards,'inhand',null,()=>command({c:'card',n:i}));
      if(!c){b.disabled=true;b.textContent='—';continue;}
      card(b,c);
      add(b,'kbd',null,labelKeys[i]);
      if(d){
        const need=E.duelCost(c), cost=add(b,'span','cost',need);cost.prepend(icon('flame'));
        b.classList.toggle('short',need>d.energy);
      }
      if(u.mode==='aim'){
        b.classList.toggle('aimed',i===u.slot);
        if((E.CARD_PARTNER[p.hand[u.slot]]||[]).includes(c.id)){
          const enough=!d||d.energy>=E.duelCost(c)+E.duelCost(E.CARDS[p.hand[u.slot]]);
          b.classList.add(enough?'partner':'unavailable');
        }
      }
      const tip=add(b,'span','card-tip');
      add(tip,'b',null,c.name+'　'+value(c));
      add(tip,'span',null,c.desc);
      add(tip,'small',null,(d?'灯 '+E.duelCost(c):'行動 '+c.ap)+(c.poise?'　崩し '+c.poise:'')+(c.range?'　射程 '+c.range:''));
      b.setAttribute('aria-label',labelKeys[i]+' '+c.name+' '+c.desc);
    }
    const info=button(belt,'supply',null,()=>E.book.open(0));
    info.title='手札と状態の詳細';
    if(d){
      const lamps=add(info,'span','lamps');
      for(let i=0;i<3;i++){const lamp=icon('flame');lamp.classList.toggle('spent',i>=d.energy);lamps.append(lamp);}
      add(info,'b',null,'R '+d.round);
      add(info,'small',null,d.freeStep?'一歩無料':'移動 1灯');
    }else{
      info.append(icon('deck'));add(info,'b',null,'山 '+p.deck.length);
      add(info,'small',null,'捨 '+p.discard.length);
    }
  }
  function conversation(t){
    const key=[t.i,t.inChoice,t.chose].join('/');
    const line=t.lines[t.i], who=line?.[0]||'',txt=line?(typeof line[2]==='function'?line[2](V.S):line[2]):'';
    if(oldTalk!==t||key!==portraitKey){
      oldTalk=t;portraitKey=key;speech.replaceChildren();
      speech.classList.toggle('asking',!!t.inChoice);
      if(t.inChoice){
        const box=add(speech,'div','decide');add(box,'h2',null,'レンの選択');
        t.sc.choice.forEach((ch,i)=>{
          const b=button(box,'option',ch[0],()=>{if(V.talk===t&&t.inChoice){t.sel=i;command({c:'ok'});}});
          b.prepend(icon('star'));
        });
        if(t.sc.id==='nox'){
          const n=V.S.inv.echo;add(box,'p',null,'残響 '+n+(n<30?'　あと'+(30-n)+'必要':'　支払後 '+(n-30)));
        }
      }else{
        const box=button(speech,'dialogue',null,()=>command({c:'ok'}));
        if(who!=='語り'){
          const cv=add(box,'canvas','portrait');cv.width=96;cv.height=144;
          E.SPR.drawPart(cv.getContext('2d'),'portraits',who+'_'+(line[1]||'普通'),0,0,96,144,0,0,96,144);
          const name=add(box,'b','speaker',who);name.style.color=({ミオ:'#ffd49b',ガルド:'#e8c4a0',セリア:'#ffb6ae',ノクス:'#b0d7c2'})[who]||'#e8ce94';
        }
        add(box,'span','voice');
        add(box,'small','continue',(t.i+1)+' / '+t.lines.length+'　　 次へ　▸');
        if(!t.sc.choice)button(speech,'skip','会話を飛ばす　»',()=>command({c:'cancel'}));
      }
    }
    if(t.inChoice)speech.querySelectorAll('.option').forEach((b,i)=>b.classList.toggle('chosen',t.sel===i));
    else {
      const str=E.prefs.instant||t.i?txt:txt.slice(0,Math.floor((performance.now()-t.t0)/18));
      if($('.voice').textContent!==str)$('.voice').textContent=str;
    }
  }
  E.skin={sync(){
    const s=V.S,u=V.ui,mode=u.mode;
    sound();
    if(document.body.dataset.scene!==mode)document.body.dataset.scene=mode;
    const visible=(tag,on)=>{if(tag.hidden===on)tag.hidden=!on;};
    visible(gate,mode==='title');visible(loot,mode==='reward'&&!V.talk);
    visible(belt,!!s&&['play','aim'].includes(mode)&&!V.talk&&!u.help);
    visible(speech,!!V.talk);
    if(!gate.hidden)title();
    if(!loot.hidden)rewards(s,u);
    if(!belt.hidden)hand(s,u);
    if(!speech.hidden)conversation(V.talk);
  }};
})(window.EG);
