import test from 'node:test';import assert from 'node:assert/strict';
import {parseSessionLink,connect,disconnect,isPaired,apiFetch} from '../public/bridge.js';
const token='a'.repeat(48),link='http://192.168.1.59:8765/session/'+token;
test('accept only local Valk endpoints and complete session keys',()=>{
 assert.deepEqual(parseSessionLink(link),{origin:'http://192.168.1.59:8765',token});
 for(const host of ['127.0.0.1','localhost','10.0.0.2','172.16.0.2','172.31.2.1','169.254.1.2'])assert.ok(parseSessionLink('http://'+host+':8765/session/'+token));
 for(const bad of ['https://192.168.1.59:8765/session/'+token,'http://8.8.8.8:8765/session/'+token,'http://172.32.0.1:8765/session/'+token,'http://example.com:8765/session/'+token,link+'?secret=1',link+'#x',link.replace(':8765',':80'),link.replace('aaaa',''),link.replace('192.168.1.59','name:password@192.168.1.59')])assert.throws(()=>parseSessionLink(bad));
});
test('pair and route controls directly, omit cookies, forget the session on disconnect',async()=>{
 const original=globalThis.fetch;const calls=[];
 globalThis.fetch=async(url,options)=>{calls.push({url,options});return new Response(JSON.stringify({fields:[],active:true}),{status:200});};
 try{
  await connect(link);assert.equal(isPaired(),true);
  await apiFetch('/api/update',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:'names',value:true})});
  assert.equal(calls[1].url,'http://192.168.1.59:8765/api/update');assert.equal(calls[1].options.headers.get('Authorization'),'Bearer '+token);assert.equal(calls[1].options.credentials,'omit');assert.equal(calls[1].options.redirect,'error');
  await assert.rejects(apiFetch('/api/website'));disconnect();assert.equal(isPaired(),false);await assert.rejects(apiFetch('/api/state'));
 }finally{disconnect();globalThis.fetch=original;}
});
test('refuse failed, stale and incompatible sessions',async()=>{
 const original=globalThis.fetch;
 try{for(const [body,status] of [[{},403],[{active:false,fields:[]},200],[{},200]]){globalThis.fetch=async()=>new Response(JSON.stringify(body),{status});await assert.rejects(connect(link));assert.equal(isPaired(),false);}}
 finally{disconnect();globalThis.fetch=original;}
});
