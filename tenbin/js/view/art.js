'use strict';
// 一覧にある素材だけを読み込む。未完成の差分や破損画像は基本絵、次に図形へ戻す。
const Art={
  files:new Set(ART_FILES),
  cache:new Map(),
  image(key){
    if(!this.files.has(key+'.png'))return null;
    if(!this.cache.has(key)){
      const image=new Image();
      image.src='assets/'+key+'.png';
      this.cache.set(key,image);
    }
    return this.cache.get(key);
  },
  ready(key){
    const img=this.image(key);
    return img?.complete&&img.naturalWidth?img:null;
  },
  portrait(host,id,face){
    const c=CHARACTERS[id];
    const base=c?.beast?'unit/'+CLASSES[c.cls].art:'face/'+id;
    const picture=document.createElement('img');
    picture.alt='';
    picture.className='portrait';
    const show=key=>{
      const img=this.image(key);
      if(!img)return false;
      picture.onerror=()=>{if(key===base||!show(base))picture.remove();};
      picture.onload=()=>{if(host.isConnected)host.prepend(picture);};
      picture.src=img.src;
      return true;
    };
    if(!face||!show(base+'_'+face))show(base);
  },
  unit(u){
    if(u.summon||u.contractBeast)return null;
    const base='unit/'+(CLASSES[u.cls]?.art||u.cls);
    const state=Fx.queue.some(f=>f.type==='hit'&&f.target===u)?'_hit':
      Fx.queue.some(f=>f.type==='skill'&&f.unit===u)?'_attack':u.anim?'_walk':'';
    if(u.art){
      const key='unit/'+u.art;
      const monster=(state&&this.ready(key+state))||this.ready(key);
      if(monster)return monster;
    }
    return (state&&this.ready(base+state))||this.ready(base);
  },
  // 明度補正と輪郭は読み込んだ絵ごとに一度だけ作る。元のPNGには触れない。
  sprites:new WeakMap(),
  sprite(img){
    if(this.sprites.has(img))return this.sprites.get(img);
    const scale=Math.min(64/img.naturalWidth,60/img.naturalHeight);
    const w=Math.round(img.naturalWidth*scale*2),h=Math.round(img.naturalHeight*scale*2);
    const layer=document.createElement('canvas');
    layer.width=w+12;layer.height=h+12;
    const brush=layer.getContext('2d');
    brush.imageSmoothingQuality='high';
    brush.filter='brightness(1.36) saturate(1.14) drop-shadow(0px 1px 2px #100e18)';
    brush.drawImage(img,6,6,w,h);
    this.sprites.set(img,layer);
    return layer;
  },
  // 足元の菱形の中心は原画の (64,160)。描画済みの人物に重なる物だけを透かす。
  prop(t,cx,cy,behind,occupied){
    if(!t.prop||t.t==='x')return;
    const img=this.ready('prop/'+t.prop);
    if(!img)return;
    const height=({stall:46,barrels:36,bush:28,well:45,boulders:36})[t.prop]||80;
    const overlaps=behind.some(([x,y])=>Math.abs(cx-x)<48&&cy-y<height&&y-cy<84);
    ctx.save();
    if(occupied||overlaps)ctx.globalAlpha=.32;
    else if(S.hover===t)ctx.globalAlpha=.6;
    if(!Gimmick.isLit(t.x,t.y))ctx.globalAlpha*=.38;
    ctx.drawImage(img,cx-32,cy-80,64,96);
    ctx.restore();
    return true;
  },
  tile(t,cx,cy){
    const img=this.ready('tile/'+t.t);
    if(!img)return false;
    ctx.save();
    fillPoly(diamond(cx,cy),null,null);
    ctx.clip();
    ctx.drawImage(img,cx-TW/2,cy-TH/2,TW,TH);
    ctx.restore();
    return true;
  }
};
