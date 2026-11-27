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
 if(!meta.hibiyaIsolationV48)meta.hibiyaIsolationV48={speakers:[]};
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
