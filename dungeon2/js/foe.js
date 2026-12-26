// 魔物と人：ドット絵（色＋凹凸）の板を、3Dの光で照らして立たせる
import {T,M,U,scene,cam} from './gfx.js'
import {FOE,BOSS} from './data.js'
import * as P from './fx.js'
const TL=new T.TextureLoader,tex=new Map;const url=n=>globalThis.ASSETS?.[n]||'素材/'+n
export const loadTex=(n,srgb)=>{if(tex.has(n))return tex.get(n);const p=new Promise((ok,ng)=>TL.load(url(n),t=>{t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;if(srgb)t.colorSpace=T.SRGBColorSpace;ok(t)},undefined,()=>ng(Error('絵がない '+n))));tex.set(n,p);return p}
export const ready=ids=>Promise.all(ids.flatMap(k=>[loadTex('m_'+k+'.webp',1),loadTex('n_'+k+'.webp',0)]))
// 順番の印：半分ずつ縮めて、つぶれない小さな絵を作る（覚えておく）
const icos=new Map;export function ico(id){if(icos.has(id))return icos.get(id);const p=tex.get('m_'+id+'.webp');let u='';p?.then(t=>{const m=t.image,w=m.width,h=m.height,s=Math.min(w,h)*.66;let c=document.createElement('canvas'),n=Math.min(512,Math.ceil(s));c.width=c.height=n;c.getContext('2d').drawImage(m,(w-s)/2,h*.03,s,s,0,0,n,n);while(n>128){const d=document.createElement('canvas');n=Math.max(96,n>>1);d.width=d.height=n;const q=d.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(c,0,0,n,n);c=d}icos.set(id,c.toDataURL('image/png'))});return u}
const geo=new T.PlaneGeometry(1,1,14,18);geo.translate(0,.5,0);geo.keep=true
const flat=new T.PlaneGeometry(1,1,1,1);flat.translate(0,.5,0);flat.keep=true
export const live=new Set
// ---- 生き物らしさ：板を細かく分けて、形ごとにゆらす
// c 布や毛のゆれ／f 炎・水・風の うねり／w 羽ばたき／b 胸の呼吸／s 体のゆすり／q 速さ
// g 光る色 [色, 近さ, 強さ]／p 体から出る粒 [種類, 1秒の数, 左, 右, 下, 上]（絵の中の場所。左右は -.5〜.5）
const L=(c,f,w,b,s=0,q=1)=>[c,f,w,b,s,q]
export const MOVE={
 gob:{m:L(.5,0,0,1.2,.5,1.5)},gobar:{m:L(.4,0,0,.9,.2,1.1)},ant:{m:L(.15,0,0,.7,.6,2.2),g:[0xa8ff20,.42,1.5],p:['san',7,-.46,-.2,.1,.35]},water:{m:L(0,1,0,.6,0,1),g:[0x60b8ff,.6,.35],p:['mizu',13,-.4,.4,.05,.9]},
 skel:{m:L(.25,0,0,.5,.55,1.7),p:['hone',2.4,-.25,.25,.3,.7]},skelar:{m:L(.35,0,0,.5,.3,1.5),p:['hone',2,-.2,.2,.3,.7]},scream:{m:L(.3,0,0,1.5,1.1,.8),p:['yodare',2.2,-.36,-.26,.62,.72]},bone:{m:L(.6,0,0,.7,.2,.9),p:['hone',2,-.2,.3,.2,.6]},
 orc:{m:L(.4,0,0,1.8,.35,.9),p:['iki',.55,-.08,.04,.72,.78]},orcsh:{m:L(.55,0,0,1.1,.4,1),g:[0xc040ff,.5,1.6],p:['murasaki',9,.24,.46,.55,.82]},fire:{m:L(0,1.35,0,.5,0,1.7),g:[0xff8a20,.75,1.1],p:['hi',26,-.35,.4,.1,1]},bear:{m:L(.32,0,0,2,.7,.8),p:['iki',.9,-.36,-.26,.66,.74]},
 mantis:{m:L(.15,0,.35,.6,.7,2.3)},wolf:{m:L(.75,.25,0,1.2,.35,1.3),g:[0xa050ff,.42,1.5],p:['kage',11,-.1,.45,.45,.95]},wind:{m:L(0,1.5,0,.4,0,2),g:[0x90fff0,.5,.25],p:['kaze',10,-.45,.45,.05,.9]},beetle:{m:L(.1,0,0,.7,.45,2),g:[0xff5020,.3,1.8]},
 imp:{m:L(.2,0,1,.7,.5,1.9),g:[0xffb030,.2,.9],p:['hi',2.5,-.2,.2,.2,.6]},priest:{m:L(.85,0,0,.6,.1,.8),g:[0xb040ff,.5,1.6],p:['murasaki',11,-.42,.46,.7,.95]},incu:{m:L(.4,0,.85,.8,.3,1.2),g:[0xc050ff,.4,1.4],p:['murasaki',9,-.34,-.2,.62,.8]},hell:{m:L(.85,0,0,.9,.15,1),g:[0xff6a10,.45,1.7],p:['hi',15,-.48,-.28,.5,1]},
 abyss:{m:L(1,0,0,.7,.1,.7),g:[0xb060ff,.4,1.5],p:['kage',11,-.48,.45,.05,.5]},apost:{m:L(1,.12,0,.5,.1,.7),g:[0xe040ff,.42,1.7],p:['murasaki',14,-.44,-.24,.6,.85]},eater:{m:L(.5,.18,0,2.2,.9,.7),p:['yodare',4,-.05,.15,.4,.6]},sdragon:{m:L(.2,0,.8,1.4,.4,.8),g:[0xb050ff,.4,1.3],p:['kage',14,-.3,.45,.3,.9]},
 b_water:{m:L(.2,.8,0,.5,0,.8),g:[0x60b8ff,.5,.35],p:['mizu',26,-.45,.45,.02,.95]},b_dull:{m:L(.7,0,0,1,.3,.6),g:[0x40e0ff,.35,2.2],p:['hibana',4,-.12,.12,.8,.95]},b_dragon:{m:L(.12,0,.75,1.5,.35,.7),g:[0xff9a18,.24,1.1],p:['hi',30,-.45,.45,.3,.95]},b_wyvern:{m:L(.35,0,1.25,.9,.3,1),g:[0xb0ffe0,.3,.4],p:['hane',9,-.5,.5,.4,1]},
 b_lich:{m:L(.6,0,0,.7,.45,1.2),g:[0xc070ff,.42,1.7],p:['onpu',13,-.45,.45,.1,.85]},b_void:{m:L(.6,0,0,.7,.1,.6),g:[0xd050ff,.42,1.7],p:['kage',14,-.4,.4,.05,.6]},nihil:{m:L(.2,.1,.9,1.5,.4,.6),g:[0xb050ff,.42,1.5],p:['kage',28,-.45,.45,.1,.95]},king:{m:L(.5,0,.2,.7,.05,.5),g:[0xff3040,.35,1.2],p:['kage',12,-.45,.45,.1,.8]},
 kyaku0:{m:L(.45,0,0,.5,.7,.5)},kyaku1:{m:L(.8,0,0,.5,.6,.5)},kyaku2:{m:L(.3,0,0,.5,.7,.5),g:[0x60c0ff,.5,2],p:['aoi',5,.22,.46,.82,1]},rito:{m:L(.5,0,0,.6,.1,.9)}}
