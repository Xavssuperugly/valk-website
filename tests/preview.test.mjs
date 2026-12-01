import test from 'node:test';import assert from 'node:assert/strict';import {connect,disconnect,isPreview,apiFetch,parseCode} from '../public/bridge.js';
test('five dots opens isolated editable preview without any relay request',async()=>{
 const old=globalThis.fetch,calls=[];
 globalThis.fetch=async url=>{calls.push(url);assert.equal(url,'/preview-data.json');return Response.json({fields:[{id:'demo',type:'toggle',available:true,value:false}]});};
 try{
  assert.equal(parseCode('.....'),'.....');assert.throws(()=>parseCode('12.45'));
  await connect('.....');assert.ok(isPreview());
  assert.equal((await apiFetch('/api/update',{body:JSON.stringify({id:'demo',value:true})})).status,202);
  const state=await (await apiFetch('/api/state')).json();assert.equal(state.fields[0].value,true);assert.equal(state.applied,1);
  assert.equal((await apiFetch('/api/update',{body:JSON.stringify({id:'demo',value:'bad'})})).status,400);
  disconnect();assert.equal(isPreview(),false);assert.deepEqual(calls,['/preview-data.json']);
 }finally{disconnect();globalThis.fetch=old;}
});
