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
 const path=d=>'<path d="'+d+'"/>';
 const ring=(r,x=0,y=0)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
 const at=(shape,x,y,s=1,a=0)=>'<g transform="translate('+x+' '+y+') rotate('+a+') scale('+s+')">'+shape+'</g>';
 const repeat=(count,shape)=>Array.from({length:count},(_,i)=>at(shape,0,0,1,i*360/count)).join("");
 const spark=path("M0 -32L5 -6L22 -22L6 -5L32 0L6 5L22 22L5 6L0 32L-5 6L-22 22L-6 5L-32 0L-6 -5L-22 -22L-5 -6Z");
 const moon=path("M10 -25A26 26 0 1 0 22 17Q-17 16 10 -25Z");
 const crown=path("M-28 -13L-14 0L0 -20L14 0L28 -13L21 15H-21ZM-20 9H20");
 const cup=path("M-25 -22H25Q22 5 0 6Q-22 5 -25 -22ZM0 6V21L-14 25H14L0 21M-22 -15H22");
 const suits=[path("M-3 30V-22L0 -31L3 -22V30ZM3 0Q24 0 22 -21Q5 -20 3 0M-3 14Q-23 14 -21 -5Q-3 -4 -3 14"),cup,path("M0 29V12M-16 12H16M-5 10V-14L0 -31L5 -14V10M0 -20V6M-4 27H4"),ring(26)+path("M0 -22L13 18L-21 -7H21L-13 18Z")];
 const lamp=path("M-12 -12L0 -24L12 -12V14H-12ZM-12 -12H12M0 14V22")+at(spark,0,0,.29);
 const key=ring(8,0,-19)+path("M0 -11V29H10V24H0M0 17H9");
 const signs=[
 path("M-24 29L16 -17M-15 18Q-24 -20 24 -29Q30 12 -15 18M-15 7L0 1L5 -18M-9 12L14 5"),
 suits.map((s,i)=>at(s,i%2?16:-16,i<2?-16:16,.46)).join(""),
 at(moon,0,-14,.52)+path("M0 6Q-12 -2 -24 2V21Q-10 18 0 27Q10 18 24 21V2Q12 -2 0 6V27"),
 ring(23,0,-7)+path("M0 28V-18M-12 -6L0 8L14 -8M-15 28H15")+ring(4,-12,-11)+ring(4,13,-12)+ring(4,6,2),
 at(crown,0,-12,.85)+path("M-27 23L-11 7L4 23M-5 15L9 4L28 23"),
 at(key,0,0,1,44)+at(key,0,0,1,-44),
 ring(18,-11)+ring(18,11)+at(spark,0,-25,.28),
 ring(20,-6,6)+at(repeat(8,path("M0 0V20")),-6,6)+path("M-5 5L24 -24H9M24 -24V-9"),
 path("M0 0C37 -52 42 52 0 0S-42 52 0 0Z")+at(spark,0,-23,.26),
 at(lamp,0,-10,.8)+path("M-26 21L-15 6L0 24L12 8L28 21"),
 ring(28)+ring(22)+ring(7)+repeat(8,path("M0 7V22")),
 path("M0 -25V24M-11 24H11M-26 -14H26M-18 -14L-29 7H-7ZM18 -14L7 7H29ZM-29 7Q-18 21 -7 7M7 7Q18 21 29 7"),
 at(lamp,0,4,1,180)+path("M0 -30V-18M-16 -30H16"),
 at(suits[0],0,14,.58)+path("M-24 -24Q-4 -26 -5 -8Q-22 -6 -24 -24ZM12 -14Q12 -29 24 -24Q24 -8 12 -14"),
 at(cup,-14,-15,.53,30)+at(cup,14,15,.53)+path("M0 -11Q-2 7 11 8"),
 ring(14)+repeat(4,path("M0 10C-11 10 -11 31 0 31S11 10 0 10Z")),
 path("M-18 24L-14 -8H12L18 24ZM12 -31L-6 -14H3L-6 1L19 -19H10ZM-5 24V12H5V24"),
 spark,moon+at(spark,14,-8,.31),
 ring(16)+repeat(12,path("M0 -20L3 -24L0 -31L-3 -24Z")),
 path("M-21 14Q-14 7 -14 -6A14 14 0 1 1 14 -6Q14 7 21 14ZM-6 14Q0 30 6 14M21 -15Q29 -6 22 3M-21 -15Q-29 -6 -22 3")+ring(4,0,-24),
 at(spark,0,0,.56)+repeat(12,path("M0 -23Q-8 -29 0 -32Q8 -29 0 -23Z"))
 ];
 const courts=[path("M-18 10L0 -10L18 10ZM0 -10V-20L16 -16L0 -12"),path("M-18 16V-18H18V16L0 27ZM-10 10L10 -10M-6 -10H10V6"),ring(12)+repeat(8,ring(6,0,-18)),crown];
 const roman="0 I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI".split(" ");
 function illustration(n){
   const suit=Math.floor((n-22)/14),rank=(n-22)%14;
   const back=n<0;
   let label="",art="";
   if(back) art=repeat(12,ring(19,0,-14))+spark+ring(38);
   else if(n<22){label=roman[n];art=ring(36)+signs[n]}
   else{
     label="A 2 3 4 5 6 7 8 9 10 P N Q K".split(" ")[rank];
     const icon=suits[suit];
     if(rank===0) art=ring(36)+icon;
     else if(rank>=10) art=at(courts[rank-10],0,-24,.75)+at(icon,0,18,.7);
     else {
       const rows=Math.floor((rank+1)/2);
       for(let i=0;i<rows;i++)for(const x of [-21,21])art+=at(icon,x,(i-(rows-1)/2)*Math.min(40,84/Math.max(1,rows-1)),rows>=4?.29:.43);
       if(rank%2===0)art+=at(icon,0,0,.29);
     }
   }
   return '<svg aria-hidden="true" viewBox="-55 -90 110 180" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="-51" y="-86" width="102" height="172" rx="6" stroke-width=".7"/><rect x="-47" y="-82" width="94" height="164" rx="4" stroke-width=".45"/>'+
    [1,-1].map(k=>at(spark,39,73*k,.18)+at(spark,-39,73*k,.18)+at(path("M-39 0Q0 -29 39 0"),0,-48*k,.98,k===1?0:180)).join("")+
    '<g opacity=".52" stroke-width=".7">'+repeat(24,path("M0 38V43"))+'</g>'+art+at(spark,0,71,.25)+
    '<text x="0" y="-66" fill="currentColor" stroke="none" font-size="12" text-anchor="middle">'+label+'</text></svg>';
 }
 function mount(root,result){
   root.dealObserver?.disconnect();
   root.classList.remove("tc-wait","tc-deal");
   root.replaceChildren();
   root.hidden=!result;
   if(!result)return;
   const el=makeElement, cards=result.cards, triple=cards.length===3;
   const roles=triple?["現状","課題","助言"]:["今日の一枚"];
   const intro=triple?["今の状況に重ねて読むと","向き合う課題として読むと","次の一歩を考えるなら"]:["問いに重ねて読むと"];
   const status=el("p","tc-status"), row=el("div","tc-row"), notes=el("div","tc-notes");
   const all=el("button","tc-all","すべてめくる");
   all.type="button";
   status.setAttribute("aria-live","polite");
   root.append(el("div","tc-kicker","✧　TAROT　/　"+(triple?"THREE CARDS":"ONE CARD")),status,row,all,notes);
   let active=cards.findIndex(c=>c.open);
   const entries=cards.map((c,i)=>{
     const button=el("button","tc-card"),face=el("span","tc-face"),name=el("span","tc-name");
     button.type="button";
     button.style.setProperty("--i",i);
     const suit=Math.floor((c.n-22)/14);
     face.classList.toggle("tc-rev",c.rev);
     face.style.setProperty("--tone",["#83402d","#275576","#494872","#426143"][suit]||"#684062");
     face.innerHTML='<span>'+illustration(-1)+'</span><span>'+illustration(c.n)+'</span>';
     button.append(el("span","tc-role",roles[i]),face,name);
     row.append(button);
     const [motif,up,down,action]=c.n<22?major[c.n]:[suitNames[suit],...minor[c.n-22]];
     const panel=el("article","tc-note");
     panel.append(el("small","",roles[i]+"　／　"+(c.n<22?"大アルカナ　":"小アルカナ　")+motif),
       el("h3","",c.name+"（"+(c.rev?"逆":"正")+"位置）"),
       el("strong","","鍵となる言葉　"+c.word),
       el("p","",intro[i]+"、"+(c.rev?down:up)+"。"),
       el("p","tc-action","今日の一歩　"+action+"。"),
       el("p","tc-other",(c.rev?"正位置":"逆位置")+"の場合　"+(c.rev?up:down)+"。"));
     notes.append(panel);
     button.onclick=()=>{c.open=true;active=i;refresh()};
     return {button,name,panel};
   });
   function refresh(){
     const count=cards.filter(c=>c.open).length;
     status.textContent=count===cards.length?(triple?"札を選ぶと、下の解説が切り替わります":"あなたの一枚"):"好きな札を押してめくってください　"+count+" / "+cards.length;
     all.hidden=!triple||count===cards.length;
     entries.forEach(({button,name,panel},i)=>{
       const c=cards[i];
       button.classList.toggle("tc-open",!!c.open);
       button.setAttribute("aria-pressed",String(active===i));
       name.textContent=c.open?c.name+"（"+(c.rev?"逆":"正")+"）":"めくる";
       panel.classList.toggle("tc-active",active===i);
     });
   }
   all.onclick=()=>{active=cards.findIndex(c=>!c.open);cards.forEach(c=>c.open=true);refresh();entries[active].button.focus({preventScroll:true})};
   refresh();
   if(active<0 && "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches){
     root.classList.add("tc-wait");
     const observer=new IntersectionObserver(([entry])=>{
       if(entry.isIntersecting && row.isConnected){
         root.classList.replace("tc-wait","tc-deal");
         observer.disconnect();
       }
     },{threshold:0.35});
     root.dealObserver=observer;
     observer.observe(row);
   }
 }
 return {mount};
})();