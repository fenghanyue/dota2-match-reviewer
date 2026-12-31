'use strict';
const assert = require('node:assert/strict');

const secondary = key => key === 'bane_nightmare_end';

function selfTest() {
  assert.ok(secondary('bane_nightmare_end'));
  assert.equal(secondary('bane_nightmare_end_other'), false);
}

module.exports = {selfTest, secondary};
