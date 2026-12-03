/* Decorative-only animation layer. Never modifies a tile, score or legal action. */
window.Lounge = (()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');let timers=new Map();
 const compass=`<svg viewBox="0 0 600 600" aria-hidden="true"><defs><radialGradient id="aura"><stop stop-color="#8cece0" stop-opacity=".14"/><stop offset="1" stop-color="#8cece0" stop-opacity="0"/></radialGradient></defs><circle cx="300" cy="300" r="278" fill="url(#aura)"/><g fill="none" stroke="currentColor"><rect x="24" y="24" width="552" height="552" rx="28"/><rect x="32" y="32" width="536" height="536" rx="23" stroke-opacity=".4"/><circle cx="300" cy="300" r="205" stroke-dasharray="1 12"/><circle cx="300" cy="300" r="161" stroke-opacity=".35"/><path d="M300 98L348 252L502 300L348 348L300 502L252 348L98 300L252 252Z" stroke-opacity=".35"/><path d="M158 158L300 232L442 158L368 300L442 442L300 368L158 442L232 300Z" stroke-opacity=".2"/><path d="M45 115V65Q45 45 65 45H115M485 45H535Q555 45 555 65V115M555 485V535Q555 555 535 555H485M115 555H65Q45 555 45 535V485" stroke-width="2"/><path d="M55 100Q55 55 100 55M500 55Q545 55 545 100M545 500Q545 545 500 545M100 545Q55 545 55 500" stroke-width="2"/></g><g fill="currentColor"><path d="M75 64L79 75L90 79L79 83L75 94L71 83L60 79L71 75Z"/><path d="M525 64L529 75L540 79L529 83L525 94L521 83L510 79L521 75Z"/><path d="M75 506L79 517L90 521L79 525L75 536L71 525L60 521L71 517Z"/><path d="M525 506L529 517L540 521L529 525L525 536L521 525L510 521L521 517Z"/></g></svg>`;
 const table=document.querySelector('#table'),decor=document.createElement('div');decor.className='celestial-inlay';decor.innerHTML=compass;table.prepend(decor);
 const lights=document.createElement('div');lights.className='table-motes';lights.setAttribute('aria-hidden','true');lights.innerHTML=Array.from({length:14},(_,i)=>`<i style="--x:${8+(i*37)%86}%;--y:${9+(i*23)%82}%;--d:${i*.39}s;--t:${4+i%5}s"></i>`).join('');table.append(lights);
 const ornaments=document.createElement('div');ornaments.className='table-jewels';ornaments.setAttribute('aria-hidden','true');ornaments.innerHTML='<span>✦</span><span>✦</span><span>✦</span><span>✦</span>';table.append(ornaments);
 document.querySelector('.hero-seal').innerHTML='<span>✧</span>星のラウンジ<small>CELESTIAL SALON</small>';
 const cut=document.querySelector('.cutin-portrait');cut.innerHTML='<span class="portrait-art"></span>';
 function react(index,type,text){
  const key=String(index);if(timers.has(key))clearTimeout(timers.get(key));
  const nodes=[...document.querySelectorAll('.portrait[data-actor="'+index+'"]')];
  nodes.forEach(n=>{n.dataset.reaction=type;n.style.setProperty('--actor-accent',CHARACTERS[index].color);});
  const seat=nodes.map(n=>n.closest('.seat')).find(Boolean);if(seat){seat.dataset.speech=text||'';seat.classList.add('speaking');}
  const partner=document.querySelector('#partner-card');if(partner?.querySelector('[data-actor="'+index+'"]')){partner.dataset.mood=type;partner.classList.remove('reacting');void partner.offsetWidth;partner.classList.add('reacting');}
  timers.set(key,setTimeout(()=>{nodes.forEach(n=>delete n.dataset.reaction);seat?.classList.remove('speaking');partner?.classList.remove('reacting');timers.delete(key);},type==='win'?2300:1400));
 }
 function thinking(index){
  document.querySelectorAll('.portrait.is-thinking').forEach(n=>n.classList.remove('is-thinking'));
  if(index!==undefined)document.querySelectorAll('.portrait[data-actor="'+index+'"]').forEach(n=>n.classList.add('is-thinking'));
 }
 function clear(){for(const t of timers.values())clearTimeout(t);timers.clear();document.querySelectorAll('.portrait').forEach(n=>{n.classList.remove('is-thinking');delete n.dataset.reaction;});document.querySelectorAll('.seat').forEach(n=>n.classList.remove('speaking'));document.querySelector('#partner-card')?.classList.remove('reacting');}
 document.addEventListener('visibilitychange',()=>document.body.classList.toggle('motion-paused',document.hidden));
 return{react,thinking,clear,get reducedMotion(){return reduced.matches;}};
})();
