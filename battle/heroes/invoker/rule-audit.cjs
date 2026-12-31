'use strict';
const assert = require('node:assert/strict');

function verify(files, only, rows) {
  if (only !== '*' || !files.includes('9165034472.json')) return;
  assert.ok(rows.some(row => row[1] === 'invoker_ice_wall' && row[2] === '矢量' &&
    row[3] === 0 && row[4] === 29), 'invoker_ice_wall difference');
}

function selfTest() {
  const files = ['9165034472.json'];
  const row = ['9165034472', 'invoker_ice_wall', '矢量', 0, 29, 29];
  verify(files, '*', [row]);
  verify([], '*', []);
  verify(files, 'invoker_ice_wall', []);
  assert.throws(() => verify(files, '*', []), assert.AssertionError);
  for (const index of [1, 2, 3, 4]) {
    const bad = row.slice();
    bad[index] = index < 3 ? 'other' : row[index] + 1;
    assert.throws(() => verify(files, '*', [bad]), assert.AssertionError);
  }
}
module.exports = {verify, selfTest};
