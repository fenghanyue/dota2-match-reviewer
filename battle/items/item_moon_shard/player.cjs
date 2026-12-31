'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-report': {
    badges({decorated}) {
      const label = '已消耗银月之晶';
      assert.ok(decorated.html().includes(label), label);
    }
  }
};
