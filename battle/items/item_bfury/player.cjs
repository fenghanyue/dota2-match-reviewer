'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-equipment': {
    replay({roster}) {
      assert.equal(roster[2].find(r => r.k === 'bfury').t, 731.3);
      assert.equal(roster[5].find(r => r.k === 'bfury').t, 678.267);
    }
  }
};
