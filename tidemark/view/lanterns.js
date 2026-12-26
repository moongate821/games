// 葦原の灯籠職人。人物は既存と同じ32×48、灯籠は通行判定に触れない。
(()=>{
 const T=window.TG,L=T.lanterns,ink='#221933',cream='#fff0ae'
 const canvas=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a}
 let g
 function b(x,y,w,h,k){g.fillStyle=k;g.fillRect(Math.round(x),Math.round(y),w,h)}
 function o(x,y,w,h,k){
  for(let i=-h;i<=h;i++){let d=Math.round(w*Math.sqrt(1-i*i/(h*h)));b(x-d,y+i,2*d+1,1,k)}
 }
 function flower(x,y,k){
  for(let i=0;i<5;i++)o(x+3*Math.cos(i*1.257),y+3*Math.sin(i*1.257),2,2,k)
  o(x,y,2,2,'#ffb734');b(x-1,y-1,2,2,cream)
 }
 function glow(x,y,d,k){
  const v=g.createRadialGradient(x,y,0,x,y,d)
  v.addColorStop(0,k+'a0');v.addColorStop(.47,k+'49');v.addColorStop(1,k+'00')
  b(x-d,y-d,d*2,d*2,v)
 }
 function character(dir,smile,portrait){
  const c=canvas(32,48);g=c.getContext('2d')
  if(dir===1){g.translate(32,0);g.scale(-1,1)}
  const X=dir===0?16:18
  o(16,44,12,2,'#10152577')
  o(15,21,11,12,ink);o(9,10,6,6,ink);o(8,9,4,4,'#754050');b(6,6,5,1,'#bc7061')
  for(let s of [-1,1]){
   b(13+s*4,39,6,7,ink);b(14+s*4,42,4,2,'#d59c6f')
   o(16+s*8,34,4,5,ink);o(16+s*8,33,3,4,'#cf543c')
   b(14+s*8,34,4,1,cream);b(15+s*8,37,3,2,'#ffcd96')
  }
  for(let j=0;j<14;j++){
   const w=6+Math.floor(j/5)
   b(16-w,28+j,2*w,1,ink);b(17-w,28+j,2*w-2,1,j===12?cream:'#196772');b(18-w,28+j,2,1,'#4fc1ac')
  }
  for(let j=0;j<6;j++){b(11+j,28+j,3,1,cream);b(19-j,28+j,2,1,'#fffde1')}
  b(9,34,14,4,'#a7363e');b(10,35,12,1,'#f68245');b(15,35,3,2,cream)
  if(dir!==3){
   o(X,22,9,7,'#d3836e');o(X,22,8,6,'#ffdaaa')
   for(let dx of (dir===0?[-5,3]:[-3,4])){
    const u=X+dx
    b(u-1,19,4,1,'#8e5544');b(u-1,25,4,1,'#f5967c')
    if(smile){b(u,22,3,1,ink);b(u-1,23,1,1,ink)}
    else{b(u,21,3,4,ink);b(u+1,23,2,1,'#36776b');b(u+1,21,1,1,'white')}
   }
   b(X,26,smile?3:2,1,'#b14b3a')
  }
  for(let j=-10;j<=10;j++){
   const y=9+Math.round(j*j*.06),v=dir===3?29:j<-7?26:16+Math.floor(Math.abs(j-4)/3)
   b(16+j,y,1,v-y,ink);b(16+j,y+1,1,v-y-2,'#502939');b(16+j,y+2,1,2,'#884959')
   if(j%3)b(16+j,y+3,1,1,'#bb6c58')
  }
  b(5,14,1,13,'#fdb048');b(4,24,3,3,cream)
  flower(7,14,'#ff633d');b(8,10,6,1,'#ffcc6b')
  if(!portrait&&dir!==3){b(24,30,1,9,ink);o(25,39,4,5,ink);o(25,39,3,4,'#ee5a32');b(24,36,3,6,cream);b(22,39,7,1,'#d78954')}
  return c
 }
 const frames=Array.from({length:12},(_,i)=>character(Math.floor(i/3),false,false))
 const faces=[false,true].map(s=>{
  const sprite=character(0,s,true),face=canvas(32,32);g=face.getContext('2d')
  b(0,0,32,32,'#112d42');glow(16,12,23,'#46c5bd');g.drawImage(sprite,0,-2);return face
 })
 const tint=S=>S.flags.lanternColor==='moon'?'#50e8ff':'#ff7742'
 function water(ctx,S,V,cx,cy){
  if(!L.done(S)||V.tideShown===0)return
  g=ctx;g.save();g.translate(-cx,-cy)
  const t=performance.now()/1000,k=tint(S)
  for(let j=0;j<2;j++)for(let i=0;i<12;i++){
   const x=(i*107+t*(j?6:9)+j*39)%1280,y=527+26*j+5*Math.sin(t+i)
   if(S.boat?.map==='ashihara'&&Math.abs(S.boat.x*32+16-x)<60&&Math.abs(S.boat.y*32+16-y)<37)continue
   if(x<cx-18||x>cx+658||x>503&&x<649||Math.abs(V.pl.x*32+16-x)<27&&Math.abs(V.pl.y*32+18-y)<34)continue
   o(x,y+2,12,3,'#13243d8e');glow(x,y-3,29,k);b(x-7,y,15,3,ink)
   for(let s of [-1,1]){o(x+5*s,y-3,4,2,k);o(x+3*s,y-5,2,3,'#ffe4a6')}
   b(x-2,y-9,5,9,k);b(x-1,y-8,3,6,'#fffbd4')
   for(let q=1;q<=3;q++)b(x-4+Math.sin(t+i+q)*3,y+4+q*2,9-q*2,1,k+'b8')
  }
  g.restore()
 }
 function lights(ctx,S,V,cx,cy){
  g=ctx;g.save();g.translate(-cx,-cy)
  const t=performance.now()/850
  if(!L.started(S)||L.count(S)===3&&!L.done(S)){
   const x=L.npc.x*32+16,y=L.npc.y*32-17+2*Math.sin(t*2)
   glow(x,y,14,'#ffae41');o(x,y,5,5,ink);flower(x,y,'#ff8958')
  }
  if(L.started(S))for(const p of L.posts){
   const x=p.x*32+16,y=p.y*32+3,lit=S.flags[p.key],ready=p.tide===V.tideShown
   b(x-1,y+2,2,13,ink)
   glow(x,y,lit?29:ready?23:9,p.color)
   if(lit)flower(x,y,p.color)
   else{
    o(x,y,4,6,ink);o(x,y,3,5,p.color);b(x-1,y-4,2,7,cream)
    if(ready){let v=y-12+2*Math.sin(t*2);b(x-3,v,7,1,cream);b(x,v-3,1,7,cream)}
   }
  }
  if(L.done(S)){
   const k=tint(S)
   for(let y of [483,577]){
    for(let a=0;a<384;a++){
     const x=448+a,v=y+7*Math.abs(Math.sin(a*Math.PI/96))
     if(Math.abs(V.pl.x*32+16-x)<19&&Math.abs(V.pl.y*32+10-v)<30)continue
     b(x,v,1,1,'#704129')
     if(a%96===0){b(x-1,y-10,3,20,ink);b(x,y-10,1,19,cream)}
     // 干潮に見える隠し物 (19,15) のきらめきを空ける。
     if(a%32===16 && !(y===483 && x===624)){
      const big=a%96===48,shade=big?k:S.flags.lanternColor==='moon'?'#90c4ff':'#ffa653'
      glow(x,v,big?33:18,shade);o(x,v+4,big?7:5,big?10:7,ink);o(x,v+4,big?6:4,big?9:6,shade)
      b(x-2,v-1,5,big?11:9,cream);b(x-4,v+4,9,1,'#69343799');b(x-1,v+(big?14:11),2,4,'#f4bc62')
     }
    }
   }
  }
  g.restore()
 }
 T.lanternArt={frames,faces,water,lights}
})()
