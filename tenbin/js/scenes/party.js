'use strict';
const statNames={hp:'HP',mp:'MP',atk:'物攻',mag:'魔攻',def:'物防',mdef:'魔防',spd:'素早さ',move:'移動',jump:'跳躍',hit:'命中補正'};
const slots={weapon:'武器',armor:'防具',acc:'装飾品'};
// 出撃前は戦場の指定を参照し、正式な離脱処理は戦闘開始時に任せる。
const absentHere=m=>BATTLES[Game.mission?.id]?.absent?.includes(m.id);
const joined=()=>Game.state.party.filter(m=>m.joined!==false&&!absentHere(m));
const awayMembers=()=>Game.state.party.filter(m=>!m.lost&&(m.joined===false?m.away:absentHere(m)));
function canWear(m,item){
  if(item.only&&!item.only.includes(m.id))return false;
  const c=CLASSES[m.cls];
  return item.kind==='acc'||(item.kind==='weapon'&&item.wtype===c.weapon)||(item.kind==='armor'&&item.atype===c.armor);
}
function memberStats(m,equip=m.equip){
  const c=CHARACTERS[m.id];
  const stats=computeStats(m.cls,m.lv,c.bonus,equip,c.growthBonus);
  if(m.id==='siena'&&hasGear({equip},'sienaSpd+2'))stats.spd+=2;
  return stats;
}
function changeText(m,slot,id){
  const before=memberStats(m),after=memberStats(m,{...m.equip,[slot]:id});
  return Object.keys(statNames).filter(k=>before[k]!==after[k])
    .map(k=>statNames[k]+' '+before[k]+'→'+after[k]).join('　')||'能力値の変化なし';
}
function itemText(it){
  const stats=Object.entries(it.mods||{}).map(([k,n])=>statNames[k]+(n>0?'+':'')+n).join('　');
  return [stats,it.note].filter(Boolean).join('　');
}
function stock(id,n){
  const bag=Game.state.bag;
  bag[id]=(bag[id]||0)+n;
  if(!bag[id])delete bag[id];
}
const Camp={
  open(m=joined()[0],back=()=>Game.backToCity()){
    const stats=memberStats(m),c=CHARACTERS[m.id];
    Game.page('camp','義勇隊　／　編成と装備',m.name+'　 Lv.'+m.lv,
      `<div class="tabs"></div><div class="sheet">
      <h2>${CLASSES[m.cls].name}　／　${ELEM_NAME[c.elem]}属性</h2>
      <div class="stats">${Object.entries(statNames).map(([k,v])=>`<span>${v} <b>${stats[k]}</b></span>`).join('')}</div>
      <p>適性　${c.apt.map(k=>CLASSES[k]?.name||k).join('・')}<br>技　${[...new Set([...skillsFor(m.cls,m.lv,c.unique),...learnedContracts(m.id,m.cls,m.lv)])].map(k=>SKILLS[k].name).join('・')}</p>
      <div id="gear"></div></div>`);
    Art.portrait(scene.querySelector(".sheet"),m.id);
    const set=Companions.set(m.equip);
    if(set){
      const badge=document.createElement('p');
      badge.textContent='◆ '+set.name+'　'+set.desc;
      scene.querySelector('#gear').before(badge);
    }
    for(const u of joined())action(u.name,()=>this.open(u,back),scene.querySelector('.tabs')).disabled=m===u;
    for(const u of awayMembers()){
      const tab=document.createElement('button');
      tab.textContent=u.name+'　離脱中';
      tab.className='away';
      tab.disabled=true;
      scene.querySelector('.tabs').append(tab);
    }
    for(const [slot,label] of Object.entries(slots)){
      const id=m.equip[slot],list=scene.querySelector('#gear');
      const group=document.createElement('details');list.append(group);
      const summary=document.createElement('summary');
      summary.textContent=label+'　'+(ITEMS[id]?.name||'なし')+'　'+(id?itemText(ITEMS[id]):'');
      group.append(summary);
      const change=next=>{
        if(next)stock(next,-1);
        if(id)stock(id,1);
        m.equip[slot]=next;
        this.open(m,back);
      };
      if(id)action('外す　'+changeText(m,slot,null),()=>change(null),group);
      let num=0;
      for(const key of Object.keys(Game.state.bag)){
        const it=ITEMS[key];
        if(it.kind!==slot||key===id||!canWear(m,it))continue;
        action(it.name+'　'+changeText(m,slot,key)+(it.affix&&AFFIXES[it.affix]?.note?'　'+AFFIXES[it.affix].note:''),()=>change(key),group);
        num++;
      }
      if(!num)group.append('　交換できる装備がありません。');
    }
    if(!c.beast&&typeof Progress!=='undefined')action('クラスチェンジ',()=>chooseClass(m,()=>this.open(m,back)));
    action('戻る',back);
  },
  shop(sell=false){
    const s=Game.state;
    Game.page('shop','底段　／　鍛冶通り','鍛冶屋　'+s.gold+' 銀',
      `<div class="tabs"></div><div class="sheet"><div id="goods"></div><div id="detail">品物を選ぶと、装備できる仲間と能力の変化を確認できます。</div></div>`);
    const tabs=scene.querySelector('.tabs'),goods=scene.querySelector('#goods');
    action('買う',()=>this.shop(false),tabs).disabled=!sell;
    action('売る',()=>this.shop(true),tabs).disabled=sell;
    action('装備を変える',()=>this.open(joined()[0],()=>this.shop(sell)),tabs);
    for(const [id,it] of Object.entries(ITEMS)){
      if(!it.price||(sell?!s.bag[id]:it.tier!=='T1'))continue;
      const price=sell?Math.floor(it.price/2):it.price;
      action(it.name+'　'+price+' 銀',()=>{
        const detail=scene.querySelector('#detail');
        detail.replaceChildren();
        const h=document.createElement('h2');h.textContent=it.name+'　所持 '+(s.bag[id]||0);detail.append(h);
        detail.append(itemText(it));
        const users=joined().filter(m=>canWear(m,it));
        for(const m of users){
          const p=document.createElement('p');p.textContent=m.name+'　'+changeText(m,it.kind,id);detail.append(p);
        }
        if(!users.length&&it.kind!=='use')detail.append('　装備できる仲間がいません。');
        const button=action(price+' 銀で'+(sell?'売る':'購入'),()=>{
          if(!sell&&s.gold<price||sell&&!s.bag[id])return;
          stock(id,sell?-1:1);s.gold+=sell?price:-price;
          this.shop(sell);notice(it.name+(sell?'を売りました。':'を購入しました。'));
        },detail);
        if(!sell&&s.gold<price){button.disabled=true;detail.append('　銀貨が足りません。');}
      },goods);
    }
    if(!goods.childElementCount)goods.textContent='売れる品物はありません。';
    action('街に戻る',()=>Game.backToCity());
  }
};

