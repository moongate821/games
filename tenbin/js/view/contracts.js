'use strict';
// 天秤術の紋章と契約獣。戦闘と試演で同じ描画関数を使う。
const Sigil={
  colors:{fire:'#ff7a2e',water:'#3fa9ff',wind:'#6fe0a0',none:'#f4d77a',core:'#8a5cff'},
  rank(sk){
    if(sk.summon||sk.eclipse||sk.ultimate)return 4;
    const base=sk.baseSkill||sk;
    if(Object.values(CHARACTERS).some(c=>SKILLS[c.unique?.skill]===base))return 3;
    return sk.area||sk.power>=1.4?2:1;
  },
  ring(c,x,y,r,p,color,elem){
    c.save();c.translate(x,y);c.scale(r/100,r/200);
    c.shadowColor=color;c.shadowBlur=6;c.strokeStyle=color;c.fillStyle=color;
    c.lineWidth=1.6;
    const arc=Math.PI*2*Math.min(1,p*4);
    for(const rad of [100,96,78,73,58,42]){
      c.beginPath();c.arc(0,0,rad,-Math.PI/2,arc-Math.PI/2);c.stroke();
    }
    c.save();c.rotate(p*1.6);
    c.shadowBlur=0;
    for(let i=0;i<36;i++){
      if(i/36<arc/(2*Math.PI)){
        c.beginPath();c.moveTo(-4,-81);c.lineTo(-4,-93);c.lineTo(4,-86-i%6);
        c.lineTo(0,-81);if(i%2)c.lineTo(1,-94);c.stroke();
        c.fillRect(-1,-106,2,i%3?4:9);
      }
      c.rotate(Math.PI/18);
    }
    c.restore();c.save();c.rotate(-p*2.7);
    for(let i=0;i<24;i++){c.fillRect(-4,-72,8,10);c.rotate(Math.PI/12);}
    for(let i=0;i<3;i++){
      c.strokeRect(-41,-41,82,82);c.rotate(Math.PI/6);
    }
    c.restore();c.lineWidth=3;c.strokeStyle='#fff6cc';
    if(elem==='fire')c.stroke(new Path2D('M0 -33L30 18H-30Z M0 -13L10 9H-10Z'));
    else if(elem==='water')for(const rr of [10,20,30]){c.beginPath();c.arc(0,0,rr,0,7);c.stroke();}
    else if(elem==='wind')for(let i=0;i<3;i++){c.rotate(2*Math.PI/3);c.stroke(new Path2D('M0 0Q32 5 16 -28'));}
    else c.stroke(new Path2D('M0 -30V25M-14 25H14M-30 -13H30M-20 -13L-30 10H-10ZM20 -13L10 10H30Z'));
    c.restore();
  },
  beast(c,id,p,color){
    c.save();
    const q=Math.sin(p*Math.PI);
    c.translate(0,-45-64*q);c.scale(.7+.35*q,.7+.35*q);
    c.strokeStyle=color;c.lineWidth=2;c.lineJoin='round';c.shadowColor=color;c.shadowBlur=8;
    const g=c.createLinearGradient(0,-90,0,85);
    g.addColorStop(0,'#faf0bd');g.addColorStop(.26,color);g.addColorStop(.55,'#233345');g.addColorStop(1,'#0a1423');
    function shape(path,fill=g){const a=new Path2D(path);c.fillStyle=fill;c.fill(a);c.stroke(a);}
    function pair(draw){for(const side of [-1,1]){c.save();c.scale(side,1);draw();c.restore();}}
    if(id==='whale'||id==='dragon'){
      c.scale(id==='dragon'?-1:1,1);
      const pts=[];
      for(let i=0;i<32;i++){
        const k=i/31,ang=k*6.5+p*2;
        pts.push([Math.sin(ang)*(100-42*k),68-147*k+Math.cos(ang)*14]);
      }
      for(let i=0;i<pts.length;i++){
        const [x,y]=pts[i];c.save();c.translate(x,y);c.rotate(Math.sin(i*.3+p)*.5);
        c.scale(.1+i/32,.1+i/32);
        shape('M-25 8L-38 -19L-5 -12L20 -21L32 11L0 25Z');
        c.restore();
      }
      c.translate(...pts[31]);
      shape('M-12 7L-73 -40L-32 -30L-51 -64L-6 -29L19 -21L59 8L26 13L42 24L-8 21L-45 34Z');
      shape('M5 -12L25 -3L12 -2Z','#fff');
      if(id==='dragon')pair(()=>shape('M-7 9Q-75 -10 -99 41Q-55 2 -7 14Z','#cbeaff'));
    }else if(id==='bird'){
      pair(()=>{
        c.rotate(-.55*Math.cos(p*6));
        for(let i=0;i<9;i++){
          c.rotate(.101);
          shape('M0 0Q74 -92 '+(167-i*7)+' -123Q135 -35 0 10Z');
        }
      });
      shape('M-8 -30L8 -30L28 16L0 82L-28 16Z');
      shape('M-17 -4L0 -20L17 -4L0 14Z','#fff1bb');
    }else if(id==='gear'){
      shape('M-79 -29L37 -47L90 -12L67 17L-70 18L-109 -6Z');
      for(let i=0;i<4;i++){
        c.save();c.translate((i<2?-49:46)+11*(i%2),0);c.rotate(Math.sin(p*10+i*3)*.3);
        shape('M-15 0L5 0L13 39L25 53L-9 53Z');c.restore();
      }
      shape('M59 -32L85 -70L85 -40L125 -11L104 1L66 -3Z');
      c.save();c.translate(-25,-10);c.rotate(8*p);c.fillStyle=color;
      for(let i=0;i<12;i++){c.fillRect(-6,-42,12,18);c.rotate(Math.PI/6);}
      for(const r of [31,15]){c.beginPath();c.arc(0,0,r,0,7);c.stroke();}c.restore();
    }else{
      const giant=id==='forge';
      shape('M-61 -32L0 -61L61 -32L33 49L0 78L-33 49Z');
      pair(()=>{
        shape('M12 -42L58 -58L79 -17L51 9L20 -9Z');
        shape('M39 4L74 -8L92 40L58 54L46 33Z');
        shape('M7 -12L27 8L9 50Z',color);
      });
      shape('M-25 -79L0 -98L25 -79L18 -35L0 -22L-18 -35Z');
      shape('M-18 -65L0 -59L18 -65L0 -49Z','#ffffd2');
      if(giant){
        c.translate(67,37);c.rotate(.75-2.3*Math.pow(p,4));shape('M-4 28V-110H5V28Z');shape('M-43 -144H43L51 -107L35 -92H-40Z');
      }else{
        c.translate(0,20);c.rotate(.2*Math.sin(p*8));c.lineWidth=4;c.stroke(new Path2D('M-117 0H117M0 -20V45'));
        pair(()=>shape('M99 0L68 52H132L99 0M68 52Q99 90 132 52Z','#594833'));
      }
    }
    c.restore();
  },
  arrow(c,x,y,a,b,t){
    if(t<0||t>1)return;
    const arc=Math.min(48,Math.hypot(a-x,b-y)*.27);
    const height=k=>y-30+(b-y)*k-4*arc*k*(1-k);
    c.save();
    c.shadowBlur=6;c.shadowColor='#ffad32';c.lineCap='round';
    for(let i=0;i<9;i++){
      const k=t-i*.025;
      if(k<0)break;
      c.globalAlpha=(1-i/9)*.85;
      c.strokeStyle='#ffda71';c.lineWidth=2-i*.15;
      c.beginPath();c.moveTo(x+(a-x)*k,height(k));
      const last=Math.max(0,k-.025);
      c.lineTo(x+(a-x)*last,height(last));c.stroke();
    }
    c.globalAlpha=1;
    c.translate(x+(a-x)*t,height(t));
    c.rotate(Math.atan2(b-y-4*arc*(1-2*t),a-x));
    c.fillStyle='#ffebae';c.fillRect(-24,-1,23,2);
    c.fillStyle='#fff';c.fill(new Path2D('M4 0 L-5 -3 L-4 0 L-5 3 Z'));
    c.fillStyle='#f59130';c.fill(new Path2D('M-19 0 L-25 -3 L-29 -3 L-25 0 L-29 3 L-25 3 Z'));
    c.restore();
  },
  paint(c,sk,p,x,y,a,b,mode,points=[]){
    const rank=this.rank(sk),color=Invocation.color(sk)||this.colors[sk.element]||this.colors.none;
    const bright=Math.min(1,p*8,(1-p)*5),wave=Math.sin(p*Math.PI);
    c.save();c.globalAlpha=bright;c.strokeStyle=color;c.fillStyle=color;c.lineWidth=2;
    if(mode==='min'){this.ring(c,x,y,33,p,color,sk.element);c.restore();return;}
    const impact=clamp((p-.44)/.56,0,1);
    if(rank>1){
      c.save();c.fillStyle='#070e1c';c.globalAlpha=wave*(rank===4?.65:.24);c.fillRect(-2000,-2000,5000,5000);c.restore();
      c.translate(Math.sin(impact*70)*rank*(1-impact),Math.sin(impact*92)*rank*(1-impact));
    }
    if(sk.type!=='phys'||rank>1)this.ring(c,x,y,27+rank*9,p,color,sk.element);
    if(rank===4){
      this.ring(c,a,b-28*wave,145+32*wave,p,color,sk.element);
      if(sk.ultimate||sk.eclipse||sk.bond===3)Invocation.grand(c,a,b,p,color);
      if(sk.summon&&p>.14&&p<.86&&!Invocation.beasts.naturalWidth){
        c.save();c.translate(a,b);const t=(p-.14)/.72;c.globalAlpha=Math.min(1,t*5,(1-t)*6);
        this.beast(c,sk.summon.id,t,color);c.restore();
      }
    }else if(rank>1){
      for(let i=0;i<(rank===3?3:1);i++)this.ring(c,a,b-56-i*31,48+rank*8,p+i*.1,color,sk.element);
    }
    c.shadowBlur=10;c.shadowColor=color;c.strokeStyle='#fff6da';
    if(sk.type==='phys'){
      c.lineWidth=4*wave;
      if(sk.melee){
        c.beginPath();c.arc(a,b-22,33,2+p*4,2+p*4+wave*2.8);c.stroke();
      }else if(!reduceMotion.matches&&[SKILLS.shoot,SKILLS.aimed,SKILLS.pin_shot,SKILLS.double_shot,SKILLS.sure_shot].some(s=>s?.name===sk.name)){
        this.arrow(c,x,y,a,b,(p-.09)/.51);
        if(sk.name===SKILLS.double_shot.name)this.arrow(c,x,y,a,b,(p-.31)/.51);
      }else{
        const v=Math.min(1,p*2);
        c.beginPath();c.moveTo(x,y-27);c.lineTo(x+(a-x)*v,y-27+(b-y)*v);c.stroke();
      }
    }
    if(rank>1&&impact){
      c.beginPath();c.ellipse(a,b,impact*rank*41,impact*rank*20,0,0,7);c.stroke();
    }
    if(sk.type==='magic'||sk.type==='heal'){
      const sites=points.length?points:[[a,b]];
      sites.forEach(([sx,sy],i)=>{
        const t=clamp((p-(rank===4?.47:.27)-i*.018)*2.55,0,1);
        if(!t||t===1)return;
        c.save();c.translate(sx,sy);c.globalAlpha=Math.sin(t*Math.PI);c.lineWidth=3;
        if(sk.name===SKILLS.tempest.name&&points.length>1){
          c.globalAlpha*=.36;c.lineWidth=1.6;
        }
        if(sk.element==='fire'){
          const heat=c.createLinearGradient(0,-100,0,0);
          heat.addColorStop(0,'#ff372800');heat.addColorStop(.5,'#ff6529');heat.addColorStop(1,'#fffda9');
          c.fillStyle=heat;
          for(let j=-2;j<=2;j++){
            const h=(82-10*Math.abs(j))*Math.sin(t*Math.PI);
            c.beginPath();c.moveTo(j*8-7,0);
            c.quadraticCurveTo(j*9-14,-h*.4,j*9+Math.cos(t*14+j)*14,-h);
            c.quadraticCurveTo(j*8+16,-h*.25,j*8+7,0);c.fill();
          }
        }else if(sk.element==='water'){
          for(let j=0;j<3;j++){
            const radius=8+((t+j/3)%1)*32;
            c.beginPath();c.ellipse(0,-j*10,radius,radius*.42,0,0,Math.PI*2);
            c.strokeStyle=j===1?'#eaffff':'#53ceff';c.stroke();
          }
        }
        for(let j=0;j<5;j++){
          const h=Math.sin(t*Math.PI)*(44+rank*18+j*5);
          c.beginPath();
          if(sk.element==='wind')c.ellipse(0,-j*h/6,26-j*2,8,0,t*9+j,t*9+j+4);
          else{c.moveTo(j*6-12,0);c.quadraticCurveTo(j*7-28,-h/2,j*4-9,-h);}
          c.strokeStyle=j===2?'#fff':color;c.stroke();
        }c.restore();
      });
    }
    c.shadowBlur=0;
    const count=Math.min(this.remaining,rank*22);
    this.remaining-=count;
    for(let i=0;i<count;i++){
      const theta=i*2.4,dist=(i%13+2)*rank*2.7*impact;
      if(!impact)break;
      c.fillStyle=i%2?color:'#fff4bf';
      c.fillRect(a+Math.sin(theta)*dist,b-20+Math.cos(theta)*dist-impact*60+impact*impact*46,2+i%3,3);
    }
    c.restore();
  }
};
function spectacleTime(sk){
  const mode=Game.state.options.effects;
  return mode==='min'?450:mode==='short'||sk.shortCast?700:sk.eclipse||sk.ultimate?1350:[0,900,1400,1800,2900][Sigil.rank(sk)];
}

