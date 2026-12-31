'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-art': {
    glyphs({actual, distinct}) {
      {
        const mod = 'roshan_revengeroar',
          glyph = 'roshanRoar';
        const html = actual.statusArtwork('modifier_' + mod, null, true);
        assert.ok(html.includes('data-symbol="' + glyph + '"'), mod);
        distinct(html, mod);
      }
      {
        const mod = 'roshan_revengeroar_disarm',
          glyph = 'roshanDisarm';
        const html = actual.statusArtwork('modifier_' + mod, null, true);
        assert.ok(html.includes('data-symbol="' + glyph + '"'), mod);
        distinct(html, mod);
      }
    }
  }
};
