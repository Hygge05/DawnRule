'use strict';
function createWorldStateCore(){
 const text=x=>typeof x==='string'?x:'';
 function literal(raw){
  if(typeof raw!=='string')return null;
  try{const v=JSON.parse(raw);return typeof v==='string'?v:null;}catch{}
  if(/^'[^'\\]*'$/.test(raw))return raw.slice(1,-1);
  return null;
 }
 function worldPath(raw){
  const p=literal(raw)??text(raw).trim();
  const dot=p.match(/^世界状态\.(location|current_scene)$/);
  if(dot)return dot[1];
  const bracket=p.match(/^(?:世界状态|\[['"]世界状态['"]\])\[['"](location|current_scene)['"]\]$/);
  return bracket?.[1]||null;
 }
 function placeAtStart(raw,places){
  let best=null,length=0;
  for(const p of places)for(const name of [p.name,...(p.aliases||[])]){
   if(!name||!raw.startsWith(name))continue;
   const tail=raw.slice(name.length);
   if(tail&&!/^(?:[\s，,。；;：:｜|（(]|的?(?:公告栏|校门|门口|门前|门外|入口|出口|走廊|楼梯|楼下|楼上|教室|体育馆|操场|图书馆|自习室|球场|大厅|客厅|厨房|玄关|房间|门边|售票口|检票口|站前|附近|周边|旁|前|后|里|内|外|中))/.test(tail))continue;
   if(name.length>length){best=p;length=name.length;}
  }
  return best;
 }
 function location(raw,places){
  const s=text(raw).trim();if(!s||/前往|途中|→|回忆|计划/.test(s))return null;
  return placeAtStart(s,places);
 }
 function scene(raw,places){
  let s=text(raw).trim();
  if(!s||/[「『“"]/.test(s[0]||''))return null;
  s=s.replace(/^(?:\d{4}-\d{2}-\d{2}\s*)?(?:[【\[]\s*)?(?:(?:当前(?:剧情)?(?:时间|时刻)|剧情时刻|时间|时刻)\s*[:：]?\s*)?(?:[01]\d|2[0-3])[:：][0-5]\d(?:\s*[】\]])?\s*[｜|·，,；;—-]?\s*/,'');
  // Only the primary current-location clause. A departing NPC in the next clause
  // cannot drag the player's location to their destination.
  const clause=s.split(/[，,。；;\n]/)[0].trim();
  if(!clause||/前往|途中|走向|准备|打算|计划|约好|回忆|刚才|曾经|如果|尚未|还没|不在|不再|离开|离校|出发|从.+(?:去|回|到)|往.+走|发生(?:过|的)|的(?:事情|话题|经历|回忆)|传来|来信|发来/.test(clause))return null;
  let main=clause.replace(/^陈予哲(?:当前|现在|此刻)?(?:正在|正|仍然|仍|已经|已)?(?:站在|坐在|待在|身处|位于|在|抵达了?|到达了?|来到了?)\s*/,'');
  if(main===clause)main=clause.replace(/^(?:当前|现在|此刻)?(?:正|仍)?(?:在|位于|身处)\s*/,'');
  return placeAtStart(main,places);
 }
 function assess(world,previous,places){
  const candidate=scene(world?.current_scene,places);if(!candidate)return {kind:'unknown',canRepair:false};
  const current=location(world?.location,places);
  if(current?.id===candidate.id)return {kind:'consistent',canRepair:false,candidate};
  const sceneAdvanced=!!previous&&typeof previous.current_scene==='string'&&world.current_scene!==previous.current_scene;
  const locationUnchanged=!!previous&&world.location===previous.location;
  return {kind:'conflict',candidate,canRepair:sceneAdvanced&&locationUnchanged,reason:sceneAdvanced&&locationUnchanged?'本楼主角场景已更新，location仍是前楼旧值':'两个字段矛盾，但不能确定哪一个较新'};
 }
 function prepare(commands,before,places){
  if(!Array.isArray(commands))return {normalized:0,paired:false};
  let normalized=0;
  for(const cmd of commands){
   const field=worldPath(cmd?.args?.[0]);
   if(!field||cmd.type!=='set'||![2,3].includes(cmd.args.length))continue;
   const value=literal(cmd.args.at(-1));if(value===null||!value.trim())continue;
   // These two fields' old values are intentionally hidden from NPC memory. A
   // guessed three-argument expected value must not prevent a factual update.
   if(cmd.args.length!==2||cmd.args[0]!=='世界状态.'+field)normalized++;
   cmd.args=['世界状态.'+field,JSON.stringify(value)];
  }
  const sceneCmd=[...commands].reverse().find(c=>c?.type==='set'&&worldPath(c.args?.[0])==='current_scene');
  const locCmd=[...commands].reverse().find(c=>c?.type==='set'&&worldPath(c.args?.[0])==='location');
  const newScene=literal(sceneCmd?.args?.at(-1));
  if(newScene===null)return {normalized,paired:false};
  const newLocation=locCmd?literal(locCmd.args?.at(-1)):before?.location;
  const result=assess({...before,location:newLocation,current_scene:newScene},before,places);
  if(!result.canRepair)return {normalized,paired:false};
  const value=JSON.stringify(result.candidate.name);
  if(locCmd)locCmd.args=['世界状态.location',value];
  else commands.push({type:'set',args:['世界状态.location',value],full_match:"_.set('世界状态.location', "+value+");",reason:'主角当前场景明确更新，配对同步漏写的location'});
  return {normalized,paired:true};
 }
 return {literal,worldPath,location,scene,assess,prepare};
}
if(typeof module!=='undefined')module.exports=createWorldStateCore();
