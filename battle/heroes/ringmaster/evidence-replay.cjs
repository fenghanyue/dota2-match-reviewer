// 9168299909: compare each native Escape Act volley with its opening.
// A simultaneous manual Impalement must remain a separate ninth flight.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {load} = require('../../../scripts/battle-tests/player.cjs');
const {begin, linearFlag} = require('./measure.cjs');

function verify(d, open = load) {
  assert.equal(d.id, '9168299909');
  const b = d.battle, m = open(d), actor = m.slot('ringmaster');
  const key = row => b.names[row[1]], knife = 'ringmaster_impalement', box = 'ringmaster_the_box';
  const rules = begin({b, key});
  assert.equal(linearFlag, 8192);
  const native = b.flights.filter(f => f[5] === 2 && f[20] & 8192);
  const groups = Map.groupBy(native, f => f[0]);
  assert.deepEqual([...groups.keys()], [2204067, 2429067, 2479000, 2485534,
    2557667, 2588067, 2593134, 2686467, 2696267, 2848800, 2853867, 2880867]);
  const volleys = [];
  for (const [t, rows] of groups) {
    assert.equal(rows.length, 8);
    assert.equal(new Set(rows.map(r => r[9])).size, 8);
    const cast = rows[0][6], c = b.casts[cast];
    assert.equal(key(c), box);
    assert.equal(c[2], actor);
    assert.equal(d.teams[c[2]], 2);
    assert.equal(d.teams[c[3]], 2);
    const opening = b.regions.filter(r => r[2] === cast && (r[9] & 2048) && r[0] === t);
    assert.equal(opening.length, 1);
    const z = opening[0];
    for (const row of rows) {
      assert.equal(row[6], cast);
      rules.flight(b.names[row[2]], row, c);
      assert.equal(row[3], actor);
      assert.equal(row[7], c[5]);
      assert.equal(row[14], 0);
      assert.equal(row[15], 0);
    }
    volleys.push({t, cast, center:z.slice(4, 6), darts:rows.map(f => [f[9], f[1]])});
  }
  // Some missiles disappear in the packet which creates them. They have
  // evidence in the replay but no positive-length visible interval.
  assert.equal(native.filter(f => f[0] === f[1]).length, 8);
  const profiles = [];
  for (const mode of ['default', 'all']) {
    m.run("BattleIndex.select(battle.p,'skill','" + mode + "')");
    for (const side of ['all', 'rad', 'dire']) {
      const times = new Set([2479120, 2686630]);
      for (const row of native) {
        for (const t of [row[0] - 1, row[0], row[0] + 1, row[1] - 1, row[1]]) times.add(t);
      }
      const ordered = [...times].sort((a, b) => a - b);
      function check(ms) {
        const s = m.at(ms / 1000, side);
        const expected = native.filter(f => f[0] <= ms && ms < f[1] && side !== 'dire');
        const observed = s.flights.filter(f => f.boxDagger);
        assert.deepEqual(Array.from(observed, f => f.handle).sort(), expected.map(f => f[9]).sort());
        for (const f of observed) {
          const raw = expected.find(r => r[9] === f.handle);
          assert.equal(f.actor, actor);
          assert.equal(f.cast, raw[6]);
          assert.equal(f.key, knife);
          assert.equal(f.from, raw[0]);
          if (ms === f.from) assert.deepEqual([...f.head], raw.slice(10, 12));
        }
        if (ms === 2686630) {
          const manual = s.flights.filter(f => f.key === knife && !f.boxDagger);
          assert.deepEqual(Array.from(manual, f => [f.handle, f.cast]), side === 'dire' ? [] : [[20700, 5453]]);
          assert.equal(observed.length, side === 'dire' ? 0 : 8);
        }
        if (ms === 2479120 && side === 'all')
          assert.ok(s.hits.some(h => h.key === box && h.target === m.slot('pudge')));
        return observed.length;
      }
      const counts = ordered.map(check);
      assert.deepEqual([...ordered].reverse().map(check).reverse(), counts);
      profiles.push({mode, side, times:counts.length, visible:counts.reduce((a, b) => a + b, 0)});
    }
  }
  return {id:d.id, volleys, profiles};
}

if (require.main === module) console.log(JSON.stringify(verify(JSON.parse(fs.readFileSync(process.argv[2])))));
module.exports = {verify};
