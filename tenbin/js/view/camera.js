'use strict';
// 表示変換は描画とマス選択で共有する。
const Camera={
  x:0,y:0,z:1,drag:null,slide:null,
  reset(){this.x=this.y=0;this.z=1;this.slide=this.drag=null;},
  point(e){
    const r=canvas.getBoundingClientRect();
    return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height];
  },
  pick(e){
    const [x,y]=this.point(e);
    return pick((x-this.x)/this.z,(y-this.y)/this.z);
  },
  focus(u){
    if(!Game.state.options.camera||!u||this.drag)return;
    const [x,y]=proj(u.x,u.y,tile(u.x,u.y).h);
    // 通常倍率では手番が回っても盤の端が隠れない範囲で追う。
    const room=Math.max(0,(canvas.width-N*TW*this.z)/2-32);
    const dx=canvas.width/2-x*this.z,dy=canvas.height/2-(y-22)*this.z;
    const top=Math.min(...S.tiles.map(t=>proj(t.x,t.y,t.h)[1]))-66;
    const bottom=OY+(N-.5)*TH+BASE+18;
    this.slide={start:performance.now(),sx:this.x,sy:this.y,
      dx:this.z>1?dx:clamp(dx,-room,room),dy:this.z>1?dy:clamp(dy,-top*this.z,canvas.height-bottom*this.z)};
  },
  apply(now){
    const a=this.slide;
    if(a){
      const t=clamp((now-a.start)*Game.state.options.battleSpeed/300,0,1);
      const k=t*t*(3-2*t);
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
  const z=clamp(Camera.z*Math.exp(-e.deltaY*.001),.75,1.5);
  const ratio=z/Camera.z;Camera.z=z;
  Camera.pan(x-(x-Camera.x)*ratio,y-(y-Camera.y)*ratio);
},{passive:false});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==2)return;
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
  if(e.button===2&&Camera.drag&&!Camera.drag.moved)cancel();
  Camera.drag=null;
});
canvas.addEventListener('lostpointercapture',()=>Camera.drag=null);
const controls=document.createElement('div');
controls.id='cameraControls';
document.getElementById('help').before(controls);
function rotateView(delta){S.rot=(S.rot+delta)%4;Camera.focus(S.current);}
for(const [label,fn] of [['左回転',()=>rotateView(1)],['全景',()=>Camera.reset()],['右回転',()=>rotateView(3)]]){
  action(label,fn,controls).className='command';
}
document.getElementById('help').textContent='右ドラッグで移動　ホイールで拡大縮小　Q / E で回転　右クリック・Esc で取消';
