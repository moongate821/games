'use strict';
// 追加の戦場行動。状態は initState が作る戦闘ごとの S に閉じ込める。
const Fieldwork={
  gate:{x:4,y:2,wt:25},boost:2,
  canal(){return Battle.id==='1-1'&&!Game.debug;},
  lane(t){return this.canal()&&t&&(t.x===5||t.x===6)&&t.y>0&&t.h===0&&!TERRAIN[t.t].block;},
  destination(t){
    if(!this.lane(t))return null;
    const to=tile(t.x,t.y-1);
    return to.h===0&&!TERRAIN[to.t].block?to:null;
  },
  ready(u){
    return this.canal()&&!S.sluice&&u?.memberId&&!S.acted&&dist(u,this.gate)<=1;
  },
  release(){
    if(!playerTurnActive()||S.mode!=='menu'||!this.ready(S.current))return;
    S.sluice={due:S.round+1};
    S.acted=true;S.actWt=this.gate.wt;
    log('脇水門の鎖を外した。次のラウンドに水路の底を水が走る。');
    Fx.cut('放水予告　次のラウンド、矢印の先へ１マス',1700);
    afterAction();
  },
  flood(round){
    const gate=S.sluice;
    if(!this.canal()||!gate||gate.spent||gate.due>round)return;
    gate.spent=true;gate.start=performance.now();
    // 下流から処理。流れの先頭がふさがっていれば後続も動かさない。
    const line=S.units.filter(u=>u.alive&&this.lane(tile(u.x,u.y))).sort((a,b)=>a.y-b.y);
    let count=0;
    for(const u of line){
      const to=this.destination(tile(u.x,u.y));
      if(!to||unitAt(to.x,to.y))continue;
      u.y=to.y;count++;
      popup(u,'流された','#9af5ff');
      EFFECTS.gear.cross(u);
      if(u.alive)Gimmick.onMoved(u);
    }
    log('脇水門から放水。'+count+'人が下流へ流された。');
    Fx.cut('脇水門を開放　'+count+'人が下流へ',1400);
  },
  // 隣の戦士か聖騎士を起点に、正面または左右へ跳び上がる。
  landings(u){
    const result=new Map();
    if(!u?.memberId||S.moved||!canMove(u)||u.auto||u.guest)return result;
    const origin=tile(u.x,u.y);
    for(const a of S.units){
      if(!a.alive||a.team!=='player'||!a.memberId||a.guest||a.auto||
        !['warrior','paladin'].includes(a.cls)||dist(a,u)!==1||blocked(a,'move')||a.status.bracedOpen)continue;
      const base=tile(a.x,a.y);
      if(Math.abs(base.h-origin.h)>1)continue;
      for(const [dx,dy] of DIRS){
        const t=tile(a.x+dx,a.y+dy);
        if(!t||TERRAIN[t.t].block||unitAt(t.x,t.y)||t.h<origin.h||
           t.h>origin.h+u.st.jump+this.boost||t.h>base.h+u.st.jump+this.boost)continue;
        const k=key(t.x,t.y);
        if(!result.has(k))result.set(k,{shield:a,prev:key(u.x,u.y),cost:1});
      }
    }
    return result;
  },
  begin(){
    if(!playerTurnActive()||S.mode!=='menu')return;
    const options=this.landings(S.current);
    if(!options.size)return;
    options.set(key(S.current.x,S.current.y),{blocked:true,prev:null});
    options.spring=true;
    S.mode='move';S.moveMap=options;S.skill=null;S.range=null;
    renderUI();
  },
  async click(t){
    if(!t||!playerTurnActive())return;
    if(S.mode==='move'&&S.moveMap?.inspect){
      S.moveMap.probe=t;renderUI();return;
    }
    if(S.mode!=='move'||!S.moveMap?.spring)return battleClick(t);
    const u=S.current,k=key(t.x,t.y),mm=S.moveMap;
    const shield=mm.get(k)?.shield;
    if(!shield||this.landings(u).get(k)?.shield!==shield)return cancel();
    S.busy=true;S.moveMap=null;
    shield.status.bracedOpen=1;
    S.springShield=shield;
    try{await moveUnit(u,t.x,t.y,mm);}finally{S.busy=false;}
    S.moved=true;
    afterAction();
  },
  undo(){
    if(!playerTurnActive()||S.acted||!S.moved||S.current.trapped)return;
    if(S.springShield)delete S.springShield.status.bracedOpen;
    S.springShield=null;
    undoMove();
  }
};
STATUS.bracedOpen={name:'盾の隙',kind:'cost',mods:{def:.7}};
Bus.on('round',({round})=>Fieldwork.flood(round));
Bus.on('turnStart',()=>{S.springShield=null;});

