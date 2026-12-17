'use strict';
// 技・武器・防具・道具の特殊効果（fx）の実装
// 担当：Codex（docs/分担表.md の B9）。書き方は js/battle/rules.js の「特殊効果の登録先」のコメント
//
// ここに EFFECTS['fxのID'] = { ... } を足すと、その fx を持つ技が自動でメニューに出る。
// fx のID一覧は js/data/skills.js と js/data/items.js の fx 欄。
// ダメージを与えるときは dealDamage(u, o, 量, { rel, skill })、状態は applyStatus(u, o, { id, dur, chance })。
// 演出は Bus.emit で知らせる（rules.js の useSkill が 'skill' / 'hit' / 'miss' は自動で出す）。

// ---------- 見本（Claude 作。書き換えてよい） ----------

// 連射：2回攻撃（1回ずつ命中判定）
EFFECTS.twice = {
  hits: () => 2,
};

// 背撃ち：背面からなら威力2.0
EFFECTS.backstab = {
  calc(c, { sk, u, tgt, ax, ay }) {
    if (c.rd !== 'back') return c;
    const k = 2.0 / sk.power;
    c.dmg *= k; c.min = Math.floor(c.min * k); c.max = Math.ceil(c.max * k);
    c.notes.push('背撃ち ×2');
    return c;
  },
};


