// 自動生成。再生成は python tools/build_atlas.py
// 錺区画「玻璃の水路」。既存地図と field、描画一式の後、main の前。
(()=>{
 const T=window.TG,m=T.MAPS.kazari
 if(m.glassBanks)return
 const edits=m.glassBanks=[]
 function spans(k,rows){
  for(const [y,a,b=a] of rows)for(let x=a;x<=b;x++){
   const old=m.tiles[y][x]
   if(!['kstone','klow'].includes(old)||m.deco.some(([i,j])=>i===x&&j===y)||m.spots[x+','+y]||old===k)continue
   edits.push([x,y,old,k]);m.tiles[y][x]=m.base[y][x]=k
  }
 }
 // 岩棚は外縁から張り出し、入口と橋の前で道を絞る。
 spans('krock',[[1,1],[1,12,15],[1,25,27],[1,33,38],[2,36,38],[5,1],[6,1],[7,1,2],[8,1,3],[9,1,4],[10,1,2],[11,1],[8,10,11],[9,10,12],[10,11],[12,1,2],[13,1],[14,1],[15,1],[16,1,2],[17,1,4],[18,1,5],[19,1,3],[20,1,2],[21,1,4],[22,1,7],[21,10,11],[22,10,12],[18,10,11],[6,38],[3,38],[4,38],[5,38],[7,37,38],[8,35,38],[9,36,38],[10,38],[11,38],[8,26],[12,38],[13,37,38],[14,36,38],[15,37,38]])
 spans('kchan',[[3,17],[4,16,17],[5,17],[7,22],[8,16,17],[11,22,23],[12,22],[14,17],[15,16,17],[16,14,17],[17,15,17],[19,17],[20,15,17],[21,14,17],[22,15,17]])
 spans('klow',[[4,15],[5,16],[7,15,17],[8,14,15],[7,23],[8,22],[11,13,15],[12,23],[17,13,14],[18,13,14],[19,16],[20,13,14],[22,14],[10,32,33]])
 spans('kstone',[[12,3,5],[13,4,5],[14,5,7],[15,6,9],[16,8,10],[12,11,15],[13,15],[14,15],[12,35,37],[13,11,12],[14,10,11],[11,26,27],[12,27],[11,34,36],[12,34]])
 // 再開時、変更したセルで足元を失った時のみ近くの上段へ。
 const F=T.field,safe=F.safePosition
 F.safePosition=function(S){
  const p=S.player
  if(S.map===m.id&&p.lv===1&&!F.levels(m,p.x,p.y,S.tide).includes(1)&&edits.some(([i,j])=>i===p.x&&j===p.y)){
   for(let r=1;r<=6;r++)for(let i=-r;i<=r;i++)for(const j of [r-Math.abs(i),Math.abs(i)-r]){
    const x=p.x+i,y=p.y+j
    if(m.tiles[y]?.[x]==='kstone'&&!F.personAt(S,x,y)){const from=[p.x,p.y];p.x=x;p.y=y;return {from,to:[x,y]}}
   }
  }
  return safe.call(this,S)
 }
 if(!T.atmos||!T.dress||!T.draw)return
 let seed=1547
 const r=n=>Math.floor((seed=seed*16807%2147483647)*n/2147483647),pick=a=>a[r(a.length)]
 const c=document.createElement('canvas');c.width=1280;c.height=768
 const g=c.getContext('2d'),lights=[],ink='#101425',gold='#ffce75'
 function box(x,y,w,h,col){g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),w,h)}
 function oval(x,y,w,h,col){
  for(let i=-h;i<=h;i++){let d=Math.round(w*Math.sqrt(1-i*i/(h*h)));box(x-d,y+i,2*d+1,1,col)}
 }
 function line(x,y,u,v,col,width=1){
  const n=Math.max(1,Math.abs(u-x),Math.abs(v-y))
  for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,width,width,col)
 }
 function moss(x,y,s){
  oval(x,y,s,Math.ceil(s/2),'#07162a99')
  for(let i=0;i<s*2;i++){
   let X=x+r(2*s)-s,Y=y+r(s)-s/2,h=2+r(10),a=r(11)-5
   line(X,Y,X+a,Y-h,'#0e3143',3);line(X,Y,X+a,Y-h,pick(['#137978','#29666f','#249683','#245261']),2)
   box(X+a,Y-h,2,1,pick(['#57ceb0','#89c8a6','#378999']))
  }
 }
 function bloom(x,y){
  for(let i=0;i<5;i++){
   let X=x+r(21)-10,Y=y+r(7),h=6+r(16),w=2+r(4)
   line(X,Y,X+2,Y-h,'#5fb2ad',2);oval(X+2,Y-h,w+1,3,'#154963');oval(X+2,Y-h-1,w,2,'#23caca');box(X,Y-h-3,w,2,'#bbffff')
  }
  lights.push([x,y-10,46,'27,224,238',.33])
 }
 for(let j=0;j<24;j++)for(let i=0;i<40;i++){
  let X=i*32,Y=j*32,k=m.tiles[j][i]
  if(k==='kstone'||k==='kgear'){
   if(r(4)===0)moss(X+8+r(17),Y+8+r(19),3+r(4))
   for(let a=0;a<8;a++)box(X+r(30),Y+r(31),1+r(4),1,pick(['#0c143777','#f4bb7466','#6bbebc66']))
  }
  if(k!=='krock')continue
  box(X,Y,32,32,ink)
  for(let a=0;a<6;a++){
   let x=X+r(27)+3,y=Y+5+a*5,w=7+r(9),h=7+r(15)
   oval(x,y,w+2,6,'#080f20be')
   for(let z=0;z<h;z++){
    let d=Math.floor(w*(1-z/h*.58)+r(2))
    box(x-d,y-z,2*d,1,'#171e35');box(x-d,y-z,d+r(3),1,'#293553')
    if(z>h-4)box(x-d,y-z,d+4,1,z===h-1?'#61748a':'#415675')
   }
  }
  if(r(5)||j>0&&j<23)moss(X+15,Y+20,13)
  if(r(4)===0)bloom(X+14,Y+16)
 }
 // 軒の反った二つの銅葺き屋根、七宝の小窓と組子。
 function lamp(x,y,blue=false){
  box(x-4,y-9,9,20,ink);box(x-6,y-6,13,13,ink)
  box(x-5,y-5,11,11,blue?'#49e2f1':'#ff7b24');box(x-3,y-5,6,11,blue?'#d5ffff':'#fff99d')
  for(let v of [-7,-3,3,7])box(x-5,y+v,11,1,'#874635')
  box(x-1,y+10,3,5,'#c75931')
  lights.push([x,y,82,blue?'66,211,255':'255,128,39',.56])
 }
 function roof(x,w,blue){
  const pal=blue?['#143346','#245767','#398486','#72b8a0']:['#422335','#783933','#b05a38','#ed9953']
  for(let j=0;j<30;j++){
   let l=w-18+Math.floor(j*.65)
   for(let u=-l;u<=l;u++){
    let y=84+j-Math.floor(8*(Math.abs(u)/l)**5)
    box(x+u,y,1,2,j>26?ink:pal[j===0||j===25?3:(Math.abs(u)%8===0?2:Math.abs(u)%8<3?0:1)])
   }
  }
  for(let u=-w;u<=w;u+=8)oval(x+u,112-Math.round(8*(u/w)**6),3,2,'#c88955')
  for(let d=-44;d<=44;d++){
   let y=69+Math.round(Math.abs(d)*.72)
   box(x+d,y,1,105-y,'#462838');box(x+d,y,1,6,ink);box(x+d,y+2,1,2,gold)
  }
  for(let j=-10;j<=10;j++)for(let a=-10;a<=10;a++){
   if(a*a+j*j>100)continue
   box(x+a,92+j,1,1,(a+j)%7===0||(a-j)%7===0?ink:pal[3])
  }
  for(let side of [-1,1]){
   let u=x+side*(w-14)
   box(u,103,2,30,ink);lamp(u,135,blue)
  }
 }
 roof(159,99,false);roof(351,94,true)
 for(const x of [208,304]){
  for(let a=0;a<44;a++){
   let y=163+r(62)
   oval(x+r(50)-25+(y-163)/4,y,2+r(6),1+r(2),pick(['#f99d5166','#fa6f7666','#24e0ed88','#d6b2ff88']))
  }
  lights.push([x,164,72,x===208?'255,112,45':'52,195,255',.37])
 }
 // 水路沿いに垂れる藻。段と橋は空ける。
 for(let y=3;y<23;y++)for(let x=1;x<39;x++){
  if(!['kstone','klow'].includes(m.tiles[y][x]))continue
  for(let d of [-1,1])if(m.tiles[y][x+d]==='kchan'){
   let X=x*32+16+d*13,Y=y*32
   for(let a=0;a<4;a++)moss(X,Y+6+a*7,5)
   if(y%3===1)bloom(X,Y+19)
  }
 }
 for(let y of [290,350]){
  for(let i=0;i<129;i++){
   let v=y+Math.round(7*Math.sin(i*Math.PI/128))
   box(576+i,v,1,3,ink);box(576+i,v,1,1,gold)
  }
  for(let x of [576,704]){
   box(x-4,y-18,9,23,ink);box(x-3,y-18,3,22,'#b15937');lamp(x,y-21)
  }
 }
 for(let [x,y] of [[45,249],[341,286],[109,575],[865,268],[1180,284],[1207,466],[407,709],[755,96],[1083,55],[79,680],[524,95]])bloom(x,y)
 for(const [x,y] of [[106,225],[411,225],[513,442],[860,352],[1150,352],[851,590],[1103,640],[688,58],[557,58]]){
  box(x-3,y-33,7,35,ink);box(x-2,y-33,2,34,'#bd835a');lamp(x,y-29)
 }
 const under=T.dress.draw
 T.dress.draw=function(phase,ctx,map,S,V,cx,cy){
  under.apply(this,arguments)
  if(map!==m||phase!=='under')return
  ctx.drawImage(c,-cx,-cy)
  if(V.tideShown>0){
   ctx.save();ctx.translate(-cx,-cy)
   const t=performance.now()/540
   for(let i=0;i<180;i++){
    const x=580+i*37%119,y=99+i*61%633
    if(y>281&&y<361)continue
    ctx.fillStyle='rgba(91,255,239,'+(.23+.19*Math.sin(t+i))+')'
    ctx.fillRect(x+Math.round(4*Math.sin(t+i)),y,2+i%10,1)
   }
   ctx.restore()
  }
 }
 const sky=T.atmos.sky
 T.atmos.sky=function(ctx,map,S,V,cx,cy,tide){
  sky.apply(this,arguments)
  if(map!==m)return
  ctx.save();ctx.globalCompositeOperation='lighter'
  const t=performance.now()/600
  function glow(x,y,rgb,rad,a){
   x-=cx;y-=cy
   if(x<-rad||x>640+rad||y<-rad||y>360+rad)return
   const v=ctx.createRadialGradient(x,y,0,x,y,rad)
   for(const [f,k] of [[0,1],[.36,.46],[1,0]])v.addColorStop(f,'rgba('+rgb+','+a*k+')')
   ctx.fillStyle=v;ctx.fillRect(x-rad,y-rad,2*rad,2*rad)
  }
  for(const [x,y,rgbRadius,col,a] of lights)glow(x,y,col,rgbRadius,a*(.9+.09*Math.sin(t+x)+(S.time==='night'?.18:0)))
  for(let y of [170,440,627])glow(640,y,'13,171,199',160,tide?.34:.08)
  glow(1008,415,'32,172,209',129,tide?.33:.09)
  ctx.restore()
 }
})()





