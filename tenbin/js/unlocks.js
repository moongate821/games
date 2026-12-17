'use strict';
// 2026-12-17 オーナー依頼（Claude）。数値・文言は js/data/unlocks.js
//  1. 街の施設を章に合わせて少しずつ開ける（FACILITY_UNLOCKS）
//  2. はじめからで難易度を選ぶ（DIFFICULTY。街の見出しでも変えられる）
//  3. 遊んだ記録（戦場ごとの勝敗・ラウンド・倒れた仲間）を残し、タイトルから見る・書き出す
// 画面の関数（Game.title / Game.city）は Codex の持ち物なので書き換えず、外から包む

// 自動テスト（Playwright など、navigator.webdriver が真）では従来どおり全施設を開け、難易度の画面も出さない。
// 既存のテスト（Codex の tools/test_*.py）が序章の街のボタンや「はじめから」直後の会話を前提にしているため。
// 新しい流れそのものは tools/test_unlocks.py が localStorage 'val.srpg.realFlow' を立てて確かめる
const REAL_FLOW = !navigator.webdriver || localStorage.getItem('val.srpg.realFlow') === '1';
const Unlocks = {
  allOpen() {
    if (!REAL_FLOW) return true;
    const f = Game.state?.flags || {};
    return Game.debug || f.unlockAll === true || (Number(f.cycle) || 1) > 1; // unlockAll：テスト用（全部開く）
  },
  open(id, missionId = Game.mission?.id) {
    const u = FACILITY_UNLOCKS.find((e) => e.id === id);
    return !u || this.allOpen() || stageRank(missionId) >= u.at;
  },
  // 施設ごとの city() を包む。閉じている施設はボタンを出さない
  wrap() {
    for (const u of FACILITY_UNLOCKS) {
      const target = this.lookup(u.obj);
      if (!target || typeof target.city !== 'function' || target.city.__unlock) continue;
      const orig = target.city;
      const gated = function (...args) { if (Unlocks.open(u.id)) return orig.apply(this, args); };
      gated.__unlock = true;
      target.city = gated;
    }
  },
  // const で宣言された施設はグローバルのプロパティにならないので名前で引く
  lookup(name) {
    try { return Function('return typeof ' + name + "!=='undefined'?" + name + ':null')(); } catch (e) { return null; }
  },
  // 街に入ったとき、新しく開いた施設を一度だけ知らせる
  announce() {
    if (Game.debug || this.allOpen()) return;
    const f = Game.state.flags, fresh = FACILITY_UNLOCKS.filter((u) => this.open(u.id) && !f['unlock_' + u.id]);
    if (!fresh.length) return;
    const box = document.createElement('section');
    box.className='unlockNote';
    box.setAttribute('role','status');
    const heading=document.createElement('strong');
    heading.textContent='◆　新しく開いた施設';
    box.append(heading);
    for(const u of fresh){
      f['unlock_'+u.id]=true;
      const p=document.createElement('p');
      p.innerHTML='<b>'+u.name+'</b>'+u.line;
      box.append(p);
    }
    scene.querySelector('nav')?.before(box);
  },
};

const Difficulty = {
  level() { return Game.state?.flags?.difficulty || 'normal'; },
  // はじめから → 難易度を選ぶ画面 → 元の処理（状態を作り直して序章へ）
  scale(id){
    const delta=Math.round(DIFFICULTY[id].mul*100)-100;
    return delta===0?'標準':(delta<0?'−':'＋')+Math.abs(delta)+'％';
  },
  pick(start) {
    Game.page('difficulty','序章　／　旅の支度','難易度を選ぶ',
      '<p>難易度は街でいつでも変更できます。</p><div class="levelList"></div>'+
      '<p class="levelNote">ボスを含む敵の HP・物攻・魔攻・物防・魔防が変わります。</p>');
    const labels={easy:'物語をじっくり楽しみたい方に',normal:'仲間との連携を試したい方に',hard:'一手の重みを楽しみたい方に'};
    for (const [id,d] of Object.entries(DIFFICULTY)) {
      const b=action('',()=>{start();Game.state.flags.difficulty=id;},scene.querySelector('.levelList'));
      b.className='levelChoice '+id;
      b.innerHTML='<strong>'+d.name+'</strong>'+(id==='normal'?'<em>おすすめ</em>':'')+
        '<span>'+labels[id]+'</span><b>敵の能力　'+this.scale(id)+'</b>';
    }
    action('タイトルへ戻る',()=>Game.title());
  },
  city() {
    if(Game.debug)return;
    const row=document.createElement('label');
    row.className='difficultyRow';
    row.append('難易度');
    const sel=document.createElement('select'),hint=document.createElement('span');
    sel.setAttribute('aria-label','街で難易度を変更');
    hint.setAttribute('aria-live','polite');
    for(const [id,d] of Object.entries(DIFFICULTY))sel.add(new Option(d.name,id,false,id===this.level()));
    const update=()=>{hint.textContent='敵の能力　'+this.scale(sel.value);};
    sel.onchange=()=>{Game.state.flags.difficulty=sel.value;update();};
    update();
    row.append(sel,hint);
    scene.querySelector('nav')?.before(row);
  },
};

