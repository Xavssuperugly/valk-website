import { mainSwitches, mainSwitchFor } from './main-switches.js';
import { installCardOrdering } from './card-order.js';
import { toast } from './toasts.js';
import { mountAphrodite } from './aphrodite-view.js';
import { mountOverlayStudio } from './overlay-studio.js';
import { categories, categoryFor, sections, sectionFor } from './categories.js';
import { ChangeTracker } from './change-tracker.js';

import { apiFetch, connect, disconnect, isPaired, isPreview } from './bridge.js';

'use strict';
const $=id=>document.getElementById(id),fields=new Map(),cards=new Map(),buttons=new Map(),pending=new Set();
const changes=new ChangeTracker();
const addCardOrdering=installCardOrdering($('controls'));
mountAphrodite($('stage'),()=>({bones:fields.get('preview_bones')?.value,joints:fields.get('skeleton_3d')?.value,thickness:fields.get('preview_bone_thickness')?.value}));
const refreshOverlays=mountOverlayStudio($('overlayStudio'),id=>connected?fields.get(id):null,(id,value)=>update(id,value));
let showUnavailable=false;
let togglesOnly=false;
const MAIN_SWITCHES=new Set(['aim_active','trigger_active','boxes','radar','chests','ammo','player_list','bone_lines','head_markers','tracers','offscreen_arrows','top_players','spectators','crosshair','status_strip']);
let enabledOnly=false,connected=false,changeHistory=[],importing=false,weapon=0,panicking=false,consoleOpen=false,capturing=false;
let active='Aimbot',activeSection='Essentials';
const fieldCategory=f=>sectionFor(f)==='On-screen'?'Misc':categoryFor(f.group);
const recentlyChanged=new Set();
let favourites=new Set();try{favourites=new Set(JSON.parse(localStorage.getItem('valk-favourites')||'[]'));}catch{}
const VIEWS=new Set(['Profiles','Offsets','Statistics','Session']);
const WEAPONS=['AK-12','M4A1','MP5','M870','M700','M9'];
const descriptions={'Main switches':'Your main connected switches, together.','All controls':'Fine-tune your setup. Every change syncs with Valk.','Favourites':'The controls you reach for most.','Recently changed':'Settings you changed during this browser session.','Aim':'Activation, targeting and response.','Triggerbot':'Automatic fire behaviour.','Player ESP':'Player information and preview settings.','ESP builder':'Tags, placement and preview.','World':'Choose which world objects appear.','Widgets':'Arrange the information around your session.','Appearance':'Shape, fill and colour.','Input':'Tune your controller response.','Interface':'Display, keys and window behaviour.','Theme':'Make every surface, accent and detail your own.','Debug':'Statistics, internals and raycast controls.','Profiles':'Create, load and manage saved setups.','Offsets':'Compare and edit address offsets.','Statistics':'Live session counters.','Session':'Addresses and application control.'};
const rgbHex=v=>'#'+v.map(c=>Math.round(c*255).toString(16).padStart(2,'0')).join('');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const SELECTS={aim_bone:['Head','Neck','Chest','Pelvis'],smoothing_curve:['Linear','Ease out','Ease in-out','Custom'],box_style:['Box','Corners','Brackets'],tracer_origin:['Top','Centre','Bottom'],arrow_position:['Top','Bottom','Sides'],aim_input:['Mouse','Controller'],fire_button:['Left','Right','Both'],font:['Inter','Segoe UI','Consolas','Rajdhani','Monospace'],theme_preset:['Crimson','Orchid','Glacier','Gold','Emerald','Mono'],display:['Primary','Secondary','Third'],resolution:['1920 × 1080','2560 × 1440','3840 × 2160','Borderless']};
const KEY_NAMES={0:'Unbound',1:'Mouse 1',2:'Mouse 2',3:'Mouse 3',4:'Mouse 4',5:'Mouse 5',8:'Backspace',9:'Tab',13:'Enter',16:'Shift',17:'Ctrl',18:'Alt',19:'Pause',20:'Caps',27:'Esc',32:'Space',33:'PgUp',34:'PgDn',35:'End',36:'Home',37:'Left',38:'Up',39:'Right',40:'Down',45:'Insert',46:'Delete',91:'Win',93:'Menu',96:'Num 0',97:'Num 1',98:'Num 2',99:'Num 3',100:'Num 4',101:'Num 5',102:'Num 6',103:'Num 7',104:'Num 8',105:'Num 9',106:'Num *',107:'Num +',109:'Num -',110:'Num .',111:'Num /',144:'NumLock',145:'Scroll',186:';',187:'=',188:',',189:'-',190:'.',191:'/',192:'`',219:'[',220:'\\\\',221:']',222:"'"};
for(let i=65;i<=90;i++)KEY_NAMES[i]=String.fromCharCode(i);
for(let i=48;i<=57;i++)KEY_NAMES[i]=String.fromCharCode(i);
for(let i=112;i<=123;i++)KEY_NAMES[i]='F'+(i-111);
const keyName=v=>KEY_NAMES[v]||('Key '+v);

