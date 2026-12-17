'use strict';
// エディタと開発画面の共通入力。登録済みの地形・兵種に限り、表示用の文字列も検査する。
function readBattle(raw){
  const value=JSON.parse(raw);
  function ensure(ok,message){if(!ok)throw Error(message);}
  function short(s){
    ensure(typeof s==='string'&&s.trim()&&s.length<=80&&!/[<>&]/.test(s),'名称・説明は80字以内で、記号 < > & は使えません。');
    return s.trim();
  }
  function integer(n,min,max,label){
    ensure(Number.isInteger(n)&&n>=min&&n<=max,label+'は'+min+'〜'+max+'の整数です。');
    return n;
  }
  const {heights,terrain,deploy,enemies}=value;
  ensure(value.victory?.type==='annihilate','現在は敵全滅の戦場に対応しています。');
  for(const grid of [heights,terrain]){
    ensure(Array.isArray(grid)&&grid.length===12&&grid.every(row=>typeof row==='string'&&row.length===12),'地形と高さは12×12で指定してください。');
  }
  ensure(heights.every(row=>/^[0-9]+$/.test(row)),'高さは0〜9です。');
  ensure(terrain.every(row=>[...row].every(t=>Object.hasOwn(TERRAIN,t))),'未登録の地形です。');
  ensure(Array.isArray(deploy)&&deploy.length&&Array.isArray(enemies)&&enemies.length,'味方と敵を各1人以上配置してください。');
  const occupied=new Set();
  function point(x,y){
    integer(x,0,11,'横座標');integer(y,0,11,'縦座標');
    const k=y*12+x;
    ensure(!occupied.has(k)&&!TERRAIN[terrain[y][x]].block,'配置が重複、または岩の上です。横'+(x+1)+'・縦'+(y+1));
    occupied.add(k);
    return [x,y];
  }
  const result={name:short(value.name),goal:short(value.goal),intro:value.intro?short(value.intro):'',
    victory:{type:'annihilate'},heights,terrain,rot:integer(value.rot??2,0,3,'視点'),
    deployDir:integer(value.deployDir??1,0,3,'味方の向き'),
    deploy:deploy.map(([x,y])=>point(x,y)),enemies:enemies.map(e=>{
      ensure(Object.hasOwn(ENEMY_TYPES,e.type),'未登録の敵です。');
      point(e.x,e.y);
      const entry={x:e.x,y:e.y,type:e.type,lv:integer(e.lv,1,99,'レベル'),dir:integer(e.dir,0,3,'向き')};
      if(e.name)entry.name=short(e.name);
      if(e.elem){
        ensure(Object.hasOwn(ELEM_NAME,e.elem),'未登録の属性です。');
        entry.elem=e.elem;
      }
      if(e.boss)entry.boss=true;
      return entry;
    })};
  return result;
}