// 予測と実際の乱数幅を同じ計算で更新する。
const V=EFFECT_VALUES;
function scaleEffect(c,k,note){
  c.dmg*=k;
  c.min=Math.max(1,Math.floor(c.dmg*.9));
  c.max=Math.max(1,Math.ceil(c.dmg*1.1));
  c.notes.push(note);
  return c;
}
function hasGear(u,id){return equipFx(u).includes(id);}
function fxMessage(o,text){popup(o,text,'#ffdb93');log(o.name+'　'+text);}
function restoreHp(u,o,n){
  const amount=Math.min(n,o.st.hp-o.hp);
  if(amount<=0)return;
  o.hp+=amount;popup(o,'+'+amount,'#7dff9a');
  Bus.emit('heal',{unit:u,target:o,amount});
}
function cleanse(o,which='all'){
  const removed=Object.keys(o.status).filter(id=>STATUS[id]?.kind==='bad'&&(which==='all'||which.includes(id)));
  for(const id of removed)delete o.status[id];
  if(removed.length)fxMessage(o,removed.map(id=>STATUS[id].name).join('・')+'解除');
}
function fallenAt(u,x,y){
  if(unitAt(x,y))return null;
  return S.units.find(o=>!o.alive&&!o.summon&&!o.persuaded&&!o.retired&&o.team===u.team&&o.x===x&&o.y===y);
}
function reviveAt(u,x,y,ratio){
  const o=fallenAt(u,x,y);
  if(!o)return;
  o.status={};o.alive=true;o.wt=V.reviveWt;delete o.down;
  restoreHp(u,o,Math.max(1,Math.floor(o.st.hp*ratio)));
  log(o.name+'が復帰した');
}
EFFECTS.waterBoost={calc(c,{tgt}){
  if(tile(tgt.x,tgt.y).t==='w')return scaleEffect(c,V.water,'水辺 ×'+V.water);
}};
EFFECTS.holy={calc(c,{u,tgt,sk}){
  const base=Math.max(1,eff(u,'atk')*sk.power-eff(tgt,'def')/2);
  const holy=Math.max(1,(eff(u,'atk')+eff(u,'mag'))/2*sk.power-eff(tgt,'mdef')/2);
  return scaleEffect(c,holy/base,'聖撃・魔防で計算');
}};
EFFECTS.cure={onUse({u,sk,targets}){
  for(const o of targets){
    cleanse(o);
    if(sk.power)restoreHp(u,o,calc(u,sk,o).heal);
  }
}};
EFFECTS.revive={
  canTarget:({u,tx,ty})=>!!fallenAt(u,tx,ty),
  onUse:({u,tx,ty})=>reviveAt(u,tx,ty,V.revive),
  aiScore:({u,tx,ty})=>fallenAt(u,tx,ty)?40:0
};
// 戦闘不能者は unitAt の対象外なのでマスを指定する。
SKILLS.raise.target='tile';
function pushPath(u,o){
  const path=[], [dx,dy]=DIRS[dirToward(u.x,u.y,o.x,o.y)];
  const n=hasGear(u,'push2')?V.extraPush:V.push;
  let prev=tile(o.x,o.y);
  for(let i=0;i<n;i++){
    const t=tile(prev.x+dx,prev.y+dy);
    if(!t||TERRAIN[t.t].block||t.h>prev.h||unitAt(t.x,t.y)||t.turret)break;
    const drop=prev.h-t.h;
    path.push({t,damage:drop>=V.fallThreshold?Math.max(1,Math.floor(o.st.hp*drop*V.fallRate)):0});
    prev=t;
  }
  return path;
}
EFFECTS.push={
  calc(c,{u,tgt}){
    const path=pushPath(u,tgt);
    c.notes.push(path.length?'押し出し '+path.length+'マス　落下 '+path.reduce((a,b)=>a+b.damage,0):'押し出し不可');
  },
  async onHit({u,target:o}){
    if(!o.alive||u===o)return;
    for(const {t,damage} of pushPath(u,o)){
      const a=tile(o.x,o.y);
      await tween(180,k=>{o.anim={x:a.x+(t.x-a.x)*k,y:a.y+(t.y-a.y)*k,h:a.h+(t.h-a.h)*k*k};});
      o.anim=null;o.x=t.x;o.y=t.y;
      if(damage)dealDamage(u,o,damage);
      if(!o.alive||EFFECTS.gear.cross(o))break;
    }
  }
};
function lowerGround(t){
  if(t.fragile){t.t='r';t.fragile=false;Bus.emit('gimmick',{tile:t,kind:'collapse'});}
  else t.h=Math.max(0,t.h-1);
}
EFFECTS.lowerTile={
  canTarget:({tx,ty})=>tile(tx,ty).h>0||tile(tx,ty).fragile,
  async onUse({u,sk,tx,ty}){
    if(sk.type==='phys'){
      // 通常の複数マス攻撃を一度だけ使い、空きマスも含めて地形を下げる。
      const base={...sk,mp:0,repeatEffect:true,fx:sk.fx.filter(id=>id!=='lowerTile')};
      await useSkill(u,base,tx,ty);
    }
    for(const t of areaTiles(u,sk,tx,ty))lowerGround(t);
  }
};
EFFECTS.cover={onUse({u,targets}){u.protecting=targets[0];fxMessage(u,targets[0].name+'をかばう');}};
EFFECTS.reflect={onUse({u}){u.mirror=true;fxMessage(u,'水鏡');}};
EFFECTS.freeAction={};
EFFECTS.roofRun={onUse({u}){
  if(u.roof)return;
  u.roof=true;u.st.move+=V.roofMove;u.st.jump+=V.roofJump;fxMessage(u,'屋根渡り');
}};
EFFECTS.delayWt60={onUse({targets}){for(const o of targets){o.wt+=V.delay;fxMessage(o,'WT＋'+V.delay);}}};
EFFECTS.swapWt={onUse({sk,targets}){
  const a=sk.first,b=targets[0];
  if(a?.alive&&b&&a!==b){[a.wt,b.wt]=[b.wt,a.wt];fxMessage(a,'WT交換');fxMessage(b,'WT交換');}
}};
EFFECTS.wtMinus20={onUse({u,sk,targets}){
  if(hasGear(u,'warCryRange+1'))targets=allies(u).filter(o=>dist(u,o)<=3);
  for(const o of targets){
    o.status[sk.status.id]=sk.status.dur;
    if(o===u)o.wtDiscount=V.inspire;else o.wt=Math.max(0,o.wt-V.inspire);
    fxMessage(o,'鬨の声');
  }
}};
function stealChance(u,o){
  return clamp(V.stealBase+(u.st.spd-o.st.spd)*V.stealDiff+(relDir(u.x,u.y,o)==='back'?V.stealBack:0),0,100);
}
EFFECTS.steal={onUse({u,targets}){
  const o=targets[0];
  if(!o?.loot)return;
  if(Math.random()*100>=stealChance(u,o)){fxMessage(o,'盗み失敗');return;}
  takeLoot(o,'盗んだ');
}};
function takeLoot(o,verb){
  if(!o.loot||!ITEMS[o.loot])return;
  S.loot.push(o.loot);log(ITEMS[o.loot].name+'を'+verb);o.loot=null;
}
function emptySite({tx,ty}){
  const t=tile(tx,ty);
  return t&&!TERRAIN[t.t].block&&!unitAt(tx,ty)&&!t.trap&&!t.turret;
}
EFFECTS.trap={canTarget:emptySite,onUse({u,tx,ty}){tile(tx,ty).trap=u;fxMessage(u,'罠設置');}};
EFFECTS.operate={
  canTarget:({tx,ty})=>!!tile(tx,ty)?.mechanism,
  onUse({u,tx,ty}){
    const t=tile(tx,ty),m=t.mechanism;
    if(Array.isArray(m.heights))t.h=m.heights.find(h=>h!==t.h)??t.h;
    Bus.emit('operate',{unit:u,tile:t});
  }
};
function turretSite(ctx){
  const u=ctx.u,c=CHARACTERS[u.memberId]?.unique;
  const limit=c?.passive==='overload'&&u.lv>=c.lv?V.overloadLimit:V.turretLimit;
  return emptySite(ctx)&&S.tiles.filter(t=>t.turret?.owner===u).length<limit;
}
EFFECTS.turret={canTarget:turretSite,onUse({u,tx,ty}){
  tile(tx,ty).turret={owner:u,hp:V.turretHp,turns:V.turretTurns};
  fxMessage(u,'砲台設置');
}};
function machineAt(x,y){
  const o=unitAt(x,y);
  return o?.machine?o:tile(x,y).turret;
}
SKILLS.repair.target='tile';
EFFECTS.machineOnly={
  canTarget:({tx,ty})=>!!machineAt(tx,ty),
  onUse({u,sk,tx,ty}){
    const m=machineAt(tx,ty);
    const amount=calc(u,sk,m).heal;
    if(m.machine)restoreHp(u,m,amount);
    else{m.hp=Math.min(V.turretHp,m.hp+amount);fxMessage(u,'修理　HP '+m.hp);}
  }
};

