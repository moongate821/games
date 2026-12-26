// 描画の土台：灯（ふつうの光）と 耳（音の波が線を光らせる）を、同じ場面から作る
import * as T from '../lib/three.module.js'
export {T}
// uNear：迷宮を歩く時だけ1。灯に近すぎる柱が 白くとばないように、明るい色の石だけ 近い所の光を おさえる（全部に掛けると、暗い層まで2割 暗くなった）
export const U={uNear:{value:0},uEar:{value:0},uT:{value:0},uHeat:{value:0}}
export let R,cam,scene,over,lamp,near,hemi,W=1,H=1,Q=1
const NW=14,wave=[],wA=[],wB=[],wC=[];for(let i=0;i<NW;i++){wave.push({a:99,l:0});wA.push(new T.Vector4());wB.push(new T.Vector4());wC.push(new T.Color())}
let rt,hdr,b1,b2,b3,fs,quad,comp,fin,blur,plights=[];
const V=`varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}`
export const post={fog:new T.Color(0x0a0d14),fogD:.075,flash:new T.Color(0,0,0),vig:.55,sat:1,tint:new T.Color(1,1,1),bloom:.7,expo:1,chroma:0,dark:0,mono:0,sky:new T.Vector4(0,.5,.76,2),skyT:null,cau:0}
export function init(canvas){R=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.autoClear=false;R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.NoToneMapping;R.info.autoReset=false;
 cam=new T.PerspectiveCamera(70,1,.06,60);scene=new T.Scene();over=new T.Scene();scene.add(cam);
 hemi=new T.HemisphereLight(0x5a6f96,0x2a2018,.5);scene.add(hemi);
 lamp=new T.SpotLight(0xffd3a0,34,19,1.02,.8,1.25);lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);lamp.shadow.bias=-.0012;lamp.shadow.normalBias=.03;lamp.shadow.camera.near=.12;lamp.shadow.camera.far=17;lamp.shadow.radius=3;scene.add(lamp,lamp.target);
 near=new T.PointLight(0xffc48c,2.2,6,1.5);scene.add(near);for(let i=0;i<4;i++){const p=new T.PointLight(0xff8040,0,7,1.7);p.position.set(0,-50,0);scene.add(p);plights.push(p)}
 fs=new T.OrthographicCamera(-1,1,1,-1,0,1);quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;const qs=new T.Scene();qs.add(quad);quad.userData.s=qs;
 comp=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tC:{value:null},tN:{value:null},tD:{value:null},tM:{value:null},iVP:{value:new T.Matrix4()},iP:{value:new T.Matrix4()},eye:{value:new T.Vector3()},px:{value:new T.Vector2()},ear:U.uEar,uT:U.uT,fog:{value:post.fog},fogD:{value:.07},wA:{value:wA},wB:{value:wB},wC:{value:wC},map:{value:new T.Vector4(1,1,1,1)},memo:{value:.1},lineC:{value:new T.Color(0x9fd8ff)},tS:{value:null},sky:{value:post.sky},cau:{value:0}},vertexShader:V,fragmentShader:`
 varying vec2 vU;uniform sampler2D tC,tN,tD,tM,tS;uniform vec4 sky;uniform float cau;uniform mat4 iVP,iP;uniform vec3 eye,fog,lineC;uniform vec2 px;uniform float ear,uT,fogD,memo;uniform vec4 wA[${NW}],wB[${NW}],map;uniform vec3 wC[${NW}];
 float ld(vec2 u){float d=texture2D(tD,u).r;vec4 p=iP*vec4(0.,0.,d*2.-1.,1.);return -p.z/p.w;}
 vec3 kc(float k){return k<.5?lineC:k<1.5?vec3(1.,.22,.2):k<2.5?vec3(1.,.8,.3):k<3.5?vec3(.75,.35,1.):k<4.5?vec3(.35,.7,1.):k<5.5?vec3(1.,.72,.25):k<6.5?vec3(.55,1.,.75):vec3(1.);}
 // 水の光のゆれ（1層）
 float cs(vec2 p){vec2 q=p*1.9;float v=0.;for(int i=0;i<3;i++){float k=float(i);q+=vec2(sin(q.y*1.35+uT*.8+k*1.7),cos(q.x*1.2-uT*.65+k));v+=.05/(.05+abs(sin(q.x)*cos(q.y)));}return clamp(v*.9-.55,0.,1.5);}
 void main(){vec4 c=texture2D(tC,vU),n=texture2D(tN,vU);float d=texture2D(tD,vU).r;vec4 wp=iVP*vec4(vU*2.-1.,d*2.-1.,1.);vec3 P=wp.xyz/wp.w;float D=ld(vU),bg=max(step(.99999,d),step(6.5,n.a*8.));   // 種類7＝空の窓：その向きの空を見せる
 float f=1.-exp(-pow(D*fogD,1.55));vec3 bk=fog;if(sky.x>0.&&bg>.5){vec3 dr=normalize(P-eye);float el=asin(clamp(dr.y,-1.,1.))*57.29578;bk=texture2D(tS,vec2(atan(dr.x,-dr.z)/6.28318*sky.w+uT*.0012,clamp(sky.y+el/sky.z,.004,.996))).rgb*sky.x;}
 if(cau>0.&&bg<.5)c.rgb*=1.+cau*cs(P.xz+P.y*vec2(.55,.8))*smoothstep(16.,3.,D);vec3 A=mix(c.rgb,bk,f*(1.-bg)+bg);
 vec3 E=vec3(0.);if(ear>.001){vec3 N=n.xyz*2.-1.;float e=0.,ed=0.;for(int i=0;i<4;i++){vec2 o=(i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):vec2(0.,-1.))*px*1.15;vec4 m=texture2D(tN,vU+o);e+=1.-clamp(dot(N,m.xyz*2.-1.),0.,1.);float q=ld(vU+o);ed=max(ed,abs(q-D)/max(D*.055,.03)-.55);e+=step(.05,abs(m.a-n.a))*.6;}
  float L=(clamp(e*1.15-.05,0.,1.)*mix(1.,.55,smoothstep(3.,11.,D))+clamp(ed,0.,1.))*mix(1.,.5,smoothstep(4.,15.,D));L=clamp(L,0.,1.)*(1.-bg);{vec3 g3=floor(P*17.);float gr=fract(sin(dot(g3,vec3(12.99,78.23,37.7)))*43758.5);L*=mix(.42,1.,smoothstep(.5,2.6,D))*(.5+.8*gr*gr+.25*sin(P.x*9.+P.y*13.+P.z*11.-uT*5.));}float k=floor(n.a*8.+.5);vec3 K=kc(k);
  float I=0.;vec3 fr=vec3(0.);for(int i=0;i<${NW};i++){vec4 a=wA[i];if(wB[i].x<=0.)continue;float q=distance(P,a.xyz),r=a.w,mx=wB[i].y;if(q>r||q>mx)continue;float fa=1.-q/mx,t=exp(-(r-q)/wB[i].z)*sqrt(fa)*wB[i].x;I+=t;float g=exp(-(r-q)*7.)*fa*wB[i].x*step(r,mx+1.5);fr+=wC[i]*g;}
  vec2 cu=(P.xz-map.xy)/map.zw;float me=texture2D(tM,cu).r*step(0.,cu.x)*step(cu.x,1.)*step(0.,cu.y)*step(cu.y,1.);
  float fd=exp(-D*.055);E=K*L*(I*1.5+(memo+(k>.5?.1:0.))*me*fd)*(k>.5&&k<1.5?1.9:1.)+fr*(1.-bg)*(.13*smoothstep(1.2,4.5,D)+.5*L)+K*I*.018*(1.-bg)*smoothstep(1.,4.,D);E+=vec3(.006,.009,.02);}
 gl_FragColor=vec4(mix(A,E,ear),1.);}`});
 blur=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null},o:{value:new T.Vector2()},th:{value:0}},vertexShader:V,fragmentShader:`varying vec2 vU;uniform sampler2D t;uniform vec2 o;uniform float th;void main(){vec3 c=texture2D(t,vU).rgb*.227;for(int i=1;i<5;i++){float w=i==1?.1946:i==2?.1216:i==3?.054:.0162;c+=(texture2D(t,vU+o*float(i)).rgb+texture2D(t,vU-o*float(i)).rgb)*w;}if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th*.6,th*1.6,l);}gl_FragColor=vec4(min(c,vec3(12.)),1.);}`});
 fin=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null},b1:{value:null},b2:{value:null},uT:U.uT,flash:{value:post.flash},tint:{value:post.tint},p:{value:new T.Vector4()},q:{value:new T.Vector4()},heat:U.uHeat},vertexShader:V,fragmentShader:`varying vec2 vU;uniform sampler2D t,b1,b2;uniform float uT,heat;uniform vec3 flash,tint;uniform vec4 p,q;
 float h(vec2 x){return fract(sin(dot(x,vec2(12.9898,78.233)))*43758.5453);}vec3 tm(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec2 u=vU,c=vU-.5;u.x+=sin(vU.y*70.+uT*5.)*heat*.0022;vec3 k;if(q.x>0.){k=vec3(texture2D(t,u+c*q.x*.02).r,texture2D(t,u).g,texture2D(t,u-c*q.x*.02).b);}else k=texture2D(t,u).rgb;
 k+=(texture2D(b1,u).rgb*.6+texture2D(b2,u).rgb*.75)*p.w;k*=q.y*tint;{float y=dot(k,vec3(.25,.65,.1)),z=tm(vec3(y)).x;vec3 a=k*(z/max(y,1e-4));k=mix(a/(1.+max(vec3(0.),a-1.)),tm(k),.42);k=mix(vec3(dot(k,vec3(.3,.59,.11))),k,.9);}float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,p.y*(1.-q.w));k*=1.-p.x*smoothstep(.25,.95,length(c*vec2(1.25,1.1)));k=k*(1.-q.z)+flash;k+=(h(vU*900.+fract(uT)*7.)-.5)*.009;gl_FragColor=vec4(k,1.);
 gl_FragColor=sRGBTransferOETF(gl_FragColor);}`});resize()}