function log(text){const line=document.createElement('div');const stamp=new Date().toLocaleTimeString();line.innerHTML='<b>'+stamp+'</b> ';line.append(document.createTextNode(text));$('console').append(line);while($('console').children.length>200)$('console').firstChild.remove();$('console').scrollTop=$('console').scrollHeight;}
const navPaths={'All controls':'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','Favourites':'m12 3 3 6 6 1-4 4 1 7-6-3-6 3 1-7-4-4 6-1z','Aim':'M12 2v5 M12 17v5 M2 12h5 M17 12h5 M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0','World':'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M3 12h18 M12 3c-5 5-5 13 0 18 5-5 5-13 0-18','Theme':'M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 2-2c0-2-2-2-2-4 0-1 1-2 3-2h3a2 2 0 0 0 2-2 9 9 0 0 0-9-8','Session':'M9 15l6-6 M8 16l-2 2a4 4 0 0 1-5-5l5-5a4 4 0 0 1 5 0 M16 8l2-2a4 4 0 0 0-5-5l-2 2','Profiles':'M3 6h6l2 3h10v11H3z','Widgets':'M3 4h18v16H3z M3 10h18 M10 10v10'};
function addGroup(name){if(!categories.includes(name)||buttons.has(name))return;const b=document.createElement('button');const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('fill','none');icon.setAttribute('stroke','currentColor');icon.setAttribute('stroke-width','1.6');icon.setAttribute('aria-hidden','true');const path=document.createElementNS(icon.namespaceURI,'path');path.setAttribute('d',navPaths[{Aimbot:'Aim',Visuals:'World',Misc:'Theme',Profile:'Profiles'}[name]]||'M4 6h16 M4 12h16 M4 18h16 M8 4v4 M16 10v4 M10 16v4');icon.append(path);const label=document.createElement('span');label.className='nav-label';label.textContent=name;b.append(icon,label);const n=document.createElement('small');b.append(n);b.onclick=()=>{const opening=active!==name||!b.classList.contains('expanded');active=name;activeSection=sections[name][0];$('search').value='';for(const [key,button] of buttons){button.classList.toggle('expanded',key===name&&opening);button.nextElementSibling.hidden=key!==name||!opening;}filter();};$('groups').append(b);buttons.set(name,b);const links=document.createElement('div');links.className='native-sublinks';links.hidden=name!==active;b.classList.toggle('expanded',name===active);for(const section of sections[name]){const link=document.createElement('button');link.textContent=section;link.dataset.section=section;link.onclick=()=>{active=name;activeSection=section;$('search').value='';filter();};links.append(link);}$('groups').append(links);}
categories.forEach(addGroup);

