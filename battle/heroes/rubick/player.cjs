'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-skills': {
    visible({Replay, row}) {
      const extra = [
        row('rubick_telekinesis'),
        row('rubick_fade_bolt'),
        row('rubick_arcane_supremacy'),
        row('rubick_spell_steal'),
        row('rubick_empty2'),
        row('earthshaker_fissure', 4, 7.5),
        row('shredder_chakram', 2, 0),
        row('shredder_return_chakram', 2, 0),
        row('rubick_curiosity'),
        null
      ];
      const visible = Replay.cooldownSlots(extra);
      assert.equal(visible.length, 7);
      assert.deepEqual(visible.at(-3), extra[5]); // keep Rubick's stolen Fissure's own cooldown.
      assert.equal(visible.at(-1)[0], 'shredder_return_chakram');
    }
  }
};
