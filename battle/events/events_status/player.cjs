'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-status-stacks': {
    synthetic({load, e}) {
      const j = 'juggernaut';
      const remain = load({
        heroNames: [j],
        teams: [2],
        events: [
          e(1, 'modifier_add', 'faceless_void', j, 'modifier_faceless_void_time_dilation_slow', 1, 6),
          e(2, 'modifier_stack_event', 'faceless_void', j, 'modifier_faceless_void_time_dilation_slow', 2, 6),
          e(3, 'modifier_remove', 'faceless_void', j, 'modifier_faceless_void_time_dilation_slow', 2, 6),
          e(4, 'modifier_add', 'beastmaster', j, 'modifier_stunned', 1, 3),
          e(5, 'modifier_remove', 'beastmaster', j, 'modifier_stunned', 1, 3),
          e(6, 'modifier_add', 'beastmaster', j, 'modifier_stunned', 1, -1),
          e(7, 'modifier_remove', 'beastmaster', j, 'modifier_stunned', 1, -1)
        ]
      });
      assert.match(remain(j, 4.5), /剩余 2\.5 秒/);
      assert.doesNotMatch(remain(j, 6.5), /剩余/); // missing initial duration is not inferred
    }
  },
  'test-art': {
    glyphs({actual, distinct}) {
      {
        const mod = 'stunned',
          glyph = 'stun';
        const html = actual.statusArtwork('modifier_' + mod, null, true);
        assert.ok(html.includes('data-symbol="' + glyph + '"'), mod);
        distinct(html, mod);
      }
      {
        const mod = 'bashed',
          glyph = 'bash';
        const html = actual.statusArtwork('modifier_' + mod, null, true);
        assert.ok(html.includes('data-symbol="' + glyph + '"'), mod);
        distinct(html, mod);
      }
      {
        const mod = 'rooted',
          glyph = 'root';
        const html = actual.statusArtwork('modifier_' + mod, null, true);
        assert.ok(html.includes('data-symbol="' + glyph + '"'), mod);
        distinct(html, mod);
      }
      {
        const mod = 'teleporting',
          glyph = 'teleport';
        const html = actual.statusArtwork('modifier_' + mod, null, true);
        assert.ok(html.includes('data-symbol="' + glyph + '"'), mod);
        distinct(html, mod);
      }
      {
        const mod = 'invisible',
          glyph = 'cloak';
        const html = actual.statusArtwork('modifier_' + mod, null, true);
        assert.ok(html.includes('data-symbol="' + glyph + '"'), mod);
        distinct(html, mod);
      }
      {
        const mod = 'knockback',
          glyph = 'knockback';
        const html = actual.statusArtwork('modifier_' + mod, null, true);
        assert.ok(html.includes('data-symbol="' + glyph + '"'), mod);
        distinct(html, mod);
      }
      {
        const mod = 'eul_cyclone',
          glyph = 'cyclone';
        const html = actual.statusArtwork('modifier_' + mod, null, true);
        assert.ok(html.includes('data-symbol="' + glyph + '"'), mod);
        distinct(html, mod);
      }
      {
        const mod = 'break',
          glyph = 'break';
        const html = actual.statusArtwork('modifier_' + mod, null, true);
        assert.ok(html.includes('data-symbol="' + glyph + '"'), mod);
        distinct(html, mod);
      }
      {
        const mod = 'ghost_state',
          glyph = 'ethereal';
        const html = actual.statusArtwork('modifier_' + mod, null, true);
        assert.ok(html.includes('data-symbol="' + glyph + '"'), mod);
        distinct(html, mod);
      }
    }
  }
};