let fovK=1;export const fov=v=>Math.atan(Math.tan(v*Math.PI/360)*fovK)*360/Math.PI
export function setQ(q){Q=q;resize()}
export function resize(){W=innerWidth;H=innerHeight;const dp=Math.min(devicePixelRatio||1,2)*[.55,.8,1][Q],w=Math.max(2,Math.min(1920,Math.round(W*dp))),h=Math.max(2,Math.round(w*H/W));R.setPixelRatio(1);R.setSize(w,h,false);for(const x of[rt,hdr,b1,b2,b3])x?.dispose();const o={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false};
 rt=new T.WebGLRenderTarget(w,h,{count:2,type:T.HalfFloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter});rt.textures[1].type=T.UnsignedByteType;rt.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);hdr=new T.WebGLRenderTarget(w,h,o);b1=new T.WebGLRenderTarget(w>>2,h>>2,o);b2=new T.WebGLRenderTarget(w>>2,h>>2,o);b3=new T.WebGLRenderTarget(w>>4,h>>4,o);b3.t=new T.WebGLRenderTarget(w>>4,h>>4,o);
 cam.aspect=W/H;fovK=Math.max(1,Math.min(1.4,1/(W/H+.2)));cam.updateProjectionMatrix();comp.uniforms.px.value.set(1/w,1/h);shared.uPx.value.set(1/w,1/h);lamp.shadow.mapSize.set(Q?1024:512,Q?1024:512);lamp.shadow.map?.dispose();lamp.shadow.map=null}
