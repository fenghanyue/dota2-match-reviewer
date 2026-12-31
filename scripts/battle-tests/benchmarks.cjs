// Only functions from the checked-out test sources are embedded in the page.
// Replay data is loaded normally through the same HTTP route in both builds.
'use strict';
const assert = require('node:assert/strict');
const {specialists} = require('./specialists.cjs');

function benchmarks(rules = specialists('benchmark').byId) {
  const keys = [], probes = [];
  for (const [owner, {metric, measure}] of rules) {
    assert.match(metric, /^[a-z][A-Za-z0-9]*$/, owner);
    assert(!keys.includes(metric), 'duplicate benchmark metric ' + metric);
    assert.equal(typeof measure, 'function', owner);
    keys.push(metric);
    probes.push('{' + measure.toString() + '}.measure');
  }
  return {
    // A single page.evaluate keeps the complete measurement in one turn.
    expression: (trial, input) => '(' + trial.toString() + ')(' + JSON.stringify(input) + ',[' + probes.join(',') + '])',
    unpack(values) {
      assert.equal(values.length, keys.length, 'missing benchmark metrics');
      return Object.fromEntries(keys.map((key, i) => [key, values[i]]));
    },
    fields: row => Object.fromEntries(keys.map(key => [key, row[key]]))
  };
}
module.exports = {benchmarks};
