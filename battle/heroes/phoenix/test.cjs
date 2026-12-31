// 9165190982, 13d3fb0. The first observed beam point precedes a cast log
// by one tick in seven cases. Keep both clocks. A future cast is invalid evidence.
'use strict';
const assert = require('node:assert/strict');
const {fixture} = require('../../../scripts/battle-tests/records.cjs');
const {load} = require('../../../scripts/battle-tests/player.cjs');
const rows = [
  [1077867,1083867,1077900,255,[14758,14003,14,13728,14620]],
  [1335467,1341467,1335500,255,[14478,16691,14,13643,17553]],
  [1389000,1395000,1389033,255,[14967,14883,15,14275,13902]],
  [2010067,2010800,2010100,285,[13086,17349,15,12630,16240]],
  [2243934,2249934,2243967,285,[10049,12814,15,11224,12572]],
  [2285400,2288334,2285433,285,[12845,12771,14,11650,12880]],
  [2717700,2718767,2717733,285,[12357,10904,15,12682,12059]]
];
const skill = 'phoenix_sun_ray';
function beam(from, end, castAt, radius, first, link) {
  const d = fixture(['axe', 'phoenix'], [skill]);
  d.duration = 2768.467;
  d.battle.casts = [[castAt,0,1,-1,10,3622388,16287223,0,1,2,0,5,0,first[0],first[1],0]];
  d.battle.phoenixCues = [[from,end,1,link,1,3622388,0,radius,-1,0,[from,...first]]];
  return load(d);
}
for (const [from,end,castAt,radius,first] of rows) {
  assert.equal(castAt - from, 33);
  assert.throws(() => beam(from,end,castAt,radius,first,0), /phoenixCues/);
  for (const link of [-1, 0]) {
    const model = beam(from,end,link < 0 ? castAt : from,radius,first,link);
    for (const side of ['all', 'rad', 'dire']) {
      for (const t of [from-1, from, castAt, end-1, end, castAt, from]) {
        const cues = model.at(t / 1000, side).phoenixCues;
        const expected = t >= from && t < end && (side !== 'rad' || first[2] === 15);
        assert.equal(cues.length, +expected, t + ' ' + side);
        if (!expected) continue;
        assert.equal(cues[0].cast, link);
        assert.equal(cues[0].kind, 1);
        assert.deepEqual(Array.from(cues[0].point), first.slice(0,2));
        assert.deepEqual(Array.from(cues[0].tip), first.slice(3));
      }
    }
  }
}
console.log('PASS Phoenix Sun Ray, unbound and coincident beams, rejected future references');
