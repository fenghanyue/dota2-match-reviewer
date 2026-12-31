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
    recording({recording, select, has, render}) {
      if (String(recording.id) !== '9165034472') return;
      select(0);
      assert(!has(render('all', 619.667), 'pogo_stick', '14.8'));
      assert(has(render('all', 620.167), 'pogo_stick', '14.8'));
      assert(has(render('all', 620.667), 'pogo_stick', '14.3'));
      assert.doesNotMatch(render(recording.teams[0] === 2 ? 'dire' : 'rad', 620.667), /<em>/);
      assert(has(render('all', 634.8), 'pogo_stick', '0.2'));
      assert(!has(render('all', 635.167), 'pogo_stick', '0.2'));
      assert(has(render('all', 620.167), 'pogo_stick', '14.8'));
    },
    synthetic({html, has}) {
      assert(has(html, 'pogo_stick', '34.1'), 'pogo_stick');
    }
  }
};
