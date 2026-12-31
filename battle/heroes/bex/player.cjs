'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-art': {
    aliases({art}) {
      assert.equal(art.key('npc_dota_hero_bex'), 'bex');
      assert.equal(art.name('bex_and_bogg'), '贝格至友');
      assert.equal(art.asset('hero', 'bex'), 'assets/hero-bex.png');
      assert.match(art.img('hero', 'bex'), /src="assets\/hero-bex.png".*onerror/);
      assert.match(
        art.minimapIcon('bex_and_bogg'),
        /src="assets\/minimap\/bex\.png".*data-portrait="assets\/hero-bex\.png"/
      );
    }
  }
};
