// The observed wisdom shrine link does not create an additional unit badge.
'use strict';
const assert = require('node:assert/strict');
const key = 'ability_xp_fountain', kind = 'modifier_xp_fountain';
const times = [420066, 420067, 420068, 422000, 423599, 423600, 423601];
const steps = [...times, ...times.slice().reverse()].flatMap(ms => ['all', 'rad', 'dire'].map(side => [ms, side]));
function inspect({battle:b, heroNames}) {
  assert.equal(heroNames[3], 'techies');
  const pickups = b.links.filter(r => b.names[r[8]] === key);
  assert.equal(pickups.length, 11);
  assert.equal(b.names[pickups[0][2]], kind);
  assert.deepEqual(pickups[0], [420067,3,79,-1,11715770,32499,2508187,1590189,80,423600,500,13927609]);
}
function check({at}, {steps}) {
  const clear = badges => assert(!badges.some(s => s.skill === key || s.key === kind));
  for (const [ms, side] of steps) clear(at(ms / 1000, side).badges.get(3) || []);
  assert.throws(() => clear([{key:kind, skill:null}]), assert.AssertionError);
  assert.throws(() => clear([{key:null, skill:key}]), assert.AssertionError);
}
module.exports = {inspect, cases:{'9165034472':[[key, 'badges', {slot:3,steps}, check]]}};
