// 水辺の住人。絵と演出はゲームの乱数や当たり判定に触れない。
(()=>{
 const R=TG.ripples,faces={},sprites={},ink='#241d39',white='#fffae4',gold='#ffcb54'
 let g
 function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)}
 function oval(x,y,w,h,c){
  for(let i=-h;i<=h;i++){const d=Math.round(w*Math.sqrt(1-i*i/(h*h)));box(x-d,y+i,2*d+1,1,c)}
 }
 function bead(x,y,w,h,c){oval(x,y,w,h,ink);oval(x,y,w-1,h-1,c)}
 function star(x,y,c,d=3){box(x-d,y,d*2+1,1,c);box(x,y-d,1,d*2+1,c);box(x-1,y-1,3,3,white)}
 function light(x,y,r,c){
  const a=g.createRadialGradient(x,y,0,x,y,r)
  a.addColorStop(0,c+'cc');a.addColorStop(1,c+'00');box(x-r,y-r,2*r,2*r,a)
 }
 function canvas(size){const a=document.createElement('canvas');a.width=a.height=size;g=a.getContext('2d');return a}
 for(const q of R.quests){
  const k=q.kind,c=q.color,a=canvas(32),shade={crab:'#bc4434',mouse:'#aa683f',cat:'#cc7953',owl:'#236374',frog:'#ae353a',rabbit:'#bd6182',turtle:'#315b9a',whale:'#23799f'}[k]
  for(const s of [-1,1]){
   const x=16+s*8
   bead(x,26,4,3,shade)
   if(k==='crab'){
    bead(x+4*s,13,3,6,c);box(x+4*s-1,7,2,5,ink)
    for(let i=0;i<3;i++)box(x+s*(4-i)-2,19+i*3,4,2,ink)
   }
   if(k==='mouse'){bead(x,10,6,6,shade);oval(x,10,4,4,'#ffad96')}
   if(k==='rabbit'){bead(x-s*3,9,4,9,white);oval(x-s*3,8,2,6,c)}
   if(k==='cat'||k==='owl')for(let j=0;j<10;j++){
    box(x-2+j*(s-1)/2,4+j,4+j,1,ink)
    if(j>1)box(x-1+j*(s-1)/2,4+j,2+j,1,k==='cat'?(s===1?ink:shade):c)
   }
   if(k==='whale')bead(x+s*4,22,3,4,shade)
  }
  if(k==='turtle'){bead(16,15,14,11,shade);oval(16,13,10,8,'#467dbb');star(16,8,gold)}
  bead(16,19,11,k==='turtle'?8:10,shade)
  oval(16,18,9,k==='turtle'?6:8,k==='cat'||k==='rabbit'?white:c)
  oval(16,23,7,4,white)
  if(k==='cat'){oval(11,13,3,3,shade);oval(21,12,3,2,ink)}
  for(const s of [-1,1]){
   const x=16+s*5,y=k==='frog'?13:18
   if(k==='frog'||k==='owl')bead(x,y,5,5,white)
   oval(x,y,2,2,ink);box(x-1,y-1,1,1,white)
   box(x+2*s-1,21,3,1,'#fa8177')
   if(k==='cat'||k==='mouse')box(14+11*s,21,5,1,ink)
  }
  box(15,21,3,1,ink);box(16,22,1,1,ink)
  switch(k){
   case 'frog':box(24,14,6,4,ink);box(27,11,4,5,ink);box(28,12,2,4,gold);bead(16,9,7,3,shade);bead(16,5,2,2,gold);break
   case 'crab':box(15,4,3,7,ink);for(const x of [13,20])bead(x,5,4,3,gold);break
   case 'mouse':for(let j=0;j<8;j++)box(22+j%2*3,10-j,3,2,j%2?gold:white);box(24,5,1,11,gold);break
   case 'whale':for(let s of [-1,1]){bead(16+4*s,4,3,2,c);box(15+s*2,5,2,3,c)}box(15,7,3,4,white);break
   case 'cat':bead(23,26,5,4,c);box(21,24,4,1,white);box(22,26,4,1,shade);break
   case 'owl':case 'rabbit':
    box(9,24,15,7,ink);box(10,25,13,5,white)
    if(k==='owl'){box(16,25,1,5,shade);box(15,20,3,2,gold)}
    else for(let j=0;j<4;j++)box(10+j*2,25+j,13-j*4,1,shade)
  }
  sprites[q.id]=a
  faces[q.name]=canvas(72);g.imageSmoothingEnabled=false
  box(0,0,72,72,c);box(2,2,68,68,ink);light(36,42,36,c)
  g.drawImage(a,4,4,64,64);star(9,12,gold);star(62,52,c)
 }
 function reward(q,n,t){
  const [x,y]=q.at,A=x*32+16,B=y*32+16,c=n===8?gold:'#96faff'
  if(q.kind==='turtle'){
   const pts=n===8?[[0,0],[34,10],[76,-4],[30,-12],[0,0]]:[[0,0],[21,-12],[52,-12],[75,0],[50,11],[20,11],[0,0]]
   g.beginPath()
   for(const [a,b] of pts)g.lineTo(A-120+a,B+b)
   g.strokeStyle=c+'bc';g.stroke()
   for(const [a,b] of pts)star(A-120+a,B+b,c)
   return
  }
  for(let j=0;j<8;j++){
   const u=(t*.18+j*.377)%1,w=Math.sin(t*2+j),h=j%2?c:white
   switch(q.kind){
    case 'crab':{
     const a=18*32+12+(j%4)*34,b=(j<4?9:11)*32-6+Math.round(5*Math.sin((j%4)*Math.PI/3))
     if(j%4!==3)for(let i=0;i<34;i++)box(a+i,b-10+(j%4===0?1:j%4===2?-1:0)*i/8,1,1,'#a97553')
     const col=(j+n)%2?'#ff905b':'#8beefc'
     light(a,b,15,col);box(a,b-11,1,11,ink);bead(a,b,5,5,col);box(a-5,b+3,11,2,ink);box(a-2,b-2,2,3,white);box(a+w*2,b+5,2,8,col);break
    }
    case 'mouse':{
     const a=A-80+j*9,b=B+16+Math.round(4*Math.cos(j*2))
     box(a,b-17,1,18,'#ab803f')
     for(let i=0;i<5;i++)box(a+(i%2?1:-2)+w,b-10-i*3,2,4,i%2?h:c)
     box(a+w*10,b-u*70,2,2,h);break
    }
    case 'cat':{
     const a=32*[4,12,26,34][j%4]+42*Math.sin(t*.7+j),b=32*(j<4?6:7)+10+w*5
     const col=n===8?'#ff5a61':'#6377fd',s=Math.cos(t*.7+j)>0?1:-1
     oval(a,b,6,3,col);box(a+s*3,b-1,2,2,ink);box(a-9*s-2,b+w-3,4,7,col);box(a-2,b-2,3,1,white);break
    }
    case 'owl':{
     const a=12*32+u*270,b=32*(5+j*.8)+8*w
     box(a,b,6,2,h);for(let i=0;i<7;i++){box(a-i,b+i*w,2,2,c);box(a-i,b-i*w,2,1,white)};break
    }
    case 'frog':{
     const a=150+j*18,b=365-u*72
     g.globalAlpha=1-u;for(let i=0;i<32;i++)box(a+Math.cos(i*.2)*u*(n===8?22:12),b+Math.sin(i*.2)*u*6,2,2,h)
     g.globalAlpha=1;break
    }
    case 'rabbit':for(let i=0;i<3;i++)oval(220+((u+i*.31)%1)*230,101+j*9+8*w,2,1,n===8?'#ffadc7':'#95ffd4');break
    case 'whale':for(let i=-1;i<=1;i++){
     const v=(t*.6+i*.3+Math.abs(j-3.5)*.038+1)%1
     const a=A+100*i+(j-3.5)*v*17,b=B-38-300*v*(1-v)+w*4
     oval(a,b,2,3,[c,'#ffabcb',white,'#9af9ff'][j%4]);if(j===4)star(a,b,c)
    }
   }
  }
 }
 function draw(ctx,map,S,tide,cx,cy){
  const q=R.byMap[map.id];if(!q)return
  g=ctx;g.save();g.translate(-cx,-cy)
  const n=R.state(S,q),[x,y,z]=q.at,A=x*32+16,B=y*32+16,t=performance.now()*.001,w=Math.sin(t*3)
  if(R.done(S,q))reward(q,n,t)
  function glint(a,b,active){
   const c=active?gold:'#7eeafa'
   light(a,b,12,c);star(a,b,c,Math.round(4+w));box(a+6,b-5+w,2,2,c)
  }
  if(!n&&z!==tide)glint(A,B,false)
  else{
   light(A,B,22,q.color);oval(A,B+12,12,3,'#12112a95')
   g.drawImage(sprites[q.id],A-16,B-16+Math.round(w*1.5))
   if(!n||R.ready(S,q))glint(A+12,B-12,true)
  }
  if(n&&!R.done(S,q))q.tasks.forEach(([a,b,z],i)=>{
   if(!R.found(S,q,i)&&!R.later(q,S,i))glint(a*32+16,b*32+16,z===tide)
  })
  g.restore()
 }
 TG.rippleArt={faces,draw}
})()
