// 3章以降の戦闘用ドット絵。ルールは battle.js に任せ、表示中の状態だけを受け取る。
(()=>{
 const T=window.TG,c=document.createElement('canvas')
 c.width=144;c.height=116
 const g=c.getContext('2d'),ink='#111529',gold='#ffca62',shine='#fff5b2',teal='#63f5d6',rust='#98432d'
 const brass=[ink,'#512b32','#98503a','#ce7c3b','#ffbf59','#ffe896'],steel=[ink,'#1a3049','#295668','#488488','#82c4b0','#e6f3cb']
 function b(x,y,w,h,k){g.fillStyle=k;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 function line(x,y,u,v,k,w=1){
  const n=Math.ceil(Math.max(1,Math.abs(u-x),Math.abs(v-y)))
  for(let i=0;i<=n;i++)b(x+(u-x)*i/n,y+(v-y)*i/n,w,w,k)
 }
 function oval(x,y,w,h,k){
  w=Math.round(w);h=Math.max(1,Math.round(h))
  for(let j=-h;j<=h;j++){let a=Math.round(w*Math.sqrt(1-j*j/(h*h)));b(x-a,y+j,2*a+1,1,k)}
 }
 function jewel(x,y,w,h,blue=false){
  const p=blue?['#1f3d70','#187d9e','#32c1c0','#a6fdfb']:['#691935','#b42737','#ff6132','#ffca60']
  for(let j=-h;j<=h;j++){
   const a=Math.round(w*(1-Math.abs(j/h)))
   b(x-a-1,y+j,2*a+3,1,ink)
   b(x-a,y+j,a+1,1,p[j>0?1:3]);b(x,y+j,a+1,1,p[j>0?0:2])
  }
  line(x-w,y,x,y-h,shine);line(x-w,y,x+w,y,'#ffffd678')
 }
 function bar(x,y,w,h,p=brass){
  b(x-1,y-1,w+2,h+2,ink)
  for(let i=0;i<w;i++)b(x+i,y,1,h,p[Math.max(1,5-Math.floor(Math.abs(i-w*.29)*7/w))])
  for(let j of [y,y+h-3]){b(x-1,j,w+2,3,p[1]);b(x,j,w,1,p[4]);b(x+2,j,1,2,shine)}
 }
 function halo(x,y,d,col){
  const f=g.createRadialGradient(x,y,0,x,y,d)
  f.addColorStop(0,col);f.addColorStop(1,col.slice(0,7)+'00')
  b(x-d,y-d,2*d,2*d,f)
 }
 function tube(x,y,u,v){
  for(let [w,k] of [[8,ink],[6,rust],[3,gold],[1,shine]])line(x-w/2,y-w/2,u-w/2,v-w/2,k,w)
  oval(u,v,5,5,ink);oval(u,v,4,4,brass[3]);oval(u,v,2,2,ink);b(u-1,v-2,2,2,gold)
 }
 function cog(x,y,d,t,p){
  oval(x,y,d,d,p[0]);oval(x,y,d-2,d-2,p[3]);oval(x,y,d-4,d-4,p[1]);oval(x,y,d-6,d-6,ink)
  for(let i=0;i<16;i++){
   let a=t+Math.PI*i/8,u=x+Math.cos(a)*d,v=y+Math.sin(a)*d
   b(u-2,v-2,5,5,p[1]);b(u-2,v-2,5,2,p[4]);b(u,v-1,1,1,shine)
   if(i%2===0){line(x,y,u,v,p[2],2);line(x,y,u,v,p[4])}
  }
 }
 function scarf(x,y,t,blue){
  for(let i=0;i<37;i++){
   let X=x-i,Y=y-6*Math.sin(t*3+i/6)-i*.46
   b(X,Y,1,9,ink);b(X,Y+1,1,6,blue?'#35538c':'#ac213e');b(X,Y+1,1,2,blue?'#84dedd':'#ff6670')
   if(i===30||i===33)b(X,Y,1,7,gold)
  }
 }
 function figure(id,x,y,t,out){
  const guard=id==='keibi',spirit=id==='zankyo',assassin=id==='ayame'
  const fr=T.draw.walk[guard?'walk_guard':spirit?'walk_hase':assassin?'walk_ayame':'walk_azami']
  g.save()
  if(spirit){g.globalAlpha*=out?.98:.76;halo(x,y-36,45,'#65e7ffaa')}
  if(assassin)scarf(x-9,y-28,t,false)
  if(!out&&id==='azami'){oval(x,y-34,35,37,'#4ecbea38');for(let i=0;i<28;i++)b(x+33*Math.cos(i),y-34+36*Math.sin(i),2,2,teal)}
  g.drawImage(fr[7],x-32,y-94+Math.round(Math.sin(t*3)),64,96)
  if(guard||spirit){
   bar(x+22,y-63,3,62);jewel(x+23,y-65,3,9,spirit)
   if(guard){bar(x-28,y-(out?28:42),16,25,steel);jewel(x-20,y-(out?15:29),5,8,true)}
   else for(let j=0;j<9;j++)b(x+21,y-59+j*7,5,1,shine)
  }else if(assassin){
   line(x+14,y-24,x+31,y-38,ink,4);line(x+15,y-23,x+32,y-37,'#c6e1ec',2);line(x+16,y-27,x+20,y-21,gold,2)
  }else for(let i=0;i<7;i++){
   let a=t+6.28*i/7,X=x+Math.cos(a)*33,Y=y-35+Math.sin(a)*14
   b(X,Y,7,10,shine);b(X+1,Y+2,4,1,rust);b(X+1,Y+4,4,1,rust)
  }
  g.restore()
 }
 // 2頭身のアヤメ。下、左、右、上の順。
 T.ayameFrames=()=>Array.from({length:12},(_,i)=>{
  const f=document.createElement('canvas');f.width=32;f.height=48
  let d=Math.floor(i/3),step=i%3-1
  g.save();g.clearRect(0,0,144,116)
  if(d===1){g.translate(32,0);g.scale(-1,1)}
  g.translate(0,step?1:0)
  oval(15,21,11,11,ink);oval(9,28,5,7,'#232044')
  for(let s of [-1,1]){b(13+4*s,38,6,7-step*s,ink);b(14+4*s,40,4,2,'#4a536f')}
  for(let j=0;j<13;j++){let w=5+Math.floor(j/4);b(16-w,28+j,2*w,1,ink);b(17-w,28+j,2*w-3,1,'#333459')}
  line(12,29,20,38,'#9396af',2);b(9,34,14,4,'#a12244');b(9,34,14,1,gold)
  for(let s of [-1,1]){line(15+6*s,29,15+9*s,34+step*s,ink,4);b(15+9*s,34+step*s,3,3,'#f3ac86')}
  if(d!==3){
   let X=d===0?16:19
   oval(X,22,8,7,'#d58670');oval(X,22,8,6,'#ffe3b0')

  }
  for(let u=-10;u<=10;u++){
   let Y=10+Math.round(u*u*.05),n=d===3?28:Math.abs(u)>7?28:18+Math.abs(u%4)
   b(15+u,Y,1,n-Y,ink);b(15+u,Y+1,1,3,'#323053');b(15+u,Y+3,1,1,'#5c537d')
  }
  if(d!==3){
   let X=d===0?16:19
   for(let a of (d===0?[-5,3]:[-2,5])){
    b(X+a-1,20,4,1,'#522337');b(X+a,21,3,4,'#351b35');b(X+a,23,2,1,'#bc565a');b(X+a+1,21,1,1,'#fff6ce')
    b(X+a-1,25,3,1,'#f2a475')
   }
   b(X+1,26,2,1,'#a24248')
   for(let j=0;j<8;j++)b(X-9+Math.floor(j/5),19+j,2,1,'#322744')
  }
  oval(8,15,3,3,'#c9384f');b(7,14,2,2,gold);b(8,17,1,7,'#f48a4c')
  b(9,28,15,3,'#cc2d45');line(10,29,2,32+step,'#cc2d45',3)
  b(15,35,3,2,gold);b(13,38,1,3,'#957898');b(19,38,1,3,'#957898')
  g.restore();f.getContext('2d').drawImage(c,0,0);return f
 })
 const ids=new Set(['muro','ayame','nunokage','himori','sekiban','haikan','kamado','keibi','azami','choritsu','shinzo','zankyo'])
 T.enemyPortrait=(ctx,e,p,t,out,flash,attack,fade)=>{
  const id=e.id
  if(!ids.has(id))return false
  g.clearRect(0,0,144,116);g.imageSmoothingEnabled=false
  const x=72,y=105,wave=Math.sin(t*3)*2
  oval(x,y,39,5,'#080d20a8')
  g.save()
  if(attack)g.translate(4,1)
  if(id==='shinzo'){
   const Y=59+wave
   halo(x,Y,59,'#ff503aa6')
   cog(x,Y,42,t*.16,brass);cog(x,Y,33,-t*.23,steel)
   for(let i=0;i<12;i++){
    const a=t*.29+i*Math.PI/6,X=x+Math.cos(a)*47,v=Y+Math.sin(a)*41
    jewel(X,v,3+i%2,6+i%4,i%3===0)
   }
   for(let s of [-1,1]){
    jewel(x+s*17,Y+5,13,26,false);jewel(x+s*21,Y-7,8,17,true)
   }
   jewel(x,Y,19,33+Math.round(wave));jewel(x,Y,11,21,true)
   oval(x,Y,8,10,ink);oval(x,Y,6,8,out?shine:'#ff6a36');oval(x-1,Y-2,3,4,'#fff6b0')
   halo(x,Y,out?34:17,'#ffb537ae')
  }else if(id==='choritsu'||id==='kamado'){
   const fire=id==='kamado',P=fire?brass:steel
   for(let s of [-1,1]){
    bar(x+s*26-6,32,12,51,P);bar(x+s*17-9,84,18,19,brass)
    tube(x+s*23,45,x+s*38,63);tube(x+s*38,63,x+s*35,84)
    if(fire){bar(x+s*25-5,14,11,27,steel);for(let i=0;i<6;i++)oval(x+s*25+Math.sin(t+i)*3,15-(t*15+i*3)%17,4,3,'#eee5d94d')}
   }
   cog(x,60,35,t*.3,P);cog(x,60,27,-t*.45,brass);oval(x,60,20,20,ink)
   if(fire){
    for(let i=-13;i<=13;i++)b(x+i,73-Math.abs(i)*.4,1,-(14+9*Math.sin(i*2+t*5)+3*(e.heat||0)),i%3?'#ff5920':gold)
    halo(x,62,26,'#ff8a21db')
    for(let i=-12;i<=12;i+=6)b(x+i,45,2,31,ink)
    if(out){line(48,34,69,51,teal,2);line(69,51,57,77,teal,2)}
   }else{
    for(let i=0;i<7;i++){let a=t*.6+i*6.283/7;jewel(x+21*Math.cos(a),60+21*Math.sin(a),4,6,!out)}
    jewel(x,60,7,13,out);b(x-28,77-(e.lock||0)*17,56,1,teal)
   }
  }else if(id==='muro'){
   for(let i=0;i<8;i++){let u=x-33+i*9;line(x,70,u,99+Math.sin(i+t)*4,ink,5);line(x,70,u,99+Math.sin(i+t)*4,'#ac785b',3)}
   bar(x-26,43,52,49,steel)
   for(let i=0;i<42;i++){let u=x-23+i*13%46,v=48+i*19%37;oval(u,v,2,2,'#395a50');b(u-1,v-2,2,1,'#e3d999')}
   for(let [X,Y,W] of [[42,46,17],[102,45,15],[72,34,33]]){
    let w=out?W:Math.round(W*.73)
    oval(X,Y,w,7,ink);oval(X,Y,w-1,5,'#ffca72')
    for(let i=0;i<w;i++)b(X-w+i*2,Y-1,1,5,rust)
    for(let j=0;j<w*.65;j++){
     let d=Math.round(Math.sqrt(w*w-j*j*2.25))
     b(X-d,Y-j,d*2,1,j<3?ink:j<6?'#ac3747':j<w*.5?'#db6032':'#ff9540')
     b(X-d,Y-j,3,1,gold)
    }
    for(let a=-1;a<2;a++)oval(X+a*w*.48,Y-w*.34,2,1,shine)
   }
   for(let s of [-1,1]){oval(x+s*9,59,6,out?6:2,ink);b(x+s*9,58,3,2,shine)}
   for(let i=0;i<27;i++)b(24+i*41%97,93-(i*29+t*9)%78,1+i%2,2,shine)
  }else if(id==='himori'||id==='sekiban'){
   const count=id==='himori'?3:1
   for(let i=0;i<count;i++){
    const u=x+(i-(count-1)/2)*(out?34:28),Y=out?88+Math.sin(t*2+i)*5:103
    bar(u-12,Y-61,25,61,steel);bar(u-14,Y-67,29,9)
    b(u-9,Y-55,18,48,ink);b(u-8,Y-54,16,46,'#27475a')
    jewel(u,Y-44,6,10,true)
    for(let n=0;n<18;n++)b(u-6+n%3*5,Y-29+Math.floor(n/3)*3,1+(i+n)%4,1,teal)
   }
   for(let j=0;j<(e.stack||0);j++)bar(x-9,91+j*5,19,5)
  }else if(id==='haikan'){
   let X=x-33,Y=98
   for(let i=0;i<15;i++){let u=x+Math.sin(t*2+i*.48)*23,v=97-i*4;tube(X,Y,u,v);X=u;Y=v}
   bar(X-7,Y-9,26,15,steel);jewel(X+8,Y-3,4,4,out)
  }else if(id==='nunokage'){
   for(let i=0;i<2;i++)for(let j=0;j<(out?21:58);j++){
    let u=x+i*23-20+9*Math.sin(t*3+j*.1+i),v=103-j
    b(u,v,21,1,ink);b(u+1,v,19,1,i?'#41377c':'#ab2341');b(u+3,v,3,1,i?'#527dbe':'#ff6054')
    if(j%14===2)b(u,v,20,1,gold)
   }
  }else{
   if(id==='ayame')for(let i=0;i<(e.decoy||0);i++){g.save();g.globalAlpha=.42;figure(id,x+(i?-39:39),y-5,t+i,out);g.restore()}
   figure(id,x,y,t,out)
   if(id==='zankyo'){
    const phase=e.phase||0, mark=phase===0?e.lock:phase===1?T.ENEMIES[id].weakCycle[e.weakI%3]:0
    for(let j=0;j<3;j++)b(x-36,y-15-15*j,72,2,j===mark?[teal,gold,'#9ac8f0'][phase]:'#d7f5ff35')
   }
  }
  g.restore()
  ctx.save()
  ctx.globalAlpha*=fade*(flash&&Math.floor(t*30)%2?.42:1)
  ctx.imageSmoothingEnabled=false
  // 上端を予告欄の下に収める。足元の座標は変えない。
  const scale=id==='shinzo'?1.75:2
  ctx.drawImage(c,p.x-72*scale,p.y-105*scale,144*scale,116*scale)
  ctx.restore()
  return true
 }
})()
