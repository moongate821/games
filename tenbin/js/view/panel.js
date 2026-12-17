'use strict';
// 右パネルのHTML UI

// ---------- 右パネルUI ----------
function unitInfoHtml(u) {
  const c = CLASSES[u.cls];
  const col = u.team === 'player' ? '#8fb8ff' : '#ff9a8a';
  const st = u.st;
  const status = Object.keys(u.status).map((k) => `${STATUS[k] ? STATUS[k].name : k}(${u.status[k]})`).join(' ');
  const portrait=Art.image('face/'+u.memberId)||Art.image('unit/'+(u.art||c.art||u.cls));
  return `<div class="warCard">${portrait?'<img alt="" src="'+portrait.src+'">':'<span></span>'}<div><div class="name" style="color:${col}">${u.name}</div>
    <div>Lv${u.lv} ${c.name}　属性：${ELEM_NAME[u.elem] || '無'}　${status}</div>
    <div>HP ${u.hp}/${st.hp}</div><div class="bar"><div style="width:${u.hp / st.hp * 100}%;background:#5fd36a"></div></div>
    <div>MP ${u.mp}/${st.mp}</div><div class="bar"><div style="width:${u.mp / st.mp * 100}%;background:#5a9bff"></div></div>
    </div></div><div class="stats"><span>物攻 ${st.atk}</span><span>魔攻 ${st.mag}</span><span>素早 ${st.spd}</span>
    <span>物防 ${st.def}</span><span>魔防 ${st.mdef}</span><span>WT ${Math.max(0, Math.round(u.wt))}</span>
    <span>移動 ${st.move}</span><span>跳躍 ${st.jump}</span></div>`;
}

function renderInfo() {
  const el = document.getElementById('info');
  if(typeof goalStatus==='function')document.getElementById('title').textContent=Battle.def().name+'　'+goalStatus();
  const h = S.hover && unitAt(S.hover.x, S.hover.y);
  const u = h && Gimmick.visible(h) ? h : S.current;
  let html = u && Gimmick.visible(u) ? unitInfoHtml(u) : '';
  if (S.hover) {
    const T = TERRAIN[S.hover.t];
    if(Fieldwork.canal()&&!S.sluice&&dist(S.hover,Fieldwork.gate)===0)
      html+='<div style="color:#9ee9ff">脇水門　このマスか隣から操作できます</div>';
    const prop=S.hover.t!=='x'&&PROPS[S.hover.prop];
    if(collapseWarning(S.hover))html+='<div style="color:#ffad89;font-weight:bold">⚠ 次の崩落で足場を失う</div>';
    if(Secrets.visible().some(e=>e.x===S.hover.x&&e.y===S.hover.y))
      html+='<div style="color:#ffda7d">✦ 隠し場所　仲間がここで手番を終えると発見</div>';
    const hint=persuasionHint(h);
    if(hint)html+='<div style="color:#ffda7d">説得　'+hint.ally.name+(hint.near?'が隣接中':'を隣へ移動')+'</div>';
    html += `<div style="margin-top:6px;color:#b9b2a0;font-size:12px">地形：${T.name}${prop?'　'+prop.name:''}　高さ ${S.hover.h}${T.eva ? `　回避${T.eva > 0 ? '+' : ''}${T.eva}` : ''}</div>`;
  }
  el.innerHTML = Sky.info()+WindTrials.info()+html;
}

function renderOrder() {
  const el = document.getElementById('order');
  const proj = S.predWt ?? (S.current ? 130 : 0);
  const list = simulateOrder(10, proj);
  el.innerHTML = list.map((e) => `<div class="ord ${e.u.team}${e.now ? ' now' : ''}${e.pred && S.predWt != null ? ' pred' : ''}">${Gimmick.visible(e.u)?e.u.name:'？'}</div>`).join('');
}