// 装備の補正は元の技を変更せず、使い手ごとに一度だけ反映する。
EFFECTS.gear={
  skill(u,sk){
    if(!sk||sk.owner===u||sk.itemId)return sk;
    const gear=equipFx(u),has=id=>gear.includes(id);
    const s={...sk,baseSkill:sk,owner:u,range:[...sk.range],fx:[...(sk.fx||[])]};
    if(sk===SKILLS.attack&&has('attackFire'))s.element='fire';
    if(sk===SKILLS.break_ground&&has('breakGroundMp-2'))s.mp=Math.max(0,s.mp-2);
    if(has('mpCost-20'))s.mp=Math.ceil(s.mp*V.mpRatio);
    if(has('heal+10')&&sk.type==='heal')s.power*=V.gearHeal;
    if(has('rangeMax+1')&&s.type==='phys'&&!s.melee)s.range[1]++;
    if(has('magicRange+1')&&['teo','sera'].includes(u.memberId)&&['magic','debuff'].includes(s.type))s.range[1]++;
    if(typeof Companions!=='undefined')Companions.apply(u,s);
    if(sk.duo)Echoes.enhance(u,s);
    if(sk.ultimate)s.mp=Math.min(s.mp,u.st.mp);
    if(sk.summon&&typeof Pacts!=='undefined')Pacts.enhance(u,s);
    if(['magic','phys'].includes(sk.type)&&!s.fx.includes('gear'))s.fx.push('gear');
    if(sk===SKILLS.operate)s.range[1]+=CHARACTERS[u.memberId]?.bonus?.operateRange||0;
    if(sk===SKILLS.bolt&&has('boltTwice')){s.power=V.boltPower;s.fx.push('twice');}
    return s;
  },
  calc(c,{u,sk,tgt,ax=u.x,ay=u.y}){
    if(typeof Sky!=='undefined')Sky.modify(c,u,sk,tgt,ax,ay);
    if(sk.element&&hasGear(tgt,'resist:'+sk.element))scaleEffect(c,V.resist,'属性耐性 ×'+V.resist);
    if(sk.type==='phys'){
      if(c.rd==='back'&&hasGear(u,'backHit+10'))c.hit=Math.min(100,c.hit+10);
      if(tile(tgt.x,tgt.y).t==='f'&&hasGear(tgt,'forestEva+5'))c.hit=Math.max(5,c.hit-5);
    }
  },
  onHit({u,sk,target}){
    if(!target.alive||sk.type!=='phys')return;
    if(hasGear(u,'poison10'))applyStatus(u,target,{id:'poison',dur:V.poisonDur,chance:10});
    if(hasGear(u,'pin20'))applyStatus(u,target,{id:'pin',dur:V.pin,chance:20});
  },
  redirect(u,sk,o,preview=false){
    if(!o||o.team===u.team||!['phys','magic','debuff'].includes(sk.type))return o;
    const guard=allies(o).find(a=>a.protecting===o&&dist(a,o)===1);
    const target=guard||o;
    if(!preview&&guard)fxMessage(guard,'かばう');
    if(target.mirror&&['magic','debuff'].includes(sk.type)){
      if(!preview){target.mirror=false;fxMessage(target,'反射');}
      return u;
    }
    return target;
  },
  discount(u){return (u.wtDiscount||0)+(hasGear(u,'wtAfter-10')?10:hasGear(u,'wtAfter-5')?5:0);},
  endTurn(u){
    u.wt=Math.max(0,u.wt-this.discount(u));u.wtDiscount=0;
    clearRoof(u);
  },
  cross(u){
    const t=tile(u.x,u.y);
    if(!u.alive||!t.trap||t.trap.team===u.team)return false;
    const owner=t.trap;delete t.trap;u.trapped=true;
    dealDamage(owner,u,V.trap);
    if(u.alive)applyStatus(owner,u,{id:'pin',dur:V.pin});
    return true;
  }
};
for(const sk of Object.values(SKILLS)){
  if(sk.type==='phys'||sk.type==='magic')(sk.fx??=[]).push('gear');
}
function clearRoof(u){
  if(!u?.roof)return;
  u.st.move-=V.roofMove;u.st.jump-=V.roofJump;u.roof=false;
}
function initEffects(){
  if(S.bag)return;
  S.bag={};S.loot=[];
  const bag=typeof Game==='undefined'?{}:Game.state.bag;
  for(const [id,n] of Object.entries(bag))if(ITEMS[id]?.use)S.bag[id]=Math.min(n,BAG_LIMIT_PER_ITEM);
  const enemies=Battle.def().enemies;
  S.units.filter(o=>o.team==='enemy').forEach((o,i)=>{
    const data=enemies[i]||{};
    o.loot=data.loot||(typeof Game!=='undefined'&&Game.debug&&i===0?'potion':null);
    o.machine=!!data.machine;
  });
  for(const o of S.units)if(o.memberId==='siena'&&hasGear(o,'sienaSpd+2'))o.st.spd+=2;
}
Bus.on('ko',({unit})=>{
  unit.down=V.retreatTurns;
  unit.protecting=null;unit.mirror=false;
  if(unit.loot&&Math.random()*100<V.drop)takeLoot(unit,'拾った');
});
Bus.on('turnStart',({unit})=>{
  initEffects();
  clearRoof(S.lastActor);S.lastActor=unit;
  unit.protecting=null;unit.trapped=false;
  for(const t of S.tiles){
    const gun=t.turret;
    if(!gun)continue;
    if(!gun.owner.alive){delete t.turret;continue;}
    if(gun.owner!==unit)continue;
    const target=opponents(unit).filter(o=>dist(o,t)>=V.turretMin&&dist(o,t)<=V.turretMax)
      .sort((a,b)=>dist(t,a)-dist(t,b)||a.hp-b.hp)[0];
    if(target)dealDamage(unit,target,Math.max(1,Math.round(eff(unit,'mag'))));
    if(--gun.turns<=0)delete t.turret;
  }
});
// 街に持ち帰るのは勝利時だけ。撤退・再試行では開戦時の袋を維持する。
function settleBag(bag){
  for(const [id,n] of Object.entries(S.bag||{})){
    const initial=bag[id]||0;
    bag[id]=Math.max(0,initial-Math.min(initial,BAG_LIMIT_PER_ITEM)+n);
    if(!bag[id])delete bag[id];
  }
  for(const id of S.loot||[])bag[id]=(bag[id]||0)+1;
}
function itemValid(u,it,x,y){
  const a=it.use,o=unitAt(x,y);
  if(a.revive)return !!fallenAt(u,x,y);
  if(!o)return false;
  if(a.damage)return o.team!==u.team;
  if(o.team!==u.team)return false;
  return !!((a.healHp&&o.hp<o.st.hp)||(a.healMp&&o.mp<o.st.mp)||
    (a.cure&&Object.keys(o.status).some(id=>STATUS[id]?.kind==='bad'&&(a.cure==='all'||a.cure.includes(id)))));
}
function itemSkill(id){
  const it=ITEMS[id],a=it.use;
  const desc=a.revive?'戦闘不能から復帰':a.damage?'火属性のダメージ '+a.damage:
    a.cure?(a.cure==='all'?'状態異常を全解除':'毒を解除'):a.healHp&&a.healMp?'HP・MPを全回復':a.healHp?'HP回復 '+a.healHp:'MP回復 '+a.healMp;
  return {itemId:id,name:it.name,desc,mp:0,wt:V.itemWt,type:'special',target:'tile',range:it.range,fx:['consume']};
}
EFFECTS.consume={
  canTarget:({u,sk,tx,ty})=>S.bag[sk.itemId]>0&&itemValid(u,ITEMS[sk.itemId],tx,ty),
  onUse({u,sk,tx,ty}){
    if(!EFFECTS.consume.canTarget({u,sk,tx,ty}))return;
    const o=unitAt(tx,ty),a=ITEMS[sk.itemId].use;
    S.bag[sk.itemId]--;
    if(a.revive)return reviveAt(u,tx,ty,a.revive);
    if(a.damage)return dealDamage(u,o,Math.round(a.damage*elemMul(a.element,o.elem)*(hasGear(o,'resist:'+a.element)?V.resist:1)));
    if(a.healHp)restoreHp(u,o,a.healHp);
    if(a.healMp){const n=Math.min(o.st.mp-o.mp,a.healMp);o.mp+=n;fxMessage(o,'MP＋'+n);}
    if(a.cure)cleanse(o,a.cure);
  }
};