// 後から描く物（水・粒）が使う、深さと色
export const shared={tD:{value:null},tC:{value:null},uPx:{value:new T.Vector2()},iP:{value:new T.Matrix4()},uEar:U.uEar,uT:U.uT}
// ---- 音の波。l＝とどく広さ（m）
export function sound(x,y,z,l,c=0x9fd8ff,o={}){if(l<=0)return;let w=wave.reduce((a,b)=>(b.a/b.l0>a.a/a.l0?b:a));w=wave.find(q=>q.a>q.end||!q.l)||w;Object.assign(w,{x,y,z,l,l0:l,a:0,v:o.v||11,tail:o.tail||3.2+l*.28,p:o.p||1,c:new T.Color(c),end:l/(o.v||11)+(o.tail||3.2+l*.28)*.42,on:1})}
export const clearSound=()=>{for(const w of wave){w.l=0;w.a=99;w.end=0}}
let memo=null;export function setMemo(tex,x,z,w,h){comp.uniforms.tM.value=memo=tex;comp.uniforms.map.value.set(x,z,w,h)}
export const setLine=(c,m)=>{comp.uniforms.lineC.value.set(c);if(m!==undefined)comp.uniforms.memo.value=m}
// ---- 場所の明かり（近い4つだけ本物の光にする）
export let spots=[];export const setSpots=L=>{spots=L}
const pass=(m,to)=>{quad.material=m;R.setRenderTarget(to);R.render(quad.userData.s,fs)}
const v3=new T.Vector3()
// 画面全体の光は、必ずここを通す：0.5秒に1回まで・強さに上限・もとから明るい層では弱く（真っ白にしない。光に弱い人への 1秒3回の目安）
const fl={c:new T.Color(0,0,0),k:0,d:1,t:-9};export const flash=(r,g,b,d=.3)=>{const n=U.uT.value;if(n-fl.t<.5)return;const m=Math.max(r,g,b,.001),y=post.fog.g>.2?.3:1,z=Math.min(1,.32/m)*y;fl.t=n;fl.c.setRGB(r*z,g*z,b*z);fl.k=1;fl.d=d};
export function draw(dt){U.uT.value+=dt;if(fl.k>0){fl.k=Math.max(0,fl.k-dt/fl.d);post.flash.copy(fl.c).multiplyScalar(fl.k)}for(let i=0;i<NW;i++){const w=wave[i];if(w.l>0){w.a+=dt;if(w.a>w.end)w.l=0}const on=w.l>0,fo=on?Math.min(1,(w.end-w.a)/(w.end*.5+.01)):0;if(on){wA[i].set(w.x,w.y,w.z,w.a*w.v);wB[i].set(w.p*fo,w.l,w.tail,0);wC[i].copy(w.c)}else wB[i].x=0}
 cam.updateMatrixWorld();if(spots.length){cam.getWorldPosition(v3);const L=spots.map(s=>[s.p?0:(s.x-v3.x)**2+(s.z-v3.z)**2,s]).sort((a,b)=>a[0]-b[0]);const t=U.uT.value;for(let i=0;i<4;i++){const p=plights[i],s=L[i]?.[1];if(s){p.position.set(s.x,s.y,s.z);p.color.set(s.c);p.intensity=s.i*(s.f?.82+.18*Math.sin(t*9+i*2)*Math.sin(t*5.3+i):1);p.distance=s.d||6}else p.intensity=0}}else for(const p of plights)p.intensity=0;
 const u=comp.uniforms;u.iP.value.copy(cam.projectionMatrixInverse);shared.iP.value.copy(cam.projectionMatrixInverse);u.iVP.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);cam.getWorldPosition(u.eye.value);u.fogD.value=post.fogD;u.cau.value=post.cau;u.tS.value=post.skyT;if(!post.skyT)post.sky.x=0;
 R.info.reset();R.setClearColor(0,0);R.setRenderTarget(rt);R.clear();R.render(scene,cam);u.tC.value=rt.textures[0];u.tN.value=rt.textures[1];u.tD.value=rt.depthTexture;shared.tD.value=rt.depthTexture;shared.tC.value=rt.textures[0];
 pass(comp,hdr);if(over.children.length){R.setRenderTarget(hdr);R.render(over,cam)}
 const bl=(a,b,x,y,th)=>{blur.uniforms.t.value=a.texture;blur.uniforms.o.value.set(x,y);blur.uniforms.th.value=th;pass(blur,b)},w=b1.width,h=b1.height;bl(hdr,b1,1.4/hdr.width,0,.75);bl(b1,b2,0,1.3/h,0);bl(b2,b1,1.3/w,0,0);bl(b1,b3,2/w,0,0);bl(b3,b3.t,0,1.5/b3.height,0);bl(b3.t,b3,1.5/b3.width,0,0);
 const f=fin.uniforms;f.t.value=hdr.texture;f.b1.value=b1.texture;f.b2.value=b3.texture;f.p.value.set(post.vig,post.sat,0,post.bloom);f.q.value.set(post.chroma,post.expo,post.dark,post.mono);pass(fin,null)}
