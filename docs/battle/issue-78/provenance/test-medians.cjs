#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const {build} = require('./medians.cjs');
const {sha} = require('../../../../scripts/battle-tests/trials/identity.cjs');
const {calibrate} = require('../../../../scripts/battle-tests/trials/rollup.cjs');

const jobs = [], stages = ['real','raw','page'];
for (const owner of ['ringmaster', 'sniper']) for (const stage of stages) {
  for (const variant of ['before', 'current']) for (const round of [1,2,3]) {
    const failure = round === 2 && variant === 'before' && stage === 'page' && owner === 'sniper';
    const command = sha([owner,stage]);
    const seconds = [0,15,7,11][round], cpuSeconds = [0,3,5,1][round];
    jobs.push({owner,stage,variant,round,command,
      key:stage,ids:['1','2'],involved:['2'],shared:false,
      subject:sha(variant),runtime:sha('runtime'),input:sha('input'),
      output:sha('output'),result:sha('result'),execution:sha([variant,round,command]),
      status:failure?'failed':'passed',code:failure?1:0,
      seconds,cpuSeconds,userSeconds:cpuSeconds-0.125,systemSeconds:0.125});
  }
}
const summary = calibrate(jobs, stages, 3);
const bound = (list, sums) => ({ownerJobs:sha(list),summary:sha(sums)});
const archive = bound(jobs,summary);
const table = build(jobs, archive, summary);
const rows = table.trimEnd().split('\n').map(row => row.split('\t'));
assert.equal(rows.length,17);
assert.ok(rows.every(row => row.length === 17));
const probe = rows.find(row => row.slice(0,3).join('/') === 'sniper/before/all');
assert.deepEqual(probe.slice(3,9), ['3','1','1','0','1','0']);
assert.deepEqual(probe.slice(9).map(Number), [45,21,33,33,9,15,3,9]);

function rejects(change) {
  const list = structuredClone(jobs), sums = structuredClone(summary);
  change(list,sums);
  assert.throws(() => build(list,bound(list,sums),sums),assert.AssertionError);
}
for (const change of [
  a => a.pop(),
  a => a[0].status = 'failed',
  a => a[0].code = 1,
  a => a[0].runtime = sha('different'),
  a => a[0].subject = sha('changed'),
  a => a[0].cpuSeconds++,
  a => a[0].systemSeconds = -1,
  a => a[0].shared = 1,
  a => a[0].execution = '',
  a => a[0].input = sha('extra'),
  a => a[0].command = sha('changed'),
  a => a[0].seconds++,
  (_,s) => s.medians[0].medianCpuSeconds++,
  (_,s) => s.medians[0].medianJobSeconds++,
  (_,s) => s.views[0].failed++,
  (_,s) => s.savings[0].additionalCpuSeconds++
]) rejects(change);
for (const field of ['ownerJobs', 'summary']) {
  assert.throws(() => build(jobs,{...archive, [field]:sha('different')},summary),assert.AssertionError);
}
console.log('PASS 16 independent median groups and 18 invalid inputs');
