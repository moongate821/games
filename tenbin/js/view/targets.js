'use strict';
// 対象を順送りしている間だけ、マップ上のクリックを下見にする。
const TargetPicker={
  choices:new WeakMap(),
  selected(){
    if(!S||S.mode!=='skill')return null;
    const focus=this.choices.get(S);
    return focus?.skill===S.skill?focus.target:null;
  },
  list(){
    const u=S.current,sk=S.skill;
    if(!u||!sk||!S.range||!['enemy','ally','any'].includes(sk.target)||sk.fx?.includes('swapWt'))return [];
    return S.units.filter(o=>S.range.has(key(o.x,o.y))&&validTarget(u,sk,o)&&Gimmick.visible(o)&&
      (!sk.fx?.includes('steal')||o.loot)&&canTargetTile(u,sk,o.x,o.y))
      .sort((a,b)=>dist(u,a)-dist(u,b)||a.y-b.y||a.x-b.x);
  },
  select(o){
    if(!playerTurnActive()||!this.list().includes(o))return;
    this.choices.set(S,{skill:S.skill,target:o});
    S.hover=tile(o.x,o.y);
    renderUI();
  },
  inspect(t){
    if(!this.selected())return false;
    const o=t&&unitAt(t.x,t.y);
    if(o&&this.list().includes(o))this.select(o);
    else notice('候補を選ぶか、下のボタンで順に確認できます。');
    return true;
  },
  controls(el){
    const list=this.list();
    if(!list.length)return;
    const cancelButton=el.querySelector('#b-cancel'),o=this.selected();
    const i=list.indexOf(o);
    if(i<0){
      const first=action('対象を確認　'+list.length+'候補',()=>this.select(list[0]),el);
      first.id='target-browse';cancelButton.before(first);return;
    }
    const bar=document.createElement('div');
    bar.className='targetBar';
    cancelButton.before(bar);
    const step=d=>this.select(list[(i+d+list.length)%list.length]);
    action('← 前',()=>step(-1),bar).disabled=list.length<2;
    const label=document.createElement('strong');
    label.textContent=(i+1)+' / '+list.length+'　'+o.name;
    label.setAttribute('aria-live','polite');bar.append(label);
    action('次 →',()=>step(1),bar).disabled=list.length<2;
    const commit=action('この対象に決定　横'+(o.x+1)+'・縦'+(o.y+1),()=>{
      if(!playerTurnActive()||this.selected()!==o||!this.list().includes(o))return;
      this.choices.delete(S);
      battleClick(tile(o.x,o.y));
    },el);
    commit.id='target-confirm';
    cancelButton.before(commit);
  }
};
