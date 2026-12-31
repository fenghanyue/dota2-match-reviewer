'use strict';
const assert = require('node:assert/strict');

function verify(files, only, rows) {
  if (only !== '*' || !files.includes('9165034472.json')) return;
  assert.ok(rows.some(row => row[1] === 'item_blink' && row[2] === '位移' &&
    row[3] === 0 && row[4] === 108), 'item_blink difference');
}

function selfTest() {
  const files = ['9165034472.json'];
  const row = ['9165034472', 'item_blink', '位移', 0, 108, 108];
  verify(files, '*', [row]);
  verify([], '*', []);
  verify(files, 'item_blink', []);
  assert.throws(() => verify(files, '*', []), assert.AssertionError);
  for (const index of [1, 2, 3, 4]) {
    const bad = row.slice();
    bad[index] = index < 3 ? 'other' : row[index] + 1;
    assert.throws(() => verify(files, '*', [bad]), assert.AssertionError);
  }
}
module.exports = {verify, selfTest};
