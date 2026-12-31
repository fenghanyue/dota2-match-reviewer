// The complete three tracks at the end of 9166522960. Only the unit-name
// dictionary slot is reindexed. Keep the server timestamps and handles intact.
'use strict';
const assert = require('node:assert/strict');
const {checkTracks} = require('../../../scripts/test-battle-units.cjs');
const {fixture} = require('../../../scripts/battle-tests/records.cjs');
const {load} = require('../../../scripts/battle-tests/player.cjs');

const tracks = [
  [5178598,0,4,4,2325568,2305067,13727,20315,100,367,0,0,100,166,34,38,100,200,24,47,100,134,2,33,100,200,3,50,100,133,-20,34,100,167,0,0,100,100,-35,10,100,66,-10,0,100,300,0,0,100,34,16,0,100,66,14,-2,100,367,0,0,100,167,46,-22,100,133,25,-22,100,133,9,-32,100,267,-30,-77,100,167,0,0,100,33,-3,-8,100],
  [13191108,0,4,4,2325568,2305067,13709,20370,100],
  [11635167,0,4,4,2325568,2305067,13773,20379,100,133,14,24,100,134,-3,37,100,133,-28,28,100,67,-20,5,100,1366,0,0,100,34,20,-5,100,133,22,-16,100,433,0,0,100,434,4,-134,100,66,0,-5,100]
];
const end = 2325567;
function replay(rows) {
  const d = fixture([], []);
  d.id = '9166522960';
  d.duration = end / 1000;
  d.creeps = {version: 1, names: ['npc_dota_neutral_mud_golem_split'], tracks: rows};
  return d;
}
const d = replay(tracks);
const model = load(d);
const proof = checkTracks(d, model);
assert.deepEqual(proof.counts, [0, 0, 0, 0, 3, 0, 0, 0]);
assert.equal(proof.samples, 32);
assert.equal(proof.jumps, 0);
for (const ms of [end, end + 1, 2305067, 2305066, end, 2305067, end + 1]) {
  const present = Array.from(model.index.unitsAt(ms), unit => unit.handle).sort((a, b) => a - b);
  assert.deepEqual(present, ms === end + 1 || ms === 2305066 ? [] : [5178598, 11635167, 13191108]);
}
// Each surviving row is valid on its own. The match-specific callback must
// still reject the lost fragment, independently of the numeric sample count.
for (const removed of tracks) {
  const fewer = replay(tracks.filter(row => row !== removed));
  assert.throws(() => checkTracks(fewer, load(fewer)), new RegExp(removed[0] + ' at 2306000'));
}
console.log('PASS 9166522960 three mud golem fragments, postgame boundary and three missing-track cases');
