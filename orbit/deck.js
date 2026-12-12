"use strict";
// ルノルマンとルーンの展開画面。タロット（tarot.js）と同じ見た目の部品（tc-*）を使う。
window.orbitDeck=(()=>{
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
 const YN={Y:"はい寄り",N:"いいえ寄り","?":"どちらとも言えない（条件次第）"};
 const topicOrder=topic=>(topic==="work"?[["仕事","work"],["金運","money"],["恋愛","love"]]:[["恋愛","love"],["仕事","work"],["金運","money"]]);
 function topics(d,topic){
   const list=el("dl","tc-topics");
   for(const [label,key] of topicOrder(topic))list.append(el("dt","",label),el("dd","",d[key]));
   return list;
 }
 function image(src,cls){
   const img=el("img",cls);
   img.src=src;img.alt="";img.decoding="async";img.draggable=false;
   img.onerror=()=>img.remove();
   return img;
 }

 /* ---------- ルノルマン ---------- */
 const LD=()=>window.ORBIT_LENORMAND_DATA.cards;
 const SUIT={ハート:"♥",ダイヤ:"♦",スペード:"♠",クラブ:"♣"};
 const inset=s=>{const [suit,rank]=s.split("の");return rank+SUIT[suit]};
 const len={
   id:"len",kicker:"◇　LENORMAND",count:36,ratio:1.5,gallery:"36枚のカード事典を開く",
   name:n=>(n+1)+" "+LD()[n].name,
   face(n){
     const d=LD()[n],box=el("span","ln-face"),mark=inset(d.inset);
     box.append(image("art/lenormand/"+String(n+1).padStart(2,"0")+".webp"),el("b","ln-inset"+("♥♦".includes(mark.slice(-1))?" ln-red":""),mark),el("i","ln-label",(n+1)+" "+d.name));
     return box;
   },
   back(){const box=el("span","ln-face ln-back");box.append(image("art/lenormand/back.webp"));return box},
   header:n=>"No."+(n+1)+"　"+LD()[n].en+"　／　トランプ "+LD()[n].inset,
   parts(n,rev,topic){
     const d=LD()[n];
     return [el("strong","tc-kw","キーワード　"+d.kw),el("p","",d.meaning),topics(d,topic),
       el("p","tc-action","今日の一歩　"+d.action+"。"),el("p","tc-yn","Yes / No の傾向　"+YN[d.yn]),
       el("small","tc-corr","人物・時期の目安　"+d.note+"　／　トランプ "+d.inset)];
   },
   combo:(a,b)=>LD()[a].name+"＋"+LD()[b].name+"　「"+LD()[b].mod+LD()[a].noun+"」"
 };
 // 札ごとの組み合わせ・位置の補足
 len.extra=(result,i)=>{
   const out=[],cards=result.cards,n=cards[i].n;
   if(result.layout==="gt"){
     const house=LD()[i];
     out.push(el("p","tc-hint","この位置は「"+(i+1)+" "+house.name+"の家」。テーマ「"+house.kw+"」の場面に、"+LD()[n].name+"の意味が重なります。"));
     const near=neighbors(i).map(j=>cards[j].n);
     out.push(el("p","ln-combo","周りの札　"+near.map(m=>LD()[m].name).join("・")));
     return out;
   }
   const pair=[];
   if(result.layout==="9"){
     const r=Math.floor(i/3),c=i%3;
     if(c<2)pair.push(len.combo(n,cards[i+1].n));
     if(r<2)pair.push(len.combo(n,cards[i+3].n));
   }else{
     if(i>0)pair.push(len.combo(cards[i-1].n,n));
     if(i<cards.length-1)pair.push(len.combo(n,cards[i+1].n));
   }
   if(pair.length)out.push(el("p","ln-combo","組み合わせ　"+pair.join("　／　")));
   return out;
 };
 function neighbors(i){
   // グラン・タブロー（8×4＋4）での上下左右斜めの位置
   const pos=k=>k<32?[Math.floor(k/8),k%8]:[4,k-32+2];
   const [r,c]=pos(i),res=[];
   for(let k=0;k<36;k++){if(k===i)continue;const [r2,c2]=pos(k);if(Math.abs(r-r2)<=1&&Math.abs(c-c2)<=1)res.push(k)}
   return res;
 }
 len.summary=(result,select)=>{
   const cards=result.cards,d=LD(),lines=[],count={Y:0,N:0,"?":0};
   cards.forEach(c=>count[d[c.n].yn]++);
   const people=cards.filter(c=>c.n===27||c.n===28);
   if(result.layout==="gt"){
     const sig=cards.findIndex(c=>c.n===result.sig);
     const at=k=>k<32?[Math.floor(k/8),k%8]:[4,k-32+2];
     const [r,c]=at(sig);
     const find=(dr,dc)=>cards.findIndex((x,k)=>{const [a,b]=at(k);return a===r+dr&&b===c+dc});
     lines.push("主役の札「"+d[result.sig].name+"」は"+(sig+1)+"番目、「"+d[sig].name+"の家」（"+d[sig].kw+"）にあります。今のあなたの関心の中心です。");
     const dirs=[["左（過去・背景）",0,-1],["右（これから）",0,1],["上（意識していること）",-1,0],["下（足元・土台）",1,0]];
     for(const [label,dr,dc] of dirs){const k=find(dr,dc);if(k>=0)lines.push(label+"　"+d[cards[k].n].name+"："+d[cards[k].n].kw)}
     const key={love:[23,"ハート"],work:[34,"錨"],general:[30,"太陽"],change:[16,"コウノトリ"]}[result.topic]||[30,"太陽"];
     const kp=cards.findIndex(x=>x.n===key[0]);
     const dist=Math.max(Math.abs(at(kp)[0]-r),Math.abs(at(kp)[1]-c));
     lines.push("相談テーマの札「"+key[1]+"」は「"+d[kp].name+"の家」（"+d[kp].kw+"）。主役から"+(dist<=1?"すぐ近く":dist<=3?"中くらいの距離":"遠く")+"にあり、"+(dist<=1?"今まさに動いているテーマです。":dist<=3?"準備しだいで近づけるテーマです。":"まだ時間のかかるテーマです。"));
     lines.push("最後の4枚（運命の札）　"+cards.slice(32).map(x=>d[x.n].name).join("・")+"。全体の行き先を示します。");
   }else{
     const mid=result.focus;
     lines.push("中心の札は「"+d[cards[mid].n].name+"」（"+d[cards[mid].n].kw+"）。展開全体の主題です。");
     if(result.layout==="9"){
       lines.push("四隅の札　"+[0,2,6,8].map(k=>d[cards[k].n].name).join("・")+"。状況を外から囲む枠組みです。");
       lines.push("対角線　"+[0,4,8].map(k=>d[cards[k].n].name).join("→")+"、"+[6,4,2].map(k=>d[cards[k].n].name).join("→")+"。");
     }else if(cards.length>=3){
       const chain=[];
       for(let k=0;k<cards.length-1;k++)chain.push("「"+d[cards[k+1].n].mod+d[cards[k].n].noun+"」");
       lines.push("左から順に読むと　"+chain.join(" → ")+"。");
       if(cards.length===5)lines.push("両端の札（"+d[cards[0].n].name+"と"+d[cards[4].n].name+"）は、物語の始まりと結末を映し合います。");
     }else lines.push("二枚を合わせると　"+len.combo(cards[0].n,cards[1].n)+"。");
   }
   lines.push("前向きな札 "+count.Y+"枚・注意の札 "+count.N+"枚・どちらとも言えない札 "+count["?"]+"枚。"+(count.Y>count.N?"全体としては追い風です。":count.N>count.Y?"慎重さが求められる流れです。":"吉凶は拮抗しています。どちらに傾けるかはあなたの行動しだい。"));
   if(people.length&&result.layout!=="gt")lines.push("人物札（"+people.map(c=>d[c.n].name).join("・")+"）が出ています。特定の人の関わりが鍵です。");
   return {count:"札 "+cards.length+"枚　／　前向き "+count.Y+"・注意 "+count.N+"・中立 "+count["?"],lines};
 };

 /* ---------- ルーン ---------- */
 const RD=()=>window.ORBIT_RUNE_DATA.runes;
 // エルダー・フサルクの字形（10×16の枠に描く線）。フォントに頼らず確実に表示する
 const GLYPH=[
  "3,0 3,16|3,5 8,1|3,9 8,5","2,16 2,0 8,5 8,16","3,0 3,16|3,4 7,8 3,12","3,0 3,16|3,1 8,5|3,6 8,10",
  "3,16 3,0 8,4 3,8 8,16","7,3 3,8 7,13","2,2 8,14|8,2 2,14","3,16 3,0 8,4 3,8",
  "2,0 2,16|8,0 8,16|2,5 8,11","5,0 5,16|2,5 8,11","5,0 5,16","4,2 1,5.5 4,9|6,7 9,10.5 6,14",
  "5,0 5,16|5,0 8,3|5,16 2,13","2,0 2,16|2,1 6,5 9,2|2,15 6,11 9,14","5,0 5,16|5,8 1,3|5,8 9,3","7,1 3,6 7,10 3,15",
  "5,0 5,16|1,5 5,0 9,5","2,0 2,16 8,4 2,8 8,12 2,16","2,16 2,0 5,4 8,0 8,16","2,16 2,0 8,7|8,16 8,0 2,7",
  "3,16 3,0 8,5","5,3 9,8 5,13 1,8 5,3","1,2 1,14 9,2 9,14 1,2","1,15 8.5,6 5,1 1.5,6 9,15"
 ];
 const AETT=[["フレイのアット","物質的な豊かさと始まり"],["ハガルのアット","試練と、避けられない変化"],["テュールのアット","人とのつながりと精神"]];
 function glyph(n){
   const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
   svg.setAttribute("viewBox","-3 -3 16 22");svg.setAttribute("class","rn-glyph");svg.setAttribute("aria-hidden","true");
   for(const line of GLYPH[n].split("|")){const p=document.createElementNS(ns,"polyline");p.setAttribute("points",line);svg.append(p)}
   return svg;
 }
 const rune={
   id:"rune",kicker:"ᚱ　RUNES",count:24,ratio:1.16,gallery:"24文字のルーン事典を開く",
   name:n=>RD()[n].glyph+" "+RD()[n].name,
   face(n){const box=el("span","rn-face");box.append(image("art/rune/stone.webp"),glyph(n));return box},
   back(){const box=el("span","rn-face rn-back");box.append(image("art/rune/stone.webp"));return box},
   header:n=>AETT[Math.floor(n/8)][0]+" 第"+(n%8+1)+"文字",
   parts(n,rev,topic){
     const d=RD()[n],down=rev&&!d.sym;
     const out=[el("strong","tc-kw","キーワード　"+(down?d.kwDown:d.kwUp)),el("p","",down?d.down:d.up)];
     if(down)out.push(el("p","tc-hint","逆位置（メルカナ）の場合も、下のテーマ別の読みは裏返して受け取ってください。"));
     out.push(topics(d,topic),el("p","tc-action","今日の一歩　"+d.action+"。"),
       el("p","tc-yn","Yes / No の傾向　"+YN[down?{Y:"?","?":"N",N:"N"}[d.yn]:d.yn]));
     if(d.sym)out.push(el("p","tc-other","この文字は上下対称で、逆位置がありません。"));
     else out.push(el("p","tc-other",(down?"正位置":"逆位置")+"の場合　"+(down?d.up:d.down)));
     out.push(el("small","tc-corr",AETT[Math.floor(n/8)][0]+"（"+AETT[Math.floor(n/8)][1]+"）"));
     return out;
   }
 };
 rune.extra=()=>[];
 rune.summary=(result)=>{
   const cards=result.cards,d=RD(),aett=[0,0,0],lines=[];
   let rev=0,sym=0,yes=0,no=0;
   for(const c of cards){
     aett[Math.floor(c.n/8)]++;
     if(c.rev)rev++;
     if(d[c.n].sym)sym++;
     const yn=c.rev?{Y:"?","?":"N",N:"N"}[d[c.n].yn]:d[c.n].yn;
     if(yn==="Y")yes++;if(yn==="N")no++;
   }
   const top=aett.indexOf(Math.max(...aett));
   if(aett[top]*2>cards.length)lines.push(AETT[top][0]+"の文字が多く出ました。テーマは「"+AETT[top][1]+"」です。");
   else lines.push("三つのアットから偏りなく出ています。物事を多方面から見られる時です。");
   if(cards.some(c=>c.n===10)||cards.some(c=>c.n===8))lines.push("ハガラズやイサなど、流れを止める文字があります。急がず、状況が動くのを待つ場面もありそうです。");
   if(rev)lines.push("逆位置（メルカナ）の文字が"+rev+"つ。そのテーマの力が滞りやすいところを示します。");
   if(sym)lines.push("上下対称の文字が"+sym+"つ。向きに左右されない、はっきりしたメッセージです。");
   lines.push("全体の鍵は「"+cards[result.focus].role+"」の"+d[cards[result.focus].n].glyph+" "+d[cards[result.focus].n].name+"です。");
   lines.push(yes>no?"全体としては前向きな答えです。":no>yes?"今は慎重に。答えを急がないほうがよさそうです。":"答えはまだ決まっていません。あなたの選択しだいです。");
   return {count:"フレイ "+aett[0]+"・ハガル "+aett[1]+"・テュール "+aett[2]+"　／　逆位置 "+rev+"　／　対称 "+sym,lines};
 };

 /* ---------- 共通の展開画面 ---------- */
 const DEFS={len,rune};
 const LAYOUT={
   "len:9":{cols:3,cells:i=>[Math.floor(i/3)*2+1,i%3+1]},
   "len:gt":{cols:8,cells:i=>i<32?[Math.floor(i/8)*2+1,i%8+1]:[9,i-32+3]},
   "rune:5":{cols:3,cells:i=>[[3,2],[3,1],[3,3],[5,2],[1,2]][i]},
   "rune:9":{cols:3,cells:i=>[Math.floor(i/3)*2+1,i%3+1]}
 };
 function gallery(def,topic){
   const fold=el("details","tc-gallery"),grid=el("div","tc-gal deck-gal-"+def.id),note=el("article","tc-note tc-gnote");
   fold.append(el("summary","",def.gallery));
   fold.ontoggle=()=>{
     if(!fold.open||grid.childElementCount)return;
     for(let n=0;n<def.count;n++){
       const b=el("button","tc-thumb");
       b.type="button";
       const pic=def.face(n);
       b.append(pic,el("span","",def.name(n)));
       pic.querySelector("img")?.setAttribute("loading","lazy");
       b.onclick=()=>{
         grid.querySelectorAll("[aria-pressed=true]").forEach(x=>x.setAttribute("aria-pressed","false"));
         b.setAttribute("aria-pressed","true");
         const art=el("div","tc-gart");art.append(def.face(n));
         const parts=def.parts(n,false,topic);
         note.replaceChildren(art,el("small","",def.header(n)),el("h3","",def.name(n)),...parts);
         if(def.id==="rune"&&!RD()[n].sym)note.append(el("h4","","逆位置（メルカナ）"),el("p","",RD()[n].down));
         note.classList.add("tc-active");
         note.scrollIntoView({block:"nearest",behavior:"smooth"});
       };
       grid.append(b);
     }
   };
   fold.append(grid,note);
   return fold;
 }
 function mount(root,result){
   root.dealObserver?.disconnect();
   root.resizeObserver?.disconnect();
   root.classList.remove("tc-wait","tc-deal");
   root.replaceChildren();
   root.hidden=!result;
   if(!result)return;
   const def=DEFS[result.deck],cards=result.cards,multi=cards.length>1,lay=LAYOUT[def.id+":"+result.layout];
   const revLabel=c=>def.id==="rune"&&!RD()[c.n].sym?(c.rev?"（逆）":"（正）"):"";
   const status=el("p","tc-status"),row=el("div",lay?"tc-board deck-board deck-"+def.id+"-"+result.layout:"tc-row deck-row deck-row-"+cards.length),notes=el("div","tc-notes"),sum=el("div","tc-sumbox");
   const all=el("button","tc-all",def.id==="rune"?"すべて返す":"すべてめくる");
   all.type="button";
   status.setAttribute("aria-live","polite");
   root.append(el("div","tc-kicker",def.kicker+"　/　"+result.spreadName),status,row,all,sum,notes,gallery(def,result.topic));
   let active=cards.findIndex(c=>c.open);
   const entries=cards.map((c,i)=>{
     const button=el("button","tc-card deck-card-"+def.id),face=el("span","tc-face"),name=el("span","tc-name"),back=el("span"),front=el("span");
     button.type="button";
     button.title=c.role;
     button.style.setProperty("--i",lay?i*(cards.length>12?.08:.45):i);
     face.classList.toggle("tc-rev",!!c.rev);
     back.append(def.back());front.append(def.face(c.n));
     face.append(back,front);
     button.append(el("span","tc-role",lay?String(i+1):c.role),face,name);
     if(lay){const [r,col]=lay.cells(i);button.style.gridArea=r+" / "+col+" / span 2"}
     if(result.layout==="gt"&&c.n===result.sig)button.classList.add("deck-sig");
     row.append(button);
     const panel=el("article","tc-note");
     panel.append(el("small","",(multi?(i+1)+". "+c.role+"　／　":"")+def.header(c.n)),el("h3","",def.name(c.n)+revLabel(c)));
     if(c.hint&&result.layout!=="gt")panel.append(el("p","tc-hint","この位置が示すもの　"+c.hint));
     panel.append(...def.extra(result,i),...def.parts(c.n,c.rev,result.topic));
     notes.append(panel);
     button.onclick=()=>{c.open=true;active=i;refresh()};
     return {button,name,panel};
   });
   if(lay){
     row.style.gridTemplateColumns="repeat("+lay.cols+",1fr)";
     const fit=()=>{row.style.gridAutoRows=(row.clientWidth/lay.cols*.9*def.ratio/2)+"px"};
     fit();
     if("ResizeObserver" in window){root.resizeObserver=new ResizeObserver(fit);root.resizeObserver.observe(row)}
   }
   function select(i){cards[i].open=true;active=i;refresh();entries[i].panel.scrollIntoView({block:"nearest",behavior:"smooth"})}
   function refresh(){
     const count=cards.filter(c=>c.open).length,done=count===cards.length;
     status.textContent=done?(multi?(def.id==="rune"?"石":"札")+"を選ぶと、下の解説が切り替わります":"あなたへのメッセージ"):(def.id==="rune"?"好きな石を押して返してください　":"好きな札を押してめくってください　")+count+" / "+cards.length;
     all.hidden=!multi||done;
     entries.forEach(({button,name,panel},i)=>{
       const c=cards[i],label=c.open?def.name(c.n)+revLabel(c):(def.id==="rune"?"返す":"めくる");
       button.classList.toggle("tc-open",!!c.open);
       button.setAttribute("aria-pressed",String(active===i));
       button.setAttribute("aria-label",(lay?(i+1)+" "+c.role+" ":"")+label);
       name.textContent=label;
       panel.classList.toggle("tc-active",active===i);
     });
     if(done&&multi&&!sum.childElementCount){
       const s=def.summary(result,select),box=el("section","tc-summary"),list=el("ol","tc-list");
       box.append(el("h3","","展開全体の読み方"),el("p","tc-count",s.count),...s.lines.map(t=>el("p","",t)));
       cards.forEach((c,i)=>{const li=el("li"),b=el("button","",c.role+"　"+def.name(c.n)+revLabel(c));b.type="button";b.onclick=()=>select(i);li.append(b);list.append(li)});
       box.append(list);
       sum.append(box);
     }
   }
   all.onclick=()=>{active=cards.findIndex(c=>!c.open);cards.forEach(c=>c.open=true);refresh();entries[active].button.focus({preventScroll:true})};
   refresh();
   if(active<0&&"IntersectionObserver" in window&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
     root.classList.add("tc-wait");
     const observer=new IntersectionObserver(([entry])=>{if(entry.isIntersecting&&row.isConnected){root.classList.replace("tc-wait","tc-deal");observer.disconnect()}},{threshold:0.1});
     root.dealObserver=observer;
     observer.observe(row);
   }
 }
 return {mount,GLYPH};
})();
