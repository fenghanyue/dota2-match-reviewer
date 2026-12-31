'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-status-visibility': {
    synthetic({check, ev}) {
      const m = 'modifier_shadow_demon_shadow_poison';
      const f = check({
        heroNames: ['dragon_knight'],
        teams: [2],
        events: [
          ev('dragon_knight', 1, 'add', 'rubick', m, 1, 10, 15),
          ev('dragon_knight', 1, 'stack_event', 'rubick', m, 1, 10, 15),
          ev('dragon_knight', 7, 'stack_event', 'rubick', m, 2, 10, 5),
          ev('dragon_knight', 12, 'remove', null, m, 0, 10, 5)
        ]
      });
      assert.match(f('dragon_knight', 8), /rubick.*暗影剧毒.*<em>2<\/em>/);
      assert.doesNotMatch(f('dragon_knight', 8, 'dire'), /<em>2<\/em>/);
      assert.doesNotMatch(f('dragon_knight', 11.5, 'dire'), /暗影剧毒/);
      assert.match(f('dragon_knight', 11.5, 'rad'), /暗影剧毒/);
      assert.equal(f('dragon_knight', 12), '');
    },
    replay({d}) {
      assert.match(d('dragon_knight', 91), /statusIcon bad.*暗影剧毒.*<em>4<\/em>/);
      assert.doesNotMatch(d('dragon_knight', 101), /暗影剧毒/);
    }
  },
  'test-review': {
    replay({ticks, events}) {
      for (const tick of [42460, 87062]) assert.ok(ticks(events('kill', 8)).includes(tick), 'Shadow Demon credit');
    }
  }
};
