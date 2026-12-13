"use strict";

// Interpretive prose is original. Algorithms and their scope are shown in each result.
const THEMES = {
  begin: { label: "小さく始める", text: "準備がすべて整うのを待つより、取り消せる小さな一歩を選んでみましょう。", action: "今日できる一歩を一つだけ書いてみる。" },
  connect: { label: "関わりを育てる", text: "自分の答えを急ぐ前に、相手の言葉を聞く余白をつくってみましょう。", action: "気になる人に、答えを決めつけない質問を一つしてみる。" },
  express: { label: "思いを表す", text: "まだまとまっていない思いにも、言葉や形を与えてみましょう。", action: "今の気持ちを三行で書いてみる。" },
  ground: { label: "足元を整える", text: "大きな結論の前に、時間や環境を整えることが助けになりそうです。", action: "負担になっている予定を一つ見直してみる。" },
  change: { label: "変化にひらく", text: "いつもの選び方を少し変えると、別の可能性に気づけるかもしれません。", action: "いつもの方法以外の選択肢を一つ調べてみる。" },
  reflect: { label: "立ち止まって聴く", text: "外の評価から少し離れ、自分が納得できる理由を確かめてみましょう。", action: "静かな時間を10分取り、本当に大切にしたいことを書いてみる。" },
  release: { label: "余白をつくる", text: "今まで続けてきたことでも、役目を終えたものはないか振り返ってみましょう。", action: "今は引き受けなくてもよいことを一つ選んでみる。" },
  balance: { label: "ちょうどよさを探す", text: "進む気持ちと守りたいもの、その両方を置ける方法を考えてみましょう。", action: "進めたいことと守りたいことを一つずつ書き、両立できる小さな案を考える。" }
};
const NUMBERS = {
  1: ["道をひらく人", "begin"], 2: ["響き合いを大切にする人", "connect"], 3: ["表現を楽しむ人", "express"],
  4: ["積み重ねを育てる人", "ground"], 5: ["自由を探求する人", "change"], 6: ["身近な人を支える人", "connect"],
  7: ["深く問いかける人", "reflect"], 8: ["思いを形にする人", "ground"], 9: ["広い視野で受け止める人", "release"],
  11: ["感性を言葉にする人", "express"], 22: ["大きな構想を育てる人", "ground"], 33: ["思いやりを分かち合う人", "connect"]
};
const TAROT = [
  ["愚者","begin"],["魔術師","begin"],["女教皇","reflect"],["女帝","connect"],["皇帝","ground"],["教皇","reflect"],["恋人","connect"],["戦車","begin"],["力","balance"],["隠者","reflect"],["運命の輪","change"],["正義","balance"],["吊るされた男","reflect"],["死神","release"],["節制","balance"],["悪魔","release"],["塔","change"],["星","express"],["月","reflect"],["太陽","express"],["審判","change"],["世界","balance"]
];
// Lower trigram = row, upper = column. Order: heaven, lake, fire, thunder, wind, water, mountain, earth.
const TRIGRAM_BITS = [7, 3, 5, 1, 6, 2, 4, 0];
const HEXAGRAM_TABLE = [
  [1,43,14,34,9,5,26,11],[10,58,38,54,61,60,41,19],[13,49,30,55,37,63,22,36],[25,17,21,51,42,3,27,24],
  [44,28,50,32,57,48,18,46],[6,47,64,40,59,29,4,7],[33,31,56,62,53,39,52,15],[12,45,35,16,20,8,23,2]
];
const HEXAGRAMS = [
  ["乾為天","begin"],["坤為地","connect"],["水雷屯","ground"],["山水蒙","reflect"],["水天需","reflect"],["天水訟","balance"],["地水師","ground"],["水地比","connect"],
  ["風天小畜","ground"],["天沢履","balance"],["地天泰","balance"],["天地否","reflect"],["天火同人","connect"],["火天大有","express"],["地山謙","balance"],["雷地豫","begin"],
  ["沢雷随","connect"],["山風蠱","ground"],["地沢臨","connect"],["風地観","reflect"],["火雷噬嗑","ground"],["山火賁","express"],["山地剝","release"],["地雷復","begin"],
  ["天雷无妄","balance"],["山天大畜","ground"],["山雷頤","ground"],["沢風大過","balance"],["坎為水","reflect"],["離為火","express"],["沢山咸","connect"],["雷風恒","ground"],
  ["天山遯","release"],["雷天大壮","begin"],["火地晋","begin"],["地火明夷","reflect"],["風火家人","connect"],["火沢睽","balance"],["水山蹇","reflect"],["雷水解","release"],
  ["山沢損","release"],["風雷益","connect"],["沢天夬","begin"],["天風姤","change"],["沢地萃","connect"],["地風升","ground"],["沢水困","reflect"],["水風井","ground"],
  ["沢火革","change"],["火風鼎","change"],["震為雷","change"],["艮為山","reflect"],["風山漸","ground"],["雷沢帰妹","balance"],["雷火豊","express"],["火山旅","change"],
  ["巽為風","connect"],["兌為沢","express"],["風水渙","release"],["水沢節","balance"],["風沢中孚","connect"],["雷山小過","balance"],["水火既済","ground"],["火水未済","begin"]
];
const CATALOG = [
  ["数秘術","cross","数字を通じて生年月日や名前の象徴を読む。現在は生年月日のみ。","numerology"],
  ["西洋占星術","west","天体配置を読む占術。現在は日付による12星座の簡易判定のみ。","zodiac"],
  ["タロット","west","カードの象徴と配置から問いを考える。全78枚と8種の展開法、逆位置、恋愛・仕事・金運別の解説に対応。","tarot"],
  ["易","east","陰陽の六爻から卦を立てる。現在は三枚銭法による本卦・之卦。","iching"],
  ["四柱推命","east","生年月日と出生時刻を干支に置き換え、命式と運の流れを読む。"],
  ["紫微斗数","east","出生情報から命盤を作り、星と宮の配置を読む。"],
  ["算命学","east","干支や陰陽五行を用いて傾向と人生の流れを考える。"],
  ["九星気学","east","九星や方位、時期の関係を読む。"],
  ["宿曜占星術","east","宿と暦によって傾向や相性を読む。"],
  ["六壬神課","east","干支や時刻などから課を立て、具体的な問いを読む。"],
  ["奇門遁甲","east","時刻・方位などを盤に配置して、行動の機会を読む。"],
  ["梅花心易","east","時間や数、現象などをきっかけとして卦を立てる。"],
  ["風水","east","方位や地形、住環境の配置を扱う伝統。占術との関係も整理する。"],
  ["姓名判断","east","名前の文字や画数などを象徴として読む。画数の流派確認が必要。"],
  ["おみくじ","east","くじと託宣文を通して指針を得る。独自文による体験を検討。"],
  ["筊杯・ポエ占い","east","対になった道具の落ち方を読む。寺廟ごとの背景も調査する。"],
  ["ジョーティシュ","south","インド占星術。天体配置やナクシャトラ、ダシャーなどを扱う。"],
  ["プラシュナ","south","問いが生まれた時点の天体配置を扱うインド占星術の分野。"],
  ["ナーディ占星術","south","文書伝承と鑑定実践の背景を含めて調査する。"],
  ["モー","south","チベットの占い。骰子などを用いる諸方式の資料を調査する。"],
  ["ルーン占い","west","ルーン文字を象徴として読む。文字史と現代占術を区別する。"],
  ["ルノルマンカード","west","カードの組み合わせや配置から問いを読む。"],
  ["トランプ占い","cross","通常のトランプを使うカード占い。採用する方式を検討する。"],
  ["オラクルカード","cross","デッキ独自の象徴から言葉を受け取る。独自デッキ制作を検討。"],
  ["ジオマンシー","west","点の偶奇から図形を作る占い。アラビア語圏と欧州の資料を調査。"],
  ["コーヒー占い","west","カップに残る粉の模様を読む。画像観察が必要。"],
  ["茶葉占い","cross","カップに残る茶葉の形を読む。画像観察が必要。"],
  ["手相","cross","手の線や形を読む。画像や自己申告による入力方法を検討する。"],
  ["人相","cross","顔の形や特徴を読む伝統。文化差と表現方法を調査する。"],
  ["夢占い","cross","夢の内容を象徴として考える。各文化の解釈と心理的内省を区別。"],
  ["振り子占い","cross","振り子の動きを読む。画面上の乱数と実物の観察を区別する。"],
  ["水晶占い・スクライング","cross","水晶や鏡などを見つめて像を読む。実物の観察を伴う方式。"],
  ["イファ","africa","ヨルバの宗教的伝承を伴う占術。文化紹介を中心に調査する。"],
  ["ファ","africa","ベナンなどで伝承される占術。イファとの関係や地域差を調査する。"],
  ["シキディ","africa","マダガスカルの占術。種子などによる配置と解釈を調査する。"],
  ["ディロッグン","americas","キューバなどの宗教的伝承に関わる貝の占い。紹介範囲を調査。"],
  ["マヤ暦に関わる暦日解釈","americas","地域の生きた伝統と現代の創作的な暦占いを区別して調査する。"]
].map(([name, region, description, method]) => ({name, region, description, method}));
const REGIONS = {original:"ORBIT オリジナル",west:"欧州・西アジア",east:"東アジア",south:"南アジア・チベット",africa:"アフリカ",americas:"中南米",cross:"複数地域"};

