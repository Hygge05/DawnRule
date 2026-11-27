'use strict';
// Dependency-free core. The release builder embeds this factory into index.js.
function createHibiyaMemoryCore() {
 const girls=['藤原千夏','白石澪','橘葵','三浦夏帆','御影玲奈'];
 const blank=x=>x===null||x===undefined||(typeof x==='string'&&!x.trim());
 const boundedInt=(x,max=200)=>!blank(x)&&(typeof x==='number'||typeof x==='string')&&/^\d+$/.test(String(x).trim())&&Number.isSafeInteger(Number(x))&&Number(x)<=max?Number(x):null;
 const names=x=>Array.isArray(x)?[...new Set(x.filter(n=>typeof n==='string'&&n.trim()).map(n=>n.trim()))]:[];
 function readable(knownBy,speakers,source) {
  const audience=names(speakers),holders=names(knownBy);
  return !!(audience.length&&typeof source==='string'&&source.trim()&&audience.every(n=>holders.includes(n)));
 }
 function parseNotes(raw,owner='') {
  if(typeof raw!=='string'||!raw.trim())return [];
  const s=raw.trim();
  if(s.startsWith('[')||s.startsWith('{')){
   try{
    const rows=JSON.parse(s);if(!Array.isArray(rows))return [];
    return rows.filter(r=>r&&typeof r==='object'&&typeof r.text==='string'&&r.text.trim()).map(r=>({
     id:typeof r.id==='string'?r.id:'',text:r.text,source:typeof r.source==='string'?r.source:'',
     learned_on:typeof r.learned_on==='string'?r.learned_on:'',kind:['亲历','转述','推测','公开阅知'].includes(r.kind)?r.kind:'未核验',
     // A relationship record is owned by this character. Its text cannot grant access to others.
     known_by:owner?[owner]:names(r.known_by),legacy:false
    }));
   }catch{return [];}
  }
  // Old prose is retained only for its owner. Untagged global prose is quarantined.
  return s.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(text=>({id:'',text,source:owner?'旧档本角色关系记录（来源待核验）':'',learned_on:'',kind:'未核验',known_by:owner?[owner]:[],legacy:true}));
 }
 function visibleNotes(raw,owner,speakers) {
  return parseNotes(raw,owner).filter(r=>readable(r.known_by,speakers,r.source));
 }
 function completeNoteSchema(raw,owner=''){
  if(typeof raw!=='string')return false;
  const s=raw.trim();if(!s.startsWith('[')&&!s.startsWith('{'))return !!owner;
  try{
   const rows=JSON.parse(s),allowed=['id','text','kind','source','learned_on','known_by'];
   return Array.isArray(rows)&&rows.every(r=>r&&typeof r==='object'&&!Array.isArray(r)&&
    Object.keys(r).every(k=>allowed.includes(k))&&typeof r.text==='string'&&!!r.text.trim()&&
    typeof r.source==='string'&&!!r.source.trim()&&
    ['id','learned_on','kind'].every(k=>r[k]===undefined||typeof r[k]==='string')&&
    (r.known_by===undefined?!!owner:Array.isArray(r.known_by)&&r.known_by.every(n=>typeof n==='string'&&!!n.trim())));
  }catch{return false;}
 }
 function scopedState(stat,speakers) {
  if(!stat||typeof stat!=='object')return null;
  const audience=names(speakers),out={};
  // World position is a narrator continuity anchor, never an NPC fact grant.
  if(stat.世界状态)out.世界状态={date:stat.世界状态.date};
  // Body state is private; current visible symptoms can still be described from the scene itself.
  for(const n of girls.filter(n=>audience.includes(n))){
   const r=stat[n+'关系'];if(!r)continue;
   const rows=parseNotes(r.relationship_notes,n),notes=visibleNotes(r.relationship_notes,n,audience);
   out[n+'关系']={...Object.fromEntries(['closeness','trust','romance','address_to_player','line_exchanged'].filter(k=>k in r).map(k=>[k,r[k]]))};
   if(audience.length===1&&completeNoteSchema(r.relationship_notes,n)&&rows.length===notes.length&&(rows.length||r.relationship_notes==='[]'||r.relationship_notes===''))out[n+'关系'].relationship_notes=r.relationship_notes;
  }
  // Only expose an editable raw field when *all* records passed. Never let a filtered
  // subset masquerade as the full old value of a three-argument MVU set operation.
  const raw=stat.近期关键事实?.recent_facts,rows=parseNotes(raw),visible=visibleNotes(raw,'',audience);
  if(audience.length&&(completeNoteSchema(raw)||raw==='')&&rows.length===visible.length&&(rows.length||raw==='[]'||raw===''))out.近期关键事实={recent_facts:raw};
  return out;
 }
 function normalizeAccess(x){return {knownBy:names(x?.knownBy),source:typeof x?.source==='string'?x.source:''};}
 function accessAfterEdit(previous,next,fields){return previous&&fields.every(k=>String(previous[k]??'')===String(next[k]??''))?normalizeAccess(previous):{knownBy:[],source:''};}
 function validStats(x){const out={};for(const k of ['points','rebounds','assists','steals','blocks']){const n=boundedInt(x?.[k]);if(n===null)return null;out[k]=n;}return out;}
 function statsForSave(x){
  const out={};for(const k of ['points','rebounds','assists','steals','blocks']){if(blank(x?.[k]))out[k]='';else{const n=boundedInt(x[k]);if(n===null)throw new Error('个人数据须为0至200的整数；未记录的项目请留空。');out[k]=n;}}
  if(out.points!==''&&boundedInt(x?.hibiyaScore,300)!==null&&out.points>Number(x.hibiyaScore))throw new Error('个人得分不能高于球队总分。');
  return out;
 }
 function validateScore(x){const hs=boundedInt(x?.hibiyaScore,300),os=boundedInt(x?.opponentScore,300);if(hs===null||os===null)throw new Error('请明确填写双方最终比分（0至300整数），空白不表示0。');if(hs===os)throw new Error('这里记录已结束的正式比赛，最终比分不能相同。');return {hibiyaScore:hs,opponentScore:os};}
 function averages(rows){const stats=(Array.isArray(rows)?rows:[]).map(validStats).filter(Boolean);const out={games:stats.length};for(const k of ['points','rebounds','assists','steals','blocks'])out[k]=stats.length?stats.reduce((n,s)=>n+s[k],0)/stats.length:0;return out;}
 function sportsView(memory,speakers){return {reference:memory?.reference||null,matchRecords:Array.isArray(memory?.matchRecords)?memory.matchRecords:[],records:Array.isArray(memory?.records)?memory.records:[]};}
 function trustPlan(stat,saved){
  const states=JSON.parse(JSON.stringify(saved||{})),bonuses={};
  for(const n of girls){const cur=boundedInt(stat?.[n+'关系']?.closeness,100);if(cur===null)continue;let st=states[n];
   // Initialization never guesses whether historic trust was already paid or intentionally lost.
   if(!st?.initialized||!Number.isFinite(st.maxCloseness)||!Number.isFinite(st.progress)){states[n]={initialized:true,maxCloseness:cur,progress:0};continue;}
   if(cur>st.maxCloseness){const p=Math.max(0,st.progress)+(cur-st.maxCloseness);const b=Math.floor(p/2);states[n]={initialized:true,maxCloseness:cur,progress:p%2};if(b)bonuses[n]=b;}
  }
  return {states,bonuses};
 }
 function promptData(value){
  const clean=JSON.parse(JSON.stringify(value));
  const str=s=>JSON.stringify(s).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/\{/g,'\\u007b').replace(/\}/g,'\\u007d');
  const encode=v=>typeof v==='string'?str(v):Array.isArray(v)?'['+v.map(encode).join(',')+']':v&&typeof v==='object'?'{'+Object.entries(v).map(([k,x])=>str(k)+':'+encode(x)).join(',')+'}':JSON.stringify(v);
  return encode(clean);
 }
 function allowedCommand(command,scope){
  const raw=command?.args?.[0];if(typeof raw!=='string')return false;
  const path=raw.replace(/^['"]|['"]$/g,'');
  const guarded=[...girls.map(n=>n+'关系'),'近期关键事实','世界状态','陈予哲当前状态'];
  if(!guarded.some(root=>path===root||path.startsWith(root+'.')||path.startsWith(root+'[')))return !['stat_data',''].includes(path);
  if(command.type!=='set')return false;
  if(['世界状态.location','世界状态.current_scene','陈予哲当前状态.physical_condition','陈予哲当前状态.fatigue','陈予哲当前状态.injury'].includes(path))return true;
  const parts=path.split('.');if(parts.length!==2)return false;
  return !!(scope?.[parts[0]]&&Object.hasOwn(scope[parts[0]],parts[1]));
 }
 function directorContract(agency,coreIntensity,sceneDensity) {
  const a=['严格玩家控制','有限代行','自然代行'].includes(agency)?agency:'严格玩家控制';
  const c=['克制','标准','充分'].includes(coreIntensity)?coreIntensity:'充分';
  const d=['简洁','标准','细致'].includes(sceneDensity)?sceneDensity:'标准';
  return {
   agency:a,coreIntensity:c,sceneDensity:d,
   playerDialogue:a==='严格玩家控制'?'仅承接玩家已写内容':a==='有限代行'?'低风险日常，无新私人承诺':'日常社交，可作低风险邀请',
   playerThought:a==='严格玩家控制'?'不得新增':a==='有限代行'?'眼前轻微反应，不定长期倾向':'有依据的日常倾向，不定排他关系',
   consequentialChoice:'始终交给玩家',
   npcExpansion:{克制:'集中演出当前回应，保留声线与具体内容',标准:'完整回应、自己的看法及紧邻话题的补充',充分:'充分展开当前人物的回应、做法、态度层次与声线'}[c],
   ordinaryTarget:{克制:[600,900],标准:[900,1400],充分:[1400,2000]}[c],
   detailFocus:{简洁:'保留必要位置、物件与有意义的动作',标准:'均衡穿插动作、空间和少量感官细节',细致:'增加与当前互动有关的感官、动作过程和空间变化'}[d],
   inputRenderShare:{严格玩家控制:'80%',有限代行:'60%',自然代行:'30%'}[a],
   continuationCap:{严格玩家控制:'20%',有限代行:'40%',自然代行:'70%'}[a],
   renderFirstThenContinue:true,longerInputLessContinuation:true,
   targetIsSoft:true,stopAtPlayerDecision:true,noCoreMeansDormant:true,knowledgeExpansion:false
  };
 }

 function lengthBudget(contract,inputLength){
  // Hard per-turn character budget. Render share follows the player's input length;
  // the previous reply's length is never a reference.
  const share={严格玩家控制:0.8,有限代行:0.6,自然代行:0.3}[contract.agency]??0.8;
  const base={克制:900,标准:1400,充分:2000}[contract.coreIntensity]??2000;
  const ceiling=Math.round(base*(contract.sceneDensity==='简洁'?0.8:1));
  const L=Math.max(0,Math.floor(Number(inputLength)||0));
  const renderMin=Math.max(150,Math.round(L*1.2));
  const renderMax=Math.max(150,Math.min(Math.round(L*2),Math.max(Math.round(L*1.2),Math.round(ceiling*share))));
  const continuationMax=Math.max(0,Math.min(Math.round(ceiling*(1-share)),ceiling-renderMax));
  return {inputChars:L,ceiling,renderMin,renderMax,continuationMax,totalMax:renderMax+continuationMax};
 }
 return {girls,blank,boundedInt,names,readable,parseNotes,visibleNotes,scopedState,normalizeAccess,accessAfterEdit,validStats,statsForSave,validateScore,averages,sportsView,trustPlan,promptData,allowedCommand,directorContract,lengthBudget};
}
if(typeof module!=='undefined')module.exports=createHibiyaMemoryCore();
