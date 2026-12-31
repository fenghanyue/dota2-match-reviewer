'use strict';
const assert=require('node:assert/strict');
const {inc}=require('./helpers.cjs');
const {controlled:controlKinds}=require('./sessions.cjs');
function observations({d,b,id,get,located,rules}){
 const facts=b.casts.map(()=>new Set()),key=c=>b.names[c[1]];
 const victims=b.casts.map(()=>new Set()),controlled=b.casts.map(()=>new Set());
 const parents=new Map();
 for(const z of b.regions)if(z[3]>0){
  if(!parents.has(z[3]))parents.set(z[3],[]);
  parents.get(z[3]).push(z);
 }
 for(const l of b.links){
  if(!l[4]||!parents.has(l[4]))continue;
  const candidates=parents.get(l[4]).filter(z=>z[0]<=l[0]+70&&l[0]<=z[1]+70&&
   b.casts[z[2]][5]===l[7]&&key(b.casts[z[2]])===b.names[l[8]]);
  if(candidates.length!==1)continue;
  const i=candidates[0][2];
  victims[i].add(l[1]);
  if(controlKinds.has(b.names[l[2]]))controlled[i].add(l[1]);
 }

 const child=(r,f)=>{
  const c=b.casts[r[2]];
  assert.ok(c,id+' missing cast '+r[2]);
  facts[r[2]].add(f);
  return get(key(c),r[0]/1000);
 };
 const bodies=new Map();
 for(const z of b.regions){
  const s=child(z,'point'),f=facts[z[2]];
  inc(s,'areas');
  const skill=key(b.casts[z[2]]);
  if(rules.forKey(skill)?.waves?.(skill)!==false)inc(s,'waves',z[12].length/4);
  if(z[9]&16){
   inc(s,'entities');f.add('summon');
   const name=key(b.casts[z[2]]),type=b.names[z[25]]||'未取到具体单位名',path=name+'/'+type;
   if(!bodies.has(path))bodies.set(path,{name,type,casts:new Set(),units:new Set(),total:0,moved:0,
    clipped:0,start:z[0],events:0,ms:0});
   const item=bodies.get(path);
   item.total++;item.casts.add(z[2]);item.units.add(z[3]);
   item.start=Math.min(item.start,z[0]);
   item.events+=z[11].length/4;
   item.ms+=z[1]-z[0];
   if(z[9]&4096)item.clipped++;
   for(let j=0;j<z[11].length;j+=4){
    if(z[11][j+1]===Math.round(z[4])&&z[11][j+2]===Math.round(z[5]))continue;
    item.moved++;
    break;
   }
  }
  if(z[9]&32)f.add('following');
  if(z[9]&2048)inc(s,'instant');
  if(z[9]&4096)inc(s,'clipped');
  if(z[24]>=0&&!(z[9]&(16|32|512|131072))){
   inc(s,'orderedPoints');inc(s,'clickDistance',z[24]);
   if(z[24]>=1000)inc(s,'offsetPoints');
  }
  if(z[6]>0){f.add('radius');inc(s,'sized')}
  if(z[9]&4){f.add('particleSize');inc(s,'verifiedSize')}
  if(z[19]>=0){
   inc(s,'pairs');inc(s,'distance',z[19]);
   s.worst=Math.max(s.worst||0,z[19]);
   if(z[19]>=1000)inc(s,'badCenter');
  }
  if(z[20]>0&&z[21]>0){
   inc(s,'radiusPairs');inc(s,'difference',Math.abs(z[20]-z[21]));
   if(Math.abs(z[20]-z[21])>.05)inc(s,'badRadius');
  }
 }
 for(const r of b.channels)inc(child(r,'channeled'),'channels');
 for(const r of b.moves){
  const s=child(r,'moved');inc(s,'moves');
  if(r[10]&2)inc(s,'launchCP');
  if(r[3]===-1)inc(s,'otherMoves');
  if(r[9]>=0&&!rules.forKey(key(b.casts[r[2]]))?.moveHandle?.(r)){
   inc(s,'orderedMoves');
   if(r[9]>100000)inc(s,'offsetMoves');
  }
 }
 for(const r of b.flights){
  if(r[5]===0)continue;
  const k=b.names[r[2]],s=get(k,r[0]/1000,'legs');
  located(k,r[0]/1000);
  if(r[5]===2)inc(s,'linearSegments');
  if(r[5]!==2&&r[15]===2)inc(s,'dodged');
  if(r[5]===2?r[20]&4096:r[15]===5)inc(s,'clippedFlights');
  if(r[6]<0){inc(s,'unboundFlights');continue}
  const f=facts[r[6]],cast=b.casts[r[6]];
  const flight=rules.flight(r);
  if(flight)flight(k,r,cast);
  else assert.equal(key(cast),k,'flight key');
  f.add('flight');f.add(r[5]===2?'linear':'tracking');
 }
 for(const r of b.hits){
  const k=b.names[r[1]],s=get(k,r[0]/1000,'hits');
  if(r[13]>=0){
   inc(s,'boundHits');
   const cast=b.casts[r[13]];
   const hit=rules.forKey(k)?.hit;
   if(hit)hit(k,r,cast);
   else assert.equal(key(cast),k,'hit key');
   if(r[3]>=0)victims[r[13]].add(r[3]);
  }
  if(r[3]>=0)inc(s,'heroHits');else inc(s,'relayHits');
  located(k,r[0]/1000);
 }
 return {facts,key,victims,controlled,bodies};
}
module.exports={observations};
