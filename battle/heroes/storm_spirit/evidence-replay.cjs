// The stolen and native Ball Lightnings overlap. Check each actor separately
// in the original three views, including a change of visibility one ms apart.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {load} = require('../../../scripts/battle-tests/player.cjs');

function verify(data, open = load) {
  assert.equal(data.id, '9166909862');
  const {at,slot} = open(data), {moves,casts,names} = data.battle;
  const key = 'storm_spirit_ball_lightning';
  const thief = slot('rubick'), source = slot('storm_spirit');
  assert.deepEqual([thief,source,data.teams[thief],data.teams[source]], [2,7,2,3]);
  const balls = moves.filter(m => names[casts[m[2]][1]] === key);
  const borrowed = balls.filter(m => m[3] === thief);
  const records = actor => casts.flatMap((r,i) => r[2] === actor && names[r[1]] === key ? [i] : []);
  const stolen = records(thief);
  assert.equal(records(source).length, 195);
  assert.deepEqual(stolen, [2609,2612,2626,2627,2628,2635,2637,2657]);
  assert.equal(balls.length, 196);
  assert.deepEqual(borrowed.map(m => m.slice(0,3)), [
    [1822000,1822200,2609], [1822400,1822500,2612], [1824300,1824667,2626],
    [1824867,1824934,2628], [1828400,1829167,2635], [1838167,1838533,2657]
  ]);
  for (const row of balls) {
    assert.equal(row[3], casts[row[2]][2]);
    assert.ok(row[3] === thief || row[3] === source);
  }
  function probe(ms) {
    return ['all','rad','dire'].map(side => {
      const visible = at(ms/1000, side).moves.filter(m => m.key === key);
      return Array.from(visible, m => {
        assert.equal(m.actor, casts[m.cast][2]);
        if ((m.actor === thief && side === 'dire') || (m.actor === source && side === 'rad'))
          assert.equal(m.trail.length, 0);
        return [m.cast, m.actor, m.trail.length];
      });
    });
  }
  const overlap = [probe(1822066), probe(1822067)];
  assert.deepEqual(overlap[0], [[[2609,2,2]], [[2609,2,2]], [[2609,2,0]]]);
  assert.deepEqual(overlap[1], [
    [[2609,2,1],[2610,7,1]], [[2609,2,1],[2610,7,0]], [[2610,7,1]]
  ]);
  const nested = [[2627,1824533,2626],[2637,1828633,2635]].map(([cast,ms,parent]) => {
    assert.equal(casts[cast][0], ms);
    assert.ok(borrowed.some(m => m[2] === parent && m[0] < ms && m[1] > ms));
    const frames = [ms-1,ms,ms+1].map(probe);
    for (const [all,rad,dire] of frames) {
      for (const view of [all,rad,dire]) assert.ok(!view.some(row => row[0] === cast));
      for (const view of [all,rad])
        assert.deepEqual(view.filter(row => row[1] === thief).map(row => row[0]),[parent]);
    }
    return {cast,ms,parent,frames};
  });
  const detail = borrowed.map(([start,end,cast]) => {
    const points = [start-1,start,start+1,Math.floor((start+end)/2),end-1,end,end+319,end+320];
    const snapshots = points.map(probe);
    assert.deepEqual(points.slice().reverse().map(probe).reverse(), snapshots);
    const hasCast = view => view.some(row => row[0] === cast);
    assert.ok(!snapshots[0].some(hasCast) && !snapshots[7].some(hasCast));
    for (const [all,rad] of snapshots.slice(1,6)) {
      assert.ok(hasCast(all) && hasCast(rad));
      assert.ok(rad.find(row => row[0] === cast)[2] > 0);
    }
    return {cast,points,snapshots};
  });
  return {id:data.id,stolen,overlap,nested,detail};
}

if (require.main === module) console.log(JSON.stringify(verify(JSON.parse(fs.readFileSync(process.argv[2])))));
module.exports = {verify};
