'use strict';
const assert = require('node:assert/strict');
const {compare} = require('./compare-repeats.cjs');

const old = new Map(['a','b'].map(key => [key,{
  job:{key,ids:['123','234'],args:['{dir}']},identity:{sources:'p'},round:1,
  files:[['replays/123.json','old'],['replays/234.json','other'],['raw/123/x.gz','raw']],
  status:key==='a'?'failed':'passed',shared:false
}]));
const repeat = structuredClone(old);
for (const value of repeat.values()) {
  value.files[0][1] = 'fixed';
  value.status = 'passed';
}
const audit = next => compare(old,next,'123','fixed');
const ok = audit(repeat);
assert.equal(ok.affected,2);
assert.equal(ok.rows[0].original.status,'failed');
assert.equal(ok.rows[0].repeat.status,'passed');
for (const alter of [
  rows => rows.delete('b'),
  (_,v) => v.job.ids.pop(),
  (_,v) => v.job.args.push('--skip'),
  (_,v) => v.identity.sources='other',
  (_,v) => v.round++,
  (_,v) => v.files[0][1]='old',
  (_,v) => v.files[1][1]='edit',
  (_,v) => v.files[2][1]='edit',
  (_,v) => v.shared=true
]) {
  const broken = structuredClone(repeat);
  alter(broken,broken.get('b'));
  assert.throws(() => audit(broken), assert.AssertionError);
}
console.log('PASS original and control outcomes, group order, complete evidence and 9 counterexamples');
