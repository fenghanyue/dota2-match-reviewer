// 9165034472: match every Assassinate launch to the spell and source handles.
// The first flight to Techies is visible to its owner, with a public hit at arrival.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {load} = require('../../../scripts/battle-tests/player.cjs');

function verify(d, open = load) {
  assert.equal(d.id, '9165034472');
  const b = d.battle, m = open(d), key = 'sniper_assassinate';
  const actor = m.slot('sniper'), target = m.slot('techies');
  assert.deepEqual([actor, target, d.teams[actor], d.teams[target]], [7, 3, 3, 2]);
  const rows = b.flights.filter(f => b.names[f[2]] === key && f[5] === 1);
  const casts = [...new Set(rows.map(f => f[6]))];
  assert.equal(casts.length, 29);
  const shots = casts.map(i => {
    const c = b.casts[i];
    assert.equal(b.names[c[1]], key);
    assert.equal(c[2], actor);
    const bullets = rows.filter(f => f[6] === i && f[7] === c[5] && f[16] === c[6]);
    const from = Math.min(...bullets.map(f => f[0]));
    const first = bullets.filter(f => f[0] === from && f[8] === c[7]);
    assert.equal(first.length, 1, 'launch target of cast ' + i);
    const f = first[0];
    assert.equal(f[3], actor);
    assert.equal(f[4], c[3]);
    const time = Math.max(c[0], from);
    const frame = m.at(time / 1000);
    const own = x => x.cast === i && x.actor === actor && x.key === key;
    const icons = frame.casts.filter(own);
    assert.equal(icons.length, 1);
    assert.equal(icons[0].aim, null);
    const visible = frame.flights.filter(x => own(x) && x.handle === f[9] && x.from === from);
    assert.equal(visible.length, 1);
    assert.equal(visible[0].target, c[3]);
    return [i, from, f[1], f[4], f[9]];
  });
  assert.deepEqual(shots[0], [309, 361867, 362367, target, 1073744241]);
  const hit = b.hits.filter(h => b.names[h[1]] === key && h[13] === 309);
  assert.deepEqual(hit.map(h => [h[0], h[2], h[3], h[8], h[9]]), [[362367, actor, target, 2508187, 177]]);
  const same = x => x.cast === 309 && x.actor === actor && x.key === key;
  const frames = [];
  for (const mode of ['default', 'all']) {
    m.run("BattleIndex.select(battle.p,'skill','" + mode + "')");
    for (const side of ['all', 'rad', 'dire']) {
      const times = [361866, 361867, 361868, 362366, 362367, 362368];
      function probe(ms) {
        const scene = m.at(ms / 1000, side);
        const icon = scene.casts.filter(same), flight = scene.flights.filter(same), damage = scene.hits.filter(same);
        assert.equal(icon.length, +(ms >= 361867));
        if (icon.length) assert.equal(icon[0].aim, null);
        assert.equal(flight.length, +(ms >= 361867 && ms < 362367 && side !== 'rad'));
        if (flight.length) {
          assert.equal(flight[0].handle, 1073744241);
          assert.equal(flight[0].target, target);
          if (ms === 361867) assert.deepEqual([...flight[0].head], [10843, 19585]);
        }
        assert.equal(damage.length, +(ms >= 362367));
        if (damage.length) assert.deepEqual([...damage[0].point], [10504, 18277]);
        return [ms, icon.length, flight.length, damage.length];
      }
      const forward = times.map(probe);
      assert.deepEqual([...times].reverse().map(probe).reverse(), forward);
      frames.push({mode, side, forward});
    }
  }
  return {id:d.id, shots, frames};
}

if (require.main === module) console.log(JSON.stringify(verify(JSON.parse(fs.readFileSync(process.argv[2])))));
module.exports = {verify};
