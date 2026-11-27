(() => {
'use strict';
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
 function sportsView(memory,speakers){return {reference:readable(memory?.reference?.knownBy,speakers,memory?.reference?.source)?memory.reference:null,matchRecords:(memory?.matchRecords||[]).filter(r=>readable(r?.knownBy,speakers,r?.source)),records:(memory?.records||[]).filter(r=>readable(r?.knownBy,speakers,r?.source))};}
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
   ordinaryTarget:'无最低字数；只在当前实际有内容时展开',
   ordinaryMax:{克制:900,标准:1400,充分:2000}[c],
   detailFocus:{简洁:'保留必要位置、物件与有意义的动作',标准:'均衡穿插动作、空间和少量感官细节',细致:'增加与当前互动有关的感官、动作过程和空间变化'}[d],
   renderFirstThenContinue:true,longerInputLessContinuation:true,
   targetIsSoft:true,stopAtPlayerDecision:true,noCoreMeansDormant:true,knowledgeExpansion:false
  };
 }

 function lengthBudget(contract,inputLength){
  // One hard ceiling for the entire novel body. No forced input-expansion minimum,
  // render share, or continuation quota: those were removed in preset 5.15.0.
  const base={克制:900,标准:1400,充分:2000}[contract.coreIntensity]??2000;
  const ceiling=Math.round(base*(contract.sceneDensity==='简洁'?0.8:1));
  const L=Math.max(0,Math.floor(Number(inputLength)||0));
  // Non-binding guidance ONLY for ordinary short-message encounters, never a target.
  const shortSceneHint={克制:'一段必要回应即可，通常远短于上限',标准:'当前话题说完整即可，不自动新增第二件事',充分:'有实际互动才充分展开，不强制独白'}[contract.coreIntensity];
  return {inputChars:L,ceiling,totalMax:ceiling,shortSceneHint};
 }
 return {girls,blank,boundedInt,names,readable,parseNotes,visibleNotes,scopedState,normalizeAccess,accessAfterEdit,validStats,statsForSave,validateScore,averages,sportsView,trustPlan,promptData,allowedCommand,directorContract,lengthBudget};
}

const MemoryCore=createHibiyaMemoryCore();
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

