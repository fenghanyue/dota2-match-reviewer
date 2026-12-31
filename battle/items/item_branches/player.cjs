'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-replay-backpack': {
    before({pack}) {
      assert.match(pack, /item-branches\.png/);
    },
    previous({backpack, render}) {
      assert.match(backpack(render('dire', 0)), /item-branches\.png/);
    }
  }
};
