export function previewUpdate(fields,{id,value}){
 const f=fields.find(field=>field.id===id);
 if(!f||f.available===false)return 'This control is not available in the preview.';
 const valid=f.type==='toggle'?typeof value==='boolean':f.type==='colour'?Array.isArray(value)&&value.length===3&&value.every(v=>Number.isFinite(v)&&v>=0&&v<=1):Number.isFinite(value)&&value>=f.min&&value<=f.max&&(!['integer','key'].includes(f.type)||Number.isInteger(value));
 if(!valid)return 'Invalid preview value.';
 f.value=structuredClone(value);return null;
}
