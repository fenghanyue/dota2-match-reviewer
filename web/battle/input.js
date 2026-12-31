// Validated input tables. Index positions always refer to the original rows.
const BattleInput=(()=>{
 'use strict';
 const {decode,millis,Intervals}=BattleTimeline;
 const {definition,profile}=BattleSources;
 function decodeInput(data,p){
  const raw=data.battle,enhanced=raw?.version===1;
  if(raw!=null&&!enhanced)throw Error('战斗数据版本暂不支持，请更新播放器');
  if(enhanced)BattleEvidence.validate(raw,data.heroNames.length,data.duration);
  const b=enhanced?raw:null,paths=b?.paths.map(decode);
  if(enhanced&&paths.some(t=>!t))throw Error('英雄轨迹或存活时段损坏，请重新解析');
  const creeps=data.creeps==null?null:BattleUnits.creepIndex(data.creeps,data.duration);
  function unitsAt(ms,flights){
   if(!creeps)return [];
   if(!profile?.enabled)return creeps(ms,p.layers,flights);
   const token=profile.enter('index.units');
   try{return creeps(ms,p.layers,flights)}
   finally{profile.leave(token)}
  }
  const cfg=k=>Number.isInteger(k)?b?.names[k]:null;
  const castKey=c=>cfg(c?.[1]);
  const stolen=c=>!!c&&!!definition(data.heroNames[c[2]])?.isStolen?.(c);
  function bearer(c){
   const key=cfg(c[23]);
   return definition(BattleSources.owner(key))?.companion?.(key)||definition('events_replicas').bearer(c);
  }
  return Object.freeze({b,enhanced,paths,creeps,unitsAt,cfg,castKey,stolen,bearer});
 }
 function open(data,p){
  if(!profile?.enabled)return decodeInput(data,p);
  const token=profile.enter('index.input');
  try{return decodeInput(data,p)}
  finally{profile.leave(token)}
 }
 function collect({data,b,statuses,cfg,slot,alive,same,globals}){
  const correspondence=new Map();
  for(const r of b?.links||[]){
   if(!Array.isArray(r)||!slot(r[1]))continue;
   const k=r[1]+':'+cfg(r[2]);
   if(!correspondence.has(k))correspondence.set(k,[]);
   correspondence.get(k).push(r);
  }
  const where=new Map();
  for(const r of b?.globals||[]){
   if(!Array.isArray(r)||!globals[r[1]])continue;
   const id=r[5]+':'+globals[r[1]]+':'+(r[1]<=1||r[1]===5?r[2]:cfg(r[6])||'');
   where.set(id,where.has(id)?null:r);
  }
  // Private detail data. A visible enemy, including a public kill,
  // never grants access to the hero's hidden counters or future values.
  const innateByHero=new Map();
  for(const r of b?.innates||[]){
   if(!innateByHero.has(r[2]))innateByHero.set(r[2],new Intervals());
   innateByHero.get(r[2]).add('innate',r,r[0],r[1]);
  }
  function innates(j,seconds,side){
   const t=millis(seconds);
   if(!slot(j)||!alive(j,t)||!(side==='all'||side==='rad'&&same(j,side)||side==='dire'&&same(j,side)))return [];
   const seen=new Map();
   for(const {row:r} of innateByHero.get(j)?.at(t)||[]){
    const key=cfg(r[5]);
    if(!seen.has(key))seen.set(key,{key,records:[]});
    seen.get(key).records.push({kind:cfg(r[6]),serial:r[7],at:r[0]/1000,count:r[8]});
   }
   return [...seen.values()];
  }
  let immunity;
  function immune(j,t){
   immunity??=typeof recordedDebuffImmunity==='function'?recordedDebuffImmunity(b,statuses):[];
   return !!immunity[j]?.some(([from,end])=>from<=t&&t<end);
  }
  return Object.freeze({where,correspondence,innates,immune});
 }
 function references(inputs){
  if(!profile?.enabled)return collect(inputs);
  const token=profile.enter('index.references',inputs.b?.links?.length||0);
  try{return collect(inputs)}
  finally{profile.leave(token)}
 }
 return Object.freeze({open,references});
})();
