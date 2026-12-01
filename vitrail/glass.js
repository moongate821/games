/* VITRAIL glass: 丸窓を150片の硝子に割り、曲の絵を一片ずつ描く。 */
(function(root){
 'use strict';
 function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
 function build(N,seed=1){
  const rand=rng(seed*7919+13),pts=[];
  // 同心円に並べて少し揺らす → 薔薇窓の割り方
  const rings=[1,7,14,21,28,35,44];const total=rings.reduce((a,b)=>a+b,0);
  rings.forEach((n,k)=>{const r=k?(k-.12)/(rings.length-.35):0,off=rand();for(let i=0;i<n;i++){const a=(i+off+(rand()-.5)*.42)/n*Math.PI*2,rr=Math.max(0,r+(rand()-.5)*.07);pts.push([Math.cos(a)*rr,Math.sin(a)*rr]);}});
  if(total!==N)throw Error('shard count '+total);
  const disc=[];for(let i=0;i<72;i++){const a=i/72*Math.PI*2;disc.push([Math.cos(a),Math.sin(a)]);}
  return pts.map((p,i)=>{let poly=disc;
   for(let j=0;j<pts.length;j++){if(i===j)continue;const q=pts[j],dx=q[0]-p[0],dy=q[1]-p[1];if(dx*dx+dy*dy>.6)continue;const mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2,side=v=>(v[0]-mx)*dx+(v[1]-my)*dy;const out=[];
    for(let k=0;k<poly.length;k++){const a=poly[k],b=poly[(k+1)%poly.length],sa=side(a),sb=side(b);if(sa<=0)out.push(a);if((sa<0&&sb>0)||(sa>0&&sb<0)){const u=sa/(sa-sb);out.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]);}}
    poly=out;if(!poly.length)break;}
   const c=poly.reduce((s,v)=>[s[0]+v[0]/poly.length,s[1]+v[1]/poly.length],[0,0]);
   return{poly,c,r:Math.hypot(c[0],c[1]),turn:((Math.atan2(c[0],-c[1])/(2*Math.PI))%1+1)%1,tint:rand(),tilt:(rand()-.5)*.5};});
 }
 function path(ctx,poly,cx,cy,R){ctx.beginPath();poly.forEach((p,i)=>{const x=cx+p[0]*R,y=cy+p[1]*R;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();}
 /* level: 0〜1(その片の輝き) / -1 はまだ / crack はひび */
 function shard(ctx,s,img,cx,cy,R,level,hue){
  ctx.save();path(ctx,s.poly,cx,cy,R);ctx.clip();
  if(level<0){ctx.fillStyle=api.night?`hsl(${hue},26%,${17+s.tint*5}%)`:`hsla(${hue},28%,${90+s.tint*6}%,1)`;ctx.fillRect(cx-R,cy-R,2*R,2*R);ctx.globalAlpha=.2;if(img)ctx.drawImage(img,cx-R,cy-R,2*R,2*R);}
  else{
   ctx.fillStyle=`hsl(${hue},16%,${80+s.tint*8}%)`;ctx.fillRect(cx-R,cy-R,2*R,2*R);
   if(img){ctx.globalAlpha=.12+.88*level;const sx=s.tilt*.02*R;ctx.drawImage(img,cx-R+sx,cy-R+sx*.6,2*R,2*R);}
   ctx.globalAlpha=1;const x=cx+s.c[0]*R,y=cy+s.c[1]*R,g=ctx.createLinearGradient(x-R*.12,y-R*.14,x+R*.12,y+R*.14);g.addColorStop(0,`rgba(255,255,255,${.10+.22*level*s.tint})`);g.addColorStop(.5,'rgba(255,255,255,0)');g.addColorStop(1,`rgba(10,20,60,${.05+.12*(1-s.tint)})`);ctx.fillStyle=g;ctx.fillRect(cx-R,cy-R,2*R,2*R);
   if(level<.12){ctx.strokeStyle='rgba(60,70,110,.35)';ctx.lineWidth=Math.max(.6,R*.004);for(let k=0;k<3;k++){const a=s.tint*6+k*2.1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*R*.05,y+Math.sin(a)*R*.05);ctx.lineTo(x+Math.cos(a+.4)*R*.13,y+Math.sin(a+.4)*R*.13);ctx.stroke();}}
  }
  ctx.restore();path(ctx,s.poly,cx,cy,R);const L=api.lead;ctx.strokeStyle=level<0?L.off:L.col;ctx.lineWidth=level<0?Math.max(.7,R*.005):Math.max(L.w?.6:0.01,R*.011*L.w);ctx.lineJoin='round';ctx.stroke();
 }
 function frame(ctx,cx,cy,R){if(api.frameStyle){api.frameStyle.draw(ctx,cx,cy,R);return;}ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.strokeStyle='#3a4468';ctx.lineWidth=Math.max(2,R*.028);ctx.stroke();ctx.beginPath();ctx.arc(cx,cy,R*1.02,0,Math.PI*2);ctx.strokeStyle='#d9b978';ctx.lineWidth=Math.max(1,R*.012);ctx.stroke();}
 function draw(canvas,shards,img,levels,hue,pad=.05){const d=canvas.width,ctx=canvas.getContext('2d'),R=d/2*(1-pad);ctx.clearRect(0,0,d,d);shards.forEach((s,i)=>shard(ctx,s,img,d/2,d/2,R,levels?levels[i]:-1,hue));frame(ctx,d/2,d/2,R);}
 const pack=l=>l.map(v=>v<0?'x':Math.round(v*9)).join('');
 const unpack=s=>typeof s==='string'&&s.length===150?[...s].map(c=>c==='x'?-1:Number(c)/9):null;
 const api={night:false,lead:{col:'rgba(38,44,74,.82)',off:'rgba(120,140,180,.42)',w:1},frameStyle:null,build,shard,frame,draw,pack,unpack,path};root.VitrailGlass=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
