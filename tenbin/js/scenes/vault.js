'use strict';
// 第八停車場。地下で再生される過去の光景を、現在の仲間で攻略する。
const Vault={
  home:null, original:null,
  code:'2734516',
  stamps:['井戸','炉','市','書庫','鐘楼','議場','水源'],
  recipes:[
    ['station_key','帰りの切符','魔攻＋6、最大MP＋10',{mag:6,mp:10}],
    ['dawn_edge','暁を割る剣・白夜','物攻＋6、素早さ＋2',{atk:6,spd:2}],
    ['comet_bow','彗星の弓・星雨','物攻＋5、跳躍＋2',{atk:5,jump:2}],
    ['cloud_step','雲渡りの靴・天路','魔防＋6、素早さ＋2',{mdef:6,spd:2}]
  ],
  city(){
    if(!District.openToCity())return;
    const f=Game.state.flags;
    action(f.stationOpen?'第八停車場　'+(f.stationWon?'踏破済み':f.stationBridge?'地下二層':'地下一層'):'古い切符　七段の暗号',()=>this.open());
  },
  open(note=''){
    const f=Game.state.flags;
    if(!f.stationOpen)return this.puzzle();
    Game.page('vault','廃線　／　底段の井戸の下','第八停車場',
      '<p role="status">'+(note||'「終電はもう出たよ」誰もいない改札で、切符を切る音がした。')+'</p>'+
      '<p>地下では過去の光景を追体験します。経験値・消耗品の使用・仲間の戦闘不能は持ち帰りません。各層クリア後に街へ戻れます。</p>');
    action('Ⅰ　沈む改札橋　'+(f.stationBridge?'通過済み':'推奨 Lv.4'),()=>this.enter(1));
    action('Ⅱ　最終便の番人　'+(f.stationBridge?'推奨 Lv.8':'未開通'),()=>this.enter(2)).disabled=!f.stationBridge;
    if(f.stationWon){
      const n=f.stationSeals||0;
      const h=document.createElement('p');
      h.textContent='刻印炉　◆ 駅印 '+n+' 枚 ／ 番人に勝つたびに１枚。強化は各品一度、元に戻せません。';
      scene.querySelector('nav').append(h);
      for(const [id,name,gain] of this.recipes){
        const owned=this.holder(id)||Game.state.bag[id];
        const done=this.holder(id+'_seal')||Game.state.bag[id+'_seal'];
        action(done?name+'　刻印済み':ITEMS[id].name+' → '+name+'　'+gain+(!owned?'（未所持）':''),
          ()=>this.upgrade(id)).disabled=!!done||!owned||!n;
      }
    }
    action('街に戻る',()=>Game.backToCity());
  },
  holder(id){return Game.state.party.find(m=>m.equip?.[ITEMS[id].kind]===id);},
  upgrade(id){
    const f=Game.state.flags;
    if(!f.stationWon||!(f.stationSeals>0)||!this.recipes.some(r=>r[0]===id))return;
    const m=this.holder(id),next=id+'_seal';
    if(m)m.equip[ITEMS[id].kind]=next;
    else if(Game.state.bag[id]>0){stock(id,-1);stock(next,1);}
    else return;
    f.stationSeals--;
    this.open(ITEMS[next].name+'に刻印した。'+(m?m.name+'がそのまま装備した。':''));
    Saves.write('auto');
  },
  puzzle(){
    const f=Game.state.flags;
    let seq='';
    Game.page('vault','古い切符　／　水位標の写し','七段の暗号',
      '<p>「井戸から水源までの七枚を、天秤に掛けよ。両端から一組ずつ、二枚の和は八。中央は四。左の三枚は裏の筆跡に従え。」</p>'+
      '<div class="scales"><output aria-live="polite"></output></div><div class="stamps"></div>'+
      '<p role="status">各段を一度ずつ押して、水位標を左から並べよう。</p>'+
      '<details><summary>裏の筆跡を読む</summary>左の三枚は、炉、水源、市。炉の反対側には議場が来る。</details>');
    const host=scene.querySelector('.stamps'),msg=scene.querySelector('[role=status]');
    const draw=()=>{
      scene.querySelector('output').textContent=seq.padEnd(7,'◇').split('').join(' ');
      const beam=scene.querySelector('output');
      const tilt=[...seq].reduce((sum,d,i)=>sum+(Number(d)-4)*(i===3?0:Math.abs(i-3)),0);
      beam.style.transform='rotate('+(clamp(tilt/2,-6,6))+'deg)';
      host.replaceChildren();
      this.stamps.forEach((label,i)=>{
        const d=String(i+1);
        action(d+' '+label,()=>{seq+=d;draw();},host).disabled=seq.includes(d);
      });
      if(seq.length===7)msg.textContent=seq===this.code?'天秤が水平になった。':'刻印が合わない。裏の筆跡と見比べよう。';
      else msg.textContent='水位標を左から並べよう。　'+seq.length+' / 7';
      check.disabled=seq.length!==7;
    };
    const check=action('改札に切符を通す',()=>{
      if(seq!==this.code){seq='';draw();msg.textContent='切符が戻ってきた。もう一度並べよう。';return;}
      f.stationOpen=true;Saves.write('auto');
      this.open('井戸の底で歯車が回る。七段の下に、路線図にない駅がある。');
    });
    action('一枚戻す',()=>{seq=seq.slice(0,-1);draw();});
    action('街に戻る',()=>Game.backToCity());
    draw();
  },
  enter(floor){
    if(this.home||!Game.state.flags.stationOpen||(floor===2&&!Game.state.flags.stationBridge))return;
    this.begin('vault-'+floor,this.map(floor),floor);
  },
  begin(id,map,floor){
    this.home=Game.mission;
    this.floor=floor;
    BATTLES[id]=map;
    BATTLES[id].absent=BATTLES[this.home.id].absent||[];
    Game.mission={id};
    Game.prepare();
  },
  // 戦闘開始時だけ複製を使う。準備で行った装備変更は残す。
  snapshot(){
    if(!this.original){
      const mission=Game.mission;
      Game.mission=this.home;
      Saves.write('auto');
      Game.mission=mission;
      this.original=Game.state;
    }
    Game.state=structuredClone(this.original);
    Game.state.options.lost=false;
  },
  restore(){
    Game.state=this.original||Game.state;
    Game.mission=this.home;
    this.original=this.home=null;
  },
  finish(win){
    const front=Game.mission.id.startsWith('front-');
    const spire=Game.mission.id==='spire';
    const mirror=Game.mission.id.startsWith('mirror-'),bout=Game.mission.id.startsWith('bout-');
    this.restore();
    if(front)return Frontier.finish(this.floor,win);
    if(spire)return Spire.finish(this.floor,win);
    if(bout)return Guild.finish(this.floor,win);
    if(mirror)return Mirror.finish(this.floor,win);
    if(!win)return this.open('終電の鐘が鳴った。改札からもう一度挑める。');
    const f=Game.state.flags;
    let note='渡りきった先に、最後の一人を待つ機械が立っている。地下二層が開通した。';
    if(this.floor===1)f.stationBridge=true;
    else{
      note='番人が鋏を置いた。駅印を１枚受け取った。';
      if(!f.stationWon){
        stock('station_key',1);
        note+=' 初踏破の品「片道切符」を入手。誰でも装備できる装飾品。';
      }
      f.stationWon=true;
      f.stationSeals=(f.stationSeals||0)+1;
    }
    Saves.write('auto');
    this.open(note);
  },
  map(floor){
    const boss=floor===2;
    const beetle=(x,y)=>({type:'beetle',lv:boss?6:3,x,y,dir:3});
    return {
      name:boss?'地下二層　最終便の番人':'地下一層　沈む改札橋',
      goal:boss?'８ラウンド以内に最終便の番人を倒せ':'６ラウンド以内に奥の両端の石畳のどちらかへ到達、または敵を全滅',
      intro:boss?'番人は魔防が低い。HPが半分になると手前の両脇から大甲虫が現れる。':'出口は横１または９、縦９。中央の木橋は崩れる。外周の石段は遠回りだが安全だ。',
      victory:boss?{type:'boss',tag:'conductor'}:{type:'reach',tiles:[[0,8],[8,8]]},
      lose:{rounds:boss?8:6},
      deploy:[[3,1],[5,1],[4,0],[4,1],[3,0],[5,0]],deployDir:1,rot:2,
      heights:boss?[
        '111111111','111111111','221111122','221222122','221232122',
        '221333122','222333222','222333222','222222222'
      ]:[
        '111111111','111111111','211111112','210111012','310111013',
        '210111012','211111112','111111111','111111111'
      ],
      terrain:boss?[
        'sssssssss','sssssssss','sssmsmsss','sswssswss','sswssswss',
        'sswssswss','sssssssss','ssmsssmss','sssssssss'
      ]:[
        'sssssssss','sssssssss','sswssswss','ssxbbbxss','ssxbbbxss',
        'ssxbbbxss','sswssswss','sssssssss','sssssssss'
      ],
      enemies:boss?[
        {type:'statue',name:'最終便の番人',tag:'conductor',boss:true,machine:true,ai:'boss',lv:10,x:4,y:6,dir:3,
          bonus:{hp:48,def:5,mdef:-5,move:-1}},
        beetle(1,4),beetle(7,4)
      ]:[beetle(1,6),beetle(7,6),{type:'statue',machine:true,lv:4,x:4,y:7,dir:3}],
      events:boss?[{id:'last_call',when:{hpBelow:{tag:'conductor',ratio:0.5}},
        spawn:[beetle(0,1),beetle(8,1)],talk:[{who:'最終便の番人',text:'駆け込み乗車は、二名まで。'}]}]:[]
    };
  }
};
ITEMS_BASE.station_key={name:'片道切符',kind:'acc',tier:'unique',price:0,mods:{spd:2,mp:5}};
for(const [id,name,,gain] of Vault.recipes){
  const item=ITEMS[id],mods={...item.mods};
  for(const [stat,n] of Object.entries(gain))mods[stat]=(mods[stat]||0)+n;
  ITEMS_BASE[id+'_seal']={...item,name,mods};
}
