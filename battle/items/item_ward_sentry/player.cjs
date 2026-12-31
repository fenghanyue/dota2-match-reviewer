'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-replay-controls': {
    fog({real}) {
      // Real out-of-vision upgrades and reappearances in both directions.
      const [side, j, tick, seen, before, after] = ['rad', 8, 8640, 8822, /<b>1<\/b>/, /item-ward_sentry/];
      const at = t => real.read('seek(frames.find(f=>f[0]===' + t + ')[1])');
      const row = () =>
        real
          .node('#roster')
          .innerHTML.split('data-pick="' + j + '"')[1]
          .split('</button>')[0];
      real.read("selectHero(null);setView('" + side + "')");
      at(tick);
      assert.match(row(), before);
      assert.doesNotMatch(row(), after);
      assert.match(row(), /1 级/);
      real.read('selectHero(' + j + ')');
      assert.match(real.node('#card').innerHTML, /上次露头/);
      assert.doesNotMatch(real.node('#card').innerHTML, after);
      real.read("setView('all')");
      assert.match(real.node('#card').innerHTML, after);
      real.read("selectHero(null);setView('" + side + "')");
      at(seen);
      assert.match(row(), after);
      assert.match(row(), /2 级/);
      at(tick);
      assert.match(row(), before);
      assert.doesNotMatch(row(), after);
    }
  }
};
