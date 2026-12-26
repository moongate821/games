// 葦原「潮待ちの庭」（Codex 作・2026-12-22）。写した元：art_requests\work\harbor\harbor.js（中身は変えずに写した）。作者「潮待ちの庭を本編に取り込んでください」で採用。
// 前半＝葦原の地図49マスの書き換え（宿の西の庭・入り江・南岸）と、古いセーブで足場が変わった時の立ち位置の直し（F.safePosition を包む）。
// 後半＝庭・木・舟小屋の暖簾・灯籠の絵（TG.dress.draw と TG.atmos.sky を包む。tests.html では絵の部分は飛ばされる）。
// 読む所：index.html は main.js の直前、tests.html は core/field.js の後。
// 潮位記・葦原「潮待ちの庭」。main.js の直前で一度だけ読み込む。
(()=>{
 const T=window.TG, m=T.MAPS.ashihara
 if(m.harbor)return
 const edits=[]
 function set(x,y,k,base=k){
   edits.push([x,y,m.tiles[y][x],k]);m.tiles[y][x]=k;m.base[y][x]=base
 }
 // 宿の隣は木陰の抜け道。根と石灯籠だけ通行不可。
 for(let y=8;y<=9;y++)for(let x=1;x<=4;x++)if(!(x===1&&y===9||x===3&&y===8))set(x,y,'dirt')
 for(let x=1;x<=4;x++)set(x,11,'dirt')
 const trees=[[1,9,1.12,0],[3,8,.86,0],[4,10,1,1],[1,10,.68,0],[6,11,.71,0],[11,11,.71,1],[15,8,1.05,0],[16,8,.74,0],[0,14,.81,0],[6,19,1.04,0],[9,20,.8,1]]
 const lamps=[[5,11],[11,14],[14,9],[0,12]]
 for(let [x,y] of [...trees,...lamps])set(x,y,'reeds','dirt')
 // 二つの入り江と南岸の窪み。干潮では運河の底とつながる。
 for(let [x,y] of [[8,15],[7,15],[7,14],[8,14],[17,12],[17,13],[16,12],[16,13],[15,13],[15,12],[7,18],[8,18],[9,18],[8,19],[9,19]])set(x,y,'canal')
 for(let [x,y] of [[0,13],[5,12],[6,12],[7,12],[10,12],[11,12],[11,13],[14,8],[13,8]])set(x,y,'stone')
 m.harbor=edits
 // 旧版で通りだった場所のセーブは近くの乾いた足場を優先。
 const F=T.field, safe=F.safePosition
 F.safePosition=function(S){
  const p=S.player
  if(S.map===m.id&&p.lv===1&&!F.levels(m,p.x,p.y,S.tide).includes(1)&&edits.some(([x,y])=>x===p.x&&y===p.y)){
   for(let r=1;r<=4;r++)for(let dx=-r;dx<=r;dx++)for(let dy of new Set([r-Math.abs(dx),Math.abs(dx)-r])){
    let x=p.x+dx,y=p.y+dy
    if(F.levels(m,x,y,S.tide).includes(1)&&!F.personAt(S,x,y)&&!F.boatAt(S,x,y)&&!m.exits[x+','+y]){
     const from=[p.x,p.y];p.x=x;p.y=y;return {from,to:[x,y]}
    }
   }
  }
  return safe.call(this,S)
 }
 if(!T.atmos||!T.dress||!T.draw)return
 let seed=8137
 const rng=()=>((seed=seed*16807%2147483647)/2147483647),R=n=>Math.floor(rng()*n),pick=a=>a[R(a.length)],round=Math.round
 const layer=(w,h)=>{let a=document.createElement('canvas');a.width=w;a.height=h;return a.getContext('2d')}
 const ground=layer(640,736),canopies=[]
 let g=ground
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(round(x),round(y),w,h)}
 function dot(x,y,w,h,c){for(let i=-h;i<=h;i++){let u=round(w*Math.sqrt(1-(i/(h+.25))**2));rect(x-u,y+i,2*u+1,1,c)}}
 function line(x,y,a,b,col,d=1){
  const N=Math.max(1,Math.ceil(Math.hypot(a-x,b-y)))
  for(let i=0;i<=N;i++)rect(x+(a-x)*i/N,y+(b-y)*i/N,d,d,col)
 }
 const ink='#272135',bark='#4a2c27',sap='#9d6236',sand='#e4b26e',sun='#fff6b1',shade='#10253252'
 const palette=[['#112f36','#15433a','#1a5941','#287248','#3b8d49','#65a84a','#94c755','#d0e860'],['#401f32','#692739','#8e3031','#b6402d','#d9582c','#ee8030','#ffac42','#ffdf74']]
 function herb(x,y,flowers){
  let z=pick(['#163f30','#204c38','#3b602c']),h=4+R(6)
  line(x-3,y+1,x+4,y+1,'#19272655')
  for(let j=-1;j<2;j++){let u=x+j*(2+R(3)),v=y-h+R(5);line(x,y,u,v,z,2);line(x,y-1,u,v-1,pick(['#699c42','#58933f','#9fba47','#94bb5a']))}
  if(flowers){let c=pick(['#ffb4ac','#fffad0','#fce168','#f97c79']);rect(x-1,y-h,4,3,'#993f3f');rect(x-2,y-h,4,2,c);rect(x,y-h-2,2,4,c);rect(x,y-h,1,1,'#ffed65')}
 }
 function meadow(x,y,w,h){
  for(let j=0;j<340;j++){
   let a=rng()*6.283,r=Math.sqrt(rng()),px=x+Math.cos(a)*w*r,py=y+Math.sin(a)*h*r
   dot(px,py,3+R(6),2+R(3),pick(r>.78?['#aa9e56','#adab53','#8f9a41']:['#689447','#609346','#719c45','#94ad48']))
  }
  for(let j=0;j<160;j++){
   let a=rng()*6.283,r=Math.sqrt(rng()),px=x+Math.cos(a)*w*r,py=y+Math.sin(a)*h*r
   rect(px,py,2+R(4),1,pick(['#b3c657','#36603d','#4b853b']))
   if(j%3===0)herb(px,py, j%9===0)
  }
 }
 for(let p of [[83,296,72,40],[75,341,76,30],[15,368,17,15],[192,353,23,15],[363,357,19,14],[482,272,43,14],[13,450,15,23],[206,622,28,19],[306,659,27,17]])meadow(...p)
 // 曲がる飛び石
 for(let i=0;i<11;i++){
  let x=78+Math.sin(i*.58)*12,y=250+i*12
  for(let k of [-1,1]){
   let X=x+k*7+R(4),Y=y+R(5),w=5+R(4)
   dot(X,Y,w,5,'#526144');dot(X,Y-2,w,4,pick(['#afab86','#b2ad8c','#c8b389']));rect(X-4,Y-5,7,1,'#e6d09c')
  }
 }
 // 小さな石垣、軒前の植え込み
 for(let i=0;i<23;i++){
  let x=194+i*8;if(x>235&&x<305)continue
  let y=324+R(5);dot(x,y,6,4,'#524337');dot(x-1,y-2,5,3,'#908064');rect(x-4,y-4,5,1,'#d3bc8e');herb(x,y-4,true)
 }
 for(let [tx,ty,s,kind] of trees){
  let X=tx*32+16,Y=ty*32+24,C=palette[kind]
  dot(X+7,Y,29,10,'#18293d45');dot(X+5,Y,18,6,'#13232855')
  for(let j=-1;j<=1;j++){line(X-3,Y-23,X+j*10,Y-3,bark,5);line(X-4,Y-24,X+j*10,Y-3,sap,2)}
  line(X-6,Y-6,X-3,Y-47,ink,11);line(X-5,Y-7,X-2,Y-47,bark,8);line(X-4,Y-7,X-2,Y-47,sap,3)
  for(let i=0;i<8;i++)herb(X+R(28)-14,Y+R(6),i===3)
  g=layer(104,120)
  function bough(x,y,w,h,bright){
   // 木の輪郭を小さな葉の房で崩す。左上からの光。
   dot(x,y,w,h,C[0])
   let parts=[]
   for(let j=0;j<65;j++){
    let a=rng()*6.283,r=Math.sqrt(rng()),u=Math.cos(a)*r,v=Math.sin(a)*r
    parts.push([round(x+w*u),round(y+h*v),4+R(5),3+R(3),Math.max(1,Math.min(6,round(2.9+bright-u*.9-v*1.9+rng()-.5)))])
   }
   for(let [u,v,w,h] of parts)dot(u,v+1,w+1,h+1,C[0])
   for(let [u,v,w,h,c] of parts.sort((a,b)=>a[4]-b[4])){
    dot(u,v,w,h,C[c]);rect(u-w+1,v-2,4,2,C[c+1])
    for(let k=0;k<4;k++)rect(u+R(w*2)-w,v+R(h*2)-h,2+R(3),1+R(2),C[c+(k%2?-1:1)])
   }
  }
  for(let z of [[51,76,31,12,-1],[26,67,15,14,-.6],[77,59,17,16,-.3],[49,51,24,18,.1],[40,34,17,14,.5],[60,28,12,12,.7]])bough(...z)
  const w=round(104*s),h=round(120*s)
  canopies.push({img:g.canvas,x:X-(w>>1),y:Y-h,w,h})
  g=ground
 }
 function post(x,y){
  dot(x+3,y,9,3,shade);rect(x-5,y-15,11,16,ink);rect(x-4,y-14,8,14,bark);rect(x-3,y-14,3,13,sap)
  dot(x,y-15,6,3,ink);dot(x,y-15,5,2,sand);rect(x-3,y-16,5,2,sap)
  for(let j of [-10,-7]){rect(x-5,y+j,11,2,'#a88051');rect(x-4,y+j,6,1,'#ead092')}
 }
 function rope(x,y,x2){
  for(let i=x;i<x2;i++){
   let v=y+Math.sin((i-x)/(x2-x)*Math.PI)*6
   rect(i,v,1,3,bark);rect(i,v,1,1,i%4?sand:'#9b633c')
  }
  post(x,y+11);post(x2,y+11)
 }
 for(let [x,y,x2] of [[70,500,94],[296,500,309],[363,500,419],[475,500,499],[225,447,284],[485,454,559],[347,590,373]])rope(x,y,x2)
 // 朱い布を張った舟小屋。波の白抜き紋と修理用の櫂。
 for(let x=65;x<192;x+=16){
  if(x>90&&x<126)continue
  rect(x,424,16,16,ink);rect(x,424,15,13,'#962738');rect(x+1,425,12,10,'#c84435')
  rect(x+3,431,4,1,sun);rect(x+6,429,4,2,sun);rect(x+10,431,3,1,sun)
 }
 for(let x of [66,180]){line(x,475,x+10,443,ink,3);line(x,475,x+10,443,sand);dot(x,474,3,6,sap)}
 // 灯籠
 for(let [x,y] of lamps){
  let X=x*32+16,Y=y*32+24
  dot(X,Y,14,5,shade);rect(X-5,Y-29,11,30,ink);rect(X-3,Y-28,6,27,bark);rect(X-3,Y-28,2,27,sap)
  rect(X-9,Y-43,19,20,ink);rect(X-7,Y-41,15,15,'#b74422');rect(X-6,Y-39,13,11,'#ffb638');rect(X-4,Y-38,9,9,sun)
  rect(X,Y-41,1,15,bark);rect(X-7,Y-34,15,1,bark)
  for(let i=0;i<9;i++){rect(X-i-3,Y-51+i,7+i*2,2,ink);rect(X-i-1,Y-51+i,3+i*2,1,'#485363')}
  rect(X-12,Y-43,25,2,ink);rect(X-11,Y-42,22,1,sand);dot(X,Y-53,2,2,sand)
 }
 const old=T.dress.draw
 T.dress.draw=function(phase,ctx,map,S,V,cx,cy){
  old.call(this,phase,ctx,map,S,V,cx,cy)
  if(map!==m)return
  ctx.save();ctx.translate(-cx,-cy);ctx.imageSmoothingEnabled=false
  if(phase==='under'){
   ctx.drawImage(ground.canvas,0,0)
   for(let [x,y,side] of [[7,15,-1],[8,14,1],[15,13,-1],[15,12,-1],[7,18,-1],[9,18,1]]){
    if(V.tideShown===2&&x===15)continue;let X=x*32+16+side*13,Y=y*32+16
    g=ctx;seed=x*136+y*61
    for(let j=0;j<10;j++){let a=X+R(9)-4,b=Y+R(24)-12;herb(a,b,V.tideShown===1&&j===5);if(V.tideShown)rect(a-3,b,8,1,'#a2e8ce')}
    g=ground
   }
  }else{
   for(let p of canopies){
    let x=V.pl.x*32+16,y=V.pl.y*32+30
    ctx.globalAlpha=x>p.x-10&&x<p.x+p.w+10&&y>p.y&&y<p.y+p.h+42?.31:1
    ctx.drawImage(p.img,p.x,p.y,p.w,p.h)
   }
  }
  ctx.restore()
 }
 const sky=T.atmos.sky
 T.atmos.sky=function(ctx,map,S,V,cx,cy,tide){
  sky.call(this,ctx,map,S,V,cx,cy,tide)
  if(map!==m||S.time==='day'||!S.time)return
  ctx.save();ctx.globalCompositeOperation='lighter'
  for(let [x,y] of lamps){
   let X=x*32+16-cx,Y=y*32-10-cy
   let glow=ctx.createRadialGradient(X,Y,1,X,Y,62)
   glow.addColorStop(0,'#ffb73aba');glow.addColorStop(.32,'#ff872b52');glow.addColorStop(1,'#f7801900')
   ctx.fillStyle=glow;ctx.fillRect(X-62,Y-62,124,124)
  }
  ctx.restore()
 }
})()



