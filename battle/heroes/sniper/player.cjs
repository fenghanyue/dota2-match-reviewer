'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-replay-controls': {
    sheet({node}) {
      assert.doesNotMatch(node('#sheet').innerHTML, /assassinate/);
    },
    hiddenCooldown({gear}) {
      assert.match(gear.node('#card').innerHTML, /sniper_assassinate/);
      assert.doesNotMatch(gear.node('#card').innerHTML, /33\.1|冷却/);
    },
    cooldown({gear}) {
      assert.match(gear.node('#card').innerHTML, /冷却 33\.1/);
    }
  }
};
