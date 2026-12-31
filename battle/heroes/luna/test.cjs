'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {benchmarks} = require('../../../scripts/battle-tests/benchmarks.cjs');
const rule = require('./benchmark.cjs');
const probes = benchmarks(new Map([['luna', rule]]));
const data = {battle: {
  names: ['luna_moon_glaive', 'luna_lucent_beam'],
  flights: [[999, 0, 0], [1000, 0, 0], [1001, 0, 1], [6999, 0, 0], [7000, 0, 0]]
}};
function count(all, enabled, t = 1.0002) {
  const chosen = (group, key) => {
    assert.equal(group, 'skill');
    assert.equal(key, 'luna_moon_glaive');
    return enabled;
  };
  const script = probes.expression((input, checks) => checks.map(check =>
    check({...input, chosen, data})), {t, all});
  return probes.unpack(vm.runInNewContext(script, {data, chosen}));
}
assert.deepEqual(count(true, true), {bounces: 2});
assert.deepEqual(count(false, false), {bounces: 0});
assert.deepEqual(count(true, false, 7.001), {bounces: 0});
assert.throws(() => count(true, false), /Bounces disabled/);
console.log('OK Moon Glaive selection and half-open six-second benchmark window');
