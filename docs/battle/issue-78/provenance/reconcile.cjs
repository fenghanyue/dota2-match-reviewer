// Attribute each paid execution exactly once even when both owners need it.
// Round 1 may import a matching full-suite result. Later rounds start fresh.
'use strict';
const assert = require('node:assert/strict');
const {uniqueExecutions,calibrate} = require('../../../../scripts/battle-tests/trials/rollup.cjs');
const {sha} = require('../../../../scripts/battle-tests/trials/identity.cjs');

function validateEarly({early}) {
  const expected=new Set(['before/2','before/3','current/2','current/3']);
  const ids=early[0]?.ids;
  for (const row of early) {
    assert(expected.delete(row.variant+'/'+row.round),'unknown or repeated early batch');
    assert.equal(row.label,'early-ringmaster-real');
    assert.equal(row.stage,'real');
    assert.equal(row.key,'real-test-battle-ringmaster');
    assert.equal(row.ids.length,15);
    assert.equal(new Set(row.ids).size,15);
    assert.deepEqual(row.ids,ids,'inconsistent sample order');
  }
  assert.equal(expected.size,0);
}

function summarize(entries) {
  return {
    jobs:entries.length,
    failures:entries.filter(row=>row.status!=='passed').length,
    cpuSeconds:entries.reduce((s,row)=>s+row.cpuSeconds,0),
    seconds:entries.reduce((s,row)=>s+row.seconds,0)
  };
}

function reconcile(early,ownerRows) {
  const paid=new Map(), owners=uniqueExecutions(ownerRows);
  for (const [execution,e] of owners) e.cost={execution,...e.cost};
  for (const {label,...row} of early) {
    assert(!paid.has(row.execution),'duplicate early receipt');
    paid.set(row.execution,row);
    const selected=owners.get(row.execution);
    if (!selected) continue;
    assert(!selected.direct,'early receipt presented as a new execution');
    assert.equal(row.status,'passed','failed early receipt imported');
    assert.deepEqual(selected.cost,row,'changed early result or execution identity');
  }
  const result=[];
  for (const variant of ['before','current']) for (const round of [1,2,3]) {
    const match=row=>row.variant===variant && row.round===round;
    const jobs=[...owners.values()].filter(e=>match(e.cost));
    const prepaid=[...paid.values()].filter(match);
    const carried=jobs.filter(e=>!e.direct).map(e=>e.cost);
    for (const row of carried) {
      assert.equal(row.status,'passed');
      if (round>1) assert(paid.has(row.execution),'unidentified same-round execution');
    }
    const direct=jobs.filter(e=>e.direct).map(e=>e.cost);
    const unused=prepaid.filter(row=>!owners.has(row.execution));
    const data={
      variant,round,ownerJobs:jobs.reduce((s,e)=>s+e.owners.length,0),
      ownerUnique:summarize(jobs.map(e=>e.cost)),
      sharedOwners:jobs.filter(e=>e.owners.length>1).length,
      fullRoundImported:round===1?summarize(carried):summarize([]),
      earlyPaid:summarize(prepaid),earlyUnused:summarize(unused),
      newInOwnerPlans:summarize(direct),paidOutsideFullRun:summarize([...prepaid,...direct])
    };
    assert.equal(jobs.length,direct.length+prepaid.length-unused.length+data.fullRoundImported.jobs);
    result.push(data);
  }
  return result;
}

function check(evidence,jobs){
  validateEarly(evidence);
  assert.deepEqual([...new Set(jobs.map(row=>row.owner))].sort(),['ringmaster','sniper']);
  const summary=calibrate(jobs,['real','raw','page'],3);
  const owners=reconcile(evidence.early,jobs);
  for (const point of owners) {
    const {variant,round}=point;
    const measured=summary.savings.find(row=>row.variant===variant && row.round===round);
    assert.equal(point.ownerJobs,measured.ownerJobs);
    assert.equal(point.ownerUnique.jobs,measured.unique);
    assert.equal(point.ownerUnique.cpuSeconds,measured.measuredCpuSeconds);
    assert.equal(point.sharedOwners,measured.sharedByOwners);
    assert.equal(point.newInOwnerPlans.cpuSeconds,measured.additionalCpuSeconds);
  }
  return {
    archive:sha(evidence), ownerJobs:sha(jobs),
    rows:owners, summary:sha(summary)
  };
}
module.exports={check,reconcile,validateEarly};
