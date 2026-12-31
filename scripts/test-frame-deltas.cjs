// node scripts/test-frame-deltas.cjs [compact.json desktop.json [--legacy]]
'use strict';
require('./build-player.cjs').ensure();
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const {expandFrames}=vm.runInNewContext(fs.readFileSync(__dirname+'/../web/data.js','utf8')+';Replay',
 {URLSearchParams,location:{search:''}});
const sample=()=>({frameDeltas:1,frames:[[0,0,[[10,11,12,13]],[[2,4]]],[2,.067,[[ -5,20,22 ]],[0]]]});
const r=expandFrames(sample());
assert.deepEqual(r.frames[1][2][0],[20,11,22,13]);
assert.deepEqual(r.frames[1][3][0],[2,4]);
assert.equal(expandFrames(r),r);
for(const row of [[-16,3],[-2],[-2,3,4],[-1.2,3],42]){
 const d=sample();d.frames[1][2][0]=row;
 assert.throws(()=>expandFrames(d),/增量帧/);
}
assert.throws(()=>expandFrames({frameDeltas:2}),/版本/);
function compareLegacy(current,legacy){
 // v0.6.6 had a 12-column modifier row. Flags and the dispel source
 // are appended only to modifiers. Damage already had a 13th column.
 const {battle,creeps,frames,events,...rest}=current;
 const {frames:oldFrames,events:oldEvents,...oldRest}=legacy;
 assert.equal(battle.version,1);
 if(creeps!==undefined)assert.equal(creeps.version,1,'map unit version');
 // The old CLI computed these tracks for every build, but only wrote
 // them on 7053 and 7054. Still compare their actual values there.
 if(/^dota_v705[5-7]$/.test(legacy.mapBuild)){
  for(const k of ['aghanimUpgrades','aghChanges','ultChanges']){
   assert.equal(Object.hasOwn(oldRest,k),false,k+' unexpected in legacy export');
   assert.ok(Array.isArray(rest[k])&&rest[k].length===10&&rest[k].every(Array.isArray),k+' missing players');
   delete rest[k];
  }
  for(const track of [...current.aghChanges,...current.ultChanges]){
   assert.equal(track[0]?.[0],legacy.startTick,'initial state');
   assert.ok(track.at(-1)[0]<=legacy.endTick,'state after end');
   for(let i=1;i<track.length;i++){
    assert.ok(track[i-1][0]<track[i][0],'state order');
    assert.notDeepEqual(track[i-1].slice(1),track[i].slice(1),'repeated state');
   }
  }
  assert.deepEqual(current.aghChanges.map(t=>t.at(-1).slice(1)),current.aghanimUpgrades,'final upgrades');
 }
 assert.deepEqual(rest,oldRest,'existing replay fields');
 assert.equal(events.length,oldEvents.length,'event count');
 for(const [i,row] of events.entries()){
  const original=row[2].startsWith('modifier_')?row.slice(0,12):row;
  assert.deepEqual(original,oldEvents[i],'mismatched event '+i);
 }
}
const modifier=[8,.25,'modifier_add','caster','target','modifier_stunned',0,1,false,null,15,false];
const hit=[9,.30,'damage','caster','target','skill',30,null,null,null,15,false,'magic'];
const legacy={id:'old',events:[modifier,hit]};
const current={...legacy,battle:{version:1},events:[[...modifier,1,'dispel'],hit]};
compareLegacy(current,legacy);
compareLegacy({...current,creeps:{version:1}},legacy);
assert.throws(()=>compareLegacy({...current,creeps:{version:2}},legacy),/map unit version/);
assert.throws(()=>compareLegacy({...current,events:[modifier,hit.slice(0,12)]},legacy),/mismatched event 1/);
assert.throws(()=>compareLegacy({...current,id:'changed'},legacy),/existing replay fields/);
const later={...legacy,mapBuild:'dota_v7055',startTick:1,endTick:10};
const ten=row=>Array.from({length:10},()=>row);
const extended={...later,...current,aghanimUpgrades:ten(['none','none']),
 aghChanges:ten([[1,'none','none']]),ultChanges:ten([[1,null],[4,'ready']])};
compareLegacy(extended,later);
assert.throws(()=>compareLegacy({...extended,ultChanges:[]},later),/ultChanges missing players/);
assert.throws(()=>compareLegacy({...extended,ultChanges:ten([[1,null],[1,'ready']])},later),/state order/);
assert.throws(()=>compareLegacy({...extended,aghanimUpgrades:ten(['active','none'])},later),/final upgrades/);
assert.throws(()=>compareLegacy({...extended,mapBuild:'dota_v7053'},{...later,mapBuild:'dota_v7053'}),/existing replay fields/);
if(process.argv.length>=4){
 const [a,b]=process.argv.slice(2,4).map(path=>JSON.parse(fs.readFileSync(path)));
 assert.equal(a.frameDeltas,1);
 expandFrames(a);
 assert.equal(a.frames.length,b.frames.length);
 for(let i=0;i<a.frames.length;i++)assert.deepEqual(a.frames[i],b.frames[i],'mismatched frame '+i);
 console.log('All '+a.frames.length+' frames match for '+a.id);
 if(process.argv[4]==='--legacy'){
  compareLegacy(a,b);
  console.log('All '+a.events.length+' events and pre-existing replay fields match for '+a.id);
 }
}
console.log('Frame delta expansion and malformed inputs verified');
