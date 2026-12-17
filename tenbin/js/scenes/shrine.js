'use strict';
function shrine(selected=Pacts.active()?.id||'forge'){
  Game.page('shrine','城塞都市ヴァル　／　古代の契約','精霊の祠',`
    <div class="spiritTabs"></div>
    <section class="altar"><div class="spiritImage"></div>
      <div class="pact"><small></small><h2></h2><p class="words"></p><p class="ability"></p><p class="trial"></p>
      <label>契約する仲間<select aria-label="契約する仲間"></select></label>
      <div class="pledge"></div></div>
    </section>
    <p class="pactNote">隊で結べる契約は一つ。切り替えても絆は残ります。契約者を出撃させて勝つと絆＋1、召喚も使うと合計＋2。<br>絆3で消費MPが4減り、6で進化して最上級魔法「星環天秤」を習得します。進化後は「剛」「迅」を祠で何度でも選び直せます。</p>`);
  const host=scene.querySelector('.altar'),pick=host.querySelector('select');
  const current=Pacts.active();
  for(const m of joined())pick.add(new Option(m.name+'　Lv.'+m.lv,m.id));
  pick.value=current?.member||joined().find(m=>m.id==='teo')?.id||joined()[0].id;
  const tabs=scene.querySelector('.spiritTabs');
  function display(s){
    selected=s.id;
    const box=host.querySelector('.pledge'),person=joined().find(m=>m.id===pick.value);
    const skill=SKILLS['summon_'+s.id],level=Pacts.rank(s.id),evolved=level===3;
    const active=current?.id===s.id&&current.member===person.id;
    const mp=Math.max(1,Math.min(skill.mp,Math.floor(memberStats(person).mp*.8))-(level>=2?4:0));
    host.style.setProperty('--aura',s.color);
    host.querySelector('.spiritImage').style.backgroundPosition=atlasPosition(SPIRITS.indexOf(s));
    host.querySelector('small').textContent=s.element+'の精霊　'+s.name+'　／　絆 '+Pacts.xp(s.id)+' / 6';
    host.querySelector('h2').textContent=(evolved?s.evolution:skill.name)+'　Lv.'+level;
    host.querySelector('.words').textContent='「'+s.words+'」';
    host.querySelector('.ability').textContent='MP '+mp+'　'+(evolved&&s.id==='gear'?'隣に歯車獣を呼び、4手番援護させる':skill.desc);
    const trial=SPIRIT_TRIALS[s.id],done=Game.state.flags['vow_'+s.id];
    host.querySelector('.trial').textContent=trial?(done?'◆ 誓い達成　':'◇ 誓い　')+trial.goal:'';
    for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.id===s.id));
    box.replaceChildren();
    if(active){
      box.textContent=person.name+'と契約中　「'+s.vow+'」';
      if(evolved){
        const path=Pacts.path(s.id);
        const options=document.createElement('div');
        options.className='evolvePaths';
        box.append(options);
        for(const [key,text] of [['force','剛　'+(s.id==='gear'?'援護４→５手番':'威力＋25％')],['swift','迅　召喚のWT−25']]){
          const btn=action((key===path?'◆ ':'')+text,()=>{
            Pacts.branch(s.id,key);
            display(s);
            Invocation.chime(s);
          },options);
          btn.disabled=key===path;
        }
        if(path)host.querySelector('h2').textContent=s.evolution+(path==='force'?'・剛':'・迅');
        if(path==='force'&&s.id==='gear')host.querySelector('.ability').textContent='MP '+mp+'　隣に歯車獣を呼び、5手番援護させる';
      }
      return;
    }
    action('契約の言葉を選ぶ',()=>{
      box.replaceChildren();
      action('「'+s.vow+'」',()=>{
        Pacts.bind(s.id,person.id);
        Invocation.chime(s);
        shrine(s.id);
        notice(person.name+'は'+s.name+'と契約した。');
      },box);
      action('今は答えない',()=>display(s),box);
    },box);
  }
  for(const s of SPIRITS){
    const b=action((Game.state.flags['vow_'+s.id]?'◆ ':'')+s.element+'　'+s.name,()=>display(s),tabs);
    b.dataset.id=s.id;
    if(current?.id===s.id)b.textContent+=' ◆';
  }
  pick.onchange=()=>display(Pacts.find(selected));
  display(Pacts.find(selected));
  action('召喚の試演',()=>previewContracts(selected,()=>shrine(selected)));
  action('街に戻る',()=>Game.backToCity());
}
function atlasPosition(i){return (i%3*50)+'% '+(Math.floor(i/3)*50)+'%';}
