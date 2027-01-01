// Slot -1 is the delivering unit. The recipient (slot 2) does not make
// either team's view entitled to the order. Timings are from 13d3fb0.
'use strict';
const assert = require('node:assert/strict');
const {fields} = require('../../../scripts/battle-tests/trace.cjs');
const key = 'courier_transfer_items_to_other_player';
const expected = {
  key, item: false, actor: -1, point: [9624, 9888], aim: [10792, 10233], origin: [9624, 9888],
  at: 2749400, cast: 3879, bearer: '', toggle: 0, stat: -1, charges: -1, trigger: false, switchWard: false
};
const probe = {
  at: 2749400,
  views: [
    [2749399, 0, 0, 0], [2749400, 1, 0, 0], [2749401, 1, 0, 0],
    [2749899, 1, 0, 0], [2749900, 1, 0, 0], [2749901, 1, 0, 0],
    [2750159, 1, 0, 0], [2750160, 0, 0, 0], [2750161, 0, 0, 0]
  ]
};

function check({at}, {at: start, views}) {
  const rows = (ms, side) => at(ms / 1000, side).casts.filter(r => r.key === key || r.cast === 3879);
  const verify = (list, n) => {
    assert.equal(list.length, n);
    if (n) assert.deepEqual(fields(list[0], expected), expected);
  };
  const list = rows(start, 'all');
  verify(list, 1);
  const [cast] = list;
  for (const patch of [
    {key: 'courier_transfer_items'}, {actor: 2}, {aim: [10793, 10233]}, {origin: [9624, 9889]}
  ]) assert.throws(() => verify([{...cast, ...patch}], 1), assert.AssertionError);
  assert.throws(() => verify(list, 0), assert.AssertionError);
  assert.throws(() => verify([cast, cast], 1), assert.AssertionError);
  for (const [ms, all, rad, dire] of [...views, ...views.slice().reverse()]) {
    verify(rows(ms, 'all'), all);
    verify(rows(ms, 'rad'), rad);
    verify(rows(ms, 'dire'), dire);
  }
}
module.exports = {'9168562300': [[key, 'casts', probe, check]]};
