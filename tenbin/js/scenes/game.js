'use strict';
const scene = document.getElementById('scene');
const battlePage = document.getElementById('battle');
const SCRIPTS = {};
const names = {rou:'ロウ',siena:'シエナ',teo:'テオ',hanna:'ハンナ',grad:'グラド',mine:'ミーネ',johann:'ヨハン',iris:'イリス',zara:'ザーラ',bertrand:'ベルトラン',sera:'セラ',orsein:'オルセイン',melvin:'メルヴィン',garm:'ガルム',fen:'フェン',dork:'ドルク',dorn:'ドルン'};
function initialState(){
  const party=defaultParty();
  return {version:1,party,bag:{potion:3},gold:0,flags:{},align:{law:0,neutral:0,chaos:0},
    chapter:'prologue',location:'soko',options:{effects:"full",summons:"always",volume:30,lost:false,textSpeed:2,battleSpeed:1,camera:true}};
}

// 七段の街を遠景から順に重ねる。窓の位置は画面遷移後も固定。
function terraces(){
  let seed=417;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  let art='<circle cx="830" cy="193" r="116" fill="#f4da9c"/>';
  for(let i=0;i<7;i++){
    const y=182+i*78, left=775-i*75, right=895+i*67;
    const color=['#9a8880','#7c7573','#5b6570','#455566','#354557','#243446','#162435'][i];
    art+=`<path fill="${color}" d="M${left} ${y}H${right}l120 600H${left-140}Z"/>`;
    for(let x=left;x<right-12;x+=24){
      const h=16+rand()*46+(i===0&&x===823?47:0);
      art+=`<g transform="translate(${x} ${y-h})" fill="${color}"><path d="M0 0L12 -${Math.round(rand()*34)} 24 0V${h+2}H0Z"/>`;
      for(let j=6;j<h-4;j+=12)for(let k=4;k<22;k+=8)if(rand()>.52)art+=`<rect x="${k}" y="${j}" width="3" height="6" fill="#ffda8b"/>`;
      art+='</g>';
    }
    art+=`<path stroke="#f3c582" stroke-width="2" d="M${left-6} ${y}H${right+6}"/>`;
    for(let x=left+6;x<right-24;x+=33)art+=`<path fill="#122430" opacity=".48" d="M${x} ${y+53}v-29a11 11 0 0 1 22 0v29Z"/>`;
    art+=`<path fill="#95d7da" opacity=".7" d="M${848+i*17} ${y}h${8+i*2}l18 79h-${12+i*2}Z"/>`;
  }
  return `<svg aria-hidden="true" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice">${art}</svg>`;
}
const skyline=terraces();
function action(label,fn,parent=scene.querySelector('nav')){
  const b=document.createElement('button');
  b.textContent=label; b.onclick=fn; parent.append(b); return b;
}
function chapterName(id){
  if(id?.startsWith('C-'))return '第2章　／　底からの叫び';
  if(id?.startsWith('3-'))return '第3章　／　天秤の落ちる先';
  if(id?.startsWith('L-'))return '第2章　／　秩序の剣';
  if(id?.startsWith('N-'))return '第2章　／　天秤の守り手';
  return id?.startsWith('1-')?'第1章　／　渇きの段':'序章　／　底段の火';
}
function beliefSummary(a){
  const rows=[['秩序',a.law],['中立',a.neutral],['混沌',a.chaos]];
  const max=Math.max(...rows.map(r=>r[1]));
  return '<div class="belief">信条　'+rows.map(([name,n])=>`<span class="${max>0&&n===max?'leading':''}">${name} ${n}</span>`).join('')+'</div>';
}
const routeNames={N:'中立',C:'混沌',L:'秩序'};
function endingTitle(route,tier){
  return tier==='bad'?'沈んだ段':tier==='best'?'七段の評議会':ENDING_NAME[route];
}
const Game={
  state:initialState(), screen:'', mission:null,
  page(id,tag,title,content=''){
    this.screen=id;
    battlePage.hidden=true; scene.hidden=false;
    scene.className=id;
    scene.innerHTML=skyline+`<article><small>${tag}</small><h1>${title}</h1>${content}<nav></nav></article>`;
  },
  title(){
    this.page('title','高低差戦術録　◆　戦闘試作','段丘都市の天秤','<p>七つの段に、一つの水源。<br>水の途絶えた街で、鍛冶屋の息子が立ち上がる。</p>');
    // 絵が未配置の環境では従来の街並みを残す。
    const cover=new Image();
    cover.className='titleArt';cover.alt='';
    cover.onload=()=>cover.classList.add('loaded');
    scene.prepend(cover);
    cover.src='assets/event/ev_title.jpg';
    action('はじめから',()=>{
      Saves.reset();
      const options=this.state.options;
      this.state=initialState(); this.state.options=options;
      Dialogue.play('P-1_before'); // A7：序章の頭から（Claude が変更）
    });
    action('続きから',()=>Saves.screen());
    if(Cycle.source())action('強くてニューゲーム',()=>Cycle.open());
    if(Saves.branch())action('分岐からやり直す',()=>Saves.resumeBranch());
    action('戦闘から始める',()=>{
      Saves.reset();
      const options=this.state.options;
      this.state=initialState();this.state.options=options;
      this.mission={id:'P-2',win:'P-2_after',lose:'gameover'};
      this.prepare();
    });
    action('結末の記録',()=>this.endings());
    action('設定',()=>this.settings());
    action('開発用',()=>Lab.open()).className='labLink';
  },
  endings(){
    let count=0;
    const routes=Object.entries(routeNames).map(([route,name])=>{
      const cells=Object.entries(TIER_NAME).map(([tier,label])=>{
        const seen=Saves.seen('seen_'+route+'_'+tier);
        if(seen)count++;
        const cell=seen?`<button data-route="${route}" aria-label="${name}・${label}の記録">${endingTitle(route,tier)}</button>`:'？？？';
        return `<div><dt>${label}</dt><dd data-tier="${seen?tier:'unknown'}">${cell}</dd></div>`;
      }).join('');
      return `<section><h2>${name}</h2><dl>${cells}</dl></section>`;
    }).join('');
    this.page('endings','発見した結末　'+count+' / 12','結末の記録',routes);
    const dialog=document.createElement('dialog');
    dialog.setAttribute('aria-labelledby','endingName');
    dialog.innerHTML='<small></small><h2 id="endingName"></h2><p></p>';
    scene.querySelector('article').append(dialog);
    action('閉じる',()=>dialog.close(),dialog);
    for(const button of scene.querySelectorAll('dd button')){
      button.onclick=()=>{
        const route=button.dataset.route,tier=button.parentElement.dataset.tier;
        dialog.querySelector('small').textContent=routeNames[route]+'　／　'+TIER_NAME[tier];
        dialog.querySelector('h2').textContent=endingTitle(route,tier);
        dialog.querySelector('p').textContent=tier==='best'?'すべての人を救い、七つの段が同じ席についた。':ENDING_HINTS[route][tier];
        dialog.showModal();
      };
    }
    if(Saves.seen('seen_eighth'))action('隠し結末　八つ目の鐘',()=>Frontier.ending(()=>this.endings()));
    action('タイトルへ',()=>this.title());
  },
  credits(route,tier,decided=false){
    if(!decided&&!Game.debug&&this.state.flags.game_clear&&Frontier.ready()){
      this.page('eighth','終幕　／　対岸からの合図','もう一つの鐘','<p>七つの鐘が鳴り終えた。渡し場の方から、リネが手を振っている。</p>');
      const credits=()=>this.credits(route,tier,true);
      action('渡し場へ向かう　隠し結末',()=>{
        Saves.storeEnding('seen_eighth');
        this.state.flags.seen_eighth=true;
        Frontier.ending(credits,'エンドロールへ');
      });
      action('ここで見送る　通常の終幕',credits);
      return;
    }
    this.page('credits',routeNames[route]+'　／　'+TIER_NAME[tier],endingTitle(route,tier),`
      <div class="creditWindow"><div class="roll">
        <h2>段丘都市の天秤</h2>
        <dl><dt>シナリオ・戦闘ルール</dt><dd>Claude</dd>
        <dt>画面・戦闘演出</dt><dd>Codex</dd>
        <dt>コンセプトアート・音楽</dt><dd>Google Gemini</dd></dl>
        <p>最後まで遊んでいただき、<br>ありがとうございました。</p>
      </div></div>`);
    Cycle.archive(route,tier);
    if(Mirror.unlocked()){
      const guide=document.createElement('p');
      guide.textContent='裏世界が開きました。タイトルから記録を読み込むと、街の「裏世界　逆さのヴァル」から挑めます。';
      scene.querySelector('nav').before(guide);
    }
    scene.querySelector('h1').dataset.tier=tier;
    const roll=scene.querySelector('.roll');
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const motion=roll.animate([{transform:'translateY(0)'},{transform:'translateY(calc(-100% + min(44vh, 390px)))'}],
        {duration:16000,fill:'forwards'});
      const pause=action('一時停止',()=>{
        if(motion.playState==='finished'){motion.currentTime=0;motion.play();pause.textContent='一時停止';}
        else if(motion.playState==='paused'){motion.play();pause.textContent='一時停止';}
        else{motion.pause();pause.textContent='再生';}
      });
      motion.onfinish=()=>{pause.textContent='もう一度';};
      action('タイトルへ',()=>{motion.cancel();this.title();});
    }else action('タイトルへ',()=>this.title());
  },
  settings(){
    this.page('settings','環境設定','設定');
    const opts=this.state.options;
    for(const [key,label,values] of [['volume','音量（曲・効果音・決定音）',[0,10,30,60,100]],['textSpeed','文字速度',[1,2,3]],['battleSpeed','演出速度',[0.5,1,2]],['camera','自動追従',[true,false]],['effects','演出',['full','short','min']],['summons','召喚',['always','first']],['lost','ロスト',[false,true]]]){
      const row=document.createElement('label');
      row.textContent=label;
      const select=document.createElement('select');
      values.forEach(v=>select.add(new Option(({full:'フル',short:'短め',min:'最小',always:'毎回',first:'初回だけフル'})[v]||(key==='volume'?v+'%':key==='lost'?(v?'有効':'無効'):key==='camera'?(v?'入':'切'):key==='textSpeed'?['','遅い','普通','速い'][v-1]:'×'+v),v,false,v===opts[key])));
      select.onchange=()=>{opts[key]=values[select.selectedIndex];syncSpeed();Saves.setOptions();};
      row.append(select);scene.querySelector('nav').append(row);
    }
    const note=document.createElement('p');
    note.textContent='ロストを有効にすると、撤退した仲間は勝利時に永久離脱します（ロウを除く）。続きから遊ぶ場合にも適用されます。';
    scene.querySelector('nav').append(note);
    action('戻る',()=>this.title());
  },
  backToCity(){
    if(Vault.home)Vault.restore();
    const {id,win,lose}=this.mission;
    this.city(id,win,lose,this.mission.lineup);
  },
  city(id='P-2',win='P-2_after',lose='gameover',lineup){
    // 旧セーブの離脱者だけを空き枠にし、ほかの配置は維持する。
    const absent=BATTLES[id].absent||[];
    this.mission={id,win,lose,lineup:lineup?.map(member=>absent.includes(member)?'':member)};
    const place=id==='P-2'?'下層門の坂':BATTLES[id].name;
    this.page('city',this.debug?'開発用　／　セーブ対象外':chapterName(id),'城塞都市ヴァル',
      '<ol><li>第七・六段　天段　　執政院</li><li>第五・四段　学段　　学士院</li><li>第三段　　　境界段　市場</li><li>第二・一段　底段　　鍛冶通り</li></ol>'+beliefSummary(this.state.align));
    if(!this.debug){
      const title=Medals.title();
      if(title)scene.querySelector('small').textContent+='　／　'+title[4]+' '+title[1];
    }
    action(place+'へ',()=>this.prepare());
    if(!this.debug&&typeof Town!=='undefined')action('街の人と話す'+(Town.newCount()?'　！'+Town.newCount():''),()=>Town.open()); // A11：街の人（Claude が追加）
    action('編成・装備',()=>Camp.open());
    action('精霊の祠',()=>shrine());
    Frontier.city();
    District.city();
    Vault.city();
    Companions.city();
    Echoes.city();
    Guild.city();
    Spire.city();
    if(!this.debug)action('勲章と発見の記録',()=>Medals.book());
    if(typeof PEOPLE!=='undefined'&&typeof TERMS!=='undefined')action('人物・用語集',()=>this.encyclopedia());
    action('鍛冶屋　'+this.state.gold+' 銀',()=>Camp.shop());
    if(!this.debug)action('セーブ',()=>Saves.screen(true));
    action('タイトルへ',()=>this.title());
  },
  encyclopedia(){
    this.page('encyclopedia','城塞都市ヴァル　／　旅の手帳','人物・用語集',
      '<div class="bookTabs"></div><div class="book"><div class="entries"></div><section aria-live="polite"></section></div>');
    const tabs=scene.querySelector('.bookTabs'),list=scene.querySelector('.entries');
    const page=scene.querySelector('.book section');
    const select=(entry,button)=>{
      for(const b of list.children)b.setAttribute('aria-pressed',String(b===button));
      page.replaceChildren();
      const title=document.createElement('h2');
      title.textContent=entry.name;page.append(title);
      if(PEOPLE.includes(entry))Art.portrait(page,entry.id);
      for(const group of [entry,...(entry.more||[])]){
        if(group.if&&!gameFlag(group.if))continue;
        for(const text of group.lines){
          const p=document.createElement('p');
          p.textContent=text;
          if(group!==entry)p.className='addition';
          page.append(p);
        }
      }
    };
    for(const [label,entries] of [['人物紹介',PEOPLE],['用語集',TERMS]]){
      const visible=entries.filter(entry=>entry.at==='start'||Town.reached(entry.at));
      const tab=action(label+'　'+visible.length,()=>{
        for(const b of tabs.children)b.setAttribute('aria-pressed',String(b===tab));
        list.replaceChildren();
        for(const entry of visible){
          const b=action(entry.name,()=>select(entry,b),list);
          if(list.children.length===1)select(entry,b);
        }
        list.scrollTop=0;list.scrollLeft=0;
      },tabs);
      tab.disabled=!visible.length;
    }
    tabs.querySelector('button:not(:disabled)')?.click();
    action('街に戻る',()=>this.backToCity());
  },
  prepare(){
    const def=BATTLES[this.mission.id];
    const team=Formation.members();
    const hint=this.mission.id!=='P-2'?(def.intro||''):this.state.flags.high===false?'ロウを前に出し、敵に背中を見せないようにしよう。':'両脇の小高い足場を使って、坂を登ろう。';
    this.page('prepare',Vault.home?'残響の戦場　／　ロストなし':this.debug?'開発用　／　セーブ対象外':'出撃準備　／　'+(this.state.options.lost?'ロスト有効':'ロスト無効'),def.name,
      `<p>${def.goal}。<br>${hint}</p><div id="formation"></div>`);
    const guide=document.createElement('details');
    guide.className='secretHint';
    guide.innerHTML='<summary>地形と連携のヒント</summary>'+
      (this.mission.id==='1-1'?'<p>手前の「門」か隣のマスから脇水門を開くと、次ラウンドに水路の底の敵味方を手前へ１マス流します。一戦に一度だけ使えます。</p>':'')+
      '<p>戦士か聖騎士の隣で移動前に「盾の踏み台」を選ぶと、盾役の周囲へ跳べます。跳躍＋2。盾役は次の手番まで物防が30％下がります。</p>';
    scene.querySelector('#formation').before(guide);
    if(!Vault.home)Secrets.hints(this.mission.id);
    if(!Vault.home)Medals.guide(this.mission.id,scene.querySelector('#formation'));
    Sky.prepare(this.mission.id);
    WindTrials.setup();
    Frontier.prepare(team);
    Formation.draw();
    const pact=Pacts.active();
    if(pact){
      const caster=team.find(m=>m.id===pact.member);
      const info=document.createElement('small');
      info.textContent=caster?caster.name+'　◆ '+Pacts.find(pact.id).name+'と契約中　絆 '+Pacts.xp(pact.id)+'/6':'契約者は控えです';
      scene.querySelector('#formation').append(info);
    }
    action(team.length.toLocaleString('ja-JP-u-nu-fullwide')+'人で出撃',restart).disabled=!team.length;
    action('編成・装備',()=>Camp.open(joined()[0],()=>this.prepare()));
    action('街に戻る',()=>this.backToCity());
  },
  result(data){
    if(this.screen!=='battle')return;
    if(Vault.home)return Vault.finish(data.win);
    if(data.win&&!this.debug){
      for(const id of data.join||[]){
        const member=this.state.party.find(m=>m.id===id);
        if(member){if(!member.lost){member.joined=true;delete member.away;}}else if(CHARACTERS[id])this.state.party.push(newMember(id));
      }
      settleBag(this.state.bag);
      data.secrets=Secrets.collect(this.mission.id);
      data.medals=Medals.settle(this.mission.id);
      data.district=District.finish(this.mission.id);
      this.state.gold+=data.gold||0;
      Object.assign(this.state.flags,data.flags||{});
      data.bondNote=[Pacts.settle(),Echoes.settle(this.mission.id),Chest.award(this.mission.id)].filter(Boolean).join('　／　');
      if(this.mission.lineup){
        const available=new Set(joined().map(m=>m.id));
        this.mission.lineup=this.mission.lineup.map(id=>available.has(id)?id:'');
      }
      Saves.write('auto');
    }
    const next=data.win?this.mission.win:this.mission.lose;
    const alive=S.units.filter(u=>u.team==='player'&&u.alive&&!u.summon).length;
    this.page('result','戦闘結果　／　'+BATTLES[this.mission.id].name,data.win?'勝利':'敗北',
      `<p>戦闘終了時の味方　${alive} / ${S.units.filter(u=>u.team==='player'&&u.memberId&&!u.summon).length} 人<br>獲得銀貨　${data.gold||0} 枚</p>`);
    if(data.win&&data.vow&&SPIRIT_TRIALS[data.vow]){
      const spirit=SPIRITS.find(s=>s.id===data.vow);
      const reply=document.createElement('section');
      reply.className='vowReply';
      reply.innerHTML='<div class="spiritImage"></div><div><strong>◆ 誓い達成　'+spirit.name+'からの返事</strong></div>';
      reply.firstChild.style.backgroundPosition=atlasPosition(SPIRITS.indexOf(spirit));
      for(const line of SPIRIT_TRIALS[data.vow].reply){
        const p=document.createElement('p');p.textContent=line;reply.lastChild.append(p);
      }
      scene.querySelector('nav').before(reply);
    }
    Secrets.report(data.secrets);
    Medals.report(data.medals);
    if(data.district){
      const news=document.createElement('p');news.className='awardLine';
      news.textContent=data.district;scene.querySelector('nav').before(news);
    }
    if(data.bondNote){
      const note=document.createElement('p');
      note.textContent=data.bondNote;
      scene.querySelector('nav').before(note);
    }
    const away=(data.leave||[]).filter(id=>this.state.party.some(m=>m.id===id&&m.away&&!m.lost&&!m.joined));
    if(away.length){
      const note=document.createElement('p');
      note.textContent=away.map(id=>CHARACTERS[id].name).join('、')+'が一時離脱しました。';
      scene.querySelector('nav').before(note);
    }
    if(data.lost?.length){
      const note=document.createElement('p');
      note.textContent='永久離脱　'+data.lost.map(id=>CHARACTERS[id].name).join('、');
      scene.querySelector('nav').before(note);
    }
    if(data.members){
      const list=document.createElement('ul');
      for(const [id,m] of Object.entries(data.members)){
        const line=document.createElement('li');
        line.textContent=CHARACTERS[id].name+'　経験値 ＋'+(data.exp[id]||0)+'　Lv.'+m.lv+(m.levels?'　▲'+m.levels:'');
        list.append(line);
      }
      scene.querySelector('nav').before(list);
    }
    if(SCRIPTS[next])action('続きを見る',()=>Dialogue.play(next));
    action('街に戻る',()=>this.backToCity());
    action('再挑戦',restart);
    action('タイトルへ',()=>this.title());
  }
};
