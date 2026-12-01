export function mountOverlayStudio(root,getField,change){
 const definitions=[['status_strip','ValkDMA status','Connection status, at a glance.'],['player_list','Player list','A clearer roster with room for names.'],['spectators','Spectators','A quiet, compact spectator panel.'],['top_players','Top players','Rank and kills in a compact card.']];
 const cards=[];
 for(const [id,title,description] of definitions){
  const card=document.createElement('article');card.className='overlay-card';
  const preview=document.createElement('div');preview.className='overlay-mock';preview.setAttribute('aria-label',title+' design preview, sample content');
  const heading=document.createElement('strong');heading.textContent=title;preview.append(heading);
  if(id==='status_strip'){const badge=document.createElement('span');badge.className='overlay-badge';badge.textContent='● ENABLED';preview.append(badge);}
  else for(let i=0;i<(id==='spectators'?1:3);i++){const row=document.createElement('div');row.className='overlay-sample-row';const label=document.createElement('span');label.textContent=id==='spectators'?'No spectators':`${i+1}  ·  Player ${i+1}`;const detail=document.createElement('small');detail.textContent=id==='top_players'?`${8-i*2} kills`:id==='player_list'?'Team '+(i+1):'0';row.append(label,detail);preview.append(row);}
  const note=document.createElement('p');note.textContent=description;
  const button=document.createElement('button');button.type='button';button.disabled=true;button.className='overlay-toggle';button.setAttribute('aria-label','Toggle '+title);
  button.onclick=async()=>{const f=getField(id);if(!f||f.available===false)return;button.disabled=true;try{await change(id,!f.value);}catch(e){root.querySelector('.overlay-error').textContent=e.message;}finally{refresh();}};
  card.append(preview,note,button);root.querySelector('.overlay-gallery').append(card);cards.push({id,button});
 }
 function refresh(){for(const {id,button} of cards){const f=getField(id),available=f?.available!==false&&f?.type==='toggle';button.disabled=!available;button.setAttribute('aria-pressed',String(!!f?.value));button.textContent=available?(f.value?'On · click to disable':'Off · click to enable'):'Not exposed by this build';}}
 return refresh;
}