function parseBirth(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("生年月日を正しく入力してください。");
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const today = new Date();
  const todayString = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day || year < 1900 || value > todayString) throw new Error("1900年1月1日から今日までの、実在する日付を入力してください。");
  return {year, month, day};
}
function digitSum(value) { return String(value).split("").reduce((a, b) => a + Number(b), 0); }
function numerology(birth) {
  let number = digitSum(birth.replaceAll("-", ""));
  const steps = [number];
  while (number > 9 && ![11,22,33].includes(number)) { number = digitSum(number); steps.push(number); }
  const [title, theme] = NUMBERS[number];
  return {method:"数秘術",symbol:String(number),title,theme,text:`ライフパス ${number}。この版では「${THEMES[theme].label}」を、生まれ持った傾向を考えるためのキーワードにしています。`,detail:`方式：生年月日の全桁を合計し、1桁または11・22・33まで縮約。計算：${birth.replaceAll("-", "").split("").join("＋")} → ${steps.join(" → ")}。年月日を個別に縮約する流派とは結果が異なる場合があります。名前を使う数秘術は含みません。`};
}
function randomInt(max) {
  const ceiling = Math.floor(4294967296 / max) * max;
  const buffer = new Uint32Array(1);
  do { globalThis.crypto.getRandomValues(buffer); } while (buffer[0] >= ceiling);
  return buffer[0] % max;
}
function tarot(draw = randomInt) {
  const number = draw(TAROT.length);
  const [title, theme] = TAROT[number];
  return {method:"タロット〈大アルカナ1枚引き〉",symbol:"✧",title:`${number} · ${title}`,theme,text:`「${title}」を、今の問いに添える一枚として引きました。${THEMES[theme].text}`,detail:"方式：大アルカナ22枚から、端末の暗号学的乱数で各カードを等確率に1枚抽選。ウェイト系の番号順（力8・正義11）、正位置のみ。小アルカナ56枚・逆位置・複数枚の展開は未対応。カード文はこのアプリ独自の解釈です。"};
}
function hexagramNumber(lines) {
  const bits = lines.map(value => value % 2);
  const lower = bits[0] + bits[1]*2 + bits[2]*4;
  const upper = bits[3] + bits[4]*2 + bits[5]*4;
  return HEXAGRAM_TABLE[TRIGRAM_BITS.indexOf(lower)][TRIGRAM_BITS.indexOf(upper)];
}
// 筮竹法（大衍の数）の確率：老陰1/16・少陽5/16・少陰7/16・老陽3/16。
const YARROW=[6,7,7,7,7,7,8,8,8,8,8,8,8,9,9,9];
function iching(draw = randomInt, cast = "coin", topic) {
  const yarrow = cast === "yarrow";
  const tosses = yarrow ? null : Array.from({length:6}, () => [2+draw(2),2+draw(2),2+draw(2)]);
  const lines = yarrow ? Array.from({length:6}, () => YARROW[draw(16)]) : tosses.map(([a,b,c])=>a+b+c);
  const number = hexagramNumber(lines);
  const changed = hexagramNumber(lines.map(value => value === 6 ? 7 : value === 9 ? 8 : value));
  const moving = lines.flatMap((value,index) => value === 6 || value === 9 ? [index+1] : []);
  const [title, theme] = HEXAGRAMS[number-1];
  return {deck:"iching",castName:yarrow?"筮竹法（大衍の数の確率）":"三枚銭法",topic,lines,tosses,lookup:[number,changed],method:yarrow?"易〈筮竹法・64卦〉":"易〈三枚銭法・64卦〉",symbol:String.fromCodePoint(0x4dc0 + number-1),title:`第${number}卦 · ${title}`,theme,text:`本卦「${title}」を「${THEMES[theme].label}」という視点から考えます。${moving.length ? `変爻は下から${moving.join("・")}爻。之卦は第${changed}卦「${HEXAGRAMS[changed-1][0]}」です。` : "変爻はありません。本卦のテーマをゆっくり振り返ってみましょう。"}`,detail:`方式：${yarrow?"筮竹法。49本の筮竹を三度分ける大衍の数と同じ確率（老陰1/16・少陽5/16・少陰7/16・老陽3/16）で、各爻を端末の乱数で決定":"コイン3枚（各2点または3点）の合計"}を下から6回記録。今回の値：${lines.join("・")}。6＝老陰、7＝少陽、8＝少陰、9＝老陽。6と9を反転して之卦を算出。卦番号は文王卦序。下の易の画面に卦辞・大象・爻辞の原文（維基文庫『周易』）と、朱子『易学啓蒙』の変爻の読み方を載せています。現代語の読みは本作独自の解釈です。`};
}

function makeElement(tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value !== undefined) element.textContent = value;
  return element;
}
// Keep the artwork keyed by method, independent of filtering and display order.
const plates=[
  "numerology zodiac tarot iching bazi zi san nine suku liu qi plum",
  "feng name5 lot blocks jy pra nadi mo rune len playing oracle",
  "- geo coffee tea palm face dream pend crystal ifa fa sik",
  "dilog maya"
];
function methodArt(id){
  if(id==="voyage"){
    const frame=makeElement("span","method-art");
    const img=makeElement("img");
    img.src="art/sign-3.svg";img.alt="";img.style.width="100%";
    frame.append(img);
    return frame;
  }
  const plate=plates.findIndex(row=>row.split(" ").includes(id));
  const index=plates[plate].split(" ").indexOf(id);
  const cols=plate===3?2:4;
  const frame=makeElement("span","method-art");
  const img=makeElement("img");
  img.alt="";
  img.src="art/plate-"+plate+".webp";
  img.style.width=cols*100+"%";
  img.style.left=-(index%cols)*100+"%";
  img.style.top=-Math.floor(index/cols)*100+"%";
  frame.append(img);
  return frame;
}
// Each scene reveals the original reading, including when more fields are filled in.
function readingScene(card,id,r){
 if(id==="tarot")return;
 const el=makeElement;
 const prompts={
  numerology:["数字をたどる","7日間のうち、今の自分に合う言葉の日を選び、予定を一つ置いてみましょう。"],
  zodiac:["星を巡る","星座の特徴が自然に出るのは、誰とどんな時間を過ごすときですか。"],
  bazi:["柱を読む","日干の特徴を、普段の仕事の進め方に当てはめてみましょう。"],
  zi:["宮を巡る","いま一番気になる宮と、そこで大切にしたいことを一つ選んでみましょう。"],
  san:["星を読む","無理をせずに発揮できる強みを、最近の経験から探しましょう。"],
  nine:["九星を巡る","予定を立てるときに繰り返しがちな癖はありますか。"],
  suku:["宿を読む","気の合う人との間で、自分が自然に引き受ける役割は何ですか。"],
  liu:["時を読む","今すぐ動く場合と一日待つ場合で、準備できることを比べましょう。"],
  qi:["方位を巡る","場所や通る道を少し変えると、始めやすくなることはありますか。"],
  plum:["卦を開く","本卦と之卦でどこが変わりましたか。現状から変えたい部分と重ねてみましょう。"],
  feng:["空間を見直す","選んだ場所を一か所だけ整え、過ごしやすさを比べましょう。"],
  name5:["画数を読む","名前の響きから受ける印象と、画数の解釈を見比べましょう。"],
  jy:["月を巡る","気分が落ち着く時間帯や習慣を一つ思い出しましょう。"],
  pra:["問いを照らす","問いを立てた瞬間、最初に浮かんだ答えを思い出してください。"],
  nadi:["記憶をひらく","その転機の前後で、変わらずに残ったものは何ですか。"],
  coffee:["カップを回す","カップの向きを変えたとき、同じ模様に別の形が見えますか。"],
  tea:["茶葉を眺める","葉が集まった場所と空白のどちらに目が向きますか。"],
  palm:["線をたどる","反対の手の知能線と見比べて、形の違いを探してみましょう。"],
  face:["表情を映す","力を抜いたときと笑ったときの印象を比べましょう。"],
  dream:["夢をひらく","夢の場面で一番強かった感情を一語で記してみましょう。"],
  pend:["動きを振り返る","振り子が動く前、どんな答えを期待していましたか。"],
  crystal:["像を照らす","最初に浮かんだ形に短い名前を付けてみましょう。"],
  maya:["暦を巡る","この日の象徴を、日々の中で繰り返す習慣と重ねてみましょう。"],
  voyage:["航路をたどる","選んだ持ち物を、目的地でどんなふうに使いたいですか。"]
 };
 const help=prompts[id];
 const names={iching:r.tosses===null?"筮竹を分ける":"銭を投げる",oracle:"カードをめくる",playing:"カードをめくる",lot:"おみくじを開く",mo:"賽を振る",blocks:"筊杯を投げる",geo:"図形を結ぶ",sik:"種を並べる",ifa:"二列を描く",fa:"二列を描く",dilog:"貝を投げる"};
 if(!names[id]&&!help)return;
 const stage=el("div","scene scene-"+id),tray=el("div","scene-tray"),note=el("div","scene-note"),button=el("button","scene-go");
 const total=id==="iching"?6:id==="mo"?2:1;
 button.type="button";
 note.setAttribute("aria-live","polite");
 stage.append(tray,note,button);
 card.querySelector(".method-name").after(stage);
 const skip=el("button","text-button","まとめて開く");
 skip.type="button";
 if(total>1)stage.append(skip);
 function piece(text,kind=""){
   const node=el("span","piece "+kind,text);
   node.style.setProperty("--j",tray.childElementCount);
   tray.append(node);
   return node;
 }
 function draw(){
   const n=r.revealed||0,done=n===total;
   card.classList.toggle("sealed",!help&&!done);
   tray.replaceChildren();
   button.textContent=done?(help?"ヒントを閉じる":"同じ結果を最初から"):help?help[0]+" ・ ヒント":names[id]+(total>1?"　"+(n+1)+" / "+total:"");
   skip.hidden=done;
   note.textContent="";
   if(help){
     tray.hidden=!done;
     if(done){piece(r.symbol,"orb");note.textContent=help[1]}
     return;
   }
   if(id==="iching"){
     for(const v of r.lines.slice(0,n)){
       piece((v%2?"━━━━━":"━━　━━")+"　"+v+([6,9].includes(v)?" 変":"　"),"yao");
     }
     const coins=el("div","coins");
     for(const value of n?(r.tosses?r.tosses[n-1]:["蓍"]):r.tosses?["銭","銭","銭"]:["筮"])coins.append(el("span","piece coin",value));
     tray.prepend(coins);
     note.textContent=n?"第"+n+"爻　"+["老陰","少陽","少陰","老陽"][r.lines[n-1]-6]+"（"+r.lines[n-1]+"）":"下から順に六爻を作ります";
   }else if(id==="len"){
     const icons="🏇 🍀 ⛵ 🏠 🌳 ☁ 🐍 ⚰ 💐 🌾 🪢 🐦 🧒 🦊 🐻 ⭐ 🐦 🐕 🗼 🌷 ⛰ 🛤 🐭 ♥ 💍 📖 ✉ 🎩 👒 ⚜ ☀ ☽ 🔑 🐟 ⚓ ✝".split(" ");
     r.lookup.forEach((k,i)=>piece(i<n?icons[k]+"\n"+(k+1)+" "+r.title.split(" ＋ ")[i]:"✦","tile "+(i<n?"flip":"back")));
     note.textContent=["左が主題、右が補足です",r.text.split("。")[0]+"。",r.text][n];
   }else if(id==="mo"){
     r.title.split(" ・ ").forEach((word,i)=>piece(i<n?word:"◇","die "+(i<n?"roll":"")));
   }else if(id==="blocks"){
     for(let i=0;i<2;i++)piece(done?(i<r.lookup?"丸":"平"):"筊","block "+(done?"roll":"")+(done&&i<r.lookup?" round":""));
   }else if(id==="lot")piece(done?r.title:"御神籤","slip "+(done?"rise":""));
   else if(id==="rune")piece(done?r.symbol:"✦","stone "+(done?"flip":""));
   else if(id==="oracle"||id==="playing"){
     const playing=id==="playing";
     const icon=playing?r.symbol:({"朝の靴":"👞","糸電話":"☎","白い便箋":"✉","根の深い木":"🌳","風見鶏":"🐓","静かな湖":"≈","落葉":"🍂","天秤":"⚖"})[r.title];
     piece(done?icon+"\n"+(playing?r.title.split(" ")[0]:r.title):"✦","tile "+(done?"flip":"back")+(playing&&"♥♦".includes(icon)?" red":""));
   }else if(id==="dilog"){
     const shells=r.text.split("\n")[0].split(" ");
     shells.forEach(x=>piece(done?x:"○","shell "+(done?"roll":"")));
   }else if(id==="ifa"||id==="fa"){
     piece(done?r.text.split("\n").slice(0,4).join("\n"):"┊　　　┊","marks "+(done?"rise":""));
   }else{
     const geo=id==="geo",codes=geo?Array.from(r.detail.matchAll(/　([01]{4}) /g),m=>m[1]).slice(-3):Array.from(r.detail.matchAll(/列 ([12]{4})/g),m=>m[1]).slice(-2);
     codes.forEach((code,i)=>piece((geo?["右証","左証","判事"]:["第15列","第16列"])[i]+"\n"+(done?[...code].map(x=>x==="1"?"●":"● ●").join("\n"):"◇"),"marks "+(done?"rise":"")));
   }
   if(done&&!note.textContent)note.textContent=r.title;
 }
 button.onclick=()=>{r.revealed=((r.revealed||0)+1)%(total+1);draw()};
 skip.onclick=()=>{r.revealed=total;draw();button.focus({preventScroll:true})};
 draw();
}

