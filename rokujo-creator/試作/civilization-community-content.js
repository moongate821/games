/* 0.36 の内容データ：出来事36・活動18・土地の発見40・住民の声60・節目60・手引き60・関係の段階20・助言36。
   すべて文明運営の模型。原作の本文・人物・年表は変えない。 */
'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RokujoCommunityContent=api;})(globalThis,()=>{
 const lines=s=>s.trim().split('\n');
 const keys={g:'costGold',i:'costInfluence',I:'influence',R:'relation',F:'food',G:'gold',S:'science'};
 function effects(text){const v={};for(const x of text.trim().split(/\s+/)){const n=Number(x.slice(1));if(!keys[x[0]]||!Number.isInteger(n))throw Error('出来事の記号：'+x);v[keys[x[0]]]=n;}return v;}
 /* 題|本文|分かち合う~数値|備える~数値|調べる~数値 */
 const events=lines(`
長雨のあと|雨が上がり、道がぬかるみました。直す順番を決めます。|隣へ続く道から~I4 R4|畑の水抜きから~F9|ぬかるみの深さを測る~S8
二番草の季節|刈った草がまた伸びました。使い道はいくつもあります。|近隣の家畜へ分ける~I4 R4|干して蓄える~F10|草の種類を調べる~S7
旅の楽師|笛を吹く旅人が立ち寄りました。|広場で聴く~I7 R1|宿代を受け取る~G5|遠い土地の話を記す~S8
風の強い日|屋根と帆が風に鳴っています。|屋根直しを助け合う~I5 R3|風で脱穀を急ぐ~F9|風の向きを記録する~S8
こぼれ種|道ばたに、誰もまいていない麦が実りました。|見つけた人を祝う~I6 R1|刈り取って蓄える~F8|なぜ育ったか調べる~S9
川の霧|朝霧が深く、渡し場が止まりました。|足止めの人をもてなす~I5 R4|待つ間に荷を整える~G5|晴れる時刻を調べる~S8
初物の市|初めて採れた実が並びました。|小さく切って皆で~I6 R2|値をつけて売る~G6|味を書き比べる~S7
迷子の子ども|丘の里の子が迷いこみました。|一晩あずかり送り届ける~I4 R6|送る道で荷も運ぶ~G4|迷った道を地図に足す~S8
井戸の底|水が濁りました。底をさらう時期です。|総出でさらう~I6 R2|新しい桶を買う~F12 g3|土の層を見る~S10 g2
古い種壺|納屋から、古い種の壺が見つかりました。|三つの里で分ける~I5 R5|今年の畑にまく~F9|芽の出方を試す~S9
月の暈|月に輪がかかりました。天気を気にする声があります。|空を語る夜にする~I7 R1|先に刈り入れる~F9|翌日の天気と比べる~S9
渡り鳥の羽|大きな羽がたくさん落ちていました。|飾りにして配る~I7 R2|矢羽として売る~G6|種類を見分ける~S8
石垣の崩れ|坂の石垣がくずれました。|里どうしで積み直す~I4 R5|通行を分けて荷を守る~G5|崩れ方を写す~S9
きのこの当たり年|森のきのこが一面に出ました。|森の人に習って採る~I5 R4|干して蓄える~F11|見分け表を作る~S9 i2
寒い朝|霜が降りました。弱い苗をどうしましょう。|覆いを貸し合う~I4 R4|早く収穫する~F8|霜の境を調べる~S9
遠い煙|山の向こうに細い煙が見えました。|使いを出して尋ねる~I4 R5|見張りの食料を足す~F9|方角と時刻を記す~S8
糸車の音|糸車が二台、空いています。|習いたい人に貸す~I7 R1|糸を売る~G6|撚りの数を比べる~S8
蜂の引っ越し|蜂の群れが軒に移ってきました。|蜜を分け合う~I5 R3|巣箱を作る~F11 g3|花との関わりを見る~S9
影の長さ|影を見て時刻を当てる遊びがはやっています。|日時計を広場に~I6 R1|作業の時刻をそろえる~G5|季節の差を記す~S11 i2
魚の群れ|浅瀬に魚の群れが入りました。|網を貸し合う~I4 R4|塩にして蓄える~F11|来た日を暦にする~S8
喧嘩の仲直り|水路の境でもめた二人が、話したいそうです。|間に立つ~I7 R3|共同で耕す約束~F8|境の決め方を残す~S8
粘土の層|掘った崖から良い粘土が出ました。|器作りの会~I6 R2|焼いて売る~G6|層の順を写す~S9
流れ星の夜|たくさんの星が流れました。|願いを語り合う~I8 R1|夜番の労をねぎらう~F8|数と向きを記す~S10
荷車の輪|輪の外れた荷車が坂で止まっています。|皆で押す~I4 R4|直して手間賃をもらう~G6|折れた所を見る~S8
年寄りの暦|覚えだけで暦を語れる人がいます。|聞く会を開く~I7 R2|作業の目安にする~F9|書き写す~S11 i3
新しい挨拶|若い人の間で新しい挨拶がはやりました。|里にも教える~I5 R4|市の合図にする~G5|ことばの移り変わりを記す~S7
朽ちた橋脚|川底から古い橋脚が現れました。|昔話を持ち寄る~I6 R2|木を薪に使う~F8|造りを調べる~S10 g2
風邪のはやり|せきをする人が増えました。|看病を分け合う~I5 R4|滋養の粥を配る~F12 g3|広がり方を記す~S9
落とし物市|持ち主の分からぬ品が集まりました。|持ち主を探す~I6 R3|残りを売る~G6|品の由来を調べる~S8
乾いた風|土が乾いています。火にも気をつけたい時期です。|水番を助け合う~I4 R5|貯水を増やす~F12 g3|乾き具合を測る~S9
うたた寝の午後|暖かな日、仕事の手が止まりました。|皆で休む~I8 R1|休んだ分、夕に刈る~F8|休みと働きを比べる~S7
二重の虹|虹が二本かかりました。|里ごとの言い伝えを語る~I7 R3|虹を見に来た人へ茶を売る~G5|色の順を記す~S9
橋の落書き|橋に小さな絵が描かれていました。|描いた子を褒める~I7 R1|橋を塗り直す資金を集める~G5|絵の道具を調べる~S8
夜の獣道|畑のそばに新しい足あと。|森の人に尋ねる~I4 R5|柵を足す~F10 g2|足あとを写す~S9
春の水音|雪どけの水が増えてきました。|水音を聴く会~I7 R2|ため池に引く~F11|水の量を測る~S9
手のひらの地図|旅人が手のひらに道を描いて見せました。|道を教え合う~I5 R4|案内料をもらう~G5|地図に写す~S9
`).map(l=>{const p=l.split('|'),ch=(key,s)=>{const [label,c]=s.split('~');return {key,label,...effects(c)};};return {title:p[0],text:p[1],choices:[ch('share',p[2]),ch('store',p[3]),ch('study',p[4])]};});

 /* 名前|準備ターン|必要|費用|成果|ねらい　（数値の記号は出来事と異なり f食料 g金 i文化、C文化の蓄積 L継承 S研究 G金 F食料） */
 const activities={};lines(`
story|語り部の夜|2|p3|f6|C8 L1|昔の話を火のそばで聞き継ぐ
cleanup|都の大掃除|2|p3|f7|C7 L1 G3|使える物を見つけ直し、広場を整える
seedfair|種の品評会|3|b:farm|f8|C8 L2 F6|育ちの良い種を選び、次の畑へ回す
harvest|収穫の合唱|3|b:farm|f9|C13 L2|畑ごとの歌を合わせる
storehouse|備蓄の総点検|3|b:granary|f6|C6 L2 F10|傷みを見つけて食べ切り、蓄えを守る
copying|写本の集い|3|b:library|f7 i3|C7 L3 S6|一冊を大勢で写し、書庫を厚くする
debate|公開の問答|4|b:library p4|f8 i4|C12 L3 S6|誰でも問いを出せる日を開く
bazaar|大きな市|3|b:market|f9 g4|C9 L1 G14|遠くの品を呼び、都をにぎわせる
weights|はかりを合わせる会|3|b:market|f6 g3|C6 L2 S3 G6|店ごとの違いを直し、信用を育てる
toolday|道具の手入れ日|3|b:workshop|f7|C6 L2 G8|研ぎと直しを教え合う
prototype|試作の品評|4|b:workshop|f8 g4|C8 L3 S8|失敗も並べて、次の工夫を探す
flowers|花の道づくり|3|b:garden|f7 i2|C12 L2|庭から家々へ花をつなぐ
theater|野の芝居|4|b:garden p4|f10 g3|C18 L3|暮らしを題材に、住民が演じる
regatta|小舟くらべ|3|b:harbor|f9 g3|C11 L2 G6|港の技を競い、潮を覚える
lighthouse|灯台守の講習|4|b:harbor|f8 i3|C9 L3 S6|夜の海の合図を若者へ渡す
waterfest|水めぐりの祭り|3|t:irrigation p4|f9 i3|C13 L3|水路をたどり、働きを知る
observ|星と暦の会|4|t:academy p5|f9 i4|C12 L4 S8|空の記録を暮らしの暦にする
chorus|共鳴の合奏|5|t:resonance p5|f12 i5|C22 L5 S5|離れた音を合わせ、都の響きをつくる
`).forEach(l=>{const [id,name,turns,need,cost,gain,aim]=l.split('|'),v={name,turns:Number(turns),food:0,gold:0,influence:0,culture:0,legacy:0,science:0,rewardGold:0,gainFood:0,population:3,extra:true};for(const x of (need+' '+cost).split(' ')){if(x.startsWith('b:'))v.building=x.slice(2);else if(x.startsWith('t:'))v.tech=x.slice(2);else v[{p:'population',f:'food',g:'gold',i:'influence'}[x[0]]]=Number(x.slice(1));}for(const x of gain.split(' '))v[{C:'culture',L:'legacy',S:'science',G:'rewardGold',F:'gainFood'}[x[0]]]=Number(x.slice(1));v.culture=Math.ceil(v.culture/2);v.description=aim+'。準備'+turns+'ターン中は都市の生産−2・研究−1。完了で'+['文化の蓄積+'+v.culture,'暮らしの継承+'+v.legacy,v.science?'研究の蓄え+'+v.science:'',v.rewardGold?'金+'+v.rewardGold:'',v.gainFood?'この都市の食料+'+v.gainFood:''].filter(Boolean).join('・')+'。';activities[id]=v;});

 /* 地形|名|見つけた時の文|成果（S研究 C文化 G金） */
 const landmarks=lines(`
plain|ひとつ立つ樫|見渡す平原に、枝を広げた樫が一本。旅人が幹に触れた跡がある。|C3
plain|白い石の輪|膝ほどの石が輪に並ぶ。日の出の方だけが開いている。|S4
plain|野生の麦|背の低い麦が風に鳴る。畑の麦の遠い親かもしれない。|S3 C1
plain|古い轍|草の下に二本の轍。どこかの里へ続いていたらしい。|G4
plain|兎の丘|巣穴だらけの低い丘。夕方には百も耳が立つ。|C3
plain|水のたまる窪地|雨のあとだけ現れる池。渡り鳥が羽を休める。|S3
plain|焼けた土の跡|赤く焼けた土と炭。誰かがここで煮炊きをした。|S4
plain|風の通る切れ目|丘の切れ目から、いつも同じ向きの風が吹く。|S3
plain|黄色い花野|一面の黄色。蜂の羽音が地面から響く。|C4
plain|欠けた道しるべ|文字の消えた道しるべ。矢印だけが読める。|G3 S1
forest|七本の杉|同じ太さの杉が七本、寄り添って立つ。|C4
forest|きのこの輪|落ち葉の上に白いきのこの輪。踏まずに写した。|S4
forest|蜜の木|幹の洞から甘い匂い。蜂は静かに働いている。|G4
forest|倒木の橋|沢をまたぐ倒木。苔の上に小さな足あと。|S3
forest|光の差す広場|葉の切れ目から、昼の一刻だけ光が落ちる。|C4
forest|樹皮の文字|幹に刻まれた印。数を数えた跡のようだ。|S4
forest|鳴き交わす谷|鳥の声が二度返ってくる谷。|C3 S1
forest|赤い実の藪|冬まで残る赤い実。鳥が種を運んでいる。|S3
forest|石の祠|苔むした小さな祠。花だけが新しい。|C5
forest|炭焼きの跡|丸く黒い土。昔の炭焼きの窯だった。|G3 S2
hill|光る石くず|割れ口の光る石が散らばる。道具にした跡がある。|G5
hill|貝のまざる崖|海から遠い崖に、貝の形が残っている。|S5
hill|遠見の岩|登ると里の煙が二つ見える。|C2 S2
hill|風穴|夏でも冷たい息を吐く穴。|S4
hill|段々の石積み|誰かが積んだ低い石垣。畑だったのだろう。|S3 C1
hill|ひびく岩|叩くと鐘のように鳴る。|C4
hill|鷹の棚|高い棚に鷹の巣。二羽が輪を描く。|S3
hill|鉄錆の湧き水|赤い水がにじむ。近くに鉱石があるしるし。|G4 S1
hill|坂の休み石|ちょうど腰かけられる石。角が丸くすれている。|C3
hill|影時計の岩|岩の影が、刻んだ線の上を動いていく。|S5
river|渡り石|浅瀬に並ぶ平らな石。水面すれすれに続く。|S3
river|砂金の淵|光る粒が少しだけ沈んでいる。|G6
river|葦の茂み|背丈を越える葦。笛になりそうな太さ。|C4
river|魚の階段|小さな段差を、魚が順に跳び上がる。|S4
river|流木の輪|水に磨かれた木が輪になって止まっている。|C3
river|古い杭|川底に並ぶ杭。橋か、舟着きか。|S4
river|粘土の岸|指の跡が残るやわらかな粘土。|G4
river|合流の音|二つの流れが重なる所。音の高さが違う。|C4
river|水鳥の島|中洲に白い鳥の群れ。卵があるので近寄らない。|S3 C1
river|丸い甌穴|石が回って彫った丸い穴。深さは腕ほど。|S5
`).map((l,i)=>{const [terrain,name,text,gain]=l.split('|'),v={id:'land'+String(i+1).padStart(2,'0'),terrain,name,text,science:0,culture:0,rewardGold:0};for(const x of gain.split(' '))v[{S:'science',C:'culture',G:'rewardGold'}[x[0]]]=Number(x.slice(1));return v;});

 /* 住民の声：[話す人, 言葉, 条件(x)]。xは {c文明, t都市, s都市の収支, f全体予測, has施設, tech技術, late, done依頼数, wish願い数}。 */
 const voices=[
 ['水くみの人','食料はもう底が見えます。次の鍋をどうしましょう。',x=>x.t.food<5],
 ['台所の人','蔵を開けると、まだ余裕のある匂いがします。',x=>x.t.food>=30],
 ['畑の人','このままだと食べる分が足りなくなります。',x=>x.s.surplus<0],
 ['畑の人','毎日すこしずつ、蓄えが増えています。',x=>x.s.surplus>=4],
 ['若い夫婦','家が足りず、三世代で一間です。',x=>x.t.population>=x.s.housing],
 ['大工','空き家がまだあります。人が来ても大丈夫。',x=>x.s.housing-x.t.population>=3],
 ['広場の老人','近ごろ、笑い声が少ないねえ。',x=>x.s.happiness<=0],
 ['広場の老人','子どもの笑い声で目が覚めたよ。',x=>x.s.happiness>=5],
 ['最初の住民','たった二人分の足音から、ここは始まりました。',x=>x.t.population===2],
 ['市の人','知らない顔と挨拶する日が増えました。',x=>x.t.population>=5],
 ['世話役','名前を覚えきれなくなってきました。うれしい悩みです。',x=>x.t.population>=8],
 ['農園の人','土を返すと、去年の葉がもう土になっていました。',x=>x.has('farm')],
 ['蔵番','穀倉の扉の音で、冬の近さが分かるようになりました。',x=>x.has('granary')],
 ['書き手','帳面の角がすり切れました。よく読まれた証です。',x=>x.has('library')],
 ['槌打ち','失敗した釘も、並べると学びになります。',x=>x.has('workshop')],
 ['庭師','花の前で立ち止まる人を、こっそり数えています。',x=>x.has('garden')],
 ['店番','初めて見る品の名を、三回聞き直しました。',x=>x.has('market')],
 ['船大工','木の節の向きで、波への強さが違います。',x=>x.has('harbor')],
 ['旅の職人','これだけ施設がそろうと、泊まる所に迷います。',x=>x.t.buildings.length>=4],
 ['職人','次に何を作るか、皆が待っています。',x=>x.idle],
 ['職人','あと少しで仕上がります。今夜は早く寝ません。',x=>x.t.queue&&x.t.queue.progress>0],
 ['農夫','食べる物を先に、と決めてもらえて安心です。',x=>x.t.focus==='food'],
 ['木こり','丸太が積み上がるのを見ると、背筋が伸びます。',x=>x.t.focus==='production'],
 ['見習い','一日に一つ、知らないことを聞いて帰ります。',x=>x.t.focus==='knowledge'],
 ['世話役','食卓を大切にする方針だと、隣の子まで太りました。',x=>x.c.policy==='welfare'],
 ['棟梁','仕事は進みますが、休みもほしいところです。',x=>x.c.policy==='industry'],
 ['学び手','財布は軽いですが、頭は重くなりました。',x=>x.c.policy==='scholars'],
 ['会計の人','金が減り続けています。何かを見直しましょう。',x=>x.f.gold<0],
 ['会計の人','箱に蓄えができました。何に使うか楽しみです。',x=>x.c.gold>=60],
 ['会計の人','箱の底が見えました。',x=>x.c.gold<5],
 ['学び手','研究の席が空いています。何を調べましょう。',x=>!x.c.research.key&&!x.c.expansion.late.key],
 ['学び手','答えが、もう喉まで出かかっています。',x=>x.c.research.key&&x.near],
 ['農夫','種をまく日を、初めて自分たちで決めました。',x=>x.tech('farming')],
 ['鉱夫','石にも目があると知りました。',x=>x.tech('mining')],
 ['記録係','昨日の自分の字が、今日の助けになります。',x=>x.tech('records')],
 ['水番','水が曲がってくれると、腰が曲がらずに済みます。',x=>x.tech('irrigation')],
 ['荷運び','荷をほどく前の匂いで、どこの品か当てます。',x=>x.tech('trade')],
 ['工匠','同じ形が二つできた時、手が震えました。',x=>x.tech('craft')],
 ['教師','教えたことを、もう教え返されました。',x=>x.tech('academy')],
 ['聴き手','離れた弦が鳴るのを、皆で黙って聴きました。',x=>x.tech('resonance')],
 ['漁師','陸の見えない朝も、怖くなくなりました。',x=>x.late('navigation')],
 ['船乗り','並んで走る船がいると、夜が短く感じます。',x=>x.late('protection')],
 ['子ども','あの船、落ちないの？　どうして落ちないの？',x=>x.late('worldship')],
 ['語り部','外の世界にも、名前を呼び合う人がいるそうです。',x=>x.late('outer')],
 ['語り部','手帖の最後の頁は、次の人のために空けてあります。',x=>x.late('inheritance')],
 ['斥候','まだ森の里とは会えていません。煙は見えるのですが。',x=>!x.c.foreign[0].met],
 ['森に通う人','森の里の茶は、二杯目が甘いのです。',x=>x.c.foreign[0].relation>=25],
 ['丘に通う人','丘の職人は、ほめると黙ります。照れ屋です。',x=>x.c.foreign[1].relation>=25],
 ['使いの人','約束の紙を、三度も読み返してしまいました。',x=>x.c.foreign.some(f=>f.pact)],
 ['使いの人','関係が冷えています。一度、顔を見せに行きませんか。',x=>x.c.foreign.some(f=>f.met&&f.relation<10)],
 ['隊商','道で会った隊商と、歌を交換しました。',x=>x.c.routes.length>0],
 ['共同研究の人','向こうの帳面は、右から書くのですね。',x=>x.c.expansion.researchPacts.length>0],
 ['移った人','新しい都の水は、すこし味が違います。',x=>x.c.cities.length>=2],
 ['測り手','地図の白い所が、ずいぶん減りました。',x=>x.c.seen.length>=70],
 ['斥候','歩いていない土地の方が、まだずっと広いです。',x=>x.c.seen.length<40],
 ['世話役','願いが一つかなうと、次の願いが小さくなります。',x=>x.wish>=1],
 ['頼まれた人','隣の里の仕事を手伝って、自分の仕事も好きになりました。',x=>x.done>=3],
 ['準備係','支度で走り回る日ほど、よく眠れます。',x=>x.c.expansion.living?.projects.some(p=>p.city===x.t.id)],
 ['孫','おばあちゃんの手帖を、声に出して読みました。',x=>x.c.expansion.generations.length>=2],
 ['世話役','何も起きない日が続くのも、良い便りです。',x=>!x.c.event&&!x.c.expansion.crisis&&x.s.surplus>=0&&x.s.happiness>0]
 ].map(([who,text,when],i)=>({id:'voice'+String(i+1).padStart(2,'0'),who,text,when}));

 /* 節目：[題, 説明, 目標, 現在値(c)] */
 const L=c=>c.expansion.living||{},len=(c,k)=>L(c)[k]?.length||0,all=(c,k)=>c.cities.filter(t=>t.buildings.includes(k)).length,pop=c=>c.cities.reduce((n,t)=>n+t.population,0);
 const feats=[
 ['最初の煙','都市を作る',1,c=>c.cities.length],['二つの都','都市を二つに',2,c=>c.cities.length],['三つの灯','都市を三つに',3,c=>c.cities.length],['四方の都','都市を四つに',4,c=>c.cities.length],['六都の輪','都市を六つに',6,c=>c.cities.length],
 ['五人の食卓','全都市の人口5',5,pop],['十人の輪','全都市の人口10',10,pop],['二十人の輪','全都市の人口20',20,pop],['三十人の輪','全都市の人口30',30,pop],['大きな都','一つの都市の人口8',8,c=>Math.max(0,...c.cities.map(t=>t.population))],
 ['初めての学び','技術を1つ',1,c=>c.techs.length],['三つの学び','技術を3つ',3,c=>c.techs.length],['五つの学び','技術を5つ',5,c=>c.techs.length],['基礎の完成','基礎技術8つ',8,c=>c.techs.length],['海への一歩','外洋以後の技術1つ',1,c=>c.expansion.late.techs.length],['外界への道','外洋以後の技術3つ',3,c=>c.expansion.late.techs.length],['すべての知恵','外洋以後の技術5つ',5,c=>c.expansion.late.techs.length],
 ['歩いた土地','土地を30マス知る',30,c=>c.seen.length],['広がる地図','土地を60マス知る',60,c=>c.seen.length],['白地の少ない地図','土地を100マス知る',100,c=>c.seen.length],['すべての土地','土地を140マス知る',140,c=>c.seen.length],
 ['初めての隣人','集落1つと出会う',1,c=>c.foreign.filter(f=>f.met).length],['二つの隣人','集落2つと出会う',2,c=>c.foreign.filter(f=>f.met).length],['初めての約束','協定1つ',1,c=>c.foreign.filter(f=>f.pact).length],['三つの里','協定2つ',2,c=>c.foreign.filter(f=>f.pact).length],['森の親しい友','森の集落と関係50',50,c=>Math.max(0,c.foreign[0].relation)],['丘の親しい友','丘陵の集落と関係50',50,c=>Math.max(0,c.foreign[1].relation)],['森の家族','森の集落と関係90',90,c=>Math.max(0,c.foreign[0].relation)],['丘の家族','丘陵の集落と関係90',90,c=>Math.max(0,c.foreign[1].relation)],
 ['頼られる都','依頼を1件',1,c=>len(c,'completed')],['五つの約束','依頼を5件',5,c=>len(c,'completed')],['十の約束','依頼を10件',10,c=>len(c,'completed')],['二十の約束','依頼を20件',20,c=>len(c,'completed')],['四十の約束','依頼を40件',40,c=>len(c,'completed')],['すべての約束','依頼を64件',64,c=>len(c,'completed')],
 ['願いの始まり','住民の願いを1件',1,c=>len(c,'wishes')],['十の願い','住民の願いを10件',10,c=>len(c,'wishes')],['三十の願い','住民の願いを30件',30,c=>len(c,'wishes')],['すべての願い','住民の願いを60件',60,c=>len(c,'wishes')],
 ['足を止める','土地の発見を1か所',1,c=>len(c,'lands')],['十の発見','土地の発見を10か所',10,c=>len(c,'lands')],['二十の発見','土地の発見を20か所',20,c=>len(c,'lands')],
 ['初めての催し','活動を1種類行う',1,c=>new Set((L(c).lastProjects||[]).map(x=>x.kind)).size],['五つの催し','活動を5種類行う',5,c=>new Set((L(c).lastProjects||[]).map(x=>x.kind)).size],['十の催し','活動を10種類行う',10,c=>new Set((L(c).lastProjects||[]).map(x=>x.kind)).size],
 ['文化の芽','文化の蓄積50',50,c=>c.culture],['文化の枝','文化の蓄積150',150,c=>c.culture],['文化の森','文化の蓄積400',400,c=>c.culture],['継承の芽','暮らしの継承8',8,c=>L(c).legacy||0],['継承の枝','暮らしの継承30',30,c=>L(c).legacy||0],['継承の森','暮らしの継承80',80,c=>L(c).legacy||0],
 ['学びの街','書庫を2都市に',2,c=>all(c,'library')],['花の街','交流の庭を2都市に',2,c=>all(c,'garden')],['港のある暮らし','港を1都市に',1,c=>all(c,'harbor')],['初めての船','船を1隻',1,c=>c.expansion.fleets.length],['三隻の船団','船を3隻',3,c=>c.expansion.fleets.length],['地区のある都','地区を2つ完成',2,c=>c.expansion.districts.filter(d=>d.complete).length],['次の世代','記録係が2代目',2,c=>c.expansion.generations.length],['百話の記録','原作の参照100話',100,c=>c.expansion.archive.length],['三つの達成','協力・文化・知識',3,c=>(L(c).achievements||[]).length]
 ].map(([title,text,target,value],i)=>({id:'feat'+String(i+1).padStart(2,'0'),title,text,target,value}));

 /* 手引き：語|分類|説明（数値は実際の計算に合わせる） */
 const guide=lines(`
ターン|基本|「次のターン」で生産・研究・食料・交流がまとめて進みます。
観察刻との違い|基本|文明のターンは、原作モードの観察刻や物語の年号とは別の時間です。
保存|基本|「記録・保存」から三枠へ保存できます。書き出したJSONから戻すこともできます。
難しさ|基本|穏やかは食料+1、厳しいは都市ごとの維持費+1と強い危機があります。
方針|基本|暮らしと生産・食料と幸福・生産・研究の四つ。いつでも変えられます。
食料と幸福を優先|基本|都市ごとに食料+1・幸福+1・金−1になります。
生産を優先|基本|都市ごとに生産+2・食料−1・金−1になります。
研究を優先|基本|都市ごとに研究+2・金−2になります。
食料収支|都市|生み出す食料から、人口一人につき2を引いた値です。
成長|都市|食料が14＋人口×8に届き、住居に空きがあり幸福が1以上なら人口が増えます。
住居|都市|基本は5。穀倉で+2、交流の庭で+1。上限に届くと人口は増えません。
幸福|都市|8から人口を引き、庭+3・協定1つにつき+1を足した値です。
食料不足|都市|蓄えが0のまま収支が負だと、3ターンで人口が1減ります。
働く土地|都市|半径2マスから、優先分野に合う土地を人口の数だけ自動で選びます。
平原の収穫|都市|食料3・生産1。農園の整備で食料+2です。
森林の収穫|都市|食料1・生産3。工房技術があれば整備で生産+2です。
丘陵の収穫|都市|食料1・生産3。採鉱があれば整備で生産+2です。
河川沿いの収穫|都市|食料3・生産1・金1。灌漑で食料がさらに+1です。
生産|都市|一都市につき一件。選ばずに進めた生産力は蓄えられません。
取りやめ|都市|生産や研究を取りやめると、進んだ分は失われます。
共同農園|施設|食料+3。農耕が必要で、維持費は1です。
穀倉|施設|食料+1・住居+2。農耕が必要です。
書庫|施設|研究+3。記録術が必要です。
工房|施設|生産+2。工房技術が必要です。
交易市場|施設|金+4。交易が必要です。
交流の庭|施設|幸福+3・文化+2・住居+1。技術なしで建てられます。
港と船渠|施設|海や河川に接する都市に建て、船を造れます。
維持費|施設|施設1つ、完成地区1つ、動いている船1隻につき金1です。
地区|施設|半径2の未使用の土地に置きます。周りの地形で効果が変わります。
地区の撤去|施設|効果と維持費1がなくなります。返金はありません。
研究|研究|一つずつ選びます。余った知識は50まで次へ持ち越せます。
研究の蓄え|研究|出来事や依頼で増え、次に選んだ研究の進みになります。
共同学術|研究|全都市の研究が+2になります。記録術と工房技術が前提です。
共鳴の基礎|研究|協力達成の条件です。共同学術と灌漑が前提です。
外洋以後の研究|研究|基礎研究とは同時に進められません。
斥候|探索|移動力2・視界2。集落の発見と土地の調査ができます。
開拓隊|探索|移動力1。都市や集落から3マス以上離れた土地に都市を作れます。
作業隊|探索|金8で土地を整備します。3回使うと役目を終えます。
山と水域|探索|歩いては通れません。川は灌漑を学ぶと渡れます。
土地の発見|探索|見つけた場所の1マス以内に斥候を置き、移動力1を使って調べます。
集落との出会い|交流|斥候の視界に入ると交流が始まり、研究の蓄えが3増えます。
贈与|交流|金8で関係+12。同じ相手へは1ターン1回です。
食料支援|交流|相手が不足している時、食料10を届けて関係+8です。
協力協定|交流|関係35と文化の余力4で結べます。幸福も上がります。
関係の低下|交流|協定も交易もない相手とは、6ターンごとに関係が1下がります。
交易便|交流|金10で10ターン、毎ターン金+2・研究+1と関係+1です。
共同研究|交流|金15で6ターン、双方の知識が毎ターン+2。完了で+5です。
依頼|交流|集落ごとに複数届きます。解決は一度だけ、次まで4ターン空けます。
関係の段階|交流|関係が決まった値に届くと、集落から一度だけ心づくしを受け取れます。
住民の願い|暮らし|都市の条件に合う願いが届きます。解決は5ターンに一件ずつです。
文化と暮らしの活動|暮らし|準備中は生産−2・研究−1。同じ活動は12ターン後に再び開けます。
暮らしの継承|暮らし|依頼・願い・活動で増えます。文化達成には16が必要です。
文化の蓄積|暮らし|文化達成には250。使っても減らない積み重ねです。
文化の余力|暮らし|協定や依頼に使う分です。蓄積とは別に増減します。
出来事|暮らし|7ターンごとに届きます。費用のない選択が必ずあります。
輸送と避難の危機|暮らし|24ターン以降、12ターンごとに訪れます。人口を守る避難も選べます。
世代|暮らし|40ターンごとに記録係が替わり、研究が最大+3になります。
協力達成|目標|2都市・共鳴の基礎・2集落との協定で達成します。
文化達成|目標|文化250・2協定と、3世代または依頼と継承16で達成します。
知識達成|目標|知の継承網・代表6話・三つの応用・世界船の飛行・2協定で達成します。
`).map((l,i)=>{const [word,group,text]=l.split('|');return {id:'guide'+String(i+1).padStart(2,'0'),word,group,text};});

 /* 関係の段階：値|呼び名|言葉|心づくし（F食料 S研究 G金 C文化） */
 const rankRows={forest:`
8|見知った顔|「また来ましたね。足もとの露に気をつけて」|F4
16|茶を出す相手|「今日は少し濃いめにいれました」|S2
24|道を教える相手|「近道を教えます。春だけ通れる道です」|F6
32|種を分ける相手|「この種は、売り物ではありません」|F8
40|相談できる相手|「困った時は、朝でも夜でも」|S4
50|並んで働く相手|「隣で土を返すと、時間が早い」|F10
60|子を預ける相手|「うちの子を、しばらく学ばせてください」|C2
70|歌を教える相手|「これは里の外では歌わない歌です」|C3
80|畑を任せる相手|「留守の間、畑を見ていてください」|F14
95|森の家族|「ただいま、と言ってくださって結構です」|C4`,hills:`
8|見知った顔|「よう。手を見せてみな。働く手だ」|G3
16|火に寄る相手|「寒いだろう。炉のそばへ」|S2
24|道具を見せる相手|「触っていい。ただし元の場所へ」|S3
32|道具を貸す相手|「返す日は、あんたが決めな」|G5
40|相談できる相手|「図面を広げよう。夜は長い」|S4
50|並んで打つ相手|「合図はいらないな。息で分かる」|G7
60|弟子を預ける相手|「こいつを頼む。口は悪いが手は良い」|S6
70|印を教える相手|「この印は、信じた相手にしか彫らない」|C3
80|炉を任せる相手|「火を落とさないでくれ。任せる」|G10
95|丘の家族|「おかえり。飯はできてる」|C4`};
 const ranks=[];for(const [foreign,body] of Object.entries(rankRows))lines(body).forEach((l,i)=>{const [at,name,text,gain]=l.split('|');ranks.push({id:foreign+'_rank'+(i+1),foreign,at:Number(at),name,text,[{F:'gainFood',S:'science',G:'rewardGold',C:'culture'}[gain[0]]]:Number(gain.slice(1))});});

 /* 助言：[文, 行き先, 条件(x), 優先] 。xは {c, f, idle都市配列, living, open依頼数, wishes願い数, lands} */
 const advice=[
 ['開拓隊で最初の都市を作りましょう。','city',x=>!x.c.cities.length],
 ['出来事が待っています。右の欄で選ぶと進めます。','city',x=>!!x.c.event],
 ['危機への対応を選びましょう。避難なら人口を守れます。','city',x=>!!x.c.expansion.crisis],
 ['食料の蓄えが尽きた都市があります。食料優先か支援を。','city',x=>x.c.cities.some(t=>t.food===0)],
 ['食料収支が負の都市があります。働く土地を見直せます。','city',x=>x.f.cities.some(s=>s.surplus<0)],
 ['次のターンで金が足りなくなります。方針か施設を見直しましょう。','city',x=>x.f.deficit],
 ['金が減り続けています。市場や交易で支えられます。','city',x=>x.f.gold<0&&!x.f.deficit],
 ['研究を選んでいません。','research',x=>!x.c.research.key&&!x.c.expansion.late.key&&x.c.techs.length<8],
 ['外洋以後の研究を選べます。','research',x=>!x.c.research.key&&!x.c.expansion.late.key&&x.c.techs.length===8&&x.c.expansion.late.techs.length<5],
 ['生産を選んでいない都市があります。','city',x=>x.idle.length>0],
 ['住居の上限に届いた都市があります。穀倉か庭で広げられます。','city',x=>x.c.cities.some(t=>{const s=x.f.cities.find(v=>v.id===t.id);return t.population>=s.housing;})],
 ['幸福が0以下の都市があります。庭や協定が助けになります。','city',x=>x.f.cities.some(s=>s.happiness<=0)],
 ['斥候がまだ動けます。','city',x=>x.c.units.some(u=>u.kind==='scout'&&u.moves>0)],
 ['開拓隊が待っています。緑の土地を探しましょう。','city',x=>x.c.cities.length>0&&x.c.units.some(u=>u.kind==='settler')],
 ['作業隊で土地を整備できます（金8）。','city',x=>x.c.gold>=8&&x.c.units.some(u=>u.kind==='worker'&&u.moves>0)],
 ['斥候がいません。12生産で送り出せます。','city',x=>x.c.cities.length>0&&!x.c.units.some(u=>u.kind==='scout')],
 ['二つ目の都市には、人口3の都市から開拓隊を出します。','city',x=>x.c.cities.length===1&&x.c.cities[0].population>=3],
 ['まだ出会っていない集落があります。斥候で探しましょう。','diplomacy',x=>x.c.foreign.some(f=>!f.met)],
 ['協定を結べる集落があります。','diplomacy',x=>x.c.foreign.some(f=>f.met&&!f.pact&&f.relation>=35)&&x.c.influence>=4],
 ['協定まであと少しの集落があります。','diplomacy',x=>x.c.foreign.some(f=>f.met&&!f.pact&&f.relation>=23&&f.relation<35)],
 ['贈り物を届けられます（金8・関係+12）。','diplomacy',x=>x.c.gold>=16&&x.c.foreign.some(f=>f.met&&!f.pact&&f.lastGift!==x.c.turn)],
 ['食料が足りない集落があります。届けると喜ばれます。','diplomacy',x=>x.c.foreign.some(f=>f.met&&x.c.expansion.ai.find(a=>a.id===f.id).food<f.population*4)],
 ['交易便を出していない相手がいます。','diplomacy',x=>x.c.techs.includes('trade')&&x.c.gold>=10&&x.c.foreign.some(f=>f.met&&!x.c.routes.some(r=>r.foreign===f.id))],
 ['共同研究を始められます（金15）。','diplomacy',x=>x.c.techs.includes('records')&&x.c.gold>=15&&x.c.foreign.some(f=>f.met&&f.relation>=20&&!x.c.expansion.researchPacts.some(p=>p.foreign===f.id))],
 ['相手から共同研究の提案が来ています。','diplomacy',x=>x.c.expansion.ai.some(a=>a.proposal)],
 ['今すぐ応えられる依頼があります。','diplomacy',x=>x.open>0],
 ['集落から心づくしを受け取れます。','diplomacy',x=>x.ranks>0],
 ['今すぐかなえられる住民の願いがあります。','city',x=>x.wishes>0],
 ['斥候のそばに、調べられる土地の発見があります。','city',x=>x.lands>0],
 ['暮らしの活動を準備できる都市があります。','city',x=>x.civics>0],
 ['文化達成まで、あと少しです。記録で条件を確かめましょう。','records',x=>x.c.culture>=180&&!x.living.achievements?.includes('culture')],
 ['港を建てられる水辺の都市があります。','city',x=>x.c.techs.includes('trade')&&x.harbor],
 ['船が傷んでいます。金12で修理できます。','fleet',x=>x.c.expansion.fleets.some(s=>s.condition<100)],
 ['使っていない船は、港で停泊させると維持費が止まります。','fleet',x=>x.f.gold<=0&&x.c.expansion.fleets.some(s=>!s.reserve)],
 ['原作の代表話を読むと、知識達成へ近づきます。','archive',x=>x.c.techs.includes('academy')&&x.c.expansion.archive.length<6],
 ['暮らしは落ち着いています。次のターンへ進めます。','city',x=>!x.c.event&&!x.c.expansion.crisis&&!x.idle.length&&(x.c.research.key||x.c.expansion.late.key)&&!x.f.deficit]
 ].map(([text,tab,when],i)=>({id:'advice'+String(i+1).padStart(2,'0'),text,tab,when}));
 return Object.freeze({events,activities,landmarks,voices,feats,guide,ranks,advice});
});
