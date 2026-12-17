// Web Audio score. Three themes, each in two eight-bar phrases.
const music=(()=>{
 const prefs={bgm:32,se:54,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches}
 try{Object.assign(prefs,JSON.parse(localStorage.getItem('tides.audio.v1')||'{}'))}catch{}
 let ctx,bgm,se,next=0,step=0,scene=0,delay
 const scores=[
 ['潮の記憶',.32,[50,46,53,48,50,43,46,45],[[74,77,81,79],[77,74,70,72],[69,72,77,79],[76,72,67,69],[74,77,81,84],[82,79,74,77],[77,74,72,70],[69,73,76,81]]],
 ['三島の風',.245,[50,48,46,45,43,50,46,48],[[69,74,77,81],[79,76,72,67],[70,74,77,82],[81,76,73,69],[74,79,82,86],[81,77,74,69],[70,74,77,74],[79,76,72,76]]],
 ['星を追う船団',.196,[45,41,48,43,45,41,38,40],[[76,81,84,83],[81,77,72,69],[72,76,79,84],[83,79,74,71],[69,72,76,81],[84,81,77,72],[74,77,81,86],[83,80,76,71]]]
 ]
 const records=recordPlayer(prefs,configure,levels)
 function levels(){
 records.volume()
 document.documentElement.classList.toggle('still',!prefs.motion)
 if(ctx)for(let [out,k] of [[bgm,'bgm'],[se,'se']])out.gain.setTargetAtTime(k==="bgm"&&records.playing()?0:prefs[k]/100,ctx.currentTime,.02)
 }
 function configure(k,v){
 prefs[k]=v;levels();if(k==="bgm")records.update()
 try{localStorage.setItem('tides.audio.v1',JSON.stringify(prefs))}catch{}
 }
 function init(){
 try{
 if(!ctx){
 ctx=new AudioContext()
 bgm=ctx.createGain();se=ctx.createGain()
 const comp=ctx.createDynamicsCompressor()
 comp.connect(ctx.destination);bgm.connect(comp);se.connect(comp)
 delay=ctx.createDelay();delay.delayTime.value=.354
 const echo=ctx.createGain();echo.gain.value=.19;delay.connect(echo);echo.connect(delay);echo.connect(bgm)
 levels();setInterval(schedule,80)
 }
 if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }catch{}
 }
 function note(bus,n,time,duration,volume,type='sine',slide=0,attack=.012){
 const o=ctx.createOscillator(),env=ctx.createGain(),hz=440*2**((n-69)/12)
 o.type=type;o.frequency.setValueAtTime(hz,time)
 if(slide)o.frequency.exponentialRampToValueAtTime(hz*2**(slide/12),time+duration)
 env.gain.setValueAtTime(.0001,time);env.gain.linearRampToValueAtTime(volume,time+attack);env.gain.exponentialRampToValueAtTime(.0001,time+duration)
 o.connect(env);env.connect(bus);if(bus===bgm)env.connect(delay)
 o.start(time);o.stop(time+duration+.03)
 }
 function schedule(){
 if(records.playing()||!ctx||ctx.state!=='running'||!prefs.bgm||document.hidden)return
 const [,beat,roots,melody]=scores[scene]
 if(next<ctx.currentTime)next=ctx.currentTime+.03
 while(next<ctx.currentTime+.2){
 const b=step%8,j=(step>>3)%8,root=roots[j],phrase=(step>>6)%2
 const minor=[38,50,43,45].includes(root)&&!(scene===2&&root===43)&&!(scene!==2&&j===7)
 const chord=[root,root+7,root+12,root+(minor?15:16),root+19,root+12,root+7,root+12]
 if(!b){
 note(bgm,root-12,next,beat*10,.22,'sine',0,.08)
 for(let k of [1,2,3])note(bgm,chord[k],next,beat*12,.045,'triangle',0,.36)
 }
 if(scene||b%2===0)note(bgm,chord[b],next,beat*3.5,.086,'triangle')
 if([0,3,4,6].includes(b)){
 let pitch=melody[j][[0,3,4,6].indexOf(b)]
 if(phrase&&b===4)pitch=melody[j][0]+12
 if(b!==3||j%2||phrase){
 note(bgm,pitch,next,beat*6,.133)
 note(bgm,pitch+12,next,beat*1.5,.024)
 }
 }
 if(scene&&b%4===0)note(bgm,41,next,.25,.17,'sine',-18)
 step=(step+1)%128;next+=beat
 }
 }
 function theme(i,chapter=-1){scene=i;records.setChapter(chapter);step=0;next=(ctx?.currentTime||0)+.04;schedule()}
 const fx={pick:[76,81],sink:[67,60,55],target:[72,79],reveal:[50,57,62,69],rare:[74,81,86],legend:[62,69,74,77,81,86],win:[62,66,69,74,81],lose:[69,65,62,57],draw:[65,69,65],deal:[57,62,69],cancel:[67],song:[74,77,81,86]}
 function play(key,offset=0){
 if(!ctx||!se||!prefs.se)return
 const long=['legend','win','lose','draw','song'].includes(key)
 fx[key].forEach((n,i)=>note(se,n,ctx.currentTime+offset+i*(long?.125:.055),long?1.6:key==='sink'?.35:.32,long?.12:.09,'sine',key==='sink'?-8:0))
 }
 function panel(){
 const slider=(k,label)=>`<label>${label}　<output>${prefs[k]}%</output><input style="width:100%;accent-color:#ebc477" type="range" min="0" max="100" value="${prefs[k]}" oninput="this.previousElementSibling.value=this.value+'%';music.configure('${k}',+this.value)" onchange="music.play('pick')"></label>`
 pop('<h2>音楽と演出</h2>'+records.menu(scores[scene][0])+slider('bgm','BGM')+'<br>'+slider('se','効果音')+'<p>音量を0にすると消音になります。</p><label><input type="checkbox" '+(prefs.motion?'checked':'')+' onchange="music.configure(\'motion\',this.checked)"> 光と動きの演出</label>')
 }
 window.addEventListener('click',()=>{init();schedule()},true)
 document.addEventListener('visibilitychange',()=>{if(ctx)(document.hidden?ctx.suspend():ctx.resume()).catch(()=>{})})
 levels()
 return {panel,theme,play,configure,choose:records.choose}
})()
function callCard(c){
 music.play(c.rarity==='LR'?'legend':c.rarity==='SR'?'rare':c.song?'song':'pick')
}
function resolveFX(played){
 music.play('reveal')
 main.querySelectorAll('.board .lane').forEach((lane,j)=>{
 const l=last[j]
 lane.classList.add('flipped',l.w===0?'won':l.w===1?'lost':'even')
 lane.style.setProperty('--lag',j*.14+'s')
 if(l.w===0)music.play('target',.18+j*.14)
 if(played.some(p=>p&&p.x===j&&['SR','LR'].includes(p.c.rarity))){
 lane.classList.add('aura')
 music.play('rare',.32+j*.14)
 }
 })
 const [p,q]=s.players
 if(s.done)music.play(p.score>q.score?'win':p.score<q.score?'lose':'draw',.75)
}

