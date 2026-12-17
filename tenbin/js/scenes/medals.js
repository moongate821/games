'use strict';
// 本編での任意目標。手番の巻き戻しでは変化しない、確定した行動だけを数える。
const Medals={
  goals:[
    ['height','高台の鷹','敵より高いマスからダメージを与える',3,'▲'],
    ['back','影踏み','敵の背面からダメージを与える',2,'◈'],
    ['team','三人の誓い','同じ敵を違う仲間で攻撃してダメージを与える',3,'⚔'],
    ['rescue','命の灯','HPが半分以下の別の味方を回復する',2,'✚'],
    ['chain','一網打尽','同じ手番で複数の敵にダメージを与える',2,'✶']
  ],
  runs:new WeakMap(),
  current(){
    if(!S||Game.debug||Vault.home||Game.screen!=='battle'||Battle.id==='road'||!BATTLES[Battle.id])return null;
    if(!this.runs.has(S))this.runs.set(S,{scores:{},attackers:new Map(),targets:new Set()});
    return this.runs.get(S);
  },
  player(u){return u?.team==='player'&&u.memberId&&!u.guest&&!u.summon;},
  score(run,id,value){
    const goal=this.goals.find(g=>g[0]===id),old=run.scores[id]||0;
    if(old>=goal[3])return;
    run.scores[id]=Math.min(goal[3],Math.max(old,value??old+1));
    if(run.scores[id]===goal[3])log('<b>✦ '+goal[1]+'　条件達成！　勝利で記録</b>');
  },
  hit({unit,target,damage,rel}){
    const run=this.current();
    if(!run||!this.player(unit)||target.team!=='enemy'||!(damage>0))return;
    if(rel==='back')this.score(run,'back');
    if(tile(unit.x,unit.y).h>tile(target.x,target.y).h)this.score(run,'height');
    if(!run.attackers.has(target))run.attackers.set(target,new Set());
    const attackers=run.attackers.get(target);
    attackers.add(unit.memberId);
    this.score(run,'team',attackers.size);
    if(S.current===unit){
      run.targets.add(target);
      this.score(run,'chain',run.targets.size);
    }
  },
  heal({unit,target,amount}){
    const run=this.current();
    if(run&&this.player(unit)&&unit!==target&&target.team==='player'&&amount>0&&
       2*(target.hp-amount)<=target.st.hp)this.score(run,'rescue');
  },
  earned(id,key){return Game.state.flags['medal_'+id+'_'+key]===true;},
  count(key){return Object.keys(BATTLES).filter(id=>this.earned(id,key)).length;},
  title(){return this.goals.find(([key])=>Game.state.flags.medalTitle===key&&this.count(key));},
  settle(id){
    const run=this.current();
    if(!run||id!==Battle.id)return null;
    const flags=Game.state.flags,record='roundBest_'+id,prior=flags[record];
    const best=Number.isSafeInteger(prior)&&prior>0?prior:null;
    flags[record]=best?Math.min(S.round,best):S.round;
    const won=[];
    for(const [key,name,,limit,mark] of this.goals){
      if(run.scores[key]!==limit||this.earned(id,key))continue;
      won.push(mark+' '+name);
      flags['medal_'+id+'_'+key]=true;
    }
    return {won,best,round:S.round};
  },
  progress(id,scores){
    return this.goals.map(([key,name,desc,limit,mark])=>{
      const value=scores?.[key]||0;
      const done=this.earned(id,key);
      const goal=limit+(key==='team'?'人':key==='chain'?'体':'回');
      const progress=scores?value+' / '+limit:'目標 '+goal;
      return '<li><b>'+mark+' '+name+'</b>　'+progress+(done?'　獲得済み':'')+
        '<br>'+desc+'</li>';
    }).join('');
  },
  guide(id,host){
    if(Game.debug||id==='road')return;
    const done=this.goals.filter(([key])=>this.earned(id,key)).length;
    const box=document.createElement('details');
    box.className='secretHint honors';
    box.innerHTML='<summary>任意の勲章　'+done+' / '+this.goals.length+'</summary>'+
      '<p>出撃した仲間の行動が対象。条件を満たして勝利すると、街で称号を名乗れます。</p><ul>'+this.progress(id)+'</ul>';
    host.before(box);
  },
  update(){
    const run=this.current(),host=document.getElementById('honorLive');
    if(!host)return;
    host.hidden=!run;
    if(!run)return;
    const done=this.goals.filter(([key,,,n])=>run.scores[key]===n).length;
    host.querySelector('summary').textContent='今回の勲章　'+done+' / '+this.goals.length;
    if(host.open)host.querySelector('ul').innerHTML=this.progress(Battle.id,run.scores);
  },
  report(data){
    if(!data)return;
    const line=document.createElement('p');
    line.className='awardLine';
    const {won,best,round}=data;
    line.textContent=(won.length?'新しい勲章　'+won.join('　')+'\n':'')+
      '勝利まで '+round+' ラウンド　'+(!best?'初勝利':round<best?'自己ベスト更新！　前回 '+best:'最短 '+best);
    scene.querySelector('nav').before(line);
  },
  book(){
    const entries=Object.keys(BATTLES).filter(id=>Number.isSafeInteger(Game.state.flags['roundBest_'+id]));
    const treasures=Secrets.entries.filter(e=>Game.state.flags[Secrets.flag(e)]);
    Game.page('honors','城塞都市ヴァル　／　義勇隊','勲章と発見の記録',
      '<section class="sheet medals"><h2>隊の称号</h2><p>勲章を獲得すると街でその称号を名乗れます。数字は達成した戦場の数です。</p>'+
      '<div class="choices"></div><h2>戦場の記録</h2><div class="records"></div>'+
      '<h2>隠し場所　'+treasures.length+' / '+Secrets.entries.length+'</h2><div class="treasures"></div></section>');
    const box=scene.querySelector('.choices'),selected=this.title();
    for(const [key,name,desc,limit,mark] of this.goals){
      const count=this.count(key);
      const button=action(mark+' '+name+'　×'+count,()=>{
        Game.state.flags.medalTitle=key;this.book();
      },box);
      const badge=document.createElement('span');
      badge.textContent=mark;badge.className='badge';
      button.textContent=name+' ×'+count;button.prepend(badge);
      button.disabled=!count;button.setAttribute('aria-pressed',String(selected?.[0]===key));
      button.title=desc+'（'+limit+'）';
    }
    action('称号を外す',()=>{delete Game.state.flags.medalTitle;this.book();},box).disabled=!selected;
    const records=scene.querySelector('.records');
    if(!entries.length)records.textContent='本編で勝利すると、最短ラウンドと獲得した勲章を記録します。';
    for(const id of entries){
      const record=document.createElement('details');
      const n=this.goals.filter(([key])=>this.earned(id,key)).length;
      record.innerHTML='<summary></summary><ul>'+this.progress(id)+'</ul>';
      record.firstChild.textContent=BATTLES[id].name+'　最短 '+Game.state.flags['roundBest_'+id]+' R　◆ '+n+'/'+this.goals.length;
      records.append(record);
    }
    const list=scene.querySelector('.treasures');
    for(const e of Secrets.entries){
      const item=document.createElement('p');
      item.textContent=treasures.includes(e)?'✦ '+Secrets.name(e)+'　'+BATTLES[e.maps[0]].name+'　'+e.note:'◇ 未発見';
      list.append(item);
    }
    action('街に戻る',()=>Game.backToCity());
  }
};
Bus.on('turnStart',()=>Medals.current()?.targets.clear());
Bus.on('hit',e=>Medals.hit(e));
Bus.on('heal',e=>Medals.heal(e));
document.getElementById('honorLive').addEventListener('toggle',()=>Medals.update());
