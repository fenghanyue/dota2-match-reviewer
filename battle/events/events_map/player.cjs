'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-review': {
    legacy({ticks}) {
      assert.deepEqual(ticks({filter: 'all'}), [2, 4, 5, 7]);
      assert.deepEqual(ticks({filter: 'death', focus: 0}), [7]);
      assert.deepEqual(ticks({filter: 'kill', focus: 0}), [2]);
      assert.deepEqual(ticks({filter: 'all', windowAt: 0}), [2, 4]);
    },
    milestones({rows, r, d}) {
      assert.deepEqual(rows({filter: 'buyback'}), ['buyback-60-0']);
      assert.deepEqual(rows({filter: 'all'}), ['30-0', 'buyback-60-0', '90-1', '90-2']);
      assert.deepEqual(rows({focus: 0, opponent: 1}), ['30-0', '90-1']);
      assert.deepEqual(rows({filter: 'kill', focus: 0, opponent: 1}), ['90-1']);
      assert.deepEqual(rows({filter: 'death', focus: 0, opponent: 1}), ['30-0']);
      assert.deepEqual(rows({filter: 'kill', focus: 0, opponent: -1}), ['90-1', '90-2']);
      assert.equal(r.events(d).length, 6);
      for (const e of r.events(d).filter(e => e[2] !== 'death')) {
        assert.equal(e.target, 0);
        assert.equal(e.credit, -1);
        assert.equal(e.actor, -1);
      }
    },
    replay({data, ticks, events, review, kills, deaths, buybacks, legacy}) {
      assert.equal(kills.length, 98);
      assert.equal(deaths.length, 99);
      assert.equal(review.filterEvents(legacy, {filter: 'death'}).length, 99);
      assert.deepEqual(
        Array.from(buybacks, e => e.target),
        [9, 6, 0, 8, 1]
      );
      assert.deepEqual(ticks(review.filterEvents(data, {filter: 'kill', focus: 5, opponent: 2})), [62416, 68224, 81276]);
      for (let slot = 0; slot < data.heroNames.length; slot++) {
        const name = data.heroNames[slot];
        const byKiller = events('kill', slot);
        const byVictim = events('death', slot);
        assert.equal(byKiller.length, data.summary[slot][1], name + ' kill count');
        assert.equal(byVictim.length, data.summary[slot][2], name + ' death count');
        assert.ok(byKiller.every(event => event.credit === slot));
        if (data.killsByOpponent)
          data.heroNames.forEach((_, opponent) => {
            const duel = review.filterEvents(data, {filter: 'kill', focus: slot, opponent});
            assert.equal(duel.length, data.killsByOpponent[slot][opponent], name + ' vs ' + data.heroNames[opponent]);
          });
        assert.ok(byVictim.every(event => event[4] === name));
      }
      assert.ok(ticks(deaths).includes(22516) && !ticks(kills).includes(22516), 'neutral creep death');
    }
  },
  'test-report': {
    matchups({s, sheet}) {
      s.click('profile:2:3');
      assert.match(sheet(), /次数取自赛后结算/);
      s.click('duel:2:5');
      s.click('filter:death');
      assert.equal((s.html().match(/data-a="event:/g) || []).length, 3);
      s.click('recap:0');
      assert.match(sheet(), /2,625/);
      s.click('resetEvents');
      s.click('filter:buyback');
      assert.match(s.html(), /共 5 条/);
    }
  }
};
