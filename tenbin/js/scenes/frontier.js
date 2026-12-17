'use strict';
// 外伝の進行はセーブ枠ごと。領地戦の損耗は回廊と同じく持ち帰らない。
CHARACTERS.rine={name:'リネ',cls:'scout',lv:9,elem:'wind',apt:['scout','archer'],
  equip:{weapon:'steel_dagger',armor:'leather_vest',acc:null},bonus:{mp:8,jump:1},
  extra:[['roof_run',1]],joinNote:'八つ目の鐘の奪還戦で説得'};
Letters.tales.rine=['白紙の地図','昔の地図を井戸に落とした。道は覚えてる。困るのは、裏に書いてあった弟の背丈だ。',
  '縄に結び目をつける','縄を持って会いに行った。新しい結び目、あたしの頭より高くなったよ。',
  '弟に描き直してもらう','町の外れに大きな家が描いてあった。帰る場所だって。あんなに小さな家なのにね。'];
const Frontier={
  names:['葦原の渡し','風車の丘','第八水門'],
  buildings:{
    inn:['避難所','住民を保護し、リネの説得に必要な弟の消息を聞ける。'],
    bell:['鐘楼','敵の増援を２ラウンド遅らせる。停戦の合図にも使う。'],
    yard:['兵舎','領地戦の出撃枠が４人から６人に増える。']
  },
  get f(){return Game.state.flags;},
  get step(){return this.f.borderStep||0;},
  get first(){return this.f.borderFirst??0;},
  owner(i){
    if(i===2)return this.step===4;
    if(this.step===0)return false;
    if(this.step===1)return this.first===i;
    if(this.step===2)return this.first!==i;
    return true;
  },
  has(key){return this.names.some((_,i)=>this.owner(i)&&this.f['outpost_'+i]===key);},
  ready(){return this.step===4&&this.f.borderPeace&&this.has('bell')&&this.has('inn')&&this.has('yard');},
  city(){
    if(!District.openToCity())return;
    action('外伝　八つ目の鐘　領地 '+this.names.filter((_,i)=>this.owner(i)).length+'/3',()=>this.open());
  },
  objective(){
    if(this.step===0)return '敵将ヴェルドが川を封鎖した。渡しと丘、先に取り戻すのはどちらか。最初の領地に建てた施設が次の戦いを助けます。';
    if(this.step===1)return '伝令リネが隊に加わった。もう一方の領地へ同行し、味方として操作できます。';
    if(this.step===2)return 'リネが地図を敵に渡し、最初の領地が奪われた。弟の消息をつかむには、残った領地に避難所を建てよう。';
    if(this.step===3)return this.f.borderRejoined?'鐘楼を建て、リネを出撃させよう。彼女なら、隣でヴェルドを説得できる。':'リネは敵の列から姿を消した。停戦の道は閉じた。水門を取り戻そう。';
    if(!this.f.borderPeace)return '水門は開いた。敵将の椅子には、持ち主のいない小さな手袋が残っている。';
    return this.ready()?'三つの施設がそろった。本編の結末まで進むと、もう一つの終幕を選べる。':'停戦が成立した。３領地に避難所・鐘楼・兵舎を１つずつ建てて、皆の帰りを待とう。';
  },
  open(){
    if(!District.openToCity())return;
    const count=this.names.filter((_,i)=>this.owner(i)).length;
    Game.page('frontier','外伝　／　支配 '+count+' 地　／　停戦の申し出 '+(this.f.borderMercy||0)+' 回','八つ目の鐘',
      '<p class="borderNews" role="status"></p><div class="march"></div><p class="borderGoal"></p>'+
      '<details class="hiddenJobs"><summary>領地戦と建設の決まり</summary>本編とは別に進行します。勝敗で本編の経験値・消耗品・ロストは変わりません。敗北や撤退なら同じ戦いを再挑戦できます。勝利時に説得の結果が確定します。各領地の建材で１施設を建てられ、建て替えは無料。敵に奪われると奪還まで機能しません。</details>');
    scene.querySelector('.borderNews').textContent=this.f.borderNews||'街の鐘は七つ。川の向こうで、もう一つの鐘が鳴った。';
    scene.querySelector('.borderGoal').textContent=this.objective();
    this.names.forEach((name,i)=>{
      const own=this.owner(i),b=this.buildings[this.f['outpost_'+i]];
      const card=document.createElement('section');
      card.className=own?'held':'occupied';
      const status=own?'義勇隊':i===this.first&&this.step===2?'奪われた':'敵領';
      card.innerHTML='<small>'+status+'</small><h2>'+name+'</h2>';
      if(own)action(b?b[0]+'　建て替え':'拠点を建設',()=>this.plan(i),card);
      else if(b)card.append(b[0]+'　停止中');
      scene.querySelector('.march').append(card);
    });
    const choices=[[0,1],[1-this.first],[this.first],[2],[]][this.step];
    for(const i of choices)action((this.step===2?'奪還　':'進軍　')+this.names[i]+'　Lv.'+this.level(),()=>this.brief(i));
    action('街に戻る',()=>Game.backToCity());
  },
  plan(i){
    if(!this.owner(i))return;
    Game.page('frontier','外伝　／　'+this.names[i],'拠点を建てる','<p>現地の建材を使います。建て替えると以前の効果は消えます。同じ施設の効果は重なりません。</p>');
    for(const [id,[label,note]] of Object.entries(this.buildings)){
      action(label+'　'+note,()=>{
        if(!this.owner(i))return;
        this.f['outpost_'+i]=id;
        Saves.write('auto');this.open();
      }).disabled=this.f['outpost_'+i]===id;
    }
    action('領地図に戻る',()=>this.open());
  },
  level(){return [4,7,9,13][this.step];},
  brief(i){
    const mercy=this.f.borderMercy||0;
    const talks=[
      ['ヴェルド「その岸に旗を立てるなら、対岸の子はどこの水を飲む？」','ロウ「旗を立てに来たんじゃない。桶を持って来たんだ」'],
      [mercy?'ヴェルド「一度は退いた。だが上からの命令は変わらん。今日は部下を一人、家に帰した」':'ヴェルド「前の戦で、お前たちが折った旗だ。継ぎ目の数だけ、こちらにも言い分がある」','リネ「水門の向こうに弟がいる。あたしが帰るまで、誰も鐘を鳴らさないで」'],
      ['リネ「地図を渡せば弟を返すって言われた。信じたかったんだよ。あんたたちを裏切ってでも」',this.has('inn')?'避難所からの伝言「弟さんはここにいる。あの日の約束どおり、手袋を片方だけ持って」':'まだ弟の行方は分からない。今のまま勝つとリネと別れ、隠し結末への道が閉じる。'],
      [mercy===2?'ヴェルド「二度も私の話を聞いたな。今度は私が聞く番か」':mercy?'ヴェルド「貸しが一つあったな。鐘が鳴るまで、待とう」':'ヴェルド「二度の敗北を忘れてはいない。門を開けたければ私を越えろ」',this.canTalk()?'リネ「将軍は、昔みんなに鐘の鳴らし方を教えた人。あたしを連れていって」':'このまま敵将を倒して勝つと、停戦と隠し結末は選べない。']
    ][this.step];
    Game.page('frontier','領地戦　'+(this.step+1)+' / 4',this.names[i],'<section class="parley"><p>'+talks.join('</p><p>')+'</p></section><p>'+this.hint()+'</p>');
    action('出撃準備へ',()=>Vault.begin('front-'+i,this.map(i),i));
    action('領地図に戻る',()=>this.open());
  },
  canTalk(){
    if(this.step<2)return true;
    if(this.step===2)return this.has('inn');
    return this.has('bell')&&this.f.borderRejoined&&joined().some(m=>m.id==='rine');
  },
  hint(){
    if(this.step<2)return '出撃枠の人間の仲間がヴェルドに隣接して「説得」すると、次の戦いで敵の一部が退く。';
    if(this.step===2)return this.canTalk()?'人間の仲間がリネに隣接して「説得」で復帰。倒すと離別が確定。':'避難所がないため説得不可。勝利する前なら領地図で建て替えられる。';
    return this.canTalk()?'リネを必ず出撃枠に入れ、ヴェルドの隣で「説得」すると停戦。倒すと停戦不可。':'停戦には鐘楼と復帰したリネ本人が必要。';
  },
  prepare(team){
    if(!Game.mission.id.startsWith('front-'))return;
    const p=document.createElement('p');
    p.className='borderNews';
    const d=BATTLES[Game.mission.id];
    p.textContent=team.some(m=>d.persuade.some(e=>e.by===m.id))?'説得できる仲間が出撃します。相手の上下左右から「説得」を選んでください。':
      this.step===3?'この編成・施設では停戦できません。このまま勝つと隠し結末への道が閉じます。':'この編成・施設では説得できません。'+(this.step===2?'勝つとリネと離別します。':'');
    scene.querySelector('#formation').before(p);
  },
  map(i){
    const lv=this.level(),turn=this.step,traitor=turn===2,final=turn===3;
    const boss=traitor?{member:'rine',name:'リネ'}:{type:'heavy_guard',name:'ヴェルド'};
    Object.assign(boss,{tag:'chief',boss:true,lv:lv+1,x:4,y:7,dir:3,ai:'boss'});
    const foe=(type,x,y)=>({type,x,y,lv,dir:3});
    const enemies=[boss,foe('guard',1,5),foe('guard_archer',7,6)];
    if(turn>0&&!this.f.borderMercy)enemies.push(foe('guard',5,5));
    if(final&&this.f.borderMercy!==2)enemies.push(foe('scholar',3,6));
    const events=[];
    if(turn===1)events.push({id:'guide',when:{start:true},spawn:[{member:'rine',x:4,y:2,lv,dir:1}]});
    const wave=this.has('bell')?5:3;
    events.push({id:'patrol',when:{round:wave},spawn:[foe('guard',0,4)]});
    const persuade=[];
    if(this.canTalk()){
      const speakers=final?['rine']:joined().filter(m=>!CHARACTERS[m.id].beast).map(m=>m.id);

      for(const by of speakers)persuade.push({by,target:'chief',flag:'borderTalk',talk:traitor?[
        {who:CHARACTERS[by].name,text:'弟は避難所にいる。右の手袋は、まだ君が持ってるんだろう？'},
        {who:'リネ',text:'……あの子、左手しか冷えないって言い張るんだ。帰って、両方はめてやらなきゃ。'}
      ]:final?[
        {who:'リネ',text:'短く二度、長く一度。岸を問わず、全員帰れ。教えてくれたのは先生だよ。'},
        {who:'ヴェルド',text:'その合図を使う日が来るとはな。両岸の子らが数え終えるまで、門は私が支える。'}
      ]:[{who:'ヴェルド',text:'桶を置いてゆけ。今夜は両岸に同じだけ水を渡す。'}]});
    }
    const land=[
      ['sssssssss','ggsssssgg','gggsssggg','wwwssswww','sswssswss','wwwssswww','gggsssggg','ggsssssgg','sssssssss'],
      ['sssssssss','ggsssssgg','gggsfsggg','sffsdsffs','sssdddsss','gffsdsffg','gggsfsggg','ggsssssgg','sssssssss'],
      ['sssssssss','sssssssss','sswssswss','sswssswss','ssbsssbss','sswssswss','sswssswss','sssssssss','sssssssss']
    ];
    const heights=[
      ['222222222','222222222','111111111','000111000','110111011','000111000','111111111','222222222','222222222'],
      ['111111111','111111111','112222211','122333221','123343321','122333221','112222211','111111111','111111111'],
      ['111111111','111111111','111222111','221222122','222333222','221333122','221333122','222333222','222222222']
    ];
    return {name:(traitor?'奪還　':'領地戦　')+this.names[i],goal:boss.name+'を'+(persuade.length?'説得または':'')+'撃破',
      intro:this.hint()+'　第'+wave+'ラウンドに西から増援。',victory:{type:'boss',tag:'chief'},
      rot:2,deployDir:1,deploy:[[4,1],[3,1],[5,1],[4,0],[3,0],[5,0]].slice(0,this.has('yard')?6:4),
      heights:heights[i],terrain:land[i],enemies,events,persuade};
  },
  finish(i,win){
    if(!win){this.open();notice('敗北。領地と仲間の状態は変わりません。');return;}
    const f=this.f,step=this.step,peace=!!S.flags.borderTalk;
    if(step<2&&peace)f.borderMercy=(f.borderMercy||0)+1;
    if(step===0){
      f.borderFirst=i;
      f.borderNews=(peace?'ヴェルドは水桶を受け取り、道を譲った。':'ヴェルドは折れた旗を拾い、対岸へ退いた。')+' 伝令リネ「対岸への近道を知ってる。あたしも連れてって」';
    }else if(step===1){
      f.borderNews='夜明け、地図とリネが消えた。裏口から敵兵が入り、'+this.names[this.first]+'が敵の手に落ちた。机の上には、小さな右手の手袋が残されている。';
    }else if(step===2){
      f.borderRejoined=peace;
      if(peace&&!Game.state.party.some(m=>m.id==='rine'))Game.state.party.push(newMember('rine'));
      f.borderNews=peace?'リネが弟と再会し、正式に義勇隊に加わった。編成と手紙の一覧で会える。':'手袋を拾ったのは、名も知らぬ渡し守だった。リネは対岸へ去った。';
    }else{
      f.borderPeace=peace;
      f.borderNews=peace?'ヴェルドと停戦。敵味方が一緒に、水門の重い閂を引き抜いた。':'第八水門を制圧した。白い壁には、旗を取り外した跡だけが残った。';
    }
    f.borderStep=step+1;
    Saves.write('auto');this.open();
  },
  ending(back,label='記録へ戻る'){
    const pages=[
      ['八つ目の鐘','夜明け前、七つの鐘が順に鳴り終わった。しばらくして、川の向こうで、小さくもう一つ鳴った。'],
      ['右手の手袋','避難所の軒先で、弟がリネに右手を差し出した。二人で一本の綱を握る。短く二度、長く一度。兵舎の戸が開き、かつて別々の旗を掲げた人々が家路についた。'],
      ['川向こうの席','ヴェルドは古い地図から、川の真ん中に引かれた線を消した。「今度は何を描く？」リネは少し考え、岸から岸へ、渡し舟の時刻を書き込んだ。'],
      ['八つ目の鐘','以来、最後の渡し舟が着くまで、ヴァルの一日は終わらない。八つ目の鐘は、いちばん遅く帰る人のために鳴る。']
    ];
    const show=i=>{
      Game.page('eighth','隠し結末　／　'+(i+1)+'・４',pages[i][0],'<section class="parley"><p>'+pages[i][1]+'</p></section>');
      if(i)action('前の場面へ',()=>show(i-1));
      if(i<pages.length-1)action('次の場面へ',()=>show(i+1));
      else action(label,back);
    };
    show(0);
  }
};
