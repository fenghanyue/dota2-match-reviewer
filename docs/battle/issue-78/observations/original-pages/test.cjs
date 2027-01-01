#!/usr/bin/env node
'use strict';
// Negative checks use the real registry and synthetic receipts. No browser needed.
const assert = require('node:assert/strict');
const {plan} = require('./cases.cjs');
const {hash, summary} = require('./verify.cjs');
const specs = plan();
assert.equal(specs.length, 40);
const expected = specs.map(r => ({
  id:r.id, sha256:r.identity, groups:r.checks.length, draws:r.draws, assertions:hash(r.text)
}));
const samples = specs.map(({id, text}) => ({
  id, attempts:[{stdout:text, stderr:'', time:{code:0, adopted:0, started:'2026-01-01T00:00:00+00:00',
    elapsedNs:1e9, userSeconds:0.5, systemSeconds:0.25, stdout:hash(text), stderr:hash('')}}]
}));
const spec = {sources:hash('old'), runtime:hash('test'), tests:hash('current'), bridge:hash('driver'), expected};
const data = {spec, samples};
const {table, ...observed} = summary(data);
assert.equal(table.trim().split('\n').length, 41);
assert.deepEqual(observed, {matches:40, totalGroups:1649, totalDraws:42113, seconds:40, cpu:30, failures:0});
const first = samples[0].attempts[0];
const failure = {...first, time:{...first.time, code:1}};
const retained = structuredClone(data);
retained.samples[0].attempts.unshift(failure);
assert.equal(summary(retained).failures, 1);
let rejected = 0;
function invalid(change) {
  const copy = structuredClone(data);
  const row = copy.samples[0], trial = row.attempts[0];
  change(copy, row, trial);
  assert.throws(() => summary(copy), assert.AssertionError);
  rejected++;
}
invalid(d => d.samples.pop());
invalid(d => d.samples.reverse());
invalid(d => { d.samples[1] = d.samples[0]; });
invalid(d => d.spec.expected[0].draws++);
invalid(d => { d.spec.expected[0].sha256 = hash('wrong JSON'); });
invalid(d => { d.spec.bridge = 'unknown'; });
invalid((d, r) => r.attempts.unshift(first));
invalid((d, r) => r.attempts.push(failure));
invalid((d, r, t) => { t.time.elapsedNs = 0; });
invalid((d, r, t) => { t.time.userSeconds = -1; });
invalid((d, r, t) => { delete t.time.adopted; });
invalid((d, r, t) => { t.time.stdout = hash('forged log'); });
invalid((d, r, t) => {
  t.stdout = t.stdout.replace('page draws', 'missing draws');
  t.time.stdout = hash(t.stdout);
});
invalid((d, r, t) => {
  t.stderr = 'unexpected page error';
  t.time.stderr = hash(t.stderr);
});
console.log('PASS retained failure and', rejected, 'rejected changes');
