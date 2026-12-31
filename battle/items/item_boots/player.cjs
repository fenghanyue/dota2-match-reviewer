'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-inventory-slots': {
    labels({mixed}) {
      assert.match(mixed, /data-label="速度之靴"[\s\S]*data-label="魔杖"[\s\S]*data-label="new unknown item"/);
    }
  },
  'test-equipment': {
    purchases({test, E}) {
      assert.equal(test[2].main, 20);
      assert.equal(test[5].main, null); // second pair of boots cannot inherit first delivery
      assert.equal(E.arrange(test, 0.05, true)[0].cover.k, 'boots');
    }
  },
  'test-replay-controls': {
    noObservation({unit}) {
      assert.doesNotMatch(unit(), /item-boots|已生效|<b>2<\/b>/);
    },
    lastSeen({node}) {
      assert.match(node('#roster').innerHTML, /item-boots/);
    },
    card({node}) {
      assert.match(node('#card').innerHTML, /item-boots/);
    }
  },
  'test-replay-backpack': {
    after({pack}) {
      assert.match(pack, /item-boots\.png/);
    }
  }
};
