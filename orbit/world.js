"use strict";
function registerWorld({CATALOG,CalendarSolar,entry,positions,signs,signKeys,randomInt,makeElement}){
// Additional readings. A method declares what information it actually needs.
const more = {};
function add(name,id,mode,needs,description,read,fields=[]){
 const item=CATALOG.find(i=>i.name===name);
 Object.assign(item,{method:id,description,mode});
 more[id]={name,needs,fields,read};
}
const list=s=>s.split(" ");
const mod=(n,d)=>(n%d+d)%d;
const branches="子丑寅卯辰巳午未申酉戌亥", stems="甲乙丙丁戊己庚辛壬癸";
const calendar=(date,time="00:00")=>CalendarSolar.fromYmdHms(...date.split("-").map(Number),...time.split(":").slice(0,2).map(Number),0);
const hourBranch=t=>Math.floor((Number(t.slice(0,2))+1)/2)%12;
const terms=list("冬至 小寒 大寒 立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪");
function momentData({date,time}){
 const solar=calendar(date,time), lunar=solar.getLunar(),china=solar.nextHour(-1).getLunar();
 const [stem,branch]=lunar.getDayInGanZhiExact2();
 return {stem,branch,hour:hourBranch(time),term:terms.indexOf(china.getPrevJieQi().getName()),qi:terms.indexOf(china.getPrevQi().getName())};
}
add("紫微斗数","zi","命盤","birth clock","生年月日と出生時刻から十二宮と主星を配置。",({birth,clock})=>{
 const z=typeof module==="undefined"?iztro:require("./iztro.min.js");
 const chart=z.astro.bySolar(birth,clock.startsWith("23")?12:hourBranch(clock),"男",true,"zh-TW");
 const house=chart.palaces.find(p=>p.name==="命宮");
 const show=p=>p.majorStars.map(s=>s.name).join("・")||"主星なし";
 const i=list("紫微 天機 太陽 武曲 天同 廉貞 天府 太陰 貪狼 巨門 天相 天梁 七殺 破軍").indexOf(house.majorStars[0]?.name);
 return entry("紫微斗数",house.earthlyBranch,"命宮　"+show(house),i<0?7:Number("34231535127104"[i]),
 i<0?"命宮が空宮です。向かいの遷移宮も見て、環境による自分の変化を振り返りましょう。":"最初の主星から読む持ち味は「"+list("全体を見渡す 工夫する 人を照らす 成果を積む 場を和ませる 信念を守る 資源を蓄える 内面を育む 好奇心を広げる 言葉を磨く 仲を取り持つ 人を支える 決断する 仕組みを変える")[i]+"」。",
 "iztro 2.6.5。出生時刻は日本の時計表示をそのまま使用。閏月補正あり。性別に依存しない主星のみ。大限・流年は対象外。\n"+chart.palaces.map(p=>p.name+"（"+p.earthlyBranch+"） "+show(p)).join("\n"),house.majorStars.map(s=>s.name));
});
add("算命学","san","十大主星","birth","日干と年干・月干の関係から二つの主星を計算。",({birth,clock})=>{
 const day=calendar(birth).getLunar().getDayInGanZhiExact2()[0],a=stems.indexOf(day);
 const star=s=>{const b=stems.indexOf(s);return 2*mod((b>>1)-(a>>1),5)+((b^a)&1)};
 const names=list("貫索 石門 鳳閣 調舒 禄存 司禄 車騎 牽牛 龍高 玉堂");
 const rows=(clock?[clock]:["00:00","23:59"]).map(t=>{
   const l=calendar(birth,t).nextHour(-1).getLunar();
   return [star(l.getYearInGanZhiExact()[0]),star(l.getMonthInGanZhiExact()[0])];
 });
 const lines=[...new Set(rows.map(([y,m])=>"年干との星　"+names[y]+"星／月干との星　"+names[m]+"星"))];
 return entry("算命学",day,"日干 "+day+" の十大主星",lines.length>1?7:Number("3125130745"[rows[0][1]]),lines.join("\n節入り後　"),"日干と各干の五行・陰陽の関係から判定。時刻不明時は節入り前後を比較。蔵干による中心星や人体星図は含みません。");
});
add("宿曜占星術","suku","本命宿","birth","農暦の月日から二十七宿を計算。",({birth})=>{
 const l=calendar(birth).getLunar(),m=Math.abs(l.getMonth()),d=l.getDay();
 const seq="角亢氐房心尾箕斗女虚危室壁奎婁胃昴畢觜参井鬼柳星張翼軫";
 const start="室奎胃畢参鬼張角氐心斗虚"[m-1],i=(seq.indexOf(start)+d-1)%27;
 return entry("宿曜占星術","☾",seq[i]+"宿",Number("031751402546350327241652130"[i]),"農暦"+(l.getMonth()<0?"閏":"")+m+"月"+d+"日。月初の"+start+"宿から"+(d-1)+"日進めた宿です。","中国農暦を使用。閏月は同月扱い。日本旧暦との日差があり得ます。二十七宿の簡易法。");
});
add("六壬神課","liu","月将・四課","target","占う日時から月将を求めて四課を立てます。",ctx=>{
 const {stem,branch,hour,qi}=momentData(ctx);
 const g=mod(1-qi/2,12),up=b=>branches[mod(branches.indexOf(b)+g-hour,12)];
 const a=up("寅辰巳未巳未申戌亥丑"[stems.indexOf(stem)]),b=up(branch);
 return entry("六壬神課",branches[g],"月将 "+branches[g]+" ／ 占時 "+branches[hour],g===hour?5:mod(g-hour,12)===6?4:7,
 "一課　"+stem+" → "+a+"　　二課　"+a+" → "+up(a)+"\n三課　"+branch+" → "+b+"　　四課　"+b+" → "+up(b),
 "中気は"+terms[qi]+"。月将を占時に重ね日干の寄宮と日支から下→上の順に表示。日界0時。三伝・天将は含みません。",g);
});
add("奇門遁甲","qi","局数・地盤","target","時家奇門の拆補法で陰陽遁と九宮の地盤を計算。",ctx=>{
 const {stem,branch,term,hour}=momentData(ctx);
 const yuan=mod(branches.indexOf(branch)-stems.indexOf(stem)%5,12)%3;
 const order=[0,2,1][yuan],direction=term<12?1:-1;
 const ju=mod(Number("123891345456987219765654"[term])-1-direction*3*order,9)+1;
 const grid=Array(9);
 [..."戊己庚辛壬癸丁丙乙"].forEach((s,i)=>grid[mod(ju-1+i*direction,9)]=s);
 return entry("奇門遁甲","☷",(direction>0?"陽":"陰")+"遁 "+ju+"局",Number("513432071"[ju-1]),terms[term]+"・"+"上中下"[order]+"元　"+stem+branch+"日 "+branches[hour]+"刻\n地盤（南が上）\n"+[[4,9,2],[3,5,7],[8,1,6]].map(row=>row.map(i=>i+grid[i-1]).join("　")).join("\n"),"節入りの瞬間と甲・己の符頭から定局。三奇六儀を配置。地盤のみで八門・天盤や吉方位判定は含みません。");
});

for(const [name,id,born] of [["ジョーティシュ","jy",true],["プラシュナ","pra",false]]){
 add(name,id,"恒星黄道",born?"birth clock":"target",born?"出生時の月宿と恒星黄道上の七天体。":"問いを立てた日時の月宿と七天体。",ctx=>{
  const date=born?ctx.birth:ctx.date,time=born?ctx.clock:ctx.time;
  const instant=new Date(date+"T"+time+"+09:00");
  const ayan=23.85675+((instant.getTime()-Date.UTC(2000,0,1,12))/31557600000)*50.29/3600;
  const pos=positions(instant).slice(0,7).map(v=>mod(v-ayan,360)),i=Math.floor(pos[1]*27/360);
  const nak=list("アシュヴィニー バラニー クリッティカー ローヒニー ムリガシーラ アールドラー プナルヴァス プシャ アーシュレーシャー マガー プールヴァパールグニー ウッタラパールグニー ハスタ チトラー スヴァーティー ヴィシャーカー アヌラーダー ジェーシュター ムーラ プールヴァアシャーダー ウッタラアシャーダー シュラヴァナ ダニシュター シャタビシャー プールヴァバードラパダー ウッタラバードラパダー レーヴァティー");
  return entry(name,"☾",nak[i],signKeys[Math.floor(pos[1]/30)],(born?"生まれた時":"問いを立てた時")+"の月宿・第"+(Math.floor(pos[1]*108/360)%4+1)+"パダ。\n"+pos.map((v,k)=>"日月水金火木土"[k]+"　"+signs[Math.floor(v/30)]+"座 "+(Math.floor(v%30*10)/10).toFixed(1)+"°").join("\n"),
   date+" "+time+" JST。ラヒリ近似（2000年23.85675°＋年50.29秒角）。境界付近は誤差あり。月の星座を助言に使用。ラグナ・ダシャー・成否判断は含みません。",i);
 });
}
add("マヤ暦に関わる暦日解釈","maya","暦日","birth","生まれた日をツォルキンの13の数と20の日名に換算。",({birth})=>{
 const delta=(Date.parse(birth)-Date.UTC(2012,11,21))/86400000;
 const n=mod(delta+3,13)+1,i=mod(delta+19,20);
 const sign=list("Imix Ik’ Ak’bal K’an Chikchan Kimi Manik’ Lamat Muluk Ok Chuwen Eb’ B’en Ix Men Kib’ Kab’an Etz’nab’ Kawak Ajaw")[i];
 return entry("マヤ暦","☀",n+" "+sign,Number("02534632112435054740"[i]),"同じ数と日名が次に重なる日は "+new Date(Date.parse(birth)+260*86400000).toISOString().slice(0,10)+"。","GMT相関584283。2012年12月21日を4 Ajawとして暦日を換算。助言はアプリ独自。",i);
});
add("姓名判断","name5","五格","","姓・名の一文字ずつの画数を入力。",ctx=>{
 const parse=s=>s.normalize("NFKC").trim().split(/[、,\s]+/).map(Number);
 const a=parse(ctx.family),b=parse(ctx.given);
 if([...a,...b].some(n=>!Number.isInteger(n)||n<1||n>99))throw Error("姓名判断の画数は1文字ごとに1〜99の整数を空白で区切ってください。");
 const sum=v=>v.reduce((a,b)=>a+b,0),t=sum(a)+(a.length===1?1:0),g=sum(b)+(b.length===1?1:0),h=a.at(-1)+b[0],total=sum(a)+sum(b);
 return entry("姓名判断","字","総格 "+total+"画",Number("012347536"[(h-1)%9]),"天格 "+t+"　人格 "+h+"　地格 "+g+"　外格 "+(t+g-h),"一字姓・名に仮数1を天格・地格のみ加算し、外格は天格＋地格−人格。総格は実画数。助言は人格を1〜9に縮約した独自解釈。");
},[["family","姓の画数（例 3 5）"],["given","名の画数（例 4 9）"]]);
add("モー","mo","模擬体験","","六音節を二回引く骰子占いの体験。",()=>{
 const a=randomInt(6),b=randomInt(6),sounds=list("AH RA PA TSA NA DHIH");
 return entry("モー〈創作解釈〉","◇",sounds[a]+" ・ "+sounds[b],[5,0,1,4,3,2][b],"最初に「"+list("余白 火 水 風 大地 知恵")[a]+"」を思い浮かべ、次に「"+list("静けさ 勇気 対話 転換 継続 表現")[b]+"」を意識してみて。","六面を二回抽選。音節の組み合わせを用いた創作で、仏教の祈祷・伝承の占断は含みません。");
});
add("シキディ","sik","種子配置","","種の奇偶から16列の配置を組み立てる体験。",()=>{
 const v=[0,...Array.from({length:4},()=>randomInt(16))];
 for(let k=3;k>=0;k--)v.push(v.slice(1,5).reduce((n,x)=>n*2+((x>>k)&1),0));
 for(const [a,b] of [[7,8],[5,6],[3,4],[1,2],[9,10],[11,12],[13,14],[15,1]])v.push(v[a]^v[b]);
 const fmt=n=>n.toString(2).padStart(4,"0").replaceAll("0","2");
 return entry("シキディ","⁙","第15列　"+fmt(v[15]),v[16]%8,"最初の4列を母として配置し、行と列を組み合わせました。第16列は "+fmt(v[16])+"。","1は種一粒、2は二粒。9列目以降は対応する段が一致すれば2、異なれば1。第16列から作る助言は独自。\n"+v.slice(1).map((n,i)=>(i+1)+"列 "+fmt(n)).join(" ／ "));
});
const observed=[
 ["風水","feng","玄関で一番気になる点","暗さ 通りにくさ 物の多さ 風通し","照明の向きを変える 靴を寄せて通り道を空ける 季節外れの物をしまう こもった空気を入れ替える","3364"],
 ["手相","palm","知能線（親指と人差し指の間付近から手のひらを横切る線）の形","まっすぐ 下向き 二股 緩い弧","順序を決めて考える 絵や想像から広げる 二案を並べて比べる 考えを人に話して練る","3271"],
 ["人相","face","鏡で見た今の表情","口元が緩む 眉間に力が入る 目を細める 穏やか","うれしさを伝える 一息入れる よく見たいものを選ぶ 相手の言葉を待つ","2651"],
 ["夢占い","dream","夢で印象に残った場面","飛ぶ 追われる 水辺を歩く 道に迷う 誰かと会う","自由に試す 負担を減らす 気持ちを聴く 目印を決める 縁をたどる","46531"],
 ["コーヒー占い","coffee","カップを伏せて戻した後、粉の跡に見えるもの","道 鳥 山 輪 木","行き先を変える 便りを書く 一段ずつ進む 約束を確かめる 根を張る","42313"],
 ["茶葉占い","tea","カップに残る茶葉の形","花 錨 橋 鍵 雲","喜びを分ける 落ち着く場所を作る 人をつなぐ 新しい方法を試す 視界が晴れるのを待つ","23105"],
 ["振り子占い","pend","振り子を持ち、問いを思い浮かべた時の動き","縦 横 円 静止","進める条件を探す 別案を考える 原点に戻る 判断を保留する","0455"],
 ["水晶占い・スクライング","crystal","水晶や鏡を眺めて印象に残る像","光の点 影 波模様 色の重なり","小さな希望を拾う 気になることを見つめる 流れに合わせる 意見を重ねる","0547"]
];
for(const [name,id,question,choices,hints,codes] of observed){
 add(name,id,"自己観察","",question+"を選んで読みます。",ctx=>{
  const k=Number(ctx[id+"Choice"]);
  return entry(name+"〈自己観察〉","◎",list(choices)[k],Number(codes[k]),"今回の手がかりは「"+list(hints)[k]+"」。",question+"を自分で観察する方式。選んだ特徴に対応する本作独自の象徴解釈です。");
 },[[id+"Choice",question,list(choices)]]);
}

function cultural(method,title,text,detail,lookup){
 return {lookup,method:method+"〈文化体験〉",symbol:"◇",title,text,detail,theme:null};
}
add("ナーディ占星術","nadi","文化体験","","葉の文書を探す伝承を知り、自分の転機を記す創作体験。",ctx=>{
 const k=Number(ctx.leaf);
 return cultural("ナーディ占星術",list("出会いの葉 分岐の葉 門出の葉")[k],"「"+ctx.memory.trim()+"」\n"+["その人から受け取ったものを、次は誰に渡したいですか。","選ばなかった道に、今から拾いに行けるものはありますか。","新しい場所に持っていきたい習慣を一つ挙げてみてください。"][k],
 "タミル地方のナーディには、指紋を手がかりにヤシ葉の束を探し、記述を本人と照合する伝承があります。この欄は記憶を一枚の葉に見立てる創作です。実在の文書の照合・予言は行いません。");
},[["leaf","振り返りたい転機",list("人との出会い 迷った選択 新しい出発")],["memory","転機をひとことで（例 初めての引っ越し）"]]);
for(const [name,id] of [["イファ","ifa"],["ファ","fa"]]){
 add(name,id,"文化体験","",id==="ifa"?"ヨルバの記号の組み合わせを試す教材。":"ベナンのファの砂盤を題材に、対の記号を作る教材。",()=>{
  const a=randomInt(16),b=randomInt(16);
  const pattern=n=>n.toString(2).padStart(4,"0").split("").map(c=>c==="0"?"┃┃":"┃");
  const diagram=pattern(a).map((v,i)=>v+"　　　"+pattern(b)[i]).join("\n");
  return cultural(name,(a===b?"同じ列":"異なる列")+"の組み合わせ",diagram+"\n"+(id==="ifa"?"同じ問いに、家族や仲間ならどんな物語を添えるでしょう。":"二列を見比べて、変えたいことと残したいことを一つずつ挙げてみてください。"),
  (id==="ifa"?"イファでは専門の読み手がオドゥと結びつく詩句を伝えます。":"ベナンのファでは読み手が盤に記号を描き、伝承と結びつけます。")+"各列4段の一線・二線を模擬生成。16×16の構造を学ぶ教材で、問いかけは創作。伝承の詩句や託宣は含みません。");
 });
}
add("ディロッグン","dilog","文化体験","","貝の口を数える仕組みを模擬体験。",()=>{
 const shells=Array.from({length:16},()=>randomInt(2));
 const n=shells.reduce((a,b)=>a+b);
 return cultural("ディロッグン","口が上の貝 "+n+" 個",shells.map(x=>x?"◉":"○").join(" ")+"\n◉ は口が上、○ は裏。もう一度試すと、数の違いを比較できます。","キューバなどで伝わる貝の占い。16枚の貝の面を等確率で模擬し、数え方を体験します。現物の確率、祭祀、オドゥの判断は再現しません。",n);
});
function bindMore(form){
 const wrap=document.getElementById("extras");
 for(const [id,spec] of Object.entries(more)){
  if(!spec.fields.length)continue;
  const block=makeElement("fieldset");
  block.id="extra-"+id;
  block.append(makeElement("legend","",spec.name));
  for(const [key,label,options] of spec.fields){
   const node=makeElement(options?"select":"input");
   node.id=key; node.required=true;
   if(options){
    node.append(new Option("選んでください",""));
    options.forEach((v,i)=>node.append(new Option(v,String(i))));
   }else{node.type="text";node.maxLength=80;node.autocomplete="off"}
   const caption=makeElement("label","",label);
   caption.htmlFor=key;
   block.append(caption,node);
  }
  wrap.append(block);
 }
 const setMethods=filter=>{
  for(const i of form.querySelectorAll('[name=method]'))i.checked=filter(i.value);
  form.dispatchEvent(new Event("change"));
 };
 document.getElementById("allMethods").onclick=()=>setMethods(()=>true);
 document.getElementById("basicMethods").onclick=()=>setMethods(id=>["numerology","zodiac","tarot","iching","bazi","nine"].includes(id));
 document.getElementById("clearMethods").onclick=()=>setMethods(()=>false);
 return enabled=>{
   for(const block of wrap.children)block.disabled=block.hidden=!enabled(block.id.slice(6));
 };
}

return {more,bindMore};
}
if(typeof module!=="undefined")module.exports=registerWorld;
