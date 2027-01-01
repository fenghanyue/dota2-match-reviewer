// v0.7.0 recorded the two visible buttons independently. Since v0.7.12
// the panel has displayed the greater observed cooldown on BOTH buttons.
// Compute the expected changes from the legacy data alone, never from the
// current file. All other frame fields stay under the original comparison.
'use strict';
const assert = require('node:assert/strict');
const samples = new Map([
  ['9166909862', [6, 8853, 82094, 308]],
  ['9167069905', [7, 7413, 67590, 796]],
  ['9169339888', [9, 6872, 66600, 581]],
  ['9169799865', [9, 7907, 76990, 56]]
]);

function buttonField(row) {
  if (!Array.isArray(row)) return -1;
  if (row[0] >= 0) return 9;
  const bits = -row[0];
  if (!(bits & (1 << 9))) return -1;
  let field = 1;
  for (let i = 0; i < 9; i++) field += (bits >> i) & 1;
  return field;
}

function project(old, slot) {
  const sample = samples.get(old.id);
  if (!sample) return old;
  const [position, first, tick, total] = sample;
  assert.equal(slot, position);
  assert.equal(old.heroNames[slot], 'weaver');
  const frames = old.frames.slice();
  let changed = 0, lamp = 0;
  for (const [i, frame] of old.frames.entries()) {
    const row = frame[2][slot], field = buttonField(row);
    if (field < 0 || !row[field]) continue;
    const buttons = row[field];
    const self = buttons.find(x => x[0] === 'weaver_time_lapse' && x[1] > 0);
    const ally = buttons.find(x => x[0] === 'weaver_time_lapse_ally' && x[1] > 0);
    if (!self || !ally || self[2] === ally[2]) continue;
    assert.ok(Number.isFinite(self[2]) && Number.isFinite(ally[2]));
    if (!changed) assert.deepEqual([i, frame[0]], [first, tick]);
    const cd = Math.max(self[2], ally[2]);
    const next = row.slice();
    next[field] = buttons.map(x => x === self || x === ally ? [x[0], x[1], cd] : x);
    const heroes = frame[2].slice();
    heroes[slot] = next;
    frames[i] = frame.slice();
    frames[i][2] = heroes;
    changed++;
    if (old.id === '9169339888' && frame[0] === 71486) {
      assert.deepEqual([self[2], ally[2]], [0, 30]);
      lamp++;
    }
  }
  assert.equal(changed, total, old.id + ' shared Time Lapse cooldown');
  if (old.id !== '9169339888') return {...old, frames};
  // The first confirmed ally cast lights the lamp four ticks before the
  // next sample of the self button. Only this one transition moves.
  assert.equal(lamp, 1);
  const ultChanges = old.ultChanges.slice();
  assert.equal(ultChanges[slot].filter(x => x[0] === 71490).length, 1);
  ultChanges[slot] = ultChanges[slot].map(x => {
    if (x[0] !== 71490) return x;
    assert.deepEqual(x, [71490, 'cooldown']);
    return [71486, 'cooldown'];
  });
  return {...old, frames, ultChanges};
}
module.exports = {project};
