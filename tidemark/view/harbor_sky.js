// 潮位記　月の出の港。建物と山影は初回だけ描き、海面は水平な短冊に分けて反射を揺らす。
(()=>{
 const canvas=document.createElement('canvas')
 canvas.width=640;canvas.height=360
 const g=canvas.getContext('2d'),lights=[],gold='#ffd580',dark='#0c1c2d'
 let seed=1741
 const r=n=>Math.floor((seed=seed*16807%2147483647)*n/2147483647)
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)}
 function oval(x,y,w,h,c){
  for(let j=-h;j<=h;j++){const d=Math.round(w*Math.sqrt(1-j*j/(h*h)));rect(x-d,y+j,2*d+1,1,c)}
 }
 function haze(ctx,x,y,R,c){
  const f=ctx.createRadialGradient(x,y,0,x,y,R)
  f.addColorStop(0,c);f.addColorStop(1,'rgba(255,189,94,0)')
  ctx.fillStyle=f;ctx.fillRect(x-R,y-R,2*R,2*R)
 }
 const bg=g.createLinearGradient(0,0,0,360)
 for(const [a,c] of [[0,'#08132e'],[.32,'#12436a'],[.47,'#457d93'],[.575,'#ffad7c'],[.59,'#45829a'],[.83,'#0b455a'],[1,'#081f35']])bg.addColorStop(a,c)
 rect(0,0,640,360,bg)
 for(let i=0;i<188;i++){
  let x=r(640),y=r(142)
  if(x>180&&x<460&&y>47)continue
  rect(x,y,1,1,r(2)?'#fff4caaf':'#c1f3ff69')
  if(!r(12)){rect(x-2,y,5,1,'#b6ffff80');rect(x,y-2,1,5,'#b6ffff85')}
 }
 haze(g,495,88,103,'#ffba7266');oval(495,88,29,29,'#ffe1a0');oval(495,87,28,28,'#fff3ce')
 for(let i=0;i<58;i++){
  let x=r(674)-48,y=85+r(86)
  if(x>133&&x<440&&y<144)continue
  let w=11+r(86)
  rect(x,y,w,1,'#ffd7b54a');rect(x+9,y-2,w*.65,2,'#ffccc324')
 }
 for(let i=0;i<3;i++){
  let v=0
  for(let x=0;x<640;x++){
   v=v*.94+r(3)-1
   let y=161+i*16+Math.sin(x*.029+i*3)*10+Math.sin(x*.073+4*i)*4+v-Math.abs(320-x)*.08
   rect(x,y,1,210-y,['#40637e','#305474','#1d3e5a'][i])
  }
 }
 for(let i=0;i<138;i++){
  let x=r(640),y=185+r(16),w=5+r(16)
  rect(x,y,w,211-y,'#18374d')
  for(let j=0;j<4;j++)rect(x-j,y-j,w+2*j,1,'#1c364a')
  if(r(3))rect(x+2,y+3,2+r(3),2,r(2)?'#f4b578':'#f58755')
 }
 function house(x,y,w,h,tiers){
  rect(x,y,w,h,dark);rect(x+3,y,w-6,h,'#573340')
  for(let u=4;u<w-6;u+=9){
   rect(x+u,y,2,h,'#152438')
   for(let v=6;v<h-7;v+=16){
    if(!r(3))continue
    rect(x+u+2,y+v,6,9,'#c35539');rect(x+u+2,y+v,5,6,gold)
    rect(x+u+4,y+v,1,9,'#7b3931');rect(x+u+2,y+v+4,6,1,'#7b3931')
   }
  }
  for(let j=0;j<tiers;j++){
   const X=x+w/2,W=w/2+10-j*5,Y=y-j*19
   if(j){rect(X-W+9,Y,2*W-18,17,dark);for(let u=-W+14;u<W-12;u+=6)rect(X+u,Y+6,3,7,'#ed9551')}
   for(let u=-W;u<=W;u++){
    const a=Math.abs(u/W),v=Y+Math.round(3-9*a**6),top=Y-Math.round(14*(1-a)+7*a**6)
    rect(X+u,top,1,v-top+4,dark)
    rect(X+u,top,1,v-top,u%4?'#19324b':'#34526a');rect(X+u,top,1,1,'#62929c')
    rect(X+u,v,1,1,'#bc7e55')
   }
  }
  if(tiers>1){rect(x+w/2-1,y-19*tiers-18,3,25,dark);oval(x+w/2,y-19*tiers-16,2,3,gold)}
 }
 for(let [x,y,w,h,n] of [[0,151,51,66,1],[53,161,44,55,1],[128,165,40,47,1],[84,126,44,90,3],[173,185,45,27,1],[570,147,60,70,2],[521,169,46,46,1],[469,189,42,25,1]])house(x,y,w,h,n)
 for(let x=0;x<640;x++)if(x<228||x>459){
  rect(x,209,1,5,dark);if(x%21===0){rect(x,200,4,20,dark);rect(x,199,4,2,gold)}
 }
 // 港の太鼓橋
 for(let x=173;x<470;x++){
  const y=185+Math.round(24*((x-322)/149)**2)
  rect(x,y,1,6,dark);rect(x,y-7,1,2,'#7a3d38');rect(x,y-8,1,1,'#ffbe77')
  if(x%10===0)rect(x,y-9,2,10,dark)
  if(x%47===0){rect(x,y+2,5,218-y,dark);rect(x,y-18,2,19,dark);lights.push([x+1,y-15,3])}
 }
 for(let x of [21,59,138,171,485,557,611])lights.push([x,190,4])
 for(let [x,y,w] of lights){haze(g,x,y,22,'#ff9f40ad');oval(x,y,w,w+2,'#ff8038');rect(x-1,y-w,3,2*w,gold)}
 // 近景の梁、房付き提灯と塩風に揺れる枝
 for(let side of [0,1]){
  g.save()
  if(side){g.translate(640,0);g.scale(-1,1)}
  rect(0,0,18,360,'#071723');rect(16,0,2,360,'#784438')
  for(let x=0;x<160;x++){
   let y=Math.round(33-x*.29+5*Math.sin(x/53))
   rect(x,y,1,Math.max(1,13-x*.09),dark)
   if(!r(4)){
    for(let i=0;i<9;i++){
     let a=x+r(31)-16,v=y+r(38)-24
     oval(a,v,3+r(7),2+r(4),['#0a2335','#103242','#135455','#216456'][r(4)])
     if(!r(5))rect(a,v,3,2,'#f49459')
    }
   }
  }
  for(let [x,y,w] of [[39,side?105:88,11],[69,side?62:54,6]]){
   rect(x-1,15,2,y-19,dark);rect(x-1,y+w,3,24,'#a83b28')
   oval(x,y,w+2,w+9,dark);oval(x,y,w,w+6,'#dd4726');oval(x,y,w-3,w+5,'#ff9435')
   rect(x-2,y-w-4,4,2*w+9,'#ffdd78')
   for(let j=-w;j<=w;j+=5)rect(x-w,y+j,w*2+1,1,'#9d361c9a')
   for(let j of [-1,1])rect(x-w+2,y+j*(w+5)-1,2*w-3,3,dark)
  }
  g.restore()
 }
 const reflection=document.createElement('canvas')
 reflection.width=640;reflection.height=216
 reflection.getContext('2d').drawImage(canvas,0,0)
 for(let i=0;i<2;i++){
  rect(188+i*154,112,111,1,'#edb773')
  oval(185+i*270,112,2,2,gold)
 }
 for(let j=0;j<3;j++)oval(308+12*j,112,2,2,gold)
 TG.harborSky=(ctx,t)=>{
  ctx.drawImage(canvas,0,0)
  ctx.save();ctx.globalAlpha=.45
  for(let y=216;y<360;y+=2){
   let d=y-216,x=Math.round((2+d*.05)*Math.sin(t*2+y*3)+2*Math.sin(t+y*.2))
   ctx.drawImage(reflection,19,211-Math.floor(.79*d),602,2,19+x,y,602,2)
  }
  ctx.globalAlpha=1
  for(let i=0;i<620;i++){
   let y=216+(i*53)%144,x=22+(i*137)%590+Math.round(5*Math.sin(t+i))
   ctx.fillStyle=Math.abs(x-495)<13+(y-216)*.4?'#ffe3a7a6':i%3?'#64c1c83d':'#071c3e73'
   ctx.fillRect(x,y,2+i%12,1)
  }
  for(let x of [39,601])haze(ctx,x,x===39?88:105,58+3*Math.sin(t*2+x),'#ff943d69')
  ctx.restore()
 }
})()
