'use strict';
const assert=require('node:assert/strict');
const {check,reconcile,validateEarly}=require('./reconcile.cjs');

const paid={
  variant:'before', round:2, execution:'run', status:'passed',
  input:'hash',command:'script',output:'stdout',seconds:4,cpuSeconds:3
};
const linked={...paid,owner:'a',shared:true,involved:['1']};
const rows=[linked,{...linked,owner:'b',involved:[]},
  {...linked,execution:'second',shared:false},
  {...linked,round:1,execution:'full'},
  {...linked,round:3,execution:'last',variant:'current',shared:false}];
const early=[{...paid,label:'prepaid'},{...paid,label:'unused',execution:'failed',status:'failed'}];
const report=reconcile(early,rows);
assert.equal(report[0].fullRoundImported.jobs,1);
assert.equal(report[0].paidOutsideFullRun.jobs,0);
assert.equal(report[1].ownerJobs,3);
assert.equal(report[1].sharedOwners,1);
assert.equal(report[1].ownerUnique.jobs,2);
assert.equal(report[1].earlyPaid.jobs,2);
assert.equal(report[1].earlyUnused.failures,1);
assert.equal(report[1].newInOwnerPlans.cpuSeconds,3);
assert.equal(report[1].paidOutsideFullRun.cpuSeconds,9);
assert.equal(report[5].newInOwnerPlans.jobs,1);
for(const patch of [
  {input:'changed'},{command:'new'},{round:3},{variant:'current'},{output:'x'},
  {shared:false},{execution:'unlinked'},{cpuSeconds:2}
]) assert.throws(()=>reconcile(early,[{...linked,...patch}]));
assert.throws(()=>reconcile([...early,paid],rows));
assert.throws(()=>reconcile(early,[{...linked,status:'failed',execution:'failed'}]));
assert.throws(()=>reconcile(early,[...rows,linked]));

const ids=Array.from({length:15},(_,i)=>String(9000000000+i));
const observed=[];
for(const round of [2,3]) for(const variant of ['before','current']) observed.push({
  label:'early-ringmaster-real',variant,round,key:'real-test-battle-ringmaster',
  stage:'real',ids
});
validateEarly({early:observed});
assert.throws(()=>validateEarly({early:observed.slice(1)}));
assert.throws(()=>validateEarly({early:[...observed,observed[0]]}));
assert.throws(()=>validateEarly({early:[{...observed[0],ids:[...ids].reverse()},...observed.slice(1)]}));

const jobs=[];
for (const variant of ['before','current']) for (const round of [1,2,3]) {
  for (const owner of ['ringmaster','sniper']) for (const stage of ['real','raw','page']) {
    const key=stage==='real' && owner==='ringmaster'?'real-test-battle-ringmaster':stage+'-'+owner;
    jobs.push({
      variant,round,owner,stage,key,shared:round>1 && key==='real-test-battle-ringmaster',
      execution:[variant,round,key].join('/'),status:'passed',seconds:20,cpuSeconds:10,
      ids,involved:ids,input:'hash',command:'command'
    });
  }
}
const evidence={early:jobs.filter(row=>row.shared).map(({owner,shared,involved,...row})=>({
  label:'early-ringmaster-real',...row
}))};
assert.equal(check(evidence,jobs).rows.length,6);
for(const damage of [
  rows=>rows.pop(),rows=>{rows[0].status='missing'},rows=>{rows[8].command='wrong'},
  rows=>{rows[3].input='damaged'},rows=>{rows[1].cpuSeconds=-1},rows=>{rows[3].execution=rows[9].execution}
]){
  const copy=structuredClone(jobs);
  damage(copy);
  assert.throws(()=>check(evidence,copy),assert.AssertionError);
}
console.log('PASS early timing attribution, scope, same-round sharing and 20 rejection cases');
