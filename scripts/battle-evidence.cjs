// Independent denominators from #31. Each assertion verifies a single field;
// a verified field is deliberately not a claim about every form of the skill.
'use strict';
const assert=require('node:assert/strict');
const {compareStatuses}=require('./battle-timing.cjs');
const {specialists}=require('./battle-tests/specialists.cjs');
const byMatch=new Map();
// Preserve the published field-row order for each sample, including checks
// belonging to different owners in the same match.
for(const checks of specialists('evidence').byId.values())for(const test of checks)for(const id of test.ids){
 if(!byMatch.has(id))byMatch.set(id,[]);
 byMatch.get(id).push(test);
}
for(const checks of byMatch.values())checks.sort((a,b)=>a.order-b.order);
function checkFields(d,model){
 const id=String(d.id),b=d.battle,rows=[],key=i=>b.names[b.casts[i]?.[1]];
 const casts=k=>b.casts.filter(c=>b.names[c[1]]===k);
 const actions=k=>(b.actions||[]).filter(a=>b.names[a[1]]===k);
 const regions=k=>b.regions.filter(r=>key(r[2])===k);
 const flights=k=>b.flights.filter(f=>b.names[f[2]]===k);
 const channels=k=>b.channels.filter(r=>key(r[2])===k);
 const moves=k=>b.moves.filter(r=>key(r[2])===k);
 const hits=k=>b.hits.filter(r=>b.names[r[1]]===k);
 const times=k=>casts(k).map(c=>c[0]);
 const field=(k,what,got,expected,start=times(k)[0])=>{
  assert.equal(got,expected,[id,k,what,got,'expected',expected].join(' '));
  assert.ok(Number.isFinite(start));
  rows.push([id,d.mapBuild,k,what,start,got,expected,'已验证']);
 };
 const count=(k,n)=>field(k,'施放数',casts(k).length,n);
 const unique=rows=>new Set(rows).size;
 let timing;
 const getStatus=()=>timing??=compareStatuses(d,model);
 const context={id,d,model,b,key,casts,actions,regions,flights,channels,moves,hits,times,field,count,unique,getStatus};
 for(const test of byMatch.get(id)||[])test.check(context);
 return rows;
}
module.exports={checkFields};