function filter(){
 const query=$('search').value.trim().toLowerCase(),custom=active==='Profile'||activeSection==='Connection';
 $('mainSwitches').hidden=!mainSwitches.some(f=>f.category===active&&f.section===activeSection);
 $('controls').hidden=custom;$('presets').hidden=!!query||active!=='Misc'||activeSection!=='Personalise';
 $('previewPanel').hidden=!!query||active!=='Visuals'||activeSection!=='Composition';
 $('radarPanel').hidden=true;
 $('overlayStudio').hidden=!!query||!['On-screen','Player list'].includes(activeSection);refreshOverlays();
 $('weaponPanel').hidden=!!query||active!=='Aimbot'||![...fields.values()].some(f=>/^w\d_/.test(f.id)&&f.available!==false);
 $('profilesPanel').hidden=active!=='Profile'||!!query;
 $('offsetsPanel').hidden=true;
 $('statsPanel').hidden=true;
 $('sessionPanel').hidden=active!=='Misc'||activeSection!=='Connection'||!!query;
 let shown=0;
 for(const [id,c] of cards){
  const f=fields.get(id);
  const match=fieldCategory(f)===active&&(query||sectionFor(f)===activeSection)&&(!query||(`${f.label} ${f.group}`).toLowerCase().includes(query));
  const scoped=f.weapon===undefined||f.weapon===weapon||!!query;
  const collection=$('collectionFilter').value;
  const inCollection=collection==='all'||collection==='pinned'&&favourites.has(id)||collection==='recent'&&recentlyChanged.has(id);
  const master=mainSwitchFor(id);
  const visible=master ? master.category===active&&master.section===activeSection : match&&inCollection&&scoped&&(!togglesOnly||f.type==='toggle')&&(showUnavailable||f.available!==false)&&(!enabledOnly||(f.type==='toggle'&&f.value));
  c.root.hidden=!visible;if(visible)shown++;
 }
 for(const [name,b] of buttons){b.setAttribute('aria-pressed',String(!query&&active===name));b.lastChild.textContent=[...fields.values()].filter(f=>(showUnavailable||f.available!==false)&&fieldCategory(f)===name).length;}
 $('heading').textContent=query?'Search results':active;
 document.querySelectorAll('.native-sublinks button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.section===activeSection)));
 $('description').dataset.section=activeSection;
 $('description').textContent=query?`Settings matching “${$('search').value}”`:activeSection;
 const available=[...fields.values()].filter(f=>f.available!==false).length;
 $('count').textContent=custom?'Session tools':`${shown} shown · ${available} connected controls`;$('empty').hidden=custom||shown!==0;
 $('empty').textContent=active==='Favourites'?'Star a control to keep it here.':active==='Recently changed'?'Changes you make will appear here.':'No matching controls. Try another category or show unconnected controls.';
 if(!query&&active==='Visuals')syncPreview();
}
$('quickSession').onclick=()=>{active='Misc';activeSection='Connection';$('search').value='';filter();$('sessionPanel').scrollIntoView({block:'start',behavior:'smooth'});};
$('unavailable').onclick=()=>{showUnavailable=!showUnavailable;$('unavailable').setAttribute('aria-pressed',String(showUnavailable));filter();};
$('search').addEventListener('input',filter);
$('collectionFilter').onchange=filter;
$('focusView').onclick=()=>{const on=document.body.classList.toggle('focus-view');$('focusView').setAttribute('aria-pressed',String(on));$('focusView').textContent=on?'Exit focus':'Focus view';};
$('togglesOnly').onclick=()=>{togglesOnly=!togglesOnly;$('togglesOnly').setAttribute('aria-pressed',String(togglesOnly));filter();};
$('enabled').onclick=()=>{enabledOnly=!enabledOnly;$('enabled').setAttribute('aria-pressed',String(enabledOnly));filter();};
$('density').onclick=()=>{const c=document.body.classList.toggle('compact');$('density').setAttribute('aria-pressed',String(c));};
$('tooltipsBtn').onclick=()=>{const on=$('tooltipsBtn').getAttribute('aria-pressed')!=='true';$('tooltipsBtn').setAttribute('aria-pressed',String(on));localStorage.setItem('valk-tooltips',on?'1':'0');};
$('consoleBtn').onclick=()=>{consoleOpen=!consoleOpen;$('console').hidden=!consoleOpen;$('consoleBtn').setAttribute('aria-pressed',String(consoleOpen));};
document.querySelectorAll('[data-accent]').forEach(b=>b.onclick=async()=>{
 if(!connected)return;const hex=b.dataset.accent,value=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
 try{await update('theme_8',value);await update('theme_15',value);document.documentElement.style.setProperty('--red',hex);log('accent preset '+hex);}
 catch(e){$('message').textContent=e.message;}
});

const tip=$('tooltip'),cursor=$('cursor');
const tooltipsOn=()=>localStorage.getItem('valk-tooltips')!=='0';
document.addEventListener('pointermove',e=>{
 cursor.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;
 if(tip.classList.contains('on')){tip.style.left=Math.min(e.clientX+16,innerWidth-200)+'px';tip.style.top=(e.clientY+18)+'px';}
});
document.addEventListener('pointerover',e=>{
 const t=e.target.closest('[data-tip]');if(!t||!tooltipsOn()){tip.classList.remove('on');return;}
 tip.textContent=t.dataset.tip;tip.classList.add('on');
});
document.addEventListener('pointerout',e=>{if(e.target.closest?.('[data-tip]'))tip.classList.remove('on');});
document.addEventListener('pointerdown',()=>cursor.style.scale='.7');
document.addEventListener('pointerup',()=>cursor.style.scale='1');

function paintRange(input){const min=Number(input.min),max=Number(input.max),value=Number(input.value);const percent=max>min?Math.max(0,Math.min(100,(value-min)/(max-min)*100)):0;input.style.setProperty('--range-fill',percent+'%');}
function refreshInput(f){
 const c=cards.get(f.id);if(!c||pending.has(f.id))return;
 if(mainSwitchFor(f.id)){c.root.classList.toggle('unavailable',f.available===false);c.root.querySelector('.group-label').textContent=f.available===false?'Update Valk and reconnect to enable this switch':'Main switch';}
 for(const el of c.inputs)el.disabled=!connected||f.available===false;
 if(c.editing||(document.activeElement&&c.inputs.includes(document.activeElement)))return;
 if(f.type==='toggle')c.inputs[0].checked=f.value;
 else if(f.type==='key'){c.key.textContent=keyName(f.value);c.key.classList.toggle('bound',f.value!==0);}
 else if(f.type==='colour'){c.inputs[0].value=rgbHex(f.value);if(c.hex)c.hex.textContent=rgbHex(f.value).toUpperCase();}
 else if(c.inputs[0]&&c.inputs[0].tagName==='SELECT')c.inputs[0].value=f.value;
 else for(const el of c.inputs){el.value=f.value;if(el.type==='range')paintRange(el);}
 document.body.classList.toggle('custom-cursor',!!fields.get('custom_cursor')?.value);
}
async function update(id,value,remember=true){
 if(pending.has(id))throw Error('Wait for the current change to finish.');
 const f=fields.get(id);if(!f||f.available===false)throw Error("This control is not connected to Valk yet.");
 const before=structuredClone(f.value);const intent=changes.begin(id,value);f.value=structuredClone(value);refreshInput(f);pending.add(id);
 for(const input of cards.get(id).inputs)input.disabled=true;
 try{
  const response=await apiFetch('/api/update',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,value})});
  if(!response.ok)throw Error(await response.text());
  const result=await response.json();changes.accept(id,intent,result.revision);recentlyChanged.add(id);
  f.value=value;
  if(remember){changeHistory.push({id,value:before});if(changeHistory.length>50)changeHistory.shift();}
  $('message').textContent='Syncing with Valk…';
 }catch(error){changes.cancel(id,intent);f.value=before;throw error;}finally{pending.delete(id);refreshInput(f);$('undo').disabled=!connected||!changeHistory.length;}
}
function captureKey(button,f){
 capturing=true;button.classList.add('listening');button.textContent='Press a key… (Backspace unbinds)';
 const done=e=>{
  e.preventDefault();e.stopPropagation();
  window.removeEventListener('keydown',done,true);button.classList.remove('listening');capturing=false;
  if(e.keyCode===27){button.textContent=keyName(f.value);return;}
  const v=e.keyCode===8?0:e.keyCode;update(f.id,v).catch(error=>{$("message").textContent=error.message;});
 };
 window.addEventListener('keydown',done,true);
}
function create(f){
 addGroup(f.group);
 const scope=f.id.match(/^w(\d)_/);f.weapon=scope?Number(scope[1]):undefined;
 const root=document.createElement('section');root.className='card';root.classList.toggle('unavailable',f.available===false);
 root.dataset.tip=`${f.label} — ${f.group}`;
 const group=document.createElement('p');group.className='group-label';group.textContent=f.group+(f.available===false?" · Not connected":"");
 const head=document.createElement('div');head.className='card-head';
 const star=document.createElement('button');star.className='star';star.textContent='★';
 star.setAttribute('aria-label',`Favourite ${f.label}`);star.setAttribute('aria-pressed',String(favourites.has(f.id)));
 star.onclick=()=>{favourites.has(f.id)?favourites.delete(f.id):favourites.add(f.id);star.setAttribute('aria-pressed',String(favourites.has(f.id)));try{localStorage.setItem('valk-favourites',JSON.stringify([...favourites]));}catch{}filter();};
 const label=document.createElement('label');label.textContent=f.label;label.htmlFor=f.id;
 head.append(star,label);root.append(group,head);
 const inputs=[];let hex=null;const card={root,inputs,hex,key:null};
 const choice=SELECTS[f.id],placement=f.id.startsWith('label_side_');
 const commit=(field,v)=>update(field.id,v).catch(e=>{$('message').textContent=e.message;});
 if(placement||choice){
  const sel=document.createElement('select');sel.id=f.id;
  (placement?['Top','Bottom','Left','Right']:choice).forEach((n,i)=>sel.add(new Option(n,i)));
  sel.onchange=()=>commit(f,Number(sel.value));
  root.append(sel);inputs.push(sel);
 }else if(f.type==='key'){
  const b=document.createElement('button');b.className='keycap';b.id=f.id;
  b.onclick=()=>{if(!connected)return;captureKey(b,f);};
  root.append(b);inputs.push(b);card.key=b;
 }else if(f.type==='toggle'){
  const input=document.createElement('input');input.type='checkbox';input.className='switch';input.id=f.id;
  input.onchange=()=>commit(f,input.checked);
  head.append(input);inputs.push(input);
 }else if(f.type==='colour'){
  const row=document.createElement('div');row.className='value-row';
  const input=document.createElement('input');input.type='color';input.id=f.id;
  hex=document.createElement('span');hex.className='hex';
  input.onchange=()=>commit(f,[1,3,5].map(i=>parseInt(input.value.slice(i,i+2),16)/255));
  row.append(input,hex);root.append(row);inputs.push(input);
 }else{
  const row=document.createElement('div');row.className='value-row';
  const slider=document.createElement('input');slider.type='range';slider.setAttribute('aria-label',f.label);
  const input=document.createElement('input');input.type='number';input.id=f.id;
  for(const item of [slider,input]){item.min=f.min;item.max=f.max;item.step=f.type==='integer'?1:.01;}
  slider.oninput=()=>{input.value=slider.value;paintRange(slider);};
  slider.onchange=()=>commit(f,Number(slider.value));
  let editTimer;
  const submitNumber=()=>{
   clearTimeout(editTimer);if(!card.editing)return;
   if(input.value===''||!input.checkValidity()){input.reportValidity();return;}
   const value=Number(input.value);card.editing=false;slider.value=input.value;
   update(f.id,value).catch(e=>{$('message').textContent=e.message;});
  };
  input.oninput=()=>{card.editing=true;clearTimeout(editTimer);editTimer=setTimeout(submitNumber,600);};
  input.onchange=submitNumber;input.onblur=submitNumber;
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submitNumber();}if(e.key==='Escape'){clearTimeout(editTimer);card.editing=false;input.value=fields.get(f.id).value;slider.value=input.value;input.blur();}};
  row.append(slider,input);root.append(row);inputs.push(slider,input);
  const limits=document.createElement('div');limits.className='range-labels';
  const lo=document.createElement('span'),hi=document.createElement('span');lo.textContent=f.min;hi.textContent=f.max;
  limits.append(lo,hi);root.append(limits);
 }
 card.hex=hex;cards.set(f.id,card);
 const master=mainSwitchFor(f.id);
 if(master){root.classList.add('main-switch-card');$('mainSwitches').append(root);if(f.id==='bone_lines')root.style.order='-1';}else{$('controls').append(root);addCardOrdering(root,f.id,f.label);}
}
$('undo').onclick=async()=>{const entry=changeHistory.pop();if(!entry)return;try{await update(entry.id,entry.value,false);}catch(e){changeHistory.push(entry);$('message').textContent=e.message;}$('undo').disabled=!connected||!changeHistory.length;};
$('export').onclick=()=>{const data={version:1,settings:Object.fromEntries([...fields].filter(([,f])=>f.available!==false).map(([id,f])=>[id,f.value]))};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='valk-web-settings.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);log('exported settings');};
$('import').onclick=()=>$('file').click();
const valid=(f,v)=>f.type==='toggle'?typeof v==='boolean':f.type==='colour'?Array.isArray(v)&&v.length===3&&v.every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1):typeof v==='number'&&Number.isFinite(v)&&v>=f.min&&v<=f.max&&((f.type!=='integer'&&f.type!=='key')||Number.isInteger(v));
$('file').onchange=async()=>{
 const file=$('file').files[0];if(!file)return;
 try{
  if(file.size>131072)throw Error('Settings file is too large.');
  const data=JSON.parse(await file.text());
  if(data.version!==1||!data.settings||typeof data.settings!=='object'||Array.isArray(data.settings))throw Error('Choose a Valk settings export.');
  const allChanges=Object.entries(data.settings);const changes=allChanges.filter(([id])=>fields.get(id)?.available!==false);
  const skipped=allChanges.length-changes.length;
  for(const [id,v] of changes){const f=fields.get(id);if(!f)throw Error(`Unknown setting: ${id}`);if(!valid(f,v))throw Error(`Invalid value for ${f.label}`);}
  if(!confirm(`Apply ${changes.length} settings to Valk? ${skipped?`${skipped} unconnected settings will be skipped.`:""}`))return;
  importing=true;let applied=0;
  try{for(const [id,v] of changes){await update(id,v);applied++;await sleep(45);}$('message').textContent=`Sent ${applied} settings to Valk.`;log(`imported ${applied} settings`);}
  catch(e){throw Error(`${applied} of ${changes.length} settings sent. ${e.message}`);}
 }catch(e){$('message').textContent=e.message;}
 finally{importing=false;$('file').value='';}
};

