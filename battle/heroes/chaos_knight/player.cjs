'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-skills': {
    visible({Replay, names, row}) {
      assert.deepEqual(names([row('chaos_knight_armageddon', 1, 2)]), ['chaos_knight_armageddon']);
      assert.match(Replay.img('spell', 'chaos_knight_armageddon'), /missing-art.*天劫前进/);
    }
  },
  'test-art': {
    official({actual}) {
      assert.match(actual.img('spell', 'chaos_knight_armageddon'), /skill-rush-art.*天劫前进.*skill-rush-symbol/);
    }
  }
};
