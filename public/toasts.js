const host=document.createElement('div');host.className='valk-toasts';host.setAttribute('role','status');host.setAttribute('aria-live','polite');document.body.append(host);
const queue=[];let busy=false;
export function toast(message){queue.push(message);show();}
function show(){if(busy||!queue.length)return;busy=true;const card=document.createElement('div');card.className='valk-toast';const brand=document.createElement('small');brand.textContent='ValkDMA';const body=document.createElement('div');body.textContent=queue.shift();card.append(brand,body);host.append(card);setTimeout(()=>{card.classList.add('leaving');setTimeout(()=>{card.remove();busy=false;show();},160);},2150);}
