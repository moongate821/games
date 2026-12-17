'use strict';
// 道順は Road が管理。地図では節と節の間の合流点を共有する。
const RoadView={
  map(id,st,plan,msg){
    const end=st.step>=plan.length;
    const title=BATTLES[id].name.split('　').pop();
    Game.page('road',chapterName(id)+'　／　道中',title+'へ',
      '<div class="itinerary"><div class="roadStatus"><span></span><b>銀貨 '+Game.state.gold+' 枚</b></div>'+
      '<div class="atlas"><canvas width="1440" height="900" aria-hidden="true"></canvas></div></div>');
    const host=scene.querySelector('.atlas');
    scene.querySelector('.roadStatus span').textContent=end?'戦場に到着':'第'+(st.step+1)+'節　どちらの道を行く？';
    if(msg){
      const note=document.createElement('p');note.className='roadMsg';note.textContent=msg;
      scene.querySelector('.roadStatus').before(note);
    }
    this.land(host.querySelector('canvas'),id,st,plan);
    function pin(label,x,y,kind,fn){
      const el=fn?action(label,fn,host):document.createElement('span');
      if(!fn){el.textContent=label;host.append(el);}
      el.className='pin '+kind;el.style.left=x+'%';el.style.top=y+'%';
      return el;
    }
    pin('城塞都市ヴァル',50,94,'port');
    plan.forEach((pair,i)=>pair.forEach((key,j)=>{
      const node=ROAD_NODES[key],active=i===st.step,passed=i<st.step&&st.picks[i]===key;
      const label=node.mark+' '+node.name;
      const el=pin(label,j?74:26,50+(1-i)*27,active?'current':passed?'passed':i<st.step?'unused':'future',
        active?()=>Road.choose(key):null);
      el.setAttribute('aria-label','第'+(i+1)+'節 '+label+(passed?' 通過済み':active?'の道を行く':''));
    }));
    pin('⚑ '+title,50,6,'port');
    if(end)action('戦場へ向かう',()=>Road.finish());
    action('街に戻る',()=>Game.backToCity());
  },
  land(canvas,id,st,plan){
    const c=canvas.getContext('2d'),r=Road.rng('land:'+id);
    c.scale(2,2);
    const paper=c.createRadialGradient(365,190,60,360,225,441);
    paper.addColorStop(0,'#f7e7b9');paper.addColorStop(.75,'#e3c58b');paper.addColorStop(1,'#967349');
    c.fillStyle=paper;c.fillRect(0,0,720,450);
    function line(path,color,width,fill){
      const shape=new Path2D(path);
      if(fill){c.fillStyle=fill;c.fill(shape);}
      c.strokeStyle=color;c.lineWidth=width;c.stroke(shape);
    }
    // 沿岸の等深線、山脈の陰影、樹林。戦場ごとに同じ位置に描く。
    const river='M 557 -9 C 764 90 490 163 644 261 S 559 347 521 462';
    line(river,'#687a704d',34);line(river,'#416b71',21);line(river,'#83acaa',18);
    line(river,'#e6e6c688',2);
    for(let i=0;i<56;i++){
      c.save();c.translate(i%2?20+r()*98:625+r()*96,8+i*8);
      const scale=.4+r()*.9;c.scale(scale,scale);
      line('M-31 6 L-12 -11 L0 -30 L13 -8 L29 6','#735938',1.5,'#d4ba87');
      line('M0 -29 L-5 -10 L3 -13 L0 3 L26 5 Z','#856944',.7,'#aa865d');
      line('M-8 -16 L0 -29 L9 -14 L1 -19 L-2 -15 Z','#816344',.6,'#fff1c8');
      c.restore();
    }
    for(let i=0;i<185;i++){
      const x=r()*720,y=r()*450;
      if(Math.abs(x-360)<70||Math.abs(x-360)>230)continue;
      c.save();c.translate(x,y);
      line('M0 0 V-5 M-6 -4 L0 -18 L6 -4 Z','#43583e',1,'#728059a1');c.restore();
    }
    for(let i=0;i<26000;i++){
      c.fillStyle=i%2?'#794a1914':'#fffad51f';c.fillRect(r()*720,r()*450,1,1);
    }
    for(const [i,pair] of plan.entries()){
      const y=225+(1-i)*121.5;
      pair.forEach((key,j)=>{
        const x=j?533:187,chosen=i<st.step&&st.picks[i]===key;
        const path='M360 '+(y+60.75)+' C340 '+(y+41)+' '+x+' '+(y+62)+' '+x+' '+y+
          ' S360 '+(y-32)+' 360 '+(y-60.75);
        line(path,'#f7e6b6',8);
        c.setLineDash(i<st.step&&chosen?[]:[6,4]);
        line(path,chosen?'#205b58':i===st.step?'#9c3c1b':'#81634299',chosen?6:4);
        c.setLineDash([]);
      });
    }
    for(let i=0;i<=3;i++){
      c.beginPath();c.arc(360,407.25-121.5*i,i===st.step?10:5,0,Math.PI*2);
      c.fillStyle=i===st.step?'#982d19':'#563f2c';c.fill();
      c.strokeStyle='#fff2bd';c.lineWidth=2;c.stroke();
    }
  },
  result(map,win,lines,ups){
    Game.page('result','道中　／　'+map,win?'勝利':'敗北',
      '<section class="sheet spoils"><h2>'+(win?'手に入れた物':'撤退の損失')+'</h2><ul></ul></section>');
    const host=scene.querySelector('.spoils');
    for(const text of lines){
      const row=document.createElement('li');row.textContent=text;host.querySelector('ul').append(row);
    }
    if(win&&typeof Companions!=='undefined'){
      const available=Companions.beasts.filter(t=>Companions.canJoin(t)&&
        S.units.some(u=>u.team==='enemy'&&!u.alive&&u.mat===t.mat));
      if(available.length){
        const hint=document.createElement('p');
        hint.textContent='◆ 街の「魔物の宿」で仲間にできます　'+available.map(t=>t.name).join('・');
        host.append(hint);
      }
    }
    if(ups.length){
      const note=document.createElement('p');note.textContent=ups.join('、')+'のLvが上がった！';host.append(note);
    }
  }
};
