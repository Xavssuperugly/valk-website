import test from 'node:test';import assert from 'node:assert/strict';import {watchPhoneLayout,PHONE_QUERY} from '../public/device-layout.js';
test('phone layout activates at load and updates on device/viewport changes',()=>{
 const classes=new Set(),seen=[];let listener;
 const media={matches:true,addEventListener(event,fn){assert.equal(event,'change');listener=fn;},removeEventListener(event,fn){assert.equal(fn,listener);}};
 const root={classList:{toggle(name,on){on?classes.add(name):classes.delete(name);}}};
 const stop=watchPhoneLayout({matchMedia(query){assert.equal(query,PHONE_QUERY);return media;}},root,value=>seen.push(value));
 assert.ok(classes.has('phone-layout'));media.matches=false;listener();assert.ok(!classes.has('phone-layout'));assert.deepEqual(seen,[true,false]);stop();
});