WEAPONS.forEach((name,i)=>$('weaponSelect').add(new Option(name,i)));
$('weaponSelect').onchange=()=>{weapon=Number($('weaponSelect').value);filter();};
async function copyWeapon(kind){
 const ids=[...fields.keys()].filter(id=>id.startsWith(`w${weapon}_`)&&(kind==='trigger'?id.includes('_trig_'):!id.includes('_trig_')));
 if(!ids.length){$('message').textContent='No settings on this weapon to copy.';return;}
 if(!confirm(`Copy ${WEAPONS[weapon]} ${kind} settings to all other weapons?`))return;
 for(let j=0;j<WEAPONS.length;j++){
  if(j===weapon)continue;
  for(const id of ids){const target=id.replace(`w${weapon}_`,`w${j}_`);const f=fields.get(target);if(!f)continue;await update(target,structuredClone(fields.get(id).value));await sleep(30);}
 }
 $('message').textContent=`${kind==='trigger'?'Trigger':'Aim'} settings copied to all weapons.`;log('copied '+kind+' settings from '+WEAPONS[weapon]);
}
$('copyAim').onclick=()=>copyWeapon('aim');
$('copyTrigger').onclick=()=>copyWeapon('trigger');

const LABELS=['Platform','Weapon','Distance','Kills','Team','Earnings','Country','Rank','Knocked tag','Bot tag','Healing tag'];
const chipEls=[];
LABELS.forEach((name,i)=>{
 const chip=document.createElement('div');chip.className='chip';chip.textContent=name;chip.dataset.side='0';
 chip.onpointerdown=e=>{
  chip.setPointerCapture(e.pointerId);chip.classList.add('free');
  const stage=$('stage').getBoundingClientRect(),cw=chip.offsetWidth,ch=chip.offsetHeight;
  const move=ev=>{chip.style.left=Math.max(2,Math.min(ev.clientX-stage.left-cw/2,stage.width-cw-2))+'px';chip.style.top=Math.max(2,Math.min(ev.clientY-stage.top-ch/2,stage.height-ch-2))+'px';};
  const up=ev=>{
   chip.removeEventListener('pointermove',move);chip.removeEventListener('pointerup',up);
   const stage2=$('stage').getBoundingClientRect(),x=ev.clientX-stage2.left,y=ev.clientY-stage2.top;
   const d=[y,stage2.height-y,x,stage2.width-x],side=d.indexOf(Math.min(...d));
   chip.dataset.side=String(side);chip.classList.remove('free');chip.style.left=chip.style.top='';
   const f=fields.get('label_side_'+i);if(f)update('label_side_'+i,side).catch(err=>{$('message').textContent=err.message;});
  };
  chip.addEventListener('pointermove',move);chip.addEventListener('pointerup',up);
 };
 $('chips').append(chip);chipEls.push(chip);
});
function syncPreview(){
 const on=id=>!!fields.get(id)?.value;
 $('pvBones').hidden=!on('preview_bones');
 $('pvBox').hidden=!on('boxes');
 $('pvHead').hidden=!on('head_markers');
 $('pvTracer').hidden=!on('tracers');
 $('pvJoints').setAttribute('fill',on('skeleton_3d')?'#ff4059':'#59c9ed');
 const ids=['platform','weapon','distance','kills','team','earnings','country','rank','knocked_tag','bot_tag','healing_tag'];
 ids.forEach((id,i)=>{chipEls[i].hidden=!on(id);const f=fields.get('label_side_'+i);if(f)chipEls[i].dataset.side=String(f.value);});
 $('previewStyle').setAttribute('aria-pressed',String(on('skeleton_3d')));
}
$('resetLabels').onclick=async()=>{for(let i=0;i<11;i++){await update('label_side_'+i,i%4);await sleep(30);}log('tag placement reset');};
$('previewStyle').onclick=()=>update('skeleton_3d',!fields.get('skeleton_3d')?.value).catch(e=>$('message').textContent=e.message);

