/* Explicit offline fantasy mode. Classical tables never call a hidden-information effect. */
window.Astral = (()=>{'use strict';
 const KEY='stellar-mahjong-astral-v1',M=Majiang,S=Stella;
 const skills=[
  ['星の道しるべ','peek',4,'山の次の４枚を先読みする。'],['陽だまりのもう一枚','swap',1,'今のツモ牌を、山の次の１枚と交換する。'],['月鏡の解析','analysis',3,'打牌候補３つを分析し、山の次の１枚も先読みする。'],['祭りの引き寄せ','fortune',3,'山の次の３枚から、形が進みやすい牌を引き寄せる。'],['風まかせの選牌','choose',3,'山の次の３枚を見て、今のツモ牌と交換する牌を選ぶ。'],
  ['森のひと押し','fortune',4,'山の次の４枚から、形が進みやすい牌を引き寄せる。'],['ぴょんっと先読み','peek',6,'山の次の６枚を先読みする。'],['夜目のいたずら','reveal',1,'右隣の相手１人の隠れた手牌を見る。'],['賢者の手帳','analysis',5,'打牌候補５つを分析し、山の次の２枚も先読みする。'],['川の流れをひとすくい','choose',2,'山の次の２枚から、交換する牌を選ぶ。'],
  ['千年樹のささやき','peek',8,'山の次の８枚を先読みする。'],['竜火の選牌','fortune',6,'山の次の６枚から、形が進みやすい牌を引き寄せる。'],['可能性演算','analysis',8,'最大８候補を精密に比較し、山の次の４枚も先読みする。'],['星命の透視','reveal',3,'相手３人の隠れた手牌を一度に見る。'],['石壁の守り','safety',3,'相手３人の現時点の待ち牌を調べ、危険を見抜く。']
 ].map(([name,effect,n,description],i)=>({id:CHARACTERS[i].id+'.skill',name,effect,n,description}));
 const items=[
  {id:'bookmark',name:'星読みのしおり',icon:'✧',price:60,effect:'peek',n:6,description:'山の次の６枚を先読み。'},
  {id:'bottle',name:'引き直しの小瓶',icon:'↺',price:100,effect:'swap',n:1,description:'今のツモ牌を次の１枚と交換。リーチ後は使用不可。'},
  {id:'mirror',name:'月鏡',icon:'◈',price:140,effect:'reveal',n:3,description:'相手３人の隠れた手牌を見る。'},
  {id:'crystal',name:'導きの結晶',icon:'✦',price:180,effect:'fortune',n:8,description:'山の次の８枚から、形が進む牌と交換。'},
  {id:'charm',name:'石守りの護符',icon:'♜',price:100,effect:'safety',n:3,description:'相手３人の現時点の待ちを調べる。'},
  {id:'omniscience',name:'全知の星図',icon:'◉',price:260,effect:'omniscience',n:12,cheat:true,description:'チート：相手全員の手牌と、山の次の12枚を表示。'},
  {id:'destiny',name:'天運の鍵',icon:'⚿',price:320,effect:'fortune',n:99,cheat:true,description:'チート：生きた山全体から、形が進む牌を引き寄せる。和了の役は通常判定。'}
 ];
 let raw={};try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&typeof v==='object'&&!Array.isArray(v))raw=v;}catch{}
 const valid=n=>Number.isSafeInteger(n)&&n>=0;
 const profile={points:valid(raw.points)?Math.min(raw.points,999999):150,inventory:{},earned:valid(raw.earned)?raw.earned:0,spent:valid(raw.spent)?raw.spent:0,modes:{classic:{matches:0,wins:0},battle:{matches:0,wins:0}}};
 for(const i of items)profile.inventory[i.id]=valid(raw.inventory?.[i.id])?Math.min(99,raw.inventory[i.id]):0;
 for(const mode of ['classic','battle'])for(const key of ['matches','wins'])if(valid(raw.modes?.[mode]?.[key]))profile.modes[mode][key]=raw.modes[mode][key];
 // One-time bonus IDs live in the same record as the points, so receipt and addition are saved in one write.
 profile.bonusIds=Array.isArray(raw.bonusIds)?[...new Set(raw.bonusIds.filter(x=>typeof x==='string'&&x.length<=120))].slice(-500):[];
 let api=null,mode='classic',skillUsed=false,itemUses=0,handRewarded=false,settled=false,epoch=0,lastReward=0;
 const q=s=>document.querySelector(s),state=()=>api?.state(),save=()=>{try{localStorage.setItem(KEY,JSON.stringify(profile));}catch{}};
 function selectedMode(){return state()?.active?mode:(q('#play-style')?.value||'classic');}
 function eligible(){const s=state();return !!(s?.active&&!s.ended&&mode==='battle'&&!s.fxBusy&&s.pending?.d.type==='discard'&&!q('#modal').open);}
 function connect(bridge){api=bridge;renderLobby();render();}
 function begin(value){mode=value==='battle'?'battle':'classic';epoch++;settled=false;lastReward=0;newHand();document.body.classList.toggle('battle-mode',mode==='battle');render();}
 function newHand(){skillUsed=false;itemUses=0;handRewarded=false;render();}
 function finish(){epoch++;document.body.classList.remove('battle-mode');render();}
 function award(points){profile.points=Math.min(999999,profile.points+points);profile.earned+=points;save();renderWallet();}
 function grant(id,points){if(typeof id!=='string'||!id||id.length>120||!valid(points)||profile.bonusIds.includes(id))return 0;profile.bonusIds.push(id);if(profile.bonusIds.length>500)profile.bonusIds.splice(0,profile.bonusIds.length-500);award(points);return points;}
 function granted(id){return profile.bonusIds.includes(id);}
 function handResult(type,h){const s=state();if(!s?.active||type!=='hule'||handRewarded||s.game.model.player_id[h.l]!==0)return 0;handRewarded=true;award(30);return 30;}
 function matchResult(paipu){if(settled)return lastReward;settled=true;lastReward=[0,300,120,60,30][paipu.rank[0]]||30;profile.modes[mode].matches++;if(paipu.rank[0]===1)profile.modes[mode].wins++;award(lastReward);return lastReward;}
 function renderWallet(){const b=q('#star-shop');if(b)b.textContent='✦ '+profile.points.toLocaleString()+' pt・星のお店';}
 function renderLobby(){if(!api)return;const s=state(),idx=s?.selected||0,sk=skills[idx];renderWallet();const el=q('#skill-preview');if(el)el.innerHTML=`<span class="eyebrow">CHARACTER SKILL</span><strong>${sk.name}</strong><p>${sk.description}</p><small>星術バトル限定・各局１回。クラシックでは使えません。</small>`;let stats=q('#mode-records');if(!stats&&q('#records')){stats=document.createElement('div');stats.id='mode-records';q('#records').after(stats);}if(stats)stats.textContent=`クラシック ${profile.modes.classic.matches}戦・${profile.modes.classic.wins}勝 ／ 星術 ${profile.modes.battle.matches}戦・${profile.modes.battle.wins}勝`;const note=q('#mode-note');if(note)note.textContent=selectedMode()==='battle'?'あなたの固有スキル・アイテム・チートを使える特別卓。CPUは通常の麻雀で対戦し、戦績も分けます。':'通常のリーチ麻雀。スキル・アイテム・チートはすべて使用不可。';}
 function render(){if(!api)return;renderWallet();const s=state(),hud=q('#battle-hud');if(!hud)return;hud.hidden=!s?.active||s.ended||mode!=='battle';if(hud.hidden)return;const sk=skills[s.selected];hud.innerHTML=`<div><small>星術バトル · 能力あり</small><strong>${sk.name}</strong><span>${skillUsed?'この局は使用済み':'この局あと１回'}</span></div><div class="battle-buttons"><button id="cast-skill" ${eligible()&&!skillUsed?'':'disabled'}>固有スキル</button><button id="use-bag" ${eligible()&&itemUses<3?'':'disabled'}>アイテム ${itemUses}/3</button></div>`;q('#cast-skill').onclick=()=>confirmUse(sk,false);q('#use-bag').onclick=bag;}
 let lastBought='';
 function shop(){
  const enabled=selectedMode()==='battle';if(!api.modal(`<h2>星の道具屋</h2><p>所持ポイント <strong>${profile.points.toLocaleString()} pt</strong>。初回150pt、和了で30pt、終局順位で300 / 120 / 60 / 30pt。ポイントはゲーム内専用で、課金や換金はありません。</p>${enabled?'':'<p class="mode-warning">ロビーで「星術バトル」を選ぶと購入・使用できます。クラシックの牌や点数は変更しません。</p>'}${(card=>`<div class="shop-grid">${items.filter(i=>!i.cheat).map(card).join('')}</div><details class="fold cheat-fold"><summary>チート道具（${items.filter(i=>i.cheat).length}種）</summary><div class="shop-grid">${items.filter(i=>i.cheat).map(card).join('')}</div></details>`)(i=>`<article class="shop-item ${i.cheat?'cheat-item':''} ${profile.inventory[i.id]>0?'owned':''}"><div class="item-sigil">${i.icon}</div><div><h3>${i.name}${i.cheat?' <small>チート</small>':''}</h3><p>${i.description}</p><small>所持 ${profile.inventory[i.id]} 個</small></div><button data-buy="${i.id}" ${enabled&&profile.points>=i.price&&profile.inventory[i.id]<99?'':'disabled'}>${i.price} ptで購入${!enabled?'<small>星術バトルで購入できます</small>':profile.inventory[i.id]>=99?'<small>最大まで所持</small>':profile.points<i.price?`<small>あと ${(i.price-profile.points).toLocaleString()} pt</small>`:''}</button></article>`)}</div><p>アイテムは各局３回まで。固有スキルは別に各局１回。結果の点数・役・フリテンは通常のルールで計算します。</p>`))return;
  const own=items.reduce((n,i)=>n+(profile.inventory[i.id]||0),0),h=document.querySelector('#modal-content h2');if(h)h.insertAdjacentHTML('afterend',`${lastBought?`<p class="shop-bought" role="status">${lastBought}を購入しました。</p>`:''}<p class="fine">持っている道具：${own}個</p>`);lastBought='';
  document.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{const it=items.find(x=>x.id===b.dataset.buy);if(purchase(b.dataset.buy)){lastBought=it.name;Sound.sfx?.('select');api.closeModal();shop();}});
 }
 function purchase(id){const i=items.find(i=>i.id===id);if(!i||selectedMode()!=='battle'||profile.points<i.price||profile.inventory[id]>=99)return false;profile.points-=i.price;profile.spent+=i.price;profile.inventory[id]++;save();renderWallet();return true;}
 function bag(){if(!eligible()||itemUses>=3)return false;if(!api.modal(`<h2>星のアイテム</h2><p>この局はあと${3-itemUses}回使えます。購入した道具はここから使用します。</p><div class="shop-grid">${items.filter(i=>profile.inventory[i.id]>0).map(i=>`<article class="shop-item"><span class="item-sigil">${i.icon}</span><div><h3>${i.name}</h3><p>${i.description}</p><small>所持 ${profile.inventory[i.id]}個</small></div><button data-use="${i.id}">使う</button></article>`).join('')||'<p>アイテムを持っていません。ヘッダーの「星のお店」で購入できます。</p>'}</div>`))return false;document.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>{const item=items.find(i=>i.id===b.dataset.use);api.closeModal();confirmUse(item,true);});return true;}
 function confirmUse(effect,item){if(!eligible()||(!item&&skillUsed)||item&&(itemUses>=3||!profile.inventory[effect.id]))return false;
  if(!api.modal(`<h2>${effect.name}</h2><p>${effect.description}</p><p>${item?'１個消費します。':'この局の固有スキルを１回使用します。'}星術バトルの特殊効果です。</p><div class="buttons"><button id="effect-confirm" class="primary">発動する</button><button id="effect-cancel">戻る</button></div>`))return false;
  q('#effect-cancel').onclick=api.closeModal;q('#effect-confirm').onclick=()=>{api.closeModal();activate(effect,item);};return true;
 }
 function wall(){const s=state();return s?.game.model.shan?._pai;}
 function candidates(n){const a=wall();return a?a.map((p,i)=>({p,i})).slice(14).reverse().slice(0,n):[];}
 function canSwap(){const s=state(),g=s?.game,l=g?.model.player_id.indexOf(0),p=g?.model.shoupai[l];return !!(g?._status==='zimo'&&p?._zimo?.length===2&&!p.lizhi&&candidates(1).length);}
 function exchange(index){
  if(!eligible()||!canSwap())return null;const s=state(),g=s.game,l=g.model.player_id.indexOf(0),sp=g.model.shoupai[l],a=wall();if(!Number.isInteger(index)||index<14||index>=a.length)return null;
  const old=sp._zimo,replacement=a[index];sp.dapai(old).zimo(replacement);a[index]=old;s.pending.d.player.model.shoupai[l]=sp.clone();
  const log=g._paipu.log[g._paipu.log.length-1];for(let n=log.length-1;n>=0;n--)if(log[n].zimo?.l===l){log[n].zimo.p=replacement;break;}
  (g._paipu.astral||(g._paipu.astral=[])).push({round:g._paipu.log.length,player:0,type:'exchange',old,new:replacement});api.recompute();return{old,new:replacement};
 }
 function report(title,html){const e=epoch;setTimeout(()=>{const s=state();if(e===epoch&&s?.active&&!s.ended)api.modal(`<h2>${title}</h2>${html}<p class="fine">星術バトルの特殊情報です。牌はその後の対局で変わります。</p>`);},state()?.cfg.drama?1120:20);}
 function consume(effect,item){if(item){profile.inventory[effect.id]--;itemUses++;save();}else skillUsed=true;render();}
 function activate(effect,item=false){
  if(!effect||(item?!items.includes(effect):effect!==skills[state()?.selected]))return false;
  if(!eligible()||(!item&&skillUsed)||item&&(itemUses>=3||!profile.inventory[effect.id]))return false;
  const swaps=['swap','choose','fortune'].includes(effect.effect);if(swaps&&!canSwap()){api.modal('<h2>いまは引き直せません</h2><p>通常のツモ直後、リーチしていない時だけ使えます。鳴いた直後・嶺上ツモ・リーチ後は使えません。回数や道具は消費していません。</p>');return false;}
  if(effect.effect==='choose'){
   const list=candidates(effect.n);if(!api.modal(`<h2>${effect.name}</h2><p>交換する牌を１枚選んでください。確定するまで消費しません。</p><div class="choose-tiles">${list.map((x,i)=>S.tile(x.p,'',`data-wall-choice="${i}"`)).join('')}</div>`))return false;
   document.querySelectorAll('[data-wall-choice]').forEach(b=>b.onclick=()=>{api.closeModal();const change=exchange(list[+b.dataset.wallChoice].i);if(!change)return;consume(effect,item);api.fx('星術',state().selected,effect.name);report(effect.name,changed(change));});return true;
  }
  let html='';const s=state(),g=s.game,me=g.model.player_id.indexOf(0);
  if(effect.effect==='swap'||effect.effect==='fortune'){
   let list=candidates(effect.n);if(effect.effect==='fortune'){const sp=g.model.shoupai[me],base=sp.clone().dapai(sp._zimo);list=list.map(x=>({...x,score:-M.Util.xiangting(base.clone().zimo(x.p))*100+(x.p[1]==='0'?1:0)})).sort((a,b)=>b.score-a.score);}
   const change=exchange(list[0]?.i);if(!change)return false;html=changed(change);
  }else{
   const reveal=n=>Array.from({length:n},(_,i)=>(me+i+1)%4).map(l=>`<h3>${CHARACTERS[s.cast[g.model.player_id[l]]].name}</h3><div class="result-hand">${S.handTiles(g.model.shoupai[l]).map(p=>S.tile(p)).join('')}${g.model.shoupai[l]._fulou.map(S.meldHTML).join('')}</div>`).join('');
   if(effect.effect==='peek'||effect.effect==='omniscience')html='<p>通常ツモの順で、山の次の牌を表示します。鳴きやカンが入ると、誰が引くかは変わります。</p><div class="result-hand">'+candidates(effect.n).map(x=>S.tile(x.p)).join('')+'</div>';
   if(effect.effect==='reveal')html=reveal(effect.n);
   if(effect.effect==='omniscience')html+=reveal(3);
   if(effect.effect==='analysis'){const rows=S.rankedDiscards(s.pending.d.player,s.pending.d.tiles).slice(0,effect.n);html=rows.map((x,i)=>`<h3>${i+1}：${S.tileName(x.p)}を切る</h3><p>${x.xt===0?'テンパイ':x.xt+'向聴'}・有効牌は最大${x.count}枚</p><div class="wait-tiles">${x.effective.map(p=>S.tile(p)).join('')}</div>`).join('');const ahead=effect.n>=8?4:effect.n>=5?2:1;html+='<h3>追加の先読み</h3><div class="wait-tiles">'+candidates(ahead).map(x=>S.tile(x.p)).join('')+'</div>';}
   if(effect.effect==='safety')html=Array.from({length:3},(_,i)=>(me+i+1)%4).map(l=>{const hand=g.model.shoupai[l],wait=M.Util.xiangting(hand)===0?M.Util.tingpai(hand):[];return`<h3>${CHARACTERS[s.cast[g.model.player_id[l]]].name}</h3>${wait.length?'<p>現在の形の待ち牌（役・フリテンの可否とは別）</p><div class="wait-tiles">'+wait.map(p=>S.tile(p)).join('')+'</div>':'<p>現在はテンパイしていません。</p>'}`;}).join('');
  }
  consume(effect,item);api.fx(effect.cheat?'禁じ手':'星術',s.selected,effect.name);report(effect.name,html);return true;
 }
 function changed(c){return`<p>ツモ牌を山の牌と交換しました。元の牌は山に戻り、全体の枚数は変わりません。</p><div class="result-hand">${S.tile(c.old)}<span>交換</span>${S.tile(c.new)}</div><p>役・フリテン・点数は通常どおり再判定します。</p>`;}
 return{skills,items,connect,begin,newHand,finish,render,renderLobby,shop,purchase,activate,handResult,matchResult,grant,granted,get profile(){return profile;},get mode(){return mode;},get lastReward(){return lastReward;},get skillUsed(){return skillUsed;},get itemUses(){return itemUses;}};
})();