const VS=`{vec2 p=position.xy;float ax=abs(p.x),t=uM2.z+uM2.w;
 // 胸の呼吸と、体のゆすり（足もとは動かない）
 float br=sin(t*1.9);transformed.x*=1.+br*.012*uM.w*exp(-pow((p.y-.6)/.24,2.));transformed.y+=br*.006*uM.w*smoothstep(.15,.7,p.y);
 float sw=sin(t*1.15)*.5+sin(t*.67+1.)*.5;transformed.x+=sw*.012*uM2.x*smoothstep(.12,1.,p.y);
 // 布・毛：体の外がわと すそが、おくれて ゆれる
 float cw=smoothstep(.12,.46,ax)*(1.-.45*smoothstep(.55,.95,p.y));transformed.x+=sin(t*2.3-p.y*7.-ax*5.)*.02*uM.x*cw;transformed.y+=sin(t*2.7+p.x*9.)*.009*uM.x*cw;
 // 炎・水・風：下から上へ うねる
 transformed.x+=(sin(p.y*8.-t*4.2)*.026+sin(p.y*17.-t*7.1)*.009)*uM.y*(.25+p.y);transformed.y+=sin(p.x*13.+t*5.)*.012*uM.y*smoothstep(.1,1.,p.y);
 // 羽：付け根から先へ、手前と奥へ 打つ
 float ww=smoothstep(.13,.5,ax)*smoothstep(.36,.72,p.y),fl=sin(t*2.6-ax*1.6);transformed.x*=1.-uM.z*ww*(.09+.09*fl);transformed.y+=fl*.05*uM.z*ww;transformed.z+=fl*.16*uM.z*ww;
 // 丸み：まん中を少し手前へ（板に見えないように）
 transformed.z+=(.25-p.x*p.x)*.5*uM2.y;}`
