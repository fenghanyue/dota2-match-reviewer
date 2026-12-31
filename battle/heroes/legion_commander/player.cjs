'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-status-visibility': {
    replay({d, fx}) {
      const buff = fx.events.find(
        e => e[2] === 'modifier_add' && e[5] === 'modifier_legion_commander_press_the_attack' && e[1] > 0.1
      );
      assert.match(d(buff[4], buff[1] + 0.06), /statusIcon good.*强攻/);
      console.log('Verified replay buff:', buff.slice(0, 8));
    }
  },
  'test-gear-row': {
    consumed({consumed}) {
      assert.equal((consumed.gear.match(/class="permanent"/g) || []).length, 1);
    }
  },
  'test-report': {
    badges({decorated}) {
      const label = '决斗攻击力 +80';
      assert.ok(decorated.html().includes(label), label);
    },
    permanent({s}) {
      assert.ok(s.html().includes('决斗攻击力 +290'));
    }
  }
};
