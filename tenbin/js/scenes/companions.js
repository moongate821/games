'use strict';
// 道中で出会う魔物の絵・属性・技を共有し、仲間の成長と装備は独立させる。
const Companions={
  beasts:[],
  jobs:{
    railguard:{name:'終電騎士',mark:'軌',base:'paladin',people:['rou','siena'],
      hint:'第八停車場の番人を倒す',open:()=>Game.state.flags.stationWon,
      stats:{jump:4,move:5,def:11},skills:['attack','holy_strike','cover','roof_run','rally']},
    tidecaller:{name:'潮詠み',mark:'潮',base:'mage',people:['teo','hanna'],
      hint:'いずれかの精霊と絆６に到達',open:()=>SPIRITS.some(s=>Pacts.xp(s.id)===6),
      stats:{mp:48,spd:10},skills:['staff','aqua','heal','prayer','tidal_wave']}
  },
  init(){
    for(const [id,j] of Object.entries(this.jobs)){
      const base=CLASSES[j.base];
      CLASSES[id]={...base,name:j.name,mark:j.mark,art:j.base,requires:{lv:6},
        base:{...base.base,...j.stats},skills:j.skills.map(k=>[k,6])};
      for(const person of j.people){
        const c=CHARACTERS[person],apt=c.apt;
        // 読み込んだセーブ枠の解放状況を、編成と転職判定の両方で参照する。
        Object.defineProperty(c,'apt',{enumerable:true,configurable:true,get:()=>j.open()?[...apt,id]:apt});
      }
    }
    for(const [key,t] of Object.entries(ENEMY_TYPES)){
      if(!t.beast||!t.mat)continue;
      const id='friend_'+key,base=CLASSES[t.cls];
      this.beasts.push({id,...t});
      CLASSES[id]={...base,name:'魔物・'+t.name,art:t.art,mark:'獣',skills:t.skills.map(k=>[k,1])};
      CHARACTERS[id]={name:t.name,cls:id,lv:1,elem:t.elem,bonus:t.bonus,apt:[id],beast:true,
        equip:{weapon:null,armor:null,acc:null},joinNote:'魔物の宿で'+ITEMS[t.mat].name+'を渡す'};
    }
  },
  set(equip){
    const clean=id=>id?.replace(/_seal$/,'');
    const w=clean(equip?.weapon),a=clean(equip?.acc);
    if(!['dawn_edge','comet_bow'].includes(w)||!['station_key','cloud_step'].includes(a))return null;
    return a==='cloud_step'?{name:'雲上の疾走',desc:'物理技のWT −10',type:'speed'}:
      {name:'星の改札',desc:'物理技の威力 ＋15％',type:'power'};
  },
  apply(u,sk){
    if(u.team!=='player'||sk.type!=='phys')return;
    const set=this.set(u.equip);
    if(!set)return;
    if(set.type==='speed')sk.wt=Math.max(0,sk.wt-10);
    else if(sk.power)sk.power*=1.15;
    sk.desc=(sk.desc||'')+'　◆ '+set.name;
  },
  city(){
    if(!District.openToCity())return;
    const n=this.beasts.filter(t=>this.canJoin(t)).length;
    action('魔物の宿・隠し職業'+(n?'　仲間候補 '+n:''),()=>this.open());
  },
  canJoin(t){
    return (Game.state.bag[t.mat]||0)>0&&!Game.state.party.some(m=>m.id===t.id);
  },
  recruit(t){
    if(Game.screen!=='companions'||!this.beasts.includes(t)||!this.canJoin(t))return;
    const m=newMember(t.id);
    m.lv=this.level();
    stock(t.mat,-1);
    Game.state.party.push(m);
    this.open(m.name+'が仲間になった！　出撃準備の配置欄で選べます。');
    Saves.write('auto');
  },
  level(){
    const levels=joined().filter(m=>!CHARACTERS[m.id].beast).map(m=>m.lv).sort((a,b)=>a-b);
    return levels[Math.floor(levels.length/2)]||1;
  },
  open(note=''){
    const count=this.beasts.filter(t=>Game.state.party.some(m=>m.id===t.id)).length;
    Game.page('companions','鍛冶通りの裏庭　／　仲間 '+count+' 種','魔物の宿',
      '<p role="status">'+(note||'素材を１つ置いて、匂いを覚えてもらおう。魔物は各種１体、今ならLv.'+this.level()+'で加入。装備は持参しません。')+'</p>'+
      '<details class="hiddenJobs"><summary>隠し職業と伝説装備の組み合わせ</summary></details><div class="kennel"></div>');
    const jobs=scene.querySelector('.hiddenJobs');
    for(const j of Object.values(this.jobs)){
      const p=document.createElement('p');
      p.textContent=(j.open()?'◆ '+j.name:'◇ ？？？')+'　'+j.people.map(id=>CHARACTERS[id].name).join('・')+' Lv.6以上 ／ '+j.hint+
        (j.open()?'。編成・装備から転職可。技　'+j.skills.map(k=>SKILLS[k].name).join('、'):'');
      jobs.append(p);
    }
    const set=document.createElement('p');
    set.textContent='暁を割る剣か彗星の弓に、雲渡りの靴で物理技WT−10、片道切符で物理技の威力＋15％。刻印後の品も対象。';
    jobs.append(set);
    action('合成炉　魔物を合成',()=>Echoes.fusion());
    action('編成・装備',()=>Camp.open(joined()[0],()=>this.open()));
    action('街に戻る',()=>Game.backToCity());
    const host=scene.querySelector('.kennel');
    for(const t of [...this.beasts].sort((a,b)=>Number(this.canJoin(b))-Number(this.canJoin(a)))){
      const card=document.createElement('section'),name=document.createElement('strong'),hint=document.createElement('small');
      const member=Game.state.party.find(m=>m.id===t.id);
      name.textContent=t.name+'　／　'+ELEM_NAME[t.elem];
      hint.textContent=t.skills.map(k=>SKILLS[k].name).join('・');
      const art=Art.image('unit/'+t.art);
      if(art){const img=art.cloneNode();img.alt='';card.append(img);}
      card.append(name,hint);
      const mat=ITEMS[t.mat];
      const b=action(member?(member.lost?'離別':'加入済み　Lv.'+member.lv):mat.name+' ×1 を渡す（所持 '+(Game.state.bag[t.mat]||0)+'）',()=>{
        b.disabled=true;
        action('仲間にする',()=>this.recruit(t),card);
        action('やめる',()=>{b.disabled=false;while(b.nextSibling)b.nextSibling.remove();},card);
      },card);
      b.disabled=!this.canJoin(t);
      if(!member&&!this.canJoin(t)){const loc=document.createElement('small');loc.textContent=mat.note;card.append(loc);}
      host.append(card);
    }
  }
};
Companions.init();
