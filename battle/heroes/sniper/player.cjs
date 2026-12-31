'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-breakdown': {
    credited({death, data}) {
      const part = '104';
      assert.ok(death.includes(part), part + ' not in death sheet');
      if (Array.isArray(data.extraDamage)) {
        const row = /class="bdName">狙击手<\/span>(?:(?!class="bdName")[\s\S])*?<b class="num">104<\/b>/;
        assert.match(death, row);
        assert.doesNotMatch(death.replaceAll(part, '0'), row);
      }
    }
  },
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
