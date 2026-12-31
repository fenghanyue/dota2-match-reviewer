'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-art': {
    official({actual}) {
      const mod = 'bashed',
        skill = 'roshan_bash';
      const official = actual.statusArtwork('modifier_' + mod, skill, false);
      assert.ok(official.includes('spell-' + skill + '.webp'), skill);
      assert.doesNotMatch(official, /data-symbol/);
    }
  }
};
