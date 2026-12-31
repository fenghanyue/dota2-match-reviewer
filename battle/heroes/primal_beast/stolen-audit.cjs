'use strict';
const assert = require('node:assert/strict');

const secondary = key => key === 'primal_beast_onslaught_release';

function selfTest() {
  assert.ok(secondary('primal_beast_onslaught_release'));
  assert.equal(secondary('primal_beast_onslaught_release_other'), false);
}

module.exports = {selfTest, secondary};
