
let connection=null, generation=0;
const requests=new Set();
export function parseSessionLink(text){
 let url;try{url=new URL(text.trim());}catch{throw Error('Paste the full session link from Valk.');}
 const parts=url.hostname.split('.').map(Number);
 const local=url.hostname==='localhost'||parts.length===4&&parts.every(n=>Number.isInteger(n)&&n>=0&&n<=255)&&(
  parts[0]===10||parts[0]===127||parts[0]===192&&parts[1]===168||parts[0]===172&&parts[1]>=16&&parts[1]<=31||parts[0]===169&&parts[1]===254);
 if(url.protocol!=='http:'||!local||url.port!=='8765'||url.username||url.password||url.search||url.hash)
  throw Error('Use a local Valk session link on port 8765.');
 const match=url.pathname.match(/^\/session\/([a-f0-9]{48})$/);
 if(!match)throw Error('That session link is incomplete. Copy a fresh link from Valk.');
 if(url.hostname==='localhost')url.hostname='127.0.0.1';
 return {origin:url.origin,token:match[1]};
}
export const isPaired=()=>connection!==null;
export function disconnect(){generation++;connection=null;for(const request of requests)request.abort();requests.clear();}
async function send(target,path,options={}){
 if(path!=='/api/state'&&path!=='/api/update')throw Error('Unsupported control request.');
 const controller=new AbortController();requests.add(controller);
 const timeout=setTimeout(()=>controller.abort(),5000);
 try{
  const headers=new Headers(options.headers);headers.set('Authorization','Bearer '+target.token);
  return await fetch(target.origin+path,{...options,headers,credentials:'omit',mode:'cors',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',signal:controller.signal});
 }catch(error){
  if(error.name==='AbortError')throw Error('Connection timed out. Keep Valk running and check your local-network connection.');
  throw Error('Cannot reach Valk. Allow this website in Valk, enable browser local-network access, and check both PCs are on the same network.');
 }finally{clearTimeout(timeout);requests.delete(controller);}
}
export async function connect(link){
 disconnect();const target=parseSessionLink(link),attempt=generation;
 const response=await send(target,'/api/state');
 if(!response.ok)throw Error('Pair this exact website in Valk and use a fresh session link.');
 const state=await response.json();
 if(!Array.isArray(state.fields)||typeof state.active!=='boolean')throw Error('This is not a compatible Valk web-control server.');
 if(!state.active)throw Error('Valk is not ready yet. Wait for its desktop menu and try again.');
 if(attempt!==generation)throw Error('Connection cancelled.');
 connection=target;return state;
}
export async function apiFetch(path,options={}){
 if(!connection)throw Error('Connect to Valk first.');
 const attempt=generation,response=await send(connection,path,options);
 if(attempt!==generation)throw Error('Connection closed.');
 return response;
}
