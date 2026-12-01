export function readOrder(storage){try{const value=JSON.parse(storage.getItem('valk-card-order')||'[]');return Array.isArray(value)?[...new Set(value.filter(id=>typeof id==='string'))]:[];}catch{return [];}}
export function sortCards(cards,order){const rank=new Map(order.map((id,i)=>[id,i]));return [...cards].sort((a,b)=>(rank.get(a.dataset.feature)??Infinity)-(rank.get(b.dataset.feature)??Infinity));}
export function installCardOrdering(grid){
 let storage;try{storage=localStorage;}catch{}let order=readOrder(storage),drag=null;
 const save=()=>{order=[...grid.children].map(c=>c.dataset.feature);try{storage.setItem('valk-card-order',JSON.stringify(order));}catch{}};
 const finish=()=>{if(!drag)return;drag.card.classList.remove('card-moving');drag.button.setAttribute('aria-pressed','false');drag=null;save();};
 window.addEventListener('pointermove',e=>{
  if(!drag||drag.pointer!==e.pointerId)return;e.preventDefault();
  const main=grid.closest('main'),rect=main.getBoundingClientRect();if(e.clientY>rect.bottom-50)main.scrollTop+=16;else if(e.clientY<rect.top+50)main.scrollTop-=16;
  if(performance.now()-drag.moved<120)return;
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.card');
  if(!target||target===drag.card||target.parentElement!==grid||target.hidden)return;
  const r=target.getBoundingClientRect();const after=e.clientY>r.top+r.height*.7||(e.clientY>=r.top+r.height*.3&&e.clientX>r.left+r.width*.5);
  grid.insertBefore(drag.card,after?target.nextSibling:target);drag.moved=performance.now();
 },{passive:false});
 window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',finish);window.addEventListener('blur',finish);
 return (card,id,label)=>{
  card.dataset.feature=id;const button=document.createElement('button');button.type='button';button.className='card-drag';button.textContent='⠿';button.title='Drag to reorder · Arrow keys to move';button.setAttribute('aria-label','Move '+label);button.setAttribute('aria-pressed','false');
  button.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();drag={card,button,pointer:e.pointerId,moved:0};card.classList.add('card-moving');button.setAttribute('aria-pressed','true');button.focus({preventScroll:true});});
  button.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const visible=[...grid.children].filter(c=>!c.hidden);const index=visible.indexOf(card),forward=e.key==='ArrowDown'||e.key==='ArrowRight',target=visible[index+(forward?1:-1)];if(target){grid.insertBefore(card,forward?target.nextSibling:target);save();button.focus({preventScroll:true});}});
  card.querySelector('.card-head').prepend(button);
  for(const child of sortCards(grid.children,order))grid.append(child);
 };
}
