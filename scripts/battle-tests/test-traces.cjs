// Only check the replay fixture contract here. No assumption about the number,
// shape or lifetime of any owner's actions belongs in this runner test.
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {byReplay, fields, sources} = require('./trace.cjs');
const {samples} = require('./catalog.cjs');

const {byId} = samples();
const replays = byReplay([]);
let count = 0, first;
for (const [sample, rows] of replays) {
  assert.ok(byId.has(sample), 'undeclared replay ' + sample);
  for (const {id, key, layer, probe, check} of rows) {
    first ??= id;
    assert.ok(id && key && layer);
    assert.equal(typeof check, 'function');
    assert.ok(Number.isSafeInteger(probe.at));
    if (probe.steps) {
      assert.ok(probe.steps.every(([ms]) => Number.isSafeInteger(ms)));
    } else {
      let previous = -1;
      for (const view of probe.views) {
        assert.equal(view.length, 4);
        assert.ok(view.every(cell => Number.isSafeInteger(cell) && cell >= 0));
        assert.ok(view[0] > previous);
        previous = view[0];
      }
    }
    count++;
  }
}
if (first) {
  for (const [sample, rows] of byReplay([first])) {
    assert.deepEqual(rows, replays.get(sample).filter(row => row.id === first));
  }
}
assert.deepEqual(sources({a:[1]}, {b:[2]}, {a:[3]}), {a:[1,3], b:[2]});
const obj = vm.runInNewContext('({p:[0,1], n:NaN, extra:true})');
assert.deepEqual(fields(obj, {p:[]}), {p:[0,1]});
assert.notDeepEqual(fields(obj, {p:[]}), {p:[1,0]});
assert.notDeepEqual(fields(obj, {p:[]}), {p:[0]});
assert.notDeepEqual(fields(obj, {n:null}), {n:null});
assert.throws(() => fields(obj, {missing:null}), /missing/);
const [, ...rows] = require('./source-report.cjs').report();
const published = require('../fixtures/battle/coverage-13d3fb0.json');
assert.equal(rows.reduce((sum, row) => sum + row[2], 0), published.explicit.length);
assert.equal(rows.reduce((sum, row) => sum + (row[6] === '—' ? 0 : row[6].split(',').length), 0), count);
console.log('PASS', count, 'recorded checks in', replays.size, 'replays, realm and owner isolation');
