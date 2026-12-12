"use strict";
// The eight ports follow the same theme order as the synthesis.
const voyagePorts = [
 ["暁の岬","小さなきっかけから、最初の一歩を見つける","水平線に一筋の光。まだ誰も歩いていない砂浜に、足跡を一つ残す日です。"],
 ["双子の港","離れた人の間に、話のきっかけをつくる","向こう岸でも灯がともりました。短い合図でも、返事のきっかけになります。"],
 ["歌う珊瑚礁","言葉にならない気持ちに、形を与える","波が引くと、珊瑚の隙間から音がします。未完成の言葉にも耳を傾けて。"],
 ["錨の入江","散らばったものを整え、安心できる場所を作る","静かな入江に船が集まります。戻ってこられる場所を整えると、遠くへ行けそうです。"],
 ["風車の島","予定のずれを、新しい発見に変える","風車がいつもと逆に回り始めました。慣れた順番を変えると、別の道が見えそうです。"],
 ["鏡の湖","静かな時間に、大切な違いを見分ける","波紋が消えると、水面にもう一つの空が現れます。答えを急がず、心の動きを眺めて。"],
 ["渡り鳥の浜","役目を終えたものを見極め、身軽になる","鳥たちは羽根を一枚残し、次の土地へ。置いていくものを決めると旅が楽になります。"],
 ["潮目の橋","違う考えの間に、折り合える場所を探す","二色の潮が橋の下ですれ違います。両方を大事にできる幅を探す日です。"]
];
const voyageSigns=[
 ["灯火","すでに手元にあるものを照らす",["今日うまくいった場面を一つ書き留める。","相手の助けがうれしかった場面を一つ伝える。","前に役立ったメモを一枚読み返す。","新しい挑戦にも持っていける得意なことを一つ選ぶ。"]],
 ["帆船","風に乗って少し遠くへ出る",["帰り道を一本だけ変えて、気になったものを覚えておく。","二人とも行ったことのない場所を一つ提案する。","作業の一部を別の方法で10分だけ試す。","気になる場所への行き方を調べる。"]],
 ["鍵","閉じたままの問いに触れる",["先延ばしにしている用事を一つだけ開いてみる。","聞きそびれたことを、答えを決めつけずに尋ねる。","手が止まった箇所を具体的な質問に変える。","始める前に確かめたいことを一つ調べる。"]]
];
function voyage(birth,date,choice,topic){
 const day=s=>Date.parse(s+"T00:00:00Z")/86400000;
 const mod=(n,d)=>(n%d+d)%d;
 const origin=mod(day(birth),8), tide=mod(day(date)-day(birth),7);
 const steps=[1,3,5][choice];
 const dest=(origin+tide+steps)%8;
 const sign=voyageSigns[choice],port=voyagePorts[dest];
 const advice=sign[2][["general","love","work","change"].indexOf(topic)];
 return {method:"星渡り占い",symbol:"✦",title:port[0]+"へ",theme:["begin","connect","express","ground","change","reflect","release","balance"][dest],
 text:"生まれの港　"+voyagePorts[origin][0]+"\nあなたの持ち味は、"+voyagePorts[origin][1]+"こと。\n\n"+date+" の寄港地　"+port[0]+"\n"+port[2]+"\n\n選んだ"+sign[0]+"は「"+sign[1]+"」印。\n"+advice,
 detail:"ORBIT独自の創作占いです。1970年1月1日から誕生日までの日数を8で割った余りで生まれの港を決めます。誕生日から指定日までの日数を7で割った余りが潮の歩数。そこに灯火1、帆船3、鍵5を加え、8つの港を時計回りに進みます。\n今回の航路　潮 "+tide+" ＋ "+sign[0]+" "+steps+" ＝ "+(tide+steps)+"歩。出発地に戻る日もあります。",
 route:{origin,steps:tide+steps,choice}};
}
function voyageMap({origin,steps,choice}){
 const ns="http://www.w3.org/2000/svg";
 const svg=document.createElementNS(ns,"svg");
 function put(tag,attrs,label){
  const node=document.createElementNS(ns,tag);
  for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
  if(label)node.textContent=label;
  svg.append(node);
 }
 svg.setAttribute("viewBox","0 0 360 248");
 svg.setAttribute("class","voyage-map");
 svg.setAttribute("aria-hidden","true");
 const point=(i,r)=>[180+r*Math.sin(i*Math.PI/4),124-r*Math.cos(i*Math.PI/4)];
 for(let i=0;i<58;i++)put("circle",{cx:i*97%360,cy:i*i*17%248,r:i%4?0.7:1.2,fill:"#d3b783",opacity:.55});
 for(const r of [49,77,84])put("circle",{cx:180,cy:124,r,fill:"none",stroke:"#977849","stroke-dasharray":r===77?"0":"2 5"});
 const points=Array.from({length:steps+1},(_,i)=>point(origin+i,i>=8?62:77));
 put("polyline",{points:points.join(" "),fill:"none",stroke:"#f2c173","stroke-width":2.5});
 for(let i=0;i<8;i++){
  const [x,y]=point(i,77),[tx,ty]=point(i,i===2||i===6?126:104);
  put("circle",{cx:x,cy:y,r:i===origin?6:3.5,fill:i===origin?"#93e4d7":"#f7e5c6"});
  put("text",{x:tx,y:ty+4,"text-anchor":"middle","font-size":11,fill:i===origin?"#93e4d7":"#fff4dc"},voyagePorts[i][0]);
 }
 const [x,y]=points.at(-1);
 put("text",{x,y:y+8,"text-anchor":"middle","font-size":25,fill:"#ffcf63",stroke:"#082b2b","stroke-width":1},"★");
 put("image",{href:"art/sign-"+choice+".svg",x:140,y:84,width:80,height:80});
 return svg;
}
if(typeof module!=="undefined")module.exports=voyage;