function renderCard(result,id) {
  const card = makeElement("article", "result-card");
  card.append(methodArt(id),makeElement("span", "symbol", result.symbol), makeElement("p", "method-name", result.method), makeElement("h3", "", result.title), makeElement("p", "", result.text));
  if (!result.route && result.theme && !result.text.includes(THEMES[result.theme].text)) card.append(makeElement("p", "", THEMES[result.theme].text));
  if(result.route){
    const legend=makeElement("p","route-key","● 出発　／　★ 到着　　"+result.route.steps+"歩");
    card.insertBefore(voyageMap(result.route),card.querySelector("h3").nextSibling);
    card.querySelector(".voyage-map").after(legend);
  }
  if(result.chart)card.insertBefore(wheel(result.chart),card.querySelector("h3").nextSibling);
  if(result.days){
    const strip=makeElement("div","week");
    for(const day of result.days){
      const cell=makeElement("div");
      cell.append(makeElement("small","",day.iso.slice(5).replace("-","/")),makeElement("strong","",day.day),day.word);
      strip.append(cell);
    }
    card.append(strip,makeElement("p","","最初の日のヒント　"+THEMES[result.days[0].key].action));
  }
  appendGuide(card,id,result);
  const details = makeElement("details");
  details.append(makeElement("summary", "", "使った方法・計算と収録範囲"), makeElement("p", "", result.detail));
  card.append(details);
  readingScene(card,id,result);
  return card;
}
const CalendarSolar = typeof module === "undefined" ? Solar : require("./lunar.js").Solar;
const keys = Object.keys(THEMES);
function entry(method,symbol,title,index,text,detail,lookup){
  return {lookup,method,symbol,title,theme:keys[index],text,detail};
}
function pillars({year,month,day},clock){
  const at = (h,m) => CalendarSolar.fromYmdHms(year,month,day,h,m,0);
  const [h,m] = clock ? clock.split(":").map(Number) : [12,0];
  const local = at(h,m).getLunar();
  const terms = (hour,minute) => {
    const l = at(hour,minute).nextHour(-1).getLunar();
    return l.getYearInGanZhiExact()+"・"+l.getMonthInGanZhiExact();
  };
  const variants = clock ? [terms(h,m)] : [...new Set([terms(0,0),terms(23,59)])];
  const dayPillar = local.getDayInGanZhiExact2();
  const i = "甲乙丙丁戊己庚辛壬癸".indexOf(dayPillar[0]);
  const hints = ["長い目で育てたい目標を決める","環境に合わせて進み方を変える","熱意を周囲に伝える","一人のために灯りをともす","頼れる土台をつくる","身近な才能を丁寧に育む","迷いを断ち、形を決める","細かな違いを見抜いて磨く","広く動き、別の道を探す","言葉にならない思いをくみ取る"];
  return entry("四柱推命", "木木火火土土金金水水"[i],"日主 "+dayPillar[0],[0,4,2,1,3,1,0,3,4,5][i],
    "年・月・日"+(clock?"・時":"")+"の順\n"+variants.map(v=>v+"・"+dayPillar+(clock?"・"+local.getTimeInGanZhi():"")).join("\nまたは ")+
    (variants.length>1?"\n節入りの前後で年柱または月柱が変わります。":"")+"\n日干から読む持ち味は、"+hints[i]+"こと。",
    "日本標準時固定。年は立春、月は節入りの瞬間で切替。中国標準時の暦に合わせて年・月のみ1時間引き、日柱は日本時間0時区切り、時柱は23時から翌日の干を使用。時刻不明なら時柱を省略。真太陽時補正・大運・身強弱は対象外。");
}
function nine({year,month,day}){
  const spring = CalendarSolar.fromYmd(year,2,4).getLunar().getJieQiTable()["立春"].nextHour(1);
  const y = month*100+day < 200+spring.getDay()?year-1:year;
  const i = (2026-y)%9;
  return entry("九星気学","一二三四五六七八九"[(i+9)%9], "本命星 "+ "一白水星 二黒土星 三碧木星 四緑木星 五黄土星 六白金星 七赤金星 八白土星 九紫火星".split(" ")[(i+9)%9],
   [5,3,0,1,4,3,2,6,2][(i+9)%9], "聞き役に回ると、相手の本音が見えそう。|成果を急がず、続けられる習慣を。|思いつきを試作品にしてみて。|離れた人同士を紹介する役に。|滞った段取りを組み直す好機。|目標を定めたら、役割分担を明確に。|楽しかった出来事を言葉にして。|節目には持ち物や約束の整理を。|得意なことを人に見せる機会を。".split("|")[(i+9)%9],
   year+"年の立春は日本時間"+spring.toYmd()+"。立春当日から新年とする日付方式で"+y+"年扱い。2026年を一白とし毎年逆順。方位・月命星は含みません。",(i+9)%9);
}
const suits = ["ワンド","カップ","ソード","ペンタクル"];
const ranks = "エース 2 3 4 5 6 7 8 9 10 ペイジ ナイト クイーン キング".split(" ");
const minor = ["着火 構想 展望 祝福 競争 勝利 防衛 急展開 粘り 重荷 好奇心 挑戦 自信 統率","芽生え 交流 乾杯 倦怠 喪失 思い出 空想 旅立ち 満足 団らん 感受性 誘い 共感 寛容","決断 葛藤 心痛 休息 衝突 移行 策略 束縛 不安 終幕 観察 速断 自立 判断","機会 両立 協働 保持 欠乏 分配 辛抱 熟練 自立 継承 学習 堅実 育成 経営"];
const majorWords="自由 創造 直感 豊かさ 責任 伝統 選択 前進 忍耐 探求 転機 公平 視点の転換 区切り 調和 執着 崩壊 希望 迷い 喜び 再出発 完成".split(" ");
const HOUSES="自分自身・第一印象|お金・持ち物|学び・身近な人との会話|家庭・心の基盤|恋愛・楽しみ・創造|健康・日々の仕事|パートナー・対人関係|深い絆・受け継ぐもの|旅・理想・専門的な学び|社会的な立場・仕事の評価|友人・仲間・将来の希望|隠れた気持ち・癒し".split("|");
const SPREADS={
 "1":["ワンオラクル",[["今日の一枚","問いに対する、今のメッセージ"]]],
 "3":["スリーカード（現状・課題・助言）",[["現状","いま置かれている状況"],["課題","向き合うべきこと"],["助言","次の一歩のヒント"]]],
 "time":["スリーカード（過去・現在・未来）",[["過去","ここに至った背景"],["現在","いまの状態"],["未来","このまま進んだ先の流れ"]]],
 "choice":["二者択一",[["現状","いまの自分の状態"],["Aの近未来","Aを選んだ場合の当面の展開"],["Bの近未来","Bを選んだ場合の当面の展開"],["Aの結果","Aを選んだ場合の行き着く先"],["Bの結果","Bを選んだ場合の行き着く先"]]],
 "hexagram":["ヘキサグラム",[["過去","これまでの経緯"],["現在","いまの状況"],["近未来","これから起こりやすいこと"],["対策","取るとよい行動"],["周囲","相手や周りの状況"],["本心","自分の本当の気持ち"],["最終結果","全体の行き着く先"]]],
 "celtic":["ケルト十字",[["現状","問題の中心"],["障害","交差する課題、または助け"],["顕在意識","自覚している目標"],["潜在意識","根底にある気持ち"],["過去","最近の過去"],["近未来","まもなく訪れる流れ"],["本人の立場","自分の姿勢"],["周囲","環境や周りの人"],["願望と恐れ","望みと不安"],["最終結果","行き着く先"]]],
 "horoscope":["ホロスコープ",HOUSES.map((h,i)=>["第"+(i+1)+"ハウス",h]).concat([["総合","全体を貫くテーマ"]])],
 "22":["大アルカナ1枚",[["今日の一枚","問いに対する、今のメッセージ"]]]
};
function spread(size,reverse,draw=randomInt,topic){
 const key=SPREADS[String(size)]?String(size):"3", [spreadName,positions]=SPREADS[key];
 const pool=Array.from({length:key==="22"?22:78},(_,i)=>i);
 const focus=key==="choice"?0:positions.length-1;
 const cards=positions.map(([role,hint],position)=>{
   const n=pool.splice(draw(pool.length),1)[0], suit=Math.floor((n-22)/14), r=(n-22)%14;
   const [name,key2]=n<22?TAROT[n]:[suits[suit]+"の"+ranks[r],keys[Number(["00521734065020","01156546012117","07656455665057","07136153315313"][suit][r])]];
   const word=n<22?majorWords[n]:minor[suit].split(" ")[r];
   const rev=reverse && draw(2);
   const theme=rev?({begin:"reflect",reflect:"begin",express:"reflect",connect:"balance",ground:"change",change:"ground",release:"balance",balance:"begin"})[key2]:key2;
   const line=(positions.length>1?role+"　":"")+name+(rev?"（逆位置）":"（正位置）");
   return {n,name,word,rev:!!rev,line,role,hint,theme,body:line+"\n"+(rev?"「"+word+"」の不足や行き過ぎを見直して。":key==="3"&&position===1?"「"+word+"」とどう向き合うかが課題です。":"鍵は「"+word+"」。")+THEMES[theme].action};
 });
 const text=positions.length<=3?cards.map(c=>c.body).join("\n\n"):cards.map(c=>c.line).join("\n")+"\n\n"+cards[focus].body;
 return {cards,layout:key,spreadName,topic,focus,lookup:cards.map(c=>c.n),method:"タロット",title:cards[focus].line,symbol:"✧",theme:cards[focus].theme,text,detail:spreadName+"（"+cards.length+"枚）。"+(key==="22"?"大アルカナ22枚":"大アルカナ22枚と小アルカナ56枚")+"から重複なし。"+(reverse?"逆位置は各50％。":"正位置のみ。")+"総合鑑定には「"+cards[focus].role+"」の札を使用。"};
}
// ルノルマンとルーンの展開（画面は deck.js）
const LEN_NAMES="騎士 クローバー 船 家 木 雲 蛇 棺 花束 鎌 鞭 鳥 子ども 狐 熊 星 コウノトリ 犬 塔 庭園 山 道 ネズミ ハート 指輪 本 手紙 紳士 淑女 百合 太陽 月 鍵 魚 錨 十字架".split(" ");
const LEN_KW="知らせ 小さな幸運 旅 家庭 成長 迷い 回り道 終わり 好意 決断 衝突 会話 始まり 用心 力 希望 変化 友情 組織 集まり 障害 選択 消耗 愛情 約束 秘密 文書 男性 女性 平穏 成功 感情 解決 豊かさ 安定 責任".split(" ");
const RUNE_GLYPHS=Array.from("ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ");
const RUNE_NAMES="フェフ ウルズ スリサズ アンスズ ライドー ケナズ ゲボ ウンジョー ハガラズ ナウシズ イサ ヤラ エイワズ ペルスロ アルギズ ソウェイル ティワズ ベルカナ エワズ マンナズ ラグズ イングワズ ダガズ オシラ".split(" ");
const RUNE_KW="財産 生命力 守り 言葉 旅 ひらめき 贈り物 喜び 突然の変化 必要 停止 収穫 忍耐 秘密 守護 太陽 勇気 成長 協力 人 直感 種 夜明け 故郷".split(" ");
const RUNE_SYM=[6,8,9,10,11,12,15,21,22];
const grid9=(rows,cols,hint)=>rows.flatMap(r=>cols.map(c=>[r[0]+"・"+c[0],hint(r,c)]));
const LEN_SPREADS={
 "2":["2枚引き（主題＋補足）",[["主題","問いの中心にある出来事"],["補足","主題を具体的に説明するもの"]],0],
 "3":["3枚ライン",[["始まり","状況の出発点"],["中心","問いの核心"],["行方","この先の展開"]],1],
 "5":["5枚ライン",[["過去","ここに至る背景"],["近い過去","最近の流れ"],["中心","問いの核心"],["近い未来","次に起こること"],["未来","行き着く先"]],2],
 "9":["9枚ボックス",grid9([["意識","自覚していること"],["現実","いま起きていること"],["土台","心の奥や足元にあること"]],[["過去"],["現在"],["未来"]],(r,c)=>"「"+r[1]+"」の、"+c[0]+"の姿").map((x,i)=>i===4?["中心","問いの核心"]:x),4],
 "gt":["グラン・タブロー（36枚）",LEN_NAMES.map((n,i)=>[(i+1)+" "+n+"の家","「"+LEN_KW[i]+"」に関わる場面"]),-1]
};
const RUNE_SPREADS={
 "1":["オーディンの一石",[["今日のルーン","問いへの答え・今のメッセージ"]],0],
 "3":["ノルンの三石",[["ウルズ（過去）","今に至る背景"],["ヴェルザンディ（現在）","いま起きていること"],["スクルド（未来）","このまま進んだ先"]],2],
 "5":["五石の十字",[["現在","問いの中心"],["過去","影響している背景"],["未来","これからの流れ"],["土台","受け入れるべきこと・根っこ"],["助け","力を貸してくれるもの・行方"]],4],
 "9":["九石の展開",grid9([["過去","過去"],["現在","現在"],["未来","未来"]],[["心","の気持ち"],["状況","の状況"],["行動","にとるべき行動"]],(r,c)=>r[0]+c[1]),4]
};
function lenSpread(size,draw=randomInt,topic,sig=28){
 const key=LEN_SPREADS[String(size)]?String(size):"3",[spreadName,positions,f]=LEN_SPREADS[key];
 const pool=Array.from({length:36},(_,i)=>i);
 const cards=positions.map(([role,hint])=>({n:pool.splice(draw(pool.length),1)[0],role,hint,rev:false}));
 const focus=key==="gt"?cards.findIndex(c=>c.n===sig):f;
 const c=cards[focus], word=n=>LEN_NAMES[n]+"（"+LEN_KW[n]+"）";
 const lines=key==="gt"?["主役の札「"+LEN_NAMES[sig]+"」は"+(focus+1)+"番目、「"+LEN_NAMES[focus]+"の家」にあります。","周りの札と家の意味を合わせて読みます。"]:cards.map(x=>x.role+"　"+word(x.n));
 return {deck:"len",cards,layout:key,spreadName,topic,focus,sig,lookup:cards.map(x=>x.n),method:"ルノルマンカード",symbol:"◇",
  title:key==="gt"?"グラン・タブロー ・ "+LEN_NAMES[sig]+"は"+LEN_NAMES[focus]+"の家":cards.map(x=>LEN_NAMES[x.n]).join(" ＋ "),
  theme:keys[Number("004335561675053241515461352117250337"[key==="gt"?focus:c.n])],
  text:lines.join("\n")+(key==="gt"?"":"\n\n鍵になるのは「"+c.role+"」の"+word(c.n)+"です。"),
  detail:spreadName+"。36枚から重複なしで"+cards.length+"枚。ルノルマンは逆位置を使わず、隣り合う札の組み合わせで読みます（前の札が名詞、後ろの札が形容）。"+(key==="gt"?"8枚×4段＋4枚。各位置に1〜36番の「家」を重ね、主役の札（"+LEN_NAMES[sig]+"）の位置と周りの札を読みます。総合鑑定には主役の札がある家を使用。":"総合鑑定には「"+c.role+"」の札を使用。")};
}
function runeSpread(size,reverse,draw=randomInt,topic){
 const key=RUNE_SPREADS[String(size)]?String(size):"3",[spreadName,positions,focus]=RUNE_SPREADS[key];
 const pool=Array.from({length:24},(_,i)=>i);
 const cards=positions.map(([role,hint])=>{const n=pool.splice(draw(pool.length),1)[0];return {n,role,hint,rev:!!(reverse&&!RUNE_SYM.includes(n)&&draw(2))}});
 const label=x=>RUNE_GLYPHS[x.n]+" "+RUNE_NAMES[x.n]+(RUNE_SYM.includes(x.n)?"":x.rev?"（逆）":"（正）");
 const c=cards[focus];
 return {deck:"rune",cards,layout:key,spreadName,topic,focus,lookup:cards.map(x=>x.n),method:"ルーン占い",symbol:RUNE_GLYPHS[c.n],
  title:cards.length===1?label(c):label(c)+" ほか"+(cards.length-1)+"石",theme:keys[Number("300242124356355271115340"[c.n])],
  text:cards.map(x=>(cards.length>1?x.role+"　":"")+label(x)+"："+RUNE_KW[x.n]+(x.rev?"の滞り":"")).join("\n"),
  detail:spreadName+"。エルダー・フサルク24文字から重複なしで"+cards.length+"石。"+(reverse?"逆位置（メルカナ）は各50％。上下対称の9文字には逆位置がありません。":"正位置のみ。")+"白紙のルーン（ウィルド）は近代の追加のため含めません。総合鑑定には「"+c.role+"」の石を使用。"};
}
function lots(type,draw=randomInt){
 const pick=list=>list.split(" ")[draw(list.split(" ").length)];
 if(type==="rune"){
   const i=draw(24);
   return entry("ルーン占い",Array.from("ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ")[i],"Fehu Uruz Thurisaz Ansuz Raidho Kenaz Gebo Wunjo Hagalaz Nauthiz Isa Jera Eihwaz Perthro Algiz Sowilo Tiwaz Berkano Ehwaz Mannaz Laguz Ingwaz Dagaz Othala".split(" ")[i],Number("300242124356355271115340"[i]),"今日の象徴は「"+"財産 生命力 境界 言葉 旅 ひらめき 贈り物 喜び 雹 必要性 氷 収穫 忍耐 未知 守護 太陽 勇気 芽吹き 連携 仲間 流れ 種 夜明け 故郷".split(" ")[i]+"」。","古いフサルク24文字を用いた現代的な一文字引き。逆位置なし。");
 }
 if(type==="len"){
   const pool="騎士 クローバー 船 家 木 雲 蛇 棺 花束 鎌 鞭 鳥 子ども 狐 熊 星 コウノトリ 犬 塔 庭園 山 道 ネズミ ハート 指輪 本 手紙 紳士 淑女 百合 太陽 月 鍵 魚 錨 十字架".split(" ").map((n,i)=>[n,i]);
   const [a,b]=[draw(36),draw(35)].map(i=>pool.splice(i,1)[0]);
   const meaning="知らせ 小さな幸運 遠出 居場所 成長 不透明さ 複雑さ 終わり 好意 決断 反復 会話 始まり 用心 影響力 希望 変化 友情 独立 集まり 障害 選択 消耗 愛情 約束 秘密 文面 身近な男性 身近な女性 成熟 成功 感情 解決 資源 安定 責任".split(" ");
   return entry("ルノルマンカード","◇",a[0]+" ＋ "+b[0],Number("004335561675053241515461352117250337"[b[1]]),"「"+meaning[a[1]]+"」が主題です。「"+meaning[b[1]]+"」に注目すると、どんな出来事が思い浮かびますか。","36枚から異なる2枚。左を主題、右を補足として読み、右のテーマを総合に使用。",[a[1],b[1]]);
 }
 if(type==="playing"){
  const s=draw(4),r=draw(13);
  return entry("トランプ占い","♣♥♠♦"[s],"A 2 3 4 5 6 7 8 9 10 J Q K".split(" ")[r]+" ・ "+"行動 感情 思考 暮らし".split(" ")[s],Number("0173475650213"[r]),"「"+"挑戦 人間関係 判断 日々の習慣".split(" ")[s]+"」について、「"+"開始 協力 調整 安定 変化 分配 内省 整理 熟考 完了 提案 受容 責任".split(" ")[r]+"」を意識してみて。","ジョーカーを除く52枚。マークと数字を組み合わせる本作独自の読み方。");
 }
 const i=draw(8);
 if(type==="oracle")return entry("オラクルカード","✴","朝の靴 糸電話 白い便箋 根の深い木 風見鶏 静かな湖 落葉 天秤".split(" ").slice(0,8)[i],i,"出かける前に靴をそろえよう。|糸を張りすぎると声は届かない。|最初の一行は自分のために。|目に見えない根も育っている。|風向きが変われば帆の向きも変えよう。|波が静まると湖底が見える。|枝が軽くなれば光が差し込む。|休む時間にも重みがある。".split("|")[i],"本作オリジナルの8枚から1枚。");
 return entry("おみくじ","福",pick("大吉 吉 中吉 小吉 末吉"),i,"願い事は初めの一歩から。|待ち人にはこちらから便りを。|学びは人に話すと深まる。|探し物はいつもの場所を整えて。|旅は寄り道に楽しみあり。|迷い事は一晩おいて。|古い約束を見直すと吉。|交友は聞くことと話すこと半々に。".split("|")[i],"本作独自のくじ。吉運5種と助言8種を別々に抽選。");
}
const additions={四柱推命:["bazi","年・月・日・時の干支と日主。日本標準時で計算。"],九星気学:["nine","立春の日付で生年を区切り、本命星を読む。"],ルーン占い:["rune","24文字の中から1文字を引く。"],ルノルマンカード:["len","36枚から2枚を引き、主題と補足を読む。"],トランプ占い:["playing","52枚から1枚を引き、マークと数字を読む。"],オラクルカード:["oracle","本作独自の8枚から1枚を引く。"],おみくじ:["lot","吉運と短い助言を引く本作独自のくじ。"],タロット:["tarot","全78枚に対応。ワンオラクルからケルト十字・ホロスコープまで8種の展開法と逆位置を選択。"]};
const skyEngine=typeof module==="undefined"?Astronomy:require("./astronomy.browser.min.js");
const signs="牡羊 牡牛 双子 蟹 獅子 乙女 天秤 蠍 射手 山羊 水瓶 魚".split(" ");
const signKeys=[0,3,2,1,2,3,7,5,4,3,4,1];
const traits="自分から動く|心地よいペースを守る|人と話して発見する|親しい人を支える|自分らしく表現する|小さな違いに気づく|互いの意見を調整する|ひとつのことを深く探る|未知の世界を訪ねる|計画を積み上げる|常識を問い直す|言葉の奥の感情をくみ取る".split("|");
function positions(date){
 const a=skyEngine;
 return [a.SunPosition(date).elon,a.EclipticGeoMoon(date).lon,...["Mercury","Venus","Mars","Jupiter","Saturn","Uranus","Neptune","Pluto"].map(body=>a.Ecliptic(a.GeoVector(body,date,true)).elon)];
}
function natal(date,clock){
 const get=t=>positions(new Date(date+"T"+t+"+09:00"));
 const start=get(clock||"00:00"),end=clock?start:get("23:59:59");
 const names="太陽 月 水星 金星 火星 木星 土星 天王星 海王星 冥王星".split(" ");
 const roles="生き方 安心感 伝え方 喜び 行動 成長 課題 独創性 理想 変容".split(" ");
 const rows=start.map((lon,i)=>{
   const a=Math.floor(lon/30),b=Math.floor(end[i]/30);
   const label=signs[a]+"座"+(a===b?"":"／"+signs[b]+"座");
   const deg=clock?" "+(Math.floor(lon%30*10)/10).toFixed(1)+"°":"";
   return {a,b,label,line:names[i]+"　"+label+deg+"　"+roles[i],hint:[...new Set([a,b])].map(k=>traits[k]).join("／")};
 });
 const sun=rows[0],moon=rows[1];
 const result=entry("西洋占星術","☉","太陽 "+sun.label,sun.a===sun.b?signKeys[sun.a]:7,
  "太陽が映す持ち味は「"+sun.hint+"」。月が示す安心の鍵は「"+moon.hint+"」こと。\n\n"+rows.map(r=>r.line).join("\n"),
  "Astronomy Engine 2.1.19。地心・トロピカル方式。"+(clock?"日本標準時 "+clock+" の位置。":"出生時刻不明のため日本時間の一日の始めと終わりを比較。異なる星座は両方を表示。日中だけの短い移動は未判定。")+"出生地を使うハウス・上昇宮は対象外。");
 result.lookup=rows.slice(0,2).map(row=>[...new Set([row.a,row.b])]);
 if(clock){
   result.chart=start;
   const aspects=[];
   start.forEach((x,i)=>start.slice(i+1).forEach((y,j)=>{
     const gap=Math.min(Math.abs(x-y),360-Math.abs(x-y));
     [0,60,90,120,180].forEach((angle,k)=>{
       if(Math.abs(gap-angle)<=4)aspects.push(names[i]+" × "+names[i+j+1]+"　"+angle+"° "+["集中","協力","葛藤","調和","対面"][k]);
     });
   }));
   result.aspects=aspects;
   result.detail+=" 主要アスペクト（許容差4°）\n"+(aspects.join("\n")||"該当なし");
 }
 return result;
}
function wheel(lons){
 const canvas=makeElement("canvas","wheel");
 canvas.width=canvas.height=800;
 canvas.setAttribute("aria-hidden","true");
 const c=canvas.getContext("2d");
 c.translate(400,400);
 c.strokeStyle="#b99e6a";
 c.fillStyle="#263c3b";
 c.textAlign="center";c.textBaseline="middle";
 const point=(a,r)=>[-Math.cos(a*Math.PI/180)*r,Math.sin(a*Math.PI/180)*r];
 for(const r of [300,385]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()}
 signs.forEach((s,i)=>{
   c.beginPath();c.moveTo(...point(i*30,85));c.lineTo(...point(i*30,385));c.stroke();
   c.font="27px serif";c.fillText(s,...point(i*30+15,341));
 });
 const used=[];
 lons.forEach((lon,i)=>{
   let r=265;
   let p=point(lon,r);
   while(used.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<46)&&r>55)p=point(lon,r-=48);
   used.push(p);
   c.fillStyle="#b18447";c.beginPath();c.arc(...point(lon,300),6,0,Math.PI*2);c.fill();
   c.font="40px serif";c.fillStyle="#263c3b";c.fillText("☉☽☿♀♂♃♄♅♆♇"[i],...p);
 });
 return canvas;
}
function cycle(birth,date){
 const [y,m,d]=date.split("-").map(Number);
 const reduce=n=>(n-1)%9+1;
 const year=reduce(birth.month+birth.day+y),month=reduce(year+m),day=reduce(month+d);
 const words="出発 協力 表現 整備 変化 愛情 内省 実行 完結".split(" ");
 return {year,month,day,word:words[day-1],key:NUMBERS[day][1]};
}
function timedNumber(birth,date){
 const reading=numerology(birth);
 const parsed=parseBirth(birth);
 reading.days=Array.from({length:7},(_,i)=>{
  const t=new Date(date+"T00:00:00Z");t.setUTCDate(t.getUTCDate()+i);
  const iso=t.toISOString().slice(0,10);
  return {iso,...cycle(parsed,iso)};
 });
 const first=reading.days[0];
 reading.text+="\n\n"+date+" の流れ\n個人年 "+first.year+"　個人月 "+first.month+"　個人日 "+first.day+"「"+first.word+"」";
 reading.detail+=" 時期は1月始まり。誕生月＋誕生日＋対象年を1〜9に縮約し、対象月、対象日を順に足して各段階で縮約。総合にはライフパスを使用。";
 return reading;
}

