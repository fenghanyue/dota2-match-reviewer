'use strict';
const assert = require('node:assert/strict');

function accepts(key, flags) {
  return key.startsWith('rubick_') && !(flags & (1 | 32));
}
function matches(count) {
  assert.equal(count, 32, 'rubick native cohort');
}

function selfTest() {
  assert.ok(accepts('rubick_cast', 0));
  assert.ok(accepts('rubick_cast', 2 | 4));
  for (const flags of [1, 32, 33]) assert.equal(accepts('rubick_cast', flags), false);
  assert.equal(accepts('foreign_cast', 0), false);
  matches(32);
  assert.throws(() => matches(33), assert.AssertionError);
}

module.exports = {selfTest, accepts, matches};
