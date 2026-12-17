'use strict';
// 戦場とラウンドから同じ予報を求め、表示・予測・実ダメージで共有する。
const Sky={
  types:[
    ['晴れ','補正なし'],['雨','水属性ダメージ＋20％'],['強風','風属性ダメージ＋20％'],['霧','４マス以上の物理命中−10']
  ],
  outside(id){
    if(!id||BATTLES[id]?.dark)return false;
    return !['mine','forge','gear','water','library','night'].includes(Scenery.theme(id));
  },
  at(id,round){
    if(!this.outside(id))return null;
    const r=Math.max(0,(round||1)-1),def=BATTLES[id];
    const phase=def?.skyOffset??(id.startsWith('P-')?0:[...id].reduce((n,c)=>n+c.charCodeAt(0),0)%4);
    const weather=(phase+Math.floor(r/2))%4;
    const night=!!((Math.floor(r/3)+(Game.state?.flags?.dusk?1:0))%2);
    const [name,desc]=this.types[weather];
    return {weather,night,label:(night?'☾ 夜':'☀ 昼')+'・'+name,desc:desc+(night?' ／ 背面ダメージ＋10％':'')};
  },
  prepare(id){
    if(!this.outside(id))return;
    const panel=document.createElement('div');panel.className='forecast';
    const text=document.createElement('p');panel.append(text);
    const update=()=>{
      const first=this.at(id,1);
      text.textContent='開戦　'+first.label+'　'+first.desc+'　→ ３Ｒ '+this.at(id,3).label+' → ４Ｒ '+this.at(id,4).label;
      button.textContent=(first.night?'昼':'夜')+'から出撃する';
    };
    const button=action('',()=>{Game.state.flags.dusk=!Game.state.flags.dusk;update();},panel);
    update();scene.querySelector('#formation').before(panel);
  },
  info(){
    const s=this.at(Battle.id,S.round);
    if(!s)return '';
    const next=this.at(Battle.id,S.round+1);
    return '<div style="color:#f2da9d;font-size:13px;margin:5px 0">'+s.label+'　'+s.desc+
      (s.label===next.label?'':'<br>次のラウンド　'+next.label)+'</div>';
  },
  modify(c,u,sk,tgt,ax,ay){
    const s=this.at(Battle.id,S.round);
    if(s?.night&&c.rd==='back')scaleEffect(c,1.10,'夜の背面 ×1.1');
    if(s?.weather===1&&sk.element==='water')scaleEffect(c,1.2,'雨 ×1.2');
    if(s?.weather===2&&sk.element==='wind')scaleEffect(c,1.2,'強風 ×1.2');
    if(s?.weather===3&&sk.type==='phys'&&Math.abs(ax-tgt.x)+Math.abs(ay-tgt.y)>=4){
      c.hit=Math.max(5,c.hit-10);c.notes.push('霧　命中−10');
    }
    if(hasGear(u,'skyHigh')&&tile(ax,ay).h>tile(tgt.x,tgt.y).h)scaleEffect(c,1.15,'峰渡り ×1.15');
    if(hasGear(u,'skyRain')&&s?.weather===1)scaleEffect(c,1.2,'雨音 ×1.2');
    if(hasGear(tgt,'skyMoon')&&s?.night)scaleEffect(c,.85,'月守り ×0.85');
    if(hasGear(tgt,'skyLast')&&tgt.hp*2<=tgt.st.hp)scaleEffect(c,.85,'不屈 ×0.85');
  },
  paint(now,front){
    const s=this.at(Battle.id,S.round);
    if(!s)return;
    const w=canvas.width,h=canvas.height;
    const quiet=reduceMotion.matches||Game.state.options.effects==='min';
    const t=quiet?0:now*.001;
    ctx.save();
    if(!front){
      if(s.night){
        ctx.fillStyle='#071137ad';ctx.fillRect(0,0,w,h);
        const x=w*.83,y=h*.16,g=ctx.createRadialGradient(x,y,0,x,y,86);
        g.addColorStop(0,'#d4f4ff96');g.addColorStop(1,'#94dfff00');ctx.fillStyle=g;ctx.fillRect(x-86,y-86,172,172);
        ctx.fillStyle='#fff6cf';ctx.beginPath();ctx.arc(x,y,22,0,Math.PI*2);ctx.fill();
        for(let i=0;i<55;i++)ctx.fillRect((i*241.31)%w,(i*i*7.55)%(h*.45),1.6,1.6);
      }
      if(s.weather===1){ctx.fillStyle='#24425e68';ctx.fillRect(0,0,w,h);}
    }else{
      if(s.night){ctx.fillStyle='#12174c29';ctx.fillRect(0,0,w,h);}
      if(s.weather===3){
        for(let i=0;i<4;i++){
          const y=h*(.16+.22*i)+16*Math.sin(t+i),g=ctx.createLinearGradient(0,y-65,0,y+65);
          g.addColorStop(0,'#d6edff00');g.addColorStop(.5,'#d6edff47');g.addColorStop(1,'#d6edff00');
          ctx.fillStyle=g;ctx.fillRect(0,y-65,w,130);
        }
      }
      if(s.weather===1||s.weather===2){
        const rain=s.weather===1;
        ctx.strokeStyle=rain?'#bdeaff74':'#c5ffdf91';ctx.lineWidth=1.45;ctx.beginPath();
        for(let i=0;i<(quiet?18:rain?105:26);i++){
          const x=(i*389.3+t*(rain?103:210+i*3))%w,y=(i*i*3.72+t*(rain?450+i%8*23:16))%h;
          ctx.moveTo(x,y);
          if(rain)ctx.lineTo(x-3,y-14);
          else ctx.quadraticCurveTo(x+18,y-10,x+38,y-5);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }
};
