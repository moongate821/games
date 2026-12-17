'use strict';
// 無限回廊は同じセーブ・同じ階なら再挑戦しても地形と報酬を変えない。
const Spire={
  depth(){return Math.max(0,Math.floor(Number(Game.state.flags.spireDepth)||0));},
  unlocked(){return this.depth()>=5&&Game.state.flags.mirrorWon&&Mirror.unlocked();},
  city(){
    if(!District.openToCity())return;
    action('無限回廊　次は第'+(this.depth()+1)+'層',()=>this.open());
  },
  random(floor){
    let x=(Game.state.flags.spireSeed^Math.imul(floor,2654435761))>>>0;
    return ()=>{
      x=(Math.imul(x,1664525)+1013904223)>>>0;
      return x/4294967296;
    };
  },
  prize(floor){
    const rng=this.random(-floor);
    const tier=floor<=3?'T1':floor<10?'T2':'T3';
    const pool=Object.keys(ITEMS_BASE).filter(k=>{
      const it=ITEMS_BASE[k];
      return it.tier===tier&&it.price>0&&!it.only&&['weapon','armor'].includes(it.kind);
    });
    const id=pool[Math.floor(rng()*pool.length)],options=ITEMS[id].kind==='armor'?['moon','grit']:['ridge','rain'];
    return joinItemId(id,options[Math.floor(rng()*2)],floor%5===0?Math.min(3,Math.ceil(floor/10)):0);
  },
  open(message=''){
    if(!District.openToCity())return;
    const f=Game.state.flags;
    if(!Number.isInteger(f.spireSeed)){
      f.spireSeed=Math.floor(Math.random()*4294967296);Saves.write('auto');
    }
    const next=this.depth()+1,d=this.map(next);
    Game.page('spire','風見の塔　／　踏破 '+this.depth()+' 層','無限回廊',
      '<p role="status">'+(message||'階段を一巡して同じ窓に戻ると、見下ろす街が一段小さくなっていた。')+'</p>'+
      '<section class="floorCard"><small>次の戦場　／　敵 Lv.'+d.enemies[0].lv+'</small><h2>'+d.name+'</h2><p>'+d.goal+'</p></section>'+
      '<p>各層で特殊な銘の装備を１個入手。出撃準備で懸賞を選ぶと、条件達成で別の銘に替えられます。５層ごとに守り手が現れ、報酬は強化済みです。敗北や撤退でも踏破記録は残ります。消耗品・経験値・ロストは戦闘前に戻ります。</p>'+
      '<details class="hiddenJobs"><summary>天候と特殊な銘</summary>天候は２ラウンド、昼夜は３ラウンドごとに切り替わります。雨は水、強風は風属性のダメージ＋20％。霧は４マス以上の物理命中−10。夜は背面ダメージ＋10％。<p>'+
      ['ridge','rain','moon','grit'].map(k=>AFFIXES[k].name+'装備　'+AFFIXES[k].note).join('<br>')+'</p></details>');
    action('第'+next+'層に挑む',()=>this.enter(next));
    const label=this.unlocked()?(f.eclipseWon?'再戦':'推奨Lv.30'):'第５層と裏世界二の鏡を突破で解放';
    action('極限戦　日蝕の鐘守　'+label,()=>this.enter(0)).disabled=!this.unlocked();
    action('街に戻る',()=>Game.backToCity());
  },
  enter(floor){
    if(Game.screen!=='spire'||Vault.home||!(floor===this.depth()+1||floor===0&&this.unlocked()))return;
    Vault.begin('spire',this.map(floor),floor);
  },
  finish(floor,win){
    if(!win)return this.open('鐘が鳴り、塔の入口に戻った。同じ戦場にもう一度挑めます。');
    const f=Game.state.flags;
    let text='日蝕の鐘守を再び退けた。';
    if(floor>0){
      if(floor!==this.depth()+1)return this.open();
      f.spireDepth=floor;
      const [id,trial]=WindTrials.reward(this.prize(floor));
      stock(id,1);
      text='第'+floor+'層踏破！　'+trial+ITEMS[id].name+'を入手。'+ITEMS[id].note;
    }else if(!f.eclipseWon){
      f.eclipseWon=true;stock('solstice',1);
      text='空に二つの太陽が昇った。「双日の懐中時計」を入手。素早さ＋５、移動＋１、最大MP＋20。';
    }
    Saves.write('auto');this.open(text);
  },
  map(floor){
    const extreme=floor===0,chief=floor%5===0,rng=this.random(floor);
    const pick=a=>a[Math.floor(rng()*a.length)];
    const lv=extreme?30:Math.min(30,3+Math.ceil(floor*.9));
    const heights=[],terrain=[],ridge=pick([2,4,6]),peak=pick([3,4,5]);
    // 中央と両端に連続した進路を確保。隣接マス間の高低差は最大１。
    for(let y=0;y<9;y++){
      let h='',t='';
      for(let x=0;x<9;x++){
        const r=Math.max(Math.abs(x-ridge),Math.abs(y-peak));
        h+=Math.max(1,4-r);
        const lane=x===0||x===4||x===8||y<=1||y>=7;
        t+=lane?'s':pick(['s','s','g','g','d','f','w',floor>=6?'m':'d']);
      }
      heights.push(h);terrain.push(t);
    }
    const foe=(type,x,y,dir=3)=>({type,x,y,dir,lv});
    const pool=['sand_lizard','terrace_boar','cliff_bat','cave_beetle','gear_hound'];
    if(lv>=7)pool.push('ember_wisp','gale_weasel','mire_golem','eclipse_shade');
    const lead=foe(extreme?'core':chief?'statue':pick(pool),4,7);
    if(chief)Object.assign(lead,{machine:true,tag:'bell',boss:true,ai:'boss',name:extreme?'日蝕の鐘守':'回廊の守り手',
      bonus:extreme?{hp:230,mp:50,atk:6,def:6,mdef:12,spd:3,jump:2}:{hp:12+Math.min(90,floor*2),def:4,mdef:-3}});
    const enemies=[lead,foe(extreme?'eclipse_shade':pick(pool),1,5),foe(extreme?'gale_weasel':pick(pool),7,5)];
    if(extreme||floor>=4)enemies.push(foe(extreme?'mire_golem':pick(pool),3,6));
    if(extreme||floor>=9)enemies.push(foe(extreme?'ember_wisp':pick(pool),6,7));
    const events=[];
    if(extreme){
      for(const [ratio,type] of [[.7,'gear_hound'],[.35,'eclipse_shade']]){
        events.push({id:'bell_'+type,when:{hpBelow:{tag:'bell',ratio}},spawn:[foe(type,0,2,0),foe(type,8,2,2)]});
      }
    }else if(floor>=12)events.push({id:'chase',when:{round:4},spawn:[foe(pick(pool),0,3,0),foe(pick(pool),8,3,2)]});
    const limit=extreme?10:Math.max(8,15-Math.floor(floor/10));
    return {
      scenery:extreme?'tower':pick(['gorge','falls','tower','garden','town']),
      name:extreme?'極限戦　日蝕の鐘守':'第'+floor+'層　'+(chief?'鐘楼の門':pick(['青銅の尾根','雲の渡り場','逆巻く中庭','風切りの坂'])),
      heights,terrain,rot:2,skyOffset:extreme?3:Math.floor(rng()*4),deployDir:1,
      deploy:[[4,1],[3,1],[5,1],[4,0],[3,0],[5,0]],enemies,events,
      goal:limit+'ラウンド以内に'+(chief?lead.name+'を倒せ':'敵を全滅させよ'),
      victory:chief?{type:'boss',tag:'bell'}:{type:'annihilate'},lose:{rounds:limit},
      intro:extreme?'残りHP70％で歯車犬、35％で星蝕の影が両翼に２体ずつ出現。霧から開戦。':
        '中央と両端は石畳。'+(floor>=12?'第４ラウンド開始時、左右から増援。':'')
    };
  }
};
ITEMS_BASE.solstice={name:'双日の懐中時計',kind:'acc',tier:'unique',price:0,mods:{spd:5,move:1,mp:20}};
