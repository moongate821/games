'use strict';
// 描画：投影・ピッキング・マップとユニットの描画

// ---------- 投影 ----------
function rotXY(x, y) {
  switch (S.rot) {
    case 0: return [x, y];
    case 1: return [N - 1 - y, x];
    case 2: return [N - 1 - x, N - 1 - y];
    default: return [y, N - 1 - x];
  }
}
function proj(x, y, h) {
  const [rx, ry] = rotXY(x, y);
  return [OX + (rx - ry) * TW / 2, OY + (rx + ry) * TH / 2 - h * HZ];
}
function drawOrder() {
  return [...S.tiles].sort((a, b) => {
    const [ax, ay] = rotXY(a.x, a.y), [bx, by] = rotXY(b.x, b.y);
    return (ax + ay) - (bx + by) || ax - bx;
  });
}

// ---------- ピッキング ----------
function inPoly(px, py, pts) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function pick(px, py) {
  const order = drawOrder();
  for (let i = order.length - 1; i >= 0; i--) {
    const t = order[i];
    const [cx, cy] = proj(t.x, t.y, t.h);
    const depth = t.h * HZ + BASE;
    const sil = [[cx, cy - TH / 2], [cx + TW / 2, cy], [cx + TW / 2, cy + depth], [cx, cy + TH / 2 + depth], [cx - TW / 2, cy + depth], [cx - TW / 2, cy]];
    if (inPoly(px, py, sil)) return t;
  }
  return null;
}

// ---------- 描画 ----------
function diamond(cx, cy) { return [[cx, cy - TH / 2], [cx + TW / 2, cy], [cx, cy + TH / 2], [cx - TW / 2, cy]]; }
function fillPoly(pts, fill, stroke) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(Math.round(((n >> 16) & 255) * f), 0, 255), g = clamp(Math.round(((n >> 8) & 255) * f), 0, 255), b = clamp(Math.round((n & 255) * f), 0, 255);
  return `rgb(${r},${g},${b})`;
}

function tileOverlay(t) {
  const k = key(t.x, t.y);
  const u = S.current;
  if (S.mode === 'move' && S.moveMap && S.moveMap.has(k) && !S.moveMap.get(k).blocked) return 'rgba(80,150,255,0.45)';
  if(S.mode==='skill'&&S.skill?.summon&&S.hover&&S.range?.has(key(S.hover.x,S.hover.y))&&previewCells?.has(k))return 'rgba(255,172,55,.67)';
  if (S.mode === 'skill' && S.range && S.range.has(k)) {
    if (S.hover && S.skill.area === 'sweep' && S.range.has(key(S.hover.x, S.hover.y))) {
      if (areaTiles(u, S.skill, S.hover.x, S.hover.y).some((a) => a === t)) return 'rgba(255,200,60,0.6)';
    }
    return S.skill.target === 'enemy' ? 'rgba(255,70,70,0.4)' : 'rgba(80,255,140,0.4)';
  }
  if (S.mode === 'facing' && S.threat && S.threat.has(k)) return 'rgba(255,60,60,0.18)';
  return null;
}

