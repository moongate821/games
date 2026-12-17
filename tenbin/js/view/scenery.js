'use strict';
// 遠景は戦場を切り替えた時に一度だけ描き、手前の盤と独立させる。
const Scenery={
  themes:{
    'bout-0':'town','bout-1':'forge','bout-2':'night','bout-3':'garden','bout-4':'mine','bout-5':'water',
    'front-0':'falls','front-1':'garden','front-2':'tower',
    'mirror-1':'night','mirror-2':'water',
    'vault-1':'water','vault-2':'gear',
    'P-1':'town','P-2':'falls','1-1':'gorge','1-2':'mine','1-3':'tower','1-4':'town',
    'L-1':'night','L-2':'mine','L-3':'forge','N-1':'tower','N-2':'gear','N-3':'water',
    'C-1':'falls','C-2':'tower','C-3':'garden','3-1':'gorge','3-2':'falls','3-3':'gear'
  },
  theme(id){
    if(id==='spire'&&BATTLES[id]?.scenery)return BATTLES[id].scenery;
    return this.themes[id]||this.themes[id.slice(0,3)]||(id.endsWith('-4')?'library':'falls');
  },
  paint(id){
    if(this.id!==id||!this.layer||this.lastTheme!==this.theme(id)){
      this.lastTheme=this.theme(id);
      this.layer=document.createElement('canvas');
      this.layer.width=900;this.layer.height=600;
      this.build(this.layer.getContext('2d'),this.theme(id),id);
      this.id=id;
    }
    ctx.drawImage(this.layer,0,0,canvas.width,canvas.height);
  },
  build(c,theme,id){
    let seed=73;
    for(const letter of id)seed=seed*31+letter.charCodeAt(0);
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    function poly(color,...points){
      c.fillStyle=color;c.beginPath();
      for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      c.closePath();c.fill();
    }
    function grad(y,h,...colors){
      const g=c.createLinearGradient(0,y,0,y+h);
      colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
      return g;
    }
    function glow(x,y,r,color){
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color);g.addColorStop(1,'transparent');
      rect(x-r,y-r,2*r,2*r,g);
    }
    const night=theme==='night',garden=theme==='garden';
    const inside=['mine','forge','gear','water','library'].includes(theme);
    const fire=theme==='mine'||theme==='forge',books=theme==='library';
    const light=fire?'#ff8745':books?'#ffcb7b':'#95e5e1';
    function house(x,y,w,tower){
      const h=w*(tower?2.5:.68+rand()*.45),top=y-h;
      rect(x,top,w+1,h+95,night?'#485062':'#d3bb94');
      rect(x+w*.43,top,w*.57+1,h+95,night?'#303448':'#84786c');
      rect(x-1,top,w+2,3,'#43384380');
      const roof=garden?'#357875':night?'#392e47':'#934942';
      poly(roof,x-2,top,x+w*.22,top-w*.45,x+w*.77,top-w*(tower?1:.45),x+w+2,top);
      poly(garden?'#68b3a6':night?'#674452':'#dc8658',x-2,top,x+w*.22,top-w*.45,x+w*.46,top);
      for(let j=5;j<h+70;j+=9)for(let i=3;i<w-2;i+=7)
        rect(x+i,top+j,2,4,night&&rand()<.6?'#ffd180':'#352f39aa');
      if(tower){
        rect(x-2,top+13,w+4,3,'#504950');
        rect(x+w*.77,top-w-10,1,12,'#333444');
        poly('#a53d35',x+w*.77,top-w-10,x+w*.77+14,top-w-8,x+w*.77,top-w-4);
      }
    }
    function arches(y,w,h,color){
      for(let x=-w/2;x<960;x+=w){
        c.fillStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h);
        c.lineTo(x+w*.9,y+h);c.arc(x+w/2,y+w*.64,w*.4,0,Math.PI,true);
        c.lineTo(x+w*.1,y+h);c.lineTo(x,y+h);c.fill();
        rect(x-w*.13,y+w*.56,w*.26,5,'#171b2855');
        rect(x-w*.1,y+w*.64,3,h-w*.64,'#ffdda735');
        rect(x,y-4,w,4,'#ffeecc66');
        for(let i=0;i<w;i+=12)rect(x+i,y-10,5,7,color);
      }
    }
    if(!inside){
      rect(0,0,900,600,grad(0,600,...(night?['#1e2343','#786484','#28273f']:['#719da9','#ffdfab','#80b1b0','#345363'])));
      glow(235,48,175,night?'#c3daff77':'#ffe7ad');
      for(let i=0;i<130;i++)rect(rand()*900,rand()*178,night?1:rand()*95,rand()*3,'#fff3d932');
      for(let j=0;j<4;j++){
        const y=76+j*72;
        for(let x=-30;x<920;x+=4){
          const a=y-55*Math.cos(x/78+j*.8)+12*Math.sin(x/13)+rand()*9;
          rect(x,a,5,440,['#77899c88','#566e8599','#395971aa','#25445bcc'][j]);
          if(j>0&&theme!=='gorge'&&rand()<.29)house(x,a+16,10+j*3,rand()<.08);
        }
        rect(0,y-85,900,360,grad(y-85,360,'#aad6df00',night?'#62578499':'#a8d3d4cc'));
      }
      arches(theme==='tower'?78:130,72,330,night?'#34334a':'#586770');
      if(['falls','gorge','garden'].includes(theme)){
        for(const x of [65,95,746,812]){
          for(let i=0;i<55;i++)rect(x+rand()*24,126+rand()*14,1+rand()*3,230+rand()*140,'#c3faf924');
          glow(x,422,112,'#a5f2ffbb');
        }
      }
      rect(0,0,900,600,grad(0,600,'#adc9e41a',night?'#24203999':'#64949d99','#273949'));
      for(let j=0;j<7;j++)for(let x=-35;x<935;x+=24+rand()*10){
        const y=260+j*63+180*Math.sin(x/292)+rand()*28;
        house(x,y,35+rand()*17,j===0&&rand()<.24);
      }
      for(const x of [22,840])house(x,320,42,true);
      rect(0,0,900,600,night?'#12193255':'#283c5466');
      for(let i=0;i<145;i++){
        const x=rand()*900,y=480+Math.sin(x/285)*145+rand()*145;
        const h=rand()*115+55;
        for(let j=0;j<9;j++){
          const w=h*(.023+j*.018),b=y-h+j*h*.09;
          poly(night?'#121929':j<2?'#62795c':'#214343',x-w,b+35,x,b-5,x+w,b+35);
          poly('#101f3266',x,b+35,x,b-5,x+w,b+35);
        }
      }
    }else{
      rect(0,0,900,600,grad(0,600,'#161628',fire?'#873e32':'#416079','#101526'));
      arches(56,98,425,'#252538');
      glow(450,185,380,light+'99');
      for(let x=0;x<900;x+=75){
        rect(x,15,2,165,'#e0ac6d88');glow(x,180,53,light+'bb');rect(x-3,174,6,12,'#fff3ae');
      }
      for(let i=0;i<950;i++)rect(rand()*900,430+rand()*170,rand()*43,1,light+'31');
      for(const x of [0,900]){
        c.save();c.translate(x,0);if(x)c.scale(-1,1);
        if(books){
          for(let j=0;j<15;j++){
            rect(0,j*39,135,39,'#29202b');
            for(let k=0;k<132;k+=6)rect(k,j*39+32,5,-16-rand()*16,['#7c493f','#ac754c','#3d6364'][Math.floor(rand()*3)]);
            rect(0,j*39+33,136,4,'#bb875a');
          }
        }else if(theme==='gear'){
          c.save();c.translate(9,190);
          for(let i=0;i<32;i++){
            c.rotate(Math.PI/16);rect(-10,140,20,28,'#846038');if(i%4===0)rect(-9,0,18,135,'#755339');
          }
          for(const r of [42,132,146]){
            c.strokeStyle='#bb8950';c.lineWidth=10;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
          }
          c.restore();
        }else if(fire){
          for(let j=0;j<80;j++){
            const y=j*8,w=rand()*95+55;
            poly('#292231',0,y-60,w,y,w*.65,y+48,0,y+55);
            poly('#643939',w,y,w*.65,y+48,w*.59,y+18);
          }
          glow(65,470,150,'#ff8038');
        }else for(let j=0;j<45;j++)rect(38+rand()*46,0,2,459,light+'18');
        for(let j=0;j<26;j++)rect(0,j*23,35,22,'#191a2b');
        glow(40,315,100,light+'a0');c.restore();
      }
    }
    for(let i=0;i<12000;i++)rect(rand()*900,rand()*600,2,2,'#ffe1bb0b');
    const shade=c.createRadialGradient(450,280,90,450,280,530);
    shade.addColorStop(0,'#111b2bd6');shade.addColorStop(.65,'#131b3038');shade.addColorStop(1,'#0b0d2094');
    rect(0,0,900,600,shade);
    rect(0,350,900,250,grad(350,250,'#17213900','#101e36a1'));
  }
};
