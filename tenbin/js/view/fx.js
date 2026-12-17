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
        if(!reduceMotion.matches&&Game.state.options.effects!=='min'){
          BattleFlair.paint(f,x,y,a,b);
        }
        Invocation.cut(ctx,skill,p);
      }else if(f.type==='ko'){
        ctx.translate(x,y);ctx.rotate(p*Math.PI/2);ctx.translate(-x,-y);
        ctx.globalAlpha=(1-p)*(.65+.35*Math.cos(p*22));drawUnit(unit);
      }else{
        const [a,b]=this.point(f.target);
        ctx.globalAlpha=1-p;
        ctx.fillStyle=f.type==='heal'?'#72ffc0':f.type==='buff'?'#9bcaff':'#ffe4a3';
        if(f.type==='hit'&&!reduceMotion.matches&&Game.state.options.effects!=='min'){
          BattleFlair.impact(a,b-26,p,f.rel==='back');
        }else for(let i=0;i<10;i++){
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

// 技の追加演出。戦闘の命中判定、効果範囲、待ち時間は変えない。
const BattleFlair={
  paint(f,x,y,a,b){
    const {skill,p}=f;
    ctx.save();
    ctx.globalAlpha=Math.min(1,p*6,(1-p)*5);
    if(skill.name===SKILLS.tempest.name||skill.summon?.id==='bird')this.storm(a,b,p);
    if(skill.name===SKILLS.rally.name){
      const guard=Art.ready('unit/warrior');
      for(const cell of f.cells||[]){
        const [cx,cy]=Fx.point(cell);
        this.guard(cx,cy,p,guard);
      }
    }
    if(skill.name===SKILLS.holy_strike.name){
      for(const side of [-1,1]){
        const t=clamp((p-.08)*1.22,0,1);
        this.rider(x+(a-x)*t+side*44,y+(b-y)*t+side*20,t,a<x?-1:1);
      }
    }
    ctx.restore();
  },
  impact(x,y,p,back){
    ctx.save();ctx.translate(x,y);
    ctx.globalCompositeOperation='lighter';
    const r=back?47:34,t=1-(1-p)**3;
    ctx.shadowColor='#ff962b';ctx.shadowBlur=7;
    for(let i=0;i<13;i++){
      const len=r*(.55+(i*7%13)/18);
      ctx.rotate(2*Math.PI/13);
      const tip=t*len;
      fillPoly([[tip,0],[tip*.78,-1.4*(1-p)],[tip*t*.76,0],[tip*.78,1.4*(1-p)]],i%2?'#ff9638':'#ffe1a7');
    }
    ctx.fillStyle='#ffdf95';ctx.globalAlpha=(1-p)**5;
    ctx.beginPath();ctx.arc(0,0,10+t*8,0,Math.PI*2);ctx.fill();
    ctx.restore();
  },
  storm(x,y,p){
    ctx.translate(x,y);
    const cloudY=clamp((36-Camera.y)/Camera.z-y+15,-135,-84);
    ctx.shadowColor='#419cff';ctx.shadowBlur=9;
    for(let i=0;i<7;i++){
      const r=12+i%3*3;
      const cx=(i-3)*12,cy=cloudY+Math.cos(i*4)*6-Math.sin(i*Math.PI/6)*9;
      const g=ctx.createRadialGradient(cx,cy+r,1,cx,cy,r*1.45);
      g.addColorStop(0,'#abfaff');g.addColorStop(.48,'#347cd1');g.addColorStop(1,'#172855');
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.fill();
      ctx.fillStyle='#88caff55';ctx.beginPath();ctx.ellipse(cx-3,cy-r*.48,r*.48,r*.21,-.42,0,7);ctx.fill();
    }
    if(p<.24)return;
    ctx.lineJoin='round';
    const phase=Math.floor(p*11);
    for(const side of [-1,1,0]){
      ctx.beginPath();ctx.moveTo(0,cloudY);
      for(let i=1;i<=9;i++){
        const t=i/9;
        ctx.lineTo(side*34*t+Math.sin(i*12.9+phase*33+i*i)*9*(1-t*t),cloudY*(1-t)-9*t);
      }
      for(const [width,color] of [[7,'#2cacfe70'],[3,'#7becff'],[1.4,'#fff']]){
        ctx.strokeStyle=color;ctx.lineWidth=side?width*.45:width;ctx.stroke();
      }
    }
  },
  guard(x,y,p,img){
    ctx.save();ctx.translate(x,y);
    ctx.shadowColor='#27ffb2';ctx.shadowBlur=10;
    ctx.strokeStyle='#bbffab';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.ellipse(0,0,22,10,0,0,7);ctx.stroke();
    const h=58*Math.min(1,p*3);
    const g=ctx.createLinearGradient(0,0,0,-h);
    g.addColorStop(0,'#46ffbda0');g.addColorStop(1,'#32efad00');
    ctx.fillStyle=g;ctx.fillRect(-14,-h,28,h);
    if(img){
      ctx.globalAlpha*=.72;ctx.filter='sepia(1) hue-rotate(94deg) saturate(3)';
      ctx.drawImage(img,-17,-h,34,h);
    }
    ctx.restore();
  },
  rider(x,y,t,dir){
    ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
    const beat=Math.sin(t*22);
    ctx.translate(0,-Math.abs(beat)*3);
    ctx.shadowColor='#26cdff';ctx.shadowBlur=7;
    ctx.globalAlpha*=.85;
    fillPoly([[-12,-25],[-55,-17],[-30,-17],[-53,-9],[-10,-16]],'#68edff9c');
    ctx.lineCap='round';
    for(const i of [-1,1])for(const j of [-1,1]){
      const foot=i*12+j*beat*9;
      ctx.strokeStyle=j===1?'#327ea8':'#162b5e';ctx.lineWidth=4;
      ctx.beginPath();ctx.moveTo(i*12,-21);ctx.lineTo(foot+3,-10);
      ctx.lineTo(foot-2,-3-Math.max(0,j*i*beat*7));ctx.stroke();
    }
    ctx.lineWidth=.8;
    ctx.shadowBlur=3;
    const coat=ctx.createLinearGradient(0,-38,0,-13);
    coat.addColorStop(0,'#94f6ff');coat.addColorStop(.45,'#2c93cc');coat.addColorStop(1,'#0d2253');
    fillPoly([[-20,-21],[-17,-27],[-9,-29],[7,-28],[16,-40],[17,-44],[19,-39],[23,-38],[28,-30],[26,-26],[18,-29],[15,-20],[10,-16],[4,-14],[-9,-16],[-16,-14]],coat,'#a4f8ff');
    fillPoly([[5,-28],[7,-35],[4,-36],[14,-40],[17,-39],[10,-27]],'#123568','#6deafa');
    fillPoly([[10,-29],[17,-33],[15,-20],[9,-17],[6,-19]],'#134079','#65c5f2');
    ctx.fillStyle='#fff';ctx.fillRect(20,-35,2,1);
    const knight=Art.ready('unit/paladin');
    if(knight){
      ctx.save();ctx.filter='sepia(1) hue-rotate(155deg) saturate(3) brightness(1.35)';
      ctx.drawImage(knight,0,0,knight.width,knight.height*.83,-20,-57,32,37);
      ctx.restore();
    }
    ctx.fillStyle='#95faff';
    ctx.fillRect(-9,-36,49,1.6);
    fillPoly([[39,-38],[49,-35],[39,-32]],'#ddffff');
    ctx.restore();
  }
};
