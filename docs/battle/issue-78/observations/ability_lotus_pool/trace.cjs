// An entity link alone never gave the collector a combat status icon.
'use strict';
const assert = require('node:assert/strict');
const key = 'ability_lotus_pool', kind = 'modifier_lotus_pool_pickup';
const times = [71466, 71467, 71468, 72000, 72532, 72533, 72534];
const steps = [...times, ...times.slice().reverse()].flatMap(ms => ['all', 'rad', 'dire'].map(side => [ms, side]));
function inspect({battle:b, heroNames}) {
  assert.equal(heroNames[9], 'zuus');
  const pickups = b.links.filter(r => b.names[r[8]] === key);
  assert.equal(pickups.length, 26);
  assert.equal(b.names[pickups[0][2]], kind);
  assert.deepEqual(pickups[0], [71467,9,36,-1,7030047,6818,12157327,5735427,37,72533,500,13993246]);
}
function check({at}, {steps}) {
  const clear = badges => assert(!badges.some(s => s.skill === key || s.key === kind));
  for (const [ms, side] of steps) clear(at(ms / 1000, side).badges.get(9) || []);
  assert.throws(() => clear([{key:kind, skill:null}]), assert.AssertionError);
  assert.throws(() => clear([{key:null, skill:key}]), assert.AssertionError);
}
module.exports = {inspect, cases:{'9165034472':[[key, 'badges', {slot:9,steps}, check]]}};
