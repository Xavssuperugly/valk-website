const test=require('node:test'),assert=require('node:assert/strict');
const auth=require('../api/auth.js');
function response(){return {headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.statusCode=n;return this},json(body){this.body=body;return this},end(){}};}
test('signed-out session has no identity and malformed cookies grant no access',async()=>{for(const cookie of ['', '__Host-valk-session=invalid.payload']){const res=response();await auth({method:'GET',query:{action:'session'},headers:{cookie}},res);assert.equal(res.statusCode,200);assert.equal(res.body.user,null);}});
test('logout rejects an unrelated origin',async()=>{const old=process.env.APP_ORIGIN;process.env.APP_ORIGIN='https://valkdma.vercel.app';try{const res=response();await auth({method:'POST',query:{action:'logout'},headers:{origin:'https://example.com'}},res);assert.equal(res.statusCode,403);assert.equal(res.headers['Set-Cookie'],undefined);}finally{if(old===undefined)delete process.env.APP_ORIGIN;else process.env.APP_ORIGIN=old;}});
test('downloads stay unavailable without a licence service',()=>{const res=response();require('../api/download.js')({},res);assert.equal(res.statusCode,403);});
