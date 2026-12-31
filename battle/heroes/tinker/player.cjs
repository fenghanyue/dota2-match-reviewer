'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-talents': {
    labels({tree}) {
      assert.equal(tree('tinker')[2][1].name, '-0.5秒 基恩载具持续施法');
    }
  }
};
