"use strict";
function getGuide(id,r,d){
 const k=r.lookup;
 const lines=[],notes=[];
 const source={plum:"iching",pra:"jy"}[id]||id;
 const refs=[...(d.sources[source]||[])];
 if(!refs.length)return null;
 switch(id){
 case "iching":case "plum":
  [...new Set(k)].forEach((num,i)=>{
   const [,name,pin,above,below,meaning,verse]=d.hex[num-1];
   lines.push((i?"之卦":"本卦")+"　"+name+"（"+pin+"）は「"+meaning+"」。上卦は"+above+"、下卦は"+below+"です。");
   notes.push("第"+num+"卦　"+name+"の卦辞\n"+verse);
  });
  notes.push("卦辞は卦全体に付く言葉です。個々の変爻に付く爻辞は含みません。");
  break;
 case "tarot":
  k.forEach((n,i)=>{
   const role=k.length===3?["現状","課題","助言"][i]+"　":"";
   if(n<22){
    const question="初めてでも試したいのは何ですか。|手元の道具で何を形にできますか。|まだ言葉にできていない直感はありますか。|手をかければ育ちそうなものは何ですか。|どんな決まりがあると安心できますか。|経験を借りたい人は誰ですか。|決め手にしたい価値観は何ですか。|行き先を一つに絞るならどこですか。|力を抜いたほうがうまくいく場面はありますか。|一人の時間に何を確かめたいですか。|変化の中で自分が選べることは何ですか。|双方の事情を同じ基準で見ていますか。|立場を入れ替えると何が見えますか。|役目を終えた習慣はありますか。|少しずつ混ぜたい二つの要素は何ですか。|手放しにくいのはどんな理由からですか。|前提が変わっても残るものは何ですか。|小さくても続けたい希望は何ですか。|事実と想像を分けると何が残りますか。|誰と喜びを分かち合いたいですか。|もう一度応えたい呼びかけはありますか。|ここまでで何をやり遂げましたか。".split("|")[n];
    const extra=n===8?"獅子座と結びつく札です。":n===11?"天秤座と結びつく札です。":"";
    lines.push(role+"大アルカナ "+n+"　"+d.major[n][1]+"。"+extra+"\n"+question);
   }else{
    const [suit,,element,,area]=d.suit[[0,2,1,3][Math.floor((n-22)/14)]];
    lines.push(role+suit+"は「"+element+"」の札。"+area+"が主題です。");
   }
  });
  notes.push("問いかけは本作独自の読みです。ウェイト系の順序で8番を力、11番を正義としています。逆位置でもスートの元素は同じです。");
  break;
 case "len":
  (r.layout==="gt"?[r.sig]:k).forEach((n,i)=>{
   const [no,name,card,meaning]=d.len[n];
   const role=r.layout==="gt"?"主役":r.cards?r.cards[i].role:i?"補足":"主題";
   lines.push(role+"　"+no+" "+name+"（"+card+"）は「"+meaning+"」。");
  });
  notes.push("前の札が示す場面を、後ろの札のキーワードで具体化してみましょう。括弧内は札に描かれるトランプです。");
  break;
 case "playing":{
  const [suit,mark,element,,area]=d.suit[[0,2,1,3]["♣♥♠♦".indexOf(r.symbol)]];
  lines.push(mark+"をタロットの"+suit+"に対応させる読み方では、元素は"+element+"、主題は"+area+"です。");
  notes.push("クラブとダイヤの対応が逆になる流派もあります。");refs.push(...d.sources.tarot);break;
 }
 case "rune":{
  const glyphs=r.cards&&r.deck==="rune"?r.cards.map(c=>"ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ".split("")[c.n]):[r.symbol];
  const sounds=[];
  for(const g of glyphs){
   const [,glyph,name,origin,sound,group]=d.rune.find(a=>a[1]===g);
   lines.push(glyph+" は"+group+"アットの文字。再構成名は "+name.replace("?","")+(name.startsWith("?")?"（異説あり）":"")+"。"+(origin==="不明"?"原義は不明です。":"原義は「"+origin+"」です。"));
   sounds.push(glyph+" "+sound);
  }
  notes.push("音価の目安　"+sounds.join("、")+"\nアットは8文字ずつのまとまりです。歴史上の語義と、現代の占いで用いる象徴は異なる場合があります。");break;
 }
 case "zodiac":
  r.lookup.forEach((indexes,i)=>indexes.forEach(index=>{
    const [name,,element,kind,,old,modern]=d.sign[index];
    lines.push((i?"月":"太陽")+"の"+name+"は"+element+"の"+kind+"宮。"+(old===modern?"支配星は"+old:"古典の支配星は"+old+"、現代では"+modern)+"。");
  }));
  if(r.aspects){
   for(const [name,angle,orb,nature] of d.aspect){
    const pairs=r.aspects.filter(pair=>pair.includes("　"+angle+" "));
    if(pairs.length)notes.push(name+" "+angle+"　"+nature+"\n"+pairs.map(p=>p.split("　")[0]).join("、")+"\n資料の許容差　"+orb);
   }
   notes.push("アプリの判定は一律4°以内です。上記の資料の許容差は流派によって変わります。");
   refs.push(...d.sources.aspect);
  }
  break;
 case "jy":case "pra":{
  const [n,,planet,god,icon,range]=d.nak[k];
  lines.push("第"+n+"宿の支配星は"+planet+"、主神は"+god+"です。象徴は「"+icon+"」。");
  notes.push("恒星黄道での範囲　"+range+"\n1宿を4等分した区画がパダです。");break;
 }
 case "suku":{
  const [name,reading,jp,area]=d.suku.find(x=>x[0]+"宿"===r.title);
  lines.push(name+"宿（"+reading+"）の和名は「"+jp+"」。四象では"+area+"に属します。");
  notes.push("牛宿を除いた二十七宿を使用。読みや和名には異説があります。");break;
 }
 case "maya":{
  const [,old,name,symbol]=d.maya[k];
  lines.push("日名 "+name+" が表すのは「"+symbol+"」。");
  notes.push("ランダの記録での表記　"+old+"\n13の数と20の日名を一つずつ進めるため、同じ組み合わせが戻るのは260日後です。");break;
 }
 case "nine":{
  const [star,reading,element,trigram,dir,color]=d.nine[k];
  lines.push(star+"（"+reading+"）の五行は"+element+"、色は"+color+"です。");
  notes.push("後天定位の位置は"+dir+"。"+(k===4?"中央の五黄には八卦を割り当てません。":"対応する八卦は"+trigram+"です。")+"この位置は今日の吉方位を表すものではありません。");break;
 }
 case "zi":
  lines.push("十二宮のうち、自分自身を読む起点が命宮です。"+(k.length?"ここに入る十四主星は"+k.join("と")+"です。":"主星がない命宮では向かいの遷移宮に注目します。"));
  notes.push(...d.ziNotes,"十二宮の別名\n"+d.palace.filter(a=>a[2]!=="—").map(a=>a[1]+"　"+a[2]).join("\n"));break;
 case "san":
  lines.push("日干と年干・月干のそれぞれを比べます。五行の関係が同じでも、陰陽の組み合わせで星が変わります。");
  notes.push(...d.sanNotes,"この鑑定で計算したのは十大主星のうち二つの位置です。");break;
 case "qi":
  lines.push("地盤は九つの宮に十干のうち九つを配置した土台です。門や星を重ねる前の段階なので、ここでは吉方位を決めません。");
  notes.push("盤に重ねる要素の一覧（今回の配置は未計算）",...d.qiNotes);break;
 case "liu":{
  const [general,branch,sign]=d.general[k];
  lines.push("地支「"+branch+"」の月将は"+general+"。資料では"+sign+"に対応します。");
  notes.push("十二天将と五行\n"+d.spirit.map(x=>x[0]+"（"+x[1]+"）").join("・")+"\n月将と天将は別の区分です。出典間で判断が分かれるため吉凶は表示しません。");break;
 }
 case "name5":
  lines.push("人との関わりには外格、仕事の進め方には人格というように、知りたい事柄に合わせて五格を読み分けます。");
  notes.push(...d.name.map(([name,,area])=>name+"　"+area));break;
 case "numerology":
  lines.push(["11","22","33"].includes(r.symbol)?"この数はマスターナンバーとして、さらに一桁には縮めずに読みます。":"誕生数は生年月日から求める一定の数です。個人日と見比べると、持ち味とその日のテーマを区別できます。");
  notes.push("本作では11・22・33を誕生数で保持し、個人年・月・日は一桁にします。");break;
 case "geo":{
  const [,name,meaning,,planet,elements,sign,words]=d.geo.find(x=>x[1]===r.title.replaceAll("-"," "));
  lines.push(name+" は「"+meaning+"」。図形のキーワードは「"+words+"」です。");
  notes.push("対応天体　"+planet+"\n内と外の元素　"+elements+"\n星座　"+sign+"\n図形は上から火・風・水・地。各段の1点は能動、2点は受動と読みます。");break;
 }
 case "sik":
  lines.push("第15列は粒の総数が偶数になる検算用の列です。各段で二つの列を比べ、同じなら2粒、違えば1粒を置きます。");
  notes.push("地域で名称が異なる16図形の例。今回の出目への割り当ては行いません。",d.sik.map(x=>x[1]).join("・"));break;
 case "ifa":
  lines.push("二列の組み合わせは256通り。左右が同じ16通りは主要なオドゥの構造を示します。");
  notes.push("主要な16の名称。資料に印との対応がないため、今回の印に名前は割り当てていません。",d.ifa.map(x=>x[1]).join("・"));break;
 case "fa":
  lines.push("ベナンのファでは、ヤシの実や、半割りの種をつないだ鎖が使われます。");
  notes.push("伝承には記号に結びついた詩があります。この画面は左右それぞれ16通りの形を組み合わせる仕組みを紹介しています。");break;
 case "dilog":
  lines.push("口が上を向いた貝を数えます。"+({1:"資料では1個を Okana と呼びます。",3:"資料では3個を Ogunda と呼びます。"}[k]||"資料で確認できた呼び名の例は、1個の Okana と3個の Ogunda です。"));
  notes.push("この模擬体験では0個も出ます。伝承上の占断は付けていません。");break;
 case "mo":
  lines.push("文殊菩薩の真言に由来する六つの音節を二回引きます。順番を区別するので、組み合わせは36通りです。");
  notes.push("AH・RA・PA・TSA・NA・DHIH の六音節を使います。本作の助言は伝承の占断を翻訳したものではありません。");break;
 case "lot":
  lines.push("今回の「"+r.title+"」は本作の五段階の一つ。吉の順序や種類は寺社によって異なります。");
  notes.push("おみくじには願望・待人・学問・旅行など、項目ごとに文を添えるものがあります。半吉・平・末小吉などに分ける例もあります。");break;
 case "blocks":{
  const row=d.blocks[[1,0,2][k]];
  lines.push(row[1]+"の出方です。"+["問いが曖昧なときの笑筊とされます。","聖筊は同意を示すとされます。","陰筊は否定を示すとされます。"][k]);
  notes.push("平面を陽、丸い面を陰とする台湾の所蔵品解説を採用。"+d.blocks[3][1]+"「立筊」は再投する例もあります。本作では三種類の面だけを抽選します。");break;
 }
 default:return null;
 }
 return {lines,notes,refs};
}

function appendGuide(card,id,r){
 const info=getGuide(id,r,ORBIT_DATA);
 if(!info)return;
 const panel=makeElement("section","reading-guide");
 panel.append(makeElement("h4","","占術の読み方"));
 for(const text of info.lines)panel.append(makeElement("p","",text));
 const details=makeElement("details");
 details.append(makeElement("summary","",["iching","plum"].includes(id)?"卦辞の原文と出典":"詳しい解説と出典"));
 for(const text of info.notes)details.append(makeElement("p","",text));
 const links=makeElement("div","sources");
 for(const [name,url] of info.refs){
  const link=makeElement("a","",name+" ↗");
  link.href=url;link.rel="noopener noreferrer";link.target="_blank";
  links.append(link);
 }
 details.append(links);panel.append(details);card.append(panel);
}
if(typeof module!=="undefined")module.exports=getGuide;
