'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-status-visibility': {
    imported({d}) {
      assert.match(d('doom_bringer', 913), /焦土/);
    }
  },
  'test-stun-sources': {
    spells: {doom_bringer_infernal_blade: '阎刃'},
    replay({replay, inspect, names}) {
      const [actor, control, skill, n] = ['doom_bringer', 'modifier_bashed', 'doom_bringer_infernal_blade', 28];
      const events = replay.events.filter(e => e[2] === 'modifier_add' && e[3] === actor && e[5] === control);
      assert.equal(events.length, n);
      assert.ok(events.every(e => e[9] === skill));
      assert.match(inspect(events[0][4], events[0][1] + 0.05), new RegExp(names[skill]));
    }
  },
  'test-skills': {
    visible({names, row}) {
      assert.deepEqual(
        names([
          row('doom_bringer_devour'),
          row('doom_bringer_empty1'),
          row('doom_bringer_empty2'),
          row('doom_bringer_lvl_pain'),
          row('centaur_khan_war_stomp'),
          row('doom_bringer_doom')
        ]),
        ['doom_bringer_devour', 'centaur_khan_war_stomp', 'doom_bringer_doom']
      );
    }
  }
};