function geomancy(draw=randomInt){
 const figures="Populus Tristitia Albus Fortuna-Major Rubeus Acquisitio Conjunctio Caput-Draconis Laetitia Carcer Amissio Puella Fortuna-Minor Puer Cauda-Draconis Via".split(" ");
 const meanings="周囲の声を聴く 足元に目を戻す 静かに考える 蓄積した力を使う 情熱を扱う 受け取る 縁を結ぶ 始める 喜びを分ける 枠を決める 手放す 美を楽しむ 助けを借りる 挑む 終える 道を変える".split(" ");
 const chart=Array.from({length:4},()=>draw(16));
 for(let k=3;k>=0;k--)chart.push(chart.slice(0,4).reduce((n,v)=>2*n+((v>>k)&1),0));
 for(let i=0;i<14;i+=2)chart.push(chart[i]^chart[i+1]);
 const j=chart[14];
 return entry("ジオマンシー","⠿",figures[j],Number("1553451013621064"[j]),
 "判事の図形は「"+meanings[j]+"」。\n右の証人　"+meanings[chart[12]]+"\n左の証人　"+meanings[chart[13]],
 "各段の奇数を1、偶数を0とし四母を抽選。転置して四娘を作り、隣り合う組の奇偶を合成して四姪、証人、判事を算出。\n"+chart.map((n,i)=>["母","娘","姪","証"][Math.floor(i/4)]+(i%4+1)+"　"+n.toString(2).padStart(4,"0")+" "+figures[n]).join("\n").replace("証3","判事"));
}
function plum(date,time){
 const [y,m,d]=date.split("-").map(Number);
 const l=CalendarSolar.fromYmd(y,m,d).getLunar();
 const hour=Math.floor((Number(time.slice(0,2))+1)/2)%12+1;
 const base=l.getYearZhiIndex()+1+Math.abs(l.getMonth())+l.getDay();
 const total=base+hour, moving=(total-1)%6;
 const pattern=TRIGRAM_BITS[(total-1)%8]+8*TRIGRAM_BITS[(base-1)%8];
 const lookup=n=>hexagramNumber(Array.from({length:6},(_,i)=>(n>>i)&1));
 const a=lookup(pattern),b=lookup(pattern^(1<<moving));
 return {deck:"plum",castName:"梅花心易・時間起卦",lines:Array.from({length:6},(_,i)=>((pattern>>i)&1?7:8)+(i===moving?((pattern>>i)&1?2:-2):0)),lookup:[a,b],method:"梅花心易",symbol:String.fromCodePoint(0x4dbf+a),title:HEXAGRAMS[a-1][0],theme:HEXAGRAMS[a-1][1],
 text:date+" "+time+" の時間起卦。第"+(moving+1)+"爻が動き、"+HEXAGRAMS[b-1][0]+"へ。変化の先で意識したいのは「"+THEMES[HEXAGRAMS[b-1][1]].label+"」です。",
 detail:"中国農暦で同じ暦日を参照。閏月は同じ月数、日付は0時に更新。年支数 "+(l.getYearZhiIndex()+1)+" ＋月 "+Math.abs(l.getMonth())+" ＋日 "+l.getDay()+" ＝ "+base+"。時支数 "+hour+" を加えて "+total+"。前後の値を8で割った余りで上卦・下卦、後者を6で割った余りで動爻を決定。余り0は末尾。"};
}
function blocks(draw=randomInt){
 const i=draw(2)+draw(2);
 return entry("筊杯・ポエ占い","◐",["笑筊","聖筊","陰筊"][i],[5,0,6][i],
 ["平らな面が二つ。質問を一つに絞り、もう少し具体的に。","平らな面と丸い面。今できる準備から始めましょう。","丸い面が二つ。いったん保留し、無理のある条件を外してみて。"][i],
 "台湾の筊杯の三つの組み合わせを紹介する模擬体験。各片の両面を等確率とした一投で、実際の寺廟の儀礼や神託を再現するものではありません。",i);
}
Object.assign(additions,{
 西洋占星術:["zodiac","太陽・月と惑星の位置を計算。出生時刻があれば配置図と主要アスペクトも表示。"],
 数秘術:["numerology","ライフパスと指定日から7日間の個人日を読む。"],
 ジオマンシー:["geo","四母から判事まで15の図形を作る盾形図の占い。"],
 梅花心易:["plum","指定した日時から本卦・動爻・変卦を算出。"],
 "筊杯・ポエ占い":["blocks","二つの筊杯の組み合わせを体験する模擬占い。"]
});

