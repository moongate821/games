'use strict';
// 終幕の隊を自動記録から切り離す。旧版の最終戦勝利データも読み込める。
const Cycle={
  source(){
    for(const slot of ['clear','auto',1,2,3]){
      try{
        const raw=localStorage.getItem(Saves.prefix+slot),data=Saves.decode(raw);
        if(!data)continue;
        const route=/^3-3([NCL])$/.exec(data.mission.id)?.[1],tier=data.state.flags.end_tier;
        if(route&&Object.hasOwn(TIER_NAME,tier)&&Saves.seen('seen_'+route+'_'+tier))return {data,route,slot,raw};
      }catch{/* 壊れた枠は飛ばす */}
    }
    return null;
  },
  archive(route,tier){
    if(Game.debug||Game.mission?.id!=='3-3'+route||!Game.state.flags.game_clear)return;
    if(Saves.seen('seen_'+route+'_'+tier))Saves.write('clear');
  },
  open(){
    const record=this.source();
    if(!record)return Game.title();
    const {state}=record.data;
    Game.page('cycle','結末の記録　／　'+routeNames[record.route]+'ルート','強くてニューゲーム',
      '<p>初期４人のレベル・職業・装備、魔物、袋の中身、銀、精霊の絆と進化、地下駅の開通と刻印を引き継ぎます。途中で加入した人間の装備と未開封の宝箱の中身は袋へ。本人とは物語で再び出会います。契約者が不在ならテオが引き継ぎます。</p>'+
      '<p>物語、信条、好感度、復興、闘技場、賞金首、短編は最初から。手動記録とクリア記録は残ります。出撃時に自動記録が、分岐到達時に分岐記録が更新されます。</p>'+
      '<p>所持金　'+state.gold+' 銀　／　次は '+((Number(state.flags.cycle)||1)+1)+' 周目</p>');
    action('育成を引き継いで序章へ',()=>this.start(record));
    action('タイトルへ',()=>Game.title());
  },
  start(record){
    if(Game.screen!=='cycle')return;
    try{
      if(record.slot!=='clear')localStorage.setItem(Saves.prefix+'clear',record.raw);
    }catch{notice('クリア記録を保管できません。');return;}
    const old=record.data.state,next=initialState();
    next.options=Game.state.options;
    next.gold=old.gold;
    next.bag={...old.bag};
    for(const [,index] of Chest.pending(old.flags)){
      const [item,n]=Chest.pool[index];
      next.bag[item]=(next.bag[item]||0)+n;
    }
    for(const m of old.party){
      const i=next.party.findIndex(x=>x.id===m.id);
      if(i!==-1)next.party[i]={...m,joined:true,away:false,lost:false};
      else if(CHARACTERS[m.id].beast&&!m.lost)next.party.push({...m,joined:true,away:false});
      else for(const item of Object.values(m.equip))if(item)next.bag[item]=(next.bag[item]||0)+1;
    }
    if(old.pacts)next.pacts={...old.pacts,member:next.party.some(m=>m.id===old.pacts.member)?old.pacts.member:'teo'};
    for(const [k,v] of Object.entries(old.flags)){
      if(k.startsWith('evolve_')||['stationOpen','stationWon','stationBridge','stationSeals','mirrorWon','mirrorGate','secret_dawn_edge','secret_comet_bow','secret_cloud_step'].includes(k))next.flags[k]=v;
    }
    next.flags.cycle=(Number(old.flags.cycle)||1)+1;
    Saves.reset();Game.state=next;Game.mission=null;
    Dialogue.play('P-1_before');
  }
};

// 中身は勝利した時点で一度だけ決定。開封を後回しにしても中身は変わらない。
const Chest={
  pool:[['hi_potion',2],['ether',2],['panacea',2],['layered_ore',2],['smelling_salts',1],['sky_drop',1]],
  award(id){
    const f=Game.state.flags,key='treasure_'+id;
    if(Object.hasOwn(f,key))return '';
    f[key]=Math.floor(Math.random()*this.pool.length);
    return '宝箱を発見！　街の依頼所で開けられます。';
  },
  pending(flags=Game.state.flags){
    return Object.entries(flags).filter(([k,v])=>k.startsWith('treasure_')&&Number.isInteger(v)&&this.pool[v]);
  },
  claim(key){
    const entry=this.pending().find(([k])=>k===key);
    if(!entry||Game.screen!=='guild')return;
    const [item,n]=this.pool[entry[1]];
    Game.state.flags[key]=-1;
    stock(item,n);Saves.write('auto');
    Guild.open('宝箱から「'+ITEMS[item].name+'」を'+n+'個手に入れた。');
  }
};

