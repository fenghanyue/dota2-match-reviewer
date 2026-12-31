'use strict';
const assert = require('node:assert/strict');

// Resolve the spawned building by its observed handle. A nearby cast
// and an object with the right kind but a different handle are unrelated.
function extraLayer(key, row) {
  if (key !== 'undying_tombstone' || (row[9] & 17) !== 17) return;
  const [from, end, , handle] = row;
  return (scene, at) => {
    if (at >= from && at < end && scene.tombstones.some(z => z.handle === handle)) return 'tombstones';
  };
}

function selfTest() {
  const key = 'undying_tombstone';
  const area = [100, 500, 0, 17, 0, 0, 0, 0, 0, 17];
  const hit = extraLayer(key, area);
  const scene = {tombstones: [{handle:17}]};
  for (const ms of [100,499,100]) assert.equal(hit(scene, ms), 'tombstones');
  for (const ms of [99,500]) assert.equal(hit(scene, ms), undefined);
  assert.equal(hit({tombstones:[{handle:18}]}, 100), undefined);
  assert.equal(extraLayer('foreign_cast', area), undefined);
  area[9] = 1;
  assert.equal(extraLayer(key, area), undefined);
}

module.exports = {selfTest, extraLayer};
