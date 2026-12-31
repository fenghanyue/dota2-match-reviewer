'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-art': {
    glyphs({actual, distinct}) {
      {
        const mod = 'ice_shaman_incendiary_bomb',
          glyph = 'iceBomb';
        const html = actual.statusArtwork('modifier_' + mod, null, true);
        assert.ok(html.includes('data-symbol="' + glyph + '"'), mod);
        distinct(html, mod);
      }
    }
  }
};
