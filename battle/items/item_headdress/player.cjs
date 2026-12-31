'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-status-visibility': {
    imported({d}) {
      assert.match(d('doom_bringer', 912), /恢复头巾光环/);
      assert.doesNotMatch(d('doom_bringer', 912, 'dire'), /恢复头巾光环/);
    }
  }
};
