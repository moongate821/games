'use strict';
// 召喚の演出。イラストは画面に固定し、対象位置の魔法陣は戦場の拡縮・回転に追従する。
const Invocation={
  beasts:new Image(),evolved:new Image(),portraits:new Image(),
  color(sk){return sk.eclipse?'#ff5a65':sk.ultimate?'#f8da76':Pacts.find(sk.summon?.id)?.color;},
  chime(s,short=false){
    const base=s.tone,key='pact_'+s.id+(short?'_short':'');
    const notes=s.id==='eclipse'?[2,1.5,1.06,1,.5]:[1,2,3,4,6];
    const pace=(short?.06:.15)/Game.state.options.battleSpeed;
    SFX.sounds[key]=notes.map((ratio,i)=>({wave:i===0?'triangle':'sine',f:base*ratio,to:base*ratio*(i===0?.75:1.006),
      at:i*pace,dur:pace*6,vol:i===0?.58:.21}));
    Sfx.play(key);
  },
  sound(sk){
    if(sk.eclipse)this.chime({id:'eclipse',tone:90},true);
    else if(sk.ultimate)this.chime({id:'astral',tone:294},true);
    else if(sk.summon)this.chime(Pacts.find(sk.summon.id),Game.state.options.effects!=='full'||sk.shortCast);
  },
  cell(c,img,i,x,y,size,rows){
    if(!img.naturalWidth)return;
    const w=img.naturalWidth/3,h=img.naturalHeight/rows;
    // 進化絵は上下の境界が列ごとに異なる。
    const split=img===this.evolved?[481,497,485][i%3]*img.naturalHeight/1024:h;
    const top=img===this.evolved?(i<3?0:split):Math.floor(i/3)*h;
    const height=img===this.evolved?(i<3?split:img.naturalHeight-split):h;
    const scale=Math.min(size/w,size/height);
    c.drawImage(img,i%3*w+2,top+2,w-4,height-4,x+(size-w*scale)/2,y+(size-height*scale)/2,w*scale,height*scale);
  },
  grand(c,a,b,p,color){
    const q=Math.sin(Math.PI*p);
    for(let i=0;i<3;i++){
      c.save();c.globalAlpha*=.75;
      c.translate(a,b-12-i*55*q);
      if(i===1)c.scale(-1,1);
      Sigil.ring(c,0,0,(170-i*20)*(.6+.5*q),p*(1+i*.35),i===1?'#fff4c6':color,'none');
      c.restore();
    }
    c.save();c.globalAlpha*=q*.7;c.lineWidth=1.5;c.strokeStyle=color;
    for(let i=0;i<12;i++){
      const theta=i*Math.PI/6+p*2;
      c.beginPath();c.moveTo(a+Math.cos(theta)*155,b+Math.sin(theta)*76);
      c.lineTo(a+Math.cos(theta)*115,b+Math.sin(theta)*55-130*q);c.stroke();
    }
    c.restore();
  },
  cut(c,sk,p){
    if(Game.state.options.effects==='min'||!(sk.summon||sk.eclipse||sk.ultimate)||p>.84)return;
    const s=Pacts.find(sk.summon?.id),color=this.color(sk),i=s?SPIRITS.indexOf(s):sk.eclipse?6:7;
    const w=c.canvas.width,h=c.canvas.height;
    const q=Math.min(1,p*7,(.84-p)*5);
    c.save();c.resetTransform();c.globalAlpha=q;
    const cx=w/2,cy=h*.49;
    const veil=c.createLinearGradient(0,0,w,0);
    veil.addColorStop(0,'#050914e6');veil.addColorStop(.5,'#071324b8');veil.addColorStop(1,'#050914e6');
    c.fillStyle=veil;c.fillRect(0,h*.19,w,h*.58);
    c.strokeStyle=color;c.lineWidth=1;
    for(const y of [h*.19,h*.77]){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
    c.save();c.beginPath();c.moveTo(0,h*.19);c.lineTo(w*.31,h*.19);c.lineTo(w*.2,h*.77);c.lineTo(0,h*.77);c.clip();
    this.cell(c,this.portraits,sk.eclipse?8:sk.ultimate?7:i,-w*.07+p*16,h*.16,h*.65,3);c.restore();
    c.fillStyle=color;c.font='bold 15px "Yu Mincho",serif';
    c.textAlign='right';c.fillText(sk.eclipse?'禁　術':sk.ultimate?'最上級魔法':s.element+'の精霊　'+s.name,w-24,h*.38);
    c.fillStyle='#fff6d8';c.font='bold 24px "Yu Mincho",serif';
    c.fillText(sk.name,w-24,h*.49,w*.27);
    c.font='15px "Yu Gothic UI",sans-serif';c.fillStyle=color;
    c.fillText(sk.eclipse?'蝕海の契約':sk.ultimate?'天秤術　奥義':sk.bond===3?'契約獣　進化':'契 約 獣',w-24,h*.59);
    const size=Math.min(h*.69,w*.41)*(.88+.12*q);
    c.translate(cx,cy);
    Sigil.ring(c,0,size*.4,size*.58,p,color,sk.element);
    c.shadowBlur=20;c.shadowColor=color;
    if(s&&this.beasts.naturalWidth){
      this.cell(c,sk.bond===3&&this.evolved.naturalWidth?this.evolved:this.beasts,i,-size/2,-size/2,size,2);
    }else if(s){c.translate(0,100);Sigil.beast(c,s.id,p,color);}
    else{
      if(sk.ultimate)this.grand(c,0,58,p,color);
      c.rotate(sk.ultimate?p*.85:0);
      c.beginPath();c.arc(0,0,size*.42,0,Math.PI*2);c.stroke();c.clip();
      this.cell(c,this.portraits,i,-size*.45,-size*.45,size*.9,3);
    }
    c.restore();
  }
};
Invocation.evolved.src='assets/summons/evolved.png';
Invocation.beasts.src='assets/summons/contracts.png';
Invocation.portraits.src='assets/summons/spirits.png';
Bus.on('skill',({skill})=>Invocation.sound(skill));
