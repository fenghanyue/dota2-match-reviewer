'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-gear-row': {
    badges({old, lamp, render, sample}) {
      assert.match(old.gear, lamp('shard', 'off'));
      assert.match(render({...sample(), permanentBuffs: undefined}).gear, lamp('shard', 'unknown'));
    },
    replay({report, lamp}) {
      assert.equal((report.gear.match(lamp('shard', 'on')) || []).length, 4);
    },
    consumed({consumed, lamp}) {
      assert.match(consumed.gear, lamp('shard', 'on'));
    }
  },
  'test-report': {
    badges({decorated}) {
      const label = '魔晶';
      assert.ok(decorated.html().includes(label), label);
    },
    permanent({s}) {
      assert.equal((s.html().match(/class="aghLight on" data-kind="shard"/g) || []).length, 4);
    }
  },
  'test-replay-controls': {
    frozen({unit}) {
      assert.doesNotMatch(unit(), /魔晶已生效/);
    },
    observer({unit}) {
      assert.match(unit(), /魔晶已生效/);
    },
    rewind({unit}) {
      assert.doesNotMatch(unit(), /魔晶已生效/);
    },
    reappearance({unit}) {
      assert.match(unit(), /魔晶已生效/);
    }
  }
};