;
// 潮位記　各区画の景観。地図の座標・通行・人物を変更しない。
(()=>{
 const T=window.TG
 if(!T.dress||!T.atmos||T.dress.tidemarkAtlas)return
 const cache=T.dress.tidemarkAtlas=new Map()
 function paint(m){
  const id=m.id,W=m.w*32,H=m.h*32,c=document.createElement('canvas'),lights=[],water=[],ears=[]
  c.width=W;c.height=H
  // 稲穂の透明度を水位ごとに変えるための別レイヤーは穀倉だけ。
  const fg=id==='kokuso'?document.createElement('canvas'):null
  if(fg){fg.width=W;fg.height=H}
  const base=c.getContext('2d'),crop=fg?.getContext('2d')
  let g=base
  const tile=(i,j)=>m.tiles[j]?.[i]
  let seed=351+Array.from(id).reduce((a,b)=>a+b.charCodeAt(0),0)
  const r=n=>Math.floor((seed=seed*16807%2147483647)*n/2147483647),pick=a=>a[r(a.length)]
  const ink='#162034',brass='#eeb962',ivory='#ffedbc',amber='255,144,53',ice='63,241,232'
  function b(x,y,w,h,k){g.fillStyle=k;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
  function l(x,y,X,Y,k,s=1){
   const n=Math.max(1,Math.abs(X-x),Math.abs(Y-y))
   for(let i=0;i<=n;i++)b(x+(X-x)*i/n,y+(Y-y)*i/n,s,s,k)
  }
  function o(x,y,w,h,k){
   for(let j=-h;j<=h;j++){const d=Math.round(w*Math.sqrt(1-j*j/(h*h)));b(x-d,y+j,2*d+1,1,k)}
  }
  function diamond(x,y,d,k){for(let j=-d;j<=d;j++)b(x-d+Math.abs(j),y+j,2*(d-Math.abs(j))+1,1,k)}
  function lamp(x,y,cold=false){
   b(x-1,y-15,2,25,ink);b(x-6,y-8,13,16,ink);b(x-7,y-6,15,12,ink)
   b(x-5,y-6,11,12,cold?'#33c4be':'#e4572e');b(x-3,y-6,7,12,cold?'#99fff4':'#ffb647')
   b(x-1,y-5,3,10,'#ffffd6')
   for(let i of [-8,-4,4,7])b(x-6,y+i,13,1,i===-8?brass:'#63332e99')
   b(x-1,y+9,3,4,brass);lights.push([x,y,72,cold?ice:amber,.48])
  }
  function tuft(x,y,s,hue=0){
   const p=[['#194542','#357845','#80ad4d','#deef86'],['#4b3829','#9e6034','#db992e','#ffea8b'],['#152d4a','#225c68','#35a997','#a5ffe2'],['#382348','#88446b','#de668c','#ffcab4']][hue]
   o(x,y,s,4,'#0c112b59')
   for(let i=0;i<s*2;i++){
    const X=x+r(s*2)-s,Y=y+r(7)-4,j=r(12)+3,u=r(13)-6
    l(X,Y,X+u,Y-j,p[0],3);l(X,Y,X+u,Y-j,p[1+r(2)],2);b(X+u,Y-j,2,2,p[3])
    if(!r(7))b(X+u-1,Y-j-1,4,2,hue===0?'#ffb58a':p[3])
   }
  }
  function vine(x,y,n,hue){
   for(let i=0;i<n;i++){
    let X=x+Math.round(3*Math.sin(i*.2))
    b(X,y+i,2,2,'#1d3946')
    if(i%3===0){let u=i%2?3:-3;o(X+u,y+i,3,2,hue?'#257476':'#4b803d');b(X+u-1,y+i-2,3,1,hue?'#76d8bf':'#a9ce65')}
   }
  }
  function roof(x,y,w,p){
   for(let i=0;i<w;i++){
    let Y=y-7*(2*i/w-1)**6
    for(let j=0;j<25;j++)b(x+i,Y+j,1,2,p[j%7===0?2:i%8===0?0:i%8===2?2:1])
    b(x+i,Y+24,1,6,ink);b(x+i,Y+24,1,2,brass)
    if(i%8===4)o(x+i,Y+27,2,1,p[2])
   }
   for(let j=0;j<3;j++)b(x+4,y-4+j*2,w-8,2,[ink,p[2],ink][j])
  }
  function banner(x,y,w,h,p){
   for(let a=0;a<w;a++){
    let f=Math.round(Math.sin(a*.26)*2)
    b(x+a,y,1,h+f+2,ink);b(x+a,y,1,h+f,p[f<0?0:f===0?1:2])
    b(x+a,y+h+f-5,1,1,brass);b(x+a,y+h+f-3,1,1,ivory)
   }
   diamond(x+w/2,y+h*.4,6,ivory);diamond(x+w/2,y+h*.4,4,p[1]);diamond(x+w/2,y+h*.4,2,brass)
   b(x-3,y-2,w+6,2,brass)
  }
  const blue=['#19334f','#265a79','#528b9b'],red=['#7c2940','#b53b43','#e3634f'],gold=['#815234','#b57a36','#e6ab50'],jade=['#13404c','#287677','#55aba1']
  function column(x,y,h){
   o(x+3,y,16,5,'#061e37a6')
   for(let [a,w,k] of [[-9,19,ink],[-8,16,'#516879'],[-7,10,'#92b0b4'],[-6,3,'#d4e3d5'],[1,2,'#789699']])b(x+a,y-h,w,h,k)
   for(let v of [y-h,y-9]){b(x-12,v,25,9,ink);b(x-11,v+1,23,6,'#839fa5');b(x-11,v+1,20,2,'#dbede0');b(x-9,v+6,18,1,brass)}
   for(let j=14;j<h-10;j+=8)diamond(x,y-j,2,'#325c69')
  }
  function twine(x,y,X,Y,n,cloth){
   
   for(let i=x;i<=X;i++){
    let t=(i-x)/(X-x),v=y+(Y-y)*t+Math.sin(t*Math.PI)*13
    b(i,v,1,2,ink);b(i,v,1,1,'#ce9866')

   }
   for(let j=0;j<n;j++){
    let t=(j+.5)/n,u=x+(X-x)*t,v=y+(Y-y)*t+Math.sin(t*Math.PI)*13
    if(cloth)banner(u-10,v,21,22+r(14),[red,blue,gold,jade][j%4]);else lamp(u,v+9)
   }
  }
  for(let j=0;j<m.h;j++)for(let i=0;i<m.w;i++){
   const k=tile(i,j),x=i*32,y=j*32
   if(['canal','gbasin','odye','hdeep'].includes(k)){
    water.push([x,y])
    const hue=id==='kokuso'?1:id==='ori'?3:id==='ashihara'?0:2
    for(const [a,d] of [[1,0],[-1,0],[0,-1],[0,1]]){
     let next=tile(i+a,j+d)
     if(!next||next===k||/steps|swim|gate|sluice|glid|hpool|ored|oblue|gwin/.test(next))continue
     for(let q=0;q<32;q+=2){
      let depth=3+r(6),X=x+(a? (a>0?32-depth:0):q),Y=y+(d?(d>0?32-depth:0):q)
      b(X,Y,a?depth:2,d?depth:2,'#0c173b6c');b(X+(a<0?depth:0),Y+(d<0?depth:0),2,1,'#99f2e5ac')
     }
     if(r(3)&&id!=='roofway')tuft(x+16+a*13,y+19+d*12,4+r(6),hue)
    }
    if(k==='odye'||k==='hdeep'||k==='gbasin'){
     if(!r(5)){
      let u=x+7+r(16),v=y+9+r(16)
      for(let z=0;z<5;z++){
       const X=u+r(19)-9,Y=v+r(10)-5
       o(X,Y+1,5,3,ink);o(X,Y,5,2,k==='gbasin'?'#8e8d40':'#36857d');b(X-3,Y-2,5,1,'#93c886')
      }
      diamond(u,v-3,4,hue===3?'#ff87a6':'#fff3ab');b(u-1,v-4,3,2,'#ffffdf')
     }
    }
   }
   if(['grock','orock','hrock','stonewall'].includes(k)){
    for(let a=0;a<4;a++){let X=x+r(30),Y=y+r(30);o(X,Y,10,5,'#0b16364d');b(X-7,Y-4,12,1,'#a3b6c655')}
    if(r(4))tuft(x+16,y+26,12,k==='grock'?1:k==='orock'?3:2)
   }
   if(k==='gfield'){
    const s=Math.sin(i*.67+j*.24)+Math.sin(j*.97-i*.14)
    if(s>-.9){g=crop
     for(let z=0;z<12+s*5;z++){
      let X=x+2+r(28),Y=y+6+r(25),h=6+r(14)
      l(X,Y,X-2,Y-h,'#563621',2);l(X,Y,X+5,Y-h*.6,'#b57221')
      for(let a=0;a<5;a++)b(X-3+a,Y-h-2+a*a*.33,2,3,pick(['#ce7625','#ffc750','#ffde75','#eb9a31']))
      b(X-3,Y-h-3,3,1,ivory)
     }
     ears.push([x,y]);g=base
    }
   }
   if(k==='gsilo'&&tile(i-1,j)!==k&&tile(i,j-1)!==k){
    let X=x+48,Y=y+28,h=tile(i,j+2)===k?55:28
    o(X,Y+h,47,13,'#121e31')
    for(let a=-44;a<=44;a++){
     let d=Math.round(Math.sqrt(1-(a/44)**2)*10)
     b(X+a,Y+d,1,h,['#432d31','#714233','#aa6238','#d68d45','#eaaa55'][Math.max(0,Math.floor(4-Math.abs(a+12)/13))]||ink)
     if(a%7===0)b(X+a,Y+d,1,h,'#35223388')
     for(let q of [3,h-8]){b(X+a,Y+d+q,1,5,ink);b(X+a,Y+d+q+1,1,1,brass)}
    }
    for(let q=0;q<25;q++){let w=46-q;o(X,Y-q,w,9,q%6===0?'#b6c483':q%6===1?'#194853':'#397676')}
    o(X,Y-25,20,6,ink);o(X,Y-26,16,4,'#d68b44');o(X,Y-26,12,3,'#3d4c51')
    vine(X+29,Y,24,1);lamp(X-24,Y+16)
   }
   if(['zrock','wcliff','rrock','wrock'].includes(k)){
    let lava=k==='rrock',jewel=k==='zrock'
    for(let a=0;a<7;a++){
     const u=x+5+r(22),v=y+6+r(25),w=3+r(9),h=6+r(14)
     o(u,v,w+1,4,'#080e219b')
     for(let z=0;z<h;z++){
      const d=Math.round(w*(1-.7*z/h))
      b(u-d,v-z,d*2,1,lava?'#39212b':'#1b263c')
      b(u-d,v-z,d,1,lava?'#69353a':'#314761')
      if(z>h-4)b(u-d,v-z,d+3,1,lava?'#b56442':jewel?'#43868e':'#667d91')
     }
    }
    if(!r(4))tuft(x+14,y+25,10,lava?1:2)
    if(jewel&&!r(8)){
     for(let n=0;n<4;n++){
      let X=x+6+r(19),Y=y+14+r(14),h=7+r(15)
      for(let j=0;j<h;j++){
       const d=Math.min(j+1,h-j,4)
       b(X-d,Y-j,d*2,1,'#26779f');b(X-d,Y-j,d,1,'#5de1ce');b(X-d,Y-j,1,1,'#ccffff')
      }
     }
     lights.push([x+16,y+10,54,ice,.24])
    }
   }
   if(k==='wsea'||k==='zdeep'||k==='rhot'){
    water.push([x,y])
    for(let a=0;a<7;a++){
     let u=x+r(28),v=y+r(32)
     b(u,v,2+r(7),1,k==='wsea'?'#e3f8ff77':k==='zdeep'?'#529ad447':'#fea74f69')
    }
    if(k==='rhot'&&!r(5)){
     let X=x+16,Y=y+15
     o(X,Y,15,7,ink);o(X,Y-2,14,6,'#9b4b2c');o(X,Y-3,12,5,brass);o(X,Y-3,10,4,'#ce3115')
     for(let q=-6;q<=6;q+=4)b(X+q,Y-8,2,10,ink)
     lights.push([X,Y,53,'255,65,12',.49])
    }
   }
   if(k==='roof'&&id==='roofway'){
    b(x,y,32,32,'#16264188')
    for(let a=0;a<32;a+=6){b(x+a,y,2,32,'#627d995e');b(x+a+2,y,2,32,'#08132583')}
    if(tile(i,j+1)==='canal'){b(x,y+27,32,5,ink);b(x,y+27,32,1,brass);if(i%3===1)lamp(x+17,y+15);else vine(x+14,y+9,20,1)}
   }
   if(k==='roof'&&id==='ashihara'&&tile(i-1,j)!==k&&j<8){
    let n=1;while(tile(i+n,j)===k)n++
    roof(x,y+4,n*32,[blue,jade,red,gold][(j+Math.floor(i/5))%4]);lamp(x+9,y+41)
    if(n>2)vine(x+32*n-8,y+18,32,0)
   }
   if(['zstone','wpath','hfloor','rfloor','opath','gpath','stone'].includes(k)){
    const dark=k==='zstone'||k==='rfloor'||k==='wpath'
    const metal=k==='rfloor'||k==='wpath',pale=k==='hfloor'
    for(let a=0;a<7;a++){
     let X=x+1+r(26),Y=y+1+r(28)
     b(X,Y,r(4)+1,1,pale?'#3766774a':dark?'#a0cabc38':'#70472640')
    }
    if(metal||pale||k==='zstone'){
     const tone=metal?'#f8b16477':'#a2d6d686'
     b(x,y,32,1,'#10142950');b(x,y+1,32,1,'#fff5cc20')
     for(let d of [-1,1]){
      const u=x+(d<0?0:30)
      if(tile(i+d,j)!==k){
       b(u,y,2,32,tone);diamond(u,y+14,4,ink);diamond(u,y+14,2,metal?brass:'#8aced1')
      }else if(metal)b(u,y+2,2,2,tone)
     }
     if(pale||k==='zstone')b(x,y,1,32,'#0b18412f')
    }
    if(k==='opath'&&j>=16&&i>=5&&i<=34){
     if([16,20].includes(j)){b(x,y+13,32,4,'#ddae6880');diamond(x+16,y+15,6,'#6d284f');diamond(x+16,y+15,3,brass)}
     for(let q=0;q<11;q++)b(x+r(29),y+r(30),3,1,pick(['#ef788a77','#eab96b77','#7098e088']))
    }
   }
   if(k==='salt'&&r(4)===0){
    for(let q=0;q<8;q++){let X=x+r(27),Y=y+8+r(22);diamond(X,Y,2+r(4),'#a4dddfac');b(X-1,Y-2,2,2,'#fffdec')}
   }
  }
  if(id==='ashihara'){
   roof(832,24,446,blue)
   for(let X of [851,927,1003,1079,1155,1231]){
    column(X,198,144);vine(X+8,50,45+r(54),1)
    if(X!==1003&&X!==1079)banner(X+20,65,35,65+r(21),blue)
    lamp(X,159)
   }
   for(let x of [466,705])twine(x,22,x+105,22,3,true)
   for(let x of [453,648])twine(x,582,x+48,582,2,false)
   for(let x of [2,15,21,36])for(let y of [23,27])tuft(x*32+16,y*32+26,12,0)
   for(let x of [31,36]){
    b(x*32+9,309,6,31,ink);b(x*32+10,309,2,30,brass);lamp(x*32+12,313);tuft(x*32+10,340,9)
   }
   for(let i of [27,30,35,38])for(let n=0;n<4;n++)tuft(i*32+r(25),228+r(9),7,0)
   for(let j=0;j<4;j++){
    let x=920+r(230),y=368+r(22)
    for(let n=0;n<4;n++){o(x,y,12-n*2,6-n,'#ae733b');o(x,y,11-n*2,5-n,'#eac684')}
   }
  }
  if(id==='roofway'){
   lamp(685,91,true);lights.push([688,112,105,amber,.45])
   for(let x of [44,257,511])tuft(x,214,17,0)
  }
  if(id==='kokuso'){
   roof(160,32,224,gold);roof(704,32,192,jade)
   for(let x of [174,367,720,878])lamp(x,80)
   for(let x of [694,874]){column(x,683,115);banner(x-14,587,29,54,gold);lamp(x,562)}
   twine(716,625,853,625,4,false)
   for(let y=6;y<22;y+=2)tuft(489,32*y,10,1)
  }
  if(id==='ori'){
   for(let [x,y,w] of [[2,9,5],[11,6,4],[23,6,5],[31,13,6],[5,13,5],[25,13,4]]){
    twine(x*32,y*32,(x+w)*32,y*32-8,w,true)
   }
   for(let x of [144,405,566,787,1029,1180])lamp(x,77)
   for(let x of [8,27])twine(x*32,677,x*32+138,677,5,true)
   for(let x of [16,24])lamp(x*32+14,270)
   for(let i=0;i<30;i++)tuft(164+r(960),728,6+r(5),3)
  }
  if(id==='hi'){
   for(let [i,n] of [[4,6],[14,12],[30,6]]){
    roof(i*32,27,n*32,jade)
    for(let j=0;j<n;j++){
     if(['hdoor','hgate'].includes(tile(i+j,2)))continue
     let X=(i+j)*32+16
     if(!j||j===n-1||j%3===0)column(X,94,39)
     else {banner(X-11,54,23,35,blue);lamp(X,68,true)}
    }
   }
   for(let [i,j] of [[1,8],[10,8],[14,10],[17,8],[22,8],[25,10],[29,10],[38,10],[7,15],[31,15],[4,21],[27,21],[35,20]]){
    let x=i*32+16,y=j*32+23
    column(x,y,49);lamp(x,y-55,true);vine(x+10,y-44,31,1);tuft(x,y,11,2)
   }
   for(let i of [10,13,17,22,26,29])lamp(i*32+16,393,true)
   lights.push([720,610,95,amber,.54])
  }
  if(id==='ro'){
   for(let x of [160,864]){
    roof(x,30,224,x===160?red:gold)
    for(let X of [x+15,x+200]){column(X,96,55);lamp(X,70)}
   }
   for(let [X,y,h] of [[386,165,448],[430,165,286],[864,171,306],[957,163,486],[1066,170,178],[212,403,221]]){
    for(let d of [0,15]){
     let x=X+d
     b(x-2,y,16,h,ink);b(x,y,12,h,'#822f25');b(x+1,y,6,h,'#c1652b');b(x+2,y,2,h,brass)
     for(let j=y;j<y+h;j+=37){b(x-3,j,18,7,ink);b(x-2,j+1,16,3,'#c49560')}
     o(x+6,y,9,5,ink);o(x+6,y,6,3,'#ff8733')
    }
   }
   for(let x of [490,810])for(let y of [289,481,635]){lamp(x,y);lights.push([x,y,91,'255,64,18',.29])}
  }
  if(id==='shio'){
   roof(224,31,224,red);roof(896,31,224,blue)
   roof(704,276,352,jade)
   for(let x of [720,780,831,927,978,1039]){column(x,351,49);lamp(x,322)}
   for(let x of [238,430,911,1103])lamp(x,76)
   for(let x of [736,945])banner(x,299,30,44,blue)
  }
  if(id==='ishi'){
   for(let [i,j] of [[3,11],[13,12],[19,10],[30,10],[24,15],[16,17],[29,17]]){
    const x=i*32+16,y=j*32+25
    column(x,y,66);vine(x+9,y-65,47,1);lamp(x,y-73,true)
    for(let j=0;j<6;j++)b(x-21+r(24),y+5+r(9),15,1,'#78ead885')
   }
   for(let x of [113,395])lamp(x,459,true)
  }
  if(id==='gaiwa'){
   roof(415,43,226,blue)
   for(let x of [430,626]){
    column(x,187,119);banner(x-14,72,28,72,red);lamp(x,155)
    for(let y of [256,349,446]){column(x,y,60);lamp(x,y-67,true)}
   }
   for(let n=0;n<6;n++)for(let a=0;a<68;a++){
    const x=646+n*54+a*.76,y=65+n*51+Math.sin(a*.09)*5
    b(x,y,2,1+r(4),'#d9fcffad')
   }
   lights.push([528,157,138,'255,64,35',.48])
  }
  if(m.indoor){
   const p=({house:jade,inn:red,guard:blue,hut:gold,kobo:red,kiriki:jade,doryoku:blue,hakkogura:gold,hakobiya:jade,hozon:blue,sairo:gold,someya:red,toiya:gold,bunko:blue,etsuran:jade,shoki:blue,hotei:jade,kamaba:red,kikan:gold,kissa:jade,honbu:blue})[id]||blue
   const stone=m.area==='hi',a=m.area
   for(let j=0;j<m.h;j++)for(let i=0;i<m.w;i++){
    const k=tile(i,j),x=i*32,y=j*32
    if(k==='iwall'){
     if(j===0){b(x,y+6,32,24,p[0]);b(x,y+9,32,2,brass);b(x,y+27,32,2,ink);diamond(x+16,y+19,5,p[2]);diamond(x+16,y+19,2,ivory)}
     if(j===1&&i>0&&i<m.w-1){
      if(i===1||i===m.w-2){lamp(x+16,y+14,stone);continue}
      if(i%3===0)banner(x+4,y,24,27,p)
      else{
       b(x+2,y+2,29,26,ink);b(x+4,y+4,25,22,stone?'#82d2cb':'#ffce89')
       for(let q=5;q<28;q+=5)b(x+q,y+4,2,22,p[0])
       for(let q=7;q<26;q+=8)b(x+4,y+q,25,2,p[0])
       lights.push([x+16,y+16,65,stone?ice:amber,.22])
      }
     }
     if(j>1&&j<m.h-1&&(i===0||i===m.w-1)){
      if(stone)column(x+16,y+32,32)
      else {b(x+6,y,20,32,p[0]);b(x+10,y,4,32,p[2]);b(x+4,y+26,24,4,brass)}
      if(j===m.h-2)tuft(x+16,y+28,11,a==='kokuso'?1:a==='ori'?3:0)
     }
    }
    if(k==='floor'&&!['hut','hakkogura','kobo','doryoku','kamaba','kikan','sairo'].includes(id)&&Math.abs(i-m.start.x)<=1&&j>=2){
     b(x,y,32,32,p[0]+'9b')
     if(i!==m.start.x){const X=x+(i<m.start.x?2:26);b(X,y,4,32,p[2]);b(X+1,y,1,32,brass);diamond(X+2,y+15,4,brass);diamond(X+2,y+15,2,p[0])}
     else if(j%2===0){diamond(x+16,y+16,11,p[2]+'99');diamond(x+16,y+16,8,p[0]);diamond(x+16,y+16,4,brass)}
    }
    if(k==='iwall'&&j===1&&i>=2&&i<m.w-2){
     if(a==='ori'&&id!=='bunko'){
      banner(x+2,y,28,28,(id==='someya'?[jade,blue,red,gold]:[gold,red])[i%(id==='someya'?4:2)])
     }else if(['etsuran','shoki','bunko','honbu','guard'].includes(id)){
      b(x,y,32,32,ink)
      for(let z=0;z<2;z++){
       for(let u=1;u<30;u+=4){
        const h=7+r(6),v=y+14+z*15-h
        b(x+u,v,3,h,pick(['#b54b31','#648489','#bbb886','#815143','#9781a4']));b(x+u,v+2,3,1,ivory)
       }
       b(x,y+14+z*15,32,2,'#a06e43')
      }
     }else if(['kikan','doryoku','kobo','kamaba'].includes(id)){
      b(x,y,32,32,'#2a2533')
      for(let v of [4,17]){b(x,y+v,32,10,'#753722');b(x,y+v+1,32,3,'#cb7339');b(x,y+v+2,32,1,brass);b(x+3,y+v-2,5,14,ink);b(x+4,y+v-1,2,12,'#8aa5a1')}
      if(i%3===0){o(x+16,y+16,11,11,ink);o(x+16,y+16,9,9,brass);o(x+16,y+16,7,7,'#fcecc8');l(x+16,y+16,x+20,y+11,'#ab3826',2)}
     }else if(['hakkogura','sairo','hakobiya','hozon'].includes(id)){
      b(x,y,32,32,'#37292a')
      for(let z=0;z<25;z++)b(x+4+z,y+3,1,26,['#744026','#b07839','#d49446','#b07839'][z%4])
      for(let v of [6,22]){b(x+3,y+v,27,4,ink);b(x+3,y+v,27,1,brass)}
      diamond(x+16,y+16,6,ivory);diamond(x+16,y+16,3,p[1])
     }else if(id==='hut'||id==='kiriki'){
      b(x,y,32,32,'#472f2a')
      for(let u=0;u<32;u+=6){b(x+u,y,2,32,'#7f5034');b(x+u,y+4,2,2,brass)}
      l(x+6,y+7,x+22,y+24,ink,5);l(x+7,y+7,x+23,y+24,'#d29254',2)
      l(x+10,y+3,x+3,y+10,'#96a2a2',4)
      if(i%2===0)lamp(x+25,y+13)
     }
    }
    if(k==='kfurn'||k==='kama'){o(x+16,y+19,9,6,ink);o(x+16,y+20,7,4,'#fb5920');diamond(x+16,y+20,4,ivory);lights.push([x+16,y+17,59,amber,.48])}
    if(k==='hearth')lights.push([x+16,y+15,85,amber,.63])
   }
  }
  return {c,lights,water,ears,fg}
 }
 const draw=T.dress.draw,sky=T.atmos.sky
 T.dress.draw=function(phase,g,m,S,V,cx,cy){
  if(m.id!=='roofway')draw.apply(this,arguments)
  if(phase!=='under'||m.id==='kazari')return
  if(!cache.has(m)){
   // 長時間の周回でも全区画の下絵を保持し続けない。
   if(cache.size>=5)cache.delete(cache.keys().next().value)
   cache.set(m,paint(m))
  }
  const {c,water,ears,fg}=cache.get(m)
  g.save();g.translate(-cx,-cy);g.drawImage(c,0,0)
  const t=performance.now()/730
  if(V.tideShown!==0||!['roofway','ashihara'].includes(m.id)){
   for(let [x,y] of water){
    if(x<cx-32||x>cx+640||y<cy-32||y>cy+360)continue
    g.fillStyle='rgba(173,255,241,'+(.19+.14*Math.sin(t+x+y))+')'
    g.fillRect(x+10+Math.round(7*Math.sin(t+x)),y+5+(x+y)%21,8,1)
   }
  }
  if(ears.length){g.globalAlpha=[.29,1,.08][V.tideShown];g.drawImage(fg,0,0)}
  g.restore()
 }
 T.atmos.sky=function(g,m,S,V,cx,cy){
  sky.apply(this,arguments)
  if(!cache.has(m))return
  g.save();g.globalCompositeOperation='lighter'
  for(let [X,Y,R,col,a] of cache.get(m).lights){
   let x=X-cx,y=Y-cy
   if(x<-R||y<-R||x>640+R||y>360+R)continue
   let v=g.createRadialGradient(x,y,0,x,y,R)
   const f=a*(S.time==='night'?1:.77)*(.94+.055*Math.sin(X+performance.now()/430))
   for(let [j,k] of [[0,1],[.4,.38],[1,0]])v.addColorStop(j,'rgba('+col+','+f*k+')')
   g.fillStyle=v;g.fillRect(x-R,y-R,2*R,2*R)
  }
  g.restore()
 }
})()
