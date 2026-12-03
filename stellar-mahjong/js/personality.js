/* 0–100 style tendencies, not win-rate estimates or tile-draw bonuses. */
window.Persona=(()=>{
 const axes=[['attack','攻め'],['defense','守り'],['call','鳴き'],['value','大物狙い'],['read','読み'],['calm','安定']];
 const rows=[
  ['穏やかな観察者','バランス・形重視',[60,65,45,65,85,80],'局面をよく見てから動く。無理をせず、きれいな形を育てる。'],
  ['明るい世話焼き','鳴き速攻',[65,45,90,35,65,75],'まず一歩動いてみるタイプ。小さな和了を積み重ねる。'],
  ['慎重な研究家','守備・読み',[35,90,25,65,95,85],'待つことも作戦のうち。相手のリーチには安全を優先する。'],
  ['熱血な盛り上げ役','高打点・押し勝負',[95,25,65,95,55,35],'大きなチャンスには前へ。負けている時ほど逆転を狙う。'],
  ['気さくな冒険家','柔軟な仕掛け',[65,55,75,60,75,65],'手の形を見て方針を切り替える。仕掛けにもためらわない。'],
  ['強気なムードメーカー','攻撃・鳴き',[85,40,80,70,55,50],'一度決めたら勢いよく進む。押し引きでは押しがち。'],
  ['せっかちなお人よし','最速の仕掛け',[60,50,95,30,75,70],'小さくても早い和了が好き。鳴いて流れをつかみにいく。'],
  ['用心深い気分屋','危険回避',[40,95,30,55,90,65],'普段はのんびり、危険には敏感。現物を大切に残す。'],
  ['落ち着いた助言役','読み・安定',[45,80,40,70,95,90],'公開された情報を丁寧に拾う。負けても慌てず立て直す。'],
  ['陽気な行動派','鳴き・攻撃',[75,40,90,45,65,55],'止まるより動いて流れを作る。小回りの利く手が得意。'],
  ['悠然とした見守り役','門前・守備',[35,90,25,75,85,95],'長い目で勝負を見る。簡単には手を開かず、危険にも慎重。'],
  ['負けず嫌いの挑戦者','最大火力志向',[100,20,60,100,60,40],'勝負どころはとことん押す。ドラや赤牌を残し大物を育てる。'],
  ['冷静な分析家','精密な判断',[60,80,45,70,100,100],'感情に流されず候補を比較する。読みと安定感が持ち味。'],
  ['大胆なロマン派','門前・高打点',[85,40,35,100,85,55],'小さくまとめるより夢のある手。門前と価値の高い牌を好む。'],
  ['粘り強い守護者','鉄壁の守備',[25,100,20,50,70,100],'危険な勝負を避ける。点差が開いても方針を崩さない。']
 ];
 rows.forEach(([temperament,style,values,description],i)=>{CHARACTERS[i].personality={temperament,style,description,...Object.fromEntries(axes.map(([k],j)=>[k,values[j]]))};});
 const neutral=Object.freeze({attack:60,defense:65,call:55,value:60,read:75,calm:75});
 function get(player){const p=player.controls?.persona?.(player.seatId);if(!p)return null;return Object.fromEntries(axes.map(([k])=>[k,Number.isFinite(p[k])?Math.max(0,Math.min(100,p[k])):neutral[k]]));}
 function bars(i,compact=false){const p=CHARACTERS[i].personality;return`<div class="persona-card ${compact?'compact':''}"><div class="persona-heading"><strong>${p.temperament}</strong><span>${p.style}</span></div><p>${p.description}</p><div class="persona-bars">${axes.map(([k,n])=>`<div class="persona-axis"><span>${n}</span><meter min="0" max="100" value="${p[k]}" aria-label="${n} ${p[k]}" style="--bar-color:${CHARACTERS[i].color}">${p[k]}</meter><b>${p[k]}</b></div>`).join('')}</div><small>0–100は打ち筋の傾向。勝率ではありません。手動操作や通常の配牌に自動補正はありません。</small></div>`;}
 function skill(i){const s=window.Astral?.skills[i];return s?`<div class="persona-skill"><strong>星術性能：${s.name}</strong><p>${s.description}</p><small>星術バトルで各局１回。クラシックでは使えません。</small></div>`:'';}
 return{axes,neutral,get,bars,skill};
})();
