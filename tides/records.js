const tracks=['岬の灯台守','ワンダー・ボヤージュ','光の海','黄昏のレクイエム','太陽神の夜航','蒼穹のブレイヴハート','神々の黄昏','夜明けのアンセム']
function recordPlayer(prefs,configure,refresh){
 let chapter=-1,active=-1,source=null,failed=false,started=false
 const mode=()=>Number.isInteger(prefs.record)&&prefs.record>=-2&&prefs.record<tracks.length?prefs.record:-1
 const chosen=()=>mode()===-1?chapter:mode()
 function paint(){
  const name=document.getElementById('recordName')
  if(name)name.textContent=failed?'曲を読み込めないため内蔵曲で再生中':active>=0?tracks[active]:name.dataset.default
 }
 function volume(){if(source)source.volume=Math.min(1,Math.max(0,prefs.bgm/100))*.64}
 function update(){
  const id=chosen()
  if(!started)return
  if(active!==id&&!failed){
   if(source){source.pause();source.removeAttribute('src');source.load();source=null}
   active=id
   if(id>=0){
    const audio=source=new Audio('assets/music/'+id+'.mp3')
    audio.loop=true
    audio.onerror=()=>fallback(audio)
    volume()
   }
   refresh()
  }
  paint()
  if(!source)return
  if(document.hidden||!prefs.bgm)source.pause()
  else if(source.paused){
   const playing=source
   playing.play().catch(e=>{if(e.name!=='AbortError')fallback(playing)})
  }
 }
 function fallback(audio){
  if(audio!==source)return
  source.pause();source=null;active=-1;failed=true;refresh();paint()
 }
 function setChapter(id=-1){chapter=id;failed=false;update()}
 function choose(value){configure('record',Number(value));failed=false;update()}
 function menu(label){
  const option=(v,n)=>'<option value="'+v+'" '+(mode()===v?'selected':'')+'>'+n+'</option>'
  return '<label class="record">楽曲を選択<select onchange="music.choose(this.value)">'+option(-1,'自動 ・ 七灯航路は章ごとの曲')+option(-2,'内蔵曲のみ')+tracks.map((n,i)=>option(i,'0'+(i+1)+'　'+n)).join('')+'</select></label><p>♫　<span id="recordName" data-default="'+label+'">'+(active>=0?tracks[active]:failed?'読込失敗 ・ '+label:label)+'</span></p>'
 }
 window.addEventListener('click',()=>{started=true;update()},true)
 document.addEventListener('visibilitychange',update)
 return {menu,setChapter,choose,volume,update,playing:()=>active>=0}
}
