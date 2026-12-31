'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-art': {
    equipment({actual}) {
      const gear = 'pogo_stick',
        affix = 'enhancement_alert';
      const html = actual.neutralIcons([gear, affix], true);
      assert.match(html, new RegExp('item-' + gear + '\\.webp'));
      assert.match(html, new RegExp('item-' + affix + '\\.webp'));
      assert.equal((html.match(/<button /g) || []).length, 2);
      assert.match(html, /data-label="附魔：警觉"/);
    }
  },
  'test-gear-row': {
    badges({old}) {
      assert.match(old.gear, /class="neutral-inline".*item-pogo_stick.*item-enhancement_alert/);
    }
  },
  'test-replay-cooldown': {
    synthetic({html, has}) {
      assert(has(html, 'pogo_stick', '34.1'), 'pogo_stick');
    }
  }
};
