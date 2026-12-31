'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-status-visibility': {
    imported({d}) {
      assert.match(d('doom_bringer', 912), /诡计之雾/);
      assert.doesNotMatch(d('doom_bringer', 912, 'dire'), /诡计之雾/);
      assert.doesNotMatch(d('doom_bringer', 912.5), /诡计之雾/);
    }
  },
  'test-report': {
    support({s}) {
      assert.match(s.html(), /开雾 2/);
    }
  }
};
