'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-talents': {
    labels({tree}) {
      assert.equal(tree('antimage')[1][2].name, '+9%/18% 绝人之路最低/最高减速');
    }
  }
};
