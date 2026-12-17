'use strict';
// 探索でのみ入手できる品。店・行商人・道中の抽選には並べない。
Object.assign(ITEMS_BASE,{
  dawn_edge:{name:'暁を割る剣',kind:'weapon',wtype:'sword',tier:'unique',price:0,
    mods:{atk:40,hit:35,spd:6}},
  comet_bow:{name:'彗星の弓',kind:'weapon',wtype:'bow',tier:'unique',price:0,
    mods:{atk:35,hit:45,move:2}},
  cloud_step:{name:'雲渡りの靴',kind:'acc',tier:'unique',price:0,
    mods:{move:4,jump:5,spd:5}},
  soul_bell:{name:'還魂の鈴',kind:'use',range:[1,6],price:0,use:{revive:1},
    note:'6マス以内の倒れた味方をHP全快で復帰させる'}
});
Object.assign(CHARACTERS,{
  ruka:{name:'ルカ',cls:'mage',lv:8,elem:'fire',apt:['mage','priest'],
    equip:{weapon:'oak_staff',armor:'linen_robe',acc:null},
    bonus:{mag:20,mp:45,move:2},extra:[['flame_pillar',1],['prayer',1]]},
  azu:{name:'アズ',cls:'scout',lv:14,elem:'wind',apt:['scout','archer'],
    equip:{weapon:'knife',armor:'leather_vest',acc:null},
    bonus:{atk:20,spd:7,move:2,jump:2},extra:[['roof_run',1]]}
});

