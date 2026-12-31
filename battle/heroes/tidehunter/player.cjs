'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-status-stacks': {
    art: {tidehunter_leviathans_catch: 'assets/catalog/spell-tidehunter_leviathans_catch.webp'},
    synthetic({load, e}) {
      const tide = 'tidehunter',
        catchKey = 'modifier_tidehunter_leviathans_catch_counter';
      const fish = load({
        heroNames: [tide],
        teams: [2],
        events: [
          e(1, 'modifier_add', tide, tide, catchKey, 0),
          e(2, 'modifier_stack_event', tide, tide, catchKey, 1),
          e(3, 'death', 'slark', tide, null, 0),
          e(4, 'modifier_stack_event', tide, tide, catchKey, 3)
        ]
      });
      assert.equal(fish(tide, 1), '');
      assert.match(fish(tide, 3.5), /利维坦的渔获.*spell-tidehunter_leviathans_catch\.webp.*<em>1<\/em>/);
      assert.match(fish(tide, 4), /<em>3<\/em>/);
      assert.equal(fish(tide, 4, 'dire'), '');
    },
    imported({imported}) {
      const tide = 'tidehunter';
      assert.match(imported(tide, 1566.3), /利维坦的渔获.*<em>14<\/em>/);
      assert.match(imported(tide, 1598), /利维坦的渔获.*<em>15<\/em>/);
      assert.match(imported(tide, 1566.3), /利维坦的渔获.*<em>14<\/em>/);
      console.log('Imported replay 9165234123: verified Tidehunter 14 → 15 at 26:38 → 14 on reverse seek.');
    }
  }
};
