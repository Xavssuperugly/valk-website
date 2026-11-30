export class ChangeTracker {
 constructor(){this.version=0;this.items=new Map();}
 begin(id,value){const version=++this.version;this.items.set(id,{value:structuredClone(value),version,revision:Infinity,expires:Date.now()+15000});return version;}
 accept(id,version,revision){const item=this.items.get(id);if(item?.version===version)item.revision=Number.isSafeInteger(revision)?revision:Infinity;}
 cancel(id,version){if(this.items.get(id)?.version===version)this.items.delete(id);}
 clear(){this.items.clear();this.version++;}
 reconcile(field,applied,pollVersion){
  const item=this.items.get(field.id);if(!item)return {};
  if(Date.now()>item.expires){this.items.delete(field.id);return {expired:true};}
  if(pollVersion>=item.version&&applied>=item.revision&&equal(field.value,item.value)){this.items.delete(field.id);return {confirmed:true};}
  field.value=structuredClone(item.value);return {waiting:true};
 }
}
function equal(a,b){if(typeof a==='number'&&typeof b==='number')return Math.abs(a-b)<0.00001;if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((v,i)=>equal(v,b[i]));return a===b;}
