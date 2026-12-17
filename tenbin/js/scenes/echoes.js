'use strict';
// 組ごとの好感度と、合成獣の登録。戦闘中の使用回数だけは戦場ごとに持つ。
const Echoes={
  mixes:[
    ['dune','砂嵐の翼竜','sand_lizard','cliff_bat','wind',{hp:6,jump:3,spd:2},['dagger','poison_blade','backstab','roof_run']],
    ['shell','鉄殻の大猪','terrace_boar','cave_beetle','none',{hp:18,def:4},['attack','break_ground','knockback','cover']],
    ['star','星灯りの狐火','ember_wisp','eclipse_shade','fire',{mp:14,mag:3},['fire','sleep','aqua','flame_pillar']]
  ],
  init(){
    for(const [key,name,a,b,elem,bonus,skills] of this.mixes){
      const id='mix_'+key,t=ENEMY_TYPES[a];
      CLASSES[id]={...CLASSES[t.cls],name:'合成獣・'+name,art:t.art,mark:'合',skills:skills.map(k=>[k,1])};
      CHARACTERS[id]={name,cls:id,elem,bonus,beast:true,lv:1,apt:[id],equip:{weapon:null,armor:null,acc:null}};
    }
  },
  parents(recipe){
    return recipe.slice(2,4).map(k=>joined().find(m=>m.id==='friend_'+k));
  },
  fusion(message=''){
    Game.page('fusion','魔物の宿　／　合成炉','魔物の合成',
      '<p role="status">'+(message||'２体の力を写し、新しい仲間を生み出します。親の魔物と装備は残ります。各組１回。')+'</p><div class="kennel"></div>');
    for(const recipe of this.mixes){
      const [key,name,a,b]=recipe,id='mix_'+key;
      const card=document.createElement('section'),parents=this.parents(recipe);
      const existing=Game.state.party.find(m=>m.id===id);
      for(const k of [a,b]){
        const art=Art.image('unit/'+ENEMY_TYPES[k].art);
        if(art){const img=art.cloneNode();img.alt='';card.append(img);}
      }
      const label=document.createElement('strong');
      label.textContent=name;
      card.append(label);
      for(const text of [[a,b].map((k,i)=>(parents[i]?'◆ ':'◇ ')+ENEMY_TYPES[k].name).join(' ＋ '),recipe[6].map(k=>SKILLS[k].name).join('・')]){
        const line=document.createElement('small');line.textContent=text;card.append(line);
      }
      const ready=parents.every(Boolean),lv=ready?Math.floor((parents[0].lv+parents[1].lv)/2):0;
      action(existing?'合成済み':ready?'Lv.'+lv+' で合成する':'親の魔物を２体そろえる',()=>{
        if(Game.screen!=='fusion'||!ready||Game.state.party.some(m=>m.id===id))return;
        Game.state.party.push({...newMember(id),lv});
        Saves.write('auto');
        this.fusion(name+'が生まれた！　出撃準備で配置できます。');
      },card).disabled=!!existing||!ready;
      scene.querySelector('.kennel').append(card);
    }
    action('魔物の宿に戻る',()=>Companions.open());
    action('街に戻る',()=>Game.backToCity());
  },
  key(ids){return 'affinity_'+[...ids].sort().join('+');},
  value(ids){return clamp(Number(Game.state.flags[this.key(ids)])||0,0,4);},
  pair(){
    const ids=Game.state.flags.duo;
    return Array.isArray(ids)&&ids.length===2&&ids[0]!==ids[1]&&ids.every(id=>joined().some(m=>m.id===id))?ids:[];
  },
  city(){
    if(!District.openToCity())return;
    const pair=this.pair();
    action('焚き火の約束　'+(pair.length?pair.map(id=>CHARACTERS[id].name).join('・')+' ♥'+this.value(pair):'相棒を選ぶ'),()=>this.fire());
    if(Mirror.unlocked())action('裏世界　逆さのヴァル',()=>Mirror.open());
  },
  fire(){
    const pair=this.pair(),all=joined();
    Game.page('fire','宿の中庭　／　好感度','焚き火の約束',
      '<p>相棒を１組決めます。初めて約束すると♥１。本編で２人そろって生還し勝つと、戦場ごとに♥＋１。組を替えても好感度は残ります。</p>'+
      '<section class="sheet"><div class="duo"></div><p class="bondText" aria-live="polite"></p></section>'+
      '<p>♥２で合体技を解放。２マス以内で一戦１回、片方のMP４を使います。♥３で威力上昇、♥４で３マス以内に拡大。相棒が眠っていると使えません。</p>');
    const boxes=[0,1].map(i=>{
      const s=document.createElement('select');
      s.setAttribute('aria-label',i?'相棒':'一人目');
      for(const m of all)s.add(new Option(m.name,m.id));
      s.value=pair[i]||all[i]?.id||'';
      scene.querySelector('.duo').append(s);
      return s;
    });
    const note=scene.querySelector('.bondText'),ids=()=>boxes.map(b=>b.value);
    const pledge=action('約束する',()=>{
      const p=ids();
      if(p[0]===p[1]||p.some(id=>!all.some(m=>m.id===id)))return;
      Game.state.flags.duo=p;
      if(!this.value(p))Game.state.flags[this.key(p)]=1;
      Saves.write('auto');
      this.fire();
    });
    const display=()=>{
      const p=ids(),n=this.value(p),active=pair.length&&this.key(p)===this.key(pair);
      const valid=p[0]&&p[1]&&p[0]!==p[1];
      pledge.disabled=!valid||!!active;
      pledge.textContent=active?'約束中':'この２人で約束する';
      const replies={rou:'炉の火が消えたって、打ち直せるさ。',siena:'高いところに着いたら合図する。顔を上げてね。',teo:'君の足音、もう聞き分けられるよ。',hanna:'痛いときは、痛いって言っていいのよ。'};
      note.textContent=valid?'♥'.repeat(n)+'♡'.repeat(4-n)+'　'+(n>=2?'合体技を習得':'あと'+(2-n)+'で合体技')+
        (n?'\n'+p.map(id=>CHARACTERS[id].name+'「'+(CHARACTERS[id].beast?'……♪':replies[id]||'背中は任せてくれ。')+'」').join('\n'):''):'別々の仲間を選んでください。';
    };
    for(const b of boxes)b.onchange=display;
    display();
    action('街に戻る',()=>Game.backToCity());
  },
  settle(id){
    const p=this.pair(),f=Game.state.flags;
    if(!p.length||this.value(p)>=4||!p.every(k=>S.units.some(u=>u.team==='player'&&u.memberId===k&&u.alive&&!u.retreated&&!u.summon)))return '';
    const key=this.key(p),once=key+'@'+id;
    if(f[once])return '';
    f[once]=true;f[key]=this.value(p)+1;
    return p.map(k=>CHARACTERS[k].name).join('と')+'の好感度 ♥'+f[key]+({2:'　合体技を習得！',3:'　合体技の威力上昇！',4:'　連携距離が３マスに拡大！'}[f[key]]||'');
  },
  partner(u){
    if(!u?.memberId||u.team!=='player'||u.summon||S.duoUsed)return null;
    const p=this.pair(),n=this.value(p);
    if(n<2||!p.includes(u.memberId))return null;
    return S.units.find(o=>o.team===u.team&&o.memberId!==u.memberId&&p.includes(o.memberId)&&o.alive&&!o.summon&&!o.retreated&&!blocked(o,'all')&&dist(u,o)<=(n===4?3:2));
  },
  skills(u){
    if(!this.partner(u))return u.skills;
    return [u.st.mag>u.st.atk?'duo_tide':'duo_sun',...u.skills];
  },
  enhance(u,sk){
    const mate=this.partner(u);
    if(!mate){sk.mp=Infinity;return;}
    sk.partner=mate;
    if(this.value(this.pair())>=3)sk.power+=.25;
    sk.name=mate.name+'と'+sk.name;
    sk.power+=Math.min(.8,Math.max(eff(mate,'atk'),eff(mate,'mag'))/50);
  }
};
Echoes.init();
for(const [id,name,type] of [['duo_sun','双陽斬','phys'],['duo_tide','双月の潮','magic']]){
  SKILLS[id]={name,type,duo:true,power:1.85,range:[1,4],target:'enemy',mp:4,wt:75,element:'none',
    desc:'相棒の物攻・魔攻の高い方で威力が上がる。二人で一戦１回。'};
}
Bus.on('skill',({skill,unit})=>{
  if(!skill.duo||!skill.partner)return;
  S.duoUsed=true;
  Fx.cut(unit.name+' × '+skill.name,900);
});

