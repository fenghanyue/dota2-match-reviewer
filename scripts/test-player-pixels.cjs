// No browser dependencies for the image comparison's negative controls.
'use strict';
const assert = require('node:assert/strict');
const {difference, layoutDifference, scenes, schedule, summarize} = require('./compare-player-pixels.cjs');

const a = {width: 2, height: 2, data: Buffer.alloc(16)};
const b = {...a, data: Buffer.from(a.data)};
const same = difference(a, b);
assert.equal(same.pixels, 4);
assert.equal(same.changed, 0);
assert.equal(same.before, same.after);
for (let i = 0; i < b.data.length; i++) {
  b.data.fill(0);
  b.data[i] = 1;
  const result = difference(a, b);
  assert.equal(result.changed, 1);
  assert.notEqual(result.before, result.after);
}
b.data[0] = 1;
b.data[1] = 2;
assert.equal(difference(a, b).changed, 2);
assert.throws(() => difference(a, {...a, width: 1, height: 4}));
assert.throws(() => difference(a, {...a, data: a.data.slice(1)}));
assert.throws(() => difference(a, null));

const boxes = [
  ['img', 0.61, 0.2],
  ['span', 0.3, '首领']
];
assert.equal(layoutDifference(boxes, [[...boxes[0]], [...boxes[1]]]).changed, 0);
assert.equal(layoutDifference(boxes, [boxes[1], boxes[0]]).changed, 2);
assert.equal(layoutDifference(boxes, [['img', 0.61000001, 0.2], boxes[1]]).changed, 1);
assert.equal(layoutDifference(boxes, [boxes[0], ['span', 0.3, '错误']]).changed, 1);
assert.equal(layoutDifference(boxes, boxes.slice(0, 1)).changed, 1);

const matrix = scenes().flatMap(schedule);
assert.equal(matrix.length, 120);
const all = matrix.map(spec => ({
  spec,
  browser: 'test',
  oldFile: same.before,
  newFile: same.after,
  layout: layoutDifference(boxes, boxes),
  labels: [2, 2],
  pins: [3, 3],
  screen: {...same, pixels: 786 * 1704},
  combat: {...same},
  tiles: spec.scale === 1 ? difference(null, null) : {...same}
}));
const report = summarize(all);
assert.equal(Object.keys(report).length, 8);
for (const group of Object.values(report)) assert.equal(group.shots, 15);
assert.throws(() => summarize([...all, all[0]]), /duplicate camera/);
assert.throws(() => summarize(all.slice(1)), /Missing camera/);
for (const change of [
  {browser: 'different'},
  {oldFile: 'b'.repeat(64)},
  {layout: {...all[1].layout, changed: 1}},
  {labels: [1, 0]},
  {pins: [3, 4]},
  {screen: {...all[1].screen, changed: 1}},
  {combat: {...same, after: 'a'.repeat(64)}},
  {tiles: same}
]) {
  const altered = all.slice();
  altered[1] = {...all[1], ...change};
  assert.throws(() => summarize(altered));
}
console.log('PASS RGBA differences, fractional layouts, visibility labels and complete replay screenshot matrix');
