// node scripts/test-battle-lancer-ember-chaos.cjs [directory of compact exports]
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('./battle-tests/player.cjs');
const {specialists}=require('./battle-tests/specialists.cjs');
const registry=specialists('replica-cases');
const rules=[...registry.byId.values()].sort((a,b)=>a.rank-b.rank);
const columns=[];
for(const rule of rules)for(const [key,n] of Object.entries(rule.columns)){
 if(columns[n])assert.equal(columns[n],key);
 columns[n]=key;
}
const totals=Object.fromEntries(columns.filter(Boolean).map(k=>[k,0]));
function simulated(){
 for(const rule of rules)rule.simulated();
 console.log('PASS simulated reuse, missing HP, fog, absence, cancelled preparation, old schema and invalid rows');
}
module.exports={synthetic:simulated};
if(require.main!==module)return;
simulated();
const dir=process.argv[2],ids=process.argv.slice(3);
if(dir){
 for(const file of ids.length?ids.map(id=>id+'.json'):fs.readdirSync(dir).filter(f=>/^\d+\.json$/.test(f)).sort()){
  const d=JSON.parse(fs.readFileSync(path.join(dir,file))),m=load(d);
  for(const rule of rules){
   const j=m.slot(rule.hero);
   if(j<0)continue;
   for(const [key,value] of Object.entries(rule.check(d,m,j)))totals[key]+=value;
  }
  console.log('PASS',file);
 }
 console.log(JSON.stringify(totals));
 if(!ids.length)for(const rule of rules)rule.finish(totals);
}
