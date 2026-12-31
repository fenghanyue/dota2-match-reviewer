'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-art': {
    aliases({art}) {
      assert.equal(art.item('item_old_boots'), '奥术鞋');
    }
  }
};
