'use strict';
const assert = require('node:assert/strict');

function cast(row, names, add) {
  if (row[20] >= 0) add(names[row[1]], 8);
}

function verify(files, only, rows) {
  if (only !== '*' || !files.includes('9165034472.json')) return;
  assert.ok(rows.some(row => row[1] === 'item_power_treads' && row[2] === '假腿属性' &&
    row[3] === 0 && row[4] === 48), 'item_power_treads difference');
}

function selfTest({summarize}) {
  const files = ['9165034472.json'];
  const row = ['9165034472', 'item_power_treads', '假腿属性', 0, 48, 48];
  verify(files, '*', [row]);
  verify([], '*', []);
  verify(files, 'item_power_treads', []);
  assert.throws(() => verify(files, '*', []), assert.AssertionError);
  for (const index of [1, 2, 3, 4]) {
    const bad = row.slice();
    bad[index] = index < 3 ? 'other' : row[index] + 1;
    assert.throws(() => verify(files, '*', [bad]), assert.AssertionError);
  }
  const included = [0,0], absent = [0,0];
  included[20] = 0;
  absent[20] = -1;
  const result = summarize({names:['item_power_treads'], casts:[included, absent]});
  assert.equal(result.get('item_power_treads')[8], 1);
}
module.exports = {cast, verify, selfTest};
