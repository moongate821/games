// 盤面の細線と見出しは論理座標で描き、入力のマスとは独立させる。
(function(E){
  const palette=['','#816041','#3e8a94','#68568c','#996747','#517399'];
  let backdrop,chapter;
  function sky(ctx,s){
    if(!backdrop || chapter!==s.chapter){
      chapter=s.chapter;
      backdrop=document.createElement('canvas');backdrop.width=960;backdrop.height=540;
      const g=backdrop.getContext('2d');g.scale(2,2);
      const col=palette[chapter]||palette[1];
      const grad=g.createRadialGradient(240,110,20,240,110,270);
      grad.addColorStop(0,col);grad.addColorStop(.48,'#19242d');grad.addColorStop(1,'#050a10');
      g.fillStyle=grad;g.fillRect(0,0,480,270);
      g.fillStyle='#0710188f';g.fillRect(0,0,480,270);
      g.translate(240,112);
      g.strokeStyle='#d7bd8140';g.lineWidth=.4;
      for(const r of [90,96,118,142,145,205,210]){
        g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();
      }
      for(let i=0;i<120;i++){
        g.rotate(Math.PI/60);g.beginPath();g.moveTo(145,0);g.lineTo(i%10?i%5?147:150:155,0);g.stroke();
        if(i%15===0){
          g.beginPath();g.moveTo(190,0);g.lineTo(205,-5);g.lineTo(219,0);g.lineTo(205,5);g.closePath();g.stroke();
        }
      }
      for(let i=1;i<330;i++){
        g.fillStyle=i%9?'#b3cfc928':'#f8dca462';g.fillRect((i*97.27)%480-240,(i*i*19.87)%224-112,i%9?.6:1,1);
      }
    }
    ctx.drawImage(backdrop,0,0,480,270);
  }
  function panel(g,x,y,w,h,col='#101d25ed'){
    g.fillStyle=col;g.fillRect(x,y,w,h);
    g.lineWidth=.6;g.strokeStyle='#bea37070';g.strokeRect(x+.4,y+.4,w-.8,h-.8);
  }
  function label(g,str,x,y,size=9,col='#e6d7b6',width=460,align='left'){
    g.fillStyle=col;g.font='600 '+size+'px '+E.FONT;g.textAlign=align;g.fillText(str,x,y,width);
  }
  function vital(g,x,u,color,enemy){
    const value=Math.max(0,u.hp)+' / '+u.hpMax;
    label(g,enemy?u.name:'レン',x,12,10,'#f3dfb8',120);
    label(g,value,x+180,12,10,color,60,'right');
    g.fillStyle='#354049';g.fillRect(x,16,180,4);
    g.fillStyle=color;g.fillRect(x,16,Math.max(0,180*u.hp/u.hpMax),4);
    g.fillStyle='#08121c';for(const k of (enemy?[.33,.66]:[.25,.5,.75]))g.fillRect(x+180*k,16,1,4);
  }
  function duel(g,v){
    const s=v.S,d=s.duel,b=E.getUnit(s,d.boss),p=s.player;
    if(!b)return;
    g.save();
    panel(g,0,0,480,24);
    vital(g,7,p,'#83d8c7');vital(g,293,b,'#ff8979',true);
    label(g,'ROUND   '+d.round,240,11,10,'#efd698',91,'center');
    label(g,'第 '+(d.phase+1)+' 段階',240,20,7,'#b6cdd3',85,'center');
    const key=JSON.stringify([s.turn,d.round,p.x,p.y,p.hp,p.hand,d.energy,p.status,d.intent,E.F.terrain(s.floor,p.x,p.y),b.status,b.hp]);
    if(v.expKey!==key){v.expKey=key;v.expVal=E.duelExpect(s);v.guardVal=p.hand.includes('c03')&&v.expVal>0?E.duelExpect(s,p.hand.indexOf('c03')):null;}
    const n=v.expVal, lethal=n!=null&&n>=p.hp;
    panel(g,0,24,480,17,'#081118ee');
    const wk=E.input.device==='pad'?'R3':E.input.device==='touch'?'待つ':'Q';
    label(g,'灯 '+d.energy+'/3　'+(d.freeStep?'移動 0灯':'移動 1灯')+'　'+wk+' 終了',7,36,9,'#e9cb90',122);
    label(g,'次　'+(d.intent?.name||'—'),139,36,9,'#ffb296',202);
    label(g,n==null?'予測なし':n===0?'待機　被害なし':lethal?'待機 −'+n+'　致命傷':'待機 −'+n+'　残り '+(p.hp-n),472,36,9,lethal?'#ff685d':n?'#ffc5ab':'#a3e4ce',128,'right');
    const tags=b.status.map(t=>t.id==='ward'&&b.data==='b4'?'杭で防御':(E.STATUS_NAME[t.id]||t.id)+(t.turns>0?' '+t.turns:''));
    if(d.bossData==='b4')tags.push('傾き '+(d.tilt>0?'→':'←'));
    if(d.intent?.key==='pillar')tags.push('水から離れる');
    if(d.intent?.key==='storm'&&E.F.terrain(s.floor,p.x,p.y)==='water')tags.push('水上で雷雨 ×2');
    if(v.guardVal!=null&&n>0&&!E.hasStatus(p,'guard'))tags.unshift(v.guardVal>=p.hp?'構えても致命傷':'構えで残り '+(p.hp-v.guardVal));
    const dx=b.x-p.x,dy=b.y-p.y;
    const dir=(dy<0?'上':dy>0?'下':'')+(dx<0?'左':dx>0?'右':'');
    tags.unshift('主は'+dir+' '+Math.max(Math.abs(dx),Math.abs(dy))+'マス');
    const left=E.rageLeft?.(s)??99;
    if(s.stageFalls)tags.push('加護　猛り'+2*s.stageFalls+'R延期');
    if(left<99)tags.push(left<=0?'猛り発動':'猛りまで '+left+'R');
    if(s.difficulty==='normal'&&(s.cycle||1)===1 && !d.usedMedicine && s.inv.items.i01>0)
      tags.push('薬 1回・灯1'+(E.input.device==='key'?' I':''));
    tags.slice(0,6).forEach((tag,i)=>{
      panel(g,390,46+i*15,85,14,'#07141bec');
      label(g,tag,432,56+i*15,8.5,i?'#cad6ce':'#efcc90',80,'center');
    });
    g.restore();
  }
  function log(g,v){
    const duel=!!v.S.duel&&!v.S.duel.done, width=duel?106:181;
    const rows=[];
    g.save();g.textAlign='left';g.textBaseline='alphabetic';g.font='9px '+E.FONT;
    for(const l of v.log){
      if(l.t>=6500)continue;
      let line='';
      for(const c of l.text){
        if(g.measureText(line+c).width>width){rows.push([line,l]);line='';}
        line+=c;
      }
      if(line)rows.push([line,l]);
    }
    let y=duel?47:22;
    for(const [t,l] of rows.slice(duel?-7:-5)){
      const w=g.measureText(t).width;
      g.globalAlpha=Math.min(1,(6500-l.t)/1500);
      g.fillStyle='#071017db';g.fillRect(5,y,w+12,13);
      g.fillStyle=l.color;g.fillRect(5,y,1.5,13);
      if(l.color==='#9a9080')g.fillStyle='#c3c8c5';
      g.fillText(t,11,y+10);y+=13;
    }
    g.restore();
  }
  // 任意で表示する道しるべ。方向を示すだけで、移動・戦闘・罠の判定は行わない。
  function guide(v,f,p){
    if(v.chestGuide&&!f.chests.some(c=>!c.opened&&f.seen[c.y*f.w+c.x]))v.chestGuide=false;
    const key=[v.S.turn,p.x,p.y,!!v.chestGuide,f.chests.filter(c=>c.opened).length].join('/');
    if(v.guideFloor===f&&v.guideKey===key)return v.guideText;
    v.guideFloor=f;v.guideKey=key;
    const path=E.walkGuide(f,p,v.chestGuide),dest=v.chestGuide?'宝箱':'階段';
    if(!path)return v.guideText=dest+'　経路なし';
    if(!path.length)return v.guideText=dest+'　到着';
    const parts=[];
    for(let i=0;i<path.length&&parts.length<3;){
      const d=path[i];let j=i+1;
      while(j<path.length&&path[j].name===d.name&&!path[j].slide&&!d.slide)j++;
      parts.push(d.name+(d.slide?'1滑':j-i));i=j;
    }
    return v.guideText=dest+'　'+parts.join(' › ');
  }
  function top(g,v){
    const s=v.S,p=s.player,f=s.floor;
    g.save();panel(g,4,3,198,16);
    label(g,'第'+s.chapter+'章　'+E.CHAPTER_NAME[s.chapter]+'　/　'+(s.duel?'章の主':s.floorNo+'層'),9,14,9,'#ffe1a8',122);
    label(g,E.M1.stageTurns(s)+' 手　◇ '+Object.keys(s.seals||{}).length,196,14,8.5,'#c1d6d7',60,'right');
    if(!s.duel&&f.stairs){
      const y=(s.chapter===4||f.light)?21:3;
      panel(g,206,y,158,16);
      label(g,v.guiding?guide(v,f,p):E.input.device==='touch'?'階段の道しるべを表示':'階段の道しるべ  ［G］',285,y+11,9,'#9ae4d8',150,'center');
    }
    if(s.duel?.done){
      panel(g,206,3,125,16);
      label(g,'中央の階段へ進む',268,14,9,'#f5d690',118,'center');
    }else if(!s.duel&&(s.chapter===4||f.light)){
      const n=s.chapter===4?12-s.turn%12:8-s.turn%8;
      panel(g,206,3,125,16);
      label(g,s.chapter===4?'軋み '+(Math.floor(s.turn/12)%2?'→':'←')+'　あと '+n+' 手':(E.isLit(f,p.x)?'光  −0.1':'影  +0.1')+'　移動まで '+n+' 手',268,14,9,n<3?'#ffa578':'#d5e4db',118,'center');
    }
    g.restore();
  }
  E.hud={sky,top,log,duel,panel,label};
})(window.EG);

