'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-report': {
    badges({decorated}) {
      const label = '窃取智力 +21';
      assert.ok(decorated.html().includes(label), label);
    }
  }
};
