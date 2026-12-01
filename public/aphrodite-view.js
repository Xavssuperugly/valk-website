export function mountAphrodite(stage,getSettings){
 const canvas=document.createElement('canvas'),bones=document.createElement('canvas');canvas.className='aphrodite-canvas';bones.className='aphrodite-bones';canvas.setAttribute('aria-label','Aphrodite model. Drag to rotate.');canvas.tabIndex=0;stage.prepend(canvas,bones);
 const message=document.createElement('p');message.className='model-message';message.textContent='Loading Aphrodite…';stage.append(message);
 let model,gl,program,visible=false,loading=false,failed=false,angle=0,drag=null,auto=false,last=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const toolbar=document.createElement('div');toolbar.className='model-toolbar';
 const rotate=document.createElement('button');rotate.type='button';rotate.textContent='Auto rotate';rotate.setAttribute('aria-pressed','false');rotate.onclick=()=>{auto=!auto;rotate.setAttribute('aria-pressed',String(auto));};
 const reset=document.createElement('button');reset.type='button';reset.textContent='Reset view';reset.onclick=()=>{angle=0;};toolbar.append(rotate,reset);stage.after(toolbar);
 const credit=document.createElement('p');credit.className='model-credit';const link=document.createElement('a');link.href='https://sketchfab.com/3d-models/aphrodite-fortnite-skin-89976a4389ad4e27801e0d0622908db6';link.textContent='Aphrodite · GatoBugadoBR · CC BY 4.0';link.target='_blank';link.rel='noopener';credit.append(link,document.createTextNode(' · Preview mesh with baked vertex colours.'));toolbar.after(credit);
 function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Shader unavailable');return s;}
 async function load(){if(loading||model||failed)return;loading=true;try{
  gl=canvas.getContext('webgl',{alpha:true,antialias:true});if(!gl)throw Error('WebGL is unavailable');
  const r=await fetch('/aphrodite.json');if(!r.ok)throw Error('Model download failed');const packed=await r.json();
  const bytes=Uint8Array.from(atob(packed.gzip),c=>c.charCodeAt(0));model=JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  const z=model.vertices.map(v=>v[2]);model.center=(Math.min(...z)+Math.max(...z))/2;model.scale=1.8/(Math.max(...z)-Math.min(...z));
  program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec3 p;attribute vec3 colour;uniform float angle,aspect,center,scale;varying vec3 c;void main(){float x=p.y*cos(angle)+p.x*sin(angle);float depth=p.x*cos(angle)-p.y*sin(angle);gl_Position=vec4(x*scale/aspect,(p.z-center)*scale,-depth*.6,1.0);c=colour;}'));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 c;void main(){gl_FragColor=vec4(c,1.0);}'));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Renderer unavailable');gl.useProgram(program);
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(model.vertices.flatMap(v=>[...v.slice(0,3),...v.slice(3).map(c=>c/255)])),gl.STATIC_DRAW);
  for(const [name,offset] of [['p',0],['colour',12]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,offset);}
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(model.indices),gl.STATIC_DRAW);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  message.hidden=true;stage.classList.add('model-loaded');
 }catch(e){failed=true;model=null;message.textContent='Model unavailable in this browser. The diagram remains available.';}finally{loading=false;}}
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={x:e.clientX,angle};canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(drag)angle=drag.angle+(e.clientX-drag.x)*.012;});for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>drag=null);
 canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();angle+=e.key==='ArrowLeft'?-.12:.12;}else if(e.key==='Home'){e.preventDefault();angle=0;}});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;model=null;message.hidden=false;message.textContent='Model renderer paused. Reload the page to restore it.';stage.classList.remove('model-loaded');});
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)load();}).observe(stage);
 function draw(now){requestAnimationFrame(draw);const dt=Math.min((now-last)/1000,.05);last=now;if(!visible||document.hidden||!model||failed)return;if(auto&&!drag&&!reduced.matches)angle+=dt*.22;
  const dpr=Math.min(devicePixelRatio,2),w=Math.round(stage.clientWidth*dpr),h=Math.round(stage.clientHeight*dpr);if(!w||!h)return;if(canvas.width!==w||canvas.height!==h){canvas.width=bones.width=w;canvas.height=bones.height=h;}
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);for(const [name,value] of Object.entries({angle,aspect:w/h,center:model.center,scale:model.scale}))gl.uniform1f(gl.getUniformLocation(program,name),value);gl.drawElements(gl.TRIANGLES,model.indices.length,gl.UNSIGNED_SHORT,0);
  const ctx=bones.getContext('2d');ctx.clearRect(0,0,w,h);const settings=getSettings();if(!settings.bones)return;ctx.strokeStyle='#ff465f';ctx.lineWidth=Math.max(.5,settings.thickness||1.5)*dpr;
  const project=p=>[(.5+(p[1]*Math.cos(angle)+p[0]*Math.sin(angle))*model.scale/(w/h)/2)*w,(.5-(p[2]-model.center)*model.scale/2)*h];
  for(const [a,b] of model.bones){const start=project(model.joints[a]),end=project(model.joints[b]);ctx.beginPath();ctx.moveTo(...start);ctx.lineTo(...end);ctx.stroke();if(settings.joints){ctx.beginPath();ctx.arc(...start,2.5*dpr,0,Math.PI*2);ctx.stroke();}}
 }requestAnimationFrame(draw);
}
