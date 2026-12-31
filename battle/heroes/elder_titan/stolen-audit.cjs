'use strict';
const assert = require('node:assert/strict');

const secondary = key => key === 'elder_titan_return_spirit';

function selfTest() {
  assert.ok(secondary('elder_titan_return_spirit'));
  assert.equal(secondary('elder_titan_return_spirit_other'), false);
}

module.exports = {selfTest, secondary};
