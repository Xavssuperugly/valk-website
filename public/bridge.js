import { previewUpdate } from './preview.js';
let connection=null, generation=0;
let previewFields=[],previewRevision=0;
export const isPreview=()=>connection?.preview===true;
const requests=new Set();
export const isPaired=()=>connection!==null;
export function parseCode(code){if(code.trim()!=='.....'&&!/^\d{5}$/.test(code.trim()))throw Error('Enter five digits to connect, or ..... to preview.');return code.trim();}
export function disconnect(){
 const old=connection;generation++;connection=null;
 for(const request of requests)request.abort();requests.clear();
 previewFields=[];previewRevision=0;
 if(old&&!old.preview)fetch('/api/relay',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'close',...old}),credentials:'omit',keepalive:true}).catch(()=>{});
}
async function send(body){
 const controller=new AbortController();requests.add(controller);const timeout=setTimeout(()=>controller.abort(),10000);
 try{return await fetch('/api/relay',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),credentials:'omit',redirect:'error',cache:'no-store',signal:controller.signal});}
 catch{throw Error('Cannot reach the Valk website. Check your internet connection and try again.');}
 finally{clearTimeout(timeout);requests.delete(controller);}
}
async function json(response){const data=await response.json();if(!response.ok)throw Error(data.error||'Online pairing unavailable.');return data;}
export async function connect(code,onStatus=()=>{}){
 const parsed=parseCode(code);disconnect();const attempt=generation;
 if(parsed==='.....'){
  const response=await fetch('/preview-data.json',{cache:'no-store'});
  if(!response.ok)throw Error('Preview could not load. Refresh and try again.');
  const data=await response.json();
  if(attempt!==generation)throw Error('Connection cancelled.');
  if(!Array.isArray(data.fields))throw Error('Preview data is invalid.');
  previewFields=structuredClone(data.fields);connection={preview:true};
  return {active:true,fields:structuredClone(previewFields),applied:0};
 }
 const claimed=await json(await send({action:'claim',code:parsed}));
 const target={session:claimed.id,token:claimed.token};
 try{
  for(let i=0;i<90;i++){
   if(attempt!==generation)throw Error('Connection cancelled.');
   const state=await json(await send({action:'state',...target}));
   if(!state.pending){
    if(!Array.isArray(state.fields))throw Error('Invalid desktop state.');
    if(attempt!==generation)throw Error('Connection cancelled.');
    connection=target;return state;
   }
   onStatus('Another browser is connected. Allow this connection in the Valk popup within 10 seconds.');
   await new Promise(resolve=>setTimeout(resolve,1000));
  }
  throw Error('Approval timed out. Get a new code in Valk.');
 }catch(error){await send({action:'close',...target}).catch(()=>{});throw error;}
}
export async function apiFetch(path,options={}){
 if(!connection)throw Error('Connect to Valk first.');
 if(path!=='/api/state'&&path!=='/api/update')throw Error('Unsupported control request.');
 if(isPreview()){
  if(path==='/api/state')return Response.json({active:true,fields:structuredClone(previewFields),applied:previewRevision,preview:true});
  const update=JSON.parse(options.body);const error=previewUpdate(previewFields,update);
  if(error)return Response.json({error},{status:400});
  return Response.json({queued:true,revision:++previewRevision},{status:202});
 }
 const attempt=generation;
 const update=path==='/api/update'?JSON.parse(options.body):{};
 const response=await send({action:path==='/api/state'?'state':'update',...update,...connection});
 if(attempt!==generation)throw Error('Connection closed.');
 return response;
}
