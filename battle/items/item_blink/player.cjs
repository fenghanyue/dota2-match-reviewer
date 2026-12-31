'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-art': {
    legacy({old}) {
      assert.equal(old.asset('item', 'item_blink'), 'assets/item-blink.png');
      assert.match(old.img('item', 'item_blink'), /闪烁匕首/);
    }
  },
  'test-review': {
    replay({gear}) {
      const firstBlink = gear.find(e => e.target === 4 && e[5] === 'blink');
      assert.equal(firstBlink[1], 860.133, 'Dragon Knight first carries Blink, distinct from purchase time');
    }
  },
  'test-gear-row': {
    badges({old}) {
      assert.match(old.gear, /class="gearMain".*item-blink.*item-boots/);
    }
  },
  'test-equipment': {
    purchases({test}) {
      assert.equal(test[6].main, 90); // backpack time is not arrival in slots 1–6
    },
    replay({roster}) {
      const blink = roster[4].find(r => r.k === 'blink');
      assert.equal(blink.t, 797.233);
      assert.equal(blink.main, 860.133);
    }
  },
  'test-breakdown': {
    detail({detail}) {
      assert.match(detail, /闪烁匕首 · 18/);
    },
    recap({recap}) {
      assert.doesNotMatch(recap, /闪烁匕首/);
    }
  },
  'test-report': {
    equipmentName({r}) {
      assert.match(r.html(), /闪烁匕首/);
    },
    history({s, sheet}) {
      s.click('profile:4:1');
      assert.match(sheet(), /at:4:860.133/);
      s.click('historyMode:4:1');
      assert.match(sheet(), /at:4:797.233/);
      s.click('at:4:797.233');
      assert.equal(s.query().get('h'), '4');
      assert.equal(s.query().get('t'), '797.233');
    }
  },
  'test-replay-controls': {
    sheet({node}) {
      assert.match(node('#sheet').innerHTML, /闪烁匕首/);
    }
  },
  'test-replay-backpack': {
    before({pack, html}) {
      assert.match(pack, /item-blink\.png/);
      assert.doesNotMatch(html.split('class="backpack-gear"')[0], /item-blink\.png/);
    },
    after({pack, html}) {
      assert.doesNotMatch(pack, /item-blink\.png/);
      assert.match(html.split('class="backpack-gear"')[0], /item-blink\.png/);
    }
  },
  'test-replay-cooldown': {
    synthetic({html, has}) {
      assert(has(html, 'blink', '3.3'), 'blink');
    },
    next({html, has}) {
      assert(has(html, 'blink', '2.8'));
    },
    previous({html, has}) {
      assert(has(html, 'blink', '3.3'));
    }
  },
  'test-mobile-layout': {
    search({find, check, search}) {
      search.value = 'blink';
      search.dispatchEvent(new Event('input'));
      check(!find('[data-choice="item_blink"]').hidden && find('[data-choice="item_cyclone"]').hidden, 'item search');
    }
  }
};
