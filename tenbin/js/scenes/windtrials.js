'use strict';
// 無限回廊の懸賞。１戦ごとに使用技と高所からの命中を集計する。
const WindTrials={
  options:{
    trio:'少数精鋭　３人以下で出撃',
    rush:'速攻　５ラウンド以内に勝利',
    crest:'尾根の鷹　高所から敵に２回ダメージ',
    silence:'魔法封じ　魔法攻撃・召喚を使わない'
  },
  runs:new WeakMap(),
  alternate(id){
    const p=splitItemId(id);
    const alt={rain:'ridge',ridge:'rain',grit:'moon',moon:'grit'};
    return joinItemId(p.base,alt[p.affix],p.lv);
  },
  setup(){
    if(Game.mission.id!=='spire'||!Vault.home||!Vault.floor)return;
    const id=Spire.prize(Vault.floor),other=this.alternate(id);
    const panel=document.createElement('section');
    panel.className='windTrial';
    const f=Game.state.flags;
    panel.innerHTML='<small>戦術の懸賞　／　任意　達成 '+(Number(f.trialWins)||0)+' 回</small>'+
      '<p>通常　'+ITEMS[id].name+'　'+AFFIXES[ITEMS[id].affix].note+'</p>'+
      '<p>達成　'+ITEMS[other].name+'　'+AFFIXES[ITEMS[other].affix].note+'</p>';
    const pick=document.createElement('select');
    pick.setAttribute('aria-label','戦術の懸賞');
    pick.add(new Option('挑戦しない　通常の銘を受け取る',''));
    for(const [key,label] of Object.entries(this.options))pick.add(new Option(label,key));
    pick.value=Game.mission.trial||'';
    const note=document.createElement('div');
    const update=()=>{
      Game.mission.trial=pick.value;
      note.textContent=pick.value==='trio'&&Formation.members().length>3?'現在４人以上です。出撃枠を３人以下にしてください。':
        pick.value?'成功時のみ銘を変更。未達でも通常の装備が手に入ります。':'好きな銘に替えたい時だけ、条件を１つ選んでください。';
    };
    pick.onchange=update;update();
    panel.append(pick,note);
    scene.querySelector('#formation').before(panel);
  },
  current(){
    const key=Game.mission?.trial;
    if(!S||Game.screen!=='battle'||Game.mission?.id!=='spire'||!Object.hasOwn(this.options,key))return null;
    if(!this.runs.has(S))this.runs.set(S,{key,count:0,magic:false,total:Formation.members().length});
    return this.runs.get(S);
  },
  cast(unit,sk){
    const run=this.current();
    if(run&&unit?.team==='player'&&!unit.summon&&(sk?.type==='magic'||sk?.summon))run.magic=true;
  },
  success(run){
    switch(run.key){
      case 'trio':return run.total<=3;
      case 'rush':return S.round<=5;
      case 'crest':return run.count>=2;
      case 'silence':return !run.magic;
    }
  },
  info(){
    const run=this.current();
    if(!run)return '';
    const ok=this.success(run);
    const status=run.key==='crest'?Math.min(2,run.count)+'/2':ok?'継続中':'未達';
    return '<div class="trialLive">◆ '+this.options[run.key]+'　'+status+'</div>';
  },
  reward(id){
    const run=this.runs.get(S);
    if(!run)return [id,''];
    if(!this.success(run))return [id,'懸賞は未達。通常の銘を獲得。'];
    const f=Game.state.flags;
    f.trialWins=(Number(f.trialWins)||0)+1;
    return [this.alternate(id),'懸賞達成！　銘が変化した。'];
  }
};
Bus.on('skill',e=>WindTrials.cast(e.unit,e.skill));
Bus.on('telegraph',e=>WindTrials.cast(e.caster,e.skill));
Bus.on('hit',({unit,target,damage})=>{
  const run=WindTrials.current();
  if(run&&unit?.team==='player'&&!unit.summon&&target?.team==='enemy'&&damage>0&&
     tile(unit.x,unit.y).h>tile(target.x,target.y).h)run.count++;
});
