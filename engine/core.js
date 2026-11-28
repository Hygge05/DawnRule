/* Shared narrative rules. No DOM, network requests or persistent storage. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HibiyaEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const copy=value=>JSON.parse(JSON.stringify(value));
const MODES=Object.freeze({walk:{speed:4.5,factor:1.3,base:0},train:{speed:25,factor:1.45,base:10},car:{speed:22,factor:1.4,base:4}});
function absoluteMinutes(w){const v=Date.parse(w.date+'T'+w.time+':00Z')/60000;if(!Number.isFinite(v))throw Error('Invalid world clock');return v;}
function advanceClock(world,minutes){
  if(!Number.isFinite(minutes)||minutes<0||minutes>525600)throw Error('Invalid elapsed minutes');
  const d=new Date((absoluteMinutes(world)+Math.round(minutes))*60000);
  const hour=d.getUTCHours()+d.getUTCMinutes()/60,m=d.getUTCMonth();
  return {...world,date:d.toISOString().slice(0,10),time:d.toISOString().slice(11,16),weekday:'星期'+'日一二三四五六'[d.getUTCDay()],daylight:hour<5.25?'夜晚':hour<12?'上午':hour<18.15?'下午':hour<19?'傍晚':'夜晚',season:m>=2&&m<=4?'春季':m>=5&&m<=7?'夏季':m>=8&&m<=10?'秋季':'冬季'};
}
function updateRelation(s,name,delta,reason='场景互动'){
  const r=s.relationships.find(x=>x.name===name);if(!r)return false;
  const keys=['close','trust','romance'];if(!delta||keys.some(k=>delta[k]!==undefined&&!Number.isFinite(delta[k])))throw Error('Invalid relation delta');
  const before=keys.map(k=>r[k]);for(const k of keys)r[k]=Math.max(0,Math.min(100,r[k]+(delta[k]||0)));
  const after=keys.map(k=>r[k]);if(before.some((v,i)=>v!==after[i]))s.relationHistory.unshift({name,date:s.world.date,time:s.world.time,before,after,reason});
  s.relationHistory=s.relationHistory.slice(0,150);return true;
}
function estimateTravel(from,to,mode='walk'){
  if(!from||!to||!Object.hasOwn(MODES,mode))throw Error('Unknown route or transport');
  if(from.id===to.id)return 0;
  const m=MODES[mode],dx=(from.lng-to.lng)*90.3,dy=(from.lat-to.lat)*111.2;
  return Math.max(1,Math.ceil(Math.hypot(dx,dy)*m.factor/m.speed*60+m.base));
}
function validateProposal(raw,s,p){
  if(typeof raw!=='string'||raw.length>24000)throw Error('输出过长或不是文本');
  const stripped=raw.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
  let x;try{x=JSON.parse(stripped)}catch(e){throw Error('模型没有返回有效 JSON，世界状态未修改');}
  const exact=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(obj,k));
  const str=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
  if(!exact(x,['narrative','elapsed_minutes','scene','relations'])||!str(x.narrative,1800)||!str(x.scene,60)||!Number.isInteger(x.elapsed_minutes)||x.elapsed_minutes<0||x.elapsed_minutes>10||!Array.isArray(x.relations)||x.relations.length>1)throw Error('输出字段、叙事长度、时间或关系数量不合法');
  if(x.relations.length&&!p.modules.includes('relations'))throw Error('当前世界未启用关系模块');
  for(const q of x.relations){if(!exact(q,['name','close','trust','romance','reason'])||!s.relationships.some(r=>r.name===q.name)||!str(q.reason,180)||!['close','trust','romance'].every(k=>Number.isInteger(q[k])&&Math.abs(q[k])<=2))throw Error('未知角色、额外字段、无原因或关系变化越界');}
  return x;
}

function csEnsure(s,p){
  if(!s.cast||s.cast.version!==1)s.cast={version:1,profiles:{},edges:[],facts:[],next:1};
  for(const c of p.characters)if(!Object.hasOwn(s.cast.profiles,c.name))Object.defineProperty(s.cast.profiles,c.name,{value:{traits:'',goal:'',schedule:[]},writable:true,enumerable:true,configurable:true});
  return s.cast;
}
function csNames(p){return p.characters.map(c=>c.name);}
function csProfile(s,name,traits,goal,p){
  if(!csNames(p).includes(name)||typeof traits!=='string'||traits.length>600||typeof goal!=='string'||goal.length>500)throw Error('角色或档案字段无效');
  const v=csEnsure(s,p).profiles[name];v.traits=traits.trim();v.goal=goal.trim();return v;
}
function csEdge(s,a,b,label,p){
  const names=csNames(p);if(a===b||!names.includes(a)||!names.includes(b)||typeof label!=='string'||!label.trim()||label.length>60)throw Error('关系必须对应两个不同的已知 NPC');
  const c=csEnsure(s,p);const pair=[a,b].sort();const existing=c.edges.find(e=>e.a===pair[0]&&e.b===pair[1]);if(existing)existing.label=label.trim();else c.edges.push({a:pair[0],b:pair[1],label:label.trim()});return true;
}
function csMinute(t){return typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)?Number(t.slice(0,2))*60+Number(t.slice(3)):NaN;}
function csScheduleAdd(s,name,row,p){
  const a=csMinute(row.from),b=csMinute(row.to);
  if(!csNames(p).includes(name)||!Number.isFinite(a)||!Number.isFinite(b)||a>=b||!p.locations.some(x=>x.id===row.locationId)||typeof row.activity!=='string'||!row.activity.trim()||row.activity.length>80)throw Error('日程无效；同日开始时间须早于结束时间');
  const list=csEnsure(s,p).profiles[name].schedule;if(list.length>=12||list.some(x=>a<csMinute(x.to)&&b>csMinute(x.from)))throw Error('日程重叠或已达上限');
  list.push({from:row.from,to:row.to,locationId:row.locationId,activity:row.activity.trim()});list.sort((x,y)=>x.from.localeCompare(y.from));return true;
}
function csPresence(s,name,p){
  const minute=csMinute(s.world.time),row=csEnsure(s,p).profiles[name]?.schedule.find(x=>csMinute(x.from)<=minute&&minute<csMinute(x.to));
  return row?{...row,location:p.locations.find(x=>x.id===row.locationId)?.name||'未知'}:null;
}
function csRemember(s,name,text,visibility,p){
  const names=csNames(p);if(!names.includes(name)||!['private','public'].includes(visibility)||typeof text!=='string'||!text.trim()||text.length>400)throw Error('记忆无效');
  const c=csEnsure(s,p);if(c.facts.length>=80)throw Error('记忆已达 80 条上限');
  const fact={id:'f'+c.next++,text:text.trim(),visibility,knownBy:visibility==='public'?[...names]:[name],date:s.world.date,time:s.world.time};
  c.facts.push(fact);return fact;
}
function csShare(s,id,recipient,p){
  if(!csNames(p).includes(recipient))throw Error('未知接收者');
  const f=csEnsure(s,p).facts.find(x=>x.id===id);if(!f)throw Error('记忆不存在');if(!f.knownBy.includes(recipient))f.knownBy.push(recipient);return f;
}
function csKnown(s,name,p){return csEnsure(s,p).facts.filter(f=>f.visibility==='public'||f.knownBy.includes(name));}
function csContext(s,p){
  const c=csEnsure(s,p),focus=s.focus;
  return {focus,profiles:p.characters.map(x=>({name:x.name,identity:x.note,traits:c.profiles[x.name].traits,goal:c.profiles[x.name].goal,schedule:csPresence(s,x.name,p)})),edges:c.edges,knownFacts:csKnown(s,focus,p).map(f=>({id:f.id,text:f.text})),rule:'Only the focus character may use its listed facts. Do not infer private information from other characters.'};
}
function csValidateSave(s,p){
  if(!s.cast)return s;const c=s.cast,names=csNames(p);
  if(c.version!==1||!c.profiles||typeof c.profiles!=='object'||Array.isArray(c.profiles)||!Array.isArray(c.edges)||c.edges.length>190||!Array.isArray(c.facts)||c.facts.length>80||!Number.isSafeInteger(c.next)||c.next<1)throw Error('人物档案存档无效');
  const tmp={world:s.world};csEnsure(tmp,p);
  for(const name of names){const v=Object.hasOwn(c.profiles,name)?c.profiles[name]:null;if(!v||!Array.isArray(v.schedule)||v.schedule.length>12)throw Error('人物日程无效');csProfile(tmp,name,v.traits,v.goal,p);for(const row of v.schedule)csScheduleAdd(tmp,name,row,p);}
  if(Object.keys(c.profiles).length!==names.length)throw Error('未知人物档案');
  for(const e of c.edges)csEdge(tmp,e.a,e.b,e.label,p);
  const seen=new Set();let max=0;for(const f of c.facts){if(!f||!/^f[1-9]\d*$/.test(f.id)||seen.has(f.id)||typeof f.text!=='string'||!f.text.trim()||f.text.length>400||!['private','public'].includes(f.visibility)||!Array.isArray(f.knownBy)||!f.knownBy.length||f.knownBy.some(n=>!names.includes(n))||new Set(f.knownBy).size!==f.knownBy.length||typeof f.date!=='string'||!Number.isFinite(csMinute(f.time)))throw Error('记忆存档无效');seen.add(f.id);max=Math.max(max,Number(f.id.slice(1)));}
  if(c.next<=max)throw Error('记忆索引无效');return s;
}

function clDecode(raw){
  if(typeof raw!=='string'||raw.length>24000)throw Error('输出过长或不是文本');
  return JSON.parse(raw.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,''));
}
function clInspect(raw,s,p){
  const issues=[];const add=(level,code,message)=>issues.push({level,code,message});let data=null;
  const report=()=>({decision:issues.some(x=>x.level==='block')?'block':issues.some(x=>x.level==='review')?'review':'pass',issues,data});
  let parsed;
  try{parsed=clDecode(raw);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('JSON 根节点须为对象');}
  catch(e){add('block','JSON','无法解析 JSON 对象');return report();}
  const claims=parsed.claims,body={...parsed};delete body.claims;
  try{data=validateProposal(JSON.stringify(body),s,p);}catch(e){add('block','STRUCTURE',e.message);return report();}
  const hasClaims=Object.hasOwn(parsed,'claims'),names=csNames(p);
  if(!hasClaims)add('review','NO_CLAIMS','缺少显式事实声明，无法完整检查正文；兼容旧版输出。');
  else{
    const keys=['date','time','location_id','on_site','fact_uses','player_action'];
    if(!claims||typeof claims!=='object'||Array.isArray(claims)||Object.keys(claims).length!==keys.length||keys.some(k=>!Object.hasOwn(claims,k)))add('block','CLAIMS','事实声明字段不完整或存在额外字段');
    else{
      const d=new Date((absoluteMinutes(s.world)+data.elapsed_minutes)*60000);
      if(claims.date!==d.toISOString().slice(0,10)||claims.time!==d.toISOString().slice(11,16))add('block','TIME','声明的结束时间与授权推进不一致');
      if(claims.location_id!==s.world.locationId)add('block','LOCATION','未经地图移动改变场景地点');
      if(claims.player_action!==false)add('block','AGENCY','模型声明代替玩家执行新行动');
      if(!Array.isArray(claims.on_site)||claims.on_site.length>20||new Set(claims.on_site).size!==claims.on_site.length||claims.on_site.some(n=>!names.includes(n)))add('block','CAST','在场名单存在未知或重复 NPC');
      else for(const name of claims.on_site){const future={...s,world:{...s.world,time:d.toISOString().slice(11,16)}};const scheduled=csPresence(future,name,p);if(scheduled&&scheduled.locationId!==s.world.locationId)add('block','SCHEDULE',name+' 的已配置日程位于 '+scheduled.location);}
      if(!Array.isArray(claims.fact_uses)||claims.fact_uses.length>20)add('block','KNOWLEDGE','事实引用列表无效');
      else for(const f of claims.fact_uses){if(!f||typeof f!=='object'||Object.keys(f).length!==2||!names.includes(f.speaker)||typeof f.fact_id!=='string'||!csKnown(s,f.speaker,p).some(x=>x.id===f.fact_id))add('block','KNOWLEDGE','角色引用不存在或未授权的事实：'+String(f?.speaker||'?').slice(0,50)+' / '+String(f?.fact_id||'?').slice(0,50));}
    }
  }
  const prose=data.narrative;
  if(/第二天|次日|翌日|几天后|一周后|next morning|next day|days later/i.test(prose))add('review','PROSE_TIME','正文出现跨日或长时间跳转词，请检查是否为回忆或真实跳时。');
  if(/(?:你|主角)(?:决定|答应|主动吻|承诺)|you decide|you promise/i.test(prose))add('review','PROSE_AGENCY','正文可能替主角做决定，请人工核对。');
  for(const f of csEnsure(s,p).facts){if(f.visibility==='private'&&f.text.length>=4&&prose.includes(f.text)&&names.some(n=>!f.knownBy.includes(n)&&prose.includes(n)))add('review','PROSE_KNOWLEDGE','正文同时出现受限事实与未知情角色，请检查对白归属。');}
  if(hasClaims)data={...data,claims};
  return report();
}
function clClaims(s,minutes=0){const d=new Date((absoluteMinutes(s.world)+minutes)*60000);return {date:d.toISOString().slice(0,10),time:d.toISOString().slice(11,16),location_id:s.world.locationId,on_site:[],fact_uses:[],player_action:false};}

function inspectProposal(raw,s,p){return clInspect(raw,copy(s),p);}
function appendCheckpoint(t,s,label,kind='manual',max=40){
  if(t.nodes.length>=max)throw Error('节点已达 '+max+' 个上限；旧节点未覆盖。');
  label=String(label||s.world.scene||'剧情节点').trim().slice(0,80)||'剧情节点';
  const snapshot=copy(s);snapshot.packId=snapshot.packId||t.packId;
  const n={id:'n'+t.next++,parent:t.head,label,kind,snapshot};t.nodes.push(n);t.head=n.id;return n;
}
function createSession({pack,initialState}){
  if(!pack||!Array.isArray(pack.characters)||!Array.isArray(pack.locations)||!Array.isArray(pack.modules)||!initialState?.world||!Array.isArray(initialState.relationships)||!Array.isArray(initialState.relationHistory))throw Error('Invalid session input');
  const p=copy(pack);let s=copy(initialState);if(s.packId&&s.packId!==p.id)throw Error('State belongs to another world');s.packId=p.id;csEnsure(s,p);
  const listeners=new Set();const checkpoints=new Map();let sequence=0,revision=0;
  const getState=()=>copy(s);
  function commit(next,event){s=next;revision++;for(const fn of listeners){try{fn(getState(),event)}catch{}}return getState();}
  function dispatch(action){
    if(!action||typeof action.type!=='string')throw Error('Invalid command');
    const next=copy(s);
    if(action.type==='time.advance')next.world=advanceClock(next.world,action.minutes);
    else if(action.type==='relation.adjust'){
      if(!p.modules.includes('relations')||!updateRelation(next,action.name,action.delta,action.reason))throw Error('Relation action unavailable');
    }else if(action.type==='location.travel'){
      if(!p.modules.includes('map'))throw Error('Map module disabled');
      const a=p.locations.find(x=>x.id===next.world.locationId),b=p.locations.find(x=>x.id===action.locationId);
      const min=estimateTravel(a,b,action.mode||'walk');next.world=advanceClock(next.world,min);next.world.locationId=b.id;next.world.location=b.name;next.world.scene='抵达 '+b.name;
    }else if(action.type==='character.remember')csRemember(next,action.name,action.text,action.visibility,p);
    else if(action.type==='character.share')csShare(next,action.factId,action.recipient,p);
    else throw Error('Unknown command: '+action.type);
    return commit(next,{type:action.type});
  }
  function inspect(raw){return inspectProposal(raw,s,p);}
  function submit(raw,{confirmed=false,expectedState}={}){
    if(!confirmed)throw Error('Explicit confirmation required');
    if(expectedState!==undefined&&expectedState!==revision)throw Error('Stale proposal');
    const result=inspect(raw);if(result.decision==='block')throw Error(result.issues.map(x=>x.code).join(', '));
    const next=copy(s),q=result.data;next.world=advanceClock(next.world,q.elapsed_minutes);next.world.scene=q.scene;
    for(const r of q.relations)updateRelation(next,r.name,r,r.reason);
    next.story=Array.isArray(next.story)?next.story:[];next.story.push({role:'system',name:'MODEL',text:q.narrative});next.story=next.story.slice(-18);
    return commit(next,{type:'model.submit',decision:result.decision});
  }
  function checkpoint(label='Checkpoint'){if(checkpoints.size>=40)throw Error('Checkpoint limit');const id='cp'+(++sequence);checkpoints.set(id,{label:String(label).slice(0,80),state:getState()});return id;}
  function restore(id){const n=checkpoints.get(id);if(!n)throw Error('Unknown checkpoint');return commit(copy(n.state),{type:'checkpoint.restore',id});}
  return Object.freeze({getState,revision:()=>revision,dispatch,inspect,submit,checkpoint,restore,subscribe(fn){if(typeof fn!=='function')throw Error('Listener required');listeners.add(fn);return()=>listeners.delete(fn);}});
}
return Object.freeze({version:'2.9.0',absoluteMinutes,advanceClock,updateRelation,estimateTravel,validateProposal,inspectProposal,clClaims,appendCheckpoint,createSession,characters:Object.freeze({ensure:csEnsure,names:csNames,profile:csProfile,edge:csEdge,minute:csMinute,scheduleAdd:csScheduleAdd,presence:csPresence,remember:csRemember,share:csShare,known:csKnown,context:csContext,validateSave:csValidateSave})});
});
