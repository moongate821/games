'use strict';
// 演出用の時間と座標だけを保持し、戦闘データには書き込まない。
const Fx={
  queue:[],banner:null,
  reset(){
    this.queue=[];this.banner=null;this.seen=new Set();this.freeze=null;
    document.getElementById('title').textContent=BATTLES[Game.mission.id].name;
    this.cut(BATTLES[Game.mission.id].goal,1500);
  },
  cut(text,ms){
    const el=document.getElementById('cue');
    clearTimeout(this.timeout);
    el.textContent=text;el.hidden=false;
    el.onclick=()=>{el.hidden=true;};
    this.timeout=setTimeout(()=>{el.hidden=true;},ms/Game.state.options.battleSpeed);
  },
  frozen(now){
    if(!this.freeze)return false;
    const t=(now-this.freeze.start)*this.freeze.speed;
    if(t>250)this.freeze=null;
    return t>=190&&t<=250;
  },
  add(type,data,ms){
    this.queue.push({...data,type,ms,start:performance.now()});
  },
  point(u){return proj(u.x,u.y,tile(u.x,u.y).h);},
  update(now){
    for(const f of this.queue)f.p=clamp((now-f.start)*Game.state.options.battleSpeed/f.ms,0,1);
    this.queue=this.queue.filter(f=>f.p<1);
  },
  pose(u){
    for(const f of this.queue){
      if(f.type==='miss'&&f.target===u)ctx.translate(14*Math.sin(Math.PI*f.p),0);
      if(f.type==='skill'&&f.unit===u&&f.skill.melee){
        const [x,y]=this.point(u),[tx,ty]=this.point({x:f.tx,y:f.ty});
        const k=Math.min(f.p/.38,1,(1-f.p)/.5)*.5;
        ctx.translate((tx-x)*k,(ty-y)*k);
      }
    }
  },
  paint(){
    Sigil.remaining=300;
    for(const f of this.queue){
      const {p,unit,skill}=f;
      const [x,y]=this.point(unit);
      ctx.save();
      if(f.type==='seal'){
        ctx.globalAlpha=Math.min(1,(1-p)*4);
        ctx.lineWidth=2;ctx.strokeStyle='#fff6b5';ctx.shadowColor='#ffb533';ctx.shadowBlur=9;
        for(const side of [S.scale.left,S.scale.right]){
          const points=side.map(t=>this.point(t));
          const mean=i=>points.reduce((v,a)=>v+a[i],0)/points.length;
          const dx=mean(0)-x,dy=mean(1)-y+26;
          ctx.save();ctx.translate(x,y-26);ctx.rotate(Math.atan2(dy,dx));
          const length=Math.hypot(dx,dy);
          const k=reduceMotion.matches||Game.state.options.effects==='min'?1:Math.min(1,p*3);
          for(let d=0;d<length*k;d+=12){
            ctx.beginPath();ctx.ellipse(d,0,8,d%24?2:5,0,0,2*Math.PI);ctx.stroke();
          }
          ctx.restore();
        }
      }else if(f.type==='skill'){
        const [a,b]=this.point({x:f.tx,y:f.ty});
        if(skill.duo&&skill.partner){
          const [mx,my]=this.point(skill.partner);
          const t=reduceMotion.matches?1:Math.min(1,p*3);
          ctx.save();
          ctx.globalAlpha=Math.min(1,(1-p)*3);
          for(const [sx,sy,tint] of [[x,y,'#ffcf62'],[mx,my,'#76ebff']]){
            ctx.strokeStyle=ctx.shadowColor=tint;ctx.shadowBlur=10;ctx.lineWidth=3;
            ctx.beginPath();ctx.ellipse(sx,sy,23,10,0,0,Math.PI*2);ctx.stroke();
            ctx.beginPath();ctx.moveTo(sx,sy-24);
            ctx.lineTo(sx+(a-sx)*t,sy-24+(b-sy)*t);ctx.stroke();
          }
          ctx.restore();
        }
        Sigil.paint(ctx,skill,p,x,y,a,b,Game.state.options.effects,f.cells?.map(t=>this.point(t)));
        Invocation.cut(ctx,skill,p);
      }else if(f.type==='ko'){
        ctx.translate(x,y);ctx.rotate(p*Math.PI/2);ctx.translate(-x,-y);
        ctx.globalAlpha=(1-p)*(.65+.35*Math.cos(p*22));drawUnit(unit);
      }else{
        const [a,b]=this.point(f.target);
        ctx.globalAlpha=1-p;
        ctx.fillStyle=f.type==='heal'?'#72ffc0':f.type==='buff'?'#9bcaff':'#ffe4a3';
        for(let i=0;i<10;i++){
          const t=i*Math.PI/5;
          ctx.fillRect(a+Math.cos(t)*(12+16*p),b-20+Math.sin(t)*18-(f.type==='hit'?0:45*p),4,4);
        }
        const note=[f.rel==='back'?'背面！':'',skill?.element&&elemMul(skill.element,f.target.elem)>1?'効果大':''].join('');
        ctx.font='bold 16px sans-serif';ctx.textAlign='center';ctx.fillText(note,a,b-96);
      }
      ctx.restore();
    }
  },
  ribbon(now){
    if(!this.banner)return;
    const {unit,start}=this.banner;
    const elapsed=(now-start)*Game.state.options.battleSpeed;
    if(elapsed>1300)return;
    ctx.save();ctx.translate(-220*Math.max(0,1-elapsed/300)**2,18);
    ctx.globalAlpha=clamp((1300-elapsed)/350,0,1);
    ctx.fillStyle=unit.team==='player'?'#214064':'#742f2a';ctx.fillRect(0,0,212,40);
    ctx.fillStyle='#ffdfac';ctx.fillRect(0,39,212,1);ctx.font='bold 17px sans-serif';ctx.textAlign='left';
    ctx.fillText(unit.name+' の手番',18,26);ctx.restore();
  }
};
Bus.on('seal',({caster,left,right})=>{
  Fx.add('seal',{unit:caster},1800);
  Fx.cut('黒竜封印　左'+left+'／右'+right,1800);
});
Bus.on('turnStart',({unit})=>{Fx.banner={unit,start:performance.now()};});
Bus.on('skill',d=>{
  if(d.skill.repeatEffect)return;
  const sk=d.skill,id=CHARACTERS[d.unit.memberId]?.unique?.skill;
  const keyId=sk.summon?.id||(id&&SKILLS[id]===(sk.baseSkill||sk)?id:null);
  if(keyId){
    const first=!Fx.seen.has(keyId);
    if(sk.summon&&!first&&Game.state.options.summons==='first')sk.shortCast=true;
    if(!sk.summon&&Game.state.options.effects!=='min')Fx.cut(d.unit.name+'　◆　'+sk.name,first?1500:600);
    Fx.seen.add(keyId);
  }
  const cells=sk.summon?contractTiles(d.unit,sk,d.tx,d.ty):areaTiles(d.unit,sk,d.tx,d.ty);
  Fx.add('skill',{...d,cells},spectacleTime(sk));
});
Bus.on('hit',({skill})=>{
  if(skill?.melee&&Game.state.options.effects!=='min')Fx.freeze={start:performance.now(),speed:Game.state.options.battleSpeed};
});
for(const [name,ms] of Object.entries({hit:620,miss:400,heal:600,buff:600,ko:600})){
  Bus.on(name,data=>Fx.add(name,data,ms));
}
