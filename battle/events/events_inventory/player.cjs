'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-review': {
    milestones({rows}) {
      assert.deepEqual(rows({filter: 'gear'}), ['gear-30-0-blink', 'gear-90-0-dust']);
      assert.deepEqual(rows({filter: 'gear', focus: 1}), []);
    },
    replay({all, gear}) {
      assert.ok(!all.some(e => e[2] === 'gear'));
      assert.equal(gear.length, new Set(Array.from(gear, e => e.target + ':' + e[5])).size);
    }
  },
  'test-gear-row': {
    pair({Replay, lamp}) {
      // Both pages use the same two glyphs. Missing observations must not look like
      // known inactive upgrades, including when only one track was recorded.
      const pair = Replay.aghPair('active', 'none');
      assert.match(pair, lamp('scepter', 'on'));
      assert.match(pair, lamp('shard', 'off'));
      assert.equal((pair.match(/<svg /g) || []).length, 2);
      assert.match(Replay.aghPair(null, 'active'), lamp('scepter', 'unknown'));
      assert.match(Replay.aghPair(), /神杖和魔晶状态未知/);
      assert.doesNotMatch(Replay.aghPair(), /aghLight off/);
    }
  },
  'test-equipment': {
    hidden({items}) {
      assert.ok(!items.some(r => r.k.startsWith('recipe_')));
    }
  },
  'test-report': {
    milestones({s}) {
      s.click('filter:gear');
      assert.match(s.html(), /共 181 条/);
    }
  },
  'test-replay-controls': {
    legacy({legacy}) {
      assert.match(legacy.node('#roster').innerHTML, /神杖和魔晶状态未知/);
      assert.doesNotMatch(legacy.node('#roster').innerHTML, /神杖已生效|魔晶已生效/);
    }
  }
};
