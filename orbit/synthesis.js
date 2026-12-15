"use strict";

// ORBIT 17. One result per method. Counts describe themes, not probabilities.
const OrbitSynthesis=(()=>{
 const groups=[
   ["持ち味","numerology zodiac bazi zi san nine suku name5 jy maya"],
   ["時期と流れ","liu qi plum pra voyage"],
   ["引いた象徴","tarot iching len rune lot blocks mo playing oracle geo sik"],
   ["観察と実感","feng coffee tea palm face dream pend crystal"]
 ];
 const lens=new Map(groups.flatMap(([label,ids])=>ids.split(" ").map(id=>[id,label])));
 const pairs={
  "begin connect":"誰かに相談することを、最初の一歩にしてみましょう。まだ決まっていない部分も伝えると、相手はどこを手伝えるか考えやすくなります。",
  "begin express":"まず小さな見本を作り、見せたい相手に一言だけ説明してみてください。説明に詰まったところが、次に試す部分です。",
  "begin ground":"始める前に、使ってよい時間と終わりの合図を決めましょう。その枠の中で一度試すと、続けるために必要な準備が見えてきます。",
  "begin change":"初めてのことを試すなら、変える条件は一つに絞りましょう。前の方法と比べて、楽になった点を見つけてください。",
  "begin reflect":"「動きたい」と「もう少し考えたい」を、試す日と決める日に分けましょう。今日は取り消せる範囲で試し、一晩置いてから続けるかを決められます。",
  "begin release":"新しい予定を入れる前に、今週一度だけ休めることを探しましょう。空いた時間なら、無理を重ねずに試せます。",
  "begin balance":"短く試して、同じだけ休む時間も確保しましょう。終えた直後に余力が残るかどうかが、次の量を決める目安です。",
  "connect express":"伝えたい気持ちを一つ話したら、相手がどう感じたかを聞く時間を取りましょう。返事を待つ間までが今回の対話です。",
  "connect ground":"関係を深める手がかりは、守れる約束を一つ作ること。日時や分担を具体的にして、互いに無理がないか確かめましょう。",
  "connect change":"いつも相談する相手とは違う立場の人に、同じ質問をしてみましょう。意見が分かれたところに、選ぶ基準が隠れていそうです。",
  "connect reflect":"人に聞く前に、自分の希望を一行だけ残しましょう。話を聞いた後で読み返すと、納得した部分と遠慮した部分を分けられます。",
  "connect release":"関係を大切にするためにも、今は引き受けられないことを言葉にしましょう。代わりにできることを一つ添えると話しやすくなります。",
  "connect balance":"自分と相手の希望を一つずつ並べ、両方に少しずつ応えられる案を探しましょう。負担が片方に寄っていないかも確認してください。",
  "express ground":"伝えたいことに、具体的な場面を一つ添えましょう。いつ、何が起きて、どう感じたかの順で書くと、希望が伝わりやすくなります。",
  "express change":"伝える内容を変える前に、手段を変えてみましょう。口頭で難しい話は短いメモにし、文字だけで伝わらないことは対話に移せます。",
  "express reflect":"まず誰にも見せない下書きに、本音をそのまま書いてください。少し時間を置き、それでも伝えたい一文だけを残しましょう。",
  "express release":"言いたいことを全部書いてから、いちばん大切な一文に絞りましょう。説明を減らすほど、相手に覚えてほしいことが明確になります。",
  "express balance":"希望を伝えるときは、譲れる部分も一緒に示しましょう。大事な条件を守りながら、相手が別の案を出せる余地を残せます。",
  "ground change":"変えたい部分と守りたい部分を分けるのが鍵です。今うまくいっている手順は残し、詰まりを感じる一か所だけを変えてみましょう。",
  "ground reflect":"考え続けていることを「確認できた事実」と「まだ分からないこと」に分けましょう。次は不明点を一つ確かめれば十分です。",
  "ground release":"予定を整理するときは、続けたい習慣の時間を先に確保しましょう。そのあとで重なっている作業を一つ減らしてみてください。",
  "ground balance":"予定を詰め切らず、遅れを吸収する空白を作りましょう。忙しい日にも守れる最低限の目標が、安定につながります。",
  "change reflect":"別の道が気になったら、その魅力と今の状況への不満を別々に書いてみましょう。気持ちが落ち着いても残る魅力が、試す理由になります。",
  "change release":"新しいものを足す前に、古いやり方を一度だけ休んでみましょう。困った部分だけを補うと、自分に必要な変化の大きさが分かります。",
  "change balance":"今の方法と新しい方法を、同じ時間だけ試してみてください。得られたものと使った力の両方を比べてみましょう。",
  "reflect release":"気がかりを紙に出し、今は決められないものに見直す日を付けましょう。それまでは、考えることを休んでも大丈夫です。",
  "reflect balance":"迷っている二つの案を、選んだ翌朝の自分から眺めてみてください。安心できる点と引っかかる点をそれぞれ一つ挙げてみましょう。",
  "release balance":"負担を減らしたいときは、回数を一度減らして様子を見ましょう。休んだ分だけ戻った余力を、何に使いたいかが手がかりです。"
 };
 const order=["begin","connect","express","ground","change","reflect","release","balance"];
 const topics={
  general:["小さな実験から、自分に合う道を探す","人とのやり取りにヒントを探す","言葉にして、自分の希望を知る","暮らしの土台から整える","いつもの選び方を一つ変える","自分が納得できる理由を探す","今抱えているものを一つ軽くする","続けられるペースを見つける"],
  love:["気軽な誘いで相手の反応を確かめる","相手が話しやすい時間をつくる","察してほしい気持ちを一言にする","小さな約束を守って信頼を積む","いつもと違う距離の取り方を試す","返事の前に、自分の望みを確かめる","返事を待つ時間を自分に返す","どちらかだけが我慢しない関係を探る"],
  work:["作り始めてから必要な条件を見つける","一人で抱えている仕事を相談する","途中の成果を見せて認識を合わせる","締切と作業量を先に見積もる","成果が止まった工程を一つ変える","作業の前提をもう一度確かめる","優先度の低い仕事を整理する","成果と休息が両立する予定を組む"],
  change:["一日だけ、新しい自分を試す","経験者の失敗談から準備を始める","挑戦したい理由を言葉にする","必要な時間と道具を見積もる","第一候補と別の可能性を比べる","不安と期待を切り分ける","新しいことが入る余地をつくる","挑戦を続ける条件を先に決める"]
 };
 const checks=["試したあと、もう一度やりたいと思えましたか。","相手の言葉から、予想と違うことを一つ知れましたか。","伝えた言葉に、自分の本音が残っていますか。","次に何をするか、時間まで具体的に決まりましたか。","前のやり方より楽になった点は何ですか。","今の考えは、自分が大切にしたいことに合っていますか。","空いた時間に、どんな気持ちが戻ってきましたか。","このペースを一週間続けても余力がありそうですか。"];
 function combine(a,b){
   return pairs[a+" "+b]||pairs[b+" "+a];
 }
 function analyze(results,ids){
   const buckets=new Map();
   results.forEach((r,i)=>{
     if(!order.includes(r.theme))return;
     const key=r.theme;
     if(!buckets.has(key))buckets.set(key,{key,items:[],lenses:new Set()});
     const g=buckets.get(key),id=ids[i],perspective=lens.get(id);
     const focus=r.cards?.[r.focus];
     const title=r.signal?r.title+" ／ "+r.signal:id==="numerology"?"ライフパス "+r.symbol+"・"+r.title:
       id==="tarot"&&focus?focus.line+" ／ "+focus.word:
       id==="len"&&focus?focus.role+"　"+LEN_NAMES[focus.n]+"（"+LEN_KW[focus.n]+"）":
       id==="rune"&&focus?r.title+" ／ "+RUNE_KW[focus.n]:
       (id==="iching"||id==="plum")&&r.lookup?.[0]!==r.lookup?.[1]?r.title+" → "+HEXAGRAMS[r.lookup[1]-1][0]:r.title;
     g.items.push({id,index:i,method:r.method.split("〈")[0],title,perspective});
     g.lenses.add(perspective);
   });
   const ranked=[...buckets.values()].sort((a,b)=>b.items.length-a.items.length||b.lenses.size-a.lenses.size);
   const total=ranked.reduce((n,g)=>n+g.items.length,0);
   const leaders=ranked.filter(g=>g.items.length===ranked[0].items.length);
   return {ranked,total,leaders,excluded:results.length-total,days:results.find(r=>r.days)?.days||[]};
 }
 function render(box,report,topic,jump,onPair){
   const {ranked,total,leaders,excluded}=report;
   const el=makeElement;
   box.replaceChildren();
   box.classList.toggle("syn-rich",total>1);
   if(!total){box.append(el("p","","文化体験の記録です。伝承の占断や総合助言は含みません。"));return}
   const [top,other]=ranked, title=g=>THEMES[g.key].label;
   const act=k=>actions[topic]?.[order.indexOf(k)]||THEMES[k].action;
   const note=excluded?"文化体験"+excluded+"件は集計から除きました。":"";
   if(total===1){
     box.append(el("h3","",title(top)),el("p","",THEMES[top.key].text),el("p","","試してみること　"+act(top.key)));
     if(note)box.append(el("small","",note));
     onPair("");
     return;
   }
   const head=el("div","syn-head");
   head.append(el("span","","総合鑑定　／　"+total+"件"),el("small","",["これからの自分","恋愛・人間関係","仕事・学び","変化・新しい挑戦"][["general","love","work","change"].indexOf(topic)]));
   const count=top.items.length;
   const overview=!other?"すべての占いが「"+title(top)+"」で重なりました。":
     count===1?"今回は"+total+"件がそれぞれ別の方向を示しています。一つに決めず、両立する方法を探ってみましょう。":
     leaders.length>1?leaders.length+"つのテーマが各"+count+"件で並んでいます。":
     total+"件のうち"+count+"件が「"+title(top)+"」を示しました。"+(top.lenses.size>1?[...top.lenses].join("・")+"の異なる視点で重なっています。":"");
   const heading=el("h3","syn-title");
   const synthesis=el("div","syn-reading");
   const chart=el("div","syn-chart");
   const choices=el("div","syn-choices");
   const selectors=[];
   let selected=[0,1];
   const name=g=>title(g)+"（"+g.items.length+"件）";
   if(ranked.length>2){
     for(let j=0;j<2;j++){
       const label=el("label","",j?"もう一つ":"中心テーマ");
       const select=el("select");
       ranked.forEach((g,i)=>select.add(new Option(name(g),String(i))));
       select.onchange=()=>{
         const next=Number(select.value);
         if(selected[1-j]===next)selected[1-j]=selected[j];
         selected[j]=next;
         refresh();
       };
       selectors.push(select);label.append(select);choices.append(label);
     }
   }
   const details=el("details","syn-more");
   details.append(el("summary","","全"+total+"件の内訳と鑑定の根拠を見る"),chart,el("p","syn-foot","各占いの中心テーマを1件ずつ集計します。同数なら視点の種類が多い順、次に占いの表示順で並べます。件数は未来が当たる確率を表すものではありません。"+note));
   for(const g of ranked){
     const block=el("div","syn-cluster");
     const bar=el("div","syn-meter"),fill=el("span");
     fill.style.width=(100*g.items.length/total)+"%";
     bar.append(fill);
     block.append(el("strong","",name(g)),bar);
     for(const item of g.items){
       const link=el("button","syn-link");
       link.type="button";
       link.append(el("small","",item.perspective+" ／ "+item.method),el("span","",item.title+" ↗"));
       link.onclick=()=>jump(item.index);
       block.append(link);
     }
     chart.append(block);
   }
   function refresh(){
     selectors.forEach((s,i)=>s.value=String(selected[i]));
     const [a,b]=selected.map(i=>ranked[i]);
     heading.textContent=topics[topic][order.indexOf(a.key)];
     const text=b?combine(a.key,b.key):THEMES[a.key].text;
     const pointer=g=>g.items[0].method;
     let reading="";
     if(b){
       const fixed=[a,b].find(g=>g.lenses.has("持ち味"));
       const situational=[a,b].find(g=>g!==fixed&&["引いた象徴","時期と流れ","観察と実感"].some(x=>g.lenses.has(x)));
       if(fixed&&situational){
         const one=fixed.items.find(x=>x.perspective==="持ち味");
         const two=situational.items.find(x=>x.perspective!=="持ち味");
         reading=one.method+"が伝える持ち味は「"+title(fixed)+"」こと。"+two.method+"からは、今回は「"+title(situational)+"」という別の視点が得られます。";
       }else if(a.items.length===1&&b.items.length===1){
         reading=pointer(a)+"の「"+title(a)+"」と、"+pointer(b)+"の「"+title(b)+"」を一緒に読むと、次の方法が考えられます。";
       }
     }
     synthesis.replaceChildren();
     const clues=el("div","syn-clues");
     for(const g of [a,b].filter(Boolean)){
       const clue=el("div","syn-clue");
       const first=g.items[0],second=g.items.find(x=>x.perspective!==first.perspective)||g.items[1];
       clue.append(el("strong","",name(g)));
       for(const item of [first,second].filter(Boolean))clue.append(el("p","",item.method+"　"+item.title));
       if(g.items.length>2)clue.append(el("small","","ほか"+(g.items.length-2)+"件"));
       clues.append(clue);
     }
     synthesis.append(clues);
     if(reading)synthesis.append(el("p","syn-context",reading));
     synthesis.append(el("p","syn-bridge",text));
     const plan=el("div","syn-plan");
     function step(title,body){
       const line=el("div","");
       line.append(el("strong","",title),el("span","",body));plan.append(line);
     }
     step("最初の一歩",act(a.key));
     if(b)step("次に試すこと",act(b.key));
     step("振り返り",checks[order.indexOf((b||a).key)]);
     synthesis.append(plan);
     if(report.days.length){
       const aligned=report.days.filter(d=>d.key===a.key||d.key===b?.key);
       if(aligned.length){
         const timing=el("details","syn-more syn-timing");
         timing.append(el("summary","","7日間でテーマが重なる日（"+aligned.length+"日）"),
           el("p","syn-foot","数秘術の個人日と、選んだテーマが一致する日です。行動を試す日の候補としてお使いください。"));
         for(const d of aligned){
           const line=el("p","syn-day");
           line.append(el("strong","",d.iso+"　個人日 "+d.day+"・"+d.word),el("span","",THEMES[d.key].label+"　／　"+act(d.key)));
           timing.append(line);
         }
         synthesis.append(timing);
       }
     }
     const signal=[a,b].filter(Boolean).map(g=>name(g)+"　"+g.items.map(it=>it.method).join("・")).join("\n");
     onPair("今回読み合わせるテーマ\n"+signal+"\n参考にしたい視点　"+text);
   }
   box.append(head,heading,el("p","syn-overview",overview));
   if(selectors.length)box.append(choices);
   synthesis.setAttribute("aria-live","polite");
   box.append(synthesis,details);
   refresh();
 }
 return {analyze,combine,render,lens,order,topics};
})();
if(typeof module!=="undefined")module.exports=OrbitSynthesis;
