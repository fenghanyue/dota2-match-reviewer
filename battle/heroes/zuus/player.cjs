'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-art': {
    legacy({old}) {
      assert.equal(old.name('npc_dota_hero_zeus'), '宙斯');
    }
  },
  'test-breakdown': {
    recap({recap}) {
      assert.match(recap, /眩晕 · 雷击/);
    },
    replay({death}) {
      assert.ok(death.includes('眩晕 · 雷击'));
    }
  }
};
