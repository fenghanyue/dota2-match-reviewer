'use strict';
const assert = require('node:assert/strict');

const secondary = key => key === 'crystal_maiden_freezing_field_stop';

function selfTest() {
  assert.ok(secondary('crystal_maiden_freezing_field_stop'));
  assert.equal(secondary('crystal_maiden_freezing_field_stop_other'), false);
}

module.exports = {selfTest, secondary};
