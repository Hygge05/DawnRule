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
 // Dates and relative time words inside the summary are accepted as written (4.10.5);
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
  // An empty or partially invalid message_ids list falls back to this encounter's own floors (4.10.5).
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
if(typeof module!=='undefined')module.exports=createHibiyaAutoMemoryCore(require('./relationship-notes-core.js'));
