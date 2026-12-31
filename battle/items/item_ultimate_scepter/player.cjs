'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-gear-row': {
    badges({old, lamp, render, sample}) {
      assert.match(old.gear, /class="gearBag".*item-ultimate_scepter.*item-branches/);
      assert.match(old.gear, lamp('scepter', 'off')); // backpack slot 6
      assert.match(render(sample({staff: 5})).gear, lamp('scepter', 'on'));
    },
    replay({report, lamp}) {
      assert.equal((report.gear.match(lamp('scepter', 'on')) || []).length, 5);
    },
    consumed({consumed, lamp}) {
      assert.match(consumed.gear, lamp('scepter', 'on'));
      assert.match(consumed.info(0), /已吸收神杖/);
    }
  },
  'test-report': {
    badges({decorated}) {
      const label = '已吸收神杖';
      assert.ok(decorated.html().includes(label), label);
    },
    permanent({s}) {
      assert.equal((s.html().match(/class="aghLight on" data-kind="scepter"/g) || []).length, 5);
    }
  },
  'test-replay-controls': {
    frozen({unit}) {
      assert.match(unit(), /神杖已生效/);
    },
    fog({real}) {
      // Real out-of-vision upgrades and reappearances in both directions.
      const [side, j, tick, seen, before, after] = ['rad', 7, 39330, 40018, /神杖未生效/, /神杖已生效/];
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
      real.read('selectHero(' + j + ')');
      assert.match(real.node('#card').innerHTML, /上次露头/);
      assert.doesNotMatch(real.node('#card').innerHTML, after);
      real.read("setView('all')");
      assert.match(real.node('#card').innerHTML, after);
      real.read("selectHero(null);setView('" + side + "')");
      at(seen);
      assert.match(row(), after);
      at(tick);
      assert.match(row(), before);
      assert.doesNotMatch(row(), after);
    }
  }
};
