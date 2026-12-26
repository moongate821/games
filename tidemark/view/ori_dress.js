// 写した元：art_requests\work\field_v08\ori_sample.js（Codex の織区画の手直し例 2026-12-22）。作者の「引き継ぎ書の内容に沿って」で採用し、中身は変えずに写した。
// 呼ぶ所：view\dress.js の DR.under.ori（人物より下）。染め屋＝破風と干し布、問屋＝低い緑の庇と反物、文書蔵＝高い瓦と太い両柱。第6便の本番絵が届いたら正面全体は重ねない（README の注意）。
// 織区画の作例。TG.dress.draw の under から呼ぶ。ゲームの状態には書き込まない。
function oriSample(g,map,S,V,cx,cy){
 if(map.id!=='ori')return
 g.save();g.translate(-cx,-cy)
 const ink='#201a2b',dark='#392336',wood='#743834',rust='#ac5637',honey='#e4974d',gold='#ffce79',cream='#fff0c4',blue='#253661',jade='#39878a'
 const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)}
 const beam=(x,y,w,h,c=wood,l=honey)=>{box(x,y,w,h,ink);box(x+1,y+1,w-2,h-2,c);box(x+1,y+1,w-2,1,l)}
 const gem=(x,y,c,r=3)=>{for(let j=-r;j<=r;j++){let k=r-Math.abs(j);box(x-k,y+j,k*2+1,1,c)}}
 const tile=(x,y)=>map.tiles[y]?.[x],t=V.tideShown
 // 水面の下で曲がる染め布。通路・幕・甕のマスは描かない。
 for(let y=Math.max(5,Math.floor(cy/32));y<=Math.min(22,Math.floor((cy+360)/32));y++)
 for(let x=Math.max(1,Math.floor(cx/32));x<=Math.min(38,Math.floor((cx+640)/32));x++){
 let X=32*x,Y=32*y,k=tile(x,y)
 if(k==='odye'){
 g.save();g.beginPath();g.rect(X,Y,32,32);g.clip()
 let light=x<20?'#ffc19e':'#89e8ff',edge=tile(x,y-1)!=='odye'
 if(edge){for(let j=0;j<4;j++)box(X,Y+j*4,32,4,['#170f2b8c','#20113960','#25124342','#28143822'][j])}
 if(tile(x-1,y)!=='odye')box(X,Y,4,32,'#180f3055')
 for(let j=0;j<32;j+=2){
 let v=Y+j
 let mid=(x<20?126:1154)+Math.round(42*Math.sin(v/39)+29*Math.cos(v/25))
 if(t>0&&Math.abs(mid-X)<80){
 g.globalAlpha=(t===1?.17:.12)*Math.min(1,(v-160)/36,Math.max(0,(362-v)/46))*(v%53<5?.23:1)
 box(mid-17,v,34,2,ink);box(mid-15,v,30,2,light);box(mid-13,v,26,2,ink)
 let r=Math.abs(v%32-16);if(r<=12){box(mid-r,v,2*r+1,2,light);if(r>4)box(mid-r+4,v,2*r-7,2,ink)}
 }
 }
 g.globalAlpha=1
 for(let j=0;j<3;j++){
 let u=(x*17+y*13+j*9)%27,v=(y*11+x*7+j*13)%30
 if((x+y+j)%3===0){g.globalAlpha=.36;box(X+u,Y+v,3+(x*3+y+j)%11,1,light);box(X+u+3,Y+v-2,4,1,light)}
 }
 g.restore()
 }
 if(k==='ovat'&&y<8){
 const red=x<20
 box(X,Y,32,32,red?['#631829','#842533','#b62d43'][t]:['#162040','#203f86','#335ea2'][t])
 for(let j=0;j<3;j++)box(X+2+j*9,Y+3+j*9,5,1,'#ffffff35')
 const oval=(a,b,w,h,col)=>{for(let j=-h;j<=h;j++){let r=Math.round(w*Math.sqrt(1-(j/(h+.15))**2));box(a-r,b+j,r*2+1,1,col)}}
 let u=X+16,v=Y+11+(x%2)*2
 oval(u,v+14,14,4,'#180d2b66');oval(u,v+6,12,11,ink);oval(u,v+6,11,10,wood)
 oval(u-2,v+6,8,9,rust);box(u-8,v+3,3,8,honey)
 oval(u,v,12,6,ink);oval(u,v,11,5,honey);oval(u,v,9,4,dark);oval(u,v+1,8,3,red?'#ad2343':'#233c77')
 box(u-6,v,7,1,red?'#ff9384':'#7cbde9');box(u-8,v+12,17,2,dark);box(u-7,v+12,11,1,gold)
 }
 if(k==='opath'){
 if(y===3&&tile(x,2)==='orock'){
 box(X,Y,32,6,'#36223866');beam(X,Y-11,32,11,'#463342','#84616a');box(X+2,Y-9,11,2,'#604859')
 }
 if(y===3&&['odoor','ogate'].includes(tile(x,2))){
 beam(X-4,Y,40,5,'#815349','#dfae71');beam(X-8,Y+5,48,5,'#866254','#e1b07f')
 }
 // 表通りの縁と屋敷から池へ向かう石の継ぎ目
 if(y===4&&tile(x,5)==='odye'){
 box(X,Y+24,32,8,dark);box(X+1,Y+25,30,4,'#76545a');box(X+1,Y+24,30,1,'#edc891')
 if(x%4===0)beam(X+11,Y+23,10,8,wood,gold)
 }
 if(x===9||x===30){if(y>=4&&y<=8){for(let u of [1,28])box(X+u,Y,3,32,'#60445766')}}
 if(y===3||y===4){box(X,Y,32,32,'#e4ad671e');if((x+2*y)%3!==0){box(X+4,Y+14,20,1,'#51374c38');box(X+4,Y+15,20,1,'#ffe0b342')}}
 }
 }
 function roof(x,y,w,col,hi,rows){
 for(let j=0;j<rows;j++){
 let u=x+3*(rows-j-1),v=y+7*j,W=w-6*(rows-j-1)
 box(u,v,W,8,ink);box(u+1,v+1,W-2,5,col)
 for(let p=u+3;p<u+W-4;p+=8){box(p,v+1,2,5,hi);box(p+2,v+1,2,6,ink);box(p+4,v+5,3,1,hi)}
 }
 beam(x-3,y+rows*7,w+6,5,dark,hi);for(let u of [x-4,x+w-3]){beam(u,y+rows*7-4,7,9,wood,gold)}
 }
 function hanging(x,y,w,h,col,hi){
 box(x+2,y+3,w,h,'#170f27a0');box(x,y,w,h,col);box(x+1,y,2,h,hi);box(x+w-3,y,1,h,ink)
 box(x,y+h-5,w,1,cream);box(x,y+h-3,w,1,hi)
 let mid=h<15?4:8;gem(x+(w>>1),y+mid,cream,h<15?2:3);gem(x+(w>>1),y+mid,col,1)
 }
 for(const [idx,l,n,d] of [[0,4,7,7],[1,17,8,21],[2,31,7,34]]){
 let x=l*32,w=n*32,D=d*32
 if(x>cx+650||x+w<cx-10||cy>125)continue
 box(x,32,w,64,ink);box(x+2,52,w-4,40,idx===2?'#ded3b6':idx===1?'#a96239':'#e4ae76')
 for(let u=x;u<x+w;u+=32){
 if(u===D)continue
 beam(u,55,5,39);beam(u+5,66,24,20,idx===2?blue:dark)
 for(let j=8;j<29;j+=4)box(u+j,68,2,16,idx===2?'#819099':rust)
 box(u+6,76,22,2,ink)
 }
 beam(x,88,w,8);box(x,96,w,4,'#220f2755');box(x+3,100,w-6,3,'#270e242b')
 if(idx===0){
 roof(x-3,26,w+6,'#24445a','#599397',4)
 beam(x+4,58,w-8,4)
 for(let u of [10,29,48,148,167,186])hanging(x+u,61,16,21+u%7,u<60?'#a92a49':'#214b79',u<60?'#ff7867':'#65bec7')
 for(let j=-36;j<=36;j++){let v=19+Math.floor(Math.abs(j)*.65);box(D+16+j,v,1,46-v,wood);box(D+16+j,v,1,4,ink);box(D+16+j,v+4,1,2,honey)}
 beam(D+13,25,6,22);beam(D-19,42,70,5)
 }else if(idx===1){
 roof(x-2,34,w+4,'#833f2d','#c57c44',3)
 for(let u of [8,40,72,174,206]){beam(x+u,77,29,15);for(let a=0;a<4;a++){let X=x+u+3+6*a;box(X,69+a%2*3,5,15,[jade,'#af3641','#daa143',blue][a]);box(X,70+a%2*3,5,2,cream)}}
 for(let u=x+2;u<x+w-15;u+=18)hanging(u,56,17,12,'#206261','#459c8c')
 }else{
 roof(x-4,22,w+8,'#293456','#526c92',5)
 for(let u of [x,x+w-14]){beam(u,35,14,61,blue,'#abb8b8');for(let j=0;j<4;j++)beam(u,40+j*14,14,4,ink,gold)}
 }
 beam(D-6,52,44,44,dark);box(D,56,32,40,'#120f21')
 beam(D-10,48,52,7,wood,gold)
 if(idx<2){
 for(let j=0;j<2;j++)hanging(D+1+16*j,56,14,19,idx?jade:blue,idx?'#51b897':'#5271ab')
 box(D+3,93,26,3,honey)
 }else if(!S.flags.or_code){
 for(let j of [0,16]){beam(D+j,55,16,40,blue,'#7e93a9');for(let o of [61,85])beam(D+j,o,16,4,ink,honey)}
 gem(D+16,74,gold,8);gem(D+16,74,ink,6);gem(D+16,74,gold,3)
 }
 for(let a of [-12,44]){
 let u=D+a;box(u-2,56,4,27,ink);beam(u-5,60,11,17,idx===2?jade:'#c23a31',gold);box(u-3,63,7,10,idx===2?'#83d3ca':'#ff9941');box(u-2,64,3,8,cream)
 }
 }
 g.restore()
}

