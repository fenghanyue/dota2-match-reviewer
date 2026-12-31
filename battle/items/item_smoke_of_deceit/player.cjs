'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-replay-cooldown': {
    constructed({open, has}) {
      const row = tenths => {
        const hero = [
          8000,
          8000,
          1,
          1,
          1,
          1,
          1,
          15,
          [null, null, null, null, null, null, 'smoke_of_deceit', null, null],
          []
        ];
        hero[21] = tenths ? [[6, tenths]] : [];
        return hero;
      };
      const render = open({
        id: 'smoke',
        duration: 1,
        heroNames: ['techies'],
        teams: [3],
        frames: [
          [0, 0, [row(0)], []],
          [15, 0.5, [row(20)], []],
          [30, 1, [row(17)], []]
        ]
      });
      assert.doesNotMatch(render('all', 0), /<em>/);
      assert(has(render('all', 0.5), 'smoke_of_deceit', '2.0'));
      assert.doesNotMatch(render('rad', 0.5), /<em>/);
      assert(has(render('dire', 1), 'smoke_of_deceit', '1.7'));
      assert(!has(render('all', 1), 'smoke_of_deceit', '2.0'));
      assert(has(render('all', 0.5), 'smoke_of_deceit', '2.0'));
    },
    recording({recording, select, has, render}) {
      if (String(recording.id) !== '9165034472') return;
      select(3);
      assert(!has(render('all', 1675.667), 'smoke_of_deceit', '2.0'));
      assert(has(render('all', 1676.167), 'smoke_of_deceit', '2.0'));
      assert(has(render('all', 1676.667), 'smoke_of_deceit', '1.7'));
      assert.doesNotMatch(render(recording.teams[3] === 2 ? 'dire' : 'rad', 1676.667), /<em>/);
      assert(has(render('all', 1680.167), 'smoke_of_deceit', '0.1'));
      assert(!has(render('all', 1680.667), 'smoke_of_deceit', '0.1'));
      assert(has(render('all', 1676.167), 'smoke_of_deceit', '2.0'));
    }
  },
  'test-status-visibility': {
    imported({d}) {
      assert.match(d('doom_bringer', 912), /诡计之雾/);
      assert.doesNotMatch(d('doom_bringer', 912, 'dire'), /诡计之雾/);
      assert.doesNotMatch(d('doom_bringer', 912.5), /诡计之雾/);
    }
  },
  'test-report': {
    support({s}) {
      assert.match(s.html(), /开雾 2/);
    }
  }
};
