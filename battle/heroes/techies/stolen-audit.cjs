'use strict';
const assert = require('node:assert/strict');

const secondary = key => key === 'techies_reactive_tazer_stop';

function selfTest() {
  assert.ok(secondary('techies_reactive_tazer_stop'));
  assert.equal(secondary('techies_reactive_tazer_stop_other'), false);
}

module.exports = {selfTest, secondary};
