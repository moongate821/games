window.Sound = (()=>{
 let ctx,master,track=null,current='',enabled=false,volume=.45,fx=.55,reach=false,choice=0,generation=0;
 const files=['01_starlit_lounge','02_moon_rabbit','03_otherworld_tea',...(window.LIBRARY_TRACKS||[]).map(t=>t.id)];
 // v0.9：音を出せない環境（古い端末・音の仕組みがないブラウザ）でも、ゲームは止めずに無音で続ける。
 let broken=false;
 function init(){if(broken)return false;if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A){broken=true;return false;}try{ctx=new A();}catch{broken=true;ctx=null;return false;}master=ctx.createGain();master.gain.value=fx*.2;const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-12;master.connect(limiter);limiter.connect(ctx.destination);}try{ctx.resume().catch(()=>{});}catch{}return true;}
 function tone(freq,time,duration=.18,gain=.2,type='sine'){
  if(!ctx||fx===0)return;const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=freq;o.connect(g);g.connect(master);g.gain.setValueAtTime(0,time);g.gain.linearRampToValueAtTime(gain,time+.008);g.gain.exponentialRampToValueAtTime(.001,time+duration);o.start(time);o.stop(time+duration+.02);
 }
 function sfx(type){if(!init()||!ctx)return;const t=ctx.currentTime;
  if(type==='tile'){tone(1150,t,.055,.14,'triangle');tone(560,t+.016,.06,.12);return;}
  if(type==='select'){tone(660,t,.07,.1);return;}
  const seq=type==='rong'||type==='zimo'?[523,659,784,1047,1319,1568]:type==='lizhi'?[440,523,659,880]:type==='gang'?[196,294,392,587]:[523,659,880];
  seq.forEach((f,i)=>tone(f,t+i*.06,.32,.2,'triangle'));tone(type==='rong'?65:98,t,.32,.25,'sine');
 }
 function apply(){
  const id=reach?'04_starfall_reach':files[choice];if(!enabled){generation++;if(track){track.pause();track=null;}current='';return;}
  if(current===id&&track){track.volume=volume;if(track.paused)track.play().catch(()=>{document.dispatchEvent(new CustomEvent('audio-blocked'));});return;}
  const previous=track,n=++generation;try{track=new Audio('assets/'+id+'.mp3');}catch{track=null;current='';return;}track.loop=true;track.volume=0;current=id;track.play().catch(()=>{document.dispatchEvent(new CustomEvent('audio-blocked'));});
  const next=track;let k=0;const f=setInterval(()=>{if(n!==generation){clearInterval(f);if(previous){previous.pause();previous.src='';}return;}k++;next.volume=volume*Math.min(1,k/15);if(previous)previous.volume=Math.max(0,volume*(1-k/15));if(k>=15){clearInterval(f);if(previous){previous.pause();previous.src='';}}},30);
 }
 function set(o){if(o.enabled!==undefined)enabled=!!o.enabled;if(o.volume!==undefined)volume=Math.max(0,Math.min(1,+o.volume||0));if(o.fx!==undefined)fx=Math.max(0,Math.min(1,+o.fx||0));if(o.choice!==undefined)choice=Math.max(0,Math.min(files.length-1,+o.choice||0));if(o.reach!==undefined)reach=!!o.reach;if(master)master.gain.value=fx*.2;apply();}
 return{init,sfx,set,get enabled(){return enabled;},get state(){return{enabled,current,volume,fx,reach,choice};}};
})();
