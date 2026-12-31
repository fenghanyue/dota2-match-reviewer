// No browser dependencies for the image comparison's negative controls.
'use strict';
const assert = require('node:assert/strict');
const {difference, layoutDifference, observeTiles, scenes, schedule, summarize} = require('./compare-player-pixels.cjs');

// An already opaque canvas can still be one bitmap short of the requested
// resolution. Reproduce that state without any browser, images or timers.
const context = {
  clearRect: () => 'cleared',
  drawImage: bitmap => bitmap.width
};
const canvas = {getContext: () => context, width: 714, height: 672};
const sandbox = {
  document: {querySelector: () => canvas},
  MapTiles: {plan: () => ({cells: [{}, {}], size: 384})},
  panX: 0,
  panY: 0
};
require('node:vm').runInNewContext('(' + observeTiles.toString() + ')()', sandbox);
assert.equal(context.clearRect(), 'cleared');
assert.equal(context.drawImage({width: 384}), 384);
assert.equal(canvas.tileResolution(4), null);
assert.equal(context.drawImage({width: 256}), 256);
assert.equal(canvas.tileResolution(4), null);
context.clearRect();
for (let i = 0; i < 2; i++) context.drawImage({width: 384});
assert.deepEqual({...canvas.tileResolution(4)}, {count: 2, width: 384});
context.drawImage({width: 384});
assert.equal(canvas.tileResolution(4), null);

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
  raster: spec.scale === 1 ? null : {count: 2, width: 384},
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
  {raster: {count: 2, width: 384}},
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
for (const raster of [null, {count: 0, width: 384}, {count: 2, width: -1.1}]) {
  const altered = all.slice();
  altered[3] = {...all[3], raster};
  assert.throws(() => summarize(altered), /missing tile/);
}
console.log('PASS tile resolution, RGBA differences, fractional layouts, visibility labels and complete replay screenshot matrix');
