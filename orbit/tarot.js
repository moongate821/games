// Original symbolic illustrations and readings. Index order follows spread().
window.orbitTarot = (() => {
 const major=`旅の羽根|身軽さが新しい縁を呼び込む。未経験であることが自由な発想につながる|勢いだけで進むか、失敗を恐れて出発を延ばしている|失敗しても戻れる範囲で一度だけ試す
四つの道具|必要な材料はすでに手元にあり、組み合わせ次第で構想が動き出す|準備に時間を費やし、何を作るかが曖昧になっている|持っている道具を三つ挙げ、一つ使う
月と書物|表に出ていない思いを静かに察する力が働く|沈黙を自分に都合よく解釈しやすい|感じたことと確かめた事実を二列に書く
実を結ぶ木|手をかけたものが育ち、周囲と分かち合える時期|世話を焼きすぎて自分の余裕が薄れている|一つだけ相手に任せ、自分の楽しみに時間を使う
王冠と山|守りたいものが明確になり、責任を引き受ける力が生まれる|決めた方針が今の状況に合わなくなっている|譲れない条件と変更できる条件を分ける
交差する鍵|先人の知恵や信頼できる人の教えが助けになる|周囲の常識に合わせて自分の疑問を抑えている|習慣の理由を一つ教えてもらう
重なる二つの輪|大切にしたい価値観が見えて、心から選べる|相手への期待と自分の希望が入り混じっている|自分の希望を一文にしてから相手の希望を聞く
車輪と矢|違う方向へ引く力を一つの目標に集められる|速さを優先して進路を見失いかけている|目的地と、いったん止まる条件を決める
無限の結び目|根気よく接すれば、強い感情とも付き合える|平気なふりを続け、気力を消耗している|反応する前に一呼吸置き、負担を言葉にする
山の灯|一人の時間に、借り物ではない答えが見えてくる|考え込む時間が長くなり、外からの助けを遠ざけている|考えを三行にまとめ、信頼できる人に一つ尋ねる
巡る輪|予期しない変化が、新しい選択肢を運んでくる|同じところでつまずくパターンが繰り返されている|前回と一つだけ条件を変えてみる
天秤|事実をそろえ、両方の立場を公平に見直せる|自分と相手に違う基準を当てはめている|双方の言い分を同じ長さで書いてみる
逆さに吊るす灯|動けない時間が、見落とした景色を教えてくれる|我慢すること自体が目的になりつつある|待つ理由と見直す日を決める
散る葉と新芽|一つの役割が終わり、次のものを迎える余地ができる|慣れ親しんだものへの未練から区切りを先送りしている|もう使わないものを一つ片付ける
二つの杯|異なるやり方を少しずつ混ぜると無理なく続けられる|一方だけに時間を注ぎ、もう一方がおろそかになっている|今日の予定に調整用の余白を入れる
鎖と輪|惹かれるものの裏に、手放しにくい習慣が隠れている|自分を縛る条件に気づき、距離を置く機会が生まれる|つい繰り返す行動のきっかけを一つ減らす
稲妻と塔|当然と思っていた前提が揺れ、土台を見直す機会が来る|小さな違和感を先延ばしにしている|計画の中で一番不安な仮定を検証する
八芒星|遠い理想が、今日を支える小さな希望になる|理想との距離ばかりが気になり、進歩を見落としている|昨日より楽にできたことを記録する
欠けた月|曖昧な状況で想像力が豊かに働く。思い込みにも注意したい|漠然とした不安が言葉になり、確かめる手段が見えてくる|推測を一つ選び、確認できる質問に直す
太陽の光|率直な表現が喜びを広げ、協力が生まれる|うまく見せようとして素直な楽しさを忘れている|人に見せなくても楽しいことをしてみる
響く鐘|忘れていた願いを、今の経験でやり直せる|過去の評価を気にして返事をためらっている|一度諦めたことに今なら何を足せるか書く
星を囲む花輪|別々の経験がつながり、一つの節目を迎える|仕上げの小さな作業が残り、終わりを実感できずにいる|完了の基準を一つ決め、達成を祝う`.split("\n").map(s=>s.split("|"));
 const minor=`挑戦したいことに火がつく|準備が追いつかず熱が冷めやすい|思いついた案を五分で形にする
手元の成果から次の行き先が見える|選択肢を比較するうちに動けなくなる|二つの案に必要な時間を書き出す
先に送った働きかけが広がり始める|返事待ちで他の準備も止まっている|返事が来たら渡せる資料を整える
安心できる居場所で節目を祝える|身内の期待と自分の喜びがずれている|小さな達成を親しい人に報告する
違う意見が互いの腕を磨く|勝敗に気を取られ目的がぼやける|全員が望むゴールを一文にする
努力が人の目に留まり自信に変わる|拍手がないと成果を認めにくい|自分で測れる達成基準を決める
守りたい立場をはっきり示せる|何にでも反論して消耗している|譲れない条件だけ伝える
複数の連絡が一気につながる|行き違いから予定が乱れやすい|日時と宛先を読み返してから送る
経験が最後のひと踏ん張りを支える|以前の失敗に身構えすぎている|休む時刻を先に決める
責任を引き受けて完了に近づく|抱え込みで優先順位が見えない|一つだけ人に頼む
未知の分野を楽しんで学べる|面白そうな話に次々と目移りする|入門編を一つ最後まで試す
勢いが停滞を突破する|気持ちが先走り周囲を置き去りにする|同行者の都合を聞いてから出発する
自分らしい熱意が人を引き寄せる|比較するほど自信が揺らぐ|好きなことの面白さを誰かに話す
大きな目標を示して仲間を導ける|自分のペースを押しつけやすい|目的を共有して手順は任せる
心を開くと新しい感情が湧く|心の余白が少なく好意を受け取りにくい|嬉しかったことを一行残す
互いの希望を対等に交換できる|期待を言葉にせずすれ違っている|お互いの希望を一つずつ聞く
仲間と分かち合うことで喜びが増す|集まりに合わせすぎて疲れている|気軽に話せる人をお茶に誘う
静かな時間が本当の望みを教える|見過ごしていた誘いに関心が戻る|保留にした提案を読み直す
残念な気持ちを認める時期に来ている|残された可能性に目が向き始める|今も手元にある支えを二つ挙げる
昔の楽しみが今のヒントになる|過去を美化して今を窮屈にしている|昔好きだった遊びを今の方法で試す
想像の中で多くの道を試せる|憧れと現実の違いが見え始める|一番気になる案の条件を調べる
慣れた場所から離れる決心がつく|未練があり同じところを巡っている|距離を置く期間を決める
望みがかない満足を味わえる|欲しかったものを得ても心が晴れない|満たされた瞬間を具体的に記す
身近な人と未来の景色を共有できる|理想の団らんを演じて無理をしている|一緒に過ごしたい時間を相談する
小さな心の動きが創作の種になる|反応を気にして素直になれない|感じたことを絵や短文にする
優しい誘いが関係を動かす|雰囲気に流され約束が曖昧になる|誘いに具体的な日付を添える
言葉にならない感情を受け止められる|人の気持ちまで引き受けている|聞いた話と自分の感情を分けて記す
感情の波の中でも落ち着いて話せる|平静を装って本音を抑えている|気持ちを一語添えて返事をする
混乱を断ち切る言葉が見つかる|結論を急いで前提を見落とす|問題を一つの質問に書き換える
判断を保留して均衡を保てる|先送りの負担が増えている|決めるために足りない情報を尋ねる
痛みの原因を言葉にできる|傷ついた経験を整理し始める|言えなかった気持ちを送らない手紙にする
考えるのを休むことで頭が整う|休みながらも次の仕事が気になる|通知を切る時間を設ける
勝って失うものに気づく|争いに区切りをつける余地がある|口論を切り上げて話す日を決め直す
環境を変えると負担が軽くなる|心残りが移行を遅らせる|次の場所に持っていくものを選ぶ
別の経路を探す知恵が働く|伏せた事情の説明が必要になる|共有する範囲を関係者と確認する
思い込みが自由を狭めている|制限を一つ外す糸口が見える|本当に禁止されているか確かめる
心配が頭の中で大きくなりやすい|不安を人に話す準備が整う|事実と予想を別々の欄に書く
限界だった流れが終わる|終わりの後に小さな余力が戻る|これ以上続けない作業を決める
鋭い観察から疑問が生まれる|断片的な情報で決めつけやすい|もとの発言を最後まで読む
判断の速さが突破口になる|急ぎすぎて言葉が刺さりやすい|送信前に一度だけ声に出して読む
境界を明確にして自立できる|厳しさで相手の事情が見えにくい|断る時に理由を一言添える
筋道を立てて公平に判断できる|正論で対話を閉ざしやすい|判断の基準を先に公開する
手に取れる形で機会が訪れる|良い案でも土台が整っていない|最初に必要な道具をそろえる
二つの役割を柔軟に回せる|切り替えの多さで余裕がない|予定の間に十分の空白を作る
得意分野を持ち寄って質が上がる|分担が曖昧で作業が重なる|担当と完成の条件を書き出す
蓄えを守ることで安心が生まれる|守りに入り活用の機会を逃す|残しておく量と使える量を分ける
不足が気になり周りの助けを見落とす|孤立を抜けるきっかけが見える|相談できる窓口を一つ探す
無理のない助け合いが巡る|与える側と受ける側に偏りがある|負担できる範囲を伝える
育ててきたものの成長を見守れる|手間に見合う変化が乏しい|前回の記録と比べて一か所だけ工夫する
反復が確かな技術になる|同じ作業で注意が散り始める|一工程だけ丁寧に練習する
自分の手で築いた余裕を楽しめる|見栄を保つことが負担になる|一人で楽しめる時間を確保する
積み上げた経験を次に渡せる|古い慣習が新しい世代に合わない|引き継ぎたい知恵を一枚にまとめる
小さな学びが実用につながる|計画だけ増えて練習が進まない|学んだことをその日のうちに使う
一定の歩幅で信頼を築ける|手順にこだわり身動きが取れない|毎日の手順から一つ省いてみる
暮らしを整える力が人を支える|世話を優先して自分が後回しになる|自分の食事や休憩の時間を守る
長く続く仕組みを育てられる|数字や所有にこだわりすぎている|続けるための手間を見積もる`.split("\n").map(s=>s.split("|"));
 const suitNames=["杖・意志と情熱","杯・感情と人間関係","剣・思考と言葉","金貨・生活と仕事"];
 const D=window.ORBIT_TAROT_DATA||{cards:[]};
 const SUITS=["ワンド","カップ","ソード","ペンタクル"], RANKS="エース 2 3 4 5 6 7 8 9 10 ペイジ ナイト クイーン キング".split(" ");
 const MAJORS="愚者 魔術師 女教皇 女帝 皇帝 教皇 恋人 戦車 力 隠者 運命の輪 正義 吊るされた男 死神 節制 悪魔 塔 星 月 太陽 審判 世界".split(" ");
 const ROMAN="0 I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI".split(" ");
 const ELEMENT_NOTE={火:"行動と情熱",水:"感情と人間関係",風:"思考と言葉",地:"お金や暮らしなど現実面"};
 const YN={Y:"はい寄り",N:"いいえ寄り","?":"どちらとも言えない（条件次第）"};
 const LAYOUT={
   choice:{cols:"1fr 1fr 1fr",cells:[[4,2],[3,1],[3,3],[1,1],[1,3]]},
   hexagram:{cols:"1fr 1fr 1fr",cells:[[1,2],[4,3],[4,1],[5,2],[2,3],[2,1],[3,2]]},
   celtic:{cols:"1fr 1fr 1fr .3fr 1fr",cells:[[4,2],[4,2],[2,2],[6,2],[4,1],[4,3],[7,5],[5,5],[3,5],[1,5]]}
 };
 const nameOf=n=>n<22?MAJORS[n]:SUITS[Math.floor((n-22)/14)]+"の"+RANKS[(n-22)%14];
 function picture(n){
   const image=document.createElement("img");
   image.src="art/tarot/"+String(n).padStart(2,"0")+".webp";
   image.alt=n===78?"":nameOf(n);
   image.decoding="async";
   image.draggable=false;
   return image;
 }
 // Numeric aid is derived from the card ID, independently of the illustration.
 function pips(n){
   const suit=Math.floor((n-22)/14), rank=(n-22)%14+1;
   if(n<22||rank>10)return document.createDocumentFragment();
   const bar=makeElement("div","tc-pips");
   bar.append(makeElement("b","",["杖","杯","剣","金貨"][suit]+" × "+rank));
   const marks=makeElement("span");
   const shape=[
     "M7 19L13 2M10 10Q18 9 17 4Q12 5 10 10M9 14Q4 13 4 8Q9 9 9 14",
     "M3 3H17Q17 12 10 12Q3 12 3 3ZM10 12V18M6 18H14M4 6H16",
     "M8 13V5L10 1L12 5V13M5 13H15M10 13V19M8 18H12",
     "M10 2A8 8 0 1 0 10.01 2ZM10 5L13 14L5 8H15L7 14Z"
   ][suit];
   marks.innerHTML=('<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><path d="'+shape+'"/></svg>').repeat(rank);
   bar.append(marks);
   return bar;
 }
 function meaning(n){
   const suit=Math.floor((n-22)/14);
   const [motif,up,down,action]=n<22?major[n]:[suitNames[suit],...minor[n-22]];
   return {motif,up,down,action,suit,d:D.cards[n]||{}};
 }
 function topicOrder(topic){
   const all={love:["恋愛","love"],work:["仕事","work"],money:["金運","money"]};
   return (topic==="work"?["work","money","love"]:["love","work","money"]).map(k=>all[k]);
 }
 function readingParts(n,rev,topic){
   const el=makeElement, m=meaning(n), d=m.d, side=rev?"Down":"Up";
   const topics=el("dl","tc-topics");
   for(const [label,key] of topicOrder(topic))topics.append(el("dt","",label),el("dd","",(d[key+side]||"")+"。"));
   const yn=rev?{Y:"?",N:"N","?":"N"}[d.yn]:d.yn;
   return [
     el("strong","tc-kw","キーワード　"+(rev?d.kwDown:d.kwUp)),
     el("p","",(rev?m.down:m.up)+"。"),
     topics,
     el("p","tc-action","今日の一歩　"+m.action+"。"),
     el("p","tc-yn","Yes / No の傾向　"+(YN[yn]||"―")),
     el("p","tc-other",(rev?"正位置":"逆位置")+"の場合　"+(rev?m.up:m.down)+"。"),
     el("small","tc-corr",(d.line||"")+(d.element?"　／　元素 "+d.element:""))
   ];
 }
 function header(n){
   const m=meaning(n);
   return (n<22?"大アルカナ "+ROMAN[n]+"　":"小アルカナ　")+m.motif;
 }
 function summary(cards,focus,select){
   const el=makeElement, box=el("section","tc-summary"), count={火:0,水:0,風:0,地:0};
   let majors=0,courts=0,reversed=0;
   for(const c of cards){
     if(c.n<22)majors++;
     else{count[["火","水","風","地"][Math.floor((c.n-22)/14)]]++;if((c.n-22)%14>=10)courts++}
     if(c.rev)reversed++;
   }
   const total=cards.length, lines=[];
   if(majors*2>=total)lines.push("大アルカナが"+majors+"枚と多く、人生の節目に関わる大きな流れの中にいます。");
   else lines.push("小アルカナが中心で、日々の選択や工夫で変えられる場面が多い展開です。");
   const top=Object.entries(count).sort((a,b)=>b[1]-a[1]);
   if(top[0][1]>=2&&top[0][1]>top[1][1])lines.push(top[0][0]+"の札（"+["ワンド","カップ","ソード","ペンタクル"][["火","水","風","地"].indexOf(top[0][0])]+"）が目立ちます。テーマは"+ELEMENT_NOTE[top[0][0]]+"です。");
   const missing=Object.entries(count).filter(([,v])=>!v).map(([k])=>k);
   if(total>=5&&missing.length&&missing.length<4)lines.push(missing.map(k=>k+"（"+ELEMENT_NOTE[k]+"）").join("、")+"の札がありません。見落としている視点かもしれません。");
   if(courts>=2)lines.push("人物札が"+courts+"枚。周りの人の関わりが鍵になります。");
   if(reversed*2>total)lines.push("逆位置が多めです。力が内側にこもりやすい時期なので、焦らず整えることから。");
   lines.push("全体の鍵は「"+cards[focus].role+"」の"+cards[focus].name+"（"+(cards[focus].rev?"逆":"正")+"位置）です。");
   box.append(el("h3","","展開全体の読み方"),
     el("p","tc-count","大アルカナ "+majors+"枚　／　ワンド "+count.火+"・カップ "+count.水+"・ソード "+count.風+"・ペンタクル "+count.地+"　／　人物札 "+courts+"枚　／　逆位置 "+reversed+"枚"));
   for(const line of lines)box.append(el("p","",line));
   const list=el("ol","tc-list");
   cards.forEach((c,i)=>{
     const item=el("li"), button=el("button","",c.role+"　"+c.name+"（"+(c.rev?"逆":"正")+"）");
     button.type="button";
     button.onclick=()=>select(i);
     item.append(button);
     list.append(item);
   });
   box.append(list);
   return box;
 }
 function gallery(topic){
   const el=makeElement, fold=el("details","tc-gallery"), grid=el("div","tc-gal"), note=el("article","tc-note tc-gnote");
   fold.append(el("summary","","78枚のカード事典を開く"));
   fold.ontoggle=()=>{
     if(!fold.open||grid.childElementCount)return;
     for(let n=0;n<78;n++){
       const button=el("button","tc-thumb");
       button.type="button";
       button.append(picture(n),el("span","",nameOf(n)));
       button.querySelector("img").loading="lazy";
       button.onclick=()=>{
         grid.querySelectorAll("[aria-pressed=true]").forEach(b=>b.setAttribute("aria-pressed","false"));
         button.setAttribute("aria-pressed","true");
         const art=el("div","tc-gart");
         art.append(picture(n));
         note.replaceChildren(art,el("small","",header(n)),el("h3","",nameOf(n)),pips(n),el("h4","","正位置"),...readingParts(n,false,topic).slice(0,3),el("h4","","逆位置"),...readingParts(n,true,topic).slice(0,3),el("p","tc-action","今日の一歩　"+meaning(n).action+"。"),el("small","tc-corr",(D.cards[n]?.line||"")+"　／　元素 "+(D.cards[n]?.element||"―")));
         note.classList.add("tc-active");
         note.scrollIntoView({block:"nearest",behavior:"smooth"});
       };
       grid.append(button);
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
   const el=makeElement, cards=result.cards, multi=cards.length>1;
   const layout=result.layout||(cards.length===3?"3":"1");
   const focus=result.focus??cards.length-1;
   const fallback=cards.length===3?[["現状","いま置かれている状況"],["課題","向き合うべきこと"],["助言","次の一歩のヒント"]]:[["今日の一枚","問いに対する、今のメッセージ"]];
   cards.forEach((c,i)=>{c.role=c.role||fallback[i]?.[0]||"第"+(i+1)+"の札";c.hint=c.hint||fallback[i]?.[1]||""});
   const board=LAYOUT[layout]||layout==="horoscope";
   const status=el("p","tc-status"), row=el("div",board?"tc-board tc-"+layout:"tc-row"), notes=el("div","tc-notes"), sum=el("div","tc-sumbox");
   const all=el("button","tc-all","すべてめくる");
   all.type="button";
   status.setAttribute("aria-live","polite");
   root.append(el("div","tc-kicker","✧　TAROT　/　"+(result.spreadName||(multi?"THREE CARDS":"ONE CARD"))),status,row,all,notes,sum,gallery(result.topic));
   const picks=[];
   if(board){
     const controls=el("div","tc-pick");
     if(layout==="celtic"){
       controls.append(el("small","","重なった2枚はここから選べます"));
       cards.slice(0,2).forEach((c,i)=>{
         const pick=el("button");
         pick.type="button";
         pick.onclick=()=>entries[i].button.click();
         picks.push(pick);
         controls.append(pick);
       });
     }else{
       const choose=el("select");
       choose.setAttribute("aria-label","位置を選んで札を開く");
       choose.add(new Option("位置から札を選ぶ",""));
       cards.forEach((c,i)=>choose.add(new Option((i+1)+"　"+c.role,String(i))));
       choose.onchange=()=>{if(choose.value!=="")entries[Number(choose.value)].button.click()};
       controls.append(choose);
     }
     row.after(controls);
   }
   let active=cards.findIndex(c=>c.open);
   const entries=cards.map((c,i)=>{
     const button=el("button","tc-card"),face=el("span","tc-face"),name=el("span","tc-name"),back=el("span"),front=el("span");
     button.type="button";
     button.title=c.role;
     button.style.setProperty("--i",board?i*.45:i);
     face.classList.toggle("tc-rev",c.rev);
     back.append(picture(78));
     front.append(picture(c.n));
     face.append(back,front);
     button.append(el("span","tc-role",board?String(i+1):c.role),face,name);
     if(LAYOUT[layout]){
       const [r,col]=LAYOUT[layout].cells[i];
       button.style.gridArea=r+" / "+col+" / span 2";
       if(layout==="celtic"&&i===1)button.classList.add("tc-cross");
     }
     if(layout==="horoscope"){
       const center=i===12, angle=(180+i*30)*Math.PI/180;
       button.style.left=(center?50:50+39*Math.cos(angle))+"%";
       button.style.top=(center?50:50-36*Math.sin(angle))+"%";
       if(center)button.classList.add("tc-center");
     }
     row.append(button);
     const panel=el("article","tc-note");
     panel.append(el("small","",(multi?(i+1)+". "+c.role+"　／　":"")+header(c.n)),
       el("h3","",c.name+"（"+(c.rev?"逆":"正")+"位置）"));
     if(c.hint)panel.append(el("p","tc-hint","この位置が示すもの　"+c.hint));
     panel.append(pips(c.n),...readingParts(c.n,c.rev,result.topic));
     notes.append(panel);
     button.onclick=()=>{c.open=true;active=i;refresh()};
     return {button,name,panel};
   });
   if(LAYOUT[layout]){
     const cols=LAYOUT[layout].cols.split(" ").length;
     row.style.gridTemplateColumns=LAYOUT[layout].cols;
     const units=LAYOUT[layout].cols.split(" ").reduce((sum,v)=>sum+parseFloat(v),0);
     const rows=1+Math.max(...LAYOUT[layout].cells.map(([r])=>r));
     row.style.aspectRatio=units+" / "+(rows*.9*1.726/2);
     row.style.gridTemplateRows="repeat("+rows+",minmax(0,1fr))";
     row.dataset.cols=cols;
   }
   function select(i){if(!cards[i].open)window.orbitPlus?.effect();cards[i].open=true;active=i;refresh();entries[i].panel.scrollIntoView({block:"nearest",behavior:"smooth"})}
   function refresh(){
     const count=cards.filter(c=>c.open).length, done=count===cards.length;
     status.textContent=done?(multi?"札を選ぶと、下の解説が切り替わります":"あなたの一枚"):"好きな札を押してめくってください　"+count+" / "+cards.length;
     all.hidden=!multi||done;
     picks.forEach((pick,i)=>{
       pick.textContent=(i+1)+"　"+cards[i].role+(cards[i].open?"を読む":"をめくる");
       pick.setAttribute("aria-pressed",String(active===i));
     });
     const chooser=root.querySelector(".tc-pick select");
     if(chooser)chooser.value=active<0?"":String(active);
     entries.forEach(({button,name,panel},i)=>{
       const c=cards[i];
       button.classList.toggle("tc-open",!!c.open);
       button.setAttribute("aria-pressed",String(active===i));
       button.setAttribute("aria-label",(board?(i+1)+" "+c.role+" ":"")+(c.open?c.name+"（"+(c.rev?"逆":"正")+"）":"めくる"));
       name.textContent=c.open?c.name+"（"+(c.rev?"逆":"正")+"）":"めくる";
       panel.classList.toggle("tc-active",active===i);
     });
     if(done&&multi&&!sum.childElementCount)sum.append(summary(cards,focus,select));
   }
   all.onclick=()=>{window.orbitPlus?.effect();active=cards.findIndex(c=>!c.open);cards.forEach(c=>c.open=true);refresh();entries[active].button.focus({preventScroll:true})};
   refresh();
   if(active<0 && "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches){
     root.classList.add("tc-wait");
     const observer=new IntersectionObserver(([entry])=>{
       if(entry.isIntersecting && row.isConnected){
         row.before(el("span","shuffle19"));
         window.orbitPlus?.effect(true);
         root.classList.replace("tc-wait","tc-deal");
         observer.disconnect();
       }
     },{threshold:0.2});
     root.dealObserver=observer;
     observer.observe(row);
   }
 }
 return {mount,nameOf,meaning};
})();