// ---- 材料：どれも「線の種類」を2枚目の絵に書く。kind 0壁 1敵 2宝 3罠 4水 5うつろ 6人や街の物
export function M(o={},kind=0,x={}){const m=new T.MeshStandardMaterial({roughness:.92,metalness:0,...o});m.defines={...m.defines,KIND:kind+'.',...(x.dens?{DENS:x.dens.toFixed(2)}:{}),...(x.earOnly?{EARONLY:1}:{}),...(x.lampOnly?{LAMPONLY:1}:{}),...(x.haze?{HAZE:1}:{}),...(x.flat?{FLATN:1}:{}),PALE:x.pale?'1.':'0.',...(x.grain?{GRAIN:1}:{}),NMIX:(x.nmix??.12).toFixed(3)};m.userData.x=x;
 m.onBeforeCompile=s=>{s.uniforms.uNear=U.uNear;s.uniforms.uEar=U.uEar;s.uniforms.uT=U.uT;if(x.u)Object.assign(s.uniforms,x.u);
  if(x.dens)s.vertexShader='attribute vec2 aOff;\n'+s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
  #ifdef USE_INSTANCING
  {vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vec3 an=abs(normal);vec2 k=an.z>.6?sc.xy:an.x>.6?sc.zy:sc.xz;vec2 q=(uv-.5)*k;
  #ifdef GRAIN
  if(k.x>k.y)q=q.yx;
  #endif
  q=q*DENS+aOff;
  #ifdef USE_MAP
  vMapUv=q;
  #endif
  #ifdef USE_NORMALMAP
  vNormalMapUv=q;
  #endif
  }
  #endif`);
  if(x.ve)s.vertexShader='uniform float uT;\n'+(x.vd||'')+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+x.ve);
  s.fragmentShader='layout(location=1) out highp vec4 gN;\nuniform float uEar,uT,uNear;\n'+(x.fd||'')+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
  #ifdef EARONLY
  if(uEar<.5)discard;
  #endif
  #ifdef LAMPONLY
  {float g=fract(sin(dot(floor(gl_FragCoord.xy/2.),vec2(12.98,78.2)))*43758.5);if(g<uEar*1.02)discard;}
  #endif`).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  float vD=length(vViewPosition),nw=uNear*max(PALE,smoothstep(.11,.28,dot(diffuseColor.rgb,vec3(.3,.59,.11)))),nk=mix(1.,pow(clamp(vD/3.,.2,1.),1.25),nw),nt=mix(1.,smoothstep(1.2,3.4,vD),nw),kn=.34*mix(1.,.5+.5*smoothstep(1.2,3.4,vD),nw);reflectedLight.directDiffuse*=nk;reflectedLight.directSpecular*=nk;
  {float l=dot(reflectedLight.directDiffuse,vec3(.3,.59,.11));if(l>kn)reflectedLight.directDiffuse*=(kn+(1.-exp(-(l-kn)*1.1))*.36*nt)/l;float h=dot(reflectedLight.directSpecular,vec3(.33));if(h>.5)reflectedLight.directSpecular*=(.5+(1.-exp(-(h-.5)))*.7)/h;}`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(x.fe||'')).replace('#include <dithering_fragment>',`#include <dithering_fragment>
  #ifdef HAZE
  gl_FragColor.rgb*=.93+.07*sin(uT*4.+gl_FragCoord.y*.05);
  #endif
  {vec3 gg=normalize(normal);
  #ifdef USE_NORMALMAP
  if(KIND<.5||KIND>1.5)gg=normalize(mix(nonPerturbedNormal,normal,NMIX));
  #endif
  gN=vec4(gg*.5+.5,KIND/8.);}`)};return m}
// ---- ドットの絵を計算で作る（色と凹凸）。f(x,y,r)→[明るさ, 高さ, 色のずれ]
export const rnd=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
export function noise2(seed,n=16){const r=rnd(seed),g=Float32Array.from({length:n*n},r),s=t=>t*t*(3-2*t);return(x,y)=>{const X=Math.floor(x),Y=Math.floor(y),u=s(x-X),v=s(y-Y),m=q=>((q%n)+n)%n,a=g[m(Y)*n+m(X)],b=g[m(Y)*n+m(X+1)],c=g[m(Y+1)*n+m(X)],d=g[m(Y+1)*n+m(X+1)];return(a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v}}
export function pix(n,cols,f,o={}){const C=document.createElement('canvas'),N=document.createElement('canvas');C.width=C.height=N.width=N.height=n;const a=C.getContext('2d'),b=N.getContext('2d'),I=a.createImageData(n,n),J=b.createImageData(n,n),ht=new Float32Array(n*n),pal=cols.map(c=>new T.Color(c).convertLinearToSRGB());for(let y=0;y<n;y++)for(let x=0;x<n;x++){const[l,h]=f(x,y),i=y*n+x;ht[i]=h;const k=Math.max(0,Math.min(pal.length-1,Math.floor(l*pal.length))),c=pal[k];I.data[i*4]=c.r*255;I.data[i*4+1]=c.g*255;I.data[i*4+2]=c.b*255;I.data[i*4+3]=255}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,g=(X,Y)=>ht[((Y+n)%n)*n+(X+n)%n],k=o.bump??2.2,dx=(g(x-1,y)-g(x+1,y))*k,dy=(g(x,y+1)-g(x,y-1))*k,l=Math.hypot(dx,dy,1);J.data[i*4]=(dx/l*.5+.5)*255;J.data[i*4+1]=(dy/l*.5+.5)*255;J.data[i*4+2]=(1/l*.5+.5)*255;J.data[i*4+3]=255}a.putImageData(I,0,0);b.putImageData(J,0,0);
 const t=(c,s)=>{const q=new T.CanvasTexture(c);q.wrapS=q.wrapT=T.RepeatWrapping;q.magFilter=T.NearestFilter;q.minFilter=T.LinearMipmapLinearFilter;q.anisotropy=4;if(s)q.colorSpace=T.SRGBColorSpace;return q};return{map:t(C,1),normalMap:t(N,0)}}
// 角を落とした箱（1辺1）
export function chamfer(b=.07){const h=.5,i=h-b,P=[],UV=[],N=[];const quadF=(a,c,d,e,n)=>{const f=(p)=>{P.push(...p);const an=n.map(Math.abs),u=an[2]>.6?[p[0],p[1]]:an[0]>.6?[p[2],p[1]]:[p[0],p[2]];UV.push(u[0]+.5,u[1]+.5);N.push(...n)};f(a);f(c);f(d);f(a);f(d);f(e)};
 const ax=[[0,1,2],[1,2,0],[2,0,1]];for(const[k,u,v]of ax)for(const s of[1,-1]){const m=(x,y)=>{const p=[0,0,0];p[k]=s*h;p[u]=x;p[v]=y;return p},n=[0,0,0];n[k]=s;s>0?quadF(m(-i,-i),m(i,-i),m(i,i),m(-i,i),n):quadF(m(-i,i),m(i,i),m(i,-i),m(-i,-i),n)}
 const q=Math.SQRT1_2;for(const[k,u,v]of ax)for(const s of[1,-1])for(const t of[1,-1]){const m=(K,U_,L)=>{const p=[0,0,0];p[k]=K;p[u]=U_;p[v]=L;return p},n=[0,0,0];n[k]=s*q;n[u]=t*q;const a=m(s*h,t*i,-i),b2=m(s*i,t*h,-i),c=m(s*i,t*h,i),d=m(s*h,t*i,i);s*t>0?quadF(a,b2,c,d,n):quadF(d,c,b2,a,n)}
 const t3=1/Math.sqrt(3);for(const x of[1,-1])for(const y of[1,-1])for(const z of[1,-1]){const a=[x*h,y*i,z*i],b2=[x*i,y*h,z*i],c=[x*i,y*i,z*h],L=x*y*z>0?[a,b2,c]:[a,c,b2];for(const p of L){P.push(...p);UV.push(p[0]+.5,p[1]+.5);N.push(x*t3,y*t3,z*t3)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));return g}
export function dispose(o){o.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.geometry&&!m.geometry.keep)m.geometry.dispose()})}