function drawRadar(){
 const c=$('radarCanvas');if(!c||$('radarPanel').hidden)return;
 const g=c.getContext('2d'),w=c.width,h=c.height,cx=w/2,cy=h/2;
 g.clearRect(0,0,w,h);
 if(fields.get('radar_background')?.value){g.fillStyle='#141417';g.fillRect(0,0,w,h);}
 const range=fields.get('radar_range')?.value||60,zoom=fields.get('radar_zoom')?.value||1;
 g.strokeStyle='#ffffff14';g.lineWidth=1;
 for(let r=30;r<w/2;r+=30){g.beginPath();g.arc(cx,cy,r,0,7);g.stroke();}
 g.beginPath();g.moveTo(cx,0);g.lineTo(cx,h);g.moveTo(0,cy);g.lineTo(w,cy);g.stroke();
 g.fillStyle='#76dcb0';g.beginPath();g.arc(cx,cy,3.5,0,7);g.fill();
 const dot=Math.max(2,fields.get('radar_dot_size')?.value||5);
 for(let i=0;i<7;i++){
  const a=(i*2.399),d=(0.2+((i*37)%70)/100)*(w/2-14)*zoom;
  const x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d;
  g.fillStyle=i===0?'#ff4059':'#59c9ed';g.beginPath();g.arc(x,y,dot,0,7);g.fill();
  if(fields.get('radar_facing')?.value){g.strokeStyle='#ffffff88';g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*11,y+Math.sin(a)*11);g.stroke();}
  if(fields.get('radar_height')?.value){g.strokeStyle='#ffffff30';g.beginPath();g.moveTo(x-5,y-8);g.lineTo(x+5,y-8);g.stroke();}
  if(fields.get('radar_names')?.value){g.fillStyle='#d6d6e0';g.font='9px Inter,sans-serif';g.fillText('P'+(i+1),x+dot+2,y-2);}
  if(fields.get('radar_distances')?.value){g.fillStyle='#8b8b96';g.font='8px Consolas,monospace';g.fillText(Math.round(range*d/(w/2))+'m',x+dot+2,y+8);}
 }
 const board=$('board');
 if(board.children.length!==3)board.innerHTML='<div><span>1 · Vex</span><b>—</b></div><div><span>2 · Kite</span><b>—</b></div><div><span>3 · Nox</span><b>—</b></div>';
 if(fields.get('top_players')?.value)board.hidden=false;else board.hidden=true;
 if(fields.get('top_players')?.value){[...board.children].forEach((row,i)=>{row.lastChild.textContent=(14-i*3+Math.floor(Date.now()/4000)%3)+' kills';row.style.opacity=fields.get('top_background')?.value?'1':'.85';});}
}
setInterval(drawRadar,600);