const terrainFlashes=new WeakMap();
Bus.on('gimmick',({tiles,tile,kind,water,h,scale})=>{
  const label=({lift:water?'水位 '+h:'昇降',crack:'亀裂',collapse:'崩落',fall:'落下',torch:'点灯',switch:'作動'})[kind];
  if(!label)return;
  const targets=tiles||[tile];
  for(const t of targets)if(t)terrainFlashes.set(t,performance.now());
  if(scale&&S.scale){
    for(const [side,pan] of [['左',S.scale.left],['右',S.scale.right]]){
      if(pan.length)popup(pan[0],side+' 高さ '+pan[0].h,'#ffe7a0');
    }
    return;
  }
  if(targets[0]&&Gimmick.isLit(targets[0].x,targets[0].y))popup(targets[0],label,'#ffe7a0');
});
function collapseWarning(t){
  if(t.crack)return true;
  const c=S.crumble;
  if(c)for(let i=c.next;i<c.next+c.per&&i<c.order.length;i++){
    if(c.order[i]===t)return true;
  }
  return false;
}
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
function persuasionHint(enemy){
  if(!enemy?.alive||enemy.team!=='enemy'||!enemy.tag||!Gimmick.visible(enemy))return null;
  let hint=null;
  for(const ally of S.units){
    if(!ally.alive||ally.team!=='player'||!persuadeEntry(ally,enemy))continue;
    const near=Math.abs(ally.x-enemy.x)+Math.abs(ally.y-enemy.y)===1;
    hint={ally,near};
    if(near)break;
  }
  return hint;
}
// 段差の向きを視点に合わせる。地表の模様は座標で固定。
function terraceDetail(t,x,y,occupied){
  if(Camera.z<1.18||!Gimmick.isLit(t.x,t.y))return;
  const seed=t.x*43+t.y*71;
  const green=t.t==='g'||t.t==='f';
  ctx.save();ctx.translate(x,y);
  if(green||t.t==='w'){
    const water=t.t==='w';
    fillPoly(diamond(0,0),water?'#008ece60':seed%3?'#6fae2529':'#dae85226');
    if(water){
      const time=reduceMotion.matches?0:performance.now()*.002;
      for(let i=0;i<6;i++){
        const d=Math.sin(time+i+seed);
        ctx.fillStyle=i%2?'#a2f3ffd9':'#066f99ae';
        ctx.fillRect((seed+i*13)%26-15+d*3,i*3-8,5+d*3,1);
      }
    }
  }
  for(const side of [-1,1]){
    const [vx,vy]=[[1,0],[0,-1],[-1,0],[0,1]][(S.rot+(side===1?0:3))%4];
    const nx=t.x+vx,ny=t.y+vy;
    const near=nx>=0&&ny>=0&&nx<N&&ny<N?tile(nx,ny):null;
    const drop=t.h-(near?.h??-1);
    if(drop<=0)continue;
    ctx.save();ctx.transform(side,-.5,0,1,0,16);
    const depth=Math.min(30,drop*HZ,t.h*HZ+BASE);
    const cliff=ctx.createLinearGradient(0,0,0,depth);
    cliff.addColorStop(0,'#160f1cd4');cliff.addColorStop(.4,'#cb83512b');cliff.addColorStop(1,'#24162c82');
    ctx.fillStyle=cliff;ctx.fillRect(0,0,32,depth);
    ctx.fillStyle=green?'#667933':'#c7a87b';ctx.fillRect(0,-1,32,2);
    ctx.fillStyle=green?'#c5d767':'#ffe2a2';ctx.fillRect(0,-1,32,.65);
    if(green){
      for(let j=0;j<12;j++){
        const a=1+j*2.6,h=2+(seed+j*7)%6;
        if(!occupied&&!t.prop&&j>1&&j<11){
          fillPoly([[a-1,0],[a-2,-h],[a,-2],[a+1,-h-1],[a+1,0]],j%3?'#748d38':'#afad43');
          ctx.fillStyle='#eada78';ctx.fillRect(a,-h,1,1.6);
        }
        if((seed+j*7+side*3)%9>2)continue;
        const len=Math.min(depth-1,h*2);
        ctx.fillStyle='#283921';ctx.fillRect(a,0,.8,len);
        for(let n=1;n<len;n+=2){
          const k=n%4===1?1:-1;
          fillPoly([[a,n],[a+k*3,n-1],[a+k,n+2]],n%4===1?'#628c44':'#91ae4e');
        }
      }
    }
    ctx.restore();
  }
  ctx.restore();
}
function drawTile(t,behind=[],occupied=false,rescue=null) {
  const [cx, cy] = proj(t.x, t.y, t.h);
  const T = TERRAIN[t.t];
  const depth = t.h * HZ + BASE;
  // 側面
  fillPoly([[cx - TW / 2, cy], [cx, cy + TH / 2], [cx, cy + TH / 2 + depth], [cx - TW / 2, cy + depth]], shade(T.side, 1.0), 'rgba(0,0,0,0.25)');
  fillPoly([[cx + TW / 2, cy], [cx, cy + TH / 2], [cx, cy + TH / 2 + depth], [cx + TW / 2, cy + depth]], shade(T.side, 0.75), 'rgba(0,0,0,0.25)');
  // 段丘の断面。見える石段に目地と縁の光を入れる。
  if(t.h>0){
    for(const side of [-1,1]){
      ctx.save();
      ctx.transform(side,-.5,0,1,cx,cy+TH/2);
      for(let row=0;row<depth;row+=8){
        const joint=4+(row*7+t.x*5+t.y*11)%23;
        ctx.fillStyle='#190e1870';ctx.fillRect(0,row,32,1);
        ctx.fillRect(joint,row,1,Math.min(depth-row,8));
        ctx.fillStyle=row?'#ffdfaa32':'#ffe1a76b';
        ctx.fillRect(0,row+1,32,1);
        ctx.fillRect(joint+1,row+1,1,Math.min(4,depth-row-1));
        ctx.fillStyle='#28132540';ctx.fillRect(joint+2,row+3,3,1);
      }
      ctx.restore();
    }
  }
  // 上面（高さで少し明るく）
  fillPoly(diamond(cx, cy), shade(T.top, 0.85 + t.h * 0.06), 'rgba(0,0,0,0.3)');
  const textured=Art.tile(t,cx,cy);
  if (!textured&&t.t === 'f') {
    ctx.fillStyle = '#2c5229';
    for (const [ox, oy] of [[-10, -2], [8, -4], [0, 5]]) { ctx.beginPath(); ctx.arc(cx + ox, cy + oy - 6, 7, 0, Math.PI * 2); ctx.fill(); }
  }
  if (!textured&&t.t === 'r') {
    fillPoly([[cx - 14, cy + 2], [cx - 6, cy - 18], [cx + 8, cy - 14], [cx + 15, cy + 3], [cx, cy + 8]], '#a19b94', 'rgba(0,0,0,0.4)');
  }
  terraceDetail(t,cx,cy,occupied);
  const hasProp=Art.prop(t,cx,cy,behind,occupied);
  if(!Gimmick.isLit(t.x,t.y))fillPoly(diamond(cx,cy),'rgba(8,12,28,.68)');
  const symbol=t.crack?'亀裂':t.torch?'松明':t.nextH!=null?(S.water?(t.nextH>t.h?'浸水↑':'干出↓'):'次 ')+t.nextH:({b:'═',l:'梯',m:'♨',c:hasProp?'':'☒',e:'⇅',o:'≋'})[t.t];
  if(symbol){
    ctx.save();ctx.textAlign='center';ctx.font='bold 12px sans-serif';
    ctx.strokeStyle='#211821';ctx.lineWidth=3;ctx.strokeText(symbol,cx,cy+4);
    ctx.fillStyle=t.crack?'#ff8061':t.torch?'#ffd45a':'#f7edc6';ctx.fillText(symbol,cx,cy+4);ctx.restore();
  }
  const down=S.units.find(o=>Gimmick.visible(o)&&!o.alive&&!o.summon&&!o.persuaded&&!o.retired&&o.x===t.x&&o.y===t.y);
  const mark=down?'倒 '+down.name+(down.down!=null?' 残'+down.down:''):t.beast?'獣 '+t.beast.turns:t.burn?'炎 '+t.burn:t.turret?'機 '+t.turret.hp:t.trap?.team==='player'?'罠':'';
  if(mark){
    ctx.save();ctx.font='bold 11px sans-serif';ctx.textAlign='center';
    ctx.fillStyle='#101826';ctx.fillRect(cx-23,cy-9,46,17);ctx.fillStyle='#ffe2a1';
    ctx.fillText(mark,cx,cy+4,45);ctx.restore();
  }
  const circle=S.telegraphs?.find(event=>event.skill.ritual&&event.tiles.includes(t));
  if(circle){
    ctx.save();
    const center=t.x===circle.tx&&t.y===circle.ty;
    fillPoly(diamond(cx,cy),center?'#6444c798':'#1ca69366','#88ffe5');
    ctx.strokeStyle='#fff4aa';ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(cx,cy,center?22:10,center?10:5,0,0,Math.PI*2);ctx.stroke();
    if(center){
      ctx.fillStyle='#fff7ce';ctx.textAlign='center';ctx.font='bold 15px sans-serif';ctx.fillText('陣',cx,cy+5);
    }
    ctx.restore();
  }
  const warning=S.telegraphs?.find(event=>!event.skill.ritual&&event.tiles.includes(t));
  if(warning){
    fillPoly(diamond(cx,cy),'rgba(255,167,51,.42)','#fff3bc');
    ctx.save();ctx.fillStyle='#fff';ctx.font='bold 14px sans-serif';ctx.textAlign='center';
    ctx.fillText('！'+warning.turns,cx,cy+4);ctx.restore();
  }
  const ov = tileOverlay(t);
  if (ov) fillPoly(diamond(cx, cy), ov);
  if(S.scale&&S.telegraphs.some(e=>e.skill.eclipse)){
    const side=S.scale.left.includes(t)?'左':S.scale.right.includes(t)?'右':'';
    if(side){
      ctx.save();ctx.lineWidth=1.5;
      fillPoly(diamond(cx,cy),null,side==='左'?'#88e0fa':'#ffd588');
      if(!occupied&&!warning&&!ov){
        ctx.font='bold 12px sans-serif';ctx.textAlign='center';
        ctx.fillStyle='#182033';ctx.fillText(side,cx,cy+4);
      }
      ctx.restore();
    }
  }
  if(rescue?.some(([x,y])=>x===t.x&&y===t.y)){
    ctx.save();ctx.lineWidth=3;ctx.shadowColor='#ffd75e';ctx.shadowBlur=8;
    ctx.globalAlpha=reduceMotion.matches?1:.84+.16*Math.sin(performance.now()/240);
    fillPoly(diamond(cx,cy),'#ffe99044','#fff19d');ctx.restore();
  }
  const flash=terrainFlashes.get(t);
  if(flash!==undefined){
    const k=(performance.now()-flash)/500;
    if(k>=1)terrainFlashes.delete(t);
    else fillPoly(diamond(cx,cy),'rgba(255,205,116,'+(.65*(1-k))+')');
  }
  if(collapseWarning(t)){
    ctx.save();
    ctx.lineWidth=S.hover===t?5:3;
    ctx.globalAlpha=reduceMotion.matches?1:.72+.28*Math.sin(performance.now()/190);
    fillPoly(diamond(cx,cy),null,'#ff6846');
    ctx.restore();
  }
  if (S.hover === t) {
    fillPoly(diamond(cx, cy), null, '#ffd35a');
    ctx.lineWidth = 2; fillPoly(diamond(cx, cy), null, '#ffd35a'); ctx.lineWidth = 1;
  }
}

