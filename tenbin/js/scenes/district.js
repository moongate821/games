'use strict';
// 復興の状態は進行中のセーブ枠の flags に保存する。
const District={
  sites:{
    clinic:{name:'井戸端の診療所',color:'#76ddd0',lines:[
      ['potion',3,'水があれば、まず傷口を洗える。市場の人たちが清潔な布を持ち寄ってくれた。'],
      ['hi_potion',2,'薬草を煮出す釜が戻った。夜番の子が、湯気の向こうで大きく手を振っている。'],
      ['smelling_salts',2,'診療所の二階に病室ができた。昨日まで寝ていた人が、今日は水を運んでいる。']
    ]},
    forge:{name:'鍛冶通りの工房',color:'#ffb35c',lines:[
      ['layered_ore',2,'焼き入れ桶に水が満ちた。久しぶりに、通りの奥から金槌の音が返ってくる。'],
      ['layered_ore',3,'水車がふいごを動かし始めた。休んでいた職人たちが炉の前に並ぶ。'],
      ['ember_core',1,'弟子が打った最初の品は、井戸の滑車だった。親方たちが代わる代わる持ち上げている。']
    ]}
  },
  openToCity(){return !Game.debug&&Game.mission&&!Game.mission.road&&Game.mission.id!=='P-1';},
  level(id){return clamp(Number(Game.state.flags['water_'+id])||0,0,this.sites[id].lines.length);},
  label(id){
    const line=this.sites[id].lines[this.level(id)];
    return line?ITEMS[line[0]].name+' ×'+line[1]:'復興完了';
  },
  select(id){
    if(Game.screen!=='district'||!this.openToCity()||!Object.hasOwn(this.sites,id))return;
    if(this.level(id)>=this.sites[id].lines.length)return;
    Game.state.flags.waterNext=id;
    this.open();
  },
  finish(id){
    const flags=Game.state.flags,site=flags.waterNext;
    if(!Object.hasOwn(this.sites,site)||flags['waterWin_'+id]||id==='road')return;
    const level=this.level(site),line=this.sites[site].lines[level];
    if(!line)return;
    const [item,n,note]=line;
    flags['waterWin_'+id]=true;
    flags['water_'+site]=level+1;
    delete flags.waterNext;
    stock(item,n);
    return this.sites[site].name+'　復興 '+(level+1)+'/3　'+ITEMS[item].name+' ×'+n+'\n'+note;
  },
  city(){
    if(!this.openToCity())return;
    const site=this.sites[Game.state.flags.waterNext];
    const total=this.level('clinic')+this.level('forge');
    const text=site?'配水中　'+site.name:total===6?'底段の復興　完了':'底段の復興　配水先を選ぶ';
    action(text,()=>this.open());
    if(total){
      const street=scene.querySelector('article li:last-child');
      street.textContent+='　◆ 診療所 '+this.level('clinic')+'　工房 '+this.level('forge');
    }
  },
  // 屋根・窓の明かり・水路が復旧に合わせて変わる。
  picture(id,level){
    const forge=id==='forge',color=this.sites[id].color;
    const lights=Array.from({length:3},(_,j)=>'<rect x="'+(98+j*36)+'" y="85" width="17" height="24" fill="'+(j<level?color:'#162333')+'"/>').join('');
    return `<svg viewBox="0 0 280 142" aria-hidden="true">
      <rect width="280" height="142" fill="#23384d"/>
      <circle cx="228" cy="25" r="17" fill="#eedaa4"/>
      <path d="M0 65L56 21 98 55 167 17 280 72V142H0Z" fill="#354f60"/>
      <path d="M0 69H280V87H0ZM12 80V127M53 80V127M227 80V127M267 80V127" fill="none" stroke="#172d41" stroke-width="12"/>
      <path d="M77 72H207V124H77Z" fill="#997a61"/>
      <path d="M65 72L95 39H192L220 72Z" fill="${level?'#ad5037':'#58494a'}"/>
      ${lights}
      ${forge?'<path d="M173 56V19H194V57Z" fill="#654235"/><path d="M25 95H65L55 106H49V116H33V103Z" fill="#bd8652"/>':'<path d="M136 43H147V51H155V62H147V70H136V62H128V51H136Z" fill="#d5f3cf"/>'}
      <path d="M0 125H280" stroke="#151f2c" stroke-width="6"/>
      <path d="M0 134H280" stroke="${level?'#4097ad':'#695641'}" stroke-width="13"/>
      ${level?'<path d="M11 132h49m12 4h89m28-4h66" stroke="#a4ede0" stroke-width="2"/>':''}
    </svg>`;
  },
  open(){
    if(!this.openToCity())return;
    Game.page('district','城塞都市ヴァル　／　底段','一杯の水の行き先',
      '<p>次の本編勝利で、選んだ一軒の復興が一段階進みます。<br>出撃前なら変更できます。道中の戦闘と同じ戦場での重複は対象外です。</p><div class="waterSites"></div>');
    const host=scene.querySelector('.waterSites');
    for(const [id,site] of Object.entries(this.sites)){
      const level=this.level(id),selected=Game.state.flags.waterNext===id;
      const panel=document.createElement('section');
      panel.innerHTML=this.picture(id,level)+'<h2>'+site.name+'　'+level+'/3</h2><p>'+
        (level?site.lines[level-1][2]:id==='clinic'?'煮沸する水が尽き、薬草は軒下につるされたままだ。':'焼き入れ桶は空っぽで、炉は冷え切っている。')+'</p>';
      host.append(panel);
      if(level===site.lines.length){panel.append('◆ 復興完了');continue;}
      const btn=action((selected?'配水中':'配水する')+'　'+this.label(id),()=>this.select(id),panel);
      btn.setAttribute('aria-pressed',String(selected));
      btn.disabled=selected;
    }
    action('街に戻る',()=>Game.backToCity());
  }
};