// プレイヤーが選んだ技のコピーにだけ装備補正と一人目の選択を保持する。
function chooseAction(sk){
  const u=S.current;
  if(!playerTurnActive()||S.acted||(!sk.itemId&&!canUseSkill(u,sk)))return;
  S.mode='skill';S.skill=sk;S.moveMap=null;
  const cells=skillTiles(u,sk,u.x,u.y).filter(t=>sk.target!=='tile'||canTargetTile(u,sk,t.x,t.y));
  S.range=new Set(cells.map(t=>key(t.x,t.y)));
  S.predWt=100+(S.moved?20:0)+sk.wt;
  renderUI();
  if(!S.range.size)notice('今は使用できるマスがありません。');
}
function showBag(){
  if(!playerTurnActive()||S.acted)return;
  const menu=document.getElementById('menu');menu.replaceChildren();menu.scrollTop=0;
  for(const [id,n] of Object.entries(S.bag)){
    if(!n)continue;
    const sk=itemSkill(id);
    const b=action(sk.name+' ×'+n+'　'+sk.desc,()=>chooseAction(sk),menu);
    b.disabled=!skillTiles(S.current,sk,S.current.x,S.current.y).some(t=>itemValid(S.current,ITEMS[id],t.x,t.y));
  }
  action('戻る',renderMenu,menu);
  document.getElementById('preview').textContent='アイテム　WT＋'+V.itemWt+'　効果を受けられる対象がいる場合に使えます。';
}
async function battleClick(t){
  if(!t||!playerTurnActive())return;
  const sk=S.skill,u=S.current;
  if(S.mode==='skill'&&S.range?.has(key(t.x,t.y))){
    const target=unitAt(t.x,t.y);
    if(sk.fx?.includes('swapWt')){
      if(!target||target===sk.first)return;
      if(!sk.first){sk.first=target;renderPreview();return;}
    }
    if(sk.fx?.includes('steal')&&!target?.loot){notice('奪える持ち物がありません。');return;}
    if(sk.fx?.includes('freeAction')&&!u.roof&&target===u){
      S.busy=true;S.range=null;
      try{await useSkill(u,sk,t.x,t.y);}finally{S.busy=false;}
      afterAction();return;
    }
  }
  return onTileClick(t);
}

