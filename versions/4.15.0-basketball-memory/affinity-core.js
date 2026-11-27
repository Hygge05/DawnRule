'use strict';
// Affinity guard. Pure: no DOM, no network, no model calls.
// Keeps relationship scalars growing at a realistic pace no matter what the model writes,
// and drops stray basketball variable paths so the save can never be polluted by them.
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
if(typeof module!=='undefined')module.exports=createHibiyaAffinityCore();
