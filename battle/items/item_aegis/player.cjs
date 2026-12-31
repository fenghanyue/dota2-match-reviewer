'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-review': {
    legacy({ticks}) {
      assert.deepEqual(ticks({filter: 'shield'}), []);
    },
    replay({data, ticks, events, review, old, kills, deaths, legacy, shields}) {
      assert.deepEqual(ticks(shields), [62782, 86446]);
      assert.deepEqual(ticks(review.filterEvents(legacy, {filter: 'shield'})), ticks(shields));
      assert.deepEqual(ticks(events('shield', 4)), [62782]);
      assert.deepEqual(ticks(events('shield', 2)), [86446]);
      if (Array.isArray(data.objectives)) {
        assert.deepEqual(ticks(events('aegis')), [62610, 85532]);
        assert.deepEqual(ticks(events('aegis', 4)), [62610]);
      }
      assert.deepEqual(
        Array.from(review.filterEvents(old, {filter: 'aegis'}), e => e.actor),
        [4, 2]
      );
      for (const tick of ticks(shields)) assert.ok(!ticks(kills).includes(tick) && !ticks(deaths).includes(tick));
    }
  },
  'test-report': {
    objective({s}) {
      const filter = 'aegis',
        h = 4,
        t = 1855.667;
      s.click('filter:' + filter);
      assert.ok(s.html().includes('共 2 条'));
      s.click('event:0');
      assert.equal(s.query().get('filter'), filter);
      assert.equal(s.query().get('h'), String(h));
      assert.equal(s.query().get('t'), String(t));
    }
  },
  'test-replay-controls': {
    deaths({real}) {
      assert.equal(real.read('playlist.some(e=>e.aegis)'), false);
    }
  },
  'test-mobile-layout': {
    objective({find, visible}) {
      const key = 'aegis';
      find('[data-a="filter:' + key + '"]').click();
      if (find('.evt')) visible('.evt');
    }
  }
};