// 古代の契約
function learnedContracts(id,cls,lv){
  const skills=CONTRACTS.filter(c=>(c[4]===cls||c[4]===id)&&lv>=c[5]).map(c=>'summon_'+c[0]);
  return [...new Set(skills.concat(typeof Pacts==='undefined'?[]:Pacts.skills(id)))];
}
// 即時召喚と、次の術者手番に陣の守りを判定する召喚を切り替える。
const Ritual={
  available(sk){return !!sk?.bond&&['forge','whale','dragon','balance'].includes(sk.summon?.id);},
  toggle(){
    if(!playerTurnActive()||S.mode!=='skill'||!this.available(S.skill))return;
    const sk=S.skill;
    if(sk.ritual)S.skill=sk.immediate;
    else S.skill={...sk,ritual:true,immediate:sk,delay:1,name:'陣・'+sk.name};
    renderUI();
  },
  guards(u,center){
    let allies=0,enemies=0;
    for(const [dx,dy] of DIRS){
      const o=unitAt(center.x+dx,center.y+dy);
      if(!o||o===u)continue;
      if(o.team===u.team)allies++;
      else enemies++;
    }
    return {allies,enemies,wide:allies>enemies};
  },
  radius(sk){return sk.summon.id==='dragon'?1:2;},
  describe(u,sk,center){
    const g=this.guards(u,center),r=this.radius(sk);
    return '次の術者手番に発動。中心の上下左右で術者以外の味方が敵より多いと半径'+r+'→'+(r+1)+'。'+
      (S.dark?'暗闇では発動時に判定。':'現在　味方'+g.allies+'／敵'+g.enemies+(g.wide?'　拡大':'　通常'));
  }
};
Bus.on('telegraph',t=>{
  if(t.skill.ritual)t.tiles=S.tiles.filter(a=>dist(a,tile(t.tx,t.ty))<=1);
});
Bus.on('telegraphFire',t=>{
  if(!t.skill.ritual)return;
  const center=tile(t.tx,t.ty);
  t.skill.wide=Ritual.guards(t.caster,center).wide;
  t.tiles=contractTiles(t.caster,t.skill,t.tx,t.ty);
  log(t.skill.name+(t.skill.wide?'　仲間が陣を守り、範囲拡大！':'　通常範囲で発動'));
});
function contractTiles(u,sk,x,y){
  const id=sk.summon.id,center=tile(x,y);
  if(id==='gear')return [center];
  if(id==='bird'){
    const [dx,dy]=DIRS[dirToward(u.x,u.y,x,y)];
    return Array.from({length:CONTRACT_RULES.reach},(_,i)=>tile(x+i*dx,y+i*dy)).filter(Boolean);
  }
  const wide=sk.ritual&&(sk.wide??(!S.dark&&Ritual.guards(u,center).wide));
  return S.tiles.filter(t=>dist(t,center)<=Ritual.radius(sk)+(wide?1:0));
}
EFFECTS.contract={
  canTarget(ctx){return ctx.sk.summon.id!=='gear'||emptySite(ctx)&&!tile(ctx.tx,ctx.ty).beast;},
  async onUse({u,sk,tx,ty}){
    const id=sk.summon.id,center=tile(tx,ty),cells=contractTiles(u,sk,tx,ty);
    const targets=cells.map(t=>unitAt(t.x,t.y)).filter(Boolean);
    const duration=typeof spectacleTime==='function'?spectacleTime(sk):900;
    await sleep(duration*.53);
    if(id==='gear'){
      const turns=CONTRACT_RULES.gearTurns+(sk.bond===3?1:0)+(sk.path==='force'?1:0);
      if(typeof spawnUnit==='function'){
        const beast=spawnUnit({name:sk.name,cls:'warrior',machine:true,lv:u.lv,
          skills:['attack'],st:{...u.st,atk:u.st.mag,mp:0}},tx,ty,{owner:u,turns});
        if(beast){beast.status.taunt=turns+1;beast.contractBeast=true;beast.ascended=sk.bond===3;}
      }else center.beast={owner:u,turns};
      Bus.emit('summonPlaced',{unit:u,tile:center,skill:sk});
    }
    if(id==='forge')for(const t of cells)if(!TERRAIN[t.t].block)t.burn=CONTRACT_RULES.duration;
    targets.sort((a,b)=>dist(b,center)-dist(a,center));
    for(const o of targets){
      if(o.team===u.team){
        if(id==='balance')restoreHp(u,o,Math.round(eff(u,'mag')*sk.power));
        if(id==='dragon')cleanse(o);
        continue;
      }
      const target=EFFECTS.gear.redirect(u,sk,o);
      const c=calc(u,sk,target);
      if(Math.random()*100>=c.hit){Bus.emit('miss',{unit:u,target,skill:sk});popup(target,'MISS','#fff');continue;}
      dealDamage(u,target,c.min+Math.floor(Math.random()*(c.max-c.min+1)),{rel:c.rd,skill:sk});
      if(!target.alive)continue;
      if(id==='bird')target.wt+=CONTRACT_RULES.delay;
      if(id==='whale')await EFFECTS.push.onHit({u:dist(center,target)?center:u,target});
    }
    await sleep(Math.max(0,duration*.47-650));
  }
};
Bus.on('turnStart',({unit})=>{
  if(unit.memberId)for(const id of learnedContracts(unit.memberId,unit.cls,unit.lv)){
    if(!unit.skills.includes(id))unit.skills.push(id);
  }
  for(const t of S.tiles){
    if(t.burn){
      const o=unitAt(t.x,t.y);
      if(o?.alive&&o.hp>1)dealDamage(unit,o,Math.min(o.hp-1,CONTRACT_RULES.burn));
      t.burn--;
    }
    if(t.beast?.owner===unit){
      const enemy=opponents(unit).filter(o=>dist(o,t)<=1)[0];
      if(enemy)dealDamage(unit,enemy,Math.max(1,Math.round(eff(unit,'mag'))));
      if(!--t.beast.turns)delete t.beast;
    }
  }
});

// A4ではskill通知の直後に同じ対象列を処理する。召喚は契約側で対象を決める。
Bus.on('skill',({unit,skill,targets})=>{
  if(typeof redirectTarget==='function'||skill.summon||skill.repeatEffect||skill.fx?.includes('lowerTile'))return;
  for(let i=0;i<targets.length;i++){
    targets[i]=EFFECTS.gear.redirect(unit,skill,targets[i]);
  }
});