// 手に入りにくくする条件（2026-12-16 オーナー「簡単に手に入らないように」。Claude が追加）
//   radius：光が見える距離（2→1。隣に立つまで光らない）
//   deadline：このラウンドまでに光るマスで手番を終えないと、その戦闘では見つからない
//   noLoss：勝ったとき、戦闘不能・撤退の仲間が一人でもいると持ち帰れない
// 持ち帰った数だけ敵が強く・多くなる（代償。数値は js/data/characters.js の SECRET_BOOST、処理は units.js）
const Secrets={
  radius:1,
  deadline:5,
  noLoss:true,
  entries:[
    {maps:['P-2'],x:1,y:0,item:'dawn_edge',hint:'坂のふもと。水辺の二軒のうち、初期視点で右側の小屋の脇を探せ。',note:'剣を扱える仲間に装備。物攻＋40、命中補正＋35、素早さ＋6。'},
    {maps:['1-1'],x:0,y:1,item:'soul_bell',n:3,hint:'涸れた水路の岸、枯れ木と茂みの間に鈴の音が残る。',note:'6マス以内の倒れた味方をHP全快で復帰。使うとなくなる。'},
    {maps:['1-2'],x:1,y:3,ally:'ruka',hint:'採掘場の手前の木の足場。外壁との間から、石を叩く音がする。',note:'魔術師ルカ「岩を焼いて割るのは得意なの。次は私が助ける番だね」　フレイムピラーと祈りを習得済み。'},
    {maps:['1-4'],x:10,y:0,item:'cloud_step',hint:'市場の外れ。樽のすぐ隣、屋根に上らず石畳を探せ。',note:'全員が装備できる装飾品。移動＋4、跳躍＋5、素早さ＋5。'},
    {maps:['N-4','L-4','C-4'],x:1,y:9,item:'comet_bow',hint:'書庫塔の入口近く。左右のはしごの下、両端の石床に一つずつ秘密がある。',note:'弓兵用。物攻＋35、命中補正＋45、移動＋2。'},
    {maps:['N-4','L-4','C-4'],x:10,y:9,ally:'azu',hint:'書庫塔の入口近く。左右のはしごの下、両端の石床に一つずつ秘密がある。',note:'斥候アズ「書庫の抜け道なら、俺の知らない道はないよ」　高い素早さと機動力が持ち味。'}
  ],
  // 戦場の状態ごとに仮記録。やり直し・撤退・敗北では持ち帰れない。
  finds:new WeakMap(),
  flag(e){return 'secret_'+(e.item||e.ally);},
  name(e){return e.ally?CHARACTERS[e.ally].name:ITEMS[e.item].name+(e.n?' ×'+e.n:'');},
  remaining(id){
    if(Game.debug||!Game.state)return [];
    return this.entries.filter(e=>e.maps.includes(id)&&!Game.state.flags[this.flag(e)]);
  },
  eligible(u){return u.alive&&u.team==='player'&&u.memberId&&!u.guest&&!u.summon;},
  // 持ち帰った隠し報酬の数（敵の強化に使う）
  count(){
    if(Game.debug||!Game.state)return 0;
    return this.entries.filter(e=>Game.state.flags[this.flag(e)]).length;
  },
  // 仲間が一人も倒れていないか（持ち帰りの条件）
  clean(){
    return S.units.filter(u=>u.team==='player'&&u.memberId&&!u.guest&&!u.summon).every(u=>u.alive&&!u.retreated);
  },
  visible(){
    const found=this.finds.get(S);
    if(S.round>this.deadline)return [];
    return this.remaining(Battle.id).filter(e=>!found?.has(e)&&
      S.units.some(u=>this.eligible(u)&&dist(u,e)<=this.radius));
  },
  search(){
    if(!S||Game.screen!=='battle')return;
    for(const e of this.visible()){
      const u=unitAt(e.x,e.y);
      if(!u||!this.eligible(u))continue;
      if(!this.finds.has(S))this.finds.set(S,new Set());
      this.finds.get(S).add(e);
      const text=u.name+'が'+this.name(e)+'を発見！　勝利で'+(e.ally?'仲間に':'獲得');
      log('<b>✦ '+text+'</b>');
      Fx.cut('✦ '+text,2400);
    }
  },
  collect(id){
    const found=this.finds.get(S),earned=[];
    if(this.noLoss&&found?.size&&!this.clean()){
      this.lostNote='✦ 見つけた隠し報酬は、倒れた仲間を運ぶので精一杯で持ち帰れなかった。';
      return earned;
    }
    this.lostNote='';
    for(const e of this.remaining(id)){
      if(!found?.has(e))continue;
      if(e.ally){
        if(!Game.state.party.some(m=>m.id===e.ally))Game.state.party.push(newMember(e.ally));
      }else stock(e.item,e.n||1);
      Game.state.flags[this.flag(e)]=true;
      earned.push(e);
    }
    return earned;
  },
  hints(id){
    const n=this.count();
    if(n&&!Game.debug){
      const B=SECRET_BOOST;
      const extra=Math.min(B.extraMax,Math.floor(n/B.extraEvery));
      const warn=document.createElement('p');warn.className='secretCost';
      warn.textContent='✦ 隠し報酬の代償（'+n+'個）　敵の能力 ×'+String(Math.round((1+Math.min(B.max,B.perFind*n))*100)/100)+(extra?'、敵 ＋'+extra+'体':'');
      scene.querySelector('#formation').before(warn);
    }
    const entries=this.remaining(id);
    if(!entries.length)return;
    const box=document.createElement('details');
    box.className='secretHint';
    const summary=document.createElement('summary');
    summary.textContent='✦ この戦場の噂を聞く';
    box.append(summary);
    const notes=new Set(entries.map(e=>e.hint));
    for(const text of [...notes,'すぐ隣まで近づくと金色の光が現れる。'+this.deadline+'ラウンド目までに光るマスで手番を終え、仲間を一人も倒されずに勝てば持ち帰れる。持ち帰るほど、敵も強くなる。']){
      const line=document.createElement('p');line.textContent=text;box.append(line);
    }
    scene.querySelector('#formation').before(box);
  },
  report(entries){
    if(this.lostNote){const p=document.createElement('p');p.textContent=this.lostNote;scene.querySelector('nav').before(p);this.lostNote='';}
    if(!entries?.length)return;
    const section=document.createElement('section');section.className='sheet secretReport';
    for(const e of entries){
      const title=document.createElement('h2'),note=document.createElement('p');
      title.textContent='✦ '+(e.ally?'仲間になった　':'隠しアイテム獲得　')+this.name(e);
      note.textContent=e.note;section.append(title,note);
    }
    scene.querySelector('nav').before(section);
  }
};
// 手番の切り替えと最終撃破時だけ判定し、移動の取り消しや通過では獲得させない。
Bus.on('turnStart',()=>Secrets.search());
Bus.on('battleEnd',({win})=>{if(win)Secrets.search();});
Battle.findCount=()=>Secrets.count();