// 配置順は戦場データの座標と別に保持。出撃のたびに同じ陣形を再現する。
const Formation={
  members(){
    const all=joined(),limit=BATTLES[Game.mission.id].deploy.length;
    const ids=Game.mission.lineup||all.map(m=>m.id);
    return [...new Set(ids)].map(id=>all.find(m=>m.id===id)).filter(Boolean).slice(0,limit);
  },
  draw(){
    const d=BATTLES[Game.mission.id],team=this.members();
    const host=scene.querySelector('#formation');
    const away=awayMembers();
    if(away.length){
      const note=document.createElement('small');
      note.textContent='離脱中　'+away.map(m=>m.name).join('、');
      host.append(note);
    }
    d.deploy.forEach(([x,y],i)=>{
      const row=document.createElement('label');
      row.textContent=`配置 ${i+1}　横${x+1}・縦${y+1}　高さ${d.heights[y][x]}`;
      const select=document.createElement('select');
      select.setAttribute('aria-label','配置 '+(i+1));
      select.add(new Option('空き',''));
      for(const u of joined())select.add(new Option(u.name+'　'+CLASSES[u.cls].name+' Lv.'+u.lv,u.id));
      select.value=Game.mission.lineup?.[i]??(Game.mission.lineup?'':team[i]?.id||'');
      select.onchange=()=>{
        const ids=Array.from(host.querySelectorAll('select'),s=>s.value);
        const old=Game.mission.lineup?.[i]??(Game.mission.lineup?'':team[i]?.id||'');
        const duplicate=ids.findIndex((id,j)=>id&&id===select.value&&j!==i);
        if(duplicate>=0)ids[duplicate]=old;
        Game.mission.lineup=ids;Game.prepare();
      };
      row.append(select);host.append(row);
    });
    formationChart(d,host);
    const units=team.map((m,i)=>makePlayerUnit(m,d.deploy[i],d.deployDir,i));
    units.push(...d.enemies.map((e,i)=>makeEnemyUnit(e,team.length+i)));
    const order=document.createElement('div');
    order.className='initialOrder';
    order.textContent='初回の行動順（予測）';
    for(const u of units.sort((a,b)=>ticksUntil(a)-ticksUntil(b)||b.st.spd-a.st.spd)){
      const tag=document.createElement('span');
      tag.className=u.team;
      tag.textContent=d.dark&&u.team==='enemy'?'？':u.name;
      order.append(tag);
    }
    host.append(order);
  },
  start(callback){
    const mission=Game.mission,def=BATTLES[mission.id],team=this.members();
    if(!team.length)return;
    const placement={};
    mission.lineup?.forEach((memberId,i)=>{if(memberId)placement[memberId]=def.deploy[i];});
    Battle.start(mission.id,team,result=>{
      if(result.members&&typeof Progress!=='undefined'){
        const total=Object.values(result.exp).reduce((n,v)=>n+v,0);
        const share=Math.round(total/team.length*EXP_RULES.benchRatio);
        for(const m of joined()){
          if(result.members[m.id])continue;
          const levels=Progress.gainExp(m,share);
          result.exp[m.id]=share;result.members[m.id]={levels,lv:m.lv,exp:m.exp};
        }
      }
      callback(result);
    },{placement});
  }
};
// 配置図は戦場工房と同じ向き。番号を選ぶと該当する出撃枠へ移動する。
function formationChart(def,host){
  const chart=document.createElement('figure');
  chart.id='chart';
  const caption=document.createElement('figcaption');
  caption.textContent='配置図　／　青い数字は味方、赤は敵';
  const grid=document.createElement('div');
  grid.style.gridTemplateColumns='repeat('+def.terrain.length+',1fr)';
  const note=document.createElement('output');
  note.textContent='数字を押すと配置先を選べます。';
  chart.append(caption,grid,note);host.after(chart);
  const fields=host.querySelectorAll('select');
  def.terrain.forEach((row,y)=>[...row].forEach((t,x)=>{
    const h=+def.heights[y][x],terrain=TERRAIN[t];
    const i=def.deploy.findIndex(([a,b])=>a===x&&b===y);
    const lit=!def.dark||def.dark.lights?.some(([a,b,r])=>Math.abs(a-x)+Math.abs(b-y)<=r);
    const enemy=lit&&def.enemies.find(e=>e.x===x&&e.y===y);
    const cell=document.createElement(i>=0?'button':'span');
    cell.style.backgroundColor=shade(terrain.top,.64+.08*h);
    let text=terrain.name+'　高さ '+h;
    if(i>=0){
      cell.textContent=i+1;
      cell.className=fields[i].value?'ally':'vacant';
      text+='　配置 '+(i+1)+'　'+(CHARACTERS[fields[i].value]?.name||'空き');
      cell.onclick=()=>fields[i].focus();
      fields[i].onfocus=fields[i].onmouseenter=()=>{cell.classList.add('lit');note.textContent=text;};
      fields[i].onblur=fields[i].onmouseleave=()=>cell.classList.remove('lit');
    }else if(enemy){
      const unit=enemy.member?CHARACTERS[enemy.member]:ENEMY_TYPES[enemy.type]||{};
      cell.className='foe';
      cell.textContent=CLASSES[enemy.cls||unit.cls].mark;
      text+='　'+(enemy.name||unit.name)+' Lv.'+enemy.lv;
    }else cell.textContent=t==='r'?'×':h;
    cell.title=text;cell.onmouseenter=()=>{note.textContent=text;};
    grid.append(cell);
  }));
}

