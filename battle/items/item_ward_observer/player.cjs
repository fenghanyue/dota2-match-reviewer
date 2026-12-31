'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-equipment': {
    hidden({items}) {
      assert.ok(!items.some(r => r.k === 'ward_observer'));
    }
  }
};