// 体から出る粒
const rr=(a,b)=>a+(b-a)*Math.random()
const EMIT={hi:()=>({vy:rr(.5,1.3),vx:rr(-.2,.2),s:rr(.04,.09),l:rr(.5,1),c:0xffb040,c2:0xc02008,k:1,p:2}),mizu:()=>({vy:rr(-.2,.3),g:3,s:rr(.03,.07),l:rr(.5,.9),c:0x90d8ff,k:8,p:1.1,a:.2}),san:()=>({vy:-.1,g:4,s:rr(.04,.07),l:.7,c:0xb0ff30,k:8,p:1.7}),hone:()=>({vy:-.1,g:1.4,vx:rr(-.1,.1),s:.03,l:.9,c:0xd8ccb0,k:6,p:.5}),yodare:()=>({g:5,s:.045,l:.6,c:0xd8e8d0,k:8,p:.7,a:.2}),iki:()=>({vy:.25,vx:rr(-.35,-.1),s:.14,s2:.5,l:1.3,c:0xc8d0d8,k:5,a:.12,p:.3}),
 murasaki:()=>({vy:rr(.3,.8),vx:rr(-.15,.15),s:rr(.04,.09),l:rr(.5,1),c:0xe070ff,c2:0x5010a0,k:1,p:2}),kage:()=>({vy:rr(.15,.5),vx:rr(-.2,.2),s:rr(.12,.22),s2:.4,l:rr(.7,1.3),c:0x6a30b0,k:5,a:.35,p:.42}),kaze:()=>({vy:rr(.1,.5),vx:rr(-1,1),vz:rr(-.6,.6),s:rr(.05,.09),l:.8,c:0xc8fff4,k:9,p:1}),hane:()=>({vy:rr(-.5,.1),vx:rr(-.5,.5),s:.1,l:2,c:0xe8fff8,k:7,p:.8,a:.6,r:rr(0,6),vr:rr(-2,2)}),hibana:()=>({vy:rr(0,.6),vx:rr(-.5,.5),g:4,s:.05,l:.6,c:0x70e8ff,k:1,p:2}),onpu:()=>({vy:rr(.1,.5),vx:rr(-.3,.3),s:rr(.05,.1),l:1.1,c:0xd090ff,k:Math.random()<.5?6:9,p:1.2,vr:rr(-1,1)}),aoi:()=>({vy:rr(.3,.7),s:.05,l:.6,c:0x80d0ff,c2:0x2040c0,k:1,p:2})}
