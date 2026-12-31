'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-art': {
    glyphs({actual, distinct}) {
      {
        const mod = 'frogmen_arm_of_the_deep_stun',
          glyph = 'frog';
        const html = actual.statusArtwork('modifier_' + mod, null, true);
        assert.ok(html.includes('data-symbol="' + glyph + '"'), mod);
        distinct(html, mod);
      }
    }
  }
};
