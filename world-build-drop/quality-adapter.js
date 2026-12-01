/* Bridge to the original grid engine. All game rules remain in their rule modules. */
(() => {
'use strict';
const D=window.DG,E=D.engine,S=E.S;
let owned=false,previous=false;
const names={start:'開始',left:'◀ 移動',right:'移動 ▶',down:'▼ 加速',rot:'↻ 回転',rotL:'↺ 逆回転',act:DropQualityConfig.id==='rally'?'S旗':'実行',cL:'字 ◀',cR:'字 ▶',cU:'字 ▲',cD:'字 ▼',sR:'右交換',sD:'下交換'};
const actions=['start','left','right','down','rot','rotL','act'];
if(DropQualityConfig.id==='world')actions.push('cL','cR','cU','cD','sR','sD');
window.DropQualityAdapter={
 actions:actions.map(id=>({id,label:names[id],hold:['left','right','down'].includes(id)})),
 snapshot(){const p=S.players[0];return {phase:S.scene==='result'?'over':S.scene==='play'?(p&&p.phase==='pick'?'pick':'play'):'menu',score:p?p.score:0,detail:p?((S.rules.title||S.rules.name||'')+' / CHAIN '+p.chain+' / '+p.placed+' pieces'):DropQualityConfig.title};},
 pause(v){if(v){if(!owned)previous=S.paused;S.paused=true;owned=true;}else if(owned){S.paused=previous;owned=false;}},
 release(){for(const p of S.players){for(const id of ['left','right','down'])p.release(id);}},
 audio(on){if(on)D.Audio.resume();else D.Audio.pause();},
 restart(){E.startGame();},
 keepMenu(){S.idle=0;},
 action(id,down){D.Audio.init();if(id==='start'){if(S.scene==='menu'||S.scene==='result')E.startGame();return;}if(S.scene!=='play'||S.demo||DropQuality.blocked)return;const p=S.players[0];if(!p)return;if(down===false)p.release(id);else p.press(id);}
};
})();
