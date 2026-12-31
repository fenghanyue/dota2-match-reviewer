'use strict';
const assert = require('node:assert/strict');

const secondary = key => key === 'kunkka_return';
function accepts(key, flags) {
  return key.startsWith('kunkka_') && !(flags & (1 | 32));
}
function matches(count) {
  assert.equal(count, 9, 'kunkka native cohort');
}

function selfTest() {
  assert.ok(secondary('kunkka_return'));
  assert.equal(secondary('kunkka_return_other'), false);
  assert.ok(accepts('kunkka_cast', 0));
  assert.ok(accepts('kunkka_cast', 2 | 4));
  for (const flags of [1, 32, 33]) assert.equal(accepts('kunkka_cast', flags), false);
  assert.equal(accepts('foreign_cast', 0), false);
  matches(9);
  assert.throws(() => matches(10), assert.AssertionError);
}

module.exports = {selfTest, secondary, accepts, matches};
