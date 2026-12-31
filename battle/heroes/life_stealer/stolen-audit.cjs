'use strict';
const assert = require('node:assert/strict');

const secondary = key => key === 'life_stealer_consume';

function selfTest() {
  assert.ok(secondary('life_stealer_consume'));
  assert.equal(secondary('life_stealer_consume_other'), false);
}

module.exports = {selfTest, secondary};
