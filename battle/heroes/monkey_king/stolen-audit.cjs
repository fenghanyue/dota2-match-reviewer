'use strict';
const assert = require('node:assert/strict');

const secondary = key => key === 'monkey_king_primal_spring';

function selfTest() {
  assert.ok(secondary('monkey_king_primal_spring'));
  assert.equal(secondary('monkey_king_primal_spring_other'), false);
}

module.exports = {selfTest, secondary};
