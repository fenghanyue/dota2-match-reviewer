// Two separate DEM feeds describe a subset of the same status intervals.
// Compare combat-log-based playback with ActiveModifiers. Do not adjust a
// playback interval to make this audit pass. Ambiguous pairs stay separate.
'use strict';
const tolerance=70;
const columns=['实体记录','日志时段','起点双向唯一','起点有歧义','实体起点无配对','日志起点无配对','起点差总毫秒',
 '起点差最大毫秒','有实体移除','有日志移除','双边移除','移除差总毫秒','移除差最大毫秒','移除差超过70毫秒',
 '显示结束与实体差超过70毫秒','已驱散','显示与实体重合','有技能句柄'];
const keys=['entities','logs','matched','ambiguous','noLog','noEntity','startSum','startMax',
 'entityEnd','logEnd','ends','endSum','endMax','late','visibleDrift','purged','overlap','button'];
function compareStatuses(d,model){
 const b=d.battle,groups=new Map(),result=new Map();
 const family=(target,name)=>{
  const k=target+':'+name;
  if(!groups.has(k))groups.set(k,{entities:[],logs:[]});
  return groups.get(k);
 };
 const record=(ability,kind,time)=>{
  const id=[ability||'',kind].join('/');
  if(!result.has(id))result.set(id,{ability:ability||'',kind,time,example:-1,...Object.fromEntries(keys.map(k=>[k,0]))});
  return result.get(id);
 };
 const names=new Set();
 for(const l of b.links){
  const kind=b.names[l[2]],key=b.names[l[8]];
  names.add(kind);
  const r=record(key,kind,l[0]);
  family(l[1],kind).entities.push({r,l,options:[]});
 }
 for(const a of model.run('statuses'))for(const s of a){
  if(s.stackOnly||!names.has(s.kind)||s.from<0||s.from>d.duration)continue;
  const from=Math.round(s.from*1000);
  const r=record(s.skill,s.kind,from);
  const log={r,s,from,actor:d.heroNames.indexOf(s.actor),options:[]};
  family(s.target,s.kind).logs.push(log);
 }
 for(const {entities,logs} of groups.values()){
  for(const e of entities){
   const {l}=e,k=b.names[l[8]];
   for(const x of logs){
    if(Math.abs(x.from-l[0])>tolerance)continue;
    if(l[3]>=0&&x.actor>=0&&x.actor!==l[3])continue;
    if(k&&x.s.skill&&x.s.skill!==k)continue;
    e.options.push(x);
    x.options.push(e);
   }
  }
  // If exactly one side lacks the ability name, report both members
  // under the proven name only for a mutually unique pair.
  for(const x of logs){
   const [e]=x.options;
   if(x.options.length===1&&e.options.length===1){
    if(!x.r.ability)x.r=e.r;
    else if(!e.r.ability)e.r=x.r;
   }
   const {r,s}=x;
   r.logs++;
   if(Number.isFinite(s.removed))r.logEnd++;
   if(s.purged)r.purged++;
   if(!x.options.length)r.noEntity++;
  }
  for(const {r,l,options} of entities){
   r.entities++;
   if(l[9]>=0)r.entityEnd++;
   if(l[11]>0&&l[11]<16777215)r.button++;
   if(!options.length){r.noLog++;continue}
   if(options.length!==1||options[0].options.length!==1){r.ambiguous++;continue}
   const {s,from}=options[0],start=Math.abs(from-l[0]);
   r.matched++;r.startSum+=start;r.startMax=Math.max(r.startMax,start);
   if(l[9]<0)continue;
   const end=Math.round(s.end*1000);
   if(Math.max(from,l[0])<Math.min(end,l[9]))r.overlap++;
   if(Math.abs(end-l[9])>tolerance){
    r.visibleDrift++;
    if(r.example<0)r.example=l[0];
   }
   if(!Number.isFinite(s.removed))continue;
   const delta=Math.abs(Math.round(s.removed*1000)-l[9]);
   r.ends++;r.endSum+=delta;r.endMax=Math.max(r.endMax,delta);
   if(delta>tolerance)r.late++;
  }
 }
 for(const [k,v] of result)if(!v.entities&&!v.logs)result.delete(k);
 return result;
}
function mergeStatuses(dest,group,d,model){
 for(const [k,r] of compareStatuses(d,model)){
  const id=(group==='blind'?'盲测':group==='confirmation'?'复核':group==='radius'?'半径复测':'开发')+'/'+k;
  const at=t=>d.id+'@'+t;
  if(!dest.has(id))dest.set(id,{name:id.split('/')[0],ability:r.ability,kind:r.kind,sample:at(r.time)});
  const x=dest.get(id);
  for(const name of keys)
   x[name]=name.endsWith('Max')?Math.max(x[name]||0,r[name]):(x[name]||0)+r[name];
  if(r.example>=0&&!x.example)x.example=at(r.example);
 }
}
function statusTable(dest){
 return [['分组','技能或物品','状态',...columns,'举例毫秒','结束偏差举例毫秒'],[...dest.keys()].sort().map(id=>{
  const r=dest.get(id);
  return [r.name,r.ability,r.kind,...keys.map(k=>r[k]),r.sample,r.example];
 })];
}
module.exports={compareStatuses,mergeStatuses,statusTable};
