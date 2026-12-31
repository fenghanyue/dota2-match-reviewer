'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-skills': {
    visible({names, row}) {
      const orb = ['invoker_quas', 'invoker_wex', 'invoker_exort'];
      assert.deepEqual(names([...orb, 'invoker_empty1', 'invoker_sun_strike', 'invoker_invoke'].map(k => row(k))), [
        ...orb,
        'invoker_sun_strike',
        'invoker_invoke'
      ]);
      assert.deepEqual(names([...orb, 'invoker_chaos_meteor', 'invoker_sun_strike', 'invoker_invoke'].map(k => row(k))), [
        ...orb,
        'invoker_chaos_meteor',
        'invoker_sun_strike',
        'invoker_invoke'
      ]);
    }
  },
  'test-talents': {
    labels({tree}) {
      assert.equal(tree('invoker')[2][1].name, '+50% 熔炉精灵护甲减少');
    }
  },
  'test-review': {
    replay({ticks, events}) {
      // The combat-log actor can differ from the hero credited on the scoreboard.
      assert.ok(ticks(events('kill', 0)).includes(41252), 'Invoker forged spirit');
    }
  },
  'test-gear-row': {
    badges({Replay, lamp, render, sample}) {
      const hero = 'invoker';
      const retained = render(sample({hero, staff: 5, buffs: [['aghanims_shard', 1]]}));
      assert.match(retained.gear, /重新解析/);
      assert.match(retained.gear, lamp('scepter', 'unknown'));
      assert.match(retained.info(0), /魔晶已生效 · 分系未记录/);
      assert.match(render(sample({hero, staff: 5, state: ['none', 'none']})).gear, lamp('scepter', 'off'));
      for (const [a, b, staff, shard] of [
        ['quas', 'wex', '冰', '雷'],
        ['wex', 'exort', '雷', '火'],
        ['exort', 'quas', '火', '冰']
      ]) {
        const p = render(sample({hero, staff: 5, state: [a, b]}));
        const lights = Replay.aghPair(a, b, true);
        for (const glyph of [Replay.aghLight(false, a, true), Replay.aghLight(true, b, true)]) {
          assert.ok(lights.includes(glyph));
          assert.ok(p.gear.includes(glyph));
          assert.ok(p.info(0).includes(glyph));
        }
        assert.match(p.gear, new RegExp('class="' + a + '">' + staff + '<'));
        assert.match(p.gear, new RegExp('class="' + b + '">' + shard + '<'));
        assert.ok(p.info(0).includes('神杖已生效 · ' + staff + '系'));
        assert.ok(p.info(0).includes('魔晶已生效 · ' + shard + '系'));
      }
    },
    replay({report, data}) {
      assert.ok(report.info(0).includes(data.aghanimUpgrades ? '魔晶已生效 · 雷系' : '魔晶已生效 · 分系未记录'));
    }
  },
  'test-breakdown': {
    recap({recap, received}) {
      assert.ok(received.includes('熔炉精灵'));
      assert.match(recap, /祈求者 击杀/);
    }
  },
  'test-replay-controls': {
    opened({real}) {
      const supplement = real.read("battleSupplement('invoker')");
      assert.ok(Object.isFrozen(supplement));
      assert.equal(supplement.set, undefined);
      assert.equal(real.read("battleSupplement('unrelated')"), undefined);
      const snapshot = real.read('invocations');
      assert.ok(snapshot.byCast.size > 0);
      for (const [cast, skill] of snapshot.byCast) {
        assert.ok(supplement.has(cast));
        assert.equal(supplement.get(cast), skill);
      }
      const [cast, skill] = snapshot.byCast.entries().next().value;
      snapshot.byCast.clear();
      snapshot.history.length = 0;
      assert.equal(supplement.get(cast), skill);
      assert.equal(real.read('invocations').byCast.get(cast), skill);
      assert.ok(real.read('invocations').history.length > 0);
    },
    fog({real}) {
      // Real out-of-vision upgrades and reappearances in both directions.
      const [side, j, tick, seen, before, after] = ['dire', 0, 79455, 80512, /魔晶未生效/, /魔晶已生效 · 雷系/];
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
  },
  'test-mobile-layout': {
    filter({find, check}) {
      check(find('[data-choice="invoker_quas"]').getAttribute('aria-pressed') === 'false', 'invoke noise');
    }
  }
};
