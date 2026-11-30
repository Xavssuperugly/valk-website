import { watchPhoneLayout } from './device-layout.js';
const panel=document.getElementById('controlWindow'),grip=document.getElementById('windowGrip');
const landing=document.getElementById('connectScreen');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const largeButton=document.getElementById('largeControls');
function setLargeControls(enabled){document.documentElement.classList.toggle('large-controls',enabled);largeButton.setAttribute('aria-pressed',String(enabled));}
try{setLargeControls(localStorage.getItem('valk-large-controls')==='1');}catch{}
largeButton.onclick=()=>{const enabled=largeButton.getAttribute('aria-pressed')!=='true';setLargeControls(enabled);try{localStorage.setItem('valk-large-controls',enabled?'1':'0');}catch{}};
let x=0,y=0,drag=null,frame=0;
let phone=false;
watchPhoneLayout(window,document.documentElement,value=>{phone=value;drag=null;x=0;y=0;panel.classList.remove('dragging');position();grip.tabIndex=phone?-1:0;});
function position(){
 const limitX=Math.max(0,(innerWidth-panel.offsetWidth)/2-8),limitY=Math.max(0,(innerHeight-panel.offsetHeight)/2-8);
 x=Math.max(-limitX,Math.min(limitX,x));y=Math.max(-limitY,Math.min(limitY,y));
 panel.style.setProperty('--panel-x',x+'px');panel.style.setProperty('--panel-y',y+'px');
}
grip.addEventListener('pointerdown',e=>{
 if(phone||e.button!==0||e.target.closest('button')||innerWidth<700)return;
 drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,startX:x,startY:y};grip.setPointerCapture(e.pointerId);panel.classList.add('dragging');e.preventDefault();
});
grip.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pointer)return;x=drag.startX+e.clientX-drag.x;y=drag.startY+e.clientY-drag.y;position();});
function release(){drag=null;panel.classList.remove('dragging');}
grip.addEventListener('pointerup',release);grip.addEventListener('pointercancel',release);grip.addEventListener('lostpointercapture',release);
function centre(){x=0;y=0;position();}
document.getElementById('centerWindow').onclick=centre;
grip.addEventListener('dblclick',centre);
grip.addEventListener('keydown',e=>{if(e.target!==grip)return;const moves={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]};if(e.key==='Home'){e.preventDefault();centre();}else if(moves[e.key]){e.preventDefault();x+=moves[e.key][0];y+=moves[e.key][1];position();}});
window.addEventListener('resize',position);
new ResizeObserver(position).observe(panel);
landing.addEventListener('pointermove',e=>{
 if(phone||reduced.matches||e.pointerType==='touch')return;
 cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
 const dx=(e.clientX/innerWidth-.5),dy=(e.clientY/innerHeight-.5);
 landing.style.setProperty('--mouse-x',e.clientX+'px');landing.style.setProperty('--mouse-y',e.clientY+'px');
 landing.style.setProperty('--tilt-x',(-dy*3)+'deg');landing.style.setProperty('--tilt-y',(dx*3)+'deg');
 });
});
landing.addEventListener('pointerleave',()=>{cancelAnimationFrame(frame);landing.style.setProperty('--tilt-x','0deg');landing.style.setProperty('--tilt-y','0deg');});
