'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {load}=require('../../test-battle.cjs');
const {auditInnates}=require('../../battle-innates.cjs');
const {checkFields}=require('../../battle-evidence.cjs');
const {checkVision}=require('../../check-battle-vision.cjs');
const {mergeStatuses}=require('../../battle-timing.cjs');
const {auditMap}=require('../../battle-mechanics.cjs');
const {bind}=require('./sessions.cjs');
const {recordAim}=require('./aim.cjs');
const {records}=require('./records.cjs');
const {observations}=require('./observations.cjs');
const {countCasts}=require('./casts.cjs');
const {inc,when,empty,totals,sorted}=require('./helpers.cjs');
function inspect(file,full,ctx){
 const {manifest,meta,samples,entry,innateRows,proofs,views,timing,mapChecks,byKey,
  cohorts,errors,summonRows,switches}=ctx;
 const text=fs.readFileSync(file),d=JSON.parse(text),id=String(d.id),info=manifest.get(id);
 const group=info?.group||'other',blind=group==='blind',ref=group==='reference';
 if(samples.some(row=>row[0]===id))throw Error('Duplicate match '+id);
 const b=d.battle;
 assert.equal(b?.version,1,id+' requires a fresh battle export');
 const model=load(d),rows=new Map(),earliest=new Map(),evidence=new Map();
 // Keep status counters out of the cast, damage and removal counts.
 for(const line of auditInnates(d,group,model.index)){
  const [,,key,owner,,,,spans,first]=line,row=entry(key);
  assert.ok(meta[key]?.[2]&&row.owners.has(owner),id+' invalid innate source '+key);
  innateRows.push(line);
  row.origins.add('DEM');row.builds.add(d.mapBuild);row.games.add(id);
  if(!row.sample)row.sample=when(id,first/1000);
  inc(row.stats,'innateSpans',spans);
 }
 proofs.push(...checkFields(d,model));
 views.push(checkVision(d,model,full||process.env.REPLAY_BOUNDARY_VISION==='1'));
 mergeStatuses(timing,group,d,model);
 const tested=new Uint8Array(b.casts.length);
 const coverage=auditMap(d,model,group,mapChecks,tested);
 const rules=bind({d,b,id,group,get,inc,switches,key:c=>b.names[c[1]]});
 recordAim(d,group,ctx,rules);
 const duration=d.duration,valid=t=>Number.isFinite(t)&&t>=0&&t<=duration;
 // The comparison uses the inclusive game-rules ticks, including logs
 // arriving at the final tick whose timestamps are one tick later.
 const inGame=tick=>tick>=d.startTick&&tick<=d.endTick;
 const hero=k=>d.heroNames.indexOf(k)>=0;
 function get(k,t,field){
  if(!rows.has(k))rows.set(k,empty());
  const s=rows.get(k);
  if(field)inc(s,field);
  if(Number.isFinite(t)&&(!earliest.has(k)||earliest.get(k)>t))earliest.set(k,t);
  return s;
 }
 function located(k,t){
  if(!evidence.has(k)||evidence.get(k)>t)evidence.set(k,t);
 }
 const game={d,b,model,id,group,blind,full,get,located,valid,inGame,hero,tested,rules};
 const logs=records(ctx,game);
 const {ability,item,damage,landmarks,projection,outside,unknownTalents,offscreen}=logs;
 rules.observations(b.names);
 const seen=observations(game);
 countCasts(ctx,game,logs,seen);
 const {bodies}=seen;
 for(const [k,{counts}] of coverage){
  const r=get(k,null);
  inc(r,'locatedCasts',counts[1]);
  inc(r,'mechanismTests',counts[13]);inc(r,'mechanismMatched',counts[14]);
 }
 const sum=totals(rows.values());
 for(const [k,r] of rows){
  const row=entry(k);
  row.origins.add('DEM');row.builds.add(d.mapBuild);row.games.add(id);
  if(!row.sample||!row.sample.includes('@')&&earliest.has(k))row.sample=earliest.has(k)?when(id,earliest.get(k)):id;
  if(!row.event&&evidence.has(k))row.event=when(id,evidence.get(k));
  const worst=Math.max(r.worst||0,row.stats.worst||0);
  row.stats=totals([row.stats,r]);row.stats.worst=worst;
  if(ref||blind||group==='confirmation'||group==='radius'){
   const category=group;
   if(!byKey.has(category))byKey.set(category,new Map());
   const m=byKey.get(category);
   const previous=m.get(k)||{},next=totals([previous,r]);
   next.worst=Math.max(previous.worst||0,r.worst||0);
   m.set(k,next);
  }
 }
 const row=[id,group,d.mapBuild,d.duration,text.length,d.frames.length,ability,item,damage,
  sum.paired||0,sum.miss||0,sum.extra||0,sum.otherUnit||0,sum.passive||0,sum.point||0,sum.radius||0,
  sum.legs||0,sum.hits||0,sum.intervals||0,sum.removed||0,+landmarks,outside,unknownTalents,
  b.diagnostics.linearNoSpell||0,b.diagnostics.trackingNoSpell||0,b.diagnostics.unresolvedCaster||0];
 samples.push(row);
 const g=cohorts.get(group)||{games:0,heroes:new Set(),stats:{},maxBytes:0};
 g.games++;for(const h of d.heroNames)g.heroes.add(h);
 g.maxBytes=Math.max(g.maxBytes,text.length);g.stats=totals([g.stats,sum,{ability,item,damageRows:damage}]);
 cohorts.set(group,g);
 if(!landmarks||!projection||offscreen||unknownTalents||!/^dota_v705[3-7]$/.test(d.mapBuild))
  errors.push([id,'map',+landmarks,outside,unknownTalents,d.mapBuild]);
 if(info)for(const [k,n] of Object.entries({ability,item,damage,build:d.mapBuild}))
  if(info[k]&&info[k]!==String(n))errors.push([id,k,info[k],n]);
 for(const token of sorted(bodies)){
  const x=bodies.get(token);
  summonRows.push([id,group,x.name,x.type,x.start,x.casts.size,x.units.size,x.total,x.moved,x.events,x.ms,x.clipped]);
 }
 if(full&&text.length>64*1024*1024)errors.push([id,'size',text.length]);
 return {rows,earliest,evidence};
}
module.exports={inspect};
