'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-art': {
    equipment({actual}) {
      const gear = 'gunpowder_gauntlets',
        affix = 'enhancement_alert';
      const html = actual.neutralIcons([gear, affix], true);
      assert.match(html, new RegExp('item-' + gear + '\\.webp'));
      assert.match(html, new RegExp('item-' + affix + '\\.webp'));
      assert.equal((html.match(/<button /g) || []).length, 2);
      assert.match(html, /data-label="附魔：警觉"/);
    }
  }
};
