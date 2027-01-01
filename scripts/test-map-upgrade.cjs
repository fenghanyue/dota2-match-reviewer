// Compare compact exports of the identical DEM with v0.7.0 and this revision.
// Keep tick IDs and frame contents exact. Measure every pause clock correction.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
function compare(before,after){
 const id=after.id;
 assert.equal(before.id,id);
 assert.equal(before.battle.version,1);
 assert.equal(after.battle.version,1);
 assert.equal(after.creeps.version,1);
 assert.equal(before.frameDeltas,1);
 assert.equal(after.frameDeltas,1);
 const fields=new Set(['frames','scoreEvents','respawnEvents','skillUpgrades','objectives']);
 let frames=0,events=0,max=0;
 const keys=new Set([...Object.keys(before),...Object.keys(after)]);
 for(const field of keys){
  if(field==='battle'||field==='creeps')continue;
  const a=before[field],b=after[field],label=id+' '+field;
  if(!fields.has(field)){
   assert.ok(JSON.stringify(a)===JSON.stringify(b),label);
   continue;
  }
  assert.equal(a.length,b.length,label);
  for(const [i,row] of b.entries()){
   const old=a[i];
   if(row[1]!==old[1]){
    assert.ok(Number.isFinite(old[1])&&Number.isFinite(row[1]),label+' time '+i);
    if(field==='frames')frames++;else events++;
    max=Math.max(max,Math.abs(Math.round(row[1]*1000)-Math.round(old[1]*1000)));
   }
   assert.equal(row[0],old[0],label+' tick '+i);
   assert.ok(JSON.stringify(row.slice(2))===JSON.stringify(old.slice(2)),label+' content '+i);
  }
 }
 return {frames,events,max};
}
// Starting from the older export alone, apply only documented transitions
// registered by owners in this match. compare() still verifies every field.
function expected(old){
 const {specialists}=require('./battle-tests/specialists.cjs');
 const registry=specialists('historical',old.heroNames);
 let data=old;
 for(const [slot,key] of old.heroNames.entries()){
  const owner=registry.byId.get(key);
  if(owner)data=owner.project(data,slot);
 }
 return data;
}
if(require.main===module){
 const [oldFile,newFile]=process.argv.slice(2);
 const old=JSON.parse(fs.readFileSync(oldFile)),current=JSON.parse(fs.readFileSync(newFile));
 console.log('PASS',current.id,JSON.stringify(compare(expected(old),current)));
}
module.exports={compare,expected};