// いずれかの結末を見た環境で、既存の街から挑める二つの逆さの戦場。
const Mirror={
  unlocked(){
    return !Game.debug&&Object.keys(routeNames).some(r=>Object.keys(TIER_NAME).some(t=>Saves.seen('seen_'+r+'_'+t)));
  },
  open(note=''){
    if(!this.unlocked())return;
    const f=Game.state.flags;
    Game.page('mirror','結末の先　／　裏世界','逆さのヴァル',
      '<p role="status">'+(note||'井戸をのぞくと、天段が底に沈んでいた。水面の向こうから、七つ目の鐘が鳴る。')+'</p>'+
      '<p>推奨Lv.18以上。経験値・消耗品の使用・戦闘不能は本編に残りません。勝利で扉が開き、奥の主を倒すと装飾品を入手できます。</p>');
    action('一の鏡　降り続ける広場'+(f.mirrorGate?'　突破済み':''),()=>this.enter(1));
    action('二の鏡　水底の天秤'+(f.mirrorWon?'　踏破済み':!f.mirrorGate?'　封印中':''),()=>this.enter(2)).disabled=!f.mirrorGate;
    if(f.mirrorWon){
      const p=document.createElement('p');
      p.textContent='◆ 裏世界踏破　水面には、肩を並べた仲間の顔だけが映っている。';
      scene.querySelector('nav').before(p);
    }
    action('街に戻る',()=>Game.backToCity());
  },
  enter(n){
    if(!this.unlocked()||Vault.home||n!==1&&!(n===2&&Game.state.flags.mirrorGate))return;
    Vault.begin('mirror-'+n,this.map(n),n);
  },
  finish(n,win){
    if(!win)return this.open('鏡が砕け、井戸の縁に引き戻された。');
    const f=Game.state.flags;
    let text='広場の水が引いた。空へ向かって流れる水路が、二の鏡につながっている。';
    if(n===1)f.mirrorGate=true;
    else{
      text='最後の鐘が鳴りやんだ。';
      if(!f.mirrorWon){
        stock('mirror_drop',1);
        text+='「逆さ雨の耳飾り」を手に入れた。最大MP＋16、魔防＋8、跳躍＋2。';
      }
      f.mirrorWon=true;
    }
    Saves.write('auto');
    this.open(text);
  },
  map(n){
    const boss=n===2;
    const foe=(type,x,y,dir=3)=>({type,x,y,dir,lv:boss?20:17});
    return {
      name:boss?'二の鏡　水底の天秤':'一の鏡　降り続ける広場',
      goal:boss?'10ラウンド以内に水底の秤守を撃破':'４ラウンド生き残るか敵を全滅',
      intro:boss?'中央の窪地は両岸から狙われる。秤守のHPが半分になると両脇に鬼火が灯る。':'高台を守れ。３ラウンド目に左右から歯車犬が来る。',
      victory:boss?{type:'boss',tag:'keeper'}:{type:'defend',rounds:4},
      lose:boss?{rounds:10}:{},rot:2,deployDir:1,
      deploy:boss?[[4,1],[3,1],[5,1],[4,0],[3,0],[5,0]]:[[4,4],[3,4],[5,4],[4,3],[4,5],[3,3]],
      heights:boss?['222222222','322111223','322111223','321000123','321000123','321000123','322111223','322111223','222222222']:
        ['111111111','112222211','122222221','122333221','122343221','122333221','122222221','112222211','111111111'],
      terrain:boss?['sssssssss','sswssswss','sswssswss','sssssssss','ssswmwsss','sssssssss','sswssswss','sswssswss','sssssssss']:
        ['sssssssss','swwssswws','swsssssws','sssssssss','ssmsssmss','sssssssss','swsssssws','swwssswws','sssssssss'],
      enemies:boss?[{...foe('core',4,7),lv:23,name:'水底の秤守',machine:true,boss:true,tag:'keeper'},
        foe('gale_weasel',1,5),foe('gale_weasel',7,5),foe('mire_golem',4,4)]:
        [foe('eclipse_shade',4,8),foe('terrace_boar',4,0,1),foe('gale_weasel',0,4,0),foe('mire_golem',8,4,2)],
      events:[{id:'mirror_wave',when:boss?{hpBelow:{tag:'keeper',ratio:.5}}:{round:3},
        spawn:boss?[foe('ember_wisp',1,3),foe('ember_wisp',7,3)]:[foe('gear_hound',0,2,0),foe('gear_hound',8,6,2)]}]
    };
  }
};
ITEMS_BASE.mirror_drop={name:'逆さ雨の耳飾り',tier:'unique',kind:'acc',price:0,mods:{mp:16,mdef:8,jump:2}};
