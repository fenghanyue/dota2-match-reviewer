// Test the page-to-Node transport with a fake painter, including broken sequences.
// The expected fields for real skills stay next to their source.
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {requests, observe, verify} = require('./page/trace.cjs');

const draw = () => {};
let mode = 'normal';
const page = {
  view:'all', mapUI:{draw}, stop() {}, selectHero() {}, setZoom() {},
  battle:{p:{layers:{}}}, BattleIndex:{select() {}},
  setView(side) { page.view = side; },
  seek(time) {
    const ms = Math.round(time * 1000);
    page.seekTime = time;
    const row = {ms, side:page.view, special:NaN, position:[12,45]};
    const paint = () => page.mapUI.draw({entries:[row]}, [], null, 390, 450, 20, 1, ms, []);
    if (mode !== 'skip') paint();
    if (mode === 'repeat') paint();
  }
};
const paint = vm.runInNewContext('(' + observe.toString() + ')', page);
const probe = {at:20, views:[[19], [20], [21]]};
const test = {
  key:'example', layer:'entries', probe,
  check({at}) {
    for (const [ms, side] of requests(test).steps) {
      const [row] = at(ms / 1000, side).entries;
      assert.deepEqual(row, {ms, side, special:NaN, position:[12,45]});
    }
  }
};
const request = requests(test);
assert.equal(request.steps.length, 19);
assert.deepEqual(request.steps.slice(-3), [[19,'all'], [19,'rad'], [19,'dire']]);
const captured = structuredClone(paint(request));
assert.strictEqual(page.mapUI.draw, draw);
assert.equal(verify(test, captured), 19);
for (const alter of [
  rows => rows.pop(), rows => rows.push(rows[0]),
  rows => rows[1][0]++, rows => { rows[1][1] = 'unexpected'; },
  rows => { rows[1][2][0].position.reverse(); }
]) {
  const bad = structuredClone(captured);
  alter(bad.reads);
  assert.throws(() => verify(test, bad), assert.AssertionError);
}
for (mode of ['skip','repeat']) {
  assert.throws(() => paint(request), /map draw/);
  assert.strictEqual(page.mapUI.draw, draw);
}
console.log('PASS renderer transport, skipped and duplicate draws, wrong fields, stale side and time');
