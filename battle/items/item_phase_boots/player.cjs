'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-status-visibility': {
    imported({d}) {
      assert.match(d('doom_bringer', 918), /相位移动/);
    }
  }
};
