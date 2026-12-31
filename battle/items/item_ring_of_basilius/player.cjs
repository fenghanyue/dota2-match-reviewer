'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-status-visibility': {
    imported({d}) {
      assert.match(d('doom_bringer', 912), /王者之戒光环/);
    }
  }
};
