(() => {
"use strict";
const $=id=>document.getElementById(id);
const modal=$("studio"), body=$("studio-body");
const el=(tag,text,cls)=>makeElement(tag,cls||"",text);
function button(text,fn){
 const b=el("button",text); b.type="button"; b.onclick=fn; return b;
}
function field(label,input){
 const l=el("label",label); l.append(input); return l;
}
function pick(names){
 const s=el("select");
 names.forEach((name,i)=>s.add(new Option(name,i)));
 return s;
}
const key="orbit.diary.1";
function load(k,fallback){
 try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}
}
function store(k,v){
 try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}
}
const guides=[
 ["☽","月詠 ルナ","気持ちに寄り添う",t=>"「"+t.label+"」という言葉を、今の気持ちに重ねてみて。無理のないところからで大丈夫です。"+t.text],
 ["✧","星読み ソラ","次の行動を提案",t=>"目標は「"+t.label+"」。まずはこれを試しましょう。"+t.action+" 終わったら、変わったことを一つ記録してみてください。"],
 ["◈","賢者 リン","問いかけで整理",t=>"「"+t.label+"」と聞いて、どんな場面が浮かびますか。"+t.text+" その選択で大切にしたいものは何でしょう。"]
];
let guide=Number(load("orbit.guide",0))||0;
if(!guides[guide])guide=0;
let current, installEvent, speechId=0;
const speech=window.speechSynthesis;
function stop(){
 speechId++;
 speech?.cancel();
 document.querySelectorAll(".voice19").forEach(b=>b.textContent="読み上げ");
}
function controls(title,read,theme){
 const row=el("div","","actions19"), msg=el("small"), memo=el("textarea");
 memo.placeholder="ひとことメモ（任意）"; memo.maxLength=500;memo.rows=2;
 memo.setAttribute("aria-label","日記のメモ");
 const speak=button("読み上げ",()=>{
   if(!speech || !window.SpeechSynthesisUtterance){msg.textContent="この環境では読み上げを利用できません。";return}
   const playing=speak.textContent==="停止";
   stop(); if(playing)return;
   const local=speech.getVoices().find(v=>v.localService&&v.lang.startsWith("ja"));
   if(!local&&!confirm("端末内の日本語音声が見つかりません。標準音声では鑑定文が音声サービスに送られる場合があります。読み上げますか？"))return;
   window.orbitMusic?.pause?.();
   const id=speechId, chunks=read().match(/[^。！？\n]{1,110}[。！？]?/gu)||[];
   speak.textContent="停止"; msg.textContent="";
   function next(){
     if(id!==speechId)return;
     if(!chunks.length){speak.textContent="読み上げ";return}
     const u=new SpeechSynthesisUtterance(chunks.shift());
     u.lang="ja-JP";u.rate=.95;
     if(local)u.voice=local;
     u.onend=next;u.onerror=()=>{if(id===speechId){stop();msg.textContent="日本語の音声設定をご確認ください。"}};
     speech.speak(u);
   }
   next();
 });
 speak.className="voice19";
 const save=button("日記に保存",()=>{
   const items=load(key,[]);
   const stamp=japanNow();
   const item={title,theme,date:stamp.date+" "+stamp.time,text:read(),memo:memo.value};
   if(items.length>=100){msg.textContent="日記は100件までです。不要な記録を削除してください。";return}
   if(store(key,[item,...items])){msg.textContent="このブラウザに保存しました。";save.disabled=true}
   else msg.textContent="保存できません。ブラウザの保存設定や空き容量をご確認ください。";
 });
 memo.oninput=()=>save.disabled=false;
 const detail=el("details");detail.append(el("summary","日記に記録"),el("small","鑑定の要約とメモをこのブラウザに保存します。共有端末ではご注意ください。"),memo,save);
 msg.setAttribute("role","status");
 const song=themeButton(theme);
 if(song)row.append(song);
 row.append(speak,detail,msg);
 return row;
}
function themeButton(theme){
 const track=window.orbitSongs?.find(t=>t[3]===theme);
 if(!track)return null;
 const b=button("♫　"+track[1]+"　›",()=>{stop();window.orbitMusic.recommend(theme)});
 b.className="theme-track";
 b.title=track[4];return b;
}
function journal(){
 body.replaceChildren();
 const items=load(key,[]);
 if(!items.length){body.append(el("p","まだ記録がありません。鑑定後に「日記に記録」を開いて保存できます。"));return}
 const search=el("input"), month=el("select"), star=el("input"), result=el("div"), stat=el("div","","diary-stat");
 search.type="search";search.placeholder="タイトル・鑑定文・メモから検索";
 search.setAttribute("aria-label","日記を検索");
 month.setAttribute("aria-label","記録した月");
 month.add(new Option("すべての月",""));
 for(const m of new Set(items.map(i=>i.date.slice(0,7)).sort().reverse()))month.add(new Option(m,m));
 star.type="checkbox";
 body.append(search,month,field("★ お気に入りだけ",star),stat,result);
 const records=items.map((item,i)=>{
   const d=el("details"),status=el("small"),memo=el("textarea"),head=el("summary");
   memo.value=item.memo;memo.maxLength=500;
   const favorite=button("",()=>edit("star"));
   function refresh(){
     head.textContent=(item.star?"★ ":"")+item.date+"　"+item.title;
     favorite.textContent=item.star?"★ お気に入り解除":"☆ お気に入り";
     favorite.setAttribute("aria-pressed",String(!!item.star));
   }
   function edit(op){
     if(op==="delete"&&!confirm("この記録を削除しますか？"))return;
     if(JSON.stringify(load(key,[]))!==JSON.stringify(items)){
       status.textContent="別の画面で日記が更新されました。開き直してください。";return;
     }
     const updated=items.slice();
     if(op==="delete")updated.splice(i,1);
     else updated[i]=op==="star"?{...item,star:!item.star}:{...item,memo:memo.value};
     if(!store(key,updated)){status.textContent="保存できませんでした。";return}
     if(op==="delete"){journal();return}
     Object.assign(item,updated[i]);refresh();filter();
     status.textContent="更新しました。";
   }
   refresh();
   d.append(head,el("p",item.text));
   const song=themeButton(item.theme);
   if(song)d.append(song);
   d.append(field("メモ",memo),favorite,button("更新",()=>edit("update")),button("削除",()=>edit("delete")),status);
   result.append(d);
   return d;
 });
 function filter(){
   const term=search.value.trim().normalize("NFKC").toLowerCase();
   const counts=new Map();let count=0;
   items.forEach((item,i)=>{
     const matches=item.date.startsWith(month.value)&&(!star.checked||item.star)
       && [item.title,item.text,item.memo,item.date,THEMES[item.theme]?.label].join(" ").normalize("NFKC").toLowerCase().includes(term);
     records[i].hidden=!matches;
     if(!matches)return;
     count++;
     if(THEMES[item.theme])counts.set(item.theme,(counts.get(item.theme)||0)+1);
   });
   stat.replaceChildren(el("strong",count+" 件表示　／　保存 "+items.length+" 件（上限100件）"));
   if(counts.size){
     stat.append(el("p","記録したテーマの上位3つ"));
     for(const [k,n] of [...counts].sort((a,b)=>b[1]-a[1]).slice(0,3)){
       const line=el("div",THEMES[k].label+"　"+n+"件");
       line.style.setProperty("--share",n/count*100+"%");stat.append(line);
     }
   }else if(!count)stat.append(el("p","条件に合う日記はありません。"));
 }
 search.oninput=month.onchange=star.onchange=filter;
 filter();
}
function daily(){
 const today=japanNow().date;
 const face=el("img"); face.src="art/tarot/78.webp";face.alt="守護カードの裏面";
 const draw=button("今日の一枚をめくる",()=>{
   if(today!==japanNow().date){body.replaceChildren();daily();return}
   let n=load("orbit.guard",null);
   if(n?.date!==today || !Number.isInteger(n.card)||n.card<0||n.card>=78){
     n={date:today,card:randomInt(78)};
     if(!store("orbit.guard",n))body.append(el("small","このブラウザではカードを保存できません。"));
   }
   const c=n.card, name=orbitTarot.nameOf(c), m=orbitTarot.meaning(c);
   face.src="art/tarot/"+String(c).padStart(2,"0")+".webp";face.alt=name;
   draw.remove(); effect();
   const text=m.up+"。\n今日の一歩　"+m.action+"。";
   body.append(el("h3",name+"　／　"+m.d.kwUp),el("p",text),controls("守護カード・"+name,()=>today+"　"+name+"。"+text,spread(1,false,()=>c).cards[0].theme));
 });
 face.className="guard19";
 body.append(el("p",today+"　日本時間の午前0時に更新。全78枚から正位置で1枚、同じブラウザでは今日いっぱい同じ札です。"),face,draw);
}
function birth(value=""){
 const input=el("input");input.type="date";input.min="1900-01-01";input.max=japanNow().date;
 input.value=value;input.required=true;return input;
}
function formFor(fields,label,compute){
 const f=el("form"),out=el("div"),run=el("button",label);
 f.append(...fields,run);body.append(f,out);
 f.oninput=()=>{stop();out.replaceChildren()};
 f.onsubmit=e=>{
   e.preventDefault();stop();out.replaceChildren();
   try{compute(out)}catch(err){out.textContent=err.message}
 };
}
const pad=n=>String(n).padStart(2,"0");
const words="出発 協力 表現 整備 変化 愛情 内省 実行 完結".split(" ");
function year(){
 const dob=birth($("birth").value), target=el("input");
 target.type="number";target.min=1900;target.max=2100;target.required=true;
 target.value=japanNow().date.slice(0,4);
 formFor([field("生年月日",dob),field("占う年",target)],"12か月の運勢を見る",out=>{
   const person=parseBirth(dob.value),y=Number(target.value);
   if(y<person.year)throw Error("生まれた年以降を選んでください。");
   const summary=el("p"),months=el("div","","months19"),grid=el("div","","days19"),note=el("div"),heading=el("h3");
   const first=cycle(person,y+"-01-01");
   const title=y+"年　個人年 "+first.year+"・"+NUMBERS[first.year][0];
   out.append(el("h3",title),el("p","数秘術で誕生月・日と対象年を足して1〜9に縮約します。月、日の順に加えた数字が各日のテーマです。"),months,heading,summary,grid,note);
   function show(m,d){
     stop();
     const prefix=y+"-"+pad(m)+"-";
     const month=cycle(person,prefix+"01").month;
     heading.textContent=m+"月　"+words[month-1];
     summary.textContent=THEMES[NUMBERS[month][1]].text;
     Array.from(months.children).forEach((b,i)=>b.setAttribute("aria-pressed",i===m-1));
     grid.replaceChildren();
     for(const w of "日月火水木金土")grid.append(el("span",w));
     const start=new Date(Date.UTC(y,m-1,1)).getUTCDay();
     for(let i=0;i<start;i++)grid.append(el("span"));
     for(let day=1;day<=new Date(Date.UTC(y,m,0)).getUTCDate();day++){
       const date=prefix+pad(day),info=cycle(person,date);
       const b=button(day,()=>{
         stop();
         grid.querySelectorAll("button").forEach(v=>v.setAttribute("aria-pressed",v===b));
         const theme=THEMES[info.key];
         const line=date+"　個人日 "+info.day+"・"+info.word;
         const text=theme.text+"\n"+theme.action;
         note.replaceChildren(el("h3",line),el("p",text),controls(date+"・"+info.word,()=>title+"。"+line+"。"+text,info.key));
       });
       b.append(el("small",info.word));grid.append(b);
       if(day===d)b.click();
     }
   }
   for(let m=1;m<=12;m++){
     const n=cycle(person,y+"-"+pad(m)+"-01").month;
     const b=button(m+"月",()=>show(m,1));b.append(el("small",words[n-1]));months.append(b);
   }
   const [now,m,d]=japanNow().date.split("-").map(Number);
   show(y===now?m:1,y===now?d:1);
 });
}

