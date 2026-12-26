(()=>{
 const pad=document.createElement('div')
 pad.id='pad'
 for(const row of [['','↑ArrowUp','','←ArrowLeft','','→ArrowRight','','↓ArrowDown',''],['下KeyC','上KeyV','音KeyN','戻KeyX','決KeyZ','帳KeyM','？KeyH']]){
  const group=document.createElement('section')
  for(const label of row){
   if(!label){group.append(document.createElement('span'));continue}
   const b=document.createElement('button'),code=label.slice(1)
   b.dataset.code=code
   if(code==='KeyM')b.setAttribute('aria-label','メニュー')
   b.textContent=({KeyZ:'決定',KeyM:'≡',KeyC:'潮↓',KeyV:'潮↑'})[code]||label[0]
   const send=type=>window.dispatchEvent(new KeyboardEvent(type,{code}))
   b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);send('keydown')}
   b.onlostpointercapture=()=>send('keyup')
   group.append(b)
  }
  pad.append(group)
 }
 document.body.append(pad)
})()
