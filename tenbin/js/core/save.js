'use strict';
// 街と出撃直前の状態だけを保存し、戦闘中のアニメーションや関数は含めない。
const Saves={
  prefix:'val.srpg.',started:Date.now(),elapsed:0,
  reset(){this.started=Date.now();this.elapsed=0;Game.debug=false;},
  // 各結末を独立したキーにして、別のセーブ枠やタブからの更新と競合させない。
  sessionEndings:new Set(),
  seen(key){
    if(this.sessionEndings.has(key))return true;
    try{return localStorage.getItem(this.prefix+key)==='1';}
    catch{return false;}
  },
  rememberEnding(key){
    if(Game.debug||!/^seen_[NCL]_(bad|normal|good|best)$/.test(key)||Game.state.flags[key]!==true)return;
    this.storeEnding(key);
  },
  storeEnding(key){
    this.sessionEndings.add(key);
    try{localStorage.setItem(this.prefix+key,'1');}
    catch{notice('結末の記録は今回の起動中だけ有効です。');}
  },
  options(){
    try{
      const value=JSON.parse(localStorage.getItem(this.prefix+'options'));
      const allowed={effects:['full','short','min'],summons:['always','first'],volume:[0,10,30,60,100],textSpeed:[1,2,3],battleSpeed:[.5,1,2],camera:[true,false],lost:[false,true]};
      for(const [key,choices] of Object.entries(allowed)){
        if(choices.includes(value?.[key]))Game.state.options[key]=value[key];
      }
    }catch{/* 保存を許可しないブラウザでは初期値を使用 */}
  },
  setOptions(){
    try{localStorage.setItem(this.prefix+'options',JSON.stringify(Game.state.options));}
    catch{notice('設定は今回の起動中だけ有効です。');}
  },
  decode(raw){
    if(raw===null)return null;
    if(raw.length>1000000)throw Error('記録が大きすぎます');
    const data=JSON.parse(raw);
    // 初期形式は state と mission だけ。形式2で時刻と経過時間を追加。
    if(data.format===1){data.format=2;data.elapsed=0;data.date=null;}
    const s=data.state;
    const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
    if(!object(data)||!object(s)||!object(data.mission)||typeof data.mission.id!=='string'||data.mission.id.startsWith('__')
       ||![data.mission.win,data.mission.lose].every(k=>k==null||typeof k==='string'&&/^[A-Za-z0-9_-]+$/.test(k)))
      throw Error('戦場データ不正');
    if(data.format!==2||s.version!==1||!Object.hasOwn(BATTLES,data.mission.id)
       ||!Number.isFinite(data.elapsed)||!Number.isSafeInteger(s.gold)||s.gold<0
       ||!Array.isArray(s.party)||!s.party.some(m=>m.joined!==false)
       ||!object(s.flags)||!object(s.align)||!object(s.bag)||data.elapsed<0
       ||!['law','neutral','chaos'].every(k=>Number.isFinite(s.align[k]))
       ||new Set(s.party.map(m=>m.id)).size!==s.party.length)throw Error('未対応の記録');
    for(const m of s.party){
      if(typeof m.id!=='string'||typeof m.cls!=='string'||!Object.hasOwn(CHARACTERS,m.id)||!Object.hasOwn(CLASSES,m.cls)||!Number.isInteger(m.lv)
          ||m.lv<1||!object(m.equip)||Object.entries(m.equip).some(([slot,id])=>
            !['weapon','armor','acc'].includes(slot)||id!==null&&
              (typeof id!=='string'||!Object.hasOwn(ITEMS,id)||ITEMS[id].kind!==slot||!canWear(m,ITEMS[id]))))throw Error('仲間データ不正');
      m.name=CHARACTERS[m.id].name;
    }
    if(Object.entries(s.bag).some(([k,n])=>!Object.hasOwn(ITEMS,k)||!Number.isSafeInteger(n)||n<0))throw Error('道具袋不正');
    if(s.pacts!==undefined){
      const b=s.pacts;
      if(!object(b)||!Pacts.find(b.id)||!s.party.some(m=>m.id===b.member)||!object(b.xp)||
        Object.entries(b.xp).some(([id,n])=>!Pacts.find(id)||!Number.isInteger(n)||n<0||n>6))
        throw Error('精霊の契約が不正です');
    }
    const lineup=data.mission.lineup;
    if(lineup!==undefined){
      if(!Array.isArray(lineup)||lineup.length!==BATTLES[data.mission.id].deploy.length
         ||lineup.some(id=>id!==''&&!s.party.some(m=>m.joined!==false&&m.id===id))
         ||new Set(lineup.filter(Boolean)).size!==lineup.filter(Boolean).length)
        throw Error('出撃枠が不正です');
    }
    if(data.endings!==undefined&&(!Array.isArray(data.endings)||data.endings.length>13||
       data.endings.some(k=>typeof k!=='string'||k!=='seen_eighth'&&!/^seen_[NCL]_(bad|normal|good|best)$/.test(k))))
      throw Error('結末の記録が不正です');
    return data;
  },
  exportData(){
    const data=JSON.parse(this.snapshot());
    data.endings=[];
    for(const route of Object.keys(routeNames))for(const tier of Object.keys(TIER_NAME)){
      const key='seen_'+route+'_'+tier;
      if(this.seen(key))data.endings.push(key);
    }
    if(this.seen('seen_eighth'))data.endings.push('seen_eighth');
    return JSON.stringify(data);
  },
  snapshot(){
    const raw=JSON.stringify({format:2,date:Date.now(),elapsed:this.elapsed+Date.now()-this.started,
      state:Game.state,mission:Game.mission});
    this.decode(raw);
    return raw;
  },
  download(){
    if(Game.debug)return;
    try{
      const blob=new Blob([this.exportData()],{type:'application/json'});
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);link.download='val-save-'+Date.now()+'.json';
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    }catch{notice('記録を確認できないため書き出せません。');}
  },
  write(slot){
    if(Game.debug)return false;
    try{
      localStorage.setItem(this.prefix+slot,this.snapshot());
      return true;
    }catch{notice('保存できません。ブラウザの保存設定と空き容量を確認してください。');return false;}
  },
  branch(){
    try{
      const data=this.decode(localStorage.getItem(this.prefix+'ch1_branch'));
      return data?.mission.id==='1-4'?data:null;
    }catch{return null;}
  },
  resumeBranch(){
    const data=this.branch();
    if(!data){notice('分岐の記録を読み込めません。');return;}
    this.restore(data);
    Dialogue.play('1-4_after',undefined,'branch');
  },
  restore(data){
    const options=Game.state.options;
    Game.state=data.state;
    Game.state.options=options;
    Game.mission=data.mission;
    this.reset();this.elapsed=data.elapsed;
  },
  load(data){
    this.restore(data);
    Game.backToCity();
  },
  screen(saving=false){
    Game.page('slots','旅の記録',saving?'セーブ':'続きから',
      '<p>街から再開します。自動記録は出撃時と勝利時に更新されます。</p>');
    for(const slot of ['auto',1,2,3]){
      const label=slot==='auto'?'自動記録':'記録 '+slot;
      let data,status='空き';
      try{
        data=this.decode(localStorage.getItem(this.prefix+slot));
        if(data){
          const total=Math.floor(data.elapsed/60000);
          const stamp=data.date?new Date(data.date).toLocaleString('ja-JP'):'旧形式';
          status=BATTLES[data.mission.id].name+'　'+Math.floor(total/60)+'時間'+total%60+'分\n'+stamp+'　'+data.state.gold+' 銀';
        }
      }catch{data=null;status='読み込めない記録';}
      const b=action(label+'　'+status,()=>{
        if(!saving)return this.load(data);
        if(status!=='空き'&&!confirm(label+' を上書きしますか？'))return;
        if(this.write(slot)){this.screen(true);notice('保存しました。');}
      });
      b.disabled=saving?slot==='auto':!data;
    }
    if(!saving){
      const record=Cycle.source();
      if(record?.slot==='clear')action('クリア記録　'+routeNames[record.route]+'　最終戦の街へ',()=>this.load(record.data));
    }
    if(saving)action('ファイルに書き出す',()=>this.download());
    else{
      const input=document.createElement('input');
      input.type='file';input.accept='.json';input.hidden=true;input.id='saveFile';
      input.onchange=async()=>{
        const file=input.files[0];if(!file)return;
        try{
          if(file.size>1000000)throw Error();
          const data=this.decode(await file.text());
          if(input.isConnected&&data){
            this.load(data);
            for(const key of data.endings||[])this.storeEnding(key);
          }
        }catch{notice('記録を読み込めません。セーブ用の JSON を選んでください。');}
        input.value='';
      };
      scene.querySelector('nav').append(input);
      action('ファイルから再開',()=>input.click());
    }
    action('戻る',()=>saving?Game.backToCity():Game.title());
  }
};
function notice(text){
  const el=document.getElementById('notice');
  el.textContent=text;el.hidden=false;
  clearTimeout(notice.timer);notice.timer=setTimeout(()=>{el.hidden=true;},3600);
}
// 短い決定音。音声機能のない環境でも操作は続けられる。
let audioCtx;
document.addEventListener('click',e=>{
  if(!e.target.closest('button')||!Game.state.options.volume||!window.AudioContext)return;
  try{
    audioCtx??=new AudioContext();
    const osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),now=audioCtx.currentTime;
    osc.frequency.value=587;
    gain.gain.setValueAtTime(Game.state.options.volume*.0006,now);
    gain.gain.exponentialRampToValueAtTime(.0001,now+.09);
    osc.connect(gain).connect(audioCtx.destination);osc.start();osc.stop(now+.1);
  }catch{/* 音声出力不可 */}
});
