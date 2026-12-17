'use strict';
// 精霊と召喚獣は別の存在。並びは二枚の画像のセル番号と共通。
const SPIRITS=[
  {id:'forge',element:'火',name:'カグラ',color:'#ff8a54',tone:110,evolution:'紅蓮の炉神',
   words:'火は刃にも、冷えきった家の灯にもなる。おまえが最初に火を渡すのは誰だ？',vow:'凍えた人の炉に、最初の火を灯す。'},
  {id:'whale',element:'水',name:'ミオ',color:'#68dfff',tone:147,evolution:'蒼海の水竜王',
   words:'一杯しかない水を、七つの段にどう分ける？　答えを聞かせてくれ。',vow:'いちばん長く待った者から、ひと口ずつ。'},
  {id:'bird',element:'風',name:'ハヤテ',color:'#80ffc6',tone:196,evolution:'天翔の雷鷲',
   words:'高い壁の向こうでは、声までせき止められている。私の翼で何を運ぶ？',vow:'下の街から届いた、名もない人の手紙を。'},
  {id:'balance',element:'光',name:'アウラ',color:'#ffe190',tone:247,evolution:'黎明の天秤神',
   words:'片方の皿に敵が乗った。おまえは、その皿の鎖を切るか？',vow:'切らない。名を聞けるところまで引き上げる。'},
  {id:'gear',element:'土',name:'ガンロ',color:'#ffc078',tone:98,evolution:'大地の機巧獣',
   words:'この歯車は、坑道で折れたつるはしを鋳直したものだ。何のために回す？',vow:'坑夫たちを家に帰す昇降機のために。'},
  {id:'dragon',element:'闇',name:'ヨミ',color:'#cea0ff',tone:131,evolution:'星蝕の鏡竜',
   words:'水鏡には、忘れたい顔も映る。それでも目を開いていられるか。',vow:'あの日、救えなかった人の顔も覚えておく。'}
];
const Pacts={
  levels:[0,3,6],
  find(id){return SPIRITS.find(s=>s.id===id);},
  active(){
    const bond=Game.state.pacts;
    return this.find(bond?.id)&&joined().some(m=>m.id===bond.member)?bond:null;
  },
  xp(id){
    const n=Game.state.pacts?.xp?.[id];
    return Number.isSafeInteger(n)&&n>=0?Math.min(n,6):0;
  },
  rank(id){return this.levels.filter(n=>this.xp(id)>=n).length;},
  bind(id,member){
    if(!this.find(id)||!joined().some(m=>m.id===member))return;
    const xp=Object.fromEntries(SPIRITS.map(s=>[s.id,this.xp(s.id)]));
    Game.state.pacts={id,member,xp};
  },
  skills(id){
    const b=this.active();
    if(!b||b.member!==id)return [];
    return ['summon_'+b.id,...(this.rank(b.id)===3?['astral_seal']:[])];
  },
  path(id){
    const path=Game.state.flags['evolve_'+id];
    return this.rank(id)===3&&['force','swift'].includes(path)?path:null;
  },
  branch(id,path){
    if(this.active()?.id!==id||this.rank(id)!==3||!['force','swift'].includes(path))return;
    Game.state.flags['evolve_'+id]=path;
  },
  enhance(u,s){
    if(u.team!=='player'||!s.summon)return;
    const b=this.active();
    if(!b||b.member!==u.memberId||b.id!==s.summon.id)return;
    const level=this.rank(b.id);
    s.bond=level;
    s.mp=Math.min(s.mp,Math.max(1,Math.floor(u.st.mp*.8)));
    if(level>=2)s.mp=Math.max(1,s.mp-4);
    if(level===3){
      s.path=this.path(b.id);
      s.name=this.find(b.id).evolution+(s.path==='force'?'・剛':s.path==='swift'?'・迅':'');
      if(s.path==='swift')s.wt=Math.max(0,s.wt-25);
      if(s.path==='force')s.power*=1.25;
      s.power*=1.2;
      if(b.id==='gear')s.desc='隣に歯車獣を呼び、'+(s.path==='force'?5:4)+'手番援護させる';
      else if(s.path==='force')s.desc+='　威力＋25％';
      if(s.path==='swift')s.desc+='　WT−25';
    }
    s.desc='契約 Lv.'+level+'　'+s.desc;
  },
  settle(){
    const b=this.active();
    if(!b||!S.units.some(u=>u.team==='player'&&u.memberId===b.member&&!u.summon))return '';
    const old=this.xp(b.id),rank=this.rank(b.id);
    if(old>=6)return '';
    const next=Math.min(6,old+(S.pactCast?2:1));
    b.xp[b.id]=next;
    const spirit=this.find(b.id);
    const change=rank===this.rank(b.id)?'':next===6?'　進化！ '+spirit.evolution+'・星環天秤を習得':'　Lv.2　消費MP −4';
    return spirit.name+'との絆　'+old+' → '+next+' / 6'+change;
  }
};
SKILLS.astral_seal={name:'星環天秤',type:'magic',ultimate:true,element:'none',power:1.65,
  target:'enemy',range:[1,5],mp:18,wt:100,area:'radius2',desc:'最上級魔法。三重の天秤で半径2マスの敵を裁く。'};
SKILLS.eclipse_call={name:'禁術・蝕海の黒竜',type:'magic',eclipse:true,element:'none',power:1.3,
  target:'enemy',range:[1,6],mp:0,wt:100,area:'cross',delay:1,fx:['eclipse'],
  desc:'次の術者の手番に、予告した十字の範囲に黒竜を呼ぶ。'};
EFFECTS.eclipse={
  aiScore({u,target}){
    if(!u.boss||S.eclipseUsed||!target?.alive||target.team!=='player')return 0;
    const count=S.units.filter(o=>o.alive&&o.team==='player'&&dist(target,o)<=1).length;
    return 250+count*15;
  }
};
Bus.on('turnStart',({unit})=>{
  if(unit.team==='enemy'&&unit.boss&&/^3-3[NCL]$/.test(Battle.id)&&!S.eclipseUsed&&!unit.skills.includes('eclipse_call'))
    unit.skills.push('eclipse_call');
});
Bus.on('telegraph',({skill})=>{
  if(!skill.eclipse)return;
  S.eclipseUsed=true;
  for(const u of S.units)if(u.skills.includes('eclipse_call'))u.skills=u.skills.filter(id=>id!=='eclipse_call');
});
Bus.on('skill',({skill,unit})=>{
  if(unit.team==='player'&&skill.bond)S.pactCast=true;
});
