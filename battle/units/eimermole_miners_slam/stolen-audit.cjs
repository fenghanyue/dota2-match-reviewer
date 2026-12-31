'use strict';
const assert = require('node:assert/strict');

// The official catalog has a name and no icon for this acquired unit spell.
const missingIcon = key => key === 'eimermole_miners_slam';

function selfTest() {
  assert.ok(missingIcon('eimermole_miners_slam'));
  assert.equal(missingIcon('other_spell'), false);
}

module.exports = {selfTest, missingIcon};
