'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-talents': {
    labels({tree}) {
      assert.equal(tree('razor')[2][1].name, '-0.1秒 风暴之眼打击间隔');
    }
  }
};