// 転職の試算では複製した仲間に本番と同じ処理を行い、装備を外した後の値を表示する。
function chooseClass(m,back){
  Game.page('camp','編成　／　クラスチェンジ',m.name+'　Lv.'+m.lv,
    '<div class="tabs"></div><div class="sheet" id="job"></div>');
  const panel=scene.querySelector('#job');
  function preview(cls){
    const result=Progress.canChangeClass(m,cls);
    const copy=structuredClone(m);
    const removed=Progress.changeClass(copy,cls)||[];
    const old=memberStats(m),next=memberStats(copy);
    panel.replaceChildren();
    const line=text=>{const p=document.createElement('p');p.textContent=text;panel.append(p);};
    line(CLASSES[m.cls].name+' → '+CLASSES[cls].name);
    if(!result.ok){line(result.reason);return;}
    line(Object.keys(statNames).filter(k=>old[k]!==next[k]).map(k=>statNames[k]+' '+old[k]+'→'+next[k]).join('　')||'能力の変化なし');
    const skills=new Set([...Progress.preview(copy).skills,...learnedContracts(copy.id,cls,copy.lv)]);
    line('技　'+[...skills].map(id=>SKILLS[id].name).join('・'));
    if(removed.length)line('袋へ戻す装備　'+removed.map(id=>ITEMS[id].name).join('・'));
    action(CLASSES[cls].name+'に転職',()=>{
      const items=Progress.changeClass(m,cls);
      if(!items)return;
      for(const id of items)stock(id,1);
      back();notice(m.name+'が'+CLASSES[cls].name+'になりました。');
    },panel);
  }
  const options=CHARACTERS[m.id].apt.filter(id=>id!==m.cls);
  for(const cls of options)action(CLASSES[cls].name,()=>preview(cls),scene.querySelector('.tabs'));
  if(options.length)preview(options[0]);else panel.textContent='ほかの適性クラスがありません。';
  action('戻る',back);
}
