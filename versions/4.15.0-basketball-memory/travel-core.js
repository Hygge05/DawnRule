/* Shared by the map and generation adapter. Fictional travel estimates, not live routing. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.HibiyaTravelCore=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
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
});
