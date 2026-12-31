// Regression slices for the projectile types, with independent launch
// packets. Only keep the relevant definitions, entity tracks and spell records.
// node scripts/test-battle-targets.cjs [--extract DIR]  (ID.json and ID.shot, plus ID.echo for Kez)
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const file=path.join(__dirname,'fixtures/battle/targets.json');
const {specialists}=require('./battle-tests/specialists.cjs');
const registry=specialists('targets'),entries=[];
for(const [id,rule] of registry.byId)for(const [n,sample,expose] of rule.samples){
 assert.equal(registry.byKey.get(sample[1]),id,sample[1]);
 assert.ok(!entries[n],'duplicate projectile scene '+n);
 entries[n]={sample,expose,rule};
}
const upgrades=[...registry.byId.values()].flatMap(rule=>rule.upgrades);
const checks=Array.from(entries,e=>e.sample),cases=entries.filter(e=>e.expose).map(e=>e.sample);
if(require.main===module){
 const [flag,folder]=process.argv.slice(2);
 if(flag==='--extract'){
  const slices=checks.map((c,i)=>entries[i].rule.extract(folder,c,upgrades));
  slices.forEach((s,i)=>entries[i].rule.test(checks[i],s));
  fs.writeFileSync(file,'[\n'+slices.map(x=>JSON.stringify(x)).join(',\n')+'\n]\n');
 }else{
  const slices=JSON.parse(fs.readFileSync(file));
  assert.equal(slices.length,checks.length);
  slices.forEach((s,i)=>entries[i].rule.test(checks[i],s));
 }
 console.log('PASS',checks.length,'recorded projectile scenes, target rings, preferences and team visibility');
}
module.exports={cases};
