'use strict';
// 表示変換は描画とマス選択で共有する。
const Camera={
  x:0,y:0,z:1,drag:null,slide:null,
  layout(){
    const height=matchMedia('(max-width: 600px) and (orientation:portrait)').matches?810:600;
    if(height===canvas.height)return;
    this.y+=(height-canvas.height)/2;
    canvas.height=height;
    this.viewKey=this.slide=null;
  },
  reset(close=Game.state.options.camera){this.swiped=false;this.manual=null;this.close=close;this.viewKey=null;this.layout();this.x=0;this.y=(canvas.height-600)/2;this.z=1;this.slide=this.drag=null;},
  point(e){
    const r=canvas.getBoundingClientRect();
    return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height];
  },
  pick(e){
    const [x,y]=this.point(e);
    return pick((x-this.x)/this.z,(y-this.y)/this.z);
  },
  focus(u){
    if(this.close||!Game.state.options.camera||!u||this.drag)return;
    const [x,y]=proj(u.x,u.y,tile(u.x,u.y).h);
    // 通常倍率では手番が回っても盤の端が隠れない範囲で追う。
    const room=Math.max(0,(canvas.width-N*TW*this.z)/2-32);
    const dx=canvas.width/2-x*this.z,dy=canvas.height/2-(y-22)*this.z;
    const top=Math.min(...S.tiles.map(t=>proj(t.x,t.y,t.h)[1]))-66;
    const bottom=OY+(N-.5)*TH+BASE+18;
    this.slide={start:performance.now(),sx:this.x,sy:this.y,
      dx:this.z>1?dx:clamp(dx,-room,room),dy:this.z>1?dy:clamp(dy,-top*this.z,canvas.height-bottom*this.z)};
  },
  frame(now){
    const cast=Fx.queue.find(f=>f.type==='skill'&&Gimmick.visible(f.unit));
    const u=cast?.unit||S.current;
    if(this.manual!==S.mode)this.manual=null;
    const aim=!this.manual&&['move','skill','facing'].includes(S.mode)&&!cast;
    const key=[this.close,aim,S.rot,cast?.start,u?.id,u?.x,u?.y,canvas.clientWidth].join('/');
    if(key===this.viewKey||this.drag)return;
    this.viewKey=key;
    for(const button of controls.querySelectorAll('[data-lens]')){
      button.setAttribute('aria-pressed',String((button.dataset.lens==='near')===!!(this.close&&!aim)));
    }
    if(!this.close)return;
    if(!cast&&u?.anim){this.viewKey=null;return;}
    let z=1,dx=0,dy=(canvas.height-600)/2;
    if(!aim&&u&&Gimmick.visible(u)){
      const [x,y]=Fx.point(u);
      const [a,b]=cast?Fx.point({x:cast.tx,y:cast.ty}):[canvas.width/2,300];
      const k=cast ? .5 : .18;
      z=Math.min(canvas.height>600?3.15:canvas.clientWidth<650?2.75:1.85,
        800/(Math.abs(x-a)+90),(canvas.height-90)/(Math.abs(y-b)+116));
      dx=canvas.width/2-(x+(a-x)*k)*z;
      dy=canvas.height/2-(y+(b-y)*k-(cast?39:16))*z;
      // 技を使う二人と、その隣にいる兵士の顔、足場までを構図に入れる。
      if(cast){
        const points=[[x,y],[a,b]];
        for(const other of S.units){
          if(!other.alive||!Gimmick.visible(other))continue;
          const [px,py]=Fx.point(other);
          if(Math.min(Math.hypot(px-x,py-y),Math.hypot(px-a,py-b))<76)points.push([px,py]);
        }
        const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
        const l=Math.min(...xs)-36,r=Math.max(...xs)+36;
        const top=Math.min(...ys)-86,bottom=Math.max(...ys)+24;
        z=Math.min(z,(canvas.width-26)/(r-l),(canvas.height-32)/(bottom-top));
        dx=canvas.width/2-(l+r)*z/2;
        dy=canvas.height/2-(top+bottom)*z/2;
      }
      // 発動者と対象の足場を両方収める。
      dy=Math.min(dy,canvas.height-12-((cast?Math.max(y,b):y)+17)*z);
    }
    // マス選択中に移動する盤をタップして別のマスを確定しないよう、選択開始時だけ即時に引く。
    if(aim){
      this.slide=null;this.x=dx;this.y=dy;this.z=z;
      return;
    }
    this.slide={start:now,sx:this.x,sy:this.y,sz:this.z,z,dx,dy};
  },
  apply(now){
    this.frame(now);
    const a=this.slide;
    if(a){
      const t=clamp((now-a.start)*Game.state.options.battleSpeed/300,0,1);
      const k=reduceMotion.matches?1:t*t*(3-2*t);
      if(a.z)this.z=a.sz+(a.z-a.sz)*k;
      this.x=a.sx+(a.dx-a.sx)*k;this.y=a.sy+(a.dy-a.sy)*k;
      if(t===1)this.slide=null;
    }
    ctx.translate(this.x,this.y);ctx.scale(this.z,this.z);
  },
  pan(x,y){
    this.slide=null;
    this.x=clamp(x,canvas.width*(.15-this.z),canvas.width*.85);
    this.y=clamp(y,canvas.height*(.15-this.z),canvas.height*.85);
  }
};
Bus.on('turnStart',({unit})=>Camera.focus(unit));
canvas.addEventListener('wheel',e=>{
  e.preventDefault();
  const [x,y]=Camera.point(e);
  const z=clamp(Camera.z*Math.exp(-e.deltaY*.001),.75,3.5);
  const ratio=z/Camera.z;Camera.z=z;
  Camera.pan(x-(x-Camera.x)*ratio,y-(y-Camera.y)*ratio);
},{passive:false});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==2&&e.pointerType!=='touch')return;
  Camera.swiped=false;
  canvas.setPointerCapture(e.pointerId);
  const [x,y]=Camera.point(e);
  Camera.slide=null;Camera.drag={x,y,sx:Camera.x,sy:Camera.y,moved:false};
});
canvas.addEventListener('pointermove',e=>{
  const d=Camera.drag;if(!d)return;
  const [x,y]=Camera.point(e);
  if(Math.hypot(x-d.x,y-d.y)>4)d.moved=true;
  if(d.moved)Camera.pan(d.sx+x-d.x,d.sy+y-d.y);
});
canvas.addEventListener('pointerup',e=>{
  if(e.pointerType==="touch")Camera.swiped=Camera.drag?.moved;
  if(e.button===2&&Camera.drag&&!Camera.drag.moved)cancel();
  Camera.drag=null;
});
canvas.addEventListener('lostpointercapture',()=>Camera.drag=null);
const controls=document.createElement('div');
controls.id='cameraControls';
canvas.addEventListener('click',e=>{
  if(Camera.swiped&&e.pointerType!=='mouse'){e.stopImmediatePropagation();Camera.swiped=false;}
},true);
document.getElementById('side').prepend(controls);
function rotateView(delta){S.rot=(S.rot+delta)%4;Camera.focus(S.current);}
for(const [label,fn] of [['左回転',()=>rotateView(1)],['全景',()=>Camera.reset(false)],['近景',()=>{Camera.close=true;Camera.viewKey=null;Camera.manual=S.mode;}],['右回転',()=>rotateView(3)]]){
  const button=action(label,fn,controls);
  button.className='command';
  if(label==='全景'||label==='近景')button.dataset.lens=label==='近景'?'near':'far';
}
document.getElementById('help').textContent='スワイプ・右ドラッグで移動　ホイールで拡大縮小　Q / E で回転　右クリック・Esc で取消';
