'use strict';
const assert = require('node:assert/strict');

function accepts(key, flags) {
  return key.startsWith('terrorblade_') && !(flags & (1 | 32));
}
function matches(count) {
  assert.equal(count, 4, 'terrorblade native cohort');
}

function selfTest() {
  assert.ok(accepts('terrorblade_cast', 0));
  assert.ok(accepts('terrorblade_cast', 2 | 4));
  for (const flags of [1, 32, 33]) assert.equal(accepts('terrorblade_cast', flags), false);
  assert.equal(accepts('foreign_cast', 0), false);
  matches(4);
  assert.throws(() => matches(5), assert.AssertionError);
}

module.exports = {selfTest, accepts, matches};
