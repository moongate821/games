// 塔の刻印。実際に解決された手だけを記録し、予告や試し引きで達成させない。
(function(E){
  const goals = {
    lamp:[1,'灯守','一つの層で灯火をともして宝箱も開け、階段へ着く。'],
    clear:[1,'静かな足音','探索で体力を一度も削られずに一層を踏破する。'],
    mix:[2,'水脈の技師','一つの層で異なる地形反応を二種類起こす。'],
    guard:[2,'慈悲の門','封護で誰も倒さずに核を守る。'],
    sister:[3,'名を拾う者','セリアの依頼を受け、最初の刻板を探し当てる。'],
    mirror:[3,'鏡割り','対面戦で司書の写しを倒し、本体をむき出しにする。'],
    weight:[4,'逆らう分銅','塔の軋みで滑った先の階段から降りる。'],
    stake:[4,'鍛冶の継ぎ手','固定の杭を壊してガルドの守りを解く。'],
    core:[5,'星渡り','総力戦の突破で罠を踏まずに芯まで歩く。'],
    scales:[5,'名の番人','兄の刻板三枚を集め、解放の結末を迎える。']
  };
  function grant(s,id){
    if(s.seals?.[id] || goals[id][0]!==s.chapter)return;
    (s.seals ||= {})[id]={cycle:s.cycle||1,floor:s.floorNo,turn:s.turn};
    if(E.M1?.S===s){
      E.M1.sealNotice={id,until:performance.now()+2800};
      E.SFX?.play('tablet',180);
    }
  }
  E.seals={goals,grant,
    record(s,events){
      const has=t=>events.some(e=>e.t===t);
      if(s.duel){
        if(has('bossExposed')) grant(s,s.chapter===4?'stake':'mirror');
        return;
      }
      const f=s.floor,run=f.challenge ||= {kinds:[],intact:s.turn<=1};
      if(events.some(e=>e.t==='damage'&&e.id==='p'&&e.amount>0))run.intact=false;
      if(has('light'))run.lamp=true;
      if(has('chest'))run.chest=true;
      if(s.celia?.got?.[3])grant(s,'sister');
      for(const e of events)if(e.t==='reaction'&&e.kind&&!run.kinds.includes(e.kind))run.kinds.push(e.kind);
      if(run.kinds.length>=2)grant(s,'mix');
      if(has('stairs')){
        if(run.lamp&&run.chest)grant(s,'lamp');
        if(run.intact)grant(s,'clear');
        if(has('creak')&&events.some(e=>e.t==='moved'&&e.id==='p'&&e.pulled&&e.to[0]===f.stairs.x&&e.to[1]===f.stairs.y))grant(s,'weight');
      }
    }
  };
})(window.EG);
