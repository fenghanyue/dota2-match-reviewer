'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-art': {
    runes({actual}) {
      const runeIcons = {
        arcane: 'arcane',
        doubledamage: 'doubledamage',
        haste: 'haste',
        invis: 'invis',
        regen: 'regen'
      };
      for (const [mod, key] of Object.entries(runeIcons)) {
        assert.match(actual.statusArtwork('modifier_rune_' + mod, null, true), new RegExp('spell-rune_' + key + '\\.webp'));
      }
    },
    glyphs({actual, distinct}) {
      {
        const mod = 'rune_shield',
          glyph = 'runeShield';
        const html = actual.statusArtwork('modifier_' + mod, null, true);
        assert.ok(html.includes('data-symbol="' + glyph + '"'), mod);
        distinct(html, mod);
      }
    }
  }
};
