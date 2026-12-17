'use strict';
// 開発用の戦場は通常のセーブ枠から切り離す。
const Lab={
  open(){
    Game.page('lab','開発用　／　セーブ対象外','戦場テスト',
      '<p>通常の記録は更新しません。戦場を選ぶか、戦場工房で書き出した JSON を読み込んでください。</p>'+
      '<div class="sheet"><label>戦場<select id="stage"></select></label>'+
      '<label>戦場ファイル<input id="battleFile" type="file" accept=".json"></label>'+
      '<label>全員のレベル<input type="number" id="level" min="1" max="99" required value="1"></label>'+
      '<label>所持銀貨<input type="number" id="fund" min="0" max="999999" required value="1000"></label>'+
      '<label>フラグ（JSON）<textarea id="flags" rows="2">{}</textarea></label>'+
      '<label>全員加入・全装備と道具を試す<input type="checkbox" id="fullKit"></label>'+
      '<div id="error" role="alert"></div></div>');
    const field=id=>document.getElementById(id);
    const stage=field('stage');
    for(const [id,d] of Object.entries(BATTLES))if(id!=='__formation')stage.add(new Option(id+'　'+d.name,id));
    field('battleFile').onchange=async e=>{
      const file=e.target.files[0];if(!file)return;
      try{
        const d=readBattle(await file.text());
        BATTLES.__custom=d;
        stage.querySelector('[value="__custom"]')?.remove();
        stage.add(new Option('工房　'+d.name,'__custom'));stage.value='__custom';
        field('error').textContent='';
      }catch(err){field('error').textContent=err.message;stage.selectedIndex=-1;}
      e.target.value='';
    };
    function configure(){
      try{
        if(!stage.value)throw Error('戦場を選択してください。');
        for(const key of ['level','fund'])if(!field(key).reportValidity())return false;
        const flags=JSON.parse(field('flags').value);
        if(!flags||typeof flags!=='object'||Array.isArray(flags)||
          Object.entries(flags).some(([k,v])=>!(/^[a-z][a-z0-9_]*$/i.test(k))||typeof v!=='boolean'))
          throw Error('例　{"high":true} のように真偽値で指定してください。');
        const options=Game.state.options;
        Game.debug=true;Game.state=initialState();Game.state.options=options;
        Game.state.flags=flags;Game.state.gold=+field('fund').value;
        if(field('fullKit').checked){
          Game.state.party=Object.keys(CHARACTERS).map(newMember);
          Game.state.bag=Object.fromEntries(Object.keys(ITEMS).map(k=>[k,ITEMS[k].use?BAG_LIMIT_PER_ITEM:1]));
        }
        Game.state.party.forEach(m=>m.lv=+field('level').value);
        Game.mission={id:stage.value,win:stage.value+'_after',lose:'gameover'};
        return true;
      }catch(e){field('error').textContent=e.message;return false;}
    }
    action('召喚の試演',()=>previewContracts());
    action('出撃準備へ',()=>{if(configure())Game.prepare();});
    action('街と店を試す',()=>{if(configure())Game.backToCity();});
    action('会話から試す',()=>{
      if(!configure())return;
      const id=stage.value+'_before';
      if(!SCRIPTS[id]){field('error').textContent='この戦場には会話がありません。';return;}
      Dialogue.play(id);
    });
    const link=document.createElement('a');
    link.href='tools/map-editor.html';link.target='_blank';link.rel='noopener';link.textContent='戦場工房を開く ↗';
    scene.querySelector('nav').append(link);
    action('タイトルへ',()=>Game.title());
  }
};
function syncSpeed(){
  if(typeof Speed!=='undefined')Speed.battle=Game.state.options.battleSpeed;
}
const debugWin=action('開発用・即勝利',()=>{
  if(Game.debug&&Game.screen==='battle'&&!S.busy&&S.current?.team==='player'){
    // 戦闘状態を変更せず、結果画面だけをテストする。
    Game.result({win:true,gold:0,flags:{},items:[],exp:{}});
  }
},document.getElementById('top'));
debugWin.className='command';debugWin.hidden=true;
Bus.on('turnStart',({unit})=>{debugWin.hidden=!Game.debug||unit.team!=='player';});