// 同じ画面列で重なるときだけ、足元のマスを動かさずに人物を左右に振り分ける。
function unitOffsets(units){
  const columns=new Map(),offsets=new Map();
  for(const u of units){
    if(u.anim||!u.alive||!Gimmick.visible(u))continue;
    const [x,y]=proj(u.x,u.y,tile(u.x,u.y).h);
    if(!columns.has(x))columns.set(x,[]);
    columns.get(x).push({u,y});
  }
  for(const col of columns.values()){
    col.sort((a,b)=>a.y-b.y);
    for(let i=1;i<col.length;i++){
      const a=col[i-1],b=col[i];
      if(b.y-a.y>=68)continue;
      if(!offsets.has(a.u))offsets.set(a.u,-12);
      offsets.set(b.u,-offsets.get(a.u));
    }
  }
  return offsets;
}
function drawUnit(u,offset=0) {
  const p = u.anim || { x: u.x, y: u.y, h: tile(u.x, u.y).h };
  const [cx, cy] = proj(p.x, p.y, p.h);
  const isCur = S.current === u;
  const enemy=u.team==='enemy';
  ctx.save();
  const rim=enemy?'#ff7347':isCur?'#dbff65':'#74f5bc';
  ctx.translate(cx,cy);ctx.scale(.94,.94);
  ctx.shadowColor=rim;ctx.shadowBlur=isCur?11:5;
  ctx.lineWidth=isCur?2:1.25;
  fillPoly(diamond(0,0),enemy?'#fc482d92':isCur?'#9af643bf':'#16c99577',rim);
  ctx.scale(.87,.87);ctx.lineWidth=.6;ctx.shadowBlur=0;
  fillPoly(diamond(0,0),null,'#fff6cc90');ctx.restore();
  // 向き
  const d = DIRS[u.dir];
  const [fx, fy] = proj(p.x + d[0] * 0.42, p.y + d[1] * 0.42, p.h);
  const [lx, ly] = proj(p.x + d[0] * 0.2 - d[1] * 0.15, p.y + d[1] * 0.2 + d[0] * 0.15, p.h);
  const [rx, ry] = proj(p.x + d[0] * 0.2 + d[1] * 0.15, p.y + d[1] * 0.2 - d[0] * 0.15, p.h);
  fillPoly([[fx, fy], [lx, ly], [rx, ry]], '#ffd35a');
  // 影・選択リング
  ctx.beginPath(); ctx.ellipse(cx, cy, 14, 7, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
  if (isCur) { ctx.strokeStyle = '#ffd35a'; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 1; }
  if(u.team==='enemy')fillPoly([[cx-15,cy],[cx,cy+9],[cx+15,cy],[cx,cy-9]],null,'#ffb397');
  const sprite=Art.unit(u);
  if(u.contractBeast&&Invocation.beasts.naturalWidth){
    ctx.translate(offset,0);
    Invocation.cell(ctx,u.ascended&&Invocation.evolved.naturalWidth?Invocation.evolved:Invocation.beasts,4,cx-24,cy-48,48,2);
    ctx.textAlign='center';
  }else if(sprite){
    const art=Art.sprite(sprite);
    const width=art.width*.55,height=art.height*.55;
    ctx.translate(offset,0);
    ctx.save();
    const hue={mix_dune:105,mix_shell:170,mix_star:245}[u.cls];
    if(hue){
      ctx.filter='hue-rotate('+hue+'deg) saturate(1.55)';
      ctx.shadowColor='#77ffdd';ctx.shadowBlur=5;
    }
    const impact=Fx.queue.find(f=>f.type==='hit'&&f.target===u);
    const moving=!reduceMotion.matches&&Game.state.options.effects!=='min';
    if(impact&&moving&&impact.p<.38){
      const force=Math.sin(impact.p*Math.PI/.38);
      const [ax]=Fx.point(impact.unit);
      ctx.translate(Math.sign(cx-ax)*force*6,-force*2);
      ctx.filter='brightness('+(1+force*1.8)+')';
    }
    // 人型は待機絵と攻撃絵で利き側が逆。回転後の画面座標から向きを決める。
    const cast=Fx.queue.find(f=>f.type==='skill'&&f.unit===u);
    const targetX=cast?Fx.point({x:cast.tx,y:cast.ty})[0]:fx;
    const base=CLASSES[u.cls]?.art||u.cls;
    if(!u.art&&['archer','warrior','scout','engineer','hammer','paladin','priest','mage'].includes(base)){
      const facesLeft=sprite.src.endsWith('_attack.png')||['priest','mage'].includes(base);
      if(targetX!==cx&&facesLeft!==(targetX<cx)){
        ctx.translate(2*cx,0);ctx.scale(-1,1);
      }
    }
    ctx.drawImage(art,cx-width/2,cy-height+3,width,height);
    ctx.restore();
    if(hue)fillPoly([[cx-20,cy-14],[cx-16,cy-8],[cx-20,cy-2],[cx-24,cy-8]],'#83ffe1','#122338');
    ctx.textAlign='center';
  }else{
    // 体
    const col = u.team === 'player' ? '#4a7fd0' : '#c0483e';
    ctx.fillStyle = shade(col, 0.8);
    ctx.beginPath(); ctx.roundRect(cx - 10, cy - 30, 20, 27, 5); ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.roundRect(cx - 9, cy - 29, 18, 24, 4); ctx.fill();
    ctx.fillStyle = '#f0d9b5';
    ctx.beginPath(); ctx.arc(cx, cy - 37, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px "Yu Gothic UI", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(u.contractBeast?'獣':CLASSES[u.cls].mark, cx, cy - 12);
  }
  // HPバー
  const w=29,r=clamp(u.hp/u.st.hp,0,1),barY=cy-(sprite?73:54);
  ctx.save();
  ctx.translate(cx-w/2+3,barY);
  ctx.fillStyle='#211828';ctx.fillRect(-1,-1,w+2,6);
  ctx.fillStyle=enemy?'#fa4153':'#75e875';ctx.fillRect(0,0,w*r,4);
  ctx.fillStyle='#ffffff66';ctx.fillRect(0,0,w*r,1);
  ctx.translate(-3,2);
  fillPoly([[0,-6],[6,0],[0,6],[-6,0]],'#281827',isCur?'#ffda74':'#f2dab2');
  const face=Art.ready('face/'+u.memberId)||sprite;
  if(face){
    ctx.clip();
    if(face===sprite)ctx.drawImage(face,-13,-7,26,32);
    else ctx.drawImage(face,-6,-5,12,12);
  }else{
    ctx.fillStyle=enemy?'#ff7364':'#81ffbc';ctx.font='bold 7px sans-serif';
    ctx.fillText(CLASSES[u.cls].mark||'◆',0,2.5);
  }
  ctx.restore();
  const hint=persuasionHint(u);
  if(hint){
    ctx.save();
    ctx.translate(cx,barY-14);
    if(hint.near){ctx.scale(1.2,1.2);ctx.shadowBlur=9;ctx.shadowColor='#ffce62';}
    ctx.fillStyle=hint.near?'#ffda7d':'#e3f5ff';
    ctx.beginPath();ctx.roundRect(-16,-9,32,17,5);ctx.fill();
    fillPoly([[-4,7],[0,12],[4,7]],ctx.fillStyle);
    ctx.shadowBlur=0;ctx.font='bold 11px sans-serif';ctx.fillStyle='#122337';
    ctx.fillText('説得',0,3);
    ctx.restore();
  }
  // 状態
  const st = [];
  for(const id of Object.keys(u.status))st.push(STATUS[id]?.name[0]||'・');
  if(u.mirror)st.push('鏡');
  if(u.protecting)st.push('庇');
  if (st.length) { ctx.fillStyle = '#9fd3ff'; ctx.font = '11px sans-serif'; ctx.fillText(st.join(''), cx + 20, barY + 14); }
}

function drawHoverGuide() {
  const t = S.hover;
  if (!t) return;
  const [cx, cy] = proj(t.x, t.y, t.h);
  ctx.strokeStyle = 'rgba(255,211,90,0.7)'; ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + t.h * HZ + BASE + TH / 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(cx + 20, cy - 70, 26, 18);
  if(TargetPicker.selected()){
    ctx.lineWidth=2;
    fillPoly([[cx-14,cy-83],[cx+14,cy-83],[cx,cy-63]],'#ffe284','#2f2416');
    ctx.lineWidth=1;
  }
  ctx.fillStyle = '#ffd35a'; ctx.fillText(`高${t.h}`, cx + 22, cy - 56);
}

function drawPopups(now) {
  const duration=1100/Game.state.options.battleSpeed;
  for (const p of S.popups) {
    const k = Math.max(0,now - p.t0) / duration;
    if(k>=1)continue;
    const [cx, cy] = proj(p.x, p.y, p.h);
    ctx.globalAlpha = 1 - k * k;
    ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
    const y=cy-76-k*30-10*Math.sin(k*Math.PI);
    ctx.strokeStyle='#000';ctx.lineWidth=4;ctx.strokeText(p.text,cx,y);
    ctx.fillStyle=p.color;ctx.fillText(p.text,cx,y);
    ctx.lineWidth = 1; ctx.globalAlpha = 1;
  }
}

// 人数は移動確定前の表示用にだけ試算する。
function sealHint(){
  if(!S.scale||!S.telegraphs.some(t=>t.skill.eclipse))return '';
  const n=Gimmick.scaleCount(),min=S.scale.sealMin;
  let text='黒竜封印　味方を各皿'+min+'人以上で同数　左'+n.left+'／右'+n.right;
  const t=S.hover,u=S.current;
  const dest=S.mode==='move'&&t&&S.moveMap?.get(key(t.x,t.y));
  if(dest&&!dest.blocked&&u?.team==='player'){
    const after=side=>n[side]+Number(S.scale[side].includes(t))-Number(S.scale[side].includes(tile(u.x,u.y)));
    const l=after('left'),r=after('right');
    return text+' → 左'+l+'／右'+r+(l>=min&&l===r?'　終了で封印':'');
  }
  return text+(Gimmick.sealReady()?'　味方の手番終了で封印':'');
}
function drawObjective(seller,offset){
  const [x,y]=Fx.point(seller);
  ctx.save();ctx.translate(x+offset,y);
  ctx.lineWidth=2;
  fillPoly([[0,-64],[8,-55],[0,-46],[-8,-55]],'#ffdc65','#543918');
  ctx.restore();
}
function rescueBanner(){
  ctx.save();ctx.fillStyle='#142032eb';ctx.fillRect(148,canvas.height-35,494,31);
  ctx.font='bold 18px sans-serif';ctx.textAlign='left';ctx.fillStyle='#ffe090';
  ctx.fillText('任意 ◆ ネル救出　金色のマスに味方を移動',160,canvas.height-13);
  ctx.restore();
}
// 投影後の下流方向を使い、視点を回しても流向が変わらないようにする。
function drawGate(){
  const t=tile(Fieldwork.gate.x,Fieldwork.gate.y);
  const [x,y]=proj(t.x,t.y,t.h),top=y-(unitAt(t.x,t.y)?80:28);
  ctx.save();ctx.strokeStyle='#b1f5ff';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,top);ctx.stroke();
  ctx.fillStyle='#11384a';ctx.beginPath();ctx.arc(x,top,13,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle='#e7ffff';ctx.textAlign='center';ctx.font='bold 15px sans-serif';
  ctx.fillText('門',x,top+5);ctx.restore();
}
function drawSluice(t,now){
  const [x,y]=proj(t.x,t.y,t.h);
  const gate=S.sluice;
  if(!Fieldwork.destination(t))return;
  const surge=gate?.spent;
  if(!gate&&!Fieldwork.ready(S.current))return;
  const age=surge?now-gate.start:0;
  if(surge&&age>1050)return;
  const [tx,ty]=proj(t.x,t.y-1,t.h);
  ctx.save();
  if(surge){
    const k=reduceMotion.matches ? .5 : clamp((age-(N-t.y)*30)/650,0,1);
    ctx.globalAlpha=Math.sin(k*Math.PI);
  }
  fillPoly(diamond(x,y),surge?'#53e7ffdb':'#169dcd69','#b0f3ff');
  ctx.translate(x,y);ctx.rotate(Math.atan2(ty-y,tx-x));
  fillPoly([[-11,-3],[1,-3],[1,-7],[12,0],[1,7],[1,3],[-11,3]],'#e3fbff','#005378');
  ctx.restore();
}
function drawGlint(t,now){
  const [x,y]=proj(t.x,t.y,t.h);
  const k=reduceMotion.matches?1:.85+.15*Math.sin(now/190);
  ctx.save();ctx.translate(x,y);ctx.lineWidth=2;
  ctx.shadowColor='#ffbd43';ctx.shadowBlur=7;
  fillPoly(diamond(0,0),'#ffcd4026','#ffe289');
  ctx.scale(k,k);
  fillPoly([[0,-14],[3,-3],[11,0],[3,3],[0,12],[-3,3],[-11,0],[-3,-3]],'#fff8bf','#80571e');
  ctx.restore();
}
// 近景で視界の外にいる仲間や敵を確認する。暗闇の情報は表示しない。
function drawSurvey(){
  if(Camera.z<1.45||S.mode!=='menu'||Fx.queue.length||S.scale)return;
  const units=S.units.filter(u=>u.alive&&Gimmick.visible(u));
  const w=canvas.clientWidth<650?178:145,h=w*.63;
  const points=units.map(u=>{
    const [x,y]=Fx.point(u);
    return {u,x:x*Camera.z+Camera.x,y:y*Camera.z+Camera.y};
  });
  const left=[true,false].find(l=>!points.some(({x,y})=>
    (l?x:canvas.width-x)<w+54&&y>canvas.height-h-58));
  if(left===undefined)return;
  ctx.save();
  ctx.translate(left?12:canvas.width-w-12,canvas.height-h-38);
  ctx.fillStyle='#0b1525db';ctx.strokeStyle='#ceb387';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.roundRect(0,0,w,h,10);ctx.fill();ctx.stroke();
  ctx.translate(w/2,h/2);
  const step=(w-22)/(2*N);
  for(const t of S.tiles){
    const [a,b]=rotXY(t.x,t.y);
    const x=(a-b)*step,y=(a+b-N+1)*step*.55;
    const tint=!Gimmick.isLit(t.x,t.y)?'#1d2838':t.t==='w'?'#317b9f':TERRAIN[t.t].block?'#313744':'#667060';
    fillPoly([[x-step,y],[x,y-step*.55],[x+step,y],[x,y+step*.55]],tint);
  }
  for(const {u} of points){
    const [a,b]=rotXY(u.x,u.y);
    const x=(a-b)*step,y=(a+b-N+1)*step*.55;
    ctx.fillStyle=u===S.current?'#ffe172':u.team==='enemy'?'#ff6356':'#67ffbe';
    ctx.strokeStyle='#101829';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.arc(x,y,4.4,0,2*Math.PI);ctx.fill();ctx.stroke();
    if(u===S.current){
      ctx.strokeStyle='#ffdf82';ctx.beginPath();ctx.arc(x,y,7,0,2*Math.PI);ctx.stroke();
    }
  }
  ctx.restore();
}
function draw(now) {
  Camera.layout();
  Scenery.paint(Battle.id||"P-2");
  Sky.paint(now,false);
  Fx.update(now);
  ctx.save();Camera.apply(now);
  ctx.save();
  ctx.shadowColor='#060917'; ctx.shadowBlur=26; ctx.shadowOffsetY=12;
  const mid=OY+(N-1)*TH/2+BASE;
  fillPoly([[OX,mid-N*TH/2],[OX+N*TW/2,mid],[OX,mid+N*TH/2],[OX-N*TW/2,mid]],'#191623');
  ctx.restore();
  const offsets=unitOffsets(S.units);
  const byTile = new Map();
  for (const u of S.units) {
    if (!u.alive||!Gimmick.visible(u)) continue;
    const p = u.anim || u;
    const k = key(Math.round(p.x), Math.round(p.y));
    if (!byTile.has(k)) byTile.set(k, []);
    byTile.get(k).push(u);
  }
  const seller=S.units.find(u=>u.alive&&u.tag==='seller');
  const rescue=seller?Battle.def().events?.find(e=>e.id==='seller_saved')?.when.reach.tiles:null;
  const glints=Secrets.visible();
  const behind=[];
  for (const t of drawOrder()) {
    const us=byTile.get(key(t.x,t.y));
    drawTile(t,behind,!!us,rescue);
    if(Fieldwork.canal())drawSluice(t,now);
    if(glints.some(e=>e.x===t.x&&e.y===t.y))drawGlint(t,now);
    if(!us)continue;
    for(const u of us){
      const offset=offsets.get(u)||0;
      ctx.save();Fx.pose(u);drawUnit(u,offset);ctx.restore();
      const p=u.anim||t;
      const [x,y]=proj(p.x,p.y,p.h);
      behind.push([x+offset,y]);
    }
  }
  if(Fieldwork.canal()&&!S.sluice)drawGate();
  if(S.mode==='move'&&S.moveMap?.trace){
    const path=S.moveMap.trace;
    ctx.save();ctx.lineWidth=2.5;ctx.setLineDash([5,4]);
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];
      ctx.beginPath();ctx.moveTo(...proj(a.x,a.y,a.h));ctx.lineTo(...proj(b.x,b.y,b.h));
      ctx.strokeStyle=S.moveMap.has(key(b.x,b.y))?'#ffec90':'#b6c1d3';ctx.stroke();
    }
    ctx.restore();
  }
  if(seller)drawObjective(seller,offsets.get(seller)||0);
  Fx.paint();
  drawHoverGuide();
  drawPopups(now);
  ctx.restore();
  Sky.paint(now,true);
  drawSurvey();
  Fx.ribbon(now);
  if(seller)rescueBanner();
  const hint=sealHint();
  if(hint){
    ctx.save();ctx.fillStyle='#15152bf2';ctx.fillRect(145,canvas.height-38,canvas.width-150,35);
    ctx.fillStyle='#ffe69b';ctx.font='bold 20px sans-serif';ctx.textAlign='center';
    ctx.fillText(hint,canvas.width/2+70,canvas.height-14,canvas.width-172);ctx.restore();
  }
  ctx.font = '16px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#0c1426cb';ctx.fillRect(4,canvas.height-28,138,25);ctx.fillStyle='#ece2ca';
  ctx.fillText(['視点：北東', '視点：北西', '視点：南西（初期）', '視点：南東'][S.rot], 10, canvas.height - 10);

}
