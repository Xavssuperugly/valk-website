import test from 'node:test';import assert from 'node:assert/strict';import {mountOverlayStudio} from '../public/overlay-studio.js';
test('overlay previews toggle real bindings and disable unavailable controls',async()=>{
 const old=globalThis.document;
 const element=()=>({children:[],attributes:{},append(...children){this.children.push(...children);},setAttribute(k,v){this.attributes[k]=v;}});
 globalThis.document={createElement:element};
 try{
  const gallery=element(),error=element(),root={querySelector:s=>s==='.overlay-gallery'?gallery:error};
  const fields={status_strip:{type:'toggle',available:true,value:false}},calls=[];
  const refresh=mountOverlayStudio(root,id=>fields[id],async(id,value)=>{calls.push({id,value});fields[id].value=value;});
  refresh();assert.equal(gallery.children.length,4);
  const toggle=gallery.children[0].children[2];assert.equal(toggle.disabled,false);await toggle.onclick();assert.deepEqual(calls,[{id:'status_strip',value:true}]);assert.equal(toggle.attributes['aria-pressed'],'true');
  const unavailable=gallery.children[1].children[2];assert.equal(unavailable.disabled,true);await unavailable.onclick();assert.equal(calls.length,1);
 }finally{globalThis.document=old;}
});
