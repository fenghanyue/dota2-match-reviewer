'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-art': {
    equipment({actual}) {
      assert.match(actual.img('item', 'recipe_bloodslinger'), /图纸（血腥投带）.*item-recipe\.webp/s);
    }
  }
};
