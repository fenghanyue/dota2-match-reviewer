// Check the indices consumed by the actual map, one instance at a time.
// No string comparison against localized UI text. The tests only select
// already-exported observations. Actions and outcomes have different clocks.
'use strict';
const assert=require('node:assert/strict');
const {specialists}=require('./battle-tests/specialists.cjs');
const registry=specialists('mechanics');
const signatures={};
for(const [id,rules] of registry.byId)for(const [key,description] of Object.entries(rules.signatures||{})){
 assert.equal(registry.byKey.get(key),id,'unregistered assertion '+key);
 signatures[key]=description;
}
const columns=['施放','图标候选','区域','按时可查区域','有时长飞行','按时可查飞行','零时长飞行',
 '位移','可查位移','引导','可查引导','位置反馈','可查位置反馈','专项目标','专项符合','仅供落雷核查'];
const targetColumns=['仅日志目标','日志与指令同名','仅弹道目标','弹道目标冲突','首发可比','首发与候选不同','已隐去存疑指向'];
function auditMap(d,model,group,out,tested){
 const b=d.battle,{index,run}=model,p=index.p,saved=JSON.stringify(p);
 const api=run('BattleIndex');
 for(const g of ['global','skill','item','state'])api.select(p,g,'all');
 p.layers.attacks=true;
 const rows=new Map(),n=b.casts.length;
 const cells=Array.from({length:n},()=>({areas:[],channels:[],moves:[],flights:[],errors:[]}));
 const name=c=>b.names[c?.[1]],point=(a,x,y)=>a?.[0]===x&&a?.[1]===y;
 const row=k=>{
  if(!rows.has(k))rows.set(k,{k,counts:Array(columns.length).fill(0),targets:{},failures:new Map()});
  return rows.get(k);
 };
 const fail=(r,t,reason)=>{
  const example=r.failures.get(reason);
  if(example)example.n++;
  else r.failures.set(reason,{n:1,t});
 };
 const memo=new Map();
 const scene=t=>{
  if(!memo.has(t)){
   if(memo.size>48)memo.clear();
   memo.set(t,index.at(t/1000,'all'));
  }
  return memo.get(t);
 };
 function add(m,k,x){
  if(!m.has(k))m.set(k,[]);
  m.get(k).push(x);
 }
 const {forKey,requireStep}=registry.bind({d,b,index,run,p,cells,scene,fail,point,add});
 try{
  for(const [i,c] of b.casts.entries()){
   const k=name(c),r=row(k);
   r.counts[0]++;
   const start=scene(c[0]);
   const cast=forKey(k)?.cast;
   // A raw icon refers to its source row by cast id, actor and key.
   // Owners with alternate views validate those representations themselves.
   const found=cast?cast(i,c,k,r,start):start.casts.some(x=>x.cast===i&&x.key===k&&x.actor===c[2]);
   if(found===null)continue;
   if(found)r.counts[1]++;
   else{fail(r,c[0],'施放点未知');cells[i].errors.push('施放点未知')}
  }
  for(const z of b.regions){
   const [a,end,i]=z,k=name(b.casts[i]),r=row(k),cell=cells[i];
   cell.areas.push(z);
   requireStep(k,'area')(k,z,r,cell);
  }
  for(const f of b.flights){
   if(f[5]===0)continue;
   const k=b.names[f[2]],r=row(k);
   if(f[6]>=0)cells[f[6]].flights.push(f);
   if(f[1]===f[0]){r.counts[6]++;continue}
   r.counts[4]++;
   const t=Math.floor((f[0]+f[1])/2);
   const leg=scene(t).flights.find(x=>x.key===k&&x.cast===f[6]&&x.handle===f[9]);
   if(leg&&[...leg.head,...leg.tail].every(Number.isFinite))r.counts[5]++;
   else{
    fail(r,t,'弹道中点');
    if(f[6]>=0)cells[f[6]].errors.push('弹道中点');
   }
   if(f[5]===2&&f[16]>0&&leg)requireStep(k,'flight')(k,f,leg);
  }
  for(const m of b.moves){
   const i=m[2],k=name(b.casts[i]),r=row(k);
   cells[i].moves.push(m);r.counts[7]++;
   requireStep(k,'move')(k,m,r);
  }
  for(const h of b.channels){
   const i=h[2],k=name(b.casts[i]),r=row(k);
   cells[i].channels.push(h);r.counts[9]++;
   requireStep(k,'channel')(h,r);
  }
  // Verify the order/first-shot comparison from the raw handles. Exclude
  // targets derived solely from the flight itself, echoes from another
  // unit, and secondary legs. A first volley can have multiple targets.
  function auditTarget(i,c,r){
   const add=column=>r.targets[column]=(r.targets[column]||0)+1;
   if(c[16]===-1)return add('弹道目标冲突');
   if(!c[16])return;
   if(![1,3,4].includes(c[16])){
    assert.ok(c[7]>0&&forKey(name(c))?.targetEvidence?.(i,c)===true,d.id+' target provenance '+i);
    return;
   }
   assert.ok(c[7]>0,d.id+' target provenance '+i);
   if(c[16]===4)return add('仅弹道目标');
   add(c[16]===1?'仅日志目标':'日志与指令同名');
   if(!c[6]||c[6]===16777215)return;
   if(cells[i].flights.length){
    const k=name(c);
    requireStep(k,'target')(i,c,k,r,add);
   }
  }
  for(const [i,c] of b.casts.entries()){
   const k=name(c);
   auditTarget(i,c,row(k));
   if(!Object.hasOwn(signatures,k))continue;
   const r=row(k),reason=requireStep(k,'check')(i,c,k);
   r.counts[13]++;
   if(tested)tested[i]=reason?1:2;
   if(reason)fail(r,c[0],'专项/'+reason);
   else r.counts[14]++;
  }
 }finally{
  Object.assign(p,JSON.parse(saved));
 }
 for(const k of [...rows.keys()].sort()){
  const {counts,targets,failures}=rows.get(k);
  const detail=[...failures].map(([reason,{n,t}])=>reason+'×'+n+'@'+t).join('|');
  assert.ok(k&&counts.every(x=>Number.isSafeInteger(x)&&x>=0));
  out.push([d.id,group,k,...counts,...targetColumns.map(col=>targets[col]||0),signatures[k]||'',detail]);
 }
 return rows;
}
module.exports={auditMap,signatures,mapColumns:['比赛','分组','内部名',...columns,...targetColumns,'专项','待查次数和首次毫秒']};
