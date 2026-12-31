'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-inventory-slots': {
    labels({render}) {
      assert.doesNotMatch(render(['magic_wand', null]), /速度之靴/);
    }
  },
  'test-replay-controls': {
    frozen({unit}) {
      assert.match(unit(), /item-magic_wand/);
    }
  }
};
