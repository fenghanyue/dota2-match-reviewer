// 9166966955. The Claw particle stays on Roshan for 4,033 ms, beyond
// the verified four-second tether. Retain the ordinary travelling shot.
'use strict';
const assert = require('node:assert/strict');
const heads = new Map([
  [1352733, [13362, 18680]],
  [1352766, [13273.676470588236, 18726.58823529412]],
  [1352799, [13194.39393939394, 18768.727272727272]]
]);
const times = [1352699, 1352700, 1352732, ...heads.keys(), 1352800, 1356732, 1356733, 1352766, 1352733];

function roshan({b, index, at, run}) {
  const key = 'kez_grappling_claw', cast = 2761, handle = 1073750296, targetHandle = 16106980;
  const zones = b.regions.filter(row => row[2] === cast);
  assert.equal(zones.length, 1);
  const [zone] = zones;
  assert.deepEqual([zone[0], zone[1], zone[3]], [1352700, 1356733, targetHandle]);
  assert.equal(b.names[b.casts[cast][1]], key);
  const saved = JSON.stringify(index.p);
  try {
    run("BattleIndex.select(battle.p, 'skill', 'all')");
    for (const ms of times) for (const side of ['all', 'rad', 'dire']) {
      const scene = at(ms / 1000, side);
      const flights = scene.flights.filter(row => row.cast === cast || row.handle === handle);
      const selected = index.unitsAt(ms, flights).filter(unit => unit.targeted);
      assert.ok(!scene.kez.some(row => row.kind === 'hook' && row.cast === cast));
      const head = side === 'all' && heads.get(ms);
      assert.equal(flights.length, head ? 1 : 0, 'Roshan Claw at ' + ms + ' ' + side);
      assert.equal(selected.length, flights.length);
      if (!head) continue;
      assert.deepEqual(structuredClone(flights[0]), {
        key, actor:4, target:-1, attack:false, head, tail:[13362, 18680], cone:undefined,
        cast, handle, from:1352733, targetHandle
      });
      assert.deepEqual(structuredClone(selected[0]), {
        handle:targetHandle, key:'npc_dota_roshan', kind:6, team:4, x:13192, y:18770, hp:44, targeted:true
      });
    }
  } finally {
    Object.assign(index.p, JSON.parse(saved));
  }
}
module.exports = {'9166966955':roshan};
