import test from 'node:test';import assert from 'node:assert/strict';
import {parseCode,connect,disconnect,isPaired,apiFetch} from '../public/bridge.js';
test('accepts five digits including leading zeroes; rejects URLs and incomplete codes',()=>{
 assert.equal(parseCode('00123'),'00123');
 for(const value of ['1234','123456','12e34','http://localhost:8765','abcde'])assert.throws(()=>parseCode(value));
});
test('pairs via website, routes controls through relay and revokes on disconnect',async()=>{
 const original=globalThis.fetch,calls=[];
 globalThis.fetch=async(url,options)=>{const body=JSON.parse(options.body);calls.push({url,options,body});return new Response(JSON.stringify(body.action==='claim'?{id:'a'.repeat(32),token:'b'.repeat(64)}:{active:true,fields:[]}),{status:200});};
 try{
  await connect('00123');assert.equal(isPaired(),true);
  await apiFetch('/api/update',{body:JSON.stringify({id:'theme',value:true})});
  assert.ok(calls.every(c=>c.url==='/api/relay'&&c.options.credentials==='omit'));
  assert.equal(calls[2].body.action,'update');assert.equal(calls[2].body.session,'a'.repeat(32));
  await assert.rejects(apiFetch('/api/website'));disconnect();assert.equal(isPaired(),false);
  assert.equal(calls.at(-1).body.action,'close');await assert.rejects(apiFetch('/api/state'));
 }finally{disconnect();globalThis.fetch=original;}
});
test('failed claim does not pair or expose controls',async()=>{
 const original=globalThis.fetch;globalThis.fetch=async()=>new Response(JSON.stringify({error:'Code expired'}),{status:404});
 try{await assert.rejects(connect('12345'),/Code expired/);assert.equal(isPaired(),false);}finally{disconnect();globalThis.fetch=original;}
});
