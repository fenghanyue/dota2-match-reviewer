// One target belongs to two areas. Reapplying the freeze must not count it
// twice or merge it with either Black Hole victim. Reference player 13d3fb0.
'use strict';
const assert = require('node:assert/strict');
const {load} = require('../../../scripts/battle-tests/player.cjs');
const {fixture} = require('../../../scripts/battle-tests/records.cjs');

const sphere = 'faceless_void_chronosphere', hole = 'enigma_black_hole';
const freeze = 'modifier_' + sphere + '_freeze', pull = 'modifier_' + hole + '_pull';
const replay = fixture(['axe', 'faceless_void', 'enigma', 'lion'], [sphere, freeze, hole, pull]);
replay.teams[3] = 2;
const b = replay.battle;
const cast = (k,j,h) => [1000,k,j,-1,15,h,75,0,1,1,0,8,j,10100,15000,0];
const area = (i,owner,x) => [1000,2500,i,owner,x,15000,500,4000,15,1,1000,[],[],0,1000,10];
b.casts = [cast(0,1,41),cast(2,2,51)];
b.regions = [area(0,31,10000),area(1,32,10100)];
b.links = [
  [1000,0,1,1,31,100,11,41,0], [1000,0,3,2,32,101,11,51,2],
  [1100,0,1,1,31,103,11,41,0], [1150,3,3,2,32,102,12,51,2]
];
const state = (skill,kind,j,target,from,end) => ({actor:replay.heroNames[j],skill,kind,target,from,end,mask:15});
const states = [
  [state(sphere, freeze, 1, 0, 1, 1.95), state(hole, pull, 2, 0, 1, 1.6),
    state(sphere, freeze, 1, 0, 1.1, 1.8)],
  [], [], [state(hole, pull, 2, 3, 1.15, 2.1)]
];
const {run} = load(replay);
const create = run('(b,states)=>BattleIndex.create({...data,battle:b},states,[],[])');
const model = create(b, states);
const read = (subject, t, side) => Array.from(subject.at(t / 1000, side).cards, c =>
  [c.key, c.count, c.remaining, ...c.point]);

// Radiant temporarily loses sight of the sphere caster at the 1200 ms frame.
const samples = [
  [999,0,0,0], [1000,1,1,1], [1100,1,1,1], [1149,1,1,1], [1150,1,1,2],
  [1599,1,0,2], [1600,1,0,1], [1800,1,1,1], [1950,0,0,1], [2099,0,0,1], [2100,0,0,0]
];
for (const [t,all,rad,blackHole] of [...samples, ...samples.slice().reverse()]) {
  for (const side of ['all', 'rad', 'dire']) {
    const expected = [], left = 5000 - t;
    if (side === 'rad' ? rad : all) expected.push([sphere, 1, left, 10000, 15000]);
    if (blackHole) expected.push([hole, blackHole, left, 10100, 15000]);
    assert.deepEqual(read(model, t, side), expected, t + ' ' + side);
  }
}
const missing = create({...b, links: b.links.slice(0, -1)}, states);
assert.deepEqual(read(missing, 1150, 'all'), [[sphere,1,3850,10000,15000], [hole,1,3850,10100,15000]]);
assert.deepEqual(read(model, 1150, 'all'), [[sphere,1,3850,10000,15000], [hole,2,3850,10100,15000]]);
console.log('PASS overlapping Chronosphere and Black Hole, serials, filtering and missing victim link');
