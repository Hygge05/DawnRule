'use strict';
// Presentation is a projection. Never execute stored strings or infer knowledge.
function createHibiyaRelationshipNotesCore(){
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const clean=x=>typeof x==='string'?x.trim():'';
 const structured=s=>/^(?:[\[{]|```|JSON\s*\.\s*stringify\s*\(|["'](?:event|text|date|impact|source|evidence)["']\s*:)/.test(s);
 const unavailable='这条旧记录暂时无法显示，原始内容已保留。';
 function decode(raw){
  let value=raw;
  for(let n=0;n<6;n++){
   if(typeof value!=='string')return {value};
   const s=value.trim().replace(/^\uFEFF/,'');
   if(!s)return {value:''};
   const fence=s.match(/^```(?:json|javascript|js)?\s*\n([\s\S]*?)\n```$/i);
   if(fence){value=fence[1];continue;}
   const wrapper=s.match(/^JSON\s*\.\s*stringify\s*\(([\s\S]*)\)\s*;?$/);
   try{
    if(wrapper){value=JSON.parse(wrapper[1]);continue;}
    if(/^[\[{\"]/.test(s)){value=JSON.parse(s);continue;}
   }catch{return {value:raw,error:true};}
   return {value:s,error:structured(s)};
  }
  return {value:raw,error:true};
 }
 function item(value){
  const d=decode(value),v=d.value;
  let text='';
  if(!d.error&&object(v)){
   // Canonical text wins; provenance and machine keys never become display text.
   text=clean(v.text)||[clean(v.date),clean(v.event),clean(v.impact)].filter(Boolean).join('\n');
   if(!clean(v.text)&&!clean(v.event)&&!clean(v.impact))text='';
  }else if(!d.error&&typeof v==='string')text=v;
  return {value,text:text||unavailable,editable:!!text};
 }
 function parse(raw){
  const d=decode(raw);
  if(d.error)return {format:'unreadable',items:[item(raw)]};
  if(Array.isArray(d.value))return {format:'structured',items:d.value.map(item)};
  if(object(d.value))return {format:'structured',items:[item(d.value)]};
  if(d.value==null||d.value==='')return {format:'empty',items:[]};
  if(typeof d.value==='string')return {format:'prose',items:[item(d.value)]};
  return {format:'unreadable',items:[item(raw)]};
 }
 function fingerprint(raw){return JSON.stringify(raw??'');}
 function entries(raw){
  const p=parse(raw);
  return p.format==='empty'?[]:p.format==='structured'?p.items.map(x=>x.value):null;
 }
 function edit(raw,index,text){
  const p=parse(raw),x=p.items[index];text=clean(text);
  if(!Number.isInteger(index)||!x?.editable)throw new Error('这条记录无法编辑，请重新打开。');
  if(!text)throw new Error('关系记录不能为空；如要移除请使用删除。');
  if(text===x.text)return raw;
  const v=decode(x.value).value;
  // Keep the original date/source/evidence and unknown fields. A changed quote
  // does not change its evidence: the knowledge guard must revalidate it.
  const replacement=object(v)?{...v,text}:{text};
  return JSON.stringify(p.items.map((r,i)=>i===index?replacement:r.value));
 }
 function remove(raw,index){
  const p=parse(raw);
  if(!Number.isInteger(index)||index<0||index>=p.items.length)throw new Error('这条记录已经变化，请重新打开。');
  return JSON.stringify(p.items.filter((_,i)=>i!==index).map(x=>x.value));
 }
 return {parse,entries,edit,remove,fingerprint};
}
if(typeof module!=='undefined')module.exports=createHibiyaRelationshipNotesCore();
