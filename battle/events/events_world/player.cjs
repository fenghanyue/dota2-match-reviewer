'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-art': {
    equipment({actual}) {
      assert.equal(actual.name('npc_dota_roshan'), '肉山');
    }
  },
  'test-review': {
    replay({data, ticks, events, review, old}) {
      if (Array.isArray(data.objectives)) {
        assert.deepEqual(ticks(events('roshan')), [62252, 85462]);
        assert.deepEqual(ticks(events('roshan', 2)), [62252]);
      }
      assert.equal(review.filterEvents(old, {filter: 'roshan'}).length, 0);
    }
  },
  'test-breakdown': {
    recap({recap}) {
      assert.match(recap, /小兵/);
    },
    replay({death, data}) {
      if (Array.isArray(data.extraDamage)) {
        assert.match(death, /肉山/);
      }
    }
  },
  'test-report': {
    objective({s}) {
      const filter = 'roshan',
        h = 2,
        t = 1843.7;
      s.click('filter:' + filter);
      assert.ok(s.html().includes('共 2 条'));
      s.click('event:0');
      assert.equal(s.query().get('filter'), filter);
      assert.equal(s.query().get('h'), String(h));
      assert.equal(s.query().get('t'), String(t));
    }
  },
  'test-mobile-layout': {
    objective({find, visible}) {
      const key = 'roshan';
      find('[data-a="filter:' + key + '"]').click();
      if (find('.evt')) visible('.evt');
    }
  }
};
