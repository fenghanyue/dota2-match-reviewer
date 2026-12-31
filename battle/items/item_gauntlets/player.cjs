'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-equipment': {
    purchases({test}) {
      assert.equal(test[0].t, -5);
      assert.equal(test[0].main, 0);
    }
  }
};
