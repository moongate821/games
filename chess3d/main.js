import {LEVELS,TYPES,id,coord,valid,side,initial,legalMoves,play,inCheck,canClaimDraw,moveText} from './engine.js?v=20261024f';
import {chooseBotMove} from './ai.js?v=20261024f';
import {initPieceModels,syncPieceModels,setPieceTheme} from './piece-models.js?v=20261026d';
import {TRACKS,getSaved,initBgm,setBgm,setBgmVolume,bgmStatusText} from './bgm.js?v=20261024f';
import {fleetInitial,fleetMoves,fleetPlay,fleetMoveText,chooseFleetMove,flagshipHp,SHIP_NAME,FACTION_NAME,FLAG_HP} from './fleet.js?v=20261025a';
import {initFleetFx,playMoveFx,clearFleetFx,fleetSe,setFleetSe} from './fleet-fx.js?v=20261025a';
import {fantasyInitial,fantasyMoves,fantasyPlay,fantasyMoveText,chooseFantasyMove,kingHp,circlesHeld,FANTASY_NAME,FANTASY_FACTION,MAGIC_CIRCLES,MANA_SURGE_TURN} from './fantasy.js?v=20261026a';
import {initFantasyFx,playFantasyFx,clearFantasyFx} from './fantasy-fx.js?v=20261025c';
import {wireModel} from './fleet-models.js?v=20261024f';