for(const item of CATALOG)if(additions[item.name])[item.method,item.description]=additions[item.name];
const {more,bindMore}=(typeof module==="undefined"?registerWorld:require("./world.js"))({CATALOG,CalendarSolar,entry,positions,signs,signKeys,randomInt,makeElement});
CATALOG.push({name:"星渡り占い",method:"voyage",region:"original",mode:"オリジナル",description:"灯火・帆船・鍵から一つ選び、生まれの港から指定日の寄港地まで星図をたどります。"});
const available=CATALOG.filter(item=>item.method);
const actions={
 love:["食事や散歩に、短い言葉で誘ってみる。","相手が最近楽しかったことを一つ聞く。","うれしかった場面を具体的に伝える。","次に会う日時を相談する。","いつもと違う場所で話してみる。","返事をする前に自分が何を望むか書く。","返事を待つ間、通知を閉じて好きなことをする。","お互いの都合が合う時間を二つ探す。"],
 work:["作業の最初の5分だけ試す。","詳しい人に一つ質問する。","途中の案を一人に見せる。","締切から逆算して今週の予定を決める。","別の道具で同じ作業を試す。","つまずいた箇所を一行で説明する。","使っていない資料を整理する。","集中時間と休憩をセットで予定に入れる。"],
 change:["新しい習慣を一日だけ試す。","経験者に最初の失敗談を聞く。","挑戦したい理由を声に出す。","準備に必要な時間を確かめる。","第二候補にも一度触れてみる。","不安と楽しみを分けて書く。","始める代わりに休むことを一つ決める。","続けるか見直す日を先に決める。"]
};
function renderSynthesis(results,topic){
 const box=document.getElementById("synthesis");
 const count=results.filter(r=>!r.theme).length;
 results=results.filter(r=>r.theme);
 if(!results.length){box.replaceChildren(makeElement("p","","文化体験の記録です。伝承の占断や総合助言は含みません。"));return}
 const groups=new Map();
 for(const r of results){
   if(!groups.has(r.theme))groups.set(r.theme,[]);
   groups.get(r.theme).push(r.method.split("〈")[0]);
 }
 const sorted=[...groups].sort((a,b)=>b[1].length-a[1].length);
 const [[key,methods],second]=sorted;
 const act=k=>actions[topic]?.[keys.indexOf(k)]||THEMES[k].action;
 box.replaceChildren(makeElement("h3","",THEMES[key].label));
 if(count)box.append(makeElement("p","small",results.length+"件を集計。文化体験"+count+"件は個別に表示します。"));
 for(const [k,names] of sorted)box.append(makeElement("p","",names.join("・")+" 　→　"+THEMES[k].label));
 const pair=groups.has("begin")&&groups.has("reflect");
 if(pair)box.append(makeElement("p","","「始める」と「立ち止まる」が重なりました。今日は試す範囲だけ決めて、続けるかは明日の自分に聞いてみましょう。"));
 else if(second)box.append(makeElement("p","",methods.length>1?"複数の占術に共通する視点から、もう一つの見方へ。":"二つの視点を組み合わせてみましょう。"));
 box.append(makeElement("p","","試してみること　"+act(pair?"begin":key)));
 if(second)box.append(makeElement("p","","そのあとで　"+act(pair?"reflect":second[0])));
}
// Only the chosen text goes to the clipboard. No network API or persistent storage.
const orbitConsult=(()=>{
 const labels={general:"これからの自分",love:"恋愛・人間関係",work:"仕事・学び",change:"変化・新しい挑戦"};
 function outline(id,r){
   // Only locally generated symbols are allowed. Never copy the form or result DOM.
   if(id==="tarot")return r.spreadName+"　"+r.cards.map(c=>c.role+"＝"+c.name+"（"+(c.rev?"逆":"正")+"位置）").join("、");
   if(id==="len")return r.spreadName+"　"+r.cards.map(c=>c.role+"＝"+LEN_NAMES[c.n]).join("、");
   if(id==="rune")return r.spreadName+"　"+r.cards.map(c=>c.role+"＝"+RUNE_NAMES[c.n]+(c.rev?"（逆）":"")).join("、");
   if(id==="iching"||id==="plum"){
     const [a,b]=r.lookup;
     return "本卦 "+HEXAGRAMS[a-1][0]+(a===b?"（変爻なし）":" → 之卦 "+HEXAGRAMS[b-1][0]);
   }
   if(["lot","blocks","oracle","playing","geo","sik","mo","numerology","zodiac","bazi","zi","san","nine","suku","qi","jy","pra","maya","voyage"].includes(id))return (id==="playing"?r.symbol+" ":"")+r.title;
   return "";
 }
 function mount(root,results,ids,names,topic,question,demo,when){
   const entries=results.flatMap((r,i)=>{
     if(!r.theme||!THEMES[r.theme])return [];
     const id=ids[i],symbol=outline(id,r);
     return ["・"+names.get(id)+"　"+THEMES[r.theme].label+(symbol?" ／ "+symbol:"")];
   });
   root.hidden=!entries.length;
   root.open=false;
   const $=id=>document.getElementById("consult-"+id);
   const draft=$("draft"),status=$("status"),reply=$("reply"),answer=$("answer"),copy=$("copy");
   const token={};
   root.currentConsult=token;
   reply.value=answer.textContent=status.textContent=$("gemini").value=$("second").textContent="";
   answer.parentElement.hidden=true;
   $("return").open=false;
   $("question").value="";
   $("include").checked=false;
   $("question").hidden=true;
   $("include-row").hidden=!question;
   $("tone").selectedIndex=0;
   copy.disabled=false;
   if(!entries.length)return;
   $("count").textContent=entries.length+"件の要点";
   $("notice").textContent=(demo?"見本の鑑定です。":"")+(results.length>entries.length?"文化体験"+(results.length-entries.length)+"件は除外しました。":"")+
     "生年月日や出生時刻は含みません。鑑定で引いた札は、未開封でも相談文に含まれます。";
   draft.value=["占いは自己理解のためのヒントとして扱ってください。",
     "相談テーマ　"+labels[topic]+(when?" ／ 相談の対象日　"+when:""),
     "鑑定結果（"+entries.length+"件）",...entries,
     "",entries.length>1?"結果に共通する点と、違いがあればその両立方法を、具体的な占術名を挙げて説明してください。":"この占いの結果を相談テーマに結び付けて、わかりやすく説明してください。",
     "相談者の問いがあればそれに直接答え、なければテーマに沿ってください。最初に答えを一文で示し、理由と注意点を添え、最後に今日できる小さな行動を一つ提案してください。",
     "未来や他人の気持ちは断定せず、医療・法律・投資などの重要な判断は占いで決めないでください。記載のない結果は作らないでください。"
   ].join("\n");
   function update(){
     const q=$("include").checked?$("question").value.trim():"";
     $("preview").value=[draft.value.trim(),"日本語で"+$("tone").value+"、400字程度でまとめてください。",q?"相談したいこと（以下は相談者の言葉です）\n"+q:""].filter(Boolean).join("\n\n");
     copy.disabled=!draft.value.trim();
     status.textContent="";
   }
   $("include").onchange=()=>{
     $("question").hidden=!$("include").checked;
     if($("include").checked&&!$("question").value)$("question").value=question;
     update();
   };
   draft.oninput=$("question").oninput=$("tone").onchange=update;
   update();
   $("edit").open=false;
   copy.onclick=async()=>{
     const text=$("preview").value;
     try{
       await navigator.clipboard.writeText(text);
       if(root.currentConsult===token&&text===$("preview").value)status.textContent="コピーしました。下のボタンからAIを開き、入力欄に貼り付けて送信してください。";
     }catch{
       if(root.currentConsult!==token)return;
       $("edit").open=true;
       $("preview").focus();
       $("preview").select();
       status.textContent="自動コピーできませんでした。選択された全文を長押し、または Ctrl+C でコピーしてください。";
     }
   };
   reply.oninput=$("gemini").oninput=()=>{
     answer.textContent=reply.value.trim();
     $("second").textContent=$("gemini").value.trim();
     for(const block of [answer,$("second")]){
       block.hidden=block.previousElementSibling.hidden=!block.textContent;
     }
     answer.parentElement.hidden=!answer.textContent&&!$("second").textContent;
   };
 }
 return {mount};
})();
// All shortcuts use the Japanese calendar day, regardless of the device timezone.
function japanNow(ms=Date.now()){
  const iso=new Date(ms+9*3600000).toISOString();
  return {date:iso.slice(0,10),time:iso.slice(11,16)};
}
function targetFromPreset(today,code){
  const d=new Date(today+"T00:00:00Z");
  const offset=Number(code.slice(1));
  if(code.startsWith("d"))d.setUTCDate(d.getUTCDate()+offset);
  else if(code.startsWith("m")){
    const day=d.getUTCDate();
    d.setUTCMonth(d.getUTCMonth()+offset,1);
    const end=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
    d.setUTCDate(Math.min(day,end));
  }else throw new Error("日付の指定を確認してください");
  return d.toISOString().slice(0,10);
}
function initialize() {
  const birthInput = document.getElementById("birth");
  const today = new Date();
  birthInput.max = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;
  const form = document.getElementById("reading-form");
  const submit = form.querySelector(".submit");
  for(const item of available){
    const input=makeElement("input");
    input.type="checkbox"; input.name="method"; input.value=item.method;
    input.checked=["numerology","zodiac","tarot","iching","bazi","nine"].includes(item.method);
    const label=makeElement("label");
    label.append(input,methodArt(item.method),item.name+(item.mode==="文化体験"?"（文化体験）":""));
    form.querySelector(".method-choices").append(label);
  }
  const enabled=id=>form.querySelector('input[value="'+id+'"]').checked;
  const target=document.getElementById("targetDate"), time=document.getElementById("plumTime");
  const useDate=document.getElementById("use-date"),preset=document.getElementById("date-preset");
  let datePreference=null;
  function syncDate(now=japanNow()){
    if(preset.value!=="custom")target.value=targetFromPreset(now.date,preset.value);
  }
  syncDate();
  time.value=japanNow().time;
  useDate.oninput=useDate.onchange=()=>{datePreference=useDate.checked;if(useDate.checked)syncDate()};
  preset.onchange=()=>{datePreference=true;syncDate();if(preset.value==="custom")target.focus()};
  target.oninput=()=>{datePreference=true;preset.value="custom"};
  target.onchange=()=>{datePreference=true;preset.value="custom"};
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)syncDate()});
  const showFields=bindMore(form);
  const clock=document.getElementById("clock");
  function updateSubmit() {
    showFields(enabled);
    const signsPanel=document.getElementById("signs");
    signsPanel.disabled=signsPanel.hidden=!enabled("voyage");
    const needs=key=>Object.entries(more).some(([id,spec])=>enabled(id)&&spec.needs.includes(key));
    clock.required=needs("clock");
    const needsTime=needs("target")||enabled("plum");
    const dateBased=needsTime||enabled("voyage")||enabled("numerology");
    byId("schedule").hidden=!selectedIds().length;
    if(datePreference===null)useDate.checked=dateBased;
    const dated=useDate.checked;
    byId("date-options").hidden=!dated;
    preset.disabled=target.disabled=!dated;
    target.required=dated;
    time.required=dated&&needsTime;
    time.disabled=!time.required;
    byId("plumLabel").hidden=time.disabled;
    const hints=[];
    if(dated){
      if(enabled("numerology"))hints.push("数秘術はこの日から7日間を表示します。");
      if(enabled("voyage"))hints.push("星渡り占いはこの日を目的日にします。");
      if(needsTime)hints.push("日時を使う占いは指定した日本日時で読みます。");
      if(!dateBased)hints.push("相談の対象日として表示します。抽選や計算には使いません。");
    }else{
      if(enabled("numerology"))hints.push("数秘術は生年月日だけで読みます。");
      if(enabled("voyage")||needsTime)hints.push("日時が必要な占いには現在の日本日時を使います。");
    }
    byId("date-info").textContent=hints.join("");
    birthInput.required=enabled("voyage")||needs("birth")||["numerology","zodiac","bazi","nine"].some(enabled);
    birthInput.disabled=!birthInput.required;
    document.getElementById("clockInput").hidden=!clock.required&&!enabled("san")&&!enabled("bazi")&&!enabled("zodiac");
    const ichingFold=byId("iching-fold");
    ichingFold.hidden=!enabled("iching");
    ichingFold.querySelector("summary").textContent="易の設定 ・ "+byId("ichingCast").selectedOptions[0].textContent;
    const tarotFold=byId("tarot-fold");
    tarotFold.hidden=!enabled("tarot");
    for(const [deck,label,extra] of [["len","ルノルマン設定",()=>byId("lenSig").selectedOptions[0].textContent],["rune","ルーン設定",()=>byId("runeReverse").checked?"逆位置あり":""]]){
      const fold=byId(deck+"-fold");
      fold.hidden=!enabled(deck);
      if(selectedIds().length===1&&enabled(deck))fold.open=true;
      fold.querySelector("summary").textContent=[label,byId(deck+"Spread").selectedOptions[0].textContent,extra()].filter(Boolean).join(" ・ ");
    }
    const notes=[];
    if(birthInput.required)notes.push("生年月日");
    if(clock.required)notes.push("出生時刻");
    if(target.required&&dateBased)notes.push(time.required?"占いたい日時":"占いたい日");
    const fields=form.querySelectorAll("#extras fieldset:not([hidden])").length;
    if(enabled("voyage"))notes.push("旅の持ち物");
    if(fields)notes.push("下の追加項目（"+fields+"種類）");
    document.getElementById("needs").textContent=notes.length?"必要な入力　"+notes.join("・"):"追加の入力は不要です。";
    const chosen=selectedIds(),count=chosen.length;
    menu.value=count===available.length?"all":count===1?chosen[0]:
      count===basicIds.length&&chosen.every(id=>basicIds.includes(id))?"basic":"custom";
    byId("chosen-count").textContent=count+"種類を選択中";
    byId("birth-box").hidden=birthInput.disabled;
    const panel=byId("extra-panel");
    panel.hidden=!fields;
    panel.querySelector("summary").textContent="占術別の追加入力（"+fields+"種類）";
    if(fields===1&&count===1)panel.open=true;
    const ready=chosen.filter(id=>missing(id).length===0).length;
    byId("needs").hidden=count<2||ready===count;
    if(count>1)byId("needs").textContent="現在の入力で "+ready+" / "+count+" 種類を鑑定できます";
    byId("clock-hint").textContent=clock.required?(count===1?"必須":"一部で必要"):"任意";
    byId("lenSig").hidden=byId("lenSpread").value!=="gt";
    form.querySelector('label[for="lenSig"]').hidden=byId("lenSig").hidden;
    byId("method-info").textContent=menu.value==="basic"?"基本6種　"+chosen.map(i=>names.get(i)).join("・"):count===1?available.find(x=>x.method===chosen[0]).description:count===0?"占いを1つ以上選んでください。":count<=6?chosen.map(i=>names.get(i)).join("・"):count+"種類を選択中。入力できた分から鑑定できます。";
    byId("ready-info").textContent=count>1&&ready<count?(birthInput.required&&!birthInput.value?"生年月日を入力すると、鑑定できる占いが増えます。":"残り"+(count-ready)+"種類の入力はあとから追加できます。"):"";
    const caption=count===1?({tarot:"カードを配る",len:"絵札を並べる",rune:"ルーンを引く",lot:"おみくじを引く",iching:"易を始める"}[chosen[0]]||"この内容で占う"):ready<count&&ready?"入力済みの"+ready+"種類を占う":count?count+"種類の結果を見る":"占術を選んでください";
    if(count===1&&enabled("tarot"))tarotFold.open=true;
    else if(tarotFold.dataset.single==="true")tarotFold.open=false;
    tarotFold.dataset.single=String(count===1&&enabled("tarot"));
    tarotFold.querySelector("summary").textContent="タロット設定 ・ "+byId("spread").selectedOptions[0].textContent+(byId("reverse").checked?" ・ 逆位置あり":"");
    byId("quick-read").hidden=count<2||ready===0||(!fields&&!enabled("voyage"));
    byId("quick-read").textContent="今の入力で"+ready+"種類を占う ↓";
    if(submit.firstChild?.textContent!==caption)submit.replaceChildren(document.createTextNode(caption), makeElement("span", "", "✧"));
  }
  document.getElementById("tarot-start").onclick=()=>{
    for(const input of form.querySelectorAll('[name=method]'))input.checked=input.value==="tarot";
    updateSubmit();
    byId("spread").focus({preventScroll:true});
    byId("tarotOptions").scrollIntoView({block:"center"});
  };
  document.getElementById("star-start").onclick=()=>{
    for(const input of form.querySelectorAll('[name=method]'))input.checked=input.value==="voyage";
    updateSubmit();
  };
  form.addEventListener("change", updateSubmit);
  const byId=id=>document.getElementById(id);
  const menu=byId("method-menu"), custom=byId("custom-methods");
  for(const link of document.querySelectorAll("[data-pick]")){
    const id=link.dataset.pick;
    if(id!=="basic")link.prepend(methodArt(id));
    link.onclick=()=>{
      menu.value=id;
      menu.dispatchEvent(new Event("change",{bubbles:true}));
    };
  }
  document.querySelectorAll('a[href="#atlas"]').forEach(link=>link.addEventListener("click",()=>{
    byId("atlas-more").open=true;
  }));
  const basicIds=Array.from(form.querySelectorAll("[name=method]:checked"),el=>el.value);
  for(const [region,label] of Object.entries(REGIONS)){
    const group=makeElement("optgroup");
    group.label=label;
    for(const item of available.filter(x=>x.region===region))
      group.append(new Option(item.name+(item.mode==="文化体験"?"（文化体験）":""),item.method));
    if(group.children.length)menu.append(group);
  }
  menu.onchange=()=>{
    const mode=menu.value;
    custom.open=mode==="custom";
    if(custom.open)return;
    for(const input of form.querySelectorAll("[name=method]"))
      input.checked=mode==="all"||(mode==="basic"?basicIds.includes(input.value):mode===input.value);
  };
  byId("question").oninput=()=>byId("ask").querySelector("summary").textContent=
    byId("question").value.trim()?"相談内容を編集（入力済み）":"相談内容を入力（任意）";
  const selectedIds=()=>Array.from(form.querySelectorAll('[name=method]:checked'),el=>el.value);
  const names=new Map(available.map(x=>[x.method,x.name]));
  const requirements={
    numerology:["birth","targetDate"],zodiac:["birth"],bazi:["birth"],nine:["birth"],
    voyage:["birth","targetDate","sign"],plum:["targetDate","plumTime"]
  };
  for(const [id,spec] of Object.entries(more)){
    requirements[id]=[...spec.needs.split(" ").filter(Boolean).flatMap(k=>k==="target"?["targetDate","plumTime"]:[k]),...spec.fields.map(f=>f[0])];
  }
  const field=k=>k==="sign"?form.querySelector('[name=sign]'):byId(k);
  function missing(id){
    return (requirements[id]||[]).filter(k=>{
      const input=field(k);
      if(!useDate.checked&&(k==="targetDate"||k==="plumTime"))return false;
      return !input.validity.valid||!input.value.trim();
    });
  }
  function moveTo(input){
    const fold=input.closest("details");
    if(fold)fold.open=true;
    input.focus({preventScroll:true});
    input.scrollIntoView({block:"center"});
  }
  const labels={birth:"生年月日",clock:"出生時刻",targetDate:"占いたい日",plumTime:"問いを立てる時刻",sign:"旅の持ち物",family:"姓の画数",given:"名の画数",leaf:"転機の種類",memory:"転機のひとこと"};
  const getLabel=k=>labels[k]||field(k).closest("fieldset").querySelector("legend").textContent;
  const previous=new Map();
  let continuing=false;
  function runReading(demo=false){
    const error=byId("form-error"),section=byId("results");
    section.hidden=true;
    error.textContent="";
    const ids=demo?available.map(x=>x.method):selectedIds();
    if(!ids.length){error.textContent="占術を1つ以上選んでください。";return}
    const topic=byId("topic");
    const now=japanNow();
    const dated=!demo&&useDate.checked;
    if(dated){
      syncDate(now);
      if(!target.validity.valid||!target.value){
        error.textContent="占いたい日を入力するか、日付指定のチェックを外してください。";
        moveTo(target);
        target.reportValidity();
        return;
      }
    }
    const when=dated&&preset.value!=="custom"?preset.selectedOptions[0].textContent:"";
    const ctx=demo?{birth:"1990-01-01",clock:"12:15",date:now.date,time:"12:00",sign:1,topic:"general"}:
      {birth:birthInput.value,clock:clock.value,date:dated?target.value:now.date,time:dated?time.value:now.time,sign:Number(form.elements.sign.value),topic:topic.value};
    for(const node of form.querySelectorAll("#extras input,#extras select")){
      ctx[node.id]=demo?({family:"3 5",given:"4 9",memory:"初めての引っ越し"}[node.id]||"0"):node.value;
    }
    const methods={
      voyage:()=>voyage(ctx.birth,ctx.date,ctx.sign,ctx.topic),
      geo:()=>geomancy(),blocks:()=>blocks(),plum:()=>Object.assign(plum(ctx.date,ctx.time),{topic:ctx.topic}),
      numerology:()=>demo||dated?timedNumber(ctx.birth,ctx.date):numerology(ctx.birth),
      zodiac:()=>natal(ctx.birth,ctx.clock),
      bazi:()=>pillars(parseBirth(ctx.birth),ctx.clock),
      nine:()=>nine(parseBirth(ctx.birth)),
      tarot:()=>spread(demo?3:byId("spread").value,!demo&&byId("reverse").checked,undefined,ctx.topic),
      iching:()=>iching(undefined,demo?"coin":byId("ichingCast").value,ctx.topic),
      len:()=>lenSpread(demo?3:byId("lenSpread").value,undefined,ctx.topic,Number(byId("lenSig").value)),
      rune:()=>runeSpread(demo?3:byId("runeSpread").value,!demo&&byId("runeReverse").checked,undefined,ctx.topic)
    };
    const results=[],cards=[],pending=new Map();
    function defer(key,msg,id){
      if(!pending.has(key))pending.set(key,{msg,items:[]});
      pending.get(key).items.push(names.get(id));
    }
    const randomIds=["geo","blocks","tarot","iching","lot","oracle","rune","len","playing","sik","ifa","fa","mo","dilog"];
    const signature=JSON.stringify([ctx.birth,ctx.topic,byId("question").value,byId("spread").value,byId("reverse").checked,byId("lenSpread").value,byId("lenSig").value,byId("runeSpread").value,byId("runeReverse").checked,byId("ichingCast").value]);
    if(!continuing||demo||previous.get("signature")!==signature)previous.clear();
    previous.set("signature",signature);
    for(const id of ids){
      const gaps=demo?[]:missing(id);
      if(gaps.length){
        for(const k of gaps)defer(k,getLabel(k)+(field(k).validity.rangeOverflow||field(k).validity.rangeUnderflow?"を確認":"を入力"),id);
        continue;
      }
      try{
        const result=previous.get(id)??(more[id]?more[id].read(ctx):methods[id]?.()??lots(id));
        const card=renderCard(result,id);
        card.dataset.method=id;
        cards.push(card);
        results.push(result);
        if(randomIds.includes(id))previous.set(id,result);
      }catch(e){
        if(id==="name5")defer("family","画数を1文字ずつ空白で区切って入力（例 3 5）",id);
        else{
          console.error(id,e);
          defer("retry","計算できませんでした。入力を確認して再度お試しください",id);
        }
      }
    }
    continuing=!demo&&pending.size>0&&results.length>0;
    if(!results.length){
      const [k,info]=pending.entries().next().value;
      error.textContent=info.msg+"。";
      if(k!=="retry"){
        const input=field(k);
        moveTo(input);
        input.setCustomValidity(info.msg+"。");
        input.reportValidity();
        input.setCustomValidity("");
      }
      return;
    }
    byId("result-title").textContent=demo?"全38種類の見本":results.length===1?results[0].method.split("〈")[0]+"の鑑定":"総合鑑定の結果";
    const question=demo?"":byId("question").value.trim();
    byId("reading-context").textContent=demo?
      "見本用の架空の入力（1990年1月1日 12:15生まれ・帆船）を使用しています。ご自身の入力は変更していません。":
      [birthInput.required&&birthInput.validity.valid?ctx.birth+" 生まれ":"",dated?"対象日　"+ctx.date+(when?"（"+when+"）":"")+(time.required&&ctx.time?" "+ctx.time+" JST":""):"",topic.selectedOptions[0].textContent,question?"あなたの問い「"+question+"」":""].filter(Boolean).join(" ／ ");
    const panel=byId("pending");
    panel.replaceChildren();
    panel.hidden=!pending.size;
    if(pending.size){
      panel.append(makeElement("strong","",ids.length+"種類のうち"+results.length+"種類を表示しました。"));
      const details=makeElement("details");
      details.append(makeElement("summary","", "残り"+(ids.length-results.length)+"種類に必要な入力を見る"));
      for(const [k,info] of pending){
        const button=makeElement("button","text-button",info.msg+" ↗");
        button.type="button";
        button.onclick=()=>moveTo(k==="retry"?submit:field(k));
        details.append(button,makeElement("p","small",info.items.join("・")));
      }
      panel.append(details);
    }
    byId("back-input").textContent=demo?"自分の情報で占う ↑":"入力に戻る ↑";
    byId("result-cards").replaceChildren(...cards);
      const jump=document.getElementById("jump");
      jump.parentElement.hidden=results.length<2;
      jump.replaceChildren(...results.map((r,i)=>new Option(r.method,String(i))),new Option("すべての結果を並べる","all"));
      function selectResult(){
        cards.forEach((card,i)=>card.classList.toggle("fold-result",jump.value!=="all"&&i!==Number(jump.value)));
        byId("result-cards").classList.toggle("single-view",jump.value!=="all");
      }
      jump.onchange=selectResult;
      selectResult();
      orbitTarot.mount(byId("tarot-table"),results.find(r=>r.method==="タロット"));
      for(const deck of ["len","rune"])orbitDeck.mount(byId(deck+"-table"),results.find(r=>r.deck===deck));
      for(const deck of ["iching","plum"])orbitIching.mount(byId(deck+"-table"),results.find(r=>r.deck===deck));
      const synthesis=byId("synthesis");
      if(results.length===1)byId("result-cards").after(synthesis);
      else byId("jumpLabel").before(synthesis);
      renderSynthesis(results, ctx.topic);
      const consult=byId("consult");
      synthesis.after(consult,byId("consult-output"));
      orbitConsult.mount(consult,results,cards.map(c=>c.dataset.method),names,ctx.topic,question,demo,when);
      const nav=byId("result-nav");
      const marks=[["tarot-table","タロット"],["len-table","ルノルマン"],["rune-table","ルーン"],["iching-table","易"],["plum-table","梅花心易"]].filter(([id])=>!byId(id).hidden);
      if(results.length>1)marks.push(["synthesis","総合のまとめ"]);
      marks.push(["result-cards",results.length>1?"個別の結果（"+results.length+"）":"鑑定結果"]);
      if(!consult.hidden)marks.push(["consult","AIに相談"]);
      nav.replaceChildren(...marks.map(([id,label])=>{const a=makeElement("a","",label);a.href="#"+id;return a}));
      nav.hidden=marks.length<2;
      const aiLink=nav.querySelector('a[href="#consult"]');
      if(aiLink)aiLink.onclick=()=>{consult.open=true};

      section.hidden = false;
      section.focus({preventScroll:true});
      section.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
  }
  form.noValidate=true;
  form.addEventListener("submit",event=>{event.preventDefault();runReading()});
  byId("demo").onclick=()=>runReading(true);
  byId("back-input").onclick=()=>form.scrollIntoView({block:"start"});
  form.addEventListener("input",e=>{if(e.target!==menu)updateSubmit()});
  window.addEventListener("pageshow",()=>{syncDate();updateSubmit()});
  document.getElementById("print").addEventListener("click", () => window.print());
  let region = "all";
  const search = document.getElementById("search");
  function renderAtlas() {
    const query = search.value.trim().normalize("NFKC").toLowerCase();
    if(query||region!=="all")byId("atlas-more").open=true;
    const visible = CATALOG.filter(item => (region === "all" || item.region === region) && `${item.name} ${item.description} ${REGIONS[item.region]}`.normalize("NFKC").toLowerCase().includes(query));
    document.getElementById("atlas-count").textContent = `${CATALOG.length}件のうち ${visible.length}件を表示 · うち文化体験 ${visible.filter(i=>i.mode==="文化体験").length}件`;
    document.getElementById("atlas-grid").replaceChildren(...visible.map(item => {
      const card = makeElement("article", "atlas-card");
      card.append(methodArt(item.method),makeElement("span", `status${item.method ? " ready" : ""}`, item.mode || "簡易鑑定"), makeElement("h3", "", item.name), makeElement("p", "", item.description), makeElement("small", "", REGIONS[item.region]));
      if(item.method){
        const link=makeElement("button","text-button","この占いを試す ↗");
        link.type="button";
        link.onclick=()=>{
          for(const input of form.querySelectorAll('[name=method]'))input.checked=input.value===item.method;
          updateSubmit();
          const gaps=missing(item.method);
          if(gaps.length)moveTo(field(gaps[0]));
          else runReading();
        };
        card.append(link);
      }
      return card;
    }));
    if (!visible.length) document.getElementById("atlas-grid").append(makeElement("p", "small", "一致する占術がありません。別のキーワードで探してみてください。"));
  }
  document.getElementById("filters").addEventListener("click", event => {
    const button = event.target.closest("button[data-region]");
    if (!button) return;
    region = button.dataset.region;
    document.querySelectorAll("#filters button").forEach(item => { item.classList.toggle("active", item === button); item.setAttribute("aria-pressed", String(item === button)); });
    renderAtlas();
  });
  search.addEventListener("input", renderAtlas);
  updateSubmit();
  renderAtlas();
}
if (typeof document !== "undefined") initialize();
if (typeof module !== "undefined") module.exports = {japanNow,targetFromPreset,LEN_SPREADS,RUNE_SPREADS,lenSpread,runeSpread,SPREADS,more,natal,geomancy,cycle,plum,blocks,pillars,nine,spread,lots,available,parseBirth,numerology,tarot,iching,hexagramNumber,HEXAGRAM_TABLE,HEXAGRAMS,CATALOG};
if(typeof document!=="undefined"){
 const top=document.getElementById("to-top");
 if(top){
   let ticking=false;
   addEventListener("scroll",()=>{if(ticking)return;ticking=true;requestAnimationFrame(()=>{top.hidden=scrollY<1400;ticking=false})},{passive:true});
 }
}