const readProfiles=()=>{try{return JSON.parse(localStorage.getItem('valk-profiles')||'{}');}catch{return{};}};
const writeProfiles=p=>localStorage.setItem('valk-profiles',JSON.stringify(p));
function renderProfiles(){
 const list=$('profileList'),filterText=$('profileFilter').value.trim().toLowerCase(),all=readProfiles(),startup=localStorage.getItem('valk-startup')||'';
 list.innerHTML='';
 const names=Object.keys(all).filter(n=>n.toLowerCase().includes(filterText)).sort();
 $('startupNote').textContent=startup?`Startup profile: ${startup} (auto-applied on connect).`:'No startup profile selected.';
 if(!names.length){list.innerHTML='<p class="note">No profiles yet.</p>';return;}
 for(const name of names){
  const row=document.createElement('div');row.className='profile';
  const span=document.createElement('span');span.textContent=name;
  const meta=document.createElement('small');meta.textContent=new Date(all[name].created).toLocaleDateString()+' · '+Object.keys(all[name].settings).length+' values';
  const mk=(text,fn)=>{const b=document.createElement('button');b.textContent=text;b.onclick=fn;return b;};
  row.append(span,meta,
   mk('Load',()=>applyProfile(name)),
   mk('Save',()=>saveInto(name)),
   mk('Copy',()=>{const p=readProfiles();p[name+' copy '+Object.keys(p).length]={created:Date.now(),settings:structuredClone(p[name].settings)};writeProfiles(p);renderProfiles();log('duplicated profile '+name);}),
   mk(startup===name?'Startup ✓':'Startup',()=>{localStorage.setItem('valk-startup',startup===name?'':name);renderProfiles();}),
   mk('Delete',()=>{if(!confirm(`Delete profile “${name}”?`))return;const p=readProfiles();delete p[name];writeProfiles(p);renderProfiles();log('deleted profile '+name);}));
  list.append(row);
 }
}
function saveInto(name){
 const existing=readProfiles()[name];
 if(existing&&!confirm(`Overwrite profile “${name}”?`))return;
 const p=readProfiles();p[name]={created:Date.now(),settings:Object.fromEntries([...fields].map(([id,f])=>[id,structuredClone(f.value)]))};
 writeProfiles(p);renderProfiles();$('message').textContent=`Saved ${Object.keys(p[name].settings).length} values into ${name}.`;log('saved profile '+name);
}
async function applyProfile(name,silent){
 const p=readProfiles()[name];if(!p)return;
 if(!silent&&!confirm(`Load profile “${name}”? This overwrites current values.`))return;
 let applied=0;
 for(const [id,v] of Object.entries(p.settings)){const f=fields.get(id);if(!f||f.available===false||!valid(f,v))continue;try{await update(id,v);applied++;}catch{}await sleep(35);}
 $('message').textContent=`Applied ${applied} values from ${name}.`;log('loaded profile '+name);
}
$('profileCreate').onclick=()=>{const name=$('profileName').value.trim();if(!name)return;if(readProfiles()[name]&&!confirm(`Overwrite profile “${name}”?`))return;saveInto(name);$('profileName').value='';};
$('profileSaveCurrent').onclick=()=>{const name=$('profileName').value.trim()||('Profile '+(Object.keys(readProfiles()).length+1));saveInto(name);$('profileName').value='';};
$('profileRefresh').onclick=renderProfiles;
$('profileFolder').onclick=()=>{$('message').textContent='Profiles folder is opened from the desktop app (placeholder).';log('open profiles folder requested');};
$('profileFilter').addEventListener('input',renderProfiles);

