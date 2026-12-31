// node scripts/test-battle-witch-doctor-flights.cjs /path/to/original-exports
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const dir=process.argv[2];
assert.ok(dir,'provide original 7.42 replay exports');
const ward='witch_doctor_death_ward',shard='witch_doctor_voodoo_switcheroo';
for(const id of ['9166249993','9166522960']){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle,{at,index,slot}=load(d),actor=slot('witch_doctor');
 const fsByKey=k=>b.flights.filter(r=>b.names[r[2]]===k&&r[5]===1);
 const normal=fsByKey(ward),variant=fsByKey(shard),byId=new Map(b.flights.map(r=>[r[9],r]));
 assert.ok(normal.length>0);
 for(const r of [...normal,...variant]){
  if(r.length===17){ assert.equal(r[6],-1,'unbound native bounces must not guess an ancestor');continue; }
  const c=b.casts[r[6]];
  assert.equal(r[3],actor);
  assert.equal(b.names[c[1]],b.names[r[2]]);
  assert.notEqual(r[17],c[5],'ward entity cannot be the roster hero');
  if(r[18]){
   const prior=byId.get(r[18]);
   assert.ok(prior,'the original projectile remains addressable');
   assert.equal(r[7],0,'native bounced shot is sourced from location, not a unit');
   assert.equal(prior[17],r[17]);
   assert.equal(prior[6],r[6]);
   assert.equal(prior[1],r[0],'no overlap with the confirmed preceding segment');
  }else assert.equal(r[7],r[17],'normal projectile physically originates at ward');
  if(r[1]>r[0]){
   const t=(r[1]+r[0])/2000,f=at(t).flights.find(f=>f.handle===r[9]);
   assert.ok(f?.wardFlight&&f.wardHandle===r[17]&&f.wardPrior===r[18],'formal renderer receives real flight');
   assert.ok(!at(t,'rad').flights.some(f=>f.handle===r[9])&&!at(t,'dire').flights.some(f=>f.handle===r[9]),
    'observer projectile coordinates are not exposed to teams');
  }
 }
 if(id==='9166249993'){
  assert.equal(normal.length,74);
  assert.equal(variant.length,4);
  const last=normal.find(r=>r[9]===1073749998),end=b.channels.find(r=>r[2]===last[6])?.[1];
  assert.ok(last[0]<end&&last[1]>end,'outgoing shot survives channel stop');
  assert.ok(at((end+1)/1000).flights.some(f=>f.handle===last[9]));
  assert.ok(!at(last[1]/1000).flights.some(f=>f.handle===last[9]));
  assert.ok(variant.every(r=>r[17]===13044442&&r[4]===slot('silencer')));
  const t=(variant[0][0]+20)/1000;
  index.p.overrides['skill:'+shard]=false;
  assert.ok(!at(t).flights.some(f=>f.key===shard),'Shard source can be filtered independently');
  index.p.overrides['skill:'+shard]=true;
  assert.ok(at(t).flights.some(f=>f.key===shard),'rewind restores still-active projectile');
 }else{
  const direct=normal.find(r=>r[9]===1073754621),bounce=normal.find(r=>r[9]===1073754629);
  assert.ok(direct&&bounce&&direct[7]===11504017&&direct[8]===5195778);
  assert.equal(bounce[8],14207368);
  assert.equal(bounce[18],direct[9],'exact native Scepter sample reconstructs the first bounce');
 }
 console.log(JSON.stringify({id,ward:normal.length,shard:variant.length,
  linkedBounce:[...normal,...variant].filter(r=>r[18]>0).length,
  unboundNative:normal.filter(r=>r.length===17&&r[6]<0).length}));
}
