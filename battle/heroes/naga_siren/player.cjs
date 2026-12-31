'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-talents': {
    labels({tree}) {
      assert.equal(tree('naga_siren')[0][2].name, '+125 捕捞速度');
    }
  }
};
