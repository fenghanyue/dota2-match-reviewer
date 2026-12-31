// 9167699894: these eight damage packets include two pairs from the same jump.
// The real projectile is an Impetus attack. Its single impact is shown under Sproink.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {load} = require('../../../scripts/battle-tests/player.cjs');
const {begin} = require('./measure.cjs');

function verify(d, open = load) {
  assert.equal(d.id, '9167699894');
  const b = d.battle, m = open(d), actor = m.slot('enchantress');
  const hop = 'enchantress_bunny_hop', impetus = 'enchantress_impetus';
  const key = row => b.names[row[1]];
  const rows = b.hits.filter(h => key(h) === impetus && h[13] >= 0 && key(b.casts[h[13]]) === hop);
  const evidence = begin({d, b, key});
  const packets = rows.map(h => {
    const c = b.casts[h[13]];
    evidence.hit(impetus, h, c);
    const flights = b.flights.filter(f => b.names[f[2]] === impetus && f[5] === 0 && f[15] === 4 &&
      f[6] === h[13] && f[7] === c[5] && f[8] === h[8] && f[4] === h[3] && f[1] === h[0]);
    assert.equal(flights.length, 1);
    const f = flights[0];
    assert.equal(f[3], actor);
    assert.ok(c[0] <= f[0] && f[0] < h[0]);
    return [h[0], d.heroNames[h[3]], h[9], h[13], f[0], f[9]];
  });
  assert.deepEqual(packets, [
    [1658533, 'tiny', 267, 1929, 1657600, 1073751684],
    [1706400, 'tiny', 154, 1970, 1705800, 1073751932],
    [1706567, 'lich', 60, 1970, 1705800, 1073751931],
    [2158467, 'lich', 78, 2511, 2158133, 1073754888],
    [2158767, 'tiny', 211, 2511, 2158133, 1073754887],
    [2184667, 'tiny', 266, 2559, 2183933, 1073755144],
    [2480100, 'void_spirit', 350, 2946, 2478534, 1073757510],
    [2659200, 'ringmaster', 140, 3123, 2658467, 1073759409]
  ]);
  const hiddenRadiant = new Set([1658533, 1706567, 2184667]);
  const views = [];
  for (const mode of ['default', 'all']) {
    m.run("BattleIndex.select(battle.p,'skill','" + mode + "');battle.p.layers.attacks=true");
    for (const side of ['all', 'rad', 'dire']) {
      function sample(h) {
        const arrival = h[0], target = h[3];
        const shot = packets.find(p => p[0] === arrival);
        const seek = t => m.at(t / 1000, side);
        const hits = t => seek(t).hits.filter(x => x.actor === actor && x.target === target &&
          x.at === arrival && (x.key === hop || x.key === impetus));
        const arrows = t => seek(t).flights.filter(f => f.key === impetus && f.handle === shot[5]);
        assert.equal(hits(arrival - 1).length, 0);
        const incoming = arrows(arrival - 1);
        assert.equal(incoming.length, +(side === 'all'));
        if (incoming.length) {
          assert.equal(incoming[0].target, target);
          assert.equal(incoming[0].actor, actor);
          assert.equal(incoming[0].cast, h[13]);
        }
        const impact = hits(arrival);
        // Lich and Tiny were hit by the same jump. At launch the Lich arrow
        // lacks the Dire visibility bit (13 vs 15). By impact the damage is
        // public. Dire may show the regular Impetus only when selected.
        let expected = side === 'rad' && hiddenRadiant.has(arrival) ? null : hop;
        if (side === 'dire' && arrival === 1706567) {
          const raw = b.flights.find(f => f[9] === shot[5] && f[6] === 1970);
          assert.deepEqual([raw[14], h[4]], [13, 15]);
          expected = mode === 'all' ? impetus : null;
        }
        assert.deepEqual(Array.from(impact, x => x.key), expected ? [expected] : []);
        if (expected) {
          assert.equal(impact[0].amount, expected === hop ? h[9] : undefined);
          assert.deepEqual([...impact[0].point], h.slice(5, 7));
        }
        assert.equal(arrows(arrival).length, 0);
        assert.equal(hits(arrival + 420).length, 0);
        return [arrival, incoming.length, expected];
      }
      const forward = rows.map(sample);
      assert.deepEqual([...rows].reverse().map(sample).reverse(), forward);
      views.push({mode, side, forward});
    }
  }
  return {id:d.id, packets, views};
}

if (require.main === module) console.log(JSON.stringify(verify(JSON.parse(fs.readFileSync(process.argv[2])))));
module.exports = {verify};