function pair(){
 const a=birth($("birth").value),b=birth();
 formFor([field("あなたの生年月日",a),field("お相手の生年月日",b)],"恋愛と結婚の相性を見る",out=>{
   const elements=["火","地","風","水"],styles=["まず動く","形にして残す","対話を楽しむ","感情を分かち合う"];
   const [x,y]=[a,b].map(input=>{
     parseBirth(input.value);
     const num=numerology(input.value);
     const signAt=time=>Math.floor(skyEngine.SunPosition(new Date(input.value+"T"+time+"+09:00")).elon/30);
     const sign=signAt("12:00");
     return {...num,sign,e:sign%4,border:signAt("00:00")!==signAt("23:59:59")};
   });
   const lines=[];
   function section(title,text){out.append(el("h3",title),el("p",text));lines.push(title+"。"+text)}
   const desc=z=>signs[z.sign]+"座（"+elements[z.e]+"）・数秘 "+z.symbol+"　"+z.title;
   section("ふたりの持ち味","あなた　"+desc(x)+"\nお相手　"+desc(y));
   const same=x.e===y.e, parallel=x.theme===y.theme;
   section("恋愛　心の距離",same?"ふたりとも「"+styles[x.e]+"」ことに魅力を感じる組み合わせ。慣れた過ごし方に、相手がまだ知らない好きなことを一つ足してみて。":
     "あなたは「"+styles[x.e]+"」、相手は「"+styles[y.e]+"」ことで親しさを育てるタイプ。"+((x.e+y.e)%2===0?"それぞれの得意なことを組み合わせ、次のデートを一緒に考えてみて。":"すれ違ったら「今は聞いてほしい？ 一緒に考えたい？」と確かめてみて。"));
   const wishes=["自分で決めたいこと","安心できる暮らしの形","ゆっくり話せる時間","気持ちを受け止めてほしい場面"];
   section("結婚　暮らしの相談",parallel?"共通の鍵は「"+THEMES[x.theme].label+"」。似ているからこそ、暗黙の了解にしている家事や休日の過ごし方を一度書き出しましょう。":
     "あなたの「"+THEMES[x.theme].label+"」と相手の「"+THEMES[y.theme].label+"」を両立するには、共通の予定と個人で使う時間を分けて考えましょう。");
   section("ふたりへの提案",wishes[x.e]+(same?"":"と"+wishes[y.e])+"について、互いに一つずつ伝え合ってみましょう。");
   out.append(el("small","日本時間正午の太陽星座と数秘術を組み合わせた独自の読み方です。"+(x.border||y.border?"星座の切替日を含むため、出生時刻で結果が変わります。":"")+"相手の本心や将来を断定するものではありません。"),controls("ふたりの相性",()=>lines.join("\n"),"connect"));
 });
}
let audio;
function effect(shuffle=false){
 if(!load("orbit.fx",false))return;
 try{
   audio ||= new (window.AudioContext||window.webkitAudioContext)();
   audio.resume().catch(()=>{});
   const length=Math.floor(audio.sampleRate*.075), buffer=audio.createBuffer(1,length,audio.sampleRate);
   const samples=buffer.getChannelData(0);
   for(let i=0;i<length;i++)samples[i]=(Math.random()-.5)*.09*Math.sin(Math.PI*i/length);
   for(let i=0;i<(shuffle?6:1);i++){
     const source=audio.createBufferSource(),filter=audio.createBiquadFilter();
     source.buffer=buffer;filter.frequency.value=1800+i*170;
     source.connect(filter).connect(audio.destination);source.start(audio.currentTime+i*.085);
   }
 }catch{}
}
function settings(){
 const chooser=pick(guides.map(g=>g[0]+" "+g[1]+" ｜ "+g[2]));
 chooser.selectedIndex=guide;
 const sample=el("p",guides[guide][3](THEMES.begin));
 chooser.onchange=()=>{
   guide=chooser.selectedIndex; store("orbit.guide",guide);
   sample.textContent=guides[guide][3](THEMES.begin);current?.();
 };
 function check(label,key,defaultValue,apply){
   const input=el("input");input.type="checkbox";input.checked=load(key,defaultValue);
   input.onchange=()=>{store(key,input.checked);apply(input.checked)};
   return field(label,input);
 }
 const offline=el("small");
 body.append(field("鑑定にひとこと添える案内役",chooser),sample,
   check("カードの効果音","orbit.fx",false,on=>{if(on)effect(true)}),
   check("流れ星を表示","orbit.stars",true,on=>$("meteors").hidden=!on),
   el("small","端末の「視差効果を減らす」などの設定を優先します。BGMの自動選曲は画面上部の「♪ 音楽」から設定できます。"),
   el("h3","ホーム画面に追加"),offline);
 if(location.protocol==="file:"){
   const a=el("a","公開版を開く ↗"); a.href="https://moongate821.github.io/games/orbit/";
   body.append(a);offline.textContent="ホーム画面への追加は公開版でご利用ください。";return;
 }
 if(matchMedia("(display-mode: standalone)").matches||navigator.standalone)offline.textContent="ホーム画面から起動しています。";
 else{
   offline.textContent="iPhoneはSafariの共有から「ホーム画面に追加」、AndroidはChromeのメニューから「ホーム画面に追加」または「アプリをインストール」を選択してください。";
   if(installEvent)body.append(button("インストール",async e=>{
     await installEvent.prompt();installEvent=null;e.target.disabled=true;
   }));
 }
}
const tools={daily,year,pair,journal,settings};
document.querySelectorAll("[data-tool]").forEach(b=>b.onclick=()=>{
 stop();body.replaceChildren();$("studio-title").textContent=b.textContent;
 tools[b.dataset.tool]();modal.showModal();modal.scrollTop=0;
});
$("studio-close").onclick=()=>modal.close();
modal.addEventListener("close",()=>{stop();body.replaceChildren()});
$("meteors").hidden=!load("orbit.stars",true);
window.addEventListener("pagehide",stop);
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installEvent=e});
if("serviceWorker" in navigator && /^https?:$/.test(location.protocol))
 navigator.serviceWorker.register("./sw.js").catch(()=>{});
window.orbitPlus={effect,reading(results,ids,report,demo){
 stop();
 window.orbitMusic?.follow(ids.length===1?ids[0]:"all");
 const host=$("reading-tools");
 const first=report.ranked[0], title=$("result-title").textContent;
 current=()=>{
   const [icon,name,,say]=guides[guide];
   const intro=first?say(THEMES[first.key]):"文化体験の中で、気になった象徴を一つ選んでみましょう。";
   const text=()=>[title,intro,...report.ranked.map(g=>THEMES[g.key].label+"　"+g.items.map(i=>i.method).join("・")),...results.map(r=>r.method+"　"+(r.title||"")+"。"+(r.text||""))].join("\n");
   host.replaceChildren(el("strong",icon+"　"+name),el("p",intro),controls(title,text,first?.key));
 };
 current();
}};
})();