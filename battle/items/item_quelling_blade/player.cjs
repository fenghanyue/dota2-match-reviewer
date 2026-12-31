'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-replay-cooldown': {
    constructed({open, has}) {
      const row = tenths => {
        const hero = [8000, 8000, 1, 1, 1, 1, 1, 15, [null, 'quelling_blade'], []];
        hero[21] = tenths ? [[1, tenths]] : [];
        return hero;
      };
      const render = open({
        id: 'quelling',
        duration: 1,
        heroNames: ['legion_commander'],
        teams: [2],
        frames: [
          [0, 0, [row(5)], []],
          [5, 0.167, [row(4)], []],
          [20, 0.667, [row(0)], []]
        ]
      });
      assert(has(render('all', 0), 'quelling_blade', '0.5'));
      assert(has(render('rad', 0.167), 'quelling_blade', '0.4'));
      assert(!has(render('all', 0.167), 'quelling_blade', '0.5'));
      assert.doesNotMatch(render('dire', 0.167), /<em>/);
      assert.doesNotMatch(render('all', 0.667), /<em>/);
      assert(has(render('all', 0.167), 'quelling_blade', '0.4'));
    },
    recording({recording, select, has, render}) {
      if (String(recording.id) !== '9165034472') return;
      select(6);
      assert(has(render('all', 0), 'quelling_blade', '0.5'));
      assert(has(render('all', 0.167), 'quelling_blade', '0.4'));
      assert.doesNotMatch(render(recording.teams[6] === 2 ? 'dire' : 'rad', 0.167), /<em>/);
      assert(!has(render('all', 0.667), 'quelling_blade', '0.4'));
      assert(has(render('all', 0.167), 'quelling_blade', '0.4'));
    }
  }
};