const glyph={k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
const fantasyGlyph={k:'♔',q:'🐉',r:'⚔',b:'🪄',n:'◈',p:'✧'};
const magicCircleSet=new Set(MAGIC_CIRCLES);
const els=Object.fromEntries(['boards','newGame','undo','mode','difficulty','difficultyWrap','toggleAuto','theme','themePreview','themeTitle','themeDescription','themeSource','showMoves','moveToggleState','claimDraw','status','detail','gameTime','moveNo','captureNo','checkNo','captureWhite','captureBlack','history','copyLog','promotionDialog','promotionChoices','view2d','view3d','viewer','viewport','world','cameraInfo','topView','resetView','layerFocus','layerFocusWrap','focusNotice','focusMessage','showAllLayers','bgmSelect','bgmVolume','gameMode','fleetSe','seWrap','rulesChess','rulesFleet','rulesFantasy','captureLabel','checkLabel','capturedTitle','capturedWhiteLabel','capturedBlackLabel','fleetTactics','fleetTacticsWrap','fleetOrder','fleetOrderWrap','fleetOrdersRemaining','fantasySpell','fantasySpellWrap','fantasyPowersRemaining','fantasyStyle','fantasyStyleWrap'].map(x=>[x,document.getElementById(x)]));
// ---- ゲームモード(三次元チェス / 艦隊運用モード) ----
let fleetMode=localStorage.getItem('threeLayerChess.gameMode')==='fleet';
let fantasyMode=localStorage.getItem('threeLayerChess.gameMode')==='fantasy';
let fantasyStyle=['meshy','meshyLite','simple'].includes(localStorage.getItem('threeLayerChess.fantasyStyle'))?localStorage.getItem('threeLayerChess.fantasyStyle'):'meshy';
els.fantasyStyle.value=fantasyStyle;
const fantasyPieceTheme=()=>fantasyStyle==='simple'?'fantasy':fantasyStyle==='meshyLite'?'fantasyMeshyLite':'fantasyMeshy';
let fleetTactics=localStorage.getItem('threeLayerChess.fleetTactics')!=='off';
const RULES={
  chess:{initial,legalMoves,play,inCheck,canClaimDraw,moveText},
  fleet:{initial:()=>fleetInitial(fleetTactics),legalMoves:s=>fleetMoves(s),play:fleetPlay,inCheck:()=>false,canClaimDraw:()=>false,moveText:fleetMoveText},
  fantasy:{initial:fantasyInitial,legalMoves:fantasyMoves,play:fantasyPlay,inCheck:()=>false,canClaimDraw:()=>false,moveText:fantasyMoveText}
};
const R=()=>RULES[fantasyMode?'fantasy':fleetMode?'fleet':'chess'];
const activeOrder=()=>fleetMode&&fleetTactics?els.fleetOrder.value:'normal';
const activeSpell=()=>fantasyMode?els.fantasySpell.value:'normal';
const visibleMoves=s=>R().legalMoves(s).filter(m=>fantasyMode?(m.spell||'normal')===activeSpell():!fleetMode||(m.order||'normal')===activeOrder());
const combatMode=()=>fleetMode||fantasyMode;
const FLEET_CLASS={k:'DN',q:'PL',r:'BB',b:'CV',n:'TB',p:'FR'};
const iconCache=new Map();
// 銀河覇権のワイヤーフレーム艦を、平面表示用の小さな画像にする(真上から少し手前に傾けて見る。艦首は真っ直ぐ相手側: 白は上、黒は下)
function shipIcon(kind,who){
  const key=kind+who;if(iconCache.has(key))return iconCache.get(key);
  const m=wireModel(FLEET_CLASS[kind],who==='w'?'empire':'republic'),S=96,c=document.createElement('canvas');c.width=c.height=S;
  const g=c.getContext('2d'),k=kind==='p'||kind==='n'?80:kind==='q'?72:92,dir=who==='w'?-1:1;
  const pr=([x,y,z])=>[S/2-x*k*dir,S/2+z*k*.92*dir-y*k*.35];
  const P=m.v.map(pr),col=who==='w'?['#ffc45a','#fff2c8']:['#5ab8ff','#d6f6ff'];
  g.lineCap='round';
  for(const [list,cl,w,blur] of [[m.e,col[0],1.4,0],[m.acc,col[1],1.6,6]]){g.strokeStyle=cl;g.lineWidth=w;g.shadowColor=cl;g.shadowBlur=blur;g.beginPath();for(const [a,b] of list){g.moveTo(...P[a]);g.lineTo(...P[b]);}g.stroke();}
  const url=c.toDataURL();iconCache.set(key,url);return url;
}
function pieceBody(el,p,index,s){
  const who=side(p),type=p.toLowerCase();
  if(fantasyMode){el.classList.add('fantasy-unit');el.textContent=fantasyGlyph[type];el.title=`${FANTASY_FACTION[who]} ${FANTASY_NAME[type]} 防御 ${s.hp[index]}`;return;}
  if(!fleetMode){el.textContent=glyph[type];return;}
  el.classList.add('ship');el.textContent='';
  const img=document.createElement('img');img.src=shipIcon(type,who);img.alt='';el.append(img);
  el.title=`${FACTION_NAME[who]} ${SHIP_NAME[type]} 防御 ${s.hp[index]}`;
}
function hpPips(cell,p,index,s){
  if(!combatMode()||p==='.')return;
  const max=p.toLowerCase()==='k'?FLAG_HP:3,hp=s.hp[index],box=document.createElement('span');
  box.className=`hp-pips ${side(p)==='w'?'white':'black'}${p.toLowerCase()==='k'?' flag':''}`;box.setAttribute('aria-label',`防御 ${hp}/${max}`);
  for(let i=0;i<max;i++){const d=document.createElement('i');if(i>=hp)d.className='lost';box.append(d);}
  cell.append(box);
}
function cellEl(index){return viewMode==='3d'?els.world.querySelector(`.cell3d[data-index="${index}"]`):els.boards.querySelector(`.square[data-index="${index}"]`);}
let states=[R().initial()], log=[], selected=-1, lastMove=null, thinking=false, botTimer=null,botWorker=null,botRun=0;
let clockStartedAt=null, elapsedMs=0;
let autoPaused=false;
let showLegalMoves=localStorage.getItem('threeLayerChess.showMoves')!=='off';
const THEMES={
  druid:{preview:'assets/celtic-pieces-lite/preview-fit.png',alt:'MeshyのCeltic King Chess',title:'Celtic Chess · ドルイドの森',desc:'木彫り風のケルトの駒。盤はルーン石板(Meshy・CC0)の石肌を苔むした森の緑に染め、縁は石板の岩肌と灯りにしました。',href:'https://www.meshy.ai/ja/3d-models/Celtic-King-Chess-019a2147-62cc-747c-90bd-b81086ae0a5f',link:'Meshyのキングを見る ↗'},
  standard:{preview:'assets/standard-pieces/preview-fit.png',alt:'MeshyのMinimalist White Chess Set。6種類の分離したチェス駒',title:'Standard Chess · 標準',desc:'Meshyの6駒セットを個別に分離・軽量化。象牙色と濃い木色の駒、木製風の盤です。',href:'https://www.meshy.ai/ja/3d-models/Minimalist-White-Chess-Set-019fc403-f6d7-7f86-a265-d3946b0ca4f8',link:'Meshyの駒セットを見る ↗'},
  lattice:{preview:'assets/lattice-pieces/preview-fit.png',alt:'MeshyのOrnate Lattice Chess Set',title:'Ornate Lattice · クラシック象牙',desc:'透かし彫りの象牙色の駒(Meshy・CC0)。盤は同じくMeshyの木製チェス盤(CC0)の木目から作りました。',href:'https://www.meshy.ai/ja/3d-models/Ornate-Lattice-Chess-Set-019f956e-602d-7b92-a72d-32301282c2fe',link:'Meshyの駒セットを見る ↗'},
  crown:{preview:'assets/crown-pieces/preview-fit.png',alt:'MeshyのCrown Jewels Chess Set',title:'Crown Jewels · 王宮の宝石',desc:'金と宝石をあしらった駒(Meshy・CC0)。盤は銀の飾り枠つきの大理石の盤(Meshy・CC0)から質感を取りました。',href:'https://www.meshy.ai/ja/3d-models/Crown-Jewels-Chess-Set-019f6dc3-8fd1-7f81-8c97-e1f58cd713ed',link:'Meshyの駒セットを見る ↗'}
};
let pieceTheme=THEMES[localStorage.getItem('threeLayerChess.theme')]?localStorage.getItem('threeLayerChess.theme'):'druid';
function savedCamera(){try{const c=JSON.parse(localStorage.getItem('threeLayerChess.camera')||'null');if(Number.isFinite(c?.tilt)&&Number.isFinite(c?.yaw))return {tilt:Math.max(0,Math.min(85,c.tilt)),yaw:c.yaw,zoom:1};}catch{}return {tilt:58,yaw:-30,zoom:1};}
let viewMode='2d', camera=savedCamera(), drag=null;
function saveCamera(){try{localStorage.setItem('threeLayerChess.camera',JSON.stringify({tilt:camera.tilt,yaw:camera.yaw}));}catch{}}
const current=()=>states.at(-1);
const humanTurn=()=>els.mode.value==='human'||(els.mode.value==='bot'&&current().turn==='w');
const botTurn=()=>els.mode.value==='auto'||(els.mode.value==='bot'&&current().turn==='b');
function updateClock(){
  const ms=elapsedMs+(clockStartedAt===null?0:Date.now()-clockStartedAt);
  const total=Math.floor(ms/1000),hours=Math.floor(total/3600),minutes=Math.floor(total/60)%60,seconds=total%60;
  els.gameTime.textContent=`${hours?`${hours}:`:''}${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`;
  els.gameTime.dateTime=`PT${total}S`;
}
function stopClock(){if(clockStartedAt!==null){elapsedMs+=Date.now()-clockStartedAt;clockStartedAt=null;}updateClock();}
const SAVE_PREFIX='threeLayerChess.match.v2.';
const PREVIOUS_PREFIX='threeLayerChess.previous.v1.';
const LEGACY_SAVE_KEY='threeLayerChess.match.v1';
const matchMode=()=>fantasyMode?'fantasy':fleetMode?'fleet':'chess';
const previousKey=()=>PREVIOUS_PREFIX+matchMode();
const modeLabel=mode=>({chess:'三次元チェス',fleet:'艦隊',fantasy:'異世界'})[mode]||mode;
const saveStatus=document.getElementById('saveStatus');
function snapshot(){
  const elapsed=elapsedMs+(clockStartedAt===null?0:Date.now()-clockStartedAt);
  return {version:2,savedAt:new Date().toISOString(),gameMode:matchMode(),opponentMode:els.mode.value,fleetTactics,states,log,lastMove,elapsedMs:Math.max(0,elapsed),autoPaused};
}
function validSnapshot(saved){
  if(!saved||![1,2].includes(saved.version)||!['chess','fleet','fantasy'].includes(saved.gameMode)||!['human','bot','auto'].includes(saved.opponentMode)||typeof saved.fleetTactics!=='boolean')return false;
  if(!Array.isArray(saved.states)||saved.states.length<1||saved.states.length>2002||!Array.isArray(saved.log)||saved.log.length>2000)return false;
  if(saved.states.length!==saved.log.length+1&&saved.states.length!==saved.log.length+2)return false;
  if(!Number.isFinite(saved.elapsedMs)||saved.elapsedMs<0||saved.elapsedMs>1e12)return false;
  if(!saved.states.every(s=>s&&Array.isArray(s.board)&&s.board.length===192&&s.board.every(p=>typeof p==='string'&&/^[.KQRBNPkqrbnp]$/.test(p))&&['w','b'].includes(s.turn)&&Number.isInteger(s.fullmove)&&s.fullmove>=1&&Number.isInteger(s.halfmove)&&s.halfmove>=0&&Number.isInteger(s.ep)&&s.ep>=-1&&s.ep<192&&typeof s.castle==='string'&&(s.result===null||typeof s.result==='string')&&s.repetition&&typeof s.repetition==='object'&&(
    saved.gameMode==='chess'||(Array.isArray(s.hp)&&s.hp.length===192&&s.hp.every(h=>Number.isInteger(h)&&h>=0&&h<=3)&&s.orders?.w&&s.orders?.b&&s.hits?.w>=0&&s.hits?.b>=0)
  )&&(saved.gameMode!=='fantasy'||(s.powers?.w&&s.powers?.b&&s.circleStreak?.w>=0&&s.circleStreak?.b>=0))))return false;
  if(!saved.log.every(x=>x&&['w','b'].includes(x.side)&&typeof x.text==='string'&&x.text.length<200&&(x.captured==null||/^[kqrbnp]$/.test(x.captured))))return false;
  return true;
}
function saveGame(){
  try{
    const saved=snapshot();
    localStorage.setItem(SAVE_PREFIX+saved.gameMode,JSON.stringify(saved));
    saveStatus.textContent=`${modeLabel(saved.gameMode)}を自動保存 · ${new Date(saved.savedAt).toLocaleTimeString('ja-JP')}`;
  }catch{saveStatus.textContent='このブラウザでは対局を保存できません。';}
}
function applySnapshot(saved){
  if(!validSnapshot(saved))return false;
  cancelBot();clearFleetFx();clearFantasyFx();
  fleetMode=saved.gameMode==='fleet';fantasyMode=saved.gameMode==='fantasy';fleetTactics=saved.fleetTactics;
  localStorage.setItem('threeLayerChess.gameMode',saved.gameMode);
  localStorage.setItem('threeLayerChess.fleetTactics',fleetTactics?'on':'off');
  states=saved.states;log=saved.log;lastMove=saved.lastMove||null;selected=-1;
  elapsedMs=saved.elapsedMs;clockStartedAt=null;
  els.mode.value=saved.opponentMode;
  autoPaused=saved.opponentMode==='auto'||!!saved.autoPaused;
  if(states.length>1&&!current().result&&!autoPaused)clockStartedAt=Date.now();
  applyMode();
  return true;
}
function restoreGame(){
  try{
    const raw=localStorage.getItem(SAVE_PREFIX+matchMode())||localStorage.getItem(LEGACY_SAVE_KEY);
    const saved=JSON.parse(raw||'null');
    return saved?.gameMode===matchMode()&&applySnapshot(saved);
  }catch{return false;}
}

function drawBoards(){
  const s=current(), moves=!showLegalMoves||selected<0?[]:visibleMoves(s).filter(m=>m.from===selected);
  els.boards.replaceChildren();
  for(const z of [1,2,0]){
    const card=document.createElement('section'); card.className='layer-card';
    const heading=document.createElement('div');heading.className='layer-title';heading.innerHTML=`<h2>${LEVELS[z]}</h2><span>${z===1?'8 × 8 · 主戦場':'6 × 6 · 周辺戦場'}</span>`;
    const board=document.createElement('div');board.className='chessboard';board.setAttribute('role','grid');board.setAttribute('aria-label',LEVELS[z]);
    for(let y=7;y>=0;y--)for(let x=0;x<8;x++){
      const sq=document.createElement('button');sq.type='button';sq.dataset.index=id(x,y,z);sq.className=`square ${(x+y)%2?'light':'dark'}`;
      const index=id(x,y,z),p=s.board[index], here=moves.filter(m=>m.to===index), name=`${LEVELS[z]} ${'abcdefgh'[x]}${y+1}`;
      sq.setAttribute('aria-label',`${name}${p!=='.'?' '+(fantasyMode?`${FANTASY_FACTION[side(p)]} ${FANTASY_NAME[p.toLowerCase()]}`:fleetMode?`${FACTION_NAME[side(p)]} ${SHIP_NAME[p.toLowerCase()]}`:(side(p)==='w'?'白':'黒')+TYPES[p.toLowerCase()]):''}${here.length?(here[0].order==='repair'?' 修理可能':here[0].spell==='summon'?' 召喚可能':' 移動可能'):''}`);
      if(!valid(x,y,z)){sq.classList.add('void');sq.disabled=true;}
      else{
        if(fantasyMode&&magicCircleSet.has(index))sq.classList.add('magic-circle');
        if(selected===index)sq.classList.add('selected');
        if(lastMove && (lastMove.from===index||lastMove.to===index))sq.classList.add('last');
        if(here.length)sq.classList.add(here[0].order==='repair'?'repair':here[0].spell==='summon'?'summon':p!=='.'||here[0].enPassant?'capture':'move');
        sq.addEventListener('click',()=>onSquare(index));
        if(p!=='.'){
          const piece=document.createElement('span');piece.className=`piece ${side(p)==='w'?'white':'black'}`;piece.dataset.piece=p.toLowerCase();pieceBody(piece,p,index,s);sq.append(piece);hpPips(sq,p,index,s);
        }
        if(z===1){const label=document.createElement('small');label.className='coord';label.textContent=`${'abcdefgh'[x]}${y+1}`;sq.append(label);}
      }
      board.append(sq);
    }
    card.append(heading,board);els.boards.append(card);
  }
}
function cameraUpdate(){
  els.world.style.setProperty('--tilt',`${camera.tilt}deg`);
  els.world.style.setProperty('--yaw',`${camera.yaw}deg`);
  els.world.style.setProperty('--zoom',camera.zoom);
  els.cameraInfo.textContent=`傾き ${Math.round(camera.tilt)}° · 回転 ${Math.round(camera.yaw)}° · 倍率 100%`;
  syncPieceModels(camera);
}
function applyTheme(){
  document.body.dataset.theme=pieceTheme;
  els.theme.value=pieceTheme;
  const t=THEMES[pieceTheme];
  els.themePreview.src=t.preview;els.themePreview.alt=t.alt;els.themeTitle.textContent=t.title;
  els.themeDescription.textContent=t.desc;els.themeSource.href=t.href;els.themeSource.textContent=t.link;
  setPieceTheme(fantasyMode?fantasyPieceTheme():fleetMode?'fleet':pieceTheme);
}
function draw3D(){
  const s=current(), moves=!showLegalMoves||selected<0?[]:visibleMoves(s).filter(m=>m.from===selected);
  const focus=els.layerFocus.value;
  els.focusNotice.hidden=focus==='all';
  if(focus!=='all')els.focusMessage.textContent=`${LEVELS[Number(focus)]}のみ表示中。ほかの2段は非表示です。`;
  els.world.replaceChildren();
  for(const z of [0,1,2]){
    if(els.layerFocus.value!=='all'&&Number(els.layerFocus.value)!==z)continue;
    const plane=document.createElement('div');plane.className='plane';plane.dataset.level=z;
    const badge=document.createElement('span');badge.className='plane-label';badge.textContent=LEVELS[z];plane.append(badge);
    const base=document.createElement('div');base.className='slab-bottom';base.setAttribute('aria-hidden','true');plane.append(base);
    for(const edge of ['front','back','left','right']){
      const side=document.createElement('div');side.className=`slab-side ${edge}`;side.setAttribute('aria-hidden','true');plane.append(side);
    }
    for(let y=7;y>=0;y--)for(let x=0;x<8;x++){
      const index=id(x,y,z),p=s.board[index],here=moves.filter(m=>m.to===index);
      const cell=document.createElement('button');cell.type='button';cell.className=`cell3d ${(x+y)%2?'light':'dark'}`;
      cell.dataset.index=index;
      cell.setAttribute('aria-label',`${LEVELS[z]} ${'abcdefgh'[x]}${y+1}${p!=='.'?' '+(fantasyMode?`${FANTASY_FACTION[side(p)]} ${FANTASY_NAME[p.toLowerCase()]}`:fleetMode?`${FACTION_NAME[side(p)]} ${SHIP_NAME[p.toLowerCase()]}`:(side(p)==='w'?'白':'黒')+TYPES[p.toLowerCase()]):''}`);
      if(!valid(x,y,z)){cell.classList.add('void');cell.disabled=true;}
      else{
        if(fantasyMode&&magicCircleSet.has(index))cell.classList.add('magic-circle');
        if(index===selected)cell.classList.add('selected');
        if(lastMove&&(lastMove.from===index||lastMove.to===index))cell.classList.add('last');
        if(here.length)cell.classList.add(here[0].order==='repair'?'repair':here[0].spell==='summon'?'summon':p!=='.'||here[0].enPassant?'capture':'move');
        cell.addEventListener('click',e=>{if(e.detail===0)onSquare(index);});
        if(p!=='.'){
          const piece=document.createElement('span');piece.className=`piece3d ${side(p)==='w'?'white':'black'}`;piece.dataset.piece=p.toLowerCase();pieceBody(piece,p,index,s);cell.append(piece);hpPips(cell,p,index,s);
        }
      }
      plane.append(cell);
    }
    els.world.append(plane);
  }
  cameraUpdate();
}
function showView(mode){
  viewMode=mode;els.boards.hidden=mode==='3d';els.viewer.hidden=mode==='2d';
  els.view2d.classList.toggle('active',mode==='2d');els.view3d.classList.toggle('active',mode==='3d');
  els.view2d.setAttribute('aria-pressed',mode==='2d');els.view3d.setAttribute('aria-pressed',mode==='3d');
  for(const id of ['whiteView','blackView','sideView','topView','resetView'])document.getElementById(id).hidden=mode==='2d';
  els.layerFocusWrap.hidden=mode==='2d';
  if(mode==='3d')draw3D();else drawBoards();
}
function render(){
  const s=current(), check=R().inCheck(s,s.turn), who=fantasyMode?FANTASY_FACTION[s.turn]:fleetMode?FACTION_NAME[s.turn]:s.turn==='w'?'白':'黒';
  const selectedPiece=selected>=0?s.board[selected]:'.';
  const selectedName=selectedPiece==='.'?'':fantasyMode?FANTASY_NAME[selectedPiece.toLowerCase()]:fleetMode?SHIP_NAME[selectedPiece.toLowerCase()]:TYPES[selectedPiece.toLowerCase()];
  const selectedCount=selectedName?new Set(visibleMoves(s).filter(m=>m.from===selected).map(m=>m.to)).size:0;
  updateClock();
  els.status.textContent=s.result||`${who}の手番${check?' · チェック':''}`;
  if(fleetMode&&!s.result){const pip=n=>'●'.repeat(n)+'○'.repeat(FLAG_HP-n);els.status.textContent+=`  旗艦 帝国${pip(flagshipHp(s,'w'))} 共和${pip(flagshipHp(s,'b'))}`;}
  if(fantasyMode&&!s.result){const pip=n=>'●'.repeat(n)+'○'.repeat(3-n);els.status.textContent+=`  王 光${pip(kingHp(s,'w'))} 影${pip(kingHp(s,'b'))}${s.fullmove>=MANA_SURGE_TURN?' · 魔力奔流':''}`;}
  els.detail.textContent=s.result?'対局終了。新しい対局を始めるか、1手戻せます。':els.mode.value==='auto'&&autoPaused?'AI同士の対局を一時停止しています。':thinking?`${who}AIが考えています…`:selectedName?`選択中: ${selectedName} · 行動先 ${selectedCount}マス。${showLegalMoves?'光るマスを選んでください。':'移動先表示はOFFです。'}`:fantasyMode&&activeSpell()==='summon'?'召喚士を選び、緑の空きマスに精霊を呼び出してください。':fantasyMode&&activeSpell()==='fire'?'ドラゴンか魔法使いを選び、敵に竜炎を放ってください。':fleetMode&&activeOrder()==='repair'?'傷ついた味方艦を選び、もう一度同じマスを押すと修理します。':fleetMode&&activeOrder()==='salvo'?'攻撃する艦を選び、赤い敵艦のマスを押してください。':`${who}の駒を選択してください。`;
  if(fleetMode){
    const remaining=s.orders?.[s.turn]||{salvo:0,repair:0};
    els.fleetOrdersRemaining.textContent=`${who}: 集中砲火 ${remaining.salvo||0}回 · 応急修理 ${remaining.repair||0}回`;
    for(const name of ['salvo','repair'])els.fleetOrder.querySelector(`option[value="${name}"]`).disabled=!remaining[name];
    if(els.fleetOrder.selectedOptions[0]?.disabled)els.fleetOrder.value='normal';
    els.fleetOrder.disabled=!fleetTactics||!humanTurn()||!!s.result;
  }
  if(fantasyMode){
    const remaining=s.powers[s.turn];
    els.fantasyPowersRemaining.textContent=`${who}: 竜炎 ${remaining.fire}回 · 召喚 ${remaining.summon}回\n魔法陣: 光 ${circlesHeld(s,'w')}個・連続${s.circleStreak.w}手 / 影 ${circlesHeld(s,'b')}個・連続${s.circleStreak.b}手`;
    for(const name of ['fire','summon'])els.fantasySpell.querySelector(`option[value="${name}"]`).disabled=!remaining[name];
    if(els.fantasySpell.selectedOptions[0]?.disabled)els.fantasySpell.value='normal';
    els.fantasySpell.disabled=!humanTurn()||!!s.result;
  }
  els.showMoves.checked=showLegalMoves;
  els.moveToggleState.textContent=showLegalMoves?'ON':'OFF';
  els.moveNo.textContent=s.fullmove;
  els.captureNo.textContent=log.filter(x=>x.capture).length;
  for(const [team,container] of [['w',els.captureWhite],['b',els.captureBlack]]){
    const taken=log.filter(x=>x.side===team&&x.captured).map(x=>x.captured);
    container.replaceChildren();
    if(!taken.length){container.textContent='なし';continue;}
    for(const type of taken){
      const piece=document.createElement('span');piece.className=`captured-piece ${team==='w'?'black':'white'}`;
      if(fantasyMode){piece.classList.add('fantasy-unit');piece.textContent=fantasyGlyph[type.toLowerCase()];piece.title=FANTASY_NAME[type.toLowerCase()];}
      else if(fleetMode){const img=document.createElement('img');img.src=shipIcon(type.toLowerCase(),team==='w'?'b':'w');img.alt='';piece.classList.add('ship');piece.append(img);piece.title=SHIP_NAME[type.toLowerCase()];}
      else{piece.textContent=glyph[type.toLowerCase()];piece.title=TYPES[type.toLowerCase()];}
      container.append(piece);
    }
  }
  els.checkNo.textContent=log.filter(x=>x.check).length;
  els.undo.disabled=states.length<=1;
  els.claimDraw.hidden=!!s.result||!R().canClaimDraw(s)||!humanTurn();
  els.difficultyWrap.hidden=els.mode.value==='human';
  els.toggleAuto.hidden=els.mode.value!=='auto';
  els.toggleAuto.disabled=!!s.result;
  els.toggleAuto.textContent=autoPaused?'再開':'一時停止';
  els.history.replaceChildren();
  if(!log.length){const li=document.createElement('li');li.className='empty';li.textContent='対局が始まるとここに表示されます。';els.history.append(li);}
  else for(const entry of log){const li=document.createElement('li');li.textContent=`${fantasyMode?FANTASY_FACTION[entry.side]:entry.side==='w'?'白':'黒'} ${entry.text}${entry.check&&!combatMode()?' ＋':''}`;els.history.append(li);}
  els.history.scrollTop=els.history.scrollHeight;
  if(viewMode==='3d')draw3D();else drawBoards();
  saveGame();
}
function commit(m){
  if(clockStartedAt===null)clockStartedAt=Date.now();
  const s=current(), notation=R().moveText(s,m);
  let captured=m.enPassant?'p':s.board[m.to].toLowerCase();
  const n=R().play(s,m);
  if(fleetMode){
    if(!n.last.sink)captured='.';
    playMoveFx(n.last,cellEl(m.from),cellEl(m.to));
  }
  if(fantasyMode){
    if(!n.last.sink)captured='.';
    playFantasyFx(n.last,cellEl(m.from),cellEl(m.to),n.last.splash.map(cellEl));
  }
  states.push(n);log.push({side:s.turn,text:notation,capture:captured!=='.',captured:captured==='.'?null:captured,check:combatMode()?!!m.attack:inCheck(n,n.turn)});
  if(fleetMode)els.fleetOrder.value='normal';
  if(fantasyMode)els.fantasySpell.value='normal';
  if(n.result)stopClock();
  lastMove=m;selected=-1;thinking=false;render();
  if(botTurn()&&!n.result)scheduleBot();
}
function onSquare(index){
  const s=current();if(s.result||thinking||!humanTurn())return;
  if(selected>=0){
    const options=visibleMoves(s).filter(m=>m.from===selected&&m.to===index);
    if(options.length){
      if(options.some(m=>m.promotion)){choosePromotion(options);return;}
      commit(options[0]);return;
    }
    if(selected===index){selected=-1;render();return;}
  }
  selected=side(s.board[index])===s.turn?index:-1;render();
}
function choosePromotion(options){
  els.promotionChoices.replaceChildren();
  for(const type of ['q','r','b','n']){
    const button=document.createElement('button');button.type='button';button.textContent=fantasyMode?FANTASY_NAME[type]:fleetMode?SHIP_NAME[type]:TYPES[type];
    button.addEventListener('click',()=>{els.promotionDialog.close();commit(options.find(m=>m.promotion===type));});
    els.promotionChoices.append(button);
  }
  els.promotionDialog.showModal();
}
function scheduleBot(){
  if(!botTurn()||current().result||autoPaused)return;
  const run=++botRun;
  const turn=current().turn;
  thinking=true;render();
  botTimer=setTimeout(()=>{
    botTimer=null;
    if(current().turn!==turn||current().result||run!==botRun||!botTurn()||autoPaused)return;
    if(fleetMode){const m=chooseFleetMove(current(),els.difficulty.value==='easy'?'easy':'strong');if(m)commit(m);return;}
    if(fantasyMode){const m=chooseFantasyMove(current(),els.difficulty.value==='easy'?'easy':'strong');if(m)commit(m);return;}
    try{
      const worker=new Worker(new URL('./bot-worker.js',import.meta.url),{type:'module'});
      botWorker=worker;
      worker.onmessage=event=>{
        if(run!==botRun)return;
        worker.terminate();botWorker=null;
        if(current().turn===turn&&!current().result&&botTurn()&&!autoPaused&&event.data)commit(event.data);
      };
      worker.onerror=()=>{
        if(run!==botRun)return;
        worker.terminate();botWorker=null;
        const m=chooseBotMove(current(),els.difficulty.value);
        if(m)commit(m);
      };
      worker.postMessage({state:current(),difficulty:els.difficulty.value});
    }catch{
      const m=chooseBotMove(current(),els.difficulty.value);
      if(m)commit(m);
    }
  },combatMode()?1100:300);
}
function cancelBot(){
  if(botTimer)clearTimeout(botTimer);
  botTimer=null;
  if(botWorker){botWorker.terminate();botWorker=null;}
  botRun++;thinking=false;
}
function reset(archive=true){
  if(archive&&log.length){try{localStorage.setItem(previousKey(),JSON.stringify(snapshot()));}catch{}}
  cancelBot();clearFleetFx();clearFantasyFx();states=[R().initial()];log=[];selected=-1;lastMove=null;clockStartedAt=null;elapsedMs=0;autoPaused=false;els.fleetOrder.value='normal';els.fantasySpell.value='normal';render();updatePreviousButton();if(botTurn())scheduleBot();
}
els.newGame.addEventListener('click',reset);
els.mode.addEventListener('change',reset);
els.theme.addEventListener('change',()=>{pieceTheme=els.theme.value;localStorage.setItem('threeLayerChess.theme',pieceTheme);applyTheme();render();});
els.toggleAuto.addEventListener('click',()=>{
  if(els.mode.value!=='auto'||current().result)return;
  if(autoPaused){autoPaused=false;if(states.length>1)clockStartedAt=Date.now();render();scheduleBot();}
  else{autoPaused=true;cancelBot();stopClock();render();}
});
els.showMoves.addEventListener('change',()=>{showLegalMoves=els.showMoves.checked;localStorage.setItem('threeLayerChess.showMoves',showLegalMoves?'on':'off');render();});
els.view2d.addEventListener('click',()=>showView('2d'));
els.view3d.addEventListener('click',()=>showView('3d'));
els.layerFocus.addEventListener('change',draw3D);
els.showAllLayers.addEventListener('click',()=>{els.layerFocus.value='all';draw3D();});
document.getElementById('whiteView').addEventListener('click',()=>{camera={tilt:58,yaw:0,zoom:1};cameraUpdate();saveCamera();});
document.getElementById('blackView').addEventListener('click',()=>{camera={tilt:58,yaw:180,zoom:1};cameraUpdate();saveCamera();});
document.getElementById('sideView').addEventListener('click',()=>{camera={tilt:78,yaw:90,zoom:1};cameraUpdate();saveCamera();});
els.topView.addEventListener('click',()=>{camera={tilt:0,yaw:0,zoom:1};cameraUpdate();saveCamera();});
els.resetView.addEventListener('click',()=>{camera={tilt:58,yaw:-30,zoom:1};els.layerFocus.value='all';draw3D();saveCamera();});
els.viewport.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};});
els.viewport.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)>4){drag.moved=true;els.viewport.setPointerCapture(e.pointerId);}
  if(drag.moved){camera.yaw+=dx*.4;camera.tilt=Math.max(0,Math.min(85,camera.tilt-dy*.35));drag.x=e.clientX;drag.y=e.clientY;cameraUpdate();}
});
els.viewport.addEventListener('pointerup',e=>{
  if(drag&&!drag.moved){
    let nearest=e.target.closest('.cell3d:not(.void)');
    if(!nearest){
      let distance=Infinity;
      for(const cell of els.world.querySelectorAll('.cell3d:not(.void)')){
        const r=cell.getBoundingClientRect(),dx=e.clientX-(r.left+r.right)/2,dy=e.clientY-(r.top+r.bottom)/2;
        if(Math.abs(dx)>r.width*.65||Math.abs(dy)>r.height*.65)continue;
        const d=dx*dx+dy*dy;
        if(d<distance){distance=d;nearest=cell;}
      }
    }
    if(nearest)onSquare(Number(nearest.dataset.index));
  }
  if(drag?.moved)saveCamera();
  drag=null;
});
els.viewport.addEventListener('pointercancel',()=>{drag=null;});
els.undo.addEventListener('click',()=>{
  cancelBot();
  clearFleetFx();
  clearFantasyFx();
  if(els.mode.value==='auto'){autoPaused=true;stopClock();}
  if(states.length<=1)return;
  const claimedDraw=states.length===log.length+2;
  const count=claimedDraw?1:els.mode.value==='bot'&&current().turn==='w'&&states.length>=3?2:1;
  for(let i=0;i<count;i++){states.pop();if(!claimedDraw)log.pop();}
  if(clockStartedAt===null&&states.length>1&&els.mode.value!=='auto')clockStartedAt=Date.now();
  if(states.length===1){clockStartedAt=null;elapsedMs=0;}
  lastMove=null;selected=-1;render();
  if(botTurn())scheduleBot();
});
els.claimDraw.addEventListener('click',()=>{if(!R().canClaimDraw(current()))return;const s={...current(),result:'引き分け（申告）'};states.push(s);selected=-1;stopClock();render();});
document.getElementById('exportGame').addEventListener('click',()=>{
  const saved=snapshot(),blob=new Blob([JSON.stringify(saved,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=`three-layer-chess-${saved.gameMode}-${saved.savedAt.slice(0,10)}.json`;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  saveStatus.textContent=`対局ファイルを書き出しました（${Math.ceil(blob.size/1024)} KB）。`;
});
const importFile=document.getElementById('importFile');
document.getElementById('importGame').addEventListener('click',()=>importFile.click());
importFile.addEventListener('change',async()=>{
  const file=importFile.files?.[0];importFile.value='';if(!file)return;
  if(file.size>2_000_000){saveStatus.textContent='ファイルが大きすぎます（上限2 MB）。';return;}
  try{
    const saved=JSON.parse(await file.text());
    if(!validSnapshot(saved)){saveStatus.textContent='対局ファイルの形式が正しくありません。';return;}
    if(!applySnapshot(saved)){saveStatus.textContent='対局を読み込めませんでした。';return;}
    deletedSlot=null;undoSlotDelete.hidden=true;
    render();
    refreshSlot();
    saveStatus.textContent=`${file.name} を読み込みました。`;
    if(botTurn()&&!current().result&&!autoPaused)scheduleBot();
  }catch{saveStatus.textContent='対局ファイルを読み込めませんでした。';}
});
const slotIndex=document.getElementById('slotIndex'),slotName=document.getElementById('slotName'),slotStatus=document.getElementById('slotStatus'),undoSlotDelete=document.getElementById('undoSlotDelete');
const restorePreviousButton=document.getElementById('restorePrevious');
const slotKey=()=>`threeLayerChess.slot.v1.${matchMode()}.${slotIndex.value}`;
let deletedSlot=null;
function updatePreviousButton(){try{restorePreviousButton.hidden=!localStorage.getItem(previousKey());}catch{restorePreviousButton.hidden=true;}}
function refreshSlot(){
  try{
    const raw=localStorage.getItem(slotKey());
    if(!raw){slotName.value='';slotStatus.textContent=`${modeLabel(matchMode())}の保存枠${slotIndex.value}は空です。`;return;}
    const saved=JSON.parse(raw);
    if(!validSnapshot(saved)){slotName.value='';slotStatus.textContent='この保存枠のデータは読み込めません。';return;}
    slotName.value=typeof saved.slotName==='string'?saved.slotName.slice(0,24):'';
    const time=saved.savedAt?new Date(saved.savedAt).toLocaleString('ja-JP'):'日時不明';
    slotStatus.textContent=`${slotName.value||'名前なし'} · ${time} · ${saved.log.length}手 · ${Math.ceil(new Blob([raw]).size/1024)} KB`;
  }catch{slotStatus.textContent='保存枠を読み取れません。';}
}
slotIndex.addEventListener('change',refreshSlot);
document.getElementById('saveSlot').addEventListener('click',()=>{
  try{
    const saved={...snapshot(),slotName:slotName.value.trim().slice(0,24)};
    localStorage.setItem(slotKey(),JSON.stringify(saved));
    if(deletedSlot?.key===slotKey()){deletedSlot=null;undoSlotDelete.hidden=true;}
    refreshSlot();slotStatus.textContent+=' · 保存しました。';
  }catch{slotStatus.textContent='保存枠に保存できません。';}
});
document.getElementById('loadSlot').addEventListener('click',()=>{
  try{
    const saved=JSON.parse(localStorage.getItem(slotKey())||'null');
    if(!validSnapshot(saved)||saved.gameMode!==matchMode()){slotStatus.textContent='この保存枠からは読み込めません。';return;}
    saveGame();applySnapshot(saved);render();refreshSlot();slotStatus.textContent+=' · 読み込みました。';
    if(botTurn()&&!current().result&&!autoPaused)scheduleBot();
  }catch{slotStatus.textContent='保存枠を読み込めません。';}
});
document.getElementById('deleteSlot').addEventListener('click',()=>{
  try{
    const key=slotKey(),raw=localStorage.getItem(key);
    if(!raw){slotStatus.textContent='この保存枠は空です。';return;}
    deletedSlot={key,raw};localStorage.removeItem(key);undoSlotDelete.hidden=false;refreshSlot();slotStatus.textContent+=' · 削除しました。';
  }catch{slotStatus.textContent='保存枠を削除できません。';}
});
undoSlotDelete.addEventListener('click',()=>{
  if(!deletedSlot)return;
  try{localStorage.setItem(deletedSlot.key,deletedSlot.raw);deletedSlot=null;undoSlotDelete.hidden=true;refreshSlot();slotStatus.textContent+=' · 削除を取り消しました。';}
  catch{slotStatus.textContent='削除を取り消せません。';}
});
restorePreviousButton.addEventListener('click',()=>{
  try{
    const saved=JSON.parse(localStorage.getItem(previousKey())||'null');
    if(!validSnapshot(saved)||saved.gameMode!==matchMode()){slotStatus.textContent='前の対局を戻せません。';return;}
    applySnapshot(saved);localStorage.removeItem(previousKey());render();updatePreviousButton();
    slotStatus.textContent='前の対局に戻しました。';
    if(botTurn()&&!current().result&&!autoPaused)scheduleBot();
  }catch{slotStatus.textContent='前の対局を戻せません。';}
});
addEventListener('keydown',event=>{
  if(event.target instanceof HTMLElement&&event.target.closest('input,textarea,select,[contenteditable="true"],dialog'))return;
  if(event.key==='Escape'&&selected>=0){selected=-1;render();}
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'&&!event.shiftKey&&states.length>1){event.preventDefault();els.undo.click();}
});
addEventListener('pagehide',saveGame);
setInterval(()=>{if(clockStartedAt!==null)saveGame();},5000);
els.copyLog.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(log.map((x,i)=>`${i+1}. ${x.side==='w'?'白':'黒'} ${x.text}`).join('\n'));els.copyLog.textContent='コピーしました';setTimeout(()=>els.copyLog.textContent='コピー',1800);}catch{els.copyLog.textContent='コピー不可';}});
setInterval(updateClock,1000);
window.addEventListener('piece-models-ready',()=>syncPieceModels(camera));
window.addEventListener('piece-models-resize',()=>syncPieceModels(camera));
initFleetFx();
initFantasyFx();
function applyMode(){
  document.body.dataset.mode=fantasyMode?'fantasy':fleetMode?'fleet':'chess';
  els.gameMode.value=fantasyMode?'fantasy':fleetMode?'fleet':'chess';
  els.fleetTacticsWrap.hidden=!fleetMode;els.fleetTactics.checked=fleetTactics;
  els.fleetOrderWrap.hidden=!fleetMode||!fleetTactics;els.fleetOrdersRemaining.hidden=!fleetMode||!fleetTactics;
  els.fantasySpellWrap.hidden=!fantasyMode;els.fantasyPowersRemaining.hidden=!fantasyMode;
  els.fantasyStyleWrap.hidden=!fantasyMode;
  const deepOption=els.difficulty.querySelector('option[value="deep"]');
  deepOption.hidden=combatMode();deepOption.disabled=combatMode();
  if(combatMode()&&els.difficulty.value==='deep')els.difficulty.value='strong';
  els.theme.disabled=combatMode();els.seWrap.hidden=!fleetMode;els.fleetSe.checked=fleetSe();
  els.rulesChess.hidden=combatMode();els.rulesFleet.hidden=!fleetMode;els.rulesFantasy.hidden=!fantasyMode;
  els.captureLabel.textContent=fleetMode?'撃沈':fantasyMode?'撃破':'取った駒';els.checkLabel.textContent=combatMode()?'攻撃':'チェック';
  els.capturedTitle.textContent=fleetMode?'撃沈した艦':fantasyMode?'倒した仲間':'取った駒';
  els.capturedWhiteLabel.textContent=fleetMode?'星冠帝国軍(白)が撃沈':fantasyMode?'光の王国が倒した仲間':'白が取った駒';
  els.capturedBlackLabel.textContent=fleetMode?'地球星域防衛軍(黒)が撃沈':fantasyMode?'影の王国が倒した仲間':'黒が取った駒';
  const lg=document.querySelector('.legend');if(lg)lg.innerHTML=fleetMode?'<i class="mark move"></i>移動先 <i class="mark capture"></i>攻撃できる艦 <i class="mark selected"></i>選択中':fantasyMode?'<i class="mark move"></i>移動先 <i class="mark capture"></i>攻撃 <i class="mark selected"></i>選択中':'<i class="mark move"></i>移動先 <i class="mark capture"></i>取れる駒 <i class="mark selected"></i>選択中';
  setPieceTheme(fantasyMode?fantasyPieceTheme():fleetMode?'fleet':pieceTheme);
}
els.gameMode.addEventListener('change',()=>{
  saveGame();cancelBot();clearFleetFx();clearFantasyFx();
  deletedSlot=null;undoSlotDelete.hidden=true;
  fleetMode=els.gameMode.value==='fleet';fantasyMode=els.gameMode.value==='fantasy';localStorage.setItem('threeLayerChess.gameMode',els.gameMode.value);
  states=[R().initial()];log=[];selected=-1;lastMove=null;clockStartedAt=null;elapsedMs=0;autoPaused=false;
  applyMode();
  if(els.bgmSelect.value!=='off'){const want=fleetMode?'fleet-battle':fantasyMode?'castle':'forest';els.bgmSelect.value=want;setBgm(want);}
  restoreGame();render();refreshSlot();updatePreviousButton();if(botTurn()&&!current().result&&!autoPaused)scheduleBot();
});
els.fleetSe.addEventListener('change',()=>setFleetSe(els.fleetSe.checked));
els.fleetTactics.addEventListener('change',()=>{
  if(log.length){try{localStorage.setItem(previousKey(),JSON.stringify(snapshot()));}catch{}}
  fleetTactics=els.fleetTactics.checked;localStorage.setItem('threeLayerChess.fleetTactics',fleetTactics?'on':'off');applyMode();reset(false);
});
els.fleetOrder.addEventListener('change',()=>{selected=-1;render();});
els.fantasySpell.addEventListener('change',()=>{selected=-1;render();});
els.fantasyStyle.addEventListener('change',()=>{fantasyStyle=els.fantasyStyle.value;localStorage.setItem('threeLayerChess.fantasyStyle',fantasyStyle);setPieceTheme(fantasyPieceTheme());render();});
applyTheme();
applyMode();
initPieceModels(els.viewport,els.viewer);
const wasRestored=restoreGame();
render();
refreshSlot();
updatePreviousButton();
if(wasRestored&&states.length>1)saveStatus.textContent='前回の対局を復元しました。';
if(botTurn()&&!current().result&&!autoPaused)scheduleBot();

{
  const saved=getSaved();
  els.bgmSelect.innerHTML=`<option value="off">無音</option>`+TRACKS.map((t,i)=>`<option value="${t.id}">${i+1}. ${t.name}</option>`).join('');
  els.bgmSelect.value=saved.track;els.bgmVolume.value=Math.round(saved.volume*100);
  initBgm(saved);
  const showStatus=()=>{document.getElementById('bgmStatus').textContent=bgmStatusText();};
  setInterval(showStatus,500);showStatus();
  els.bgmSelect.addEventListener('change',()=>setBgm(els.bgmSelect.value));
  els.bgmVolume.addEventListener('input',()=>setBgmVolume(els.bgmVolume.value/100));
}