export class Sprite{constructor(id,h,kind=1){live.add(this);this.id=id;this.h=h;this.g=new T.Group;this.w=1;this.flash=new T.Vector4(1,1,1,0);this.dis={value:0};this.gho={value:0};this.t=Math.random()*9;this.off=new T.Vector3;this.sc=1;this.tilt=0;this.fly=0;this.breath=1;this.sleep=0;this.still=0;this.go=0;this.sq=0;this.em=0;this.kind=kind;const d=this.d=MOVE[id];this.u1=new T.Vector4(...(d?d.m:[0,0,0,0]).slice(0,4));this.u2=new T.Vector4(d?d.m[4]:0,d?1:0,0,Math.random()*9);scene.add(this.g)}
 async load(){const[m,n]=await Promise.all([loadTex('m_'+this.id+'.webp',1),loadTex('n_'+this.id+'.webp',0)]);this.w=m.image.width/m.image.height;const d=this.d,G=d?.g,u={uF:{value:this.flash},uD:this.dis,uS:this.gho,uM:{value:this.u1},uM2:{value:this.u2},uGc:{value:new T.Color(G?G[0]:0)},uGp:{value:new T.Vector2(G?G[1]:.001,G?G[2]:0)}};
  this.mat=M({map:m,normalMap:n,alphaTest:.45,side:T.DoubleSide,roughness:.8},this.kind,{u,...(d?{vd:'uniform vec4 uM,uM2;\n',ve:VS}:{}),fd:'uniform vec4 uF;uniform float uD,uS;uniform vec3 uGc;uniform vec2 uGp;\n',fe:`totalEmissiveRadiance+=uF.rgb*uF.a+diffuseColor.rgb*.03;if(uS>0.){diffuseColor.rgb*=mix(1.,smoothstep(-.02,.45,vMapUv.y),min(1.,uS*1.3));float y=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.68,1.)*(y+.02),uS*.7)*(.72-.27*uS);totalEmissiveRadiance+=mix(diffuseColor.rgb,vec3(.22,.5,1.)*y,.6)*uS*(.5+.12*sin(uT*1.7+vMapUv.y*5.));}if(uGp.y>0.){vec3 q=diffuseColor.rgb;float mx=max(q.r,max(q.g,q.b)),k=(1.-smoothstep(uGp.x*.55,uGp.x,distance(normalize(q+.004),normalize(uGc+.004))))*smoothstep(.1,.55,mx);totalEmissiveRadiance+=q*k*uGp.y*(.86+.14*sin(uT*5.+vMapUv.y*11.));}if(uD>0.){vec2 q=floor(vMapUv*90.);float n=fract(sin(dot(q,vec2(12.98,78.2)))*43758.5)*.6+.4*(1.-vMapUv.y);if(n<uD)discard;totalEmissiveRadiance+=vec3(1.,.6,.25)*smoothstep(uD+.1,uD,n)*3.*step(.02,uD);}`});
  this.mat.normalScale.set(1.25,1.25);this.m=new T.Mesh(d?geo:flat,this.mat);this.m.castShadow=true;this.m.receiveShadow=true;this.g.add(this.m);this.apply();return this}
 at(x,y,z){const p=this.g.position;if(this.d)this.sp=Math.hypot(x-p.x,z-p.z);p.set(x,y,z);return this}
 // 歩く時の はね と かしぎ、打たれた時の つぶれ
 apply(){if(!this.m)return;const br=this.breath*(1-this.still),b=1+Math.sin(this.t*1.9)*.014*br,w=Math.abs(Math.sin(this.t*7))*this.go,q=this.sq*Math.sin(this.sq*9);this.m.scale.set(this.h*this.w*this.sc*(2-b)*(1+q*.1),this.h*this.sc*b*(1-q*.09),this.h*this.sc);this.m.position.set(this.off.x,this.off.y+w*.055*this.h+this.fly*(1+Math.sin(this.t*1.5)*.25*(1-this.still)),this.off.z);this.m.rotation.z=this.tilt+Math.sin(this.t*1.1)*.008*br+Math.sin(this.t*7)*.035*this.go}
 tick(dt){const k=(this.sleep?.35:1)*(1-this.still);this.t+=dt*k;if(this.d){this.u2.z+=dt*k*this.d.m[5];const v0=Math.min(1,(this.sp||0)/Math.max(dt,.001)/2.2);this.go+=((v0>.12?v0:0)-this.go)*Math.min(1,dt*8);this.sp=0;this.sq=Math.max(0,this.sq-dt*2.6);if(this.u2.y)this.emit(dt*k)}const c=cam.getWorldPosition(v),p=this.g.position;this.g.rotation.y=Math.atan2(c.x-p.x,c.z-p.z);if(this.flash.w>0)this.flash.w=Math.max(0,this.flash.w-dt*5);this.apply()}
 emit(dt){const e=this.d.p;if(!e||!this.g.visible||!this.m||U.uEar.value>.5||this.dis.value>.05||this.sleep)return;const p=this.g.position,c=cam.getWorldPosition(v);if((c.x-p.x)**2+(c.z-p.z)**2>130)return;this.em+=dt*e[1];while(this.em>1){this.em--;const q=va.set(this.off.x+rr(e[2],e[3])*this.h*this.w*this.sc,this.off.y+this.fly+rr(e[4],e[5])*this.h*this.sc,this.off.z+.14);this.g.localToWorld(q);const o=EMIT[e[0]](),z=Math.max(1,this.h/1.8);o.s*=z;if(o.s2)o.s2*=z;P.p({x:q.x,y:q.y,z:q.z,...o})}}
 // 打たれた光：続けて打たれる時は弱く（強い光は 0.45秒に1回まで。光に弱い人への 1秒3回の目安）
 hit(c=0xffffff,p=1.4){const k=new T.Color(c),n=U.uT.value;if(p>1)this.sq=1;if(n-(this.ht??-9)<.45)p=.12;else{this.ht=n;p=Math.min(p,.6)}this.flash.set(k.r,k.g,k.b,Math.max(p,this.flash.w))}
 top(){return new T.Vector3(this.g.position.x,this.g.position.y+this.h*this.sc+this.fly,this.g.position.z)}
 mid(k=.55){const p=new T.Vector3(this.off.x,this.off.y+this.h*this.sc*k+this.fly,this.off.z+.12);return this.g.localToWorld(p)}
 free(){live.delete(this);this.g.parent?.remove(this.g);this.mat?.dispose()}}