// 試演は戦闘状態を作らず、実際と同じ紋章・契約獣を独立したキャンバスで描く。
function previewContracts(first='forge',back=()=>Lab.open()){
  Game.page('contracts','古代の契約　／　演出試演','召喚の試演',
    '<div class="tabs"></div><canvas width="820" height="430" id="review"></canvas><p id="legend"></p>');
  const panel=document.getElementById('review'),c=panel.getContext('2d');
  let sk,start,paused=false,elapsed=0,evolved=false,current;
  const change=action('進化後を試演',()=>{evolved=!evolved;switchTo(current);});
  function switchTo(id){
    current=id;
    const base=SKILLS['summon_'+id]||SKILLS[id];
    sk={...base};
    if(evolved&&sk.summon){
      sk.bond=3;sk.name=Pacts.find(id).evolution;
      sk.desc=id==='gear'?'歯車獣が4手番援護する':'威力＋20％　'+base.desc;
    }
    change.disabled=!sk.summon;
    change.textContent=evolved?'通常の姿を試演':'進化後を試演';
    Invocation.sound(sk);start=performance.now();
    elapsed=paused?spectacleTime(sk)*.47/Game.state.options.battleSpeed:0;
    document.getElementById('legend').textContent=sk.name+(sk.summon?'　基本MP ':'　MP ')+sk.mp+'　WT +'+sk.wt+'　'+sk.desc;
    for(const b of scene.querySelectorAll('.tabs button'))b.disabled=b.textContent===base.name;
  }
  for(const [id,name] of CONTRACTS)action(name,()=>switchTo(id),scene.querySelector('.tabs'));
  for(const id of ['astral_seal','eclipse_call'])action(SKILLS[id].name,()=>switchTo(id),scene.querySelector('.tabs'));
  switchTo(first);
  const button=action('一時停止',()=>{
    paused=!paused;if(!paused)start=performance.now()-elapsed;
    button.textContent=paused?'再生':'一時停止';
  });
  action('戻る',back);
  function frame(now){
    if(!panel.isConnected)return;
    if(!paused)elapsed=Math.max(0,now-start);
    const p=(elapsed*Game.state.options.battleSpeed%spectacleTime(sk))/spectacleTime(sk);
    const bg=c.createRadialGradient(410,230,15,410,230,465);
    bg.addColorStop(0,'#415364');bg.addColorStop(1,'#081523');
    c.fillStyle=bg;c.fillRect(0,0,820,430);
    c.strokeStyle='#d1ba8328';c.lineWidth=1;
    for(let i=-420;i<1250;i+=64){
      c.beginPath();c.moveTo(i,0);c.lineTo(i+860,430);c.moveTo(i,0);c.lineTo(i-860,430);c.stroke();
    }
    Sigil.remaining=300;
    Sigil.paint(c,sk,p,180,350,410,291,Game.state.options.effects);
    Invocation.cut(c,sk,p);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
