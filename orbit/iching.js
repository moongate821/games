"use strict";
// 易（三枚銭法・筮竹法）と梅花心易の卦の画面。本卦・之卦の図、爻ごとの爻辞、朱子の変爻の読み方、六十四卦の事典。
// 見た目はタロットと同じ部品（tc-*）を使う。
window.orbitIching=(()=>{
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
 const H=()=>window.ORBIT_ICHING_DATA.hex;
 const REF=n=>ORBIT_DATA.hex[n-1];
 const fullName=n=>HEXAGRAMS[n-1][0];
 const YN={Y:"はい寄り",N:"いいえ寄り","?":"どちらとも言えない（条件次第）"};
 const TRI={7:["乾","天","☰"],3:["兌","沢","☱"],5:["離","火","☲"],1:["震","雷","☳"],6:["巽","風","☴"],2:["坎","水","☵"],4:["艮","山","☶"],0:["坤","地","☷"]};
 const POS=["初","二","三","四","五","上"];
 const tri=(bits,from)=>TRI[+bits[from]+2*bits[from+1]+4*bits[from+2]];
 const triText=t=>t[2]+" "+t[0]+"（"+t[1]+"）";
 const lineName=(n,k)=>H()[n-1].yao[k].split("：")[0];
 const lineBody=(n,k)=>H()[n-1].yao[k].split("：").slice(1).join("：");
 const STATE={6:"老陰（陰が極まり、陽に変わる）",7:"少陽（変わらない陽）",8:"少陰（変わらない陰）",9:"老陽（陽が極まり、陰に変わる）"};

 function topics(d,topic){
   const order=topic==="work"?[["仕事","work"],["金運","money"],["恋愛","love"]]:[["恋愛","love"],["仕事","work"],["金運","money"]];
   const list=el("dl","tc-topics");
   for(const [label,key] of order)list.append(el("dt","",label),el("dd","",d[key]));
   return list;
 }
 // 卦の図。values は下から6つ（6・7・8・9）、bits だけのときは 7/8 とみなす。
 function figure(values,onPick,picked){
   const box=el("div","ic-hex");
   for(let k=5;k>=0;k--){
     const v=values[k],yang=v%2===1,moving=v===6||v===9;
     const line=el(onPick?"button":"span","ic-line "+(yang?"ic-yang":"ic-yin")+(moving?" ic-move":""));
     line.style.setProperty("--k",k);
     line.append(el("i"),el("i"));
     if(moving)line.append(el("b","ic-mark",v===9?"○":"×"));
     if(onPick){
       line.type="button";
       line.setAttribute("aria-label","下から"+(k+1)+"爻目"+(moving?"（変爻）":""));
       line.onclick=()=>onPick(k);
       if(picked===k)line.setAttribute("aria-pressed","true");
     }
     box.append(line);
   }
   return box;
 }
 const bitsValues=bits=>[...bits].map(b=>b==="1"?7:8);

 // 朱熹『易学啓蒙』の変爻の扱い。
 function rule(values,a,b){
   const moving=values.flatMap((v,k)=>v===6||v===9?[k]:[]);
   const still=[0,1,2,3,4,5].filter(k=>!moving.includes(k));
   switch(moving.length){
   case 0:return {moving,text:"変爻がないので、本卦の卦辞で読みます。",focus:[["gua",a]]};
   case 1:return {moving,text:"変爻が一つなので、本卦のその爻の爻辞で読みます。",focus:[["line",a,moving[0]]]};
   case 2:return {moving,text:"変爻が二つなので、本卦の二つの爻辞で読み、上の爻を主とします。",focus:[["line",a,moving[1]],["line",a,moving[0]]]};
   case 3:return {moving,text:"変爻が三つなので、本卦と之卦の卦辞で読み、本卦を主とします。",focus:[["gua",a],["gua",b]]};
   case 4:return {moving,text:"変爻が四つなので、之卦の変わらない二つの爻辞で読み、下の爻を主とします。",focus:[["line",b,still[0]],["line",b,still[1]]]};
   case 5:return {moving,text:"変爻が五つなので、之卦の変わらない一つの爻辞で読みます。",focus:[["line",b,still[0]]]};
   default:
     if(a===1||a===2)return {moving,text:"六爻すべてが変わる乾・坤なので、"+(a===1?"用九":"用六")+"の言葉で読みます。",focus:[["yong",a]]};
     return {moving,text:"六爻すべてが変わるので、之卦の卦辞で読みます。",focus:[["gua",b]]};
   }
 }
 function guaParts(n,topic,role){
   const d=H()[n-1],ref=REF(n),bits=d.bits,up=tri(bits,3),lo=tri(bits,0);
   const parts=[
     el("small","",(role?role+"　／　":"")+"第"+n+"卦　上卦 "+triText(up)+"・下卦 "+triText(lo)),
     el("h3","",fullName(n)+"　"+ref[1]+"（"+ref[2]+"）"),
     el("p","tc-key","キーワード　"+d.kw),
     el("h4","","卦辞（原文）"),el("p","ic-orig",ref[6]),
     el("p","",d.mean),
     el("h4","","大象（原文）"),el("p","ic-orig","象曰："+d.xiang),
     el("p","","君子への教え　"+d.xm),
     topics(d,topic),
     el("p","","今日の行動　"+d.action),
     el("p","","はい・いいえで問うなら　"+YN[d.yn])
   ];
   return parts;
 }
 function lineParts(n,k,value,role){
   const d=H()[n-1],moving=value===6||value===9;
   const parts=[
     el("small","",(role?role+"　／　":"")+"第"+n+"卦 "+fullName(n)+"　下から"+(k+1)+"爻目（"+POS[k]+"爻）"+(value?"　"+STATE[value]:"")),
     el("h3","",lineName(n,k)+(moving?"　変爻":"")),
     el("p","ic-orig",lineBody(n,k)),
     el("p","",d.lm[k]+"。")
   ];
   if(moving)parts.push(el("p","tc-hint","この爻は変わります。変わった先が之卦「"+"$CHANGED"+"」です。"));
   return parts;
 }

 function gallery(topic){
   const fold=el("details","tc-gallery"),grid=el("div","tc-gal ic-gal"),note=el("article","tc-note tc-gnote");
   fold.append(el("summary","","六十四卦の事典を開く"));
   fold.ontoggle=()=>{
     if(!fold.open||grid.childElementCount)return;
     for(let n=1;n<=64;n++){
       const b=el("button","tc-thumb ic-thumb");
       b.type="button";
       b.append(figure(bitsValues(H()[n-1].bits)),el("span","",n+" "+fullName(n)));
       b.onclick=()=>{
         grid.querySelectorAll("[aria-pressed=true]").forEach(x=>x.setAttribute("aria-pressed","false"));
         b.setAttribute("aria-pressed","true");
         const d=H()[n-1],art=el("div","ic-gart");
         art.append(figure(bitsValues(d.bits)));
         const list=el("ol","ic-lines");
         for(let k=0;k<6;k++){const li=el("li");li.append(el("b","",lineName(n,k)+"　"),el("span","ic-orig",lineBody(n,k)),el("br"),el("span","",d.lm[k]+"。"));list.append(li)}
         note.replaceChildren(art,...guaParts(n,topic),el("h4","","六つの爻（下から）"),list);
         if(d.yong)note.append(el("p","ic-orig",d.yong));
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
   root.classList.remove("tc-wait","tc-deal");
   root.replaceChildren();
   root.hidden=!result;
   if(!result)return;
   const values=result.lines,[a,b]=result.lookup,topic=result.topic,r=rule(values,a,b),changed=r.moving.length>0;
   const status=el("p","tc-status"),pair=el("div","ic-pair"),notes=el("div","tc-notes"),sum=el("section","tc-summary");
   root.append(el("div","tc-kicker","☯　I CHING　/　"+result.castName),status,pair,sum,notes,gallery(topic));
   status.setAttribute("aria-live","polite");
   const panels=new Map();
   function addPanel(key,parts){
     const p=el("article","tc-note");
     p.append(...parts);
     p.querySelectorAll(".tc-hint").forEach(h=>h.textContent=h.textContent.replace("$CHANGED",fullName(b)));
     notes.append(p);panels.set(key,p);
   }
   addPanel("gua:"+a,guaParts(a,topic,"本卦"));
   if(changed)addPanel("gua:"+b,guaParts(b,topic,"之卦"));
   for(let k=0;k<6;k++)addPanel("line:"+a+":"+k,lineParts(a,k,values[k],"本卦"));
   if(changed)for(let k=0;k<6;k++)addPanel("line:"+b+":"+k,lineParts(b,k,0,"之卦"));
   if(r.focus[0][0]==="yong"){
     const p=el("article","tc-note");
     p.append(el("small","","本卦　第"+a+"卦 "+fullName(a)),el("h3","",a===1?"用九":"用六"),el("p","ic-orig",H()[a-1].yong.split("：").slice(1).join("：")),el("p","",a===1?"すべてが陽から陰へ変わる時。誰も先頭に立たず、力を誇らないことで吉になります。":"すべてが陰から陽へ変わる時。長く正しさを保つことが利になります。"));
     notes.append(p);panels.set("yong:"+a,p);
   }
   let active=null;
   const sides=[];
   function side(n,vals,label,isChanged){
     const box=el("div","ic-side"+(isChanged?" ic-to":"")),d=H()[n-1];
     const head=el("button","ic-name");
     head.type="button";
     head.append(el("small","",label),el("b","","第"+n+"卦　"+fullName(n)),el("span","",d.kw));
     head.onclick=()=>select("gua:"+n);
     const host=el("div","ic-fig");
     box.append(host,head,(()=>{const t=el("p","ic-tri");t.append(el("span","","上 "+triText(tri(d.bits,3))),el("span","","下 "+triText(tri(d.bits,0))));return t})());
     sides.push({n,vals,host,head});
     pair.append(box);
   }
   side(a,values,"本卦",false);
   if(changed){pair.append(el("span","ic-arrow","→"));side(b,values.map(v=>v===6?7:v===9?8:v),"之卦",true)}
   function select(key,scroll=true){
     active=key;
     for(const [k,p] of panels)p.classList.toggle("tc-active",k===key);
     for(const s of sides){
       const pick=key.startsWith("line:"+s.n+":")?Number(key.split(":")[2]):-1;
       s.host.replaceChildren(figure(s.vals,k=>select("line:"+s.n+":"+k),pick));
       s.head.setAttribute("aria-pressed",String(key==="gua:"+s.n));
     }
     if(scroll)panels.get(key)?.scrollIntoView({block:"nearest",behavior:"smooth"});
   }
   // 全体の読み方
   const main=r.focus[0];
   sum.append(el("h3","","この卦の読み方"),el("p","tc-count",(changed?"変爻 "+r.moving.length+"本（下から"+r.moving.map(k=>k+1).join("・")+"爻）　／　本卦 "+fullName(a)+" → 之卦 "+fullName(b):"変爻なし　／　本卦 "+fullName(a))),el("p","",r.text));
   const focusList=el("ol","tc-list");
   r.focus.forEach((f,i)=>{
     const li=el("li"),btn=el("button");
     btn.type="button";
     const key=f[0]==="line"?"line:"+f[1]+":"+f[2]:f[0]+":"+f[1];
     const label=f[0]==="line"?(f[1]===a?"本卦":"之卦")+"　"+lineName(f[1],f[2])+"「"+lineBody(f[1],f[2])+"」":f[0]==="yong"?(a===1?"用九":"用六")+"「"+H()[a-1].yong.split("：")[1]+"」":(f[1]===a?"本卦":"之卦")+"　"+fullName(f[1])+"の卦辞「"+REF(f[1])[6]+"」";
     btn.textContent=(r.focus.length>1?(i?"従　":"主　"):"")+label;
     btn.onclick=()=>select(key);
     li.append(btn);
     if(f[0]==="line")li.append(el("p","",H()[f[1]-1].lm[f[2]]+"。"));
     focusList.append(li);
   });
   sum.append(focusList);
   const mainHex=main[1];
   sum.append(el("p","","卦全体のテーマは「"+H()[a-1].kw+"」。"+H()[a-1].mean+(changed?"変化の先には「"+H()[b-1].kw+"」が待っています。":"")));
   sum.append(topics(H()[mainHex-1],topic),el("p","","今日の行動　"+H()[mainHex-1].action),el("p","","はい・いいえで問うなら　"+YN[H()[mainHex-1].yn]));
   status.textContent="爻（横線）や卦の名前を押すと、下の解説が切り替わります";
   const first=main[0]==="line"?"line:"+main[1]+":"+main[2]:main[0]+":"+main[1];
   select(first,false);
   if("IntersectionObserver" in window&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
     root.classList.add("tc-wait");
     const observer=new IntersectionObserver(([entry])=>{if(entry.isIntersecting&&pair.isConnected){root.classList.replace("tc-wait","tc-deal");observer.disconnect()}},{threshold:0.1});
     root.dealObserver=observer;
     observer.observe(pair);
   }
 }
 return {mount,rule};
})();
