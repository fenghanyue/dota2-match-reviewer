'use strict';
const assert = require('node:assert/strict');

const secondary = key => key === 'ringmaster_tame_the_beasts_crack';

function selfTest() {
  assert.ok(secondary('ringmaster_tame_the_beasts_crack'));
  assert.equal(secondary('ringmaster_tame_the_beasts_crack_other'), false);
}

module.exports = {selfTest, secondary};