const DEFAULT_OFFSETS=[];
function loadOffsets(){try{return JSON.parse(localStorage.getItem('valk-offsets')||'{}');}catch{return{};}}
function renderOffsets(){
 const saved=loadOffsets(),body=$('offsetBody');body.innerHTML='';
 for(const [name,def] of DEFAULT_OFFSETS){
  const tr=document.createElement('tr'),td1=document.createElement('td');td1.textContent=name;
  const td2=document.createElement('td'),inp=document.createElement('input');inp.value=saved[name]??def;
  inp.oninput=()=>{const s=loadOffsets();s[name]=inp.value;localStorage.setItem('valk-offsets',JSON.stringify(s));tr.classList.toggle('changed',inp.value.trim().toLowerCase()!==def.toLowerCase());};
  inp.dataset.def=def;td2.append(inp);
  const td3=document.createElement('td');td3.textContent=def;td3.style.color='#83838f';
  tr.append(td1,td2,td3);body.append(tr);
 }
}
$('offsetCompare').onclick=()=>{const saved=loadOffsets();const diff=DEFAULT_OFFSETS.filter(([n,d])=>(saved[n]??d).toLowerCase()!==d.toLowerCase());$('offsetSummary').textContent=diff.length?`${diff.length} offset(s) differ: ${diff.map(d=>d[0]).join(', ')}`:'All offsets match the build default.';log('offset comparison: '+diff.length+' differences');};
$('offsetRestore').onclick=()=>{localStorage.removeItem('valk-offsets');renderOffsets();$('offsetSummary').textContent='Defaults restored.';};
$('offsetApply').onclick=()=>{$('offsetSummary').textContent='Use the desktop offset editor. Browser offset edits are not connected.';log('desktop offset editor required');};
renderOffsets();

let started=Date.now();
setInterval(()=>{
 if($('statsPanel').hidden)return;
 for(const id of ['stFps','stEntities','stTarget','stPackets','stLatency'])$(id).textContent='Not connected';
 const s=Math.floor((Date.now()-started)/1000);$('stUptime').textContent=`${Math.floor(s/60)}m ${s%60}s`;
},1000);

async function setWebsiteAccess(origin){
 const response=await apiFetch('/api/website',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({origin})});
 if(!response.ok)throw Error(await response.text());
 $('message').textContent=origin?'Website paired for this Valk session.':'Website access revoked.';
}
$('allowWebsite').onclick=async()=>{try{const url=new URL($('websiteOrigin').value.trim());if(url.username||url.password||url.search||url.hash)throw Error('Paste the website address, not a session link.');await setWebsiteAccess(url.origin);}catch(e){$('message').textContent=e.message;}};
$('revokeWebsite').onclick=()=>setWebsiteAccess('').catch(e=>$('message').textContent=e.message);
let sessionLink=location.href,lanLinks=[],sessionSignature='';
function renderSession(){
 const list=$('linkList');list.replaceChildren();
 for(const url of [...new Set([...lanLinks,sessionLink])]){
  const row=document.createElement('div'),link=document.createElement('a');link.href=url;link.textContent=url;row.append(link);list.append(row);
 }
}
$('sessionOpen').onclick=()=>window.open(sessionLink,'_blank');
$('sessionCopy').onclick=async()=>{
 const link=lanLinks[0]||sessionLink;
 try{
  if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(link);
  else {const input=document.createElement('textarea');input.value=link;document.body.append(input);input.select();const copied=document.execCommand('copy');input.remove();if(!copied)throw Error('Copy failed');}
  $('message').textContent='Website address copied.';
 }catch{window.prompt('Copy this link on your main PC',link);}
};
$('sessionReconnect').onclick=()=>location.reload();
$('sessionClose').disabled=true;$('sessionClose').title='Close Valk from the desktop app.';
$('profileFolder').disabled=true;$('profileFolder').title='Open the profile folder from the desktop app.';
$('offsetApply').disabled=true;$('offsetApply').title='Use the desktop offset editor.';
$('sessionClose').onclick=()=>{$('message').textContent='Use the desktop menu to close Valk.';log('desktop close required');};
renderSession();

