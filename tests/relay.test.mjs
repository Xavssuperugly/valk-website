import test from 'node:test';import assert from 'node:assert/strict';
import handler,{processRequest,redis} from '../api/relay.js';
test('unsupported actions and invalid credentials cannot reach storage',async()=>{
 const db=()=>{throw Error('Storage should not be called');};
 assert.equal((await processRequest({action:'shell'},'test',db)).status,400);
 for(const action of ['tick','update','state','close'])assert.equal((await processRequest({action,session:'invalid',token:'invalid'},'test',db)).status,401);
});
test('missing deployment configuration fails explicitly',async()=>{
 const keys=['UPSTASH_REDIS_REST_URL','UPSTASH_REDIS_REST_TOKEN','KV_REST_API_URL','KV_REST_API_TOKEN'],old=keys.map(k=>process.env[k]);
 try{keys.forEach(k=>delete process.env[k]);await assert.rejects(redis(['GET','x']),e=>e.status===503&&e.message.includes('Upstash'));}finally{keys.forEach((k,i)=>{if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i];});}
});
test('rate limits stop claims before code lookup',async()=>{
 let calls=0;const result=processRequest({action:'claim',code:'12345'},'test',async()=>{calls++;return 6;});
 await assert.rejects(result,e=>e.status===429);assert.equal(calls,1);
});
test('endpoint refuses cross-origin and non-JSON requests',async()=>{
 const res={setHeader(){},status(n){this.code=n;return this;},json(body){this.body=body;return this;}};
 await handler({method:'POST',headers:{'content-type':'text/plain'}},res);assert.equal(res.code,415);
 await handler({method:'POST',headers:{'content-type':'application/json',origin:'https://untrusted.example',host:'valk-website-alpha.vercel.app'}},res);assert.equal(res.code,403);
});
