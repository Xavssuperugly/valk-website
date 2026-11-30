// Capability detection also handles phone rotation without relying on browser names.
export const PHONE_QUERY='(pointer: coarse) and (max-width: 600px), (pointer: coarse) and (max-height: 600px) and (max-width: 1100px), (max-width: 480px)';
export function watchPhoneLayout(win,root,onChange=()=>{}){
 const media=win.matchMedia(PHONE_QUERY);
 const update=()=>{root.classList.toggle('phone-layout',media.matches);onChange(media.matches);};
 update();media.addEventListener('change',update);
 return ()=>media.removeEventListener('change',update);
}