const v=new T.Vector3,va=new T.Vector3
export const dataOf=id=>FOE[id]||BOSS[id]
export const make=id=>{const d=dataOf(id),s=new Sprite(id,d.h);if(d.fly)s.fly=.28;return s}
// リト（こだま・前の自分の影）：行く向きで、顔と背中の絵を かえる。gho＝音の跡らしさ（青み と、足もとの淡さ）
export async function rito(h,s){const q=new Sprite('rito',h,5);q.gho.value=s;await q.load();const[b,n]=await Promise.all([loadTex('m_ritob.webp',1),loadTex('n_ritob.webp',0)]),A=q.mat.map,N=q.mat.normalMap,w=q.w;let k=0;q.face=(dx,dz)=>{const c=cam.getWorldPosition(v),p=q.g.position,x=c.x-p.x,z=c.z-p.z,e=(dx*x+dz*z)/(Math.hypot(dx,dz)*Math.hypot(x,z)+1e-4),j=e<-.25?1:e>.25?0:k;if(j===k)return;k=j;q.mat.map=k?b:A;q.mat.normalMap=k?n:N;q.w=k?b.image.width/b.image.height:w};return q}
// 仮面の客：燕尾服の紳士・扇の貴婦人・燭台の案内係
export async function mask(i=0){const s=new Sprite('kyaku'+i%3,[1.98,1.86,1.84][i%3],1);await s.load();return s}
