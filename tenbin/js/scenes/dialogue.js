'use strict';
const routePlaces={
  cliff_road:'崖道',dam_top:'大堰の上',balance_core:'天秤核',council:'評議会の広場',
  mine_deep:'坑道の奥',smeltery:'精錬所の砦',
  league_den:'同盟の隠れ家',sluice_house:'水門番小屋',grand_stairs:'大階段',garden:'天段庭園',
  border_gate:'関所',balance_engine:'機関室',cistern:'貯水槽',archive:'書庫塔'};
// A7の正式な台本が登録されていない場面だけ使う。
SCRIPTS['P-2_before'] ??= [
  {bg:'soko_gate',bgm:'tension'},
  {narr:'水が来なくなって三日目。坂の上から、桶を叩く音が三つ響いた。'},
  {show:'siena',pos:'right'}, {show:'rou',pos:'left'},
  {who:'rou',text:'三つ。仕事終いの合図だ。父さん、あの門にいるぞ。'},
  {who:'siena',text:'待って、ロウ。上に弓手がいる。まっすぐ登ったら、いい的でしょ。'},
  {choice:[{text:'シエナに高台を頼む',set:{'f.high':true},align:{neutral:1},goto:'high'},
           {text:'俺が先に行く',set:{'f.high':false},align:{chaos:1},goto:'front'}]},
  {label:'front'},{who:'rou',face:'angry',text:'俺が引きつける。ハンナ、後ろを頼む！'},{goto:'go'},
  {label:'high'},{who:'siena',face:'smile',text:'任せて。あの段まで登れば、あたしの弓も届く。'},
  {label:'go'},{battle:'P-2',win:'P-2_after',lose:'gameover'}
];
SCRIPTS['P-2_after'] ??= [
  {bg:'soko_gate'},{set:{'f.rescued_father':true}},{show:'dorn',pos:'right'},
  {who:'dorn',text:'馬鹿野郎。店を閉める合図だ。帰って寝ろって意味だぞ。'},
  {show:'rou',pos:'left'},{who:'rou',face:'smile',text:'鍵、父さんが持ってるだろ。'},
  {narr:'親方の手が開いた。店の鍵と、ひどく濡れた嘆願書があった。'},{end:true}
];
// 市場の三択でのみ、一人の話を聞ける。旗やルートを変えるのは台本の選択肢だけ。
const Counsel={
  siena:{
    ask:'先に言っとく。誰かと組んだら、昨日までの仲間に弓を向ける日が来るよ。あんた、その時もあたしの隣に立てる？',
    chaos:'じゃあ、水門の上はあたしに任せて。向こう側に誰がいるか、顔を見てから合図する。',
    law:'天段まで行くんだね。あたしも行くよ。底段の声が届かなかったら、窓を開けてやる。',
    neutral:'両方を止めるなら、背中はあたしが見る。前だけは、あんたが見てて。'
  },
  teo:{
    ask:'水門を開けても、下の水路が詰まっていたら？　どの道を行くにしても、水の逃げ道を先に調べたい。',
    chaos:'わかった。門に着いたら、僕に少し時間をくれないか。流れを読んでみる。',
    law:'学士院の記録を探そう。都合の悪い数字ほど、帳面の隅に残ってるものだよ。',
    neutral:'両方を説得する証拠が要るね。僕は水路の跡をたどるよ。'
  },
  hanna:{
    ask:'ここで一晩迷う間にも、井戸の列は延びるわ。明日の朝、あの人たちに何て言えばいい？',
    chaos:'じゃあ、私は下の家を回るわ。水が来る前に、小さな子を高い所へ。',
    law:'上へ行くなら、この空の薬瓶を持っていって。洗う水もないって、見せてほしいの。',
    neutral:'今夜は私も井戸に並ぶわ。みんなが何を怖がっているか、聞いてくる。'
  }
};
const Dialogue={
  play(id,done=()=>Game.title(),startLabel=null){
    this.stop();
    const route=/^3-3([NCL])_after$/.exec(id)?.[1];
    this.endingRoute=route;
    this.endingTier=null;
    this.done=()=>{
      const f=Game.state.flags;
      if(route&&f.game_clear&&f['clear_'+route])return Game.credits(route,this.endingTier||f.end_tier);
      done();
    };
    this.marketChoice=id==='1-4_after';
    this.adviser=null;this.reply=null;
    this.rows=SCRIPTS[id]||[];
    this.labels=new Map();
    this.rows.forEach((row,i)=>{if(row.label)this.labels.set(row.label,i);});
    if(startLabel&&!this.labels.has(startLabel))throw Error('未定義の開始ラベル '+startLabel);
    this.at=startLabel?this.labels.get(startLabel)+1:0;
    this.resuming=!!startLabel;
    this.fast=false;this.actors=new Map();
    Game.page('story',chapterName(id==='__town'?Game.mission.id:id),'','<div class="cast"></div><section class="speech"><strong></strong><p></p><nav></nav></section><aside></aside><dialog><h2>会話履歴</h2><div></div></dialog>');
    scene.querySelector('article > nav').remove();
    this.box=scene.querySelector('.speech');
    this.box.onclick=()=>this.advance();
    this.log=scene.querySelector('dialog');
    action('閉じる',()=>this.log.close(),this.log);
    const bar=scene.querySelector('aside');
    action('履歴',()=>{this.speed(false);this.log.showModal();},bar);
    this.fastButton=action('早送り',()=>this.speed(!this.fast),bar);
    action('タイトルへ',()=>{this.stop();Game.title();},bar);
    this.next();
  },
  // 一枚絵は台本の eventArt で指定。空文字か背景の切り替えで閉じる。
  illustration(key){
    const cast=scene.querySelector('.cast');
    cast.querySelector('.eventArt')?.remove();
    if(!key||!/^ev_[a-z0-9_]+$/.test(key))return;
    const img=new Image();
    img.className='eventArt';img.alt='';
    img.onload=()=>{
      if(!img.isConnected)return;
      cast.style.setProperty('--event-picture','url("'+img.src+'")');
      img.classList.add('loaded');
    };
    cast.prepend(img);
    img.src='assets/event/'+key+'.jpg';
  },
  stop(){clearInterval(this.timer);clearTimeout(this.auto);},
  speed(on){
    clearTimeout(this.auto);this.fast=on;this.fastButton.textContent=on?'停止':'早送り';
    if(on&&!this.choice){this.reveal();this.auto=setTimeout(()=>this.next(),350);}
  },
  reveal(){clearInterval(this.timer);this.box.querySelector('p').textContent=this.text;this.typing=false;},
  advance(){
    if(this.choice||this.log.open)return;
    if(this.typing)this.reveal();else this.next();
  },
  apply(row){
    for(const [k,v] of Object.entries(row.set||{}))Game.state.flags[k.replace(/^f\./,'')]=v;
    for(const [k,v] of Object.entries(row.align||{}))Game.state.align[k]+=v;
    if(row.goto){
      if(!this.labels.has(row.goto))throw Error('未定義のラベル '+row.goto);
      this.at=this.labels.get(row.goto)+1;
    }
  },
  record(text){
    const line=document.createElement('p');line.textContent=text;this.log.querySelector('div').append(line);
  },
  next(){
    this.stop();this.choice=false;
    const nav=this.box.querySelector('nav');nav.replaceChildren();
    for(let n=0;n<=this.rows.length;n++){
      const r=this.reply||this.rows[this.at++];
      this.reply=null;
      if(!r||r.end)return this.done();
      if(r.if&&!Game.state.flags[r.if.replace(/^f\./,'')])continue;
      this.apply(r);
      if(r.checkpoint==='ch1_branch'&&Game.mission?.id==='1-4'){
        // 再開直後は元の記録と日時を維持する。
        if(!this.resuming&&!Game.debug)Saves.write(r.checkpoint);
        this.resuming=false;
      }
      if(r.battle)return Game.city(r.battle,r.win,r.lose);
      const chapter=r.narr?.match(/^(?:──)?(第[0-9]+章)「([^」]+)」$/);
      if(chapter){
        scene.querySelector('small').textContent=chapter[1]+'　／　'+chapter[2];
        scene.querySelector('h1').textContent='';
      }
      if(this.endingRoute&&r.narr){
        const tier=Object.keys(TIER_NAME).find(k=>r.narr.startsWith(TIER_NAME[k]+'「'));
        if(tier){
          this.endingTier=tier;
          Saves.rememberEnding('seen_'+this.endingRoute+'_'+tier);
          scene.querySelector('small').textContent=routeNames[this.endingRoute]+'の結末';
          const title=scene.querySelector('h1');
          title.dataset.tier=tier;
          title.textContent=r.narr;
        }
      }
      if(r.bg)scene.querySelector('h1').textContent=routePlaces[r.bg]||BG_NAMES[r.bg]||r.bg;
      if(r.bgm)Bus.emit('bgm',{id:r.bgm});
      if(r.show)this.actors.set(r.show,{pos:r.pos||'left',face:r.face});
      if(r.hide)this.actors.delete(r.hide);
      if(r.face&&this.actors.has(r.who))this.actors.get(r.who).face=r.face;
      const cast=scene.querySelector('.cast');
      for(const card of cast.querySelectorAll('div'))card.remove();
      if(r.eventArt!==undefined)this.illustration(r.eventArt);
      else if(r.bg)this.illustration('');
      for(const [id,a] of this.actors){
        const card=document.createElement('div');
        card.className=a.pos+(id===r.who?' speaking':'');
        card.textContent=(names[id]||id)+({angry:'　怒',sad:'　哀',smile:'　笑'}[a.face]||'');
        cast.append(card);
        Art.portrait(card,id,a.face);
      }
      if(r.choice){
        this.choice=true;this.speed(false);
        if(this.marketChoice&&r.choice.every(o=>Object.hasOwn(Counsel.teo,o.goto))){
          const select=document.createElement('select');
          select.setAttribute('aria-label','一人だけ意見を聞く');
          select.add(new Option('一人だけ意見を聞く（任意）',''));
          for(const m of joined())if(Object.hasOwn(Counsel,m.id))select.add(new Option(m.name,m.id));
          select.onclick=e=>e.stopPropagation();
          select.onchange=()=>{
            if(!select.value||this.adviser)return;
            this.adviser=select.value;select.disabled=true;
            const who=names[this.adviser],text=Counsel[this.adviser].ask;
            this.box.querySelector('strong').textContent=who;
            this.box.querySelector('p').textContent=text;
            this.record(who+'　'+text);
          };
          if(select.length>1)nav.append(select);
        }
        for(const option of r.choice)action(option.text,e=>{
          e.stopPropagation();this.record('◆ '+option.text);this.apply(option);
          if(this.adviser){
            this.reply={who:this.adviser,text:Counsel[this.adviser][option.goto]};
            this.adviser=null;
          }
          this.next();
        },nav);
        return;
      }
      if(r.text||r.narr){
        const speaker=names[r.who]||r.who||'';
        this.box.querySelector('strong').textContent=speaker;
        this.text=r.text||r.narr;this.record(speaker+'　'+this.text);
        const out=this.box.querySelector('p');out.textContent='';
        if(this.fast){this.speed(true);return;}
        this.typing=true;
        const letters=Array.from(this.text);let i=0;
        this.timer=setInterval(()=>{
          out.textContent+=letters[i++];
          if(i>=letters.length)this.reveal();
        },[0,70,35,12][Game.state.options.textSpeed]);
        return;
      }
    }
    throw Error('台本が循環しています');
  }
};
window.addEventListener('keydown',e=>{
  if(Game.screen!=='story'||Dialogue.log.open)return;
  if(e.code==='Space'&&!Dialogue.choice){e.preventDefault();Dialogue.advance();}
});
