/* Rule adapter and visible-information-only CPU. Core engine is unmodified MIT code. */
window.Stella = (() => {
 'use strict'; const M = Majiang, U = M.Util;
 const norm = p => p.slice(0,2).replace('0','5');
 function handTiles(s) {
  if (!s) return []; const out=[];
  for (const suit of ['m','p','s','z']) {
   const b=s._bingpai[suit];
   for(let n=1;n<b.length;n++){
    const count=b[n];for(let j=0;j<count;j++)out.push(suit+(n===5&&suit!=='z'&&j<b[0]?0:n));
   }
  }
  if(s._zimo&&s._zimo.length===2){const i=out.indexOf(s._zimo);if(i>=0)out.splice(i,1);out.push(s._zimo+'_');}
  return out;
 }
 const names={m:['','一萬','二萬','三萬','四萬','五萬','六萬','七萬','八萬','九萬'],p:['','一筒','二筒','三筒','四筒','五筒','六筒','七筒','八筒','九筒'],s:['','一索','二索','三索','四索','五索','六索','七索','八索','九索'],z:['','東','南','西','北','白','發','中']};
 function tileName(p){if(!p||p==='_')return '伏せ牌';return (p[1]==='0'?'赤':'')+names[p[0]][+p[1]||5];}
 function face(p) {
  if(!p||p==='_')return '';
  const s=p[0],n=+p[1]||5,red=p[1]==='0',ink=red?'#b92e3e':'#163449'; let art='';
  if(s==='m')art=`<text x="32" y="37" text-anchor="middle" font-size="30" fill="${ink}" font-family="serif" font-weight="bold">${'一二三四五六七八九'[n-1]}</text><text x="32" y="72" text-anchor="middle" font-size="31" fill="#b72f3f" font-family="serif" font-weight="bold">萬</text>`;
  if(s==='z'){
   if(n===5)art='<rect x="12" y="13" width="40" height="61" rx="3" fill="none" stroke="#4f8997" stroke-width="2"/><rect x="16" y="17" width="32" height="53" rx="2" fill="none" stroke="#b1bcb1"/>';
   else art=`<text x="32" y="61" text-anchor="middle" font-size="48" font-weight="bold" font-family="serif" fill="${n===6?'#18764e':n===7?'#bf2c3a':'#163449'}">${names.z[n]}</text>`;
  }
  const spots={1:[[32,44]],2:[[32,25],[32,63]],3:[[18,22],[32,44],[46,66]],4:[[19,23],[45,23],[19,65],[45,65]],5:[[18,22],[46,22],[32,44],[18,66],[46,66]],6:[[19,20],[45,20],[19,44],[45,44],[19,68],[45,68]],7:[[20,17],[44,17],[32,35],[20,53],[44,53],[20,73],[44,73]],8:[[19,16],[45,16],[19,35],[45,35],[19,54],[45,54],[19,73],[45,73]],9:[[16,19],[32,19],[48,19],[16,44],[32,44],[48,44],[16,69],[32,69],[48,69]]};
  if(s==='p')for(const [i,[x,y]]of spots[n].entries()){const c=red?'#be3344':n===1?'#25835b':(i%3===1?'#b92f3c':'#1c4d77');const radius=n===1?18:n===2?12:8;art+=`<circle cx="${x}" cy="${y}" r="${radius}" fill="none" stroke="${c}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${radius*.48}" fill="none" stroke="${c}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="1.5" fill="${c}"/>`;}
  if(s==='s'&&n===1)art='<path d="M20 65Q7 40 25 22Q34 9 45 26L53 28L45 33Q55 57 28 71L18 80L24 60" fill="#25764e"/><path d="M22 32Q39 32 36 56L24 63Q28 46 22 32" fill="#e0cf79"/><circle cx="38" cy="25" r="2" fill="#182e43"/><path d="M30 64L43 77M35 60L49 71" stroke="#bb3c41" stroke-width="3"/>';
  else if(s==='s')for(const [x,y]of spots[n]){const c=red?'#bd3842':'#1d7751';art+=`<rect x="${x-3}" y="${y-8}" width="6" height="17" rx="2" fill="${c}"/><path d="M${x-5} ${y-5}h10M${x-5} ${y+4}h10" stroke="${c}" stroke-width="2"/>`;}
  return `<svg viewBox="0 0 64 88" aria-hidden="true">${art}</svg>`;
 }
 function tile(p,cls='',attrs=''){return `<${attrs?'button':'span'} class="tile ${p==='_'?'back ':''}${p&&p[1]==='0'?'red ':''}${cls}" ${attrs} ${attrs?'type="button"':''} aria-label="${tileName(p)}" title="${tileName(p)}">${face(p)}</${attrs?'button':'span'}>`;}
 function meldHTML(m){const suit=m[0];return '<span class="meld">'+(m.match(/\d[+=-]?/g)||[]).map(x=>tile(suit+x[0],x.length>1?'riichi-tile':'')).join('')+'</span>';}
 function visibleCounts(player){const seen={};const add=p=>{const k=norm(p);seen[k]=(seen[k]||0)+1;};handTiles(player.shoupai).forEach(add);for(const h of player.model.he)for(const p of h._pai)if(!/[+=-]$/.test(p))add(p);for(const s of player.model.shoupai)for(const m of s._fulou)for(const n of m.match(/\d/g)||[])add(m[0]+n);return seen;}
 function rankedDiscards(player, candidates, personal=false) {
  const persona=personal?window.Persona?.get(player):null;
  const seen=visibleCounts(player),sp=player.shoupai,threat=player.model.shoupai.map((s,l)=>s.lizhi&&l!==player._menfeng?l:-1).filter(l=>l>=0),list=[];
  for(const p of [...new Set(candidates)]){
   const next=sp.clone().dapai(p),xt=U.xiangting(next),effective=U.tingpai(next),count=effective.reduce((v,k)=>v+Math.max(0,4-(seen[norm(k)]||0)),0);
   let danger=0;if(threat.length&&xt>0)for(const l of threat){if(!player.model.he[l].find(p)){
    if(!persona){danger+=xt>1?1700:100;continue;}
    const n=+p[1]||5,suit=p[0],river=player.model.he[l];let risk=suit==='z'?(seen[norm(p)]>=3?.25:.7):(n===1||n===9?.8:1);
    const suji=suit!=='z'&&(n<=3?river.find(suit+(n+3)):n>=7?river.find(suit+(n-3)):river.find(suit+(n-3))&&river.find(suit+(n+3)));
    if(suji&&persona.read>=65)risk*=.55;
    const gap=Math.max(0,Math.max(...player.model.defen)-player.model.defen[player._id]),pressure=Math.min(1,gap/12000)*(50-persona.calm)*.45;
    danger+=Math.max(80,(xt>1?700:90)+persona.defense*16-persona.attack*8-persona.calm*1.5-pressure*12)*(xt>1?1:.18)*risk;
   }}
   const n=+p[1]||5,value=p[0]==='z'?0:5-Math.abs(5-n);
   let bonus=0;if(persona){const dora=(player.model.shan.baopai||[]).map(M.Shan.zhenbaopai).map(norm);for(const t of handTiles(next))bonus+=(dora.filter(d=>d===norm(t)).length+(t[1]==='0'?1:0))*persona.value*.55;}
   list.push({p,xt,count,effective,score:-xt*1000+count*(persona?2+persona.call*.055:4)-value-danger+(p[1]==='0'?-12:0)+bonus});
  }
  return list.sort((a,b)=>b.score-a.score);
 }
 class Player extends M.Player {
  constructor(id,controls){super();this.seatId=id;this.controls=controls;this.human=id===0;}
  reply(x={}){if(!this.controls.active())return;this._callback?.(x);}
  action_kaiju(){this.reply();}
  action_qipai(){this.reply();}
  action_zimo(z,gang){if(z.l!==this._menfeng)return this.reply();const s=this.shoupai;const d={type:'discard',player:this,tiles:this.get_dapai(s),riichi:this.allow_lizhi(s)||[],gang:this.get_gang_mianzi(s)||[],win:this.allow_hule(s,null,!!gang),abort:this.allow_pingju(s)};this.choose(d);}
  action_dapai(d){if(d.l===this._menfeng)return this.reply();const p=d.p.slice(0,2)+'_+=-'[(4+d.l-this._menfeng)%4];this.choose({type:'call',player:this,p,win:this.allow_hule(this.shoupai,p),chi:this.get_chi_mianzi(this.shoupai,p)||[],pon:this.get_peng_mianzi(this.shoupai,p)||[],gang:this.get_gang_mianzi(this.shoupai,p)||[]});}
  action_fulou(f){if(f.l!==this._menfeng||/^[mpsz]\d{4}/.test(f.m))return this.reply();this.choose({type:'discard',player:this,tiles:this.get_dapai(this.shoupai),riichi:[],gang:[],win:false});}
  action_gang(g){if(g.l===this._menfeng||/^[mpsz]\d{4}$/.test(g.m))return this.reply();const p=g.m[0]+g.m.slice(-1)+'_+=-'[(4+g.l-this._menfeng)%4];this.choose({type:'call',player:this,p,win:this.allow_hule(this.shoupai,p,true),chi:[],pon:[],gang:[]});}
  action_hule(h){if(this.human)this.controls.result('hule',h,()=>this.reply());else this.reply();}
  action_pingju(h){if(this.human)this.controls.result('pingju',h,()=>this.reply());else this.reply();}
  action_jieju(){this.reply();}
  choose(d){if(this.human&&!this.controls.autoplay())this.controls.decision(d,x=>this.reply(x));else this.reply(this.auto(d));}
  auto(d){
   if(d.win)return{hule:'-'};
   const p=window.Persona?.get(this),threat=this.model.shoupai.some((s,l)=>l!==this._menfeng&&s.lizhi);
   if(d.type==='discard'){
    if(d.gang.length&&U.xiangting(this.shoupai)<=1&&!(p&&threat&&p.defense>p.attack))return{gang:d.gang[0]};
    const ranked=rankedDiscards(this,d.tiles,true),riichi=d.riichi||[];
    if(riichi.length&&!(p&&threat&&p.defense>p.attack+25)){const r=rankedDiscards(this,riichi,true);return{dapai:r[0].p+'*'};}
    const easy=this.controls.level()==='easy',chance=p?(easy?.24:0)+(100-p.read)*.002:(easy?.28:0);
    const n=ranked.length>1&&(!p||ranked[1].xt===ranked[0].xt&&ranked[0].score-ranked[1].score<120)&&chance>0&&Math.random()<chance?1:0;
    return{dapai:ranked[n].p};
   }
   const s=this.shoupai,base=U.xiangting(s),valueHonor=n=>n>=5||n===this._menfeng+1||n===this.model.zhuangfeng+1;
   const yakuhai=s._fulou.some(m=>m[0]==='z'&&valueHonor(+m[1]));
   const tanyao=handTiles(s).every(t=>t[0]!=='z'&&(+t[1]||5)>1&&(+t[1]||5)<9)&&s._fulou.every(m=>m[0]!=='z'&&![...m.slice(1)].some(n=>'19'.includes(n)));
   if(p&&threat&&p.defense>p.attack+20&&base>0)return{};
   const options=[];
   for(const m of [...d.pon,...d.chi]){
    const valueCall=m[0]==='z'&&valueHonor(+m[1]);if(!(yakuhai||tanyao||valueCall))continue;
    const q=s.clone().fulou(m);let xt=10;for(const t of this.get_dapai(q))xt=Math.min(xt,U.xiangting(q.clone().dapai(t)));
    if(!p){if(xt<base)return{fulou:m};continue;}
    if(xt>base||xt===base&&(p.call<80||xt>1))continue;
    if(s.menqian&&p.call<45&&!valueCall&&xt>0)continue;
    const score=(base-xt)*100+(p.call-50)*1.5-(s.menqian?p.value*.45:0)+(valueCall?30:0);
    if(score>0)options.push({m,score});
   }
   options.sort((a,b)=>b.score-a.score);return options.length?{fulou:options[0].m}:{};
  }
 }
 class Game extends M.Game {
  constructor(...a){super(...a);this.aborted=false;}
  delay(f,t){if(!this.aborted)super.delay(()=>{if(!this.aborted)f();},t);}
  dispose(){this.aborted=true;clearTimeout(this._timeout_id);this._stop=()=>{};}
 }
 return{Player,Game,tile,face,tileName,handTiles,meldHTML,rankedDiscards,norm};
})();
