'use strict';
// 曲の作曲者と、ここから聴ける録音・編曲の担当者は別に記録する。
(()=>{
const S={
 ff7:{title:'SQUARE ENIX：FINAL FANTASY VII Original Soundtrack Revival Disc',url:'https://www.jp.square-enix.com/music/sem/page/ff_revival/FF7/',note:'原作楽曲の曲名と植松伸夫の作曲を確認。後年のリメイク版とは区別。'},
 ff5:{title:'SQUARE ENIX：FINAL FANTASY V Original Soundtrack Revival Disc',url:'https://www.jp.square-enix.com/music/sem/page/ff_revival/FF5/',note:'曲名・作曲者と、ギルガメッシュ戦、序盤のフィールドでの使用の説明。'},
 ff:{title:'SQUARE ENIX：Electronica Tunes -FINAL FANTASY Series-',url:'https://www.jp.square-enix.com/music/sem/page/Electronica_FF/',note:'曲ごとに作品名・作曲・編曲を明記した公式商品情報。案内先の録音はエレクトロニカのアレンジ。'},
 terra:{title:'SQUARE ENIX：FINAL FANTASY VI Pixel Remaster Original Soundtrack',url:'https://www.jp.square-enix.com/music/sem/page/ff_pixelremaster_ost/ff6/',note:'「ティナのテーマ FFPR Ver.」の作曲は植松伸夫、編曲は裏谷玲央・宮永英典。'},
 chrono:{title:'SQUARE ENIX：CHRONO Orchestral Arrangement',url:'https://www.jp.square-enix.com/music/sem/page/chrono/orchestra/',note:'「時の回廊 / サラのテーマ」「風の憧憬 / カエルのテーマ」の音楽を光田康典と明記。ここでの編曲と原作音源を区別。'},
 chronooriginal:{title:'SQUARE ENIX：CHRONO TRIGGER Original Soundtrack Revival Disc',url:'https://www.jp.square-enix.com/music/sem/page/chrono/trigger_revival/',note:'SFC版のゲーム映像付きサウンドトラックと曲名を確認。'},
 procyon:{title:'プロキオン・スタジオ：公式動画集',url:'https://www.procyon-studio.co.jp/video/',note:'「時の回廊」ギター演奏の公式動画を掲載。作曲者のスタジオの案内と動画配信者を確認。'},
 mario:{title:'任天堂：社長が訊く・近藤浩治のCD収録曲解説(1)',url:'https://www.nintendo.co.jp/wii/interview/svmj/vol1/index4.html',note:'初代スーパーマリオの地上BGMについて、本人が動きに合わせた作り直しを説明。'},
 dq:{title:'キングレコード：交響組曲「ドラゴンクエストI」',url:'https://www.kingrecords.co.jp/cs/g/gKICC-6300/',note:'「序曲」の収録と東京都交響楽団の演奏を確認。ゲーム機の原音ではなく交響組曲。'},
 dqcredit:{title:'国立国会図書館：吹奏楽による「ドラゴンクエスト」pt.1',url:'https://ndlsearch.ndl.go.jp/books/R100000002-I000011025135',note:'すぎやまこういちの作曲・指揮と、ドラゴンクエスト1「序曲」の書誌を確認。'},
 ut:{title:'Toby Fox：UNDERTALE Soundtrack（Bandcamp）',url:'https://tobyfox.bandcamp.com/album/undertale-soundtrack',note:'曲名と制作者クレジット。77曲より後を非表示にした構成なのでMEGALOVANIAの出典には別の個別曲資料を使用。'},
 megalo:{title:'Materia Collective：MEGALOVANIA・楽曲クレジット',url:'https://www.materiacollective.com/music/undertale-soundtrack/track/AAPFXMJ5L6WE4NMNX35I',note:'作曲Toby Fox、録音と楽曲のクレジット。配信動画はToby Foxの公式アーティストチャンネルを確認。'}
};
const tracks=[];
function add(id,title,game,composer,context,keys,listen,players=[]){tracks.push({id,title,game,composer,context,sources:keys.map(k=>S[k]),listen,players,checkedAt:'2026-12-09'});}
const link=(key,label,version)=>({url:S[key].url,label,version});
const player=(id,label,version,provider)=>({id,label,version,provider,url:'https://www.youtube.com/watch?v='+id});
const u='植松伸夫';
add('mario-ground','地上BGM','mario','近藤浩治','作曲者がマリオの走る・跳ぶリズムに合わせて作り直したと語る曲。',['mario'],link('mario','任天堂の制作解説を読む','制作解説・このページからの再生なし'));
add('dq-overture','序曲','dragonquest','すぎやまこういち','ドラゴンクエストIの楽曲。案内先は東京都交響楽団による交響組曲。',['dq','dqcredit'],link('dq','公式アルバム情報へ','オーケストラ録音'));
for(const [id,title,game,context]of [
 ['chocobo','チョコボのテーマ','ff2','シリーズのキャラクター名を冠する曲。'],
 ['eternal-wind','悠久の風','ff3','FFIIIの楽曲。公式アレンジ盤で作品と作曲者を確認できる。'],
 ['four-fiends','ゴルベーザ四天王とのバトル','ff4','FFIVの楽曲。曲名の「四天王」と実在の仏教上の四天王の同一視はしない。'],
 ['machine-gun','The Man with the Machine Gun','ff8','FFVIIIの楽曲。作品ごとの音楽の違いを聴き比べる入口。'],
 ['place-to-return','いつか帰るところ','ff9','FFIXの楽曲。案内先の録音はエレクトロニカの編曲。'],
 ['blinded-by-light','閃光','ffxiii','FFXIIIの楽曲。作曲者が植松伸夫の作品とは異なる。']
])add(id,title,game,game==='ffxiii'?'浜渦正志':u,context,['ff'],link('ff','公式ページで試聴する','公式アレンジ盤'));
add('big-bridge','ビッグブリッヂの死闘','ff5',u,'ギルガメッシュ戦の曲。神話の名前から、作品独自の人物と音楽へも進める。',['ff5'],link('ff5','公式サントラで試聴する','原作楽曲・リバイバル盤'),[player('Ydc-5sTpNHc','公式サントラ紹介映像','複数曲のダイジェスト・この曲だけの全曲再生ではありません','スクウェア・エニックス')]);
add('four-hearts','４つの心','ff5',u,'公式紹介が序盤のフィールドBGMとして挙げる曲。',['ff5'],link('ff5','公式サントラで試聴する','原作楽曲・リバイバル盤'));
add('terra','ティナのテーマ','ff6',u,'案内先のFFPR版は裏谷玲央・宮永英典の編曲。原作曲と再編曲を区別して聴く。',['terra'],link('terra','公式ページで試聴する','ピクセルリマスター版・公式編曲'));
for(const [id,title,context]of [['ff7-battle','闘う者達','FFVIIのサウンドトラックに収録。'],['aerith','エアリスのテーマ','登場人物の名を冠する曲。物語の詳細は伏せて紹介。'],['one-winged-angel','片翼の天使','曲名に天使という語を含むが、それだけで特定の宗教上の天使に対応させない。'],['ff7-main','F.F.Ⅶメインテーマ','FFVIIの原作楽曲を、リメイク作品の録音と分けて調べる入口。']])add(id,title,'ff7',u,context,['ff7'],link('ff7','公式サントラで試聴する','原作楽曲・リバイバル盤'));
add('zanarkand','ザナルカンドにて','ff10',u,'FFXの楽曲。サイト内で案内する動画は海堀弘太による三曲のメドレー編曲。',['ff'],link('ff','公式アレンジ盤で試聴する','エレクトロニカ編曲'),[player('uwjXWFLdtwA','公式演奏メドレー','「雷平原～ビサイド島～ザナルカンドにて」海堀弘太編・原作録音とは異なります','SQUARE ENIX MUSIC Channel')]);
add('corridors-of-time','時の回廊','chrono','光田康典','同じ曲の原作音源紹介と公式ギター編曲を聴き比べられる。',['chrono','chronooriginal','procyon'],link('chronooriginal','公式サントラへ','SFC版の原作楽曲'),[player('Y19zOk_dcxs','公式・原作音源紹介','SFC版ゲーム映像付きサウンドトラックの楽曲紹介','スクウェア・エニックス'),player('YOyb6PM6hSc','公式ギター演奏','公式ギター編曲・原作録音とは異なります','SQUARE ENIX MUSIC Channel')]);
add('wind-scene','風の憧憬','chrono','光田康典','公式オーケストラ盤では「カエルのテーマ」と組み合わせて収録。',['chrono','chronooriginal'],link('chrono','公式編曲盤で試聴する','オーケストラ・メドレー'));
add('frog-theme','カエルのテーマ','chrono','光田康典','人物のテーマ曲を聴く入口。案内先は「風の憧憬」とのメドレー。',['chrono','chronooriginal'],link('chrono','公式編曲盤で試聴する','オーケストラ・メドレー'));
add('megalovania','MEGALOVANIA','undertale','Toby Fox','UNDERTALEの楽曲として収録。対戦相手や物語の条件はここでは伏せる。',['megalo'],{url:'https://www.youtube.com/watch?v=KK3KXAECte4',label:'公式チャンネルで聴く',version:'UNDERTALE Soundtrack・公式アーティスト配信'},[player('KK3KXAECte4','Toby Fox公式配信','UNDERTALE Soundtrack・曲番号100','Toby Fox')]);
add('fallen-down','Fallen Down','undertale','Toby Fox','公式サウンドトラックの第4曲。',['ut'],link('ut','作者のBandcampで聴く','作者の公式サウンドトラック'));
window.MUSIC={tracks,sources:S,checkedAt:'2026-12-09',policy:[{title:'YouTube利用規約',url:'https://www.youtube.com/t/terms'},{title:'YouTube公式ヘルプ：動画と再生リストの埋め込み',url:'https://support.google.com/youtube/answer/171780?hl=ja'},{title:'ファルコム音楽フリー宣言・FAQ',url:'https://www.falcom.co.jp/music-use/faq'}]};
})();
