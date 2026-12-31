'use strict';
// Check both sides of every raw transition. Preserve the original sampling
// stride for short checks, including the original ordered pooled samples.
const registry=require('../specialists.cjs').specialists('vision');
function schedule(key){
 const owner=registry.byKey.get(key)??'events_legacy';
 const test=registry.byId.get(owner);
 if(!test?.boundaries)throw Error('Missing vision boundaries for '+key);
 return test.boundaries;
}
function timeline({d,b,run,atMs,log,boundaries}){
 const times=new Set([0,atMs(d.duration)]);
 const moments=(list,n)=>{
  for(let i=0;i<list.length;i+=Math.max(1,Math.ceil(list.length/n))){
   const start=list[i][0];
   times.add(start);
   if(start>0)times.add(start-1);
   if(start+275<=atMs(d.duration))times.add(start+275);
  }
 };
 moments(b.actions||[],20);moments(b.casts,60);moments(b.regions,32);moments(b.channels,24);moments(b.flights,24);moments(b.hits,30);
 const eligible=ms=>Number.isSafeInteger(ms)&&ms>=0&&ms<=Math.round(d.duration*1000)+1;
 const boundary=ms=>{
  if(!eligible(ms))return;
  times.add(ms);if(ms>0)times.add(ms-1);
 };
 for(const e of log)boundary(atMs(e[1]));
 const records=run('statuses').map(xs=>{
  const rows=new Map();
  for(const x of xs){
   if(!rows.has(x.kind))rows.set(x.kind,[]);
   rows.get(x.kind).push({from:atMs(x.from),end:atMs(x.end),mask:x.mask,actor:d.heroNames.indexOf(x.actor),raw:x});
  }
  return rows;
 });
 if(boundaries){
  let previous=[];
  for(const [,t,heroes] of d.frames){
   if(heroes.some((r,j)=>r?.[7]!==previous[j]?.[7]))boundary(atMs(t));
   previous=heroes;
  }
  for(const rows of records)for(const xs of rows.values())for(const s of xs){boundary(s.from);boundary(s.end)}
  for(const list of b.life)for(let j=0;j<list.length;j+=2)boundary(list[j]);
  for(const a of b.actions||[]){boundary(a[0]);boundary(schedule(b.names[a[1]]).action(a[0]))}
  for(const c of b.casts){
   const key=b.names[c[1]];
   boundary(c[0]);boundary(c[19]);boundary(schedule(key).cast(c[0],key));
  }
  for(const z of b.regions){
   for(const col of [0,1,10,14,18])boundary(z[col]);
   for(const col of [11,12])for(let j=0;j<z[col].length;j+=4)boundary(z[col][j]);
  }
  for(const list of [b.channels,b.flights,b.moves,b.connections||[]])for(const r of list){boundary(r[0]);boundary(r[1])}
  for(const h of b.hits){
   boundary(h[0]);boundary(schedule(b.names[h[1]]).hit(h[0]));
  }
  for(const row of b.globals)boundary(row[0]);
  for(const row of b.shields)boundary(row[0]);
 }
 return {times,moments,boundary,records};
}
function pooled(registry,forOwner,{d,b,moments}){
 const pools=new Map();
 for(const [id,test] of registry.byId){
  if(!test.sampling)continue;
  const {pool,rows}=test.sampling;
  if(!pools.has(pool))pools.set(pool,new Map());
  pools.get(pool).set(id,rows);
 }
 for(const group of pools.values()){
  if(!d.heroNames.some(h=>group.has(h)))continue;
  for(const [key,limit] of [['links',32],['moves',24],['phases',12]]){
   const filters=[...group].filter(([,fields])=>fields.includes(key)).map(([id])=>forOwner(id).includeSample);
   moments((b[key]||[]).filter(r=>filters.some(accept=>accept(key,r))),limit);
  }
 }
}
module.exports={timeline,pooled,schedule};
