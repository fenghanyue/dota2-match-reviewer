'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-art': {
    equipment({actual}) {
      assert.doesNotMatch(actual.neutralIcons([null, 'enhancement_alert'], true), /空栏位/);
    }
  }
};
