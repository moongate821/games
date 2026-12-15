(() => {
  "use strict";
  // Tonic (MIDI), mode, tempo, lead, broken chord, roots, eight bars of melody.
  // Each slot is an eighth note. Dots sustain, dashes rest, 0 is the tenth.
  const scores = [
    ["星渡りの夜",60,"major",72,"glass","1-235-32","15642351",
      "5..3.2.. 2.5.7... 8..7.5.3 6...5.4. 2.4..6.. 5.3...2. 2..5.7.. 8......."],
    ["月の神殿",57,"minor",62,"air","1-3-52--","16473521",
      "3...5.4. 3..1.... 4.6.8... 7..5.4.. 5...7.9. 8.7..5.. 4..3.2.. 1.....--"],
    ["琥珀のワルツ",62,"major",88,"felt","1-323-","13642551",
      "3.5.8. 7..53. 6.8.0. 8...6. 4.2.4. 5..27. 9.7.5. 3....."],
    ["霧のルーン",59,"dorian",66,"glass","1--3-5-3","14715341",
      "1..2.3.. 6...4... 7..4.2.. 3.....-- 5..6.9.. 0...7.5. 6..4.2.. 1......."],
    ["竹林の風",60,"major",68,"air","1--35-","16255161",
      "3.5..6 8...6. 2..35. 5...-- 9..85. 3.2... 6..32. 1....."],
    ["水晶のしずく",58,"major",80,"pluck","13253-23","41562351",
      "6.8.6..4 3...5.8. 9..75.2. 3..1.... 4.6.9.6. 7.5..3.. 2..57.9. 8....---"],
    ["砂時計の夢",57,"minor",76,"felt","1-2353","15764351",
      "5..321 2...5. 7.9..7 8...6. 4..68. 7..53. 2.5..4 3....."],
    ["夜明けの星図",63,"major",84,"air","1-32-532","16413541",
      "3..5.8.. 0..8.6.. 6.5.4... 5.....-- 7..5.3.. 2.5.9... 8..6.4.. 5...3..."],
    ["灯火の小径",55,"dorian",70,"pluck","1-3-25","17344571",
      "3.5..8 9.7... 0..75. 6...4. 8.6.4. 5..29. 7..42. 3....."],
    ["星が眠る頃",60,"major",56,"felt","1---3-2-","14362511",
      "8...5... 6..5.4.. 3...7... 6.....-- 4..6.2.. 5...2... 3..2.1.. 1......."]
  ];
  const modes = {major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],dorian:[0,2,3,5,7,9,10]};
  const songs = scores.map(([name,key,mode,bpm,voice,arp,roots,melody]) => {
    const bars = melody.split(" ");
    const freq = d => 440 * 2 ** ((key-69+modes[mode][(d-1)%7])/12 + Math.floor((d-1)/7));
    return {name,voice,arp,roots,bars,freq,step:30/bpm,length:32*arp.length};
  });
  const el = id => document.getElementById("bgm-"+id);
  const panel=el("panel"), pick=el("song"), play=el("play"), volume=el("volume");
  songs.forEach((s,i) => pick.add(new Option(String(i+1).padStart(2,"0")+"　"+s.name,i)));
  let ctx, bus, master, echo, timer, next, pos=0, active=false, generation=0;
  const level = () => 0.55 * (volume.value/100) ** 1.5;
  function setup(){
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master=ctx.createGain();
    master.gain.value=level();
    master.connect(ctx.destination);
    echo=ctx.createDelay();
    echo.delayTime.value=0.38;
    const wet=ctx.createGain();
    wet.gain.value=0.19;
    echo.connect(wet).connect(master);
    wet.connect(echo);
  }
  const tones = {
    felt:[.013,1,.21,.06], glass:[.028,1,.08,.03,.16],
    air:[.22,1,.11,.08], pluck:[.008,1,.32,.15,.05], pad:[.34,1,.15]
  };
  const waves={};
  function note(t,hz,length,gain,kind){
    const [attack,...partials]=tones[kind];
    const source=ctx.createOscillator(), env=ctx.createGain();
    waves[kind] ||= ctx.createPeriodicWave(new Float32Array(partials.length+1),new Float32Array([0,...partials]));
    source.setPeriodicWave(waves[kind]);
    source.frequency.value=hz;
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(gain,t+attack);
    env.gain.exponentialRampToValueAtTime(gain*.32,t+length*.78);
    env.gain.exponentialRampToValueAtTime(.00001,t+length+.65);
    source.connect(env).connect(bus);
    source.start(t);
    source.stop(t+length+.67);
  }
  function arrange(s,n,t){
    const {arp,bars,roots,step,freq,voice}=s;
    const slot=n%arp.length, bar=Math.floor(n/arp.length), part=bar>>3;
    const i=bar%8, root=Number(roots[i]);
    // Four passes: theme, answering bells, full harmony, quiet reprise.
    if(!slot){
      note(t,freq(root)/4,arp.length*step,.125,"pad");
      if(part===2 || part===1) note(t,freq(root+4)/2,arp.length*step,.052,"air");
    }
    const a=arp[slot];
    if(a!=="-" && (part!==3 || slot%2===0)){
      const degree=root+2*(Number(a)-1);
      note(t,freq(degree)/2,step*3,.062,part===1?"glass":"felt");
    }
    const phrase=bars[i], key=phrase[slot];
    if(/\d/.test(key)){
      let hold=1;
      while(phrase[slot+hold]===".") hold++;
      const pitch=freq(Number(key)||10);
      note(t,pitch,step*hold+.2,part===3 ? .088 : .125,part===1?"felt":voice);
      if(part===2 && hold>=3) note(t+step,pitch*2,step*2,.028,"glass");
    }
    if(part===1 && slot===arp.length-2) note(t,freq(root+2),step*2,.067,"pluck");
  }
  const tracks=window.orbitSongs, vocal=el("vocal"), player=el("audio");
  const library=el("library"), keys=el("keys"), trackInfo=el("info");
  let vocalMode=false, file="";
  tracks.forEach(([id,name],i)=>vocal.add(new Option(String(i+1).padStart(2,"0")+"　"+name,i)));

  function mode(useVoice,index){
    pause();
    vocalMode=useVoice;
    library.setAttribute("aria-pressed",String(useVoice));
    keys.setAttribute("aria-pressed",String(!useVoice));
    el("instrument").hidden=useVoice;
    el("record").hidden=!useVoice;
    el("auto").parentElement.hidden=useVoice;
    el("hint").textContent=useVoice?"歌入り8曲を順に再生。各曲の初回再生時に約2MBを読み込みます。":"インスト10曲を順に再生。パネルを閉じても音楽は続きます。";
    if(index!==undefined)vocal.selectedIndex=index;
    display();
  }
  function clock(seconds){
    return Math.floor(seconds/60)+":"+String(Math.floor(seconds%60)).padStart(2,"0");
  }
  function progress(){
    const same=tracks[vocal.selectedIndex][0]===file;
    const total=same&&isFinite(player.duration)?player.duration:0;
    el("seek").disabled=!total;
    el("seek").max=total||1;
    el("seek").value=total?player.currentTime:0;
    el("time").textContent=clock(total?player.currentTime:0)+" / "+clock(total);
  }
  el("seek").oninput=()=>player.currentTime=Number(el("seek").value);
  player.ontimeupdate=player.ondurationchange=progress;
  player.onended=()=>{if(vocalMode&&active)change(el("repeat").checked?0:1)};
  player.onerror=()=>{
    if(vocalMode&&file){
      pause();
      file="";
      el("status").textContent="曲を読み込めませんでした。接続を確認するか、インストをお試しください。";
    }
  };
  keys.onclick=()=>{if(vocalMode){mode(false);follow(selected)}};
  library.onclick=()=>{if(!vocalMode)mode(true)};
  vocal.onchange=()=>change(0);
  function recommend(theme){
    const i=tracks.findIndex(t=>t[3]===theme);
    if(i<0)return;
    if(!vocalMode||vocal.selectedIndex!==i)mode(true,i);
    panel.showModal();
  }
  function display(){
    play.textContent=active?"Ⅱ 一時停止":"▶ 再生";
    el("open").textContent=active?"♫ 再生中":"♪ 音楽";
    el("quick").hidden=!active;
    if(vocalMode){
      const [id,name,genre,theme,note]=tracks[vocal.selectedIndex];
      trackInfo.textContent=genre+"　／　"+THEMES[theme].label+"\n"+note;
      progress();
      el("status").textContent=(active?"再生中　":file===id&&player.currentTime?"一時停止中　":"")+name;
      return;
    }
    el("status").textContent=(active?"再生中　":pos?"一時停止中　":"")+songs[pick.selectedIndex].name;
  }
  function schedule(){
    while(next<ctx.currentTime+.15){
      if(next<ctx.currentTime) next=ctx.currentTime+.02;
      const s=songs[pick.selectedIndex];
      arrange(s,pos++,next);
      next+=s.step;
      if(pos===s.length){
        pos=0;
        if(!el("repeat").checked) pick.selectedIndex=(pick.selectedIndex+1)%songs.length;
        display();
      }
    }
  }
  function pause(){
    generation++;
    player.pause();
    clearInterval(timer);
    if(bus){
      const old=bus;
      old.gain.setTargetAtTime(0,ctx.currentTime,.03);
      setTimeout(()=>old.disconnect(),200);
      bus=null;
      const token=generation;
      setTimeout(()=>{ if(token===generation && !active) ctx.suspend().catch(()=>{}); },900);
    }
    active=false;
    display();
  }
  async function start(){
    pause();
    if(vocalMode){
      const id=tracks[vocal.selectedIndex][0], token=generation;
      if(file!==id){file=id;player.src="songs/"+id+".mp3"}
      player.volume=Number(volume.value)/100;
      active=true;display();
      try{await player.play()}catch{
        if(token===generation){
          pause();file="";
          el("status").textContent="再生できません。通信と音声設定をご確認ください。";
        }
      }
      return;
    }
    if(!window.AudioContext && !window.webkitAudioContext){
      el("status").textContent="このブラウザは音楽再生に未対応です。ChromeやSafariでお試しください。";
      return;
    }
    const token=generation;
    try{
      if(!ctx) setup();
      await ctx.resume();
      if(token!==generation) return;
      bus=ctx.createGain();
      bus.connect(master);
      bus.connect(echo);
      active=true;
      next=ctx.currentTime+.04;
      schedule();
      timer=setInterval(schedule,80);
      display();
    }catch{
      pause();
      el("status").textContent="再生できません。ブラウザの音声設定をご確認ください。";
    }
  }
  function change(delta){
    if(vocalMode){
      vocal.selectedIndex=(vocal.selectedIndex+delta+tracks.length)%tracks.length;
      if(file===tracks[vocal.selectedIndex][0])player.currentTime=0;
      if(active) start(); else display();
      return;
    }
    pick.selectedIndex=(pick.selectedIndex+delta+songs.length)%songs.length;
    pos=0;
    if(active) start(); else display();
  }
  let selected="all";
  function follow(id){
    selected=id;
    if(vocalMode||!el("auto").checked)return;
    const region=CATALOG.find(m=>m.method===id)?.region;
    const index=({all:0,tarot:1,len:2,rune:3,iching:4,plum:4,numerology:5,lot:7,coffee:8,tea:8,dream:9,geo:6,playing:2,crystal:5,maya:7,voyage:0,zodiac:7})[id]
      ?? ({east:4,west:2,south:6,original:0,cross:5})[region] ?? 9;
    if(pick.selectedIndex!==index){pick.selectedIndex=index;change(0)}
  }
  window.orbitMusic={follow,recommend,pause};
  el("auto").onchange=()=>follow(selected);
  pick.onchange=()=>change(0);
  el("prev").onclick=()=>change(-1);
  el("next").onclick=()=>change(1);
  play.onclick=()=>active?pause():start();
  volume.oninput=()=>{
    el("value").textContent=volume.value+"%";
    player.volume=Number(volume.value)/100;
    if(master) master.gain.setTargetAtTime(level(),ctx.currentTime,.025);
  };
  el("open").onclick=el("quick").onclick=()=>panel.showModal();
  el("close").onclick=()=>panel.close();
  document.addEventListener("visibilitychange",()=>{if(document.hidden) pause()});
  window.addEventListener("pagehide",pause);
  display();
})();