// 質感の絵（素材/t_*.webp）を読み、明るさから凹凸を作る。どれも、つなぎ目が無い
import {T} from './gfx.js'
export const NAMES=['ishi','koke','yukaishi','renga','shiki','rogan','yoru','dairi','sabi','kurotetsu','seido','kin','kashi','nagareki','mahogani','nawa','h_ishi','h_koke','h_renga','h_yogan','h_yoru','h_dairi','h_hone','h_tetsu','maku','juutan','kabegami','kami','kawara','shikkui','yougan','hoshi']
const EXTRA=['e','sora4','sora6'],IM={},TX={}
export const url=n=>globalThis.ASSETS?.[n]||'素材/'+n
export const texReady=()=>Promise.all([...NAMES,...EXTRA].map(k=>IM[k]?0:new Promise((ok,ng)=>{const m=new Image;m.onload=()=>{IM[k]=m;ok()};m.onerror=()=>ng(Error('質感の絵がない '+k));m.src=url('t_'+k+'.webp')})))
const wrap=(t,rep,near)=>{t.wrapS=t.wrapT=rep?T.RepeatWrapping:T.ClampToEdgeWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=8;return t}
// 繰り返す質感。b＝凹凸の強さ
export function su(k,b=1){const id=k+b;if(TX[id])return TX[id];const m=IM[k];if(!m)throw Error('まだ読んでいない質感 '+k);const n=m.width,C=document.createElement('canvas');C.width=C.height=n;const c=C.getContext('2d',{willReadFrequently:true});c.drawImage(m,0,0,n,n);const I=c.getImageData(0,0,n,n).data,h=new Float32Array(n*n),g=new Float32Array(n*n);for(let i=0;i<n*n;i++)h[i]=(I[i*4]*.3+I[i*4+1]*.59+I[i*4+2]*.11)/255
 // ドットの角が立ちすぎないよう、となりと少しならす
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const Y=y*n,U=((y+1)%n)*n,D=((y+n-1)%n)*n,l=(x+n-1)%n,r=(x+1)%n;g[Y+x]=(h[Y+x]*4+(h[Y+l]+h[Y+r]+h[U+x]+h[D+x])*2+h[U+l]+h[U+r]+h[D+l]+h[D+r])/16}
 const N=document.createElement('canvas');N.width=N.height=n;const q=N.getContext('2d'),J=q.createImageData(n,n),B=b*7;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,dx=(g[y*n+(x+n-1)%n]-g[y*n+(x+1)%n])*B,dy=(g[((y+1)%n)*n+x]-g[((y+n-1)%n)*n+x])*B,l=Math.hypot(dx,dy,1);J.data[i*4]=(dx/l*.5+.5)*255;J.data[i*4+1]=(dy/l*.5+.5)*255;J.data[i*4+2]=(1/l*.5+.5)*255;J.data[i*4+3]=255}q.putImageData(J,0,0)
 const a=wrap(new T.CanvasTexture(C),1,1);a.colorSpace=T.SRGBColorSpace;return TX[id]={map:a,normalMap:wrap(new T.CanvasTexture(N),1,1)}}
// 1枚の絵（壁の絵・空）
export function pict(k){if(TX['p'+k])return TX['p'+k];const t=wrap(new T.Texture(IM[k]),0,1);t.colorSpace=T.SRGBColorSpace;if(k.startsWith('sora')){t.wrapS=T.RepeatWrapping;t.generateMipmaps=false;t.minFilter=T.LinearFilter}t.needsUpdate=true;return TX['p'+k]=t}