let previewCells=null;
function renderPreview() {
  previewCells=null;
  const el = document.getElementById('preview');
  const u = S.current;
  if (S.mode === 'skill' && S.hover && S.range?.has(key(S.hover.x, S.hover.y))) {
    const sk = S.skill;
    if(sk.summon)previewCells=new Set(contractTiles(u,sk,S.hover.x,S.hover.y).map(t=>key(t.x,t.y)));
    const aim=unitAt(S.hover.x,S.hover.y);
    if(aim&&!Gimmick.visible(aim)){el.textContent='暗闇　松明の光が届きません。';return;}
    if(sk.fx?.includes('swapWt')){
      el.textContent=(sk.first?sk.first.name+'と交換する相手を選択':'一人目を選択')+(aim?'　'+aim.name+' WT '+aim.wt:'');return;
    }
    if(sk.summon){
      const cells=contractTiles(u,sk,S.hover.x,S.hover.y);
      const affected=cells.map(t=>unitAt(t.x,t.y)).filter(Boolean);
      const enemies=affected.filter(o=>Gimmick.visible(o)&&o.team!==u.team);
      el.textContent=sk.name+'　範囲内の敵 '+enemies.length+'人　'+(sk.ritual?Ritual.describe(u,sk,S.hover):sk.desc);
      return;
    }
    if(sk.target==='tile'){
      const o=aim||fallenAt(u,S.hover.x,S.hover.y);
      el.textContent=(o?o.name+'　':'')+sk.name+'　'+sk.desc;return;
    }
    const o=EFFECTS.gear.redirect(u,sk,aim,true);
    if (validTarget(u, sk, aim)) {
      if(sk.type==='debuff'){el.textContent=o.name+'　'+sk.name+'　'+(isImmune(o,sk.status.id)?'無効':'成功率 '+statusChance(u,o,sk.status)+'%');return;}
      if(sk.type==='special'){
        el.textContent=sk.fx.includes('steal')?(o.loot?ITEMS[o.loot].name+'　成功率 '+stealChance(u,o)+'%':'持ち物なし'):sk.desc;return;
      }
      const c = calc(u, sk, o);
      if (sk.type === 'heal'&&sk.fx?.includes('cure')&&!sk.power){el.textContent=o.name+'　状態異常を解除';return;}
      if (sk.type === 'heal') { el.innerHTML = `<div>${o.name}</div><div class="big">回復 ${Math.min(c.heal, o.st.hp - o.hp)}</div>`; return; }
      if (sk.type === 'buff') { el.innerHTML = `<div>${o.name}</div><div class="big">${sk.name}</div><div>${sk.desc}</div>`; return; }
      el.innerHTML = `<div>${o.name}（HP ${o.hp}）</div>
        <div class="big">命中 ${c.hit}%　ダメージ ${c.min}〜${c.max}</div>
        ${c.min >= o.hp ? '<div style="color:#ff8a7a">撃破できる！</div>' : ''}
        ${c.notes.map((n) => `<div class="note">${n}</div>`).join('')}`;
      return;
    }
  }
  if (S.mode === 'facing') { el.innerHTML = '<div>向きを決めてください。</div><div class="note">薄い赤＝敵が次に攻撃できる範囲。背中を敵に向けないように。</div>'; return; }
  if(S.mode==='skill'&&S.skill?.first){el.textContent=S.skill.first.name+'と交換する二人目を選んでください。';return;}
  if (S.mode === 'skill' && S.skill) { el.innerHTML = `<div>${S.skill.name}：対象を選択</div>${S.skill.desc ? `<div class="note">${S.skill.desc}</div>` : ''}`; return; }
  if(S.mode==='move'&&S.moveMap?.spring){
    const a=S.hover&&S.moveMap.get(key(S.hover.x,S.hover.y))?.shield;
    el.textContent=(a?a.name+'の盾':'盾の踏み台')+'　青い着地点を選択。盾役は次の手番まで物防−30％。';
    return;
  }
  if(S.mode==='move'&&S.moveMap){RouteProfile.preview(el,u);return;}
  el.innerHTML = '<div style="color:#8d8778">敵にカーソルを合わせると、命中率とダメージの予測が出ます。</div>';
}