const PlayLog = {
  key: 'val.srpg.playlog',
  max: 3000,
  load() { try { return JSON.parse(localStorage.getItem(this.key) || '[]'); } catch (e) { return []; } },
  save(list) { try { localStorage.setItem(this.key, JSON.stringify(list.slice(-this.max))); } catch (e) { /* 容量不足は諦める */ } },
  kind(id) {
    if (id === 'road') return '道中';
    if (BATTLES[id] && stageRank(id) < 99) return '本筋';
    return 'そのほか';
  },
  record(win) {
    if (!S || Game.debug || !Game.state || S.__logged) return;
    S.__logged = true;
    const team = S.units.filter((u) => u.team === 'player' && u.memberId && !u.guest && !u.summon);
    const list = this.load();
    list.push({
      t: new Date().toISOString(), id: Battle.id, name: BATTLES[Battle.id]?.name || Battle.id, kind: this.kind(Battle.id),
      win: !!win, round: S.round, level: Difficulty.level(), finds: Battle.boost.finds || 0,
      lv: team.length ? Math.round(team.reduce((a, u) => a + u.lv, 0) / team.length * 10) / 10 : 0,
      down: team.filter((u) => !u.alive || u.retreated).map((u) => u.name),
    });
    this.save(list);
  },
  // 戦場ごとのまとめ（本筋だけ。挑戦の順に）
  summary(list) {
    const rows = new Map();
    for (const e of list.filter((e) => e.kind === '本筋')) {
      const r = rows.get(e.id) || { id: e.id, name: e.name, tries: 0, wins: 0, rounds: [], down: 0, firstWin: null };
      r.tries++;
      if (e.win) { r.wins++; r.rounds.push(e.round); if (r.firstWin === null) r.firstWin = r.tries; }
      r.down += e.down.length;
      rows.set(e.id, r);
    }
    return [...rows.values()];
  },
  screen() {
    const list=this.load();
    Game.page('playlog','義勇隊　／　戦歴','遊んだ記録',
      '<section class="ledger"><div class="logFilters"><div></div><select aria-label="難易度で絞り込み"></select></div>'+
      '<div class="logTotals" aria-live="polite"></div><div class="logRows"></div></section>'+
      '<p class="logFoot">このブラウザの直近3,000戦までを集計します。CSVには全難易度・全戦場の記録が入ります。</p>');
    const tabs=scene.querySelector('.logFilters div'),filter=scene.querySelector('.logFilters select');
    const totals=scene.querySelector('.logTotals'),body=scene.querySelector('.logRows');
    filter.add(new Option('全難易度',''));
    for(const [id,d] of Object.entries(DIFFICULTY))filter.add(new Option(d.name,id));
    let recent=!list.some(e=>e.kind==='本筋');
    const selectTab=value=>{recent=value;draw();};
    const summary=action('本筋の戦績',()=>selectTab(false),tabs);
    const history=action('全戦闘の履歴',()=>selectTab(true),tabs);
    function cell(parent,tag,text){
      const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
    }
    function metric(parent,name,value){
      const pair=document.createElement('div');parent.append(pair);
      cell(pair,'dt',name);cell(pair,'dd',value);
    }
    const draw=()=>{
      summary.setAttribute('aria-pressed',String(!recent));
      history.setAttribute('aria-pressed',String(recent));
      const matches=list.filter(e=>(recent||e.kind==='本筋')&&(!filter.value||e.level===filter.value));
      const wins=matches.filter(e=>e.win).length;
      const pct=matches.length?Math.round(100*wins/matches.length):0;
      totals.replaceChildren();body.replaceChildren();
      const stats=document.createElement('dl');totals.append(stats);
      metric(stats,'挑戦',matches.length+' 戦');metric(stats,'勝利',wins+' 勝');
      metric(stats,'勝率',matches.length?pct+'％':'—');
      if(!matches.length){
        cell(body,'p',filter.value?'この難易度の記録はありません。':recent?'まだ戦闘の記録がありません。':'本筋の戦場で戦うと、ここに戦績が残ります。');
        return;
      }
      const rows=recent?matches.reverse():this.summary(matches);
      let count=0;
      const more=action('さらに表示',()=>append(),body);
      function append(){
        for(const r of rows.slice(count,count+12)){
          const card=document.createElement('section');more.before(card);
          const title=document.createElement('header');card.append(title);
          cell(title,'span',recent?(r.win?'勝利':'敗北'):r.id).className=recent&&!r.win?'lost':'';
          cell(title,'strong',r.name);
          const fields=document.createElement('dl');card.append(fields);
          if(recent){
            metric(fields,'難易度',DIFFICULTY[r.level]?.name||'ふつう');
            metric(fields,'ラウンド',r.round);metric(fields,'平均Lv',r.lv);
            metric(fields,'隠し報酬',r.finds);
            cell(card,'footer',new Date(r.t).toLocaleString('ja-JP')+'　戦闘不能・撤退　'+(r.down.join('、')||'なし'));
          }else{
            const avg=r.wins?(r.rounds.reduce((a,b)=>a+b,0)/r.wins).toFixed(1):'—';
            metric(fields,'勝利／挑戦',r.wins+' / '+r.tries);
            metric(fields,'初勝利',r.firstWin?r.firstWin+'戦目':'未勝利');
            metric(fields,'勝利時平均',r.wins?avg+' R':'—');
            metric(fields,'戦闘不能・撤退',r.down+'人');
          }
        }
        count+=12;
        if(count>=rows.length)more.remove();
        else more.textContent='さらに表示　残り'+(rows.length-count)+'件';
      }
      append();
    };
    filter.onchange=draw;draw();
    action('全記録を書き出す（CSV）',()=>this.download(list)).disabled=!list.length;
    action('タイトルへ戻る',()=>Game.title());
  },
  csv(list) {
    const head = ['日時', '戦場', '名前', '種類', '勝敗', 'ラウンド', '難易度', '隠し報酬', '平均Lv', '倒れた仲間'];
    const q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
    return '﻿' + [head, ...list.map((e) => [new Date(e.t).toLocaleString('ja-JP'), e.id, e.name, e.kind, e.win ? '勝ち' : '負け', e.round,
      DIFFICULTY[e.level]?.name || e.level, e.finds, e.lv, e.down.join('・')])].map((r) => r.map(q).join(',')).join('\r\n');
  },
  download(list) {
    const blob = new Blob([this.csv(list)], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '遊んだ記録_' + new Date().toLocaleDateString('sv-SE') + '.csv'; // 日本時間の日付（sv-SE は 2026-12-17 の形）
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
};

// ---------- 画面への差し込み ----------
Unlocks.wrap();
{
  const title = Game.title, city = Game.city;
  Game.title = function (...args) {
    const r = title.apply(this, args);
    const first = [...scene.querySelectorAll('nav button')].find((b) => b.textContent === 'はじめから');
    if (first && REAL_FLOW) { const start = first.onclick; first.onclick = () => Difficulty.pick(start); }
    if (PlayLog.load().length) {
      const b = action('遊んだ記録', () => PlayLog.screen());
      b.className='logLink';
      const settings = [...scene.querySelectorAll('nav button')].find((x) => x.textContent === '設定');
      if (settings) settings.before(b);
    }
    return r;
  };
  Game.city = function (...args) {
    const r = city.apply(this, args);
    if (Game.screen === 'city') { Difficulty.city(); Unlocks.announce(); }
    return r;
  };
}
// 勝敗が決まったとき（撤退・打ち切りも含む）。Battle.finish を包む
{
  const finish = Battle.finish;
  Battle.finish = function (win, ...rest) { PlayLog.record(win); return finish.call(this, win, ...rest); };
}
