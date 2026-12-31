'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-replay-cooldown': {
    constructed({open, has}) {
      const row = time => {
        const hero = [8000, 8000, 1, 1, 1, 1, 1, 15, ['blood_grenade'], []];
        hero[21] = time === 0 ? [] : [[0, 100]];
        return hero;
      };
      const render = open({
        id: 'grenade',
        duration: 1,
        heroNames: ['zuus'],
        teams: [3],
        frames: [
          [0, 0, [row(0)], []],
          [12, 0.4, [row(1)], []]
        ]
      });
      assert(!has(render('all', 0.399), 'blood_grenade', '10.0'));
      assert(has(render('all', 0.4), 'blood_grenade', '10.0'));
      assert(!has(render('all', 0.4), 'blood_grenade', '10.1'));
      assert.doesNotMatch(render('rad', 0.4), /<em>/);
      assert(has(render('dire', 0.4), 'blood_grenade', '10.0'));
      assert(!has(render('all', 0), 'blood_grenade', '10.0'));
    },
    recording({recording, select, has, render}) {
      if (String(recording.id) !== '9165034472') return;
      select(9);
      assert(!has(render('all', 5.333), 'blood_grenade', '10.0'));
      assert(has(render('all', 5.667), 'blood_grenade', '10.0'));
      assert.doesNotMatch(render(recording.teams[9] === 2 ? 'dire' : 'rad', 5.667), /<em>/);
      assert(!has(render('all', 5.333), 'blood_grenade', '10.0'));
    }
  }
};
