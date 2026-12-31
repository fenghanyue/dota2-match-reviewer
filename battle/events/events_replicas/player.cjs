'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-breakdown': {
    source({received}) {
      assert.ok(received.includes('幻象'));
    }
  }
};
