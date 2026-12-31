'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-replay-cooldown': {
    observations({recording, select, has, render}) {
      // Verify that the HUD follows raw slot observations (timer tenths,
      // order, resets and side visibility), regardless of which item occupied
      // the slot. Individual item timelines are checked by their owners.
      const frames = recording.frames;
      const tracks = [
        ['main', slot => slot < 6],
        ['backpack', slot => slot >= 6 && slot < 9],
        ['neutral', slot => slot === 16 || slot === 17]
      ];
      const keyAt = (r, slot) => (slot === 16 || slot === 17 ? r[19]?.[slot - 16] : r[8]?.[slot]);
      const coverage = [];
      for (const [type, pick] of tracks) {
        let found = false,
          reset = null,
          timeout = null;
        search: for (let i = 1; i < frames.length; i++)
          for (let j = 0; j < frames[i][2].length; j++) {
            const a = frames[i - 1][2][j],
              b = frames[i][2][j];
            if (!a || !b) continue;
            for (const [slot, val] of b[21] ?? []) {
              if (!pick(slot)) continue;
              const key = keyAt(b, slot);
              if (!key || keyAt(a, slot) !== key) continue;
              const prior = a[21]?.find(p => p[0] === slot)?.[1];
              if (!prior && val >= 10 && !reset)
                reset = {j, key, from: frames[i - 1][1], at: frames[i][1], earlier: prior, later: val};
              if (!(prior > val && val > 0 && prior - val <= 6)) continue;
              select(j);
              const aHtml = render('all', frames[i - 1][1]),
                bHtml = render('all', frames[i][1]);
              assert(has(aHtml, key, (prior / 10).toFixed(1)), type + ' first');
              assert(has(bHtml, key, (val / 10).toFixed(1)), type + ' second');
              assert.doesNotMatch(
                render(recording.teams[j] === 2 ? 'dire' : 'rad', frames[i][1]),
                /<em>/,
                type + ' privacy'
              );
              coverage.push({type, key, at: frames[i][1], prior, val});
              found = true;
              break search;
            }
          }
        if (!found && type !== 'backpack' && type !== 'neutral') throw Error('Missing real countdown: ' + type);
        if (!found) console.log(type + ': no changing cooldown pair in this sample, synthetic UI still tested');
        for (let i = 1; i < frames.length && (!reset || !timeout); i++)
          for (let j = 0; j < frames[i][2].length; j++) {
            const a = frames[i - 1][2][j],
              b = frames[i][2][j];
            if (!a || !b) continue;
            const before = new Map(a[21] ?? []),
              after = new Map(b[21] ?? []);
            for (const slot of new Set([...before.keys(), ...after.keys()])) {
              if (!pick(slot)) continue;
              const key = keyAt(b, slot);
              if (!key || keyAt(a, slot) !== key) continue;
              const earlier = before.get(slot),
                later = after.get(slot);
              if (!earlier && later >= 10 && !reset)
                reset = {j, key, from: frames[i - 1][1], at: frames[i][1], earlier, later};
              if (earlier > 0 && earlier <= 5 && !later && !timeout)
                timeout = {j, key, from: frames[i - 1][1], at: frames[i][1], earlier, later};
            }
          }
        if (type === 'main') assert(reset && timeout, type + ' real starts and resets need coverage');
        for (const period of [reset, timeout])
          if (period?.j !== undefined) {
            const {j, key, from, at, earlier, later} = period;
            select(j);
            if (earlier) assert(has(render('all', from), key, (earlier / 10).toFixed(1)), key + ' before expiry');
            if (later) assert(has(render('all', at), key, (later / 10).toFixed(1)), key + ' after activation');
            else assert(!has(render('all', at), key, (earlier / 10).toFixed(1)), key + ' after expiry');
          }
        if (reset) console.log(type + ' starts cooldown:', reset);
        if (timeout) console.log(type + ' reaches ready:', timeout);
      }
      console.log('Real DEM #' + recording.id + ' cooldown frame pairs:', coverage);
    },
    counterCount({html}) {
      assert.equal((html.match(/<em>/g) || []).length, 3);
    }
  },
  'test-mobile-layout': {
    gearSlots({gear, check}) {
      check(gear.querySelectorAll('.gearBag .replay-art').length === 3, 'missing backpack slots');
      check(
        gear.querySelectorAll('.aghLight').length === 2 && !gear.textContent.includes('正反补'),
        'missing upgrades'
      );
    },
    rosterSlots({board, check}) {
      check(board.querySelectorAll('.piece').length === 60, 'Expected six inventory slots per hero');
      for (const unit of board.querySelectorAll('.unit')) {
        check(
          unit.querySelectorAll('.piece').length === 6 &&
            unit.querySelector('.lamp') &&
            (unit.querySelectorAll('.aghLight').length === 2 || unit.querySelector('.agh-pair.missing')),
          'Incomplete hero row ' + unit.dataset.pick
        );
      }
    }
  },
  'test-review': {
    milestones({rows}) {
      assert.deepEqual(rows({filter: 'gear'}), ['gear-30-0-blink', 'gear-90-0-dust']);
      assert.deepEqual(rows({filter: 'gear', focus: 1}), []);
    },
    replay({all, gear}) {
      assert.ok(!all.some(e => e[2] === 'gear'));
      assert.equal(gear.length, new Set(Array.from(gear, e => e.target + ':' + e[5])).size);
    }
  },
  'test-gear-row': {
    backpack({old}) {
      assert.match(old.info(0), /背包.*item:0:6.*item:0:7/);
    },
    pair({Replay, lamp}) {
      // Both pages use the same two glyphs. Missing observations must not look like
      // known inactive upgrades, including when only one track was recorded.
      const pair = Replay.aghPair('active', 'none');
      assert.match(pair, lamp('scepter', 'on'));
      assert.match(pair, lamp('shard', 'off'));
      assert.equal((pair.match(/<svg /g) || []).length, 2);
      assert.match(Replay.aghPair(null, 'active'), lamp('scepter', 'unknown'));
      assert.match(Replay.aghPair(), /神杖和魔晶状态未知/);
      assert.doesNotMatch(Replay.aghPair(), /aghLight off/);
    }
  },
  'test-equipment': {
    records({roster}) {
      assert.equal(roster.flat().filter(e => e.kind === '购买 / 合成').length, 495);
    },
    filters({E, test}) {
      assert.equal(E.arrange(test, 1, false).flatMap(g => g.items).length, 5);
    },
    hidden({items}) {
      assert.ok(!items.some(r => r.k.startsWith('recipe_')));
    }
  },
  'test-report': {
    playerBag({sheet}) {
      assert.match(sheet(), /背包/);
    },
    permanentSection({decorated}) {
      assert.match(decorated.node('#sheet').innerHTML, /永久增益/);
    },
    milestones({s}) {
      s.click('filter:gear');
      assert.match(s.html(), /共 181 条/);
    }
  },
  'test-replay-controls': {
    legacy({legacy}) {
      assert.match(legacy.node('#roster').innerHTML, /神杖和魔晶状态未知/);
      assert.doesNotMatch(legacy.node('#roster').innerHTML, /神杖已生效|魔晶已生效/);
    }
  }
};
