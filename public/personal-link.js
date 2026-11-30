// Public page identifier only: never used as an authentication credential.
export function personalPath(storage, makeId=()=>crypto.randomUUID()) {
 let id;try{id=storage.getItem('valk-personal-page');}catch{}
 if(!/^[a-f0-9]{32}$/.test(id||'')){
  id=makeId().replaceAll('-','').toLowerCase();
  if(!/^[a-f0-9]{32}$/.test(id))throw Error('Could not generate a personal page ID.');
  try{storage.setItem('valk-personal-page',id);}catch{}
 }
 return '/'+id;
}
