'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {benchmarks} = require('./benchmarks.cjs');
const rules = new Map([
  ['a', {metric: 'alpha', measure({t}) { return t; }}],
  ['b', {metric: 'beta', measure({t}) { return t + 1; }}]
]);
const probes = benchmarks(rules);
const code = probes.expression(async (input, checks) => checks.map(check => check(input)), {t: 16.6});
async function run() {
  assert.deepEqual(probes.unpack(await vm.runInNewContext(code)), {alpha: 16.6, beta: 17.6});
  assert.deepEqual(probes.fields({id: 9, alpha: 5, beta: 2}), {alpha: 5, beta: 2});
  assert.deepEqual(benchmarks(new Map()).unpack([]), {});
  assert.throws(() => probes.unpack([1]), /missing benchmark metrics/);
  rules.set('c', rules.get('a'));
  assert.throws(() => benchmarks(rules), /duplicate benchmark metric/);
  console.log('OK benchmark callbacks in an isolated page with no shared bindings');
}
run().catch(error => {console.error(error); process.exitCode = 1;});
