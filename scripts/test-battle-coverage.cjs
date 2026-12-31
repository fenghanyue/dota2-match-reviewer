// Cross-check the published measurements without fetching private match files.
// Raw values come from the full replay pipeline in measure-battle.cjs.
'use strict';
const assert=require('node:assert/strict');
const tables=require('./battle-tests/coverage/tables.cjs');
const {specialists}=require('./battle-tests/specialists.cjs');
const {values:{owner:owners}}=require('node:util').parseArgs({
 options:{owner:{type:'string',multiple:true,default:[]}}
});
for(const section of ['corpus','versions','records','samples','correlations','conditions','commands']){
 require('./battle-tests/coverage/'+section+'.cjs').check(tables);
}
const {byId,byKey}=specialists('coverage',owners);
if(!owners.length){
 for(const [field,rows] of [['effects',tables.observations],['bounces',tables.leaps],['connections',tables.linked]]){
  const declared=new Set();
  for(const [id,rule] of byId)for(const k of rule[field]||[]){
   assert.equal(byKey.get(k),id,field+' '+k);
   declared.add(k);
  }
  assert.deepEqual(new Set(rows.map(r=>r.内部名)),declared,field);
 }
}
for(const rule of byId.values())rule.check(tables);
