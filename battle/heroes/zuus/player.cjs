'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-art': {
    legacy({old}) {
      assert.equal(old.name('npc_dota_hero_zeus'), '宙斯');
    }
  },
  'test-breakdown': {
    credited({death, data}) {
      const part = '1,375';
      assert.ok(death.includes(part), part + ' not in death sheet');
      if (Array.isArray(data.extraDamage)) {
        const row = /class="bdName">宙斯<\/span>(?:(?!class="bdName")[\s\S])*?<b class="num">1,375<\/b>/;
        assert.match(death, row);
        assert.doesNotMatch(death.replaceAll(part, '0'), row);
      }
    },
    recap({recap}) {
      assert.match(recap, /眩晕 · 雷击/);
    },
    replay({death}) {
      assert.ok(death.includes('眩晕 · 雷击'));
    }
  }
};