function renderMenu() {
  const el = document.getElementById('menu');
  el.scrollTop=0;
  const u = S.current;
  if (S.over) { el.innerHTML = ''; return; }
  if (!u) { el.innerHTML = ''; return; }
  if (u.team !== 'player'||u.auto) { el.innerHTML = `<div class="hint">${u.name}の手番……</div>`; return; }
  if (S.mode === 'move' || S.mode === 'skill') {
    el.innerHTML = `<div class="hint">${u.name}：${S.mode === 'move' ? (S.moveMap?.spring?'盾の踏み台':'移動') : S.skill.name}</div><button id="b-cancel">キャンセル</button>`;
    if(S.mode==='move')RouteProfile.controls(el);
    if(S.mode==='skill')TargetPicker.controls(el);
    if(S.mode==='skill'&&Ritual.available(S.skill)){
      const toggle=action(S.skill.ritual?'即時召喚に戻す':'魔法陣を敷く　次の手番に発動',()=>Ritual.toggle(),el);
      toggle.id='b-ritual';
      el.querySelector('#b-cancel').before(toggle);
      const note=document.createElement('div');note.className='hint';
      note.textContent=S.skill.ritual?'陣の中心の上下左右を守ろう。術者以外の味方が敵より多いと半径＋1。MPは今支払い、術者が倒れると解除。':'今すぐ発動。陣を敷くと仲間の援護で範囲拡大。';
      toggle.after(note);
    }
    el.querySelector('#b-cancel').onclick = cancel;
    return;
  }
  if (S.mode === 'facing') {
    el.innerHTML = `<div class="hint">マップ上のマスをクリックして、その方向を向いて終了</div>
      ${[['北', 3], ['東', 0], ['南', 1], ['西', 2]].map(([n, d]) => `<button data-dir="${d}">${n}を向く</button>`).join('')}
      <button id="b-cancel">戻る</button>`;
    el.querySelectorAll('[data-dir]').forEach((b) => b.onclick = () => { u.dir = +b.dataset.dir; S.threat = null; endTurn(); });
    el.querySelector('#b-cancel').onclick = cancel;
    return;
  }
  let html = `<div class="hint">${u.name}の手番</div>`;
  html += `<button id="b-move" ${S.moved || !canMove(u) ? 'disabled' : ''}>移動<span class="sub">WT+20</span></button>`;
  if(Fieldwork.landings(u).size)html+='<button id="b-spring">盾の踏み台<span class="sub">移動・盾役の物防−30%</span></button>';
  if(Fieldwork.ready(u))html+='<button id="b-sluice">脇水門を開く<span class="sub">行動・WT+'+Fieldwork.gate.wt+'</span></button>';
  for (const sid of Echoes.skills(u)) {
    const sk = EFFECTS.gear.skill(u,SKILLS[sid]);
    const dis=S.acted||!canUseSkill(u,sk)||(sk.fx?.includes('roofRun')&&(u.roof||S.moved));
    html += `<button data-skill="${sid}" ${dis ? 'disabled' : ''}>${sk.name}<span class="sub">${sk.mp ? `MP${sk.mp} ` : ''}WT+${sk.wt}</span></button>`;
  }
  if(!S.acted&&Object.values(S.bag||{}).some(n=>n>0))html+='<button id="b-items">アイテム</button>';
  html += `<button id="b-end">${S.acted || S.moved ? '向きを決めて終了' : '待機（WT−20）'}</button>`;
  html += `<button id="b-undo" ${S.moved && !S.acted && !u.trapped ? '' : 'disabled'}>1手戻す（移動を取り消す）</button>`;
  el.innerHTML = html;
  el.querySelector('#b-move').onclick = enterMove;
  const gate=el.querySelector('#b-sluice'),boost=el.querySelector('#b-spring');
  if(boost)boost.onclick=()=>Fieldwork.begin();
  if(gate)gate.onclick=()=>Fieldwork.release();
  if(Fieldwork.canal()&&!S.sluice?.spent){
    const hint=document.createElement('div');hint.className='hint';
    hint.textContent=S.sluice?'第'+S.sluice.due+'ラウンドに放水。水色の矢印に注意。':
      (gate?'一度だけ放水可能。':'「門」かその隣で操作。')+'次のラウンドに水路の底の敵味方を矢印の先へ１マス流す。';
    el.prepend(hint);
  }
  if(el.querySelector('#b-items'))el.querySelector('#b-items').onclick=showBag;
  el.querySelector('#b-end').onclick = enterFacing;
  el.querySelector('#b-undo').onclick = ()=>Fieldwork.undo();
  el.querySelectorAll('[data-skill]').forEach((b) => {
    const sk=EFFECTS.gear.skill(u,SKILLS[b.dataset.skill]);
    b.onclick=()=>chooseAction(sk);
    b.title=sk.name+'　射程 '+sk.range.join('〜')+'　'+(sk.desc||'');
    b.onmouseenter = () => {
      document.getElementById('preview').textContent=b.title;
      if (!b.disabled) { S.predWt = 100 + (S.moved ? 20 : 0) + SKILLS[b.dataset.skill].wt; renderOrder(); } };
    b.onmouseleave = () => { if (S.mode === 'menu') { S.predWt = null; renderOrder(); renderPreview(); } };
  });
}

function renderUI() { Medals.update(); renderInfo(); renderMenu(); renderPreview(); renderOrder(); }

// 戦闘イベントは会話が閉じるまでルール側で待機する。
Battle.onEvent=({talk,event})=>new Promise(resolve=>{
  const dialog=document.createElement('dialog');
  dialog.className='battleTalk';
  const who=document.createElement('h2'),line=document.createElement('p');
  let i=0;
  const next=action('次へ',()=>{if(++i<talk.length)show();else dialog.close();},dialog);
  dialog.prepend(who,line);
  function show(){
    who.textContent=names[talk[i].who]||talk[i].who||'';
    line.textContent=talk[i].text;
    next.textContent=i===talk.length-1?'戦闘に戻る':'次へ';
  }
  dialog.onclose=()=>{dialog.remove();
    if(event?.id==='seller_saved')Fx.cut('寄り道達成　水売りのネルを救出',2300);
    resolve();};
  battlePage.append(dialog);show();dialog.showModal();
});
Bus.on('levelUp',({unit,lv,gains})=>{
  const stats=Object.entries(gains).filter(([,n])=>n>0).map(([k,n])=>statNames[k]+'+'+n);
  Fx.cut(unit.name+'　Lv.'+lv+'　'+stats.join(' '),1800);
});
Bus.on('telegraph',t=>Fx.cut(t.skill.name+'　あと'+t.turns+'手番',1500));
