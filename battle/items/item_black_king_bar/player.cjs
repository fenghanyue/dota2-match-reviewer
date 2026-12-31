'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-replay-controls': {
    timing({unit}) {
      assert.match(unit(), /<em>57<\/em>/);
    },
    gearJump({gear}) {
      assert.equal(gear.read('seekTime'), 10, 'gear jump uses the observed main-slot time');
    },
    lastSeen({node}) {
      assert.doesNotMatch(node('#roster').innerHTML, /black_king_bar/);
    },
    card({node}) {
      assert.doesNotMatch(node('#card').innerHTML, /black_king_bar/);
    },
    omniscient({node}) {
      assert.match(node('#card').innerHTML, /black_king_bar/);
    },
    entry({gear}) {
      assert.match(gear.node('#jump').innerHTML, /重看出装/);
    },
    hiddenEntry({gear}) {
      assert.doesNotMatch(gear.node('#jump').innerHTML, /重看出装|00:10/);
      assert.equal(gear.node('#skip').innerHTML, '');
    },
    frozen({unit}) {
      assert.doesNotMatch(unit(), /black_king_bar/);
    },
    observer({unit}) {
      assert.match(unit(), /item-black_king_bar/);
    },
    reappearance({unit}) {
      assert.match(unit(), /item-black_king_bar/);
    }
  },
  'test-replay-cooldown': {
    synthetic({html, has}) {
      assert(has(html, 'black_king_bar', '24.5'), 'black_king_bar');
    }
  }
};
