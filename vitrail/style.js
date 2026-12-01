/* VITRAIL style: 着せ替え。見た目と音色だけで、譜面・判定・採点には関わらない。 */
(function(root){
 'use strict';const T=Math.PI*2;
 /* 色の組 10: 内・外・両手(rgb)。*印は色の見え方の違いに配慮した組 */
 const palettes=[['sapphire','青と紅','36,86,199','207,58,98','185,138,53'],['citrus','藍と橙 *','0,74,140','214,94,0','90,90,90'],['teal','青緑と紫 *','0,112,102','126,56,150','120,96,20'],['mono','濃紺と灰 *','20,28,60','112,120,140','70,70,70'],['leaf','森と土','38,112,58','150,82,36','120,110,30'],['plum','藤と桃','98,72,178','206,74,140','150,110,60'],['sea','海と珊瑚','0,104,158','222,86,70','60,130,120'],['ember','炭と炎','60,60,74','204,70,30','180,120,20'],['mint','群青と若草','42,60,160','30,134,84','130,110,40'],['rose','葡萄と薔薇','92,30,92','200,40,70','160,120,70']].map(([id,name,a,b,c])=>({id,name,col:{0:a,1:b,2:c}}));
 /* 窓枠 12 */
 const ring=(x,cx,cy,r,c,w,dash)=>{x.beginPath();x.arc(cx,cy,r,0,T);x.strokeStyle=c;x.lineWidth=w;x.setLineDash(dash||[]);x.stroke();x.setLineDash([]);};
 const dots=(x,cx,cy,r,n,s,c,shape)=>{x.fillStyle=c;for(let i=0;i<n;i++){const a=i/n*T-T/4,px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r;x.save();x.translate(px,py);x.rotate(a+T/4);x.beginPath();if(shape==='tri'){x.moveTo(0,-s);x.lineTo(s,s);x.lineTo(-s,s);}else if(shape==='dia'){x.moveTo(0,-s);x.lineTo(s*.7,0);x.lineTo(0,s);x.lineTo(-s*.7,0);}else if(shape==='bar')x.rect(-s*.3,-s,s*.6,s*2);else if(shape==='petal')x.ellipse(0,0,s*.6,s*1.3,0,0,T);else x.arc(0,0,s,0,T);x.fill();x.restore();}};
 const frames=[
  ['lead','鉛と金',(x,a,b,r)=>{ring(x,a,b,r,'#3a4468',Math.max(2,r*.028));ring(x,a,b,r*1.02,'#d9b978',Math.max(1,r*.012));}],
  ['thin','細い銀',(x,a,b,r)=>{ring(x,a,b,r,'#7c88a6',Math.max(1.5,r*.012));ring(x,a,b,r*1.025,'#c9d2e4',Math.max(1,r*.006));}],
  ['pearl','真珠',(x,a,b,r)=>{ring(x,a,b,r,'#6a6f8c',Math.max(2,r*.018));dots(x,a,b,r*1.012,60,Math.max(1.4,r*.014),'#f2ead8');}],
  ['dial','文字盤',(x,a,b,r)=>{ring(x,a,b,r,'#2d3553',Math.max(2,r*.022));dots(x,a,b,r*.985,60,r*.008,'#e8dcb8','bar');dots(x,a,b,r*.98,12,r*.02,'#e8dcb8','bar');}],
  ['ivy','蔦の葉',(x,a,b,r)=>{ring(x,a,b,r,'#3d5a3c',Math.max(2,r*.018));dots(x,a,b,r*1.005,36,r*.02,'#5b8a4e','petal');}],
  ['sun','日輪',(x,a,b,r)=>{dots(x,a,b,r*1.02,40,r*.022,'#d9a441','tri');ring(x,a,b,r,'#8a5a1d',Math.max(2,r*.02));}],
  ['rope','撚り紐',(x,a,b,r)=>{ring(x,a,b,r,'#7a5a3a',Math.max(3,r*.03));ring(x,a,b,r,'#d8b98a',Math.max(2,r*.02),[r*.03,r*.02]);}],
  ['gear','歯車',(x,a,b,r)=>{dots(x,a,b,r*1.02,48,r*.02,'#6d5a42','bar');ring(x,a,b,r,'#8c7455',Math.max(3,r*.034));ring(x,a,b,r,'#d7c19a',Math.max(1,r*.006));}],
  ['rose','薔薇',(x,a,b,r)=>{ring(x,a,b,r,'#8b2f4a',Math.max(2,r*.022));dots(x,a,b,r,24,r*.024,'#c8577a');dots(x,a,b,r,24,r*.011,'#f3c6d2');}],
  ['ice','氷柱',(x,a,b,r)=>{ring(x,a,b,r,'#7fb4d6',Math.max(2,r*.02));dots(x,a,b,r*.985,72,r*.018,'#d8f0fb','dia');}],
  ['bead','硝子玉',(x,a,b,r)=>{ring(x,a,b,r,'#3a4468',Math.max(2,r*.02));for(let i=0;i<30;i++){const t=i/30*T;x.beginPath();x.arc(a+Math.cos(t)*r,b+Math.sin(t)*r,r*.02,0,T);x.fillStyle=`hsl(${i*12},62%,58%)`;x.fill();}}],
  ['ink','墨の一筆',(x,a,b,r)=>{for(let i=0;i<120;i++){const t=i/120*T-T/4;x.beginPath();x.arc(a,b,r,t,t+T/119);x.strokeStyle='#1d2233';x.lineWidth=Math.max(1.2,r*(.008+.03*(i/120)));x.stroke();}}]
 ].map(([id,name,draw])=>({id,name,draw}));
 /* 針 12 */
 const line=(x,a,b,c,w)=>{x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.strokeStyle=c;x.lineWidth=w;x.lineCap='round';x.stroke();};
 const mid=(a,b,k)=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k});
 const tipShape=(x,a,b,n,c,kind)=>{const t=Math.atan2(b.y-a.y,b.x-a.x);x.save();x.translate(b.x,b.y);x.rotate(t);x.beginPath();if(kind==='arrow'){x.moveTo(n*.9,0);x.lineTo(-n*.2,n*.5);x.lineTo(-n*.2,-n*.5);}else if(kind==='round')x.arc(0,0,n*.42,0,T);else if(kind==='star')for(let i=0;i<10;i++){const r=i%2?n*.25:n*.62;x[i?'lineTo':'moveTo'](Math.cos(i*T/10)*r,Math.sin(i*T/10)*r);}else if(kind==='dia'){x.moveTo(n*.7,0);x.lineTo(0,n*.36);x.lineTo(-n*.7,0);x.lineTo(0,-n*.36);}else if(kind==='heart'){x.moveTo(n*.55,0);x.bezierCurveTo(n*.1,n*.7,-n*.6,n*.5,-n*.15,0);x.bezierCurveTo(-n*.6,-n*.5,n*.1,-n*.7,n*.55,0);}else if(kind==='moon'){x.arc(0,0,n*.5,.7,T-.7);x.arc(n*.24,0,n*.36,T-.9,.9,true);}x.closePath();x.fillStyle=c;x.fill();x.restore();};
 const needles=[
  ['gold','金の針',(x,a,b)=>{line(x,a,b,'#fff',9);line(x,a,b,'#a87a24',4);}],
  ['arrow','矢じり',(x,a,b,n)=>{line(x,a,b,'#fff',8);line(x,a,b,'#3a4468',3.5);tipShape(x,a,b,n,'#3a4468','arrow');}],
  ['light','一筋の光',(x,a,b)=>{line(x,a,b,'rgba(255,214,120,.45)',18);line(x,a,b,'rgba(255,236,180,.9)',8);line(x,a,b,'#b8862a',2.5);}],
  ['twin','二本針',(x,a,b)=>{const dx=-(b.y-a.y),dy=b.x-a.x,l=Math.hypot(dx,dy)||1,o=4;for(const s of[-o,o])line(x,{x:a.x+dx/l*s,y:a.y+dy/l*s},{x:b.x+dx/l*s,y:b.y+dy/l*s},'#8b5a1c',2.6);}],
  ['quill','羽根',(x,a,b,n)=>{line(x,a,b,'#fff',7);line(x,a,b,'#4c5a86',2.5);for(let i=2;i<9;i++){const p=mid(a,b,i/9),t=Math.atan2(b.y-a.y,b.x-a.x);for(const s of[-1,1])line(x,p,{x:p.x+Math.cos(t+s*2.4)*n*.55,y:p.y+Math.sin(t+s*2.4)*n*.55},'rgba(76,90,134,.6)',1.6);}}],
  ['star','星の針',(x,a,b,n)=>{line(x,a,b,'#fff',8);line(x,a,b,'#c08a1e',3);tipShape(x,a,b,n,'#c08a1e','star');}],
  ['rose','薔薇の針',(x,a,b,n)=>{line(x,a,b,'#fff',8);line(x,a,b,'#a32a50',3);tipShape(x,a,b,n,'#a32a50','heart');}],
  ['dotted','光の粒',(x,a,b,n)=>{for(let i=0;i<=8;i++){const p=mid(a,b,i/8);x.beginPath();x.arc(p.x,p.y,n*(.12+.02*i),0,T);x.fillStyle='#a87a24';x.fill();}}],
  ['moon','月の針',(x,a,b,n)=>{line(x,a,b,'#fff',8);line(x,a,b,'#5a5f9a',3);tipShape(x,a,b,n,'#5a5f9a','moon');}],
  ['blade','硝子の刃',(x,a,b,n)=>{const dx=-(b.y-a.y),dy=b.x-a.x,l=Math.hypot(dx,dy)||1,w=n*.3;x.beginPath();x.moveTo(a.x+dx/l*w,a.y+dy/l*w);x.lineTo(b.x,b.y);x.lineTo(a.x-dx/l*w,a.y-dy/l*w);x.closePath();x.fillStyle='rgba(150,205,235,.85)';x.fill();x.strokeStyle='#2c5f86';x.lineWidth=1.6;x.stroke();}],
  ['dia','菱の針',(x,a,b,n)=>{line(x,a,b,'#fff',7);line(x,a,b,'#14746c',3);tipShape(x,a,mid(a,b,.5),n,'#14746c','dia');tipShape(x,a,b,n*.8,'#14746c','dia');}],
  ['bold','太い黒',(x,a,b)=>{line(x,a,b,'#fff',13);line(x,a,b,'#141a30',7);}]
 ].map(([id,name,draw])=>({id,name,draw}));
 /* 叩いたときのかけら 12: [形, 数, 速さ, 重力, 大きさ, 回転] */
 const bursts=[['shard','硝子のかけら','tri',14,1,0,1],['petal','花びら','petal',12,.6,40,1.5],['star','星くず','star',12,.9,0,1.1],['drop','しずく','drop',12,.8,180,1],['snow','雪','snow',10,.5,30,1.3],['note','音符','note',6,.7,-60,1.7],['dust','光の粉','dot',26,.9,0,.5],['feather','羽','line',12,.55,50,1.5],['spark','火花','line',20,1.6,120,.9],['bubble','泡','ring',10,.6,-90,1.4],['leaf','木の葉','leaf',9,.6,70,1.6],['cross','十字の光','cross',10,.9,0,1.2]].map(([id,name,kind,n,v,g,s])=>({id,name,kind,n,v,g,s}));
 function bit(x,k,s,rot,col,a){x.save();x.rotate(rot);x.fillStyle=x.strokeStyle=`rgb(${col})`;x.lineWidth=Math.max(1,s*.35);x.beginPath();
  if(k==='tri'){x.moveTo(0,-s);x.lineTo(s*.6,s*.7);x.lineTo(-s*.7,s*.4);x.fill();}
  else if(k==='petal'){x.ellipse(0,0,s*.55,s,0,0,T);x.fill();}
  else if(k==='star'){for(let i=0;i<8;i++){const r=i%2?s*.35:s;x[i?'lineTo':'moveTo'](Math.cos(i*T/8)*r,Math.sin(i*T/8)*r);}x.fill();}
  else if(k==='drop'){x.moveTo(0,-s*1.2);x.quadraticCurveTo(s,s*.3,0,s*.8);x.quadraticCurveTo(-s,s*.3,0,-s*1.2);x.fill();}
  else if(k==='snow'){for(let i=0;i<3;i++){x.moveTo(Math.cos(i*T/6)*s,Math.sin(i*T/6)*s);x.lineTo(-Math.cos(i*T/6)*s,-Math.sin(i*T/6)*s);}x.stroke();}
  else if(k==='note'){x.rotate(-rot);x.ellipse(0,s*.6,s*.5,s*.38,-.4,0,T);x.fill();x.beginPath();x.moveTo(s*.42,s*.5);x.lineTo(s*.42,-s);x.lineTo(s,-s*.6);x.stroke();}
  else if(k==='dot'){x.arc(0,0,s,0,T);x.fill();}
  else if(k==='line'){x.moveTo(-s,0);x.lineTo(s,0);x.stroke();}
  else if(k==='ring'){x.arc(0,0,s,0,T);x.stroke();}
  else if(k==='leaf'){x.moveTo(0,-s);x.quadraticCurveTo(s,0,0,s);x.quadraticCurveTo(-s,0,0,-s);x.fill();}
  else{x.moveTo(-s,0);x.lineTo(s,0);x.moveTo(0,-s);x.lineTo(0,s);x.stroke();}
  x.restore();}
 /* 硝子の音色 12: 倍音[比,強さ,長さ倍率], 波形, 立ち上がり秒 */
 const timbres=[['glass','硝子',[[1,.2,1],[2.76,.07,.5],[5.4,.03,.22]],'sine',.002],['celesta','チェレスタ',[[1,.2,1.1],[4,.06,.4]],'sine',.002],['bell','鐘',[[1,.15,1.8],[2,.09,1.4],[2.4,.07,1.1],[3,.04,.7]],'sine',.003],['harp','ハープ',[[1,.2,.9],[2,.1,.5],[3,.05,.3]],'triangle',.003],['box','オルゴール',[[1,.17,.9],[3.01,.06,.35],[6.1,.03,.15]],'sine',.001],['wood','木琴',[[1,.28,.22],[3.9,.1,.08]],'sine',.001],['drop','水滴',[[1,.24,.16],[1.5,.1,.1]],'sine',.004],['choir','遠い声',[[1,.11,1.2],[1.004,.11,1.2],[2,.04,1]],'triangle',.05],['bow','弓',[[1,.07,.8],[2,.05,.7],[3,.03,.6]],'sawtooth',.04],['click','かちり',[[4,.1,.04],[7,.06,.03]],'square',.001],['koto','琴',[[1,.2,.7],[2.01,.12,.4],[5,.05,.15]],'triangle',.001],['organ','小さなオルガン',[[1,.1,.45],[2,.08,.45],[4,.04,.4]],'sine',.015]].map(([id,name,parts,wave,attack])=>({id,name,parts,wave,attack}));
 /* 背景 12 (うち夜4): hueは曲の色 */
 const backs=[['song','曲の色',h=>`radial-gradient(90% 70% at 50% 46%,#fff 0,hsl(${h} 46% 95%) 55%,hsl(${h} 40% 88%) 100%)`],['white','白い画廊',()=>'linear-gradient(#fff,#eef1f6)'],['dawn','夜明け',()=>'linear-gradient(#dfe6fb,#fbe9e2 60%,#fff3dc)'],['sea','浅い海',()=>'linear-gradient(#e6f7f8,#cfe9ef 60%,#b9dbe8)'],['paper','古い楽譜',()=>'linear-gradient(120deg,#f8f1e0,#efe4cb)'],['mist','朝霧',()=>'radial-gradient(80% 60% at 50% 40%,#fff,#e3e8ec 70%,#ccd5da)'],['leaf','木漏れ日',()=>'radial-gradient(70% 50% at 30% 20%,#fdfff2,#e7f2dc 60%,#cfe3c4)'],['sakura','花曇り',()=>'linear-gradient(#fdf2f5,#f6e1e8 60%,#efd3de)'],['chapel','夜の礼拝堂',()=>'radial-gradient(80% 60% at 50% 45%,#2b335c,#171c38 60%,#0c1024)',1],['deep','深い水底',()=>'linear-gradient(#12344a,#0a2136 60%,#061524)',1],['aurora','極光',h=>'linear-gradient(160deg,#123038,#1c2a52 45%,#2a1d4c)',1],['ink','墨の夜',()=>'radial-gradient(70% 60% at 50% 45%,#30323a,#17181d)',1]].map(([id,name,css,night])=>({id,name,css,night:!!night}));
 /* 鉛線(硝子のつなぎ目) 8: [色, 太さ倍率, 未完の色] */
 const leads=[['classic','鉛','rgba(38,44,74,.82)',1,'rgba(120,140,180,.42)'],['gold','金継ぎ','rgba(176,130,44,.95)',1,'rgba(190,165,110,.5)'],['white','白い目地','rgba(255,255,255,.92)',1.2,'rgba(255,255,255,.8)'],['thin','髪の毛ほど','rgba(38,44,74,.7)',.35,'rgba(120,140,180,.28)'],['bold','太い鉄','rgba(20,22,34,.95)',2.1,'rgba(90,100,130,.5)'],['copper','銅','rgba(140,78,46,.92)',1.1,'rgba(180,140,120,.45)'],['none','つなぎ目なし','rgba(0,0,0,0)',0,'rgba(120,140,180,.22)'],['violet','菫色','rgba(86,62,140,.85)',1,'rgba(150,140,190,.4)']].map(([id,name,col,w,off])=>({id,name,col,w,off}));
 /* 音の形 6: 内・外・両手の中身 */
 const star=(x,k)=>{for(let i=0;i<8;i++){const r=i%2?k*.44:k,a=i*T/8-T/4;x[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}};
 const shapes=[['basic','丸と菱',[(x,r)=>x.arc(0,0,r*.62,0,T),(x,r)=>{const k=r*.74;x.moveTo(0,-k);x.lineTo(k,0);x.lineTo(0,k);x.lineTo(-k,0);},(x,r)=>star(x,r*.82)]],['tri','三角と四角',[(x,r)=>{const k=r*.72;x.moveTo(0,-k);x.lineTo(k*.87,k*.5);x.lineTo(-k*.87,k*.5);},(x,r)=>x.rect(-r*.5,-r*.5,r,r),(x,r)=>star(x,r*.82)]],['lr','左右の矢印',[(x,r)=>{x.moveTo(-r*.66,0);x.lineTo(r*.4,-r*.6);x.lineTo(r*.4,r*.6);},(x,r)=>{x.moveTo(r*.66,0);x.lineTo(-r*.4,-r*.6);x.lineTo(-r*.4,r*.6);},(x,r)=>{x.moveTo(-r*.8,0);x.lineTo(0,-r*.5);x.lineTo(r*.8,0);x.lineTo(0,r*.5);}]],['flower','花と葉',[(x,r)=>{for(let i=0;i<5;i++){const a=i*T/5;x.moveTo(0,0);x.arc(Math.cos(a)*r*.36,Math.sin(a)*r*.36,r*.27,0,T);}},(x,r)=>{x.moveTo(0,-r*.78);x.quadraticCurveTo(r*.8,0,0,r*.78);x.quadraticCurveTo(-r*.8,0,0,-r*.78);},(x,r)=>star(x,r*.82)]],['bar','横棒と縦棒',[(x,r)=>x.rect(-r*.62,-r*.22,r*1.24,r*.44),(x,r)=>x.rect(-r*.22,-r*.62,r*.44,r*1.24),(x,r)=>{x.rect(-r*.62,-r*.2,r*1.24,r*.4);x.rect(-r*.2,-r*.62,r*.4,r*1.24);}]],['solid','塗りつぶし',[(x,r)=>x.arc(0,0,r,0,T),(x,r)=>x.arc(0,0,r,0,T),(x,r)=>x.arc(0,0,r,0,T)]]].map(([id,name,draw])=>({id,name,draw}));
 /* 判定の言葉 6 */
 const words=[['en','PERFECT / GREAT / GOOD / MISS',['PERFECT','GREAT','GOOD','MISS']],['jp','ぴたり / よし / まずまず / ひび',['ぴたり','よし','まずまず','ひび']],['kanji','澄 / 響 / 微 / 罅',['澄','響','微','罅']],['mark','◎ / ○ / △ / ×',['◎','○','△','×']],['short','P / G / O / M',['P','G','O','M']],['glass','CLEAR / CHIME / FAINT / CRACK',['CLEAR','CHIME','FAINT','CRACK']]].map(([id,name,l])=>({id,name,map:{PERFECT:l[0],GREAT:l[1],GOOD:l[2],MISS:l[3]}}));
 const sets={frame:['窓枠',frames],needle:['針',needles],burst:['かけら',bursts],timbre:['硝子の音色',timbres],back:['演奏の背景',backs],palette:['色の組',palettes],lead:['鉛線',leads],shape:['音の形',shapes],words:['判定の言葉',words]};
 const get=(kind,id)=>sets[kind][1].find(v=>v.id===id)||sets[kind][1][0];
 root.VitrailStyle={sets,get,bit};if(typeof module!=='undefined')module.exports=root.VitrailStyle;
})(globalThis);
