'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-mobile-layout': {
    alias({find, check, search}) {
      const term = '羊刀',
        key = 'sheepstick';
      search.value = term;
      search.dispatchEvent(new Event('input'));
      check(
        !find('[data-choice="item_' + key + '"]').hidden && find('[data-choice="item_blink"]').hidden,
        'item alias ' + term
      );
    }
  }
};