window.addEventListener('keydown',e=>{
 if(capturing)return;
 if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||e.target.tagName==='TEXTAREA')return;
 const panic=fields.get('panic_key')?.value,hold=fields.get('hold_key')?.value;
 if(panic&&e.keyCode===panic){panicking=!panicking;document.body.classList.toggle('panic',panicking);log('panic '+(panicking?'on':'off'));}
 if(hold&&e.keyCode===hold)document.body.classList.add('holding');
});
window.addEventListener('keyup',e=>{const hold=fields.get('hold_key')?.value;if(hold&&e.keyCode===hold)document.body.classList.remove('holding');});

async function poll(){
 try{
  if(!isPaired())return;
  const pollVersion=changes.version;
  const response=await apiFetch('/api/state',{cache:'no-store'});
  if(!response.ok)throw Error('Session ended. Get a new code in Valk.');
  const data=await response.json();connected=data.active;
  $('websiteStatus').textContent=data.website_origin?'Paired website: '+data.website_origin:'No hosted website paired.';
  sessionLink=data.session_url||sessionLink;lanLinks=data.lan_urls||[];const signature=JSON.stringify([sessionLink,lanLinks]);if(signature!==sessionSignature){sessionSignature=signature;renderSession();}
  for(const definition of mainSwitches)if(!data.fields.some(f=>f.id===definition.id))data.fields.push({...definition,type:'toggle',available:false,value:false});
  for(const f of data.fields){if(f.id==='bone_lines')f.label='Bones';const previous=fields.get(f.id);if(previous&&f.type==='toggle'&&!changes.items.has(f.id)&&!pending.has(f.id)&&previous.value!==f.value)toast(f.label+(f.value?' has been enabled':' has been disabled'));const outcome=changes.reconcile(f,data.applied||0,pollVersion);if(outcome.confirmed&&f.type==='toggle')toast(f.label+(f.value?' has been enabled':' has been disabled'));if(outcome.confirmed&&changes.items.size===0)$('message').textContent='Synced with Valk.';if(outcome.expired)$('message').textContent='Valk did not confirm '+f.label+'. Showing its current value.';if(!pending.has(f.id)){const scope=f.id.match(/^w(\d)_/);f.weapon=scope?Number(scope[1]):undefined;fields.set(f.id,f);}if(!cards.has(f.id))create(f);refreshInput(fields.get(f.id));}
  document.body.classList.toggle('online',connected);
  $('side-status').textContent=isPreview()?'Offline preview':connected?'Connected to Valk':'Waiting for Valk';$('top-status').textContent=$('side-status').textContent;
  document.documentElement.style.setProperty('--text-scale',fields.get('text_scale')?.value||1);
  document.documentElement.style.setProperty('--ui-opacity',fields.get('ui_opacity')?.value||1);
  const font=fields.get('font')?.value;
  if(font!==undefined)document.documentElement.style.fontFamily=['Inter,"Segoe UI",sans-serif','"Segoe UI",sans-serif','Consolas,monospace','Rajdhani,sans-serif','ui-monospace,monospace'][font]||'Inter,sans-serif';
  filter();
 }catch(e){
  connected=false;document.body.classList.remove('online');$('side-status').textContent='Disconnected';$('top-status').textContent='Disconnected';$('message').textContent=e.message;
  for(const f of fields.values())refreshInput(f);
 }finally{
  $('export').disabled=!fields.size;$('import').disabled=!connected||importing;
  $('undo').disabled=!connected||!changeHistory.length||importing;
  setTimeout(poll,750);
 }
}
const startupProfile=localStorage.getItem('valk-startup');
renderProfiles();renderSession();
if(localStorage.getItem('valk-tooltips')==='0')$('tooltipsBtn').setAttribute('aria-pressed','false');
log('page loaded');
poll();

$('pairLink').addEventListener('input',()=>{$('pairLink').value=$('pairLink').value.replace(/[^0-9.]/g,'').slice(0,5);});
$('pairForm').onsubmit=async event=>{
 event.preventDefault();$('pairButton').disabled=true;$('pairError').textContent='Connecting to your PC…';
 try{await connect($('pairLink').value, message => $('pairError').textContent=message);$('pairLink').value='';$('pairError').textContent='';document.body.classList.remove('unpaired');$('connectScreen').hidden=true;$('previewBanner').hidden=!isPreview();$('disconnectValk').textContent=isPreview()?'Exit preview':'Disconnect';}
 catch(error){$('pairError').textContent=error.message;}
 finally{$('pairButton').disabled=false;}
};
$('disconnectValk').onclick=()=>{
 disconnect();$('previewBanner').hidden=true;changes.clear();recentlyChanged.clear();connected=false;changeHistory=[];pending.clear();fields.clear();cards.clear();$('controls').replaceChildren();$('mainSwitches').replaceChildren();
 $('pairLink').value='';$('connectScreen').hidden=false;document.body.classList.add('unpaired');document.body.classList.remove('online');
 $('side-status').textContent=$('top-status').textContent='Disconnected';$('message').textContent='';sessionLink=location.origin;lanLinks=[];renderSession();
};

