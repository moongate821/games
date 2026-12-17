'use strict';
// 入力イベントと起動

// ---------- 入力 ----------
function pickEvent(e) {
  return Camera.pick(e);
}
canvas.addEventListener('mousemove', (e) => {
  if(Camera.drag||TargetPicker.selected())return;
  const t = pickEvent(e);
  if (t !== S.hover) {
    S.hover = t;
    if (S.mode === 'facing' && t && playerTurnActive() && !(t.x === S.current.x && t.y === S.current.y)) {
      S.current.dir = dirToward(S.current.x, S.current.y, t.x, t.y);
    }
    renderInfo(); renderPreview();
  }
});
canvas.addEventListener('mouseleave', () => { if(TargetPicker.selected())return; S.hover = null; renderInfo(); renderPreview(); });
canvas.addEventListener('click', (e) => { const t = pickEvent(e); if(TargetPicker.inspect(t))return; S.hover = t; Fieldwork.click(t); });

window.addEventListener('keydown', (e) => {
  if (Game.screen !== 'battle'||document.querySelector('dialog[open]')) return;
  if (e.key === 'q' || e.key === 'Q') rotateView(1);
  if (e.key === 'e' || e.key === 'E') rotateView(3);
  if (e.key === 'Escape') cancel();
});

function restart(){
  if(Vault.home)Vault.snapshot();
  else if(Game.screen==='prepare')Saves.write('auto');
  Game.screen='battle';
  scene.hidden=true; battlePage.hidden=false;
  syncSpeed();Camera.reset();Fx.reset();
  Formation.start(data=>Game.result(data));
}
document.getElementById('restart').onclick=()=>{if(!S.busy)restart();};
Saves.options();syncSpeed();
Game.title();
function frame(now){
  if(Game.screen==='battle'&&!Fx.frozen(now))draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

const guide=document.getElementById('guide');
for(const topic of HELP){
  const section=document.createElement('details');
  const title=document.createElement('summary');
  title.textContent=topic.title;
  section.append(title);
  for(const text of topic.lines){
    const p=document.createElement('p');
    p.textContent=text;
    section.append(p);
  }
  guide.querySelector('#topics').append(section);
}
document.getElementById('guideOpen').onclick=()=>{guide.showModal();guide.scrollTop=0;};
document.getElementById('retreat').onclick=()=>{
  if(!playerTurnActive()){notice('味方の手番に戻れます。');return;}
  if(confirm('この戦闘を中断して街に戻りますか？ 戦闘中の進行は残りません。'))Game.backToCity();
};
