'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-report': {
    badges({decorated}) {
      const label = '腐肉堆积 12 层 · 力量 +36';
      assert.ok(decorated.html().includes(label), label);
    },
    async strength({setup, roster, query}) {
      const noTalent = await setup({...roster, skillUpgrades: roster.skillUpgrades.slice(0, 1)}, query);
      noTalent.click('board:0');
      assert.match(noTalent.html(), /力量 \+24/);
      const unverified = await setup({...roster, mapBuild: 'unknown'}, query);
      unverified.click('board:0');
      assert.match(unverified.html(), /腐肉堆积 12 层/);
      assert.doesNotMatch(unverified.html(), /力量 \+/);
    }
  }
};
