/* トランプと盤のゲームの画面。規則は cards.js / cards-casino.js / boards.js。麻雀の対局・記録・ポイントには触れない。
   保存キー stellar-mahjong-cards-v1（ゲームごとの回数と1位の回数、設定）。 */
window.CardsUI=(()=>{'use strict';
 const E=window.CardGames,B=window.BoardGames,C=CHARACTERS,$=s=>document.querySelector(s),M=()=>window.StellaMatch;
 const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const KEY='stellar-mahjong-cards-v1',CARD=['daifugo','sevens','oldmaid','memory','poker','blackjack'],BOARD=['reversi','gomoku'],GAMES=[...CARD,...BOARD];
 const isBoard=g=>BOARD.includes(g),ENG=g=>isBoard(g)?B[g]:E[g];
 const INFO={
  daifugo:{name:'大貧民',en:'DAIFUGO',lead:'強いカードを出し合い、早く手札をなくした人から大富豪。',rules:['3が一番弱く、4〜K、A、2の順に強くなります。ジョーカーは最強で、ほかの数字の代わりにもなります。','場と同じ枚数で、より強い数字を出します。パスするとその場が流れるまで出せません。','全員がパスすると場が流れ、最後に出した人から始めます。','8を出すと場が流れる「8切り」。同じ数字4枚で強さが逆転する「革命」。ジョーカー1枚には♠3で勝てる「スペ3返し」。','2回目からは、大貧民は一番強い2枚を大富豪へ、貧民は1枚を富豪へ渡し、上の人は好きなカードを同じ枚数返します。','順位ごとに3・2・1・0点。全部の回の合計で最終順位を決めます。']},
  sevens:{name:'七並べ',en:'SEVENS',lead:'7からつなげて並べ、先に手札をなくした人の勝ち。',rules:['最初に全員の7が並び、♦7を持っていた人から始めます。','並んでいる列のとなり（6より下、8より上）だけ出せます。','パスは3回まで。4回目のパスで脱落し、手札は全部場に並びます。','AとKが端です。']},
  oldmaid:{name:'ババ抜き',en:'OLD MAID',lead:'最後までジョーカーを持っていた人の負け。',rules:['配られた手札から、同じ数字の2枚組を捨ててから始めます。','自分の番に、次の人の手札から1枚引きます。同じ数字がそろったら捨てます。','手札がなくなった人から上がり。最後にジョーカーを持っていた人が負けです。']},
  memory:{name:'神経衰弱',en:'CONCENTRATION',lead:'同じ数字の2枚をそろえ、一番多く取った人の勝ち。',rules:['A〜9の36枚を伏せて並べます。','自分の番に2枚めくり、同じ数字なら取ってもう一度。違えば伏せて次の人へ。','CPUの記憶力は性格で違います。守備型ほどよく覚えています。']},
  poker:{name:'ポーカー',en:'POKER',lead:'5枚の手札で役を作り、チップを一番多く残した人の勝ち。',rules:['全員200枚のチップで始め、6ハンド遊びます。毎ハンド参加料10枚を出します。','配られた5枚を見て「参加（10枚）」か「降りる」。参加した人は0〜5枚を交換できます。','交換のあと「勝負（20枚）」か「降りる」。残った人で役を比べ、一番強い人が場のチップを全部もらいます。','役の強さ：ハイカード＜ワンペア＜ツーペア＜スリーカード＜ストレート＜フラッシュ＜フルハウス＜フォーカード＜ストレートフラッシュ。','わかりやすくするため、賭け金の上乗せ（レイズ）はありません。チップが足りない時は持っている分だけで最後まで参加できます。']},
  blackjack:{name:'ブラックジャック',en:'BLACKJACK',lead:'カードの合計を21に近づけて、ディーラーに勝とう。',rules:['あなたと仲間2人がプレイヤー、もう1人がディーラーです。全員100枚で始め、8ハンド遊びます。','最初に10・20・50枚から賭ける量を選びます。','2〜10はその数、J・Q・Kは10、Aは1か11。21を超えたら負け（バースト）。','「ヒット」でもう1枚、「スタンド」で止める。最初の2枚の時だけ、賭けを2倍にして1枚だけ引く「ダブル」ができます。','ディーラーは17以上になるまで引きます。最初の2枚で21（ブラックジャック）は賭けの1.5倍もらえます。','スプリットと保険はありません。']},
  reversi:{name:'リバーシ',en:'REVERSI',lead:'相手の石をはさんで返し、最後に多い方の勝ち。',rules:['8×8の盤。黒が先手です。','相手の石を縦・横・斜めにはさめる所にだけ置けます。はさんだ石は全部自分の色になります。','置ける所がない時は自動でパス。両方置けなくなったら終わりで、石の多い方の勝ちです。','光っている点が置ける場所です。']},
  gomoku:{name:'五目並べ',en:'GOMOKU',lead:'縦・横・斜めに石を5つ並べたら勝ち。',rules:['15×15の盤。黒が先手で、交互に好きな所へ置きます。','縦・横・斜めのどれかに自分の石を5つ以上並べたら勝ちです。','わかりやすくするため、禁じ手（三三・四四・長連）はありません。']}
 };
 const LEVELS={easy:'やさしい',normal:'ふつう',strong:'つよい'},FIRSTS={me:'あなたが先手',opp:'相手が先手',alt:'交代で'};
 /* ---------- 保存 ---------- */
 function blank(){return{version:1,stats:Object.fromEntries(GAMES.map(g=>[g,{plays:0,wins:0}])),prefs:{speed:'normal',rounds:3,level:'normal',first:'alt'}};}
 function load(){const d=blank();try{const raw=JSON.parse(localStorage.getItem(KEY)||'null');if(raw&&typeof raw==='object'){GAMES.forEach(g=>{const s=raw.stats?.[g];if(s){d.stats[g].plays=Number.isSafeInteger(s.plays)&&s.plays>=0?s.plays:0;d.stats[g].wins=Number.isSafeInteger(s.wins)&&s.wins>=0?Math.min(s.wins,d.stats[g].plays):0;}});const p=raw.prefs||{};if(['normal','fast','slow'].includes(p.speed))d.prefs.speed=p.speed;if([1,3].includes(p.rounds))d.prefs.rounds=p.rounds;if(LEVELS[p.level])d.prefs.level=p.level;if(FIRSTS[p.first])d.prefs.first=p.first;}}catch{}return d;}
 let data=load();const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(data));}catch{}};

 /* ---------- 土台 ---------- */
 const root=document.createElement('section');root.id='cards';root.hidden=true;root.innerHTML='<div class="cards-bg"></div><div class="cards-body"></div>';
 $('#play').after(root);
 let entry=$('.mode-entry');if(!entry){entry=document.createElement('section');entry.className='mode-entry';$('.hero').after(entry);}
 const open=document.createElement('button');open.id='open-cards';open.className='mode-card cards-entry';
 open.innerHTML='<span class="eyebrow">GAME ROOM</span><strong>遊戯室</strong><small>大貧民・ポーカーなどトランプ6種と、リバーシ・五目並べ。</small>';
 entry.append(open);open.onclick=()=>show();
 const body=()=>root.querySelector('.cards-body');
 let view=null,game=null,st=null,cast=[0,1,2,3],opp=1,sel=[],timer=null,evAt=0,lines=[],talk={},resultOpen=false,auto=false,speedOverride=null,quitArm=0,lastPlayIds=[];
 const P=(i,cls='')=>M().portrait(i,cls);
 const name=p=>p===0?'あなた':C[cast[p]].name;
 const styleOf=p=>C[cast[p]].style||'balanced';
 const delay=()=>speedOverride??({slow:1100,normal:720,fast:320}[data.prefs.speed]??720);

 function pickCast(){const me=M().selected??0;const others=C.map((_,i)=>i).filter(i=>i!==me).sort(()=>Math.random()-.5).slice(0,3);cast=[me,...others];opp=1;}
 function show(){if(M().active)return;stop();pickCast();view='picker';root.hidden=false;$('#lobby').hidden=true;$('#play').hidden=true;document.body.classList.add('campaign-open');document.body.dataset.campaign='cards';window.scrollTo(0,0);renderPicker();}
 function hide(){stop();view=null;root.hidden=true;document.body.classList.remove('campaign-open');delete document.body.dataset.campaign;}
 function toLobby(){hide();$('#lobby').hidden=false;window.scrollTo(0,0);}
 function stop(){clearTimeout(timer);timer=null;st=null;resultOpen=false;}

 /* ---------- カードの見た目 ---------- */
 function face(c){return c.joker?'<span class="pc-r">JK</span><span class="pc-s">★</span><span class="pc-j">JOKER</span>':`<span class="pc-r">${E.RANK[c.r]}</span><span class="pc-mini">${E.SUIT[c.s]}</span><span class="pc-s">${E.SUIT[c.s]}</span>`;}
 function card(c,{cls='',attr='',btn=false}={}){const t=btn?'button':'div';return`<${t} class="pc ${E.isRed(c)?'red':''} ${c.joker?'joker':''} ${cls}" ${attr} ${btn?'':'role="img"'} aria-label="${E.label(c)}">${face(c)}</${t}>`;}
 const back=(attr='',cls='',btn=false)=>btn?`<button class="pc back ${cls}" ${attr}></button>`:`<div class="pc back ${cls}" aria-hidden="true"></div>`;

 /* ---------- 選択画面 ---------- */
 function gameCard(g){
  const s=data.stats[g],I=INFO[g];
  const pickOpp=isBoard(g)?`<label class="cg-opp">相手<select data-opp="${g}">${[1,2,3].map(k=>`<option value="${k}" ${k===opp?'selected':''}>${esc(C[cast[k]].name)}</option>`).join('')}</select></label>`:'';
  return`<article class="cg-card cg-${g}"><span class="eyebrow">${I.en}</span><h2>${I.name}</h2><p>${I.lead}</p><small class="cg-stats">遊んだ回数 ${s.plays}・${isBoard(g)?'勝ち':'1位'} ${s.wins}回</small>${pickOpp}<details class="fold"><summary>遊び方</summary><ul>${I.rules.map(r=>`<li>${r}</li>`).join('')}</ul></details><button class="primary" data-cgame="${g}">${I.name}を遊ぶ <span>✧</span></button></article>`;
 }
 function renderPicker(){
  view='picker';
  body().innerHTML=`<div class="campaign-head"><div><span class="eyebrow">GAME ROOM</span><h1>遊戯室</h1></div><button data-cgo="lobby" class="quiet">ロビーへ</button></div>
  <div class="cards-cast"><div class="cards-cast-list">${cast.map((i,p)=>`<figure class="${p===0?'me':''}">${P(i)}<figcaption>${esc(C[i].name)}${p===0?'<small>あなた</small>':`<small>${esc(C[i].personality?.style||'')}</small>`}</figcaption></figure>`).join('')}</div><button id="c-shuffle" class="text-button">相手を入れ替える</button></div>
  <h2 class="cards-group">トランプ <small>4人で遊ぶ</small></h2>
  <div class="cards-games">${CARD.map(gameCard).join('')}</div>
  <h2 class="cards-group">盤のゲーム <small>1対1で遊ぶ</small></h2>
  <div class="cards-games board-games">${BOARD.map(gameCard).join('')}</div>
  <details class="fold cards-prefs"><summary>遊戯室の設定 <small>${({slow:'ゆっくり',normal:'ふつう',fast:'はやい'})[data.prefs.speed]}・大貧民${data.prefs.rounds}回戦・盤${LEVELS[data.prefs.level]}</small></summary>
   <label>CPUの速さ<select id="c-speed"><option value="slow">ゆっくり</option><option value="normal">ふつう</option><option value="fast">はやい</option></select></label>
   <label>大貧民の回数<select id="c-rounds"><option value="3">3回戦（カード交換あり）</option><option value="1">1回戦</option></select></label>
   <label>盤のゲームの強さ<select id="c-level"><option value="easy">やさしい</option><option value="normal">ふつう</option><option value="strong">つよい</option></select></label>
   <label>盤のゲームの先手<select id="c-first"><option value="alt">交代で</option><option value="me">あなたが先手</option><option value="opp">相手が先手</option></select></label>
   <p class="fine">遊戯室の結果とチップは麻雀の戦績・星のポイントには入りません。</p></details>`;
  const bindSel=(id,key,num)=>{const s=$(id);s.value=String(data.prefs[key]);s.onchange=e=>{data.prefs[key]=num?+e.target.value:e.target.value;save();};};
  bindSel('#c-speed','speed');bindSel('#c-rounds','rounds',true);bindSel('#c-level','level');bindSel('#c-first','first');
  $('#c-shuffle').onclick=()=>{pickCast();renderPicker();};
  root.querySelectorAll('[data-opp]').forEach(s=>s.onchange=()=>{opp=+s.value;root.querySelectorAll('[data-opp]').forEach(o=>o.value=s.value);});
  root.querySelectorAll('[data-cgame]').forEach(b=>b.onclick=()=>start(b.dataset.cgame));
  bindCommon();
 }
 function bindCommon(){root.querySelectorAll('[data-cgo="lobby"]').forEach(b=>b.onclick=toLobby);root.querySelectorAll('[data-cgo="picker"]').forEach(b=>b.onclick=()=>{stop();renderPicker();});}

 /* ---------- 対局 ---------- */
 function start(g){
  if(!GAMES.includes(g))return;stop();auto=false;game=g;view='table';sel=[];lines=[];talk={};quitArm=0;lastPlayIds=[];
  const o={};
  if(g==='daifugo')o.rounds=data.prefs.rounds;
  if(g==='memory')o.memory=[0,...cast.slice(1).map(i=>E.memory.MEMORY[C[i].style]??.65)];
  if(g==='blackjack')o.styles=cast.map(i=>C[i].style);
  if(isBoard(g)){
   if(opp!==1){cast=[cast[0],cast[opp],...cast.slice(1).filter((_,k)=>k+1!==opp)];opp=1;}
   const f=data.prefs.first;o.first=f==='me'?0:f==='opp'?1:data.stats[g].plays%2;o.level=data.prefs.level;o.style=styleOf(1);
  }
  st=ENG(g).create(o);evAt=0;consume();
  const s=isBoard(g)?1:1+Math.floor(Math.random()*3);say(s,C[cast[s]].hello);
  render();schedule();window.scrollTo(0,0);
 }
 function say(p,text){if(p===0||!text)return;talk[p]={text,until:Date.now()+2600};}
 function log(t){lines.push(t);lines=lines.slice(-3);}
 const L=cs=>cs.map(E.label).join(' ');
 const OUT={win:'勝ち',lose:'負け',push:'引き分け',bust:'バースト',blackjack:'ブラックジャック'};
 const cellName=(pos,n)=>`${'ABCDEFGHIJKLMNO'[pos%n]}${Math.floor(pos/n)+1}`;
 function consume(){
  const evs=st.events;
  for(;evAt<evs.length;evAt++){const e=evs[evAt];
   switch(game+':'+e.type){
    case'daifugo:round':log(`第${e.round}回 開始`);break;
    case'daifugo:exchange':log(e.from===0||e.to===0?`${name(e.from)} → ${name(e.to)}：${L(e.cards)}`:`${name(e.from)} → ${name(e.to)}：${e.cards.length}枚`);break;
    case'daifugo:play':lastPlayIds=e.cards.map(c=>c.id);log(`${name(e.p)}：${L(e.cards)}${e.revolution==='on'?' 革命！':e.revolution==='off'?' 革命返し！':''}${e.eight?' 8切り！':''}${e.spade3?' スペ3返し！':''}${e.out?`　${name(e.p)}があがり（${e.out}番）`:''}`);
     if(e.revolution)say(e.p,C[cast[e.p]].call);else if(e.out===1)say(e.p,C[cast[e.p]].win);break;
    case'daifugo:pass':log(`${name(e.p)}はパス`);break;
    case'daifugo:clear':log('場が流れました');lastPlayIds=[];break;
    case'daifugo:roundEnd':e.order.forEach((p,i)=>{if(i===3)say(p,'うう、次こそは…！');});break;
    case'sevens:play':lastPlayIds=[e.card.id];log(`${name(e.p)}：${E.label(e.card)}`);break;
    case'sevens:pass':log(`${name(e.p)}はパス（残り${e.left}回）`);break;
    case'sevens:bust':log(`${name(e.p)}は脱落。手札を場に並べました`);say(e.p,'ここまで、かな…');break;
    case'sevens:out':log(`${name(e.p)}があがり（${e.place}番）`);if(e.place===1)say(e.p,C[cast[e.p]].win);break;
    case'oldmaid:discard':if(e.p===0)log(`はじめに${e.cards.length/2}組捨てました`);break;
    case'oldmaid:draw':log(`${name(e.p)}が${name(e.q)}から1枚引きました${e.p===0||e.q===0?`（${E.label(e.card)}）`:''}${e.pair?' → そろって捨てました':''}`);if(e.q!==0&&e.p!==0&&e.card.joker&&Math.random()<.5)say(e.p,'あっ……。');break;
    case'oldmaid:out':log(`${name(e.p)}があがり（${e.place}番）`);if(e.place===1)say(e.p,C[cast[e.p]].win);break;
    case'memory:match':log(`${name(e.p)}がそろえました（${E.RANK[st.cards[e.positions[0]].r]}）`);if(e.p&&Math.random()<.35)say(e.p,C[cast[e.p]].call);break;
    case'memory:miss':log(`${name(e.p)}ははずれ`);break;
    case'poker:deal':log(`第${e.hand}ハンド：参加料${E.poker.ANTE}枚`);sel=[];break;
    case'poker:bet':log(`${name(e.p)}は${e.phase==='bet1'?'参加':'勝負'}（${e.amount}枚）${e.allin?' オールイン':''}`);if(e.phase==='bet2'&&e.p&&Math.random()<.3)say(e.p,C[cast[e.p]].call);break;
    case'poker:fold':log(`${name(e.p)}は降りました`);break;
    case'poker:draw':log(`${name(e.p)}は${e.n?`${e.n}枚交換`:'交換なし'}`);break;
    case'poker:showdown':log(`${e.winners.map(name).join('と')}の勝ち${e.shown[e.winners[0]]?`（${e.shown[e.winners[0]].name}）`:''}・${e.gain[e.winners[0]]}枚`);e.winners.forEach(p=>say(p,C[cast[p]].win));break;
    case'blackjack:hand':log(`第${e.hand}ハンド：賭ける量を決めます`);break;
    case'blackjack:deal':log(`配りました（賭け：${[0,1,2].filter(p=>e.bets[p]).map(p=>`${name(p)} ${e.bets[p]}`).join('・')}）`);break;
    case'blackjack:blackjack':log(`${name(e.p)}はブラックジャック！`);say(e.p,C[cast[e.p]].call);break;
    case'blackjack:dealerBJ':log('ディーラーがブラックジャック');break;
    case'blackjack:hit':log(`${name(e.p)}はヒット：${E.label(e.card)}`);break;
    case'blackjack:stand':log(`${name(e.p)}はスタンド（${e.total}）`);break;
    case'blackjack:double':log(`${name(e.p)}はダブル：${E.label(e.card)}`);break;
    case'blackjack:bust':log(`${name(e.p)}はバースト`);break;
    case'blackjack:dealerHit':log(`ディーラーが引きました：${E.label(e.card)}`);break;
    case'blackjack:settle':log(`ディーラー ${e.dealer>21?'バースト':e.dealer}。あなたは${OUT[e.outcome[0]]||'お休み'}${e.delta[0]?`（${e.delta[0]>0?'+':''}${e.delta[0]}枚）`:''}`);[1,2].forEach(p=>{if(e.outcome[p]==='blackjack'||(e.outcome[p]==='win'&&Math.random()<.4))say(p,C[cast[p]].win);});break;
    case'reversi:place':log(`${name(e.p)}：${cellName(e.pos,8)}（${e.flips}枚返す）`);if(e.p&&e.flips>=5)say(e.p,C[cast[e.p]].call);break;
    case'reversi:pass':log(`${name(e.p)}は置ける所がないのでパス`);break;
    case'gomoku:place':log(`${name(e.p)}：${cellName(e.pos,15)}`);break;
    case'gomoku:gameEnd':if(e.winner===1)say(1,C[cast[1]].win);break;
    case'reversi:gameEnd':if(e.winner===1)say(1,C[cast[1]].win);break;
   }
  }
 }
 // いま誰が動く番か。'settle' は神経衰弱でめくった2枚を戻す・取る待ち、'next' はおまかせ中に次のハンドへ進む待ち。
 function actor(){
  if(!st||resultOpen)return null;
  if(game==='memory'&&st.settle)return'settle';
  if(st.phase==='exchange')return st.exchange.from;
  if(['play','bet','bet1','draw','bet2'].includes(st.phase)&&st.turn>=0)return st.turn;
  return null;
 }
 function schedule(){
  clearTimeout(timer);timer=null;
  if(st&&!resultOpen&&st.phase==='handEnd'&&auto){timer=setTimeout(()=>{nextHand();},speedOverride??400);return;}
  const a=actor();if(a===null||(a===0&&!auto))return;
  const wait=a==='settle'?Math.max(speedOverride??900,speedOverride===0?0:600):isBoard(game)?Math.max(delay(),speedOverride===0?0:350):delay();
  timer=setTimeout(()=>{if($('#modal').open){schedule();return;}step(a);},wait);
 }
 function step(a){
  if(!st)return;
  if(a==='settle'){E.memory.resolve(st);}
  else{
   let m;
   if(game==='blackjack'&&st.phase==='bet')m={type:'wager',amount:E.blackjack.cpuBet(st,0,'balanced')};
   else m=ENG(game).ai(st,a,styleOf(a));
   if(!m||!apply(a,m)){console.warn('CPUの手を適用できませんでした',m);return;}
  }
  after();
 }
 function apply(p,m){
  const G=ENG(game);
  if(game==='poker')return G.act(st,p,m);
  if(game==='blackjack')return m.type==='wager'?G.bet(st,p,m.amount):G.act(st,p,m);
  if(isBoard(game))return m.type==='place'&&G.play(st,p,m.pos);
  switch(m.type){
   case'play':return game==='sevens'?G.play(st,p,m.id):G.play(st,p,m.ids);
   case'pass':return G.pass(st,p);
   case'give':return G.give(st,p,m.ids);
   case'draw':return G.draw(st,p,m.index);
   case'flip':return G.flip(st,p,m.pos);
  }
  return false;
 }
 function after(){consume();if(st.phase==='gameEnd'||st.phase==='roundEnd')finish();render();schedule();}
 function human(m){if(actor()!==0)return;if(apply(0,m)){sel=[];after();}}
 function nextHand(){if(!st||st.phase!=='handEnd')return;ENG(game).next(st);sel=[];consume();render();schedule();}
 function order(){
  if(isBoard(game))return st.winner===1?[1,0]:[0,1];
  if(game==='daifugo'&&st.phase==='roundEnd')return st.history.at(-1);
  return ENG(game).ranking(st);
 }
 function finish(){
  if(resultOpen)return;resultOpen=true;
  if(st.phase==='gameEnd'){data.stats[game].plays++;if(isBoard(game)?st.winner===0:order()[0]===0)data.stats[game].wins++;save();}
 }

 /* ---------- 描画（トランプ） ---------- */
 const tag=(t,cls='')=>`<span class="ct-tag ${cls}">${t}</span>`;
 function seatTag(p){
  if(game==='daifugo'){
   if(st.finished.includes(p))return tag(`${st.finished.indexOf(p)+1}番あがり`,'done');
   if(st.passed[p]&&st.field)return tag('パス');
   const prev=st.history.at(-1);if(prev)return tag(E.daifugo.TITLES[prev.indexOf(p)],'title');return'';
  }
  if(game==='sevens'){if(st.busted.includes(p))return tag('脱落','out');if(st.finished.includes(p))return tag(`${st.finished.indexOf(p)+1}番あがり`,'done');return tag(`パス残り${E.sevens.MAX_PASS-st.passes[p]}`);}
  if(game==='oldmaid'){if(st.finished.includes(p)&&st.loser!==p)return tag(`${st.finished.indexOf(p)+1}番あがり`,'done');return'';}
  if(game==='memory')return tag(`${st.pairs[p]}組`);
  if(game==='poker'){
   if(!st.inHand[p])return tag('お休み','out');
   if(st.result){const g=st.result.gain[p];return st.result.winners.includes(p)?tag(`勝ち +${g}`,'done'):st.folded[p]?tag('降りた'):tag('負け','out');}
   if(st.folded[p])return tag('降りた','out');
   return st.paid[p]>E.poker.ANTE?tag(`${st.paid[p]}枚 出した`):'';
  }
  if(game==='blackjack'){
   if(p===3)return tag('ディーラー','title');
   if(!st.sitting[p])return tag('お休み','out');
   if(st.outcome[p])return tag(`${OUT[st.outcome[p]]} ${st.result.delta[p]>0?'+':''}${st.result.delta[p]}`,st.result.delta[p]>0?'done':st.result.delta[p]<0?'out':'');
   return st.bets[p]?tag(`賭け ${st.bets[p]}`):'';
  }
  return'';
 }
 function seatInfo(p){
  if(game==='poker')return`チップ ${st.chips[p]}`;
  if(game==='blackjack')return p===3?'カードを配る人':`チップ ${st.chips[p]}`;
  if(game==='memory')return`記憶力 ${Math.round((st.mem?.[p]||0)*100)}%`;
  return`手札 ${st.hands[p].length}枚`;
 }
 function seat(p){
  const t=talk[p]&&talk[p].until>Date.now()?talk[p].text:'';
  const turn=st.turn===p||(st.phase==='exchange'&&st.exchange.from===p);
  return`<div class="ct-seat ${turn?'turn':''} ${game==='blackjack'&&p===3?'dealer':''}" data-seat="${p}">${P(cast[p])}<div><strong>${esc(C[cast[p]].name)}</strong><small>${seatInfo(p)}</small>${seatTag(p)}</div>${t?`<span class="ct-bubble">${esc(t)}</span>`:''}</div>`;
 }
 const BJT=cs=>{const t=E.blackjack.total(cs);return t.bj?'BJ':t.total>21?`${t.total} バースト`:`${t.soft?'ソフト':''}${t.total}`;};
 function center(){
  if(game==='daifugo'){
   const f=st.field;
   return`<div class="df-center">${st.revolution?'<span class="ct-badge rev">革命中</span>':''}<span class="ct-badge">第${st.round}回 / 全${st.rounds}回</span>
    <div class="df-field">${f?f.cards.map(c=>card(c,{cls:lastPlayIds.includes(c.id)?'fresh':''})).join(''):'<p class="ct-empty">場は空いています</p>'}</div>
    ${f?`<small class="df-by">${esc(name(f.by))}が出しました・${f.count}枚</small>`:''}</div>`;
  }
  if(game==='sevens'){
   return`<div class="sv-board">${[0,1,2,3].map(s=>`<div class="sv-row"><span class="sv-suit ${s===1||s===2?'red':''}">${E.SUIT[s]}</span>${Array.from({length:13},(_,k)=>{const r=k+1,c={s,r,id:'SHDC'[s]+r};return st.placed[s][r]?card(c,{cls:lastPlayIds.includes(c.id)?'fresh':''}):`<div class="sv-slot ${E.sevens.playable(st,c)?'open':''}"></div>`;}).join('')}</div>`).join('')}</div>`;
  }
  if(game==='oldmaid'){
   if(st.phase!=='play')return'<p class="ct-empty">おしまい</p>';
   const q=E.oldmaid.target(st,st.turn),n=st.hands[q].length,mine=st.turn===0&&!auto;
   return`<div class="om-center"><small>${mine?`${esc(name(q))}の手札から1枚選んでください`:`${esc(name(st.turn))}が${esc(name(q))}から引きます`}</small><div class="om-pick">${Array.from({length:n},(_,i)=>back(`data-draw="${i}" aria-label="${i+1}枚目を引く" ${mine?'':'disabled'}`,'',true)).join('')}</div></div>`;
  }
  if(game==='memory'){
   return`<div class="cn-grid">${st.cards.map((c,i)=>{if(st.taken[i]>=0)return`<div class="cn-taken" title="${esc(name(st.taken[i]))}"><span>${E.SUIT[c.s]}</span></div>`;
    if(st.flipped.includes(i))return card(c,{cls:'fresh'+(st.settle?.match?' hit':'')});
    return back(`data-flip="${i}" aria-label="${i+1}番目のカードをめくる" ${actor()===0&&!auto?'':'disabled'}`,'',true);}).join('')}</div>`;
  }
  if(game==='poker'){
   const phase={bet1:'1回目の判断',draw:'カードの交換',bet2:'勝負するか',handEnd:'結果',gameEnd:'結果'}[st.phase];
   const r=st.result;
   const show=r&&Object.keys(r.shown).length?`<div class="pk-show">${r.live.filter(p=>p!==0).map(p=>`<div class="pk-hand ${r.winners.includes(p)?'win':''}"><small>${esc(name(p))}・${esc(r.shown[p].name)}</small><div class="pk-cards">${st.hands[p].map(c=>card(c)).join('')}</div></div>`).join('')}</div>`:'';
   return`<div class="pk-center"><span class="ct-badge">第${st.hand}ハンド / 全${st.maxHands}</span><div class="pk-pot"><small>場のチップ</small><strong>${r?r.pot:st.pot}</strong></div><small class="pk-phase">${phase}</small>${show}</div>`;
  }
  if(game==='blackjack'){
   const d=st.cards[3],showAll=st.revealed;
   const dealer=`<div class="bj-dealer"><small>${esc(C[cast[3]].name)}（ディーラー）${d.length?`・${showAll?BJT(d):'？'}`:''}</small><div class="bj-cards">${d.map((c,i)=>i===1&&!showAll?back():card(c,{cls:'fresh'})).join('')}</div></div>`;
   const others=[1,2].filter(p=>st.sitting[p]&&st.cards[p].length).map(p=>`<div class="bj-player ${st.turn===p?'turn':''}"><small>${esc(name(p))}・${BJT(st.cards[p])}</small><div class="bj-cards small">${st.cards[p].map(c=>card(c)).join('')}</div></div>`).join('');
   return`<div class="bj-center"><span class="ct-badge">第${st.hand}ハンド / 全${st.maxHands}</span>${dealer}<div class="bj-others">${others}</div></div>`;
  }
 }
 function handHTML(){
  if(game==='memory')return`<p class="cn-mine">あなたの組：<strong>${st.pairs[0]}</strong>　残り ${st.taken.filter(t=>t<0).length/2}組</p>`;
  if(game==='blackjack'){const h=st.cards[0];if(!h.length)return`<p class="ct-empty">${st.phase==='bet'?'賭ける量を選んでください':'このハンドはお休み'}</p>`;return`<div class="bj-mine">${h.map(c=>card(c,{cls:'fresh'})).join('')}</div><p class="hand-note">合計 <strong>${BJT(h)}</strong></p>`;}
  const h=st.hands[0];if(!h.length)return'<p class="ct-empty">手札はありません</p>';
  const my=actor()===0&&!auto;let can=new Set();
  if(my&&game==='daifugo'&&st.phase==='play')E.daifugo.options(st,0).forEach(o=>o.cards.forEach(c=>can.add(c.id)));
  if(my&&game==='daifugo'&&st.phase==='exchange')h.forEach(c=>can.add(c.id));
  if(my&&game==='sevens')E.sevens.options(st,0).forEach(c=>can.add(c.id));
  if(my&&game==='poker'&&st.phase==='draw')h.forEach(c=>can.add(c.id));
  const click=game==='daifugo'||game==='sevens'||(game==='poker'&&st.phase==='draw');
  const cards=h.map(c=>card(c,{btn:click,cls:`${sel.includes(c.id)?'sel':''} ${can.has(c.id)?'can':''}`,attr:click?`data-card="${c.id}" aria-pressed="${sel.includes(c.id)}"`:''})).join('');
  if(game==='poker')return`<div class="pk-mine">${cards}</div><p class="hand-note">いまの役：<strong>${esc(E.poker.evaluate(h).name)}</strong>${st.phase==='draw'&&my?'　交換したいカードを選んでください':''}</p>`;
  return cards;
 }
 function actions(){
  const my=actor()===0&&!auto;
  if(game==='daifugo'){
   if(st.phase==='exchange'&&my)return`<button id="c-give" class="primary" ${sel.length===st.exchange.n?'':'disabled'}>${esc(name(st.exchange.to))}へ${st.exchange.n}枚渡す</button>`;
   if(!my)return'';
   const cards=sel.map(id=>st.hands[0].find(c=>c.id===id)).filter(Boolean),d=cards.length?E.daifugo.describe(cards):null,okPlay=d&&E.daifugo.beats(d,st.field,st.revolution);
   return`<button id="c-play" class="primary" ${okPlay?'':'disabled'}>出す</button><button id="c-pass" ${st.field?'':'disabled'}>パス</button><button id="c-hint" class="quiet">おすすめ</button>`;
  }
  if(game==='sevens'){if(!my)return'';const c=sel[0]&&st.hands[0].find(x=>x.id===sel[0]);const left=E.sevens.MAX_PASS-st.passes[0];
   return`<button id="c-play" class="primary" ${c&&E.sevens.playable(st,c)?'':'disabled'}>出す</button><button id="c-pass" class="${left<=0?'danger':''}">${left>0?`パス（残り${left}回）`:'パスして脱落'}</button>`;}
  if(game==='poker'){
   if(st.phase==='handEnd')return'<button id="c-nexthand" class="primary">次のハンドへ</button>';
   if(!my)return'';
   const need=Math.min(E.poker.need(st,0),st.chips[0]);
   if(st.phase==='draw')return`<button id="c-swap" class="primary">${sel.length?`${sel.length}枚交換する`:'このまま（交換なし）'}</button><button id="c-hint" class="quiet">おすすめ</button>`;
   return`<button id="c-bet" class="primary">${st.phase==='bet1'?'参加':'勝負'}（${need}枚）</button><button id="c-fold">降りる</button>`;
  }
  if(game==='blackjack'){
   if(st.phase==='handEnd')return'<button id="c-nexthand" class="primary">次のハンドへ</button>';
   if(!my)return'';
   if(st.phase==='bet'){const c=st.chips[0],bs=E.blackjack.BETS.filter(b=>b<=c);return(bs.length?bs:[c]).map(b=>`<button class="${b===bs[0]?'primary':''}" data-wager="${b}">${b}枚賭ける</button>`).join('');}
   return`<button id="c-hit" class="primary">ヒット</button><button id="c-stand">スタンド</button><button id="c-double" ${E.blackjack.canDouble(st,0)?'':'disabled'}>ダブル</button>`;
  }
  return'';
 }
 function msg(){
  const a=actor();let now='';
  if(a===0&&!auto){
   now={daifugo:st.phase==='exchange'?`${name(st.exchange?.to)}へ渡すカードを${st.exchange?.n}枚選んでください`:st.field?'同じ枚数で、より強いカードを出すかパス':'あなたが親です。好きなカードを出してください',
    sevens:'光っている札が出せます。選んでもう一度押すと出します',oldmaid:'次の人の手札から1枚引いてください',memory:'カードを2枚めくってください',
    poker:{bet1:'この手札で参加しますか？',draw:'交換するカードを選んでください（0枚でも可）',bet2:'勝負しますか？'}[st.phase],
    blackjack:st.phase==='bet'?'賭ける量を選んでください':'もう1枚引く？ それとも止める？',
    reversi:'光っている点に置けます',gomoku:'好きな所に石を置いてください'}[game];
  }else if(Number.isInteger(a))now=`${name(a)}の番です…`;
  else if(st.phase==='handEnd')now='次のハンドへ進んでください';
  return`${lines.map((l,i)=>`<span class="${i===lines.length-1?'new':''}">${esc(l)}</span>`).join('')}${now?`<strong>${esc(now)}</strong>`:''}`;
 }
 function result(){
  if(!resultOpen)return'';
  const roundEnd=st.phase==='roundEnd',ord=order();
  const note=p=>{
   if(game==='daifugo')return roundEnd?E.daifugo.TITLES[ord.indexOf(p)]:`${st.scores[p]}点`;
   if(game==='sevens')return st.busted.includes(p)?'脱落':'';
   if(game==='oldmaid')return st.loser===p?'ジョーカー':'';
   if(game==='memory')return`${st.pairs[p]}組`;
   if(game==='poker'||game==='blackjack')return`${st.chips[p]}枚`;
   if(game==='reversi')return`${st.score[p]}個`;
   if(game==='gomoku')return st.winner===p?'五つ並べた':'';
  };
  const draw=isBoard(game)&&st.winner===-1,win=ord[0]===0;
  const title=roundEnd?`第${st.round}回の結果`:draw?'引き分け':win?'あなたの勝ち！':`${name(ord[0])}の勝ち`;
  return`<div class="ct-result" role="dialog" aria-label="結果"><div class="ct-result-card"><span class="eyebrow">${roundEnd?'ROUND':'RESULT'}</span><h2>${esc(title)}</h2>
   <ol class="ct-rank">${ord.map((p,i)=>`<li class="${p===0?'me':''}"><b>${draw?'-':i+1}</b>${P(cast[p])}<span>${esc(C[cast[p]].name)}${p===0?'（あなた）':''}</span><em>${esc(note(p)||'')}</em></li>`).join('')}</ol>
   ${roundEnd?'<p class="fine">次の回の始めに、カードの交換があります。</p>':`<p class="fine">${INFO[game].name}：遊んだ回数 ${data.stats[game].plays}・${isBoard(game)?'勝ち':'1位'} ${data.stats[game].wins}回</p>`}
   <div class="buttons">${roundEnd?'<button id="c-next" class="primary">次の回へ</button>':'<button id="c-again" class="primary">もう一度</button><button data-cgo="picker" class="quiet">ゲームを選ぶ</button><button data-cgo="lobby" class="quiet">ロビーへ</button>'}</div></div></div>`;
 }

 /* ---------- 描画（盤のゲーム） ---------- */
 function boardSeat(p){
  const c=st.color[p],t=talk[p]&&talk[p].until>Date.now()?talk[p].text:'',n=game==='reversi'?B.reversi.count(st.board)[c]:null;
  return`<div class="ct-seat bg-seat ${st.turn===p?'turn':''}" data-seat="${p}">${P(cast[p])}<div><strong>${esc(C[cast[p]].name)}${p===0?'（あなた）':''}</strong><small><i class="stone s${c}"></i>${c===1?'黒・先手':'白・後手'}${n!==null?`　${n}個`:''}</small>${p===1?tag(LEVELS[st.level]):''}</div>${t?`<span class="ct-bubble">${esc(t)}</span>`:''}</div>`;
 }
 function boardHTML(){
  const N=game==='reversi'?8:15,my=actor()===0&&!auto;
  const legal=new Set(game==='reversi'&&my?B.reversi.moves(st.board,st.color[0]):[]);
  const flipped=new Set(game==='reversi'&&st.last?st.last.flips:[]),line=new Set(st.line||[]);
  const lastPos=game==='reversi'?st.last?.pos:st.last;
  let cells='';
  for(let i=0;i<N*N;i++){
   const v=st.board[i],can=game==='reversi'?legal.has(i):my&&!v;
   cells+=`<button class="bg-cell ${can?'can':''} ${i===lastPos?'last':''} ${line.has(i)?'line':''}" data-place="${i}" aria-label="${cellName(i,N)}${v?(v===1?' 黒':' 白'):''}" ${can?'':'disabled'}>${v?`<i class="stone s${v} ${flipped.has(i)?'flip':''} ${i===lastPos?'drop':''}"></i>`:''}</button>`;
  }
  return`<div class="bg-board bg-${game}" style="--n:${N}">${cells}</div>`;
 }
 function renderBoard(){
  const I=INFO[game];
  return`<div class="ct ct-board ct-${game}">
   <div class="ct-head"><div><span class="eyebrow">${I.en}</span><h1>${I.name}</h1></div><div class="ct-tools"><button id="c-rules" class="quiet">遊び方</button><button id="c-quit" class="quiet ${quitArm>Date.now()?'danger':''}">${quitArm>Date.now()?'本当にやめる？':'やめる'}</button></div></div>
   <div class="bg-versus">${boardSeat(0)}<span class="bg-vs">VS</span>${boardSeat(1)}</div>
   <div class="bg-wrap">${boardHTML()}</div>
   <p class="ct-msg" role="status" aria-live="polite">${msg()}</p>${result()}</div>`;
 }

 function render(){
  if(view!=='table'||!st)return;
  const I=INFO[game],y=window.scrollY;
  if(isBoard(game))body().innerHTML=renderBoard();
  else body().innerHTML=`<div class="ct ct-${game}">
   <div class="ct-head"><div><span class="eyebrow">${I.en}</span><h1>${I.name}</h1></div><div class="ct-tools"><button id="c-rules" class="quiet">遊び方</button><button id="c-quit" class="quiet ${quitArm>Date.now()?'danger':''}">${quitArm>Date.now()?'本当にやめる？':'やめる'}</button></div></div>
   <div class="ct-opps">${[1,2,3].map(seat).join('')}</div>
   <div class="ct-center">${center()}</div>
   <p class="ct-msg" role="status" aria-live="polite">${msg()}</p>
   <div class="ct-me ${actor()===0?'turn':''}">${P(cast[0])}<div><strong>${esc(C[cast[0]].name)}（あなた）</strong>${game==='poker'||game==='blackjack'?`<small>チップ ${st.chips[0]}</small>`:''}${seatTag(0)}</div></div>
   <div class="ct-hand ${actor()===0&&!auto&&(game==='daifugo'||game==='sevens')?'waiting':''} ${game==='poker'||game==='blackjack'?'col':''}">${handHTML()}</div>
   <div class="ct-actions">${actions()}</div>${result()}</div>`;
  window.scrollTo(0,y);bind();fit();
  const soon=Object.values(talk).filter(t=>t.until>Date.now()).map(t=>t.until-Date.now());if(soon.length)setTimeout(()=>{if(st&&!timer)render();else if(st)root.querySelectorAll('.ct-bubble').forEach(b=>b.classList.add('fade'));},Math.min(...soon)+50);
 }
 function fit(){root.querySelectorAll('.ct-hand:not(.col),.om-pick').forEach(h=>{const cs=h.querySelectorAll('.pc');const n=cs.length;if(n<2){h.style.removeProperty('--ov');return;}const w=h.clientWidth,cw=cs[0].offsetWidth;h.style.setProperty('--ov',Math.min(6,(w-cw*n)/(n-1))+'px');});}
 addEventListener('resize',()=>{if(view==='table')fit();});
 function bind(){
  bindCommon();
  $('#c-rules').onclick=()=>M().modal(`<h2>${INFO[game].name}の遊び方</h2><ul>${INFO[game].rules.map(r=>`<li>${r}</li>`).join('')}</ul>`);
  $('#c-quit').onclick=()=>{if(quitArm>Date.now()||resultOpen){stop();renderPicker();return;}quitArm=Date.now()+3000;render();setTimeout(()=>{if(view==='table'&&quitArm&&quitArm<=Date.now()){quitArm=0;render();}},3100);};
  root.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>{
   const id=b.dataset.card;
   if(game==='sevens'){if(sel[0]===id&&actor()===0){human({type:'play',id});return;}sel=[id];render();return;}
   if(game==='poker'){sel=sel.includes(id)?sel.filter(x=>x!==id):[...sel,id];render();return;}
   const lim=st.phase==='exchange'?st.exchange.n:4;
   if(sel.includes(id))sel=sel.filter(x=>x!==id);else{const c=st.hands[0].find(x=>x.id===id);if(st.phase==='play'&&!c.joker){const other=sel.map(x=>st.hands[0].find(y=>y.id===x)).find(y=>y&&!y.joker);if(other&&other.r!==c.r)sel=sel.filter(x=>x==='JK');}sel=[...sel,id].slice(-lim);}
   render();
  });
  const on=(id,f)=>{const b=$(id);if(b)b.onclick=f;};
  on('#c-play',()=>game==='sevens'?human({type:'play',id:sel[0]}):human({type:'play',ids:sel}));
  on('#c-pass',()=>{if(game==='sevens'&&E.sevens.MAX_PASS-st.passes[0]<=0&&!confirmBust())return;sel=[];human({type:'pass'});});
  on('#c-give',()=>human({type:'give',ids:sel}));
  on('#c-hint',()=>{if(game==='poker'){sel=E.poker.discardPlan(st.hands[0]);render();return;}const m=E.daifugo.ai(st,0,'balanced');sel=m.type==='play'?m.ids:[];if(m.type==='pass')log('おすすめ：ここはパス');render();});
  on('#c-next',()=>{resultOpen=false;E.daifugo.nextRound(st);sel=[];consume();render();schedule();});
  on('#c-again',()=>start(game));
  on('#c-nexthand',nextHand);
  on('#c-swap',()=>human({type:'draw',ids:sel}));
  on('#c-bet',()=>human({type:'bet'}));on('#c-fold',()=>human({type:'fold'}));
  on('#c-hit',()=>human({type:'hit'}));on('#c-stand',()=>human({type:'stand'}));on('#c-double',()=>human({type:'double'}));
  root.querySelectorAll('[data-wager]').forEach(b=>b.onclick=()=>human({type:'wager',amount:+b.dataset.wager}));
  root.querySelectorAll('[data-draw]').forEach(b=>b.onclick=()=>human({type:'draw',index:+b.dataset.draw}));
  root.querySelectorAll('[data-flip]').forEach(b=>b.onclick=()=>{if(actor()!==0)return;if(apply(0,{type:'flip',pos:+b.dataset.flip}))after();});
  root.querySelectorAll('[data-place]').forEach(b=>b.onclick=()=>human({type:'place',pos:+b.dataset.place}));
 }
 let bustArm=0;function confirmBust(){if(bustArm>Date.now())return true;bustArm=Date.now()+3000;log('もう一度押すと脱落します');render();return false;}

 return{open:show,start,get state(){return st;},get view(){return view;},get cast(){return cast;},setSpeed(ms){speedOverride=ms;},setAuto(v){auto=!!v;render();schedule();},toLobby,data:()=>data};
})();