const RelationshipNotesCore=createHibiyaRelationshipNotesCore();
'use strict';
// No network, DOM, storage, eval or model calls. Unknown evidence stays unknown.
function createHibiyaAutoMemoryCore(recordParser){
 const text=x=>typeof x==='string'?x:'';
 const uniq=x=>[...new Set(x)];
 const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 function story(raw){return text(raw).replace(/<(UpdateVariable|Analysis|analysis|thinking|think|status_current_variables)\b[^>]*>[\s\S]*?<\/\1\s*>/g,'').replace(/```(?:json|javascript|js)?[\s\S]*?```/g,'').trim();}
 function unquote(s){return s.replace(/[「“"][^」”"\n]*[」”"]/g,'');}
 const meta=s=>/^\s*(?:\[OOC\]|OOC[:：]|【作者|（作者|\(OOC|请(?:检查|修复|修改|重写|调整)|(?:世界书|预设|模型|后台|系统)[：:])/i.test(s);
 const negative=s=>/不是|并非|不像|没有|不在|不认识|未曾|回忆|想起|刚才|昨天|曾经|听说|如果|假如|打算|准备/.test(s);
 function hash(s){let n=2166136261;for(let i=0;i<s.length;i++){n^=s.charCodeAt(i);n=Math.imul(n,16777619);}return (n>>>0).toString(16);}
 function speech(raw){
  const s=story(raw);if(meta(s)||/心想|心里|暗想|暗自|回忆起|脑海|内心独白/.test(s))return [];
  const quoted=[...s.matchAll(/[「“"]([^」”"\n]{1,800})[」”"]/g)];
  if(quoted.length){
   return quoted.filter(m=>{
    const prefix=s.slice(0,m.index).split(/[。！？\n，,]/).at(-1).trim();
    if(/^(?:我|陈予哲)[^说问喊]{0,20}(?:说|问|喊|回答|回复)/.test(prefix)&&!/听见|听到|看见|看到|转述|读到|引用|让她|让他/.test(prefix))return true;
    return !/(?:她|他|女生|男生|千夏|澪|葵|夏帆|玲奈|悠真)(?:[^，,。]{0,12})(?:说|问|喊|回答|回复|发来)/.test(prefix);
   }).map(m=>m[1].trim()).filter(Boolean);
  }
  if(/(?:走到|走向|走出|走进|离开|来到|转身|看着|看向|背起|拿起|伸手|点头|微笑|碰到|撞到|发色|短发|长发|女生|心想|想起|场景|设定|世界书|预设)/.test(s))return [];
  return s.length<=800&&/^(?:我叫|我是|我来自|我今天|我昨天|我刚|我之前|我们|你|谢谢|你好|比赛|赢了|对不起|是的|不是|嗯|好|没关系)/.test(s)?[s]:[];
 }
 function aliases(name){
  const fixed={'藤原千夏':['千夏','藤原同学'],'白石澪':['白石同学'],'橘葵':['橘同学'],'三浦夏帆':['夏帆','三浦同学'],'御影玲奈':['玲奈','御影同学']};
  return uniq([name,...(fixed[name]||(name.length===4?[name.slice(-2),name.slice(0,2)+'同学']:[]))]).filter(x=>x.length>=2);
 }
 function namesIn(s,names){return names.filter(n=>aliases(n).some(a=>s.includes(a)));}
 function userFocus(raw,catalog,names){
  const s=unquote(story(raw));if(meta(s))return {change:false,actors:[]};
  const clauses=s.split(/[。！？\n]/).filter(Boolean);
  for(const clause of clauses){
   if(/(?:我|陈予哲)(?:现在|转身|直接|走过去)?(?:对|向|跟|和|与)|(?:叫住|问候|迎向|回应|找到|招呼)/.test(clause)&&!negative(clause)){
    const direct=clause.replace(/^(?:[\s\S]*?)(?:(?:我|陈予哲)(?:现在|转身|直接|走过去)?(?:对|向|跟|和|与)|叫住|问候|迎向|回应|找到|招呼)/,'').split(/[，,；;：:]/)[0];
    const actors=namesIn(direct,names);if(actors.length)return {change:true,actors};
   }
  }
  const looks=catalog.filter(c=>c.primary.some(k=>s.includes(k))&&c.secondary.some(k=>s.includes(k)));
  if(looks.length||/(?:一个|另一[个位名]?|有个|一名).{0,90}(?:女生|少女|男生)/.test(s)){
   const ambiguous=/另一个|另一名|两[名个位]|分别|旁边.*(?:女生|少女)/.test(s);
   return {change:true,actors:looks.length===1&&!ambiguous&&!negative(s)?[looks[0].name]:[],anonymous:!ambiguous&&!negative(s)};
  }
  const move=!/明天|后天|打算|准备|如果|假如|计划|想去/.test(s)&&/(?:^|[。！？\n])(?:我|陈予哲)(?:[^。！？\n]{0,18})(?:走出|走进|离开|前往|出门|回家|去另|去找|去见|去往|返回|转场)|^\s*[（(]地图移动|^(?:第二天|翌日|场景切换|切换场景)/.test(s);
  return {change:move,actors:[]};
 }
 function arrivals(raw,names){
  const full=story(raw),s=unquote(full),out=[];
  for(const n of names)if(new RegExp('[「“"](?:我叫|我的名字是|我是)'+escape(n)+'(?:[。！!，,」”"]|[\\s])').test(full))out.push(n);
  for(const clause of s.split(/[。！？\n]/)){
   if(negative(clause))continue;
   for(const n of names)for(const a of aliases(n))if(new RegExp('^\\s*'+escape(a)+'(?:正|已经|刚刚|刚|又)?(?:推门进来|走了过来|走到(?:我|陈予哲)(?:面前|身边)|来到(?:我|陈予哲)(?:面前|身边)|站在(?:我|陈予哲)(?:面前|身边)|发来(?:消息|信息))').test(clause))out.push(n);
   for(const n of names)for(const a of aliases(n))if(new RegExp('^\\s*'+escape(a)+'[^。！？]{0,40}(?:看向|看着|朝|向|对)(?:我|陈予哲|这边)(?:挥手|点头|笑|[，,。\\s]|$)').test(clause))out.push(n);
  }
  return uniq(out);
 }
 function departed(raw,actors){
  const s=unquote(story(raw)),out=[];
  for(const clause of s.split(/[。！？\n]/)){
   if(negative(clause))continue;
   for(const n of actors){const heads=[...aliases(n),...(actors.length===1?['她','他','女生','男生']:[])];
    if(heads.some(a=>new RegExp('^\\s*'+escape(a)+'(?:[^，,；;]{0,20})(?:已离开|已经离开|离开了|走远了|消失在|转身离开|独自走进|独自走向)').test(clause)))out.push(n);
   }
  }
  return uniq(out);
 }
 function plan(chat,catalog,names){
  names=names.filter(n=>n!=='陈予哲');let actors=[],start=0,rows=[],lastUser=-1,anonymousStart=-1;
  const list=Array.isArray(chat)?chat:[];
  for(let i=Math.max(0,list.length-4000);i<list.length;i++){
   const m=list[i],body=story(m?.mes);if(m?.is_system||!body)continue;
   if(m.is_user){lastUser=i;const f=userFocus(body,catalog,names);if(f.change){actors=f.actors;start=i;anonymousStart=!actors.length&&f.anonymous?i:-1;}}
   else if(!actors.length){const a=arrivals(body,names);if(a.length){
    const intro=a.length===1&&new RegExp('[「“"](?:我叫|我的名字是|我是)'+escape(a[0])).test(body);
    if(intro&&anonymousStart>=0&&i-anonymousStart<=8){start=anonymousStart;for(const r of rows)if(r.index>=start&&!r.actors.length)r.actors=[...a];}
    else start=i;
    actors=a;anonymousStart=-1;
   }}
   const holders=[...actors];rows.push({index:i,actors:holders,body,raw:text(m.mes),isUser:!!m.is_user,speech:m.is_user?speech(body):[],hash:hash(text(m.mes))});
   if(!m.is_user){const gone=departed(body,actors);if(gone.length){actors=actors.filter(n=>!gone.includes(n));if(!actors.length){start=i+1;anonymousStart=-1;}}}
  }
  const own=rows.filter(r=>actors.length&&r.actors.length&&actors.every(n=>r.actors.includes(n)));
  const visible=rows.filter(r=>r.index>=start||own.includes(r));
  // Always retain the current user action. Old scene exits do not erase it.
  if(lastUser>=0&&!visible.some(r=>r.index===lastUser)){const r=rows.find(r=>r.index===lastUser);if(r)visible.push(r);}
  return {actors,start,lastUser,rows,visibleIndices:visible.map(r=>r.index)};
 }
 function proof(note,owner,p){
  const e=note?.evidence;if(!e||!Number.isInteger(e.message_id)||typeof e.quote!=='string'||!e.quote.trim()||e.quote.length>800)return false;
  const row=p.rows.find(r=>r.index===e.message_id);if(!row?.isUser||!row.actors.includes(owner))return false;
  if(e.message_hash&&e.message_hash!==row.hash)return false;
  return note.text===e.quote&&row.speech.some(q=>q===e.quote);
 }
 // Relationship summaries and verbatim speech evidence have different formats.
 // The summarizing model judges meaning; this gate checks shape and provenance.
 // Dates and relative time words inside the summary are accepted as written (4.14.0);
 // the backend still stores learned_on separately.
 function relationTextReason(value,owner){
  const s=text(value).trim();
  if(s.length<24||s.length>360)return '字数不在24～360之间';
  if(!s.includes('陈予哲'))return '未提及陈予哲';
  if(!aliases(owner).some(n=>s.includes(n)))return '未提及本角色';
  if(/[\r\n「」“”"‘’]/.test(s))return '含引号或换行';
  if(/[我你您咱俺]/.test(s.replace(/自我介绍/g,'')))return '含第一或第二人称';
  if(/(?:来源|日期|证据|text|source|evidence)\s*[:：]/.test(s))return '含字段标签';
  if(/似乎|好像|仿佛|可能已经|或许|暗自猜测|内心泛起/.test(s))return '含推测措辞';
  const sentences=s.match(/[^。！？!?]+[。！？!?]/g)||[];
  if(sentences.length<1||sentences.length>2||sentences.join('')!==s||/[！？!?]/.test(s))return '不是1～2个完整陈述句';
  // A lasting relationship event, rather than greetings or incidental motions.
  if(!/初次|首次|第一次|正式交谈|相识|认识|互通姓名|交换姓名|自我介绍|确认班级|帮助|协助|共同完成|借出|借给|归还|交换.{0,8}(?:LINE|联系方式)|约定|承诺|兑现|赴约|取消.{0,8}约|误会|澄清|道歉.{0,12}(?:接受|和解)|和解|拒绝|边界|守密|保密|交往|分手|告白|信任|可靠|支持|照顾|坦白|承认|说明|介绍|身份|纠正/.test(s))return '缺少长期关系事件关键词';
  return '';
 }
 function relationText(value,owner){return relationTextReason(value,owner)?'':text(value).trim();}
 function relationRefs(entry,owner,p,currentReply){
  // An empty or partially invalid message_ids list falls back to this encounter's own floors (4.14.0).
  let requested=entry?.evidence?.message_ids;
  if(!Array.isArray(requested)||!requested.length)requested=undefined;
  else requested=requested.filter(i=>Number.isInteger(i)).slice(0,16);
  const eligible=p.rows.filter(r=>r.index>=p.start&&r.actors.includes(owner));
  let selected=requested?requested.map(i=>eligible.find(r=>r.index===i)).filter(Boolean):eligible.slice(-12);
  if(!selected.length)selected=eligible.slice(-12);
  const body=story(currentReply);
  if(body&&entry?.evidence?.current_reply!==false){
   // Current reply can support a summary before MVU has persisted that floor.
   selected=[...selected,{index:p.lastUser+1,body,actors:[owner]}];
  }
  selected=selected.filter((r,i,a)=>a.findIndex(v=>v.index===r.index)===i);
  if(!selected.length||!selected.some(r=>r.index>=p.lastUser))return null;
  return selected.map(r=>({message_id:r.index,scene_hash:hash(r.body)}));
 }
 const rejected=[];
 function lastRejected(){const out=rejected.slice();rejected.length=0;return out;}
 function relationFactDetail(entry,owner,p,currentReply){
  const raw=text(entry?.text).trim();
  if(!p.actors.includes(owner))return {reason:'本角色不在本轮实际交流对象内'};
  const textReason=relationTextReason(raw,owner);if(textReason)return {reason:textReason};
  const summary=raw,refs=relationRefs(entry,owner,p,currentReply);
  if(!refs)return {reason:'本场相遇没有可引用的楼层'};
  const bodies=refs.map(e=>p.rows.find(r=>r.index===e.message_id)?.body||story(currentReply));
  // Do not merely paste either party's chat sentence into the fact field.
  if(bodies.some(b=>b.includes(summary)||speech(b).includes(summary)))return {reason:'摘抄了原文句子而不是总结'};
  const source=bodies.join('\n');
  const names=['藤原千夏','白石澪','橘葵','三浦夏帆','御影玲奈','佐伯悠真'];
  if(names.filter(n=>n!==owner).some(n=>aliases(n).some(a=>summary.includes(a)&&!source.includes(a))))return {reason:'提及了本场景未出现的其他人物'};
  // Explicit outcome claims need the corresponding event in the source scene.
  const outcomes=[[/互通姓名|交换姓名|自我介绍|初步认识|初次相识/,/我叫|我是|名字|姓名|介绍/], [/交换.{0,8}(?:LINE|联系方式)/,/LINE|联系方式/], [/确认交往|成为恋人|正式交往/,/交往|恋人|男朋友|女朋友/], [/分手/,/分手/], [/借给|借出|归还/,/借|还/]];
  if(outcomes.some(([claim,needed])=>claim.test(summary)&&!needed.test(source)))return {reason:'声称的结果在本场原文里没有依据'};
  if([...summary.matchAll(/\d+(?:比|分|组|号|点|分钟)/g)].some(m=>!source.includes(m[0])))return {reason:'数字在本场原文里没有依据'};
  return {summary,refs};
 }
 function relationFact(entry,owner,p,currentReply){
  const d=relationFactDetail(entry,owner,p,currentReply);
  if(d.reason){rejected.push({owner,text:text(entry?.text).trim().slice(0,200),reason:d.reason});return null;}
  return d;
 }
 function relationProof(note,owner,p){
  if(note?.format!=='relationship_fact_v1'||!relationText(note.text,owner))return false;
  const e=note.evidence;
  if(e?.owner!==owner||e.summary_hash!==hash(note.text)||!Array.isArray(e.references)||!e.references.length)return false;
  return e.references.every(ref=>{
   const row=p.rows.find(r=>r.index===ref?.message_id);
   return row&&row.actors.includes(owner)&&ref.scene_hash===hash(row.body);
  });
 }

 function records(raw){if(recordParser)return recordParser.entries(raw);try{const a=JSON.parse(raw||'[]');return Array.isArray(a)?a:null;}catch{return null;}}
 function notes(raw){return records(raw)||[];}
 function recall(stat,p){
  const project=x=>x.format==='relationship_fact_v1'?({text:x.text,kind:'关系事实',source:'本角色实际参与场景的客观总结；仅限原有知情范围'}):({text:x.text,kind:'转述',source:'陈予哲第'+x.evidence.message_id+'楼实际发言，只证明他说过',evidence:{message_id:x.evidence.message_id,quote:x.text}});
  const out={};for(const n of p.actors){const raw=stat?.[n+'关系']?.relationship_notes;
   if(p.actors.length===1)out[n]=notes(raw).filter(x=>x?.format==='relationship_fact_v1'?relationProof(x,n,p):proof(x,n,p)).map(project);
  }
  out.common=notes(stat?.近期关键事实?.recent_facts).filter(x=>p.actors.length&&p.actors.every(n=>Array.isArray(x?.known_by)&&x.known_by.includes(n)&&proof(x,n,p))).map(x=>({...project(x),known_by:[...p.actors]}));
  return out;
 }
 function scope(stat,p){
  const out={};if(stat?.世界状态)out.世界状态={date:stat.世界状态.date};
  for(const n of p.actors){const r=stat?.[n+'关系'];if(r)out[n+'关系']=Object.fromEntries(['closeness','trust','romance','address_to_player','line_exchanged'].filter(k=>k in r).map(k=>[k,r[k]]));}
  return out;
 }
 function literal(raw){if(typeof raw!=='string')return null;try{return JSON.parse(raw);}catch{}if(/^'[^'\\]*'$/.test(raw))return raw.slice(1,-1);return null;}
 function commandPath(raw){
  const s=literal(raw)??raw;if(typeof s!=='string')return null;
  const path=s.replace(/\[['"]([^'"\\]+)['"]\]/g,'.$1').replace(/\[(\d+)\]/g,'.$1').replace(/^\./,'').trim();
  if(!path||/[\[\](){}+]|__proto__|constructor|prototype/.test(path)||path==='stat_data'||path.startsWith('stat_data.'))return null;
  return path;
 }
 function prepare(commands,stat,p,currentReply=''){
  const keep=[];const working={};
  for(const original of commands){const path=commandPath(original?.args?.[0]);if(!path)continue;
   const c={...original,args:[path,...original.args.slice(1)]};
   const m=typeof path==='string'?path.match(/^(.*关系)\.relationship_notes$|^(近期关键事实)\.recent_facts$/):null;
   if(!m){keep.push(c);continue;}
   if(c.type!=='set'||![2,3].includes(c.args.length)||!p.actors.length)continue;
   const root=m[1]||m[2],field=m[1]?'relationship_notes':'recent_facts',owner=m[1]?m[1].slice(0,-2):'';
   if(owner&&(!p.actors.includes(owner)||!stat?.[root]))continue;
   const incoming=literal(c.args.at(-1));if(typeof incoming!=='string')continue;
   let add;try{add=JSON.parse(incoming);if(!Array.isArray(add))continue;}catch{continue;}
   const raw=working[path]??stat?.[root]?.[field]??'[]',old=records(raw);
   if(!old)continue;
   let accepted=0;
   for(const x of add){
    if(owner){
     const fact=relationFact(x,owner,p,currentReply);if(!fact)continue;
     const id='relation:'+hash(root+'|'+JSON.stringify(fact.refs)+'|'+fact.summary);
     if(old.some(r=>r?.id===id||(r?.format==='relationship_fact_v1'&&r.text===fact.summary&&r.evidence?.references?.some(a=>fact.refs.some(b=>a.message_id===b.message_id&&a.scene_hash===b.scene_hash)))))continue;
     old.push({id,text:fact.summary,format:'relationship_fact_v1',kind:'关系事实',source:'本角色实际参与的第'+fact.refs.map(r=>r.message_id).join('、')+'楼剧情',learned_on:stat?.世界状态?.date||'',evidence:{owner,summary_hash:hash(fact.summary),references:fact.refs}});accepted++;continue;
    }
    if(old.some(r=>r?.id&&r.id===x?.id&&r.text===x.text))continue;
    const holders=owner?[owner]:p.actors.filter(n=>Array.isArray(x?.known_by)&&x.known_by.includes(n));
    if(!holders.length||!holders.every(n=>proof(x,n,p)))continue;
    const row=p.rows.find(r=>r.index===x.evidence.message_id);
    const id='auto:'+hash(root+'|'+row.index+'|'+row.hash+'|'+x.text);
    if(old.some(r=>r?.id===id))continue;
    old.push({id,text:x.text,kind:'转述',source:'陈予哲实际发言，第'+row.index+'楼；只证明他说过这段话',learned_on:row.index===p.lastUser?stat?.世界状态?.date||'':'',...(owner?{}:{known_by:holders}),evidence:{message_id:row.index,quote:x.text,message_hash:row.hash}});accepted++;
   }
   if(accepted){working[path]=JSON.stringify(old);keep.push({...c,args:[path,JSON.stringify(working[path])]});}
  }
  return keep;
 }
 function normalized(s){return story(s).replace(/<[^>]*>/g,'').replace(/\s+/g,'').trim();}
 function contentText(c){return typeof c==='string'?c:Array.isArray(c)?c.filter(x=>x?.type==='text'&&typeof x.text==='string').map(x=>x.text).join('\n'):'';}
 function historyFilter(messages,p){
  if(!Array.isArray(messages))return messages;
  const current=p.rows.find(r=>r.index===p.lastUser);if(!current)return messages;
  const indexed=p.rows.map(r=>({...r,normalized:normalized(r.body)}));
  const match=(a,b)=>!!b&&(a===b||(b.length>=16&&a.includes(b))||(a.endsWith(b)&&/^[^，,。！？；;]{1,40}[:：]$/.test(a.slice(0,-b.length))));
  if(!messages.some(m=>m.role==='user'&&match(normalized(contentText(m.content)),normalized(current.body))))return messages;
  return messages.filter(m=>{
   if(!['user','assistant'].includes(m.role))return true;
   const body=normalized(contentText(m.content)),hits=indexed.filter(r=>r.isUser===(m.role==='user')&&match(body,r.normalized));
   return !hits.length||hits.some(r=>p.visibleIndices.includes(r.index));
  }).map(m=>{
   if(m.role!=='assistant')return m;
   const clean=s=>s.replace(/<UpdateVariable\b[^>]*>[\s\S]*?<\/UpdateVariable\s*>/g,'');
   if(typeof m.content==='string')return {...m,content:clean(m.content)};
   if(Array.isArray(m.content))return {...m,content:m.content.map(x=>x?.type==='text'?{...x,text:clean(text(x.text))}:x)};
   return m;
  });
 }
 function textFilter(prompt,p){
  const current=p.rows.find(r=>r.index===p.lastUser);if(typeof prompt!=='string'||!current||!prompt.includes(current.body))return prompt;
  let out=prompt;
  for(const r of p.rows)if(r.raw!==r.body&&r.raw.includes('<UpdateVariable')&&out.includes(r.raw))out=out.split(r.raw).join(p.visibleIndices.includes(r.index)?r.body:'[其他人物的早前场景已隔离]');
  for(const r of p.rows.filter(r=>!p.visibleIndices.includes(r.index))){
   if(p.rows.some(v=>p.visibleIndices.includes(v.index)&&v.body.includes(r.body)))continue;
   if(r.body.length<16){
    const re=new RegExp('(^|\\n)([^\\n]{1,40}[:：]\\s*)?'+escape(r.body)+'(?=\\r?\\n|$)','g');
    out=out.replace(re,(_m,lead,role)=>lead+(role||'')+'[其他人物的早前场景已隔离]');continue;
   }
   out=out.split(r.body).join('[其他人物的早前场景已隔离]');
  }return out;
 }
 return {relationText,relationTextReason,relationProof,story,speech,userFocus,arrivals,departed,plan,hash,proof,notes,recall,scope,prepare,commandPath,historyFilter,textFilter,lastRejected};
}

const AutoMemoryCore=createHibiyaAutoMemoryCore(RelationshipNotesCore);
function createHibiyaAffinityCore(){
 const GIRLS=['藤原千夏','白石澪','橘葵','三浦夏帆','御影玲奈'];
 // Galgame pace: heroines warm up in weeks, not months.
 const TURN_CAP={closeness:4,trust:3,romance:4};
 const DAY_CAP={closeness:10,trust:6,romance:8};
 const ROMANCE_GATE=5; // one real conversation is enough for romance to start moving
 const text=x=>typeof x==='string'?x:'';
 const clamp=n=>Math.max(0,Math.min(100,Math.round(Number(n)||0)));
 function unquote(raw){const s=text(raw).trim();try{const v=JSON.parse(s);if(typeof v==='string')return v;}catch{}const m=s.match(/^'([^'\\]*)'$/);return m?m[1]:s;}
 // The schema has no basketball fields; scores and stats live in the panel's own archive.
 function stripStrayPaths(commands){
  const keep=[],notes=[];
  for(const cmd of commands){
   const path=unquote(cmd?.args?.[0]);
   if(/^(比赛状态|比赛记分板|比赛进程|赛事状态|比赛)[.\[]/.test(path)){notes.push('比赛数据不是MVU字段，已丢弃：'+path);continue;}
   keep.push(cmd);
  }
  return {keep,notes};
 }
 function dayKey(date,name,field){return [text(date)||'nodate',name,field].join('|');}
 function guardScalars(commands,before,opts){
  const notes=[],ledger=opts&&opts.ledger?opts.ledger:{},date=opts&&opts.date||'',floor=opts&&Number.isInteger(opts.floor)?opts.floor:-1;
  const touched={};
  for(const cmd of commands){
   if(cmd?.type!=='set'||!Array.isArray(cmd.args))continue;
   const path=unquote(cmd.args[0]);const m=path.match(/^(.+)关系\.(closeness|trust|romance)$/);
   if(!m||!GIRLS.includes(m[1]))continue;
   const name=m[1],field=m[2];
   const current=clamp(before?.[name+'关系']?.[field]);
   const raw=Number(unquote(cmd.args.at(-1)));if(!Number.isFinite(raw))continue;
   let target=Math.round(raw);
   // A wrong "old value" is read as the model's intended delta, never as an absolute.
   if(cmd.args.length===3){
    const old=Number(unquote(cmd.args[1]));
    if(Number.isFinite(old)&&Math.round(old)!==current){
     target=current+(Math.round(raw)-Math.round(old));
     notes.push(`${name}.${field} 原值${Math.round(old)}与实际${current}不符，按增量应用→${target}`);
    }
   }
   let delta=target-current;
   if(delta>0){
    let cap=TURN_CAP[field];
    if(field==='romance'){
     const close=clamp(before?.[name+'关系']?.closeness);
     if(close<ROMANCE_GATE){cap=0;notes.push(`${name} 亲近${close}未到${ROMANCE_GATE}，恋爱值暂不增长`);}
    }
    if(delta>cap){notes.push(`${name}.${field} 增量+${delta}超过单轮上限+${cap}，已截断`);delta=cap;}
    const key=dayKey(date,name,field),rec=ledger[key]||{total:0,floor:-1};
    // Re-generating the same floor replaces its contribution instead of stacking.
    const used=(floor>=0&&rec.floor===floor)?Math.max(0,rec.total-(rec.last||0)):rec.total;
    const room=Math.max(0,DAY_CAP[field]-used);
    if(delta>room){notes.push(`${name}.${field} 今日累计已达${used}，本轮只能再+${room}`);delta=room;}
    touched[key]={total:used+delta,floor,last:delta};
   }else if(delta<-15){notes.push(`${name}.${field} 单轮降幅${delta}过大，已截断为-15`);delta=-15;}
   target=clamp(current+delta);
   if(target===current){cmd.__drop=true;continue;}
   cmd.args=[path,String(current),String(target)];
  }
  return {commands:commands.filter(c=>!c.__drop),notes,ledger:touched};
 }
 return {GIRLS,TURN_CAP,DAY_CAP,ROMANCE_GATE,unquote,stripStrayPaths,guardScalars,dayKey};
}
const AffinityCore=createHibiyaAffinityCore();
const EMBEDDED_REFERENCE_DATA = {"version":"4.14.0","characters":["藤原千夏","白石澪","橘葵","三浦夏帆","御影玲奈","佐伯悠真","神谷大地","安藤拓真","田所修平","成濑怜司","白川宗一郎","篠原圭吾","瀬川直哉","榊原怜央","黒川武尊","久世圭介"],"schema":{"世界状态":{"date":"2026-04-08","location":"陈予哲家","current_scene":"07:15，日比谷高校入学当天早晨。陈予哲在自己家中，已起床并完成大部分出门准备，第一次正式穿着校服，书包、手机、钱包及入学材料备妥，准备前往学校；父亲已出门工作。"},"陈予哲当前状态":{"physical_condition":"正常","fatigue":"无","injury":"无"},"藤原千夏关系":{"closeness":0,"trust":0,"romance":0,"address_to_player":"未形成固定称呼","line_exchanged":false,"relationship_notes":"[]"},"白石澪关系":{"closeness":0,"trust":0,"romance":0,"address_to_player":"未形成固定称呼","line_exchanged":false,"relationship_notes":"[]"},"橘葵关系":{"closeness":0,"trust":0,"romance":0,"address_to_player":"未形成固定称呼","line_exchanged":false,"relationship_notes":"[]"},"三浦夏帆关系":{"closeness":0,"trust":0,"romance":0,"address_to_player":"未形成固定称呼","line_exchanged":false,"relationship_notes":"[]"},"御影玲奈关系":{"closeness":0,"trust":0,"romance":0,"address_to_player":"未形成固定称呼","line_exchanged":false,"relationship_notes":"[]"},"近期关键事实":{"recent_facts":"[]"}},"competitions":[{"id":"0","name":"关东大会东京预选","rounds":["第一轮","第二轮","第三轮","第四轮","第五轮","第六轮（16强决定战）","第七轮（八强决定战）","八强赛","半决赛","决赛","第三名决定赛","第五至八名排序赛"],"results":["冠军","亚军","季军","第四名","第五名","第六名","第七名","第八名","六强","四强","八强","十六强","三十二强","六十四强","首轮止步","未参赛"],"pool":"tokyo","note":"分区淘汰与名次决定赛；种子和轮空不同，早期轮次以所在签位为准。"},{"id":"1","name":"关东大会","rounds":["A组第一轮","A组八强赛","A组半决赛","A组决赛","B组第一轮","B组八强赛","B组半决赛","B组决赛"],"results":["A组冠军","A组亚军","A组并列季军（四强）","A组八强","A组首轮止步","B组冠军","B组亚军","B组并列季军（四强）","B组八强","B组首轮止步","未参赛"],"pool":"kanto","note":"A/B各16队各自淘汰，不跨组争总冠军；各组半决赛败者并列第三。名单是地区候选库，实际参赛与分组取决于资格。"},{"id":"2","name":"Inter-High东京预选","rounds":["第一轮","第二轮","第三轮","第四轮","第五轮","第六轮","八强决定战","四强决定战","名次预备战","名次决定战","决胜循环赛第1场","决胜循环赛第2场","决胜循环赛第3场"],"results":["冠军","亚军","季军","第四名","第五名","第六名","第七名","第八名","六强","四强","八强","十六强","三十二强","六十四强","首轮止步","未参赛"],"pool":"tokyo","note":"前段淘汰，末段四队决胜循环赛；不是半决赛接决赛。名次按实际排序记录。"},{"id":"3","name":"全国Inter-High","rounds":["第一轮","第二轮","第三轮（16强赛）","八强赛","半决赛","决赛"],"results":["冠军","亚军","并列季军（四强）","八强","十六强","三十二强","首轮止步","未参赛"],"pool":"national","note":"单败淘汰，无第三名决定赛。此处为世界线全国候选库，非2026实际出场名单，不固定现实赛果。"},{"id":"4","name":"新人战支部预选","rounds":["第一轮","第二轮","第三轮","第四轮","第五轮（如签表设置）","八强资格决定战","支部排名赛（如公告设置）"],"results":["支部出线","支部未出线","首轮止步","未参赛"],"pool":"tokyo","note":"各支部上位8队进入本大会；所处支部决定可交手范围。未来签表尚待发布，此处展示常见阶段，不伪造固定决赛。"},{"id":"5","name":"Winter Cup东京第二次预选","rounds":["八强赛","半决赛","代表决定赛／决赛"],"results":["冠军","亚军","四强","八强","未参赛"],"pool":"tokyo","note":"参加者来自第一次预选上位8队。资格与最终名额按当届规程；此处列东京候选库，不代表全部已获第二次预选资格。"},{"id":"6","name":"Winter Cup全国赛","rounds":["第一轮","第二轮","第三轮（16强赛）","八强赛","半决赛","决赛"],"results":["冠军","亚军","并列季军（四强）","八强","十六强","三十二强","首轮止步","未参赛"],"pool":"national","note":"男子60队单败淘汰；首轮含轮空，第三轮为16强赛，不另加一轮16强。无第三名决定赛。"},{"id":"7","name":"新人战本大会","rounds":["第一轮","第二轮","第三轮","八强决定战","四强决定战","决胜循环赛第1场","决胜循环赛第2场","决胜循环赛第3场","名次决定赛"],"results":["冠军","亚军","季军","第四名","第五名","第六名","第七名","第八名","六强","四强","八强","十六强","三十二强","六十四强","首轮止步","未参赛"],"pool":"tokyo","note":"支部出线队与有资格的种子参加，后段为决胜循环赛及名次决定赛；未来具体签表待公告。"},{"id":"8","name":"关东新人大会","rounds":["第一轮","八强赛","半决赛","决赛"],"results":["冠军","亚军","并列季军（四强）","八强","十六强","首轮止步","未参赛"],"pool":"kanto","note":"各都县代表共16队淘汰赛。未来具体参赛队依资格产生。"}],"pools":{"tokyo":["INDIAINTERNATIONAL","かえつ有明","サレジアン国際学園世田谷","三田国際科学学園","上野学園","世田谷学園","中央大杉並","中央大附","中央大高","中央学院大中央","二松学舎大附","京華","京華商","佼成学園","保善","八王子学園八王子高等学校","八王子実践","八雲学園","共栄学園","創価","北里大附順天","区九段中等","千代田","和光","品川翔英","啓明学園","国士舘","国際基督教大高","國學院","國學院大學久我山高等学校","城北","城西大城西","堀越","多摩大目黒","多摩大附聖ヶ丘","大成","大東学園","大東文化大第一","大森学園","学習院","安田学園","宝仙学園","実践学園高等学校","専修大学附属高等学校","岩倉","巣鴨","工学院大附","帝京大高","帝京高等学校","広尾学園","広尾学園小石川","成城","成城学園","成立学園高等学校","成蹊","拓殖大第一","攻玉社","文化学園大杉並","文教大付","新渡戸文化","日本体育大荏原","日本大学第三高等学校","日本大学豊山高等学校","日本大櫻丘","日本大第一","日本大第二","日本大鶴ヶ丘","日本工業大駒場","早稲田","早稲田大高等学院","早稲田実業学校高等部","明星","明星学園","明治大付世田谷","明治大付中野","明治大付八王子","明治大付明治","明治学院","明治学院東村山","明法","昭和第一","昭和第一学園","暁星","朋優学院","本郷","杉並学院","東亜学園","東京","東京大附中等","東京学芸大附","東京学芸大附国際中等","東京実業","東京成徳大高","東京文華","東京朝鮮","東京科学大附科学技術","東京立正","東京農業大第一","東京都市大付","東京都市大付等々力","東京電機大高","東京韓国","東洋","東洋大京北","東海大付高輪台","東海大菅生","桐朋","桜丘","桜美林","正則","正則学園","武蔵","武蔵野","武蔵野大高","法政大高","海城","淑徳","渋谷教育学園渋谷","獨協","玉川学園","産業技術高専品川","産業技術高専荒川","目白研心","目黒学院","目黒日本大","穎明館","立教池袋","立正大付立正","筑波大附","筑波大附駒場","羽田国際","聖パウロ学園","聖学院","聖徳学園","自由ヶ丘学園","自由学園","芝","芝国際","芝浦工業大附","英明フロンティア","豊南","豊島学院高等学校","貞静学園","足立学園","郁文館","都つばさ総合","都三田","都三鷹中等","都上水","都上野","都世田谷総合","都両国","都久留米西","都井草","都光丘","都八丈","都八潮","都八王子北","都八王子東","都六郷工科","都北園","都千早","都千歳丘","都南多摩中等","都南平","都南葛飾","都向丘","都国分寺","都国際","都城東","都墨田川","都墨田工科","都多摩科学技術","都大山","都大島","都大崎","都大森","都大泉","都大泉桜","都大田桜台","都富士","都富士森","都小山台","都小岩","都小川","都小平","都小平南","都小松川","都小石川中等","都小金井北","都山崎","都広尾","都府中","都府中工科","都府中東","都府中西","都忍岡","都成瀬・都多摩工科・都蔵前工科","都戸山","都拝島","都文京","都新宿","都日本橋","都日野","都日野台","都昭和","都晴海総合","都本所","都杉並","都杉並工科・都中野工科","都杉並総合","都東","都東久留米総合","都東大和","都東大和南","都東村山","都東村山西","都松が谷","都松原","都板橋","都板橋有徳","都桜修館中等","都桜町","都橘","都武蔵丘","都武蔵村山","都武蔵野北","都江北","都江戸川","都江東商","都深川","都深沢","都淵江","都清瀬","都片倉","都狛江","都王子総合","都瑞穂農芸","都田園調布","都田柄","都田無","都田無工科","都町田","都町田工科","都町田総合","都白鷗","都目黒","都石神井","都神代","都福生","都秋留台","都科学技術","都立川","都竹台","都竹早","都第一商","都第三商","都篠崎","都紅葉川","都総合工科","都練馬","都練馬工科","都美原","都羽村","都翔陽","都芝商","都芦花","都若葉総合","都荒川工科","都葛西南","都葛西工科","都葛飾商","都葛飾総合","都葛飾野","都蒲田","都西","都調布北","都調布南","都豊多摩","都豊島","都赤羽北桜","都足立","都足立新田","都足立西","都農業","都農産","都農芸","都野津田","都雪谷","都青井","都青山","都青梅総合","都飛鳥","都駒場","都高島","都鷺宮","錦城","錦城学園","開成","開智日本橋学園","関東国際","関東第一","青山学院","青稜","駒場学園","駒場東邦","駒込","駿台学園","高輪","麻布"],"kanto":["INDIAINTERNATIONAL","かえつ有明","つくば秀英高等学校","サレジアン国際学園世田谷","三田国際科学学園","上野学園","世田谷学園","中央大杉並","中央大附","中央大高","中央学院大中央","二松学舎大附","京華","京華商","佼成学園","保善","八王子学園八王子高等学校","八王子実践","八雲学園","共栄学園","前橋育英高等学校","創価","北里大附順天","区九段中等","千代田","和光","品川翔英","啓明学園","国士舘","国際基督教大高","國學院","國學院大學久我山高等学校","土浦日本大学高等学校","城北","城西大城西","埼玉栄高等学校","堀越","多摩大目黒","多摩大附聖ヶ丘","大成","大東学園","大東文化大第一","大森学園","学習院","宇都宮工業高等学校","安田学園","宝仙学園","実践学園高等学校","専修大学附属高等学校","山梨学院高等学校","岩倉","巣鴨","工学院大附","帝京大高","帝京高等学校","広尾学園","広尾学園小石川","成城","成城学園","成立学園高等学校","成蹊","拓殖大第一","攻玉社","文化学園大杉並","文教大付","文星芸術大学附属高等学校","新渡戸文化","日本体育大学柏高等学校","日本体育大荏原","日本大学第三高等学校","日本大学豊山高等学校","日本大櫻丘","日本大第一","日本大第二","日本大鶴ヶ丘","日本工業大駒場","日本航空高等学校","早稲田","早稲田大高等学院","早稲田実業学校高等部","明星","明星学園","明治大付世田谷","明治大付中野","明治大付八王子","明治大付明治","明治学院","明治学院東村山","明法","星槎国際高等学校湘南","昭和第一","昭和第一学園","暁星","朋優学院","本郷","杉並学院","東亜学園","東京","東京大附中等","東京学芸大附","東京学芸大附国際中等","東京実業","東京成徳大高","東京文華","東京朝鮮","東京科学大附科学技術","東京立正","東京農業大第一","東京都市大付","東京都市大付等々力","東京電機大高","東京韓国","東洋","東洋大京北","東海大付高輪台","東海大学付属相模高等学校","東海大菅生","柏市立柏高等学校","桐朋","桜丘","桜美林","横浜清風高等学校","正則","正則学園","正智深谷高等学校","武蔵","武蔵野","武蔵野大高","法政大高","海城","淑徳","渋谷教育学園渋谷","獨協","玉川学園","産業技術高専品川","産業技術高専荒川","目白研心","目黒学院","目黒日本大","穎明館","立教池袋","立正大付立正","筑波大附","筑波大附駒場","羽田国際","聖パウロ学園","聖学院","聖徳学園","自由ヶ丘学園","自由学園","芝","芝国際","芝浦工業大附","英明フロンティア","豊南","豊島学院高等学校","貞静学園","足立学園","郁文館","都つばさ総合","都三田","都三鷹中等","都上水","都上野","都世田谷総合","都両国","都久留米西","都井草","都光丘","都八丈","都八潮","都八王子北","都八王子東","都六郷工科","都北園","都千早","都千歳丘","都南多摩中等","都南平","都南葛飾","都向丘","都国分寺","都国際","都城東","都墨田川","都墨田工科","都多摩科学技術","都大山","都大島","都大崎","都大森","都大泉","都大泉桜","都大田桜台","都富士","都富士森","都小山台","都小岩","都小川","都小平","都小平南","都小松川","都小石川中等","都小金井北","都山崎","都広尾","都府中","都府中工科","都府中東","都府中西","都忍岡","都成瀬・都多摩工科・都蔵前工科","都戸山","都拝島","都文京","都新宿","都日本橋","都日野","都日野台","都昭和","都晴海総合","都本所","都杉並","都杉並工科・都中野工科","都杉並総合","都東","都東久留米総合","都東大和","都東大和南","都東村山","都東村山西","都松が谷","都松原","都板橋","都板橋有徳","都桜修館中等","都桜町","都橘","都武蔵丘","都武蔵村山","都武蔵野北","都江北","都江戸川","都江東商","都深川","都深沢","都淵江","都清瀬","都片倉","都狛江","都王子総合","都瑞穂農芸","都田園調布","都田柄","都田無","都田無工科","都町田","都町田工科","都町田総合","都白鷗","都目黒","都石神井","都神代","都福生","都秋留台","都科学技術","都立川","都竹台","都竹早","都第一商","都第三商","都篠崎","都紅葉川","都総合工科","都練馬","都練馬工科","都美原","都羽村","都翔陽","都芝商","都芦花","都若葉総合","都荒川工科","都葛西南","都葛西工科","都葛飾商","都葛飾総合","都葛飾野","都蒲田","都西","都調布北","都調布南","都豊多摩","都豊島","都赤羽北桜","都足立","都足立新田","都足立西","都農業","都農産","都農芸","都野津田","都雪谷","都青井","都青山","都青梅総合","都飛鳥","都駒場","都高島","都鷺宮","錦城","錦城学園","開成","開智日本橋学園","関東国際","関東第一","青山学院","青稜","駒場学園","駒場東邦","駒込","駿台学園","高輪","麻布"],"national":["INDIAINTERNATIONAL","かえつ有明","つくば秀英高等学校","サレジアン国際学園世田谷","三田国際科学学園","上野学園","世田谷学園","中央大杉並","中央大附","中央大高","中央学院大中央","中部大学第一高等学校","二松学舎大附","京華","京華商","仙台大学附属明成高等学校","佼成学園","保善","八王子学園八王子高等学校","八王子実践","八雲学園","共栄学園","前橋育英高等学校","創価","北里大附順天","北陸学院高等学校","北陸高等学校","区九段中等","千代田","和光","品川翔英","啓明学園","国士舘","国際基督教大高","國學院","國學院大學久我山高等学校","土浦日本大学高等学校","城北","城西大城西","埼玉栄高等学校","堀越","報徳学園高等学校","多摩大目黒","多摩大附聖ヶ丘","大成","大東学園","大東文化大第一","大森学園","学習院","宇都宮工業高等学校","安田学園","宝仙学園","実践学園高等学校","専修大学附属高等学校","尽誠学園高等学校","山梨学院高等学校","岩倉","巣鴨","工学院大附","帝京大高","帝京長岡高等学校","帝京高等学校","広尾学園","広尾学園小石川","延岡学園高等学校","成城","成城学園","成立学園高等学校","成蹊","拓殖大第一","攻玉社","文化学園大杉並","文教大付","文星芸術大学附属高等学校","新渡戸文化","日本体育大学柏高等学校","日本体育大荏原","日本大学第三高等学校","日本大学豊山高等学校","日本大櫻丘","日本大第一","日本大第二","日本大鶴ヶ丘","日本工業大駒場","日本航空高等学校","早稲田","早稲田大高等学院","早稲田実業学校高等部","明星","明星学園","明治大付世田谷","明治大付中野","明治大付八王子","明治大付明治","明治学院","明治学院東村山","明法","星槎国際高等学校湘南","昭和第一","昭和第一学園","暁星","朋優学院","本郷","杉並学院","東亜学園","東京","東京大附中等","東京学芸大附","東京学芸大附国際中等","東京実業","東京成徳大高","東京文華","東京朝鮮","東京科学大附科学技術","東京立正","東京農業大第一","東京都市大付","東京都市大付等々力","東京電機大高","東京韓国","東山高等学校","東洋","東洋大京北","東海大付高輪台","東海大学付属相模高等学校","東海大学付属諏訪高等学校","東海大菅生","柏市立柏高等学校","桐朋","桜丘","桜丘高等学校","桜美林","横浜清風高等学校","正則","正則学園","正智深谷高等学校","武蔵","武蔵野","武蔵野大高","法政大高","洛南高等学校","海城","淑徳","渋谷教育学園渋谷","獨協","玉川学園","産業技術高専品川","産業技術高専荒川","目白研心","目黒学院","目黒日本大","福岡大学附属大濠高等学校","福岡第一高等学校","穎明館","立教池袋","立正大付立正","筑波大附","筑波大附駒場","美濃加茂高等学校","羽田国際","聖パウロ学園","聖学院","聖徳学園","自由ヶ丘学園","自由学園","芝","芝国際","芝浦工業大附","英明フロンティア","藤枝明誠高等学校","豊南","豊島学院高等学校","貞静学園","足立学園","郁文館","都つばさ総合","都三田","都三鷹中等","都上水","都上野","都世田谷総合","都両国","都久留米西","都井草","都光丘","都八丈","都八潮","都八王子北","都八王子東","都六郷工科","都北園","都千早","都千歳丘","都南多摩中等","都南平","都南葛飾","都向丘","都国分寺","都国際","都城東","都墨田川","都墨田工科","都多摩科学技術","都大山","都大島","都大崎","都大森","都大泉","都大泉桜","都大田桜台","都富士","都富士森","都小山台","都小岩","都小川","都小平","都小平南","都小松川","都小石川中等","都小金井北","都山崎","都広尾","都府中","都府中工科","都府中東","都府中西","都忍岡","都成瀬・都多摩工科・都蔵前工科","都戸山","都拝島","都文京","都新宿","都日本橋","都日野","都日野台","都昭和","都晴海総合","都本所","都杉並","都杉並工科・都中野工科","都杉並総合","都東","都東久留米総合","都東大和","都東大和南","都東村山","都東村山西","都松が谷","都松原","都板橋","都板橋有徳","都桜修館中等","都桜町","都橘","都武蔵丘","都武蔵村山","都武蔵野北","都江北","都江戸川","都江東商","都深川","都深沢","都淵江","都清瀬","都片倉","都狛江","都王子総合","都瑞穂農芸","都田園調布","都田柄","都田無","都田無工科","都町田","都町田工科","都町田総合","都白鷗","都目黒","都石神井","都神代","都福生","都秋留台","都科学技術","都立川","都竹台","都竹早","都第一商","都第三商","都篠崎","都紅葉川","都総合工科","都練馬","都練馬工科","都美原","都羽村","都翔陽","都芝商","都芦花","都若葉総合","都荒川工科","都葛西南","都葛西工科","都葛飾商","都葛飾総合","都葛飾野","都蒲田","都西","都調布北","都調布南","都豊多摩","都豊島","都赤羽北桜","都足立","都足立新田","都足立西","都農業","都農産","都農芸","都野津田","都雪谷","都青井","都青山","都青梅総合","都飛鳥","都駒場","都高島","都鷺宮","錦城","錦城学園","開志国際高等学校","開成","開智日本橋学園","関東国際","関東第一","青山学院","青稜","駒場学園","駒場東邦","駒込","駿台学園","高輪","鳥取城北高等学校","麻布"]},"starred":["八王子学園八王子高等学校","國學院大學久我山高等学校","帝京高等学校","実践学園高等学校","専修大学附属高等学校","早稲田実業学校高等部","日本大学豊山高等学校","福岡大学附属大濠高等学校","鳥取城北高等学校"],"basketballEvents":[{"date":"2026-04-12","type":"basketball","tournament":"关东大会东京预选","title":"关东大会东京预选 · 第一、二轮比赛日","source":"2026官方赛历／原项目赛期"},{"date":"2026-04-19","type":"basketball","tournament":"关东大会东京预选","title":"关东大会东京预选 · 第三轮比赛日","source":"2026官方赛历／原项目赛期"},{"date":"2026-04-26","type":"basketball","tournament":"关东大会东京预选","title":"关东大会东京预选 · 第四、五轮比赛日","source":"2026官方赛历／原项目赛期"},{"date":"2026-04-29","type":"basketball","tournament":"关东大会东京预选","title":"关东大会东京预选 · 第六、七轮比赛日","source":"2026官方赛历／原项目赛期"},{"date":"2026-05-03","type":"basketball","tournament":"关东大会东京预选","title":"关东大会东京预选 · 八强赛","source":"2026官方赛历／原项目赛期"},{"date":"2026-05-04","type":"basketball","tournament":"关东大会东京预选","title":"关东大会东京预选 · 半决赛","source":"2026官方赛历／原项目赛期"},{"date":"2026-05-05","type":"basketball","tournament":"关东大会东京预选","title":"关东大会东京预选 · 决赛与名次决定赛","source":"2026官方赛历／原项目赛期"},{"date":"2026-06-06","type":"basketball","tournament":"关东大会","title":"关东大会 · 第一轮与八强赛","source":"2026官方赛历／原项目赛期"},{"date":"2026-06-07","type":"basketball","tournament":"关东大会","title":"关东大会 · 半决赛与决赛","source":"2026官方赛历／原项目赛期"},{"date":"2026-05-24","type":"basketball","tournament":"Inter-High东京预选","title":"Inter-High东京预选 · 前段第一轮比赛日","source":"2026官方赛历／原项目赛期"},{"date":"2026-05-31","type":"basketball","tournament":"Inter-High东京预选","title":"Inter-High东京预选 · 前段第二轮比赛日","source":"2026官方赛历／原项目赛期"},{"date":"2026-06-07","type":"basketball","tournament":"Inter-High东京预选","title":"Inter-High东京预选 · 前段第三轮比赛日","source":"2026官方赛历／原项目赛期"},{"date":"2026-06-14","type":"basketball","tournament":"Inter-High东京预选","title":"Inter-High东京预选 · 前段第四轮比赛日","source":"2026官方赛历／原项目赛期"},{"date":"2026-06-20","type":"basketball","tournament":"Inter-High东京预选","title":"Inter-High东京预选 · 八强决定阶段","source":"2026官方赛历／原项目赛期"},{"date":"2026-06-21","type":"basketball","tournament":"Inter-High东京预选","title":"Inter-High东京预选 · 四强决定阶段","source":"2026官方赛历／原项目赛期"},{"date":"2026-06-26","type":"basketball","tournament":"Inter-High东京预选","title":"Inter-High东京预选 · 决胜循环赛第1日","source":"2026官方赛历／原项目赛期"},{"date":"2026-06-27","type":"basketball","tournament":"Inter-High东京预选","title":"Inter-High东京预选 · 决胜循环赛第2日","source":"2026官方赛历／原项目赛期"},{"date":"2026-06-28","type":"basketball","tournament":"Inter-High东京预选","title":"Inter-High东京预选 · 决胜循环赛第3日","source":"2026官方赛历／原项目赛期"},{"date":"2026-07-27","type":"basketball","tournament":"全国Inter-High","title":"全国Inter-High · 开幕与报到","source":"2026官方赛历／原项目赛期"},{"date":"2026-07-28","type":"basketball","tournament":"全国Inter-High","title":"全国Inter-High · 第一轮开始","source":"2026官方赛历／原项目赛期"},{"date":"2026-08-02","type":"basketball","tournament":"全国Inter-High","title":"全国Inter-High · 决赛","source":"2026官方赛历／原项目赛期"},{"date":"2026-10-18","type":"basketball","tournament":"新人战支部预选","title":"新人战支部预选 · 支部预选开始","source":"2026官方赛历／原项目赛期"},{"date":"2026-11-15","type":"basketball","tournament":"新人战支部预选","title":"新人战支部预选 · 支部预选最终日","source":"2026官方赛历／原项目赛期"},{"date":"2026-10-25","type":"basketball","tournament":"Winter Cup东京第二次预选","title":"Winter Cup东京第二次预选 · 八强阶段开始","source":"2026官方赛历／原项目赛期"},{"date":"2026-11-08","type":"basketball","tournament":"Winter Cup东京第二次预选","title":"Winter Cup东京第二次预选 · 代表决定最终日","source":"2026官方赛历／原项目赛期"},{"date":"2026-12-23","type":"basketball","tournament":"Winter Cup全国赛","title":"Winter Cup全国赛 · 第一轮开始","source":"2026官方赛历／原项目赛期"},{"date":"2026-12-29","type":"basketball","tournament":"Winter Cup全国赛","title":"Winter Cup全国赛 · 决赛","source":"2026官方赛历／原项目赛期"},{"date":"2027-01-09","type":"basketball","tournament":"新人战本大会","title":"新人战本大会 · 本大会开始","source":"2026官方赛历／原项目赛期"},{"date":"2027-01-24","type":"basketball","tournament":"新人战本大会","title":"新人战本大会 · 名次决定最终日","source":"2026官方赛历／原项目赛期"},{"date":"2027-02-06","type":"basketball","tournament":"关东新人大会","title":"关东新人大会 · 第一轮与八强赛","source":"2026官方赛历／原项目赛期"},{"date":"2027-02-07","type":"basketball","tournament":"关东新人大会","title":"关东新人大会 · 半决赛与决赛","source":"2026官方赛历／原项目赛期"},{"date":"2026-06-30","type":"basketball","tournament":"Inter-High东京预选","title":"Inter-High东京预选 · 名次赛补充日","source":"东京男子专业部6月30日结果公告"}],"schoolEvents":[{"date":"2026-04-08","type":"school","title":"日比谷高校 · 入学式 / 新学年开始","source":"原项目既定日期","id":"event-0"},{"date":"2026-05-08","type":"school","title":"日比谷高校 · 体育大会","source":"原项目既定日期","id":"event-1"},{"date":"2026-06-18","type":"school","title":"日比谷高校 · 合唱祭","source":"原项目既定日期","id":"event-2"},{"date":"2026-09-12","type":"school","title":"第51回星陵祭 · 第1日","source":"原项目既定日期","id":"event-3"},{"date":"2026-09-13","type":"school","title":"第51回星陵祭 · 第2日","source":"原项目既定日期","id":"event-4"},{"date":"2026-05-15","month":"2026-05","type":"school","title":"日比谷高校 · 远足／校外学习","source":"2026世界线拟定日期；参照日比谷高校2025年度月序与校历节奏","id":"event-5"},{"date":"2026-06-02","month":"2026-06","type":"school","title":"日比谷高校 · 前期中间考试","source":"2026世界线拟定日期；参照日比谷高校2025年度月序与校历节奏","id":"event-6"},{"date":"2026-07-16","month":"2026-07","type":"school","title":"日比谷高校 · 暑期讲习／英语演讲活动","source":"2026世界线拟定日期；参照日比谷高校2025年度月序与校历节奏","id":"event-7"},{"date":"2026-08-17","month":"2026-08","type":"school","title":"日比谷高校 · 夏季校外活动／海外研修（按报名）","source":"2026世界线拟定日期；参照日比谷高校2025年度月序与校历节奏","id":"event-8"},{"date":"2026-09-03","month":"2026-09","type":"school","title":"日比谷高校 · 前期期末考试","source":"2026世界线拟定日期；参照日比谷高校2025年度月序与校历节奏","id":"event-9"},{"date":"2026-09-30","month":"2026-09","type":"school","title":"日比谷高校 · 前期终业式","source":"2026世界线拟定日期；参照日比谷高校2025年度月序与校历节奏","id":"event-10"},{"date":"2026-10-01","month":"2026-10","type":"school","title":"日比谷高校 · 后期始业式／实力测试","source":"2026世界线拟定日期；参照日比谷高校2025年度月序与校历节奏","id":"event-11"},{"date":"2026-11-17","month":"2026-11","type":"school","title":"日比谷高校 · 后期中间考试","source":"2026世界线拟定日期；参照日比谷高校2025年度月序与校历节奏","id":"event-12"},{"date":"2026-12-21","month":"2026-12","type":"school","title":"日比谷高校 · 冬季校外活动／滑雪教室","source":"2026世界线拟定日期；参照日比谷高校2025年度月序与校历节奏","id":"event-13"},{"date":"2027-01-07","month":"2027-01","type":"school","title":"日比谷高校 · 冬季休业结束","source":"2026世界线拟定日期；参照日比谷高校2025年度月序与校历节奏","id":"event-14"},{"date":"2027-03-01","month":"2027-03","type":"school","title":"日比谷高校 · 后期期末考试","source":"2026世界线拟定日期；参照日比谷高校2025年度月序与校历节奏","id":"event-15"},{"date":"2027-03-06","month":"2027-03","type":"school","title":"日比谷高校 · 毕业式","source":"2026世界线拟定日期；参照日比谷高校2025年度月序与校历节奏","id":"event-16"},{"date":"2027-03-10","month":"2027-03","type":"school","title":"日比谷高校 · 修学旅行（二年级）","source":"2026世界线拟定日期；参照日比谷高校2025年度月序与校历节奏","id":"event-17"},{"date":"2027-03-17","month":"2027-03","type":"school","title":"日比谷高校 · 球技大会／星陵研讨会","source":"2026世界线拟定日期；参照日比谷高校2025年度月序与校历节奏","id":"event-18"},{"date":"2027-03-24","month":"2027-03","type":"school","title":"日比谷高校 · 修了式／春季休业","source":"2026世界线拟定日期；参照日比谷高校2025年度月序与校历节奏","id":"event-19"},{"date":"2027-03-25","month":"2027-03","type":"school","title":"日比谷高校 · 姐妹校交流（按报名）","source":"2026世界线拟定日期；参照日比谷高校2025年度月序与校历节奏","id":"event-20"},{"date":"2026-01-01","type":"holiday","title":"元旦","source":"日本国民祝日","id":"event-21"},{"date":"2026-01-12","type":"holiday","title":"成人之日","source":"日本国民祝日","id":"event-22"},{"date":"2026-02-11","type":"holiday","title":"建国纪念日","source":"日本国民祝日","id":"event-23"},{"date":"2026-02-23","type":"holiday","title":"天皇诞生日","source":"日本国民祝日","id":"event-24"},{"date":"2026-03-20","type":"holiday","title":"春分之日","source":"日本国民祝日","id":"event-25"},{"date":"2026-04-29","type":"holiday","title":"昭和之日","source":"日本国民祝日","id":"event-26"},{"date":"2026-05-03","type":"holiday","title":"宪法纪念日","source":"日本国民祝日","id":"event-27"},{"date":"2026-05-04","type":"holiday","title":"绿之日","source":"日本国民祝日","id":"event-28"},{"date":"2026-05-05","type":"holiday","title":"儿童节","source":"日本国民祝日","id":"event-29"},{"date":"2026-05-06","type":"holiday","title":"补休日","source":"日本国民祝日","id":"event-30"},{"date":"2026-07-20","type":"holiday","title":"海之日","source":"日本国民祝日","id":"event-31"},{"date":"2026-08-11","type":"holiday","title":"山之日","source":"日本国民祝日","id":"event-32"},{"date":"2026-09-21","type":"holiday","title":"敬老之日","source":"日本国民祝日","id":"event-33"},{"date":"2026-09-22","type":"holiday","title":"国民休日","source":"日本国民祝日","id":"event-34"},{"date":"2026-09-23","type":"holiday","title":"秋分之日","source":"日本国民祝日","id":"event-35"},{"date":"2026-10-12","type":"holiday","title":"体育之日","source":"日本国民祝日","id":"event-36"},{"date":"2026-11-03","type":"holiday","title":"文化之日","source":"日本国民祝日","id":"event-37"},{"date":"2026-11-23","type":"holiday","title":"勤劳感谢之日","source":"日本国民祝日","id":"event-38"},{"date":"2027-01-01","type":"holiday","title":"元旦","source":"日本国民祝日","id":"event-39"},{"date":"2027-01-11","type":"holiday","title":"成人之日","source":"日本国民祝日","id":"event-40"},{"date":"2027-02-11","type":"holiday","title":"建国纪念日","source":"日本国民祝日","id":"event-41"},{"date":"2027-02-23","type":"holiday","title":"天皇诞生日","source":"日本国民祝日","id":"event-42"},{"date":"2027-03-21","type":"holiday","title":"春分之日","source":"日本国民祝日","id":"event-43"},{"date":"2027-03-22","type":"holiday","title":"补休日","source":"日本国民祝日","id":"event-44"}],"sources":["https://tokyo-basketball-hsm.com/","https://tokyo-basketball-hsm.com/tournament/2026soutai-yosen/","https://tokyo-basketball-hsm.com/wp/wp-content/uploads/2023/05/R8_plan.pdf","https://u18.japanbasketball.jp/wp-content/uploads/2026/05/U18block202606_kanto-boys.pdf","https://wintercup2026.japanbasketball.jp/outline/","https://www.metro.ed.jp/hibiya-h/school_life/event.html","https://www.metro.ed.jp/hibiya-h/img_sub/R7%E6%98%9F%E9%99%B5%E7%A5%AD%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6%E3%80%90HP%E6%8E%B2%E8%BC%89%E7%94%A8%E3%83%BBpdf%E7%89%88%E3%80%91.pdf","https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html"]};
const EMBEDDED_LOCATIONS = [{"id":"chen_yuzhe_home","name":"陈予哲家","category":"home","lat":35.6787,"lng":139.737,"minZoom":12,"private":true,"fictional":true,"hiddenUntilDiscovered":false,"owner":"陈予哲 / 陈家","aliases":["陈予哲家","自己家","家里","陈家","陈予哲的住所","陈予哲家客厅","陈予哲家玄关","陈予哲房间","陈予哲家厨房"],"area":"港区赤坂—纪尾井町生活圈","description":"陈予哲与父亲的长期东京住所。新故事从2026年4月8日07:15在此准备出门参加入学式。坐标仅为生活圈虚构锚点，不对应真实私人地址。房间活动记入current_scene，MVU地点统一为陈予哲家。","uses":["日常生活","入学日出发","回家"],"worldbook":["东京家庭与安顿背景","陈予哲家"]},{"id":"fujiwara_home","name":"藤原千夏家","category":"home","lat":35.6817,"lng":139.7328,"minZoom":12,"private":true,"fictional":true,"aliases":["藤原千夏家","藤原家","千夏家"],"area":"纪尾井町周边","description":"藤原千夏与父母的家庭住宅，位于纪尾井町周边的虚构生活锚点。只有剧情实际获得地址后才可作为可选目的地；到访与进入私人空间需要明确邀请和许可。","uses":["千夏家庭生活","获邀后的来访"],"worldbook":["藤原千夏家庭"],"hiddenUntilDiscovered":true,"owner":"藤原千夏家庭"},{"id":"shiraishi_mio_home","name":"白石澪家","category":"home","lat":35.6422,"lng":139.7082,"minZoom":12,"private":true,"fictional":true,"hiddenUntilDiscovered":true,"aliases":["白石澪家","白石家","澪家"],"area":"目黑区方向","description":"白石澪的私人住宅。只有陈予哲明确获得具体地址/定位或实际到达后才显示。","uses":["私人住宅"],"worldbook":["白石澪"]},{"id":"tachibana_aoi_home","name":"橘葵家","category":"home","lat":35.6995,"lng":139.6758,"minZoom":12,"private":true,"fictional":true,"hiddenUntilDiscovered":true,"aliases":["橘葵家","橘家","葵家"],"area":"中野区方向","description":"橘葵的私人住宅。只有陈予哲明确获得具体地址/定位或实际到达后才显示。","uses":["私人住宅"],"worldbook":["橘葵"]},{"id":"miura_kaho_home","name":"三浦夏帆家","category":"home","lat":35.6892,"lng":139.8042,"minZoom":12,"private":true,"fictional":true,"hiddenUntilDiscovered":true,"aliases":["三浦夏帆家","三浦家","夏帆家"],"area":"墨田区方向","description":"三浦夏帆的私人住宅。只有陈予哲明确获得具体地址/定位或实际到达后才显示。","uses":["私人住宅"],"worldbook":["三浦夏帆"]},{"id":"mikage_reina_home","name":"御影玲奈家","category":"home","lat":35.5966,"lng":139.6685,"minZoom":12,"private":true,"fictional":true,"hiddenUntilDiscovered":true,"aliases":["御影玲奈家","御影家","玲奈家","御影邸"],"area":"田园调布方向","description":"御影玲奈的家庭宅邸。知道位置不代表可以随意进入；是否能入内由当前剧情、邀请与家庭安保条件决定。","uses":["私人宅邸","家庭剧情"],"worldbook":["御影玲奈"]},{"id":"hibiya_high_school","name":"东京都立日比谷高等学校","category":"school","lat":35.6768,"lng":139.7425,"minZoom":10,"aliases":["日比谷高校","东京都立日比谷高等学校","学校"],"area":"永田町","description":"主要校园舞台。上课、班级生活、校园活动与男子篮球部日常都以这里为核心。","uses":["上课","班级互动","部活","校园活动"],"worldbook":["日比谷高校","永田町"]},{"id":"hibiya_school_gate","name":"日比谷高校校门","category":"school","lat":35.6764,"lng":139.742,"minZoom":15,"parent":"hibiya_high_school","aliases":["日比谷高校校门","校门"],"area":"日比谷高校","description":"到校、放学、等人和社团集合的固定校园节点。","uses":["到校","放学","等人","集合"],"worldbook":["校门"]},{"id":"hibiya_gym","name":"日比谷高校体育馆","category":"basketball","lat":35.6772,"lng":139.7427,"minZoom":15,"parent":"hibiya_high_school","aliases":["日比谷高校体育馆","体育馆","篮球馆"],"area":"日比谷高校","description":"男子篮球部最常使用的训练空间，也承担体育课和学校其他活动。","uses":["篮球训练","体育课","校内比赛"],"worldbook":["体育馆","篮球部"]},{"id":"hibiya_field","name":"日比谷高校操场","category":"school","lat":35.6772,"lng":139.7415,"minZoom":15,"parent":"hibiya_high_school","aliases":["日比谷高校操场","操场"],"area":"日比谷高校","description":"体育课、跑步、热身与校内体育活动使用的室外运动区域。","uses":["体育课","体能训练","体育大会"],"worldbook":["校内操场"]},{"id":"hibiya_library","name":"日比谷高校图书馆 / 自习空间","category":"school","lat":35.6769,"lng":139.743,"minZoom":16,"parent":"hibiya_high_school","aliases":["日比谷高校图书馆","图书馆","自习空间"],"area":"日比谷高校","description":"适合自习、复习和查资料的安静校园空间。","uses":["自习","复习","学习交流"],"worldbook":["图书馆","自习空间"]},{"id":"nagatacho_station","name":"永田町站","category":"transport","lat":35.6783,"lng":139.7403,"minZoom":11,"aliases":["永田町站","永田町"],"area":"永田町","description":"日比谷高校周边最重要的地铁交通锚点之一。","uses":["上下学","换乘","前往东京各区"],"worldbook":["永田町站","通勤场景"]},{"id":"akasaka_mitsuke_station","name":"赤坂见附站","category":"transport","lat":35.6768,"lng":139.737,"minZoom":11,"aliases":["赤坂见附站","赤坂见附"],"area":"赤坂","description":"连接永田町与赤坂商业区的重要交通节点。","uses":["换乘","放学后活动","餐饮"],"worldbook":["赤坂见附站"]},{"id":"akasaka_area","name":"赤坂商业街区","category":"daily","lat":35.6728,"lng":139.7368,"minZoom":12,"aliases":["赤坂商业街区","赤坂"],"area":"赤坂","description":"餐饮和商业选择较多的都心街区，适合同学聚餐和放学后短活动。","uses":["吃饭","咖啡","同学聚餐"],"worldbook":["赤坂商业街区"]},{"id":"hie_shrine","name":"日枝神社","category":"shrine","lat":35.6746,"lng":139.7398,"minZoom":11,"aliases":["日枝神社"],"area":"赤坂","description":"东京中心的重要现实神社之一，可用于新年参拜、散步和季节活动。","uses":["新年参拜","散步","季节活动"],"worldbook":["日枝神社"]},{"id":"garden_terrace_kioicho","name":"东京Garden Terrace纪尾井町","category":"shopping","lat":35.6798,"lng":139.7367,"minZoom":11,"aliases":["东京Garden Terrace纪尾井町","Garden Terrace纪尾井町","纪尾井町"],"area":"纪尾井町","description":"大型商业与办公综合区域，适合咖啡、吃饭、等人和周末闲逛。","uses":["咖啡","吃饭","等人","逛街"],"worldbook":["东京Garden Terrace纪尾井町","纪尾井町"]},{"id":"diet_building","name":"国会议事堂","category":"landmark","lat":35.6759,"lng":139.7457,"minZoom":11,"aliases":["国会议事堂","国会议事堂周边"],"area":"永田町","description":"东京中心政治行政区域的代表性现实地标，更多承担城市背景与散步锚点。","uses":["城市景观","散步","通学背景"],"worldbook":["国会议事堂周边"]},{"id":"national_diet_library","name":"国立国会图书馆","category":"school","lat":35.6784,"lng":139.7442,"minZoom":12,"aliases":["国立国会图书馆"],"area":"永田町","description":"需要正式查阅资料时使用的现实研究型图书馆，不是普通放学聊天地点。","uses":["查资料","研究"],"worldbook":["国立国会图书馆"]},{"id":"imperial_outer_garden","name":"皇居外苑","category":"leisure","lat":35.6781,"lng":139.758,"minZoom":11,"aliases":["皇居外苑"],"area":"皇居周边","description":"东京中心开阔的公共空间，适合散步、慢节奏交流和跑步。","uses":["散步","跑步","城市景观"],"worldbook":["皇居外苑"]},{"id":"chidorigafuchi","name":"千鸟渊","category":"leisure","lat":35.6914,"lng":139.7497,"minZoom":11,"aliases":["千鸟渊"],"area":"千代田区","description":"皇居西北侧著名水岸与春季赏樱地点。季节描写必须服从现实日期。","uses":["散步","赏樱","周末活动"],"worldbook":["季节","春季"]},{"id":"hibiya_park","name":"日比谷公园","category":"leisure","lat":35.6737,"lng":139.7563,"minZoom":10,"aliases":["日比谷公园"],"area":"日比谷","description":"东京中心大型城市公园，比“秘密天台”更自然的公共交流地点。","uses":["散步","聊天","周末见面","活动"],"worldbook":["日比谷公园"]},{"id":"midtown_hibiya","name":"东京Midtown日比谷","category":"shopping","lat":35.6741,"lng":139.7597,"minZoom":10,"aliases":["东京Midtown日比谷","Midtown日比谷"],"area":"日比谷","description":"大型商业设施，可用于电影、餐饮、商店和较正式的放学后或周末活动。","uses":["电影","餐饮","购物","咖啡"],"worldbook":["东京Midtown日比谷"]},{"id":"hibiya_station","name":"日比谷站","category":"transport","lat":35.6745,"lng":139.7597,"minZoom":11,"aliases":["日比谷站"],"area":"日比谷","description":"连接日比谷、有乐町、银座及其他东京区域的交通节点。","uses":["地铁","换乘"],"worldbook":["日比谷站"]},{"id":"yurakucho_station","name":"有乐町站","category":"transport","lat":35.6751,"lng":139.7633,"minZoom":10,"aliases":["有乐町站"],"area":"有乐町","description":"JR与城市交通节点，适合集合、分别、购物和看电影。","uses":["集合","换乘","周末见面"],"worldbook":["有乐町站"]},{"id":"yurakucho_area","name":"有乐町商业区","category":"daily","lat":35.6744,"lng":139.7625,"minZoom":12,"aliases":["有乐町商业区","有乐町"],"area":"有乐町","description":"学生也能自然使用的商业区域，有餐饮、电影、书店和普通购物。","uses":["吃饭","电影","书店","聚会"],"worldbook":["有乐町商业区"]},{"id":"ginza_area","name":"银座","category":"shopping","lat":35.6717,"lng":139.765,"minZoom":10,"aliases":["银座","银座街区"],"area":"银座","description":"高知名度商业区。高中生来这里并不异常，但消费选择应符合人物经济条件。","uses":["买礼物","逛街","咖啡","约会"],"worldbook":["银座街区"]},{"id":"ginza_six","name":"GINZA SIX","category":"shopping","lat":35.6697,"lng":139.7649,"minZoom":12,"aliases":["GINZA SIX","银座Six"],"area":"银座","description":"银座大型商业设施，可作为特定购物、家庭外出或较正式约会的目的地。","uses":["购物","餐饮","礼物"],"worldbook":["银座街区"]},{"id":"tokyo_station","name":"东京站","category":"transport","lat":35.6812,"lng":139.7671,"minZoom":10,"aliases":["东京站"],"area":"丸之内","description":"东京重要交通节点。远距离比赛、远征和新干线出行时可作为集合点。","uses":["JR","新干线","远征集合"],"worldbook":["东京站"]},{"id":"marunouchi","name":"丸之内","category":"shopping","lat":35.681,"lng":139.7632,"minZoom":11,"aliases":["丸之内"],"area":"丸之内","description":"东京站西侧办公与商业区域，适合城市散步、较正式聚餐和冬季灯饰场景。","uses":["散步","聚餐","城市景观"],"worldbook":["丸之内"]},{"id":"tokyo_dome_city","name":"东京巨蛋城","category":"entertainment","lat":35.7056,"lng":139.7519,"minZoom":10,"aliases":["东京巨蛋城","Tokyo Dome City"],"area":"文京区","description":"大型娱乐与商业区域，适合周末同学活动、娱乐和餐饮。","uses":["娱乐","餐饮","周末活动"],"worldbook":["东京校外活动"]},{"id":"shinjuku_station","name":"新宿站","category":"transport","lat":35.6909,"lng":139.7003,"minZoom":10,"aliases":["新宿站","新宿"],"area":"新宿","description":"东京大型换乘枢纽，人流非常大，适合周末集合与前往商业设施。","uses":["换乘","集合","购物"],"worldbook":["新宿站"]},{"id":"shinjuku_south","name":"新宿南口商业区","category":"shopping","lat":35.688,"lng":139.702,"minZoom":12,"aliases":["新宿南口","新宿商业区"],"area":"新宿","description":"购物、餐饮、电影和体育用品采购都较自然的学生周末活动区域。","uses":["购物","餐饮","电影","体育用品"],"worldbook":["新宿商业区"]},{"id":"shibuya_station","name":"涩谷站","category":"transport","lat":35.658,"lng":139.7016,"minZoom":10,"aliases":["涩谷站","涩谷"],"area":"涩谷","description":"年轻人聚集的大型交通与商业节点，适合周末见面、购物和娱乐。","uses":["集合","购物","娱乐","餐饮"],"worldbook":["涩谷站"]},{"id":"shibuya_parco","name":"涩谷PARCO","category":"shopping","lat":35.662,"lng":139.6986,"minZoom":12,"aliases":["涩谷PARCO","PARCO"],"area":"涩谷","description":"涩谷代表性商业娱乐设施之一，适合服饰、游戏与朋友活动。","uses":["购物","游戏娱乐","餐饮"],"worldbook":["涩谷商业区"]},{"id":"harajuku_takeshita","name":"竹下通","category":"shopping","lat":35.6714,"lng":139.703,"minZoom":11,"aliases":["竹下通","原宿"],"area":"原宿","description":"原宿年轻人商业街区，可用于服饰、甜品和轻松周末活动。","uses":["逛街","甜品","朋友活动"],"worldbook":["东京校外活动"]},{"id":"meiji_jingu","name":"明治神宫","category":"shrine","lat":35.6764,"lng":139.6993,"minZoom":10,"aliases":["明治神宫"],"area":"原宿 / 代代木","description":"东京重要神社之一，可作为新年参拜和大型季节活动地点。","uses":["新年参拜","散步","季节活动"],"worldbook":["新年参拜"]},{"id":"yoyogi_park","name":"代代木公园","category":"leisure","lat":35.6717,"lng":139.6949,"minZoom":10,"aliases":["代代木公园"],"area":"代代木","description":"大型城市公园，适合周末散步、运动和朋友活动。","uses":["散步","运动","周末活动"],"worldbook":["东京校外活动"]},{"id":"ikebukuro_station","name":"池袋站","category":"transport","lat":35.7295,"lng":139.7109,"minZoom":10,"aliases":["池袋站","池袋"],"area":"池袋","description":"大型交通与商业节点，适合购物、娱乐、书店和朋友见面。","uses":["换乘","购物","娱乐"],"worldbook":["池袋站"]},{"id":"sunshine_city","name":"Sunshine City","category":"entertainment","lat":35.7291,"lng":139.7196,"minZoom":11,"aliases":["Sunshine City","阳光城"],"area":"池袋","description":"池袋大型商业娱乐综合设施，可用于购物、餐饮和周末活动。","uses":["购物","娱乐","餐饮"],"worldbook":["池袋"]},{"id":"ueno_park","name":"上野公园","category":"leisure","lat":35.7148,"lng":139.773,"minZoom":10,"aliases":["上野公园"],"area":"上野","description":"大型公共公园与文化区域，适合周末活动、散步和春季赏樱。","uses":["散步","文化设施","赏樱"],"worldbook":["季节","东京校外活动"]},{"id":"sensoji","name":"浅草寺","category":"shrine","lat":35.7148,"lng":139.7967,"minZoom":10,"aliases":["浅草寺","浅草"],"area":"浅草","description":"东京知名寺院和传统街区核心，可用于新年、祭典与周末游览。","uses":["参拜","祭典","游览"],"worldbook":["季节活动"]},{"id":"tokyo_skytree","name":"东京晴空塔","category":"landmark","lat":35.7101,"lng":139.8107,"minZoom":10,"aliases":["东京晴空塔","Skytree"],"area":"墨田区","description":"东京大型地标与商业观景区域，适合周末远一点的城市活动。","uses":["观景","购物","餐饮"],"worldbook":["东京校外活动"]},{"id":"tokyo_tower","name":"东京塔","category":"landmark","lat":35.6586,"lng":139.7454,"minZoom":10,"aliases":["东京塔"],"area":"港区","description":"东京代表性地标，可作为城市散步、观景或特定约会目的地。","uses":["观景","城市散步","约会"],"worldbook":["东京校外活动"]},{"id":"shiba_park","name":"芝公园","category":"leisure","lat":35.6555,"lng":139.7478,"minZoom":11,"aliases":["芝公园"],"area":"港区","description":"东京塔周边的大型公共绿地，适合散步与慢节奏交流。","uses":["散步","城市景观"],"worldbook":["东京校外活动"]},{"id":"roppongi_hills","name":"六本木Hills","category":"shopping","lat":35.6605,"lng":139.7292,"minZoom":10,"aliases":["六本木Hills","六本木之丘"],"area":"六本木","description":"大型商业文化综合区，适合电影、展览、购物与较正式外出。","uses":["电影","展览","购物","餐饮"],"worldbook":["东京校外活动"]},{"id":"tokyo_midtown_roppongi","name":"东京Midtown六本木","category":"shopping","lat":35.6657,"lng":139.731,"minZoom":11,"aliases":["东京Midtown六本木","六本木Midtown"],"area":"六本木","description":"六本木商业与公共空间综合区域。","uses":["餐饮","购物","散步"],"worldbook":["东京校外活动"]},{"id":"nakameguro","name":"中目黑 / 目黑川","category":"leisure","lat":35.644,"lng":139.6994,"minZoom":10,"aliases":["中目黑","目黑川"],"area":"目黑区","description":"沿河街区与春季赏樱知名区域。樱花状态必须跟随现实日期。","uses":["散步","咖啡","赏樱"],"worldbook":["季节","春季"]},{"id":"kichijoji_station","name":"吉祥寺站","category":"transport","lat":35.7032,"lng":139.5798,"minZoom":10,"aliases":["吉祥寺站","吉祥寺"],"area":"武藏野市","description":"东京西部受学生和年轻人欢迎的商业交通节点。","uses":["购物","餐饮","周末活动"],"worldbook":["东京校外活动"]},{"id":"inokashira_park","name":"井之头恩赐公园","category":"leisure","lat":35.7007,"lng":139.5753,"minZoom":10,"aliases":["井之头公园","井之头恩赐公园"],"area":"吉祥寺","description":"吉祥寺附近大型公园，适合周末散步和较长时间的朋友活动。","uses":["散步","周末活动"],"worldbook":["东京校外活动"]},{"id":"odaiba_seaside","name":"台场海滨公园","category":"leisure","lat":35.6297,"lng":139.7755,"minZoom":10,"aliases":["台场海滨公园","台场"],"area":"台场","description":"东京湾岸公共空间，可用于周末远行、夜景与大型活动。","uses":["散步","夜景","周末活动"],"worldbook":["东京校外活动"]},{"id":"toyosu_gururi","name":"丰洲湾岸区域","category":"leisure","lat":35.6495,"lng":139.7926,"minZoom":11,"aliases":["丰洲","丰洲湾岸"],"area":"丰洲","description":"湾岸开阔公共空间和商业区域，适合散步、活动与城市夜景。","uses":["散步","活动","夜景"],"worldbook":["东京校外活动"]},{"id":"tokyo_metropolitan_gym","name":"东京体育馆","category":"basketball","lat":35.6797,"lng":139.7122,"minZoom":10,"aliases":["东京体育馆"],"area":"千驮谷","description":"大型现实体育设施，可作为正式赛事或大型体育活动场馆候选。具体赛事仍以当期赛程为准。","uses":["正式比赛","大型体育活动"],"worldbook":["东京各正式比赛场馆"]},{"id":"yoyogi_national_gym","name":"国立代代木竞技场","category":"basketball","lat":35.6677,"lng":139.7003,"minZoom":10,"aliases":["国立代代木竞技场","代代木第一体育馆"],"area":"原宿 / 代代木","description":"大型现实体育场馆。是否承办高中赛事以实际赛事安排为准。","uses":["大型比赛","体育活动"],"worldbook":["东京各正式比赛场馆"]},{"id":"komazawa_gym","name":"驹泽奥林匹克公园体育馆","category":"basketball","lat":35.6247,"lng":139.6603,"minZoom":10,"aliases":["驹泽体育馆","驹泽奥林匹克公园体育馆"],"area":"世田谷区","description":"东京都内重要公共体育设施之一，可用于篮球赛事或训练活动。","uses":["正式比赛","体育活动"],"worldbook":["东京各正式比赛场馆"]},{"id":"ota_city_gym","name":"大田区综合体育馆","category":"basketball","lat":35.5604,"lng":139.7256,"minZoom":10,"aliases":["大田区综合体育馆"],"area":"大田区","description":"大型公共体育馆，可作为东京高中篮球正式赛事场馆候选。","uses":["正式比赛","体育活动"],"worldbook":["东京各正式比赛场馆"]},{"id":"ariake_arena","name":"有明Arena","category":"basketball","lat":35.6431,"lng":139.7947,"minZoom":10,"aliases":["有明Arena","有明体育馆"],"area":"有明","description":"东京湾岸大型室内体育场馆，更多用于大型赛事和活动。","uses":["大型赛事","活动"],"worldbook":["东京各正式比赛场馆"]},{"id":"musashino_forest","name":"武藏野之森综合体育广场","category":"basketball","lat":35.6642,"lng":139.5253,"minZoom":10,"aliases":["武藏野之森综合体育广场"],"area":"调布市","description":"东京西部大型综合体育设施，可作为正式赛事或远征型比赛地点。","uses":["正式比赛","体育活动"],"worldbook":["东京各正式比赛场馆"]},{"id":"tokyo_budokan","name":"东京武道馆","category":"basketball","lat":35.7656,"lng":139.8253,"minZoom":10,"aliases":["东京武道馆"],"area":"足立区","description":"东京都公共体育设施。具体是否使用篮球项目与赛事安排以当期赛程为准。","uses":["体育赛事"],"worldbook":["东京各正式比赛场馆"]},{"id":"hachioji_high","name":"八王子学園八王子高等学校","category":"basketball","lat":35.6578,"lng":139.3108,"minZoom":10,"aliases":["八王子学園八王子","八王子高校"],"area":"八王子市","description":"现实高中篮球强校之一。练习赛或正式交手时使用其现实校园与体育馆基础。","uses":["练习赛","正式比赛","外校交流"],"worldbook":["外校体育馆","八王子学園八王子"]},{"id":"kokugakuin_kugayama","name":"國學院大學久我山高等学校","category":"basketball","lat":35.6868,"lng":139.599,"minZoom":10,"aliases":["國學院大學久我山","久我山高校"],"area":"杉并区","description":"现实东京高中篮球强校之一，可用于练习赛与正式赛事。","uses":["练习赛","正式比赛"],"worldbook":["外校体育馆","國學院大學久我山"]},{"id":"teikyo_high","name":"帝京高等学校","category":"basketball","lat":35.7587,"lng":139.7214,"minZoom":10,"aliases":["帝京高等学校","帝京高校"],"area":"板桥区","description":"现实高中，可作为篮球练习赛或赛事对手学校地点。","uses":["练习赛","正式比赛"],"worldbook":["外校体育馆","帝京"]},{"id":"jissen_gakuen","name":"実践学園高等学校","category":"basketball","lat":35.6972,"lng":139.6687,"minZoom":10,"aliases":["実践学園高等学校","实践学园"],"area":"中野区","description":"现实东京高中篮球强校之一，可用于练习赛与正式赛事。","uses":["练习赛","正式比赛"],"worldbook":["外校体育馆","実践学園"]},{"id":"sumida_park","name":"隅田公园","category":"event","lat":35.7122,"lng":139.803,"minZoom":10,"aliases":["隅田公园","隅田川"],"area":"浅草 / 墨田","description":"隅田川沿岸公共空间，可作为花火大会与夏季大型活动相关区域。具体活动日期必须由现实日历/世界书确定。","uses":["花火大会","夏季活动","散步"],"worldbook":["烟火大会","夏季活动"]},{"id":"jingu_gaien","name":"明治神宫外苑","category":"event","lat":35.6774,"lng":139.7174,"minZoom":10,"aliases":["明治神宫外苑","神宫外苑"],"area":"新宿 / 港区交界","description":"大型体育与季节活动区域，可作为神宫外苑花火等夏季活动地点。","uses":["花火大会","体育活动","散步"],"worldbook":["烟火大会","夏季活动"]},{"id":"asakusa_event_area","name":"浅草祭典区域","category":"event","lat":35.7136,"lng":139.796,"minZoom":12,"aliases":["浅草祭典区域","浅草祭"],"area":"浅草","description":"以浅草寺周边为核心的传统节庆活动区域。只在对应节庆日期激活剧情意义。","uses":["夏日祭","传统节庆"],"worldbook":["夏日祭","季节活动"]},{"id":"marunouchi_illumination","name":"丸之内冬季灯饰区域","category":"event","lat":35.68,"lng":139.7622,"minZoom":12,"aliases":["丸之内灯饰","丸之内冬季灯饰"],"area":"丸之内","description":"冬季城市灯饰活动锚点。只有在实际举办时段才应作为季节活动使用。","uses":["冬季灯饰","散步"],"worldbook":["冬季","季节活动"]}];
// Embedded once: the automatic-memory planner requires this full recognition catalog.
const AUTO_IDENTITY_CATALOG = [{"id":"fujiwara_chinatsu","name":"藤原千夏","profileUid":18,"bridgeUid":70,"voiceUid":77,"appearance":"天然明亮浅金色高位双马尾；灰蓝紫色眼睛；150cm。不能套御影玲奈的灰金及腰直发与酒红眼睛。","className":"1年1组","voice":"反应快、会接话，吐槽具体，嘴上找补时有小小的喜剧感；会直接关心，也有自己的主意。初识正常客气，不自动撒娇、吃醋或把陌生人当同居熟人。","primary":["浅金发","浅金色头发","浅金色的头发","明亮浅金发","天然浅金发","天然浅金色","金色双马尾","金色的双马尾"],"secondary":["双马尾","高位双马尾","高双马尾","灰蓝紫眼睛","灰蓝紫色眼睛","灰蓝紫色的眼睛"]},{"id":"shiraishi_mio","name":"白石澪","profileUid":19,"bridgeUid":71,"voiceUid":78,"appearance":"自然黑的腰际长直发，冷光下仅有轻微蓝黑光泽；轻薄长刘海、较长脸侧发；左耳上银蓝水滴发饰（细银夹加小冰蓝水滴）；雨蓝灰蓝眼睛；左眼下淡泪痣；168cm。不能套橘葵的蓝紫短发、棕红发尾、橙色发夹或青绿眼睛。","className":"1年1组","voice":"温柔、完整、可靠，有自己的小愿望和轻巧玩笑。说明清楚后会继续自己的事，认真不等于冷淡，无须句句停顿，也不是班级免费劳动力。入学日不能预演尚未实际任职的班长或风纪工作。","primary":["黑长直","黑色长直发","自然黑长发","自然黑的长发","乌黑长发","乌黑的长发","乌黑长直发","乌黑偏蓝长发","蓝黑色长发","深蓝黑长发"],"secondary":["银蓝水滴发饰","银蓝色水滴","银蓝色的水滴","冰蓝水滴","冰蓝色水滴","水滴形发饰","水滴形发夹","灰蓝色眼睛","灰蓝眼睛","灰蓝色的眼睛","雨蓝色眼睛","雨蓝眼睛","左眼泪痣","左眼下泪痣","左眼下的泪痣","左眼下方的泪痣"]},{"id":"tachibana_aoi","name":"橘葵","profileUid":20,"bridgeUid":72,"voiceUid":79,"appearance":"深蓝紫偏黑的层次短发，耳下至下颌附近，棕红或暗红褐色发尾，有外翘碎发及不对称刘海；左侧橙色几何发夹；青绿色眼睛、小青绿耳饰；157cm、左利手。蓝紫色短发＋棕红色发尾锁定本角色，不能报白石澪。","className":"1年4组","voice":"清爽利落，说话有内容，会干脆地笑、吐槽小失误；负责任不等于平板冷淡，害羞也不失去正常交流。私下有自己的喜好、烦恼与少女感，不复制澪的班务说明。篮球部经理工作只在实际入部任职后成立。","primary":["深蓝紫短发","蓝紫色短发","蓝紫色的短发","蓝紫短发","蓝紫的短发","深蓝紫色短发","深蓝紫色头发","深蓝短发","蓝紫色层次短发","深蓝紫偏黑的层次短发","深蓝紫偏黑的短发"],"secondary":["棕红色发尾","棕红色的发尾","棕红发尾","棕红的发尾","发尾是棕红色","发尾呈棕红色","发尾带棕红","发尾棕红","暗红褐发尾","暗红褐色发尾","橙色几何发夹","橙色几何形发夹","橙色发夹","青绿色眼睛","青绿色的眼睛","青绿眼睛","青绿色耳饰","青绿耳饰"]},{"id":"miura_kaho","name":"三浦夏帆","profileUid":21,"bridgeUid":73,"voiceUid":80,"appearance":"明亮铜橙红色长发，高马尾，深绿色细发圈；暖金棕色眼睛；163cm，健康运动体态。跑步或运动表本身不能认定是她，不能套橘葵的蓝紫短发。","className":"1年2组","voice":"爽朗主动、分享欲强、有竞争心，关心落在实际小事；笑和抱怨都直接，疲惫、失落时允许安静。运动话题不提供没有亲眼看过的比赛细节。","primary":["红发","红色头发","红色的头发","橙红发","橙红色头发","铜橙红发","铜橙红色头发","铜橙红色长发","铜红色头发"],"secondary":["单马尾","高马尾","高位马尾","深绿色发圈","深绿色细发圈","绿色发圈","暖金棕色眼睛","暖金棕色的眼睛","金棕色眼睛"]},{"id":"mikage_reina","name":"御影玲奈","profileUid":22,"bridgeUid":74,"voiceUid":81,"appearance":"香槟灰金、冷调低饱和及腰长直发；右侧深酒红细长几何发夹；深酒红杏眼；172cm。不能套藤原千夏的明亮金色双马尾或白石澪的黑长直、水滴发饰。","className":"1年7组","voice":"有礼貌、判断独立，对普通生活小事会认真好奇，也会为自己的过分郑重发笑。不是冰山命令者或谈判代表；家境不授予调查、知道同学私事或安排玩家的权力。","primary":["香槟灰金","香槟灰金色头发","灰金色头发","灰金色的头发","灰金长发","冷调灰金发","冷调浅金长发","灰金长直发"],"secondary":["及腰长直发","深酒红眼睛","酒红色眼睛","酒红色的眼睛","深酒红瞳","酒红瞳","深酒红发夹","细长酒红发夹","酒红色细长几何发夹","酒红色发夹"]}];
const EMBEDDED_GALLERY = {"version":"2026-09-04","source":"https://github.com/Hygge05/hibiya-rp-assets/tree/main/characters","covers":["ando_takuma.png","chen_yuzhe.png","fujiwara_chika.png","kamiya_daichi.png","kurokawa_takeru.png","kuze_keisuke.png","mikage_reina.png","miura_kaho.png","naruse_reiji.png","saeki_yuma.png","sakakibara_reo.png","segawa_naoya.png","shinohara_keigo.png","shiraishi_mio.png","shirakawa_soichiro.png","tachibana_aoi.png","tadokoro_shuhei.png"],"albums":{"chen_yuzhe":["陈予哲 冬训服.png"],"fujiwara_chika":["千夏 依恋.png","千夏 冬装 车站.png","千夏 冬装街道.png","千夏 冬装酒红裙.png","千夏 加油.png","千夏 吃醋.png","千夏 吹头发.png","千夏 夏日居家.png","千夏 夏日祭.png","千夏 失落.png","千夏 家居 沙发.png","千夏 房间里哭.png","千夏 新年参拜.png","千夏 校园祭.png","千夏 比基尼.png","千夏 泳装.png","千夏 深夜喝水.png","千夏 烘焙.png","千夏 茶道部.png","千夏 蹲哭.png","千夏 运动服.png","千夏 递饮料.png","千夏 黏人.png","千夏卧室开门.png","千夏逛街.png"],"mikage_reina":["mikage_reina.png","玲奈 下午茶.png","玲奈 冬日街景.png","玲奈 夏日祭.png","玲奈 教室看书.png","玲奈 新年祭拜.png","玲奈 流泪.png","玲奈 烟火大会.png","玲奈 美术馆.png","玲奈 落地窗前.png","玲奈 街景.png","玲奈 钢琴.png","玲奈 银座.png","玲奈 高级.png"],"miura_kaho":["千夏 依依不舍.png","真帆 书店.png","真帆 依恋.png","真帆 冬天居家.png","真帆 冬季约会.png","真帆 冬季训练准备.png","真帆 冬季训练后.png","真帆 冬季运动.png","真帆 吃醋.png","真帆 哭泣.png","真帆 夏天居家.png","真帆 夏季私服约会.png","真帆 夏日祭.png","真帆 夏日约会.png","真帆 夏日训练准备.png","真帆 失利之后的失落.png","真帆 新年祭拜.png","真帆 春季私服约会.png","真帆 比基尼.png","真帆 泳装1.png","真帆 海边私会.png","真帆 田径比赛服.png","真帆 训练完居家.png","真帆 运动装.png","真帆 雨季 .png","真帆 骑自行车.png"],"shiraishi_mio":["shiraishi_mio.png","澪 主动告白.png","澪 依依不舍.png","澪 冬季私服一起回家.png","澪 冬季等放学.png","澪 吃醋 勉强笑.png","澪 咖啡厅.png","澪 哭.png","澪 比基尼.png","澪 泳装.png","澪 给主角送圣诞礼物.png","澪 跟主角一起去拍照.png","澪 过生日.png","澪 雨季.png","白石澪 主动来找主角.png","白石澪 书店.png","白石澪 夏日祭.png","白石澪 安慰比赛失利的主角.png","白石澪 家庭烘焙.png","白石澪 新年祭拜.png","白石澪 靠在主角身上.png"],"tachibana_aoi":["tachibana_aoi.png","橘葵 依依不舍.png","橘葵 依赖.png","橘葵 写作业.png","橘葵 冬季 等主角坐车.png","橘葵 冬季灯光展.png","橘葵 刚起床.png","橘葵 吃醋.png","橘葵 吹头发.png","橘葵 咖啡厅.png","橘葵 坐哭.png","橘葵 夏日祭.png","橘葵 夏日祭2.png","橘葵 失落.png","橘葵 害羞.png","橘葵 家居做饭.png","橘葵 居家玩游戏.png","橘葵 帮主角检查伤势.png","橘葵 新年参拜.png","橘葵 校园.png","橘葵 比赛赢了的开心.png","橘葵 泳装1.png","橘葵 泳装2.png","橘葵 给主角看成绩单.png","橘葵 蹲着哭.png","橘葵 运动服.png","葵 比基尼.png"]},"repository":{"owner":"Hygge05","repo":"hibiya-rp-assets","branch":"main","folder":"characters"},"labels":{"ando_takuma":"安藤拓真","chen_yuzhe":"陈予哲","fujiwara_chika":"藤原千夏","kamiya_daichi":"神谷大地","kurokawa_takeru":"黒川武尊","kuze_keisuke":"久世圭介","shiraishi_mio":"白石澪","tachibana_aoi":"橘葵","miura_kaho":"三浦夏帆","mikage_reina":"御影玲奈","naruse_reiji":"成濑怜司","saeki_yuma":"佐伯悠真","sakakibara_reo":"榊原怜央","segawa_naoya":"瀬川直哉","shinohara_keigo":"篠原圭吾","shirakawa_soichiro":"白川宗一郎","tadokoro_shuhei":"田所修平"}};
const KEY = 'hibiya-reference-v48-home:';
const PROMPT = 'hibiya-director-persistent';
const GIRLS = ['藤原千夏','白石澪','橘葵','三浦夏帆','御影玲奈'];
const AGENCY = ['严格玩家控制','有限代行','自然代行'];
const CORE_INTENSITY = ['克制','标准','充分'];
const SCENE_DENSITY = ['简洁','标准','细致'];
const STAGES = [['陌生',0,0,0],['认识',3,0,0],['普通同学',10,5,0],['熟悉',20,15,0],['朋友',30,25,0],['亲近朋友',40,35,5],['特殊关系',50,45,15],['暧昧',58,52,28],['明确喜欢',66,60,42],['高度亲密',75,68,55]];
const data = EMBEDDED_REFERENCE_DATA, locations = EMBEDDED_LOCATIONS, gallery = EMBEDDED_GALLERY;
let local, storageKey = '', panel, tab = 'overview', busy = false, lastStat = '', boundSource;
let mvuReady = false, mvuWaitPromise = null, mvuLastDiagnostic = '';
let generationActive=false, chatEpoch=0, loadedMetadata=null, loadedChat=null, refreshRunning=false;
let writeQueue = Promise.resolve(), refreshTimer, mapView = {lat:35.6787,lng:139.7370,zoom:15};
const context = () => window.SillyTavern?.getContext?.();
function isGenerating(){const v=context()?.isGenerating;return generationActive||(typeof v==='function'?!!v():v===true);}
function saveMetadata(){const c=context();if(c?.saveMetadataDebounced)c.saveMetadataDebounced();else if(c?.saveMetadata)void Promise.resolve(c.saveMetadata()).catch(e=>say('聊天元数据保存失败：'+e.message,true));}
function sessionToken(){return {key:storageKey,epoch:chatEpoch,metadata:loadedMetadata};}
function sameSession(t){return !!(t&&t.key&&t.key===storageKey&&t.epoch===chatEpoch&&t.key===chatKey()&&t.metadata===context()?.chatMetadata);}
function assertSession(t){if(!sameSession(t))throw new Error('聊天或回复已切换，已取消旧操作。');}

const clone = x => JSON.parse(JSON.stringify(x));
const esc = x => String(x ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => globalThis.crypto?.randomUUID?.() || `hb-${Date.now()}-${Math.random().toString(16).slice(2)}`;
const val = id => panel.querySelector('#'+id)?.value || '';
const say = (s,error=false) => {const e=panel?.querySelector('[role=status]');if(e){e.textContent=s;e.className=error?'error':'';}};
const clamp = n => Math.max(0,Math.min(100,Number(n)||0));
function stage(r) {return [...STAGES].reverse().find(([,c,t,l])=>clamp(r.closeness)>=c&&clamp(r.trust)>=t&&clamp(r.romance)>=l)[0];}
function dateValue(s) {if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return null;const d=new Date(s+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s?+d:null;}
function countdown(date,today) {const a=dateValue(date),b=dateValue(today);if(a===null||b===null)return '日期待定';const n=Math.round((a-b)/86400000);return n===0?'今天':n>0?`还有 ${n} 天`:`已过 ${-n} 天`;}
function getMvuApi() {
 const list=[];
 try{list.push(globalThis.Mvu);}catch{}
 try{list.push(window.Mvu);}catch{}
 try{if(window.parent&&window.parent!==window)list.push(window.parent.Mvu);}catch{}
 return list.find(x=>x?.getMvuData)||null;
}
function getWaitGlobalInitialized() {
 try{if(typeof globalThis.waitGlobalInitialized==='function')return globalThis.waitGlobalInitialized.bind(globalThis);}catch{}
 try{if(typeof window.waitGlobalInitialized==='function')return window.waitGlobalInitialized.bind(window);}catch{}
 try{if(window.parent&&window.parent!==window&&typeof window.parent.waitGlobalInitialized==='function')return window.parent.waitGlobalInitialized.bind(window.parent);}catch{}
 return null;
}
async function waitForMvu(timeoutMs=15000) {
 const ready=()=>!!getMvuApi()?.getMvuData;
 if(ready()){mvuReady=true;mvuLastDiagnostic='MVU接口已连接';return true;}
 if(mvuWaitPromise)return mvuWaitPromise;
 mvuWaitPromise=(async()=>{
  const waiter=getWaitGlobalInitialized();
  if(waiter){
   try{await Promise.race([Promise.resolve(waiter('Mvu')),new Promise((_,reject)=>setTimeout(()=>reject(new Error('MVU wait timeout')),Math.min(timeoutMs,8000)))]);}catch{}
  }
  const start=Date.now();
  while(Date.now()-start<timeoutMs){if(ready()){mvuReady=true;mvuLastDiagnostic='MVU接口已连接';return true;}await new Promise(r=>setTimeout(r,250));}
  mvuReady=false;mvuLastDiagnostic='未检测到 Mvu 全局接口';return false;
 })().finally(()=>{mvuWaitPromise=null;});
 return mvuWaitPromise;
}
const WORLDLINE='independent-home-2026-04-08';
const HOME_ALIASES=['陈予哲家','自己家','家里','陈家','陈予哲的住所','陈予哲家客厅','陈予哲家玄关','陈予哲房间','陈予哲家厨房'];
function normalizeHomeLocation(value,previous=''){
 const raw=String(value||'').trim();
 if(HOME_ALIASES.includes(raw)||/^(陈予哲家|陈予哲的住所|陈家)(的)?(客厅|厨房|玄关|门前|门口|房间|卧室)$/.test(raw))return '陈予哲家';
 if(['客厅','厨房','玄关','房间','卧室'].includes(raw)&&HOME_ALIASES.includes(String(previous||'').trim()))return '陈予哲家';
 return raw;
}
function pristineOpeningState(s){
 if(s?.世界状态?.date!=='2026-04-08'||normalizeHomeLocation(s.世界状态.location)!=='陈予哲家'||!s.世界状态.current_scene?.includes('07:15'))return false;
 return GIRLS.every(n=>{
  const r=s[n+'关系'];
  return r&&r.closeness===0&&r.trust===0&&r.romance===0&&r.line_exchanged===false&&r.relationship_notes==='[]';
 })&&s.近期关键事实?.recent_facts==='[]';
}
function ensureWorldline(){
 const c=context(),meta=c?.chatMetadata;
 if(!meta||!Array.isArray(c.chat))return false;
 if(meta.hibiyaWorldlineV48)return meta.hibiyaWorldlineV48.id===WORLDLINE;
 const firstIndex=c.chat.findIndex(m=>m&&!m.is_system);
 if(firstIndex<0)return false;
 const first=c.chat[firstIndex],text=String(first.mes||'');
 // Only the first scene can certify a fresh story. A later date edit or a
 // newly sent message cannot silently convert an old chat into this worldline.
 const opening=!first.is_user&&/(2026年4月8日|2026-04-08)/.test(text)&&/(七点十五分|07:15)/.test(text)&&/(自家玄关|陈予哲家|自己家)/.test(text);
 let initialized=false;
 if(!first.is_user&&!/寄宿|寄住|同住|三月二十八|3月28|2026-03-28/.test(text)){
  try{initialized=pristineOpeningState(getMvuApi()?.getMvuData({type:'message',message_id:firstIndex})?.stat_data);}catch{}
 }
 if(!opening&&!initialized)return false;
 meta.hibiyaWorldlineV48={id:WORLDLINE,schemaVersion:1,initialVerified:initialized};
 // These are extension metadata, not additions to the MVU stat_data schema.
 if(!meta.hibiyaDirectorV48)meta.hibiyaDirectorV48={playerAgency:'严格玩家控制',coreCharacterIntensity:'充分',sceneDescriptionDensity:'标准'};
 if(!meta.hibiyaBasketballMemoryV48)meta.hibiyaBasketballMemoryV48={schemaVersion:2,reference:{competition:'',round:'',opponent:'',date:''},matchRecords:[],records:[]};
 saveMetadata();return true;
}
function confirmInitialMvu(){
 const c=context(),marker=c?.chatMetadata?.hibiyaWorldlineV48;
 if(marker?.id!==WORLDLINE)return false;
 if(marker.initialVerified===true)return true;
 const firstIndex=c.chat.findIndex(m=>m&&!m.is_system);
 try{
  if(firstIndex>=0&&pristineOpeningState(getMvuApi()?.getMvuData({type:'message',message_id:firstIndex})?.stat_data)){
   marker.initialVerified=true;saveMetadata();return true;
  }
 }catch{}
 mvuLastDiagnostic='新开场已识别，等待首楼正确InitVar。不会把复制来的旧关系或篮球世界状态作为新故事读取。';
 return false;
}
function normalizeLocationCommand(cmd,previous){
 if(cmd?.type!=='set'||!Array.isArray(cmd.args)||![2,3].includes(cmd.args.length))return;
 if(String(cmd.args[0]).replace(/^['"]|['"]$/g,'')!=='世界状态.location')return;
 const index=cmd.args.length-1,literal=cmd.args[index];
 if(typeof literal!=='string')return;
 let value;
 try{value=JSON.parse(literal);}catch{
  const match=literal.match(/^'([^'\\]*)'$/);if(!match)return;value=match[1];
 }
 if(typeof value!=='string')return;
 const normalized=normalizeHomeLocation(value,previous);
 if(normalized!==value)cmd.args[index]=JSON.stringify(normalized);
}

function mvuSnapshot() {
 if(!ensureWorldline()){mvuLastDiagnostic='当前聊天未确认4月8日自家开场。请使用配套开场与世界书新建聊天；不会读取或覆盖旧世界线MVU。';return null;}
 if(!confirmInitialMvu())return null;
 const m=getMvuApi(),c=context();if(!m?.getMvuData||!c?.chat?.length){mvuReady=false;return null;}
 mvuReady=true;
 const last=c.chat.length-1;
 for(let i=last;i>=Math.max(0,last-80);i--){
  try{const target={type:'message',message_id:i},datum=m.getMvuData(target);
   if(datum?.stat_data?.世界状态){mvuLastDiagnostic=`已读取第 ${i} 楼MVU`;return {target,data:datum};}
  }catch(e){mvuLastDiagnostic='读取MVU失败：'+(e?.message||e);}
 }
 mvuLastDiagnostic='当前聊天最近81楼未找到MVU；停止私有状态注入，不使用别的聊天或初始值代替。';return null;
}
function statData() {return mvuSnapshot()?.data?.stat_data || null;}
function projectStat(s) {
 const result={};
 for(const [root,fields] of Object.entries(data.schema)) {
  result[root]={};
  for(const [field,fallback] of Object.entries(fields)) {
   const v=s?.[root]?.[field];
   result[root][field]=typeof v===typeof fallback?v:fallback;
   if(typeof fallback==='number')result[root][field]=clamp(v);
  }
 }
 return result;
}
function active() {return !!(storageKey&&storageKey===chatKey()&&loadedMetadata===context()?.chatMetadata);}
function defaults() {return {version:13,travelDraft:{destination:'',mode:'自动'},agency:'严格玩家控制',coreIntensity:'充分',sceneDensity:'标准',referenceDraft:{competition:'',round:'',opponent:''},referenceSaved:{competition:'',round:'',opponent:'',date:''},matchDraft:{competition:'',round:'',opponent:'',hibiyaScore:'',opponentScore:'',points:'',rebounds:'',assists:'',steals:'',blocks:'',editingId:''},matchRecords:[],historyDraft:{competition:'',result:'',editingId:''},records:[],relationLog:[],rejectedNotes:[],affinityLedger:{},baseline:null,relationshipAuto:{},noteDraft:{person:'',index:-1,text:'',original:''},dates:{},todos:[],homes:[],cover:'',map:{lat:35.6787,lng:139.7370,zoom:15}};}
function chatKey() {
 const c=context();if(!c?.chatMetadata)return '';
 const id=c.getCurrentChatId?.()??c.chatId;
 if(id===undefined||id===null||id==='')return '';
 const avatar=c.characters?.[c.characterId]?.avatar;
 // A durable character filename avoids collisions when the roster is reordered.
 const owner=c.groupId!=null?['group',c.groupId]:['character',avatar??c.characterId??null];
 return KEY+JSON.stringify([owner,id]);
}
function basketballMeta() {const m=context()?.chatMetadata;return ensureWorldline()?m?.hibiyaBasketballMemoryV48||null:null;}
function saveBasketballMeta() {
 const c=context();if(!c?.chatMetadata||!local)return;
 c.chatMetadata.hibiyaBasketballMemoryV48={
  schemaVersion:2,
  reference:clone(local.referenceSaved||defaults().referenceSaved),
  matchRecords:clone(local.matchRecords||[]),
  records:clone(local.records||[]),
  updatedAt:new Date().toISOString()
 };
 saveMetadata();
}
// save() 只保存本地编辑状态。只有明确点击“保存/删除记忆”时才调用 saveBasketballMeta()，避免草稿污染模型记忆。
function save() {if(!active())throw new Error('请先打开一个聊天。');localStorage.setItem(storageKey,JSON.stringify(local));}
function directorMeta() {return ensureWorldline()?context()?.chatMetadata?.hibiyaDirectorV48||null:null;}
function saveDirectorMeta() {
 const c=context();if(!c?.chatMetadata)return;
 c.chatMetadata.hibiyaDirectorV48={playerAgency:local.agency,coreCharacterIntensity:local.coreIntensity,sceneDescriptionDensity:local.sceneDensity,updatedAt:new Date().toISOString()};
 saveMetadata();
}
function loadLocal() {
 ensureWorldline();const k=chatKey();if(k===storageKey&&local&&loadedMetadata===context()?.chatMetadata)return false;
 storageKey=k;chatEpoch++;loadedMetadata=context()?.chatMetadata;loadedChat=context()?.chat;local=defaults();lastStat='';promptApplyOk=false;
 if(k) {
  let raw=localStorage.getItem(k);
  if(raw){try{const s=JSON.parse(raw);for(const key of Object.keys(local))if(s[key]!==undefined)local[key]=s[key];}catch{say('本地记录读取失败，未覆盖原记录。',true);}}
  const meta=directorMeta();
  if(meta){
   if(AGENCY.includes(meta.playerAgency))local.agency=meta.playerAgency;
   if(CORE_INTENSITY.includes(meta.coreCharacterIntensity))local.coreIntensity=meta.coreCharacterIntensity;
   if(SCENE_DENSITY.includes(meta.sceneDescriptionDensity))local.sceneDensity=meta.sceneDescriptionDensity;
  }
  const sportMeta=basketballMeta();
  if(sportMeta){
   if(sportMeta.reference&&typeof sportMeta.reference==='object'){
    local.referenceSaved={...defaults().referenceSaved,...sportMeta.reference};
    if(!local.referenceDraft?.competition)local.referenceDraft={...defaults().referenceDraft,...sportMeta.reference};
   }
   if(Array.isArray(sportMeta.matchRecords))local.matchRecords=sportMeta.matchRecords;
   if(Array.isArray(sportMeta.records))local.records=sportMeta.records;
  }
  local.referenceDraft={...defaults().referenceDraft,...(local.referenceDraft||{})};
  local.referenceSaved={...defaults().referenceSaved,...(local.referenceSaved||{})};
  local.historyDraft={...defaults().historyDraft,...(local.historyDraft||{})};
  // Compatibility: old score records remain readable and can be edited to add personal stats.
  local.matchRecords=(Array.isArray(local.matchRecords)?local.matchRecords:[]).filter(x=>x&&typeof x==='object').map(x=>({...x,points:x.points??'',rebounds:x.rebounds??'',assists:x.assists??'',steals:x.steals??'',blocks:x.blocks??''}));
  local.travelDraft={...defaults().travelDraft,...(local.travelDraft||{})};
  if(!['自动',...TravelCore.modes].includes(local.travelDraft.mode))local.travelDraft.mode='自动';
  if(!AGENCY.includes(local.agency))local.agency='严格玩家控制';
  if(!CORE_INTENSITY.includes(local.coreIntensity))local.coreIntensity='充分';
  if(!SCENE_DENSITY.includes(local.sceneDensity))local.sceneDensity='标准';
  local.records=(Array.isArray(local.records)?local.records:[]).filter(x=>x&&typeof x==='object');
  for(const key of ['todos','homes','relationLog','rejectedNotes'])if(!Array.isArray(local[key]))local[key]=[];
  if(!local.affinityLedger||typeof local.affinityLedger!=='object')local.affinityLedger={};
  local.matchDraft={...defaults().matchDraft,...(local.matchDraft||{})};
  save();
 }
 mapView={...mapView,...local.map};return true;
}
const PLAYER_STAT_FIELDS=[['points','得分'],['rebounds','篮板'],['assists','助攻'],['steals','抢断'],['blocks','盖帽']];
function validPlayerStats(x) {return MemoryCore.validStats(x);}
function matchAverages() {return MemoryCore.averages(local.matchRecords);}
function savedSports(){return {reference:local.referenceSaved,matchRecords:local.matchRecords,records:local.records};}
function promptData(x){return MemoryCore.promptData(x);}
let autoMemoryCache=null;
function autoMemoryPlan(){
 let chat=context()?.chat||[];
 // A rejected swipe must not become its own evidence on regeneration.
 if(['regenerate','swipe'].includes(travelGenerationType)){
  let i=chat.length-1;while(i>=0&&!chat[i]?.is_user)i--;chat=chat.slice(0,i+1);
 }
 const signature=chat.map(m=>(m?.is_user?'u':m?.is_system?'s':'a')+String(m?.mes||'')).join('\u0000');
 const metadata=context()?.chatMetadata;
 if(autoMemoryCache?.signature===signature&&autoMemoryCache.metadata===metadata)return autoMemoryCache.plan;
 const plan=AutoMemoryCore.plan(chat,AUTO_IDENTITY_CATALOG,data.characters||[]);
 autoMemoryCache={signature,metadata,plan};return plan;
}
function currentSpeakers(){return autoMemoryPlan().actors;}
function autoMemoryScope(){return AutoMemoryCore.scope(statData(),autoMemoryPlan());}
function scopedMemoryPrompt(){
 const p=autoMemoryPlan(),s=statData(),scope=AutoMemoryCore.scope(s,p),recall=AutoMemoryCore.recall(s,p);
 const evidence=p.rows.filter(r=>r.isUser&&r.speech.length&&p.actors.some(n=>r.actors.includes(n))).slice(-32).map(r=>({message_id:r.index,actual_listeners:r.actors,quotes:r.speech}));
 const relationScenes=p.rows.filter(r=>r.index>=p.start&&r.actors.some(n=>p.actors.includes(n))).slice(-12).map(r=>({message_id:r.index,participants:r.actors,body:r.body}));
 return `
[自动分人物记忆｜4.14.0]
本轮后台自动识别的实际交流对象：${p.actors.join('、')||'身份尚未可靠确认'}。不要求玩家选择接收人、勾知情者或维护授权。身份未确认时依据当前输入自然演出，未知私有信息保持未知，不任意挑一份女主记忆来补齐。
每名NPC只能用本人实际经历、亲耳听到或明确已读到的内容。作者知道她们同校/班级，不代表她们认识；没建立相识前不能直呼另一人的姓氏。葵默认不认识千夏，也不知道千夏与玩家刚才说过话。不能临时补“刚才看见你们”“在名单上记住了你”“悠真跟我说”把旧场景搭过来。公开可查不是实际查过，看自己的分班不等于记住全校；看到远处两个人也不等于认出姓名或听清谈话。
自己姓名和班级可自报，不据此推断玩家班级、国籍、来日经历或朋友。实际听到“比赛赢了”只作胜负回应，不补分差、表现或个人数据；问句、猜测、眼神和吃醋也按同样范围核对。发言证据只证明说话者说过；正式正文里实际完成的互动可作为关系事件依据，不将转述认证为客观真相，不把提到某人升级为亲自认识某人。没有可核对来源的旧记录不作为知情授权，也不删除存档。
叙事用客观位置锚点（不是NPC私密知情）：${promptData({date:s?.世界状态?.date||'',location:s?.世界状态?.location||'',time:TravelCore.sceneTime(s?.世界状态?.current_scene||'')||''})}
可更新的本角色标量旧值（缺省不代表零或空值）：
<status_current_variables>${promptData(scope)}</status_current_variables>
按归属核验的只读记忆：${promptData(recall)}
关系总结可用的本次相遇原文（只作事实依据，不摘抄为记录）：${promptData(relationScenes)}
可引用的玩家实际发言证据（用于recent_facts）：${promptData(evidence)}
【relationship_notes关系事实总结：取代本字段的逐字对白归档规则】
relationship_notes只保存本角色与陈予哲之间具有长期关系价值的客观事件。每个数组元素的text必须是第三人称、上帝视角的事实总结，用1～2句完整中文概括发生了什么及对双方关系的已成立意义。一条记录只写一个事件；不保存原始对白，不使用第一人称或第二人称，不摘抄任何聊天句子，不把逐字发言放进text。日期、来源、归属与证据继续保存在后台字段，不写进正文。
只总结本轮或本次连续相遇里已实际发生且有依据的内容，例如正式初识、实质帮助、重要共同经历、借还物品、交换联系方式、明确约定及兑现、误会澄清、边界确立。普通寒暄、礼貌应声、重复问句、临时动作不归档；没有新的长期关系事件就不更新此字段。问名、提出帮助与邀请不等于已经互通姓名、完成帮助或答应同行。同一次未完成的互动不要按每句话反复归档。
关系意义必须有事实支持；不得推测未明确成立的感情、内心、信任增幅或关系阶段。可以客观概括两人建立初步认识、完成一次合作、明确某项承诺；不能仅凭客气或帮助写成心动、暧昧、互相信任或恋人。
上帝视角仅指文体，不授予全员知情：只总结归属角色实际参与或有真实来源的经历，不把另一女生、悠真的私谈或未告知的比分并入。角色转述仅能总结为发生了告知及其有限内容，不能据此确认所述内容的客观真实性。
模型只提交有价值的新元素，如{"text":"陈予哲与白石澪在校门附近第一次正式交谈。澪帮助他确认班级信息，两人建立了初步认识。","evidence":{"message_ids":[实际相关楼号],"current_reply":true}}。此例仅演示格式，不是本聊天事实；正文确实已发生相应帮助和介绍才可使用类似概括。message_ids只列本次连续相遇的实际楼号；current_reply表示包含本轮刚写完的正文。后台校验记录归属与场景出处，保存来源、日期和场景指纹，不要求text等于quote，不将原始对白复制到正文中。
本轮关系摘要可依据本轮正文刚完成的实际动作；不能以本轮临时编造的“她早就听说、认识、看过名单”自证过去。后台证据只核对出处，模型仍须核对事实和关系意义，不得声称已机械证明语义。
字段仍是JSON数组字符串，使用二参数set提交新增项，由后台追加合并；不替换根对象，不清空旧数组，不修改其他人物，不改变现有关系数值、编辑、删除或折叠功能。旧记录不批量重写。本规则只修改relationship_notes；recent_facts原有逐字发言证据及其他规则保持不变。

recent_facts维持原规则：仅提议新增逐字发言，text等于原始quotes值，evidence保留对应message_id与quote，known_by只列实际听者，由后台核验合并。此逐字要求不适用于relationship_notes。

世界状态.location/current_scene按主角本轮正文二参数set配对同步，date按实际时钟变化；只提供主角的客观出发位置给叙事，不授予NPC他人隐私。身体叶子字段仍仅按本轮客观变化更新。没有新增事实就不写更新。
`;
}
function autoSportsView(){
 const p=autoMemoryPlan(),audience=p.actors;
 const quotes=p.rows.filter(r=>r.isUser&&audience.length&&audience.every(n=>r.actors.includes(n))).flatMap(r=>r.speech);
 const view={reference:null,matchRecords:[],records:[]};
 for(const r of local.matchRecords||[]){
  const hs=MemoryCore.boundedInt(r.hibiyaScore,300),os=MemoryCore.boundedInt(r.opponentScore,300);if(hs===null||os===null)continue;
  const q=quotes.find(q=>r.opponent&&q.includes(r.opponent)&&!/不是|没有|假如|如果|假设/.test(q)&&new RegExp('(?:我们|日比谷)(?:以)?\\s*'+hs+'\\s*(?:比|[-：:])\\s*'+os+'(?:[^0-9]|$)').test(q));
  if(!q)continue;
  const safe={...r,name:r.name&&q.includes(r.name)?r.name:'仅已告知比分',competition:'',round:r.round&&q.includes(r.round)?r.round:'',date:r.date&&q.includes(r.date)?r.date:''};
  // Hearing a score never grants the private stat sheet. Actual spoken personal
  // stats remain available verbatim in the per-character evidence, not inferred here.
  for(const key of ['points','rebounds','assists','steals','blocks'])safe[key]='';
  view.matchRecords.push(safe);
 }
 for(const r of local.records||[])if(quotes.some(q=>!/不是|没有|假如|如果/.test(q)&&q.includes(r.name)&&q.includes(r.result)))view.records.push({...r,date:''});
 const ref=local.referenceSaved,c=comp(ref?.competition);
 if(c&&quotes.some(q=>!/不是|没有|假如|如果/.test(q)&&q.includes(c.name)&&(!ref.round||q.includes(ref.round))&&(!ref.opponent||q.includes(ref.opponent))))view.reference={...ref,date:''};
 return view;
}
function prepareAutoMemoryCommands(commands,datum,message){
 if(!generationAccess?.autoPlan)return commands;
 const p=generationAccess.autoPlan;
 const latest=context()?.chat?.[p.lastUser+1];
 const reply=typeof message==='string'?message:(latest&&!latest.is_user?latest.mes:'');
 const kept=AutoMemoryCore.prepare(commands,datum?.stat_data||generationAccess.stat,p,reply);
 try{
  const rejected=AutoMemoryCore.lastRejected();
  if(rejected.length&&active()){
   const stamp=new Date().toISOString().slice(0,16).replace('T',' ');
   for(const r of rejected)local.rejectedNotes.unshift({id:uid(),time:stamp,owner:r.owner,text:r.text,reason:r.reason});
   local.rejectedNotes=local.rejectedNotes.slice(0,60);save();
  }
 }catch(e){console.warn('[hibiya] rejected-note log failed',e);}
 return kept;
}
function filterAutoMemoryPayload(event,dryRun=false){
 if(dryRun||event?.dryRun||!event||!generationActive||!generationAccess||!sameSession(generationAccess.token))return;
 // Recompute after MESSAGE_SENT: v2.2.0 may signal generation before appending the user turn.
 const plan=autoMemoryPlan();
 for(const key of ['chat','prompt','messages']){
  if(Array.isArray(event[key]))event[key]=AutoMemoryCore.historyFilter(event[key],plan);
  else if(typeof event[key]==='string')event[key]=AutoMemoryCore.textFilter(event[key],plan);
 }
}

function basketballMemoryPrompt() {
 if(!active())return '';
 const lines=[];
 const view=autoSportsView();
 const r=view.reference||{};const rc=comp(r.competition);
 if(rc){
  const bits=[`赛事：${rc.name}`];if(r.round)bits.push(`当前轮次：${r.round}`);if(r.opponent)bits.push(`参考对手：${r.opponent}`);
  if(r.date)bits.push(`保存时剧情日期：${r.date}`);lines.push('保存的赛事参考（不是实时状态）：'+bits.join('；'));
 }
 if(view.matchRecords.length){
  lines.push('已记录单场比赛：');
  for(const x of view.matchRecords){
   const st=validPlayerStats(x);let row=`- ${x.name||comp(x.competition)?.name||'赛事'} / ${x.round||'轮次未记'}：日比谷 ${x.hibiyaScore} - ${x.opponentScore} ${x.opponent||'对手未记'}`;
   if(st)row+=`；陈予哲 ${st.points}分 ${st.rebounds}篮板 ${st.assists}助攻 ${st.steals}抢断 ${st.blocks}盖帽`;
   if(x.date)row+=`；记录日期 ${x.date}`;lines.push(row);
  }
  const a=MemoryCore.averages(view.matchRecords);if(a.games)lines.push(`陈予哲已录入${a.games}场的场均：${a.points.toFixed(1)}分 / ${a.rebounds.toFixed(1)}篮板 / ${a.assists.toFixed(1)}助攻 / ${a.steals.toFixed(1)}抢断 / ${a.blocks.toFixed(1)}盖帽。`);
 }
 if(view.records.length){
  lines.push('赛事履历：'+view.records.map(x=>`${x.name}：${x.result}${x.date?`（记录于${x.date}）`:''}`).join('；'));
 }
 if(!lines.length)return '';
 return `

[日比谷篮球记忆｜用户手动维护，持续生效]
${promptData(lines)}
以上仅为本轮实际交流对象均已通过原文获得的记录；保存数据不代表全员知晓。赛事状态是保存日期的参考，不证明已开赛、已晋级、已公布对手或比赛已结束。编辑区草稿、下拉框临时选择与重置操作不属于模型记忆，模型不得读取或推断。角色只能在来源允许的范围内引用，场均只按本次有权读取且完整填写的数据计算，不代表职业生涯总场均；不得自行改写已保存记录，不得凭空补完未记录的比赛或数据；这些记录不写入MVU。`;
}
// Per-chat director settings, scoped memory and the active travel request are re-applied on load.
// Static identity guidance is author metadata, not NPC knowledge or automatic entity recognition.
const EMBEDDED_IDENTITY_CATALOG = [{"id":"fujiwara_chinatsu","name":"藤原千夏","appearance":"天然明亮浅金色高位双马尾；灰蓝紫色眼睛；150cm。不能套御影玲奈的灰金及腰直发与酒红眼睛。","className":"1年1组","voice":"反应快、会接话，吐槽具体，嘴上找补时有小小的喜剧感；会直接关心，也有自己的主意。初识正常客气，不自动撒娇、吃醋或把陌生人当同居熟人。"},{"id":"shiraishi_mio","name":"白石澪","appearance":"自然黑的腰际长直发，冷光下仅有轻微蓝黑光泽；轻薄长刘海、较长脸侧发；左耳上银蓝水滴发饰（细银夹加小冰蓝水滴）；雨蓝灰蓝眼睛；左眼下淡泪痣；168cm。不能套橘葵的蓝紫短发、棕红发尾、橙色发夹或青绿眼睛。","className":"1年1组","voice":"温柔、完整、可靠，有自己的小愿望和轻巧玩笑。说明清楚后会继续自己的事，认真不等于冷淡，无须句句停顿，也不是班级免费劳动力。入学日不能预演尚未实际任职的班长或风纪工作。"},{"id":"tachibana_aoi","name":"橘葵","appearance":"深蓝紫偏黑的层次短发，耳下至下颌附近，棕红或暗红褐色发尾，有外翘碎发及不对称刘海；左侧橙色几何发夹；青绿色眼睛、小青绿耳饰；157cm、左利手。蓝紫色短发＋棕红色发尾锁定本角色，不能报白石澪。","className":"1年4组","voice":"清爽利落，说话有内容，会干脆地笑、吐槽小失误；负责任不等于平板冷淡，害羞也不失去正常交流。私下有自己的喜好、烦恼与少女感，不复制澪的班务说明。篮球部经理工作只在实际入部任职后成立。"},{"id":"miura_kaho","name":"三浦夏帆","appearance":"明亮铜橙红色长发，高马尾，深绿色细发圈；暖金棕色眼睛；163cm，健康运动体态。跑步或运动表本身不能认定是她，不能套橘葵的蓝紫短发。","className":"1年2组","voice":"爽朗主动、分享欲强、有竞争心，关心落在实际小事；笑和抱怨都直接，疲惫、失落时允许安静。运动话题不提供没有亲眼看过的比赛细节。"},{"id":"mikage_reina","name":"御影玲奈","appearance":"香槟灰金、冷调低饱和及腰长直发；右侧深酒红细长几何发夹；深酒红杏眼；172cm。不能套藤原千夏的明亮金色双马尾或白石澪的黑长直、水滴发饰。","className":"1年7组","voice":"有礼貌、判断独立，对普通生活小事会认真好奇，也会为自己的过分郑重发笑。不是冰山命令者或谈判代表；家境不授予调查、知道同学私事或安排玩家的权力。"}];
// Static author-side constraints only. Do not treat author metadata as NPC knowledge or migrate relationships on an identity match.
function identityPrompt(){
 return `
[日比谷身份与自然收尾｜4.14.0]
下面是固定人物的后台设计索引，不是现场人物读过的资料，也不代表她们在场。按用户实际指定的同一人的独立外貌组合核对身份；触发条目、文件夹、制服、班级、职务和旧人工勾选都不负责认人。单一特征、多人各取一项、否定和引用不构成确认。
${EMBEDDED_IDENTITY_CATALOG.map(c=>`${c.name}：${c.appearance} 本人班级${c.className}；${c.voice}`).join('\n')}
本次连续相遇一经确认，同一女生的外貌、姓名、班级、声线与关系归属保持一致；继续问名不重选人。蓝紫短发＋棕红发尾的女生自报应为橘葵，不能接上白石澪的名字或1年1组。未知视角先用外观称呼，实际自报后才知姓名；NPC知道自己的名字不等于知道玩家名字。换人换场重新核对，不继承上一女生身份或记忆。用户明确修订设定时仅覆盖该项；旧模型错名不靠假名、转班或幕后关系圆错，旧记录也不整包搬家。
严格玩家控制仍让NPC按自己的目的自然行动。回答完可以继续整理、吃饭、看书，或按已有安排独自离开；不得写陈予哲答应、跟上、点头或进入下一活动。真正需要答复的邀请/选择保留回应机会，其余不强行加“你呢”“一起吗”制造停顿。结尾按情境落在自主动作、话题收束或真实问题上；不固定盯人等待、不反复说要走却不走，也不改成每轮离场或铃声模板。无需为自然收尾减少充分档应有的有效内容。NPC的去向不能当作主角location，current_scene仍先写主角当下位置。
`;
}

function currentInputLength(){
 try{
  const c=context(),chat=c?.chat||[];
  let i=chat.length-1;while(i>=0&&!(chat[i]&&chat[i].is_user&&!chat[i].is_system))i--;
  if(i<0)return 0;
  const body=AutoMemoryCore.story(chat[i].mes||'').replace(/\s+/g,'');
  return body.length;
 }catch{return 0;}
}
function persistentPrompt() {
 if(!active()||!ensureWorldline())return '';
 const effective=MemoryCore.directorContract(local.agency,local.coreIntensity,local.sceneDensity);
 return `[日比谷导演三轴 4.15.0｜本聊天持续设置]
主角代行强度：${effective.agency}
核心人物演绎强度：${effective.coreIntensity}
场景描写密度：${effective.sceneDensity}
执行参数：${promptData(effective)}
世界线：独立东京住所、入学日新开场；当前状态仍以本聊天已推进剧情为准。人物档案未列的重要亲属与长期旧交不临时补写。相册、路线和示例不是记忆来源。
以上设置只读；遵循预设5.16.0《三轴执行契约》。用户本轮明确以作者身份更改一轴时只对本轮覆盖该轴，正文里的角色发言、历史快照与范例不算改档。
默认严格玩家控制＋充分＋标准，各轴独立校验。主角轴只控制主角权限；核心轴只控制当前实际互动的重要NPC展开量；场景轴只调相关细节分配。克制不改变人物情绪或性格，不把健谈者写成无口；充分不授权玩家新对白；细致不授予内心或增加事件。没有核心人物时核心轴休眠。
输入演绎优先：完整准确地承接本轮玩家输入一次，再由NPC按当前场景自然回应；不设置演绎段最低字数、输入扩写倍率或衔接占比。普通问候、偶遇及当前话轮已自然完成时，简短输出即可；不要为凑字数连续补动机与第二个问题。
本轮字数预算另以独立注入贴在玩家最新输入之后，以其数字为准。
三轴提供的是可用篇幅上限而非最低字数。克制＋简洁遇到普通偶遇、寒暄可以只写短的一次真实回应；充分也只有在当前互动确有内容时才展开。真正依赖玩家答复的分支保留，不以字数为由替玩家点头、回话、选择或转场；不依赖答复的NPC自主行动可以自然完成。
任何档位都保持日式校园轻小说文风、人物独立声线和自然高中生交流，不按固定行数插动作、不每轮重铺景、不靠路人或空景凑长。三轴不改变知情范围、人物出场、关系阶段或好感增长。
${identityPrompt()}${scopedMemoryPrompt()}${basketballMemoryPrompt()}${travelExecutionPrompt()}`;
}
let promptApplyOk=false,promptAppliedAt=0;
function affinityLedger(){local.affinityLedger=local.affinityLedger||{};return local.affinityLedger;}
function pruneLedger(date){
 const led=affinityLedger(),keep={};
 for(const k of Object.keys(led))if(k.startsWith((date||'nodate')+'|'))keep[k]=led[k];
 if(Object.keys(keep).length!==Object.keys(led).length){local.affinityLedger=keep;save();}
 return local.affinityLedger;
}
function logGuardNotes(notes,owner='守卫'){
 if(!notes?.length||!active())return;
 const stamp=new Date().toISOString().slice(0,16).replace('T',' ');
 for(const n of notes)local.rejectedNotes.unshift({id:uid(),time:stamp,owner,text:'',reason:n});
 local.rejectedNotes=local.rejectedNotes.slice(0,60);save();
}
const BUDGET_PROMPT='hibiya-director-turn-budget';
function budgetPrompt(){
 if(!active()||!ensureWorldline())return '';
 const effective=MemoryCore.directorContract(local.agency,local.coreIntensity,local.sceneDensity);
 const b=MemoryCore.lengthBudget(effective,currentInputLength());
 const strict=effective.agency==='严格玩家控制'?'严格主角控制：仅承接玩家已写内容，不新增主角台词、主观动作或决定。':'主角新增内容仍须符合当前A轴。';
 return `[日比谷导演｜本轮最终档位与整轮上限（不是玩家发言）]
主角代行：${effective.agency}；NPC演绎：${effective.coreIntensity}；场景描写：${effective.sceneDensity}。${strict}
本轮小说正文硬上限：${b.ceiling}个中文字（不含UpdateVariable块），允许远短于此数；没有最低字数、输入扩写倍率、演绎／衔接占比。${b.shortSceneHint}。
普通偶遇、打招呼、简短提问：承接玩家已经写出的动作或话，NPC作当前最自然的回应；若问出需要玩家答复的真实问题，直接在这个话轮停笔，不让同一人连续解释自己的礼貌、改口或提出第二问题。克制＋简洁尤其不安排逐项外貌清单、手部/视线微动作或额外心理分析。复杂事务、真实连续互动和比赛仍可根据内容展开，不能略写玩家已给出的事实。
仅在真正的比赛进行中适用1.5倍上限（${Math.round(b.ceiling*1.5)}字），并按原比赛节奏与玩家决策点停笔；不得对普通篮球闲聊放宽。当前设置若与旧聊天历史、旧预算或预设默认值不同，以本轮上述三轴为准。结束仍按原有语法输出完整UpdateVariable块。`;
}
let promptQueue=Promise.resolve();
async function applyPrompt() {
 // Serialize writes so a slow previous update cannot overwrite a newer choice.
 const run=async()=>{
  try{
   loadLocal();const c=context();
   if(!c?.setExtensionPrompt){promptApplyOk=false;return false;}
   const token=sessionToken(),body=active()?persistentPrompt():'';
   const turnBudget=body?budgetPrompt():'';
   await c.setExtensionPrompt(PROMPT,body,1,1,false,0,()=>sameSession(token));
   await c.setExtensionPrompt(BUDGET_PROMPT,turnBudget,1,0,false,1,()=>sameSession(token));
   if(!sameSession(token)){promptApplyOk=false;return false;}
   // This confirms that both writes completed; it does not claim that a live
   // generation request has been independently captured and inspected.
   promptApplyOk=!!body;promptAppliedAt=Date.now();return promptApplyOk;
  }catch(e){promptApplyOk=false;console.error('[hibiya] director/identity prompt injection failed',e);return false;}
 };
 const result=promptQueue.then(run);promptQueue=result.catch(()=>{});return result;
}
// UI projection is read-only. Writes preserve unknown fields and MVU internal data.
function mutateStat(mutator) {
 const token=sessionToken();
 const run=async()=>{
  assertSession(token);
  if(isGenerating())throw new Error('正在生成回复，请等待结束后再修改。');
  const m=getMvuApi(),snapshot=mvuSnapshot();
  if(!m?.replaceMvuData||!snapshot)throw new Error('当前聊天还没有可编辑的日比谷MVU状态；请先让MVU完成一次初始化/回复。');
  const original=snapshot.data,next=clone(original);
  next.stat_data=clone(original.stat_data);mutator(next.stat_data,next);
  assertSession(token);
  if(JSON.stringify(next)!==JSON.stringify(original))await m.replaceMvuData(next,snapshot.target);
  assertSession(token);
 };
 const result=writeQueue.then(run);writeQueue=result.catch(()=>{});return result;
}
function recordRelations(s,source='剧情变化') {
 if(!s||!active())return;
 const next=Object.fromEntries(GIRLS.map(n=>[n,Object.fromEntries(['closeness','trust','romance'].map(f=>[f,clamp(s[n+'关系']?.[f])]))]));
 if(local.baseline)for(const name of GIRLS) {
  const deltas=Object.fromEntries(['closeness','trust','romance'].map(f=>[f,next[name][f]-(local.baseline[name]?.[f]??next[name][f])]).filter(([,n])=>n!==0));
  if(Object.keys(deltas).length)local.relationLog.unshift({id:uid(),name,date:s.世界状态?.date||'',deltas,source});
 }
 local.baseline=next;local.relationLog=local.relationLog.slice(0,300);save();
}
function relationAutoState(name) {
 local.relationshipAuto=local.relationshipAuto||{};
 return local.relationshipAuto[name]||(local.relationshipAuto[name]={initialized:false,maxCloseness:0,progress:0});
}
function relationHistoryFor(name) {
 return (local.relationLog||[]).filter(x=>x.name===name&&Number.isFinite(Number(x.deltas?.closeness)));
}
async function enforceRelationshipAutoTrust(s,source='剧情变化') {
 if(!s||!active()||isGenerating())return s;
 const token=sessionToken();
 const snapshot=mvuSnapshot(),saved=snapshot?.data?.hibiyaAutoTrustV48;
 // The progress ledger travels with the selected MVU reply, so swiping restores
 // that branch's own ledger. Migration uses current values without catch-up gifts.
 const plan=MemoryCore.trustPlan(s,saved||{});
 const m=getMvuApi();if(!snapshot||!m?.replaceMvuData)return s;
 if(JSON.stringify(saved||{})===JSON.stringify(plan.states)&&!Object.keys(plan.bonuses).length)return s;
 const run=async()=>{
  assertSession(token);if(isGenerating())return s;
  const fresh=mvuSnapshot();if(!fresh||JSON.stringify(fresh.target)!==JSON.stringify(snapshot.target)||JSON.stringify(fresh.data)!==JSON.stringify(snapshot.data))return statData()||s;
  const next=clone(fresh.data);
  for(const [name,bonus] of Object.entries(plan.bonuses)){const r=next.stat_data[name+'关系'];if(r)r.trust=clamp(clamp(r.trust)+bonus);}
  next.hibiyaAutoTrustV48=plan.states;
  await m.replaceMvuData(next,fresh.target);assertSession(token);
  return next.stat_data;
 };
 const result=writeQueue.then(run);writeQueue=result.catch(()=>{});return result;
}
function resetRelationAutoAnchor(name,closeness){
 const st=relationAutoState(name);st.initialized=true;st.maxCloseness=clamp(closeness);st.progress=0;save();
}
function locationText(s=statData()) {
 return normalizeHomeLocation(s?.世界状态?.location||'');
}
function resolveCurrentLocation(s=statData()) {
 const raw=locationText(s);if(!raw||/途中|前往|→|在路上/.test(raw))return null;
 let best=null,bestScore=0;
 for(const l of visibleLocations(s)){
  for(const term of [l.name,...(l.aliases||[])].filter(Boolean)){
   // Only a location prefix identifies where the player actually is.
   // A mentioned destination or quoted "my home" does not.
   if(raw===term||raw.startsWith(term)){
    const score=term.length;if(score>bestScore){best=l;bestScore=score;}
   }
  }
 }
 return best;
}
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

const WorldStateCore=createWorldStateCore();
function worldStateStatus(snapshot=mvuSnapshot()){
 if(!snapshot)return null;
 const index=snapshot.target.message_id,chat=context()?.chat||[];
 let latest=-1,previous=null;
 for(let i=chat.length-1;i>=0;i--)if(chat[i]&&!chat[i].is_user&&!chat[i].is_system){latest=i;break;}
 for(let i=index-1;i>=Math.max(0,index-81);i--){
  try{const w=getMvuApi()?.getMvuData({type:'message',message_id:i})?.stat_data?.世界状态;if(w){previous=w;break;}}catch{}
 }
 const world=snapshot.data.stat_data.世界状态,status=WorldStateCore.assess(world,previous,locations),manual=snapshot.data.hibiyaWorldSyncV491?.manual;
 if(manual?.location===world.location&&manual?.scene===world.current_scene){status.canRepair=false;if(status.kind==='conflict')status.reason='本楼地点已由用户明确校正，保留该值并提示检查场景文字';}
 return {...status,pending:latest>index,index};
}
async function enforceWorldLocation(s){
 if(!s||!active()||isGenerating()||busy)return s;
 const token=sessionToken(),snapshot=mvuSnapshot(),status=worldStateStatus(snapshot),m=getMvuApi();
 if(!snapshot||!m?.replaceMvuData||!status?.canRepair||status.pending)return s;
 const run=async()=>{
  assertSession(token);if(isGenerating()||busy)return statData()||s;
  const fresh=mvuSnapshot();
  if(!fresh||JSON.stringify(fresh.target)!==JSON.stringify(snapshot.target)||JSON.stringify(fresh.data)!==JSON.stringify(snapshot.data))return statData()||s;
  const check=worldStateStatus(fresh);if(!check?.canRepair||check.pending)return statData()||s;
  const next=clone(fresh.data),old=next.stat_data.世界状态.location;
  next.stat_data.世界状态.location=check.candidate.name;
  next.hibiyaWorldSyncV491={from:old,to:check.candidate.name,reason:check.reason,messageId:fresh.target.message_id};
  await m.replaceMvuData(next,fresh.target);assertSession(token);
  say('已按本楼明确的主角当前场景校正地点：'+old+' → '+check.candidate.name+'。');
  return next.stat_data;
 };
 const result=writeQueue.then(run);writeQueue=result.catch(()=>{});return result;
}
function worldStateNotice(){
 const status=worldStateStatus();if(!status)return '';
 if(status.pending)return '<p class="hb-muted is-error">本轮MVU尚未落盘，当前显示较早楼层的状态；暂不从旧地点发送地图移动。</p>';
 if(status.kind!=='conflict')return '';
 return '<p class="hb-muted is-error">地点与主角当前场景不一致：场景明确位于 '+esc(status.candidate.name)+'。'+esc(status.reason)+'；不会用其他人物的目的地代替主角位置。</p>'+button('hb-use-scene-location','按当前场景校正地点');
}
async function correctLocationFromScene(){
 const status=worldStateStatus();if(!status||status.pending||status.kind!=='conflict')throw new Error('目前没有可明确采用的场景地点。');
 const wanted=status.candidate.id;
 await mutateStat(s=>{
  const candidate=WorldStateCore.scene(s.世界状态?.current_scene,locations);
  if(candidate?.id!==wanted)throw new Error('当前场景已变化，请重新查看。');
  s.世界状态.location=candidate.name;
 });
 lastStat='';await applyPrompt();render();say('已按主角当前场景校正实际地点；时间和关系未改动。');
}

const TravelCore=(()=>{
 'use strict';
 const modes=['步行','公共交通','出租车'];
 const pad=n=>String(n).padStart(2,'0');
 function distance(a,b){const r=x=>x*Math.PI/180,q=Math.sin(r(b.lat-a.lat)/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(r(b.lng-a.lng)/2)**2;return 6371*2*Math.asin(Math.min(1,Math.sqrt(q)));}
 function estimate(a,b,requested='自动'){
  if(!a||!b||![a.lat,a.lng,b.lat,b.lng].every(Number.isFinite))throw new Error('地点坐标无效');
  if(![...modes,'自动'].includes(requested))throw new Error('未支持的交通方式');
  const air=distance(a,b),mode=requested==='自动'?(air*1.18<=1.5?'步行':'公共交通'):requested;
  if(a.id===b.id)return {mode,km:0,minutes:0};
  // Separate nearby pins are still distinct places: do not give a zero-minute transfer.
  if(air<0.08)return {mode,km:air*1.18,minutes:1};
  const km=air*(mode==='步行'?1.18:mode==='出租车'?1.2:1.25);
  const minutes=mode==='步行'?Math.max(3,Math.round(2+km/4.8*60)):mode==='出租车'?Math.max(6,Math.round(4+km/22*60)):Math.max(8,Math.round(10+km/28*60+(km>8?4:0)));
  return {mode,km,minutes};
 }
 function validTime(t){return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t||'');}
 function validDate(d){if(!/^\d{4}-\d{2}-\d{2}$/.test(d||''))return false;const date=new Date(d+'T00:00:00Z');return Number.isFinite(+date)&&date.toISOString().slice(0,10)===d;}
 function advance(date,time,minutes){
  if(!validTime(time)||!Number.isInteger(minutes)||minutes<0)return null;
  const [h,m]=time.split(':').map(Number),total=h*60+m+minutes,days=Math.floor(total/1440);
  return {date:validDate(date)?new Date(Date.parse(date+'T00:00:00Z')+days*86400000).toISOString().slice(0,10):null,time:pad(Math.floor(total%1440/60))+':'+pad(total%60),days};
 }
 function sceneTime(scene){
  // Only an anchored current-time label. Appointment times elsewhere are not a clock.
  const match=String(scene||'').match(/^\s*(?:(?:\d{4}-\d{2}-\d{2})\s*)?(?:[【\[]\s*)?(?:(?:当前(?:剧情)?(?:时间|时刻)|剧情时刻|时间|时刻)\s*[:：]?\s*)?((?:[01]\d|2[0-3])[:：][0-5]\d)(?=$|[^\d])/);
  return match?match[1].replace('：',':'):null;
 }
 function setSceneTime(scene,time){
  if(!validTime(time))throw new Error('请输入有效时刻');
  const s=String(scene||'').replace(/^\s*(?:(?:\d{4}-\d{2}-\d{2})\s*)?(?:[【\[]\s*)?(?:(?:当前(?:剧情)?(?:时间|时刻)|剧情时刻|时间|时刻)\s*[:：]?\s*)?(?:[01]\d|2[0-3])[:：][0-5]\d(?:\s*[】\]])?\s*[｜|·，,；;—-]?\s*/,'');
  return time+'｜'+s;
 }
 function stripQuotes(text){return String(text||'').replace(/「[^」]*」|『[^』]*』|“[^”]*”|"[^"\n]*"|<[^>]*>/g,' ');}
 function detect(text,places){
  if(typeof text!=='string')return null;
  if(/^（地图移动·已确认）(?:\s|$)/.test(text)){
   const name=text.match(/(?:^|\s)目的地：「([^「」\r\n]{1,200})」(?=\s|$)/)?.[1];
   const mode=text.match(/(?:^|\s)交通方式：(步行|公共交通|出租车)(?=\s|$)/)?.[1];
   const supplied=text.match(/(?:^|\s)预计用时：约(\d{1,4})分钟/)?.[1];
   const dest=places.find(p=>p.name===name);
   if(!dest||!mode||supplied===undefined||Number(supplied)>1440)return null;
   return {kind:'confirmed',source:'map',destinations:[dest.id],requestedMode:mode};
  }
  const s=stripQuotes(text).trim();
  if(!s||/^(?:他说|她说|他们|她们|他说完|她说完|他(?:现在|准备|要|去)|她(?:现在|准备|要|去)|有人|以下|例子|举例|测试|请(?:检查|分析|修改|解释))/.test(s))return null;
  if(/^(?:我)?(?:对.{1,16}说|告诉|问起|提到|讨论)/.test(s))return null;
  if(/(?:不去|不走|不出门|不前往|不回家|先不|暂不|别去|不要去|取消|改天|明天|后天|下周|如果|假如|要是|打算|计划|准备明|等.{0,18}(?:再去|再走|再出发)|想(?:要)?去|去过|刚从|刚才去|昨天|之前去)/.test(s)||/[?？]/.test(s))return null;
  if(/(?:多久|多远|怎么走|如何去|能不能去|可以去|要不要去|去.*(?:吗|么)[。！\s]*$)/.test(s))return null;
  if(!/(?:前往|动身|出发|出门|回家|回到|返回|去|走到|走回|走向|赶往|上学|回校|往.{1,25}(?:走|去)|向.{1,25}(?:走|去))/.test(s))return null;
  const hits=[];
  for(const p of places)for(const term of [...new Set([p.name,...(p.aliases||[])])]){
   let at=s.indexOf(term);
   while(at>=0){
    const before=s.slice(Math.max(0,at-10),at);
    if(/(?:去|前往|到|回|返回|走向|赶往|往|向|抵达|到达)(?:了|那边的|附近的|那家|那座)?\s*$/.test(before))hits.push({at,end:at+term.length,id:p.id});
    at=s.indexOf(term,at+term.length);
   }
  }
  if(/回家/.test(s)&&places.some(p=>p.id==='chen_yuzhe_home')){const at=s.indexOf('回家');hits.push({at:at+1,end:at+2,id:'chen_yuzhe_home'});}
  if(/(?:去上学|去上课|回校|出门上学)/.test(s)&&places.some(p=>p.id==='hibiya_high_school')){const at=s.search(/去上学|去上课|回校|出门上学/);hits.push({at,end:at+3,id:'hibiya_high_school'});}
  // Longest name wins where aliases overlap (国立国会图书馆 ≠ 校内图书馆).
  hits.sort((a,b)=>(b.end-b.at)-(a.end-a.at));const accepted=[];
  for(const h of hits)if(!accepted.some(a=>h.at<a.end&&a.at<h.end))accepted.push(h);
  accepted.sort((a,b)=>a.at-b.at);
  const destinations=[...new Set(accepted.map(h=>h.id))];
  if(!destinations.length)return {kind:'reference',source:'manual',destinations:[],reason:'出行动词已出现，但目标未匹配唯一地图节点；不能代选终点'};
  const explicit=[];
  if(/步行|走路|走着|徒步|(?:往|向).{1,25}走(?:去|过去|着)?|走到|走去|走回/.test(s))explicit.push('步行');
  if(/公共交通|地铁|电车|公交|巴士|乘车/.test(s))explicit.push('公共交通');
  if(/出租车|打车|的士|网约车|计程车/.test(s))explicit.push('出租车');
  const unsupported=/骑(?:车|自行车|单车|摩托)|自行车|跑步|跑去|自驾|开车|摩托车/.test(s);
  if(destinations.length!==1||explicit.length>1||unsupported)return {kind:'reference',source:'manual',destinations,reason:unsupported?'所选方式不在地图三种方式内':destinations.length>1?'多段或尚未消歧的目标':'出现多种交通方式'};
  return {kind:'confirmed',source:'manual',destinations,requestedMode:explicit[0]||'自动'};
 }
 function makePlan(world,origin,dest,mode,source){
  const r=estimate(origin,dest,mode),departureTime=sceneTime(world?.current_scene),departureDate=validDate(world?.date)?world.date:null;
  return {source,originId:origin.id,origin:origin.name,destinationId:dest.id,destination:dest.name,requestedMode:mode,mode:r.mode,estimatedMinutes:r.minutes,km:Number(r.km.toFixed(3)),departureDate,departureTime,arrival:advance(departureDate,departureTime,r.minutes)};
 }
 return {modes,distance,estimate,validDate,validTime,advance,sceneTime,setSceneTime,detect,makePlan};
})();
function haversineKm(a,b){return TravelCore.distance(a,b);}
function estimateRoute(origin,dest,mode){return TravelCore.estimate(origin,dest,mode);}
function routeState() {
 const status=worldStateStatus();
 if(status?.pending)return {error:'本轮MVU尚未同步，暂不从旧地点计算出行。'};
 if(status?.kind==='conflict')return {error:'地点与当前场景矛盾，请在当前状态页校正地点后出行。'};
 const s=statData(),dest=visibleLocations(s).find(x=>x.id===val('hb-place')),requested=val('hb-travel-mode')||'自动',origin=resolveCurrentLocation(s);
 if(!dest)return {error:'请选择目的地。'};
 if(!origin)return {error:`无法从当前MVU地点“${s?.世界状态?.location||'未记录'}”匹配到地点库，暂时不能自动估算路线。`};
 if(origin.id===dest.id)return {origin,dest,error:'当前已经位于这个地点。'};
 const plan=TravelCore.makePlan(s.世界状态,origin,dest,requested,'map');
 return {origin,dest,...estimateRoute(origin,dest,requested),plan};
}
let travelGenerationType='',travelGenerationWorld=null;
function travelMessage(route,world){
 const oneLine=s=>String(s||'').replace(/[\r\n「」]/g,' ').trim();
 const plan=TravelCore.makePlan(world,route.origin,route.dest,route.mode,'map');
 return [
  '（地图移动·已确认）',
  '目的地：「'+oneLine(route.dest.name)+'」',
  '交通方式：'+plan.mode,
  '预计用时：约'+plan.estimatedMinutes+'分钟（地图估算，不是实时导航）',
  '地图估算起点：「'+oneLine(world.location||route.origin.name)+'」',
  plan.departureTime?'出发时刻：'+(plan.departureDate||'日期待定')+' '+plan.departureTime+'；正常抵达：'+(plan.arrival.date||'日期待定')+' '+plan.arrival.time:'出发时刻：当前MVU未记录明确时刻；沿用正文最后可信时刻计算，无法确认则只记耗时，不补造钟点。',
  '我现在就前往上述目的地，出行目标和交通方式已经决定。本轮抵达目的地后留下新的行动空间。先自然离场，不另开闲聊、家务或邀约拖延出发，不替我新增对白。正文交通方式、经过分钟与抵达时刻须一致；不把步行改成电车。普通路程包含在总耗时内，不重复加候车和接驳时间；只在真实阻碍或重大新选择前暂停。'
 ].join('\n');
}
function travelHash(text){let h=2166136261;for(const ch of String(text)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}
function travelKey(index){
 const chat=context()?.chat||[];let prev='';
 for(let i=index-1;i>=0;i--)if(chat[i]&&!chat[i].is_system&&!chat[i].is_user){prev=String(chat[i].mes||'');break;}
 return index+':'+travelHash(prev)+'-'+travelHash(chat[index]?.mes||'');
}
function travelRows(){const rows=context()?.chatMetadata?.hibiyaTravelV49?.requests;return Array.isArray(rows)?rows:[];}
function previousTravel(index){
 const chat=context()?.chat||[];
 return [...travelRows()].reverse().find(r=>r.index<index&&chat[r.index]?.is_user&&r.key===travelKey(r.index))||null;
}
function travelWorld(world){
 if(!world)return null;
 const scene=String(world.current_scene||''),where=String(world.location||''),progress=scene.match(/本段已行进\s*(\d{1,4})\s*分钟/);
 const inTransit=/途中|路上|候车|接驳|仍未抵达/.test(scene+' '+where);
 const transit=inTransit?TravelCore.detect('我'+where+' '+scene,locations):null;
 return {date:world.date,location:world.location,locationConflict:WorldStateCore.assess(world,null,locations).kind==='conflict',current_scene:TravelCore.sceneTime(scene)||'',inTransit,progressMinutes:progress?Number(progress[1]):null,transitDestinationId:transit?.destinations?.length===1?transit.destinations[0]:null};
}
function saveTravelPlan(index,world,plan){
 const key=travelKey(index);if(travelRows().some(r=>r.key===key))return;
 const meta=context()?.chatMetadata;
 if(meta){meta.hibiyaTravelV49={schemaVersion:1,requests:[...travelRows().filter(r=>r.index!==index&&r.index<index).slice(-31),{index,key,world:clone(world),plan:clone(plan)}]};saveMetadata();}
}
function resumeTravelPlan(index,world,intent){
 const row=previousTravel(index),p=row?.plan;
 if(!world?.inTransit||!p||intent.kind!=='confirmed'||intent.destinations[0]!==p.destinationId)return null;
 if(world.transitDestinationId!==p.destinationId||intent.requestedMode!=='自动'&&intent.requestedMode!==p.mode)return null;
 const full=p.fullRouteMinutes??p.estimatedMinutes,elapsed=world.progressMinutes;
 if(!Number.isInteger(elapsed)||elapsed<0||elapsed>=full)return null;
 const minutes=full-elapsed,departureTime=TravelCore.sceneTime(world.current_scene);
 return {...p,source:intent.source,originId:null,origin:'前往'+p.destination+'途中（实际中断位置）',estimatedMinutes:minutes,km:null,fullRouteMinutes:full,elapsedMinutes:elapsed,resumeOf:row.key,departureDate:world.date||null,departureTime,arrival:TravelCore.advance(world.date,departureTime,minutes)};
}
function travelMessageIndex(){
 const chat=context()?.chat;if(!active()||!Array.isArray(chat))return -1;
 let last=chat.length-1;while(last>=0&&(!chat[last]||chat[last].is_system))last--;
 if(chat[last]?.is_user)return last;
 if(!['regenerate','swipe'].includes(travelGenerationType))return -1;
 for(let i=last;i>=0;i--)if(chat[i]?.is_user&&!chat[i].is_system)return i;
 return -1;
}
function travelAnchor(index){
 const chat=context()?.chat||[],key=travelKey(index),cached=travelRows().find(r=>r.key===key);
 if(cached?.world){
  let live=null;
  for(let i=index-1;i>=Math.max(0,index-81);i--){try{const w=getMvuApi()?.getMvuData({type:'message',message_id:i})?.stat_data?.世界状态;if(w){live=travelWorld(w);break;}}catch{}}
  const fields=['date','location','current_scene','inTransit','progressMinutes','transitDestinationId'];
  if(!live||!live.locationConflict&&fields.every(k=>live[k]===cached.world[k]))return clone(cached.world);
  const meta=context()?.chatMetadata;if(meta?.hibiyaTravelV49){meta.hibiyaTravelV49.requests=travelRows().filter(r=>r.key!==key);saveMetadata();}
  return live;
 }
 if(!ensureWorldline()||!confirmInitialMvu())return null;
 // Read the departure floor, never the regenerated answer's already-arrived MVU.
 for(let i=index-1;i>=Math.max(0,index-81);i--){
  try{const world=getMvuApi()?.getMvuData({type:'message',message_id:i})?.stat_data?.世界状态;
   if(world)return travelWorld(world);
  }catch{}
 }
 const trailing=chat.slice(index+1).some(m=>m&&!m.is_system&&!m.is_user);
 if(!trailing){
  const world=travelGenerationWorld&&sameSession(travelGenerationWorld.token)?travelGenerationWorld.world:statData()?.世界状态;
  if(world)return travelWorld(world);
 }
 return null;
}
function currentTravelRequest(){
 const index=travelMessageIndex();if(index<0)return null;
 const world=travelAnchor(index),s=world?{世界状态:world}:statData(),known=visibleLocations(s);
 if(world?.locationConflict)return {kind:'unresolved',reason:'出发楼层的location与主角场景矛盾，先校正实际位置，不能从旧住宅计算出行。'};
 const text=context().chat[index].mes;
 let intent=TravelCore.detect(text,known);
 if((!intent||intent.kind==='reference'&&!intent.destinations.length)&&/^(?:我)?(?:继续|接着)(?:往前|向前)?(?:走|步行|赶路|乘车|坐车)[。！\s]*$/.test(String(text).trim())&&world?.inTransit){
  const previous=previousTravel(index)?.plan;
  if(previous&&world.transitDestinationId===previous.destinationId)intent={kind:'confirmed',source:'manual',destinations:[previous.destinationId],requestedMode:'自动'};
 }
 if(!intent)return null;
 if(world?.inTransit){
  const resumed=resumeTravelPlan(index,world,intent);
  if(resumed){saveTravelPlan(index,world,resumed);return {kind:'confirmed',...resumed};}
  return {kind:'unresolved',reason:'当前仍在途中，不能从原起点再算全程。需要正文已成立的目标、方式及本段累计已行进分钟，或明确的实际地图节点；不能用已耗总时长冒充纯路程进度。'};
 }
 const origin=world?resolveCurrentLocation({世界状态:world}):null;
 if(!origin)return {kind:'unresolved',reason:'出发楼层没有可识别的实际起点；先校正当前位置，不能从目标或已经生成的终点倒推起点。'};
 if(intent.kind!=='confirmed'){
  return {kind:'reference',reason:intent.reason,origin:origin.name,departureDate:world.date||null,departureTime:TravelCore.sceneTime(world.current_scene),choices:known.map(dest=>({destination:dest.name,autoMode:estimateRoute(origin,dest,'自动').mode,modes:Object.fromEntries(TravelCore.modes.map(mode=>[mode,estimateRoute(origin,dest,mode).minutes]))}))};
 }
 const dest=known.find(x=>x.id===intent.destinations[0]);
 if(!dest)return null;
 const plan=TravelCore.makePlan(world,origin,dest,intent.requestedMode,intent.source);
 saveTravelPlan(index,world,plan);
 return {kind:'confirmed',...plan};
}
function travelExecutionPrompt(){
 const request=currentTravelRequest();if(!request)return '';
 const heading='\n[本轮地图与剧情统一行程｜4.14.0]\n';
 if(request.kind!=='confirmed')return heading+promptData(request)+'\n这份参考表本身不是确认出行。仅当当前用户动作及最近已接受的目标足以唯一确定第一段时，使用对应节点、明示方式的分钟；未明示方式用autoMode，再按出发锚点加法同步正文和current_scene。多段行程、未知起点或未支持的方式须消歧，不能暗改公共交通、代选终点或补造分钟数。表内时间仅适用于表明的起点到各终点，不拿起点到第二站的时间冒充第一站到第二站。不按表外地点编精确地图数据。地址、路线不是NPC的知情来源；不召唤、带走角色。停在尚未决定的真实选择处。\n';
 return heading+promptData(request)+'\n'+
  '此数值由悬浮球同一个路线计算器生成，供叙述者安排本轮行程，不是任何NPC获得的情报。手打动作与地图按钮同等有效。适用三轴A的已授权机械执行规则：正常情况下在本轮自然离场、完成路程并抵达公共入口或已获准的位置；不在换鞋、楼梯或普通候车处要求重复确认。若estimatedMinutes为0，说明已经在该地点，只承接当前位置，不重新出发。\n'+
  'mode是本轮固定方式：步行全程按步行写，绝不进站乘车、刷交通卡、等列车或跳到其他站点；公共交通可以概述乘车及接驳，不能编造具体线路、换乘站、班次、票价；出租车按乘车抵达写。requestedMode为自动时只采用给出的mode，不再自行选择。不能因旧通学常识、上轮路线或方便描写而换交通方式。\n'+
  'estimatedMinutes是本轮普通完整移动的统一基准，地图虽为估算，正文必须与这个数值同步。离场、普通路口、一般候车、上下车、末段步行已经包含其中，不逐项重复累加。正文已成立的额外停留单独记录其分钟数，再加到基准；不凭空加堵车、绕路或闲聊来凑长度。场景轴仅决定写多少细节，不改变耗时。\n'+
  'departureDate/departureTime是本条用户动作之前的出发锚点；arrival是正常抵达日期和时刻，按分钟加法执行，包括跨日。写到中途的钟点须落在出发与抵达之间。缺少出发时刻时，只可使用本聊天最近正文明确成立的当前时刻；仍无依据就只叙述经过多少分钟，不默认07:15、不把现实系统时间当剧情时间。重新生成从同一出发锚点重算，不从失败答案的终点再走一遍。\n'+
  '不新增主角的提问、回答、邀请或主观决定；不另开闲聊、家务或临时邀约拖延出发。没有已确认同行者就不带走旧场景角色。抵达不自动见到任何女生、不授予私人住址进入权、不扩张知情；新场景角色不能由这份后台行程追问玩家刚见过谁。\n'+
  '只在已经成立的客观阻碍或确有必要的重大新选择前暂停，current_scene明确写“前往目标途中，本段已行进N分钟”，N仅为本次原行程累计完成的路程分钟，额外停留分开写。不能故意制造拦路。有resumeOf时estimatedMinutes仅是余程、elapsedMinutes是原行程已完成部分，不再加一次全程；再中断时N继续累计。抵达后才同步世界状态.location为目的地；世界状态.date写实际日期；current_scene以HH:mm｜实际地点与正在做的事开头，可附已发生的方式和耗时。仅写实际完成部分，不新增time字段，不提前写变量假装完成。钟点未知则保持未知、记录耗时。以后普通聊天不重复执行本条行程。\n'+
  '输出前核对：正文方式=mode；无额外停留时总耗时=estimatedMinutes、最终时刻=arrival；MVU日期/地点/current_scene与正文末尾一致。规则与数字留在后台，正文继续使用既定日式轻小说文风，不输出导航表或检查清单。\n';
}
function travelReceipt(){
 const chat=context()?.chat||[],row=[...travelRows()].reverse().find(r=>chat[r.index]?.is_user&&r.key===travelKey(r.index));
 if(!row?.plan)return '';
 const p=row.plan,s=statData(),origin=resolveCurrentLocation(s),time=TravelCore.sceneTime(s?.世界状态?.current_scene);
 const status=origin?.id===p.destinationId?'当前MVU地点已在目的地':'已提交；尚未由当前MVU确认在目的地';
 const clock=p.arrival?`${p.departureDate||'日期待定'} ${p.departureTime} → ${p.arrival.date||'日期待定'} ${p.arrival.time}`:'出发钟点未记录，正常路程 '+p.estimatedMinutes+' 分钟';
 return `<div class="hb-route-summary"><strong>最近提交的行程</strong><br>${esc(p.origin)} → ${esc(p.destination)}<br>${esc(p.mode)} · ${p.estimatedMinutes} 分钟<br>${esc(clock)}<br><small>${esc(status)}${time?' · 当前时刻 '+esc(time):''}。这是提交记录；正文是否符合路线仍需核对。</small></div>`;
}
function stEscape(s){return String(s).replace(/[{}]/g,c=>c==='{'?'｛':'｝').replace(/\\/g,'\\\\').replace(/\|/g,'\\|').replace(/\r?\n/g,' ');}
async function runTravel() {
 if(busy||isGenerating())throw new Error('正在生成，请等待结束。');
 if(!active())throw new Error('请先打开聊天。');
 const token=sessionToken(),c=context(),route=routeState();
 if(route.error)throw new Error(route.error);
 if(!c?.executeSlashCommandsWithOptions)throw new Error('当前SillyTavern没有开放STscript执行接口，无法可靠发送地图移动。');
 const world=statData()?.世界状态||{};
 const msg=travelMessage(route,world);
 busy=true;
 try{
  await applyPrompt();assertSession(token);
  say(`正在提交移动：${route.origin.name} → ${route.dest.name}…`);
  await c.executeSlashCommandsWithOptions(`/send ${stEscape(msg)} | /trigger`);
  assertSession(token);say('移动请求已提交；实际位置以生成的剧情和MVU为准。');
 }catch(e){throw new Error('地图移动发送失败：'+e.message);}
 finally{busy=false;}
}
const options=(items,selected='',empty='请选择')=>`<option value="">${esc(empty)}</option>`+items.map(x=>{const v=typeof x==='string'?x:x.value,t=typeof x==='string'?x:x.label;return `<option value="${esc(v)}" ${v===selected?'selected':''}>${esc(t)}</option>`;}).join('');
const select=(id,label,items,selected='',empty='请选择')=>`<label>${esc(label)}<select id="${id}">${options(items,selected,empty)}</select></label>`;
const groupedSelect=(id,label,groups,selected='',empty='请选择')=>`<label>${esc(label)}<select id="${id}"><option value="">${esc(empty)}</option>${groups.map(g=>`<optgroup label="${esc(g.label)}">${(g.items||[]).map(x=>{const v=typeof x==='string'?x:x.value,t=typeof x==='string'?x:x.label;return `<option value="${esc(v)}" ${v===selected?'selected':''}>${esc(t)}</option>`;}).join('')}</optgroup>`).join('')}</select></label>`;
const button=(id,text)=>`<button id="${id}" type="button">${text}</button>`;
const comp=id=>data.competitions.find(x=>x.id===id);
const competitions=()=>data.competitions.map(x=>({value:x.id,label:x.name}));
function opponentGroups(c) {
 const pool=c?data.pools[c.pool]||[]:[],starred=new Set(data.starred||[]);
 const strong=pool.filter(n=>starred.has(n)).map(n=>({value:n,label:n+' ★'}));
 const early=pool.filter(n=>!starred.has(n)).map(n=>({value:n,label:n}));
 const earlyLabel=(c?.pool==='tokyo'&&c?.rounds?.some(r=>String(r).includes('第七轮')))?'前七轮可能遇到的对手｜一般候选':'前段轮次可能遇到的对手｜一般候选';
 return [{label:earlyLabel,items:early},{label:'八强后可能遇到的对手｜强队 / 重点建档',items:strong}];
}
function matchScoreInput(id,label,value='') {return `<label>${esc(label)}<input id="${id}" type="number" min="0" max="300" step="1" inputmode="numeric" value="${esc(value)}" placeholder="未录入"></label>`;}
function matchStatInput(id,label,value='') {return `<label>${esc(label)}<input id="${id}" type="number" min="0" max="200" step="1" inputmode="numeric" value="${esc(value)}" placeholder="未录入"></label>`;}
function matchRecordRow(x) {
 const score=`日比谷 ${esc(x.hibiyaScore)} - ${esc(x.opponentScore)} ${esc(x.opponent)}`,st=validPlayerStats(x);
 const statLine=st?`陈予哲：${st.points}分 · ${st.rebounds}篮板 · ${st.assists}助攻 · ${st.steals}抢断 · ${st.blocks}盖帽`:'陈予哲个人数据：未录入';
 return `<li class="hb-match-record"><div><strong>${esc(x.name)} · ${esc(x.round)}</strong><small>${score} · 记录时剧情日期：${esc(x.date||'未定')}</small><small>${esc(statLine)}</small></div><div class="hb-row-actions"><button type="button" data-edit-match="${esc(x.id)}">编辑</button><button type="button" data-remove-match="${esc(x.id)}">删除</button></div></li>`;
}
function matchAverageBlock(){const a=matchAverages();return `<div class="hb-average"><strong>陈予哲场均数据</strong><small>${a.games?`按已完整录入个人数据的 ${a.games} 场计算`:'暂无完整个人数据'}</small><div class="hb-average-grid">${PLAYER_STAT_FIELDS.map(([k,label])=>`<div><span>${label}</span><b>${a.games?a[k].toFixed(1):'—'}</b></div>`).join('')}</div></div>`;}
function savedReferenceBlock(){
 const r=local.referenceSaved||defaults().referenceSaved,c=comp(r.competition);
 if(!c)return `<div class="hb-current-setting"><strong>当前已保存赛事状态：</strong>暂无。编辑区内容尚未提供给模型。</div>`;
 const bits=[c.name];if(r.round)bits.push(r.round);if(r.opponent)bits.push(r.opponent);
 return `<div class="hb-current-setting"><strong>当前已保存赛事状态：</strong>${esc(bits.join(' · '))}${r.date?`<small>保存时剧情日期：${esc(r.date)}</small>`:''}<div class="hb-actions"><button id="hb-edit-ref" type="button">编辑</button><button id="hb-delete-ref" type="button">删除记忆</button></div></div>`;
}
function eventList(events,today,all=false) {
 const rows=events.map(e=>({...e,date:local.dates[e.id]||e.date})).filter(e=>all||!e.date||dateValue(today)===null||dateValue(e.date)>=dateValue(today)).sort((a,b)=>(a.date||a.month+'-99').localeCompare(b.date||b.month+'-99'));
 return rows.map(e=>`<li><div><strong>${esc(e.title)}</strong><small>${esc(e.date||e.month+' · 日期待定')} · ${esc(e.source||'参考日期')}</small></div><span>${esc(countdown(e.date,today))}</span></li>`).join('')||'<li>本期没有后续日程。可在日程补充中添加。</li>';
}
function overview(s) {
 const hasState=!!s?.世界状态,preview=!hasState?data.schema:null,world=(s||preview)?.世界状态||{},date=world.date||'';
 const weekday=dateValue(date)===null?'':'周'+'日一二三四五六'[new Date(date+'T00:00:00Z').getUTCDay()];
 const diag=hasState?(worldStateStatus()?.pending?'MVU已连接，等待本轮变量更新':worldStateStatus()?.kind==='conflict'?'MVU已连接，但地点与场景不一致':'MVU已连接，地点与场景未检出明确冲突'):`${mvuReady?'MVU接口已连接':'MVU接口尚未连接'}；${mvuLastDiagnostic||'正在等待初始化'}。下方日期仅为新档初始预览，尚未作为当前楼层可编辑MVU。`;
 return `<section><div class="hb-eyebrow">STORY CALENDAR</div><h2>${esc(date||'等待剧情日期')} <small>${weekday}</small></h2><p>${esc(world.location||'等待MVU')}</p><p>${esc(world.current_scene||'')}</p><p class="hb-muted ${hasState?'':'is-error'}">${esc(diag)}</p>${hasState?worldStateNotice():''}${hasState?`<p class="hb-muted">日期、地点与当前场景优先由MVU随剧情自动同步；手动日期校正仅作为自动同步漏判时的即时兜底，不会锁定日期。</p><details><summary>校正剧情地点 / 日期 / 时刻</summary>${select('hb-story-location','主角实际地点',visibleLocations(s).map(x=>({value:x.id,label:x.name})),resolveCurrentLocation(s)?.id||'')}${button('hb-save-story-location','保存实际地点')}<small>只改主角实际位置；不把其他人物的目的地当成主角位置。</small><label>剧情日期<input id="hb-story-date" type="date" value="${esc(date)}"></label>${button('hb-save-story-date','保存剧情日期')}<label>剧情时刻<input id="hb-story-time" type="time" value="${esc(TravelCore.sceneTime(world.current_scene)||'')}"></label>${button('hb-save-story-time','保存剧情时刻')}<small>只在自动同步遗漏时按已发生的正文校正，后续仍随剧情推进。</small></details>`:''}</section>
<section><h3>下一个重要事件</h3><p class="hb-muted">仅显示节假日、考试与学校活动。待定项目已参照2025年度安排拟定日期。</p><ul class="hb-events">${eventList(data.schoolEvents,date)}</ul></section>
<details><summary>校正学校活动日期</summary>${select('hb-event','活动',data.schoolEvents.map(e=>({value:e.id,label:e.title+' '+(e.month||e.date)})))}<label>本地参考日期<input id="hb-event-date" type="date"></label>${button('hb-save-event','保存本地日期')} ${button('hb-clear-event','恢复拟定日期')}<p class="hb-muted">此处不会改变剧情日期或安排人物参加。</p></details>
 <section><h3>身体与近期事实</h3><p>${esc(Object.values(s?.陈予哲当前状态||{}).join(' · ')||'暂无')}</p><p>${esc(s?.近期关键事实?.recent_facts||'暂无')}</p></section>`;
}
function reference(s) {
 const r=local.referenceDraft||defaults().referenceDraft,c=comp(r.competition),d=local.historyDraft||defaults().historyDraft,h=comp(d.competition),m=local.matchDraft||defaults().matchDraft,mc=comp(m.competition),today=s?.世界状态?.date||data.schema.世界状态.date||'';
 const refGroups=opponentGroups(c),matchGroups=opponentGroups(mc),editing=!!m.editingId;
 return `<section><div class="hb-eyebrow">BASKETBALL REFERENCE</div><h2>赛程日历</h2><p class="hb-muted">所有阶段按剧情日期倒计时。赛事状态、单场比赛与赛事履历由用户手动维护，并会作为当前聊天的篮球记忆提供给模型；它们不会自动制造未发生的比赛或结果。</p><ul class="hb-events">${eventList(data.basketballEvents,today)}</ul><details><summary>查看完整赛历（含已过日期）</summary><ul class="hb-events">${eventList(data.basketballEvents,today,true)}</ul></details></section>
 <section><h3>赛事状态参考</h3><p class="hb-muted">这里是编辑区。下拉框怎么选都只是草稿；只有点击“保存当前赛事状态”后才保存为篮球记录；需另设知情角色和来源后按范围提供给模型。重置编辑不会影响已保存记忆。</p>${select('hb-comp','赛事',competitions(),r.competition)}${select('hb-round','轮次',c?.rounds||[],r.round)}${groupedSelect('hb-opponent','可选对手',refGroups,r.opponent)}<p>${esc(c?.note||'选择赛事后查看适用轮次与候选学校。')}</p><p class="hb-muted">候选对手已按强度拆分：前段轮次主要放一般候选；八强后重点列强队。★ 表示已在世界书单独建档的重要球队。</p><div class="hb-actions">${button('hb-save-ref','保存当前赛事状态')} ${button('hb-reset-ref','重置编辑')}</div>${savedReferenceBlock()}</section>
 <section><h3>单场比分记录</h3><p class="hb-muted">编辑中的赛事、比分和个人数据只是草稿；保存后成为本聊天的比赛档案，角色只会引用剧情中实际得知的内容。重置编辑不会影响已保存比赛。</p>
 ${select('hb-match-comp','赛事',competitions(),m.competition)}${select('hb-match-round','当前轮次',mc?.rounds||[],m.round)}${groupedSelect('hb-match-opponent','对手球队',matchGroups,m.opponent)}
 <div class="hb-score-grid">${matchScoreInput('hb-match-hibiya','日比谷最终比分',m.hibiyaScore)}${matchScoreInput('hb-match-opponent-score','对手最终比分',m.opponentScore)}</div>
 <h4>陈予哲个人数据</h4><p class="hb-muted">未记录的项目留空；只有五项完整的比赛计入场均。连续保存同一表单只更新本场。</p><div class="hb-stat-grid">${matchStatInput('hb-match-points','得分',m.points)}${matchStatInput('hb-match-rebounds','篮板',m.rebounds)}${matchStatInput('hb-match-assists','助攻',m.assists)}${matchStatInput('hb-match-steals','抢断',m.steals)}${matchStatInput('hb-match-blocks','盖帽',m.blocks)}</div>
 <div class="hb-actions">${button('hb-save-match',editing?'保存修改':'保存本场记录')} ${button('hb-reset-match','重置编辑')}</div>
 ${editing?`<p class="hb-current-setting">正在编辑已有记录；保存会覆盖该条记录。</p>`:''}
 <details><summary>展开比分列表（${local.matchRecords.length}）</summary><ul class="hb-events hb-match-list">${local.matchRecords.map(matchRecordRow).join('')||'<li>暂无单场比分记录</li>'}</ul>${matchAverageBlock()}</details></section>
 <section><h3>赛事履历</h3><p class="hb-muted">编辑区只作为草稿。点击保存后才成为模型可读取的已确认赛事履历；重置编辑不会删除已保存履历。</p>${select('hb-history-comp','赛事',competitions(),d.competition)}${select('hb-result','最终名次',h?.results||[],d.result)}<div class="hb-actions">${button('hb-save-record',d.editingId?'保存修改':'保存到履历')} ${button('hb-clear-draft','重置编辑')}</div>${d.editingId?`<p class="hb-current-setting">正在编辑已有履历；保存会覆盖该条记录。</p>`:''}<details><summary>展开履历列表（${local.records.length}）</summary><ul class="hb-events">${local.records.map(x=>`<li><div><strong>${esc(x.name)} · ${esc(x.result)}</strong><small>记录时剧情日期：${esc(x.date||'未定')}</small></div><div class="hb-row-actions"><button data-edit-record="${esc(x.id)}">编辑</button><button data-remove-record="${esc(x.id)}">删除</button></div></li>`).join('')||'<li>暂无履历</li>'}</ul></details></section>
 <details><summary>资料来源</summary>${data.sources.map(url=>`<p><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(new URL(url).hostname+new URL(url).pathname)}</a></p>`).join('')}</details>`;
}
function director() {
 return `<section><div class="hb-eyebrow">DIRECTOR</div><h2>导演控制</h2>
 ${select('hb-agency','主角代行强度',AGENCY,local.agency)}
 ${select('hb-core-intensity','核心人物演绎强度',CORE_INTENSITY,local.coreIntensity)}
 ${select('hb-scene-density','场景描写密度',SCENE_DENSITY,local.sceneDensity)}
 <p class="hb-muted">默认：严格玩家控制 · 充分 · 标准。正文上限：克制900、标准1400、充分2000字；简洁档再降两成。没有最低字数；普通偶遇、寒暄应当远短于上限。三轴分管主角权限、人物展开和场景细节；遇到真正玩家回应点即停。</p>
 <p class="hb-muted">三项下拉框修改后立即自动保存，并立刻同步到当前聊天；不会单独生成剧情。生成前还会再次刷新导演提示。</p>
 <p class="hb-current-setting">当前生效：${esc(local.agency)} · ${esc(local.coreIntensity)} · ${esc(local.sceneDensity)}${promptApplyOk?' · 扩展提示已写入':' · 提示注入失败／待重试'}</p>
 <div class="hb-actions">${button('hb-retry-director-prompt','重新同步导演提示')}</div>
 </section>`;
}
function splitRelationshipNotes(raw){return RelationshipNotesCore.parse(raw).items.map(x=>x.text);}
function joinRelationshipNotes(items){return items.filter(Boolean).join('\n');}
function relationNotesBlock(name,r) {
 const parsed=RelationshipNotesCore.parse(r.relationship_notes),notes=parsed.items,draft=local.noteDraft||defaults().noteDraft;
 const editing=draft.person===name&&Number.isInteger(draft.index)&&draft.index>=0&&draft.original===RelationshipNotesCore.fingerprint(r.relationship_notes)&&notes[draft.index]?.editable;
 return `<details class="hb-relation-notes" data-note-person="${esc(name)}"${editing?' open':''}><summary>关系记录（${notes.length}）</summary>
 <p class="hb-muted">每个框是一条完整记录。编辑时只需修改文字，日期与来源由后台保留。</p>
 <ul class="hb-note-list">${notes.map((x,i)=>`<li class="hb-note-card"><div class="hb-note-text">${esc(x.text)}</div><div class="hb-note-actions">${x.editable?`<button data-edit-relation-note="${esc(name)}" data-note-index="${i}">编辑</button>`:''}<button data-remove-relation-note="${esc(name)}" data-note-index="${i}">删除</button></div></li>`).join('')||'<li class="hb-muted">暂无关系记录</li>'}</ul>
 ${editing?`<label>编辑关系记录<textarea id="hb-note-text" rows="5">${esc(draft.text??notes[draft.index].text)}</textarea></label><div class="hb-actions">${button('hb-save-note','保存修改')} ${button('hb-cancel-note','取消')}</div>`:''}
 </details>`;
}
function bindRelationNotes(){
 const displayed=statData();
 const originals=Object.fromEntries(GIRLS.map(n=>[n,RelationshipNotesCore.fingerprint(displayed?.[n+'关系']?.relationship_notes)]));
 panel.querySelectorAll('[data-edit-relation-note]').forEach(b=>b.onclick=()=>{
  if(!active())return say('聊天已切换，请重新打开面板。',true);
  const person=b.dataset.editRelationNote,index=Number(b.dataset.noteIndex),rel=statData()?.[person+'关系'];
  if(!GIRLS.includes(person)||!rel)return;
  if(RelationshipNotesCore.fingerprint(rel.relationship_notes)!==originals[person]){render();return say('记录已更新，请在最新记录上重新选择。',true);}
  const item=RelationshipNotesCore.parse(rel.relationship_notes).items[index];
  if(!Number.isInteger(index)||!item?.editable)return;
  local.noteDraft={person,index,text:item.text,original:RelationshipNotesCore.fingerprint(rel.relationship_notes)};save();render();
  panel.querySelector('#hb-note-text')?.closest('details')?.setAttribute('open','');
 });
 panel.querySelectorAll('[data-remove-relation-note]').forEach(b=>b.onclick=async()=>{try{
  if(!active())return say('聊天已切换，请重新打开面板。',true);
  const person=b.dataset.removeRelationNote,index=Number(b.dataset.noteIndex),rel=statData()?.[person+'关系'];
  if(!GIRLS.includes(person)||!rel)return;
  const raw=rel.relationship_notes,original=RelationshipNotesCore.fingerprint(raw);
  if(original!==originals[person]){render();return say('记录已更新，请在最新记录上重新选择。',true);}
  const updated=RelationshipNotesCore.remove(raw,index);
  if(!window.confirm?.(`删除这条${person}关系记录？`))return;
  await mutateStat(s=>{
   if(RelationshipNotesCore.fingerprint(s[person+'关系']?.relationship_notes)!==original)throw new Error('记录已变化，请重新打开。');
   s[person+'关系'].relationship_notes=updated;
  });
  if(local.noteDraft?.person===person)local.noteDraft=defaults().noteDraft;
  save();render();say('已删除这条关系记录。');
 }catch(err){say(err.message,true);}});
 on('hb-note-text','input',()=>{local.noteDraft.text=val('hb-note-text');save();});
 on('hb-save-note','click',async()=>{
  const d=local.noteDraft||defaults().noteDraft;
  if(!GIRLS.includes(d.person)||!Number.isInteger(d.index)||d.index<0)throw new Error('没有正在编辑的关系记录。');
  const text=val('hb-note-text').trim(),raw=statData()?.[d.person+'关系']?.relationship_notes;
  if(RelationshipNotesCore.fingerprint(raw)!==d.original)throw new Error('记录已变化，请重新打开后编辑。');
  const updated=RelationshipNotesCore.edit(raw,d.index,text);
  await mutateStat(s=>{
   if(RelationshipNotesCore.fingerprint(s[d.person+'关系']?.relationship_notes)!==d.original)throw new Error('记录已变化，请重新打开后编辑。');
   s[d.person+'关系'].relationship_notes=updated;
  });
  local.noteDraft=defaults().noteDraft;save();render();say('关系记录已保存。');
 });
 on('hb-cancel-note','click',()=>{local.noteDraft=defaults().noteDraft;save();render();});
}

function relations(s) {
 return `<section><div class="hb-eyebrow">RELATIONSHIPS</div><h2>五人关系</h2><p class="hb-muted">亲近、信任、恋爱情感独立记录。每累计获得2点“历史新高亲近度”，程序自动增加1点信任；下降后回升到旧数值不会重复累计。关系阶段由三项数值实时只读派生；正式交往仍以剧情事实为准。</p>${GIRLS.map(n=>{const r=s?.[n+'关系']||{};return `<article class="hb-relation"><h3>${n}</h3><div class="hb-stage">关系阶段：<strong>${stage(r)}</strong></div><div class="hb-metrics">${[['closeness','亲近'],['trust','信任'],['romance','恋爱情感']].map(([f,label])=>`<div>${label} <b>${clamp(r[f])}</b><progress max="100" value="${clamp(r[f])}"></progress></div>`).join('')}</div>${relationNotesBlock(n,r)}<small>${esc(r.address_to_player||'未形成称呼')} · ${r.line_exchanged?'已交换LINE':'未交换LINE'}</small></article>`;}).join('')}</section>
 <details><summary>今日好感度增量</summary><p class="hb-muted">单轮上限 亲近+${AffinityCore.TURN_CAP.closeness}／信任+${AffinityCore.TURN_CAP.trust}／恋爱+${AffinityCore.TURN_CAP.romance}；每日上限 亲近+${AffinityCore.DAY_CAP.closeness}／信任+${AffinityCore.DAY_CAP.trust}／恋爱+${AffinityCore.DAY_CAP.romance}；亲近不足${AffinityCore.ROMANCE_GATE}时恋爱不增长。超出部分由守卫截断，原因见下方列表。</p><ul class="hb-events">${Object.entries(affinityLedger()).filter(([k])=>k.startsWith((s?.世界状态?.date||'')+'|')).map(([k,v])=>{const parts=k.split('|');return `<li><div><strong>${esc(parts[1])}</strong><small>${esc(({closeness:'亲近',trust:'信任',romance:'恋爱'})[parts[2]]||parts[2])}</small></div><span>今日 +${Number(v.total)||0}</span></li>`;}).join('')||'<li>今日暂无增量</li>'}</ul></details>
 <details><summary>被拒绝的关系记录（${local.rejectedNotes.length}）</summary><p class="hb-muted">模型提交但未通过后台校验的关系总结，只作排查用，不会写入MVU。日期与时间词不再作为拒收原因。</p><div class="hb-actions">${button('hb-clear-rejected','清除列表')}</div><ul class="hb-events">${local.rejectedNotes.map(x=>`<li><div><strong>${esc(x.owner)}</strong> · <span>${esc(x.reason)}</span><small>${esc(x.time)}</small><small>${esc(x.text)}</small></div></li>`).join('')||'<li>暂无</li>'}</ul></details>
 <details><summary>手动校正关系</summary>${select('hb-edit-person','角色',GIRLS,GIRLS[0])}<div id="hb-edit-fields">${relationInputs(s,GIRLS[0])}</div>${button('hb-save-relation','保存修改')}<p class="hb-muted">只修改当前有效MVU里的三项数值；关系阶段随数值重新派生，不额外写入MVU。</p></details>
 <details><summary>关系变化历史（${local.relationLog.length}）</summary><div class="hb-actions">${button('hb-clear-relation-log','清除记录')}</div><p class="hb-muted">只清除这份前端变化历史，不修改任何角色当前的亲近、信任或恋爱情感数值，也不删除MVU里的关系记录。</p><ul class="hb-events">${local.relationLog.map(x=>`<li><div><strong>${esc(x.name)}</strong><small>${esc(x.date)} · ${esc(x.source)}</small></div><span>${Object.entries(x.deltas).map(([f,v])=>esc(({closeness:'亲近',trust:'信任',romance:'恋爱'})[f])+` ${v>0?'+':''}${v}`).join(' / ')}</span></li>`).join('')||'<li>暂无数值变化</li>'}</ul></details>`;
}
function relationInputs(s,name) {
 const r=s?.[name+'关系']||{};
 return `<p id="hb-edit-stage" class="hb-stage">当前派生阶段：<strong>${stage(r)}</strong></p>`+
 [['closeness','亲近'],['trust','信任'],['romance','恋爱情感']].map(([f,label])=>`<label>${label}<input id="hb-edit-${f}" type="number" min="0" max="100" step="1" value="${clamp(r[f])}"></label>`).join('');
}
function visibleLocations(s) {
 const here=locationText(s);
 return locations.filter(x=>!x.hiddenUntilDiscovered||local.homes.includes(x.id)||[x.name,...(x.aliases||[])].some(n=>here===n||here.startsWith(n)));
}
function mapPage(s) {
 const display=s||data.schema,world=display.世界状态||{},origin=resolveCurrentLocation(display);
 return `<section><div class="hb-eyebrow">TOKYO MAP</div><h2>东京地图</h2>
 <p class="hb-muted">${s?'当前MVU地点':'新故事地图预览（尚未读取MVU）'}：${esc(world.location||'未记录')}${origin?` · 已识别为 ${esc(origin.name)}`:' · 暂未匹配地点库'}</p>
 <div class="hb-actions">${button('hb-zoom-in','放大 +')}${button('hb-zoom-out','缩小 −')}${button('hb-map-left','←')}${button('hb-map-right','→')}${button('hb-map-up','↑')}${button('hb-map-down','↓')}</div>
 <div id="hb-map" aria-label="可交互东京地图"></div><small>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors</small>
 ${travelReceipt()}<p><strong>从当前位置出发的新路线预览</strong></p>
 ${select('hb-place','目的地',visibleLocations(display).map(x=>({value:x.id,label:x.name})),local.travelDraft.destination)}
 <div id="hb-place-detail"></div>
 ${select('hb-travel-mode','交通方式',['自动','步行','公共交通','出租车'],local.travelDraft.mode)}
 <div id="hb-route-summary" class="hb-route-summary">选择目的地后自动估算。</div>
 ${button('hb-travel','前往此处')}
 <p class="hb-muted">地图按钮和手动输入的明确出行共用计算器。自动：步行路程不超过1.5公里时步行，否则公共交通；你明确写出的方式优先。预览不是已经走过的路，也不会自动发送；点击后才提交。分钟数作为剧情行程基准，普通接驳和候车已包含。地点为入口或公共到达点，进入私人空间另需许可。数值属于剧情估算，不是实时导航。</p></section>
 <details><summary>已知私人住址</summary><p>仅在剧情已获得地址后手动标记。</p>${locations.filter(x=>x.hiddenUntilDiscovered).map(x=>`<label class="hb-check"><input type="checkbox" data-home="${esc(x.id)}" ${local.homes.includes(x.id)?'checked':''}>${esc(x.name)}</label>`).join('')}</details>`;
}
function mapPoint(lat,lng,z) {const scale=256*2**z,s=Math.sin(lat*Math.PI/180);return {x:(lng+180)/360*scale,y:(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*scale};}
function renderMap() {
 const el=panel.querySelector('#hb-map');if(!el)return;
 const w=el.clientWidth||560,h=300,z=mapView.zoom,p=mapPoint(mapView.lat,mapView.lng,z),left=p.x-w/2,top=p.y-h/2;
 let html='';
 for(let x=Math.floor(left/256);x<=Math.floor((left+w)/256);x++)for(let y=Math.floor(top/256);y<=Math.floor((top+h)/256);y++)html+=`<img class="hb-tile" alt="" draggable="false" src="https://tile.openstreetmap.org/${z}/${x}/${y}.png" style="left:${x*256-left}px;top:${y*256-top}px">`;
 for(const l of visibleLocations(statData())){const q=mapPoint(l.lat,l.lng,z),x=q.x-left,y=q.y-top;if(x>=0&&x<=w&&y>=0&&y<=h)html+=`<button class="hb-pin" data-place="${esc(l.id)}" title="${esc(l.name)}" style="left:${x}px;top:${y}px">●</button>`;}
 el.innerHTML=html;
 el.querySelectorAll('[data-place]').forEach(b=>b.onclick=()=>{panel.querySelector('#hb-place').value=b.dataset.place;showPlace();});
}
function showPlace(recenter=true) {
 local.travelDraft={destination:val('hb-place'),mode:val('hb-travel-mode')||'自动'};save();
 const l=locations.find(x=>x.id===val('hb-place')),detail=panel.querySelector('#hb-place-detail'),summary=panel.querySelector('#hb-route-summary'),travel=panel.querySelector('#hb-travel');
 if(!l){if(detail)detail.innerHTML='';if(summary)summary.textContent='选择目的地后自动估算。';if(travel)travel.disabled=true;return;}
 if(recenter){mapView.lat=l.lat;mapView.lng=l.lng;local.map=mapView;save();}renderMap();
 if(detail)detail.innerHTML=`<h3>${esc(l.name)}</h3><p>${esc(l.description||'')}</p><small>${esc(l.area||'')}</small>`;
 const r=routeState();
 if(r.error){if(summary){summary.textContent=r.error;summary.classList.add('is-error');}if(travel)travel.disabled=true;return;}
 if(summary){summary.classList.remove('is-error');summary.innerHTML=`<strong>${esc(r.origin.name)} → ${esc(r.dest.name)}</strong><br>${esc(r.mode)}${local.travelDraft.mode==='自动'?'（自动选择）':''} · ${r.minutes} 分钟 · 参考路程约 ${r.km.toFixed(1)} km<br>${r.plan.arrival?esc((r.plan.departureDate||'日期待定')+' '+r.plan.departureTime+' 出发 → '+(r.plan.arrival.date||'日期待定')+' '+r.plan.arrival.time+' 正常抵达'):'当前剧情钟点未明确；可在“当前状态”校正后显示抵达时刻。'}`;}
 if(travel)travel.disabled=false;
}
function todosPage() {
 return `<section><div class="hb-eyebrow">PERSONAL NOTES</div><h2>待办与约定</h2><p class="hb-muted">保留私人约定的本地记录。公共校历与赛事分别在日历中查看。</p><label>事项<input id="hb-todo-title" maxlength="160"></label>${select('hb-todo-person','相关人物',data.characters)}<label>日期（可不填）<input type="date" id="hb-todo-date"></label>${button('hb-add-todo','保存待办')}<ul class="hb-events">${local.todos.map(t=>`<li><label class="hb-check"><input type="checkbox" data-todo="${esc(t.id)}" ${t.done?'checked':''}><span>${esc(t.title)}<small>${esc(t.person)} ${esc(t.date)}</small></span></label><button data-remove-todo="${esc(t.id)}">删除</button></li>`).join('')||'<li>暂无待办</li>'}</ul><p>剧情中的重要约定仍由模型记录在“近期关键事实”；本地待办的勾选不改变剧情事实。</p></section>`;
}
const GALLERY_OWNER='Hygge05',GALLERY_REPO='hibiya-rp-assets',GALLERY_BRANCH='main',GALLERY_VERSION='20260904';
const GALLERY_LABELS={ando_takuma:'安藤拓真',chen_yuzhe:'陈予哲',fujiwara_chika:'藤原千夏',kamiya_daichi:'神谷大地',kurokawa_takeru:'黒川武尊',kuze_keisuke:'久世圭介',mikage_reina:'御影玲奈',miura_kaho:'三浦夏帆',naruse_reiji:'成濑怜司',saeki_yuma:'佐伯悠真',sakakibara_reo:'榊原怜央',segawa_naoya:'瀬川直哉',shinohara_keigo:'篠原圭吾',shiraishi_mio:'白石澪',shirakawa_soichiro:'白川宗一郎',tachibana_aoi:'橘葵',tadokoro_shuhei:'田所修平'};
function gallerySources(path) {
 const encoded=path.split('/').map(encodeURIComponent).join('/');
 return [
  `https://cdn.jsdelivr.net/gh/${GALLERY_OWNER}/${GALLERY_REPO}@${GALLERY_BRANCH}/characters/${encoded}?v=${GALLERY_VERSION}`,
  `https://raw.githubusercontent.com/${GALLERY_OWNER}/${GALLERY_REPO}/${GALLERY_BRANCH}/characters/${encoded}?v=${GALLERY_VERSION}`,
  `https://github.com/${GALLERY_OWNER}/${GALLERY_REPO}/raw/refs/heads/${GALLERY_BRANCH}/characters/${encoded}?v=${GALLERY_VERSION}`,
  `https://media.githubusercontent.com/media/${GALLERY_OWNER}/${GALLERY_REPO}/${GALLERY_BRANCH}/characters/${encoded}?v=${GALLERY_VERSION}`,
 ];
}
function galleryItems(id) {
 const items=[];
 if((gallery.covers||[]).includes(id+'.png'))items.push({path:id+'.png',label:(gallery.labels?.[id]||GALLERY_LABELS[id]||id)+' · 人物立绘'});
 for(const file of gallery.albums?.[id]||[])items.push({path:`albums/${id}/${file}`,label:file.replace(/\.(png|jpe?g|webp)$/i,'')});
 return items;
}
function galleryPage() {
 const ids=[...new Set([...(gallery.covers||[]).map(file=>file.replace(/\.(png|jpe?g|webp)$/i,'')),...Object.keys(gallery.albums||{})])];
 return `<section><div class="hb-eyebrow">CHARACTER GALLERY</div><h2>人物相册</h2><p class="hb-muted">图片来自 GitHub 仓库；加载失败时自动切换备用线路。</p>${select('hb-album','相册',ids.map(id=>({value:id,label:gallery.labels?.[id]||GALLERY_LABELS[id]||id})),ids[0])}<p class="hb-muted" id="hb-gallery-status"></p><div class="hb-gallery" id="hb-pictures"></div></section>`;
}
function renderPictures() {
 const id=val('hb-album'),items=galleryItems(id),box=panel.querySelector('#hb-pictures'),status=panel.querySelector('#hb-gallery-status');
 box.innerHTML=items.map(x=>`<figure><img data-gallery-path="${esc(x.path)}" referrerpolicy="no-referrer" decoding="async" alt="${esc(x.label)}"><figcaption>${esc(x.label)}</figcaption></figure>`).join('')||'<p>这个相册暂无图片。</p>';
 let settled=0,loaded=0;const update=()=>{if(status)status.textContent=items.length?`已加载 ${loaded}/${items.length} 张${settled===items.length&&loaded<items.length?`，${items.length-loaded} 张无法连接`:''}`:'暂无图片';};update();
 box.querySelectorAll('img[data-gallery-path]').forEach(img=>{
  const sources=gallerySources(img.dataset.galleryPath);let index=0,done=false;
  img.onload=()=>{if(done)return;done=true;loaded++;settled++;img.classList.add('is-loaded');update();};
  img.onerror=()=>{index++;if(index<sources.length){img.src=sources[index];return;}if(done)return;done=true;settled++;img.classList.add('is-error');img.alt='图片暂时无法连接';update();};
  img.src=sources[0];
 });
}
function on(id,event,fn){panel.querySelector('#'+id)?.addEventListener(event,async e=>{try{if(!active())return say('聊天已切换，请重新打开面板。',true);await fn(e);}catch(err){say(err.message,true);}});}
function render() {
 if(!panel)return;const s=statData();
 const openNotes=new Set([...panel.querySelectorAll('.hb-relation-notes[open]')].map(e=>e.dataset.notePerson));
 const body=({overview:()=>overview(s),reference:()=>reference(s),director,relations:()=>relations(s),map:()=>mapPage(s),todos:todosPage,gallery:galleryPage})[tab]();
 panel.querySelector('main').innerHTML=body;
 panel.querySelectorAll('.hb-relation-notes').forEach(e=>{if(openNotes.has(e.dataset.notePerson))e.setAttribute('open','');});
 panel.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===tab)));
 panel.querySelector('#hb-chat-label').textContent=active()?'本聊天 · 4.14.0':'请先打开聊天';
 bind();if(tab==='map')showPlace(false);if(tab==='gallery')renderPictures();
}
function bind() {
 on('hb-save-story-date','click',async()=>{const d=val('hb-story-date');if(dateValue(d)===null)throw new Error('请输入有效剧情日期。');await mutateStat(s=>{s.世界状态.date=d;});lastStat='';render();say('剧情日期已手动校正；后续回复仍以剧情自动同步为优先，如剧情明确推进到其他日期会自动更新。');});
 on('hb-use-scene-location','click',correctLocationFromScene);
 on('hb-save-story-location','click',async()=>{const place=visibleLocations(statData()).find(x=>x.id===val('hb-story-location'));if(!place)throw new Error('请选择已知的实际地点。');await mutateStat((s,datum)=>{s.世界状态.location=place.name;datum.hibiyaWorldSyncV491={manual:{location:place.name,scene:s.世界状态.current_scene}};});lastStat='';await applyPrompt();render();say('实际地点已校正；正文、时间与人物关系未改动。');});
 on('hb-save-story-time','click',async()=>{const t=val('hb-story-time');if(!TravelCore.validTime(t))throw new Error('请输入有效剧情时刻。');await mutateStat(s=>{s.世界状态.current_scene=TravelCore.setSceneTime(s.世界状态.current_scene,t);});lastStat='';await applyPrompt();render();say('剧情时刻已校正；后续按实际耗时自动推进。');});
 on('hb-save-event','click',()=>{const id=val('hb-event'),d=val('hb-event-date');if(!id||dateValue(d)===null)throw new Error('请选择活动和有效日期。');local.dates[id]=d;save();render();say('本地日期已保存。');});
 on('hb-clear-event','click',()=>{delete local.dates[val('hb-event')];save();render();});
 on('hb-comp','change',()=>{local.referenceDraft={competition:val('hb-comp'),round:'',opponent:''};save();render();});
 on('hb-round','change',()=>{local.referenceDraft.round=val('hb-round');save();});
 on('hb-opponent','change',()=>{local.referenceDraft.opponent=val('hb-opponent');save();});
 on('hb-save-ref','click',()=>{const r=local.referenceDraft||defaults().referenceDraft,c=comp(r.competition);if(!c)throw new Error('请先选择赛事。');if(r.round&&!c.rounds.includes(r.round))throw new Error('当前轮次不属于所选赛事。');const pool=data.pools[c.pool]||[];if(r.opponent&&!pool.includes(r.opponent))throw new Error('当前对手不属于所选赛事候选库。');const next={competition:c.id,round:r.round||'',opponent:r.opponent||'',date:statData()?.世界状态?.date||''};local.referenceSaved={...next,...MemoryCore.accessAfterEdit(local.referenceSaved,next,['competition','round','opponent','date'])};save();saveBasketballMeta();render();void applyPrompt();say('当前赛事状态已保存为篮球记忆；之后重置编辑不会影响它。');});
 on('hb-reset-ref','click',()=>{local.referenceDraft=defaults().referenceDraft;save();render();say('已重置赛事状态编辑区；已保存篮球记忆不受影响。');});
 on('hb-edit-ref','click',()=>{const r=local.referenceSaved||defaults().referenceSaved;local.referenceDraft={competition:r.competition||'',round:r.round||'',opponent:r.opponent||''};save();render();say('已载入当前赛事记忆，可修改后重新保存。');});
 on('hb-delete-ref','click',()=>{if(window.confirm&&!window.confirm('删除当前已保存赛事状态记忆？'))return;local.referenceSaved=defaults().referenceSaved;save();saveBasketballMeta();render();void applyPrompt();say('已删除当前赛事状态记忆；编辑区不会自动清空。');});
 on('hb-match-comp','change',()=>{local.matchDraft={...defaults().matchDraft,competition:val('hb-match-comp'),editingId:local.matchDraft?.editingId||''};save();render();});
 on('hb-match-round','change',()=>{local.matchDraft.round=val('hb-match-round');save();});
 on('hb-match-opponent','change',()=>{local.matchDraft.opponent=val('hb-match-opponent');save();});
 for(const [id,key] of [['hb-match-hibiya','hibiyaScore'],['hb-match-opponent-score','opponentScore'],['hb-match-points','points'],['hb-match-rebounds','rebounds'],['hb-match-assists','assists'],['hb-match-steals','steals'],['hb-match-blocks','blocks']])on(id,'input',()=>{local.matchDraft[key]=val(id);save();});
 on('hb-save-match','click',()=>{
  const m=local.matchDraft||defaults().matchDraft,c=comp(m.competition),{hibiyaScore:hs,opponentScore:os}=MemoryCore.validateScore(m);
  if(!c||!c.rounds.includes(m.round))throw new Error('请选择赛事与当前轮次。');
  const pool=data.pools[c.pool]||[];if(!m.opponent||!pool.includes(m.opponent))throw new Error('请选择对手球队。');
  if(!Number.isInteger(hs)||hs<0||hs>300||!Number.isInteger(os)||os<0||os>300)throw new Error('最终比分请输入0至300的整数。');
  const stats=MemoryCore.statsForSave(m);const previous=local.matchRecords.find(x=>x.id===m.editingId);
  const record={id:m.editingId||uid(),competition:c.id,name:c.name,round:m.round,opponent:m.opponent,hibiyaScore:hs,opponentScore:os,...stats,...MemoryCore.normalizeAccess(previous),date:previous?.date||statData()?.世界状态?.date||''};
  Object.assign(record,MemoryCore.accessAfterEdit(previous,record,['competition','round','opponent','hibiyaScore','opponentScore',...PLAYER_STAT_FIELDS.map(([k])=>k)]));
  const idx=local.matchRecords.findIndex(x=>x.id===record.id);
  if(idx>=0)local.matchRecords[idx]=record;else local.matchRecords.unshift(record);
  local.matchDraft={...m,hibiyaScore:String(hs),opponentScore:String(os),...Object.fromEntries(PLAYER_STAT_FIELDS.map(([k])=>[k,String(stats[k])])),editingId:record.id};save();saveBasketballMeta();render();void applyPrompt();say(idx>=0?'已更新单场比赛记忆。':'已保存单场比赛记忆。');
 });
 on('hb-reset-match','click',()=>{local.matchDraft=defaults().matchDraft;save();render();say('已重置当前比分编辑；已保存记录不受影响。');});
 panel.querySelectorAll('[data-edit-match]').forEach(b=>b.onclick=()=>{const x=local.matchRecords.find(x=>x.id===b.dataset.editMatch);if(!x)return;local.matchDraft={competition:x.competition||'',round:x.round||'',opponent:x.opponent||'',hibiyaScore:String(x.hibiyaScore??''),opponentScore:String(x.opponentScore??''),points:String(x.points??''),rebounds:String(x.rebounds??''),assists:String(x.assists??''),steals:String(x.steals??''),blocks:String(x.blocks??''),editingId:x.id};save();render();say('已载入该场记录，可修改后保存。');});
 panel.querySelectorAll('[data-remove-match]').forEach(b=>b.onclick=()=>{const id=b.dataset.removeMatch;local.matchRecords=local.matchRecords.filter(x=>x.id!==id);if(local.matchDraft?.editingId===id)local.matchDraft=defaults().matchDraft;save();saveBasketballMeta();render();void applyPrompt();say('已删除该场比赛记录；模型篮球记忆将在下一轮同步更新。');});
 on('hb-history-comp','change',()=>{local.historyDraft={competition:val('hb-history-comp'),result:'',editingId:local.historyDraft?.editingId||''};save();render();});
 on('hb-result','change',()=>{local.historyDraft.result=val('hb-result');save();});
 on('hb-save-record','click',()=>{const d=local.historyDraft||defaults().historyDraft,c=comp(d.competition);if(!c||!c.results.includes(d.result))throw new Error('请选择赛事与最终名次。');const previous=local.records.find(x=>x.id===d.editingId);const rec={id:d.editingId||uid(),competition:c.id,name:c.name,result:d.result,...MemoryCore.normalizeAccess(previous),date:previous?.date||statData()?.世界状态?.date||''};Object.assign(rec,MemoryCore.accessAfterEdit(previous,rec,['competition','result']));const idx=local.records.findIndex(x=>x.id===rec.id);if(idx>=0)local.records[idx]=rec;else local.records.unshift(rec);local.historyDraft=defaults().historyDraft;save();saveBasketballMeta();render();void applyPrompt();say(idx>=0?'已更新赛事履历记忆。':'已保存到赛事履历并同步篮球记忆。');});
 on('hb-clear-draft','click',()=>{local.historyDraft=defaults().historyDraft;save();render();say('已重置赛事履历编辑区；已保存履历不受影响。');});
 panel.querySelectorAll('[data-edit-record]').forEach(b=>b.onclick=()=>{const x=local.records.find(x=>x.id===b.dataset.editRecord);if(!x)return;const cid=x.competition||data.competitions.find(c=>c.name===x.name)?.id||'';local.historyDraft={competition:cid,result:x.result||'',editingId:x.id};save();render();say('已载入该条赛事履历，可修改后保存。');});
 panel.querySelectorAll('[data-remove-record]').forEach(b=>b.onclick=()=>{local.records=local.records.filter(x=>x.id!==b.dataset.removeRecord);if(local.historyDraft?.editingId===b.dataset.removeRecord)local.historyDraft=defaults().historyDraft;save();saveBasketballMeta();render();void applyPrompt();say('已删除该条赛事履历；模型篮球记忆将在下一轮同步更新。');});
 const saveDirectorNow=async()=>{
  if(isGenerating()){render();throw new Error("正在生成，请结束后再修改导演三轴。");}
  const agency=val('hb-agency'),coreIntensity=val('hb-core-intensity'),sceneDensity=val('hb-scene-density');
  if(!AGENCY.includes(agency)||!CORE_INTENSITY.includes(coreIntensity)||!SCENE_DENSITY.includes(sceneDensity))throw new Error('导演设置无效。');
  local.agency=agency;local.coreIntensity=coreIntensity;local.sceneDensity=sceneDensity;save();saveDirectorMeta();
  const ok=await applyPrompt();render();say(ok?'导演三轴已保存，扩展提示已写入宿主；下一轮将按新设置生成。':'导演三轴已保存，但提示注入失败；请查看报错并重试。',!ok);
 };
 for(const id of ['hb-agency','hb-core-intensity','hb-scene-density'])on(id,'change',saveDirectorNow);
 on('hb-retry-director-prompt','click',async()=>{const ok=await applyPrompt();render();say(ok?'扩展提示重新写入成功；可在下一轮测试当前三轴。':'同步失败：请查看控制台错误并核对宿主扩展权限。',!ok);});
 on('hb-edit-person','change',()=>{panel.querySelector('#hb-edit-fields').innerHTML=relationInputs(statData(),val('hb-edit-person'));bindRelationStagePreview();});
 on('hb-save-relation','click',async()=>{const n=val('hb-edit-person'),fields={};if(!GIRLS.includes(n))throw new Error('请选择角色。');for(const f of ['closeness','trust','romance']){const v=MemoryCore.boundedInt(val('hb-edit-'+f),100);if(v===null||!Number.isFinite(v)||v<0||v>100||!Number.isInteger(v))throw new Error('关系数值须为0至100整数。');fields[f]=v;}await mutateStat((s,datum)=>{Object.assign(s[n+'关系'],fields);datum.hibiyaAutoTrustV48=datum.hibiyaAutoTrustV48||{};datum.hibiyaAutoTrustV48[n]={initialized:true,maxCloseness:fields.closeness,progress:0};});const now=statData();recordRelations(now,'手动校正');render();say(`关系数值已保存；自动信任从当前亲近值重新起算。当前阶段：${stage(now?.[n+'关系']||fields)}。`);});
 on('hb-clear-rejected','click',()=>{local.rejectedNotes=[];save();render();say('已清除被拒绝的关系记录列表。');});
 on('hb-clear-relation-log','click',()=>{if(local.relationLog.length&&window.confirm&&!window.confirm('只清除关系变化历史显示记录？当前关系数值和MVU关系记录不会改变。'))return;local.relationLog=[];const now=statData();if(now)local.baseline=Object.fromEntries(GIRLS.map(n=>[n,Object.fromEntries(['closeness','trust','romance'].map(f=>[f,clamp(now[n+'关系']?.[f])]))]));save();render();say('已清除关系变化历史；当前关系数值未改变。');});
 bindRelationNotes();
 bindRelationStagePreview();
 on('hb-place','change',()=>showPlace());on('hb-travel-mode','change',()=>showPlace(false));
 on('hb-travel','click',runTravel);
 for(const [id,dx,dy,dz] of [['hb-zoom-in',0,0,1],['hb-zoom-out',0,0,-1],['hb-map-left',-1,0,0],['hb-map-right',1,0,0],['hb-map-up',0,1,0],['hb-map-down',0,-1,0]])on(id,'click',()=>{const step=360/2**mapView.zoom/3;mapView.zoom=Math.max(10,Math.min(18,mapView.zoom+dz));mapView.lng+=dx*step;mapView.lat+=dy*step;local.map=mapView;save();renderMap();});
 panel.querySelectorAll('[data-home]').forEach(b=>b.onchange=()=>{local.homes=local.homes.filter(x=>x!==b.dataset.home);if(b.checked)local.homes.push(b.dataset.home);save();render();});
 on('hb-add-todo','click',()=>{const title=val('hb-todo-title').trim();if(!title)throw new Error('请输入待办事项。');local.todos.push({id:uid(),title,person:val('hb-todo-person'),date:val('hb-todo-date'),done:false});save();render();});
 panel.querySelectorAll('[data-todo]').forEach(b=>b.onchange=()=>{const t=local.todos.find(t=>t.id===b.dataset.todo);if(t)t.done=b.checked;save();});
 panel.querySelectorAll('[data-remove-todo]').forEach(b=>b.onclick=()=>{local.todos=local.todos.filter(t=>t.id!==b.dataset.removeTodo);save();render();});
 on('hb-album','change',renderPictures);
}
let generationAccess=null,mvuGuardStop=null,mvuGuardBound=false,guardBlocked=0;
function captureGenerationAccess(){
 const s=statData(),p=autoMemoryPlan(),scope=AutoMemoryCore.scope(s,p);
 // Write capabilities are separate from injected old values. Proposed note
 // additions are validated and merged before these capabilities are checked.
 for(const n of p.actors)if(scope[n+'关系'])scope[n+'关系'].relationship_notes='';
 if(p.actors.length)scope.近期关键事实={recent_facts:''};
 generationAccess={token:sessionToken(),scope,autoPlan:p,stat:clone(s||{}),location:s?.世界状态?.location||'',world:clone(s?.世界状态||{}),floor:(context()?.chat?.length||1)-1};
}
function bindMvuGuard(){
 if(mvuGuardBound)return;
 const m=getMvuApi();if(!m?.events?.COMMAND_PARSED)return;
 let host=null;
 for(const candidate of [globalThis,window])if(typeof candidate.eventOn==='function'){host=candidate;break;}
 if(!host)try{if(typeof window.parent?.eventOn==='function')host=window.parent;}catch{}
 if(!host)return;
 const callback=(first,second,message)=>{
  // Public typings use (variables, commands, message); earlier examples use (commands).
  const commands=Array.isArray(second)?second:Array.isArray(first)?first:null;
  if(!active()||!Array.isArray(commands)||!statData()?.藤原千夏关系)return;
  // No captured generation means no extra command interception. Never guess whose
  // generation an unrelated MVU event belongs to.
  if(!generationAccess||!sameSession(generationAccess.token))return;
  const before=first?.stat_data?.世界状态||generationAccess.world;
  WorldStateCore.prepare(commands,before,locations);
  const prepared=prepareAutoMemoryCommands(commands,first,message);
  let keep=prepared.filter(cmd=>MemoryCore.allowedCommand(cmd,generationAccess.scope));
  try{
   const beforeStat=first?.stat_data||generationAccess.stat;
   const date=beforeStat?.世界状态?.date||'';
   const mc=AffinityCore.stripStrayPaths(keep);
   const led=pruneLedger(date);
   const gs=AffinityCore.guardScalars(mc.keep,beforeStat,{date,floor:generationAccess.floor,ledger:led});
   keep=gs.commands;
   if(Object.keys(gs.ledger).length){Object.assign(led,gs.ledger);local.affinityLedger=led;save();}
   logGuardNotes([...mc.notes,...gs.notes]);
  }catch(e){console.warn('[hibiya] guard failed',e);}
  keep.forEach(cmd=>normalizeLocationCommand(cmd,generationAccess.location));
  guardBlocked+=commands.length-keep.length;commands.splice(0,commands.length,...keep);
 };
 try{
  const handle=host.eventOn(m.events.COMMAND_PARSED,callback);mvuGuardBound=true;
  mvuGuardStop=()=>{if(typeof handle?.stop==='function')handle.stop();else host.eventRemoveListener?.(m.events.COMMAND_PARSED,callback);};
 }catch(e){console.warn('[hibiya] MVU command guard unavailable',e);}
}

function bindRelationStagePreview() {
 const update=()=>{const box=panel.querySelector('#hb-edit-stage');if(!box)return;const r={closeness:Number(val('hb-edit-closeness')),trust:Number(val('hb-edit-trust')),romance:Number(val('hb-edit-romance'))};box.innerHTML=`当前派生阶段：<strong>${esc(stage(r))}</strong>`;};
 for(const f of ['closeness','trust','romance'])panel.querySelector('#hb-edit-'+f)?.addEventListener('input',update);
 update();
}
async function refresh(source='剧情变化') {
 if(refreshRunning)return;refreshRunning=true;
 try {
  const changed=loadLocal(),token=sessionToken();if(changed){await applyPrompt();render();}
  if(!getMvuApi())await waitForMvu(3500);
  if(!sameSession(token))return;
  const clean=statData();if(!active())return;
  if(!clean?.世界状态){if(panel&&!panel.contains(document.activeElement))render();return;}
  if(isGenerating()||busy)return;
  const serialized=JSON.stringify(clean);if(serialized===lastStat)return;
  const positioned=await enforceWorldLocation(clean);assertSession(token);
  const finalStat=await enforceRelationshipAutoTrust(positioned,source);assertSession(token);
  lastStat=JSON.stringify(finalStat);recordRelations(finalStat,source);await applyPrompt();assertSession(token);
  if(panel&&(!panel.contains(document.activeElement)||!document.activeElement.matches('input,select,textarea')))render();
 }catch(e){say(e.message,true);}finally{refreshRunning=false;}
}
const hostBindings=[];
function bindHost() {
 const c=context(),source=c?.eventSource,events=c?.eventTypes;if(!source||!events||source===boundSource)return;
 for(const [old,event,fn] of hostBindings.splice(0))old.removeListener?.(event,fn);
 boundSource=source;
 const bind=(event,fn)=>{if(events[event]){source.on(events[event],fn);hostBindings.push([source,events[event],fn]);}};
 bind('GENERATION_STARTED',async(_type,_opts,dryRun)=>{if(!dryRun){generationActive=true;travelGenerationType=_type||'normal';}loadLocal();if(!dryRun)captureGenerationAccess();travelGenerationWorld={token:sessionToken(),world:clone(statData()?.世界状态||{})};await applyPrompt();});
 bind('GENERATION_AFTER_COMMANDS',async()=>{await applyPrompt();});
 bind('MESSAGE_SENT',async()=>{loadLocal();if(generationActive)captureGenerationAccess();await applyPrompt();});
  bind('CHAT_COMPLETION_PROMPT_READY',filterAutoMemoryPayload);
  bind('GENERATE_AFTER_DATA',filterAutoMemoryPayload);
  bind('GENERATE_AFTER_COMBINE_PROMPTS',filterAutoMemoryPayload);
 for(const event of ['CHAT_CHANGED','MESSAGE_RECEIVED','MESSAGE_SWIPED','MESSAGE_DELETED','GENERATION_ENDED','GENERATION_STOPPED'])bind(event,async()=>{
  if(['GENERATION_ENDED','GENERATION_STOPPED','CHAT_CHANGED'].includes(event)){generationActive=false;travelGenerationType='';travelGenerationWorld=null;}
  if(['CHAT_CHANGED','MESSAGE_SWIPED','MESSAGE_DELETED'].includes(event))chatEpoch++;
  if(event==='CHAT_CHANGED'){generationAccess=null;travelGenerationWorld=null;storageKey='';loadLocal();await applyPrompt();render();}
  clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>void refresh(event==='MESSAGE_SWIPED'?'切换回复':event==='MESSAGE_DELETED'?'删除回复':'剧情变化'),600);
 });
}
async function init() {
 let fab;
 try {
  window.__hibiyaV46Dispose?.();
  window.__hibiyaV46Dispose=()=>{clearInterval(window.__hibiyaV46Timer);clearTimeout(refreshTimer);mvuGuardStop?.();for(const [src,e,f] of hostBindings.splice(0))src.removeListener?.(e,f);};
  document.getElementById('hibiya-v4')?.remove();
  document.getElementById('hibiya-v4-fab')?.remove();
  fab=document.createElement('button');fab.id='hibiya-v4-fab';fab.textContent='日';fab.title='打开日比谷面板';fab.setAttribute('aria-label','打开日比谷面板');document.body.append(fab);
  panel=document.createElement('aside');panel.id='hibiya-v4';panel.hidden=true;panel.setAttribute('aria-label','日比谷人物与日历');
  panel.innerHTML=`<header><div><strong>日比谷 · 人物与日历</strong><small id="hb-chat-label"></small></div><button id="hb-close" aria-label="关闭面板">×</button></header><nav>${[['overview','当前状态'],['reference','赛程日历'],['director','导演控制'],['relations','人物关系'],['map','东京地图'],['todos','待办事项'],['gallery','人物相册']].map(([id,name])=>`<button data-tab="${id}">${name}</button>`).join('')}</nav><div role="status" aria-live="polite"></div><main></main>`;
  document.body.append(panel);
  const panelPositionKey='hibiya-v4-panel-position';
  const placePanel=(left,top)=>{const w=panel.offsetWidth||Math.min(720,innerWidth-32),h=panel.offsetHeight||Math.min(820,innerHeight-116);panel.style.left=Math.max(8,Math.min(innerWidth-w-8,left))+'px';panel.style.top=Math.max(8,Math.min(innerHeight-h-8,top))+'px';panel.style.right='auto';panel.style.bottom='auto';};
  const restorePanel=()=>{let pos=null;try{pos=JSON.parse(localStorage.getItem(panelPositionKey));}catch{}if(pos&&Number.isFinite(Number(pos.left))&&Number.isFinite(Number(pos.top))){placePanel(Number(pos.left),Number(pos.top));return;}const f=fab.getBoundingClientRect(),p=panel.getBoundingClientRect();const left=f.left<innerWidth/2?f.right+12:f.left-p.width-12;const top=f.top+f.height/2-p.height/2;placePanel(left,top);};
  fab.onclick=()=>{loadLocal();panel.hidden=!panel.hidden;if(!panel.hidden){restorePanel();void refresh();render();}};
  panel.querySelector('#hb-close').onclick=()=>panel.hidden=true;
  panel.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{loadLocal();tab=b.dataset.tab;render();panel.querySelector('main').scrollTop=0;});
  const panelHeader=panel.querySelector('header');panelHeader.title='按住此处拖动面板';let panelDrag=null;
  panelHeader.onpointerdown=e=>{if(e.target.closest('button')||e.button!==0)return;const r=panel.getBoundingClientRect();panelDrag={x:e.clientX,y:e.clientY,left:r.left,top:r.top};panelHeader.setPointerCapture(e.pointerId);panel.classList.add('is-dragging');e.preventDefault();};
  panelHeader.onpointermove=e=>{if(panelDrag)placePanel(panelDrag.left+e.clientX-panelDrag.x,panelDrag.top+e.clientY-panelDrag.y);};
  const finishPanelDrag=e=>{if(!panelDrag)return;panelHeader.releasePointerCapture?.(e.pointerId);panelDrag=null;panel.classList.remove('is-dragging');const r=panel.getBoundingClientRect();localStorage.setItem(panelPositionKey,JSON.stringify({left:r.left,top:r.top}));};
  panelHeader.onpointerup=finishPanelDrag;panelHeader.onpointercancel=finishPanelDrag;
  let drag=null;
  fab.onpointerdown=e=>{const pr=panel.hidden?null:panel.getBoundingClientRect();drag={x:e.clientX,y:e.clientY,left:fab.offsetLeft,top:fab.offsetTop,moved:false,panel:pr&&{left:pr.left,top:pr.top}};fab.setPointerCapture(e.pointerId);};
  fab.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>8)drag.moved=true;if(drag.moved){fab.style.left=Math.max(0,Math.min(innerWidth-52,drag.left+dx))+'px';fab.style.top=Math.max(0,Math.min(innerHeight-52,drag.top+dy))+'px';fab.style.right='auto';fab.style.bottom='auto';if(drag.panel)placePanel(drag.panel.left+dx,drag.panel.top+dy);}};
  fab.onpointerup=e=>{if(drag?.moved){fab.addEventListener('click',e=>e.stopImmediatePropagation(),{once:true,capture:true});localStorage.setItem('hibiya-v4-position',JSON.stringify({left:fab.style.left,top:fab.style.top}));if(drag.panel){const r=panel.getBoundingClientRect();localStorage.setItem(panelPositionKey,JSON.stringify({left:r.left,top:r.top}));}}drag=null;};
  try{const pos=JSON.parse(localStorage.getItem('hibiya-v4-position'));if(pos){fab.style.left=Math.max(0,Math.min(innerWidth-52,parseFloat(pos.left)||0))+'px';fab.style.top=Math.max(0,Math.min(innerHeight-52,parseFloat(pos.top)||0))+'px';fab.style.right='auto';fab.style.bottom='auto';}}catch{}
  loadLocal();bindHost();bindMvuGuard();render();await applyPrompt();await waitForMvu(15000);await refresh();
  // Host events are the primary refresh path. The slower fallback avoids replacing
  // controls while a user is moving between fields on hosts with incomplete events.
  window.__hibiyaV46Timer=setInterval(()=>{bindHost();bindMvuGuard();void (async()=>{await refresh();})();},8000);
 }catch(e){console.error('[hibiya-v4]',e);if(fab){fab.title='日比谷面板初始化失败：'+e.message;fab.onclick=()=>window.toastr?.error?.('日比谷面板初始化失败：'+e.message);}window.toastr?.error?.('日比谷面板初始化失败：'+e.message);}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else void init();
})();
