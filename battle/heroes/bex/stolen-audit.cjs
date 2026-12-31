'use strict';
const assert = require('node:assert/strict');

const secondary = key => key === 'bex_shriek_stop';

function selfTest() {
  assert.ok(secondary('bex_shriek_stop'));
  assert.equal(secondary('bex_shriek_stop_other'), false);
}

module.exports = {selfTest, secondary};
