// Keep timing evidence separate from functional acceptance and count a direct
// execution just once when it covers more than one owner.
'use strict';
const assert = require('node:assert/strict');
const {median, calibrate} = require('./rollup.cjs');

const rows = [];
for (const variant of ['before','current']) for (const round of [1,2,3]) {
  const duration = [0, 7, 100, 5][round];
  const id = variant + '-' + round;
  for (const owner of ['first','second']) {
    const group = {
      variant, round, owner, key:'sum', stage:'real', ids:['a','b'], involved:[owner === 'first' ? 'a' : 'b'],
      command:'same', input:'all', seconds:duration, cpuSeconds:2, execution:id + '-shared',
      shared:owner === 'second', status:'passed'
    };
    rows.push(group);
    rows.push({...group, ids:group.involved, key:'single', seconds:4, cpuSeconds:1, shared:false,
      execution:id + '-' + owner, status:variant === 'before' ? 'failed' : 'passed'});
  }
}
const calculate = input => calibrate(input, ['real'], 3);
const result = calculate(rows);
assert.equal(median([1,20,2,3]), 2.5);
assert.throws(() => median([1,2]));
assert.equal(result.views.length, 24);
for (const group of result.medians) {
  assert.equal(group.medianJobSeconds, 11);
  assert.equal(group.medianCpuSeconds, 3);
  assert.equal(group.additional, 1);
  assert.equal(group.involved, 1);
  assert.equal(group.status, group.variant === 'before' ? 'assertion failures retained' : 'passed');
}
for (const round of result.savings) {
  assert.equal(round.ownerJobs, 4);
  assert.equal(round.unique, 3);
  assert.equal(round.measuredCpuSeconds, 4);
  assert.equal(round.additionalCpuSeconds, 4);
}
const external = rows.map(row => row.key === 'sum' ? {...row, shared:true} : row);
assert(calculate(external).savings.every(r=>r.additionalCpuSeconds === 2 && r.alreadyMeasured === 1));
for (const change of [
  {round:4}, {status:'missing'}, {input:'different'}, {command:'other'},
  {seconds:NaN}, {execution:rows[4].execution}, {cpuSeconds:-1}
]) {
  const altered = rows.map((row,i) => i ? row : {...row,...change});
  assert.throws(() => calculate(altered));
}
assert.throws(() => calculate(rows.slice(1)));
assert.throws(() => calculate(rows.filter(row=>row.round!==2)));
assert.throws(() => calculate(rows.map(row=>row.variant==='current'?{...row, ids:['a']}:row)), /lost sample/);
console.log('PASS paired timing medians, failures, sample retention, changed measurements and unique cost');