// 普通の移動は本体の経路を使い、届かない場合だけ現在の地形で先の道を調べる。
const RouteProfile={
  path(u,to){
    const mm=S.moveMap,k=key(to.x,to.y),direct=mm.get(k);
    if(direct&&!direct.blocked)return pathTo(mm,to.x,to.y);
    if(TERRAIN[to.t].block||unitAt(to.x,to.y))return [];
    const start=tile(u.x,u.y),queue=[start],distances=new Map([[start,0]]),prev=new Map();
    while(queue.length){
      queue.sort((a,b)=>distances.get(a)-distances.get(b));
      const a=queue.shift();
      if(a===to)break;
      for(const [dx,dy] of DIRS){
        const t=tile(a.x+dx,a.y+dy);
        if(!canStep(u,a,t))continue;
        const o=unitAt(t.x,t.y);
        if(o&&o.team!==u.team&&Gimmick.visible(o))continue;
        const cost=distances.get(a)+TERRAIN[t.t].cost;
        if(cost>=(distances.get(t)??Infinity))continue;
        distances.set(t,cost);prev.set(t,a);queue.push(t);
      }
    }
    if(!prev.has(to))return [];
    const path=[];
    for(let a=to;a;a=prev.get(a))path.unshift(a);
    return path;
  },
  selection(){return S.moveMap?.inspect?S.moveMap.probe:S.hover;},
  preview(el,u){
    const t=this.selection(),mm=S.moveMap;
    mm.trace=null;
    if(!t){el.textContent=mm.inspect?'地図を押して道を調べます。まだ移動しません。':'青いマスを選択。地形を調べると高さと経路が分かります。';return;}
    const a=tile(u.x,u.y),path=this.path(u,t);
    if(a===t){el.textContent='現在地　高さ '+a.h+'　跳躍 '+u.st.jump;return;}
    const step=t.h-a.h,required=step>0?step:Math.max(0,-step-1);
    const message=dist(a,t)===1&&required>u.st.jump&&!canStep(u,a,t)&&!TERRAIN[t.t].block?
      '直行に跳躍 '+required+' が必要（現在 '+u.st.jump+'）。':'';
    if(!path.length){
      el.textContent=TERRAIN[t.t].block?'この地形には進入できません。':unitAt(t.x,t.y)?'ほかのユニットがいます。':message+'現在通れる道がありません。';
      return;
    }
    let cost=0,peak=0;
    for(let i=1;i<path.length;i++){
      const from=path[i-1],b=path[i],dh=b.h-from.h;
      cost+=TERRAIN[b.t].cost;
      if(!TERRAIN[from.t].ladder&&!TERRAIN[b.t].ladder)peak=Math.max(peak,dh,-dh-1);
    }
    const reachable=mm.has(key(t.x,t.y));
    mm.trace=path;
    el.textContent=message+(reachable?'移動 '+cost+' / '+u.st.move:'参考経路　移動 '+cost+'（今回は '+u.st.move+'）')+'　必要跳躍 '+peak;
    const profile=document.createElement('div');profile.className='routeProfile';
    const max=Math.max(...path.map(v=>v.h),1);
    for(const b of path){
      const bar=document.createElement('span');
      bar.style.height=(20+b.h*38/max)+'px';bar.textContent=b.h;
      if(!mm.has(key(b.x,b.y)))bar.className='beyond';
      profile.append(bar);
    }
    el.append(profile);
    if(!reachable)el.append('灰色は今回の移動範囲外。現在の地形での目安です。');
  },
  controls(el){
    const mm=S.moveMap;
    if(!mm||mm.spring)return;
    const toggle=action(mm.inspect?'通常移動に戻す':'地形を調べる　移動は保留',()=>{
      mm.inspect=!mm.inspect;mm.probe=null;renderMenu();renderPreview();
    },el);
    el.querySelector('#b-cancel').before(toggle);
    if(mm.inspect&&mm.probe){
      const t=mm.probe,info=mm.get(key(t.x,t.y));
      if(info&&!info.blocked&&dist(t,S.current)){
        const go=action('ここに移動',()=>{
          if(S.mode!=='move'||S.moveMap!==mm||!playerTurnActive())return;
          mm.inspect=false;battleClick(t);
        },el);
        go.id='b-go';toggle.before(go);
      }
    }
  }
};
