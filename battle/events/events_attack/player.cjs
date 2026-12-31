'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-breakdown': {
    pregame({pregame}) {
      assert.match(pregame.render(), /普通攻击/);
      assert.doesNotMatch(pregame.render(), /召唤单位/);
    },
    source({received}) {
      assert.ok(received.includes('普通攻击'));
    }
  }
};