const Guild={
  fights:[
    ['一番勝負　屋根の走者',4,150,'cliff_bat','sand_lizard','terrace_boar'],
    ['二番勝負　鉄の輪',9,400,'cave_beetle','gear_hound','statue'],
    ['決勝　月のない夜',15,900,'eclipse_shade','gale_weasel','mire_golem'],
    ['麦を盗む赤牙',5,280,'terrace_boar','sand_lizard','sand_lizard'],
    ['消えない灯芯',11,650,'ember_wisp','gear_hound','gear_hound'],
    ['井戸底の影法師',18,1200,'eclipse_shade','mire_golem','gale_weasel']
  ],
  city(){
    if(!District.openToCity())return;
    const count=Chest.pending().length;
    action('依頼所　闘技場・賞金首・宝箱 '+count,()=>this.open());
    const stories=Letters.available();
    action('仲間の手紙　未読 '+stories.filter(id=>!Letters.done(id)).length,()=>Letters.open());
  },
  cleared(i){return !!Game.state.flags['bout_'+i];},
  allowed(i){return i===0||i>=3||this.cleared(i-1);},
  open(message=''){
    Game.page('guild','市場の掲示板　／　'+Game.state.gold+' 銀','依頼所',
      '<p role="status">'+(message||'闘技場は３人までの勝ち抜き戦。賞金首は５人まで出撃できます。戦闘前の状態に戻るため、経験値や消耗品の使用、ロストは残りません。賞金と宝箱は初勝利のみ。')+'</p>');
    const group=label=>{
      const section=document.createElement('section'),h=document.createElement('h2');
      h.textContent=label;section.append(h);section.className='board';
      scene.querySelector('nav').before(section);return section;
    };
    const boxes=Chest.pending(),chest=group('未開封の宝箱　'+boxes.length);
    for(const [key] of boxes){
      const id=key.slice(9),label=BATTLES[id]?.name||this.fights[Number(id.split('-')[1])]?.[0]||'戦利品';
      action('開ける　'+label,()=>Chest.claim(key),chest);
    }
    const arena=group('闘技場　／　全滅戦'),wanted=group('賞金首　／　５ラウンド以内');
    this.fights.forEach(([name,lv,pay],i)=>{
      action((this.cleared(i)?'済　':'')+name+'　Lv.'+lv+(this.cleared(i)?'　再戦':'　'+pay+' 銀'),()=>this.enter(i),i<3?arena:wanted).disabled=!this.allowed(i);
    });
    action('街に戻る',()=>Game.backToCity());
  },
  enter(i){
    if(Game.screen!=='guild'||!this.fights[i]||!this.allowed(i)||Vault.home)return;
    const [name,lv,,boss,left,right]=this.fights[i],hunt=i>=3;
    const foe=(type,x,y)=>({type,x,y,lv,dir:3});
    const leader=foe(boss,3,5);
    if(hunt)Object.assign(leader,{name,boss:true,tag:'wanted',lv:lv+2});
    const map={name,rot:2,deployDir:1,
      goal:hunt?'５ラウンド以内に「'+name+'」を倒す':'相手を全滅させる',
      intro:hunt?'左右の見張りは残してもよい。中央の高さを利用しよう。':'３人まで出場。中央の石段を押さえるか、左右に分かれるか。',
      victory:hunt?{type:'boss',tag:'wanted'}:{type:'annihilate'},lose:hunt?{rounds:5}:{},
      deploy:[[3,1],[2,1],[4,1],[3,0],[2,0]].slice(0,hunt?5:3),
      heights:['1111111','1111111','1122211','1223221','1122211','1111111','1111111'],
      terrain:['sssssss','sssssss','sssssss',['sbbssbs','ssmsmss','swsssws'][i%3],'sssssss','sssssss','sssssss'],
      enemies:[leader,foe(left,1,4),foe(right,5,4)],events:[]};
    if(i===5)map.events.push({id:'hunt_stars',when:{round:3},spawn:[foe('ember_wisp',0,2),foe('ember_wisp',6,2)]});
    Vault.begin('bout-'+i,map,i);
  },
  finish(i,win){
    if(!win)return this.open('依頼は未達成。賞金を受け取らずに戻った。');
    if(this.cleared(i))return this.open('再戦に勝利！　初勝利の報酬は受取済みです。');
    const pay=this.fights[i][2];
    Game.state.gold+=pay;Game.state.flags['bout_'+i]=true;
    const msg=Chest.award('bout-'+i);
    Saves.write('auto');
    this.open('初勝利！　'+pay+' 銀を獲得。'+msg);
  }
};
